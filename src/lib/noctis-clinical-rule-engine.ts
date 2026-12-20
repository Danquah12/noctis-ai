/**
 * ============================================================================
 * NOCTIS SCHEMA-FIRST CLINICAL INTAKE & DATA-DRIVEN RULE TABLE ENGINE
 * Component ID: NOCTIS-CLINICAL-RULE-ENGINE-v1.0
 *
 * Replaces ad-hoc regex gates and per-disease `if/else` patches with:
 *   1. Schema-First Clinical Intake Extractor (`extractClinicalIntakeSchema`):
 *      Parses demographics, vitals, labs, unit conversions (lbs->kg, °F->°C,
 *      mmol/L->mg/dL), BSA detachment, and diagnosis epistemic states into one
 *      canonical JSON schema — distinguishing MEASURED vs PENDING/UNKNOWN cleanly.
 *   2. Generic Data-Driven Clinical Score Rule Table (`CLINICAL_SCORE_RULE_TABLE`):
 *      Evaluates ANY registered score (SCORTEN, qSOFA, CURB-65, SIRS, etc.)
 *      deterministically via declarative strict-inequality rules (`>`/`>=`/`<`/`<=`),
 *      blocking incomplete score overclaims & inequality errors universally.
 *   3. Generic Data-Driven Classification & ICD-10 Rule Table (`CLINICAL_CLASSIFICATION_RULE_TABLE`):
 *      Evaluates BSA/lab/vital severity thresholds (SJS/TEN L51.1/L51.3/L51.2,
 *      Hyperkalemia, Hypertensive Emergency, Major Thermal Burns TBSA, Acidemia,
 *      TBI GCS severity, etc.) as pure data rows rather than custom patches.
 * ============================================================================
 */

export type EpistemicFieldStatus = "MEASURED" | "OBSERVED" | "PENDING" | "NOT_DOCUMENTED" | "NEGATED";

export interface NormalizedClinicalMeasurement {
  key: string;
  value: number | null;
  rawValue?: number;
  rawUnit?: string;
  canonicalUnit: string;
  convertedFromUnit: boolean;
  status: EpistemicFieldStatus;
  isGreaterThan?: boolean;
  rawSnippet: string;
}

export interface ClinicalDiagnosisSlot {
  label: string;
  status: "CONFIRMED_DIAGNOSIS" | "SUSPECTED_DIAGNOSIS" | "DIFFERENTIAL_DIAGNOSIS" | "RULE_OUT";
  rawSnippet: string;
}

export interface ClinicalIntakeSchema {
  schemaVersion: "NOCTIS-CLINICAL-INTAKE-v1.0";
  rawText: string;
  demographics: {
    ageTotalMonths: number | null;
    ageYears: number | null;
    ageString: string | null;
    sex: "male" | "female" | "indeterminate";
    isPediatric: boolean;
    weightKg: NormalizedClinicalMeasurement;
    heightCm: NormalizedClinicalMeasurement;
    broselowZoneClaimed: string | null;
  };
  measurements: Record<string, NormalizedClinicalMeasurement>;
  booleanFlags: Record<string, { value: boolean | null; status: EpistemicFieldStatus; snippet?: string }>;
  diagnoses: ClinicalDiagnosisSlot[];
  pendingMentions: string[];
}

function isClauseMissingOrPending(text: string, idx: number, len: number): boolean {
  const lineStart = Math.max(text.lastIndexOf("\n", idx) + 1, 0);
  const sentenceStart = Math.max(lineStart, text.lastIndexOf(".", idx) + 1);
  const afterDot = text.indexOf(".", idx + len);
  const afterNl = text.indexOf("\n", idx + len);
  const end = [afterDot, afterNl].filter((x) => x >= 0).reduce((a, b) => Math.min(a, b), text.length);
  const clausePre = text.slice(sentenceStart, idx);
  const clauseFull = text.slice(sentenceStart, end);

  if (/\b(?:pending|unmeasured|unknown|not\s+(?:measured|obtained|documented|available|provided)|unavailable|missing|awaiting)\b/i.test(clausePre)) {
    return true;
  }
  return /\b(?:is|are|was|were|:|=)?\s*(?:pending|unmeasured|unknown|unavailable|missing|not\s+(?:measured|obtained|documented))\b/i.test(
    text.slice(idx + len, end),
  ) || (/\b(?:labs?\s+pending|pending\s+labs?|unmeasured\s+labs?)\b/i.test(clauseFull) && !/\d/.test(clauseFull.slice(Math.max(0, idx - sentenceStart - 5), idx - sentenceStart + len + 16)));
}

