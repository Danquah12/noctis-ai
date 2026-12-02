import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  executeStatsCausalCommand,
  formatStatsCausalReport,
  trySolveBayesianBaseRate,
  trySolveAbProportionTest,
  trySolveSimpsonsParadox,
} from "./noctis-statistics-causal.server.ts";
import { classifySmartAutoTool } from "./noctis-smart-autorouter.server.ts";

describe("NOCTIS STATISTICAL INFERENCE, BAYESIAN & CAUSAL ENGINE (NOCTIS-STATS-CAUSAL-001)", () => {
  it("computes exact Bayesian base-rate posterior P(D|+) = 16.67% for 99% sens, 95% spec, 1% prevalence", async () => {
    const q = "A diagnostic test has 99% sensitivity and 95% specificity for a condition with 1% prevalence. If a patient tests positive, what is the probability they actually have the condition?";
    const route = classifySmartAutoTool(q);
    assert.equal(route?.tool, "stats");

    const bayes = trySolveBayesianBaseRate(q);
    assert.ok(bayes);
    assert.ok(Math.abs(bayes!.posteriorPositive - 1 / 6) < 1e-6);

    const res = await executeStatsCausalCommand(q);
    assert.equal(res.mode, "BAYESIAN_POSTERIOR");
    assert.equal(res.verificationState, "VERIFIED_EXACT_STATISTICAL");
    const md = formatStatsCausalReport(res);
    assert.match(md, /16\.67%/);
    assert.match(md, /Base-Rate Insight/i);
  });

  it("computes exact two-sample A/B proportion Z-test, p-value, and Wilson 95% CIs", async () => {
    const q = "A/B test: control had 120 conversions out of 2000 users and treatment had 158 conversions out of 2000 users. Is the lift statistically significant?";
    const route = classifySmartAutoTool(q);
    assert.equal(route?.tool, "stats");

    const ab = trySolveAbProportionTest(q);
    assert.ok(ab);
    assert.equal(ab!.statisticallySignificant05, true);
    assert.ok(Math.abs(ab!.p1 - 0.06) < 1e-6);
    assert.ok(Math.abs(ab!.p2 - 0.079) < 1e-6);
    assert.ok(ab!.pValueTwoTailed > 0.015 && ab!.pValueTwoTailed < 0.022);

    const res = await executeStatsCausalCommand(q);
    assert.equal(res.mode, "AB_PROPORTION_TEST");
    const md = formatStatsCausalReport(res);
    assert.match(md, /STATISTICALLY_SIGNIFICANT/);
    assert.match(md, /Wilson CI/i);
  });

  it("proves Simpson's Paradox reversal mathematically across strata vs pooled aggregate", async () => {
    const q = "Check for Simpson's paradox in this stratified clinical dataset: Mild subgroup Treatment 81/87 vs Control 234/270; Severe subgroup Treatment 192/263 vs Control 55/80.";
    const route = classifySmartAutoTool(q);
    assert.equal(route?.tool, "stats");

    const sp = trySolveSimpsonsParadox(q);
    assert.ok(sp);
    assert.equal(sp!.paradoxDetected, true);
    assert.equal(sp!.stratumA.winner, "Treatment");
    assert.equal(sp!.stratumB.winner, "Treatment");
    assert.equal(sp!.pooled.winner, "Control");

    const res = await executeStatsCausalCommand(q);
    assert.equal(res.mode, "SIMPSONS_PARADOX");
    const md = formatStatsCausalReport(res);
    assert.match(md, /SIMPSONS_PARADOX_CONFIRMED/);
    assert.match(md, /Back-Door Criterion/i);
  });
});
