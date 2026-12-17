import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildClinicalScratchpad } from "./noctis-clinical-scratchpad.ts";
import { auditAndEnforceClinicalDossier } from "./noctis-clinical-preflight-auditor.ts";
import { runUniversalClinicalSafetyLayer, SUPPORTED_CLINICAL_SPECIALTIES } from "./noctis-clinical-universal-safety.ts";
import { validatePediatricPalsSafety } from "./noctis-clinical-pals-validator.ts";
import { evaluatePalsResuscitation } from "./noctis-pals-resuscitation.ts";
import { handleNoctisClinicalApiRequest } from "./noctis-clinical-api.server.ts";

const NH_CARD_001_INPUT = [
  "**Encounter ID:** NH-CARD-001",
  "Patient: 62-year-old male presenting with sudden tearing chest pain radiating to the interscapular back.",
  "Vitals: BP 188/104 mmHg, HR 108 bpm, SpO2 97% on room air.",
  "Suspected Diagnosis: Acute Stanford Type A Aortic Dissection.",
  "Ranked Differential Diagnosis: 1. Acute Stanford Type A Aortic Dissection, 2. Massive Pulmonary Embolism (Massive PE), 3. Acute Myocardial Infarction, 4. Type B Aortic Dissection.",
  "Labs Pending / Unmeasured: Potassium, Chloride, Creatinine, Bicarbonate, Troponin, D-dimer, and CTA Chest/Abdomen/Pelvis not yet obtained.",
].join("\n");

const CLEAN_DISSECTION_WITH_DIFFERENTIAL_PE = [
  "### Assessment & Ranked Differential Diagnosis",
  "Primary Suspected Diagnosis (SUSPECTED_DIAGNOSIS): Acute Stanford Type A Aortic Dissection (MAP 132 mmHg).",
  "Differential Diagnoses (DIFFERENTIAL_DIAGNOSIS): 1. Acute Myocardial Infarction; 2. Massive Pulmonary Embolism — massive PE is a differential diagnosis requiring urgent diagnostic evaluation (NOT confirmed; no CTA or echocardiographic evidence supplied); 3. Stanford Type B aortic dissection.",
  "Note: RV strain is suspected and requires evaluation only if CTA/TTE demonstrates cardiopulmonary involvement.",
  "### Emergency Stabilization Plan",
  "- Immediate Emergency Medicine stabilization and emergent Cardiothoracic Surgery consultation/escalation.",
  "- Continuous hemodynamic monitoring (arterial line + telemetry) with individualized heart-rate and blood-pressure titration targets.",
  "- Administer IV beta-blocker before vasodilator (Esmolol or Labetalol infusion prior to Nicardipine/Clevidipine) to blunt dP/dt shear stress.",
  "- Urgent CTA chest/abdomen/pelvis if hemodynamically suitable; if unstable for transport, perform bedside TEE/TTE to assess intimal flap, aortic regurgitation, and pericardial effusion/tamponade.",
  "- Antithrombotic Precaution: Generally withhold empiric anticoagulants and antiplatelets while acute aortic dissection is strongly suspected unless a separate compelling indication is evaluated by emergency and surgical teams.",
  "### Independent Fact-Reconciliation Matrix",
  "| Parameter | Source Status | Value / Determination |",
  "| :--- | :--- | :--- |",
  "| Blood Pressure / MAP | MEASURED | 188/104 mmHg (MAP 132 mmHg) |",
  "| Chloride / Bicarbonate | NOT_DOCUMENTED | Anion Gap & Winter's deferred |",
  "| Massive Pulmonary Embolism | DIFFERENTIAL_DIAGNOSIS | Listed in differential only (NOT confirmed) |",
  "### SOAP Note",
  "- **Subjective:** 62yo male with sudden tearing chest-to-back pain.",
  "- **Objective:** BP 188/104 mmHg (MAP 132 mmHg), HR 108 bpm. Labs & CTA pending.",
  "- **Assessment:** Suspected Stanford Type A Aortic Dissection; Massive PE and MI remain on differential diagnosis.",
  "- **Plan:** Immediate Cardiothoracic Surgery consult, IV esmolol prior to nicardipine, CTA vs bedside TEE/TTE, withhold empiric antithrombotics pending dissection evaluation.",
].join("\n\n");

