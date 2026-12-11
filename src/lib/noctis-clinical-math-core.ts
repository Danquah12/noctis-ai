/**
 * NOCTIS-CLINICAL Deterministic Medical, Pharmacology & Physiologic Math Core
 * Engines 02, 03, 04, 05, 06, 07, 08, 09
 *
 * Pure TypeScript deterministic clinical calculations with fail-closed patient-safety invariants:
 *   1. Weight-Based Pediatric Dosing & Adult Max-Dose Cap (fails closed on missing kg!)
 *   2. Parkland Burn Resuscitation (4 mL * kg * %TBSA, first 8h adjusted for elapsed hours)
 *   3. CKD-EPI 2021 Race-Free eGFR & Cockcroft-Gault CrCl
 *   4. Acid-Base & Toxicology (Anion Gap, Albumin-Corrected AG, Winter's Formula, Osmolar Gap, Corrected Na+)
 *   5. ECG Bazett & Fridericia QTc + Tachycardia / Torsades (>= 500 ms) Alerts
 *   6. Fatal Drug-Drug Interaction, Allergy & Pregnancy Teratogenicity Gate (NOCTIS_CLINICAL_CONTRAINDICATION_BLOCKED)
 */

import type { ClinicalFailClosedState } from "./noctis-clinical-schema.server.ts";

function roundTo(v: number, dp: number): number {
  const f = 10 ** dp;
  return Math.round((v + Number.EPSILON) * f) / f;
}

// ============================================================================
// 1. PEDIATRIC / WEIGHT-BASED DOSING WITH ADULT MAX-DOSE CAP
// ============================================================================

export interface WeightBasedDoseInput {
  drugName: string;
  weightKg?: number | null;
  mgPerKgPerDay: number;
  dosesPerDay: 1 | 2 | 3 | 4 | 6;
  maxSingleDoseMg?: number;
  maxDailyDoseMg?: number;
  creatinineClearanceMlMin?: number;
  renalCutoffMlMin?: number;
}

export interface WeightBasedDoseResult {
  passed: boolean;
  failClosedState: ClinicalFailClosedState;
  error?: string;
  drugName: string;
  weightKg: number;
  rawTotalDailyMg: number;
  rawSingleDoseMg: number;
  cappedDailyMg: number;
  cappedSingleDoseMg: number;
  dailyCapApplied: boolean;
  singleCapApplied: boolean;
  renalWarning?: string;
}

export function computePediatricWeightDose(input: WeightBasedDoseInput): WeightBasedDoseResult {
  const { drugName, weightKg, mgPerKgPerDay, dosesPerDay, maxSingleDoseMg, maxDailyDoseMg, creatinineClearanceMlMin, renalCutoffMlMin = 30 } = input;

  if (typeof weightKg !== "number" || !Number.isFinite(weightKg) || weightKg <= 0) {
    return {
      passed: false,
      failClosedState: "NOCTIS_CLINICAL_WEIGHT_REQUIRED",
      error: `NOCTIS_CLINICAL_WEIGHT_REQUIRED: Measured patient weight in kg is mandatory for weight-based ${drugName} dosing (${mgPerKgPerDay} mg/kg/day). Noctis refuses to assume weight.`,
      drugName,
      weightKg: 0,
      rawTotalDailyMg: 0,
      rawSingleDoseMg: 0,
      cappedDailyMg: 0,
      cappedSingleDoseMg: 0,
      dailyCapApplied: false,
      singleCapApplied: false,
    };
  }
  if (!Number.isFinite(mgPerKgPerDay) || mgPerKgPerDay <= 0 || weightKg > 450) {
    return {
      passed: false,
      failClosedState: "NOCTIS_CLINICAL_INVARIANT_FAILED",
      error: `Invalid weight (${weightKg} kg) or mg/kg/day (${mgPerKgPerDay}) parameter.`,
      drugName,
      weightKg,
      rawTotalDailyMg: 0,
      rawSingleDoseMg: 0,
      cappedDailyMg: 0,
      cappedSingleDoseMg: 0,
      dailyCapApplied: false,
      singleCapApplied: false,
    };
  }

  const rawDaily = weightKg * mgPerKgPerDay;
  let cappedDaily = rawDaily;
  let dailyCapApplied = false;
  if (typeof maxDailyDoseMg === "number" && maxDailyDoseMg > 0 && cappedDaily > maxDailyDoseMg) {
    cappedDaily = maxDailyDoseMg;
    dailyCapApplied = true;
  }

  const rawSingle = rawDaily / dosesPerDay;
  let cappedSingle = cappedDaily / dosesPerDay;
  let singleCapApplied = false;
  if (typeof maxSingleDoseMg === "number" && maxSingleDoseMg > 0 && cappedSingle > maxSingleDoseMg) {
    cappedSingle = maxSingleDoseMg;
    singleCapApplied = true;
  }

  const renalWarning =
    typeof creatinineClearanceMlMin === "number" && creatinineClearanceMlMin < renalCutoffMlMin
      ? `CrCl (${creatinineClearanceMlMin} mL/min) is below renal adjustment threshold (${renalCutoffMlMin} mL/min) — extend interval or reduce dose per FDA label.`
      : undefined;

  return {
    passed: true,
    failClosedState: "OK",
    drugName,
    weightKg: roundTo(weightKg, 2),
    rawTotalDailyMg: roundTo(rawDaily, 2),
    rawSingleDoseMg: roundTo(rawSingle, 2),
    cappedDailyMg: roundTo(cappedDaily, 2),
    cappedSingleDoseMg: roundTo(cappedSingle, 2),
    dailyCapApplied,
    singleCapApplied,
    ...(renalWarning ? { renalWarning } : {}),
  };
}

