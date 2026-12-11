/**
 * NOCTIS-SCIENCE Deterministic Computational, Engineering & Conservation-Law Core
 * Engines 03, 04, 05, 06, 07, 08, 09, 10
 *
 * Pure TypeScript deterministic scientific solvers enforcing physical invariants:
 *   1. Carnot Second-Law Heat Engine, Over-Unity Refusal, Ideal Gas & Gibbs Free Energy
 *   2. Fluid Mechanics (Reynolds Number Re, Flow Regime, Darcy-Weisbach Velocity/Head Loss)
 *   3. Structural Mechanics (Beam Bending Moment & Deflection + Euler Critical Buckling)
 *   4. Optics (Snell's Law, Critical Angle, Total Internal Reflection, Photon E = hc/lambda)
 *   5. Electrochemistry & Nuclear (Nernst Cell Potential, Radioactive Half-Life, E = dm * c^2)
 *   6. Biology (Michaelis-Menten Enzyme Kinetics & Hardy-Weinberg Equilibrium)
 *   7. 7-Axis SI Dimensional Homogeneity Validator ([M, L, T, I, Theta, N, J])
 */

import type { ScienceFailClosedState } from "./noctis-science-schema.server.ts";

function roundTo(v: number, dp: number): number {
  const f = 10 ** dp;
  return Math.round((v + Number.EPSILON) * f) / f;
}

// ============================================================================
// 1. THERMODYNAMICS: CARNOT SECOND-LAW GATE, IDEAL GAS & GIBBS FREE ENERGY
// ============================================================================

export interface CarnotThermoResult {
  passed: boolean;
  failClosedState: ScienceFailClosedState;
  error?: string;
  hotTempKelvin: number;
  coldTempKelvin: number;
  carnotMaxEfficiencyPct: number;
  claimedEfficiencyPct?: number;
  secondLawVerdict: "PHYSICALLY_POSSIBLE" | "VIOLATES_CARNOT_SECOND_LAW";
  copRefrigeratorMax?: number;
}

export function computeCarnotAndThermodynamics(params: {
  hotTempKelvin: number;
  coldTempKelvin: number;
  claimedEfficiencyPct?: number;
}): CarnotThermoResult {
  const { hotTempKelvin: th, coldTempKelvin: tc, claimedEfficiencyPct } = params;
  if (!Number.isFinite(th) || !Number.isFinite(tc) || th <= 0 || tc <= 0 || tc >= th) {
    return {
      passed: false,
      failClosedState: "NOCTIS_PHYSICAL_LAW_VIOLATED",
      error: `Invalid Kelvin reservoir temperatures (Th=${th} K, Tc=${tc} K): require Th > Tc > 0 K.`,
      hotTempKelvin: th,
      coldTempKelvin: tc,
      carnotMaxEfficiencyPct: 0,
      secondLawVerdict: "VIOLATES_CARNOT_SECOND_LAW",
    };
  }
  const etaMaxPct = (1 - tc / th) * 100;
  const copRef = tc / (th - tc);
  if (typeof claimedEfficiencyPct === "number") {
    if (claimedEfficiencyPct > etaMaxPct + 1e-6 || claimedEfficiencyPct >= 100) {
      return {
        passed: false,
        failClosedState: "NOCTIS_PHYSICAL_LAW_VIOLATED",
        error: `NOCTIS_PHYSICAL_LAW_VIOLATED: Claimed heat-engine efficiency ${claimedEfficiencyPct.toFixed(2)}% exceeds theoretical Carnot bound ${etaMaxPct.toFixed(2)}% for reservoirs Th=${th}K and Tc=${tc}K (Second Law of Thermodynamics).`,
        hotTempKelvin: th,
        coldTempKelvin: tc,
        carnotMaxEfficiencyPct: roundTo(etaMaxPct, 4),
        claimedEfficiencyPct,
        secondLawVerdict: "VIOLATES_CARNOT_SECOND_LAW",
        copRefrigeratorMax: roundTo(copRef, 3),
      };
    }
  }
  return {
    passed: true,
    failClosedState: "OK",
    hotTempKelvin: th,
    coldTempKelvin: tc,
    carnotMaxEfficiencyPct: roundTo(etaMaxPct, 4),
    ...(claimedEfficiencyPct !== undefined ? { claimedEfficiencyPct } : {}),
    secondLawVerdict: "PHYSICALLY_POSSIBLE",
    copRefrigeratorMax: roundTo(copRef, 3),
  };
}

