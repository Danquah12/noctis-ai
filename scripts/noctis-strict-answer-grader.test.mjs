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