// ============================================================================
// 2. PARKLAND BURN RESUSCITATION FORMULA (4 mL * kg * %TBSA)
// ============================================================================

export interface ParklandBurnInput {
  weightKg: number;
  tbsaPct: number;
  hoursSinceBurn?: number;
  preHospitalFluidMl?: number;
  isPediatric?: boolean;
}

export interface ParklandBurnResult {
  passed: boolean;
  failClosedState: ClinicalFailClosedState;
  error?: string;
  total24hFluidsMl: number;
  first8hAllocationMl: number;
  remainingFirst8hFluidsMl: number;
  remainingFirst8hHours: number;
  first8hRateMlHr: number;
  next16hRateMlHr: number;
  targetUrineOutputMlHr: string;
}

export function computeParklandBurnResuscitation(input: ParklandBurnInput): ParklandBurnResult {
  const { weightKg, tbsaPct, hoursSinceBurn = 0, preHospitalFluidMl = 0, isPediatric = false } = input;
  if (!Number.isFinite(weightKg) || weightKg <= 0 || !Number.isFinite(tbsaPct) || tbsaPct <= 0 || tbsaPct > 100 || hoursSinceBurn < 0) {
    return {
      passed: false,
      failClosedState: "NOCTIS_CLINICAL_INVARIANT_FAILED",
      error: "Parkland burn formula requires weightKg > 0, tbsaPct in (0, 100], and hoursSinceBurn >= 0.",
      total24hFluidsMl: 0,
      first8hAllocationMl: 0,
      remainingFirst8hFluidsMl: 0,
      remainingFirst8hHours: 0,
      first8hRateMlHr: 0,
      next16hRateMlHr: 0,
      targetUrineOutputMlHr: "UNKNOWN",
    };
  }

  const total24h = 4 * weightKg * tbsaPct;
  const first8hTotal = total24h / 2;
  const remainingHours8 = Math.max(0.5, 8 - Math.min(7.5, hoursSinceBurn));
  const remaining8hMl = Math.max(0, first8hTotal - preHospitalFluidMl);
  const first8hRate = hoursSinceBurn >= 8 ? 0 : remaining8hMl / remainingHours8;
  const next16hRate = first8hTotal / 16;
  const uoMin = isPediatric ? roundTo(weightKg * 1.0, 1) : roundTo(weightKg * 0.5, 1);

  return {
    passed: true,
    failClosedState: "OK",
    total24hFluidsMl: roundTo(total24h, 1),
    first8hAllocationMl: roundTo(first8hTotal, 1),
    remainingFirst8hFluidsMl: roundTo(remaining8hMl, 1),
    remainingFirst8hHours: roundTo(8 - Math.min(8, hoursSinceBurn), 2),
    first8hRateMlHr: roundTo(first8hRate, 1),
    next16hRateMlHr: roundTo(next16hRate, 1),
    targetUrineOutputMlHr: `${uoMin} mL/hr (${isPediatric ? "1.0" : "0.5"} mL/kg/hr Lactated Ringer's titration target)`,
  };
}

