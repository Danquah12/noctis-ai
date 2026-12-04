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
import { handleNaturalSpecialistClinicalQuery } from "./noctis-specialist-router.ts";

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

  it("detects implicit Simpson's Paradox with 6 fractions (overall + 4 strata), computes Mantel-Haenszel OR, and flags headline sample-size discrepancy", async () => {
    const q =
      "In an observational study of two hospitals, Treatment A has a 78% overall survival rate (780/1000) vs Treatment B's 83% (830/1000). However, among mild cases Treatment A has 93% survival (81/87) vs B's 87% (234/270), and among severe cases Treatment A has 73% survival (192/263) vs B's 69% (55/80). Does this observational dataset support a causal conclusion that Treatment B is superior?";
    const route = classifySmartAutoTool(q);
    assert.equal(route?.tool, "stats");

    const sp = trySolveSimpsonsParadox(q);
    assert.ok(sp, "Must detect Simpson's Paradox even without the literal phrase 'Simpson'");
    assert.equal(sp!.paradoxDetected, true);
    assert.deepEqual(sp!.armNames, ["Treatment A", "Treatment B"]);
    assert.equal(sp!.stratumA.treatCount.x, 81);
    assert.equal(sp!.stratumA.treatCount.n, 87);
    assert.equal(sp!.stratumB.ctrlCount.x, 55);
    assert.equal(sp!.stratumB.ctrlCount.n, 80);
    assert.equal(sp!.reportedHeadline?.discrepancyDetected, true);
    assert.ok(sp!.crudeOddsRatio < 1, "Crude OR must favor Treatment B (< 1)");
    assert.ok(sp!.mantelHaenszelOddsRatio > 1, "Mantel-Haenszel stratified OR must flip to favor Treatment A (> 1)");

    const res = await executeStatsCausalCommand(q);
    assert.equal(res.mode, "SIMPSONS_PARADOX");
    assert.equal(res.verificationState, "VERIFIED_EXACT_STATISTICAL");
    const md = formatStatsCausalReport(res);
    assert.match(md, /SIMPSONS_PARADOX_CONFIRMED/);
    assert.match(md, /75\.1%/);
    assert.match(md, /22\.9%/);
    assert.match(md, /Sample-Size \/ Count Discrepancy Detected/);
    assert.match(md, /OR_MH/);
  });

  it("NEVER lets Hypertensive Crisis triage hijack hospital study fractions (240/350) and detects numerator discrepancy + Mantel-Haenszel OR", async () => {
    const q =
      "Hospital study results: Treatment A succeeds 240/350 overall vs Treatment B 273/350 overall. Stratified by severity: Mild — A succeeds 81/87, B succeeds 234/270; Severe — A succeeds 192/263, B succeeds 55/80. Which treatment is better, compute the Mantel-Haenszel odds ratio and Wilson 95% CIs, and check if the subgroup sample sizes add up to the headline totals.";
    // 1. Clinical specialist router MUST NOT hijack 240/350 as blood pressure!
    assert.equal(handleNaturalSpecialistClinicalQuery(q), null);

    // 2. Smart auto-router MUST route directly to stats
    const route = classifySmartAutoTool(q);
    assert.equal(route?.tool, "stats");

    // 3. Simpson's Paradox + numerator discrepancy (81+192=273 != 240; 234+55=289 != 273) + OR_MH verified
    const res = await executeStatsCausalCommand(q);
    assert.equal(res.mode, "SIMPSONS_PARADOX");
    assert.equal(res.simpsons?.paradoxDetected, true);
    assert.equal(res.simpsons?.reportedHeadline?.discrepancyDetected, true);
    const md = formatStatsCausalReport(res);
    assert.match(md, /SIMPSONS_PARADOX_CONFIRMED/);
    assert.match(md, /OR_MH/);
    assert.match(md, /273\/350/);
    assert.match(md, /289\/350/);
  });
});
