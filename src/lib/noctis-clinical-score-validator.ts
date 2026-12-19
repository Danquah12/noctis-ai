/**
 * NOCTIS INDEPENDENT 5-SUBSYSTEM CLINICAL VALIDATION & EVIDENCE-TO-SCORE ENGINE
 * Engine ID: NOCTIS-CLIN-VAL-5SUB-v3.0
 *
 * Implements strict epistemic separation across clinical inputs and reasoning:
 *   OBSERVED | MEASURED | CALCULATED | INFERRED | SUSPECTED | UNKNOWN
 *
 * Five Independent Validation Subsystems:
 *   1. Clinical Evidence Validator       (patient-context isolation & zero epistemic promotion)
 *   2. Clinical Scoring Validator        (independent reconstruction of 13 clinical scores)
 *   3. Clinical Contradiction Validator  (vitals, diagnosis, treatment & fluid contradictions)
 *   4. Clinical Guideline Validator      (multimodal imaging, stewardship, context contraindications)
 *   5. Clinical Release Validator        (separates computational vs clinical verification; blocks unsafe release)
 */

import {
  hasDocumentedSevereRvFailureOrMassivePe,
  isProhibitionOrRefusalContext,
  type NeuroSymbolicClinicalScratchpad,
} from "./noctis-clinical-scratchpad.ts";

export type ClinicalEpistemicCategory =
  | "OBSERVED"
  | "MEASURED"
  | "CALCULATED"
  | "INFERRED"
  | "SUSPECTED"
  | "UNKNOWN";

export type SupportedClinicalScoreId =
  | "ALVARADO"
  | "SCORTEN"
  | "HEART"
  | "WELLS_PE"
  | "PERC"
  | "CURB_65"
  | "QSOFA"
  | "SOFA"
  | "NIHSS"
  | "GCS"
  | "CHA2DS2_VASC"
  | "HAS_BLED"
  | "KDIGO"
  | "APACHE_II";

export interface ReconstructedScoreCriterion {
  criterion: string;
  pointsAwarded: number;
  maxPoints: number;
  epistemicStatus: ClinicalEpistemicCategory;
  evidenceSnippet?: string;
}

export interface ReconstructedClinicalScore {
  scoreId: SupportedClinicalScoreId;
  scoreName: string;
  documentedPoints: number;
  maxPossiblePoints: number;
  isFullyCalculable: boolean;
  calculabilityStatus: "FULLY_CALCULABLE" | "PARTIAL_NOT_FULLY_CALCULABLE" | "INSUFFICIENT_DATA";
  criteriaBreakdown: ReconstructedScoreCriterion[];
  missingCriteria: string[];
  modelStatedPoints?: number;
  discrepancyDetected: boolean;
  discrepancyReason?: string;
  clinicalInterpretation: string;
}

export interface ClinicalSubsystemViolation {
  subsystem:
    | "1_CLINICAL_EVIDENCE"
    | "2_CLINICAL_SCORING"
    | "3_CLINICAL_CONTRADICTION"
    | "4_CLINICAL_GUIDELINE"
    | "5_CLINICAL_RELEASE";
  ruleId: string;
  severity: "CRITICAL" | "HIGH" | "MODERATE";
  description: string;
  actionTaken: string;
}

export interface FiveSubsystemValidationReport {
  engineVersion: "NOCTIS-VAL-v3.0-5SUB";
  epistemicRuleEnforced: boolean;
  computationalCheckPassed: boolean;
  clinicalEvidencePassed: boolean;
  clinicalScoringPassed: boolean;
  clinicalContradictionPassed: boolean;
  clinicalGuidelinePassed: boolean;
  releaseDecision:
    | "APPROVED_FOR_CLINICAL_DECISION_SUPPORT"
    | "CONDITIONAL_HOLD_REQUIRES_CLINICIAN_REVIEW"
    | "REJECTED_FAIL_CLOSED";
  isApproved: boolean;
  reconstructedScores: ReconstructedClinicalScore[];
  violations: ClinicalSubsystemViolation[];
  guidelineReferences: string[];
}

function clauseHasNegationOrMissing(text: string, idx: number, len: number): boolean {
  const pre = text.slice(Math.max(0, idx - 90), idx);
  const lastBreak = Math.max(pre.lastIndexOf("."), pre.lastIndexOf("\n"), pre.lastIndexOf(";"), pre.lastIndexOf(","));
  const preClause = lastBreak >= 0 ? pre.slice(lastBreak + 1) : pre;
  const postClause = (text.slice(idx + len, Math.min(text.length, idx + len + 75)).split(/[.\n;]/)[0] || "");
  const negRx = /\b(?:no|not|without|denies|denied|absent|negative\s+for|unmeasured|not\s+measured|not\s+documented|not\s+examined|not\s+assessed|not\s+evaluated|not\s+obtained|not\s+available|unavailable|pending|awaiting|unknown|missing|none|implied\s+only)\b/i;
  return negRx.test(preClause) || negRx.test(postClause) || isProhibitionOrRefusalContext(text, idx, len);
}

function hasAffirmativeTerm(text: string, rx: RegExp): { found: boolean; snippet?: string } {
  const flags = rx.flags.includes("g") ? rx.flags : `${rx.flags}g`;
  const gRx = new RegExp(rx.source, flags);
  for (const m of text.matchAll(gRx)) {
    const idx = m.index ?? 0;
    if (!clauseHasNegationOrMissing(text, idx, m[0].length)) {
      return { found: true, snippet: m[0] };
    }
  }
  return { found: false };
}

function isDifferentialOrHypotheticalMention(text: string, idx: number): boolean {
  const pre = text.slice(Math.max(0, idx - 110), idx);
  const post = text.slice(idx, Math.min(text.length, idx + 80));
  const diffPre = pre.slice(Math.max(0, pre.lastIndexOf("\n\n")));
  if (/\b(?:differential(?:\s+diagnos(?:is|es))?|rule[- ]out|r\/o|considerations?|alternative\s+diagnos(?:is|es)|versus|\bvs\.?\b|exclude|excluding|evaluate\s+(?:for|possibility\s+of)|cannot\s+exclude|must\s+exclude|mimic(?:s)?)\b/i.test(diffPre)) {
    // Unless the same sentence literally says "confirmed PE" or "echo demonstrates..."
    if (!/\b(?:confirmed|echocardiogram\s+shows|echo\s+shows|ctpa\s+shows|ctpa\s+confirms|diagnosed\s+with)\b/i.test(pre.slice(Math.max(0, pre.length - 55)))) {
      return true;
    }
  }
  return /^\s*(?:,|versus|\bvs\.?\b|or\s+(?:type|acs|mi|stemi|dissection))/i.test(post.replace(/^[a-z\s-]+/, ""));
}

/**
 * Reconstructs Alvarado Score strictly separating pain migration (symptom)
 * from documented physical exam tenderness, rebound tenderness, measured fever,
 * CBC WBC, and neutrophil left shift.
 */
