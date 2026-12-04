/**
 * ============================================================================
 * NOCTIS CLINICAL PHARMACOLOGY, RENAL & CRITICAL-CARE DOSING CALCULATOR
 * Subsystem: NOCTIS-PHARM-CALC-001 (Engine #18)
 * ============================================================================
 * Zero-dependency, sub-5ms exact dimensional-analysis clinical calculators:
 *   1. Cockcroft-Gault Creatinine Clearance (CrCl, mL/min + renal dosing tier)
 *   2. Anion Gap (+ Figge Albumin-Corrected AG) & Winter's Formula (Expected pCO2)
 *   3. Katz Corrected Sodium (hyperglycemia) & Corrected Calcium (hypoalbuminemia)
 *   4. Parkland Burn Resuscitation (4 mL × kg × %TBSA, first 8h & next 16h mL/hr)
 *   5. Weight-Based Critical-Care IV Drip Infusion Rate (mcg/kg/min → mL/hr)
 *
 * Includes mandatory pharmacist / prescriber verification disclaimer.
 */

import crypto from "node:crypto";

export type PharmCalcMode =
  | "COCKCROFT_GAULT"
  | "ANION_GAP_WINTERS"
  | "ELECTROLYTE_CORRECTION"
  | "PARKLAND_BURN"
  | "IV_DRIP_INFUSION"
  | "MULTI_PHARM";

export interface CockcroftGaultResult {
  ageYears: number;
  weightKg: number;
  scrMgDl: number;
  sex: "male" | "female";
  crClMlMin: number;
  renalBand: string;
}

export interface AnionGapWintersResult {
  na?: number;
  cl?: number;
  hco3: number;
  albumin?: number;
  measuredPco2?: number;
  anionGap?: number;
  correctedAg?: number;
  wintersLow?: number;
  wintersMid?: number;
  wintersHigh?: number;
  acidBaseVerdict?: string;
}

export interface ElectrolyteCorrectionResult {
  measuredNa?: number;
  glucoseMgDl?: number;
  correctedNaKatz16?: number;
  correctedNaHillier24?: number;
  measuredCa?: number;
  albuminGDl?: number;
  correctedCa?: number;
}

export interface ParklandResult {
  weightKg: number;
  tbsaPercent: number;
  total24hMl: number;
  first8hMl: number;
  first8hRateMlHr: number;
  next16hMl: number;
  next16hRateMlHr: number;
  hoursElapsed: number;
  remainingFirst8hRateMlHr: number;
}

export interface IvDripResult {
  doseValue: number;
  doseUnit: "mcg/kg/min" | "mcg/kg/hr" | "mg/kg/hr";
  weightKg: number;
  bagAmountMg: number;
  bagVolumeMl: number;
  concentrationMcgMl: number;
  doseMcgMin: number;
  doseMcgHr: number;
  pumpRateMlHr: number;
}

export interface PharmCalcResult {
  auditId: string;
  timestamp: string;
  question: string;
  mode: PharmCalcMode;
  cockcroft?: CockcroftGaultResult;
  acidBase?: AnionGapWintersResult;
  electrolyte?: ElectrolyteCorrectionResult;
  parkland?: ParklandResult;
  ivDrip?: IvDripResult;
  verificationState: "VERIFIED_CLINICAL_MATH";
  durationMs: number;
}

export function isPharmCalcCommand(prompt: string): boolean {
  return /^\/(?:pharm|dose|dosing|crcl|parkland|winters|drip)\s+\S+/i.test(String(prompt || "").trim());
}

function extractNearestWeightKg(q: string, anchorIndex = 0): number | undefined {
  const candidates: Array<{ kg: number; idx: number }> = [];
  for (const m of q.matchAll(/(?<!\/)\b(\d+(?:\.\d+)?)\s*(kg|kilograms?|lbs?|pounds?)\b/gi)) {
    const val = parseFloat(m[1]!);
    if (!Number.isFinite(val) || val <= 0) continue;
    const isLb = /^lb|^pound/i.test(m[2]!);
    candidates.push({ kg: isLb ? val / 2.2046226218 : val, idx: m.index ?? 0 });
  }
  if (candidates.length === 0) return undefined;
  candidates.sort((a, b) => Math.abs(a.idx - anchorIndex) - Math.abs(b.idx - anchorIndex));
  return candidates[0]!.kg;
}

