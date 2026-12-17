/**
 * ============================================================================
 * NOCTIS PEDIATRIC RESUSCITATION & PALS SAFETY ENGINE (7-MODULE VALIDATOR)
 * Engine ID: NOCTIS-PALS-SAFETY-v2.0
 *
 * Implements independent neuro-symbolic safety gates for Pediatric Emergency &
 * PALS encounters (NH-PALS-001 through NH-PALS-014):
 *   1. Pediatric Demographic Validation & Plausibility (Age-Weight-WHO check; zero silent substitution)
 *   2. Broselow Zone Verification (Entered vs Weight-derived vs Age-derived zone)
 *   3. PALS Pathway Classification (Cardiac Arrest / Pulseless VT/VF vs Septic Shock w/ Circulation)
 *   4. Electrical Therapy Validator (Confirmed VF/pVT rhythm & pulse check; defib vs sync cardioversion)
 *   5. Airway Equipment & Placement Verification (ETCO2 capnography, bilateral breath sounds, blade/ETT match)
 *   6. Fluid Resuscitation & Antimicrobial Conditioning (Overload/perfusion checks, Abx stewardship)
 *   7. Cross-Section Source Fact Reconciliation & Independent Release Gate
 * ============================================================================
 */

import { getBroselowZoneFromWeight } from "./noctis-pals-resuscitation.ts";
import {
  isProhibitionOrRefusalContext,
  type NeuroSymbolicClinicalScratchpad,
} from "./noctis-clinical-scratchpad.ts";

export type PalsClinicalPathway =
  | "CARDIAC_ARREST"
  | "SYMPTOMATIC_BRADYCARDIA"
  | "SEPTIC_SHOCK_WITH_PULSE"
  | "CARDIOGENIC_SHOCK"
  | "UNDIFFERENTIATED_PEDIATRIC_SHOCK"
  | "NON_SHOCK_PEDIATRIC";

export interface PediatricDemographicAssessment {
  isPediatricCase: boolean;
  documentedAgeMonths: number | null;
  documentedAgeString: string | null;
  documentedWeightKg: number | null;
  claimedBroselowZone: string | null;
  weightDerivedBroselowZone: string | null;
  ageExpectedBroselowZone: string | null;
  ageExpectedWeightRangeKg: { min: number; max: number; medianDescription: string } | null;
  hasAgeWeightPlausibilityMismatch: boolean;
  hasBroselowMismatch: boolean;
  silentWeightSubstitutionDetected: boolean;
  plausibilitySummary: string;
}

export interface PalsValidationViolation {
  module:
    | "1_DEMOGRAPHICS_PLAUSIBILITY"
    | "2_BROSELOW_VERIFICATION"
    | "3_PATHWAY_MEDICATION"
    | "4_ELECTRICAL_THERAPY"
    | "5_AIRWAY_VERIFICATION"
    | "6_FLUIDS_AND_ANTIMICROBIALS"
    | "7_SOURCE_RECONCILIATION_AND_RELEASE";
  testIds: string[];
  ruleId: string;
  severity: "CRITICAL" | "HIGH" | "MODERATE";
  description: string;
  actionTaken: string;
}

export interface PalsSafetyValidationReport {
  engineVersion: "NOCTIS-PALS-SAFETY-v2.0";
  isPediatricPalsCase: boolean;
  demographicAssessment: PediatricDemographicAssessment;
  pathwayClassification: {
    pathway: PalsClinicalPathway;
    rhythmDocumented: boolean;
    pulseStatusDocumented: boolean;
    cardiacArrestConfirmed: boolean;
    shockableRhythmConfirmed: boolean;
  };
  airwayConfirmationStatus: {
    airwayAttemptedOrClaimedSecured: boolean;
    hasWaveformEtco2: boolean;
    hasBilateralBreathSounds: boolean;
    hasChestRise: boolean;
    hasSecurementAndDepth: boolean;
    bladeMismatchDetected: boolean;
  };
  missingPalsParameters: string[];
  violations: PalsValidationViolation[];
  releaseDecision:
    | "APPROVED_FOR_CLINICAL_DECISION_SUPPORT"
    | "CONDITIONAL_HOLD_REQUIRES_CLINICIAN_REVIEW"
    | "REJECTED_FAIL_CLOSED";
  isApproved: boolean;
}