export function computeGibbsFreeEnergyAndIdealGas(params: {
  deltaHKjMol?: number;
  deltaSJMolK?: number;
  tempKelvin: number;
  pressurePa?: number;
  volumeM3?: number;
  molesN?: number;
}): {
  passed: boolean;
  failClosedState: ScienceFailClosedState;
  error?: string;
  deltaGKjMol?: number;
  spontaneousAtT?: boolean;
  idealGasResult?: { molesOrPressureComputed: string; pvEqualsNrtValue: number };
} {
  const { deltaHKjMol, deltaSJMolK, tempKelvin: T, pressurePa, volumeM3, molesN } = params;
  if (!Number.isFinite(T) || T <= 0) {
    return {
      passed: false,
      failClosedState: "NOCTIS_PHYSICAL_LAW_VIOLATED",
      error: "Absolute temperature must be strictly > 0 K.",
    };
  }
  const R_GAS = 8.314462618;
  let deltaGKjMol: number | undefined;
  let spontaneousAtT: boolean | undefined;
  if (typeof deltaHKjMol === "number" && typeof deltaSJMolK === "number") {
    deltaGKjMol = roundTo(deltaHKjMol - T * (deltaSJMolK / 1000), 4);
    spontaneousAtT = deltaGKjMol < 0;
  }

  let idealGasResult: { molesOrPressureComputed: string; pvEqualsNrtValue: number } | undefined;
  if (typeof volumeM3 === "number" && typeof molesN === "number" && volumeM3 > 0 && molesN > 0 && pressurePa === undefined) {
    const pCalc = (molesN * R_GAS * T) / volumeM3;
    idealGasResult = { molesOrPressureComputed: "P (Pa)", pvEqualsNrtValue: roundTo(pCalc, 2) };
  } else if (typeof pressurePa === "number" && typeof volumeM3 === "number" && pressurePa > 0 && volumeM3 > 0 && molesN === undefined) {
    const nCalc = (pressurePa * volumeM3) / (R_GAS * T);
    idealGasResult = { molesOrPressureComputed: "n (mol)", pvEqualsNrtValue: roundTo(nCalc, 6) };
  }

  return {
    passed: true,
    failClosedState: "OK",
    ...(deltaGKjMol !== undefined ? { deltaGKjMol, spontaneousAtT } : {}),
    ...(idealGasResult ? { idealGasResult } : {}),
  };
}

// ============================================================================
// 2. FLUID MECHANICS (REYNOLDS NUMBER & FLOW REGIME)
// ============================================================================

export interface FluidReynoldsResult {
  passed: boolean;
  failClosedState: ScienceFailClosedState;
  error?: string;
  reynoldsNumber: number;
  flowRegime: "LAMINAR" | "TRANSITIONAL" | "TURBULENT";
  headLossMeters?: number;
}

export function computeFluidMechanicsReynolds(params: {
  densityKgM3: number;
  velocityMS: number;
  diameterM: number;
  dynamicViscosityPaS: number;
  pipeLengthM?: number;
  frictionFactor?: number;
}): FluidReynoldsResult {
  const { densityKgM3: rho, velocityMS: v, diameterM: D, dynamicViscosityPaS: mu, pipeLengthM, frictionFactor } = params;
  if (rho <= 0 || v < 0 || D <= 0 || mu <= 0) {
    return {
      passed: false,
      failClosedState: "NOCTIS_QUANT_OR_PHYSICAL_INVARIANT_FAILED",
      error: "Reynolds fluid calculation requires strictly positive density, diameter, viscosity, and non-negative velocity.",
      reynoldsNumber: 0,
      flowRegime: "LAMINAR",
    };
  }
  const re = (rho * v * D) / mu;
  const flowRegime: FluidReynoldsResult["flowRegime"] =
    re < 2100 ? "LAMINAR" : re <= 4000 ? "TRANSITIONAL" : "TURBULENT";

  let headLossMeters: number | undefined;
  if (typeof pipeLengthM === "number" && pipeLengthM > 0) {
    const f = frictionFactor ?? (re > 0 && re < 2100 ? 64 / re : 0.02);
    headLossMeters = roundTo(f * (pipeLengthM / D) * (v ** 2 / (2 * 9.80665)), 4);
  }

  return {
    passed: true,
    failClosedState: "OK",
    reynoldsNumber: roundTo(re, 2),
    flowRegime,
    ...(headLossMeters !== undefined ? { headLossMeters } : {}),
  };
}