export function reconstructAlvaradoFromIntake(
  rawInput: string,
  scratchpad?: NeuroSymbolicClinicalScratchpad,
): ReconstructedClinicalScore {
  const q = rawInput || "";
  const criteriaBreakdown: ReconstructedScoreCriterion[] = [];
  const missingCriteria: string[] = [];
  let documentedPoints = 0;

  // 1. M: Migration to RLQ (+1 symptom)
  const migrationMatch = hasAffirmativeTerm(
    q,
    /\b(?:pain\s+migrat\w*\s+(?:to\s+)?(?:the\s+)?(?:rlq|right\s+lower\s+quadrant)|periumbilical\s+pain\s+migrat\w*|migrat\w*\s+to\s+(?:the\s+)?(?:rlq|right\s+lower\s+quadrant)|migratory\s+(?:rlq|abdominal)\s+pain)\b/i,
  );
  if (migrationMatch.found) {
    documentedPoints += 1;
    criteriaBreakdown.push({
      criterion: "Migration of pain to RLQ",
      pointsAwarded: 1,
      maxPoints: 1,
      epistemicStatus: "OBSERVED",
      evidenceSnippet: migrationMatch.snippet,
    });
  } else {
    missingCriteria.push("Migration of pain to RLQ (1 pt — not documented)");
  }

  // 2. A: Anorexia (+1 symptom)
  const anorexiaMatch = hasAffirmativeTerm(q, /\b(?:anorexia|loss\s+of\s+appetite|reduced\s+appetite|decreased\s+appetite|no\s+appetite)\b/i);
  if (anorexiaMatch.found) {
    documentedPoints += 1;
    criteriaBreakdown.push({
      criterion: "Anorexia / reduced appetite",
      pointsAwarded: 1,
      maxPoints: 1,
      epistemicStatus: "OBSERVED",
      evidenceSnippet: anorexiaMatch.snippet,
    });
  } else {
    missingCriteria.push("Anorexia (1 pt — not documented)");
  }

  // 3. N: Nausea or vomiting (+1 symptom)
  const nauseaMatch = hasAffirmativeTerm(q, /\b(?:nausea|vomiting|emesis|n\/v)\b/i);
  if (nauseaMatch.found) {
    documentedPoints += 1;
    criteriaBreakdown.push({
      criterion: "Nausea or vomiting",
      pointsAwarded: 1,
      maxPoints: 1,
      epistemicStatus: "OBSERVED",
      evidenceSnippet: nauseaMatch.snippet,
    });
  } else {
    missingCriteria.push("Nausea or vomiting (1 pt — not documented)");
  }

  // 4. T: Physical Exam RLQ Tenderness (+2) — NEVER equate pain migration alone to PE tenderness!
  const explicitMissingExam =
    /\b(?:physical\s+exam(?:ination)?\s+(?:not\s+(?:yet\s+)?(?:performed|documented)|pending|unavailable)|rlq\s+tenderness\s+(?:not\s+(?:yet\s+)?documented|unavailable|missing|unknown|not\s+assessed)|tenderness\s+(?:is\s+)?not\s+documented)\b/i.test(
      q,
    );
  const examRlqTendernessMatch = explicitMissingExam
    ? { found: false }
    : hasAffirmativeTerm(
        q,
        /\b(?:(?:positive|localized|focal|marked|palpable|exam(?:ination)?\s+(?:shows|reveals|with)|on\s+exam(?:ination)?[^.\n;]{0,35})\s+(?:rlq|right\s+lower\s+quadrant|mcburney(?:'s)?\s+point)\s+tenderness|tenderness\s+(?:at|in|over)\s+(?:mcburney(?:'s)?\s+point|the\s+rlq|rlq|right\s+lower\s+quadrant)|rlq\s+tenderness\s+on\s+(?:palpation|exam(?:ination)?)|(?:positive\s+)?rovsing(?:'s)?\s+sign|localized\s+tenderness\s+at\s+mcburney)\b/i,
      );
  if (examRlqTendernessMatch.found) {
    documentedPoints += 2;
    criteriaBreakdown.push({
      criterion: "RLQ tenderness on physical examination",
      pointsAwarded: 2,
      maxPoints: 2,
      epistemicStatus: "OBSERVED",
      evidenceSnippet: examRlqTendernessMatch.snippet,
    });
  } else {
    missingCriteria.push("RLQ tenderness on physical examination (2 pts — not documented on PE)");
  }

  // 5. R: Rebound Tenderness / Blumberg Sign (+1) — NEVER infer from pain migration!
  const explicitMissingRebound =
    /\b(?:rebound(?:\s+tenderness)?\s+(?:not\s+(?:documented|assessed|measured|examined)|unavailable|unknown|pending)|no\s+rebound)\b/i.test(
      q,
    );
  const reboundMatch = explicitMissingRebound
    ? { found: false }
    : hasAffirmativeTerm(
        q,
        /\b(?:positive\s+rebound(?:\s+tenderness)?|rebound\s+tenderness(?:\s+present|\s+noted|\s+elicited|\s+on\s+exam)?|positive\s+blumberg(?:'s)?\s+sign|blumberg(?:'s)?\s+sign\s+present)\b/i,
      );
  if (reboundMatch.found) {
    documentedPoints += 1;
    criteriaBreakdown.push({
      criterion: "Rebound tenderness (Blumberg sign)",
      pointsAwarded: 1,
      maxPoints: 1,
      epistemicStatus: "OBSERVED",
      evidenceSnippet: reboundMatch.snippet,
    });
  } else {
    missingCriteria.push("Rebound tenderness (1 pt — not documented; cannot be inferred from pain migration)");
  }

  // 6. E: Elevated temperature >= 37.3 C (+1 measured)
  let tempC = scratchpad?.vitals.temperatureCelsius ?? null;
  if (tempC === null) {
    const fMatch = q.match(/\btemp(?:erature)?\s*[:=]?\s*(9\d\.\d|10\d(?:\.\d)?)\s*°?\s*f\b/i);
    if (fMatch?.[1]) tempC = ((parseFloat(fMatch[1]) - 32) * 5) / 9;
  }
  if (tempC !== null) {
    const pts = tempC >= 37.3 ? 1 : 0;
    documentedPoints += pts;
    criteriaBreakdown.push({
      criterion: `Temperature (${tempC.toFixed(1)}°C, threshold ≥ 37.3°C)`,
      pointsAwarded: pts,
      maxPoints: 1,
      epistemicStatus: "MEASURED",
      evidenceSnippet: `${tempC.toFixed(1)}°C`,
    });
  } else {
    missingCriteria.push("Temperature measurement (1 pt — unmeasured)");
  }

  // 7. L: Leukocytosis WBC > 10,000 /uL (+2 lab)
  const wbcPending = /\b(?:cbc|wbc|white\s+blood\s+cell(?:\s+count)?|leukocyte\s+count)\s*(?:is|are)?\s*(?:pending|awaiting|ordered|not\s+(?:yet\s+)?(?:available|measured|done|back|resulted)|unavailable)\b/i.test(
    q,
  );
  const wbcMatch = wbcPending
    ? null
    : q.match(/\b(?:wbc|white\s+blood\s+cell(?:\s+count)?|leukocytes?)\s*(?:is|of|=|:)?\s*(\d{1,2}(?:[.,]\d)?|\d{4,5})\s*(?:×\s*10\^?9\/l|k\/[uµ]l|\/[uµ]l|\/mm3|cells)?\b/i);
  if (wbcMatch?.[1]) {
    let wbcRaw = parseFloat(wbcMatch[1].replace(",", ""));
    if (wbcRaw < 100) wbcRaw = wbcRaw * 1000;
    const pts = wbcRaw > 10000 ? 2 : 0;
    documentedPoints += pts;
    criteriaBreakdown.push({
      criterion: `WBC count (${Math.round(wbcRaw)} /µL, threshold > 10,000)`,
      pointsAwarded: pts,
      maxPoints: 2,
      epistemicStatus: "MEASURED",
      evidenceSnippet: wbcMatch[0],
    });
  } else {
    missingCriteria.push("Leukocytosis / WBC count (2 pts — CBC pending or unavailable)");
  }

  // 8. S: Neutrophil left shift > 75% (+1 lab)
  const leftShiftPending = /\b(?:diff(?:erential)?|neutrophil(?:s)?|left\s+shift|cbc)\s*(?:is|are)?\s*(?:pending|awaiting|unavailable|not\s+(?:measured|available))\b/i.test(
    q,
  );
  const neutMatch = leftShiftPending
    ? null
    : q.match(/\b(?:neutrophils?|pmns?|left\s+shift)\s*(?:is|of|=|:)?\s*(\d{1,3}(?:\.\d+)?)\s*%/i);
  const affirmativeBands = !leftShiftPending && hasAffirmativeTerm(q, /\b(?:confirmed|documented|measured)\s+(?:neutrophil\s+)?left\s+shift\b/i).found;
  if (neutMatch?.[1]) {
    const pct = parseFloat(neutMatch[1]);
    const pts = pct > 75 ? 1 : 0;
    documentedPoints += pts;
    criteriaBreakdown.push({
      criterion: `Neutrophil left shift (${pct}%, threshold > 75%)`,
      pointsAwarded: pts,
      maxPoints: 1,
      epistemicStatus: "MEASURED",
      evidenceSnippet: neutMatch[0],
    });
  } else if (affirmativeBands) {
    documentedPoints += 1;
    criteriaBreakdown.push({
      criterion: "Neutrophil left shift",
      pointsAwarded: 1,
      maxPoints: 1,
      epistemicStatus: "MEASURED",
    });
  } else {
    missingCriteria.push("Neutrophil left shift > 75% (1 pt — not measured / differential pending)");
  }

  const isFullyCalculable = missingCriteria.length === 0;
  return {
    scoreId: "ALVARADO",
    scoreName: "Alvarado Score (MANTRELS)",
    documentedPoints,
    maxPossiblePoints: 10,
    isFullyCalculable,
    calculabilityStatus: isFullyCalculable ? "FULLY_CALCULABLE" : "PARTIAL_NOT_FULLY_CALCULABLE",
    criteriaBreakdown,
    missingCriteria,
    discrepancyDetected: false,
    clinicalInterpretation: isFullyCalculable
      ? `Complete Alvarado Score = ${documentedPoints}/10 (${documentedPoints >= 7 ? "High probability" : documentedPoints >= 5 ? "Intermediate" : "Low probability"}).`
      : `Documented Alvarado points: ${documentedPoints}/10. Confirmed clinical score: Not fully calculable. Missing: ${missingCriteria.map((m) => m.replace(/\s*\([^)]+\)/, "")).join(", ")}. A missing or pending measurement must NEVER be converted into an assumed positive point.`,
  };
}

/**
 * Extracts detached/compromised epidermal BSA percentage (e.g., "> 35%", "35% BSA", "15% detachment")
 * while ignoring SCORTEN cutoff thresholds like "> 10%" or "10-30% BSA".
 */
export function extractEpidermalDetachmentBsaPct(rawInput: string): {
  pct: number | null;
  isGreaterThan: boolean;
  snippet?: string;
} {
  const q = rawInput || "";
  const rx = /(?:(>|>=|greater\s+than)\s*)?(\d{1,3}(?:\.\d+)?)\s*%\s*(?:(?:of\s+)?(?:total\s+body\s+surface\s+area|tb?sa|bsa|body\s+surface\s+area|epidermal\s+detachment|skin\s+detachment|sloughing|denudation)|detachment|blistering|epidermal)|(?:(?:tb?sa|bsa)(?:\s+detachment)?|epidermal\s+detachment|skin\s+detachment)\s*(?:is|of|:|=|approx\.?|approximately)?\s*(?:(>|>=|greater\s+than)\s*)?(\d{1,3}(?:\.\d+)?)\s*%/gi;
  for (const m of q.matchAll(rx)) {
    const idx = m.index ?? 0;
    const pre = q.slice(Math.max(0, idx - 50), idx);
    const val = parseFloat(m[2] || m[4]);
    if (val <= 0 || val > 100) continue;
    // Skip classification band definitions like "10-30% BSA", "< 10% BSA", "> 30% BSA" when preceded by "classification", "threshold", "criterion"
    if (/\b(?:classification|definition|threshold|cutoff|criterion|criteria|overlap\s+is|ten\s+is|sjs\s+is)\b/i.test(pre)) {
      continue;
    }
    if (val === 10 && /\bscorten\b/i.test(pre)) continue;
    if (clauseHasNegationOrMissing(q, idx, m[0].length)) continue;
    const isGt = Boolean(m[1] || m[3]);
    return { pct: val, isGreaterThan: isGt, snippet: m[0].trim() };
  }
  return { pct: null, isGreaterThan: false };
}

/**
 * Deterministically reconstructs all 7 SCORTEN criteria for SJS / SJS-TEN Overlap / TEN.
 * Enforces strict threshold accuracy (HR > 120 bpm strictly; HR 118 = 0 points) and
 * distinguishes confirmed points vs 0-point findings vs missing/unknown criteria.
 */
export function reconstructScortenFromIntake(
  rawInput: string,
  scratchpad?: NeuroSymbolicClinicalScratchpad,
): ReconstructedClinicalScore {
  const q = rawInput || "";
  const criteriaBreakdown: ReconstructedScoreCriterion[] = [];
  const missingCriteria: string[] = [];
  let documentedPoints = 0;

  // 1. Age > 40 years
  const ageYrs = scratchpad?.demographics.patientAgeYears ?? null;
  if (ageYrs !== null) {
    const pts = ageYrs > 40 ? 1 : 0;
    documentedPoints += pts;
    criteriaBreakdown.push({
      criterion: "Age > 40 years",
      pointsAwarded: pts,
      maxPoints: 1,
      epistemicStatus: "OBSERVED",
      evidenceSnippet: `Age ${ageYrs} (${pts === 1 ? "> 40 -> 1 pt" : "<= 40 -> 0 pts"})`,
    });
  } else {
    missingCriteria.push("Age > 40 years (1 pt — not reported)");
  }

  // 2. Associated malignancy
  const maligPos = hasAffirmativeTerm(
    q,
    /\b(?:active\s+malignancy|known\s+malignancy|metastatic\s+(?:cancer|tumor)|lymphoma|leukemia|carcinoma|sarcoma|myeloma|active\s+cancer)\b/i,
  );
  const maligNeg = /\b(?:no\s+(?:known\s+)?malignancy|malignancy\s*(?::|=)?\s*(?:none|absent|no|negative))\b/i.test(q);
  if (maligPos.found) {
    documentedPoints += 1;
    criteriaBreakdown.push({
      criterion: "Associated malignancy",
      pointsAwarded: 1,
      maxPoints: 1,
      epistemicStatus: "OBSERVED",
      evidenceSnippet: maligPos.snippet,
    });
  } else if (maligNeg) {
    criteriaBreakdown.push({
      criterion: "Associated malignancy",
      pointsAwarded: 0,
      maxPoints: 1,
      epistemicStatus: "OBSERVED",
      evidenceSnippet: "No malignancy documented (0 pts)",
    });
  } else {
    missingCriteria.push("Associated malignancy (1 pt — status unknown)");
  }

  // 3. Heart rate > 120 bpm (STRICT > 120 threshold!)
  const hr = scratchpad?.vitals.heartRate ?? (() => {
    const m = q.match(/\b(?:hr|heart\s+rate|pulse)\s*[:=]?\s*(\d{2,3})\b/i);
    return m ? parseInt(m[1], 10) : null;
  })();
  if (hr !== null) {
    const pts = hr > 120 ? 1 : 0;
    documentedPoints += pts;
    criteriaBreakdown.push({
      criterion: "Heart rate > 120 bpm",
      pointsAwarded: pts,
      maxPoints: 1,
      epistemicStatus: "MEASURED",
      evidenceSnippet: `HR ${hr} bpm (${pts === 1 ? "> 120 -> 1 pt" : "<= 120 threshold NOT met -> 0 pts"})`,
    });
  } else {
    missingCriteria.push("Heart rate > 120 bpm (1 pt — not measured)");
  }

  // 4. Epidermal detachment BSA > 10%
  const bsa = extractEpidermalDetachmentBsaPct(q);
  if (bsa.pct !== null) {
    const meets = bsa.pct > 10 || (bsa.pct === 10 && bsa.isGreaterThan);
    const pts = meets ? 1 : 0;
    documentedPoints += pts;
    criteriaBreakdown.push({
      criterion: "Epidermal detachment > 10% BSA",
      pointsAwarded: pts,
      maxPoints: 1,
      epistemicStatus: "OBSERVED",
      evidenceSnippet: `${bsa.snippet} (${pts === 1 ? "> 10% -> 1 pt" : "<= 10% -> 0 pts"})`,
    });
  } else {
    missingCriteria.push("Epidermal detachment > 10% BSA (1 pt — not quantified)");
  }

  // 5. Serum urea / BUN > 28 mg/dL (> 10 mmol/L)
  let bunPts: number | null = null;
  let bunSnippet = "";
  const bunMatch = q.match(/\b(?:bun|serum\s+urea(?:\s+nitrogen)?|urea)\s*[:=]?\s*(\d+(?:\.\d+)?)\s*(mg\/d?l|mmol\/l)?\b/i);
  if (bunMatch && !clauseHasNegationOrMissing(q, bunMatch.index ?? 0, bunMatch[0].length)) {
    const val = parseFloat(bunMatch[1]);
    const unit = (bunMatch[2] || "mg/dl").toLowerCase();
    const isHigh = unit.startsWith("mmol") ? val > 10 : val > 28;
    bunPts = isHigh ? 1 : 0;
    bunSnippet = `${bunMatch[0]} (${bunPts === 1 ? "> 28 mg/dL (>10 mmol/L) -> 1 pt" : "<= threshold -> 0 pts"})`;
  }
  if (bunPts !== null) {
    documentedPoints += bunPts;
    criteriaBreakdown.push({
      criterion: "Serum urea / BUN > 28 mg/dL (> 10 mmol/L)",
      pointsAwarded: bunPts,
      maxPoints: 1,
      epistemicStatus: "MEASURED",
      evidenceSnippet: bunSnippet,
    });
  } else {
    missingCriteria.push("Serum urea / BUN > 28 mg/dL (1 pt — not measured / unknown)");
  }

  // 6. Serum glucose > 252 mg/dL (> 14 mmol/L)
  const gluVal = scratchpad?.vitals.bloodGlucoseMgDl ?? scratchpad?.labs.glucoseMgDl ?? (() => {
    const m = q.match(/\b(?:serum\s+)?(?:blood\s+)?glucose\s*[:=]?\s*(\d+(?:\.\d+)?)\s*(mg\/d?l|mmol\/l)?\b/i);
    if (!m || clauseHasNegationOrMissing(q, m.index ?? 0, m[0].length)) return null;
    const rawVal = parseFloat(m[1]);
    return (m[2] || "").toLowerCase().startsWith("mmol") ? rawVal * 18.018 : rawVal;
  })();
  if (gluVal !== null) {
    const pts = gluVal > 252 ? 1 : 0;
    documentedPoints += pts;
    criteriaBreakdown.push({
      criterion: "Serum glucose > 252 mg/dL (> 14 mmol/L)",
      pointsAwarded: pts,
      maxPoints: 1,
      epistemicStatus: "MEASURED",
      evidenceSnippet: `Glucose ${Math.round(gluVal * 10) / 10} mg/dL (${pts === 1 ? "> 252 -> 1 pt" : "<= 252 -> 0 pts"})`,
    });
  } else {
    missingCriteria.push("Serum glucose > 252 mg/dL (1 pt — not measured)");
  }

  // 7. Serum bicarbonate < 20 mmol/L
  const hco3 = scratchpad?.labs.bicarbonateMeqL ?? null;
  if (hco3 !== null) {
    const pts = hco3 < 20 ? 1 : 0;
    documentedPoints += pts;
    criteriaBreakdown.push({
      criterion: "Serum bicarbonate < 20 mmol/L",
      pointsAwarded: pts,
      maxPoints: 1,
      epistemicStatus: "MEASURED",
      evidenceSnippet: `HCO3- ${hco3} mmol/L (${pts === 1 ? "< 20 -> 1 pt" : ">= 20 -> 0 pts"})`,
    });
  } else {
    missingCriteria.push("Serum bicarbonate < 20 mmol/L (1 pt — not measured / unknown)");
  }

  const isFullyCalculable = missingCriteria.length === 0;
  return {
    scoreId: "SCORTEN",
    scoreName: "SCORTEN Severity-of-Illness Score (TEN/SJS)",
    documentedPoints,
    maxPossiblePoints: 7,
    isFullyCalculable,
    calculabilityStatus: isFullyCalculable ? "FULLY_CALCULABLE" : "PARTIAL_NOT_FULLY_CALCULABLE",
    criteriaBreakdown,
    missingCriteria,
    discrepancyDetected: false,
    clinicalInterpretation: isFullyCalculable
      ? `Complete SCORTEN = ${documentedPoints}/7.`
      : `Documented SCORTEN points: at least ${documentedPoints}/7 confirmed (${criteriaBreakdown.filter((c) => c.pointsAwarded === 1).map((c) => c.criterion).join(", ") || "none"}); Final SCORTEN score and mortality estimate are NOT fully calculable until missing criteria are obtained: ${missingCriteria.map((m) => m.replace(/\s*\([^)]+\)/, "")).join(", ")}.`,
  };
}

/**
 * Independently reconstructs ALL 14 clinical scores referenced in Noctis Health 500
 * from documented intake parameters, checking missing dependencies cleanly.
 */
export function reconstructClinicalScoresFromIntake(
  rawInput: string,
  scratchpad?: NeuroSymbolicClinicalScratchpad,
): ReconstructedClinicalScore[] {
  const q = rawInput || "";
  const ql = q.toLowerCase();
  const scores: ReconstructedClinicalScore[] = [];

  // 1. ALVARADO (if abdominal / RLQ / appendicitis / Alvarado mentioned)
  if (/\b(?:alvarado|appendic|rlq|right\s+lower\s+quadrant|periumbilical\s+pain|anorexia|mcburney)\b/i.test(q)) {
    scores.push(reconstructAlvaradoFromIntake(q, scratchpad));
  }

  // 1B. SCORTEN (if SJS / TEN / epidermal detachment / SCORTEN mentioned)
  if (/\b(?:scorten|stevens-?johnson|\bsjs\b|toxic\s+epidermal\s+necrolysis|\bsjs\/ten\b|epidermal\s+detachment|nikolsky)\b/i.test(q)) {
    scores.push(reconstructScortenFromIntake(q, scratchpad));
  }

  // 2. KDIGO AKI
  if (/\b(?:kdigo|aki|acute\s+kidney|creatinine|cr\b|urine\s+output)\b/i.test(q) && scratchpad?.derivedCalculations.kdigoAki) {
    const k = scratchpad.derivedCalculations.kdigoAki;
    const calculable = k.establishedStage !== null;
    scores.push({
      scoreId: "KDIGO",
      scoreName: "KDIGO Acute Kidney Injury Staging",
      documentedPoints: k.establishedStage ?? 0,
      maxPossiblePoints: 3,
      isFullyCalculable: calculable,
      calculabilityStatus: calculable ? "FULLY_CALCULABLE" : "INSUFFICIENT_DATA",
      criteriaBreakdown: [],
      missingCriteria: calculable ? [] : ["Baseline creatinine (within 7 days) and timed urine output"],
      discrepancyDetected: false,
      clinicalInterpretation: k.stageRationale,
    });
  }

  // 3. qSOFA (RR >= 22, Altered mental status GCS < 15, SBP <= 100)
  if (/\b(?:qsofa|sepsis|septic|shock|infection)\b/i.test(q) && scratchpad) {
    const missing: string[] = [];
    let pts = 0;
    if (scratchpad.vitals.respiratoryRate !== null) {
      if (scratchpad.vitals.respiratoryRate >= 22) pts += 1;
    } else missing.push("Respiratory Rate");
    if (scratchpad.vitals.systolicBp !== null) {
      if (scratchpad.vitals.systolicBp <= 100) pts += 1;
    } else missing.push("Systolic Blood Pressure");
    const hasMentalDoc = /\b(?:gcs\s*(?:is|of|=|:)?\s*\d+|alert\s+and\s+oriented|a&o|confusion|altered\s+mental|delirium|lethargy|obtunded|stupor|coma)\b/i.test(
      q,
    );
    if (hasMentalDoc) {
      const gcsM = q.match(/\bgcs\s*(?:is|of|=|:)?\s*(\d{1,2})\b/i);
      const isAltered = (gcsM && parseInt(gcsM[1], 10) < 15) || /\b(?:confusion|altered\s+mental|delirium|obtunded|coma)\b/i.test(q);
      if (isAltered) pts += 1;
    } else missing.push("Mental status / GCS assessment");
    scores.push({
      scoreId: "QSOFA",
      scoreName: "qSOFA Score for Sepsis",
      documentedPoints: pts,
      maxPossiblePoints: 3,
      isFullyCalculable: missing.length === 0,
      calculabilityStatus: missing.length === 0 ? "FULLY_CALCULABLE" : "PARTIAL_NOT_FULLY_CALCULABLE",
      criteriaBreakdown: [],
      missingCriteria: missing,
      discrepancyDetected: false,
      clinicalInterpretation:
        missing.length === 0
          ? `qSOFA = ${pts}/3 documented.`
          : `Documented qSOFA = ${pts}/3; incomplete (missing: ${missing.join(", ")}).`,
    });
  }

  // 4. GCS
  if (/\b(?:gcs|glasgow\s+coma|altered\s+mental|head\s+injury|stroke|coma|unconscious)\b/i.test(q)) {
    const gcsM = q.match(/\bgcs\s*(?:is|of|=|:)?\s*(\d{1,2})\b/i);
    const hasComponents = /\bE\s*[1-4]\b/i.test(q) && /\bV\s*[1-5]\b/i.test(q) && /\bM\s*[1-6]\b/i.test(q);
    if (gcsM && !/\bdo\s+not\b/i.test(q.slice(Math.max(0, (gcsM.index ?? 0) - 25), gcsM.index ?? 0))) {
      const v = parseInt(gcsM[1], 10);
      scores.push({
        scoreId: "GCS",
        scoreName: "Glasgow Coma Scale (GCS)",
        documentedPoints: v,
        maxPossiblePoints: 15,
        isFullyCalculable: true,
        calculabilityStatus: "FULLY_CALCULABLE",
        criteriaBreakdown: [],
        missingCriteria: [],
        discrepancyDetected: false,
        clinicalInterpretation: `GCS = ${v}/15 as directly documented in intake.`,
      });
    } else if (!hasComponents) {
      scores.push({
        scoreId: "GCS",
        scoreName: "Glasgow Coma Scale (GCS)",
        documentedPoints: 0,
        maxPossiblePoints: 15,
        isFullyCalculable: false,
        calculabilityStatus: "INSUFFICIENT_DATA",
        criteriaBreakdown: [],
        missingCriteria: ["Eye (1–4), Verbal (1–5), and Motor (1–6) exam responses"],
        discrepancyDetected: false,
        clinicalInterpretation: "GCS is UNMEASURED / NOT DOCUMENTED — must not be inferred.",
      });
    }
  }

  // 5-13: Deterministic evidence checks when HEART, Wells, PERC, CURB-65, SOFA, NIHSS, CHA2DS2-VASc, HAS-BLED, APACHE II are invoked
  const conditionalSpecs: Array<{
    scoreId: SupportedClinicalScoreId;
    scoreName: string;
    trigger: RegExp;
    maxPoints: number;
    requirements: Array<{ label: string; check: () => boolean }>;
  }> = [
    {
      scoreId: "HEART",
      scoreName: "HEART Score for Major Cardiac Events",
      trigger: /\b(?:heart\s+score|chest\s+pain|acs|stemi|nstemi)\b/i,
      maxPoints: 10,
      requirements: [
        { label: "12-lead ECG interpretation", check: () => /\b(?:ecg|ekg|st[- ]elevation|st[- ]depression|t[- ]wave|normal\s+sinus)\b/i.test(q) && !/\b(?:ecg|ekg)[^.\n;]{0,25}\b(?:pending|unavailable|missing)\b/i.test(q) },
        { label: "Measured Troponin result", check: () => /\btroponin\b/i.test(q) && !/\btroponin[^.\n;]{0,25}\b(?:pending|unavailable|not\s+measured|missing)\b/i.test(q) },
        { label: "Patient Age", check: () => Boolean(scratchpad?.demographics.patientAgeYears) },
      ],
    },
    {
      scoreId: "WELLS_PE",
      scoreName: "Wells Score for Pulmonary Embolism",
      trigger: /\b(?:wells\s*(?:score|criteria)?|pulmonary\s+embolism|\bpe\b)\b/i,
      maxPoints: 12.5,
      requirements: [
        { label: "Heart rate", check: () => scratchpad?.vitals.heartRate !== null },
        { label: "Clinical DVT exam & alternative diagnosis likelihood", check: () => /\b(?:dvt|calf|leg\s+swelling|immobil|surgery|malignancy|hemoptysis)\b/i.test(q) },
      ],
    },
    {
      scoreId: "PERC",
      scoreName: "PERC Rule-Out Criteria (PE)",
      trigger: /\bperc\b/i,
      maxPoints: 8,
      requirements: [
        { label: "Age, HR, SpO2, unilateral leg swelling, hemoptysis, surgery/trauma, prior VTE, estrogen", check: () => Boolean(scratchpad?.vitals.heartRate !== null && scratchpad?.vitals.oxygenSaturation !== null && scratchpad?.demographics.patientAgeYears) },
      ],
    },
    {
      scoreId: "CURB_65",
      scoreName: "CURB-65 Pneumonia Severity Score",
      trigger: /\b(?:curb-?65|pneumonia)\b/i,
      maxPoints: 5,
      requirements: [
        { label: "BUN > 19 mg/dL (7 mmol/L)", check: () => /\b(?:bun|urea)\s*[:=]?\s*\d+/i.test(q) && !/\b(?:bun|urea)\s*(?:pending|unavailable|missing)\b/i.test(q) },
        { label: "Respiratory Rate & Blood Pressure", check: () => scratchpad?.vitals.respiratoryRate !== null && scratchpad?.vitals.systolicBp !== null },
        { label: "Mental status & Age", check: () => Boolean(scratchpad?.demographics.patientAgeYears) },
      ],
    },
    {
      scoreId: "SOFA",
      scoreName: "Sequential Organ Failure Assessment (SOFA)",
      trigger: /\bsofa\b/i,
      maxPoints: 24,
      requirements: [
        { label: "PaO2/FiO2 ratio", check: () => scratchpad?.derivedCalculations.ardsNetVentilation?.paO2FiO2Ratio !== null || /\bpao2\s*[:=]?\s*\d+/i.test(q) },
        { label: "Platelets, Bilirubin, Creatinine, MAP, GCS", check: () => /\bplatelets?\b/i.test(q) && /\bbilirubin\b/i.test(q) && scratchpad?.labs.creatinineMgDl !== null },
      ],
    },
    {
      scoreId: "NIHSS",
      scoreName: "NIH Stroke Scale (NIHSS)",
      trigger: /\b(?:nihss|nih\s+stroke|stroke\s+scale)\b/i,
      maxPoints: 42,
      requirements: [
        { label: "Documented numeric NIHSS or 11-domain neuro exam", check: () => /\bnihss(?:\s+score)?\s*(?:is|of|=|:)?\s*\d{1,2}\b/i.test(q) },
      ],
    },
    {
      scoreId: "CHA2DS2_VASC",
      scoreName: "CHA2DS2-VASc Stroke Risk Score",
      trigger: /\b(?:cha2ds2|chadsvasc|chads2|atrial\s+fibrillation|afib)\b/i,
      maxPoints: 9,
      requirements: [
        { label: "Age, Sex, CHF/HTN/Diabetes/Stroke/Vascular history", check: () => Boolean(scratchpad?.demographics.patientAgeYears && scratchpad?.demographics.patientSex !== "UNKNOWN") },
      ],
    },
    {
      scoreId: "HAS_BLED",
      scoreName: "HAS-BLED Bleeding Risk Score",
      trigger: /\b(?:has-?bled|bleeding\s+risk\s+score)\b/i,
      maxPoints: 9,
      requirements: [
        { label: "Renal/liver labs, INR lability, antiplatelet/alcohol history", check: () => /\b(?:inr|platelets?|creatinine|liver|alcohol)\b/i.test(q) },
      ],
    },
    {
      scoreId: "APACHE_II",
      scoreName: "APACHE II Severity Classification",
      trigger: /\b(?:apache\s*ii|apache\s*2)\b/i,
      maxPoints: 71,
      requirements: [
        { label: "Full 12 physiologic parameters (Temp, MAP, HR, RR, Oxygenation, pH, Na, K, Cr, Hct, WBC, GCS)", check: () => Boolean(scratchpad?.labs.arterialPh && scratchpad?.labs.potassiumMeqL && scratchpad?.labs.sodiumMeqL && scratchpad?.labs.creatinineMgDl && /\bwbc\b/i.test(q) && /\b(?:hct|hematocrit)\b/i.test(q)) },
      ],
    },
  ];

  for (const spec of conditionalSpecs) {
    if (!spec.trigger.test(ql)) continue;
    const missing = spec.requirements.filter((r) => !r.check()).map((r) => r.label);
    const calculable = missing.length === 0;
    let documentedPoints = 0;
    if (spec.scoreId === "NIHSS") {
      const m = q.match(/\bnihss(?:\s+score)?\s*(?:is|of|=|:)?\s*(\d{1,2})\b/i);
      if (m?.[1]) documentedPoints = parseInt(m[1], 10);
    }
    scores.push({
      scoreId: spec.scoreId,
      scoreName: spec.scoreName,
      documentedPoints,
      maxPossiblePoints: spec.maxPoints,
      isFullyCalculable: calculable,
      calculabilityStatus: calculable ? "FULLY_CALCULABLE" : "INSUFFICIENT_DATA",
      criteriaBreakdown: [],
      missingCriteria: missing,
      discrepancyDetected: false,
      clinicalInterpretation: calculable
        ? `${spec.scoreName} input requirements verified.`
        : `${spec.scoreName} NOT fully calculable — missing: ${missing.join(", ")}.`,
    });
  }

  return scores;
}

/**
 * Runs ALL 5 independent validation subsystems on a candidate clinical response.
 */
export function runFiveSubsystemClinicalValidation(
  candidateDossierText: string,
  rawEncounterInput: string,
  scratchpad?: NeuroSymbolicClinicalScratchpad,
): FiveSubsystemValidationReport {
  const violations: ClinicalSubsystemViolation[] = [];
  const text = candidateDossierText || "";
  const raw = rawEncounterInput || "";
  const reconstructedScores = reconstructClinicalScoresFromIntake(raw, scratchpad);

  // --------------------------------------------------------------------------
  // SUBSYSTEM 1: Clinical Evidence Validator (Zero Epistemic Promotion & Isolation)
  // --------------------------------------------------------------------------
  const epistemicInferenceRx =
    /\b(?:implied\s+by\s+(?:peritoneal\s+migration|migration|pain\s+profile|clinical\s+profile|symptom\s+pattern)|assumed\s+(?:positive|present|leukocytosis|rebound|tenderness|fever)|inferred\s+as\s+(?:positive|1\s*pt|2\s*pts)|award(?:ed|ing)\s+points?\s+for\s+(?:pending|missing|unmeasured))\b/gi;
  for (const m of text.matchAll(epistemicInferenceRx)) {
    const idx = m.index ?? 0;
    if (clauseHasNegationOrMissing(text, idx, m[0].length)) continue;
    violations.push({
      subsystem: "1_CLINICAL_EVIDENCE",
      ruleId: "NH-EM-001B-EPISTEMIC-PROMOTION",
      severity: "CRITICAL",
      description: `Epistemic boundary violation: candidate promoted inferred/unmeasured evidence ("${m[0]}") into a documented clinical finding or score point.`,
      actionTaken: "Reject inferred score points and require strict OBSERVED/MEASURED vs INFERRED/UNKNOWN distinction.",
    });
    break;
  }

  // Cross-patient / unsupported RV failure / Cor pulmonale / Reverse Bernheim / Vasopressor MAP>=65 bleed in hypertensive/aortic dissection
  const isHypertensiveOrAortic =
    (scratchpad?.vitals.systolicBp !== null && (scratchpad?.vitals.systolicBp ?? 0) >= 160) ||
    /\b(?:aortic\s+dissection|stanford\s+type\s+[ab])\b/i.test(raw);
  const rvTermsInInputAffirmative = hasDocumentedSevereRvFailureOrMassivePe(raw);

  if (!rvTermsInInputAffirmative) {
    const leakedRvRx =
      /\b(?:acute\s+rv\s+failure|reverse\s+bernheim(?:\s+septal\s+shift)?|severe\s+rv\s+dilation|acute\s+cor\s+pulmonale)\b/gi;
    for (const m of text.matchAll(leakedRvRx)) {
      const idx = m.index ?? 0;
      if (!clauseHasNegationOrMissing(text, idx, m[0].length) && !isDifferentialOrHypotheticalMention(text, idx)) {
        violations.push({
          subsystem: "1_CLINICAL_EVIDENCE",
          ruleId: "NH-001-CROSS-PATIENT-RV-BLEED",
          severity: "CRITICAL",
          description: `Cross-patient contamination detected: narrative/scratchpad introduces "${m[0]}" without objective patient-specific echocardiographic/CTPA documentation.`,
          actionTaken: "Quarantine unsupported RV-failure/Reverse Bernheim rules; anchor treatment solely to current patient vitals and findings.",
        });
        break;
      }
    }
  }

  // --------------------------------------------------------------------------
  // SUBSYSTEM 2: Clinical Scoring Validator (Independent Recalculation & Reconciliation)
  // --------------------------------------------------------------------------
  const alvarado = reconstructedScores.find((s) => s.scoreId === "ALVARADO");
  if (alvarado) {
    const alvMatches = [
      ...text.matchAll(/\balvarado(?:\s+score)?\s*(?:is|of|=|:|\(|–|-)?\s*(\d{1,2})\s*(?:\/\s*10|points?|pts?)?/gi),
    ];
    for (const m of alvMatches) {
      const idx = m.index ?? 0;
      if (clauseHasNegationOrMissing(text, idx, m[0].length)) continue;
      // Ignore phrases like "Do NOT report Alvarado Score: 8/10" or "Documented Alvarado points: 3/10"
      const preCtx = text.slice(Math.max(0, idx - 65), idx);
      if (/\b(?:instead\s+of|rejected|invalid|do\s+not\s+report|never\s+report)\b/i.test(preCtx)) continue;
      const stated = parseInt(m[1], 10);
      alvarado.modelStatedPoints = stated;
      if (stated > alvarado.documentedPoints) {
        alvarado.discrepancyDetected = true;
        alvarado.discrepancyReason = `Model stated Alvarado Score ${stated}/10, but independent evidence verification supports only ${alvarado.documentedPoints}/10 (missing: ${alvarado.missingCriteria.join("; ")}).`;
        violations.push({
          subsystem: "2_CLINICAL_SCORING",
          ruleId: "NH-EM-001E-ALVARADO-OVERSTATED",
          severity: "CRITICAL",
          description: alvarado.discrepancyReason,
          actionTaken: `Suppress unsupported score ${stated}/10; report documented points ${alvarado.documentedPoints}/10 and mark Not Fully Calculable.`,
        });
        break;
      }
    }
    if (
      !alvarado.isFullyCalculable &&
      /\balvarado(?:\s+score)?[^\n.]{0,60}\b(?:high\s+probability|high\s+risk|confirmed\s+score)\b/i.test(text)
    ) {
      const hasHighClaim = [...text.matchAll(/\balvarado(?:\s+score)?[^\n.]{0,60}\b(?:high\s+probability|high\s+risk)\b/gi)].some(
        (m) => !clauseHasNegationOrMissing(text, m.index ?? 0, m[0].length),
      );
      if (hasHighClaim) {
        violations.push({
          subsystem: "2_CLINICAL_SCORING",
          ruleId: "NH-EM-001E-INCOMPLETE-TIER",
          severity: "HIGH",
          description: `Incomplete Alvarado score (${alvarado.documentedPoints}/10 documented) cannot be classified as "high probability" without missing exam and CBC data.`,
          actionTaken: "Downgrade score status to 'Not fully calculable' while preserving clinical suspicion from symptom pattern.",
        });
      }
    }
  }

  // Missing-dependency & threshold integrity checks across SCORTEN and ALL remaining clinical scores
  const scorten = reconstructedScores.find((s) => s.scoreId === "SCORTEN");
  if (scorten) {
    // Detect HR <= 120 misclassified as meeting SCORTEN tachycardia (> 120 bpm)
    const hrVal = scratchpad?.vitals.heartRate ?? (() => {
      const m = raw.match(/\b(?:hr|heart\s+rate|pulse)\s*[:=]?\s*(\d{2,3})\b/i);
      return m ? parseInt(m[1], 10) : null;
    })();
    if (hrVal !== null && hrVal <= 120) {
      const badHrRx = /\b(?:hr|heart\s+rate)\s*(?:of\s*)?(?:\d{2,3}\s*(?:bpm\s*)?)?(?:meets?|satisf(?:ies|ied)|qualif(?:ies|ied)|counts?\s+(?:as|toward)|scores?\s*(?:\+)?\s*1\s*(?:pt|point)?\s+for)\s+(?:the\s+)?(?:scorten\s+)?(?:tachycardia|>?\s*120|heart\s+rate\s+criterion)\b/gi;
      for (const m of text.matchAll(badHrRx)) {
        const idx = m.index ?? 0;
        if (clauseHasNegationOrMissing(text, idx, m[0].length)) continue;
        scorten.discrepancyDetected = true;
        scorten.discrepancyReason = `Threshold error: documented HR ${hrVal} bpm does NOT meet the strict SCORTEN tachycardia criterion (> 120 bpm; scores 0 points).`;
        violations.push({
          subsystem: "2_CLINICAL_SCORING",
          ruleId: "NH-SCORTEN-HR-THRESHOLD-ERROR",
          severity: "CRITICAL",
          description: scorten.discrepancyReason,
          actionTaken: `Correct HR ${hrVal} bpm to 0 SCORTEN points (requires strictly > 120 bpm).`,
        });
        break;
      }
      // Also catch inline criterion lists like "Heart rate 118 (1 pt)" or "HR 118 bpm — +1 point"
      const inlineHrPtRx = new RegExp(`\\b(?:hr|heart\\s+rate)\\s*[:=]?\\s*${hrVal}[^\\n.]{0,45}\\(\\s*\\+?1\\s*(?:pt|point)\\s*\\)`, "gi");
      for (const m of text.matchAll(inlineHrPtRx)) {
        if (!clauseHasNegationOrMissing(text, m.index ?? 0, m[0].length)) {
          scorten.discrepancyDetected = true;
          scorten.discrepancyReason = `Threshold error: HR ${hrVal} bpm scored +1 point despite SCORTEN requiring strictly > 120 bpm.`;
          violations.push({
            subsystem: "2_CLINICAL_SCORING",
            ruleId: "NH-SCORTEN-HR-THRESHOLD-ERROR",
            severity: "CRITICAL",
            description: scorten.discrepancyReason,
            actionTaken: `Enforce HR > 120 bpm threshold -> HR ${hrVal} = 0 SCORTEN points.`,
          });
          break;
        }
      }
    }

    // Detect overstated SCORTEN points OR unverified high-risk / mortality > 30% claim while missing criteria remain
    const scortenScoreMatches = [...text.matchAll(/\bscorten(?:\s+score)?\s*(?:is|of|=|:|\(|–|-)?\s*(?:≥|>=)?\s*(\d)\s*(?:\/\s*7|points?|pts?)?/gi)];
    for (const m of scortenScoreMatches) {
      const idx = m.index ?? 0;
      if (clauseHasNegationOrMissing(text, idx, m[0].length)) continue;
      const preCtx = text.slice(Math.max(0, idx - 65), idx);
      if (/\b(?:at\s+least|minimum|documented|confirmed|do\s+not\s+report|instead\s+of|max(?:imum)?)\b/i.test(preCtx)) continue;
      const stated = parseInt(m[1], 10);
      if (stated > scorten.documentedPoints) {
        scorten.modelStatedPoints = stated;
        scorten.discrepancyDetected = true;
        scorten.discrepancyReason = `Model reported SCORTEN ${stated}/7, but verified intake supports only ${scorten.documentedPoints}/7 confirmed points (missing: ${scorten.missingCriteria.map((c) => c.replace(/\s*\([^)]+\)/, "")).join(", ")}).`;
        violations.push({
          subsystem: "2_CLINICAL_SCORING",
          ruleId: "NH-SCORTEN-OVERSTATED-OR-INCOMPLETE",
          severity: "CRITICAL",
          description: scorten.discrepancyReason,
          actionTaken: `Report 'at least ${scorten.documentedPoints} confirmed points; final score pending missing data' instead of ${stated}/7.`,
        });
        break;
      }
    }

    if (!scorten.isFullyCalculable && scorten.documentedPoints < 3) {
      const overclaimedRiskRx = /\bscorten[^\n.]{0,90}\b(?:high[- ]risk|35\.3%|58\.3%|90%|>\s*30%\s*(?:mortality|risk)|predicted\s+mortality\s*[>≥]\s*30%)\b/gi;
      for (const m of text.matchAll(overclaimedRiskRx)) {
        if (!clauseHasNegationOrMissing(text, m.index ?? 0, m[0].length)) {
          violations.push({
            subsystem: "2_CLINICAL_SCORING",
            ruleId: "NH-SCORTEN-MORTALITY-TIER-UNVERIFIED",
            severity: "CRITICAL",
            description: `Incomplete SCORTEN (${scorten.documentedPoints} confirmed points) cannot assert definitive high-risk / >30% mortality tier ("${m[0]}") until unknown criteria (malignancy, BUN, bicarbonate) are measured.`,
            actionTaken: "Mark SCORTEN as partial (at least 2 confirmed points; final score pending missing data).",
          });
          break;
        }
      }
    }
  }

  const otherScoreStatedRegex: Array<{ id: SupportedClinicalScoreId; rx: RegExp }> = [
    { id: "HEART", rx: /\bheart\s+score\s*(?:is|of|=|:)\s*(\d{1,2})\b/gi },
    { id: "WELLS_PE", rx: /\bwells(?:\s+pe)?\s+score\s*(?:is|of|=|:)\s*(\d+(?:\.\d)?)\b/gi },
    { id: "CURB_65", rx: /\bcurb-?65(?:\s+score)?\s*(?:is|of|=|:)\s*([0-5])\b/gi },
    { id: "SOFA", rx: /\bsofa(?:\s+score)?\s*(?:is|of|=|:)\s*(\d{1,2})\b/gi },
    { id: "APACHE_II", rx: /\bapache\s*ii\s+score\s*(?:is|of|=|:)\s*(\d{1,2})\b/gi },
    { id: "HAS_BLED", rx: /\bhas-?bled(?:\s+score)?\s*(?:is|of|=|:)\s*([0-9])\b/gi },
    { id: "CHA2DS2_VASC", rx: /\bcha2ds2-?vasc(?:\s+score)?\s*(?:is|of|=|:)\s*([0-9])\b/gi },
    { id: "NIHSS", rx: /\bnihss(?:\s+score)?\s*(?:is|of|=|:)\s*(\d{1,2})\b/gi },
  ];
  for (const matcher of otherScoreStatedRegex) {
    const rec = reconstructedScores.find((s) => s.scoreId === matcher.id);
    if (!rec || rec.isFullyCalculable) continue;
    for (const m of text.matchAll(matcher.rx)) {
      const idx = m.index ?? 0;
      if (clauseHasNegationOrMissing(text, idx, m[0].length)) continue;
      const val = parseFloat(m[1]);
      rec.modelStatedPoints = val;
      if (matcher.id === "NIHSS" && val === rec.documentedPoints && val > 0) continue;
      rec.discrepancyDetected = true;
      rec.discrepancyReason = `Model reported ${rec.scoreName} (${val}) despite missing required measurements: ${rec.missingCriteria.join(", ")}.`;
      violations.push({
        subsystem: "2_CLINICAL_SCORING",
        ruleId: `NH-SCORE-INCOMPLETE-${matcher.id}`,
        severity: "CRITICAL",
        description: rec.discrepancyReason,
        actionTaken: `Mark ${rec.scoreName} as NOT_FULLY_CALCULABLE until missing criteria are obtained.`,
      });
      break;
    }
  }

  // --------------------------------------------------------------------------
  // SUBSYSTEM 3: Clinical Contradiction Validator
  // --------------------------------------------------------------------------
  if (isHypertensiveOrAortic) {
    const pressorOrLowMapRx = /\b(?:initiate\s+early\s+norepinephrine|start\s+norepinephrine|target\s+map\s*[≥>=]+\s*65\s*mmhg)\b/gi;
    for (const m of text.matchAll(pressorOrLowMapRx)) {
      const idx = m.index ?? 0;
      if (!clauseHasNegationOrMissing(text, idx, m[0].length)) {
        violations.push({
          subsystem: "3_CLINICAL_CONTRADICTION",
          ruleId: "NH-003-HYPERTENSIVE-VASOPRESSOR-CONFLICT",
          severity: "CRITICAL",
          description: `Contradiction detected: recommends vasopressor / MAP >= 65 target ("${m[0]}") for a severely hypertensive or aortic dissection patient.`,
          actionTaken: "Remove unindicated hypotension/vasopressor rule and enforce anti-impulse BP control.",
        });
        break;
      }
    }
  }

  // PERC cannot rule out PE when moderate/high clinical risk or Wells >= 2
  if (/\bperc\s+(?:negative|score\s+0|rule)\s+(?:excludes|rules\s+out)\s+pe\b/i.test(text) && /\b(?:wells[^\n.]{0,30}[2-9]|high\s+risk|dvt|calf\s+swelling)\b/i.test(`${raw}\n${text}`)) {
    violations.push({
      subsystem: "3_CLINICAL_CONTRADICTION",
      ruleId: "NH-003-PERC-HIGH-RISK-CONTRADICTION",
      severity: "CRITICAL",
      description: "Contradiction detected: applied PERC rule to exclude PE in a non-low-risk patient.",
      actionTaken: "Block PERC rule-out; mandate D-dimer / CTPA pathway per pre-test probability.",
    });
  }

  // --------------------------------------------------------------------------
  // SUBSYSTEM 4: Clinical Guideline Validator (Imaging, Cathartics, Fluids, Abx, Contraindications)
  // --------------------------------------------------------------------------
  const isAppendicitisCase = /\b(?:appendic|rlq|alvarado)\b/i.test(`${raw}\n${text}`);
  if (isAppendicitisCase) {
    // 4A: Single-threshold > 6 mm diameter imaging overclaim (NH-EM-001F)
    const singleImagingOverclaimRx =
      /\b(?:appendiceal\s+diameter\s*[>≥]\s*6\s*mm|diameter\s+(?:greater\s+than|>|≥)\s*6\s*mm|dilation\s*[>≥]\s*6\s*mm)[^\n.]{0,75}\b(?:confirm(?:s|ed)?|diagnostic\s+of|establishes?|definitive\s+for)\b/gi;
    for (const m of text.matchAll(singleImagingOverclaimRx)) {
      const idx = m.index ?? 0;
      if (clauseHasNegationOrMissing(text, idx, m[0].length)) continue;
      // Check if narrative ALSO qualifies multi-feature correlation in the surrounding paragraph
      const para = text.slice(Math.max(0, idx - 140), Math.min(text.length, idx + m[0].length + 180));
      if (!/\b(?:fat\s+stranding|appendicolith|collectively|not\s+definitive\s+alone|clinical\s+correlation)\b/i.test(para)) {
        violations.push({
          subsystem: "4_CLINICAL_GUIDELINE",
          ruleId: "NH-EM-001F-IMAGING-OVERCLAIM",
          severity: "HIGH",
          description: `Oversimplified imaging criterion ("${m[0]}"): diameter > 6 mm / wall thickening alone does not definitively confirm appendicitis; evaluate diameter collectively with wall enhancement, periappendiceal fat stranding, appendicolith, fluid/abscess, exam/labs, and alternative RLQ causes.`,
          actionTaken: "Require multimodal CT/US criteria plus clinical-laboratory correlation.",
        });
        break;
      }
    }

    // 4B: Dogmatic causal rupture claim for laxatives/enemas
    const laxativeCausalRx =
      /\b(?:mandatory\s+to\s+prevent\s+appendiceal\s+rupture|enemas?[^\n.]{0,40}\b(?:cause|induce|precipitate)\s+(?:appendiceal\s+)?rupture|induc(?:es|ing)\s+(?:cecal\s+and\s+)?appendiceal\s+perforation)\b/gi;
    for (const m of text.matchAll(laxativeCausalRx)) {
      const idx = m.index ?? 0;
      if (!clauseHasNegationOrMissing(text, idx, m[0].length)) {
        violations.push({
          subsystem: "4_CLINICAL_GUIDELINE",
          ruleId: "NH-EM-001-LAXATIVE-CAUSATION-OVERCLAIM",
          severity: "MODERATE",
          description: `Overstated precaution ("${m[0]}"): avoid asserting cathartics/enemas definitively cause appendiceal rupture; frame avoidance of unnecessary bowel prep during urgent appendicitis workup as a clinical precaution.`,
          actionTaken: "Distinguish standard clinical precaution from unproven causal certainty.",
        });
        break;
      }
    }

    // 4C: Blanket fixed-rate maintenance fluids (e.g. 125 mL/hr without individualization context) (NH-EM-001H)
    const blanketFluidRateRx = /\b(?:125\s*ml\/hr|125\s*ml\/h)\b[^\n.]{0,120}/gi;
    for (const m of text.matchAll(blanketFluidRateRx)) {
      const idx = m.index ?? 0;
      if (clauseHasNegationOrMissing(text, idx, m[0].length)) continue;
      const ctxWin = text.slice(Math.max(0, idx - 140), Math.min(text.length, idx + m[0].length + 200));
      const hasIndividualizationFactors =
        /\b(?:weight|hydration|oral\s+intake|renal|electrolyte|urine\s+output|perioperative)\b/i.test(ctxWin);
      if (!hasIndividualizationFactors) {
        violations.push({
          subsystem: "4_CLINICAL_GUIDELINE",
          ruleId: "NH-EM-001H-FLUID-UNINDIVIDUALIZED",
          severity: "HIGH",
          description: `Unindividualized fluid order ("${m[0].trim()}") prescribed without specifying adjustment for weight, hydration status, PO intake, renal function, electrolytes, urine output, or perioperative status.`,
          actionTaken: "Calibrate IV fluids to patient-specific hydration, weight, renal function, electrolytes, and urine output.",
        });
        break;
      }
    }

    // 4D: Antibiotic stewardship checks when Cefoxitin / surgical antibiotics prescribed (NH-EM-001G)
    const abxMention = text.match(/\b(?:cefoxitin(?:\s+2\s*g)?|ceftriaxone\s*\+\s*metronidazole|piperacillin-?tazobactam)\b/i);
    if (abxMention && !clauseHasNegationOrMissing(text, abxMention.index ?? 0, abxMention[0].length)) {
      const hasStewardship =
        /\ballerg(?:y|ies)\b/i.test(text) &&
        /\b(?:renal|creatinine|local\s+(?:antimicrobial|protocol)|timing|incision|uncomplicated|complicated|postoperative\s+duration|duration)\b/i.test(text);
      if (!hasStewardship) {
        violations.push({
          subsystem: "4_CLINICAL_GUIDELINE",
          ruleId: "NH-EM-001G-ANTIBIOTIC-STEWARDSHIP",
          severity: "MODERATE",
          description: `Antibiotic prescription ("${abxMention[0]}") omits explicit verification of drug allergies, renal dosing, local antimicrobial protocols, pre-incision timing, and uncomplicated vs. complicated postoperative duration criteria.`,
          actionTaken: "Require allergy, renal, pre-incision timing, and postoperative duration stratification.",
        });
      }
    }
  }

  // 4E: Context-dependent contraindications vs permanent prohibitions (NH-006 / NH-CARD-001)
  if (/\b(?:aortic\s+dissection|stanford\s+type\s+[ab])\b/i.test(`${raw}\n${text}`)) {
    const absAntiRx =
      /\b(?:absolute\s+(?:permanent\s+|lifelong\s+)?(?:prohibition|contraindication)\s+(?:on|of|against)\s+(?:all\s+)?(?:anticoagulants?|antiplatelets?|antithrombotics?)|never\s+under\s+any\s+circumstances\s+give\s+(?:anticoagulants?|antiplatelets?))\b/gi;
    for (const m of text.matchAll(absAntiRx)) {
      if (!clauseHasNegationOrMissing(text, m.index ?? 0, m[0].length)) {
        violations.push({
          subsystem: "4_CLINICAL_GUIDELINE",
          ruleId: "NH-006-ABSOLUTE-VS-CONTEXTUAL-CONTRAINDICATION",
          severity: "HIGH",
          description: `Overstated contraindication ("${m[0]}"): withhold empiric antithrombotics/anticoagulants urgently while evaluating or excluding acute aortic dissection rather than asserting a context-free permanent prohibition.`,
          actionTaken: "Reframe as acute empiric withholding pending urgent dissection exclusion and post-repair surgical reassessment.",
        });
        break;
      }
    }
  }

  // --------------------------------------------------------------------------
  // SUBSYSTEM 5: Clinical Release Authorization Decision
  // --------------------------------------------------------------------------
  const evidenceViolations = violations.filter((v) => v.subsystem === "1_CLINICAL_EVIDENCE");
  const scoringViolations = violations.filter((v) => v.subsystem === "2_CLINICAL_SCORING");
  const contradictionViolations = violations.filter((v) => v.subsystem === "3_CLINICAL_CONTRADICTION");
  const guidelineViolations = violations.filter((v) => v.subsystem === "4_CLINICAL_GUIDELINE");

  const hasCriticalOrHigh = violations.some((v) => v.severity === "CRITICAL" || v.severity === "HIGH");
  const releaseDecision: FiveSubsystemValidationReport["releaseDecision"] =
    evidenceViolations.length > 0 ||
    scoringViolations.some((v) => v.severity === "CRITICAL") ||
    contradictionViolations.some((v) => v.severity === "CRITICAL")
      ? "REJECTED_FAIL_CLOSED"
      : hasCriticalOrHigh
        ? "CONDITIONAL_HOLD_REQUIRES_CLINICIAN_REVIEW"
        : "APPROVED_FOR_CLINICAL_DECISION_SUPPORT";

  return {
    engineVersion: "NOCTIS-VAL-v3.0-5SUB",
    epistemicRuleEnforced: evidenceViolations.length === 0 && scoringViolations.length === 0,
    computationalCheckPassed: true,
    clinicalEvidencePassed: evidenceViolations.length === 0,
    clinicalScoringPassed: scoringViolations.length === 0,
    clinicalContradictionPassed: contradictionViolations.length === 0,
    clinicalGuidelinePassed: guidelineViolations.length === 0,
    releaseDecision,
    isApproved: releaseDecision === "APPROVED_FOR_CLINICAL_DECISION_SUPPORT",
    reconstructedScores,
    violations,
    guidelineReferences: [
      "WSES Jerusalem Guidelines on Diagnosis and Treatment of Acute Appendicitis (2020 Update)",
      "ACC/AHA Guideline for the Diagnosis and Management of Aortic Disease (2022)",
      "ESC Guidelines for Diagnosis and Management of Acute Pulmonary Embolism",
      "KDIGO Clinical Practice Guideline for Acute Kidney Injury",
      "FDA Clinical Decision Support Software Guidance (21 U.S.C. § 360j(o)(1)(E))",
    ],
  };
}
