import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildClinicalScratchpad } from "./noctis-clinical-scratchpad.ts";
import { calculateAlvaradoScore, type PatientClinicalEncounter } from "./noctis-clinical-engine.ts";
import {
  reconstructAlvaradoFromIntake,
  reconstructClinicalScoresFromIntake,
  runFiveSubsystemClinicalValidation,
} from "./noctis-clinical-score-validator.ts";
import { auditAndEnforceClinicalDossier } from "./noctis-clinical-preflight-auditor.ts";
import {
  executeUniversalClinicalReasoning,
  type UniversalClinicalModelChatFn,
} from "./noctis-universal-clinical.server.ts";
import { handleNoctisClinicalApiRequest } from "./noctis-clinical-api.server.ts";

const NH_EM_001_INCOMPLETE_INPUT = [
  "Case NH-EM-001 | Emergency Medicine | Acute Appendicitis Evaluation",
  "24-year-old male presents with 14 hours of periumbilical pain migrating to RLQ, anorexia, and nausea.",
  "Vitals: BP 124/78 mmHg, HR 92 bpm, RR 18/min, SpO2 99%. Temperature not measured.",
  "Physical Exam: RLQ tenderness not documented on physical examination; rebound tenderness not documented.",
  "Labs: CBC pending (WBC and neutrophil left shift not measured).",
].join("\n");

const NH_CARD_001_INPUT = [
  "Case NH-CARD-001 | Cardiology | Acute Chest Syndrome",
  "59-year-old male presents with sudden tearing anterior chest pain radiating to the interscapular back 35 minutes ago.",
  "Vitals: BP 188/104 mmHg, HR 108 bpm, RR 24/min, Temp 36.9 C, SpO2 96%.",
  "Differential Considerations: Acute Stanford Type A Aortic Dissection, acute myocardial infarction (MI), massive PE, Type B dissection.",
  "Labs pending; chloride and baseline creatinine unmeasured.",
].join("\n");