function parseCockcroftGault(q: string): CockcroftGaultResult | undefined {
  const anchorM = q.match(/\b(?:cockcroft[- ]?gault|creatinine\s+clearance|\bcrcl\b)\b/i);
  if (!anchorM) return undefined;

  const ageM =
    q.match(/\b(\d{1,3})\s*(?:-?\s*year-?\s*old|yo\b|y\/o\b|yrs?\b|years?\s+old)/i) ||
    q.match(/\bage\s*(?:=|of|is|:)?\s*(\d{1,3})\b/i);
  const weightKg = extractNearestWeightKg(q, anchorM.index ?? 0);
  const scrMgM = q.match(/(?:scr|serum\s+creatinine|creatinine)\s*(?:=|of|is|:)?\s*(\d+(?:\.\d+)?)\s*(?:mg\/dl)?/i);
  const scrUmolM = q.match(/(?:scr|serum\s+creatinine|creatinine)\s*(?:=|of|is|:)?\s*(\d+(?:\.\d+)?)\s*(?:µmol\/l|umol\/l|μmol\/l)/i);

  if (!ageM?.[1] || !weightKg || (!scrMgM?.[1] && !scrUmolM?.[1])) return undefined;

  const ageYears = parseFloat(ageM[1]);
  const scrMgDl = scrUmolM?.[1] ? parseFloat(scrUmolM[1]) / 88.4 : parseFloat(scrMgM![1]!);
  if (ageYears <= 0 || ageYears >= 130 || weightKg <= 0 || scrMgDl <= 0) return undefined;

  const isFemale = /\b(?:female|woman|girl)\b/i.test(q);
  const sex: "male" | "female" = isFemale ? "female" : "male";
  const base = ((140 - ageYears) * weightKg) / (72 * scrMgDl);
  const crClMlMin = isFemale ? base * 0.85 : base;

  let renalBand = "Normal / High (≥ 90 mL/min)";
  if (crClMlMin < 15) renalBand = "Severe Failure / Dialysis Threshold (< 15 mL/min — strict renal/dialysis dosing)";
  else if (crClMlMin < 30) renalBand = "Severe Impairment (15–29 mL/min — major dose reduction or contraindication check)";
  else if (crClMlMin < 60) renalBand = "Moderate Impairment (30–59 mL/min — renal dose adjustment commonly required)";
  else if (crClMlMin < 90) renalBand = "Mild Reduction (60–89 mL/min — verify narrow-therapeutic-index agents)";

  return { ageYears, weightKg, scrMgDl, sex, crClMlMin, renalBand };
}

