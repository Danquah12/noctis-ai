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
});