// ============================================================================
// 3. CKD-EPI 2021 RACE-FREE eGFR & COCKCROFT-GAULT CrCl
// ============================================================================

export interface RenalFunctionInput {
  serumCreatinineMgDl: number;
  ageYears: number;
  sex: "male" | "female";
  weightKg?: number;
}

export interface RenalFunctionResult {
  passed: boolean;
  failClosedState: ClinicalFailClosedState;
  error?: string;
  ckdEpi2021EgfrMlMin173m2: number;
  cockcroftGaultCrClMlMin: number | null;
  ckdStageEstimate: string;
}

export function computeRenalFunction(input: RenalFunctionInput): RenalFunctionResult {
  const { serumCreatinineMgDl, ageYears, sex, weightKg } = input;
  if (!Number.isFinite(serumCreatinineMgDl) || serumCreatinineMgDl <= 0 || !Number.isFinite(ageYears) || ageYears < 18 || ageYears > 120) {
    return {
      passed: false,
      failClosedState: "NOCTIS_CLINICAL_INVARIANT_FAILED",
      error: "CKD-EPI 2021 adult eGFR requires serumCreatinineMgDl > 0 and ageYears in [18, 120].",
      ckdEpi2021EgfrMlMin173m2: 0,
      cockcroftGaultCrClMlMin: null,
      ckdStageEstimate: "UNKNOWN",
    };
  }

  // CKD-EPI 2021 Creatinine Equation (Inker et al., NEJM 2021 — Race-Free)
  const kappa = sex === "female" ? 0.7 : 0.9;
  const alpha = sex === "female" ? -0.241 : -0.302;
  const sexMult = sex === "female" ? 1.012 : 1.0;
  const ratio = serumCreatinineMgDl / kappa;
  const egfr = 142 * Math.min(ratio, 1) ** alpha * Math.max(ratio, 1) ** -1.2 * 0.9938 ** ageYears * sexMult;

  let crcl: number | null = null;
  if (typeof weightKg === "number" && weightKg > 0) {
    const cg = ((140 - ageYears) * weightKg) / (72 * serumCreatinineMgDl);
    crcl = roundTo(sex === "female" ? cg * 0.85 : cg, 1);
  }

  const stage =
    egfr >= 90 ? "G1 (>=90)" : egfr >= 60 ? "G2 (60-89)" : egfr >= 45 ? "G3a (45-59)" : egfr >= 30 ? "G3b (30-44)" : egfr >= 15 ? "G4 (15-29)" : "G5 (<15 Kidney Failure)";

  return {
    passed: true,
    failClosedState: "OK",
    ckdEpi2021EgfrMlMin173m2: roundTo(egfr, 1),
    cockcroftGaultCrClMlMin: crcl,
    ckdStageEstimate: stage,
  };
}

// ============================================================================
// 4. ACID-BASE, ANION GAP, WINTER'S FORMULA & OSMOLAR GAP
// ============================================================================

export interface AcidBaseInput {
  sodiumMeqL: number;
  chlorideMeqL?: number;
  bicarbonateMeqL: number;
  albuminGDl?: number;
  arterialPh?: number;
  measuredPaCo2MmHg?: number;
  glucoseMgDl?: number;
  bunMgDl?: number;
  ethanolMgDl?: number;
  measuredOsmolality?: number;
}

export interface AcidBaseResult {
  passed: boolean;
  failClosedState: ClinicalFailClosedState;
  error?: string;
  anionGap: number | null;
  albuminCorrectedAnionGap: number | null;
  wintersExpectedPaCo2Range: [number, number];
  wintersMidpoint: number;
  compensationAssessment: string;
  calculatedOsmolality: number | null;
  osmolarGap: number | null;
  toxicAlcoholAlert: boolean;
  correctedSodiumHyperglycemia: number | null;
}

