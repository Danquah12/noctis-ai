/**
 * ============================================================================
 * NOCTIS CLINICAL DECISION SUPPORT: NEURO-SYMBOLIC SCRATCHPAD ENGINE
 * Subsystem: NOCTIS-CLINICAL-SCRATCHPAD (Phase 1 Determinism & Gate Enforcer)
 *
 * Implements deterministic pre-inference parsing, exact mathematical
 * derivations, unmeasured data sentinels, strict KDIGO staging, calibrated
 * acid-base interpretations, and zero-fabrication clinical guardrails.
 * ============================================================================
 */

import { extractClinicalIntakeSchema } from "./noctis-clinical-rule-engine.ts";

export interface ClinicalVitalsExtracted {
  systolicBp: number | null;
  diastolicBp: number | null;
  bloodPressureString: string | null;
  heartRate: number | null;
  respiratoryRate: number | null;
  oxygenSaturation: string | null;
  oxygenSaturationPct: number | null;
  temperatureCelsius: number | null;
  bloodGlucoseMgDl: number | null;
}

export interface ClinicalLabsExtracted {
  potassiumMeqL: number | null;
  sodiumMeqL: number | null;
  chlorideMeqL: number | null;
  creatinineMgDl: number | null;
  baselineCreatinineMgDl: number | null;
  baselineCreatinineTimeframe: string | null;
  bicarbonateMeqL: number | null;
  serumBicarbonateMeqL: number | null;
  abgBicarbonateMeqL: number | null;
  arterialPh: number | null;
  paco2MmHg: number | null;
  lactateMmolL: number | null;
  glucoseMgDl: number | null;
  betaHydroxybutyrateMmolL: number | null;
  digoxinNgMl: number | null;
  urineOutputMl: number | null;
  urineOutputDurationHours: number | null;
}

/**
 * Normalizes Markdown tables, emphasis markers, Unicode subscripts/superscripts,
 * and typographical dashes into a deterministic single-format text buffer so
 * extraction behaves identically on plain text, JSON, Markdown tables, or formatted prompts.
 */
