import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const runner = fileURLToPath(new URL("./run-noctis-official-hf-eval.ts", import.meta.url));
const stub = String.raw`
let inference = 0;
globalThis.fetch = async (input, opts) => {
  const url = new URL(input);
  if (opts?.redirect !== "error") throw new Error("Missing redirect guard");
  if (url.hostname === "datasets-server.huggingface.co") {
    const dataset = url.searchParams.get("dataset");
    const count = Number(url.searchParams.get("length"));
    const rows = Array.from({length: count}, (_, i) => ({
      row_idx: i,
      row: dataset === "HuggingFaceH4/MATH-500"
        ? {problem: "MATH " + i, answer: "12"}
        : dataset === "openai/openai_humaneval"
          ? {task_id: "HumanEval/" + i, test: "NEVER EXECUTE"}
          : {question: "ARC " + i, choices: {label: ["A","B"], text: ["one","two"]}, answerKey: "B"},
    }));
    if (process.env.TEST_BAD_DATASET === "1") rows.pop();
    return Response.json({rows});
  }
  if (url.href !== "https://example.invalid/api/noctis" || opts?.method !== "POST") throw new Error("Unexpected request");
  const prompt = JSON.parse(opts.body).turns[0].content;
  if (!/MATH \d|ARC \d/.test(prompt)) throw new Error("Unexpected inference task");
  inference++;
  if (inference === 1) return Response.json({status: "success", cleanText: "12 is tempting.\nFinal Answer: 112", model: "claimed-owned-model"});
  if (inference === 2) return Response.json({error: "backend failed"}, {status: 502});
  if (inference === 3) return Response.json({error: "backend failed"});
  if (inference === 4) return new Response("not json");
  return Response.json({status:"success", cleanText: prompt.includes("MATH ") ? "Final Answer: 12" : "Final Answer: (B)"});
};
`;

function run(t, overrides = {}, mock = stub) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "noctis-eval-test-"));
  t.after(() => fs.rmSync(cwd, {recursive:true, force:true}));
  // Drop all real environment credentials; even the mock opt-in cannot call a real provider.
  const env = { PATH: process.env.PATH ?? "", SystemRoot: process.env.SystemRoot ?? "",
    NOCTIS_EVAL_URL: "https://example.invalid/api/noctis", ...overrides };
  const result = spawnSync(process.execPath, [
    "--experimental-strip-types", "--import", "data:text/javascript," + encodeURIComponent(mock), runner,
  ], {cwd, env, encoding:"utf8", timeout:20_000});
  if (result.error) throw result.error;
  return {result,cwd};
}
test("runner blocks without explicit opt-in before any network request", t => {
  const {result,cwd} = run(t, {}, "globalThis.fetch = () => { throw new Error('UNEXPECTED_FETCH'); };");
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Live evaluation not authorized/);
  assert.doesNotMatch(result.stderr, /UNEXPECTED_FETCH/);
  assert.equal(fs.existsSync(path.join(cwd,"data")), false);
});
test("runner rejects unsafe endpoint format before network", t => {
  const {result} = run(t, {NOCTIS_EVAL_APPROVED:"1", NOCTIS_EVAL_URL:"http://example.invalid/api/noctis"},
    "globalThis.fetch = () => { throw new Error('UNEXPECTED_FETCH'); };");
  assert.equal(result.status, 1);
  assert.match(result.stderr, /explicit HTTPS/);
  assert.doesNotMatch(result.stderr, /UNEXPECTED_FETCH/);
});
test("runner refuses incomplete public dataset coverage", t => {
  const {result,cwd} = run(t, {NOCTIS_EVAL_APPROVED:"1", TEST_BAD_DATASET:"1"});
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Dataset coverage or ordering mismatch/);
  assert.equal(fs.existsSync(path.join(cwd,"data")), false);
});
test("mocked route grades final answers, records errors and never claims overall or model score", t => {
  const {result,cwd} = run(t, {NOCTIS_EVAL_APPROVED:"1"});
  assert.equal(result.status, 0, result.stderr);
  const files = fs.readdirSync(path.join(cwd,"data"));
  assert.equal(files.length, 1);
  const report = JSON.parse(fs.readFileSync(path.join(cwd,"data",files[0]),"utf8"));
  assert.equal(report.total, 40);
  assert.equal(report.measured, 27);
  assert.equal(report.passed, 26);
  assert.equal(report.unmeasured, 13);
  assert.equal(report.scorePct, null);
  assert.equal(report.measuredSubsetPct, 96.3);
  assert.equal(report.modelOwnershipVerified, false);
  assert.equal(report.independentHeldoutVerified, false);
  assert.equal(report.attribution, "application_route_only_actual_model_unverified");
  assert.equal(report.byBenchmark["openai/openai_humaneval"].unmeasured, 10);
  assert.equal(report.records.find(r => r.id === "MATH500-1").outcome, "no_match");
  assert.equal(report.records.find(r => r.id === "MATH500-2").reason, "http_error");
  assert.equal(report.records.find(r => r.id === "MATH500-3").reason, "invalid_application_response");
  assert.equal(report.records.find(r => r.id === "MATH500-4").reason, "invalid_json");
  assert.match(report.records.find(r => r.id === "MATH500-1").responseSha256, /^[0-9a-f]{64}$/);
  assert.equal(report.datasets.every(d => d.sourceRevisionPinned === false && /^[0-9a-f]{64}$/.test(d.rowSnapshotSha256)), true);
  assert.doesNotMatch(JSON.stringify(report), /claimed-owned-model|NEVER EXECUTE/);
});
