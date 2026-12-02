import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  computeBlackScholes,
  executeQuantFinanceCommand,
  formatQuantFinanceReport,
} from "./noctis-quant-finance.server.ts";
import { classifySmartAutoTool } from "./noctis-smart-autorouter.server.ts";

describe("NOCTIS QUANTITATIVE FINANCE ENGINE (NOCTIS-FINANCE-QUANT-001)", () => {
  it("computes exact Black-Scholes Call/Put prices, Greeks, and machine-precision Put-Call Parity", () => {
    const q = "Calculate the Black-Scholes European call and put price and Greeks for spot price $100, strike price $100, maturity 1 year, risk-free rate 5%, and volatility 20%";
    assert.equal(classifySmartAutoTool(q)?.tool, "finance");

    const bs = computeBlackScholes(100, 100, 1, 0.05, 0.2);
    assert.ok(Math.abs(bs.callPrice - 10.4506) < 0.002);
    assert.ok(Math.abs(bs.putPrice - 5.5735) < 0.002);
    assert.ok(Math.abs(bs.callDelta - 0.6368) < 0.002);
    assert.ok(bs.parityResidual < 1e-12);

    const res = executeQuantFinanceCommand(q)!;
    assert.equal(res.mode, "BLACK_SCHOLES_GREEKS");
    const md = formatQuantFinanceReport(res);
    assert.match(md, /10\.4506/);
    assert.match(md, /5\.5735/);
    assert.match(md, /Put-Call Parity/i);
  });

  it("computes exact DCF Enterprise Value, NPV, and WACC x Growth sensitivity matrix", () => {
    const q = "Run a DCF valuation with cash flows 100, 120, 140, 160, 180, WACC 10%, terminal growth 3%, and initial investment $1500";
    assert.equal(classifySmartAutoTool(q)?.tool, "finance");

    const res = executeQuantFinanceCommand(q)!;
    assert.equal(res.mode, "DCF_VALUATION_NPV");
    assert.ok(res.dcf);
    assert.ok(res.dcf!.enterpriseValue > 2100 && res.dcf!.enterpriseValue < 2200);
    assert.ok(res.dcf!.npv! > 600);
    const md = formatQuantFinanceReport(res);
    assert.match(md, /Sensitivity Matrix/i);
    assert.match(md, /ACCEPT \(NPV > 0\)/);
  });

  it("does not misparse trailing 's' in preceding words (e.g. 'achieves 62%') as Spot S in chained prompts", () => {
    const q =
      "A vendor claims a heat engine operating between 600 K and 300 K achieves 62% thermal efficiency — audit this claim, and price a 1-year European call option with S=100, K=105, r=5%, sigma=20%.";
    const res = executeQuantFinanceCommand(q)!;
    assert.ok(res);
    assert.equal(res.mode, "BLACK_SCHOLES_GREEKS");
    assert.equal(res.blackScholes!.S, 100);
    assert.equal(res.blackScholes!.K, 105);
    assert.equal(res.blackScholes!.T, 1);
    assert.ok(Math.abs(res.blackScholes!.r - 0.05) < 1e-9);
    assert.ok(Math.abs(res.blackScholes!.sigma - 0.2) < 1e-9);
    // Exact BSM for S=100, K=105, T=1, r=5%, sigma=20%: Call ≈ $8.0214, Put ≈ $7.9004
    assert.ok(Math.abs(res.blackScholes!.callPrice - 8.0214) < 0.002);
    assert.ok(Math.abs(res.blackScholes!.putPrice - 7.9004) < 0.002);
    const md = formatQuantFinanceReport(res);
    assert.match(md, /-\$0\.\d{4}\/day/);
    assert.doesNotMatch(md, /\$-0\./);
  });
});