export function computeAcidBaseAndToxScreen(input: AcidBaseInput): AcidBaseResult {
  const { sodiumMeqL, chlorideMeqL, bicarbonateMeqL, albuminGDl, arterialPh, measuredPaCo2MmHg, glucoseMgDl, bunMgDl, ethanolMgDl = 0, measuredOsmolality } = input;
  if (!Number.isFinite(sodiumMeqL) || !Number.isFinite(bicarbonateMeqL) || bicarbonateMeqL <= 0 || sodiumMeqL <= 0) {
    return {
      passed: false,
      failClosedState: "NOCTIS_CLINICAL_INVARIANT_FAILED",
      error: "Acid-base derivation requires valid positive sodium and bicarbonate measurements.",
      anionGap: null,
      albuminCorrectedAnionGap: null,
      wintersExpectedPaCo2Range: [0, 0],
      wintersMidpoint: 0,
      compensationAssessment: "UNKNOWN",
      calculatedOsmolality: null,
      osmolarGap: null,
      toxicAlcoholAlert: false,
      correctedSodiumHyperglycemia: null,
    };
  }

  // Never hallucinate unmeasured chloride — leave null when omitted!
  const anionGap = typeof chlorideMeqL === "number" ? roundTo(sodiumMeqL - (chlorideMeqL + bicarbonateMeqL), 1) : null;
  const albuminCorrectedAnionGap =
    anionGap !== null && typeof albuminGDl === "number"
      ? roundTo(anionGap + 2.5 * (4.0 - albuminGDl), 1)
      : null;

  const wintersMid = 1.5 * bicarbonateMeqL + 8;
  const wintersRange: [number, number] = [roundTo(wintersMid - 2, 1), roundTo(wintersMid + 2, 1)];

  let comp = `Winter's expected PaCO2 = ${wintersRange[0]}–${wintersRange[1]} mmHg`;
  if (typeof arterialPh === "number" && typeof measuredPaCo2MmHg === "number") {
    if (arterialPh < 7.35 && measuredPaCo2MmHg > wintersRange[1]) {
      comp = `Primary Metabolic Acidosis PLUS Concomitant Respiratory Acidosis (measured PaCO2 ${measuredPaCo2MmHg} > Winter's upper ${wintersRange[1]} mmHg).`;
    } else if (arterialPh < 7.35 && measuredPaCo2MmHg < wintersRange[0]) {
      comp = `Primary Metabolic Acidosis PLUS Concomitant Respiratory Alkalosis (measured PaCO2 ${measuredPaCo2MmHg} < Winter's lower ${wintersRange[0]} mmHg).`;
    } else {
      comp = `Appropriately compensated metabolic acidosis (measured PaCO2 ${measuredPaCo2MmHg} within Winter's ${wintersRange[0]}–${wintersRange[1]} mmHg).`;
    }
  }

  let calcOsm: number | null = null;
  let osmGap: number | null = null;
  if (typeof glucoseMgDl === "number" && typeof bunMgDl === "number") {
    calcOsm = roundTo(2 * sodiumMeqL + glucoseMgDl / 18 + bunMgDl / 2.8 + ethanolMgDl / 3.7, 1);
    if (typeof measuredOsmolality === "number") {
      osmGap = roundTo(measuredOsmolality - calcOsm, 1);
    }
  }
  const toxicAlcoholAlert = osmGap !== null && osmGap > 10;

  const correctedSodiumHyperglycemia =
    typeof glucoseMgDl === "number" && glucoseMgDl > 100
      ? roundTo(sodiumMeqL + (glucoseMgDl > 400 ? 0.024 : 0.016) * (glucoseMgDl - 100), 1)
      : null;

  return {
    passed: true,
    failClosedState: "OK",
    anionGap,
    albuminCorrectedAnionGap,
    wintersExpectedPaCo2Range: wintersRange,
    wintersMidpoint: roundTo(wintersMid, 1),
    compensationAssessment: comp,
    calculatedOsmolality: calcOsm,
    osmolarGap: osmGap,
    toxicAlcoholAlert,
    correctedSodiumHyperglycemia,
  };
}

// ============================================================================
// 5. ECG QTc BAZETT & FRIDERICIA + TORSADES RISK
// ============================================================================

export interface QtcResult {
  passed: boolean;
  failClosedState: ClinicalFailClosedState;
  error?: string;
  qtMs: number;
  heartRateBpm: number;
  rrSeconds: number;
  bazettQtcMs: number;
  fridericiaQtcMs: number;
  tachycardiaOvercorrectionWarning: boolean;
  criticalTorsadesRisk: boolean;
}