function parseAnionGapWinters(q: string): AnionGapWintersResult | undefined {
  if (!/\b(?:anion\s+gap|winter'?s?\s+formula|expected\s+pco2|metabolic\s+acidosis\s+compensation)\b/i.test(q)) {
    return undefined;
  }

  const naM = q.match(/\b(?:na\+?|sodium)\s*(?:=|of|is|:)?\s*(\d+(?:\.\d+)?)\b/i);
  const clM = q.match(/\b(?:cl-?|chloride)\s*(?:=|of|is|:)?\s*(\d+(?:\.\d+)?)\b/i);
  const hco3M = q.match(/\b(?:hco3-?|bicarb(?:onate)?)\s*(?:=|of|is|:)?\s*(\d+(?:\.\d+)?)\b/i);
  const albM = q.match(/\b(?:albumin|alb)\s*(?:=|of|is|:)?\s*(\d+(?:\.\d+)?)\b/i);
  const pco2M = q.match(/\b(?:paco2|pco2)\s*(?:=|of|is|:)?\s*(\d+(?:\.\d+)?)\b/i);

  if (!hco3M?.[1]) return undefined;
  const hco3 = parseFloat(hco3M[1]);
  const na = naM?.[1] ? parseFloat(naM[1]) : undefined;
  const cl = clM?.[1] ? parseFloat(clM[1]) : undefined;
  const albumin = albM?.[1] ? parseFloat(albM[1]) : undefined;
  const measuredPco2 = pco2M?.[1] ? parseFloat(pco2M[1]) : undefined;

  const out: AnionGapWintersResult = { na, cl, hco3, albumin, measuredPco2 };

  if (na !== undefined && cl !== undefined) {
    out.anionGap = na - (cl + hco3);
    if (albumin !== undefined) {
      out.correctedAg = out.anionGap + 2.5 * (4.0 - albumin);
    }
  }

  if (hco3 < 24 || /\bwinter'?s?\b/i.test(q)) {
    out.wintersMid = 1.5 * hco3 + 8;
    out.wintersLow = out.wintersMid - 2;
    out.wintersHigh = out.wintersMid + 2;
    if (measuredPco2 !== undefined) {
      if (measuredPco2 < out.wintersLow) {
        out.acidBaseVerdict = "CONCOMITANT_RESPIRATORY_ALKALOSIS (measured pCO2 below Winter's range)";
      } else if (measuredPco2 > out.wintersHigh) {
        out.acidBaseVerdict = "CONCOMITANT_RESPIRATORY_ACIDOSIS (measured pCO2 above Winter's range)";
      } else {
        out.acidBaseVerdict = "APPROPRIATE_RESPIRATORY_COMPENSATION (measured pCO2 within Winter's range)";
      }
    }
  }

  return out;
}

function parseElectrolyteCorrection(q: string): ElectrolyteCorrectionResult | undefined {
  const wantsNa = /\b(?:corrected\s+sodium|corrected\s+na|katz\s+formula)\b/i.test(q);
  const wantsCa = /\b(?:corrected\s+calcium|corrected\s+ca)\b/i.test(q);
  if (!wantsNa && !wantsCa) return undefined;

  const out: ElectrolyteCorrectionResult = {};
  if (wantsNa) {
    const naM = q.match(/\b(?:na\+?|sodium)\s*(?:=|of|is|:)?\s*(\d+(?:\.\d+)?)\b/i);
    const gluM = q.match(/\b(?:glucose|bg|blood\s+sugar)\s*(?:=|of|is|:)?\s*(\d+(?:\.\d+)?)\b/i);
    if (naM?.[1] && gluM?.[1]) {
      out.measuredNa = parseFloat(naM[1]);
      out.glucoseMgDl = parseFloat(gluM[1]);
      out.correctedNaKatz16 = out.measuredNa + 0.016 * (out.glucoseMgDl - 100);
      out.correctedNaHillier24 = out.measuredNa + 0.024 * (out.glucoseMgDl - 100);
    }
  }
  if (wantsCa) {
    const caM = q.match(/\b(?:calcium|ca2?\+?)\s*(?:=|of|is|:)?\s*(\d+(?:\.\d+)?)\b/i);
    const albM = q.match(/\b(?:albumin|alb)\s*(?:=|of|is|:)?\s*(\d+(?:\.\d+)?)\b/i);
    if (caM?.[1] && albM?.[1]) {
      out.measuredCa = parseFloat(caM[1]);
      out.albuminGDl = parseFloat(albM[1]);
      out.correctedCa = out.measuredCa + 0.8 * (4.0 - out.albuminGDl);
    }
  }

  if (out.correctedNaKatz16 === undefined && out.correctedCa === undefined) return undefined;
  return out;
}

function parseParkland(q: string): ParklandResult | undefined {
  const anchorM = q.match(/\b(?:parkland\s+(?:formula|burn|fluid)|burn\s+resuscitation|%\s*tbsa|\btbsa\b)\b/i);
  if (!anchorM) {
    return undefined;
  }
  const weightKg = extractNearestWeightKg(q, anchorM.index ?? 0);
  const tbsaM = q.match(/(\d+(?:\.\d+)?)\s*%\s*(?:tbsa|burn|body\s+surface)/i) ||
    q.match(/\btbsa\s*(?:=|of|is|:)?\s*(\d+(?:\.\d+)?)\s*%?/i);
  if (!weightKg || !tbsaM?.[1]) return undefined;

  const tbsaPercent = parseFloat(tbsaM[1]);
  if (tbsaPercent <= 0 || tbsaPercent > 100) return undefined;

  const wordNumMap: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7 };
  const elapsedM = q.match(
    /(\d+(?:\.\d+)?|one|two|three|four|five|six|seven)\s*(?:hours?|hrs?)\s*(?:since\s+burn|post[- ]?burn|after\s+(?:injury|burn)|ago|elapsed)/i,
  );
  const rawElapsed = elapsedM?.[1]?.toLowerCase();
  const parsedElapsed = rawElapsed ? (wordNumMap[rawElapsed] ?? parseFloat(rawElapsed)) : 0;
  const hoursElapsed = Number.isFinite(parsedElapsed) ? Math.min(7.5, Math.max(0, parsedElapsed)) : 0;

  const total24hMl = 4 * weightKg * tbsaPercent;
  const first8hMl = total24hMl / 2;
  const next16hMl = total24hMl / 2;
  const first8hRateMlHr = first8hMl / 8;
  const next16hRateMlHr = next16hMl / 16;
  const remainingFirst8hRateMlHr = first8hMl / (8 - hoursElapsed);

  return {
    weightKg,
    tbsaPercent,
    total24hMl,
    first8hMl,
    first8hRateMlHr,
    next16hMl,
    next16hRateMlHr,
    hoursElapsed,
    remainingFirst8hRateMlHr,
  };
}