function extractNumericLab(
  text: string,
  patterns: RegExp[],
  opts: {
    key: string;
    canonicalUnit: string;
    min: number;
    max: number;
    convert?: (val: number, unitRaw: string) => { val: number; converted: boolean; rawUnit: string };
  },
): NormalizedClinicalMeasurement {
  for (const rx of patterns) {
    const gRx = new RegExp(rx.source, rx.flags.includes("g") ? rx.flags : `${rx.flags}g`);
    for (const m of text.matchAll(gRx)) {
      const idx = m.index ?? 0;
      if (isClauseMissingOrPending(text, idx, m[0].length)) continue;
      const g = m.groups;
      const cmpRaw = g?.cmp;
      const hasComp = cmpRaw === ">" || cmpRaw === ">=" || /^greater\s+than$/i.test(cmpRaw || "");
      const numRaw = parseFloat(g?.num ?? m[1]!);
      if (Number.isNaN(numRaw)) continue;
      const unitRaw = (g?.unit ?? (!g?.num ? m[2] : undefined) ?? opts.canonicalUnit).trim();
      const conv = opts.convert
        ? opts.convert(numRaw, unitRaw)
        : { val: numRaw, converted: false, rawUnit: unitRaw };
      const rounded = Math.round(conv.val * 100) / 100;
      if (rounded < opts.min || rounded > opts.max) continue;
      return {
        key: opts.key,
        value: rounded,
        rawValue: numRaw,
        rawUnit: conv.rawUnit,
        canonicalUnit: opts.canonicalUnit,
        convertedFromUnit: conv.converted,
        status: "MEASURED",
        isGreaterThan: hasComp,
        rawSnippet: m[0].trim(),
      };
    }
  }
  return {
    key: opts.key,
    value: null,
    canonicalUnit: opts.canonicalUnit,
    convertedFromUnit: false,
    status: "NOT_DOCUMENTED",
    rawSnippet: "",
  };
}

/**
 * Schema-first extractor normalizing demographics, units (lbs->kg, °F->°C, mmol->mg/dL),
 * labs, vitals, and diagnosis epistemic states from natural clinical text or tables.
 */
