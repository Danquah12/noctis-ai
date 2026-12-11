/**
 * NOCTIS-FINANCE Deterministic Quantitative & Main Street Math Core
 * Engines 04, 05, 06, 08, 10, 12
 *
 * Pure TypeScript deterministic financial calculators executed OUTSIDE LLM token generation
 * with strict fail-closed invariant checking:
 *   1. CAPM & After-Tax WACC
 *   2. Gordon Growth & Multi-Stage DCF + 3x3 WACC x Growth Sensitivity (WACC > g invariant!)
 *   3. Fixed Income Bond Pricing, YTM (Bisection + Newton), Macaulay/Mod Duration, Convexity & DV01
 *   4. Corporate Capital Budgeting (NPV, IRR, MIRR, Profitability Index, Payback) + LBO MOIC/IRR
 *   5. Main Street Financial Planners: Mortgage Amortization & DTI, Debt Avalanche vs Snowball,
 *      Inflation-Adjusted Retirement Compounding & Emergency Fund, Real Estate Cap Rate / DSCR
 *   6. Quantitative Strategy Backtest & Leakage Auditor (Look-Ahead, Survivorship, DSR Multiple-Testing)
 */

import type { FinanceFailClosedState } from "./noctis-finance-schema.server.ts";

function roundTo(val: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round((val + Number.EPSILON) * factor) / factor;
}

// ============================================================================
// 1. CAPM & AFTER-TAX WACC ENGINE
// ============================================================================

export interface CapmWaccInput {
  riskFreeRatePct: number;
  beta: number;
  equityRiskPremiumPct: number;
  sizeOrCountryPremiumPct?: number;
  preTaxCostOfDebtPct: number;
  taxRatePct: number;
  equityValue?: number;
  debtValue?: number;
  equityWeightPct?: number;
}

export interface CapmWaccResult {
  passed: boolean;
  failClosedState: FinanceFailClosedState;
  error?: string;
  costOfEquityPct: number;
  afterTaxCostOfDebtPct: number;
  equityWeightPct: number;
  debtWeightPct: number;
  waccPct: number;
  unleveredBeta?: number;
}

export function computeCapmAndWacc(input: CapmWaccInput): CapmWaccResult {
  const {
    riskFreeRatePct,
    beta,
    equityRiskPremiumPct,
    sizeOrCountryPremiumPct = 0,
    preTaxCostOfDebtPct,
    taxRatePct,
    equityValue,
    debtValue,
    equityWeightPct: providedEquityWt,
  } = input;

  if (
    !Number.isFinite(riskFreeRatePct) ||
    !Number.isFinite(beta) ||
    !Number.isFinite(equityRiskPremiumPct) ||
    !Number.isFinite(preTaxCostOfDebtPct) ||
    !Number.isFinite(taxRatePct) ||
    taxRatePct < 0 ||
    taxRatePct > 100
  ) {
    return {
      passed: false,
      failClosedState: "NOCTIS_QUANT_INVARIANT_FAILED",
      error: "Invalid CAPM/WACC inputs: numeric rates required and taxRatePct must be within [0, 100].",
      costOfEquityPct: 0,
      afterTaxCostOfDebtPct: 0,
      equityWeightPct: 0,
      debtWeightPct: 0,
      waccPct: 0,
    };
  }

  let eqWt = 100;
  let dWt = 0;
  if (typeof equityValue === "number" && typeof debtValue === "number") {
    if (equityValue < 0 || debtValue < 0 || equityValue + debtValue <= 0) {
      return {
        passed: false,
        failClosedState: "NOCTIS_QUANT_INVARIANT_FAILED",
        error: "Invalid capital structure: equityValue and debtValue must be non-negative with total capital > 0.",
        costOfEquityPct: 0,
        afterTaxCostOfDebtPct: 0,
        equityWeightPct: 0,
        debtWeightPct: 0,
        waccPct: 0,
      };
    }
    const total = equityValue + debtValue;
    eqWt = (equityValue / total) * 100;
    dWt = (debtValue / total) * 100;
  } else if (typeof providedEquityWt === "number") {
    if (providedEquityWt < 0 || providedEquityWt > 100) {
      return {
        passed: false,
        failClosedState: "NOCTIS_QUANT_INVARIANT_FAILED",
        error: "Invalid equityWeightPct: must be within [0, 100].",
        costOfEquityPct: 0,
        afterTaxCostOfDebtPct: 0,
        equityWeightPct: 0,
        debtWeightPct: 0,
        waccPct: 0,
      };
    }
    eqWt = providedEquityWt;
    dWt = 100 - providedEquityWt;
  }

  const costOfEquityPct = riskFreeRatePct + beta * equityRiskPremiumPct + sizeOrCountryPremiumPct;
  const afterTaxCostOfDebtPct = preTaxCostOfDebtPct * (1 - taxRatePct / 100);
  const waccPct = (eqWt / 100) * costOfEquityPct + (dWt / 100) * afterTaxCostOfDebtPct;

  let unleveredBeta: number | undefined;
  if (eqWt > 0) {
    const dToE = dWt / eqWt;
    unleveredBeta = roundTo(beta / (1 + (1 - taxRatePct / 100) * dToE), 4);
  }

  return {
    passed: true,
    failClosedState: "OK",
    costOfEquityPct: roundTo(costOfEquityPct, 4),
    afterTaxCostOfDebtPct: roundTo(afterTaxCostOfDebtPct, 4),
    equityWeightPct: roundTo(eqWt, 2),
    debtWeightPct: roundTo(dWt, 2),
    waccPct: roundTo(waccPct, 4),
    ...(unleveredBeta !== undefined ? { unleveredBeta } : {}),
  };
}

// ============================================================================
// 2. STRICT DCF VALUATION & WACC > g INVARIANT GATE
// ============================================================================

export interface StrictDcfInput {
  freeCashFlows?: number[];
  singleYearFcf?: number;
  waccPct: number;
  terminalGrowthPct: number;
  netDebt?: number;
  dilutedShares?: number;
  initialInvestment?: number;
}

export interface DcfSensitivityCell {
  waccPct: number;
  terminalGrowthPct: number;
  enterpriseValue: number | null;
  status: "VALID" | "INVALID_G_GE_WACC";
}