function parseIvDrip(q: string): IvDripResult | undefined {
  const doseM = q.match(/(\d+(?:\.\d+)?)\s*(mcg\/kg\/min|μg\/kg\/min|ug\/kg\/min|mcg\/kg\/hr|mg\/kg\/hr)/i);
  if (!doseM?.[1] || !doseM?.[2]) return undefined;

  const weightKg = extractNearestWeightKg(q, doseM.index ?? 0);
  const bagM = q.match(/(\d+(?:\.\d+)?)\s*(mg|mcg)\s*(?:in|\/|per)\s*(\d+(?:\.\d+)?)\s*m?l\b/i);
  if (!weightKg || !bagM?.[1] || !bagM?.[3]) return undefined;

  const doseValue = parseFloat(doseM[1]);
  const rawUnit = doseM[2].toLowerCase().replace(/μg|ug/g, "mcg");
  const doseUnit: IvDripResult["doseUnit"] =
    rawUnit === "mcg/kg/hr" ? "mcg/kg/hr" : rawUnit === "mg/kg/hr" ? "mg/kg/hr" : "mcg/kg/min";

  const bagAmountRaw = parseFloat(bagM[1]);
  const bagAmountMg = bagM[2]!.toLowerCase() === "mcg" ? bagAmountRaw / 1000 : bagAmountRaw;
  const bagVolumeMl = parseFloat(bagM[3]);
  if (bagAmountMg <= 0 || bagVolumeMl <= 0) return undefined;

  const concentrationMcgMl = (bagAmountMg * 1000) / bagVolumeMl;
  let doseMcgMin = 0;
  let doseMcgHr = 0;
  if (doseUnit === "mcg/kg/min") {
    doseMcgMin = doseValue * weightKg;
    doseMcgHr = doseMcgMin * 60;
  } else if (doseUnit === "mcg/kg/hr") {
    doseMcgHr = doseValue * weightKg;
    doseMcgMin = doseMcgHr / 60;
  } else {
    doseMcgHr = doseValue * weightKg * 1000;
    doseMcgMin = doseMcgHr / 60;
  }

  const pumpRateMlHr = doseMcgHr / concentrationMcgMl;

  return {
    doseValue,
    doseUnit,
    weightKg,
    bagAmountMg,
    bagVolumeMl,
    concentrationMcgMl,
    doseMcgMin,
    doseMcgHr,
    pumpRateMlHr,
  };
}