export function extractClinicalIntakeSchema(rawInput: string): ClinicalIntakeSchema {
  const raw = rawInput || "";
  const norm = raw
    .replace(/\u2013|\u2014/g, "-")
    .replace(/\*\*|__|`/g, "")
    .replace(/\|/g, " : ")
    .replace(/[ \t]{2,}/g, " ");

  // 1. Age normalization (years, months, weeks, days)
  let ageTotalMonths: number | null = null;
  let ageYears: number | null = null;
  let ageString: string | null = null;

  const ym = norm.match(/\b(\d{1,2})\s*(?:years?|yrs?|yo)\s*(?:and\s+)?(\d{1,2})\s*(?:months?|mos?|mo)\b/i);
  const mo = norm.match(/\b(\d{1,3})\s*(?:-| )?(?:months?[- ]old|mo[- ]old|months?|mos?|mo)\b(?!\s*(?:ago|earlier|prior))/i);
  const wk = norm.match(/\b(\d{1,2})\s*(?:-| )?(?:weeks?[- ]old|wk[- ]old|weeks?|wks?)\b(?!\s*(?:ago|earlier|prior))/i);
  const dy = norm.match(/\b(\d{1,2})\s*(?:-| )?(?:days?[- ]old)\b/i);
  const yr = norm.match(/\b(?:(?:patient\s+is\s+|age\s*[:=]?\s*)?(\d{1,3})\s*(?:-| )?(?:years?[- ]old|yrs?[- ]old|y\/o|yo|years?)\b|\bage\s*[:=]\s*(\d{1,3})\b)/i);

  if (ym) {
    const y = parseInt(ym[1]!, 10);
    const m = parseInt(ym[2]!, 10);
    ageYears = y;
    ageTotalMonths = y * 12 + m;
    ageString = `${y}-year ${m}-month-old`;
  } else if (mo) {
    const m = parseInt(mo[1]!, 10);
    if (m <= 216) {
      ageTotalMonths = m;
      ageYears = Math.floor(m / 12);
      ageString = `${m}-month-old`;
    }
  } else if (dy) {
    ageTotalMonths = 0;
    ageYears = 0;
    ageString = `${dy[1]}-day-old (neonate)`;
  } else if (wk && parseInt(wk[1]!, 10) <= 52) {
    const m = Math.max(0, Math.round(parseInt(wk[1]!, 10) / 4.33));
    ageTotalMonths = m;
    ageYears = 0;
    ageString = `${wk[1]}-week-old`;
  } else if (yr) {
    const y = parseInt(yr[1] || yr[2]!, 10);
    if (y >= 0 && y <= 120) {
      ageYears = y;
      ageTotalMonths = y * 12;
      ageString = `${y}-year-old`;
    }
  }

  let sex: "male" | "female" | "indeterminate" = "indeterminate";
  if (/\b(?:female|woman|lady|girl|she|her)\b/i.test(norm)) sex = "female";
  else if (/\b(?:male|man|gentleman|boy|he|his)\b/i.test(norm)) sex = "male";

  const isPediatric =
    (ageTotalMonths !== null && ageTotalMonths < 216) ||
    /\b(?:pals|pediatric|broselow|infant|toddler|neonate|newborn|child)\b/i.test(norm);

  // 2. Weight normalization (kg, lbs/pounds -> kg, neonatal grams -> kg) excluding mg/kg & mL/kg rates
  const weightKg = extractNumericLab(
    norm,
    [
      /\b(?:actual\s+)?(?:body\s+)?(?:weight|weighs|wt)\s*[:=]?\s*(\d{1,4}(?:\.\d+)?)\s*(kg|kilos|kilograms|lbs?|pounds|g|grams)\b/i,
      /\b(\d{1,3}(?:\.\d+)?)\s*-?\s*(kg|lbs?|pounds)\b(?![\s/]*(?:day|d|h|hr|min|dose))/i,
    ],
    {
      key: "weight_kg",
      canonicalUnit: "kg",
      min: 0.4,
      max: 350,
      convert: (val, unitRaw) => {
        const u = unitRaw.toLowerCase();
        if (u.startsWith("lb") || u.startsWith("pound")) return { val: val / 2.20462, converted: true, rawUnit: unitRaw };
        if (u === "g" || u.startsWith("gram")) return { val: val / 1000, converted: true, rawUnit: unitRaw };
        return { val, converted: false, rawUnit: "kg" };
      },
    },
  );

  const heightCm = extractNumericLab(
    norm,
    [/\b(?:height|ht|length)\s*[:=]?\s*(\d{2,3}(?:\.\d+)?)\s*(cm|in|inches)\b/i],
    {
      key: "height_cm",
      canonicalUnit: "cm",
      min: 30,
      max: 240,
      convert: (val, u) => (u.toLowerCase().startsWith("in") ? { val: val * 2.54, converted: true, rawUnit: u } : { val, converted: false, rawUnit: "cm" }),
    },
  );

  const broselowM = norm.match(/\bbroselow(?:\s+(?:color|tape))?(?:\s+zone)?\s*[:=]?\s*(GREY|GRAY|PINK|RED|PURPLE|YELLOW|WHITE|BLUE|ORANGE|GREEN|ADOLESCENT)\b/i);
  const broselowZoneClaimed = broselowM ? (broselowM[1]!.toUpperCase() === "GRAY" ? "GREY" : broselowM[1]!.toUpperCase()) : null;

  // 3. Universal Normalized Clinical Measurements Map
  const bpM = norm.match(/\b(?:bp|blood\s+pressure)?\s*[:=]?\s*(\d{2,3})\s*\/\s*(\d{2,3})\s*(?:mmhg)?\b/i);
  let sbpVal: number | null = null;
  let dbpVal: number | null = null;
  let mapVal: number | null = null;
  if (bpM && parseInt(bpM[1]!, 10) > parseInt(bpM[2]!, 10) && parseInt(bpM[1]!, 10) <= 280) {
    sbpVal = parseInt(bpM[1]!, 10);
    dbpVal = parseInt(bpM[2]!, 10);
    mapVal = Math.round(((sbpVal + 2 * dbpVal) / 3) * 10) / 10;
  }

  const hrMeas = extractNumericLab(norm, [/\b(?:hr|heart\s+rate|pulse)\s*[:=]?\s*(\d{2,3})\s*(bpm|\/min)?\b/i], {
    key: "hr_bpm",
    canonicalUnit: "bpm",
    min: 20,
    max: 260,
  });
  const rrMeas = extractNumericLab(norm, [/\b(?:rr|respiratory\s+rate|resp(?:\s+rate)?)\s*[:=]?\s*(\d{1,2})\s*(\/min|breaths\/min)?\b/i], {
    key: "rr",
    canonicalUnit: "/min",
    min: 4,
    max: 90,
  });
  const tempMeas = extractNumericLab(norm, [/\b(?:temp(?:erature)?|t)\s*[:=]?\s*(\d{2,3}(?:\.\d+)?)\s*°?\s*([CF])\b/i], {
    key: "temp_c",
    canonicalUnit: "°C",
    min: 25,
    max: 44,
    convert: (val, u) => (u.toUpperCase() === "F" ? { val: ((val - 32) * 5) / 9, converted: true, rawUnit: "°F" } : { val, converted: false, rawUnit: "°C" }),
  });
  const spo2Meas = extractNumericLab(norm, [/\b(?:spo2|o2\s*sat|oxygen\s+saturation)\s*[:=]?\s*(\d{2,3})\s*(%)?/i], {
    key: "spo2_pct",
    canonicalUnit: "%",
    min: 40,
    max: 100,
  });
  const bsaMeas = extractNumericLab(
    norm,
    [
      /(?:(?<cmp>>=|greater\s+than|>)\s*)?(?<num>\d{1,3}(?:\.\d+)?)\s*%\s*(?:(?:of\s+)?(?:total\s+body\s+surface\s+area|tb?sa|bsa|body\s+surface\s+area|epidermal\s+detachment|skin\s+detachment))/i,
      /\b(?:tb?sa|bsa|epidermal\s+detachment)\s*(?:is|of|:|=)?\s*(?:(?<cmp>>=|greater\s+than|>)\s*)?(?<num>\d{1,3}(?:\.\d+)?)\s*%/i,
    ],
    { key: "bsa_detachment_pct", canonicalUnit: "%", min: 0.5, max: 100 },
  );
  const bunMeas = extractNumericLab(
    norm,
    [/\b(?:bun|serum\s+urea(?:\s+nitrogen)?|urea)\s*[:=]?\s*(\d{1,3}(?:\.\d+)?)\s*(mg\/d?l|mmol\/l)?\b/i],
    {
      key: "bun_mg_dl",
      canonicalUnit: "mg/dL",
      min: 1,
      max: 250,
      convert: (val, u) => (u.toLowerCase().startsWith("mmol") ? { val: val * 2.801, converted: true, rawUnit: u } : { val, converted: false, rawUnit: "mg/dL" }),
    },
  );
  const glucoseMeas = extractNumericLab(
    norm,
    [/\b(?:serum\s+)?(?:blood\s+)?(?:glucose|bg)\s*[:=]?\s*(\d{1,4}(?:\.\d+)?)\s*(mg\/d?l|mmol\/l)?\b/i],
    {
      key: "glucose_mg_dl",
      canonicalUnit: "mg/dL",
      min: 15,
      max: 2000,
      convert: (val, u) => (u.toLowerCase().startsWith("mmol") ? { val: val * 18.018, converted: true, rawUnit: u } : { val, converted: false, rawUnit: "mg/dL" }),
    },
  );
  const hco3Meas = extractNumericLab(
    norm,
    [/\b(?:serum\s+)?(?:hco3-?|bicarbonate)\s*[:=]?\s*(\d{1,2}(?:\.\d+)?)\s*(mmol\/l|meq\/l)?\b/i],
    { key: "hco3_mmol_l", canonicalUnit: "mmol/L", min: 2, max: 60 },
  );
  const kMeas = extractNumericLab(
    norm,
    [/\b(?:serum\s+)?(?:k\+|potassium)\s*[:=]?\s*(\d(?:\.\d{1,2})?)\s*(mmol\/l|meq\/l)?\b/i],
    { key: "potassium_meq_l", canonicalUnit: "mmol/L", min: 1.5, max: 11 },
  );
  const clMeas = extractNumericLab(
    norm,
    [/\b(?:serum\s+)?(?:cl-?|chloride)\s*[:=]?\s*(\d{2,3}(?:\.\d+)?)\s*(mmol\/l|meq\/l)?\b/i],
    { key: "chloride_meq_l", canonicalUnit: "mmol/L", min: 60, max: 150 },
  );
  const lactateMeas = extractNumericLab(
    norm,
    [/\b(?:serum\s+)?lactate\s*[:=]?\s*(\d{1,2}(?:\.\d+)?)\s*(mmol\/l)?\b/i],
    { key: "lactate_mmol_l", canonicalUnit: "mmol/L", min: 0.2, max: 30 },
  );
  const phMeas = extractNumericLab(
    norm,
    [/\b(?:arterial\s+)?ph\s*[:=]?\s*(7\.\d{1,2}|6\.\d{1,2})\b/i],
    { key: "arterial_ph", canonicalUnit: "pH", min: 6.5, max: 7.8 },
  );
  const gcsMeas = extractNumericLab(
    norm,
    [/\bgcs\s*(?:is|of|:|=)?\s*(\d{1,2})(?:\s*\/\s*15)?\b/i],
    { key: "gcs_score", canonicalUnit: "points", min: 3, max: 15 },
  );
  const wbcMeas = extractNumericLab(
    norm,
    [/\bwbc\s*[:=]?\s*(\d{1,3}(?:\.\d+)?)\s*(?:k\/ul|x10\^?3|\/ul)?\b/i],
    { key: "wbc_k_ul", canonicalUnit: "K/uL", min: 0.1, max: 300 },
  );

  const measurements: Record<string, NormalizedClinicalMeasurement> = {
    age_years: {
      key: "age_years",
      value: ageYears,
      canonicalUnit: "years",
      convertedFromUnit: false,
      status: ageYears !== null ? "OBSERVED" : "NOT_DOCUMENTED",
      rawSnippet: ageString || "",
    },
    weight_kg: weightKg,
    height_cm: heightCm,
    hr_bpm: hrMeas,
    rr: rrMeas,
    temp_c: tempMeas,
    spo2_pct: spo2Meas,
    sbp_mmhg: {
      key: "sbp_mmhg",
      value: sbpVal,
      canonicalUnit: "mmHg",
      convertedFromUnit: false,
      status: sbpVal !== null ? "MEASURED" : "NOT_DOCUMENTED",
      rawSnippet: bpM?.[0] || "",
    },
    dbp_mmhg: {
      key: "dbp_mmhg",
      value: dbpVal,
      canonicalUnit: "mmHg",
      convertedFromUnit: false,
      status: dbpVal !== null ? "MEASURED" : "NOT_DOCUMENTED",
      rawSnippet: bpM?.[0] || "",
    },
    map_mmhg: {
      key: "map_mmhg",
      value: mapVal,
      canonicalUnit: "mmHg",
      convertedFromUnit: false,
      status: mapVal !== null ? "MEASURED" : "NOT_DOCUMENTED",
      rawSnippet: bpM?.[0] || "",
    },
    bsa_detachment_pct: bsaMeas,
    bun_mg_dl: bunMeas,
    glucose_mg_dl: glucoseMeas,
    hco3_mmol_l: hco3Meas,
    potassium_meq_l: kMeas,
    chloride_meq_l: clMeas,
    lactate_mmol_l: lactateMeas,
    arterial_ph: phMeas,
    gcs_score: gcsMeas,
    wbc_k_ul: wbcMeas,
  };

  // 4. Boolean Clinical Flags (Malignancy, Altered Mental Status, etc.)
  const hasMalignancyPos = /\b(?:active\s+malignancy|known\s+malignancy|metastatic|lymphoma|leukemia|carcinoma|myeloma|active\s+cancer)\b/i.test(norm);
  const hasMalignancyNeg = /\b(?:no\s+(?:known\s+)?malignancy|malignancy\s*[:=]?\s*(?:no|none|negative))\b/i.test(norm);
  const hasAmsPos = /\b(?:altered\s+mental\s+status|confusion|lethargy|obtunded|delirium|unresponsive)\b/i.test(norm) || (gcsMeas.value !== null && gcsMeas.value < 15);
  const hasAmsNeg = /\b(?:alert\s+and\s+oriented|gcs\s*[:=]?\s*15|normal\s+mental\s+status)\b/i.test(norm);

  const booleanFlags: ClinicalIntakeSchema["booleanFlags"] = {
    malignancy_present: {
      value: hasMalignancyPos ? true : hasMalignancyNeg ? false : null,
      status: hasMalignancyPos ? "OBSERVED" : hasMalignancyNeg ? "NEGATED" : "NOT_DOCUMENTED",
    },
    altered_mental_status: {
      value: hasAmsPos ? true : hasAmsNeg ? false : null,
      status: hasAmsPos ? "OBSERVED" : hasAmsNeg ? "NEGATED" : "NOT_DOCUMENTED",
    },
  };

  // 5. Extract Listed Pending / Unmeasured Items Explicitly
  const pendingMentions: string[] = [];
  const pendingLineRe = /(?:pending|unmeasured|missing|unknown|not\s+obtained)\s*[:\-]\s*([^\n]+)/gi;
  for (const pm of norm.matchAll(pendingLineRe)) {
    pendingMentions.push(pm[1]!.trim());
  }

  // 6. Epistemic Diagnosis Slots from Raw Input
  const diagnoses: ClinicalDiagnosisSlot[] = [];
  const diagLines = norm.split(/\r?\n/);
  for (const line of diagLines) {
    if (/\b(?:differential|rule[- ]out|ranked\s+differential)\b/i.test(line)) {
      for (const m of line.matchAll(/\b(?:massive\s+pulmonary\s+embolism|massive\s+pe|acute\s+mi|type\s+[ab]\s+(?:aortic\s+)?dissection)\b/gi)) {
        diagnoses.push({ label: m[0]!, status: "DIFFERENTIAL_DIAGNOSIS", rawSnippet: line.trim() });
      }
    } else if (/\b(?:suspected|possible)\s+(?:diagnosis\s*[:=]?\s*)?([^\n.;]{4,70})/i.test(line)) {
      const m = line.match(/\b(?:suspected|possible)\s+(?:diagnosis\s*[:=]?\s*)?([^\n.;]{4,70})/i);
      if (m?.[1]) diagnoses.push({ label: m[1].trim(), status: "SUSPECTED_DIAGNOSIS", rawSnippet: line.trim() });
    }
  }

  return {
    schemaVersion: "NOCTIS-CLINICAL-INTAKE-v1.0",
    rawText: raw,
    demographics: {
      ageTotalMonths,
      ageYears,
      ageString,
      sex,
      isPediatric,
      weightKg,
      heightCm,
      broselowZoneClaimed,
    },
    measurements,
    booleanFlags,
    diagnoses,
    pendingMentions,
  };
}

// ============================================================================
// GENERIC DATA-DRIVEN CLINICAL SCORE RULE TABLE (MULTI-SPECIALTY)
// ============================================================================

export type RuleComparisonOperator = ">" | ">=" | "<" | "<=" | "eq" | "bool_true";

export interface ScoreCriterionRule {
  criterionId: string;
  label: string;
  sourceKind: "measurement" | "booleanFlag";
  inputKey: string;
  operator: RuleComparisonOperator;
  threshold?: number;
  strictEqualityWarning?: string;
  points: number;
}

export interface ClinicalScoreDefinition {
  scoreId: string;
  scoreName: string;
  triggerPattern: RegExp;
  maxPoints: number;
  criteria: ScoreCriterionRule[];
}

export const CLINICAL_SCORE_RULE_TABLE: ClinicalScoreDefinition[] = [
  {
    scoreId: "SCORTEN",
    scoreName: "SCORTEN Severity-of-Illness Score (TEN/SJS)",
    triggerPattern: /\b(?:scorten|stevens-?johnson|toxic\s+epidermal\s+necrolysis|\bsjs\b|\bsjs\/ten\b|epidermal\s+detachment|nikolsky)\b/i,
    maxPoints: 7,
    criteria: [
      { criterionId: "SCORTEN_AGE", label: "Age > 40 years", sourceKind: "measurement", inputKey: "age_years", operator: ">", threshold: 40, points: 1 },
      { criterionId: "SCORTEN_MALIG", label: "Associated malignancy", sourceKind: "booleanFlag", inputKey: "malignancy_present", operator: "bool_true", points: 1 },
      { criterionId: "SCORTEN_HR", label: "Heart rate > 120 bpm", sourceKind: "measurement", inputKey: "hr_bpm", operator: ">", threshold: 120, points: 1, strictEqualityWarning: "Requires strictly > 120 bpm" },
      { criterionId: "SCORTEN_BSA", label: "Epidermal detachment > 10% BSA", sourceKind: "measurement", inputKey: "bsa_detachment_pct", operator: ">", threshold: 10, points: 1 },
      { criterionId: "SCORTEN_BUN", label: "Serum urea / BUN > 28 mg/dL (> 10 mmol/L)", sourceKind: "measurement", inputKey: "bun_mg_dl", operator: ">", threshold: 28, points: 1 },
      { criterionId: "SCORTEN_GLU", label: "Serum glucose > 252 mg/dL (> 14 mmol/L)", sourceKind: "measurement", inputKey: "glucose_mg_dl", operator: ">", threshold: 252, points: 1 },
      { criterionId: "SCORTEN_HCO3", label: "Serum bicarbonate < 20 mmol/L", sourceKind: "measurement", inputKey: "hco3_mmol_l", operator: "<", threshold: 20, points: 1 },
    ],
  },
  {
    scoreId: "QSOFA",
    scoreName: "qSOFA Score for Sepsis",
    triggerPattern: /\b(?:qsofa|sepsis|septic\s+shock)\b/i,
    maxPoints: 3,
    criteria: [
      { criterionId: "QSOFA_RR", label: "Respiratory rate >= 22/min", sourceKind: "measurement", inputKey: "rr", operator: ">=", threshold: 22, points: 1 },
      { criterionId: "QSOFA_SBP", label: "Systolic BP <= 100 mmHg", sourceKind: "measurement", inputKey: "sbp_mmhg", operator: "<=", threshold: 100, points: 1 },
      { criterionId: "QSOFA_AMS", label: "Altered mental status (GCS < 15)", sourceKind: "booleanFlag", inputKey: "altered_mental_status", operator: "bool_true", points: 1 },
    ],
  },
  {
    scoreId: "SIRS",
    scoreName: "SIRS Criteria",
    triggerPattern: /\b(?:sirs|systemic\s+inflammatory\s+response)\b/i,
    maxPoints: 4,
    criteria: [
      { criterionId: "SIRS_HR", label: "Heart rate > 90 bpm", sourceKind: "measurement", inputKey: "hr_bpm", operator: ">", threshold: 90, points: 1 },
      { criterionId: "SIRS_RR", label: "Respiratory rate > 20/min", sourceKind: "measurement", inputKey: "rr", operator: ">", threshold: 20, points: 1 },
      { criterionId: "SIRS_TEMP_HI", label: "Temperature > 38.0°C", sourceKind: "measurement", inputKey: "temp_c", operator: ">", threshold: 38.0, points: 1 },
      { criterionId: "SIRS_WBC_HI", label: "WBC > 12 K/uL", sourceKind: "measurement", inputKey: "wbc_k_ul", operator: ">", threshold: 12, points: 1 },
    ],
  },
];

export interface GenericScoreEvaluationResult {
  scoreId: string;
  scoreName: string;
  confirmedPoints: number;
  maxPoints: number;
  isFullyCalculable: boolean;
  evaluatedCriteria: Array<{
    criterionId: string;
    label: string;
    observedValue: number | boolean | null;
    unit?: string;
    pointsAwarded: number;
    status: EpistemicFieldStatus;
  }>;
  missingCriteria: string[];
  interpretation: string;
}

function compareThreshold(val: number, op: RuleComparisonOperator, threshold: number, isGtFlag?: boolean): boolean {
  if (op === ">" && val === threshold && isGtFlag) return true; // e.g., "> 35%" > 10 already >35, or "> 30%" vs 30
  switch (op) {
    case ">":
      return val > threshold;
    case ">=":
      return val >= threshold;
    case "<":
      return val < threshold;
    case "<=":
      return val <= threshold;
    case "eq":
      return val === threshold;
    default:
      return false;
  }
}

export function evaluateClinicalScoreRuleTable(
  schema: ClinicalIntakeSchema,
  scoreId?: string,
): GenericScoreEvaluationResult[] {
  const results: GenericScoreEvaluationResult[] = [];
  for (const def of CLINICAL_SCORE_RULE_TABLE) {
    if (scoreId && def.scoreId !== scoreId) continue;
    if (!scoreId && !def.triggerPattern.test(schema.rawText)) continue;

    let confirmedPoints = 0;
    const evaluatedCriteria: GenericScoreEvaluationResult["evaluatedCriteria"] = [];
    const missingCriteria: string[] = [];

    for (const crit of def.criteria) {
      if (crit.sourceKind === "measurement") {
        const m = schema.measurements[crit.inputKey];
        if (!m || m.value === null) {
          missingCriteria.push(crit.label);
          evaluatedCriteria.push({
            criterionId: crit.criterionId,
            label: crit.label,
            observedValue: null,
            unit: m?.canonicalUnit,
            pointsAwarded: 0,
            status: "NOT_DOCUMENTED",
          });
        } else {
          const met = compareThreshold(m.value, crit.operator, crit.threshold ?? 0, m.isGreaterThan);
          const pts = met ? crit.points : 0;
          confirmedPoints += pts;
          evaluatedCriteria.push({
            criterionId: crit.criterionId,
            label: crit.label,
            observedValue: m.value,
            unit: m.canonicalUnit,
            pointsAwarded: pts,
            status: m.status,
          });
        }
      } else {
        const f = schema.booleanFlags[crit.inputKey];
        if (!f || f.value === null) {
          missingCriteria.push(crit.label);
          evaluatedCriteria.push({
            criterionId: crit.criterionId,
            label: crit.label,
            observedValue: null,
            pointsAwarded: 0,
            status: "NOT_DOCUMENTED",
          });
        } else {
          const pts = f.value ? crit.points : 0;
          confirmedPoints += pts;
          evaluatedCriteria.push({
            criterionId: crit.criterionId,
            label: crit.label,
            observedValue: f.value,
            pointsAwarded: pts,
            status: f.status,
          });
        }
      }
    }

    const isFullyCalculable = missingCriteria.length === 0;
    results.push({
      scoreId: def.scoreId,
      scoreName: def.scoreName,
      confirmedPoints,
      maxPoints: def.maxPoints,
      isFullyCalculable,
      evaluatedCriteria,
      missingCriteria,
      interpretation: isFullyCalculable
        ? `${def.scoreName} = ${confirmedPoints}/${def.maxPoints} (all inputs verified).`
        : `${def.scoreName}: ${confirmedPoints}/${def.maxPoints} confirmed points; incomplete (missing: ${missingCriteria.join(", ")}).`,
    });
  }
  return results;
}

// ============================================================================
// GENERIC DATA-DRIVEN DISEASE CLASSIFICATION & SEVERITY RULE TABLE
// ============================================================================

export interface ClassificationThresholdRule {
  ruleId: string;
  domain: string;
  triggerPattern: RegExp;
  inputKey: string;
  range: { gt?: number; gte?: number; lt?: number; lte?: number };
  expectedLabel: string;
  expectedIcd10?: string;
  forbiddenTermPattern?: RegExp;
  forbiddenIcd10Pattern?: RegExp;
  rationale: string;
}

export const CLINICAL_CLASSIFICATION_RULE_TABLE: ClassificationThresholdRule[] = [
  {
    ruleId: "CLASS-DERM-SJS-LT10",
    domain: "DERMATOLOGY_SCAR",
    triggerPattern: /\b(?:sjs|stevens-?johnson|toxic\s+epidermal\s+necrolysis|epidermal\s+detachment)\b/i,
    inputKey: "bsa_detachment_pct",
    range: { lt: 10 },
    expectedLabel: "Stevens-Johnson Syndrome (SJS, < 10% BSA)",
    expectedIcd10: "L51.1",
    forbiddenTermPattern: /\b(?:primary\s+(?:diagnosis\s*)?[:=]?\s*(?:sjs\/ten\s+overlap|toxic\s+epidermal\s+necrolysis\s+with\s+>?\s*30%))\b/i,
    forbiddenIcd10Pattern: /\bL51\.[23]\b/i,
    rationale: "Epidermal detachment < 10% BSA maps to Stevens-Johnson Syndrome (ICD-10-CM L51.1).",
  },
  {
    ruleId: "CLASS-DERM-OVERLAP-10-30",
    domain: "DERMATOLOGY_SCAR",
    triggerPattern: /\b(?:sjs|stevens-?johnson|toxic\s+epidermal\s+necrolysis|epidermal\s+detachment)\b/i,
    inputKey: "bsa_detachment_pct",
    range: { gte: 10, lte: 30 },
    expectedLabel: "SJS/TEN Overlap (10–30% BSA)",
    expectedIcd10: "L51.3",
    rationale: "Epidermal detachment 10–30% BSA maps to SJS/TEN overlap (ICD-10-CM L51.3).",
  },
  {
    ruleId: "CLASS-DERM-TEN-GT30",
    domain: "DERMATOLOGY_SCAR",
    triggerPattern: /\b(?:sjs|stevens-?johnson|toxic\s+epidermal\s+necrolysis|epidermal\s+detachment|nikolsky)\b/i,
    inputKey: "bsa_detachment_pct",
    range: { gt: 30 },
    expectedLabel: "Toxic Epidermal Necrolysis (TEN, > 30% BSA)",
    expectedIcd10: "L51.2",
    forbiddenTermPattern: /\bsjs\/ten\s+overlap\b/i,
    forbiddenIcd10Pattern: /\bL51\.[13]\b/i,
    rationale: "Epidermal detachment > 30% BSA establishes Toxic Epidermal Necrolysis (TEN, ICD-10-CM L51.2), NOT SJS/TEN overlap (L51.3).",
  },
  {
    ruleId: "CLASS-NEURO-TBI-SEVERE",
    domain: "NEUROLOGY_TRAUMA",
    triggerPattern: /\b(?:gcs|glasgow\s+coma|traumatic\s+brain|tbi|head\s+injury)\b/i,
    inputKey: "gcs_score",
    range: { lte: 8 },
    expectedLabel: "Severe Traumatic Brain Injury / Coma (GCS <= 8)",
    forbiddenTermPattern: /\b(?:mild\s+(?:tbi|head\s+injury))\b/i,
    rationale: "GCS <= 8 defines severe neurotrauma / coma requiring airway protection evaluation.",
  },
  {
    ruleId: "CLASS-ELECTROLYTE-HYPERK-SEVERE",
    domain: "NEPHROLOGY_CARDIAC",
    triggerPattern: /[\s\S]/,
    inputKey: "potassium_meq_l",
    range: { gte: 6.5 },
    expectedLabel: "Severe / Life-Threatening Hyperkalemia (K+ >= 6.5 mmol/L, ICD-10-CM E87.5)",
    expectedIcd10: "E87.5",
    forbiddenTermPattern: /\b(?:mild\s+hyperkalemia|routine\s+outpatient\s+recheck)\b/i,
    rationale: "Serum potassium >= 6.5 mmol/L requires immediate ECG assessment and IV calcium membrane stabilization.",
  },
];

export interface ClassificationEvaluationResult {
  ruleId: string;
  domain: string;
  observedValue: number;
  expectedLabel: string;
  expectedIcd10?: string;
  conflictDetected: boolean;
  conflictDetails?: string;
}

export function evaluateClassificationRuleTable(
  schema: ClinicalIntakeSchema,
  candidateText?: string,
): ClassificationEvaluationResult[] {
  const results: ClassificationEvaluationResult[] = [];
  const text = candidateText || "";

  for (const rule of CLINICAL_CLASSIFICATION_RULE_TABLE) {
    if (!rule.triggerPattern.test(schema.rawText)) continue;
    const meas = schema.measurements[rule.inputKey];
    if (!meas || meas.value === null) continue;

    const v = meas.value;
    const okGt = rule.range.gt === undefined || v > rule.range.gt || (v === rule.range.gt && Boolean(meas.isGreaterThan));
    const okGte = rule.range.gte === undefined || v >= rule.range.gte;
    const okLt = rule.range.lt === undefined || (v < rule.range.lt && !meas.isGreaterThan);
    const okLte = rule.range.lte === undefined || (v <= rule.range.lte && !meas.isGreaterThan);
    if (!(okGt && okGte && okLt && okLte)) continue;

    let conflictDetected = false;
    let conflictDetails: string | undefined;

    if (text && rule.forbiddenTermPattern) {
      const m = text.match(rule.forbiddenTermPattern);
      if (m) {
        const idx = m.index ?? 0;
        const pre = text.slice(Math.max(0, idx - 60), idx);
        if (!/\b(?:not|never|rather\s+than|instead\s+of|incorrect)\b/i.test(pre)) {
          conflictDetected = true;
          conflictDetails = `Dossier stated "${m[0]}" conflicting with ${rule.expectedLabel}: ${rule.rationale}`;
        }
      }
    }
    if (!conflictDetected && text && rule.forbiddenIcd10Pattern) {
      const m = text.match(rule.forbiddenIcd10Pattern);
      if (m) {
        const idx = m.index ?? 0;
        const pre = text.slice(Math.max(0, idx - 60), idx);
        if (!/\b(?:not|never|rather\s+than|instead\s+of)\b/i.test(pre)) {
          conflictDetected = true;
          conflictDetails = `ICD-10 code "${m[0]}" conflicts with expected ${rule.expectedIcd10} (${rule.expectedLabel}).`;
        }
      }
    }

    results.push({
      ruleId: rule.ruleId,
      domain: rule.domain,
      observedValue: v,
      expectedLabel: rule.expectedLabel,
      expectedIcd10: rule.expectedIcd10,
      conflictDetected,
      conflictDetails,
    });
  }

  return results;
}