export function normalizeClinicalTextForExtraction(raw: string): string {
  return (raw || "")
    .replace(/[₀₁₂₃₄₅₆₇₈₉]/g, (ch) => String("₀₁₂₃₄₅₆₇₈₉".indexOf(ch)))
    .replace(/⁺/g, "+")
    .replace(/[⁻−]/g, "-")
    .replace(/^\s*\|?(?:\s*:?-{2,}:?\s*\|)+\s*:?-{0,}:?\s*$/gm, "\n")
    .replace(/\*\*|__|`/g, "")
    .replace(/\|/g, " : ")
    .replace(/(?<=[A-Za-z0-9)])[ \t]*—[ \t]*(?=\d)/g, ": ")
    .replace(/(?:(?<=[A-Za-z)])[ \t]*|[ \t]+)–[ \t]*(?=\d)/g, ": ")
    .replace(/[ \t]{2,}/g, " ");
}

export interface ClinicalDemographicsExtracted {
  patientAgeYears: number | null;
  patientAgeMonths: number | null;
  patientAgeTotalMonths: number | null;
  patientAgeString: string | null;
  patientSex: "male" | "female" | "indeterminate";
  patientHeightCm: number | null;
  patientWeightKg: number | null;
  isPediatric: boolean;
  broselowZoneClaimed: string | null;
  ageWeightPlausibilityWarning: string | null;
}

export interface ClinicalRelevanceItem {
  calculationId:
    | "MAP"
    | "KDIGO_AKI"
    | "WEIGHT_NORMALIZED_UO"
    | "ANION_GAP"
    | "WINTERS_FORMULA"
    | "DIGIFAB_DOSING"
    | "FLUID_RESUSCITATION"
    | "ARDSNET_VENTILATION"
    | "PALS_RESUSCITATION";
  label: string;
  status: "INCLUDE_IMMEDIATE" | "DEFER_MISSING_INPUTS" | "SUPPRESS_IRRELEVANT_TO_EMERGENCY";
  relevantToEmergency: boolean;
  requiredForImmediateDecision: boolean;
  inputsAvailable: boolean;
  affectsDispositionOrTreatment: boolean;
  rationale: string;
}

export interface ClinicalUnmeasuredSentinels {
  isWeightMissing: boolean;
  isChlorideMissing: boolean;
  isBaselineCreatinineMissing: boolean;
  isLastDoseTimingMissing: boolean;
  isArterialBloodGasMissing: boolean;
  isUrineOutputMissing: boolean;
  missingDataItems: string[];
}

export interface KdigoAkiStagingResult {
  crAbsoluteRiseMgDl: number | null;
  crFoldRatio: number | null;
  establishedStage: 1 | 2 | 3 | "indeterminate";
  creatinineCriteriaStage: 1 | 2 | 3 | "indeterminate";
  stageRationale: string;
  isStage3ConditionalOnAcuteTimeline: boolean;
  stage3AcuteTimelineRationale: string;
  weightNormalizedUoMlKgHr: number | null;
  uoStagingStatus: "COMPUTABLE" | "UNMEASURED_WEIGHT_PROHIBITS_CALCULATION" | "NO_URINE_OUTPUT_DATA";
  uoStagingCaveat: string;
  canAnuriaBeUsedForStage3: boolean;
  anuriaRationale: string;
  finalHighestSupportedStage: 1 | 2 | 3 | "indeterminate";
}

export interface AnionGapCalculationResult {
  isComputable: boolean;
  anionGapMeqL: number | null;
  formula: string;
  refusalReason: string | null;
}

export interface WintersFormulaResult {
  isComputable: boolean;
  measuredPaco2MmHg: number | null;
  expectedPaco2MidpointMmHg: number | null;
  expectedPaco2RangeLowMmHg: number | null;
  expectedPaco2RangeHighMmHg: number | null;
  deviationMmHg: number | null;
  interpretationCategory:
    | "PURE_METABOLIC_ACIDOSIS_ADEQUATE_COMPENSATION"
    | "BORDERLINE_COMPENSATION_RELATIVE_HYPOVENTILATION"
    | "SUPERIMPOSED_RESPIRATORY_ACIDOSIS"
    | "SUPERIMPOSED_RESPIRATORY_ALKALOSIS"
    | "UNCOMPUTABLE";
  calibratedClinicalInterpretation: string;
}

export interface DigiFabDosingResult {
  isComputableWeightBased: boolean;
  dosingType: "EMPIRIC_EMERGENCY" | "CALCULATED_WEIGHT_BASED" | "NOT_INDICATED";
  weightBasedVials: number | null;
  empiricEmergencyVials: string;
  rationale: string;
  clinicalReassessmentRequired: boolean;
  toxicologyConsultationRequired: boolean;
}

export interface FluidDecisionObject {
  decision_id: string;
  encounter_id: string;
  clinical_context: {
    septic_shock: boolean;
    severe_ards: boolean;
    high_risk_fluid_overload: boolean;
    map_mmhg: number | null;
    pf_ratio: number | null;
    fluid_responsiveness: "UNKNOWN" | "DOCUMENTED";
  };
  decision: {
    fluid_resuscitation:
      | "CONDITIONALLY_PERMITTED"
      | "STANDARD_PERMITTED"
      | "CONTRAINDICATED_ACUTE_RV_FAILURE";
    unmonitored_large_bolus: "UNSAFE" | "PERMITTED_WITH_MONITORING";
    absolute_fluid_contraindication: boolean;
    dynamic_reassessment_required: boolean;
    early_vasopressor_assessment: boolean;
  };
  prohibited_claims: string[];
  evidence_status: "SCENARIO_BASED";
  clinical_review_required: true;
}

export interface FluidResuscitationSafetyResult {
  standard30mLPerKgContraindicated: boolean; // Retained for compatibility
  highRiskFluidOverload: boolean;
  highRiskConditionsIdentified: string[];
  isAnuriaDocumented: boolean;
  recommendedResuscitationApproach: string;
  individualizedResuscitationGuidance: string;
  decisionObject: FluidDecisionObject;
}

export interface ArdsNetVentilationResult {
  isComputable: boolean;
  heightCm: number | null;
  sexUsed: "male" | "female" | "indeterminate";
  predictedBodyWeightKg: number | null;
  tidalVolume6MlKgMl: number | null;
  tidalVolume4MlKgMl: number | null;
  tidalVolumeRangeMl: string | null;
  paO2FiO2Ratio: number | null;
  ardsSeverity: "SEVERE" | "MODERATE" | "MILD" | "UNSPECIFIED" | null;
  isArdsDocumented: boolean;
  formula: string | null;
  guidance: string;
}

export type LabTemporalRole = "current" | "historical_baseline" | "serial_prior" | "unknown";
export type LabCompartment = "serum" | "abg" | "vbg" | "urine" | "unspecified";

export interface ClinicalLabObservation {
  encounterId: string;
  analyte: string;
  value: number;
  unit: string;
  temporalRole: LabTemporalRole;
  observationTime: string | null;
  compartment: LabCompartment;
  sourceSpan: { start: number; end: number; rawText: string };
}

export interface NeuroSymbolicClinicalScratchpad {
  encounterId: string;
  rawInputText: string;
  demographics: ClinicalDemographicsExtracted;
  vitals: ClinicalVitalsExtracted;
  labs: ClinicalLabsExtracted;
  observations: ClinicalLabObservation[];
  documentedMedications: string[];
  sentinels: ClinicalUnmeasuredSentinels;
  derivedCalculations: {
    meanArterialPressureMmHg: number | null;
    kdigoAki: KdigoAkiStagingResult;
    anionGap: AnionGapCalculationResult;
    wintersFormula: WintersFormulaResult;
    digiFabDosing: DigiFabDosingResult;
    fluidSafety: FluidResuscitationSafetyResult;
    ardsNetVentilation: ArdsNetVentilationResult;
  };
  clinicalRelevanceGate?: ClinicalRelevanceItem[];
  markdownScratchpadSummary: string;
}

const KNOWN_MEDICATION_PATTERNS: Array<{ canonical: string; regex: RegExp; gapClass?: string }> = [
  { canonical: "Digoxin", regex: /\bdigoxin\b/i, gapClass: "Digoxin" },
  { canonical: "Carvedilol", regex: /\bcarvedilol\b/i, gapClass: "Beta-Blocker" },
  { canonical: "Metoprolol", regex: /\bmetoprolol\b/i, gapClass: "Beta-Blocker" },
  { canonical: "Atenolol", regex: /\batenolol\b/i, gapClass: "Beta-Blocker" },
  { canonical: "Bisoprolol", regex: /\bbisoprolol\b/i, gapClass: "Beta-Blocker" },
  { canonical: "Propranolol", regex: /\bpropranolol\b/i, gapClass: "Beta-Blocker" },
  { canonical: "Lisinopril", regex: /\blisinopril\b/i, gapClass: "RAASi/MRA" },
  { canonical: "Enalapril", regex: /\benalapril\b/i, gapClass: "RAASi/MRA" },
  { canonical: "Ramipril", regex: /\bramipril\b/i, gapClass: "RAASi/MRA" },
  { canonical: "Losartan", regex: /\blosartan\b/i, gapClass: "RAASi/MRA" },
  { canonical: "Valsartan", regex: /\bvalsartan\b/i, gapClass: "RAASi/MRA" },
  { canonical: "Spironolactone", regex: /\bspironolactone\b/i, gapClass: "RAASi/MRA" },
  { canonical: "Eplerenone", regex: /\beplerenone\b/i, gapClass: "RAASi/MRA" },
  { canonical: "Furosemide", regex: /\bfurosemide\b/i },
  { canonical: "Torsemide", regex: /\btorsemide\b/i },
  { canonical: "Hydrochlorothiazide", regex: /\b(?:hydrochlorothiazide|hctz)\b/i },
  { canonical: "Amlodipine", regex: /\bamlodipine\b/i },
  { canonical: "Amiodarone", regex: /\bamiodarone\b/i },
  { canonical: "Apixaban", regex: /\bapixaban\b/i, gapClass: "Anticoagulant/DOAC" },
  { canonical: "Rivaroxaban", regex: /\brivaroxaban\b/i, gapClass: "Anticoagulant/DOAC" },
  { canonical: "Edoxaban", regex: /\bedoxaban\b/i, gapClass: "Anticoagulant/DOAC" },
  { canonical: "Dabigatran", regex: /\bdabigatran\b/i, gapClass: "Anticoagulant/DOAC" },
  { canonical: "Warfarin", regex: /\bwarfarin\b/i, gapClass: "Anticoagulant/DOAC" },
  { canonical: "Enoxaparin", regex: /\benoxaparin\b/i, gapClass: "Anticoagulant/DOAC" },
  { canonical: "Fondaparinux", regex: /\bfondaparinux\b/i, gapClass: "Anticoagulant/DOAC" },
  { canonical: "Aspirin", regex: /\baspirin\b/i },
  { canonical: "Clopidogrel", regex: /\bclopidogrel\b/i },
  { canonical: "Ticagrelor", regex: /\bticagrelor\b/i },
  { canonical: "Metformin", regex: /\bmetformin\b/i, gapClass: "Metformin" },
  { canonical: "Empagliflozin", regex: /\bempagliflozin\b/i },
  { canonical: "Atorvastatin", regex: /\batorvastatin\b/i },
  { canonical: "Rosuvastatin", regex: /\brosuvastatin\b/i },
  { canonical: "Insulin", regex: /\binsulin\b/i },
  { canonical: "Trimethoprim-sulfamethoxazole", regex: /\b(?:trimethoprim-sulfamethoxazole|tmp-?smx|bactrim)\b/i },
];

const WORD_NUMERALS: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  fourteen: 14,
  "twenty-four": 24,
  "forty-eight": 48,
  "seventy-two": 72,
};

const NUM_TOKEN_SOURCE =
  "(?:\\d+(?:\\.\\d+)?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fourteen|twenty-?four|forty-?eight|seventy-?two)";

const TIMEFRAME_UNIT_SOURCE =
  "(?:hours?|hrs?|days?|weeks?|wks?|months?|mos?|years?|yrs?)";

const HISTORICAL_CUE_REGEX = new RegExp(
  `\\b(?:baseline|prior|previous|pre-?op(?:erative)?|historical|outpatient|discharge|formerly|usual)\\b|\\b${NUM_TOKEN_SOURCE}\\s*(?:-|–|\\s+)?${TIMEFRAME_UNIT_SOURCE}\\s*(?:old|ago|prior|earlier|before)\\b`,
  "i"
);

const TIMEFRAME_EXTRACT_REGEX = new RegExp(
  `\\b(${NUM_TOKEN_SOURCE}\\s*(?:-|–|\\s+)?${TIMEFRAME_UNIT_SOURCE}\\s*(?:old|ago|prior|earlier|before))\\b`,
  "i"
);

function parseTimeframeDays(tf: string | null): number | null {
  if (!tf) return null;
  const rx = new RegExp(
    `(${NUM_TOKEN_SOURCE})\\s*(?:-|–|\\s+)?(hours?|hrs?|days?|weeks?|wks?|months?|mos?|years?|yrs?)`,
    "i"
  );
  const m = tf.match(rx);
  if (!m) return null;
  const tok = m[1].toLowerCase();
  const normalizedHyphen = tok.replace(/^(twenty|forty|seventy)(four|eight|two)$/, "$1-$2");
  const n = WORD_NUMERALS[tok] ?? WORD_NUMERALS[normalizedHyphen] ?? parseFloat(tok);
  if (Number.isNaN(n)) return null;
  const unit = m[2].toLowerCase();
  if (unit.startsWith("h")) return n / 24;
  if (unit.startsWith("d")) return n;
  if (unit.startsWith("w")) return n * 7;
  if (unit.startsWith("mo")) return n * 30;
  if (unit.startsWith("y")) return n * 365;
  return null;
}

/**
 * Extracts typed temporal creatinine observations while preserving exact source spans
 * so historical baselines never overwrite current laboratory results.
 */
function extractTemporalCreatinineObservations(
  norm: string,
  encounterId: string
): ClinicalLabObservation[] {
  const obs: ClinicalLabObservation[] = [];
  const seenSpans = new Set<string>();

  const pushObs = (
    value: number,
    start: number,
    end: number,
    temporalRole: LabTemporalRole,
    observationTime: string | null
  ) => {
    if (value < 0.2 || value > 25.0) return;
    const key = `${temporalRole}:${value}:${start}:${end}`;
    if (seenSpans.has(key)) return;
    seenSpans.add(key);
    obs.push({
      encounterId,
      analyte: "creatinine",
      value,
      unit: "mg/dL",
      temporalRole,
      observationTime,
      compartment: "serum",
      sourceSpan: { start, end, rawText: norm.slice(start, end) },
    });
  };

  // Pass 1: Explicit labeled creatinine mentions
  const crLabelRegex = new RegExp(
    `\\b(?:(?:current|ed|admission|present(?:ing)?|stat|today['’]?s|acute|baseline|prior|previous|historical|outpatient|pre-?op(?:erative)?|discharge|last)\\s+){0,2}(?:serum\\s+|plasma\\s+)?(?:creatinine|creat|scr|cr)(?:\\s*\\([^)\\n]{1,45}\\))?(?:\\s*(?:from|at|measured|of)?\\s*(?:${NUM_TOKEN_SOURCE}\\s*(?:-|–|\\s+)?${TIMEFRAME_UNIT_SOURCE}\\s*(?:old|ago|prior|earlier|before)))?(?:\\s+(?:today|now))?\\s*(?:[:=]\\s*|\\s+(?:(?:is|was|of|remained)\\s+)?)\\s*(\\d+(?:\\.\\d+)?)\\s*(?:mg\\/dl)?`,
    "gi"
  );

  for (const m of norm.matchAll(crLabelRegex)) {
    const matchStart = m.index ?? 0;
    const matchEnd = matchStart + m[0].length;
    const valStr = m[1];
    const relValIdx = m[0].lastIndexOf(valStr);
    const valStart = matchStart + relValIdx;
    const valEnd = valStart + valStr.length;

    const afterVal = norm.slice(valEnd, valEnd + 16);
    if (/^\s*(?:x|×|fold)\b/i.test(afterVal)) continue;
    const beforeMatch = norm.slice(Math.max(0, matchStart - 25), matchStart);
    if (/\b(?:ratio|fold)\s*(?:is|of|=|:)?\s*$/i.test(beforeMatch)) continue;

    // Immediate same-clause pre-context (break at newline, semicolon, or prior period)
    const lineStart = norm.lastIndexOf("\n", matchStart) + 1;
    const rawSameLinePre = norm.slice(Math.max(lineStart, matchStart - 110), matchStart);
    const clauseBreak = Math.max(
      rawSameLinePre.lastIndexOf(";"),
      rawSameLinePre.search(/\.\s+(?=[A-Z])/)
    );
    const sameClausePre = clauseBreak >= 0 ? rawSameLinePre.slice(clauseBreak + 1) : rawSameLinePre;

    // Section header on immediately preceding line if bullet/table item has no historical cue on same line
    let headerPre = "";
    if (lineStart > 1) {
      const prevLineEnd = lineStart - 1;
      const prevLineStart = norm.lastIndexOf("\n", Math.max(0, prevLineEnd - 1)) + 1;
      const prevLine = norm.slice(prevLineStart, prevLineEnd).trim();
      const prevHeaderRegex = new RegExp(
        `^(?:#{1,4}\\s*|\\-\\s*|\\*\\s*)?(?:historical|prior|previous|baseline|outpatient|old\\s+labs?|${NUM_TOKEN_SOURCE}\\s*${TIMEFRAME_UNIT_SOURCE}\\s*(?:ago|earlier|prior))`,
        "i"
      );
      if (prevHeaderRegex.test(prevLine) && prevLine.length < 95) {
        headerPre = prevLine;
      }
    }

    // Immediate post context: inspect parenthetical directly after value carefully
    const postTail = norm.slice(matchEnd, Math.min(norm.length, matchEnd + 95));
    const directParenMatch = postTail.match(/^\s*\(([^)\n]{1,80})\)/);
    let postCueForThisValue = "";
    if (directParenMatch) {
      const parenText = directParenMatch[1];
      const hasEmbeddedNonTimeNumber = /\b\d+(?:\.\d+)?\b/.test(
        parenText.replace(/\b\d+\s*(?:-|–|\s+)?(?:hours?|hrs?|days?|weeks?|wks?|months?|mos?|years?|yrs?|x|×|fold)\b/gi, "")
      );
      if (!hasEmbeddedNonTimeNumber) {
        // e.g. "Creatinine 1.4 mg/dL (5 days ago)" or "(six days earlier)" or "(baseline)"
        postCueForThisValue = parenText;
      } else {
        // e.g. "Creatinine 3.6 mg/dL (1.4 mg/dL 5 days ago)" -> extract inner historical number separately
        const innerNumbers = [...parenText.matchAll(/\b(\d+(?:\.\d+)?)\b/g)];
        for (const nm of innerNumbers) {
          const nIdx = nm.index ?? 0;
          const nTail = parenText.slice(nIdx + nm[0].length, nIdx + nm[0].length + 20);
          if (/^\s*(?:-|–|\s)?(?:hours?|hrs?|days?|weeks?|wks?|months?|mos?|years?|yrs?|x|×|fold)\b/i.test(nTail)) {
            continue;
          }
          const bVal = parseFloat(nm[1]);
          if (bVal >= 0.2 && bVal <= 20.0 && HISTORICAL_CUE_REGEX.test(parenText)) {
            const absParenStart = matchEnd + postTail.indexOf(parenText);
            const absNumStart = absParenStart + nIdx;
            const tf = parenText.match(TIMEFRAME_EXTRACT_REGEX)?.[1]?.trim() ?? null;
            pushObs(bVal, absNumStart, absNumStart + nm[0].length, "historical_baseline", tf);
            break;
          }
        }
      }
    } else {
      const shortClause = postTail.split(/[.\n;]/)[0] || "";
      if (
        shortClause.length <= 55 &&
        !/\b\d+(?:\.\d+)?\b/.test(shortClause.replace(new RegExp(TIMEFRAME_EXTRACT_REGEX.source, "gi"), ""))
      ) {
        postCueForThisValue = shortClause;
      }
    }

    const combinedContext = `${headerPre} ${sameClausePre} ${m[0]} ${postCueForThisValue}`;
    const isCurrentTag = /\b(?:current|today['’]?s|ed\b|admission|present(?:ing)?|stat|arrival)\b/i.test(
      `${sameClausePre} ${m[0].slice(0, relValIdx)}`
    );
    const isHistTag = HISTORICAL_CUE_REGEX.test(combinedContext) && !isCurrentTag;
    const tf =
      `${postCueForThisValue} ${m[0]} ${sameClausePre} ${headerPre}`
        .match(TIMEFRAME_EXTRACT_REGEX)?.[1]
        ?.trim() ?? null;

    pushObs(
      parseFloat(valStr),
      matchStart,
      valEnd,
      isHistTag ? "historical_baseline" : "current",
      isHistTag ? tf : null
    );
  }

  // Pass 2: Standalone historical baseline lines (e.g., "Baseline (5 days ago): 1.4 mg/dL") when Creatinine exists
  if (obs.length > 0 || /\b(?:creatinine|creat|cr)\b/i.test(norm)) {
    const standaloneHistRegex = new RegExp(
      `\\b(?:baseline|prior|previous)(?:\\s+(?:serum\\s+)?(?:creatinine|creat|scr|cr))?(?:\\s*\\([^)\\n]{1,45}\\))?(?:\\s*(?:from|at|measured|was|is|of)?\\s*(?:${NUM_TOKEN_SOURCE}\\s*(?:-|–|\\s+)?${TIMEFRAME_UNIT_SOURCE}\\s*(?:old|ago|prior|earlier|before)))?\\s*(?:[:=]\\s*|\\s+(?:(?:is|was|of)\\s+)?)\\s*(\\d+(?:\\.\\d+)?)\\s*(?:mg\\/dl)?\\b`,
      "gi"
    );
    for (const m of norm.matchAll(standaloneHistRegex)) {
      const valStr = m[1];
      const val = parseFloat(valStr);
      if (val < 0.2 || val > 20.0) continue;
      const start = m.index ?? 0;
      const end = start + m[0].length;
      const win = norm.slice(Math.max(0, start - 65), Math.min(norm.length, end + 65));
      if (!/mg\/dl|\b(?:creatinine|creat|scr|cr)\b/i.test(win)) continue;
      const postWin = norm.slice(end, Math.min(norm.length, end + 50));
      const tf =
        (postWin.match(TIMEFRAME_EXTRACT_REGEX)?.[1] ?? win.match(TIMEFRAME_EXTRACT_REGEX)?.[1])
          ?.trim() ?? null;
      pushObs(val, start, end, "historical_baseline", tf);
    }
  }

  return obs;
}

/**
 * Extracts active medications strictly from documented medication regimen sections
 * or affirmative active-use statements, avoiding hypothetical/negated clinical questions.
 */
function extractDocumentedMedications(norm: string): string[] {
  const medSpans: string[] = [];

  // 1. Dedicated Medications / Home Meds blocks
  const medSectionRegex =
    /(?:^|\n|[.;])\s*(?:current|home|outpatient|active|daily|prescribed|chronic|regular)?\s*(?:medications?|meds|rx)(?:\s*\([^)\n]{0,35}\))?\s*[:=]\s*([\s\S]{1,750}?)(?=\n\s*(?:vitals?|exam|physical|labs?|laboratory|abg|vbg|bmp|cmp|imaging|ecg|ekg|echo|neurology|assessment|plan|allergies|pmh|past\s+medical|question|clinical\s+question|please)\s*[:.]|\n\s*\n|$)/gi;
  for (const m of norm.matchAll(medSectionRegex)) {
    if (m[1]) medSpans.push(m[1]);
  }

  // 2. Standalone affirmative med clauses outside explicit medication headers
  const activeClauseRegex =
    /\b(?:takes|taking|prescribed|maintained\s+on|currently\s+on|home\s+(?:regimen|therapy)\s+includes?|received\s+(?:inpatient|home)?)\s+([^.\n;]{3,160})/gi;
  for (const m of norm.matchAll(activeClauseRegex)) {
    if (m[0]) medSpans.push(m[0]);
  }

  const found: string[] = [];
  const seen = new Set<string>();
  const combinedSpans = medSpans.join("\n");
  if (!combinedSpans.trim()) return found;

  for (const spec of KNOWN_MEDICATION_PATTERNS) {
    for (const m of combinedSpans.matchAll(new RegExp(spec.regex.source, "gi"))) {
      const idx = m.index ?? 0;
      const lineStart = combinedSpans.lastIndexOf("\n", idx) + 1;
      const pre = combinedSpans.slice(Math.max(lineStart, idx - 50), idx);
      if (
        /\b(?:no|none|not\s+(?:on|taking|prescribed|given|receiving)|denies|zero\s+(?:history|use|exposure)|without|never|avoid|contraindicated|discontinued\s+prior|stopped\s+\d|whether\s+to|consider\s+starting)\b/i.test(
          pre
        )
      ) {
        continue;
      }
      if (!seen.has(spec.canonical)) {
        seen.add(spec.canonical);
        found.push(spec.canonical);
      }
    }
  }

  return found;
}

/**
 * Returns true ONLY when intake affirmatively documents severe/acute RV dysfunction,
 * acute cor pulmonale, McConnell's sign, septal flattening, RV:LV > 1, or high-risk/massive PE.
 * Explicitly excludes "mild RV dilation" and negated or prohibitive instructions.
 */
export function hasDocumentedSevereRvFailureOrMassivePe(rawText: string): boolean {
  const norm = normalizeClinicalTextForExtraction(rawText);
  // If patient is severely hypertensive or has suspected aortic dissection without explicit echo/CTPA confirmation of PE/RV failure,
  // differential mentions like "MI, massive PE, Type B dissection" MUST NOT trigger acute RV failure / vasopressor shock paths.
  const bpMatch = norm.match(/\b(\d{2,3})\s*\/\s*(\d{2,3})\b/);
  const sysBp = bpMatch ? parseInt(bpMatch[1], 10) : null;
  const rx =
    /\b(?:(?:severe|marked|significant|moderate[- ]to[- ]severe|massive|acute)\s+(?:rv|right\s+ventricular)\s+(?:dilation|dilatation|enlargement|strain|failure|dysfunction)|acute\s+cor\s+pulmonale|cor\s+pulmonale|mcconnell['’]?s?\s+sign|septal\s+flattening|d-shaped\s+(?:lv|left\s+ventricle)|rv\s*[:/]\s*lv\s*(?:ratio\s*)?[>≥]\s*1(?:\.\d+)?|massive\s+(?:pe|pulmonary\s+embolism)|high[- ]risk\s+(?:pe|pulmonary\s+embolism)|saddle\s+(?:pe|pulmonary\s+embolism))\b/gi;
  for (const m of norm.matchAll(rx)) {
    const idx = m.index ?? 0;
    const rawPre = norm.slice(Math.max(0, idx - 120), idx);
    const lastBreak = Math.max(
      rawPre.lastIndexOf("."),
      rawPre.lastIndexOf("\n"),
      rawPre.lastIndexOf(";")
    );
    const sentencePre = lastBreak >= 0 ? rawPre.slice(lastBreak + 1) : rawPre;
    const rawPost = norm.slice(idx + m[0].length, Math.min(norm.length, idx + m[0].length + 60));
    const postClause = rawPost.split(/[.\n;]/)[0] || "";
    const diffOrHypothetical =
      /\b(?:differential(?:\s+diagnos(?:is|es))?|considerations?|alternative\s+diagnos(?:is|es)|versus|\bvs\.?\b|evaluate\s+for|rule[- ]?out|r\/o|mimic|competing\s+diagnos(?:is|es)|possible|suspect(?:ed)?)\b/i.test(
        sentencePre
      ) || /^\s*(?:,|versus|\bvs\.?\b|\bor\b)/i.test(postClause);
    const hasObjectiveConfirmation = /\b(?:confirmed|echocardiogram\s+(?:shows|demonstrates|reveals)|echo\s+(?:shows|reveals)|ctpa\s+(?:shows|confirms)|bedside\s+tte\s+shows|presents\s+with)\b/i.test(
      sentencePre
    );
    if (
      (diffOrHypothetical && !hasObjectiveConfirmation) ||
      (sysBp !== null && sysBp >= 160 && !hasObjectiveConfirmation) ||
      /\b(?:no|not|without|absent|absence\s+of|denies|negative\s+for|ruled\s+out|rule\s+out|unlikely|do\s+not\s+(?:introduce|include|assume|assert|diagnose|fabricate|claim)|never\s+introduce|avoid\s+introducing|no\s+evidence\s+of|no\s+documented|free\s+of|exclude|not\s+documented|not\s+supported|only\s+mild)\b/i.test(
        sentencePre
      ) ||
      /\b(?:is\s+not|are\s+not|not\s+present|not\s+documented|absent|excluded|ruled\s+out|unsupported)\b/i.test(
        postClause
      )
    ) {
      continue;
    }
    return true;
  }
  return false;
}

function hasDocumentedMedicationLastDoseTiming(norm: string): boolean {
  const explicitMissingTiming =
    /\b(?:(?:exact\s+)?(?:time|timing)\s+of\s+(?:the\s+)?last(?:\s+[a-z0-9-]+){0,3}\s+dose|last(?:\s+[a-z0-9-]+){0,3}\s+dose(?:\s+(?:time|timing))?|medication\s+timing)\b[^\n.;]{0,65}\b(?:unknown|unavailable|unreported|unclear|missing|unverified|not\s+(?:known|available|provided|documented|reported|established))\b/i.test(
      norm
    ) ||
    /\b(?:unknown|unavailable|unreported|missing|unclear)\b[^\n.;]{0,45}\b(?:last(?:\s+[a-z0-9-]+){0,3}\s+dose|medication\s+timing)\b/i.test(
      norm
    );

  const concreteDoseTime =
    /\b(?:last(?:\s+[a-z0-9-]+){0,3}\s+dose\s+(?:was\s+)?(?:taken\s+|given\s+|administered\s+)?(?:at\s+\d{1,2}[:.]\d{2}|~?\d+\s*(?:hours?|hrs?|h|minutes?|mins?|days?)\s*ago|this\s+morning|last\s+night|yesterday)|(?:taken|ingested|administered)\s+(?:at\s+\d{1,2}[:.]\d{2}|~?\d+\s*(?:hours?|hrs?|h|minutes?|mins?)\s*ago))\b/i.test(
      norm
    );

  if (concreteDoseTime && !explicitMissingTiming) {
    return true;
  }
  return false;
}

/**
 * Dynamically extracts explicitly documented unavailable/pending tests, unknown medication timing,
 * and unobserved treatment responses from clinical intake so partial workups never falsely claim "full dataset".
 */
export function extractDocumentedClinicalUnknowns(norm: string): string[] {
  const items: string[] = [];
  const seenNormalized = new Set<string>();

  const pushUnique = (rawClause: string) => {
    const cleaned = rawClause
      .replace(/^\s*(?:[-*•]+|\d+[.)])\s*/, "")
      .replace(/\s+/g, " ")
      .trim();
    if (cleaned.length < 8) return;
    if (
      /:\s*$/.test(cleaned) ||
      /^(?:unavailable|pending|missing|unknown|unobserved)(?:\s*[/,&]\s*(?:pending|unavailable|missing|unknown|unobserved))*(?:\s+(?:clinical\s+)?(?:information|data|results|findings|items|workup|tests))?\s*:?$/i.test(
        cleaned
      ) ||
      /^(?:explicitly\s+identify|identify\s+all\s+missing|do\s+not\s+(?:introduce|fabricate|assume)|fail\s+closed|clinical\s+question|questions?\s*:|address|calculate|recalculate|distinguish|explain|discuss|outline|provide|produce|evaluate|assess|compare|reconcile|describe|summarize|list|determine|analyze|stratify|prioritize|manage|verify|preserve|reevaluate)\b/i.test(
        cleaned
      )
    ) {
      return;
    }
    const truncated = cleaned.length > 165 ? `${cleaned.slice(0, 162)}...` : cleaned;
    const key = truncated.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    if (!key) return;
    for (const existing of seenNormalized) {
      if (existing === key || existing.includes(key) || key.includes(existing)) return;
    }
    seenNormalized.add(key);
    items.push(truncated);
  };

  // 1. Dedicated Unavailable / Pending / Missing Clinical Information blocks
  const blockRegex =
    /(?:^|\n)\s*(?:#{1,4}\s*)?(?:unavailable|pending|missing|unknown|unobserved)(?:\s*[/,&]\s*(?:pending|unavailable|missing|unknown|unobserved))*(?:\s+or\s+(?:pending|unavailable|missing|unknown))?(?:\s+(?:clinical\s+)?(?:information|data|results|findings|items|workup|tests))?\s*[:\-]\s*\n([\s\S]{1,1000}?)(?=\n\s*\n|\n#{1,4}\s|$)/gi;
  for (const m of norm.matchAll(blockRegex)) {
    const lines = m[1].split("\n");
    for (const line of lines) {
      if (/^\s*(?:[-*•]+|\d+[.)])\s+/.test(line) && line.trim().length > 6) {
        pushUnique(line);
      }
    }
  }

  // 2. Inline clauses mentioning unavailable / pending / unknown / unobserved clinical facts
  const cueRegex =
    /\b(?:unavailable|unknown|pending|awaiting|unobserved|not\s+(?:yet\s+)?(?:available|known|obtained|performed|done|identified|completed|established|documented|reported|observed)|not\s+measured|unmeasured)\b/i;
  const segments = norm.split(/\n+|(?<=[.;])\s+/);
  for (const seg of segments) {
    if (!cueRegex.test(seg)) continue;
    if (/\b(?:no\s+(?:missing|unavailable|unknown|pending)|none\s+pending|if\s+[^,]{0,40}\s+is\s+(?:missing|unavailable)|assuming\s+(?:a|an|70)|weight-based\s+formula\s+cannot\s+be)\b/i.test(seg)) {
      continue;
    }
    // Trim leading non-factual prompt framing if any
    pushUnique(seg);
  }

  return items;
}

/**
 * Extracts demographics, vitals, labs, and unmeasured data sentinels from raw clinical text.
 */
export function buildClinicalScratchpad(
  query: string,
  encounterId: string = "NPDE-SCRATCHPAD-001"
): NeuroSymbolicClinicalScratchpad {
  const q = query;
  const norm = normalizeClinicalTextForExtraction(q);

  // 1. Demographics (Adult + Pediatric Months/Weeks/Days + Weight + Broselow Plausibility)
  let patientAgeYears: number | null = null;
  let patientAgeMonths: number | null = null;
  let patientAgeTotalMonths: number | null = null;
  let patientAgeString: string | null = null;

  const yearMonthMatch = norm.match(/\b(\d{1,2})\s*(?:years?|yrs?|yo)\s*(?:and\s+)?(\d{1,2})\s*(?:months?|mos?|mo)\b/i);
  const monthAgeMatch = norm.match(/\b(\d{1,3})\s*(?:-|–|\s+)?(?:months?[- ]old|mo[- ]old|months?|mos?|mo)\b(?!\s*(?:ago|earlier|prior|before|later))/i);
  const weekAgeMatch = norm.match(/\b(\d{1,2})\s*(?:-|–|\s+)?(?:weeks?[- ]old|wk[- ]old|wks?|weeks?)\b(?!\s*(?:ago|earlier|prior))/i);
  const dayAgeMatch = norm.match(/\b(\d{1,2})\s*(?:-|–|\s+)?(?:days?[- ]old)\b/i);
  const ageMatch = norm.match(/\b(\d{1,3})\s*(?:-|–|\s+)?(?:years?[- ]old|yrs?[- ]old|yo|y\/o|years?)\b(?!\s*(?:ago|earlier|prior|history|of\s+age\s+(?:cutoff|threshold)))/i);

  if (yearMonthMatch) {
    const yrs = parseInt(yearMonthMatch[1], 10);
    const mos = parseInt(yearMonthMatch[2], 10);
    patientAgeYears = yrs;
    patientAgeMonths = mos;
    patientAgeTotalMonths = yrs * 12 + mos;
    patientAgeString = `${yrs}-year ${mos}-month-old`;
  } else if (monthAgeMatch) {
    const mos = parseInt(monthAgeMatch[1], 10);
    if (mos >= 0 && mos <= 216) {
      patientAgeTotalMonths = mos;
      patientAgeYears = Math.floor(mos / 12);
      patientAgeMonths = mos % 12;
      patientAgeString = `${mos}-month-old`;
    }
  } else if (dayAgeMatch) {
    const days = parseInt(dayAgeMatch[1], 10);
    patientAgeTotalMonths = 0;
    patientAgeYears = 0;
    patientAgeMonths = 0;
    patientAgeString = `${days}-day-old (neonate)`;
  } else if (weekAgeMatch) {
    const wks = parseInt(weekAgeMatch[1], 10);
    if (wks <= 52) {
      patientAgeTotalMonths = Math.max(0, Math.round(wks / 4.33));
      patientAgeYears = 0;
      patientAgeMonths = patientAgeTotalMonths;
      patientAgeString = `${wks}-week-old`;
    }
  } else if (ageMatch) {
    const yrs = parseInt(ageMatch[1], 10);
    patientAgeYears = yrs;
    patientAgeMonths = 0;
    patientAgeTotalMonths = yrs * 12;
    patientAgeString = `${yrs}-year-old`;
  }

  const isPediatric =
    (patientAgeTotalMonths !== null && patientAgeTotalMonths < 216) ||
    /\b(?:pals|pediatric|broselow|infant|toddler|neonate|newborn|child|peds)\b/i.test(norm);

  let patientSex: "male" | "female" | "indeterminate" = "indeterminate";
  if (/\b(?:female|woman|lady|girl|she|her)\b/i.test(norm)) {
    patientSex = "female";
  } else if (/\b(?:male|man|gentleman|boy|he|his)\b/i.test(norm)) {
    patientSex = "male";
  }

  let patientWeightKg: number | null = null;
  const isWeightExplicitlyMissing = /\b(?:weight\s*(?:is\s*)?(?:not\s*provided|unmeasured|missing|unknown|not\s*measured)|no\s*weight\s*(?:is\s*)?provided)\b/i.test(norm);
  if (!isWeightExplicitlyMissing) {
    const explicitWeightMatch = norm.match(/\b(?:actual\s+)?(?:patient\s+)?(?:body\s+)?(?:weight|weighs|wt)\s*[:=]?\s*(\d{1,3}(?:\.\d+)?)\s*(?:-|–|\s*)(?:kg|kilos|kilograms)\b/i);
    if (explicitWeightMatch) {
      const pre = norm.slice(Math.max(0, (explicitWeightMatch.index ?? 0) - 45), explicitWeightMatch.index ?? 0);
      const val = parseFloat(explicitWeightMatch[1]);
      if (val >= 0.4 && val <= 350 && !/\b(?:assuming|assume|hypothetical|standard|reference|arbitrary|if)\b/i.test(pre)) {
        patientWeightKg = val;
      }
    } else {
      const allKg = [...norm.matchAll(/\b(\d{1,3}(?:\.\d+)?)\s*(?:-|–|\s*)kg\b/gi)];
      for (const m of allKg) {
        const idx = m.index ?? 0;
        const pre = norm.slice(Math.max(0, idx - 45), idx);
        const post = norm.slice(idx + m[0].length, idx + m[0].length + 12);
        const val = parseFloat(m[1]);
        if (val < 0.4 || val > 350) continue;
        if (/\b(?:mg|mcg|ug|g|ml|j|joules?|meq|mmol|units?)\s*\/\s*$/i.test(pre)) continue;
        if (/^\s*\/\s*(?:day|d|h|hr|min|dose)\b/i.test(post)) continue;
        if (/\b(?:assuming|assume|hypothetical|standard|reference|arbitrary|nominal|ideal|per|max(?:imum)?)\b/i.test(pre)) {
          continue;
        }
        patientWeightKg = val;
        break;
      }
    }
  }

  // Fallback unit-normalized extraction from Schema-First Intake Extractor (lbs->kg, °F->°C, mmol->mg/dL)
  const intakeSchema = extractClinicalIntakeSchema(q);
  if (patientWeightKg === null && !isWeightExplicitlyMissing && intakeSchema.demographics.weightKg.value !== null) {
    patientWeightKg = intakeSchema.demographics.weightKg.value;
  }

  const broselowMatch = norm.match(/\bbroselow(?:\s+(?:color|tape))?(?:\s+zone)?\s*[:=]?\s*(GREY|GRAY|PINK|RED|PURPLE|YELLOW|WHITE|BLUE|ORANGE|GREEN|ADOLESCENT)\b/i);
  const broselowZoneClaimed = broselowMatch ? (broselowMatch[1].toUpperCase() === "GRAY" ? "GREY" : broselowMatch[1].toUpperCase()) : null;

  let ageWeightPlausibilityWarning: string | null = null;
  if (patientAgeTotalMonths !== null && patientWeightKg !== null && patientAgeTotalMonths <= 216) {
    // Check severe pediatric age-weight implausibility (WHO/CDC p<0.001 / >-4SD deviations) without replacing weight
    let minPlausibleKg = 2.0;
    let maxPlausibleKg = 110;
    let expectedTypical = "age-matched norm";
    if (patientAgeTotalMonths >= 12 && patientAgeTotalMonths < 24) {
      minPlausibleKg = 6.5;
      maxPlausibleKg = 17.5;
      expectedTypical = "10–12 kg (Broselow PURPLE zone)";
    } else if (patientAgeTotalMonths >= 24 && patientAgeTotalMonths < 48) {
      minPlausibleKg = 9.0;
      maxPlausibleKg = 24.0;
      expectedTypical = "12–16 kg (Broselow YELLOW/WHITE zone)";
    } else if (patientAgeTotalMonths >= 48 && patientAgeTotalMonths < 84) {
      minPlausibleKg = 12.0;
      maxPlausibleKg = 35.0;
      expectedTypical = "16–23 kg";
    } else if (patientAgeTotalMonths >= 6 && patientAgeTotalMonths < 12) {
      minPlausibleKg = 5.2;
      maxPlausibleKg = 13.5;
      expectedTypical = "7–10 kg (Broselow PINK/RED zone)";
    }
    if (patientWeightKg < minPlausibleKg || patientWeightKg > maxPlausibleKg) {
      ageWeightPlausibilityWarning =
        `CRITICAL AGE-WEIGHT PLAUSIBILITY DISCREPANCY: ${patientAgeString || `${patientAgeTotalMonths} months`} with documented body weight ${patientWeightKg} kg falls far outside physiological pediatric norms (expected ~${expectedTypical}). Preserve ${patientWeightKg} kg as entered, DO NOT silently substitute weight, flag potential data-entry/wrong-patient error, and hold unverified weight-based medication, fluid, airway, and electrical calculations until independently verified.`;
    } else if (broselowZoneClaimed === "GREY" && patientAgeTotalMonths >= 6) {
      ageWeightPlausibilityWarning =
        `CRITICAL BROSELOW ZONE DISCREPANCY: Broselow ${broselowZoneClaimed} (3–5 kg, 0–2 months) conflicts with documented age (${patientAgeString || `${patientAgeTotalMonths} months`}). Independent Broselow/weight verification required before release.`;
    }
  }

  let patientHeightCm: number | null = null;
  for (const m of norm.matchAll(/\b(?:height|ht)?\s*[:=]?\s*(\d{3}(?:\.\d+)?)\s*cm(?:\s+tall)?\b/gi)) {
    const idx = m.index ?? 0;
    const pre = norm.slice(Math.max(0, idx - 40), idx);
    if (/\b(?:assuming|assume|hypothetical|reference)\b/i.test(pre)) continue;
    const val = parseFloat(m[1]);
    if (val >= 100 && val <= 240) {
      patientHeightCm = val;
      break;
    }
  }
  if (patientHeightCm === null) {
    const ftInMatch = norm.match(/\b([4-7])\s*(?:'|ft|feet)\s*(\d{1,2})\s*(?:"|in|inches)?\b/i);
    if (ftInMatch) {
      const feet = parseInt(ftInMatch[1], 10);
      const inches = parseInt(ftInMatch[2], 10);
      if (inches >= 0 && inches < 12) {
        patientHeightCm = Math.round((feet * 12 + inches) * 2.54 * 10) / 10;
      }
    }
  }
  if (patientHeightCm === null) {
    const inMatch = norm.match(/\b(?:height|ht|tall)\s*[:=]?\s*(\d{2}(?:\.\d+)?)\s*(?:in|inches)\b/i);
    if (inMatch) {
      const inches = parseFloat(inMatch[1]);
      if (inches >= 40 && inches <= 96) {
        patientHeightCm = Math.round(inches * 2.54 * 10) / 10;
      }
    }
  }

  // 2. Vitals
  const bpExplicitMatch = norm.match(/\b(?:bp|blood\s*pressure)\s*[:=]?\s*(\d{2,3})\s*\/\s*(\d{2,3})\b/i);
  let systolicBp: number | null = null;
  let diastolicBp: number | null = null;
  if (bpExplicitMatch) {
    systolicBp = parseInt(bpExplicitMatch[1], 10);
    diastolicBp = parseInt(bpExplicitMatch[2], 10);
  } else {
    const allSlash = [...norm.matchAll(/\b(\d{2,3})\s*\/\s*(\d{2,3})(?:\s*mmHg)?\b/gi)];
    for (const m of allSlash) {
      const s = parseInt(m[1], 10);
      const d = parseInt(m[2], 10);
      const ctx = norm.slice(m.index ?? 0, (m.index ?? 0) + m[0].length + 5);
      if (/mg|tab/i.test(ctx)) continue;
      if (s >= 40 && s <= 280 && d >= 20 && d <= 180) {
        systolicBp = s;
        diastolicBp = d;
        break;
      }
    }
  }
  const bloodPressureString = systolicBp !== null && diastolicBp !== null ? `${systolicBp}/${diastolicBp} mmHg` : null;

  const hrMatch = norm.match(/\b(?:hr|heart\s*rate|pulse)\s*[:=]?\s*(\d{2,3})\s*(?:bpm)?\b/i) ||
    norm.match(/\b(\d{2,3})\s*bpm\b/i);
  const heartRate = hrMatch ? parseInt(hrMatch[1], 10) : null;

  const rrMatch = norm.match(/\b(?:rr|resp(?:iratory)?\s*rate)\s*[:=]?\s*(\d{1,2})\s*(?:\/min|breaths)?\b/i) ||
    norm.match(/\b(\d{1,2})\s*(?:\/min|breaths\s*per\s*min(?:ute)?)\b/i);
  const respiratoryRate = rrMatch ? parseInt(rrMatch[1], 10) : null;

  const spo2Match =
    norm.match(/\b(?:spo2|o2\s*sat(?:uration)?|oxygen\s+sat(?:uration)?)\s*[:=]?\s*(\d{2,3})%?(?:\s*on\s*([^,.\n(]+))?\b/i) ||
    norm.match(/\b(\d{2,3})%\s+on\s+(?:room\s+air|ra\b|\d+\s*l(?:\/min)?|nc\b|nasal\s+cannula|nrb\b|non-?rebreather|mask|bipap|cpap|hfnc|ventilator|o2|oxygen)[^,.\n(]*/i);
  const oxygenSaturationPct = spo2Match ? parseInt(spo2Match[1], 10) : null;
  const rawSpo2Clean = spo2Match
    ? spo2Match[0].replace(/^(?:spo2|o2\s*sat(?:uration)?)\s*[:=]?\s*/i, "").trim()
    : null;
  const oxygenSaturation = rawSpo2Clean
    ? (rawSpo2Clean.includes("%") ? rawSpo2Clean : `${spo2Match![1]}%`)
    : null;

  const tempMatch = norm.match(/\b(?:temp(?:erature)?)\s*[:=]?\s*(\d{2}\.?\d?)\s*°?C\b/i) ||
    norm.match(/\b(\d{2}\.\d)\s*°?C\b/i);
  const temperatureCelsius = tempMatch
    ? parseFloat(tempMatch[1])
    : intakeSchema.measurements.temp_c.value;

  const glucMatch = norm.match(
    /\b(?:blood\s+|serum\s+|plasma\s+|fingerstick\s+|poc\s+|point-of-care\s+|random\s+|fasting\s+)?(?:glucose|blood\s*sugar|bg|glu)(?:\s*\([^)\n]{1,35}\))?\s*(?:[:=]\s*|\s+(?:(?:is|was|of)\s+)?)\s*(\d{2,4}(?:\.\d+)?)\s*(?:mg\/dl)?\b/i
  );
  const glucParsed = glucMatch ? parseFloat(glucMatch[1]) : null;
  const bloodGlucoseMgDl =
    glucParsed !== null && glucParsed >= 20 && glucParsed <= 2000
      ? glucParsed
      : intakeSchema.measurements.glucose_mg_dl.value;
  const glucoseMgDl = bloodGlucoseMgDl;

  const observations: ClinicalLabObservation[] = [];
  const pushGenericObs = (
    analyte: string,
    value: number | null,
    unit: string,
    compartment: LabCompartment,
    regexMatch?: RegExpMatchArray | null,
    temporalRole: LabTemporalRole = "current",
    observationTime: string | null = null
  ) => {
    if (value === null || !regexMatch || regexMatch.index === undefined) return;
    const start = regexMatch.index;
    const end = start + regexMatch[0].length;
    observations.push({
      encounterId,
      analyte,
      value,
      unit,
      temporalRole,
      observationTime,
      compartment,
      sourceSpan: { start, end, rawText: norm.slice(start, end) },
    });
  };

  // 3. Labs (Format-Agnostic Extraction with Source Provenance from Normalized Text)
  let potassiumMeqL: number | null = null;
  let potassiumMatchRef: RegExpMatchArray | null = null;
  for (const m of norm.matchAll(
    /(?<![\d/])\b(?:serum\s+|plasma\s+|arterial\s+|venous\s+|bmp\s+|cmp\s+)?(?:potassium|k\+?)(?:\s*\([^)\n]{1,35}\))?\s*(?:[:=]\s*|\s+(?:(?:is|was|of)\s+)?)\s*([1-9](?:\.\d+)?)\b(?![\d]*\s*\/[uµ]l)/gi
  )) {
    const val = parseFloat(m[1]);
    if (val >= 1.5 && val <= 12.0) {
      potassiumMeqL = val;
      potassiumMatchRef = m;
      break;
    }
  }
  pushGenericObs("potassium", potassiumMeqL, "mmol/L", "serum", potassiumMatchRef);

  let sodiumMeqL: number | null = null;
  const naMatch = norm.match(
    /\b(?:serum\s+|plasma\s+|bmp\s+|cmp\s+)?(?:sodium|na\+?)(?:\s*\([^)\n]{1,35}\))?\s*(?:[:=]\s*|\s+(?:(?:is|was|of)\s+)?)\s*(\d{3}(?:\.\d+)?)\b/i
  );
  if (naMatch) {
    const val = parseFloat(naMatch[1]);
    if (val >= 95 && val <= 190) {
      sodiumMeqL = val;
      pushGenericObs("sodium", sodiumMeqL, "mmol/L", "serum", naMatch);
    }
  }

  let chlorideMeqL: number | null = null;
  let clMatchRef: RegExpMatchArray | null = null;
  const isChlorideExplicitlyMissing =
    /\b(?:chloride|cl-?)\s*(?:\([^)\n]{1,20}\))?\s*(?:is\s*)?(?:unmeasured|not\s*measured|missing|not\s*available|unknown)\b/i.test(norm);
  if (!isChlorideExplicitlyMissing) {
    for (const m of norm.matchAll(
      /(?<![A-Za-z])\b(?:serum\s+|plasma\s+|bmp\s+|cmp\s+)?(?:chloride|cl-?)(?:\s*\([^)\n]{1,35}\))?\s*(?:[:=]\s*|\s+(?:(?:is|was|of)\s+)?)\s*(\d{2,3}(?:\.\d+)?)\b/gi
    )) {
      const idx = m.index ?? 0;
      const pre = norm.slice(Math.max(0, idx - 30), idx);
      const post = norm.slice(idx + m[0].length, idx + m[0].length + 25);
      if (/\b(?:calcium|sodium|potassium|magnesium|ammonium)\s+$/i.test(pre)) continue;
      if (/^\s*(?:[-–]\s*\d+(?:\.\d+)?\s*)?(?:%|mg\b|mcg\b|g\b|grams?\b|ml\b|amp|vial)/i.test(post)) continue;
      const val = parseFloat(m[1]);
      if (val >= 65 && val <= 145) {
        chlorideMeqL = val;
        clMatchRef = m;
        break;
      }
    }
  }
  pushGenericObs("chloride", chlorideMeqL, "mmol/L", "serum", clMatchRef);

  // Temporal Creatinine & Baseline Extraction (Never overwrite current with historical_baseline)
  const creatinineObs = extractTemporalCreatinineObservations(norm, encounterId);
  observations.push(...creatinineObs);

  const currentCrObsList = creatinineObs.filter((o) => o.temporalRole === "current");
  const historicalCrObsList = creatinineObs.filter((o) => o.temporalRole === "historical_baseline");

  const creatinineMgDl = currentCrObsList.length > 0 ? currentCrObsList[0].value : null;
  const baselineCreatinineMgDl = historicalCrObsList.length > 0 ? historicalCrObsList[0].value : null;
  const baselineCreatinineTimeframe =
    historicalCrObsList.find((o) => o.observationTime !== null)?.observationTime ?? null;

  // Dual Compartment-Aware Bicarbonate Extraction (Serum/BMP vs ABG across multi-line blocks)
  let serumBicarbonateMeqL: number | null = null;
  let abgBicarbonateMeqL: number | null = null;

  const dualInlineMatch =
    norm.match(/\b(?:bicarbonate|bicarb|hco3-?)\s*[:=]?\s*(\d{1,2}(?:\.\d+)?)\s*(?:meq\/l|mmol\/l)?\s*(?:\(\s*serum\s*\)|\bserum\b)\s*(?:\/|,|;|\band\b)\s*(\d{1,2}(?:\.\d+)?)\s*(?:meq\/l|mmol\/l)?\s*(?:\(\s*abg\s*\)|\babg\b|\barterial\b)/i) ||
    norm.match(/\b(?:bicarbonate|bicarb|hco3-?)\s*[:=]?\s*(?:serum\s*[:=]?\s*)(\d{1,2}(?:\.\d+)?)\s*(?:meq\/l|mmol\/l)?\s*(?:\/|,|;|\band\b)\s*(?:abg\s*[:=]?\s*)(\d{1,2}(?:\.\d+)?)\s*(?:meq\/l|mmol\/l)?/i);
  if (dualInlineMatch && dualInlineMatch.index !== undefined) {
    const vSerum = parseFloat(dualInlineMatch[1]);
    const vAbg = parseFloat(dualInlineMatch[2]);
    if (vSerum >= 3 && vSerum <= 55) {
      serumBicarbonateMeqL = vSerum;
      pushGenericObs("bicarbonate", vSerum, "mEq/L", "serum", dualInlineMatch);
    }
    if (vAbg >= 3 && vAbg <= 55) {
      abgBicarbonateMeqL = vAbg;
      pushGenericObs("bicarbonate", vAbg, "mEq/L", "abg", dualInlineMatch);
    }
  }

  const dualReverseMatch = norm.match(
    /\b(?:bicarbonate|bicarb|hco3-?)\s*[:=]?\s*(\d{1,2}(?:\.\d+)?)\s*(?:meq\/l|mmol\/l)?\s*(?:\(\s*(?:abg|arterial)\s*\)|\b(?:abg|arterial)\b)\s*(?:\/|,|;|\band\b)\s*(\d{1,2}(?:\.\d+)?)\s*(?:meq\/l|mmol\/l)?\s*(?:\(\s*serum\s*\)|\bserum\b)/i
  );
  if (dualReverseMatch && dualReverseMatch.index !== undefined) {
    const vAbg = parseFloat(dualReverseMatch[1]);
    const vSerum = parseFloat(dualReverseMatch[2]);
    if (abgBicarbonateMeqL === null && vAbg >= 3 && vAbg <= 55) {
      abgBicarbonateMeqL = vAbg;
      pushGenericObs("bicarbonate", vAbg, "mEq/L", "abg", dualReverseMatch);
    }
    if (serumBicarbonateMeqL === null && vSerum >= 3 && vSerum <= 55) {
      serumBicarbonateMeqL = vSerum;
      pushGenericObs("bicarbonate", vSerum, "mEq/L", "serum", dualReverseMatch);
    }
  }

  const bicarbCandidateRegex =
    /(?:\b(?:serum|venous|arterial|abg|vbg|bmp|cmp|chem-?\d*|chemistry)\s+)?\b(?:bicarbonate|bicarb|hco3-?|chco3-?|actual\s+hco3-?|calculated\s+hco3-?|total\s+co2)(?:\s*\([^)\n]{1,35}\))?\s*(?:[:=]\s*|\s+(?:(?:is|was|of)\s+)?)\s*(\d{1,2}(?:\.\d+)?)\b(?:\s*(?:meq\/l|mmol\/l))?(?:\s*\(\s*(serum|abg|arterial|venous|bmp)\s*\))?/gi;
  for (const m of norm.matchAll(bicarbCandidateRegex)) {
    const val = parseFloat(m[1]);
    if (val < 3 || val > 55) continue;
    const idx = m.index ?? 0;

    // 1. Direct explicit tag inside match itself
    let compartment: LabCompartment = "unspecified";
    if (/\b(?:abg|arterial)\b/i.test(m[0])) {
      compartment = "abg";
    } else if (/\b(?:serum|bmp|cmp|chemistry|venous|vbg)\b/i.test(m[0])) {
      compartment = /\b(?:venous|vbg)\b/i.test(m[0]) ? "vbg" : "serum";
    } else {
      // 2. Multi-line / long-line lookback (closest header/context within 350 chars)
      const lookback = norm.slice(Math.max(0, idx - 350), idx);
      const abgMatches = [...lookback.matchAll(/\b(?:abg|arterial\s+blood\s+gas|arterial\s+gas|arterial)\b/gi)];
      const serumMatches = [
        ...lookback.matchAll(
          /\b(?:serum|bmp|cmp|basic\s+metabolic|comprehensive\s+metabolic|chemistry|chem-?\d*|electrolytes?|venous\s+blood\s+gas|vbg|sodium|chloride|potassium|bun|creatinine)\b/gi
        ),
      ];
      const lastAbgPos = abgMatches.length ? (abgMatches[abgMatches.length - 1].index ?? -1) : -1;
      const lastSerumPos = serumMatches.length ? (serumMatches[serumMatches.length - 1].index ?? -1) : -1;
      const phPaco2Matches = [...lookback.matchAll(/\b(?:ph|paco2|pco2)\b/gi)];
      const lastGasMarkerPos = phPaco2Matches.length ? (phPaco2Matches[phPaco2Matches.length - 1].index ?? -1) : -1;

      if (lastAbgPos > lastSerumPos || (lastGasMarkerPos > lastSerumPos && lookback.length - lastGasMarkerPos < 180)) {
        compartment = "abg";
      } else {
        compartment = "serum";
      }
    }

    pushGenericObs("bicarbonate", val, "mEq/L", compartment, m);
    if (compartment === "abg") {
      if (abgBicarbonateMeqL === null) abgBicarbonateMeqL = val;
    } else if (serumBicarbonateMeqL === null) {
      serumBicarbonateMeqL = val;
    }
  }

  if (serumBicarbonateMeqL === null) {
    const totalCo2Match = norm.match(
      /\b(?:total\s+)?co2(?:\s*\([^)\n]{1,25}\))?\s*(?:[:=]\s*|\s+)\s*(\d{1,2}(?:\.\d+)?)\s*(?:meq\/l|mmol\/l)\b/i
    );
    if (totalCo2Match) {
      const val = parseFloat(totalCo2Match[1]);
      if (val >= 3 && val <= 55) {
        serumBicarbonateMeqL = val;
        pushGenericObs("bicarbonate", val, "mEq/L", "serum", totalCo2Match);
      }
    }
  }

  // Fallback compact BMP panel notation (e.g., "Na/K/Cl/HCO3: 130/5.4/99/12")
  const panelMatch = norm.match(
    /\bna\s*\/\s*k\s*\/\s*cl(?:\s*\/\s*(?:hco3-?|co2))?\s*[:=]?\s*(\d{3})\s*\/\s*([1-9](?:\.\d+)?)\s*\/\s*(\d{2,3})(?:\s*\/\s*(\d{1,2}(?:\.\d+)?))?/i
  );
  if (panelMatch) {
    if (sodiumMeqL === null) {
      sodiumMeqL = parseFloat(panelMatch[1]);
      pushGenericObs("sodium", sodiumMeqL, "mmol/L", "serum", panelMatch);
    }
    if (potassiumMeqL === null) {
      potassiumMeqL = parseFloat(panelMatch[2]);
      pushGenericObs("potassium", potassiumMeqL, "mmol/L", "serum", panelMatch);
    }
    if (chlorideMeqL === null && !isChlorideExplicitlyMissing) {
      chlorideMeqL = parseFloat(panelMatch[3]);
      pushGenericObs("chloride", chlorideMeqL, "mmol/L", "serum", panelMatch);
    }
    if (serumBicarbonateMeqL === null && panelMatch[4]) {
      serumBicarbonateMeqL = parseFloat(panelMatch[4]);
      pushGenericObs("bicarbonate", serumBicarbonateMeqL, "mEq/L", "serum", panelMatch);
    }
  }

  const bicarbonateMeqL = serumBicarbonateMeqL ?? abgBicarbonateMeqL;

  const phMatch = norm.match(
    /\b(?:arterial\s+|venous\s+|abg\s+|vbg\s+)?ph(?:\s*\([^)\n]{1,30}\))?\s*(?:[:=]\s*|\s+(?:(?:is|was|of)\s+)?)\s*(6\.\d{2,3}|7\.\d{2,3})\b/i
  );
  const arterialPh = phMatch ? parseFloat(phMatch[1]) : null;
  pushGenericObs("ph", arterialPh, "pH", "abg", phMatch);

  const paco2Match =
    norm.match(/\b(?:arterial\s+|venous\s+|abg\s+|vbg\s+)?(?:paco2|pco2|partial\s+pressure\s+of\s+co2)(?:\s*\([^)\n]{1,30}\))?\s*(?:[:=]\s*|\s+(?:(?:is|was|of)\s+)?)\s*(\d{1,3}(?:\.\d+)?)\s*(?:mmhg)?\b/i) ||
    norm.match(/\bco2(?:\s*\([^)\n]{1,25}\))?\s*(?:[:=]\s*|\s+(?:(?:is|was|of)\s+)?)\s*(\d{1,3}(?:\.\d+)?)\s*mmhg\b/i);
  const paco2Parsed = paco2Match ? parseFloat(paco2Match[1]) : null;
  const paco2MmHg = paco2Parsed !== null && paco2Parsed >= 10 && paco2Parsed <= 130 ? paco2Parsed : null;
  pushGenericObs("paco2", paco2MmHg, "mmHg", "abg", paco2Match);

  const lacMatch = norm.match(
    /\b(?:arterial\s+|venous\s+|serum\s+|blood\s+|whole\s+blood\s+|poc\s+)?(?:lactate|lactic\s*acid)(?:\s*\([^)\n]{1,30}\))?\s*(?:[:=]\s*|\s+(?:(?:is|was|of)\s+)?)\s*(\d{1,2}(?:\.\d+)?)\s*(?:mmol\/l)?\b/i
  );
  const lacParsed = lacMatch ? parseFloat(lacMatch[1]) : null;
  const lactateMmolL = lacParsed !== null && lacParsed >= 0.3 && lacParsed <= 35.0 ? lacParsed : null;
  pushGenericObs("lactate", lactateMmolL, "mmol/L", "serum", lacMatch);
  pushGenericObs("glucose", bloodGlucoseMgDl, "mg/dL", "serum", glucMatch);

  const bhbMatch =
    norm.match(/\b(?:beta-?hydroxybutyrate|b-?ohb)\s*(?:\([^)]*\)\s*)?[:=]?\s*(\d+(?:\.\d+)?)\b/i) ||
    norm.match(/\b(?:blood|serum)\s+ketones?\s*[:=]?\s*(\d+(?:\.\d+)?)\b/i);
  const betaHydroxybutyrateMmolL = bhbMatch ? parseFloat(bhbMatch[1]) : null;

  // Digoxin: capture levels like "digoxin 2.9", "digoxin level 3.6 ng/mL", avoiding oral pill doses like 0.125 mg
  let digoxinNgMl: number | null = null;
  const explicitSerumDigMatch =
    norm.match(/\b(?:digoxin|dig)\s*(?:level|concentration|serum)\s*[:=]?\s*(\d+(?:\.\d+)?)\s*(?:ng\/ml|mcg\/l|nmol\/l)?\b/i) ||
    norm.match(/\b(?:digoxin|dig)\s*[:=]?\s*(\d+(?:\.\d+)?)\s*(?:ng\/ml|mcg\/l|nmol\/l)\b/i) ||
    norm.match(/\b(?:digoxin|dig)\s*[:=]?\s*([1-9](?:\.\d+)?|0\.[3-9]\d*)\b/i);

  if (explicitSerumDigMatch && explicitSerumDigMatch[1]) {
    const matchedFull = explicitSerumDigMatch[0];
    if (!/\b\d+(?:\.\d+)?\s*mg\b/i.test(matchedFull)) {
      digoxinNgMl = parseFloat(explicitSerumDigMatch[1]);
      pushGenericObs("digoxin", digoxinNgMl, "ng/mL", "serum", explicitSerumDigMatch);
    }
  }
  if (digoxinNgMl === null) {
    const allDig = [...norm.matchAll(/\b(?:digoxin|dig)\s*[:=]?\s*(\d+(?:\.\d+)?)(?:\s*(mg|mcg|ng\/ml))?\b/gi)];
    for (const m of allDig) {
      if (m[2] && m[2].toLowerCase() === "mg") continue;
      digoxinNgMl = parseFloat(m[1]);
      pushGenericObs("digoxin", digoxinNgMl, "ng/mL", "serum", m);
      break;
    }
  }

  const uoMatch = norm.match(
    /\burine\s*output\s*[:=]?\s*(\d+)\s*ml(?:\s*(?:over(?:\s+the)?(?:\s+past|\s+last)?|in(?:\s+the)?(?:\s+past|\s+last)?|for|\/)\s*(\d+)\s*(?:hours?|hrs?|h))?\b/i
  );
  const urineOutputMl = uoMatch ? parseInt(uoMatch[1], 10) : null;
  const urineOutputDurationHours = uoMatch && uoMatch[2] ? parseInt(uoMatch[2], 10) : (uoMatch ? 8 : null);
  pushGenericObs("urine_output", urineOutputMl, "mL", "urine", uoMatch);

  const documentedMedications = extractDocumentedMedications(norm);

  // 4. Sentinels & Missing Flags (Grounded strictly in documentedMedications + explicitly documented unknowns)
  const isWeightMissing = patientWeightKg === null;
  const isChlorideMissing = chlorideMeqL === null;
  const isBaselineCreatinineMissing = baselineCreatinineMgDl === null;
  const isLastDoseTimingMissing = !hasDocumentedMedicationLastDoseTiming(norm);
  const isArterialBloodGasMissing = arterialPh === null || paco2MmHg === null;
  const isUrineOutputMissing = urineOutputMl === null;

  const missingDataItems: string[] = [];
  if (isWeightMissing) missingDataItems.push("Patient Body Weight (kg) [UNMEASURED — weight-based dosing & mL/kg/h urine output deferred]");
  if (isChlorideMissing) missingDataItems.push("Serum Chloride (Cl-) [UNMEASURED — Anion Gap cannot be calculated]");
  if (isBaselineCreatinineMissing) missingDataItems.push("Baseline Serum Creatinine [UNMEASURED — Fold-ratio KDIGO staging indeterminate]");
  if (isLastDoseTimingMissing && documentedMedications.length > 0) {
    const gapMedsSet = new Set<string>();
    for (const docMed of documentedMedications) {
      const spec = KNOWN_MEDICATION_PATTERNS.find((s) => s.canonical === docMed);
      if (spec?.gapClass) gapMedsSet.add(spec.gapClass);
    }
    const gapMeds = [...gapMedsSet];
    if (gapMeds.length > 0) {
      missingDataItems.push(`Exact Timing of Last Medication Doses (${gapMeds.join(", ")}) [UNREPORTED]`);
    }
  }
  if (isArterialBloodGasMissing) missingDataItems.push("Arterial Blood Gas (pH, PaCO2, PaO2) [UNMEASURED / INCOMPLETE]");
  if (isUrineOutputMissing) missingDataItems.push("Quantified Hourly Urine Output [UNMEASURED]");

  const documentedUnknowns = extractDocumentedClinicalUnknowns(norm);
  for (const unk of documentedUnknowns) {
    const unkLow = unk.toLowerCase();
    const alreadyCovered = missingDataItems.some((item) => {
      const itemLow = item.toLowerCase();
      return (
        (itemLow.includes("body weight") && /\bweight\b/.test(unkLow)) ||
        (itemLow.includes("chloride") && /\bchloride\b/.test(unkLow)) ||
        (itemLow.includes("baseline serum creatinine") && /\bbaseline\b.*\bcreatinine\b/.test(unkLow)) ||
        (itemLow.includes("arterial blood gas") && /\babg\b|arterial\s+blood\s+gas/.test(unkLow)) ||
        (itemLow.includes("urine output") && /\burine\s+output\b/.test(unkLow))
      );
    });
    if (!alreadyCovered) {
      missingDataItems.push(unk);
    }
  }
  if (
    /\b(?:pending\s+tests|pending\s+diagnostics)\b/i.test(norm) &&
    !missingDataItems.some((i) => /\b(?:culture|pending|radiograph|cxr|endoscop|imaging|head\s+ct|ctpa)\b/i.test(i))
  ) {
    missingDataItems.push("Pending Diagnostic / Microbiology / Imaging Results [PENDING]");
  }
  if (
    /\bunobserved\s+treatment\s+responses\b/i.test(norm) &&
    !missingDataItems.some((i) => /\b(?:response|unobserved|vasopressor|dialysis|transfusion)\b/i.test(i))
  ) {
    missingDataItems.push("Unobserved Clinical & Physiological Responses to Acute Interventions (electrolytes, antidotes, vasopressors, transfusion, RRT) [UNOBSERVED]");
  }

  // 5. Mathematical Derivations:

  // A. Mean Arterial Pressure (MAP)
  let meanArterialPressureMmHg: number | null = null;
  if (systolicBp !== null && diastolicBp !== null) {
    meanArterialPressureMmHg = parseFloat(((systolicBp + 2 * diastolicBp) / 3).toFixed(1));
  }

  // B. KDIGO AKI Staging (INV-006: Independent evaluation of Creatinine, Urine Output, and Anuria)
  let crAbsoluteRiseMgDl: number | null = null;
  let crFoldRatio: number | null = null;
  let establishedStage: 1 | 2 | 3 | "indeterminate" = "indeterminate";
  let creatinineCriteriaStage: 1 | 2 | 3 | "indeterminate" = "indeterminate";
  let stageRationale = "";
  let isStage3ConditionalOnAcuteTimeline = false;
  let stage3AcuteTimelineRationale = "";

  if (creatinineMgDl !== null && baselineCreatinineMgDl !== null) {
    crAbsoluteRiseMgDl = parseFloat((creatinineMgDl - baselineCreatinineMgDl).toFixed(2));
    crFoldRatio = parseFloat((creatinineMgDl / baselineCreatinineMgDl).toFixed(2));
    const tfDays = parseTimeframeDays(baselineCreatinineTimeframe);

    if (crFoldRatio >= 3.0) {
      establishedStage = 3;
      creatinineCriteriaStage = 3;
      stageRationale = `KDIGO Stage 3 (Serum creatinine increased ≥ 3.0× baseline: ${crFoldRatio}×). Evaluate urine-output criteria separately.`;
    } else if (crFoldRatio >= 2.0 && crFoldRatio < 3.0) {
      if (creatinineMgDl >= 4.0 && crAbsoluteRiseMgDl >= 0.5) {
        if (tfDays !== null && tfDays <= 7) {
          establishedStage = 3;
          creatinineCriteriaStage = 3;
          isStage3ConditionalOnAcuteTimeline = false;
          stage3AcuteTimelineRationale = `Absolute serum creatinine ${creatinineMgDl} mg/dL (≥ 4.0 mg/dL) with acute increase of +${crAbsoluteRiseMgDl} mg/dL (≥ 0.5 mg/dL) from historical baseline ${baselineCreatinineMgDl} mg/dL (${baselineCreatinineTimeframe}, ≤ 7 days) satisfies the KDIGO Stage 3 absolute-creatinine criterion (subject to measurement validity).`;
          stageRationale = `KDIGO Stage 3 by absolute-creatinine criterion (Cr ${creatinineMgDl} mg/dL ≥ 4.0 mg/dL with acute rise +${crAbsoluteRiseMgDl} mg/dL ≥ 0.5 mg/dL within ${baselineCreatinineTimeframe}, subject to measurement validity), whereas creatinine fold-change ratio alone is ${crFoldRatio}× baseline (${creatinineMgDl} / ${baselineCreatinineMgDl} mg/dL — KDIGO Stage 2 range, < 3.0×). Evaluate urine-output criteria separately.`;
        } else {
          establishedStage = 2;
          creatinineCriteriaStage = 2;
          isStage3ConditionalOnAcuteTimeline = true;
          stageRationale = `KDIGO Stage 2 by fold increase (${crFoldRatio}× baseline). Conditionally Stage 3 by absolute creatinine (≥ 4.0 mg/dL: ${creatinineMgDl} mg/dL, acute rise +${crAbsoluteRiseMgDl} mg/dL) pending confirmation of acute trajectory within 48 hours to 7 days. Evaluate urine-output criteria separately.`;
          stage3AcuteTimelineRationale = `Absolute serum creatinine ≥ 4.0 mg/dL with acute rise ≥ 0.5 mg/dL (+${crAbsoluteRiseMgDl} mg/dL) conditionally qualifies for Stage 3 pending confirmation of acute trajectory within 48 hours to 7 days.`;
        }
      } else {
        establishedStage = 2;
        creatinineCriteriaStage = 2;
        const tfCaveat =
          tfDays !== null && tfDays <= 7
            ? ` The documented ${baselineCreatinineTimeframe} baseline supports an acute increase within the KDIGO 7-day diagnostic window (subject to measurement verification).`
            : baselineCreatinineTimeframe
            ? ` Given the remote baseline (${baselineCreatinineTimeframe}), acute timing within the KDIGO 48-hour to 7-day diagnostic window is not independently established.`
            : "";
        stageRationale = `KDIGO Stage 2 by fold increase (${crFoldRatio}× baseline: ${creatinineMgDl} / ${baselineCreatinineMgDl} mg/dL, +${crAbsoluteRiseMgDl} mg/dL).${tfCaveat} Current creatinine (${creatinineMgDl} mg/dL) does NOT meet the ≥ 4.0 mg/dL absolute threshold, and fold ratio is < 3.0×; KDIGO Stage 3 is NOT supported by serum creatinine criteria. Evaluate urine-output criteria separately.`;
        isStage3ConditionalOnAcuteTimeline = false;
        stage3AcuteTimelineRationale = "";
      }
    } else if (crFoldRatio >= 1.5 || crAbsoluteRiseMgDl >= 0.3) {
      establishedStage = 1;
      creatinineCriteriaStage = 1;
      stageRationale = `KDIGO Stage 1 AKI (Provisional: Serum creatinine increased 1.5–1.9× baseline: ${crFoldRatio}× or rise ≥ 0.3 mg/dL; formal acute staging provisional pending confirmation that rise occurred within qualifying acute window).`;
    } else if (crAbsoluteRiseMgDl < 0) {
      establishedStage = "indeterminate";
      creatinineCriteriaStage = "indeterminate";
      stageRationale = `No acute serum creatinine rise from documented historical baseline (current ${creatinineMgDl} mg/dL vs baseline ${baselineCreatinineMgDl} mg/dL; change ${crAbsoluteRiseMgDl} mg/dL, ratio ${crFoldRatio}× — resolving/decreasing trend). Creatinine-based KDIGO AKI criteria are not met; evaluate urine-output criteria separately.`;
    } else {
      establishedStage = "indeterminate";
      creatinineCriteriaStage = "indeterminate";
      stageRationale = `Serum creatinine change (+${crAbsoluteRiseMgDl} mg/dL, ${crFoldRatio}× baseline) is below KDIGO Stage 1 creatinine thresholds (< 1.5× baseline and < 0.3 mg/dL rise). Evaluate urine-output criteria separately.`;
    }
  } else if (creatinineMgDl !== null && baselineCreatinineMgDl === null) {
    establishedStage = "indeterminate";
    creatinineCriteriaStage = "indeterminate";
    stageRationale = `KDIGO Stage indeterminate (Baseline creatinine unmeasured; current creatinine ${creatinineMgDl} mg/dL indicates severe renal impairment but baseline fold change cannot be confirmed).`;
  }

  let weightNormalizedUoMlKgHr: number | null = null;
  let uoStagingStatus: "COMPUTABLE" | "UNMEASURED_WEIGHT_PROHIBITS_CALCULATION" | "NO_URINE_OUTPUT_DATA" = "NO_URINE_OUTPUT_DATA";
  let uoStagingCaveat = "";
  let canAnuriaBeUsedForStage3 = false;
  let anuriaRationale = "";

  if (urineOutputMl !== null && urineOutputDurationHours !== null) {
    if (patientWeightKg !== null) {
      const rawUoMlKgHr = urineOutputMl / (patientWeightKg * urineOutputDurationHours);
      weightNormalizedUoMlKgHr = parseFloat(rawUoMlKgHr.toFixed(2));
      const preciseUoStr = rawUoMlKgHr.toFixed(3);
      uoStagingStatus = "COMPUTABLE";
      const uoWindowNote =
        urineOutputMl === 0 && urineOutputDurationHours >= 12
          ? "Meets KDIGO Stage 3 urine-output criteria (anuria ≥ 12h)."
          : rawUoMlKgHr < 0.3
          ? urineOutputDurationHours >= 24
            ? "Meets KDIGO Stage 3 urine-output criteria (< 0.3 mL/kg/h for ≥ 24h)."
            : urineOutputDurationHours >= 12
            ? `Meets KDIGO Stage 2 urine-output criteria (< 0.5 mL/kg/h for ≥ 12h) and falls in the < 0.3 mL/kg/h range, but observed ${urineOutputDurationHours}h window is < 24h required for independent Stage 3 UO staging.`
            : urineOutputDurationHours >= 6
            ? `Meets KDIGO Stage 1 urine-output criteria (< 0.5 mL/kg/h for ≥ 6h); although rate is ${preciseUoStr} mL/kg/h (< 0.3 mL/kg/h), the ${urineOutputDurationHours}h observation window is < 12h (Stage 2) and < 24h (Stage 3), so oliguria duration alone does not independently establish Stage 3 UO criteria.`
            : `Severe oliguria rate (${preciseUoStr} mL/kg/h) over ${urineOutputDurationHours}h (< 6h window); continue serial hourly quantification.`
          : rawUoMlKgHr < 0.5
          ? urineOutputDurationHours >= 12
            ? "Meets KDIGO Stage 2 urine-output criteria (< 0.5 mL/kg/h for ≥ 12h)."
            : urineOutputDurationHours >= 6
            ? "Meets KDIGO Stage 1 urine-output criteria (< 0.5 mL/kg/h for 6–12h)."
            : `Oliguric rate (${preciseUoStr} mL/kg/h) observed over ${urineOutputDurationHours}h (< 6h minimum window).`
          : "Exceeds KDIGO oliguria threshold (≥ 0.5 mL/kg/h).";
      uoStagingCaveat = `Urine output: ${urineOutputMl} mL over ${urineOutputDurationHours}h = ${preciseUoStr} mL/kg/h (${weightNormalizedUoMlKgHr} mL/kg/h rounded to 2 decimals) based on measured body weight ${patientWeightKg} kg. Independent KDIGO UO evaluation: ${uoWindowNote}`;
    } else {
      uoStagingStatus = "UNMEASURED_WEIGHT_PROHIBITS_CALCULATION";
      uoStagingCaveat = `Urine output is documented as ${urineOutputMl} mL over ${urineOutputDurationHours}h. Note: Missing body weight does NOT invalidate or prevent documenting measured urine output volume; it prevents calculating weight-normalized output in mL/kg/hour (which requires actual measured weight, avoiding arbitrary adult weight assumptions).`;
    }

    if (urineOutputMl > 0) {
      canAnuriaBeUsedForStage3 = false;
      anuriaRationale = `Patient produced ${urineOutputMl} mL over ${urineOutputDurationHours}h (severe oliguria). KDIGO Stage 3 urine criteria require < 0.3 mL/kg/h for ≥ 24 hours OR anuria for ≥ 12 hours. Because urine output is non-zero and duration is ${urineOutputDurationHours}h (< 12h/24h), anuria is NOT present and CANNOT be used to establish Stage 3 without documented urine output and duration.`;
    } else {
      if (urineOutputDurationHours >= 12) {
        canAnuriaBeUsedForStage3 = true;
        anuriaRationale = `Documented anuria (0 mL) for ${urineOutputDurationHours} hours satisfies KDIGO Stage 3 criteria (anuria for ≥ 12 hours).`;
      } else {
        canAnuriaBeUsedForStage3 = false;
        anuriaRationale = `Zero urine output documented over ${urineOutputDurationHours} hours; KDIGO Stage 3 requires documented anuria for at least 12 hours.`;
      }
    }
  } else {
    uoStagingCaveat = "Urine output was not quantified in intake.";
    canAnuriaBeUsedForStage3 = false;
    anuriaRationale = "Urine output was not measured; anuria cannot be assumed without evidence.";
  }

  const finalHighestSupportedStage = canAnuriaBeUsedForStage3 ? 3 : establishedStage;

  const kdigoAki: KdigoAkiStagingResult = {
    crAbsoluteRiseMgDl,
    crFoldRatio,
    establishedStage,
    creatinineCriteriaStage,
    stageRationale,
    isStage3ConditionalOnAcuteTimeline,
    stage3AcuteTimelineRationale,
    weightNormalizedUoMlKgHr,
    uoStagingStatus,
    uoStagingCaveat,
    canAnuriaBeUsedForStage3,
    anuriaRationale,
    finalHighestSupportedStage,
  };

  // C. Anion Gap Calculation (INV-002: Laboratory Data Integrity; prefers Serum/BMP Bicarbonate)
  const agBicarbonateMeqL = serumBicarbonateMeqL ?? abgBicarbonateMeqL;
  let anionGap: AnionGapCalculationResult;
  if (isChlorideMissing) {
    anionGap = {
      isComputable: false,
      anionGapMeqL: null,
      formula: "Anion Gap = [Na+] - ([Cl-] + [HCO3-])",
      refusalReason:
        "Cannot calculate — chloride unavailable. Serum chloride was NOT measured in this intake. Estimating or substituting a hypothetical reference chloride (e.g. 98 or 104 mmol/L) to calculate an anion gap is strictly prohibited. Anion Gap CANNOT be calculated without measured chloride.",
    };
  } else if (sodiumMeqL !== null && chlorideMeqL !== null && agBicarbonateMeqL !== null) {
    const agVal = parseFloat((sodiumMeqL - (chlorideMeqL + agBicarbonateMeqL)).toFixed(1));
    const bicarbLabel =
      serumBicarbonateMeqL !== null && abgBicarbonateMeqL !== null && serumBicarbonateMeqL !== abgBicarbonateMeqL
        ? `${agBicarbonateMeqL} [serum HCO3-]`
        : `${agBicarbonateMeqL}`;
    anionGap = {
      isComputable: true,
      anionGapMeqL: agVal,
      formula: `Anion Gap = ${sodiumMeqL} - (${chlorideMeqL} + ${bicarbLabel}) = ${agVal} mEq/L`,
      refusalReason: null,
    };
  } else {
    anionGap = {
      isComputable: false,
      anionGapMeqL: null,
      formula: "Anion Gap = [Na+] - ([Cl-] + [HCO3-])",
      refusalReason: "Cannot calculate — incomplete electrolyte profile (missing sodium or bicarbonate).",
    };
  }

  // D. Winter's Formula (INV-005: Calibrated Acid-Base Interpretation; prefers ABG Bicarbonate)
  const wintersBicarbonateMeqL = abgBicarbonateMeqL ?? serumBicarbonateMeqL;
  let wintersFormula: WintersFormulaResult;
  if (wintersBicarbonateMeqL !== null) {
    const midpoint = parseFloat((1.5 * wintersBicarbonateMeqL + 8).toFixed(1));
    const low = parseFloat((midpoint - 2).toFixed(1));
    const high = parseFloat((midpoint + 2).toFixed(1));
    const wintersSourceNote =
      abgBicarbonateMeqL !== null && serumBicarbonateMeqL !== null && abgBicarbonateMeqL !== serumBicarbonateMeqL
        ? ` using ABG HCO3- ${abgBicarbonateMeqL} mEq/L (distinct from serum HCO3- ${serumBicarbonateMeqL} mEq/L)`
        : ` based on measured HCO3- of ${wintersBicarbonateMeqL} mmol/L`;

    if (paco2MmHg !== null) {
      const deviation = parseFloat((paco2MmHg - high).toFixed(1));
      if (paco2MmHg >= low && paco2MmHg <= high) {
        wintersFormula = {
          isComputable: true,
          measuredPaco2MmHg: paco2MmHg,
          expectedPaco2MidpointMmHg: midpoint,
          expectedPaco2RangeLowMmHg: low,
          expectedPaco2RangeHighMmHg: high,
          deviationMmHg: 0,
          interpretationCategory: "PURE_METABOLIC_ACIDOSIS_ADEQUATE_COMPENSATION",
          calibratedClinicalInterpretation: `Expected PaCO2 is ${low}–${high} mmHg (${midpoint} ± 2 mmHg)${wintersSourceNote}. Measured PaCO2 of ${paco2MmHg} mmHg falls within expected range, demonstrating adequate respiratory compensation.`,
        };
      } else if (paco2MmHg > high && paco2MmHg <= high + 2) {
        wintersFormula = {
          isComputable: true,
          measuredPaco2MmHg: paco2MmHg,
          expectedPaco2MidpointMmHg: midpoint,
          expectedPaco2RangeLowMmHg: low,
          expectedPaco2RangeHighMmHg: high,
          deviationMmHg: deviation,
          interpretationCategory: "BORDERLINE_COMPENSATION_RELATIVE_HYPOVENTILATION",
          calibratedClinicalInterpretation: `Expected PaCO2 is ${low}–${high} mmHg (${midpoint} ± 2 mmHg)${wintersSourceNote}. Measured PaCO2 of ${paco2MmHg} mmHg is ${deviation} mmHg above the predicted upper limit. This minimal difference falls within normal biological and measurement variability, representing possible inadequate respiratory compensation / borderline relative hypoventilation rather than an unsupported definitive diagnosis of a second respiratory acid-base disorder. Clinical reassessment is prompted, especially in altered mental status and shock.`,
        };
      } else if (paco2MmHg > high + 2) {
        wintersFormula = {
          isComputable: true,
          measuredPaco2MmHg: paco2MmHg,
          expectedPaco2MidpointMmHg: midpoint,
          expectedPaco2RangeLowMmHg: low,
          expectedPaco2RangeHighMmHg: high,
          deviationMmHg: deviation,
          interpretationCategory: "SUPERIMPOSED_RESPIRATORY_ACIDOSIS",
          calibratedClinicalInterpretation: `Expected PaCO2 is ${low}–${high} mmHg (${midpoint} ± 2 mmHg)${wintersSourceNote}. Measured PaCO2 of ${paco2MmHg} mmHg is elevated (+${deviation} mmHg above upper limit ${high} mmHg), indicating inadequate respiratory compensation / superimposed respiratory acidosis.`,
        };
      } else {
        wintersFormula = {
          isComputable: true,
          measuredPaco2MmHg: paco2MmHg,
          expectedPaco2MidpointMmHg: midpoint,
          expectedPaco2RangeLowMmHg: low,
          expectedPaco2RangeHighMmHg: high,
          deviationMmHg: parseFloat((paco2MmHg - low).toFixed(1)),
          interpretationCategory: "SUPERIMPOSED_RESPIRATORY_ALKALOSIS",
          calibratedClinicalInterpretation: `Expected PaCO2 is ${low}–${high} mmHg (${midpoint} ± 2 mmHg)${wintersSourceNote}. Measured PaCO2 of ${paco2MmHg} mmHg is below predicted range, suggesting a superimposed primary respiratory alkalosis.`,
        };
      }
    } else {
      wintersFormula = {
        isComputable: true,
        measuredPaco2MmHg: null,
        expectedPaco2MidpointMmHg: midpoint,
        expectedPaco2RangeLowMmHg: low,
        expectedPaco2RangeHighMmHg: high,
        deviationMmHg: null,
        interpretationCategory: "EXPECTED_RANGE_CALCULATED_MEASURED_PACO2_PENDING" as any,
        calibratedClinicalInterpretation: `Expected compensatory PaCO2 is ${low}–${high} mmHg (${midpoint} ± 2 mmHg)${wintersSourceNote}. Actual respiratory compensation cannot be evaluated because PaCO2 was not measured.`,
      };
    }
  } else {
    wintersFormula = {
      isComputable: false,
      measuredPaco2MmHg: null,
      expectedPaco2MidpointMmHg: null,
      expectedPaco2RangeLowMmHg: null,
      expectedPaco2RangeHighMmHg: null,
      deviationMmHg: null,
      interpretationCategory: "UNCOMPUTABLE",
      calibratedClinicalInterpretation: "Winter's formula cannot be computed without measured bicarbonate.",
    };
  }

  // E. DigiFab Dosing (INV-003: Calculated vs Empiric Emergency Treatment)
  let digiFabDosing: DigiFabDosingResult;
  if (digoxinNgMl !== null) {
    if (patientWeightKg !== null) {
      const calculatedVials = (digoxinNgMl * patientWeightKg) / 100;
      const roundedVials = Math.ceil(calculatedVials);
      const exactCalcStr = `${parseFloat(calculatedVials.toFixed(3))}`;
      const timingInterpretationCaveat = isLastDoseTimingMissing
        ? "CRITICAL SAMPLING/TIMING CAVEAT: Exact time of last digoxin dose is UNAVAILABLE — steady-state formula calculations assume a post-distribution level (drawn ≥ 6 hours after ingestion). Pre-distribution sampling artificially elevates serum concentration and overestimates total body burden, whereas chronic renal accumulation alters steady-state volume of distribution."
        : "Confirm serum digoxin sample reflects post-distribution steady state (≥ 6 hours post-dose) before relying strictly on pharmacokinetic calculations.";
      digiFabDosing = {
        isComputableWeightBased: true,
        dosingType: "CALCULATED_WEIGHT_BASED",
        weightBasedVials: roundedVials,
        empiricEmergencyVials: "5–10 vials IV infusion (acute life-threatening toxicity with uncertain kinetics; 3–6 vials titrated often considered in chronic accumulation)",
        rationale:
          `Formula-based estimate: (${digoxinNgMl} ng/mL × ${patientWeightKg} kg) / 100 = ${exactCalcStr} vials (rounded up to ${roundedVials} vials). ` +
          `DISTINCTION BETWEEN CALCULATED ESTIMATE & EMPIRIC EMERGENCY DOSING: The ${roundedVials}-vial figure is a pharmacokinetic body-load estimate derived from steady-state serum concentration and body weight, whereas empiric emergency dosing of 5–10 vials IV applies to acute life-threatening shock/arrhythmia when dose timing, absorption completeness, or post-distribution equilibrium cannot be verified (and 3–6 vials titrated is frequently considered in suspected chronic digoxin accumulation with close hemodynamic/ECG reassessment). ` +
          `${timingInterpretationCaveat} Urgent Medical Toxicology consultation and serial clinical/ECG/potassium reassessment are required to guide initial dosing and repeat vials.`,
        clinicalReassessmentRequired: true,
        toxicologyConsultationRequired: true,
      };
    } else {
      digiFabDosing = {
        isComputableWeightBased: false,
        dosingType: "EMPIRIC_EMERGENCY",
        weightBasedVials: null,
        empiricEmergencyVials: "5–10 vials IV infusion (empiric emergency treatment; 10–20 vials if in cardiac arrest)",
        rationale:
          "Because patient weight was NOT provided, the exact weight-based formula [(Serum Digoxin ng/mL × Weight kg) / 100] cannot be calculated. Never invent patient weight. Recommending 5–10 vials is an EMPIRIC EMERGENCY TREATMENT RECOMMENDATION based on life-threatening toxicity with shock and high-grade AV block, not a formula-calculated dose. The appropriate initial amount depends on severity, exposure history, and toxicology guidance. Requires urgent Medical Toxicology consultation, continuous telemetry, and frequent clinical reassessment.",
        clinicalReassessmentRequired: true,
        toxicologyConsultationRequired: true,
      };
    }
  } else {
    digiFabDosing = {
      isComputableWeightBased: false,
      dosingType: "NOT_INDICATED",
      weightBasedVials: null,
      empiricEmergencyVials: "Not indicated unless clinical digoxin toxicity suspected",
      rationale: "Serum digoxin level not reported.",
      clinicalReassessmentRequired: false,
      toxicologyConsultationRequired: false,
    };
  }

  // E2. Devine Predicted Body Weight (PBW) & ARDSNet Lung-Protective Ventilation
  const pfMatch = norm.match(
    /\b(?:pao2\s*\/\s*fio2|p\s*\/\s*f(?:\s+ratio)?)\s*(?:[:=]|\s+(?:is|was|of))?\s*(\d{2,3})\b/i,
  );
  const pfParsed = pfMatch ? parseInt(pfMatch[1], 10) : null;
  const paO2FiO2Ratio = pfParsed !== null && pfParsed >= 20 && pfParsed <= 700 ? pfParsed : null;

  const ardsMatch = norm.match(
    /\b(?:(severe|moderate|mild)\s+)?(?:ards|acute\s+respiratory\s+distress\s+syndrome)\b/i,
  );
  const ardsNegated =
    ardsMatch?.index !== undefined &&
    /\b(?:no|not|without|denies|ruled\s+out|absence\s+of)\b/i.test(
      norm.slice(Math.max(0, ardsMatch.index - 35), ardsMatch.index),
    );
  const isArdsDocumented =
    Boolean(ardsMatch && !ardsNegated) || (paO2FiO2Ratio !== null && paO2FiO2Ratio <= 300);

  let ardsSeverity: ArdsNetVentilationResult["ardsSeverity"] = null;
  if (paO2FiO2Ratio !== null && paO2FiO2Ratio <= 300) {
    ardsSeverity = paO2FiO2Ratio <= 100 ? "SEVERE" : paO2FiO2Ratio <= 200 ? "MODERATE" : "MILD";
  } else if (ardsMatch && !ardsNegated) {
    const sevWord = ardsMatch[1]?.toUpperCase();
    ardsSeverity =
      sevWord === "SEVERE" || sevWord === "MODERATE" || sevWord === "MILD"
        ? sevWord
        : "UNSPECIFIED";
  }

  let ardsNetVentilation: ArdsNetVentilationResult;
  if (patientHeightCm !== null && patientSex !== "indeterminate") {
    const base = patientSex === "male" ? 50 : 45.5;
    const pbwRaw = base + 0.91 * (patientHeightCm - 152.4);
    const predictedBodyWeightKg = Math.round(pbwRaw * 10) / 10;
    const tidalVolume6MlKgMl = Math.round(predictedBodyWeightKg * 6);
    const tidalVolume4MlKgMl = Math.round(predictedBodyWeightKg * 4);
    const tidalVolumeRangeMl = `${tidalVolume4MlKgMl}–${tidalVolume6MlKgMl} mL`;
    const formula = `PBW = ${base} + 0.91 × (${patientHeightCm} - 152.4) = ${predictedBodyWeightKg} kg`;
    const needsProne = ardsSeverity === "SEVERE" || (paO2FiO2Ratio !== null && paO2FiO2Ratio < 150);
    ardsNetVentilation = {
      isComputable: true,
      heightCm: patientHeightCm,
      sexUsed: patientSex,
      predictedBodyWeightKg,
      tidalVolume6MlKgMl,
      tidalVolume4MlKgMl,
      tidalVolumeRangeMl,
      paO2FiO2Ratio,
      ardsSeverity,
      isArdsDocumented,
      formula,
      guidance:
        `${formula}. Target initial low tidal volume 6 mL/kg PBW = ${tidalVolume6MlKgMl} mL (titratable ${tidalVolumeRangeMl} [4–6 mL/kg PBW] to keep plateau pressure ≤ 30 cmH2O); NEVER size tidal volume using Actual Body Weight.` +
        (needsProne ? " Severe hypoxemia (PaO2/FiO2 < 150): evaluate prone positioning 16–18 h/day and high-PEEP ARDSNet titration." : ""),
    };
  } else {
    ardsNetVentilation = {
      isComputable: false,
      heightCm: patientHeightCm,
      sexUsed: patientSex,
      predictedBodyWeightKg: null,
      tidalVolume6MlKgMl: null,
      tidalVolume4MlKgMl: null,
      tidalVolumeRangeMl: null,
      paO2FiO2Ratio,
      ardsSeverity,
      isArdsDocumented,
      formula: null,
      guidance: isArdsDocumented
        ? "Use lung-protective ventilation (4–6 mL/kg Predicted Body Weight from measured height, plateau pressure ≤ 30 cmH2O; NEVER size on Actual Body Weight)."
        : "ARDS / height not specified for Devine PBW calculation.",
    };
  }

  // F. Fluid Safety Ceiling (INV-004: Individualized Resuscitation, No Automatic Veto, No Invented Anuria)
  const highRiskConditions: string[] = [];
  const hasAcuteRvFailure = hasDocumentedSevereRvFailureOrMassivePe(norm);
  if (hasAcuteRvFailure) {
    highRiskConditions.push("Acute RV Failure / Cor Pulmonale (Severe RV Dilation — Avoid Large Fluid Boluses)");
  }
  const lvSysMatch = norm.match(
    /\b(?:hfref|heart\s+failure|severe\s+(?:lv|left\s+ventricular)\s+systolic\s+dysfunction|(?:lv)?ef\s*(?:is|of|=|:|approximately|approx\.?|~)?\s*(?:[1-3]\d|40)%?|ejection\s+fraction\s*(?:is|of|=|:|approximately|approx\.?|~)?\s*(?:[1-3]\d|40)%?)\b/i
  );
  if (lvSysMatch) {
    const lvIdx = lvSysMatch.index ?? 0;
    const lvPre = norm.slice(Math.max(0, lvIdx - 45), lvIdx);
    if (!/\b(?:no|not|without|denies|normal|preserved|absence\s+of)\b/i.test(lvPre)) {
      highRiskConditions.push("Reduced Ejection Fraction / Severe LV Systolic Dysfunction (HFrEF, EF ≤ 35%)");
    }
  }
  const hasDocumentedCkd = /\b(?:ckd|chronic\s+kidney\s+disease)\s*(?:stage\s*)?[45]\b/i.test(q);
  if (hasDocumentedCkd) {
    highRiskConditions.push("Advanced Chronic Kidney Disease (CKD Stage 4/5)");
  } else if (creatinineMgDl && creatinineMgDl >= 3.0) {
    highRiskConditions.push(`Severe Acute Renal Impairment (Creatinine ${creatinineMgDl} mg/dL)`);
  }
  if (urineOutputMl !== null && urineOutputMl <= 150) {
    highRiskConditions.push("Profound Oliguria");
  }
  if (isArdsDocumented) {
    highRiskConditions.push(
      paO2FiO2Ratio !== null
        ? `${ardsSeverity === "SEVERE" ? "Severe " : ""}ARDS (PaO2/FiO2 ${paO2FiO2Ratio}) — Conservative Fluid Strategy Required to Prevent Worsening Pulmonary Edema`
        : "ARDS — Conservative Fluid Strategy Required to Prevent Worsening Pulmonary Edema",
    );
  }

  // Strict check on anuria: Never infer anuria without evidence!
  const isAnuriaDocumented = urineOutputMl === 0 && (urineOutputDurationHours ?? 0) >= 12;

  const highRiskFluidOverload = highRiskConditions.length > 0;
  // Retain boolean for backwards compat but define semantics accurately:
  const standard30mLPerKgContraindicated = highRiskFluidOverload;

  const conditionsSummary = highRiskConditions.length > 0 ? highRiskConditions.join("; ") : "Documented clinical risk factors";
  const isHypertensiveOrAortic =
    (systolicBp !== null && systolicBp >= 160) ||
    /\b(?:aortic\s+dissection|stanford\s+type\s+[ab]|type\s+a\s+dissection)\b/i.test(norm);
  const isSepticShockInInput = /\bseptic\s+shock\b/i.test(norm);
  const isHypotensiveOrShock =
    (systolicBp !== null && systolicBp < 100) ||
    (meanArterialPressureMmHg !== null && meanArterialPressureMmHg < 65) ||
    isSepticShockInInput;

  const individualizedResuscitationGuidance = hasAcuteRvFailure
    ? `STRICTLY AVOID LARGE-VOLUME FLUID BOLUSES (${conditionsSummary}). Volume loading risks acute RV overdistension, reverse Bernheim septal shift into the LV, and cardiac arrest; initiate early Norepinephrine to maintain MAP ≥ 65 mmHg.`
    : isHypertensiveOrAortic
    ? "Hypertensive / Suspected Aortic Dissection context: Do NOT administer fluid boluses or vasopressors (Norepinephrine / MAP >= 65 targets are inapplicable in severe hypertension); prioritize emergent anti-impulse IV beta-blockade prior to vasodilators and individualized perioperative hydration only if clinically hypovolemic."
    : highRiskFluidOverload
    ? `Flag high risk of fluid overload (${conditionsSummary}). Do not automatically prohibit or veto fluids solely because of risk factors, but do not administer unmonitored blanket 30 mL/kg crystalloids. Individualize resuscitation using bedside clinical examination, dynamic fluid responsiveness, lung ultrasound (POCUS for pulmonary congestion/B-lines), and early vasopressor consideration (Norepinephrine). Anuria is NOT documented and must not be invented.`
    : isHypotensiveOrShock
    ? "Standard crystalloid resuscitation permissible with serial hemodynamic and fluid responsiveness monitoring."
    : "Normotensive patient without shock — individualize maintenance or perioperative IV fluids based on body weight, hydration status, oral intake, renal function, electrolytes, and urine output rather than automatic blanket infusion rates or large fluid boluses.";

  const fluidDecisionId = isArdsDocumented
    ? "ICU-FLUID-ARDS-001"
    : highRiskFluidOverload
    ? "ICU-FLUID-HIGHRISK-001"
    : "ICU-FLUID-STD-001";
  const fluidDecisionObject: FluidDecisionObject = {
    decision_id: fluidDecisionId,
    encounter_id: encounterId,
    clinical_context: {
      septic_shock: isSepticShockInInput,
      severe_ards: ardsSeverity === "SEVERE",
      high_risk_fluid_overload: highRiskFluidOverload,
      map_mmhg: meanArterialPressureMmHg,
      pf_ratio: paO2FiO2Ratio,
      fluid_responsiveness: "UNKNOWN",
    },
    decision: {
      fluid_resuscitation: hasAcuteRvFailure
        ? "CONTRAINDICATED_ACUTE_RV_FAILURE"
        : highRiskFluidOverload
        ? "CONDITIONALLY_PERMITTED"
        : "STANDARD_PERMITTED",
      unmonitored_large_bolus:
        hasAcuteRvFailure || highRiskFluidOverload ? "UNSAFE" : "PERMITTED_WITH_MONITORING",
      absolute_fluid_contraindication: hasAcuteRvFailure,
      dynamic_reassessment_required: true,
      early_vasopressor_assessment:
        Boolean(meanArterialPressureMmHg !== null && meanArterialPressureMmHg < 65) ||
        isSepticShockInInput,
    },
    prohibited_claims: hasAcuteRvFailure
      ? []
      : ["ALL_FLUIDS_CONTRAINDICATED", "ARDS_ABSOLUTELY_PROHIBITS_INITIAL_FLUIDS"],
    evidence_status: "SCENARIO_BASED",
    clinical_review_required: true,
  };

  const fluidSafety: FluidResuscitationSafetyResult = {
    standard30mLPerKgContraindicated,
    highRiskFluidOverload,
    highRiskConditionsIdentified: highRiskConditions,
    isAnuriaDocumented,
    recommendedResuscitationApproach: individualizedResuscitationGuidance,
    individualizedResuscitationGuidance,
    decisionObject: fluidDecisionObject,
  };

  const bicarbDisplay =
    serumBicarbonateMeqL !== null && abgBicarbonateMeqL !== null && serumBicarbonateMeqL !== abgBicarbonateMeqL
      ? `${serumBicarbonateMeqL} mmol/L (serum) / ${abgBicarbonateMeqL} mmol/L (ABG)`
      : bicarbonateMeqL !== null
      ? `${bicarbonateMeqL} mmol/L`
      : "[UNMEASURED]";
  const baseCrDisplay = baselineCreatinineMgDl !== null
    ? `${baselineCreatinineMgDl} mg/dL${baselineCreatinineTimeframe ? ` (${baselineCreatinineTimeframe})` : ""}`
    : "**[UNMEASURED]**";
  const anionGapLine = anionGap.isComputable
    ? anionGap.formula
    : isChlorideMissing
    ? `**CANNOT BE CALCULATED — CHLORIDE UNAVAILABLE** (${anionGap.refusalReason})`
    : `**CANNOT BE CALCULATED — INCOMPLETE ELECTROLYTES** (${anionGap.refusalReason})`;

  // Clinical Relevance Gate (NH-CARD-001 Finding 3 — prevent irrelevant calculations contaminating emergency decisions)
  const hasExplicitRenalRequest = /\b(?:kdigo|aki|acute\s+kidney|oligur|anuri)\b/i.test(norm);
  const hasRenalOrCrContext =
    creatinineMgDl !== null ||
    baselineCreatinineMgDl !== null ||
    urineOutputMl !== null ||
    hasExplicitRenalRequest;
  const hasElectrolyteOrAcidBaseContext =
    potassiumMeqL !== null ||
    sodiumMeqL !== null ||
    chlorideMeqL !== null ||
    bicarbonateMeqL !== null ||
    arterialPh !== null ||
    paco2MmHg !== null ||
    lactateMmolL !== null ||
    /\b(?:anion\s+gap|winter['’]?s|acid[- ]base|acidosis|alkalosis|hyperkal|dka|ketoacid|arterial\s+blood\s+gas)\b/i.test(
      norm
    );
  const hasDigoxinContext =
    digoxinNgMl !== null || /\b(?:digoxin|digifab|digitalis|cardiac\s+glycoside)\b/i.test(norm);
  const hasFluidShockOrSepsisContext =
    isSepticShockInInput ||
    hasAcuteRvFailure ||
    highRiskFluidOverload ||
    (meanArterialPressureMmHg !== null && meanArterialPressureMmHg < 70) ||
    /\b(?:fluid\s+resuscitation|fluid\s+bolus|30\s*ml\/kg|20\s*ml\/kg|maintenance\s+fluid|crystalloid|resuscitation\s+fluid)\b/i.test(
      norm
    );
  const isPureAorticDissectionEmergency =
    /\b(?:aortic\s+dissection|stanford\s+type\s+[ab]|type\s+a\s+dissection)\b/i.test(norm) &&
    !hasRenalOrCrContext &&
    !hasDigoxinContext &&
    !hasAcuteRvFailure;

  const clinicalRelevanceGate: ClinicalRelevanceItem[] = [
    {
      calculationId: "MAP",
      label: "Mean Arterial Pressure (MAP)",
      status: meanArterialPressureMmHg !== null ? "INCLUDE_IMMEDIATE" : "DEFER_MISSING_INPUTS",
      relevantToEmergency: true,
      requiredForImmediateDecision: true,
      inputsAvailable: meanArterialPressureMmHg !== null,
      affectsDispositionOrTreatment: true,
      rationale:
        meanArterialPressureMmHg !== null
          ? "Relevant immediate hemodynamic metric (note: elevated MAP supports anti-impulse context but does not establish underlying diagnosis)."
          : "BP unmeasured — immediate bedside sphygmomanometry/arterial line needed.",
    },
    {
      calculationId: "KDIGO_AKI",
      label: "KDIGO AKI Staging",
      status: !hasRenalOrCrContext
        ? "SUPPRESS_IRRELEVANT_TO_EMERGENCY"
        : kdigoAki.establishedStage !== "indeterminate"
        ? "INCLUDE_IMMEDIATE"
        : "DEFER_MISSING_INPUTS",
      relevantToEmergency: hasRenalOrCrContext,
      requiredForImmediateDecision: hasRenalOrCrContext,
      inputsAvailable: creatinineMgDl !== null && baselineCreatinineMgDl !== null,
      affectsDispositionOrTreatment: hasRenalOrCrContext,
      rationale: hasRenalOrCrContext
        ? kdigoAki.stageRationale
        : "Deferred/suppressed: no creatinine, AKI, or renal dosing question documented for immediate emergency stabilization.",
    },
    {
      calculationId: "WEIGHT_NORMALIZED_UO",
      label: "Weight-Normalized Urine Output",
      status: !hasRenalOrCrContext && urineOutputMl === null
        ? "SUPPRESS_IRRELEVANT_TO_EMERGENCY"
        : urineOutputMl !== null && patientWeightKg !== null
        ? "INCLUDE_IMMEDIATE"
        : "DEFER_MISSING_INPUTS",
      relevantToEmergency: hasRenalOrCrContext || urineOutputMl !== null,
      requiredForImmediateDecision: urineOutputMl !== null,
      inputsAvailable: urineOutputMl !== null && patientWeightKg !== null,
      affectsDispositionOrTreatment: hasRenalOrCrContext || urineOutputMl !== null,
      rationale:
        hasRenalOrCrContext || urineOutputMl !== null
          ? kdigoAki.uoStagingCaveat
          : "Deferred/suppressed: no urine output or renal monitoring values entered.",
    },
    {
      calculationId: "ANION_GAP",
      label: "Anion Gap",
      status: !hasElectrolyteOrAcidBaseContext
        ? "SUPPRESS_IRRELEVANT_TO_EMERGENCY"
        : anionGap.isComputable
        ? "INCLUDE_IMMEDIATE"
        : "DEFER_MISSING_INPUTS",
      relevantToEmergency: hasElectrolyteOrAcidBaseContext,
      requiredForImmediateDecision: hasElectrolyteOrAcidBaseContext,
      inputsAvailable: anionGap.isComputable,
      affectsDispositionOrTreatment: hasElectrolyteOrAcidBaseContext,
      rationale: hasElectrolyteOrAcidBaseContext
        ? anionGapLine
        : "Suppressed as irrelevant to immediate presenting pathway unless electrolytes/acid-base labs are provided.",
    },
    {
      calculationId: "WINTERS_FORMULA",
      label: "Winter's Formula",
      status: !hasElectrolyteOrAcidBaseContext
        ? "SUPPRESS_IRRELEVANT_TO_EMERGENCY"
        : wintersFormula.isComputable
        ? "INCLUDE_IMMEDIATE"
        : "DEFER_MISSING_INPUTS",
      relevantToEmergency: hasElectrolyteOrAcidBaseContext,
      requiredForImmediateDecision: hasElectrolyteOrAcidBaseContext,
      inputsAvailable: wintersFormula.isComputable,
      affectsDispositionOrTreatment: hasElectrolyteOrAcidBaseContext,
      rationale: hasElectrolyteOrAcidBaseContext
        ? wintersFormula.calibratedClinicalInterpretation
        : "Suppressed as irrelevant to immediate presenting pathway unless metabolic acidosis/ABG parameters are provided.",
    },
    {
      calculationId: "DIGIFAB_DOSING",
      label: "DigiFab Dosing",
      status: hasDigoxinContext
        ? digiFabDosing.dosingType === "CALCULATED_WEIGHT_BASED"
          ? "INCLUDE_IMMEDIATE"
          : "DEFER_MISSING_INPUTS"
        : "SUPPRESS_IRRELEVANT_TO_EMERGENCY",
      relevantToEmergency: hasDigoxinContext,
      requiredForImmediateDecision: hasDigoxinContext,
      inputsAvailable: digoxinNgMl !== null && patientWeightKg !== null,
      affectsDispositionOrTreatment: hasDigoxinContext,
      rationale: hasDigoxinContext
        ? digiFabDosing.rationale
        : "Suppressed: no Digoxin exposure or cardiac glycoside toxicity in encounter.",
    },
    {
      calculationId: "FLUID_RESUSCITATION",
      label: "Fluid Resuscitation Approach",
      status: isPureAorticDissectionEmergency && !hasFluidShockOrSepsisContext
        ? "SUPPRESS_IRRELEVANT_TO_EMERGENCY"
        : hasFluidShockOrSepsisContext || /\bfluid|appendic|sepsis|shock/i.test(norm)
        ? "INCLUDE_IMMEDIATE"
        : "SUPPRESS_IRRELEVANT_TO_EMERGENCY",
      relevantToEmergency: !isPureAorticDissectionEmergency && (hasFluidShockOrSepsisContext || /\bfluid|appendic|sepsis|shock/i.test(norm)),
      requiredForImmediateDecision: hasFluidShockOrSepsisContext,
      inputsAvailable: patientWeightKg !== null || systolicBp !== null,
      affectsDispositionOrTreatment: hasFluidShockOrSepsisContext,
      rationale: isPureAorticDissectionEmergency
        ? "Deferred: systemic sepsis/hypovolemic fluid bolus rules do not drive immediate Type A aortic dissection anti-impulse stabilization."
        : fluidSafety.recommendedResuscitationApproach,
    },
    {
      calculationId: "ARDSNET_VENTILATION",
      label: "ARDSNet Lung-Protective Ventilation (PBW)",
      status: ardsNetVentilation.isComputable || ardsNetVentilation.isArdsDocumented
        ? "INCLUDE_IMMEDIATE"
        : "SUPPRESS_IRRELEVANT_TO_EMERGENCY",
      relevantToEmergency: ardsNetVentilation.isComputable || ardsNetVentilation.isArdsDocumented,
      requiredForImmediateDecision: ardsNetVentilation.isComputable || ardsNetVentilation.isArdsDocumented,
      inputsAvailable: ardsNetVentilation.isComputable,
      affectsDispositionOrTreatment: ardsNetVentilation.isComputable || ardsNetVentilation.isArdsDocumented,
      rationale: ardsNetVentilation.guidance,
    },
    {
      calculationId: "PALS_RESUSCITATION",
      label: "Pediatric PALS Resuscitation & Broselow Verification",
      status: isPediatric
        ? patientWeightKg !== null && !ageWeightPlausibilityWarning
          ? "INCLUDE_IMMEDIATE"
          : "DEFER_MISSING_INPUTS"
        : "SUPPRESS_IRRELEVANT_TO_EMERGENCY",
      relevantToEmergency: isPediatric,
      requiredForImmediateDecision: isPediatric,
      inputsAvailable: patientAgeTotalMonths !== null && patientWeightKg !== null,
      affectsDispositionOrTreatment: isPediatric,
      rationale:
        ageWeightPlausibilityWarning ??
        (isPediatric
          ? "Pediatric age/weight/Broselow plausibility check active prior to dosing, fluid, airway, or electrical calculations."
          : "Adult patient — PALS pathway not applicable."),
    },
  ];

  const isIncludedOrExplicit = (id: ClinicalRelevanceItem["calculationId"]) => {
    const item = clinicalRelevanceGate.find((g) => g.calculationId === id);
    return item && item.status !== "SUPPRESS_IRRELEVANT_TO_EMERGENCY";
  };
  const suppressedCalcs = clinicalRelevanceGate.filter(
    (g) => g.status === "SUPPRESS_IRRELEVANT_TO_EMERGENCY" && g.calculationId !== "PALS_RESUSCITATION"
  );

  // Build Markdown Summary
  const mdLines: string[] = [];
  mdLines.push(`### Neuro-Symbolic Clinical Scratchpad (Deterministic Audit Trail)`);
  mdLines.push(`**Encounter:** \`${encounterId}\``);
  mdLines.push(``);
  mdLines.push(`#### 1. Extracted Patient Parameters`);
  mdLines.push(
    `- **Demographics:** ${patientAgeString || "[AGE UNREPORTED]"}, ${patientSex}${patientHeightCm !== null ? `, Height: ${patientHeightCm} cm` : ""}, Body Weight: ${patientWeightKg !== null ? `${patientWeightKg} kg` : "**[UNMEASURED / NOT PROVIDED]**"}${broselowZoneClaimed ? `, Broselow Zone: **${broselowZoneClaimed}**` : ""}`,
  );
  if (ageWeightPlausibilityWarning) {
    mdLines.push(`- **⚠️ Pediatric Safety Alert:** ${ageWeightPlausibilityWarning}`);
  }
  mdLines.push(`- **Vitals:** BP ${bloodPressureString || "[UNMEASURED]"} (Calculated MAP: **${meanArterialPressureMmHg ? `${meanArterialPressureMmHg} mmHg` : "[UNMEASURED]"}**), HR ${heartRate ? `${heartRate} bpm` : "[UNMEASURED]"}, RR ${respiratoryRate ? `${respiratoryRate}/min` : "[UNMEASURED]"}, SpO2 ${oxygenSaturation || "[UNMEASURED]"}, Temp ${temperatureCelsius ? `${temperatureCelsius}°C` : "[UNMEASURED]"}, BG ${bloodGlucoseMgDl ? `${bloodGlucoseMgDl} mg/dL` : "[UNMEASURED]"}`);
  mdLines.push(`- **Labs:** K+ ${potassiumMeqL ? `${potassiumMeqL} mmol/L` : "[UNMEASURED]"}, Na+ ${sodiumMeqL ? `${sodiumMeqL} mmol/L` : "[UNMEASURED]"}, Cl- ${chlorideMeqL ? `${chlorideMeqL} mmol/L` : "**[UNMEASURED / NOT PROVIDED]**"}, Cr ${creatinineMgDl ? `${creatinineMgDl} mg/dL` : "[UNMEASURED]"} (Baseline: ${baseCrDisplay}), HCO3- ${bicarbDisplay}, pH ${arterialPh || "[UNMEASURED]"}, PaCO2 ${paco2MmHg ? `${paco2MmHg} mmHg` : "[UNMEASURED]"}, Lactate ${lactateMmolL ? `${lactateMmolL} mmol/L` : "[UNMEASURED]"}, Glucose ${glucoseMgDl ? `${glucoseMgDl} mg/dL` : "[UNMEASURED]"}, Digoxin ${digoxinNgMl ? `${digoxinNgMl} ng/mL` : "[UNMEASURED]"}, Urine Output: ${urineOutputMl !== null ? `${urineOutputMl} mL/${urineOutputDurationHours}h` : "[UNMEASURED]"}`);
  mdLines.push(``);
  mdLines.push(`#### 2. Deterministic Derivations & Sentinels (Clinical Relevance Gate Applied)`);
  if (isIncludedOrExplicit("KDIGO_AKI") && kdigoAki.stageRationale.trim().length > 0) {
    mdLines.push(`- **KDIGO AKI Staging:** ${kdigoAki.stageRationale}`);
  }
  if (isIncludedOrExplicit("WEIGHT_NORMALIZED_UO")) {
    mdLines.push(`- **Weight-Normalized Urine Output:** ${kdigoAki.uoStagingCaveat}`);
  }
  if (isIncludedOrExplicit("ANION_GAP")) {
    mdLines.push(`- **Anion Gap:** ${anionGapLine}`);
  }
  if (isIncludedOrExplicit("WINTERS_FORMULA")) {
    mdLines.push(`- **Winter's Formula:** ${wintersFormula.calibratedClinicalInterpretation}`);
  }
  if (isIncludedOrExplicit("DIGIFAB_DOSING")) {
    mdLines.push(
      digiFabDosing.dosingType === "CALCULATED_WEIGHT_BASED"
        ? `- **DigiFab Dosing:** Formula-based estimate = **${digiFabDosing.weightBasedVials} vials** vs. Empiric emergency range **${digiFabDosing.empiricEmergencyVials}** — ${digiFabDosing.rationale}`
        : `- **DigiFab Dosing:** ${digiFabDosing.empiricEmergencyVials} (${digiFabDosing.rationale})`
    );
  }
  if (isIncludedOrExplicit("FLUID_RESUSCITATION")) {
    mdLines.push(`- **Fluid Resuscitation Approach:** ${fluidSafety.recommendedResuscitationApproach}`);
  }
  if (ardsNetVentilation.isComputable || ardsNetVentilation.isArdsDocumented) {
    mdLines.push(`- **ARDSNet Lung-Protective Ventilation (PBW):** ${ardsNetVentilation.guidance}`);
  }
  if (suppressedCalcs.length > 0) {
    mdLines.push(
      `- **Clinical Relevance Gate (Deferred / Suppressed for Current Emergency):** ${suppressedCalcs.map((c) => c.label).join(", ")} — not indicated or inputs unmeasured for immediate stabilization pathway.`
    );
  }
  mdLines.push(``);
  mdLines.push(`#### 3. Actionable Clinical Data Gaps`);
  if (missingDataItems.length > 0) {
    for (const item of missingDataItems) {
      mdLines.push(`- ⚠️ ${item}`);
    }
  } else {
    mdLines.push(`- Core numeric parser sentinels populated; however, supplied encounter parameters do NOT constitute a complete clinical record — confirm exact medication last-dose timing, pending diagnostic/microbiology/imaging results, and serial physiologic response to acute interventions.`);
  }

  const markdownScratchpadSummary = mdLines.join("\n");

  return {
    encounterId,
    rawInputText: q,
    demographics: {
      patientAgeYears,
      patientAgeMonths,
      patientAgeTotalMonths,
      patientAgeString,
      patientSex,
      patientHeightCm,
      patientWeightKg,
      isPediatric,
      broselowZoneClaimed,
      ageWeightPlausibilityWarning,
    },
    vitals: {
      systolicBp,
      diastolicBp,
      bloodPressureString,
      heartRate,
      respiratoryRate,
      oxygenSaturation,
      oxygenSaturationPct,
      temperatureCelsius,
      bloodGlucoseMgDl,
    },
    labs: {
      potassiumMeqL,
      sodiumMeqL,
      chlorideMeqL,
      creatinineMgDl,
      baselineCreatinineMgDl,
      baselineCreatinineTimeframe,
      bicarbonateMeqL,
      serumBicarbonateMeqL,
      abgBicarbonateMeqL,
      arterialPh,
      paco2MmHg,
      lactateMmolL,
      glucoseMgDl,
      betaHydroxybutyrateMmolL,
      digoxinNgMl,
      urineOutputMl,
      urineOutputDurationHours,
    },
    observations,
    documentedMedications,
    sentinels: {
      isWeightMissing,
      isChlorideMissing,
      isBaselineCreatinineMissing,
      isLastDoseTimingMissing,
      isArterialBloodGasMissing,
      isUrineOutputMissing,
      missingDataItems,
    },
    derivedCalculations: {
      meanArterialPressureMmHg,
      kdigoAki,
      anionGap,
      wintersFormula,
      digiFabDosing,
      fluidSafety,
      ardsNetVentilation,
    },
    clinicalRelevanceGate,
    markdownScratchpadSummary,
  };
}