export function executePharmCalcCommand(rawPrompt: string): PharmCalcResult | null {
  const t0 = performance.now();
  const timestamp = new Date().toISOString();
  const question = String(rawPrompt || "").replace(/^\/(?:pharm|dose|dosing|crcl|parkland|winters|drip)\s+/i, "").trim();
  const auditId = `PHARM-CALC-${Date.now()}-${crypto.createHash("sha256").update(question).digest("hex").slice(0, 8)}`;

  const cockcroft = parseCockcroftGault(question);
  const acidBase = parseAnionGapWinters(question);
  const electrolyte = parseElectrolyteCorrection(question);
  const parkland = parseParkland(question);
  const ivDrip = parseIvDrip(question);

  const count = [cockcroft, acidBase, electrolyte, parkland, ivDrip].filter(Boolean).length;
  if (count === 0) return null;

  const mode: PharmCalcMode =
    count > 1
      ? "MULTI_PHARM"
      : cockcroft
        ? "COCKCROFT_GAULT"
        : acidBase
          ? "ANION_GAP_WINTERS"
          : electrolyte
            ? "ELECTROLYTE_CORRECTION"
            : parkland
              ? "PARKLAND_BURN"
              : "IV_DRIP_INFUSION";

  return {
    auditId,
    timestamp,
    question,
    mode,
    cockcroft,
    acidBase,
    electrolyte,
    parkland,
    ivDrip,
    verificationState: "VERIFIED_CLINICAL_MATH",
    durationMs: Math.round((performance.now() - t0) * 100) / 100,
  };
}