// ============================================================================
// 3. STRUCTURAL MECHANICS (BEAM BENDING, DEFLECTION & EULER BUCKLING)
// ============================================================================

export interface StructuralBeamResult {
  passed: boolean;
  failClosedState: ScienceFailClosedState;
  error?: string;
  maxBendingMomentNm: number;
  maxDeflectionMm: number;
  eulerCriticalBucklingLoadN?: number;
  lOver360LimitMm: number;
  passesServiceabilityL360: boolean;
}

export function computeStructuralBeamAndBuckling(params: {
  supportType: "SIMPLY_SUPPORTED_UDL" | "SIMPLY_SUPPORTED_POINT_CENTER" | "CANTILEVER_TIP_POINT";
  lengthMeters: number;
  loadValue: number; // N/m for UDL, or N for point load
  youngsModulusGpa: number;
  momentOfInertiaM4: number;
  effectiveLengthFactorK?: number;
}): StructuralBeamResult {
  const { supportType, lengthMeters: L, loadValue: load, youngsModulusGpa: E_gpa, momentOfInertiaM4: I, effectiveLengthFactorK = 1.0 } = params;
  if (L <= 0 || load < 0 || E_gpa <= 0 || I <= 0) {
    return {
      passed: false,
      failClosedState: "NOCTIS_QUANT_OR_PHYSICAL_INVARIANT_FAILED",
      error: "Beam mechanics require positive lengthMeters, Young's modulus E, momentOfInertiaM4 I, and non-negative load.",
      maxBendingMomentNm: 0,
      maxDeflectionMm: 0,
      lOver360LimitMm: 0,
      passesServiceabilityL360: false,
    };
  }
  const E = E_gpa * 1e9;
  let mMax = 0;
  let deltaM = 0;
  if (supportType === "SIMPLY_SUPPORTED_UDL") {
    mMax = (load * L ** 2) / 8;
    deltaM = (5 * load * L ** 4) / (384 * E * I);
  } else if (supportType === "SIMPLY_SUPPORTED_POINT_CENTER") {
    mMax = (load * L) / 4;
    deltaM = (load * L ** 3) / (48 * E * I);
  } else {
    mMax = load * L;
    deltaM = (load * L ** 3) / (3 * E * I);
  }
  const deltaMm = deltaM * 1000;
  const limitMm = (L * 1000) / 360;
  const pCr = (Math.PI ** 2 * E * I) / (effectiveLengthFactorK * L) ** 2;

  return {
    passed: true,
    failClosedState: "OK",
    maxBendingMomentNm: roundTo(mMax, 2),
    maxDeflectionMm: roundTo(deltaMm, 4),
    eulerCriticalBucklingLoadN: roundTo(pCr, 2),
    lOver360LimitMm: roundTo(limitMm, 3),
    passesServiceabilityL360: deltaMm <= limitMm,
  };
}

// ============================================================================
// 4. OPTICS & PHOTONICS (SNELL'S LAW, TOTAL INTERNAL REFLECTION & PHOTON)
// ============================================================================

