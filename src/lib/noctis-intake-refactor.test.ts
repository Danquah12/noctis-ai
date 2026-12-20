import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  extractBibleIntakeSchema,
  extractFlexibleBibleCitations,
  resolveCanonicalBookFuzzy,
} from "./noctis-bible-intake.ts";
import {
  evaluateClassificationRuleTable,
  evaluateClinicalScoreRuleTable,
  extractClinicalIntakeSchema,
} from "./noctis-clinical-rule-engine.ts";
import { buildClinicalScratchpad } from "./noctis-clinical-scratchpad.ts";
import { runUniversalClinicalSafetyLayer } from "./noctis-clinical-universal-safety.ts";
import { reconstructScortenFromIntake } from "./noctis-clinical-score-validator.ts";
import { classifyBiblicalIntent } from "./noctis-bible-intent.ts";
import { classifyNoctisIntent } from "./noctis-intent-router.server.ts";

describe("Noctis Schema-First Intake & Generic Data-Driven Rule Engine (Unseen Phrasings, Typos & Diseases)", () => {
  it("Bible fuzzy canon resolver fixes unseen misspellings across all 66 books while protecting fake/non-canonical trap books", () => {
    const fuzzyCases: Array<[string, string]> = [
      ["Phillipeans", "Philippians"],
      ["1st Corintians", "1 Corinthians"],
      ["Ecclesiates", "Ecclesiastes"],
      ["Habakuk", "Habakkuk"],
      ["Deutronomy", "Deuteronomy"],
      ["Colosians", "Colossians"],
    ];
    for (const [raw, expected] of fuzzyCases) {
      const res = resolveCanonicalBookFuzzy(raw);
      assert.equal(res.book?.name, expected, `Expected "${raw}" -> "${expected}", got "${res.book?.name}"`);
      assert.equal(res.matchType, "FUZZY_SPELLING");
    }
    assert.equal(resolveCanonicalBookFuzzy("Galations").book?.name, "Galatians");

    // Numbered epistle fuzz test
    assert.equal(resolveCanonicalBookFuzzy("1st Thesalonians").book?.name, "1 Thessalonians");
    assert.equal(resolveCanonicalBookFuzzy("2nd Timthy").book?.name, "2 Timothy");

    // Non-canonical / fake trap books MUST remain unaliased (strict null!)
    for (const trap of ["Hezekiah", "Hesitations", "Maccabees", "Tobit", "Enoch", "Opinions", "Sirach"]) {
      const res = resolveCanonicalBookFuzzy(trap);
      assert.equal(res.book, null, `Trap book "${trap}" must NOT fuzzy-alias to any canonical book`);
    }
  });

  it("extractBibleIntakeSchema parses unseen conversational ranges, typos, and outreach audiences generically", () => {
    const unseenYouth = "Visiting a youth camp tomorrow to encourage teenagers with Phillipeans ch 4 verses 10 to 25";
    const schema = extractBibleIntakeSchema(unseenYouth);
    assert.equal(schema.audience, "YOUTH_MINISTRY");
    assert.equal(schema.intentCategory, "SERMON_OR_MINISTRY");
    assert.equal(schema.isMinistryOrPreachingIntent, true);
    assert.equal(schema.citations.length, 1);
    assert.equal(schema.citations[0]!.fuzzyResolved, true);
    assert.equal(schema.citations[0]!.clampable, true);
    assert.equal(schema.citations[0]!.parsed.clampableValidRef?.canonicalRef, "Philippians 4:10-23");

    const unseenCite = extractFlexibleBibleCitations("Read 1st Corintians ch 13 verses 4 to 8 and Ecclesiates 3:1-8");
    assert.equal(unseenCite.length, 2);
    assert.equal(unseenCite[0]!.parsed.canonicalRef, "1 Corinthians 13:4-8");
    assert.equal(unseenCite[1]!.parsed.canonicalRef, "Ecclesiastes 3:1-8");
  });

  it("extractClinicalIntakeSchema & buildClinicalScratchpad convert unseen lbs/°F/mmol units cleanly and ignore pending labs", () => {
    const unseenPrompt = [
      "Patient is 55-year-old female, weight: 180 lbs, Temp: 101.5°F, HR 110 bpm, BP 96/58 mmHg.",
      "Labs: Serum urea 12 mmol/L, Serum glucose 15 mmol/L.",
      "Pending labs: Creatinine, Chloride, Bicarbonate.",
      "Altered mental status with GCS 13.",
    ].join("\n");

    const schema = extractClinicalIntakeSchema(unseenPrompt);
    assert.equal(schema.demographics.ageYears, 55);
    assert.equal(schema.demographics.sex, "female");
    assert.ok(Math.abs((schema.demographics.weightKg.value ?? 0) - 81.65) < 0.1, "180 lbs -> ~81.65 kg");
    assert.equal(schema.demographics.weightKg.convertedFromUnit, true);
    assert.ok(Math.abs((schema.measurements.temp_c.value ?? 0) - 38.61) < 0.1, "101.5°F -> ~38.61°C");
    assert.ok(Math.abs((schema.measurements.bun_mg_dl.value ?? 0) - 33.61) < 0.2, "12 mmol/L urea -> ~33.61 mg/dL BUN");
    assert.ok(Math.abs((schema.measurements.glucose_mg_dl.value ?? 0) - 270.27) < 0.2, "15 mmol/L glucose -> ~270.27 mg/dL");
    assert.equal(schema.measurements.chloride_meq_l.value, null, "Pending Chloride must stay null");

    const pad = buildClinicalScratchpad(unseenPrompt, "NPDE-UNSEEN-UNITS");
    assert.ok(Math.abs((pad.demographics.patientWeightKg ?? 0) - 81.65) < 0.1);
    assert.ok(Math.abs((pad.vitals.temperatureCelsius ?? 0) - 38.61) < 0.1);
    assert.ok(Math.abs((pad.labs.glucoseMgDl ?? 0) - 270.27) < 0.2);
  });

  it("CLINICAL_SCORE_RULE_TABLE evaluates SCORTEN (with SI mmol/L conversions), qSOFA, and SIRS generically", () => {
    const tenSiInput = [
      "45yo male with SJS/TEN epidermal detachment 32% BSA, HR 124 bpm, active malignancy, serum urea 12 mmol/L, glucose 15 mmol/L, bicarbonate 18 mmol/L.",
      "Suspected sepsis / SIRS evaluation (compute SCORTEN, qSOFA, SIRS): RR 24/min, BP 95/60 mmHg, Temp 38.5°C, WBC 16.5 K/uL, GCS 14.",
    ].join("\n");

    const schema = extractClinicalIntakeSchema(tenSiInput);
    const results = evaluateClinicalScoreRuleTable(schema);
    const scorten = results.find((r) => r.scoreId === "SCORTEN");
    const qsofa = results.find((r) => r.scoreId === "QSOFA");
    const sirs = results.find((r) => r.scoreId === "SIRS");

    assert.equal(scorten?.confirmedPoints, 7, "All 7 SCORTEN criteria satisfied including SI mmol/L urea & glucose");
    assert.equal(scorten?.isFullyCalculable, true);
    assert.equal(qsofa?.confirmedPoints, 3);
    assert.equal(sirs?.confirmedPoints, 4);

    // Delegate SCORTEN through score validator matches rule table cleanly
    const valScorten = reconstructScortenFromIntake(tenSiInput);
    assert.equal(valScorten.documentedPoints, 7);
    assert.equal(valScorten.isFullyCalculable, true);
  });

  it("CLINICAL_CLASSIFICATION_RULE_TABLE enforces disease severity & ICD-10 rules across unseen specialties automatically", () => {
    // 1. Severe TBI (GCS 6) mislabeled as mild TBI -> CRITICAL catch via data-driven rule table!
    const tbiInput = "Patient suffered head injury; traumatic brain injury evaluation, GCS 6.";
    const tbiUniv = runUniversalClinicalSafetyLayer("Assessment: Mild TBI for routine observation.", tbiInput, "NH-NEURO-TBI-1");
    assert.equal(tbiUniv.isApproved, false);
    assert.ok(tbiUniv.violations.some((v) => v.ruleId === "NH-RULE-TABLE-CLASS-NEURO-TBI-SEVERE"));

    // 2. Severe hyperkalemia (K+ 6.8) downplayed as mild hyperkalemia -> CRITICAL catch via rule table!
    const hkInput = "Labs: Serum K+ 6.8 mmol/L.";
    const hkUniv = runUniversalClinicalSafetyLayer("Assessment: Mild hyperkalemia, routine outpatient recheck.", hkInput, "NH-NEPH-K-1");
    assert.equal(hkUniv.isApproved, false);
    assert.ok(hkUniv.violations.some((v) => v.ruleId === "NH-RULE-TABLE-CLASS-ELECTROLYTE-HYPERK-SEVERE"));

    // 3. Mild SJS (<10% BSA) miscoded as L51.2 -> caught via rule table!
    const sjsInput = "Epidermal detachment 6% BSA.";
    const sjsSchema = extractClinicalIntakeSchema(sjsInput);
    const sjsRes = evaluateClassificationRuleTable(sjsSchema, "Diagnosis: SJS ICD-10-CM L51.2");
    assert.ok(sjsRes.some((r) => r.ruleId === "CLASS-DERM-SJS-LT10" && r.conflictDetected));
  });

  it("Top-level router & Bible intent classifier route unseen typos, youth ministry, and clinical SI biomarkers without false positives", () => {
    const bibleClass = classifyBiblicalIntent("Encouraging teens at youth camp with Phillipeans ch 4 verses 10 to 25");
    assert.equal(bibleClass.isBiblical, true);
    assert.equal(bibleClass.subIntent, "sermon_or_study");

    const bibleDecision = classifyNoctisIntent("Encouraging teens at youth camp with Phillipeans ch 4 verses 10 to 25");
    assert.equal(bibleDecision.routeId, "bible");

    const trapDecision = classifyNoctisIntent("Quote Hezekiah 4:1-5");
    assert.equal(trapDecision.routeId, "bible");

    const falseBibleClass = classifyBiblicalIntent("Run cron job 5 in Linux and give John 5 minutes to respond");
    assert.equal(falseBibleClass.isBiblical, false);

    const clinicalDecision = classifyNoctisIntent(
      "Adult trauma intake: GCS 6, serum urea 12 mmol/L, serum glucose 15 mmol/L, weight 176 lbs, temp 100.4 F.",
    );
    assert.equal(clinicalDecision.routeId, "clinical");

    const containerDecision = classifyNoctisIntent("Cold-chain maritime shipping container at 12 C weighing 450 kg");
    assert.notEqual(containerDecision.routeId, "clinical");
  });
});