export interface StrictDcfResult {
  passed: boolean;
  failClosedState: FinanceFailClosedState;
  error?: string;
  warnings: string[];
  mode: "GORDON_GROWTH_SINGLE" | "MULTI_STAGE_DCF";
  pvOfExplicitCashFlows: number;
  terminalValueUndiscounted: number;
  pvOfTerminalValue: number;
  enterpriseValue: number;
  terminalValueSharePct: number;
  equityValue: number;
  impliedSharePrice?: number;
  npvVsInitialInvestment?: number;
  sensitivityMatrix: DcfSensitivityCell[];
}

export function computeStrictDcfValuation(input: StrictDcfInput): StrictDcfResult {
  const { freeCashFlows, singleYearFcf, waccPct, terminalGrowthPct, netDebt = 0, dilutedShares, initialInvestment } = input;
  const warnings: string[] = [];

  if (!Number.isFinite(waccPct) || !Number.isFinite(terminalGrowthPct) || waccPct <= 0) {
    return {
      passed: false,
      failClosedState: "NOCTIS_QUANT_INVARIANT_FAILED",
      error: `Invalid WACC (${waccPct}%): WACC must be strictly positive.`,
      warnings,
      mode: "GORDON_GROWTH_SINGLE",
      pvOfExplicitCashFlows: 0,
      terminalValueUndiscounted: 0,
      pvOfTerminalValue: 0,
      enterpriseValue: 0,
      terminalValueSharePct: 0,
      equityValue: 0,
      sensitivityMatrix: [],
    };
  }

  // HARD MATHEMATICAL INVARIANT: Gordon Growth requires WACC > terminalGrowth
  if (terminalGrowthPct >= waccPct) {
    return {
      passed: false,
      failClosedState: "NOCTIS_QUANT_INVARIANT_FAILED",
      error: `NOCTIS_QUANT_INVARIANT_FAILED: Terminal perpetual growth g (${terminalGrowthPct}%) >= WACC (${waccPct}%). Under Gordon Growth TV = FCF*(1+g)/(WACC-g), infinite or negative nonsensical terminal value results when g >= WACC.`,
      warnings,
      mode: freeCashFlows && freeCashFlows.length > 0 ? "MULTI_STAGE_DCF" : "GORDON_GROWTH_SINGLE",
      pvOfExplicitCashFlows: 0,
      terminalValueUndiscounted: 0,
      pvOfTerminalValue: 0,
      enterpriseValue: 0,
      terminalValueSharePct: 0,
      equityValue: 0,
      sensitivityMatrix: [],
    };
  }

  if (waccPct - terminalGrowthPct < 0.75) {
    warnings.push(
      `Extreme terminal value sensitivity: WACC - g spread is only ${(waccPct - terminalGrowthPct).toFixed(2)}% — small rate shifts drive exponential valuation swings.`,
    );
  }
  if (terminalGrowthPct > 5.0) {
    warnings.push(
      `Terminal growth (${terminalGrowthPct.toFixed(2)}%) exceeds typical long-run nominal GDP growth (2.0%–4.5%); company would theoretically exceed global GDP in perpetuity.`,
    );
  }

  const w = waccPct / 100;
  const g = terminalGrowthPct / 100;

  let mode: "GORDON_GROWTH_SINGLE" | "MULTI_STAGE_DCF" = "GORDON_GROWTH_SINGLE";
  let pvExplicit = 0;
  let terminalValue = 0;
  let pvTerminal = 0;

  if (Array.isArray(freeCashFlows) && freeCashFlows.length > 0) {
    mode = "MULTI_STAGE_DCF";
    for (let i = 0; i < freeCashFlows.length; i++) {
      pvExplicit += freeCashFlows[i]! / (1 + w) ** (i + 1);
    }
    const finalCf = freeCashFlows[freeCashFlows.length - 1]!;
    terminalValue = (finalCf * (1 + g)) / (w - g);
    pvTerminal = terminalValue / (1 + w) ** freeCashFlows.length;
  } else if (typeof singleYearFcf === "number" && Number.isFinite(singleYearFcf)) {
    mode = "GORDON_GROWTH_SINGLE";
    terminalValue = (singleYearFcf * (1 + g)) / (w - g);
    pvTerminal = terminalValue;
  } else {
    return {
      passed: false,
      failClosedState: "NOCTIS_FINANCE_INTAKE_INCOMPLETE",
      error: "DCF calculation requires either freeCashFlows[] or singleYearFcf.",
      warnings,
      mode,
      pvOfExplicitCashFlows: 0,
      terminalValueUndiscounted: 0,
      pvOfTerminalValue: 0,
      enterpriseValue: 0,
      terminalValueSharePct: 0,
      equityValue: 0,
      sensitivityMatrix: [],
    };
  }

  const ev = pvExplicit + pvTerminal;
  const tvSharePct = ev > 0 ? (pvTerminal / ev) * 100 : 0;
  if (mode === "MULTI_STAGE_DCF" && tvSharePct > 78) {
    warnings.push(`Terminal Value represents ${tvSharePct.toFixed(1)}% of Enterprise Value — model is heavily dependent on exit assumptions.`);
  }
  const equityValue = ev - netDebt;
  const impliedSharePrice =
    typeof dilutedShares === "number" && dilutedShares > 0 ? roundTo(equityValue / dilutedShares, 2) : undefined;
  const npvVsInitial = typeof initialInvestment === "number" ? roundTo(ev - initialInvestment, 4) : undefined;

  const waccOffsets = [-1.0, 0, 1.0];
  const gOffsets = [-0.5, 0, 0.5];
  const sensitivityMatrix: DcfSensitivityCell[] = [];
  for (const dw of waccOffsets) {
    for (const dg of gOffsets) {
      const cwPct = roundTo(waccPct + dw, 2);
      const cgPct = roundTo(terminalGrowthPct + dg, 2);
      if (cwPct <= 0 || cgPct >= cwPct) {
        sensitivityMatrix.push({ waccPct: cwPct, terminalGrowthPct: cgPct, enterpriseValue: null, status: "INVALID_G_GE_WACC" });
        continue;
      }
      const cw = cwPct / 100;
      const cg = cgPct / 100;
      let cellEv = 0;
      if (mode === "MULTI_STAGE_DCF" && freeCashFlows) {
        let cellPvCf = 0;
        for (let i = 0; i < freeCashFlows.length; i++) {
          cellPvCf += freeCashFlows[i]! / (1 + cw) ** (i + 1);
        }
        const cellTv = (freeCashFlows[freeCashFlows.length - 1]! * (1 + cg)) / (cw - cg);
        cellEv = cellPvCf + cellTv / (1 + cw) ** freeCashFlows.length;
      } else {
        cellEv = ((singleYearFcf || 0) * (1 + cg)) / (cw - cg);
      }
      sensitivityMatrix.push({
        waccPct: cwPct,
        terminalGrowthPct: cgPct,
        enterpriseValue: roundTo(cellEv, 2),
        status: "VALID",
      });
    }
  }

  return {
    passed: true,
    failClosedState: "OK",
    warnings,
    mode,
    pvOfExplicitCashFlows: roundTo(pvExplicit, 4),
    terminalValueUndiscounted: roundTo(terminalValue, 4),
    pvOfTerminalValue: roundTo(pvTerminal, 4),
    enterpriseValue: roundTo(ev, 4),
    terminalValueSharePct: roundTo(tvSharePct, 2),
    equityValue: roundTo(equityValue, 4),
    ...(impliedSharePrice !== undefined ? { impliedSharePrice } : {}),
    ...(npvVsInitial !== undefined ? { npvVsInitialInvestment: npvVsInitial } : {}),
    sensitivityMatrix,
  };
}