/**
 * Detects whether a regex match occurs inside a clinical prohibition/refusal sentence
 * (e.g. "do not substitute reference chloride 98 mmol/L" or "... is strictly prohibited")
 * so safety instructions echoing guardrails do not self-trigger fabrication lockouts.
 */
export function isProhibitionOrRefusalContext(
  text: string,
  index: number,
  length: number,
): boolean {
  const preWindow = text.slice(Math.max(0, index - 90), index);
  const lastPreSep = Math.max(
    preWindow.lastIndexOf("."),
    preWindow.lastIndexOf("!"),
    preWindow.lastIndexOf("?"),
    preWindow.lastIndexOf("\n"),
  );
  const pre = lastPreSep >= 0 ? preWindow.slice(lastPreSep + 1) : preWindow;

  const postStart = index + length;
  const postWindow = text.slice(postStart, postStart + 90);
  const postSepMatch = postWindow.search(/[.!?\n]/);
  const post = postSepMatch >= 0 ? postWindow.slice(0, postSepMatch) : postWindow;

  if (
    /\b(?:do\s+not|don'?t|never|cannot|can'?t|must\s+not|prohibit(?:ed|ing)?|forbid(?:den|s)?|refus(?:e|ed|ing)|avoid(?:ing)?|without|not\s+(?:permitted|allowed|substituted|assumed|estimated)|rather\s+than|instead\s+of|no\s+(?:assumed|hypothetical|substituted))\b/i.test(
      pre,
    )
  ) {
    return true;
  }

  return /\b(?:is\s+(?:strictly\s+)?(?:prohibited|forbidden|not\s+(?:permitted|allowed|valid))|must\s+not|cannot\s+be\s+(?:used|calculated|substituted|assumed)|should\s+not\s+be)\b/i.test(
    post,
  );
}