export function computeQtcIntervals(qtMs: number, heartRateBpm: number): QtcResult {
  if (!Number.isFinite(qtMs) || qtMs <= 100 || qtMs > 1200 || !Number.isFinite(heartRateBpm) || heartRateBpm < 20 || heartRateBpm > 280) {
    return {
      passed: false,
      failClosedState: "NOCTIS_CLINICAL_INVARIANT_FAILED",
      error: "QTc calculation requires qtMs in (100, 1200] and heartRateBpm in [20, 280].",
      qtMs,
      heartRateBpm,
      rrSeconds: 0,
      bazettQtcMs: 0,
      fridericiaQtcMs: 0,
      tachycardiaOvercorrectionWarning: false,
      criticalTorsadesRisk: false,
    };
  }
  const rr = 60 / heartRateBpm;
  const bazett = qtMs / Math.sqrt(rr);
  const fridericia = qtMs / Math.cbrt(rr);
  const tachy = heartRateBpm > 100 || heartRateBpm < 50;
  return {
    passed: true,
    failClosedState: "OK",
    qtMs,
    heartRateBpm,
    rrSeconds: roundTo(rr, 4),
    bazettQtcMs: roundTo(bazett, 1),
    fridericiaQtcMs: roundTo(fridericia, 1),
    tachycardiaOvercorrectionWarning: tachy,
    criticalTorsadesRisk: fridericia >= 500 || bazett >= 500,
  };
}

// ============================================================================
// 6. DETERMINISTIC DRUG-DRUG INTERACTION & CONTRAINDICATION SCREENER
// ============================================================================

export interface DdiFinding {
  id: string;
  severity: "CONTRAINDICATED_LETHAL" | "MAJOR" | "MODERATE";
  pairOrCondition: string;
  mechanism: string;
  saferAlternative: string;
}

