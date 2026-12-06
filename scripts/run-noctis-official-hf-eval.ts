/**
 * Public application-route smoke evaluation, not a foundation-model benchmark.
 * Text grading is deliberately conservative. HumanEval remains unmeasured
 * until an independently validated isolated runner is available.
 *
 * The prior historical report is retained unchanged. No external calls occur
 * without an explicit operator acknowledgement AND an explicit endpoint.
 */
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { gradeMathRational, gradeChoice, summarizeGrades } from "./noctis-strict-answer-grader.mjs";

const HF_BASE = "https://datasets-server.huggingface.co/rows";
const sha256 = (value: string) => createHash("sha256").update(value, "utf8").digest("hex");
type Row = Record<string, any>;
type Outcome = "pass" | "no_match" | "invalid_format" | "unmeasured";
type RecordResult = {
  id: string;
  benchmark: string;
  outcome: Outcome;
  reason?: string;
  ms?: number;
  status?: number;
  promptSha256?: string;
  responseSha256?: string;
};
const suites = [
  { name: "HuggingFaceH4/MATH-500", config: "default", count: 15 },
  { name: "openai/openai_humaneval", config: "openai_humaneval", count: 10 },
  { name: "allenai/ai2_arc", config: "ARC-Challenge", count: 15 },
] as const;

function approvedEndpoint() {
  if (process.env.NOCTIS_EVAL_APPROVED !== "1" || !process.env.NOCTIS_EVAL_URL) {
    throw new Error("Live evaluation not authorized: explicit approval and NOCTIS_EVAL_URL required. No network requests made.");
  }
  const url = new URL(process.env.NOCTIS_EVAL_URL);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (!(url.protocol === "https:" || (local && url.protocol === "http:")) ||
      url.pathname !== "/api/noctis" || url.username || url.password || url.search || url.hash) {
    throw new Error("Use an explicit HTTPS /api/noctis endpoint (HTTP only on loopback), without credentials, query or fragment.");
  }
  return url.href;
}

// The operator must obtain these hashes from a separately reviewed, frozen
// public snapshot. This checks exact serialized row content, not license,
// source authenticity, upstream revision, or held-out independence.
function approvedSnapshotPins(): Record<string, string> {
  let pins: unknown;
  try { pins = JSON.parse(process.env.NOCTIS_EVAL_SNAPSHOT_PINS ?? ""); }
  catch { throw new Error("Explicit reviewed dataset snapshot pins required"); }
  if (!pins || typeof pins !== "object" || Array.isArray(pins) ||
      Object.keys(pins).length !== suites.length) {
    throw new Error("Explicit reviewed dataset snapshot pins required");
  }
  const map = pins as Record<string, unknown>;
  for (const suite of suites) {
    if (!Object.hasOwn(map, suite.name) || typeof map[suite.name] !== "string" ||
        !/^[a-f0-9]{64}$/.test(map[suite.name] as string)) {
      throw new Error("Invalid dataset snapshot pin: " + suite.name);
    }
  }
  return map as Record<string, string>;
}