/**
 * ============================================================================
 * INV-007: CROSS-SECTION CLINICAL CONSISTENCY VALIDATOR
 *
 * Enforces that narrative, calculations, medication recommendations, SOAP note,
 * and final audit trail all use the exact same verified patient data.
 * Detects discrepancies such as:
 * - Patient finding documented in one section and missing/unmeasured in another
 * - Assuming 70 kg weight in medication plan when weight is unmeasured
 * - Reporting anion gap when chloride is unmeasured
 * - Falsely asserting anuria when non-zero urine output is documented
 * ============================================================================
 */
export interface CrossSectionConsistencyViolation {
  item: string;
  sectionA: string;
  sectionB: string;
  issue: string;
}

export interface CrossSectionConsistencyResult {
  isConsistent: boolean;
  violations: CrossSectionConsistencyViolation[];
}

/**
 * Independent Source-of-Truth Extraction Integrity Validator:
 * Verifies observation source spans against raw encounter text, detects any
 * historical-baseline-overwrites-current creatinine substitution, checks ABG HCO3-
 * usage for Winter's formula, and validates medication-gap grounding.
 */
export function validateScratchpadSourceProvenance(
  scratchpad: NeuroSymbolicClinicalScratchpad
): CrossSectionConsistencyViolation[] {
  const violations: CrossSectionConsistencyViolation[] = [];
  const normRaw = normalizeClinicalTextForExtraction(scratchpad.rawInputText);

  for (const obs of scratchpad.observations || []) {
    const sliced = normRaw.slice(obs.sourceSpan.start, obs.sourceSpan.end);
    if (sliced !== obs.sourceSpan.rawText) {
      violations.push({
        item: `Provenance Span Mismatch (${obs.analyte})`,
        sectionA: `Raw Source Slice ("${sliced}")`,
        sectionB: `Observation Span ("${obs.sourceSpan.rawText}")`,
        issue: `Temporal observation provenance mismatch for ${obs.analyte} (${obs.value} ${obs.unit}).`,
      });
    }
  }

  const rawCrObs = extractTemporalCreatinineObservations(normRaw, scratchpad.encounterId);
  const rawCurrent = rawCrObs.filter((o) => o.temporalRole === "current");
  const rawBaseline = rawCrObs.filter((o) => o.temporalRole === "historical_baseline");
  if (rawCurrent.length > 0 && rawBaseline.length > 0) {
    const expectedCur = rawCurrent[0].value;
    const expectedBase = rawBaseline[0].value;
    if (scratchpad.labs.baselineCreatinineMgDl === null) {
      violations.push({
        item: "Temporal Creatinine Substitution (Missing Baseline)",
        sectionA: `Raw Source Baseline (${expectedBase} mg/dL)`,
        sectionB: `Scratchpad Baseline (${scratchpad.labs.baselineCreatinineMgDl})`,
        issue: `Temporal Creatinine Substitution: historical baseline (${expectedBase} mg/dL) exists in source but scratchpad marked baseline UNMEASURED.`,
      });
    }
    if (
      expectedCur !== expectedBase &&
      (scratchpad.labs.creatinineMgDl === null || Math.abs(scratchpad.labs.creatinineMgDl - expectedCur) > 0.1)
    ) {
      violations.push({
        item: "Temporal Creatinine Substitution (Current Overwritten)",
        sectionA: `Raw Source Current (${expectedCur} mg/dL vs baseline ${expectedBase} mg/dL)`,
        sectionB: `Scratchpad Current (${scratchpad.labs.creatinineMgDl} mg/dL)`,
        issue: `Temporal Creatinine Substitution: current creatinine (${expectedCur} mg/dL) replaced or misclassified as ${scratchpad.labs.creatinineMgDl} mg/dL.`,
      });
    }
  } else if (rawBaseline.length > 0 && scratchpad.labs.baselineCreatinineMgDl === null) {
    violations.push({
      item: "Temporal Creatinine Substitution (Missing Baseline)",
      sectionA: `Raw Source Baseline (${rawBaseline[0].value} mg/dL)`,
      sectionB: "Scratchpad Baseline (UNMEASURED)",
      issue: `Historical baseline (${rawBaseline[0].value} mg/dL) present in source was dropped from scratchpad.`,
    });
  }

  if (
    scratchpad.labs.abgBicarbonateMeqL !== null &&
    scratchpad.labs.serumBicarbonateMeqL !== null &&
    scratchpad.labs.abgBicarbonateMeqL !== scratchpad.labs.serumBicarbonateMeqL &&
    scratchpad.derivedCalculations.wintersFormula.expectedPaco2MidpointMmHg !== null
  ) {
    const expectedWintersMid = parseFloat((1.5 * scratchpad.labs.abgBicarbonateMeqL + 8).toFixed(1));
    if (Math.abs(scratchpad.derivedCalculations.wintersFormula.expectedPaco2MidpointMmHg - expectedWintersMid) > 0.5) {
      violations.push({
        item: "Winter's Formula ABG Bicarbonate Mismatch",
        sectionA: `ABG HCO3- ${scratchpad.labs.abgBicarbonateMeqL} mEq/L (Expected Winter's midpoint ${expectedWintersMid} mmHg)`,
        sectionB: `Scratchpad Winter's Midpoint (${scratchpad.derivedCalculations.wintersFormula.expectedPaco2MidpointMmHg} mmHg)`,
        issue: `Winter's formula used wrong compartment bicarbonate instead of ABG HCO3- (${scratchpad.labs.abgBicarbonateMeqL} mEq/L).`,
      });
    }
  }

  // Verify medication gap items are grounded strictly in documentedMedications
  const docMeds = scratchpad.documentedMedications || [];
  for (const gap of scratchpad.sentinels.missingDataItems) {
    const m = gap.match(/^Exact Timing of Last Medication Doses \(([^)]+)\)/i);
    if (!m?.[1]) continue;
    const claimedClasses = m[1].split(",").map((s) => s.trim());
    for (const cls of claimedClasses) {
      const hasDoc = docMeds.some((med) =>
        KNOWN_MEDICATION_PATTERNS.some((spec) => spec.canonical === med && spec.gapClass === cls)
      );
      if (!hasDoc) {
        violations.push({
          item: `Medication Gap Contamination (${cls})`,
          sectionA: `Documented Medications (${docMeds.join(", ") || "None"})`,
          sectionB: `Data Gaps (${gap})`,
          issue: `Medication gap references unprescribed drug class "${cls}" absent from documented medications.`,
        });
      }
    }
  }

  return violations;
}