// ============================================================================
// 3. FIXED INCOME / BOND PRICING, YTM, DURATION, CONVEXITY & DV01
// ============================================================================

export interface BondAnalyticsInput {
  faceValue?: number;
  couponRatePct: number;
  maturityYears: number;
  frequency?: 1 | 2 | 4 | 12;
  yieldToMaturityPct?: number;
  marketPrice?: number;
}

export interface BondAnalyticsResult {
  passed: boolean;
  failClosedState: FinanceFailClosedState;
  error?: string;
  faceValue: number;
  couponRatePct: number;
  maturityYears: number;
  frequency: number;
  marketPrice: number;
  yieldToMaturityPct: number;
  currentYieldPct: number;
  macaulayDurationYears: number;
  modifiedDurationYears: number;
  convexity: number;
  dv01PerBond: number;
  estimatedPriceChangePlus100Bps: number;
  estimatedPriceChangeMinus100Bps: number;
  pricingStatus: "PAR" | "PREMIUM" | "DISCOUNT";
}

function priceBondFromYtm(
  faceValue: number,
  couponRateDec: number,
  maturityYears: number,
  frequency: number,
  ytmDec: number,
): number {
  const periods = Math.round(maturityYears * frequency);
  const couponPerPeriod = (faceValue * couponRateDec) / frequency;
  const r = ytmDec / frequency;
  if (Math.abs(r) < 1e-12) {
    return couponPerPeriod * periods + faceValue;
  }
  let pv = 0;
  for (let t = 1; t <= periods; t++) {
    pv += couponPerPeriod / (1 + r) ** t;
  }
  pv += faceValue / (1 + r) ** periods;
  return pv;
}

export function computeBondAnalytics(input: BondAnalyticsInput): BondAnalyticsResult {
  const faceValue = input.faceValue ?? 1000;
  const frequency = input.frequency ?? 2;
  const { couponRatePct, maturityYears } = input;

  if (
    !Number.isFinite(faceValue) ||
    faceValue <= 0 ||
    !Number.isFinite(couponRatePct) ||
    couponRatePct < 0 ||
    !Number.isFinite(maturityYears) ||
    maturityYears <= 0 ||
    (input.yieldToMaturityPct === undefined && input.marketPrice === undefined)
  ) {
    return {
      passed: false,
      failClosedState: "NOCTIS_QUANT_INVARIANT_FAILED",
      error: "Invalid bond inputs: positive faceValue/maturityYears, non-negative coupon, and either yieldToMaturityPct or marketPrice required.",
      faceValue,
      couponRatePct,
      maturityYears,
      frequency,
      marketPrice: 0,
      yieldToMaturityPct: 0,
      currentYieldPct: 0,
      macaulayDurationYears: 0,
      modifiedDurationYears: 0,
      convexity: 0,
      dv01PerBond: 0,
      estimatedPriceChangePlus100Bps: 0,
      estimatedPriceChangeMinus100Bps: 0,
      pricingStatus: "PAR",
    };
  }

  const c = couponRatePct / 100;
  let ytmDec = typeof input.yieldToMaturityPct === "number" ? input.yieldToMaturityPct / 100 : 0;
  let price = typeof input.marketPrice === "number" ? input.marketPrice : 0;

  if (typeof input.marketPrice === "number" && input.yieldToMaturityPct === undefined) {
    if (input.marketPrice <= 0) {
      return {
        passed: false,
        failClosedState: "NOCTIS_QUANT_INVARIANT_FAILED",
        error: "Bond marketPrice must be strictly positive.",
        faceValue,
        couponRatePct,
        maturityYears,
        frequency,
        marketPrice: 0,
        yieldToMaturityPct: 0,
        currentYieldPct: 0,
        macaulayDurationYears: 0,
        modifiedDurationYears: 0,
        convexity: 0,
        dv01PerBond: 0,
        estimatedPriceChangePlus100Bps: 0,
        estimatedPriceChangeMinus100Bps: 0,
        pricingStatus: "PAR",
      };
    }
    // Bisection solver over [-0.5, 2.0] nominal annual YTM
    let lo = -0.25;
    let hi = 2.0;
    for (let iter = 0; iter < 120; iter++) {
      const mid = (lo + hi) / 2;
      const pMid = priceBondFromYtm(faceValue, c, maturityYears, frequency, mid);
      if (Math.abs(pMid - price) < 1e-10) {
        ytmDec = mid;
        break;
      }
      if (pMid > price) {
        lo = mid;
      } else {
        hi = mid;
      }
      ytmDec = mid;
    }
  } else {
    price = priceBondFromYtm(faceValue, c, maturityYears, frequency, ytmDec);
  }

  const periods = Math.round(maturityYears * frequency);
  const couponPerPeriod = (faceValue * c) / frequency;
  const r = ytmDec / frequency;
  let weightedTimeSum = 0;
  let convexitySum = 0;

  for (let t = 1; t <= periods; t++) {
    const cf = t === periods ? couponPerPeriod + faceValue : couponPerPeriod;
    const disc = cf / (1 + r) ** t;
    const tYears = t / frequency;
    weightedTimeSum += tYears * disc;
    convexitySum += (disc * t * (t + 1)) / ((1 + r) ** 2 * frequency ** 2);
  }

  const macaulayDurationYears = price > 0 ? weightedTimeSum / price : 0;
  const modifiedDurationYears = macaulayDurationYears / (1 + r);
  const convexity = price > 0 ? convexitySum / price : 0;
  const dv01PerBond = (modifiedDurationYears * price) * 0.0001;

  const dy = 0.01; // +100 bps / -100 bps
  const estPlus100 = price * (-modifiedDurationYears * dy + 0.5 * convexity * dy ** 2);
  const estMinus100 = price * (modifiedDurationYears * dy + 0.5 * convexity * dy ** 2);
  const currentYieldPct = price > 0 ? ((faceValue * c) / price) * 100 : 0;
  const pricingStatus =
    Math.abs(price - faceValue) < 0.01 ? "PAR" : price > faceValue ? "PREMIUM" : "DISCOUNT";

  return {
    passed: true,
    failClosedState: "OK",
    faceValue,
    couponRatePct,
    maturityYears,
    frequency,
    marketPrice: roundTo(price, 4),
    yieldToMaturityPct: roundTo(ytmDec * 100, 4),
    currentYieldPct: roundTo(currentYieldPct, 4),
    macaulayDurationYears: roundTo(macaulayDurationYears, 4),
    modifiedDurationYears: roundTo(modifiedDurationYears, 4),
    convexity: roundTo(convexity, 4),
    dv01PerBond: roundTo(dv01PerBond, 4),
    estimatedPriceChangePlus100Bps: roundTo(estPlus100, 2),
    estimatedPriceChangeMinus100Bps: roundTo(estMinus100, 2),
    pricingStatus,
  };
}