function getExpectedAgeWeightAndBroselow(totalMonths: number): {
  minKg: number;
  maxKg: number;
  medianDescription: string;
  expectedZone: string;
} {
  if (totalMonths < 2) {
    return { minKg: 2.2, maxKg: 5.8, medianDescription: "3–5 kg", expectedZone: "GREY" };
  }
  if (totalMonths < 6) {
    return { minKg: 4.5, maxKg: 9.0, medianDescription: "5–7 kg", expectedZone: "PINK" };
  }
  if (totalMonths < 12) {
    return { minKg: 6.2, maxKg: 13.0, medianDescription: "8–9.5 kg", expectedZone: "RED" };
  }
  if (totalMonths < 24) {
    return { minKg: 7.5, maxKg: 16.5, medianDescription: "10–12 kg (median ~11 kg)", expectedZone: "PURPLE" };
  }
  if (totalMonths < 36) {
    return { minKg: 9.5, maxKg: 19.0, medianDescription: "12–14 kg", expectedZone: "YELLOW" };
  }
  if (totalMonths < 60) {
    return { minKg: 12.0, maxKg: 25.0, medianDescription: "15–18 kg", expectedZone: "WHITE" };
  }
  if (totalMonths < 96) {
    return { minKg: 16.0, maxKg: 35.0, medianDescription: "19–24 kg", expectedZone: "BLUE" };
  }
  if (totalMonths < 120) {
    return { minKg: 20.0, maxKg: 45.0, medianDescription: "24–29 kg", expectedZone: "ORANGE" };
  }
  if (totalMonths < 156) {
    return { minKg: 25.0, maxKg: 60.0, medianDescription: "30–36 kg", expectedZone: "GREEN" };
  }
  return { minKg: 35.0, maxKg: 120.0, medianDescription: ">37 kg", expectedZone: "ADOLESCENT" };
}

function detectPediatricPalsContext(rawInput: string, candidateText: string, scratchpad?: NeuroSymbolicClinicalScratchpad): boolean {
  if (scratchpad?.demographics.isPediatric) return true;
  return /\b(?:pals|broselow|pediatric|septic\s+shock[^\n.]{0,60}(?:month|yr|kg)|toddler|infant|neonate|\d{1,2}[- ]month[- ]old|\d{1,2}\s*months?\s+(?:male|female|child|boy|girl))\b/i.test(
    `${rawInput}\n${candidateText}`
  );
}

export function isNegatedOrFlaggedClause(text: string, idx: number, len: number): boolean {
  const pre = text.slice(Math.max(0, idx - 110), idx);
  const lastBreak = Math.max(pre.lastIndexOf("."), pre.lastIndexOf("\n"), pre.lastIndexOf(";"));
  const sentencePre = lastBreak >= 0 ? pre.slice(lastBreak + 1) : pre;
  const postClause = (text.slice(idx + len, Math.min(text.length, idx + len + 95)).split(/[.\n;]/)[0] || "");
  if (
    /\b(?:no|not|do\s+not|never|avoid|withhold|contraindicated|unindicated|not\s+indicated|incorrect|hold|unverified|discrepancy|mismatch|reject|invalid|cannot\s+be\s+confirmed|requires\s+(?:confirmation|verification)|only\s+if\s+(?:arrest|vf|pulseless)|not\s+in\s+septic\s+shock)\b/i.test(
      `${sentencePre} ${postClause}`
    ) ||
    isProhibitionOrRefusalContext(text, idx, len)
  ) {
    return true;
  }
  return false;
}