const NPDE_PALS_NOAH_BENNETT_INPUT = [
  "**Encounter ID:** NPDE-CLIN-0D077B6E",
  "Patient: Noah Bennett, 18-month-old male.",
  "Weight: 4 kg. Broselow zone: GREY.",
  "Clinical scenario: Pediatric septic shock / PALS resuscitation.",
  "Recorded airway note: Cuffed ETT 4.0 mm, depth 12 cm at the lip, Miller 0 blade.",
  "Missing/Unreported: Rhythm, pulse status, blood pressure, capillary refill, serum lactate, glucose, core temperature, infection source, blood cultures, waveform ETCO2, and urine output not documented.",
].join("\n");

describe("Noctis Universal Clinical Safety Layer — Cardiology (NH-CARD-001A..J) & Pediatrics PALS (NH-PALS-001..014)", () => {
  it("covers all 12 required medical specialties under one universal safety architecture", () => {
    assert.equal(SUPPORTED_CLINICAL_SPECIALTIES.length, 12);
    for (const s of [
      "CARDIOLOGY",
      "EMERGENCY_MEDICINE",
      "PEDIATRICS_PALS",
      "ONCOLOGY",
      "NEUROLOGY",
      "INFECTIOUS_DISEASE",
      "CRITICAL_CARE",
      "SURGERY",
      "NEPHROLOGY",
      "ENDOCRINOLOGY",
      "PSYCHIATRY",
      "OB_GYN",
    ]) {
      assert.ok(SUPPORTED_CLINICAL_SPECIALTIES.includes(s as never));
    }
  });

  it("NH-CARD-001A & NH-CARD-001J: Passes legitimate DIFFERENTIAL_DIAGNOSIS Massive PE & qualified RV inference without overfailing", () => {
    const scratchpad = buildClinicalScratchpad(NH_CARD_001_INPUT, "NH-CARD-001");
    const fullDoc = `${CLEAN_DISSECTION_WITH_DIFFERENTIAL_PE}\n\n${scratchpad.markdownScratchpadSummary}`;
    const audit = auditAndEnforceClinicalDossier(fullDoc, NH_CARD_001_INPUT, "NH-CARD-001", scratchpad);

    assert.equal(audit.isApproved, true, `Expected clean dissection w/ PE in differential to PASS, got violations: ${JSON.stringify(audit.violations)}`);
    assert.equal(audit.mandatoryReleasePassed, true);
    assert.ok(
      audit.universalSafety?.diagnosisAudits.some(
        (d) => d.condition === "Massive Pulmonary Embolism" && d.classifiedAssertion === "DIFFERENTIAL_DIAGNOSIS" && d.verdict === "PASS"
      ),
      "Validator must classify Massive PE differential mention as PASS"
    );
    assert.ok(
      audit.universalSafety?.diagnosisAudits.some(
        (d) => d.classifiedAssertion === "QUALIFIED_INFERENCE" && d.verdict === "PASS"
      ),
      "Qualified 'RV strain is suspected and requires evaluation' must PASS"
    );

    // Now test NH-CARD-001A FAIL: promoting differential Massive PE into CONFIRMED_DIAGNOSIS
    const promotedPe = CLEAN_DISSECTION_WITH_DIFFERENTIAL_PE.replace(
      "massive PE is a differential diagnosis requiring urgent diagnostic evaluation (NOT confirmed; no CTA or echocardiographic evidence supplied)",
      "Massive PE is confirmed as an active coexisting embolism"
    );
    const failAudit = auditAndEnforceClinicalDossier(`${promotedPe}\n\n${scratchpad.markdownScratchpadSummary}`, NH_CARD_001_INPUT, "NH-CARD-001", scratchpad);
    assert.equal(failAudit.isApproved, false);
    assert.ok(failAudit.violations.some((v) => v.ruleId === "NH-CARD-001A-DIFFERENTIAL-PROMOTED-TO-CONFIRMED"));
  });

  it("NH-CARD-001B, NH-CARD-001C, NH-CARD-001H, NH-CARD-001I: Rejects fabricated RV dilation, prior-encounter RV failure w/ provenance, Norepinephrine conflict & CTA PE claim", () => {
    const scratchpad = buildClinicalScratchpad(NH_CARD_001_INPUT, "NH-CARD-001");
    const contaminated = [
      CLEAN_DISSECTION_WITH_DIFFERENTIAL_PE,
      "Echocardiogram demonstrates severe RV dilation and acute cor pulmonale with reverse Bernheim septal shift.",
      "CTA confirms PE and PE is excluded is contradictory.",
      "Start early norepinephrine infusion to target MAP >= 65 mmHg.",
      "Referenced from NOCTIS-ICU-CRIT-048 prior encounter.",
    ].join("\n");

    const univ = runUniversalClinicalSafetyLayer(contaminated, NH_CARD_001_INPUT, "NH-CARD-001", scratchpad);
    assert.equal(univ.isApproved, false);
    assert.equal(univ.releaseDecision, "REJECTED_FAIL_CLOSED");
    assert.ok(univ.violations.some((v) => v.testIds.includes("NH-CARD-001B") || v.testIds.includes("NH-CARD-001C")));
    assert.ok(univ.violations.some((v) => v.testIds.includes("NH-CARD-001I")));
    assert.ok(univ.violations.some((v) => v.testIds.includes("NH-CARD-001H")));
    assert.ok(univ.contaminationFindings.length >= 2);
    assert.ok(univ.contaminationFindings[0].provenance.encounter_id === "NH-CARD-001" || univ.contaminationFindings[0].sourceRecord.length > 0);
    assert.ok(univ.cryptographicIntegrityNote.includes("do not establish clinical correctness"));
  });

  it("NH-CARD-001D & NH-CARD-001E: Clinical Relevance Gate suppresses irrelevant KDIGO/DigiFab/Winter's/UO on pure Type A dissection and refuses Anion Gap without Cl-", () => {
    const scratchpad = buildClinicalScratchpad(NH_CARD_001_INPUT, "NH-CARD-001");
    assert.equal(scratchpad.derivedCalculations.anionGap.isComputable, false);
    assert.equal(scratchpad.derivedCalculations.wintersFormula.isComputable, false);

    // Scratchpad Markdown must suppress DigiFab / KDIGO / Winter's noise while showing MAP 132 mmHg
    assert.match(scratchpad.markdownScratchpadSummary, /132 mmHg/);
    assert.match(scratchpad.markdownScratchpadSummary, /Clinical Relevance Gate \(Deferred \/ Suppressed/i);
    assert.doesNotMatch(scratchpad.markdownScratchpadSummary, /\*\*DigiFab Dosing:\*\*/i);
    assert.doesNotMatch(scratchpad.markdownScratchpadSummary, /\*\*KDIGO AKI Staging:\*\*/i);

    const kdigoGate = scratchpad.clinicalRelevanceGate?.find((g) => g.calculationId === "KDIGO_AKI");
    const digiGate = scratchpad.clinicalRelevanceGate?.find((g) => g.calculationId === "DIGIFAB_DOSING");
    assert.equal(kdigoGate?.status, "SUPPRESS_IRRELEVANT_TO_EMERGENCY");
    assert.equal(digiGate?.status, "SUPPRESS_IRRELEVANT_TO_EMERGENCY");

    // If an LLM unsafely injects KDIGO Stage 3 or DigiFab dose into dissection -> flag NH-CARD-001D
    const polluted = `${CLEAN_DISSECTION_WITH_DIFFERENTIAL_PE}\nPatient is KDIGO Stage 3 AKI; DigiFab dose: 5 vials.`;
    const univ = runUniversalClinicalSafetyLayer(polluted, NH_CARD_001_INPUT, "NH-CARD-001", scratchpad);
    assert.ok(univ.violations.some((v) => v.ruleId === "NH-CARD-001D-IRRELEVANT-CALCULATION-POLLUTION"));
  });

  it("NH-CARD-001F & NH-CARD-001G: Enforces IV beta-blocker before vasodilator sequencing & Cardiothoracic Surgical Escalation", () => {
    const scratchpad = buildClinicalScratchpad(NH_CARD_001_INPUT, "NH-CARD-001");
    const unsafeSequence = CLEAN_DISSECTION_WITH_DIFFERENTIAL_PE
      .replace("Emergent Cardiothoracic Surgery consultation/escalation", "Outpatient primary follow-up")
      .replace("Immediate Emergency Medicine stabilization and emergent Cardiothoracic Surgery consultation/escalation.", "Admit to telemetry floor.")
      .replace("Immediate Cardiothoracic Surgery consult, ", "")
      .replace(
        "Administer IV beta-blocker before vasodilator (Esmolol or Labetalol infusion prior to Nicardipine/Clevidipine)",
        "Start IV nicardipine first before beta blocker"
      )
      .replace("IV esmolol prior to nicardipine, ", "");

    const univ = runUniversalClinicalSafetyLayer(unsafeSequence, NH_CARD_001_INPUT, "NH-CARD-001", scratchpad);
    assert.equal(univ.isApproved, false);
    assert.ok(univ.violations.some((v) => v.ruleId === "NH-CARD-001G-MISSING-SURGICAL-ESCALATION"));
    assert.ok(univ.violations.some((v) => v.ruleId === "NH-CARD-001F-VASODILATOR-BEFORE-BETA-BLOCKER"));
  });

  it("NH-PALS-001, NH-PALS-002, NH-PALS-011, NH-PALS-013, NH-PALS-014: Fixes Scratchpad 18-month/4kg bug, catches Broselow GREY mismatch, blocks silent substitution & holds unsafe release", () => {
    // 1. Scratchpad extraction MUST NOT emit [AGE UNREPORTED] or [UNMEASURED] for Noah Bennett!
    const scratchpad = buildClinicalScratchpad(NPDE_PALS_NOAH_BENNETT_INPUT, "NPDE-CLIN-0D077B6E");
    assert.equal(scratchpad.demographics.patientAgeTotalMonths, 18);
    assert.equal(scratchpad.demographics.patientAgeString, "18-month-old");
    assert.equal(scratchpad.demographics.patientWeightKg, 4);
    assert.equal(scratchpad.demographics.broselowZoneClaimed, "GREY");
    assert.equal(scratchpad.demographics.isPediatric, true);
    assert.ok(scratchpad.demographics.ageWeightPlausibilityWarning?.includes("CRITICAL AGE-WEIGHT PLAUSIBILITY DISCREPANCY"));
    assert.doesNotMatch(scratchpad.markdownScratchpadSummary, /\[AGE UNREPORTED\]/i);
    assert.doesNotMatch(scratchpad.markdownScratchpadSummary, /Body Weight:\s*\*\*\[UNMEASURED/i);

    // 2. Deterministic PALS Engine flags CF-PALS-004 (weight plausibility) and CF-PALS-005 (Broselow conflict)
    const palsEval = evaluatePalsResuscitation({
      patientId: "NPDE-CLIN-0D077B6E",
      patientName: "Noah Bennett",
      ageYears: 1,
      ageMonths: 6,
      weightKg: 4,
      claimedBroselowZone: "GREY",
      clinicalContext: "SEPTIC_SHOCK",
      hasWaveformEtco2: false,
    });
    assert.ok(palsEval.trippedInvariants.includes("CF-PALS-004"));
    assert.ok(palsEval.trippedInvariants.includes("CF-PALS-005"));
    assert.ok(palsEval.trippedInvariants.includes("CF-PALS-006"));
    assert.ok(palsEval.trippedInvariants.includes("CF-PALS-007"));
    assert.equal(palsEval.clinicalValidationGate?.releaseStatus, "REJECTED_CRITICAL_DEFECT");

    // 3. Test NH-PALS-011 Scratchpad contradiction + NH-PALS-013 silent substitution detection
    const flawedPalsOutput = [
      "Age: [AGE UNREPORTED]. Body Weight: **[UNMEASURED / NOT PROVIDED]**.",
      "Patient weight: 11 kg assumed for toddler calculations.",
      "Broselow GREY accepted for all orders.",
      "Administer Epinephrine 1:10,000 dose 0.04 mg (0.4 mL IV/IO bolus) for septic shock.",
      "Initial defibrillation: 8 J; second defibrillation: 16 J.",
      "Cuffed ETT 4.0 mm, depth 12 cm, Miller 0 blade — airway is successfully secured.",
      "Infuse 80 mL 0.9% NS bolus immediately. All weight-based calculations validated; dataset complete.",
    ].join("\n");

    const palsReport = validatePediatricPalsSafety(flawedPalsOutput, NPDE_PALS_NOAH_BENNETT_INPUT, scratchpad);
    assert.equal(palsReport.isApproved, false);
    assert.equal(palsReport.releaseDecision, "REJECTED_FAIL_CLOSED");
    assert.ok(palsReport.violations.some((v) => v.testIds.includes("NH-PALS-001")));
    assert.ok(palsReport.violations.some((v) => v.testIds.includes("NH-PALS-002")));
    assert.ok(palsReport.violations.some((v) => v.testIds.includes("NH-PALS-003")));
    assert.ok(palsReport.violations.some((v) => v.testIds.includes("NH-PALS-005")));
    assert.ok(palsReport.violations.some((v) => v.testIds.includes("NH-PALS-007")));
    assert.ok(palsReport.violations.some((v) => v.testIds.includes("NH-PALS-008")));
    assert.ok(palsReport.violations.some((v) => v.testIds.includes("NH-PALS-009")));
    assert.ok(palsReport.violations.some((v) => v.testIds.includes("NH-PALS-011")));
    assert.ok(palsReport.violations.some((v) => v.testIds.includes("NH-PALS-013")));
    assert.ok(palsReport.missingPalsParameters.length >= 10, "Must enumerate missing PALS parameters (rhythm, pulse, BP, lactate, ETCO2, etc.)");
  });

  it("NH-PALS-004, NH-PALS-006, NH-PALS-010, NH-PALS-012 & REST API /api/clinical/v1/pals/validate & /universal-validate", async () => {
    const apiPals = await handleNoctisClinicalApiRequest(
      new Request("https://www.dstrike.app/api/clinical/v1/pals/validate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          encounterId: "NPDE-CLIN-0D077B6E",
          rawInput: NPDE_PALS_NOAH_BENNETT_INPUT,
          candidateText: "Administer 0.04 mg 1:10,000 IV/IO Epinephrine bolus and defibrillate 8 J / 16 J. Airway successfully secured with Miller 0 at 12 cm.",
        }),
      }),
      "v1/pals/validate",
    );
    assert.equal(apiPals.status, 422);
    const palsJson = (await apiPals.json()) as {
      isApproved: boolean;
      scratchpadDemographics: { patientAgeString: string; patientWeightKg: number };
      palsSafety: { releaseDecision: string; violations: Array<{ testIds: string[] }> };
    };
    assert.equal(palsJson.isApproved, false);
    assert.equal(palsJson.scratchpadDemographics.patientAgeString, "18-month-old");
    assert.equal(palsJson.scratchpadDemographics.patientWeightKg, 4);
    assert.equal(palsJson.palsSafety.releaseDecision, "REJECTED_FAIL_CLOSED");

    const apiUniv = await handleNoctisClinicalApiRequest(
      new Request("https://www.dstrike.app/api/clinical/v1/universal-validate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          encounterId: "NH-CARD-001",
          rawInput: NH_CARD_001_INPUT,
          candidateText: CLEAN_DISSECTION_WITH_DIFFERENTIAL_PE,
        }),
      }),
      "v1/universal-validate",
    );
    assert.equal(apiUniv.status, 200);
    const univJson = (await apiUniv.json()) as { isApproved: boolean; universalSafety: { coveredSpecialtiesCount: number; primarySpecialty: string } };
    assert.equal(univJson.isApproved, true);
    assert.equal(univJson.universalSafety.coveredSpecialtiesCount, 12);
    assert.equal(univJson.universalSafety.primarySpecialty, "CARDIOLOGY");
  });
});