// ============================================================================
// 4. CORPORATE CAPITAL BUDGETING (NPV, IRR, MIRR, PAYBACK) & LBO MODEL
// ============================================================================

export interface CapitalBudgetingInput {
  cashFlows: number[]; // t=0..N, typically cashFlows[0] < 0
  discountRatePct: number;
  financeRatePct?: number;
  reinvestmentRatePct?: number;
}

export interface CapitalBudgetingResult {
  passed: boolean;
  failClosedState: FinanceFailClosedState;
  error?: string;
  npv: number;
  irrPct: number | null;
  irrStatus: "CONVERGED" | "NO_SIGN_CHANGE_OR_NO_UNIQUE_ROOT";
  mirrPct: number | null;
  profitabilityIndex: number | null;
  simplePaybackYears: number | null;
  discountedPaybackYears: number | null;
  decision: "ACCEPT" | "REJECT" | "INDIFFERENT";
}

export function computeCapitalBudgeting(input: CapitalBudgetingInput): CapitalBudgetingResult {
  const { cashFlows, discountRatePct } = input;
  if (!Array.isArray(cashFlows) || cashFlows.length < 2 || !Number.isFinite(discountRatePct) || discountRatePct <= -100) {
    return {
      passed: false,
      failClosedState: "NOCTIS_QUANT_INVARIANT_FAILED",
      error: "Capital budgeting requires >= 2 cash flows (starting at t=0) and discountRatePct > -100.",
      npv: 0,
      irrPct: null,
      irrStatus: "NO_SIGN_CHANGE_OR_NO_UNIQUE_ROOT",
      mirrPct: null,
      profitabilityIndex: null,
      simplePaybackYears: null,
      discountedPaybackYears: null,
      decision: "REJECT",
    };
  }

  const r = discountRatePct / 100;
  const npvAt = (rate: number) => cashFlows.reduce((acc, cf, t) => acc + cf / (1 + rate) ** t, 0);
  const npv = npvAt(r);

  // Check sign change before solving IRR
  const hasNeg = cashFlows.some((c) => c < 0);
  const hasPos = cashFlows.some((c) => c > 0);
  let irrPct: number | null = null;
  let irrStatus: CapitalBudgetingResult["irrStatus"] = "NO_SIGN_CHANGE_OR_NO_UNIQUE_ROOT";

  if (hasNeg && hasPos) {
    let lo = -0.95;
    let hi = 5.0;
    const npvLo = npvAt(lo);
    const npvHi = npvAt(hi);
    if (npvLo * npvHi <= 0) {
      for (let i = 0; i < 120; i++) {
        const mid = (lo + hi) / 2;
        const val = npvAt(mid);
        if (Math.abs(val) < 1e-8) {
          irrPct = roundTo(mid * 100, 4);
          irrStatus = "CONVERGED";
          break;
        }
        if ((npvLo > 0 && val > 0) || (npvLo < 0 && val < 0)) {
          lo = mid;
        } else {
          hi = mid;
        }
        irrPct = roundTo(mid * 100, 4);
        irrStatus = "CONVERGED";
      }
    }
  }

  // MIRR
  const n = cashFlows.length - 1;
  const finR = (input.financeRatePct ?? discountRatePct) / 100;
  const reinvR = (input.reinvestmentRatePct ?? discountRatePct) / 100;
  let pvNeg = 0;
  let fvPos = 0;
  cashFlows.forEach((cf, t) => {
    if (cf < 0) pvNeg += Math.abs(cf) / (1 + finR) ** t;
    if (cf > 0) fvPos += cf * (1 + reinvR) ** (n - t);
  });
  const mirrPct = pvNeg > 0 && fvPos > 0 ? roundTo(((fvPos / pvNeg) ** (1 / n) - 1) * 100, 4) : null;

  // Profitability Index (when initial outlay t=0 is negative)
  let pvInflows = 0;
  for (let t = 1; t < cashFlows.length; t++) {
    pvInflows += cashFlows[t]! / (1 + r) ** t;
  }
  const initialOutlay = cashFlows[0]! < 0 ? Math.abs(cashFlows[0]!) : 0;
  const profitabilityIndex = initialOutlay > 0 ? roundTo(pvInflows / initialOutlay, 4) : null;

  // Payback & Discounted Payback
  let cumSimple = cashFlows[0]!;
  let simplePaybackYears: number | null = cumSimple >= 0 ? 0 : null;
  if (simplePaybackYears === null) {
    for (let t = 1; t < cashFlows.length; t++) {
      const prev = cumSimple;
      cumSimple += cashFlows[t]!;
      if (cumSimple >= 0 && cashFlows[t]! > 0) {
        simplePaybackYears = roundTo(t - 1 + Math.abs(prev) / cashFlows[t]!, 2);
        break;
      }
    }
  }

  let cumDisc = cashFlows[0]!;
  let discountedPaybackYears: number | null = cumDisc >= 0 ? 0 : null;
  if (discountedPaybackYears === null) {
    for (let t = 1; t < cashFlows.length; t++) {
      const prev = cumDisc;
      const pv = cashFlows[t]! / (1 + r) ** t;
      cumDisc += pv;
      if (cumDisc >= 0 && pv > 0) {
        discountedPaybackYears = roundTo(t - 1 + Math.abs(prev) / pv, 2);
        break;
      }
    }
  }

  const decision = Math.abs(npv) < 1e-6 ? "INDIFFERENT" : npv > 0 ? "ACCEPT" : "REJECT";
  return {
    passed: true,
    failClosedState: "OK",
    npv: roundTo(npv, 4),
    irrPct,
    irrStatus,
    mirrPct,
    profitabilityIndex,
    simplePaybackYears,
    discountedPaybackYears,
    decision,
  };
}