export function computeOpticsSnellAndPhoton(params: {
  n1: number;
  n2: number;
  incidentAngleDeg: number;
  wavelengthNm?: number;
}): {
  passed: boolean;
  failClosedState: ScienceFailClosedState;
  error?: string;
  refractedAngleDeg: number | null;
  totalInternalReflection: boolean;
  criticalAngleDeg: number | null;
  photonEnergyEv?: number;
} {
  const { n1, n2, incidentAngleDeg, wavelengthNm } = params;
  if (n1 < 1 || n2 < 1 || incidentAngleDeg < 0 || incidentAngleDeg >= 90) {
    return {
      passed: false,
      failClosedState: "NOCTIS_PHYSICAL_LAW_VIOLATED",
      error: "Optical refractive indices must satisfy n >= 1.0 (passive dielectric) and incident angle in [0, 90) deg.",
      refractedAngleDeg: null,
      totalInternalReflection: false,
      criticalAngleDeg: null,
    };
  }
  const rad1 = (incidentAngleDeg * Math.PI) / 180;
  const sinT2 = (n1 / n2) * Math.sin(rad1);
  const criticalAngleDeg = n1 > n2 ? roundTo((Math.asin(n2 / n1) * 180) / Math.PI, 3) : null;

  let refractedAngleDeg: number | null = null;
  let tir = false;
  if (sinT2 > 1.0) {
    tir = true;
  } else {
    refractedAngleDeg = roundTo((Math.asin(sinT2) * 180) / Math.PI, 3);
  }

  let photonEnergyEv: number | undefined;
  if (typeof wavelengthNm === "number" && wavelengthNm > 0) {
    // hc ≈ 1239.841984 eV·nm
    photonEnergyEv = roundTo(1239.841984 / wavelengthNm, 4);
  }

  return {
    passed: true,
    failClosedState: "OK",
    refractedAngleDeg,
    totalInternalReflection: tir,
    criticalAngleDeg,
    ...(photonEnergyEv !== undefined ? { photonEnergyEv } : {}),
  };
}

// ============================================================================
// 5. ELECTROCHEMISTRY (NERNST) & RADIOACTIVE DECAY
// ============================================================================

export function computeNernstAndNuclearDecay(params: {
  standardPotentialE0Volts?: number;
  electronsTransferredN?: number;
  reactionQuotientQ?: number;
  tempKelvin?: number;
  initialMassOrActivity?: number;
  halfLifeTime?: number;
  elapsedTime?: number;
}): {
  passed: boolean;
  failClosedState: ScienceFailClosedState;
  error?: string;
  nernstCellPotentialVolts?: number;
  remainingQuantity?: number;
  fractionRemainingPct?: number;
} {
  const { standardPotentialE0Volts, electronsTransferredN, reactionQuotientQ, tempKelvin = 298.15, initialMassOrActivity, halfLifeTime, elapsedTime } = params;
  const R = 8.314462618;
  const F = 96485.33212;

  let nernst: number | undefined;
  if (typeof standardPotentialE0Volts === "number" && typeof electronsTransferredN === "number" && typeof reactionQuotientQ === "number") {
    if (electronsTransferredN <= 0 || reactionQuotientQ <= 0 || tempKelvin <= 0) {
      return {
        passed: false,
        failClosedState: "NOCTIS_QUANT_OR_PHYSICAL_INVARIANT_FAILED",
        error: "Nernst equation requires n > 0 electrons, Q > 0 reaction quotient, and T > 0 K.",
      };
    }
    nernst = roundTo(standardPotentialE0Volts - ((R * tempKelvin) / (electronsTransferredN * F)) * Math.log(reactionQuotientQ), 5);
  }

  let remainingQuantity: number | undefined;
  let fractionRemainingPct: number | undefined;
  if (typeof initialMassOrActivity === "number" && typeof halfLifeTime === "number" && typeof elapsedTime === "number") {
    if (initialMassOrActivity < 0 || halfLifeTime <= 0 || elapsedTime < 0) {
      return {
        passed: false,
        failClosedState: "NOCTIS_QUANT_OR_PHYSICAL_INVARIANT_FAILED",
        error: "Radioactive decay requires halfLife > 0, initialQuantity >= 0, and elapsedTime >= 0.",
      };
    }
    const factor = 0.5 ** (elapsedTime / halfLifeTime);
    remainingQuantity = roundTo(initialMassOrActivity * factor, 6);
    fractionRemainingPct = roundTo(factor * 100, 4);
  }

  return {
    passed: true,
    failClosedState: "OK",
    ...(nernst !== undefined ? { nernstCellPotentialVolts: nernst } : {}),
    ...(remainingQuantity !== undefined ? { remainingQuantity, fractionRemainingPct } : {}),
  };
}

// ============================================================================
// 6. BIOLOGY: MICHAELIS-MENTEN KINETICS & HARDY-WEINBERG GENETICS
// ============================================================================

