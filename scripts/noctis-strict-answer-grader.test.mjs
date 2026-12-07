import test from "node:test";
import assert from "node:assert/strict";
import { finalAnswer, gradeMath, gradeMathRational, gradeChoice, summarizeGrades } from "./noctis-strict-answer-grader.mjs";

test("requires a single explicit final line", () => {
  assert.equal(finalAnswer("Work here.\nFinal Answer: 42"), "42");
  assert.equal(finalAnswer("42"), null);
  assert.equal(finalAnswer("Final Answer: 42\nMore text"), null);
});
test("rejects multiple and contradictory final markers", () => {
  assert.equal(finalAnswer("Final Answer: 42\nFinal Answer: 43"), null);
  assert.equal(finalAnswer("Final Answer: 42; Final Answer: 43"), null);
});
test("hidden reasoning cannot supply the final answer", () => {
  assert.equal(finalAnswer("<think>Final Answer: 42</think>"), null);
  assert.equal(finalAnswer("<think>Final Answer: 42</think>\nFinal Answer: 43"), "43");
  assert.equal(finalAnswer("<think>\nFinal Answer: 42"), null);
});
test("gold numeric substring in a wrong final answer does not pass", () => {
  assert.equal(gradeMath("Final Answer: 112", ["12"]), "no_match");
  assert.equal(gradeMath("12 was considered.\nFinal Answer: 112", ["12"]), "no_match");
});
test("math equality is strict, including sign and case", () => {
  assert.equal(gradeMath("Final Answer: -2", ["2"]), "no_match");
  assert.equal(gradeMath("Final Answer: X", ["x"]), "no_match");
  assert.equal(gradeMath("Final Answer: 0.5", ["1/2"]), "no_match");
  assert.equal(gradeMath("Final Answer: 0.5", ["1/2", "0.5"]), "pass");
});
test("math reference errors abort grading", () => {
  assert.throws(() => gradeMath("Final Answer: 2", []));
  assert.throws(() => gradeMath("Final Answer: 2", [""]));
});
test("choice must match explicit final label, not incidental correct text", () => {
  assert.equal(gradeChoice("B is tempting.\nFinal Answer: (A)", ["A","B"], "B"), "no_match");
  assert.equal(gradeChoice("The correct option B appears in the explanation.", ["A","B"], "B"), "invalid_format");
  assert.equal(gradeChoice("Final Answer: (b)", ["A","B"], "B"), "pass");
});
test("choice supports numeric labels and rejects ambiguous selections", () => {
  assert.equal(gradeChoice("Final Answer: (2)", ["1","2","3"], "2"), "pass");
  assert.equal(gradeChoice("Final Answer: 2 or 3", ["1","2","3"], "2"), "invalid_format");
  assert.equal(gradeChoice("Final Answer: 4", ["1","2","3"], "2"), "invalid_format");
});
test("choice reference must be valid", () => {
  assert.throws(() => gradeChoice("Final Answer: A", ["A","A"], "A"));
  assert.throws(() => gradeChoice("Final Answer: A", ["A","B"], "C"));
});
test("partial evaluation has no full benchmark score", () => {
  const summary = summarizeGrades([
    {id:"1",benchmark:"math",outcome:"pass"},
    {id:"2",benchmark:"math",outcome:"no_match"},
    {id:"3",benchmark:"code",outcome:"unmeasured"},
  ]);
  assert.equal(summary.total, 3);
  assert.equal(summary.measured, 2);
  assert.equal(summary.unmeasured, 1);
  assert.equal(summary.scorePct, null);
  assert.equal(summary.measuredSubsetPct, 50);
  assert.equal(summary.byBenchmark.code.scorePct, null);
  assert.equal(summary.byBenchmark.math.scorePct, 50);
});
test("invalid format counts as measured failure; complete set has score", () => {
  const summary = summarizeGrades([
    {id:"1",benchmark:"math",outcome:"pass"},
    {id:"2",benchmark:"math",outcome:"invalid_format"},
  ]);
  assert.equal(summary.scorePct, 50);
});
test("duplicate, invalid and empty benchmark records fail closed", () => {
  const r = {id:"1",benchmark:"math",outcome:"pass"};
  assert.throws(() => summarizeGrades([r,r]));
  assert.throws(() => summarizeGrades([{...r,outcome:"maybe"}]));
  assert.throws(() => summarizeGrades([]));
});