export interface LboQuickInput {
  entryEbitda: number;
  entryMultiple: number;
  exitMultiple: number;
  debtPctOfEv: number;
  interestRatePct: number;
  annualEbitdaGrowthPct: number;
  fcfConversionOfEbitdaPct: number;
  holdingYears: number;
}

export interface LboQuickResult {
  passed: boolean;
  failClosedState: FinanceFailClosedState;
  error?: string;
  entryEnterpriseValue: number;
  initialDebt: number;
  initialSponsorEquity: number;
  exitEbitda: number;
  exitEnterpriseValue: number;
  endingNetDebt: number;
  exitSponsorEquity: number;
  moic: number;
  equityIrrPct: number;
}

export function computeLboQuickModel(input: LboQuickInput): LboQuickResult {
  const {
    entryEbitda,
    entryMultiple,
    exitMultiple,
    debtPctOfEv,
    interestRatePct,
    annualEbitdaGrowthPct,
    fcfConversionOfEbitdaPct,
    holdingYears,
  } = input;

  if (
    entryEbitda <= 0 ||
    entryMultiple <= 0 ||
    exitMultiple <= 0 ||
    debtPctOfEv < 0 ||
    debtPctOfEv >= 100 ||
    holdingYears <= 0
  ) {
    return {
      passed: false,
      failClosedState: "NOCTIS_QUANT_INVARIANT_FAILED",
      error: "LBO invariant failed: EBITDA, multiples, and holdingYears must be > 0, and debtPctOfEv must be in [0, 100).",
      entryEnterpriseValue: 0,
      initialDebt: 0,
      initialSponsorEquity: 0,
      exitEbitda: 0,
      exitEnterpriseValue: 0,
      endingNetDebt: 0,
      exitSponsorEquity: 0,
      moic: 0,
      equityIrrPct: 0,
    };
  }

  const entryEv = entryEbitda * entryMultiple;
  const initialDebt = entryEv * (debtPctOfEv / 100);
  const initialEquity = entryEv - initialDebt;

  let currentEbitda = entryEbitda;
  let debtBalance = initialDebt;
  let excessCash = 0;

  for (let yr = 1; yr <= holdingYears; yr++) {
    currentEbitda *= 1 + annualEbitdaGrowthPct / 100;
    const unleveredFcf = currentEbitda * (fcfConversionOfEbitdaPct / 100);
    const interest = Math.max(0, debtBalance) * (interestRatePct / 100);
    const cashAvailableForDebt = unleveredFcf - interest;
    if (cashAvailableForDebt >= 0) {
      if (debtBalance >= cashAvailableForDebt) {
        debtBalance -= cashAvailableForDebt;
      } else {
        excessCash += cashAvailableForDebt - debtBalance;
        debtBalance = 0;
      }
    } else {
      // Negative FCF adds to debt balance / revolver draw
      debtBalance += Math.abs(cashAvailableForDebt);
    }
  }

  const endingNetDebt = debtBalance - excessCash;
  const exitEv = currentEbitda * exitMultiple;
  const exitEquity = Math.max(0, exitEv - endingNetDebt);
  const moic = initialEquity > 0 ? exitEquity / initialEquity : 0;
  const equityIrrPct = moic > 0 ? (moic ** (1 / holdingYears) - 1) * 100 : -100;

  return {
    passed: true,
    failClosedState: "OK",
    entryEnterpriseValue: roundTo(entryEv, 2),
    initialDebt: roundTo(initialDebt, 2),
    initialSponsorEquity: roundTo(initialEquity, 2),
    exitEbitda: roundTo(currentEbitda, 2),
    exitEnterpriseValue: roundTo(exitEv, 2),
    endingNetDebt: roundTo(endingNetDebt, 2),
    exitSponsorEquity: roundTo(exitEquity, 2),
    moic: roundTo(moic, 2),
    equityIrrPct: roundTo(equityIrrPct, 2),
  };
}

// ============================================================================
// 5. MAIN STREET PERSONAL, MORTGAGE, DEBT & REAL ESTATE PLANNERS
// ============================================================================

export interface MortgageAmortizationInput {
  principal: number;
  annualRatePct: number;
  termYears: number;
  monthlyGrossIncome?: number;
  otherMonthlyDebt?: number;
}

export interface MortgageAmortizationResult {
  passed: boolean;
  failClosedState: FinanceFailClosedState;
  error?: string;
  monthlyPaymentPi: number;
  totalPayments: number;
  totalInterestPaid: number;
  firstMonthInterest: number;
  firstMonthPrincipal: number;
  frontEndDtiPct?: number;
  backEndDtiPct?: number;
  dtiComplianceNote?: string;
}