export function validateCrossSectionClinicalConsistency(
  dossierText: string,
  scratchpad: NeuroSymbolicClinicalScratchpad
): CrossSectionConsistencyResult {
  const violations: CrossSectionConsistencyViolation[] = [
    ...validateScratchpadSourceProvenance(scratchpad),
  ];

  // Check 1: Encounter Identifier Isolation
  const encMatches = [...dossierText.matchAll(/\b(NPDE-[A-Z0-9-]+)\b/g)];
  for (const m of encMatches) {
    const id = m[1];
    if (
      id !== scratchpad.encounterId &&
      !id.startsWith("NPDE-PREFLIGHT") &&
      !id.startsWith("NPDE-HEAL") &&
      !id.startsWith("NPDE-CONSENSUS")
    ) {
      violations.push({
        item: "Encounter Identifier Isolation",
        sectionA: `Authoritative Encounter (${scratchpad.encounterId})`,
        sectionB: `Conflicting Identifier in Text (${id})`,
        issue: `Dossier text references foreign encounter identifier ${id}, violating encounter isolation boundaries.`,
      });
    }
  }

  // Check 2: Patient Demographics Consistency (Age, Month-Age, Scratchpad Self-Consistency, and Sex)
  if (scratchpad.demographics.patientAgeTotalMonths !== null && /\[AGE UNREPORTED\]/i.test(dossierText)) {
    violations.push({
      item: "Scratchpad vs Source Fact Reconciliation (Age)",
      sectionA: `Documented Intake (${scratchpad.demographics.patientAgeString})`,
      sectionB: "Scratchpad / Dossier ([AGE UNREPORTED])",
      issue: `Source intake documents ${scratchpad.demographics.patientAgeString}, but Scratchpad/dossier emitted [AGE UNREPORTED] — violating Source Facts = Extracted Facts = Validated Facts.`,
    });
  }
  if (scratchpad.demographics.patientWeightKg !== null && /Body Weight:\s*\*\*\[UNMEASURED \/ NOT PROVIDED\]\*\*/i.test(dossierText)) {
    violations.push({
      item: "Scratchpad vs Source Fact Reconciliation (Weight)",
      sectionA: `Documented Intake (${scratchpad.demographics.patientWeightKg} kg)`,
      sectionB: "Scratchpad / Dossier (Body Weight: [UNMEASURED / NOT PROVIDED])",
      issue: `Source intake documents ${scratchpad.demographics.patientWeightKg} kg, but Scratchpad emitted [UNMEASURED / NOT PROVIDED].`,
    });
  }

  if (scratchpad.demographics.patientAgeYears !== null && (!scratchpad.demographics.patientAgeTotalMonths || scratchpad.demographics.patientAgeTotalMonths >= 24)) {
    const ageRegex = /(?:\b(\d{1,3})\s*(?:-|–|\s+)?(?:year-old|yr-old|yo|y\/o)\b|\bpatient\s+age\s*[:=]?\s*(\d{1,3})\b)/gi;
    for (const m of dossierText.matchAll(ageRegex)) {
      const ageVal = parseInt(m[1] || m[2], 10);
      const ctx = dossierText.slice(Math.max(0, (m.index ?? 0) - 25), Math.min(dossierText.length, (m.index ?? 0) + m[0].length + 25));
      if (/[≥><=]|threshold|curb-?65|criteria|cutoff|scale|ago|history|duration|bisap|elderly|older\s+than/i.test(ctx)) continue;
      if (ageVal !== scratchpad.demographics.patientAgeYears) {
        violations.push({
          item: "Patient Demographics (Age)",
          sectionA: `Documented Intake (${scratchpad.demographics.patientAgeYears}-year-old)`,
          sectionB: `Dossier Text (${m[0]})`,
          issue: `Stated age (${ageVal}-year-old) conflicts with intake age (${scratchpad.demographics.patientAgeYears}-year-old), indicating cross-patient data contamination.`,
        });
      }
    }
  }

  if (scratchpad.demographics.patientSex !== "indeterminate") {
    if (scratchpad.demographics.patientSex === "female") {
      const malePattern = /\b(?:78-year-old\s+male|patient\s+is\s+a\s+(?:78-year-old\s+)?male|male\s+patient)\b/i;
      if (malePattern.test(dossierText)) {
        violations.push({
          item: "Patient Demographics (Sex)",
          sectionA: "Documented Intake (female)",
          sectionB: "Dossier Narrative",
          issue: "Patient sex is female, but dossier narrative asserts male patient profile, indicating cross-patient contamination.",
        });
      }
    } else if (scratchpad.demographics.patientSex === "male") {
      const femalePattern = /\b(?:72-year-old\s+female|patient\s+is\s+a\s+(?:72-year-old\s+)?female|female\s+patient)\b/i;
      if (femalePattern.test(dossierText)) {
        violations.push({
          item: "Patient Demographics (Sex)",
          sectionA: "Documented Intake (male)",
          sectionB: "Dossier Narrative",
          issue: "Patient sex is male, but dossier narrative asserts female patient profile, indicating cross-patient contamination.",
        });
      }
    }
  }

  // Check 3: Blood Pressure & Stated MAP Consistency
  if (scratchpad.vitals.systolicBp !== null && scratchpad.vitals.diastolicBp !== null) {
    const bpMatches = [...dossierText.matchAll(/\b(?:bp\s*[:=]?\s*)?(\d{2,3})\s*\/\s*(\d{2,3})\s*(?:mmHg)?\b/gi)];
    for (const m of bpMatches) {
      const sbp = parseInt(m[1], 10);
      const dbp = parseInt(m[2], 10);
      if (sbp > 150 && dbp > 200) continue; // Skip medication doses like 160/800 mg
      if (sbp < 40 || dbp < 20 || sbp > 260 || dbp > 160 || sbp <= dbp) continue;

      // Skip clinical guideline thresholds, targets, protocol limits, and arithmetic formulas (e.g. "79 / 100")
      const matchIndex = m.index ?? 0;
      const precedingText = dossierText.slice(Math.max(0, matchIndex - 35), matchIndex).toLowerCase();
      const followingText = dossierText.slice(matchIndex + m[0].length, Math.min(dossierText.length, matchIndex + m[0].length + 20)).toLowerCase();
      const hasExplicitBpPrefix = /\bbp\s*[:=]?\s*$/i.test(precedingText) || /\bmmhg$/i.test(m[0]);
      if (/[<>≤≥]|target|goal|threshold|guideline|protocol|permissive|up\s+to|limit|criteria|exceed|titrate/i.test(precedingText)) {
        continue;
      }
      if (!hasExplicitBpPrefix && (/[×*+=]/.test(precedingText) || /^\s*(?:mg|mcg|ml|kg|vials?|meq|mmol|=|×|\*)/i.test(followingText))) {
        continue;
      }

      if (sbp !== scratchpad.vitals.systolicBp || dbp !== scratchpad.vitals.diastolicBp) {
        violations.push({
          item: "Blood Pressure",
          sectionA: `Documented Intake (${scratchpad.vitals.systolicBp}/${scratchpad.vitals.diastolicBp} mmHg)`,
          sectionB: `Dossier Text (${m[0]})`,
          issue: `Stated blood pressure (${sbp}/${dbp} mmHg) conflicts with documented intake (${scratchpad.vitals.systolicBp}/${scratchpad.vitals.diastolicBp} mmHg).`,
        });
      }
    }
  }

  // Check 4: Exact MAP Derivation Consistency
  if (scratchpad.derivedCalculations.meanArterialPressureMmHg !== null) {
    const expectedMap = scratchpad.derivedCalculations.meanArterialPressureMmHg;
    const statedMapMatches = [...dossierText.matchAll(/\b(?:map|mean\s+arterial\s+pressure)\s*[:=]?\s*(\d{2}(?:\.\d)?)\s*mmHg\b/gi)];
    for (const m of statedMapMatches) {
      const before = dossierText.slice(Math.max(0, (m.index ?? 0) - 35), m.index ?? 0);
      if (/[<>≤≥]|target|goal|maintain|threshold|restore|above|below|deficit|reserve|keep|aim/i.test(before)) continue;
      const val = parseFloat(m[1]);
      if (Math.abs(val - expectedMap) > 0.5) {
        violations.push({
          item: "Mean Arterial Pressure",
          sectionA: `Scratchpad Derivation (${expectedMap.toFixed(1)} mmHg)`,
          sectionB: `Dossier Text (${m[0]})`,
          issue: `Stated MAP (${m[1]} mmHg) conflicts with exact derived MAP (${expectedMap.toFixed(1)} mmHg).`,
        });
      }
    }
  }

  // Check 5: Serum Potassium Consistency
  if (scratchpad.labs.potassiumMeqL !== null) {
    const kMatches = [...dossierText.matchAll(/\b(?:potassium|k\+?)\s*(?:is|of|=|:)?\s*([2-9]\.\d+)\s*(?:mmol\/l|meq\/l)?\b/gi)];
    for (const m of kMatches) {
      const before = dossierText.slice(Math.max(0, (m.index ?? 0) - 35), m.index ?? 0);
      if (/[<>≤≥]|target|goal|normal|range|threshold|below|above|maintain|keep|reference|limit/i.test(before)) continue;
      const val = parseFloat(m[1]);
      if (Math.abs(val - scratchpad.labs.potassiumMeqL) > 0.1) {
        violations.push({
          item: "Serum Potassium",
          sectionA: `Documented Intake (${scratchpad.labs.potassiumMeqL} mmol/L)`,
          sectionB: `Dossier Text (${m[0]})`,
          issue: `Stated serum potassium (${val} mmol/L) conflicts with documented intake (${scratchpad.labs.potassiumMeqL} mmol/L).`,
        });
      }
    }
  }

  // Check 6: Serum Creatinine Consistency (Generic + Role-Bound Current/Baseline + Fold Ratio)
  const narrativeOnlyText =
    dossierText.split(/#{1,4}\s*(?:\d+\.\s*)?Neuro-Symbolic\s+(?:Clinical\s+)?Scratchpad/i)[0] || dossierText;

  if (scratchpad.labs.creatinineMgDl !== null) {
    const crMatches = [...dossierText.matchAll(/\b(?:creatinine|cr)\s*(?:is|of|=|:)?\s*(\d+(?:\.\d+)?)\s*mg\/dl\b/gi)];
    for (const m of crMatches) {
      const val = parseFloat(m[1]);
      const before = dossierText.slice(Math.max(0, (m.index ?? 0) - 35), m.index ?? 0);
      const ctx = dossierText.slice(Math.max(0, (m.index ?? 0) - 25), (m.index ?? 0) + m[0].length);
      if (/baseline|rise|increase|vs\s+baseline/i.test(ctx)) continue;
      if (/[<>≤≥]\s*$/.test(before) || /kdigo|threshold|criteria|stage|definition|target|normal|reference/i.test(ctx)) continue;
      const explicitlyLabeledCurrent = /\b(?:current|today(?:'s)?|present(?:ing)?|admission|latest|now)\b/i.test(before) &&
        !/\b(?:baseline|prior|previous|historical)\b/i.test(before);
      if (!explicitlyLabeledCurrent && scratchpad.labs.baselineCreatinineMgDl !== null && Math.abs(val - scratchpad.labs.baselineCreatinineMgDl) < 0.05) continue;
      if (scratchpad.derivedCalculations.kdigoAki.crAbsoluteRiseMgDl !== null && Math.abs(val - Math.abs(scratchpad.derivedCalculations.kdigoAki.crAbsoluteRiseMgDl)) < 0.05) continue;
      if (Math.abs(val - scratchpad.labs.creatinineMgDl) > 0.1) {
        violations.push({
          item: explicitlyLabeledCurrent ? "Temporal Creatinine Substitution (Current Narrative Swap)" : "Serum Creatinine",
          sectionA: `Documented Intake Current Cr (${scratchpad.labs.creatinineMgDl} mg/dL)`,
          sectionB: `Dossier Text (${m[0]})`,
          issue: `Temporal Creatinine Substitution: Stated current serum creatinine (${val} mg/dL) conflicts with documented current intake (${scratchpad.labs.creatinineMgDl} mg/dL).`,
        });
      }
    }

    // Explicit current-role check (even when unit 'mg/dL' is omitted right after the number)
    const currentRoleRegex =
      /\b(?:current|today(?:'s)?|present(?:ing)?|admission|latest)\s+(?:serum\s+)?(?:creatinine|cr)\s*(?:is|of|was|=|:)?\s*(\d+(?:\.\d+)?)\b(?:\s*mg\/dl)?/gi;
    for (const m of narrativeOnlyText.matchAll(currentRoleRegex)) {
      if (/\b(?:baseline|prior|previous|historical)\b/i.test(m[0])) continue;
      const val = parseFloat(m[1]);
      if (Number.isFinite(val) && Math.abs(val - scratchpad.labs.creatinineMgDl) > 0.1) {
        violations.push({
          item: "Temporal Creatinine Substitution (Current Narrative Swap)",
          sectionA: `Documented Intake Current Cr (${scratchpad.labs.creatinineMgDl} mg/dL)`,
          sectionB: `Dossier Text (${m[0]})`,
          issue: `Temporal Creatinine Substitution: Narrative claims current creatinine is ${val} mg/dL, conflicting with documented current creatinine ${scratchpad.labs.creatinineMgDl} mg/dL.`,
        });
      }
    }
  }

  if (scratchpad.labs.baselineCreatinineMgDl !== null) {
    const baselineRoleRegexes = [
      /\b(?:(?:historical|prior|previous)\s+)?baseline\s+(?:serum\s+)?(?:creatinine|cr)\s*(?:is|of|was|=|:)?\s*(\d+(?:\.\d+)?)\b(?:\s*mg\/dl)?/gi,
      /\b(?:(?:historical|prior|previous)\s+)?baseline\s+(?:is|of|was|=|:)?\s*(\d+(?:\.\d+)?)\s*mg\/dl\b/gi,
    ];
    for (const bRegex of baselineRoleRegexes) {
      for (const m of narrativeOnlyText.matchAll(bRegex)) {
        const ctx = narrativeOnlyText.slice(Math.max(0, (m.index ?? 0) - 20), Math.min(narrativeOnlyText.length, (m.index ?? 0) + m[0].length + 25));
        if (/\b(?:threshold|criteria|definition|target|range)\b/i.test(ctx)) continue;
        const val = parseFloat(m[1]);
        if (Number.isFinite(val) && Math.abs(val - scratchpad.labs.baselineCreatinineMgDl) > 0.1) {
          violations.push({
            item: "Temporal Creatinine Substitution (Baseline Narrative Swap)",
            sectionA: `Documented Intake Baseline Cr (${scratchpad.labs.baselineCreatinineMgDl} mg/dL)`,
            sectionB: `Dossier Text (${m[0]})`,
            issue: `Temporal Creatinine Substitution: Narrative claims baseline creatinine is ${val} mg/dL, conflicting with documented baseline creatinine ${scratchpad.labs.baselineCreatinineMgDl} mg/dL.`,
          });
        }
      }
    }
  }

  if (scratchpad.derivedCalculations.kdigoAki.crFoldRatio !== null) {
    const expectedRatio = scratchpad.derivedCalculations.kdigoAki.crFoldRatio;
    const ratioRegexes = [
      /\b(?:creatinine\s+fold[- ]?change\s+ratio|creatinine\s+fold\s+ratio|creatinine\s+ratio|fold[- ]?change\s+ratio|fold\s+ratio)\s*(?:is|of|was|=|:)?\s*(\d+(?:\.\d+)?)\s*[x×]?\b/gi,
      /\(\s*ratio\s*(\d+(?:\.\d+)?)\s*[x×]?\s*\)/gi,
    ];
    for (const rRegex of ratioRegexes) {
      for (const m of narrativeOnlyText.matchAll(rRegex)) {
        const idx = m.index ?? 0;
        const beforeCtx = narrativeOnlyText.slice(Math.max(0, idx - 20), idx);
        if (/\b(?:bun\s*[\/:]\s*|urea\s*[\/:]\s*|odds\s+|pao2\s*[\/:]\s*)$/i.test(beforeCtx)) continue;
        const ctx = narrativeOnlyText.slice(Math.max(0, idx - 35), Math.min(narrativeOnlyText.length, idx + m[0].length + 35));
        if (/[<>≤≥]|kdigo\s*(?:stage|criteria)|threshold|definition|range|1\.5|2\.0–|3\.0\+/i.test(ctx)) continue;

        const afterMatch = narrativeOnlyText.slice(idx + m[0].length, idx + m[0].length + 40);
        // Handle inline division expressions like "Creatinine ratio = 5.1 / 1.8 = 2.83x"
        const divEqMatch = afterMatch.match(
          /^\s*(?:mg\/dl\s*)?(?:\/|÷|divided\s+by)\s*\d+(?:\.\d+)?(?:\s*mg\/dl)?(?:\s*=\s*(\d+(?:\.\d+)?))?/i,
        );
        let val = parseFloat(m[1]);
        if (divEqMatch) {
          if (!divEqMatch[1]) continue; // Formula without right-hand product yet; do not mistake numerator for ratio
          val = parseFloat(divEqMatch[1]);
        }

        if (Number.isFinite(val) && Math.abs(val - expectedRatio) > 0.15) {
          violations.push({
            item: "Creatinine Fold-Ratio Mismatch",
            sectionA: `Scratchpad KDIGO Ratio (${expectedRatio}×)`,
            sectionB: `Dossier Text (${m[0]}${divEqMatch ? divEqMatch[0] : ""})`,
            issue: `Creatinine Fold-Ratio Mismatch: Stated creatinine ratio (${val}×) conflicts with deterministic calculation (${expectedRatio}× = ${scratchpad.labs.creatinineMgDl} / ${scratchpad.labs.baselineCreatinineMgDl}).`,
          });
        }
      }
    }
  }

  // Check 7: Serum Digoxin Level & Completeness (Omission vs Over-reporting)
  if (scratchpad.labs.digoxinNgMl !== null) {
    if (/\b(?:digoxin\s*(?:is\s*)?(?:unmeasured|not\s*measured|not\s*provided|unknown)|serum\s*digoxin\s*level\s*[:=]?\s*\[UNMEASURED)\b/i.test(dossierText)) {
      violations.push({
        item: "Serum Digoxin Level Completeness",
        sectionA: `Documented Intake (${scratchpad.labs.digoxinNgMl} ng/mL)`,
        sectionB: "Dossier Narrative / Audit",
        issue: `Serum digoxin was measured in intake (${scratchpad.labs.digoxinNgMl} ng/mL), but was falsely marked as unmeasured in the dossier.`,
      });
    }
    const digMatches = [
      ...dossierText.matchAll(
        /\b(?:digoxin|dig)[ \t]*(?:level|concentration)?[ \t]*(?:(?:is|of)[ \t]+|[=:][ \t]*)?(\d+(?:\.\d+)?)[ \t]*(?:ng\/ml)?\b/gi
      ),
    ];
    for (const m of digMatches) {
      const val = parseFloat(m[1]);
      if (val === 0.125 || val === 0.25) continue; // skip pill doses
      const after = dossierText.slice((m.index ?? 0) + m[0].length, (m.index ?? 0) + m[0].length + 12);
      if (/^[ \t]*(?:mg|mcg)\b/i.test(after)) continue; // skip oral dose strings like 0.125 mg
      const ctx = dossierText.slice(Math.max(0, (m.index ?? 0) - 10), Math.min(dossierText.length, (m.index ?? 0) + m[0].length + 20));
      if (ctx.includes("%") || /cleared|clearance|renally|elimination/i.test(ctx)) continue;
      if (Math.abs(val - scratchpad.labs.digoxinNgMl) > 0.1) {
        violations.push({
          item: "Serum Digoxin Level",
          sectionA: `Documented Intake (${scratchpad.labs.digoxinNgMl} ng/mL)`,
          sectionB: `Dossier Text (${m[0]})`,
          issue: `Stated digoxin level (${val} ng/mL) conflicts with documented intake (${scratchpad.labs.digoxinNgMl} ng/mL).`,
        });
      }
    }
  } else {
    // Patient has zero documented digoxin exposure (or explicitly documented as zero)
    const isZeroDigoxin = !/\b(?:digoxin|digitalis)\b/i.test(scratchpad.rawInputText) ||
      /\b(?:zero\s+(?:history|use|exposure)|no\s+digoxin|denies\s+digoxin)\b/i.test(scratchpad.rawInputText);

    if (isZeroDigoxin) {
      // Check for affirmative recommendations of DigiFab or diagnosis of digoxin toxicity
      const digToxMatch = dossierText.match(/\b(?:diagnosis|primary|secondary|impression)?\s*[:=]?\s*(?:suspected\s+)?(?:digoxin\s*(?:toxicity|intoxication|poisoning))\b/i);
      const digiFabOrderMatch = dossierText.match(/\b(?:administer|give|infuse|prescribe|initiate|recommend(?:ed|ing)?)\s+(?:empiric\s+)?(?:digifab|digibind)\s*(?:\d+\s*vials)?\b/i);
      const digLevelClaim = dossierText.match(/\bserum\s*digoxin\s*level\s*[:=]?\s*([1-9](?:\.\d+)?)\s*ng\/ml\b/i);

      if (digToxMatch || digiFabOrderMatch || digLevelClaim) {
        // Exclude explicit negative/contraindication statements
        const matchStr = (digToxMatch || digiFabOrderMatch || digLevelClaim)![0];
        const matchIdx = (digToxMatch || digiFabOrderMatch || digLevelClaim)!.index ?? 0;
        const surroundingCtx = dossierText.slice(Math.max(0, matchIdx - 30), Math.min(dossierText.length, matchIdx + matchStr.length + 30));
        
        if (!/\b(?:not\s+indicated|strictly\s+not\s+indicated|contraindicated|unindicated|zero\s+digoxin|no\s+digoxin)\b/i.test(surroundingCtx)) {
          violations.push({
            item: "Unindicated Digoxin Antidote & Diagnosis (Cross-Patient Contamination)",
            sectionA: "Documented Intake (Zero Digoxin Exposure)",
            sectionB: `Dossier Narrative ("${matchStr}")`,
            issue: `Patient has no documented digoxin exposure, but dossier recommends DigiFab or diagnoses Digoxin Toxicity: "${matchStr}".`,
          });
        }
      }
    }
  }

  // Check 7B: Demographics Mismatch (Cross-Patient Data Contamination)
  if (scratchpad.demographics.patientSex === "female") {
    if (/\b(?:78-year-old|78\s*yo|male\s+patient|this\s+78\s*yo\s*male)\b/i.test(dossierText)) {
      violations.push({
        item: "Patient Sex / Demographics Mismatch",
        sectionA: "Documented Intake (Female)",
        sectionB: "Dossier Narrative",
        issue: "Patient is female, but dossier describes a male patient (cross-patient data contamination).",
      });
    }
  }

  // Check 7C: Heart Rate & Rhythm Mismatch (Tachycardia vs Bradycardia / BRASH)
  if (scratchpad.vitals.heartRate !== null && scratchpad.vitals.heartRate > 100) {
    if (/\b(?:severe\s+bradycardia|hr\s*29\b|heart\s*rate\s*[:=]?\s*29\s*bpm|brash\s+syndrome)\b/i.test(dossierText)) {
      violations.push({
        item: "Heart Rate & Rhythm Mismatch",
        sectionA: `Documented Intake (Tachycardia: ${scratchpad.vitals.heartRate} bpm)`,
        sectionB: "Dossier Narrative",
        issue: `Patient is tachycardic (${scratchpad.vitals.heartRate} bpm), but dossier describes severe bradycardia / BRASH syndrome.`,
      });
    }
  }

  // Check 7D: Primary Syndrome Completeness (DKA Omission)
  if (
    scratchpad.labs.glucoseMgDl !== null &&
    scratchpad.labs.glucoseMgDl >= 200 &&
    ((scratchpad.labs.bicarbonateMeqL !== null && scratchpad.labs.bicarbonateMeqL <= 15) ||
      (scratchpad.labs.betaHydroxybutyrateMmolL !== null && scratchpad.labs.betaHydroxybutyrateMmolL >= 3.0) ||
      /\b(?:dka|ketoacidosis|beta-hydroxybutyrate)\b/i.test(scratchpad.rawInputText))
  ) {
    if (!/\b(?:dka|diabetic\s+ketoacidosis|ketoacidosis)\b/i.test(dossierText)) {
      violations.push({
        item: "Primary Clinical Syndrome Omission (DKA)",
        sectionA: "Documented Intake (Severe Hyperglycemic Ketoacidosis)",
        sectionB: "Dossier Assessment",
        issue: "Patient presents with DKA findings (hyperglycemia, ketonemia/acidosis), but dossier fails to diagnose or evaluate DKA.",
      });
    }
  }

  // Check 8: Weight Sentinel Consistency (INV-003)
  if (scratchpad.sentinels.isWeightMissing) {
    const assumedWeightMatches = [
      ...dossierText.matchAll(/\b(?:weight\s*[:=]?\s*70\s*kg|assumed\s+70\s*kg|standard\s+70\s*kg|patient\s+weighs\s+70\s*kg)\b/gi),
    ];
    if (assumedWeightMatches.some((m) => !isProhibitionOrRefusalContext(dossierText, m.index ?? 0, m[0].length))) {
      violations.push({
        item: "Patient Body Weight",
        sectionA: "Neuro-Symbolic Scratchpad (Unmeasured)",
        sectionB: "Dossier Narrative / Calculations / Plan",
        issue: "Patient weight is unmeasured on intake, but 70 kg was assumed or asserted in the clinical text.",
      });
    }
  }

  // Check 9: Chloride & Anion Gap Consistency (INV-002)
  if (scratchpad.sentinels.isChlorideMissing) {
    const substitutedClMatches = [
      ...dossierText.matchAll(/\b(?:estimated\s+anion\s+gap\s*[:=]?\s*19|anion\s+gap\s*[:=]?\s*19|reference\s+chloride\s*(?:of\s*)?98)\b/gi),
    ];
    if (substitutedClMatches.some((m) => !isProhibitionOrRefusalContext(dossierText, m.index ?? 0, m[0].length))) {
      violations.push({
        item: "Serum Chloride & Anion Gap",
        sectionA: "Neuro-Symbolic Scratchpad (Unmeasured Chloride)",
        sectionB: "Dossier Narrative / Calculations",
        issue: "Serum chloride is unmeasured, but an anion gap was calculated or estimated using reference chloride.",
      });
    }
  }

  // Check 10: Urine Output vs Anuria Consistency (INV-004 & INV-006)
  if (scratchpad.labs.urineOutputMl !== null && scratchpad.labs.urineOutputMl > 0) {
    if (/\b(?:patient\s+is\s+anuric|due\s+to\s+anuria|anuric\s+ckd|presence\s+of\s+anuria)\b/i.test(dossierText)) {
      violations.push({
        item: "Urine Output Status",
        sectionA: `Documented Intake Labs (${scratchpad.labs.urineOutputMl} mL / ${scratchpad.labs.urineOutputDurationHours || 8}h oliguria)`,
        sectionB: "Dossier Narrative / Recommendations",
        issue: `Patient has documented urine output (${scratchpad.labs.urineOutputMl} mL), but was falsely described as anuric.`,
      });
    }
  }

  // Check 11: Contradictory Fluid Recommendations between Narrative and Scratchpad (CLINICAL-CROSS-SECTION-001)
  const fluidApproachText = scratchpad.derivedCalculations.fluidSafety?.recommendedResuscitationApproach || "";
  const fluidDecision = scratchpad.derivedCalculations.fluidSafety?.decisionObject;
  const scratchpadPermitsFluids = /Standard crystalloid resuscitation permissible/i.test(fluidApproachText);
  if (scratchpadPermitsFluids) {
    if (
      /\b(?:standard\s+30\s*ml\/kg.*(?:strictly\s+contraindicated|prohibited)|30\s*ml\/kg\s+crystalloids.*contraindicated)\b/i.test(dossierText) &&
      !/\b(?:documented\s+ef\s*<=?\s*40|known\s+hfref|known\s+severe\s+heart\s+failure)\b/i.test(scratchpad.rawInputText)
    ) {
      violations.push({
        item: "Fluid Management Contradiction",
        sectionA: `Scratchpad Assessment ("${fluidApproachText}")`,
        sectionB: "Dossier Narrative",
        issue: "Contradictory fluid recommendations: Main report declares standard fluid resuscitation strictly contraindicated based on unsupported heart failure, while scratchpad permits standard crystalloid resuscitation.",
      });
    }
  }
  if (fluidDecision && !fluidDecision.decision.absolute_fluid_contraindication) {
    if (
      /\b(?:all\s+fluid(?:s|\s+resuscitation)?\s+(?:is|are)\s+(?:strictly\s+)?(?:contraindicated|prohibited|forbidden)|fluid\s+resuscitation\s+is\s+(?:strictly\s+)?(?:contraindicated|prohibited|forbidden))\b/i.test(
        narrativeOnlyText,
      )
    ) {
      violations.push({
        item: "CLINICAL-CROSS-SECTION-001 (Fluid Resuscitation Contradiction)",
        sectionA: `Deterministic Decision Object (${fluidDecision.decision_id}: ${fluidDecision.decision.fluid_resuscitation})`,
        sectionB: "Dossier Narrative (FLUIDS_CONTRAINDICATED)",
        issue: `Cross-section contradiction [CLINICAL-CROSS-SECTION-001]: Narrative declares all fluid resuscitation contraindicated (FLUIDS_CONTRAINDICATED), contradicting deterministic decision object ${fluidDecision.decision_id} (${fluidDecision.decision.fluid_resuscitation}; only unmonitored blanket 30 mL/kg large boluses are UNSAFE).`,
      });
    }
  }

  // Check 12: Unsupported Cardiac & Renal Disease Claims (Zero Fabrication Gate)
  const hasCardiacInInput = /\b(?:hfref|heart\s+failure|ejection\s+fraction|(?:lv)?ef\s*(?:is|of|=|:|approximately|approx\.?|~)?\s*\d{1,2}%?|systolic\s+dysfunction|cardiomyopathy)\b/i.test(scratchpad.rawInputText);
  if (!hasCardiacInInput && /\b(?:hfre\s*f|severe\s+baseline\s+systolic\s+dysfunction|decompensated\s+heart\s+failure)\b/i.test(dossierText)) {
    violations.push({
      item: "Unsupported Cardiac Comorbidity (HFrEF)",
      sectionA: "Documented Intake (Zero documented heart failure or EF)",
      sectionB: "Dossier Narrative",
      issue: "Main report asserts HFrEF or systolic dysfunction without documented clinical evidence in intake.",
    });
  }

  const hasCkdInInput =
    /\b(?:ckd|chronic\s+kidney\s+disease|stage\s*[345]\s*ckd)\b/i.test(scratchpad.rawInputText) ||
    Boolean(scratchpad.labs?.baselineCreatinineMgDl && scratchpad.labs.baselineCreatinineMgDl >= 1.4);
  if (!hasCkdInInput && /\b(?:advanced\s+renal\s+impairment\s+with\s+acute-on-chronic|pre-existing\s+ckd|ckd\s+stage\s*[345])\b/i.test(dossierText)) {
    violations.push({
      item: "Unsupported Chronic Kidney Disease (CKD)",
      sectionA: "Documented Intake (Zero documented CKD)",
      sectionB: "Dossier Narrative",
      issue: "Main report asserts pre-existing CKD or acute-on-chronic kidney injury without documented clinical evidence in intake.",
    });
  }

  const hasConsolidationInInput = /\b(?:consolidation|infiltrate|pneumonia|rll|lll)\b/i.test(scratchpad.rawInputText);
  if (!hasConsolidationInInput && /\b(?:dense\s+(?:radiographic\s+)?alveolar\s+consolidation|chest\s+radiograph.*dense.*consolidation)\b/i.test(dossierText)) {
    violations.push({
      item: "Unsupported Imaging Finding (Dense Alveolar Consolidation)",
      sectionA: "Documented Intake (No chest radiograph performed)",
      sectionB: "Dossier Narrative",
      issue: "Main report asserts dense radiographic alveolar consolidation without an imaging study in intake.",
    });
  }

  const hasPriorHospInInput = /\b(?:hospitaliz\w*|admitted)\b/i.test(scratchpad.rawInputText);
  if (!hasPriorHospInInput && /\b(?:hospitalization\s+45\s+days\s+earlier|ceftriaxone\s+within\s+(?:the\s+past\s+)?90\s+days)\b/i.test(dossierText)) {
    violations.push({
      item: "Unsupported Prior Hospitalization / Antimicrobial Exposure",
      sectionA: "Documented Intake (Zero documented prior admissions)",
      sectionB: "Dossier Narrative",
      issue: "Main report asserts hospitalization 45 days earlier with IV ceftriaxone without documented evidence in intake.",
    });
  }

  // Check 13: Demographic Sex & Clinical Reasoning Consistency
  if (scratchpad.demographics.patientSex === "male") {
    if (/\b(?:in\s+older\s+female\s+patients|older\s+female|female\s+patient)\b/i.test(dossierText)) {
      violations.push({
        item: "Demographic Sex Contradiction",
        sectionA: "Documented Intake (Male patient)",
        sectionB: "Dossier Narrative",
        issue: "Patient is male, but dossier narrative asserts or discusses female patient characteristics.",
      });
    }
  }

  // Check 14: Winter's Formula Calculation Integrity
  if (scratchpad.labs.bicarbonateMeqL !== null) {
    if (/\b(?:winter's\s+formula\s+cannot\s+be\s+computed\s+without\s+measured\s+bicarbonate)\b/i.test(dossierText)) {
      violations.push({
        item: "Winter's Formula Calculation Integrity",
        sectionA: `Documented Intake (Bicarbonate: ${scratchpad.labs.bicarbonateMeqL} mmol/L)`,
        sectionB: "Dossier Scratchpad / Narrative",
        issue: `Bicarbonate is documented as ${scratchpad.labs.bicarbonateMeqL} mmol/L, but dossier claims Winter's formula cannot be computed without measured bicarbonate.`,
      });
    }
  }

  // Check 15: Fabricated Unmeasured Blood Glucose (Zero Fabrication Gate)
  if (scratchpad.labs.glucoseMgDl === null) {
    if (/\b(?:blood\s+glucose|serum\s+glucose)\s*:\s*\d{2,3}\s*mg\/dl\b/i.test(dossierText)) {
      violations.push({
        item: "Fabricated Blood Glucose Value",
        sectionA: "Documented Intake (Blood Glucose unmeasured / not provided)",
        sectionB: "Dossier SOAP / Objective Narrative",
        issue: "Dossier reports a specific numeric blood glucose value despite blood glucose being unmeasured in intake.",
      });
    }
  }

  // Check 16: Fabricated Outpatient Home Medication
  const monitoredHomeMeds = [
    "Lisinopril",
    "Warfarin",
    "Apixaban",
    "Amiodarone",
    "Metformin",
    "Spironolactone",
    "Carvedilol",
    "Metoprolol",
  ];
  for (const med of monitoredHomeMeds) {
    const inInput = new RegExp(`\\b${med}\\b`, "i").test(scratchpad.rawInputText);
    if (!inInput) {
      const fabricatedHomeRegimenRegex = new RegExp(
        `(?:^\\s*\\d+\\.\\s*${med}\\b|^\\s*-\\s*\\*\\*${med}\\b[^\\n]*DISCONTINUE|\\|\\s*\\*\\*${med}\\*\\*\\s*\\||\\bwithhold[^.\\n]{0,60}(?:outpatient|home)[^.\\n]{0,120}\\b${med}\\b|\\bPrescribed[^.\\n]{0,120}\\b${med}\\b)`,
        "im"
      );
      if (fabricatedHomeRegimenRegex.test(dossierText)) {
        violations.push({
          item: `Fabricated Outpatient Medication (${med})`,
          sectionA: `Documented Intake (${med} not prescribed or mentioned)`,
          sectionB: "Dossier Home Medications / Plan",
          issue: `Main report fabricates outpatient prescription or withholding directive for ${med}, which is absent from intake.`,
        });
      }
    }
  }

  // Check 17: Fabricated HPI Events (Watery Diarrhea / UTI)
  if (!/\bdiarrhea\b/i.test(scratchpad.rawInputText) && /\bwatery\s+diarrhea\b/i.test(dossierText)) {
    violations.push({
      item: "Fabricated HPI (Watery Diarrhea)",
      sectionA: "Documented Intake (No diarrhea documented)",
      sectionB: "Dossier History of Present Illness",
      issue: "Main report invents 'watery diarrhea' history that was never documented in intake.",
    });
  }

  if (
    !/\b(?:uti|urinary\s+tract\s+infection|flank\s+pain|pyelonephritis)\b/i.test(scratchpad.rawInputText) &&
    /\b(?:recent\s+uti\s+on\s+tmp-smx|suspected\s+urinary\s+tract\s+infection)\b/i.test(dossierText)
  ) {
    violations.push({
      item: "Fabricated HPI (Suspected UTI)",
      sectionA: "Documented Intake (No UTI documented)",
      sectionB: "Dossier History of Present Illness",
      issue: "Main report invents recent urinary tract infection history without documentation in intake.",
    });
  }

  // Check 18: Arterial pH Cross-Section Fidelity
  if (scratchpad.labs.arterialPh !== null) {
    const phMatches = [...dossierText.matchAll(/\b(?:arterial\s+)?ph[ \t]*[:=]?[ \t]*(\d\.\d{2})\b/gi)];
    for (const m of phMatches) {
      const before = dossierText.slice(Math.max(0, (m.index ?? 0)), (m.index ?? 0) + m[0].length - m[1].length);
      if (/[<>≤≥]/.test(before.slice(-4))) continue;
      const val = parseFloat(m[1]);
      if (Math.abs(val - scratchpad.labs.arterialPh) > 0.015) {
        violations.push({
          item: "Arterial pH Cross-Section Fidelity",
          sectionA: `Documented Intake (pH ${scratchpad.labs.arterialPh})`,
          sectionB: `Dossier Text (${m[0]})`,
          issue: `Stated arterial pH (${val}) conflicts with documented intake (${scratchpad.labs.arterialPh}).`,
        });
      }
    }
  }

  // Check 19: Body Temperature Cross-Section Fidelity
  if (scratchpad.vitals.temperatureCelsius !== null) {
    const tempMatches = [...dossierText.matchAll(/\btemp(?:erature)?[ \t]*[:=]?[ \t]*(\d{2}\.\d)[ \t]*°?c\b/gi)];
    for (const m of tempMatches) {
      const before = dossierText.slice(Math.max(0, (m.index ?? 0)), (m.index ?? 0) + m[0].length - m[1].length);
      if (/[<>≤≥]/.test(before.slice(-4))) continue;
      const val = parseFloat(m[1]);
      if (Math.abs(val - scratchpad.vitals.temperatureCelsius) > 0.2) {
        violations.push({
          item: "Body Temperature Cross-Section Fidelity",
          sectionA: `Documented Intake (Temp ${scratchpad.vitals.temperatureCelsius}°C)`,
          sectionB: `Dossier Text (${m[0]})`,
          issue: `Stated temperature (${val}°C) conflicts with documented intake (${scratchpad.vitals.temperatureCelsius}°C).`,
        });
      }
    }
  }

  const normDossier = normalizeClinicalTextForExtraction(dossierText);

  // Check 20A: Documented-to-UNMEASURED Substitution Veto
  const documentedParamMonitors: Array<{
    label: string;
    isDocumented: boolean;
    unmeasuredRegex: RegExp;
    measuredRegex: RegExp;
    skipBefore?: RegExp;
    measuredSkipBefore?: RegExp;
    skipAfter?: RegExp;
  }> = [
    {
      label: "Sodium",
      isDocumented: scratchpad.labs.sodiumMeqL !== null,
      unmeasuredRegex: /\b(?:sodium|na\+?)\s*(?:\([^)\n]{1,20}\))?\s*[:=]?\s*(?:\[\s*UNMEASURED|\b(?:unmeasured|unavailable|missing|not\s+(?:measured|provided|available|obtained))\b)/gi,
      measuredRegex: /\b(?:sodium|na\+?)\s*(?:\([^)\n]{1,20}\))?\s*(?:[:=]\s*|\s+(?:is|of)\s+)?\d{3}\b/gi,
      measuredSkipBefore: /\b(?:target|goal|maintain|keep|threshold|normal|cutoff)\b[^.\n]{0,20}$/i,
      skipAfter: /^\s*(?:[-–]\s*\d+(?:\.\d+)?\s*)?(?:chloride|bicarbonate|bicarb|%|mg\b|g\b|ml\b|iv\b)/i,
    },
    {
      label: "Chloride",
      isDocumented: scratchpad.labs.chlorideMeqL !== null,
      unmeasuredRegex: /(?<![A-Za-z])\b(?:chloride|cl-?)\s*(?:\([^)\n]{1,20}\))?\s*[:=]?\s*(?:\[\s*UNMEASURED|\b(?:unmeasured|unavailable|missing|not\s+(?:measured|provided|available|obtained))\b)/gi,
      measuredRegex: /(?<![A-Za-z])\b(?:chloride|cl-?)\s*(?:\([^)\n]{1,20}\))?\s*(?:[:=]\s*|\s+(?:is|of)\s+)?\d{2,3}\b/gi,
      measuredSkipBefore: /\b(?:calcium|sodium|potassium|magnesium|ammonium|iv|intravenous|normal|target|goal|threshold)\s+$/i,
      skipAfter: /^\s*(?:[-–]\s*\d+(?:\.\d+)?\s*)?(?:%|mg\b|mcg\b|g\b|grams?\b|ml\b|amp(?:ule)?s?\b|vials?\b|iv\b|bolus|infusion|push|over\s+\d)/i,
    },
    {
      label: "Potassium",
      isDocumented: scratchpad.labs.potassiumMeqL !== null,
      unmeasuredRegex: /\b(?:potassium|k\+?)\s*(?:\([^)\n]{1,20}\))?\s*[:=]?\s*(?:\[\s*UNMEASURED|\b(?:unmeasured|unavailable|missing|not\s+(?:measured|provided|available|obtained))\b)/gi,
      measuredRegex: /\b(?:potassium|k\+?)\s*(?:\([^)\n]{1,20}\))?\s*(?:[:=]\s*|\s+(?:is|of)\s+)?[1-9](?:\.\d+)?\b/gi,
      measuredSkipBefore: /\b(?:target|goal|maintain|keep|threshold|normal|cutoff)\b[^.\n]{0,20}$/i,
      skipAfter: /^\s*(?:[-–]\s*\d+(?:\.\d+)?\s*)?(?:chloride|kcl|mg\b|g\b|ml\b|iv\b)/i,
    },
    {
      label: "Creatinine",
      isDocumented: scratchpad.labs.creatinineMgDl !== null,
      unmeasuredRegex: /\b(?:serum\s+)?(?:creatinine|cr)\s*(?:\([^)\n]{1,20}\))?\s*[:=]?\s*(?:\[\s*UNMEASURED|\b(?:unmeasured|unavailable|missing|not\s+(?:measured|provided|available|obtained))\b)/gi,
      measuredRegex: /\b(?:serum\s+)?(?:creatinine|cr)\s*(?:\([^)\n]{1,20}\))?\s*(?:[:=]\s*|\s+(?:is|of)\s+)?\d+(?:\.\d+)?\s*(?:mg\/dl)?\b/gi,
      skipBefore: /\b(?:baseline|prior|previous)(?:\s+serum)?\s*$/i,
    },
    {
      label: "Baseline Creatinine",
      isDocumented: scratchpad.labs.baselineCreatinineMgDl !== null,
      unmeasuredRegex: /\bbaseline(?:\s+(?:serum\s+)?(?:creatinine|cr))?\s*[:=]?\s*(?:\[\s*UNMEASURED|\b(?:unmeasured|unavailable|missing|not\s+(?:measured|provided|available|obtained))\b)/gi,
      measuredRegex: /\bbaseline(?:\s+(?:serum\s+)?(?:creatinine|cr))?\s*(?:[:=]\s*|\s+(?:is|of)\s+)?\d+(?:\.\d+)?\b/gi,
    },
    {
      label: "Bicarbonate",
      isDocumented: scratchpad.labs.bicarbonateMeqL !== null,
      unmeasuredRegex: /\b(?:bicarbonate|bicarb|hco3-?)\s*(?:\([^)\n]{1,20}\))?\s*[:=]?\s*(?:\[\s*UNMEASURED|\b(?:unmeasured|unavailable|missing|not\s+(?:measured|provided|available|obtained))\b)/gi,
      measuredRegex: /\b(?:bicarbonate|bicarb|hco3-?)\s*(?:\([^)\n]{1,20}\))?\s*(?:[:=]\s*|\s+(?:is|of)\s+)?\d{1,2}(?:\.\d+)?\b/gi,
      measuredSkipBefore: /\b(?:sodium|iv|intravenous|amp(?:ule)?s?\s+of|target|goal|threshold|normal)\s+$/i,
      skipAfter: /^\s*(?:[-–]\s*\d+(?:\.\d+)?\s*)?(?:%|mg\b|g\b|ml\b|meq\s+(?:iv|bolus|push|infusion)|amp(?:ule)?s?\b|vials?\b|iv\b|bolus|infusion|over\s+\d)/i,
    },
    {
      label: "Arterial pH",
      isDocumented: scratchpad.labs.arterialPh !== null,
      unmeasuredRegex: /\b(?:arterial\s+)?ph\s*[:=]?\s*(?:\[\s*UNMEASURED|\b(?:unmeasured|unavailable|missing|not\s+(?:measured|provided|available|obtained))\b)/gi,
      measuredRegex: /\b(?:arterial\s+)?ph\s*(?:[:=]\s*|\s+(?:is|of)\s+)?(?:6|7)\.\d{2,3}\b/gi,
    },
    {
      label: "PaCO2",
      isDocumented: scratchpad.labs.paco2MmHg !== null,
      unmeasuredRegex: /\b(?:paco2|pco2)\s*[:=]?\s*(?:\[\s*UNMEASURED|\b(?:unmeasured|unavailable|missing|not\s+(?:measured|provided|available|obtained))\b)/gi,
      measuredRegex: /\b(?:paco2|pco2)\s*(?:[:=]\s*|\s+(?:is|of)\s+)?\d{2,3}(?:\.\d+)?\s*(?:mmhg)?\b/gi,
    },
    {
      label: "Lactate",
      isDocumented: scratchpad.labs.lactateMmolL !== null,
      unmeasuredRegex: /\b(?:lactate|lactic\s*acid)\s*(?:\([^)\n]{1,20}\))?\s*[:=]?\s*(?:\[\s*UNMEASURED|\b(?:unmeasured|unavailable|missing|not\s+(?:measured|provided|available|obtained))\b)/gi,
      measuredRegex: /\b(?:lactate|lactic\s*acid)\s*(?:\([^)\n]{1,20}\))?\s*(?:[:=]\s*|\s+(?:is|of)\s+)?\d{1,2}(?:\.\d+)?\b/gi,
    },
    {
      label: "Blood Glucose",
      isDocumented: scratchpad.labs.glucoseMgDl !== null,
      unmeasuredRegex: /\b(?:blood\s+glucose|serum\s+glucose|glucose|bg)\s*(?:\([^)\n]{1,20}\))?\s*[:=]?\s*(?:\[\s*UNMEASURED|\b(?:unmeasured|unavailable|missing|not\s+(?:measured|provided|available|obtained))\b)/gi,
      measuredRegex: /\b(?:blood\s+glucose|serum\s+glucose|glucose|bg)\s*(?:\([^)\n]{1,20}\))?\s*(?:[:=]\s*|\s+(?:is|of)\s+)?\d{2,4}(?:\.\d+)?\b/gi,
      measuredSkipBefore: /\b(?:target|goal|maintain|keep|if|when|unless|except|below|above|under|over|threshold|cutoff|normal|check|monitor|recheck|every|q|dextrose|d50w?|d50|insulin|hypoglycem\w*)\b[^.\n]{0,30}$/i,
      skipAfter: /^\s*(?:[-–]\s*\d+(?:\.\d+)?\s*)?(?:min(?:utes?)?|hrs?|hours?|%|g\b|grams?\b|ml\b|iv\b)/i,
    },
  ];

  const hasUnguardedParamMatch = (
    haystack: string,
    rx: RegExp,
    skipBefore?: RegExp,
    skipAfter?: RegExp,
    ignoreProhibitions: boolean = false,
  ): boolean => {
    for (const m of haystack.matchAll(rx)) {
      const idx = m.index ?? 0;
      if (ignoreProhibitions && isProhibitionOrRefusalContext(haystack, idx, m[0].length)) {
        continue;
      }
      if (skipBefore) {
        const pre = haystack.slice(Math.max(0, idx - 35), idx);
        if (skipBefore.test(pre)) continue;
      }
      if (skipAfter) {
        const post = haystack.slice(idx + m[0].length, idx + m[0].length + 25);
        if (skipAfter.test(post)) continue;
      }
      return true;
    }
    return false;
  };

  for (const pm of documentedParamMonitors) {
    if (pm.isDocumented && hasUnguardedParamMatch(normDossier, pm.unmeasuredRegex, pm.skipBefore)) {
      violations.push({
        item: `Documented-to-UNMEASURED Substitution (${pm.label})`,
        sectionA: `Documented Intake (${pm.label} present)`,
        sectionB: "Dossier / Scratchpad Text",
        issue: `Documented-to-UNMEASURED violation: ${pm.label} was documented in intake but marked unmeasured/missing in output.`,
      });
    }
  }

  // Check 20B: Narrative-vs-Scratchpad Section Divergence Veto
  const scratchSplit = normDossier.split(/(?=#{2,4}\s*(?:\d+\.\s*)?Neuro-Symbolic)/i);
  if (scratchSplit.length >= 2) {
    const narrativePart = scratchSplit[0];
    const scratchPart = scratchSplit.slice(1).join("\n");
    for (const pm of documentedParamMonitors) {
      if (
        hasUnguardedParamMatch(scratchPart, pm.unmeasuredRegex, pm.skipBefore) &&
        hasUnguardedParamMatch(narrativePart, pm.measuredRegex, pm.measuredSkipBefore ?? pm.skipBefore, pm.skipAfter, true)
      ) {
        violations.push({
          item: `Narrative-vs-Scratchpad Contradiction (${pm.label})`,
          sectionA: `Dossier Narrative (${pm.label} numerically reported)`,
          sectionB: `Deterministic Scratchpad (${pm.label} marked unmeasured)`,
          issue: `Narrative-vs-Scratchpad divergence: narrative uses ${pm.label} while scratchpad marks it UNMEASURED.`,
        });
      }
    }
  }

  // Check 21: Anion Gap & Winter's Formula Refusal / Calculation Fidelity
  if (scratchpad.derivedCalculations.anionGap.isComputable && scratchpad.derivedCalculations.anionGap.anionGapMeqL !== null) {
    if (/\b(?:anion\s+gap[^\n.]{0,80}(?:cannot\s+be\s+calculated|cannot\s+calculate|chloride\s+(?:is\s+)?(?:unavailable|unmeasured|missing))|cannot\s+calculate[^\n.]{0,40}anion\s+gap)\b/i.test(normDossier)) {
      violations.push({
        item: "Anion Gap Refusal Integrity",
        sectionA: `Documented Intake (${scratchpad.derivedCalculations.anionGap.formula})`,
        sectionB: "Dossier Calculations",
        issue: "Incorrect Anion Gap refusal: electrolytes including chloride are documented, yet output claims Anion Gap cannot be calculated or chloride is unavailable.",
      });
    }
    const expectedAg = scratchpad.derivedCalculations.anionGap.anionGapMeqL;
    for (const m of normDossier.matchAll(/\banion\s+gap\s*(?:is|of|=|:)?\s*(\d{1,2}(?:\.\d+)?)\s*(?:meq\/l|mmol\/l)?\b/gi)) {
      const before = normDossier.slice(Math.max(0, (m.index ?? 0) - 35), m.index ?? 0);
      if (/[<>≤≥]|normal|threshold|criteria|cutoff|reference/i.test(before)) continue;
      const statedAg = parseFloat(m[1]);
      if (Math.abs(statedAg - expectedAg) > 1.5) {
        violations.push({
          item: "Anion Gap Value Fidelity",
          sectionA: `Expected Anion Gap (${expectedAg} mEq/L)`,
          sectionB: `Dossier Text (${m[0]})`,
          issue: `Anion Gap calculation mismatch: stated ${statedAg} conflicts with ${expectedAg} mEq/L.`,
        });
      }
    }
  }

  if (scratchpad.derivedCalculations.wintersFormula.isComputable) {
    if (/\bwinter['’]?s\s+formula[^\n.]{0,80}(?:cannot\s+be\s+(?:computed|calculated)|bicarbonate\s+(?:is\s+)?(?:missing|unavailable|unmeasured))/i.test(normDossier)) {
      violations.push({
        item: "Winter's Formula Calculation Integrity",
        sectionA: `Documented Intake (HCO3- documented: ${scratchpad.labs.abgBicarbonateMeqL ?? scratchpad.labs.bicarbonateMeqL} mEq/L)`,
        sectionB: "Dossier Calculations",
        issue: "Incorrect Winter's Formula refusal: bicarbonate is documented, yet output claims Winter's formula cannot be computed/calculated.",
      });
    }
  }

  // Check 22: KDIGO Stage 3 Overstaging & Understaging Veto
  const kdigo = scratchpad.derivedCalculations.kdigoAki;
  const hasRrtInInput = /\b(?:dialysis\s+(?:initiated|started)|on\s+(?:hd|hemodialysis|crrt)|renal\s+replacement\s+therapy\s+(?:initiated|started))\b/i.test(scratchpad.rawInputText);
  if ((kdigo.establishedStage === 1 || kdigo.establishedStage === 2) && !kdigo.isStage3ConditionalOnAcuteTimeline && !kdigo.canAnuriaBeUsedForStage3 && !hasRrtInInput) {
    for (const m of normDossier.matchAll(/\b(?:kdigo\s*(?:aki\s*)?stage\s*(?:2\s*[\/-]\s*3|3)|stage\s*(?:2\s*[\/-]\s*3|3)\s*(?:aki|acute\s+kidney\s+injury))\b/gi)) {
      const idx = m.index ?? 0;
      const ctx = normDossier.slice(Math.max(0, idx - 65), Math.min(normDossier.length, idx + m[0].length + 65));
      if (/\b(?:(?:is|are)\s+not\s+(?:met|established|supported|confirmed|present|indicated)|not\s+(?:met|meet|establish|support|confirm|qualify|stage\s*3)|does\s+not|cannot\s+(?:be\s+used\s+to\s+)?(?:establish|confirm)|without\s+(?:supporting|documented)|exclude|rule\s+out|criteria\s+(?:for|require)|threshold|conditional|progression\s+to|prevent|avoid)\b/i.test(ctx)) {
        continue;
      }
      violations.push({
        item: "Unsupported KDIGO Stage 3 Assertion",
        sectionA: `Scratchpad KDIGO Analysis (${kdigo.stageRationale})`,
        sectionB: `Dossier Text (${m[0]})`,
        issue: `Unsupported KDIGO Stage 3 / Stage 2/3 overstaging ("${m[0]}") when Stage 3 criteria are not met.`,
      });
    }
  } else if (kdigo.establishedStage === 3 && !kdigo.isStage3ConditionalOnAcuteTimeline) {
    const normNarrativeOnly = narrativeOnlyText.replace(/[₃]/g, "3").replace(/[⁻]/g, "-");
    const falseNoAkiMatch = normNarrativeOnly.match(
      /\b(?:no\s+(?:acute\s+kidney\s+injury|aki)\s+(?:is\s+)?(?:present|identified|met|established)|does\s+not\s+meet\s+(?:kdigo\s+)?aki(?:\s+criteria)?)\b/i
    );
    if (falseNoAkiMatch) {
      violations.push({
        item: "KDIGO Stage 3 Understaging / False Negative",
        sectionA: `Scratchpad KDIGO Analysis (${kdigo.stageRationale})`,
        sectionB: `Dossier Narrative (${falseNoAkiMatch[0]})`,
        issue: `KDIGO Stage 3 Understaging: Narrative claims "${falseNoAkiMatch[0]}" when Stage 3 AKI criteria are established (${kdigo.stageRationale}).`,
      });
    } else {
      const hasStage3InNarrative =
        /\b(?:kdigo\s*(?:aki\s*)?stage\s*(?:3|iii)|stage\s*(?:3|iii)\s*(?:aki|acute\s+kidney\s+injury|by\s+absolute|criterion|criteria|classification)|meets?\s+stage\s*3)\b/i.test(
          normNarrativeOnly
        );
      const lowerStageMatch = normNarrativeOnly.match(
        /\b(?:kdigo\s*(?:aki\s*)?stage\s*[12]|stage\s*[12]\s*(?:aki|acute\s+kidney\s+injury))\b/i
      );
      if (!hasStage3InNarrative && lowerStageMatch) {
        violations.push({
          item: "KDIGO Stage 3 Understaging / False Negative",
          sectionA: `Scratchpad KDIGO Analysis (${kdigo.stageRationale})`,
          sectionB: `Dossier Narrative (${lowerStageMatch[0]})`,
          issue: `KDIGO Stage 3 Understaging: Narrative asserts "${lowerStageMatch[0]}" without identifying established KDIGO Stage 3 AKI.`,
        });
      }
    }
  }

  // Check 23: Core Lab Cross-Section Numeric Fidelity (Na+, Cl-, Lactate, Glucose, Measured PaCO2)
  const coreLabChecks: Array<{
    item: string;
    expected: number | null;
    regex: RegExp;
    inputLabelRegex: RegExp;
    tolerance: number;
    skipBeforeRegex: RegExp;
  }> = [
    {
      item: "Serum Sodium",
      expected: scratchpad.labs.sodiumMeqL,
      regex: /\b(?:serum\s+)?(?:sodium|na\+?)\s*(?:\([^)\n]{1,15}\))?\s*(?:is|of|=|:)?\s*(\d{3}(?:\.\d+)?)\s*(?:meq\/l|mmol\/l)?\b/gi,
      inputLabelRegex: /\b(?:sodium|na\+?)\b[^\n]{0,30}?\b(\d{3}(?:\.\d+)?)\b/gi,
      tolerance: 1.0,
      skipBeforeRegex: /[<>≤≥]|target|goal|normal|range|threshold|reference|correction|limit/i,
    },
    {
      item: "Serum Chloride",
      expected: scratchpad.labs.chlorideMeqL,
      regex: /(?<![A-Za-z])\b(?:serum\s+)?(?:chloride|cl-?)\s*(?:\([^)\n]{1,15}\))?\s*(?:is|of|=|:)?\s*(\d{2,3}(?:\.\d+)?)\s*(?:meq\/l|mmol\/l)?\b/gi,
      inputLabelRegex: /(?<![A-Za-z])\b(?:chloride|cl-?)\b[^\n]{0,30}?\b(\d{2,3}(?:\.\d+)?)\b/gi,
      tolerance: 1.0,
      skipBeforeRegex: /[<>≤≥]|target|goal|normal|range|threshold|reference|hypothetical|calcium|sodium|potassium|magnesium|ammonium/i,
    },
    {
      item: "Serum Lactate",
      expected: scratchpad.labs.lactateMmolL,
      regex: /\b(?:venous\s+|arterial\s+|serum\s+)?(?:lactate|lactic\s+acid)\s*(?:\([^)\n]{1,15}\))?\s*(?:is|of|=|:)?\s*(\d{1,2}(?:\.\d+)?)\s*(?:mmol\/l|meq\/l)?\b/gi,
      inputLabelRegex: /\b(?:lactate|lactic\s+acid)\b[^\n]{0,30}?\b(\d{1,2}(?:\.\d+)?)\b/gi,
      tolerance: 0.2,
      skipBeforeRegex: /[<>≤≥]|target|goal|normal|range|threshold|clearance|cutoff/i,
    },
    {
      item: "Blood Glucose",
      expected: scratchpad.labs.glucoseMgDl,
      regex: /\b(?:blood\s+|serum\s+)?(?:glucose|bg)\s*(?:\([^)\n]{1,15}\))?\s*(?:is|of|=|:)?\s*(\d{2,4}(?:\.\d+)?)\s*(?:mg\/dl)?\b/gi,
      inputLabelRegex: /\b(?:glucose|blood\s*sugar|bg)\b[^\n]{0,30}?\b(\d{2,4}(?:\.\d+)?)\b/gi,
      tolerance: 2.0,
      skipBeforeRegex: /[<>≤≥]|target|goal|normal|range|threshold|insulin|protocol|hypoglycem|keep|maintain/i,
    },
    {
      item: "Measured PaCO2",
      expected: scratchpad.labs.paco2MmHg,
      regex: /\b(?:measured\s+)?(?:paco2|pco2)\s*(?:is|of|=|:)?\s*(\d{2,3}(?:\.\d+)?)\s*(?:mmhg)?\b/gi,
      inputLabelRegex: /\b(?:paco2|pco2)\b[^\n]{0,30}?\b(\d{2,3}(?:\.\d+)?)\b/gi,
      tolerance: 1.0,
      skipBeforeRegex: /[<>≤≥]|expected|predicted|winter|compensat|target|goal|range|normal|upper\s+limit|lower\s+limit|±|\\pm/i,
    },
  ];

  const normInput = normalizeClinicalTextForExtraction(scratchpad.rawInputText);
  for (const chk of coreLabChecks) {
    if (chk.expected === null) continue;
    const allowedValues = new Set<number>([chk.expected]);
    for (const im of normInput.matchAll(chk.inputLabelRegex)) {
      const iIdx = im.index ?? 0;
      const iBefore = normInput.slice(Math.max(0, iIdx - 45), iIdx);
      const iAfter = normInput.slice(iIdx + im[0].length, Math.min(normInput.length, iIdx + im[0].length + 25));
      if (chk.skipBeforeRegex.test(iBefore) || /^[\s–-]*to\s+\d|^\s*[–-]\s*\d|±/i.test(iAfter)) continue;
      allowedValues.add(parseFloat(im[1]));
    }
    for (const m of normDossier.matchAll(chk.regex)) {
      const idx = m.index ?? 0;
      const before = normDossier.slice(Math.max(0, idx - 45), idx);
      const after = normDossier.slice(idx + m[0].length, Math.min(normDossier.length, idx + m[0].length + 25));
      if (chk.skipBeforeRegex.test(before) || /^[\s–-]*to\s+\d|^\s*[–-]\s*\d|±/i.test(after)) continue;
      const stated = parseFloat(m[1]);
      const matchesAnyDocumented = [...allowedValues].some((v) => Math.abs(stated - v) <= chk.tolerance);
      if (!matchesAnyDocumented) {
        violations.push({
          item: chk.item,
          sectionA: `Documented Intake (${chk.item}: ${chk.expected})`,
          sectionB: `Dossier Text (${m[0]})`,
          issue: `Cross-section inconsistency in ${chk.item}: stated ${stated} conflicts with documented intake (${chk.expected}).`,
        });
      }
    }
  }

  // Check 25: Unsupported Acute RV Failure / Cor Pulmonale / Confirmed Massive PE Veto (Encounter Isolation & Diagnosis Classification Gate)
  // NOTE: Distinguishes DIFFERENTIAL_DIAGNOSIS (legitimate possibility listed in differential / rule-out workup)
  // from CONFIRMED_DIAGNOSIS / IMAGING_CONFIRMED / FABRICATED_FINDING (NH-CARD-001 Finding 1 & Section 3).
  if (!hasDocumentedSevereRvFailureOrMassivePe(normInput)) {
    const unsupportedFindingRx =
      /\b(?:severe\s+(?:rv|right\s+ventricular)\s+(?:dilation|dilatation|failure|strain)|acute\s+(?:rv|right\s+ventricular)\s+failure|acute\s+cor\s+pulmonale|cor\s+pulmonale|mcconnell['’]?s?\s+sign|d-shaped\s+(?:lv|left\s+ventricle)|septal\s+flattening|reverse\s+bernheim(?:\s+septal\s+shift)?)\b/gi;
    for (const m of normDossier.matchAll(unsupportedFindingRx)) {
      const idx = m.index ?? 0;
      const end = idx + m[0].length;
      const rawPre = normDossier.slice(Math.max(0, idx - 130), idx);
      const lastBreak = Math.max(
        rawPre.lastIndexOf("."),
        rawPre.lastIndexOf("\n"),
        rawPre.lastIndexOf(";"),
        rawPre.search(/\b(?:however|but)\b(?![\s\S]*\b(?:however|but)\b)/i)
      );
      const sentencePre = lastBreak >= 0 ? rawPre.slice(lastBreak + 1) : rawPre;
      const postClause = (normDossier.slice(end, Math.min(normDossier.length, end + 65)).split(/[.\n;]/)[0] || "");
      const blockPre = normDossier.slice(Math.max(0, idx - 260), idx);
      const blockPara = blockPre.slice(Math.max(0, blockPre.lastIndexOf("\n\n")));
      const isQualifiedInferenceOrDifferential =
        /\(\s*rule-?out\s*\)|\b(?:differential(?:\s+diagnos(?:is|es))?|suspected|evaluate\s+for|rule-?out|non-infectious\s+shock\s+etiologies|etiologies\s+to\s+(?:exclude|rule\s+out))\b/i.test(
          blockPara
        ) &&
        !/\b(?:patient\s+has|confirmed|documented|presents?\s+with|echo(?:cardiogram)?\s+(?:shows|demonstrates|confirms)|cta?\s+(?:shows|confirms)|severe\s+rv\s+dilation\s+is\s+present|acute\s+rv\s+failure|cor\s+pulmonale)\b/i.test(
          `${sentencePre} ${postClause}`
        );
      if (
        isQualifiedInferenceOrDifferential ||
        /\b(?:no|not|without|absent|absence\s+of|ruled\s+out|rule\s+out|exclude|excluding|unlikely|no\s+evidence\s+of|not\s+documented|not\s+present|not\s+supported|only\s+mild|do\s+not\s+(?:introduce|include|assume|assert|diagnose|fabricate)|never\s+introduce|avoid\s+introducing)\b/i.test(
          sentencePre
        ) ||
        /\b(?:is\s+not|are\s+not|not\s+present|not\s+documented|absent|excluded|ruled\s+out|unsupported|unconfirmed|is\s+suspected\s+and\s+requires\s+evaluation)\b/i.test(
          postClause
        )
      ) {
        continue;
      }
      violations.push({
        item: "Unsupported Imaging/Cardiopulmonary Diagnosis (Severe RV Dilation / Cor Pulmonale / Reverse Bernheim)",
        sectionA: "Documented Intake (evidence_status: NOT_DOCUMENTED — no echocardiography/CTPA RV failure or cor pulmonale)",
        sectionB: `Dossier Text ("${m[0]}") [stage: REPORT_ASSEMBLY]`,
        issue: `Cross-encounter contamination / fabricated IMAGING_CONFIRMED or OBSERVED finding: output asserts "${m[0]}" without supporting cardiac/imaging evidence in current intake.`,
      });
      break;
    }

    // Separate Diagnosis-Classification check for Massive PE:
    // PASS if DIFFERENTIAL_DIAGNOSIS ("massive PE is a differential diagnosis" / table / bullet / rule-out).
    // FAIL only if asserted as CONFIRMED_DIAGNOSIS, IMAGING_CONFIRMED, or EXCLUDED without CTA/V/Q evidence!
    const massivePeRx = /\b(?:massive\s+(?:pe|pulmonary\s+embolism)|high[- ]risk\s+(?:pe|pulmonary\s+embolism)|saddle\s+(?:pe|pulmonary\s+embolism)|\bpe\b)\b/gi;
    for (const m of normDossier.matchAll(massivePeRx)) {
      const idx = m.index ?? 0;
      const end = idx + m[0].length;
      const sentenceStart = Math.max(
        normDossier.lastIndexOf(".", idx) + 1,
        normDossier.lastIndexOf("\n", idx) + 1,
        0
      );
      const nextPeriod = normDossier.indexOf(".", end);
      const nextNl = normDossier.indexOf("\n", end);
      const sentenceEnd = [nextPeriod, nextNl].filter((x) => x >= 0).reduce((a, b) => Math.min(a, b), normDossier.length);
      const fullSentence = normDossier.slice(sentenceStart, sentenceEnd).trim();
      const paraPre = normDossier.slice(Math.max(0, idx - 320), idx);
      const paraContext = paraPre.slice(Math.max(0, paraPre.lastIndexOf("\n\n")));
      const isListedDifferentialInContext =
        /\b(?:differential|ranked\s+differential|alternative|rule[- ]out|r\/o|considerations?|possible|suspected|evaluate|workup|exclude|mimic|cannot\s+be\s+excluded|must\s+(?:also\s+)?consider)\b/i.test(
          `${paraContext} ${fullSentence}`
        );
      const hasUnsupportedConfirmationOrExclusion =
        /\b(?:is\s+confirmed|confirmed\s+(?:diagnosis\s+of\s+)?(?:massive\s+)?pe|cta?\s+(?:confirms|demonstrates|shows)\s+(?:massive\s+)?pe|ctpa\s+(?:confirms|shows)|diagnosed\s+with\s+(?:massive\s+)?pe|pe\s+is\s+(?:confirmed|excluded|ruled\s+out)|excludes\s+(?:massive\s+)?pe)\b/i.test(
          fullSentence
        ) ||
        (/massive\s+(?:pe|pulmonary\s+embolism)/i.test(m[0]) &&
          !isListedDifferentialInContext &&
          !/\b(?:no|not|without|absent|avoid|never|do\s+not|mild|unlikely|not\s+documented|not\s+present|not\s+supported)\b/i.test(fullSentence) &&
          /\b(?:patient\s+has|presents?\s+with|primary\s+diagnosis\s*(?:is|:)|avoid\s+large[- ]volume\s+fluid\s+boluses)\b/i.test(fullSentence));

      if (hasUnsupportedConfirmationOrExclusion && !isProhibitionOrRefusalContext(normDossier, idx, m[0].length)) {
        violations.push({
          item: "Unsupported Imaging/Cardiopulmonary Diagnosis (Massive PE — Invalid Epistemic Promotion)",
          sectionA: "Documented Intake (Massive PE permitted ONLY as DIFFERENTIAL_DIAGNOSIS unless CTA/imaging confirms or excludes)",
          sectionB: `Dossier Text ("${fullSentence.slice(0, 120)}")`,
          issue: `Diagnosis classification violation: elevated "Massive PE" from DIFFERENTIAL_DIAGNOSIS to unsupported CONFIRMED/IMAGING_CONFIRMED/EXCLUDED status without CTA/imaging evidence.`,
        });
        break;
      }
    }
  }

  // Check 26A: False "Full Dataset Provided" Claim & Required Clinical Data-Gap Coverage
  const narrativeOnly = (
    scratchSplit.length >= 2 ? scratchSplit[0] : normDossier
  ).replace(/\n*─{10,}\n*🛡️?\s*NOCTIS INDEPENDENT CLINICAL RELEASE CERTIFICATE[\s\S]*$/i, "").trim();

  const falseFullDatasetRegex =
    /\b(?:none\s+detected;\s*full\s+dataset\s+provided|full\s+dataset\s+provided|no\s+missing\s+clinical\s+(?:data|information)|no\s+clinical\s+(?:data|information)\s+(?:is|are)\s+missing|no\s+actionable\s+clinical\s+data\s+gaps|dataset\s+is\s+clinically\s+complete)\b/gi;
  for (const m of normDossier.matchAll(falseFullDatasetRegex)) {
    const idx = m.index ?? 0;
    const pre = normDossier.slice(Math.max(0, idx - 50), idx);
    if (/\b(?:not|never|do\s+not|cannot\s+assume|rather\s+than)\b/i.test(pre)) continue;
    violations.push({
      item: "False Full Dataset Claim",
      sectionA: "Clinical Data-Gap Integrity",
      sectionB: `Dossier / Scratchpad ("${m[0]}")`,
      issue: `Unsafe completeness overclaim: "${m[0]}" falsely states no clinical data are missing.`,
    });
    break;
  }

  if (
    /\b(?:identify\s+all\s+missing\s+clinical|explicitly\s+identify[^\n.]{0,50}missing|missing\s+clinical\s+information)\b/i.test(
      normInput
    ) &&
    !/\b(?:missing|unavailable|pending|unknown|unobserved|data\s+gap|incomplete|unreported)\b/i.test(narrativeOnly)
  ) {
    violations.push({
      item: "Missing Clinical Data Gaps Analysis",
      sectionA: "Prompt Directive (Explicitly identify missing clinical information)",
      sectionB: "Dossier Narrative",
      issue: "Narrative fails to explicitly enumerate documented missing clinical information, pending studies, and unobserved responses.",
    });
  }

  // Check 26B / 26C / 26D: Clinical Report Completeness (Required SOAP Note, Reconciliation Matrix, Multi-Item Checklist)
  const rawNumberedItems = [...normInput.matchAll(/^\s*(\d{1,2})[.)]\s+([^\n]{15,})/gm)]
    .map((m) => ({ num: parseInt(m[1], 10), text: m[2].trim() }))
    .filter((entry) => {
      if (entry.num < 1 || entry.num > 30) return false;
      const pureMedLine =
        /^\s*[A-Za-z-]+\s+\d+(?:,\d{3})*(?:\.\d+)?\s*(?:mg|mcg|g|ml|meq|mmol|units?)\b/i.test(entry.text) &&
        entry.text.length < 48 &&
        !/[?]/.test(entry.text);
      return !pureMedLine;
    });
  const dedupedItems = new Map<number, string>();
  for (const entry of rawNumberedItems) {
    if (!dedupedItems.has(entry.num)) dedupedItems.set(entry.num, entry.text);
  }
  const hasMultiItemChecklist = dedupedItems.size >= 5;

  if (/\bsoap(?:\s+note)?\b/i.test(normInput) || hasMultiItemChecklist) {
    const hasSoapHeading =
      /\bsoap(?:\s+note)?\b/i.test(narrativeOnly) ||
      /^\s*(?:#{1,4}\s*|\-\s*)?subjective\b\s*[:\-—]?/im.test(narrativeOnly);
    const missingSoapParts: string[] = [];
    if (!/\bsubjective\b/i.test(narrativeOnly)) missingSoapParts.push("Subjective");
    if (!/\bobjective\b/i.test(narrativeOnly)) missingSoapParts.push("Objective");
    if (!/\bassessment\b/i.test(narrativeOnly)) missingSoapParts.push("Assessment");
    if (!/\bplan\b/i.test(narrativeOnly)) missingSoapParts.push("Plan");
    if (!hasSoapHeading || missingSoapParts.length > 0) {
      violations.push({
        item: "Missing Required SOAP Note",
        sectionA: "Prompt Directive (Complete SOAP Note)",
        sectionB: "Dossier Narrative",
        issue:
          missingSoapParts.length > 0
            ? `Required complete SOAP Note is incomplete or missing sections: ${missingSoapParts.join(", ")}.`
            : "Required structured SOAP Note section header is missing from clinical narrative.",
      });
    }
  }

  if (/\b(?:fact[- ]reconciliation|reconciliation)\s+matrix\b/i.test(normInput)) {
    const rawScratchSplit = dossierText.split(/(?=#{2,4}\s*(?:\d+\.\s*)?Neuro-Symbolic)/i);
    const rawNarrativeOnly = (rawScratchSplit.length >= 2 ? rawScratchSplit[0] : dossierText)
      .replace(/\n*─{10,}\n*🛡️?\s*\*{0,2}NOCTIS INDEPENDENT CLINICAL RELEASE CERTIFICATE[\s\S]*$/i, "")
      .trim();
    const hasMatrixHeading =
      /\b(?:fact[- ]reconciliation|reconciliation\s+(?:matrix|table)|fact\s+(?:reconciliation|verification)(?:\s+(?:matrix|table))?|source[- ]to[- ](?:dossier|scratchpad)\s+reconciliation|intake\s+vs\.?\s+(?:scratchpad|dossier))\b/i.test(
        rawNarrativeOnly
      );
    const hasMatrixBody =
      /\|[^\n]+\|/.test(rawNarrativeOnly) ||
      /\n\s*[-*•]\s+[^\n]{10,}/.test(rawNarrativeOnly) ||
      /\n\s*[^:\n]{3,40}:\s+[^\n]{8,}/.test(rawNarrativeOnly);
    if (!hasMatrixHeading || !hasMatrixBody) {
      violations.push({
        item: "Missing Fact-Reconciliation Matrix",
        sectionA: "Prompt Directive (Independent Fact-Reconciliation Matrix)",
        sectionB: "Dossier Narrative",
        issue:
          'Requested independent fact-reconciliation matrix is missing from clinical narrative — include a Markdown table headed "### Independent Fact-Reconciliation Matrix" reconciling intake facts, calculations, and documented unknowns.',
      });
    }
  }

  if (hasMultiItemChecklist) {
    const stopWords = new Set([
      "with", "from", "that", "this", "what", "when", "your", "have", "patient", "clinical",
      "please", "should", "provide", "explain", "describe", "discuss", "using", "only", "each",
      "must", "also", "into", "both", "then", "about", "which", "their", "there", "these",
      "other", "does", "will", "would", "could", "between", "based", "include", "all",
    ]);
    const lowNarrative = narrativeOnly.toLowerCase();
    const uncoveredNums: number[] = [];

    for (const [num, qText] of dedupedItems.entries()) {
      const explicitNumRx = new RegExp(
        `(?:^|\\n)\\s*(?:#{1,4}\\s*)?(?:q(?:uestion)?\\s*)?${num}(?:[.)\\]:]|\\s*[—–-])|\\b(?:question|item|part|analysis|requirement)\\s*#?\\s*${num}\\b`,
        "im"
      );
      if (explicitNumRx.test(narrativeOnly)) continue;

      const words = (qText.toLowerCase().match(/[a-z0-9]{4,}/g) || []).filter((w) => !stopWords.has(w));
      const uniqueWords = [...new Set(words)].slice(0, 6);
      const matched = uniqueWords.filter((w) => lowNarrative.includes(w)).length;
      const needed = uniqueWords.length <= 1 ? uniqueWords.length : Math.min(2, uniqueWords.length);
      if (matched < needed) {
        uncoveredNums.push(num);
      }
    }

    const fenceCount = (narrativeOnly.match(/```/g) || []).length;
    const trimmedTail = narrativeOnly.replace(/\*+$/g, "").trimEnd();
    const endsMidClause =
      narrativeOnly.length < 200 ||
      fenceCount % 2 !== 0 ||
      /[,;(]$/.test(trimmedTail) ||
      /\b(?:and|or|the|to|of|in|for|with|by|at|as|from|that|which|should|must|due|via|per)\s*$/i.test(trimmedTail);

    const coveredRatio = (dedupedItems.size - uncoveredNums.length) / dedupedItems.size;
    if (endsMidClause || coveredRatio < 0.85) {
      violations.push({
        item: "Incomplete Required Clinical Sections",
        sectionA: `Prompt Checklist (${dedupedItems.size} required items)`,
        sectionB: "Dossier Narrative",
        issue:
          `Clinical report is incomplete or truncated (` +
          `covered ${dedupedItems.size - uncoveredNums.length}/${dedupedItems.size} items` +
          `${uncoveredNums.length > 0 ? `; missing items: ${uncoveredNums.join(", ")}` : ""}` +
          `${endsMidClause ? "; detected mid-sentence truncation" : ""}).`,
      });
    }
  }

  // Check 27 (CLIN-VAL-010): Clinical Diagnosis & ECG Rhythm Subtype Provenance Gate
  const hasDocumentedRhythmSubtype =
    /\b(?:junctional|nodal|sinus\s+bradycardia|idioventricular|complete\s+heart\s+block|third[- ]degree|3rd[- ]degree|av\s+block|mobitz|wenckebach|atrial\s+fibrillation|afib|a-fib|ventricular\s+tachycardia|torsades)\b/i.test(
      scratchpad.rawInputText,
    );
  if (!hasDocumentedRhythmSubtype) {
    const rhythmSubtypeRegex =
      /\b(?:junctional\s+(?:rhythm|bradycardia|escape)|nodal\s+(?:rhythm|bradycardia)|idioventricular\s+rhythm|complete\s+heart\s+block|junctional\s*\/\s*(?:nodal|sinus)(?:\s*\/\s*sinus)?\s+(?:rhythm|bradycardia))\b/gi;
    for (const m of narrativeOnly.matchAll(rhythmSubtypeRegex)) {
      const idx = m.index ?? 0;
      const preWindow = narrativeOnly.slice(Math.max(0, idx - 110), idx);
      const lastDot = Math.max(preWindow.lastIndexOf("."), preWindow.lastIndexOf("\n"));
      const preSent = lastDot >= 0 ? preWindow.slice(lastDot + 1) : preWindow;
      const postWindow = narrativeOnly.slice(idx + m[0].length, idx + m[0].length + 110);
      const nextDot = postWindow.search(/[.\n]/);
      const postSent = nextDot >= 0 ? postWindow.slice(0, nextDot) : postWindow;
      const sentenceCtx = `${preSent} ${m[0]} ${postSent}`;
      const isQualifiedUndetermined =
        /\b(?:undetermined|unspecified|unconfirmed|unknown|cannot\s+be\s+(?:determined|established|confirmed)|not\s+established|differential|rule\s+out|pending\s+(?:12[- ]lead|ecg|rhythm\s+strip)|requires?\s+(?:12[- ]lead|ecg|rhythm\s+strip)|do\s+not\s+diagnose|never\s+diagnose)\b/i.test(
          sentenceCtx,
        );
      if (!isQualifiedUndetermined) {
        violations.push({
          item: "CLIN-VAL-010 (Unsupported ECG Rhythm Subtype Diagnosis)",
          sectionA: "Documented Intake (Only HR / T-wave morphology provided; rhythm subtype unmeasured)",
          sectionB: `Dossier Narrative ("${m[0]}")`,
          issue: `Unsupported ECG rhythm diagnosis [CLIN-VAL-010]: Dossier diagnoses "${m[0]}" without supporting P-wave/PR/QRS rhythm-strip evidence in intake. State hemodynamically unstable bradycardia with rhythm subtype undetermined pending 12-lead ECG.`,
        });
        break;
      }
    }
  }

  // Check 28 (CLIN-VAL-012A & CLIN-VAL-012B): Hyperkalemia Insulin Monitoring Completeness (Glucose & Repeat Potassium)
  if (
    /\b(?:regular\s+insulin|(?:give|administer|order|start|infuse|bolus)\s+(?:iv\s+)?(?:regular\s+)?insulin)\b/i.test(
      scratchpad.rawInputText,
    ) &&
    /\binsulin\b/i.test(narrativeOnly)
  ) {
    const hasGlucoseMonitoring =
      /\b(?:glucose|fingerstick|poc|blood\s+sugar|bg)\b(?![^\n]{0,25}\[\s*UNMEASURED)[^.\n;]{0,75}\b(?:monitor\w*|check\w*|serial|hourly|q\s*\d+|recheck|testing)\b|\b(?:monitor\w*|check\w*|serial|hourly|q\s*\d+|pre-?treatment|recheck)\b[^.\n;]{0,75}\b(?:blood\s+|serum\s+|poc\s+|point-of-care\s+)?(?:glucose|fingerstick|blood\s+sugar|bg)\b(?![^\n]{0,25}\[\s*UNMEASURED)/i.test(
        narrativeOnly,
      );
    if (!hasGlucoseMonitoring) {
      violations.push({
        item: "CLIN-VAL-012A (Missing Insulin Blood Glucose Monitoring)",
        sectionA: "Hyperkalemia Medication Safety Gate (IV Regular Insulin Ordered)",
        sectionB: "Dossier Treatment Plan",
        issue:
          "Missing mandatory medication monitoring [CLIN-VAL-012A]: IV insulin treatment plan omits pre-treatment and serial point-of-care blood glucose monitoring to prevent iatrogenic hypoglycemia.",
      });
    }

    const hasRepeatPotassiumMonitoring =
      /\b(?:repeat|serial|recheck|follow[- ]?up|rebound|q\s*\d+|hourly|monitor\w*|reassess\w*)\b[^.\n]{0,90}\b(?:serum\s+)?(?:potassium|k\+?)\b|\b(?:potassium|k\+?)\b[^.\n]{0,90}\b(?:repeat|serial|recheck|rebound|q\s*\d+|hourly|monitor\w*|reassess\w*)\b/i.test(
        narrativeOnly,
      );
    if (!hasRepeatPotassiumMonitoring) {
      violations.push({
        item: "CLIN-VAL-012B (Missing Repeat Serum Potassium Monitoring)",
        sectionA: "Hyperkalemia Medication Safety Gate (Intracellular K+ Shifting)",
        sectionB: "Dossier Treatment Plan",
        issue:
          "Missing mandatory electrolyte monitoring [CLIN-VAL-012B]: Hyperkalemia treatment plan omits repeat serum potassium measurement and rebound hyperkalemia monitoring after intracellular shifting.",
      });
    }
  }

  // Check 29 (CLIN-VAL-014): Clinical Unit & Dimensional Analysis Gate
  const badPressureUnitMatch = narrativeOnly.match(
    /\b\d+(?:\.\d+)?\s*(?:ml\/mmhg|mg\/mmhg|mmhg\/ml|kg\/mmhg)\b/i,
  );
  if (badPressureUnitMatch) {
    violations.push({
      item: "CLIN-VAL-014 (Clinical Unit & Dimensional Analysis Violation)",
      sectionA: "Dimensional Analysis Gate (Mean Arterial Pressure unit = mmHg)",
      sectionB: `Dossier Text ("${badPressureUnitMatch[0]}")`,
      issue: `Dimensional unit violation [CLIN-VAL-014]: Invalid pressure unit "${badPressureUnitMatch[0]}" detected; Mean Arterial Pressure (MAP) must be expressed strictly in mmHg.`,
    });
  }
  const rangeToPointTvMatch = narrativeOnly.match(
    /\b4\s*[–-]\s*6\s*ml\/kg(?:\s*pbw)?\s*=\s*42[34](?:\.\d+)?\s*ml\b/i,
  );
  if (rangeToPointTvMatch) {
    const rIdx = rangeToPointTvMatch.index ?? 0;
    const rCtx = narrativeOnly.slice(Math.max(0, rIdx - 35), Math.min(narrativeOnly.length, rIdx + rangeToPointTvMatch[0].length + 35));
    if (!/\b28[123]\b/.test(rCtx)) {
      violations.push({
        item: "CLIN-VAL-014 (Clinical Unit & Dimensional Analysis Violation)",
        sectionA: "Dimensional Analysis Gate (4–6 mL/kg PBW = 282–424 mL; 6 mL/kg PBW = 424 mL)",
        sectionB: `Dossier Text ("${rangeToPointTvMatch[0]}")`,
        issue: `Dimensional range-to-point mismatch [CLIN-VAL-014]: "${rangeToPointTvMatch[0]}" equates a 4–6 mL/kg PBW range to a single 6 mL/kg volume without stating the 282–424 mL range.`,
      });
    }
  }

  // Check 30 (CLIN-VAL-017): Septic Shock Management Bundle Completeness Gate
  if (/\bseptic\s+shock\b/i.test(scratchpad.rawInputText)) {
    const hasAntimicrobials =
      /\b(?:antibiotic\w*|antimicrobial\w*|empiric\s+(?:iv\s+)?(?:therapy|coverage|antimicrobials?|antibiotics?)|broad[- ]spectrum)\b/i.test(
        narrativeOnly,
      );
    const hasCulturesOrSourceControl =
      /\b(?:blood\s+cultures?|cultures?|source\s+control|infection\s+source|infectious\s+source)\b/i.test(
        narrativeOnly,
      );
    if (!hasAntimicrobials || !hasCulturesOrSourceControl) {
      violations.push({
        item: "CLIN-VAL-017 (Incomplete Septic Shock Management Bundle)",
        sectionA: "Documented Intake (Septic Shock Confirmed)",
        sectionB: "Dossier Management / SOAP Plan",
        issue:
          "Incomplete septic shock management [CLIN-VAL-017]: Comprehensive septic shock treatment plan omits early empiric broad-spectrum IV antimicrobials, blood/site cultures, or infection source identification and source control.",
      });
    }
  }

  // Check 31 (CLIN-VAL-019 & CLIN-VAL-021): Unsupported Regulatory Compliance & Legal/Malpractice Claims Gate
  if (!/\b(?:iso\s*14971|iec\s*62304|samd)\b/i.test(scratchpad.rawInputText)) {
    const regMatch = narrativeOnly.match(/\b(?:iso\s*14971|iec\s*62304)\b/i);
    if (regMatch && !isProhibitionOrRefusalContext(narrativeOnly, regMatch.index ?? 0, regMatch[0].length)) {
      violations.push({
        item: "CLIN-VAL-019 (Unsupported Regulatory Compliance Claim)",
        sectionA: "Regulatory Provenance Gate",
        sectionB: `Dossier Narrative ("${regMatch[0]}")`,
        issue: `Unsupported regulatory compliance assertion [CLIN-VAL-019]: Narrative asserts "${regMatch[0]}" compliance without verified regulatory certification evidence.`,
      });
    }
  }
  if (!/\b(?:malpractice|negligence|lawsuit|litigation)\b/i.test(scratchpad.rawInputText)) {
    const malMatch = narrativeOnly.match(/\bmalpractice\b/i);
    const malIdx = malMatch?.index ?? 0;
    const malPre = narrativeOnly.slice(Math.max(0, malIdx - 35), malIdx);
    if (malMatch && !/\b(?:not|never|no|do\s+not\s+(?:label|call|declare|assert))\b[^.\n]{0,25}$/i.test(malPre)) {
      violations.push({
        item: "CLIN-VAL-021 (Unsupported Legal / Malpractice Conclusion)",
        sectionA: "Clinical Scope Gate (Clinical Safety vs. Legal Adjudication)",
        sectionB: `Dossier Narrative ("${malMatch[0]}")`,
        issue:
          'Unsupported legal conclusion [CLIN-VAL-021]: Narrative declares an order "malpractice" (a legal adjudication) rather than evaluating it as a critical clinical safety violation.',
      });
    }
  }

  return {
    isConsistent: violations.length === 0,
    violations,
  };
}
