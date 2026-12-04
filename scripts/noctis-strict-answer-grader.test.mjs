import test from "node:test";
import assert from "node:assert/strict";
import { finalAnswer, gradeMath, gradeChoice, summarizeGrades } from "./noctis-strict-answer-grader.mjs";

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