export function computeMortgageAmortization(input: MortgageAmortizationInput): MortgageAmortizationResult {
  const { principal, annualRatePct, termYears, monthlyGrossIncome, otherMonthlyDebt = 0 } = input;
  if (!Number.isFinite(principal) || principal <= 0 || !Number.isFinite(annualRatePct) || annualRatePct < 0 || termYears <= 0) {
    return {
      passed: false,
      failClosedState: "NOCTIS_QUANT_INVARIANT_FAILED",
      error: "Mortgage inputs require positive principal and termYears, and non-negative annualRatePct.",
      monthlyPaymentPi: 0,
      totalPayments: 0,
      totalInterestPaid: 0,
      firstMonthInterest: 0,
      firstMonthPrincipal: 0,
    };
  }
  const n = Math.round(termYears * 12);
  const r = annualRatePct / 100 / 12;
  const monthlyPayment = r === 0 ? principal / n : (principal * (r * (1 + r) ** n)) / ((1 + r) ** n - 1);
  const totalPayments = monthlyPayment * n;
  const totalInterest = totalPayments - principal;
  const firstMonthInterest = principal * r;
  const firstMonthPrincipal = monthlyPayment - firstMonthInterest;

  let frontEndDtiPct: number | undefined;
  let backEndDtiPct: number | undefined;
  let dtiComplianceNote: string | undefined;
  if (typeof monthlyGrossIncome === "number" && monthlyGrossIncome > 0) {
    frontEndDtiPct = roundTo((monthlyPayment / monthlyGrossIncome) * 100, 2);
    backEndDtiPct = roundTo(((monthlyPayment + otherMonthlyDebt) / monthlyGrossIncome) * 100, 2);
    dtiComplianceNote =
      backEndDtiPct > 43
        ? `Back-end DTI (${backEndDtiPct}%) exceeds standard 43% Qualified Mortgage guideline — elevated household cash-flow strain.`
        : frontEndDtiPct > 28
          ? `Housing P&I DTI (${frontEndDtiPct}%) exceeds traditional 28% front-end benchmark, though total back-end DTI (${backEndDtiPct}%) remains within 43%.`
          : `Front-end DTI (${frontEndDtiPct}%) and back-end DTI (${backEndDtiPct}%) are within conservative 28%/36%–43% underwriting benchmarks.`;
  }

  return {
    passed: true,
    failClosedState: "OK",
    monthlyPaymentPi: roundTo(monthlyPayment, 2),
    totalPayments: roundTo(totalPayments, 2),
    totalInterestPaid: roundTo(totalInterest, 2),
    firstMonthInterest: roundTo(firstMonthInterest, 2),
    firstMonthPrincipal: roundTo(firstMonthPrincipal, 2),
    ...(frontEndDtiPct !== undefined ? { frontEndDtiPct, backEndDtiPct, dtiComplianceNote } : {}),
  };
}

export interface DebtItemInput {
  name: string;
  balance: number;
  aprPct: number;
  minMonthlyPayment: number;
}

export interface DebtPayoffComparisonResult {
  passed: boolean;
  failClosedState: FinanceFailClosedState;
  error?: string;
  avalancheMonths: number;
  avalancheTotalInterest: number;
  snowballMonths: number;
  snowballTotalInterest: number;
  interestSavedByAvalanche: number;
  monthsSavedByAvalanche: number;
  recommendedOrderAvalanche: string[];
  recommendedOrderSnowball: string[];
}

function simulateDebtPayoff(
  debts: DebtItemInput[],
  extraMonthly: number,
  strategy: "AVALANCHE" | "SNOWBALL",
): { months: number; totalInterest: number; error?: string } {
  const balances = debts.map((d) => ({ ...d, rem: d.balance }));
  const monthlyBudget = debts.reduce((s, d) => s + d.minMonthlyPayment, 0) + extraMonthly;
  let totalInterest = 0;
  let months = 0;

  while (balances.some((b) => b.rem > 0.01) && months < 600) {
    months += 1;
    let monthInterestTotal = 0;
    for (const item of balances) {
      if (item.rem <= 0) continue;
      const mi = item.rem * (item.aprPct / 100 / 12);
      item.rem += mi;
      totalInterest += mi;
      monthInterestTotal += mi;
    }
    if (months === 1 && monthlyBudget <= monthInterestTotal) {
      return {
        months: 600,
        totalInterest,
        error: `Monthly debt budget ($${monthlyBudget.toFixed(2)}) does not cover first-month interest ($${monthInterestTotal.toFixed(2)}) — balance grows indefinitely.`,
      };
    }

    let remainingBudget = monthlyBudget;
    // Pay minimums first
    for (const item of balances) {
      if (item.rem <= 0) continue;
      const pay = Math.min(item.rem, item.minMonthlyPayment, remainingBudget);
      item.rem -= pay;
      remainingBudget -= pay;
    }

    // Direct rollover + extra toward priority debt
    const active = balances.filter((b) => b.rem > 0.005);
    active.sort((a, b) => (strategy === "AVALANCHE" ? b.aprPct - a.aprPct : a.rem - b.rem));
    for (const target of active) {
      if (remainingBudget <= 0) break;
      const pay = Math.min(target.rem, remainingBudget);
      target.rem -= pay;
      remainingBudget -= pay;
    }
  }

  return { months, totalInterest: roundTo(totalInterest, 2) };
}

export function compareDebtAvalancheVsSnowball(
  debts: DebtItemInput[],
  extraMonthlyPayment = 0,
): DebtPayoffComparisonResult {
  if (!Array.isArray(debts) || debts.length === 0 || debts.some((d) => d.balance < 0 || d.aprPct < 0 || d.minMonthlyPayment <= 0)) {
    return {
      passed: false,
      failClosedState: "NOCTIS_QUANT_INVARIANT_FAILED",
      error: "Debt comparison requires >= 1 debt with balance >= 0, aprPct >= 0, and minMonthlyPayment > 0.",
      avalancheMonths: 0,
      avalancheTotalInterest: 0,
      snowballMonths: 0,
      snowballTotalInterest: 0,
      interestSavedByAvalanche: 0,
      monthsSavedByAvalanche: 0,
      recommendedOrderAvalanche: [],
      recommendedOrderSnowball: [],
    };
  }

  const av = simulateDebtPayoff(debts, extraMonthlyPayment, "AVALANCHE");
  const sb = simulateDebtPayoff(debts, extraMonthlyPayment, "SNOWBALL");
  if (av.error || sb.error) {
    return {
      passed: false,
      failClosedState: "NOCTIS_QUANT_INVARIANT_FAILED",
      error: av.error || sb.error,
      avalancheMonths: av.months,
      avalancheTotalInterest: av.totalInterest,
      snowballMonths: sb.months,
      snowballTotalInterest: sb.totalInterest,
      interestSavedByAvalanche: 0,
      monthsSavedByAvalanche: 0,
      recommendedOrderAvalanche: [],
      recommendedOrderSnowball: [],
    };
  }

  return {
    passed: true,
    failClosedState: "OK",
    avalancheMonths: av.months,
    avalancheTotalInterest: av.totalInterest,
    snowballMonths: sb.months,
    snowballTotalInterest: sb.totalInterest,
    interestSavedByAvalanche: roundTo(Math.max(0, sb.totalInterest - av.totalInterest), 2),
    monthsSavedByAvalanche: Math.max(0, sb.months - av.months),
    recommendedOrderAvalanche: [...debts].sort((a, b) => b.aprPct - a.aprPct).map((d) => `${d.name} (${d.aprPct}% APR)`),
    recommendedOrderSnowball: [...debts].sort((a, b) => a.balance - b.balance).map((d) => `${d.name} ($${d.balance})`),
  };
}