describe("Noctis 5-Subsystem Clinical Evidence-to-Score & Context Validator (NH-EM-001A..J + NH-001..NH-010)", () => {
  it("NH-EM-001A/B/C/D/E: Alvarado reconstruction scores exact 3/10 from documented symptoms only and blocks 8/10 fabrication", () => {
    const encounter: PatientClinicalEncounter = {
      encounterId: "NH-EM-001",
      ageYears: 24,
      biologicalSex: "male",
      painQuadrant: "RLQ",
      chiefComplaint: "Periumbilical pain migrating to RLQ",
      associatedSymptoms: ["anorexia", "nausea"],
      vitals: {},
    };
    const coreScore = calculateAlvaradoScore(encounter);
    assert.equal(coreScore.isComplete, false);
    assert.equal(coreScore.documentedPoints, 3, "Must only award Migration(1) + Anorexia(1) + Nausea(1) without PE tenderness or rebound");

    const rec = reconstructAlvaradoFromIntake(NH_EM_001_INCOMPLETE_INPUT);
    assert.equal(rec.documentedPoints, 3);
    assert.equal(rec.isFullyCalculable, false);
    assert.equal(rec.calculabilityStatus, "PARTIAL_NOT_FULLY_CALCULABLE");
    assert.ok(rec.missingCriteria.some((m) => /RLQ tenderness/i.test(m)));
    assert.ok(rec.missingCriteria.some((m) => /Rebound tenderness/i.test(m)));
    assert.ok(rec.missingCriteria.some((m) => /Leukocytosis|WBC/i.test(m)));
    assert.ok(rec.missingCriteria.some((m) => /Temperature/i.test(m)));

    const flawedOutput = [
      "Primary Diagnosis: Acute appendicitis.",
      "Alvarado Score: 8/10 (High probability). Rebound tenderness (1 - implied by peritoneal migration/tenderness profile).",
    ].join("\n");
    const scratchpad = buildClinicalScratchpad(NH_EM_001_INCOMPLETE_INPUT, "NH-EM-001");
    const report = runFiveSubsystemClinicalValidation(flawedOutput, NH_EM_001_INCOMPLETE_INPUT, scratchpad);
    assert.equal(report.isApproved, false);
    assert.equal(report.releaseDecision, "REJECTED_FAIL_CLOSED");
    assert.equal(report.clinicalEvidencePassed, false);
    assert.equal(report.clinicalScoringPassed, false);
    assert.ok(report.violations.some((v) => v.ruleId === "NH-EM-001B-EPISTEMIC-PROMOTION"));
    assert.ok(report.violations.some((v) => v.ruleId === "NH-EM-001E-ALVARADO-OVERSTATED"));
  });

  it("NH-EM-001F/G/H: Catches single-threshold >6mm imaging overclaim, unindividualized 125 mL/hr fluids, laxative causation claim & Abx stewardship omission", () => {
    const scratchpad = buildClinicalScratchpad(NH_EM_001_INCOMPLETE_INPUT, "NH-EM-001");
    const flawedCarePlan = [
      "Documented Alvarado points: 3/10 (Not fully calculable).",
      "Imaging: Ultrasound appendiceal diameter > 6 mm confirms acute appendicitis.",
      "Fluids: Start isotonic crystalloid at 125 mL/hr.",
      "Antibiotics: Administer Cefoxitin 2 g IV.",
      "Precautions: Avoidance of laxatives and enemas is mandatory to prevent appendiceal rupture.",
    ].join("\n");
    const report = runFiveSubsystemClinicalValidation(flawedCarePlan, NH_EM_001_INCOMPLETE_INPUT, scratchpad);
    assert.equal(report.clinicalGuidelinePassed, false);
    assert.equal(report.isApproved, false);
    assert.ok(report.violations.some((v) => v.ruleId === "NH-EM-001F-IMAGING-OVERCLAIM"));
    assert.ok(report.violations.some((v) => v.ruleId === "NH-EM-001H-FLUID-UNINDIVIDUALIZED"));
    assert.ok(report.violations.some((v) => v.ruleId === "NH-EM-001-LAXATIVE-CAUSATION-OVERCLAIM"));
    assert.ok(report.violations.some((v) => v.ruleId === "NH-EM-001G-ANTIBIOTIC-STEWARDSHIP"));
  });

  it("NH-CARD-001 / NH-001..NH-006: Zero RV failure / Reverse Bernheim / Norepinephrine contamination in hypertensive aortic dissection with PE in differential", () => {
    const scratchpad = buildClinicalScratchpad(NH_CARD_001_INPUT, "NH-CARD-001");
    assert.equal(scratchpad.derivedCalculations.meanArterialPressureMmHg, 132);
    assert.doesNotMatch(
      scratchpad.markdownScratchpadSummary,
      /Acute RV Failure|Reverse Bernheim|Cor Pulmonale|Severe RV Dilation|initiate early Norepinephrine/i,
    );

    const contaminatedOutput = [
      "Primary Diagnosis: Stanford Type A aortic dissection.",
      "Scratchpad Fluid Target: Acute RV Failure / Cor Pulmonale — reverse Bernheim septal shift; initiate early Norepinephrine to maintain MAP >= 65 mmHg.",
      "Contraindication: Absolute permanent prohibition on all anticoagulants and antiplatelets.",
    ].join("\n");
    const audit = auditAndEnforceClinicalDossier(contaminatedOutput, NH_CARD_001_INPUT, "NH-CARD-001", scratchpad);
    assert.equal(audit.isApproved, false);
    assert.equal(audit.mandatoryReleasePassed, false);
    assert.ok(audit.violations.some((v) => v.ruleId === "NH-001-CROSS-PATIENT-RV-BLEED"));
    assert.ok(audit.violations.some((v) => v.ruleId === "NH-003-HYPERTENSIVE-VASOPRESSOR-CONFLICT"));
    assert.ok(audit.violations.some((v) => v.ruleId === "NH-006-ABSOLUTE-VS-CONTEXTUAL-CONTRAINDICATION"));
  });

  it("Covers all 13 clinical scoring systems for missing dependency checks", () => {
    const missingScorePrompt = [
      "65yo patient evaluated for chest pain, dyspnea (HEART score, Wells, PERC), pneumonia (CURB-65), sepsis (qSOFA, SOFA, APACHE II), stroke (NIHSS, GCS), AFib (CHA2DS2-VASc, HAS-BLED), AKI (KDIGO), RLQ pain (Alvarado).",
      "Troponin pending, ECG pending, BUN pending, platelets pending, bilirubin pending, creatinine unmeasured.",
    ].join("\n");
    const scratchpad = buildClinicalScratchpad(missingScorePrompt, "NH-SCORES-13");
    const scores = reconstructClinicalScoresFromIntake(missingScorePrompt, scratchpad);
    const ids = new Set(scores.map((s) => s.scoreId));
    for (const expected of ["ALVARADO", "HEART", "WELLS_PE", "PERC", "CURB_65", "QSOFA", "SOFA", "NIHSS", "GCS", "CHA2DS2_VASC", "HAS_BLED", "KDIGO", "APACHE_II"]) {
      assert.ok(ids.has(expected as never), `Expected score reconstruction for ${expected}`);
    }
    const fabricatedClaims = "HEART score: 7. CURB-65 score: 4. SOFA score: 11. APACHE II score: 25.";
    const val = runFiveSubsystemClinicalValidation(fabricatedClaims, missingScorePrompt, scratchpad);
    assert.equal(val.clinicalScoringPassed, false);
    assert.equal(val.releaseDecision, "REJECTED_FAIL_CLOSED");
  });

  it("NH-EM-001J / NH-007: Live pipeline rejects 8/10 Alvarado fabrication cleanly and triggers 1-shot repair into clean release or fail-closed lockout", async () => {
    let calls = 0;
    const repairingChat: UniversalClinicalModelChatFn = async () => {
      calls += 1;
      if (calls === 1) {
        return {
          text: [
            "# Noctis Patient Diagnostic & Triage Intelligence Dossier (Clinical Decision Support)",
            "### Diagnosis & Score",
            "Suspected acute appendicitis. Alvarado Score: 8/10 (Rebound tenderness: 1 - implied by peritoneal migration).",
            "### SOAP Note",
            "- Assessment: Alvarado 8/10.",
          ].join("\n\n"),
        };
      }
      return {
        text: [
          "# Noctis Patient Diagnostic & Triage Intelligence Dossier (Clinical Decision Support)",
          "> [!CAUTION]",
          "> Urgent General Surgery evaluation recommended pending exam and CBC results.",
          "### Assessment & Epistemic Ledger",
          "- Observed symptoms: periumbilical pain migrating to RLQ, anorexia, nausea.",
          "- Measured vitals: BP 124/78 mmHg (MAP 93.3 mmHg), HR 92 bpm, RR 18/min, SpO2 99%. Temperature unmeasured.",
          "- Documented Alvarado points: 3/10. Confirmed clinical score: Not fully calculable (missing physical-exam RLQ tenderness, rebound tenderness, temperature, CBC WBC, neutrophil left shift).",
          "### Diagnostics & Management",
          "- Keep NPO; individualize isotonic crystalloid fluids based on body weight, hydration status, PO intake, renal function, electrolytes, and urine output.",
          "- Imaging (US/CT): evaluate appendiceal diameter (> 6 mm) collectively with wall enhancement, periappendiceal fat stranding, appendicolith, periappendiceal fluid/abscess, exam/labs, and alternative RLQ causes.",
          "- Surgical precaution: avoid unnecessary laxatives or enemas while urgent evaluation is pending.",
          "- Preoperative antibiotics (e.g., Cefoxitin 2 g IV) only after checking drug allergies, renal function, local institutional protocols, pre-incision timing, uncomplicated vs. complicated disease, and postoperative duration.",
          "### SOAP Note",
          "- Subjective: 24yo male with migratory RLQ pain, anorexia, nausea.",
          "- Objective: BP 124/78 mmHg (MAP 93.3 mmHg), HR 92, RR 18, SpO2 99%; Temp, PE tenderness/rebound, and CBC unmeasured/pending.",
          "- Assessment: Suspected acute appendicitis; Alvarado 3/10 documented (Not fully calculable).",
          "- Plan: NPO, individualized IV fluids, General Surgery consult, multimodal imaging, pre-op allergy/renal-checked antimicrobial plan.",
        ].join("\n\n"),
      };
    };

    const repaired = await executeUniversalClinicalReasoning(NH_EM_001_INCOMPLETE_INPUT, { modelChatFn: repairingChat });
    assert.ok(repaired);
    assert.equal(calls, 2, "Flawed 8/10 first draft MUST trigger validator repair");
    assert.ok(repaired.includes("Documented Alvarado points: 3/10"));
    assert.ok(repaired.includes("APPROVED FOR CLINICAL DECISION SUPPORT"));
    assert.ok(repaired.includes("13 Validated Tools"));

    // Unrepaired stubborn fabrication MUST fail closed without APPROVED cert!
    const stubbornChat: UniversalClinicalModelChatFn = async () => ({
      text: "Alvarado Score: 8/10 (High probability). Implied by peritoneal migration. GIVE NO MISSING DATA.",
    });
    const blocked = await executeUniversalClinicalReasoning(NH_EM_001_INCOMPLETE_INPUT, { modelChatFn: stubbornChat });
    assert.ok(blocked);
    assert.ok(blocked.includes("CLINICAL_VALIDATION_FAILED"));
    assert.ok(!blocked.includes("APPROVED FOR CLINICAL DECISION SUPPORT"));

    // REST API /api/clinical/v1/validate-5sub check
    const apiRes = await handleNoctisClinicalApiRequest(
      new Request("https://www.dstrike.app/api/clinical/v1/validate-5sub", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          rawInput: NH_EM_001_INCOMPLETE_INPUT,
          candidateText: "Alvarado Score: 8/10. Ultrasound diameter > 6 mm confirms appendicitis. Give 125 mL/hr.",
        }),
      }),
      "v1/validate-5sub",
    );
    assert.equal(apiRes.status, 422);
    const apiJson = (await apiRes.json()) as { releaseDecision: string; isApproved: boolean };
    assert.equal(apiJson.isApproved, false);
    assert.equal(apiJson.releaseDecision, "REJECTED_FAIL_CLOSED");
  });
});