async function fetchHfRows(suite: typeof suites[number], pin: string): Promise<Row[]> {
  const params = new URLSearchParams({
    dataset: suite.name, config: suite.config, split: "test", offset: "0", length: String(suite.count),
  });
  const res = await fetch(HF_BASE + "?" + params, {
    redirect: "error", signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error("Dataset request failed: " + res.status + " " + suite.name);
  const j = await res.json();
  if (!Array.isArray(j.rows) || j.rows.length !== suite.count ||
      j.rows.some((r: any, index: number) => r?.row_idx !== index || !r.row || typeof r.row !== "object")) {
    throw new Error("Dataset coverage or ordering mismatch: " + suite.name);
  }
  const rows = j.rows.map((r: any) => r.row);
  if (sha256(JSON.stringify(rows)) !== pin) {
    throw new Error("Dataset snapshot digest mismatch: " + suite.name);
  }
  return rows;
}

async function gradeLive(endpoint: string, id: string, benchmark: string,
                         prompt: string, grader: (reply: string) => Outcome): Promise<RecordResult> {
  const base = { id, benchmark, promptSha256: sha256(prompt) };
  const t0 = performance.now();
  try {
    const res = await fetch(endpoint, {
      method: "POST", redirect: "error",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({ turns: [{ role: "user", content: prompt }], mode: "enterprise" }),
      signal: AbortSignal.timeout(65_000),
    });
    const raw = await res.text();
    const evidence = { ...base, ms: Math.round(performance.now() - t0), status: res.status,
      responseSha256: sha256(raw) };
    if (res.status !== 200) return { ...evidence, outcome: "unmeasured", reason: "http_error" };
    let j: any;
    try { j = JSON.parse(raw); }
    catch { return { ...evidence, outcome: "unmeasured", reason: "invalid_json" }; }
    if (!j || j.status !== "success" || j.error ||
        typeof (j.cleanText ?? j.text) !== "string" || !(j.cleanText ?? j.text).trim()) {
      return { ...evidence, outcome: "unmeasured", reason: "invalid_application_response" };
    }
    return { ...evidence, outcome: grader(j.cleanText ?? j.text) };
  } catch {
    // Do not echo endpoint credentials, response contents or arbitrary errors.
    return { ...base, ms: Math.round(performance.now() - t0), outcome: "unmeasured", reason: "request_or_grading_error" };
  }
}

async function main() {
  const endpoint = approvedEndpoint(); // Before ANY external request.
  const pins = approvedSnapshotPins(); // Before ANY external request.
  const [mathRows, codeRows, arcRows] = await Promise.all(
    suites.map(suite => fetchHfRows(suite, pins[suite.name])),
  ); // All three content pins must match before inference.
  const records: RecordResult[] = [];
  const mathTasks = mathRows.map((row, i) => {
    if (typeof row.problem !== "string" || !row.problem.trim()) throw new Error("Invalid math problem");
    gradeMathRational("", [row.answer]); // Validate gold reference before any inference.
    return { id: "MATH500-" + (i + 1), prompt: "Solve accurately. End with exactly one plain-text line, Final Answer: <exact answer>. Use exact mathematical notation.\n\n" + row.problem,
      grader: (reply: string) => gradeMathRational(reply, [row.answer]) as Outcome };
  });
  const arcTasks = arcRows.map((row, i) => {
    const labels = row.choices?.label;
    const texts = row.choices?.text;
    if (typeof row.question !== "string" || !row.question.trim() ||
        !Array.isArray(labels) || !Array.isArray(texts) || labels.length !== texts.length ||
        texts.some((t: unknown) => typeof t !== "string" || !t.trim())) throw new Error("Invalid ARC problem");
    const expected = String(row.answerKey);
    gradeChoice("", labels, expected);
    return { id: "ARC-C-" + (i + 1), prompt: "Answer this science question. End with exactly one plain-text line, Final Answer: (<LABEL>).\n\n" +
      row.question + "\n" + labels.map((l: string, n: number) => "(" + l + ") " + texts[n]).join("\n"),
      grader: (reply: string) => gradeChoice(reply, labels, expected) as Outcome };
  });
  const codeIds = new Set<string>();
  for (const row of codeRows) {
    if (typeof row.task_id !== "string" || !row.task_id.trim() || codeIds.has(row.task_id)) {
      throw new Error("Invalid or duplicate HumanEval task ID");
    }
    codeIds.add(row.task_id);
    records.push({ id: "CODE:" + row.task_id, benchmark: suites[1].name,
      outcome: "unmeasured", reason: "isolated_code_execution_not_validated" });
  }
  // Serial, bounded to 30 public text requests. No code generation/execution,
  // no retries, and no private dataset or conversation inputs.
  for (const task of mathTasks) records.push(await gradeLive(endpoint, task.id, suites[0].name, task.prompt, task.grader));
  for (const task of arcTasks) records.push(await gradeLive(endpoint, task.id, suites[2].name, task.prompt, task.grader));

  const summary = {
    schema: "NOCTIS-STRICT-PUBLIC-EVAL-v3",
    executedAt: new Date().toISOString(),
    endpoint,
    attribution: "application_route_only_actual_model_unverified",
    modelOwnershipVerified: false,
    independentHeldoutVerified: false,
    datasets: [mathRows, codeRows, arcRows].map((rows, i) => ({
      dataset: suites[i].name, config: suites[i].config, split: "test",
      offset: 0, count: rows.length, rowSnapshotSha256: sha256(JSON.stringify(rows)),
      approvedSnapshotSha256: pins[suites[i].name],
      snapshotPinMatched: true,
      sourceRevisionPinned: false,
    })),
    grading: "exact_final_answer_or_bounded_rational_equivalence_not_general_symbolic",
    ...summarizeGrades(records),
    records,
  };
  const out = path.join(process.cwd(), "data", "noctis-strict-public-eval-" + summary.executedAt.replace(/[:.]/g, "-") + ".json");
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(summary, null, 2) + "\n", { flag: "wx", mode: 0o600 });
  console.log("Partial application-route evaluation:", JSON.stringify({
    total: summary.total, measured: summary.measured, unmeasured: summary.unmeasured,
    scorePct: summary.scorePct, measuredSubsetPct: summary.measuredSubsetPct,
    attribution: summary.attribution,
  }));
  console.log("New report:", out);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : "Evaluation blocked");
  process.exitCode = 1;
});