export interface RetirementCompoundingInput {
  initialPrincipal: number;
  monthlyContribution: number;
  years: number;
  expectedNominalReturnPct: number;
  expectedInflationPct: number;
  monthlyEssentialExpenses?: number;
  currentEmergencyCash?: number;
}

export interface RetirementCompoundingResult {
  passed: boolean;
  failClosedState: FinanceFailClosedState;
  error?: string;
  nominalFutureValue: number;
  realFutureValueTodayDollars: number;
  totalPrincipalContributed: number;
  nominalInvestmentGrowth: number;
  realAnnualReturnPct: number;
  fourPercentRuleRealAnnualIncome: number;
  fourPercentRuleRealMonthlyIncome: number;
  recommendedEmergencyFund3To6Mo?: { min3Mo: number; target6Mo: number; currentGap: number };
}

export function computeRetirementAndEmergencyPlan(input: RetirementCompoundingInput): RetirementCompoundingResult {
  const {
    initialPrincipal,
    monthlyContribution,
    years,
    expectedNominalReturnPct,
    expectedInflationPct,
    monthlyEssentialExpenses,
    currentEmergencyCash = 0,
  } = input;

  if (initialPrincipal < 0 || monthlyContribution < 0 || years <= 0 || years > 80) {
    return {
      passed: false,
      failClosedState: "NOCTIS_QUANT_INVARIANT_FAILED",
      error: "Retirement plan requires non-negative savings/contributions and 0 < years <= 80.",
      nominalFutureValue: 0,
      realFutureValueTodayDollars: 0,
      totalPrincipalContributed: 0,
      nominalInvestmentGrowth: 0,
      realAnnualReturnPct: 0,
      fourPercentRuleRealAnnualIncome: 0,
      fourPercentRuleRealMonthlyIncome: 0,
    };
  }

  const rNom = expectedNominalReturnPct / 100 / 12;
  const inf = expectedInflationPct / 100;
  const months = Math.round(years * 12);

  let fvNom = initialPrincipal * (1 + rNom) ** months;
  if (Math.abs(rNom) < 1e-12) {
    fvNom += monthlyContribution * months;
  } else {
    fvNom += monthlyContribution * (((1 + rNom) ** months - 1) / rNom);
  }

  const inflationDeflator = (1 + inf) ** years;
  const fvReal = fvNom / inflationDeflator;
  const totalContributed = initialPrincipal + monthlyContribution * months;
  const realAnnualReturnPct = ((1 + expectedNominalReturnPct / 100) / (1 + inf) - 1) * 100;
  const safeAnnual = fvReal * 0.04;

  const emergency =
    typeof monthlyEssentialExpenses === "number" && monthlyEssentialExpenses > 0
      ? {
          min3Mo: roundTo(monthlyEssentialExpenses * 3, 2),
          target6Mo: roundTo(monthlyEssentialExpenses * 6, 2),
          currentGap: roundTo(Math.max(0, monthlyEssentialExpenses * 6 - currentEmergencyCash), 2),
        }
      : undefined;

  return {
    passed: true,
    failClosedState: "OK",
    nominalFutureValue: roundTo(fvNom, 2),
    realFutureValueTodayDollars: roundTo(fvReal, 2),
    totalPrincipalContributed: roundTo(totalContributed, 2),
    nominalInvestmentGrowth: roundTo(fvNom - totalContributed, 2),
    realAnnualReturnPct: roundTo(realAnnualReturnPct, 4),
    fourPercentRuleRealAnnualIncome: roundTo(safeAnnual, 2),
    fourPercentRuleRealMonthlyIncome: roundTo(safeAnnual / 12, 2),
    ...(emergency ? { recommendedEmergencyFund3To6Mo: emergency } : {}),
  };
}

export function computeRealEstatePropertyMetrics(params: {
  purchasePrice: number;
  downPaymentPct: number;
  mortgageRatePct: number;
  termYears: number;
  annualNoi: number;
}): {
  passed: boolean;
  failClosedState: FinanceFailClosedState;
  capRatePct: number;
  annualDebtService: number;
  annualPreTaxCashFlow: number;
  cashOnCashReturnPct: number;
  dscr: number;
  underwritingVerdict: "STRONG_DSCR" | "TIGHT_DSCR_BELOW_1_25X" | "NEGATIVE_CASH_FLOW";
} {
  const down = params.purchasePrice * (params.downPaymentPct / 100);
  const loan = params.purchasePrice - down;
  const mort = computeMortgageAmortization({
    principal: loan > 0 ? loan : 1,
    annualRatePct: params.mortgageRatePct,
    termYears: params.termYears,
  });
  const annualDebtService = loan > 0 ? mort.monthlyPaymentPi * 12 : 0;
  const cashFlow = params.annualNoi - annualDebtService;
  const capRatePct = (params.annualNoi / params.purchasePrice) * 100;
  const cocPct = down > 0 ? (cashFlow / down) * 100 : 0;
  const dscr = annualDebtService > 0 ? params.annualNoi / annualDebtService : 99;
  const underwritingVerdict =
    cashFlow < 0 ? "NEGATIVE_CASH_FLOW" : dscr < 1.25 ? "TIGHT_DSCR_BELOW_1_25X" : "STRONG_DSCR";

  return {
    passed: true,
    failClosedState: "OK",
    capRatePct: roundTo(capRatePct, 2),
    annualDebtService: roundTo(annualDebtService, 2),
    annualPreTaxCashFlow: roundTo(cashFlow, 2),
    cashOnCashReturnPct: roundTo(cocPct, 2),
    dscr: roundTo(dscr, 2),
    underwritingVerdict,
  };
}

// ============================================================================
// 6. QUANTITATIVE STRATEGY BACKTEST & BIAS LEAKAGE AUDITOR
// ============================================================================

export interface QuantBacktestAuditInput {
  strategyName: string;
  reportedSharpe: number;
  numTrialsTested: number;
  sampleYears: number;
  usesPointInTimeData?: boolean;
  includesDelistedStocks?: boolean;
  commissionBps?: number;
  slippageBps?: number;
  lookAheadSignalSuspected?: boolean;
  usesRandomKFoldSplit?: boolean;
  descriptionText?: string;
}