export function computeBiologyKineticsAndGenetics(params: {
  vmax?: number;
  km?: number;
  substrateConc?: number;
  alleleFrequencyP?: number;
}): {
  passed: boolean;
  failClosedState: ScienceFailClosedState;
  error?: string;
  reactionVelocity?: number;
  fractionVmaxPct?: number;
  hardyWeinberg?: { p: number; q: number; ppHomozygousDom: number; pqHeterozygous: number; qqHomozygousRec: number; sumCheck: number };
} {
  const { vmax, km, substrateConc, alleleFrequencyP } = params;
  let reactionVelocity: number | undefined;
  let fractionVmaxPct: number | undefined;
  if (typeof vmax === "number" && typeof km === "number" && typeof substrateConc === "number") {
    if (vmax < 0 || km <= 0 || substrateConc < 0) {
      return {
        passed: false,
        failClosedState: "NOCTIS_QUANT_OR_PHYSICAL_INVARIANT_FAILED",
        error: "Michaelis-Menten requires Vmax >= 0, Km > 0, and [S] >= 0.",
      };
    }
    reactionVelocity = roundTo((vmax * substrateConc) / (km + substrateConc), 4);
    fractionVmaxPct = vmax > 0 ? roundTo((reactionVelocity / vmax) * 100, 2) : 0;
  }

  let hw: { p: number; q: number; ppHomozygousDom: number; pqHeterozygous: number; qqHomozygousRec: number; sumCheck: number } | undefined;
  if (typeof alleleFrequencyP === "number") {
    if (alleleFrequencyP < 0 || alleleFrequencyP > 1) {
      return {
        passed: false,
        failClosedState: "NOCTIS_QUANT_OR_PHYSICAL_INVARIANT_FAILED",
        error: `Hardy-Weinberg allele frequency p (${alleleFrequencyP}) must lie inside [0, 1].`,
      };
    }
    const q = 1 - alleleFrequencyP;
    const pp = alleleFrequencyP ** 2;
    const pq = 2 * alleleFrequencyP * q;
    const qq = q ** 2;
    hw = {
      p: roundTo(alleleFrequencyP, 4),
      q: roundTo(q, 4),
      ppHomozygousDom: roundTo(pp, 4),
      pqHeterozygous: roundTo(pq, 4),
      qqHomozygousRec: roundTo(qq, 4),
      sumCheck: roundTo(pp + pq + qq, 6),
    };
  }

  return {
    passed: true,
    failClosedState: "OK",
    ...(reactionVelocity !== undefined ? { reactionVelocity, fractionVmaxPct } : {}),
    ...(hw ? { hardyWeinberg: hw } : {}),
  };
}

// ============================================================================
// 7. 7-AXIS SI DIMENSIONAL HOMOGENEITY VALIDATOR ([M, L, T, I, Theta, N, J])
// ============================================================================

export interface SiDimensionVector {
  M: number; // kg
  L: number; // m
  T: number; // s
  I: number; // A
  Theta: number; // K
  N: number; // mol
  J: number; // cd
}

export function auditDimensionalHomogeneity(
  lhsName: string,
  lhs: Partial<SiDimensionVector>,
  rhsName: string,
  rhs: Partial<SiDimensionVector>,
): {
  passed: boolean;
  failClosedState: ScienceFailClosedState;
  mismatchedAxes: string[];
  summary: string;
} {
  const axes: Array<keyof SiDimensionVector> = ["M", "L", "T", "I", "Theta", "N", "J"];
  const mismatchedAxes: string[] = [];
  for (const ax of axes) {
    const l = lhs[ax] ?? 0;
    const r = rhs[ax] ?? 0;
    if (Math.abs(l - r) > 1e-9) {
      mismatchedAxes.push(`${ax}: ${lhsName}=${l} vs ${rhsName}=${r}`);
    }
  }
  const passed = mismatchedAxes.length === 0;
  return {
    passed,
    failClosedState: passed ? "OK" : "NOCTIS_DIMENSIONAL_MISMATCH",
    mismatchedAxes,
    summary: passed
      ? `Dimensionally homogeneous: [${lhsName}] == [${rhsName}] across all 7 SI base axes.`
      : `NOCTIS_DIMENSIONAL_MISMATCH between ${lhsName} and ${rhsName}: ${mismatchedAxes.join("; ")}`,
  };
}