export function checkDrugInteractionsAndContraindications(params: {
  medications: string[];
  pregnant?: boolean;
  allergies?: string[];
  serumPotassiumMeqL?: number;
  clinicalContextText?: string;
}): {
  passed: boolean;
  failClosedState: ClinicalFailClosedState;
  findings: DdiFinding[];
} {
  const haystack = [
    ...params.medications,
    ...(params.allergies || []),
    params.clinicalContextText || "",
    params.pregnant ? "pregnant pregnancy gestation" : "",
  ]
    .join(" | ")
    .toLowerCase();

  const findings: DdiFinding[] = [];
  const has = (re: RegExp) => re.test(haystack);

  if (
    has(/\b(nitroglycerin|isosorbide|nitrate|mononitrate|dinitrate)\b/) &&
    has(/\b(sildenafil|tadalafil|vardenafil|avanafil|pde-?5|viagra|cialis)\b/)
  ) {
    findings.push({
      id: "DDI-NITRATE-PDE5",
      severity: "CONTRAINDICATED_LETHAL",
      pairOrCondition: "Organic Nitrate + PDE-5 Inhibitor",
      mechanism: "Synergistic cGMP vasodilation causes profound refractory hypotension and cardiovascular collapse.",
      saferAlternative: "Withhold nitrates/PDE-5i co-administration within 24–48 hours; select non-nitrate anti-ischemic therapy.",
    });
  }

  if (
    (params.pregnant || has(/\b(pregnant|pregnancy|trimester|gestation)\b/)) &&
    has(/\b(lisinopril|enalapril|ramipril|losartan|valsartan|ace\s*inhibitor|arb|isotretinoin|methotrexate|warfarin)\b/)
  ) {
    findings.push({
      id: "CI-PREGNANCY-TERATOGEN",
      severity: "CONTRAINDICATED_LETHAL",
      pairOrCondition: "Pregnancy + Teratogenic/Fetotoxic Agent (ACEi/ARB/Methotrexate/Isotretinoin/Warfarin)",
      mechanism: "RAAS blockade in pregnancy induces fetal renal dysplasia, oligohydramnios, and limb/cranial malformation; methotrexate/isotretinoin/warfarin cause major fetal toxicity.",
      saferAlternative: "For pregnancy hypertension, switch to labetalol, nifedipine XL, or methyldopa; for anticoagulation use LMWH.",
    });
  }

  if (has(/\b(warfarin|coumadin)\b/) && has(/\b(ketorolac|ibuprofen|naproxen|nsaid|tmp-smx|bactrim|sulfamethoxazole|fluconazole)\b/)) {
    findings.push({
      id: "DDI-WARFARIN-BLEED",
      severity: "MAJOR",
      pairOrCondition: "Warfarin + NSAID or CYP2C9 Inhibitor (TMP-SMX / Fluconazole)",
      mechanism: "GI mucosal injury + antiplatelet effects + CYP2C9 inhibition elevate INR supratherapeutically with high GI/intracranial hemorrhage risk.",
      saferAlternative: "Avoid NSAIDs (consider acetaminophen within hepatic limits) or closely monitor INR and adjust warfarin dose empirically.",
    });
  }

  if (has(/\b(linezolid|phenelzine|tranylcypromine|selegiline|methylene\s+blue|maoi)\b/) && has(/\b(fluoxetine|sertraline|citalopram|escitalopram|paroxetine|venlafaxine|duloxetine|tramadol|ssri|snri)\b/)) {
    findings.push({
      id: "DDI-SEROTONIN-SYNDROME",
      severity: "CONTRAINDICATED_LETHAL",
      pairOrCondition: "MAOI/Linezolid + Serotonergic Agent (SSRI/SNRI/Tramadol)",
      mechanism: "Combined MAO-A inhibition and serotonin reuptake blockade precipitates hyperthermia, clonus, autonomic instability, and serotonin syndrome.",
      saferAlternative: "Select non-MAO-inhibiting antibiotics (e.g., vancomycin/daptomycin for MRSA) or observe strict washout windows.",
    });
  }

  if (has(/\b(cocaine|amphetamine|pheochromocytoma)\b/) && has(/\b(propranolol|metoprolol|atenolol|non-?selective\s+beta\s*blocker|esmolol)\b/) && !has(/\bphentolamine\b/)) {
    findings.push({
      id: "DDI-UNOPPOSED-ALPHA",
      severity: "MAJOR",
      pairOrCondition: "Beta-Blocker Monotherapy in Cocaine / Pheochromocytoma Crisis",
      mechanism: "Beta-2 blockade leaves alpha-1 adrenergic vasoconstriction unopposed, risking coronary vasospasm and paradoxical hypertensive crisis.",
      saferAlternative: "Use benzodiazepines + alpha-blockade (phentolamine/nicardipine) prior to or alongside beta-blockade.",
    });
  }

  if (typeof params.serumPotassiumMeqL === "number" && params.serumPotassiumMeqL >= 5.5 && has(/\b(spironolactone|eplerenone|amiloride|triamterene|potassium\s+chloride)\b/)) {
    findings.push({
      id: "CI-HYPERKALEMIA-KSPARING",
      severity: "CONTRAINDICATED_LETHAL",
      pairOrCondition: `Hyperkalemia (K+ = ${params.serumPotassiumMeqL} mmol/L) + Potassium-Sparing Agent`,
      mechanism: "Risks fatal hyperkalemic cardiac arrest, sine-wave ECG pattern, or BRASH syndrome.",
      saferAlternative: "Hold K-sparing agents, obtain urgent ECG, stabilize myocardium (IV calcium gluconate if ECG changes), shift K+ intracellularly, and eliminate K+.",
    });
  }

  if (has(/\b(penicillin\s+anaphylaxis|anaphylaxis\s+to\s+penicillin|stevens-johnson\s+to\s+amoxicillin)\b/) && has(/\b(amoxicillin|ampicillin|piperacillin|tazobactam|zosyn)\b/)) {
    findings.push({
      id: "CI-PCN-ANAPHYLAXIS",
      severity: "CONTRAINDICATED_LETHAL",
      pairOrCondition: "Severe Beta-Lactam Anaphylaxis Allergy + Penicillin-Class Agent",
      mechanism: "IgE-mediated recurrence carries fatal anaphylactic shock risk.",
      saferAlternative: "Select structurally non-cross-reactive antibiotic (e.g., aztreonam or vancomycin/fluoroquinolone per susceptibility).",
    });
  }

  const blocked = findings.some((f) => f.severity === "CONTRAINDICATED_LETHAL");
  return {
    passed: !blocked,
    failClosedState: blocked ? "NOCTIS_CLINICAL_CONTRAINDICATION_BLOCKED" : "OK",
    findings,
  };
}