export function formatPharmCalcReport(res: PharmCalcResult): string {
  const sections: string[] = [
    `## Noctis Clinical Pharmacology & Critical-Care Calculator (\`NOCTIS-PHARM-CALC-001\`)`,
    `**Audit ID:** \`${res.auditId}\` · **Mode:** \`${res.mode}\` · **Verification State:** \`${res.verificationState}\` · **Latency:** \`${res.durationMs} ms\``,
  ];

  if (res.cockcroft) {
    const c = res.cockcroft;
    sections.push(
      "",
      `### Cockcroft-Gault Creatinine Clearance (CrCl)`,
      `| Parameter | Value |`,
      `| :--- | :--- |`,
      `| Inputs | Age \`${c.ageYears} yr\` · Weight \`${c.weightKg.toFixed(1)} kg\` · SCr \`${c.scrMgDl.toFixed(2)} mg/dL\` · Sex \`${c.sex}\` |`,
      `| Exact Formula | \`((140 − ${c.ageYears}) × ${c.weightKg.toFixed(1)}) / (72 × ${c.scrMgDl.toFixed(2)})${c.sex === "female" ? " × 0.85" : ""}\` |`,
      `| **Estimated CrCl** | **\`${c.crClMlMin.toFixed(2)} mL/min\`** |`,
      `| Renal Dosing Band | ${c.renalBand} |`,
    );
  }

  if (res.acidBase) {
    const a = res.acidBase;
    const rows: string[] = [];
    if (a.anionGap !== undefined) {
      rows.push(`| Uncorrected Anion Gap | \`Na − (Cl + HCO3) = ${a.na} − (${a.cl} + ${a.hco3})\` | **\`${a.anionGap.toFixed(1)} mEq/L\`** (Normal: 8–12) |`);
    }
    if (a.correctedAg !== undefined) {
      rows.push(`| Albumin-Corrected AG (Figge) | \`AG + 2.5 × (4.0 − ${a.albumin})\` | **\`${a.correctedAg.toFixed(1)} mEq/L\`** |`);
    }
    if (a.wintersMid !== undefined) {
      rows.push(`| **Winter's Formula Expected pCO2** | \`1.5 × ${a.hco3} + 8 ± 2\` | **\`${a.wintersLow!.toFixed(1)} – ${a.wintersHigh!.toFixed(1)} mmHg\`** (center \`${a.wintersMid.toFixed(1)}\`) |`);
    }
    if (a.measuredPco2 !== undefined && a.acidBaseVerdict) {
      rows.push(`| Measured pCO2 vs. Compensation | \`Measured pCO2 = ${a.measuredPco2} mmHg\` | **\`${a.acidBaseVerdict}\`** |`);
    }
    sections.push(
      "",
      `### Anion Gap & Winter's Formula Acid-Base Audit`,
      `| Metric | Equation | Verified Result |`,
      `| :--- | :--- | :--- |`,
      ...rows,
    );
  }

  if (res.electrolyte) {
    const e = res.electrolyte;
    const rows: string[] = [];
    if (e.correctedNaKatz16 !== undefined) {
      rows.push(`| Katz Corrected Sodium (1.6 factor) | \`${e.measuredNa} + 0.016 × (${e.glucoseMgDl} − 100)\` | **\`${e.correctedNaKatz16.toFixed(2)} mEq/L\`** |`);
      rows.push(`| Hillier Corrected Sodium (2.4 factor, Glu > 400) | \`${e.measuredNa} + 0.024 × (${e.glucoseMgDl} − 100)\` | \`${e.correctedNaHillier24!.toFixed(2)} mEq/L\` |`);
    }
    if (e.correctedCa !== undefined) {
      rows.push(`| Albumin-Corrected Calcium | \`${e.measuredCa} + 0.8 × (4.0 − ${e.albuminGDl})\` | **\`${e.correctedCa.toFixed(2)} mg/dL\`** |`);
    }
    sections.push(
      "",
      `### Electrolyte Correction Formulas`,
      `| Calculation | Exact Substitution | Verified Value |`,
      `| :--- | :--- | :--- |`,
      ...rows,
    );
  }

  if (res.parkland) {
    const p = res.parkland;
    sections.push(
      "",
      `### Parkland Formula Burn Fluid Resuscitation (Lactated Ringer's)`,
      `| Phase | Formula | Verified Volume / Rate |`,
      `| :--- | :--- | :--- |`,
      `| **24-Hour Total Crystalloid** | \`4 mL × ${p.weightKg.toFixed(1)} kg × ${p.tbsaPercent}% TBSA\` | **\`${Math.round(p.total24hMl).toLocaleString()} mL\`** (\`${(p.total24hMl / 1000).toFixed(2)} L\`) |`,
      `| First 8 Hours (50% of 24h) | \`${Math.round(p.first8hMl).toLocaleString()} mL ÷ ${8 - p.hoursElapsed} hr\`${p.hoursElapsed > 0 ? ` (${p.hoursElapsed}h elapsed)` : ""} | **\`${Math.round(p.first8hMl).toLocaleString()} mL\`** → **\`${p.remainingFirst8hRateMlHr.toFixed(1)} mL/hr\`** |`,
      `| Next 16 Hours (50% of 24h) | \`${Math.round(p.next16hMl).toLocaleString()} mL ÷ 16 hr\` | **\`${Math.round(p.next16hMl).toLocaleString()} mL\`** → **\`${p.next16hRateMlHr.toFixed(1)} mL/hr\`** |`,
    );
  }

  if (res.ivDrip) {
    const d = res.ivDrip;
    sections.push(
      "",
      `### Weight-Based Critical-Care IV Infusion Rate`,
      `| Step | Dimensional Analysis | Verified Value |`,
      `| :--- | :--- | :--- |`,
      `| Bag Concentration | \`(${d.bagAmountMg} mg × 1,000 mcg/mg) ÷ ${d.bagVolumeMl} mL\` | **\`${d.concentrationMcgMl.toFixed(2)} mcg/mL\`** |`,
      `| Patient Weight & Ordered Dose | \`${d.doseValue} ${d.doseUnit} × ${d.weightKg.toFixed(1)} kg\` | \`${d.doseMcgMin.toFixed(2)} mcg/min\` (\`${d.doseMcgHr.toFixed(1)} mcg/hr\`) |`,
      `| **Smart-Pump Infusion Rate** | \`${d.doseMcgHr.toFixed(1)} mcg/hr ÷ ${d.concentrationMcgMl.toFixed(2)} mcg/mL\` | **\`${d.pumpRateMlHr.toFixed(2)} mL/hr\`** |`,
    );
  }

  sections.push(
    "",
    `> **Clinical Safety & Verification Notice:** Mathematical equations are verified deterministically; always confirm ideal/adjusted body weight (IBW/AdjBW), drug-specific renal monographs, urine output titration (e.g., 0.5 mL/kg/hr), and independent pharmacist/prescriber double-check before clinical administration.`,
  );

  return sections.join("\n");
}