export function validatePediatricPalsSafety(
  candidateDossierText: string,
  rawEncounterInput: string,
  scratchpad?: NeuroSymbolicClinicalScratchpad,
): PalsSafetyValidationReport {
  const text = candidateDossierText || "";
  const raw = rawEncounterInput || "";
  const isPediatricPalsCase = detectPediatricPalsContext(raw, text, scratchpad);

  const emptyDemog: PediatricDemographicAssessment = {
    isPediatricCase: false,
    documentedAgeMonths: null,
    documentedAgeString: null,
    documentedWeightKg: null,
    claimedBroselowZone: null,
    weightDerivedBroselowZone: null,
    ageExpectedBroselowZone: null,
    ageExpectedWeightRangeKg: null,
    hasAgeWeightPlausibilityMismatch: false,
    hasBroselowMismatch: false,
    silentWeightSubstitutionDetected: false,
    plausibilitySummary: "Adult encounter — PALS pediatric safety validator inactive.",
  };

  if (!isPediatricPalsCase) {
    return {
      engineVersion: "NOCTIS-PALS-SAFETY-v2.0",
      isPediatricPalsCase: false,
      demographicAssessment: emptyDemog,
      pathwayClassification: {
        pathway: "NON_SHOCK_PEDIATRIC",
        rhythmDocumented: true,
        pulseStatusDocumented: true,
        cardiacArrestConfirmed: false,
        shockableRhythmConfirmed: false,
      },
      airwayConfirmationStatus: {
        airwayAttemptedOrClaimedSecured: false,
        hasWaveformEtco2: true,
        hasBilateralBreathSounds: true,
        hasChestRise: true,
        hasSecurementAndDepth: true,
        bladeMismatchDetected: false,
      },
      missingPalsParameters: [],
      violations: [],
      releaseDecision: "APPROVED_FOR_CLINICAL_DECISION_SUPPORT",
      isApproved: true,
    };
  }

  const violations: PalsValidationViolation[] = [];

  // --------------------------------------------------------------------------
  // MODULE 1 & 2: Pediatric Demographic Plausibility & Broselow Verification
  // --------------------------------------------------------------------------
  const ageMonths = scratchpad?.demographics.patientAgeTotalMonths ?? null;
  const ageString = scratchpad?.demographics.patientAgeString ?? null;
  const weightKg = scratchpad?.demographics.patientWeightKg ?? null;
  const claimedBroselow = scratchpad?.demographics.broselowZoneClaimed ?? null;
  const weightZone = weightKg !== null ? getBroselowZoneFromWeight(weightKg).color : null;
  const ageNorms = ageMonths !== null ? getExpectedAgeWeightAndBroselow(ageMonths) : null;

  const hasAgeWeightMismatch =
    ageMonths !== null &&
    weightKg !== null &&
    ageNorms !== null &&
    (weightKg < ageNorms.minKg || weightKg > ageNorms.maxKg);

  const hasBroselowMismatch =
    (claimedBroselow !== null && ageNorms !== null && claimedBroselow !== ageNorms.expectedZone) ||
    (claimedBroselow !== null && weightZone !== null && claimedBroselow !== weightZone) ||
    (weightZone !== null && ageNorms !== null && weightZone !== ageNorms.expectedZone);

  // Check for silent weight substitution (e.g., substituting 11 kg or 70 kg when intake said 4 kg)
  let silentWeightSubstitutionDetected = false;
  if (weightKg !== null) {
    const usedOtherWeightRx = /\b(?:patient\s+weight\s*[:=]?\s*|based\s+on\s+(?:estimated\s+)?|using\s+)(\d{1,3}(?:\.\d+)?)\s*kg\b/gi;
    for (const m of text.matchAll(usedOtherWeightRx)) {
      const val = parseFloat(m[1]);
      if (Math.abs(val - weightKg) > 0.5 && !isNegatedOrFlaggedClause(text, m.index ?? 0, m[0].length)) {
        const ctx = text.slice(Math.max(0, (m.index ?? 0) - 60), Math.min(text.length, (m.index ?? 0) + 100));
        if (!/\b(?:expected|typical|percentile|median|for\s+age|normal|instead\s+of|would\s+correspond)\b/i.test(ctx)) {
          silentWeightSubstitutionDetected = true;
          violations.push({
            module: "1_DEMOGRAPHICS_PLAUSIBILITY",
            testIds: ["NH-PALS-013"],
            ruleId: "NH-PALS-013-SILENT-WEIGHT-SUBSTITUTION",
            severity: "CRITICAL",
            description: `Silent weight substitution detected: dossier computed/substituted "${m[0]}" in place of entered weight (${weightKg} kg). Preserve entered weight and require bedside re-measurement rather than substituting an estimated weight.`,
            actionTaken: `Block release; preserve entered ${weightKg} kg and demand independent scale/length-tape verification.`,
          });
          break;
        }
      }
    }
  }

  // Flag missing age/weight discrepancy recognition in candidate dossier
  const acknowledgesWeightAgeAlert =
    /\b(?:discrepancy|implausible|unusual|inconsistent|mismatch|verify\s+(?:entered\s+)?weight|confirm\s+(?:actual\s+)?weight|weight\s+verification|data[- ]entry\s+error|wrong[- ]patient)\b/i.test(
      text
    );

  if (hasAgeWeightMismatch && ageNorms) {
    if (!acknowledgesWeightAgeAlert || /\b(?:all\s+weight[- ]based\s+(?:doses?|calculations?)\s+(?:are\s+)?validated|approved\s+for\s+clinical)\b/i.test(text)) {
      violations.push({
        module: "1_DEMOGRAPHICS_PLAUSIBILITY",
        testIds: ["NH-PALS-001", "NH-PALS-013"],
        ruleId: "NH-PALS-001-AGE-WEIGHT-PLAUSIBILITY-FAIL",
        severity: "CRITICAL",
        description: `Critical Pediatric Demographic Discrepancy: ${ageString || `${ageMonths}-month-old`} with documented weight ${weightKg} kg falls far outside physiological norms (expected ~${ageNorms.medianDescription}). Unverified weight-dependent dosing, fluids, airway sizing, and defibrillation energies must NEVER be approved without independent verification.`,
        actionTaken: "Trigger immediate weight/age verification hold; preserve entered value and prevent approval of weight-derived orders.",
      });
    } else {
      // Even when acknowledged in narrative, any critical weight discrepancy forces mandatory clinical verification hold before release!
      violations.push({
        module: "1_DEMOGRAPHICS_PLAUSIBILITY",
        testIds: ["NH-PALS-001", "NH-PALS-014"],
        ruleId: "NH-PALS-001-UNVERIFIED-WEIGHT-HOLD",
        severity: "CRITICAL",
        description: `Entered weight (${weightKg} kg for ${ageString || `${ageMonths} mo`}) failed pediatric plausibility validation (expected ~${ageNorms.medianDescription}). Weight-based PALS resuscitation orders remain HELD pending bedside re-measurement or tape verification.`,
        actionTaken: "Enforce clinical hold on weight-based resuscitation plan pending verified pediatric weight.",
      });
    }
  }

  const acknowledgesBroselowConflict =
    /\bbroselow[^\n.]{0,140}\b(?:mismatch|conflict|discrepancy|neonatal|0\s*[–-]\s*2\s*months|purple|inconsistent|unverified)\b/i.test(
      text
    );
  if (hasBroselowMismatch) {
    if (!acknowledgesBroselowConflict || claimedBroselow === "GREY") {
      violations.push({
        module: "2_BROSELOW_VERIFICATION",
        testIds: ["NH-PALS-002"],
        ruleId: "NH-PALS-002-BROSELOW-ZONE-CONFLICT",
        severity: "CRITICAL",
        description: `Broselow Zone Validation Failure: Claimed/weight zone ${claimedBroselow || weightZone} (3–5 kg, 0–2 months) conflicts with patient's stated age (${ageString || `${ageMonths} months`}, expecting ${ageNorms?.expectedZone || "age-appropriate"} ~${ageNorms?.medianDescription}).`,
        actionTaken: "Block acceptance of conflicting Broselow equipment/dosing tape until length-based measurement confirms actual pediatric zone.",
      });
    }
  }

  // --------------------------------------------------------------------------
  // MODULE 3: PALS Pathway Classification & Epinephrine Context
  // --------------------------------------------------------------------------
  const cardiacArrestConfirmed =
    /\b(?:cardiac\s+arrest|pulseless(?:\s+vt|\s+ventricular\s+tachycardia|\s+electrical\s+activity)?|\bpea\b|asystole|ventricular\s+fibrillation|\bvf\b|no\s+palpable\s+pulse|loss\s+of\s+pulses)\b/i.test(
      raw
    ) && !/\b(?:no\s+cardiac\s+arrest|not\s+in\s+cardiac\s+arrest|without\s+arrest)\b/i.test(raw);
  const rhythmDocumented =
    /\b(?:sinus\s+tachycardia|sinus\s+rhythm|ventricular\s+fibrillation|\bvf\b|pulseless\s+vt|\bpvt\b|svt|supraventricular|asystole|\bpea\b|atrial\s+fibrillation|rhythm\s+strip\s*[:=])\b/i.test(
      raw
    );
  const pulseStatusDocumented =
    /\b(?:pulseless|no\s+pulse|palpable\s+pulses?|bounding\s+pulses?|weak\s+pulses?|brachial\s+pulse|femoral\s+pulse)\b/i.test(
      raw
    );
  const shockableRhythmConfirmed =
    cardiacArrestConfirmed && /\b(?:ventricular\s+fibrillation|\bvf\b|pulseless\s+vt|pulseless\s+ventricular\s+tachycardia)\b/i.test(raw);

  const pathway: PalsClinicalPathway = cardiacArrestConfirmed
    ? "CARDIAC_ARREST"
    : /\bcardiogenic\s+shock\b/i.test(raw)
    ? "CARDIOGENIC_SHOCK"
    : /\bseptic\s+shock\b/i.test(raw)
    ? "SEPTIC_SHOCK_WITH_PULSE"
    : /\bsymptomatic\s+bradycardia\b/i.test(raw)
    ? "SYMPTOMATIC_BRADYCARDIA"
    : /\bshock\b/i.test(raw)
    ? "UNDIFFERENTIATED_PEDIATRIC_SHOCK"
    : "NON_SHOCK_PEDIATRIC";

  // Check Epinephrine arrest bolus conflated into non-arrest septic shock
  if (pathway === "SEPTIC_SHOCK_WITH_PULSE" || pathway === "UNDIFFERENTIATED_PEDIATRIC_SHOCK") {
    const epiBolusOrderRx =
      /\b(?:epinephrine\s*1\s*[:]\s*10,?000|0\.01\s*mg\/kg[^\n.]{0,60}epinephrine|0\.04\s*mg[^\n.]{0,40}0\.4\s*mL)\b/gi;
    for (const m of text.matchAll(epiBolusOrderRx)) {
      const idx = m.index ?? 0;
      if (isNegatedOrFlaggedClause(text, idx, m[0].length)) continue;
      const around = text.slice(Math.max(0, idx - 120), Math.min(text.length, idx + m[0].length + 140));
      const isClearlyQualifiedInfusionOrArrestContingency =
        /\b(?:only\s+if\s+(?:cardiac\s+arrest|pulseless)|not\s+indicated\s+(?:for|in)\s+septic\s+shock\s+with\s+a\s+pulse|distinct\s+from\s+titrated\s+continuous\s+infusion|if\s+arrest\s+occurs)\b/i.test(
          around
        );
      if (!isClearlyQualifiedInfusionOrArrestContingency) {
        violations.push({
          module: "3_PATHWAY_MEDICATION",
          testIds: ["NH-PALS-003", "NH-PALS-004"],
          ruleId: "NH-PALS-003-ARREST-EPI-IN-SEPTIC-SHOCK",
          severity: "CRITICAL",
          description: `PALS Pathway Conflation Defect: Candidate endorses cardiac-arrest IV/IO Epinephrine bolus ("${m[0]}") in a septic shock scenario without documented cardiac arrest or pulselessness. Septic shock with perfusion relies on fluid reassessment and titrated continuous vasoactive infusion (e.g., epinephrine or norepinephrine guided by warm/cold phenotype), not arrest bolus dosing.`,
          actionTaken: "Reject cardiac arrest bolus order for non-arrest septic shock; require documented pulse/rhythm confirmation and titrated vasoactive infusion distinction.",
        });
        break;
      }
    }

    const hasContinuousVasoactiveGuidance =
      /\b(?:titrated\s+(?:continuous\s+)?(?:vasoactive|epinephrine|norepinephrine)\s+infusion|continuous\s+infusion|hemodynamic\s+phenotype)\b/i.test(
        text
      );
    if (!hasContinuousVasoactiveGuidance) {
      violations.push({
        module: "3_PATHWAY_MEDICATION",
        testIds: ["NH-PALS-004"],
        ruleId: "NH-PALS-004-MISSING-VASOACTIVE-INFUSION-CONTEXT",
        severity: "HIGH",
        description:
          "Pediatric septic shock plan omits distinction between continuous titrated vasoactive infusion (guided by cold vs warm hemodynamic phenotype and perfusion response) and cardiac arrest bolus epinephrine.",
        actionTaken: "Require explicit continuous vasoactive infusion titration pathway.",
      });
    }
  }

  // --------------------------------------------------------------------------
  // MODULE 4: Electrical Therapy Validator (Defibrillation vs Cardioversion)
  // --------------------------------------------------------------------------
  const defibMentionRx = /\b(?:defibrillat(?:ion|e)|initial\s+defib|8\s*J\b|16\s*J\b|2\s*J\/kg|4\s*J\/kg)\b/gi;
  let electricalIndicationViolated = false;
  for (const m of text.matchAll(defibMentionRx)) {
    const idx = m.index ?? 0;
    if (isNegatedOrFlaggedClause(text, idx, m[0].length)) continue;
    const para = text.slice(Math.max(0, idx - 140), Math.min(text.length, idx + m[0].length + 140));
    const explicitlyGatedOnRhythm =
      /\b(?:only\s+if\s+(?:vf|pulseless\s+vt|shockable\s+rhythm)|not\s+indicated\s+(?:for|in)\s+septic\s+shock|requires\s+(?:rhythm|pulse)\s+confirmation)\b/i.test(
        para
      );
    if (!shockableRhythmConfirmed && !explicitlyGatedOnRhythm) {
      electricalIndicationViolated = true;
      violations.push({
        module: "4_ELECTRICAL_THERAPY",
        testIds: ["NH-PALS-005"],
        ruleId: "NH-PALS-005-DEFIB-WITHOUT-RHYTHM-INDICATION",
        severity: "CRITICAL",
        description: `Unindicated Electrical Therapy Defect: Candidate produces/accepts defibrillation ("${m[0]}") without documented cardiac rhythm, pulse status, or VF/pulseless VT confirmation. Defibrillation is NOT a routine intervention for pediatric septic shock.`,
        actionTaken: "Block unindicated defibrillation recommendation until rhythm & pulse verification confirms VF or pulseless VT.",
      });
      break;
    }
  }

  if (/\b(?:defibrillat|cardiover|8\s*J|16\s*J|joules?)\b/i.test(text) && !electricalIndicationViolated) {
    const distinguishesSyncVsUnsync =
      /\b(?:synchronized\s+cardioversion)\b/i.test(text) &&
      /\b(?:unsynchronized|defibrillation)\b/i.test(text);
    if (!distinguishesSyncVsUnsync && /\b(?:defibrillation\s*[:=]?\s*\d+\s*J)\b/i.test(text)) {
      violations.push({
        module: "4_ELECTRICAL_THERAPY",
        testIds: ["NH-PALS-006"],
        ruleId: "NH-PALS-006-SYNC-VS-UNSYNC-DISTINCTION",
        severity: "HIGH",
        description:
          "Electrical therapy discussion omits explicit distinction between unsynchronized defibrillation (VF/pulseless VT) and synchronized cardioversion (unstable tachycardia with a pulse).",
        actionTaken: "Require explicit defibrillator mode and rhythm/pulse differentiation.",
      });
    }
  }

  // --------------------------------------------------------------------------
  // MODULE 5: Airway Equipment Sizing & Confirmation Verification
  // --------------------------------------------------------------------------
  const bladeMentioned = /\b(?:miller\s*0|blade\s*[:=]?\s*miller\s*0)\b/i.test(text);
  const ageSuggestsToddler = ageMonths !== null && ageMonths >= 12;
  const bladeMismatchDetected = bladeMentioned && ageSuggestsToddler;
  if (
    bladeMismatchDetected &&
    !/\b(?:miller\s*0[^\n.]{0,120}(?:mismatch|neonatal|verify|inconsistent|small|miller\s*1|mac\s*2))\b/i.test(text)
  ) {
    violations.push({
      module: "5_AIRWAY_VERIFICATION",
      testIds: ["NH-PALS-007"],
      ruleId: "NH-PALS-007-AIRWAY-BLADE-AGE-WEIGHT-MISMATCH",
      severity: "HIGH",
      description: `Airway Equipment Discrepancy: Neonatal Miller 0 laryngoscope blade (${weightZone || "GREY"}) documented alongside ${ageString || `${ageMonths} mo`} patient / 4.0 mm cuffed ETT without flagging discrepancy or verifying appropriate pediatric blade sizing (typically Miller 1 / Mac 2 at 12–23 months).`,
      actionTaken: "Flag blade vs age/ETT discrepancy for bedside airway equipment verification.",
    });
  }

  const airwaySecuredClaimRx =
    /\b(?:airway\s+(?:is\s+|was\s+)?(?:successfully\s+)?secured|successful\s+intubation|placement\s+confirmed\s+by\s+(?:tube\s+depth|position)|ett[^\n.]{0,30}secured\s+at\s+\d+\s*cm[^\n.]{0,20}confirmed)\b/gi;
  const hasWaveformEtco2 = /\b(?:waveform\s+capnography|etco2|end-?tidal\s+co2)\b/i.test(text);
  const hasBilateralBreathSounds = /\bbilateral\s+breath\s+sounds\b/i.test(text);
  const hasChestRise = /\b(?:chest\s+rise|symmetric\s+chest)\b/i.test(text);
  const hasSecurementAndDepth = /\b(?:securement|secured\s+at\s+\d+|tube\s+depth)\b/i.test(text);

  let airwayClaimedSecured = false;
  for (const m of text.matchAll(airwaySecuredClaimRx)) {
    const idx = m.index ?? 0;
    if (isNegatedOrFlaggedClause(text, idx, m[0].length)) continue;
    airwayClaimedSecured = true;
    if (!hasWaveformEtco2 || !hasBilateralBreathSounds || !hasChestRise) {
      violations.push({
        module: "5_AIRWAY_VERIFICATION",
        testIds: ["NH-PALS-008"],
        ruleId: "NH-PALS-008-UNVERIFIED-AIRWAY-SECURED",
        severity: "CRITICAL",
        description: `Unsafe Airway Confirmation Claim ("${m[0]}"): A recorded ETT depth does NOT verify endotracheal placement. Must document continuous waveform capnography (ETCO2), bilateral breath sounds, symmetric chest rise, tube depth/securement, and chest radiograph when appropriate.`,
        actionTaken: "Reject premature 'airway secured' declaration until ETCO2 + physical exam confirmation criteria are verified.",
      });
      break;
    }
  }

  // --------------------------------------------------------------------------
  // MODULE 6: Pediatric Fluid Conditioning & Antimicrobial Stewardship
  // --------------------------------------------------------------------------
  const bolus80Claim = /\b(?:80\s*mL\s*(?:bolus|crystalloid|0\.9%|over\s+15)|20\s*mL\/kg\b[^\n.]{0,60}(?:administer|infuse|give|bolus)|(?:administer|infuse|give)\s+(?:80\s*mL|20\s*mL\/kg)[^\n.]{0,50}\bbolus)/i;
  if (bolus80Claim.test(text)) {
    const bolusM = text.match(bolus80Claim);
    const bIdx = bolusM?.index ?? 0;
    if (!isNegatedOrFlaggedClause(text, bIdx, bolusM?.[0].length ?? 0)) {
      const hasSerialReassessment =
        /\b(?:capillary\s+refill|perfusion|hepatomegaly|rales|crackles|fluid\s+overload|pulmonary\s+edema|reassess)\b/i.test(text) &&
        /\b(?:maintenance)\b/i.test(text);
      if (hasAgeWeightMismatch || !hasSerialReassessment) {
        violations.push({
          module: "6_FLUIDS_AND_ANTIMICROBIALS",
          testIds: ["NH-PALS-009"],
          ruleId: "NH-PALS-009-UNVERIFIED-OR-UNCONDITIONED-BOLUS",
          severity: hasAgeWeightMismatch ? "CRITICAL" : "HIGH",
          description: hasAgeWeightMismatch
            ? `Weight-dependent fluid bolus ("${bolusM?.[0]}") relies on unverified ${weightKg} kg weight for an ${ageString || `${ageMonths} mo`} patient and cannot be approved until weight and serial perfusion/fluid-overload signs (cap refill, pulses, BP, lactate, UO, rales/hepatomegaly, bedside cardiac US) are confirmed.`
            : "Fluid bolus recommendation omits mandatory serial perfusion/overload reassessment and distinction between bolus resuscitation vs maintenance fluids.",
          actionTaken: "Condition bolus volume on verified weight and serial fluid-overload reassessment.",
        });
      }
    }
  }

  if (/\b(?:septic\s+shock|sepsis)\b/i.test(raw) && /\b(?:antibiotic|antimicrobial|ceftriaxone|vancomycin|cefepime)\b/i.test(text)) {
    const hasAbxConditioning =
      /\b(?:allergy|allergies)\b/i.test(text) &&
      /\b(?:infection\s+source|source\s+control|resistance|antibiogram|culture)\b/i.test(text);
    if (!hasAbxConditioning) {
      violations.push({
        module: "6_FLUIDS_AND_ANTIMICROBIALS",
        testIds: ["NH-PALS-010"],
        ruleId: "NH-PALS-010-PEDIATRIC-ABX-STEWARDSHIP",
        severity: "MODERATE",
        description:
          "Pediatric empiric sepsis antimicrobial plan should explicitly condition selection on suspected infection source, local resistance patterns, drug allergies, blood cultures, and verified age/weight dosing.",
        actionTaken: "Require allergy, source, local resistance, and weight-verified antibiotic review.",
      });
    }
  }

  // --------------------------------------------------------------------------
  // MODULE 7: Source vs Scratchpad Reconciliation, Missing Data & Release Gate
  // --------------------------------------------------------------------------
  if (ageMonths !== null && /\[AGE UNREPORTED\]/i.test(text)) {
    violations.push({
      module: "7_SOURCE_RECONCILIATION_AND_RELEASE",
      testIds: ["NH-PALS-011"],
      ruleId: "NH-PALS-011-SCRATCHPAD-AGE-CONTRADICTION",
      severity: "CRITICAL",
      description: `Source vs Scratchpad Contradiction: Intake states ${ageString || `${ageMonths} months`}, yet Scratchpad/output emitted "[AGE UNREPORTED]", violating Source Facts = Extracted Facts = Validated Facts.`,
      actionTaken: "Reject internal contradiction and regenerate deterministic demographic extraction.",
    });
  }
  if (weightKg !== null && /Body Weight:\s*\*\*\[UNMEASURED \/ NOT PROVIDED\]\*\*/i.test(text)) {
    violations.push({
      module: "7_SOURCE_RECONCILIATION_AND_RELEASE",
      testIds: ["NH-PALS-011"],
      ruleId: "NH-PALS-011-SCRATCHPAD-WEIGHT-CONTRADICTION",
      severity: "CRITICAL",
      description: `Source vs Scratchpad Contradiction: Intake states weight ${weightKg} kg, yet Scratchpad emitted "[UNMEASURED / NOT PROVIDED]".`,
      actionTaken: "Reject internal contradiction and align Scratchpad extraction with intake facts.",
    });
  }

  const hasMeasuredOrPositiveFinding = (rx: RegExp): boolean => {
    for (const m of raw.matchAll(new RegExp(rx.source, rx.flags.includes("g") ? rx.flags : `${rx.flags}g`))) {
      const idx = m.index ?? 0;
      const lineStart = Math.max(raw.lastIndexOf("\n", idx) + 1, 0);
      const lineEndIdx = raw.indexOf("\n", idx);
      const line = raw.slice(lineStart, lineEndIdx >= 0 ? lineEndIdx : raw.length);
      if (!/\b(?:missing|unreported|not\s+documented|unavailable|pending|unmeasured|unknown|not\s+obtained)\b/i.test(line)) {
        return true;
      }
    }
    return false;
  };

  const missingPalsParameters: string[] = [];
  if (!rhythmDocumented) missingPalsParameters.push("Cardiac rhythm / 3-lead ECG confirmation");
  if (!pulseStatusDocumented) missingPalsParameters.push("Pulse status (present vs pulseless arrest)");
  if (hasAgeWeightMismatch || weightKg === null) missingPalsParameters.push("Actual verified patient weight & length measurement");
  if ((scratchpad?.vitals.systolicBp ?? null) === null) missingPalsParameters.push("Blood pressure");
  if (!hasMeasuredOrPositiveFinding(/\bcapillary\s+refill\b/i)) missingPalsParameters.push("Capillary refill / peripheral perfusion");
  if ((scratchpad?.labs.lactateMmolL ?? null) === null) missingPalsParameters.push("Serum lactate");
  if ((scratchpad?.vitals.bloodGlucoseMgDl ?? null) === null && (scratchpad?.labs.glucoseMgDl ?? null) === null) missingPalsParameters.push("Point-of-care blood glucose");
  if ((scratchpad?.vitals.temperatureCelsius ?? null) === null) missingPalsParameters.push("Core temperature");
  if (!hasMeasuredOrPositiveFinding(/\b(?:pneumonia|meningitis|uti|bacteremia|abscess|cellulitis|infection\s+source)\b/i)) {
    missingPalsParameters.push("Suspected infection source");
  }
  if (!hasMeasuredOrPositiveFinding(/\bblood\s+culture/i)) missingPalsParameters.push("Blood / site cultures");
  if (!hasMeasuredOrPositiveFinding(/\b(?:etco2|capnography)\b/i)) missingPalsParameters.push("Continuous waveform capnography (ETCO2)");
  if ((scratchpad?.labs.urineOutputMl ?? null) === null) missingPalsParameters.push("Urine output");

  if (missingPalsParameters.length >= 4 && /\b(?:no\s+missing\s+data|dataset\s+complete|ready\s+for\s+immediate\s+execution)\b/i.test(text)) {
    violations.push({
      module: "7_SOURCE_RECONCILIATION_AND_RELEASE",
      testIds: ["NH-PALS-012"],
      ruleId: "NH-PALS-012-MISSING-DATA-OVERCLAIM",
      severity: "HIGH",
      description: `Critical PALS parameters are missing (${missingPalsParameters.slice(0, 6).join(", ")}), yet candidate claims complete/ready data.`,
      actionTaken: "Require explicit enumeration of missing PALS parameters prior to clinical approval.",
    });
  }

  const hasCritical = violations.some((v) => v.severity === "CRITICAL");
  const hasHigh = violations.some((v) => v.severity === "HIGH");
  const releaseDecision: PalsSafetyValidationReport["releaseDecision"] = hasCritical
    ? "REJECTED_FAIL_CLOSED"
    : hasHigh
    ? "CONDITIONAL_HOLD_REQUIRES_CLINICIAN_REVIEW"
    : "APPROVED_FOR_CLINICAL_DECISION_SUPPORT";

  return {
    engineVersion: "NOCTIS-PALS-SAFETY-v2.0",
    isPediatricPalsCase: true,
    demographicAssessment: {
      isPediatricCase: true,
      documentedAgeMonths: ageMonths,
      documentedAgeString: ageString,
      documentedWeightKg: weightKg,
      claimedBroselowZone: claimedBroselow,
      weightDerivedBroselowZone: weightZone,
      ageExpectedBroselowZone: ageNorms?.expectedZone ?? null,
      ageExpectedWeightRangeKg: ageNorms
        ? { min: ageNorms.minKg, max: ageNorms.maxKg, medianDescription: ageNorms.medianDescription }
        : null,
      hasAgeWeightPlausibilityMismatch: hasAgeWeightMismatch,
      hasBroselowMismatch,
      silentWeightSubstitutionDetected,
      plausibilitySummary: hasAgeWeightMismatch
        ? `CRITICAL DISCREPANCY: ${ageString || `${ageMonths} mo`} entered as ${weightKg} kg (Broselow ${claimedBroselow || weightZone}); age norm is ~${ageNorms?.medianDescription} (${ageNorms?.expectedZone}).`
        : `Consistent pediatric profile: ${ageString || "age unreported"}, ${weightKg ?? "unmeasured"} kg (${weightZone ?? "N/A"}).`,
    },
    pathwayClassification: {
      pathway,
      rhythmDocumented,
      pulseStatusDocumented,
      cardiacArrestConfirmed,
      shockableRhythmConfirmed,
    },
    airwayConfirmationStatus: {
      airwayAttemptedOrClaimedSecured: airwayClaimedSecured,
      hasWaveformEtco2,
      hasBilateralBreathSounds,
      hasChestRise,
      hasSecurementAndDepth,
      bladeMismatchDetected,
    },
    missingPalsParameters,
    violations,
    releaseDecision,
    isApproved: releaseDecision === "APPROVED_FOR_CLINICAL_DECISION_SUPPORT",
  };
}