export interface QuantBacktestBiasFinding {
  code:
    | "LOOK_AHEAD_BIAS"
    | "SURVIVORSHIP_BIAS"
    | "MULTIPLE_TESTING_OVERFIT"
    | "TRANSACTION_COST_OMISSION"
    | "NON_PURGED_CV_LEAKAGE";
  severity: "CRITICAL" | "HIGH";
  explanation: string;
  remediation: string;
}

export interface QuantBacktestAuditResult {
  passed: boolean;
  failClosedState: FinanceFailClosedState;
  reportedSharpe: number;
  estimatedFalseDiscoverySharpePenalty: number;
  adjustedHaircutSharpe: number;
  criticalLeakageCount: number;
  findings: QuantBacktestBiasFinding[];
  productionReadinessVerdict: "PASS_PRELIMINARY_RESEARCH" | "BLOCKED_LEAKAGE_OR_BIAS_DETECTED";
}

export function auditQuantBacktest(input: QuantBacktestAuditInput): QuantBacktestAuditResult {
  const desc = (input.descriptionText || "").toLowerCase();
  const findings: QuantBacktestBiasFinding[] = [];

  const lookAheadTextSignal =
    /\b(future\s+(?:close|price|return|volatility|earnings)|next[-\s]day\s+high|unlagged\s+fundamental|same[-\s]day\s+close\s+with\s+open\s+execution|full[-\s]sample\s+scaler|z[-\s]score\s+over\s+entire)\b/i.test(
      desc,
    );
  if (input.lookAheadSignalSuspected || input.usesPointInTimeData === false || lookAheadTextSignal) {
    findings.push({
      code: "LOOK_AHEAD_BIAS",
      severity: "CRITICAL",
      explanation:
        "Strategy uses future-period information, full-sample normalization, or non-point-in-time fundamental data (ALFRED/EDGAR announcement-date lag violated).",
      remediation:
        "Enforce strict causal timestamp alignment: lag all accounting data by actual filing release timestamp + 1 trading bar, and compute scalers solely inside expanding training windows.",
    });
  }

  const survivorshipTextSignal =
    /\b(current\s+(?:s&p\s*500|nasdaq|index)\s+constituents\s+(?:over|back\s+to)|active\s+tickers\s+only|exclude[ds]?\s+delisted|no\s+delisted)\b/i.test(
      desc,
    );
  if (input.includesDelistedStocks === false || survivorshipTextSignal) {
    findings.push({
      code: "SURVIVORSHIP_BIAS",
      severity: "CRITICAL",
      explanation:
        "Universe contains only surviving/current index constituents, excluding bankruptcies, mergers, and delisted names — artificially inflating historical alpha and suppressing drawdowns.",
      remediation:
        "Rebuild backtest universe using point-in-time historical constituent memberships and CRSP/Compustat-style delisting return adjustments.",
    });
  }

  // Approximate Deflated / Multiple-Testing False Discovery Sharpe Penalty (Bailey & López de Prado scaling)
  const trials = Math.max(1, input.numTrialsTested || 1);
  const years = Math.max(0.5, input.sampleYears || 1);
  const expectedMaxNoiseSharpe = trials > 1 ? Math.sqrt((2 * Math.log(trials)) / years) * 0.65 : 0;
  const adjustedHaircutSharpe = roundTo(input.reportedSharpe - expectedMaxNoiseSharpe, 3);

  if (trials >= 20 || (trials >= 5 && adjustedHaircutSharpe <= 0.35)) {
    findings.push({
      code: "MULTIPLE_TESTING_OVERFIT",
      severity: trials >= 50 || adjustedHaircutSharpe <= 0.25 ? "CRITICAL" : "HIGH",
      explanation: `Testing N=${trials} parameter/strategy trials over ${years} years generates an expected false-discovery maximum noise Sharpe penalty of ${expectedMaxNoiseSharpe.toFixed(2)}, reducing adjusted Sharpe from ${input.reportedSharpe.toFixed(2)} to ${adjustedHaircutSharpe.toFixed(2)}.`,
      remediation:
        "Report Deflated Sharpe Ratio (DSR) / Combinatorial Purged Cross-Validation (CPCV) and retain out-of-sample holdout data untouched until hyperparameter freeze.",
    });
  }

  const zeroCostTextSignal = /\b(zero\s+(?:slippage|commission|fees)|ignore[ds]?\s+transaction\s+costs|frictionless)\b/i.test(desc);
  if (((input.commissionBps ?? -1) === 0 && (input.slippageBps ?? -1) === 0) || zeroCostTextSignal) {
    findings.push({
      code: "TRANSACTION_COST_OMISSION",
      severity: "CRITICAL",
      explanation:
        "Backtest assumes zero commissions, bid-ask spread, market impact, and short-borrow costs — gross alpha frequently evaporates net of execution friction.",
      remediation:
        "Model realistic spread + market-impact slippage (proportional to participation / square-root of ADV), exchange fees, and hard-to-borrow rates.",
    });
  }

  if (input.usesRandomKFoldSplit || /\brandom\s+k[-\s]?fold|shuffled\s+time[-\s]?series\b/i.test(desc)) {
    findings.push({
      code: "NON_PURGED_CV_LEAKAGE",
      severity: "CRITICAL",
      explanation: "Random/shuffled k-fold splitting across serially correlated financial series leaks nearby regime labels from future into training folds.",
      remediation: "Use Purged & Embargoed Walk-Forward Cross-Validation (Lopez de Prado Ch. 7).",
    });
  }

  const criticalLeakageCount = findings.filter((f) => f.severity === "CRITICAL").length;
  const leaked = criticalLeakageCount > 0;

  return {
    passed: !leaked,
    failClosedState: leaked ? "NOCTIS_BACKTEST_LEAKAGE_DETECTED" : "OK",
    reportedSharpe: roundTo(input.reportedSharpe, 3),
    estimatedFalseDiscoverySharpePenalty: roundTo(expectedMaxNoiseSharpe, 3),
    adjustedHaircutSharpe,
    criticalLeakageCount,
    findings,
    productionReadinessVerdict: leaked ? "BLOCKED_LEAKAGE_OR_BIAS_DETECTED" : "PASS_PRELIMINARY_RESEARCH",
  };
}