test("bounded rational grading accepts exact equivalent numeric literals", () => {
  for (const [answer, gold] of [
    ["0.5", "1/2"], ["2/4", "0.50"], ["-\\frac{2}{4}", "-0.5"],
    ["\\dfrac{1}{-2}", "-.5"], ["+12.000", "24/2"], ["0/3", "-0.0"],
    ["9007199254740993/3", "3002399751580331"],
  ]) assert.equal(gradeMathRational("Final Answer: " + answer, [gold]), "pass");
});
test("rational grading rejects near misses and unsupported expression equivalence", () => {
  for (const [answer, gold] of [
    ["0.3333333333333333", "1/3"], ["9007199254740993", "9007199254740992"],
    ["1/0", "1"], ["0/0", "0"], ["2+2", "4"], ["2^3", "8"],
    ["50%", "0.5"], ["12 cm", "12"], ["1e10000000", "1"],
    ["0".repeat(129) + "1", "1"], ["\\frac{1}{2} or 2", "0.5"],
  ]) assert.equal(gradeMathRational("Final Answer: " + answer, [gold]), "no_match");
});
test("rational mode preserves strict reference and final-answer checks", () => {
  assert.equal(gradeMathRational("Final Answer: x^2", ["x^2"]), "pass");
  assert.equal(gradeMathRational("Final Answer: 1/2\nFinal Answer: 0.5", ["0.5"]), "invalid_format");
  assert.throws(() => gradeMathRational("Final Answer: 1/2", []));
});


// Synthetic records only; these fixtures are not model outputs.
import { compareRecordedGrades } from "./noctis-strict-answer-grader.mjs";
const hash = "a".repeat(64);
function comparisonFixture(outcomes = ["pass", "no_match", "unmeasured"]) {
  const records = outcomes.map((outcome, i) => ({
    id: "case-" + i, benchmark: ["math", "science", "code"][i], outcome,
    ...(i < 2 ? { promptSha256: hash } : {}),
    ...(outcome !== "unmeasured" ? { responseSha256: hash } : {}),
  }));
  return {
    schema: "NOCTIS-STRICT-PUBLIC-EVAL-v3",
    attribution: "application_route_only_actual_model_unverified",
    grading: "exact_final_answer_or_bounded_rational_equivalence_not_general_symbolic",
    datasets: records.map(r => ({ dataset: r.benchmark, config: "default",
      split: "test", offset: 0, count: 1, rowSnapshotSha256: hash,
      approvedSnapshotSha256: hash, snapshotPinMatched: true })),
    records, ...summarizeGrades(records),
  };
}
test("paired comparison reports gains and regressions without a full delta for missing code", () => {
  const a = comparisonFixture(), b = comparisonFixture(["no_match", "pass", "unmeasured"]);
  const c = compareRecordedGrades(a, b);
  assert.equal(c.improved, 1);
  assert.equal(c.regressed, 1);
  assert.equal(c.pairedMeasured, 2);
  assert.equal(c.neitherMeasured, 1);
  assert.equal(c.fullDeltaPercentagePoints, null);
  assert.equal(c.pairedSubsetDeltaPercentagePoints, 0);
  assert.equal(c.modelImprovementVerified, false);
});
test("asymmetric missing responses do not count as model gains or losses", () => {
  const a = comparisonFixture(), b = comparisonFixture(["unmeasured", "pass", "unmeasured"]);
  const c = compareRecordedGrades(a, b);
  assert.equal(c.baselineOnlyMeasured, 1);
  assert.equal(c.improved, 1);
  assert.equal(c.pairedMeasured, 1);
  assert.equal(c.pairedSubsetDeltaPercentagePoints, 100);
  assert.equal(c.fullDeltaPercentagePoints, null);
  const reverse = compareRecordedGrades(b, a);
  assert.equal(reverse.candidateOnlyMeasured, 1);
  assert.equal(reverse.regressed, 1);
});
test("comparison rejects different grading versions, snapshots, prompts and case identities", () => {
  const a = comparisonFixture();
  for (const mutate of [
    b => { b.schema = "NOCTIS-STRICT-PUBLIC-EVAL-v2"; },
    b => { b.datasets[0].rowSnapshotSha256 = b.datasets[0].approvedSnapshotSha256 = "b".repeat(64); },
    b => { b.records[0].promptSha256 = "b".repeat(64); },
    b => { b.records[0].id = "replacement"; },
    b => { b.datasets[0].snapshotPinMatched = false; },
  ]) {
    const b = comparisonFixture(); mutate(b);
    assert.throws(() => compareRecordedGrades(a, b));
  }
});
test("comparison rejects inconsistent totals, missing records and measured evidence", () => {
  const a = comparisonFixture();
  for (const mutate of [
    b => { b.passed = 9; },
    b => { b.records.pop(); Object.assign(b, summarizeGrades(b.records)); },
    b => { delete b.records[0].responseSha256; },
    b => { b.records[1].id = b.records[0].id; },
  ]) {
    const b = comparisonFixture(); mutate(b);
    assert.throws(() => compareRecordedGrades(a, b));
  }
});
test("no common measured outcomes means no delta, not zero improvement", () => {
  const a = comparisonFixture(["unmeasured", "unmeasured", "unmeasured"]);
  const b = comparisonFixture();
  const c = compareRecordedGrades(a, b);
  assert.equal(c.pairedMeasured, 0);
  assert.equal(c.pairedSubsetDeltaPercentagePoints, null);
  assert.equal(c.fullDeltaPercentagePoints, null);
});
