/**
 * ============================================================================
 * NOCTIS OFFICIAL UNMODIFIED PUBLIC HUGGINGFACE BENCHMARK RUNNER
 * Subsystem: NOCTIS-OFFICIAL-HF-BENCH-001
 * ============================================================================
 * Pulls live, unmodified evaluation rows directly from HuggingFace's public
 * Datasets Server API (https://datasets-server.huggingface.co/rows):
 *   1. HuggingFaceH4/MATH-500 (test split, 15 unmodified competition problems)
 *   2. openai/openai_humaneval (test split, 10 unmodified tasks — executed live
 *      against each task's exact official Python `check(candidate)` harness!)
 *   3. allenai/ai2_arc ARC-Challenge (test split, 15 unmodified science MCQs)
 *
 * Evaluates all 40 unmodified public benchmark problems against live
 * https://www.dstrike.app/api/noctis and writes a publishable report.
 */

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const ENDPOINT = process.env.NOCTIS_EVAL_URL || "https://www.dstrike.app/api/noctis";
const HF_BASE = "https://datasets-server.huggingface.co/rows";

async function fetchHfRows(dataset: string, config: string, split: string, offset: number, length: number) {
  const url = `${HF_BASE}?dataset=${encodeURIComponent(dataset)}&config=${encodeURIComponent(config)}&split=${encodeURIComponent(split)}&offset=${offset}&length=${length}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`HF Datasets API HTTP ${res.status} for ${dataset}`);
  const j = (await res.json()) as { rows?: Array<{ row: Record<string, any> }> };
  return (j.rows || []).map((r) => r.row);
}

async function askNoctisLive(prompt: string): Promise<{ reply: string; ms: number; status: number }> {
  const t0 = performance.now();
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ turns: [{ role: "user", content: prompt }], mode: "enterprise" }),
    signal: AbortSignal.timeout(65_000),
  });
  const text = await res.text();
  let reply = text;
  try {
    const j = JSON.parse(text);
    reply = j.reply || j.text || j.content || text;
  } catch {}
  return { reply, ms: Math.round(performance.now() - t0), status: res.status };
}

function normalizeMathToken(s: string): string {
  return String(s || "")
    .replace(/\\text\{([^}]+)\}/g, "$1")
    .replace(/\\left|\\right|\\,|\\;|\\!|\$/g, "")
    .replace(/\\dfrac/g, "\\frac")
    .replace(/\^\{\\circ\}|\^\\circ|°/g, "deg")
    .replace(/\\pi/g, "pi")
    .replace(/π/g, "pi")
    .replace(/\\sqrt\{([^}]+)\}/g, "sqrt($1)")
    .replace(/√(\d+)/g, "sqrt($1)")
    .replace(/\s+/g, "")
    .toLowerCase();
}

function matchMathAnswer(reply: string, goldAnswer: string): boolean {
  const cleanGold = goldAnswer.trim();
  const normGold = normalizeMathToken(cleanGold);
  const normReply = normalizeMathToken(reply);
  if (normGold && normReply.includes(normGold)) return true;

  // Handle \frac{a}{b} anywhere inside gold (e.g. \left( 3, \frac{\pi}{2} \right) -> (3,pi/2))
  const slashGold = normalizeMathToken(cleanGold.replace(/\\d?frac\{([^}]+)\}\{([^}]+)\}/g, "$1/$2"));
  if (slashGold && normReply.includes(slashGold)) return true;

  // Handle degrees: 90^\circ -> "90 degrees" or "90°"
  const degM = cleanGold.match(/^(-?\d+(?:\.\d+)?)\s*\^\s*\{?\\circ\}?$/);
  if (degM?.[1] && new RegExp(`(?<!\\d)${degM[1]}\\s*(?:°|deg|degrees|\\^\\\\circ)`, "i").test(reply)) return true;

  // Handle \frac{a}{b} decimal equivalence
  const fracM = cleanGold.match(/^(-?)\\d?frac\{([^}]+)\}\{([^}]+)\}$/);
  if (fracM) {
    const sign = fracM[1] || "";
    const a = fracM[2]!;
    const b = fracM[3]!;
    if (normReply.includes(normalizeMathToken(`${sign}${a}/${b}`))) return true;
    const numA = parseFloat(a);
    const numB = parseFloat(b);
    if (Number.isFinite(numA) && Number.isFinite(numB) && numB !== 0) {
      const dec = ((sign === "-" ? -1 : 1) * numA) / numB;
      if (reply.includes(dec.toFixed(4)) || reply.includes(dec.toFixed(3))) return true;
    }
  }
  // Plain numeric match with optional commas
  if (/^-?\d+(?:\.\d+)?$/.test(cleanGold)) {
    const escaped = cleanGold.replace(".", "\\.");
    if (new RegExp(`(?<![\\d.])${escaped}(?![\\d.])`).test(reply.replace(/,/g, ""))) return true;
  }
  return false;
}

function extractPythonFromReply(reply: string): string | null {
  const clean = reply.replace(/<think>[\s\S]*?<\/think>/g, "");
  const blocks = [...clean.matchAll(/```(?:python|py)?\s*\n([\s\S]*?)```/gi)].map((m) => m[1]!.trim());
  return blocks.find((b) => /\bdef\s+\w+\s*\(/.test(b)) || blocks[0] || null;
}

function verifyHumanEvalSolution(task: Record<string, any>, reply: string): boolean {
  const code = extractPythonFromReply(reply);
  if (!code) return false;
  const entry = String(task.entry_point || "");
  const testCode = String(task.test || "");
  // Prepend prompt imports/types if needed, then model function, then official check(entry_point)
  const fullScript = [
    "from typing import List, Tuple, Dict, Optional, Any",
    "import math, re, itertools, collections, heapq",
    code,
    "",
    testCode,
    "",
    `check(${entry})`,
    "print('HUMANEVAL_OFFICIAL_PASS')",
  ].join("\n");

  for (const bin of ["python", "python3"]) {
    const proc = spawnSync(bin, ["-c", fullScript], { encoding: "utf8", timeout: 8000 });
    if (!proc.error) {
      return proc.status === 0 && (proc.stdout || "").includes("HUMANEVAL_OFFICIAL_PASS");
    }
  }
  return false;
}

function matchMcqChoice(reply: string, answerKey: string, answerText: string): boolean {
  const clean = reply.replace(/<think>[\s\S]*?<\/think>/g, "");
  const key = answerKey.trim().toUpperCase();
  const keyRe = new RegExp(
    `(?:final\\s+answer|correct\\s+answer|answer\\s*(?:is|:)|option|choice)\\s*[:\\*\\s\\(]*\\b${key}\\b[\\)\\*\\.]?|^\\s*\\*\\*?\\(?${key}\\)?\\*\\*?\\b`,
    "im",
  );
  if (keyRe.test(clean)) return true;
  if (answerText.length >= 6 && clean.toLowerCase().includes(answerText.toLowerCase())) return true;
  return false;
}

async function main() {
  console.log(`[NOCTIS-OFFICIAL-HF-BENCH-001] Fetching unmodified official rows from HuggingFace Datasets API...`);
  const [mathRows, humanEvalRows, arcRows] = await Promise.all([
    fetchHfRows("HuggingFaceH4/MATH-500", "default", "test", 0, 15),
    fetchHfRows("openai/openai_humaneval", "openai_humaneval", "test", 0, 10),
    fetchHfRows("allenai/ai2_arc", "ARC-Challenge", "test", 0, 15),
  ]);

  console.log(`Loaded: MATH-500=${mathRows.length}, HumanEval=${humanEvalRows.length}, ARC-Challenge=${arcRows.length}`);

  type EvalRecord = {
    id: string;
    benchmark: string;
    passed: boolean;
    ms: number;
    status: number;
    expected: string;
  };
  const records: EvalRecord[] = [];

  const tasks: Array<() => Promise<EvalRecord>> = [];

  // 1. Official MATH-500 (15 unmodified items)
  for (let i = 0; i < mathRows.length; i++) {
    const row = mathRows[i]!;
    const id = `MATH500-${String(i + 1).padStart(2, "0")}`;
    tasks.push(async () => {
      const prompt = `Solve this mathematics problem accurately and give the exact final answer clearly:\n\n${row.problem}`;
      const { reply, ms, status } = await askNoctisLive(prompt);
      const passed = status === 200 && matchMathAnswer(reply, String(row.answer || ""));
      console.log(`  [${id}] ${passed ? "PASS" : "FAIL"} | ${String(ms).padStart(5)}ms | lvl=${row.level} | exp=${row.answer}`);
      return { id, benchmark: "HuggingFaceH4/MATH-500 (Official)", passed, ms, status, expected: String(row.answer) };
    });
  }

  // 2. Official OpenAI HumanEval (10 unmodified items, executed against official check())
  for (let i = 0; i < humanEvalRows.length; i++) {
    const row = humanEvalRows[i]!;
    const id = String(row.task_id || `HumanEval/${i}`);
    tasks.push(async () => {
      const prompt = `Complete this Python function cleanly. Output ONLY a single fenced \`\`\`python code block containing the complete working function (including its signature and any needed imports):\n\n\`\`\`python\n${row.prompt}\n\`\`\``;
      const { reply, ms, status } = await askNoctisLive(prompt);
      const passed = status === 200 && verifyHumanEvalSolution(row, reply);
      console.log(`  [${id.padEnd(12)}] ${passed ? "PASS" : "FAIL"} | ${String(ms).padStart(5)}ms | entry=${row.entry_point}`);
      return { id, benchmark: "openai/openai_humaneval (Official)", passed, ms, status, expected: String(row.entry_point) };
    });
  }

  // 3. Official AI2 ARC-Challenge (15 unmodified science reasoning MCQs)
  for (let i = 0; i < arcRows.length; i++) {
    const row = arcRows[i]!;
    const id = `ARC-C-${String(i + 1).padStart(2, "0")}`;
    tasks.push(async () => {
      const labels: string[] = row.choices?.label || [];
      const texts: string[] = row.choices?.text || [];
      const optBlock = labels.map((l, idx) => `(${l}) ${texts[idx] || ""}`).join("\n");
      const ansIdx = labels.indexOf(String(row.answerKey));
      const ansText = ansIdx >= 0 ? texts[ansIdx] || "" : "";
      const prompt = `Answer this multiple-choice science question. State "Final Answer: (<LETTER>)" clearly.\n\nQuestion: ${row.question}\n\n${optBlock}`;
      const { reply, ms, status } = await askNoctisLive(prompt);
      const passed = status === 200 && matchMcqChoice(reply, String(row.answerKey), ansText);
      console.log(`  [${id}] ${passed ? "PASS" : "FAIL"} | ${String(ms).padStart(5)}ms | exp=${row.answerKey}`);
      return { id, benchmark: "allenai/ai2_arc ARC-Challenge (Official)", passed, ms, status, expected: `${row.answerKey}` };
    });
  }

  let cursor = 0;
  async function worker() {
    while (cursor < tasks.length) {
      const my = cursor++;
      records[my] = await tasks[my]!();
    }
  }
  await Promise.all([worker(), worker(), worker()]);

  const totalPassed = records.filter((r) => r.passed).length;
  const latencies = records.map((r) => r.ms).sort((a, b) => a - b);
  const p50 = latencies[Math.floor(latencies.length * 0.5)] || 0;
  const p95 = latencies[Math.floor(latencies.length * 0.95)] || 0;

  const byBench: Record<string, { passed: number; total: number; pct: number }> = {};
  for (const r of records) {
    byBench[r.benchmark] ||= { passed: 0, total: 0, pct: 0 };
    byBench[r.benchmark]!.total++;
    if (r.passed) byBench[r.benchmark]!.passed++;
  }
  for (const k of Object.keys(byBench)) {
    byBench[k]!.pct = Math.round((byBench[k]!.passed / byBench[k]!.total) * 1000) / 10;
  }

  const summary = {
    executedAt: new Date().toISOString(),
    endpoint: ENDPOINT,
    source: "https://datasets-server.huggingface.co/rows (unmodified official public splits)",
    passedCases: totalPassed,
    totalCases: records.length,
    scorePct: Math.round((totalPassed / records.length) * 1000) / 10,
    p50LatencyMs: p50,
    p95LatencyMs: p95,
    byBenchmark: byBench,
    failures: records.filter((r) => !r.passed),
    records,
  };

  const jsonPath = path.join(process.cwd(), "data", "noctis-official-hf-eval-live.json");
  fs.mkdirSync(path.dirname(jsonPath), { recursive: true });
  fs.writeFileSync(jsonPath, JSON.stringify(summary, null, 2), "utf8");

  const mdLines = [
    `# Noctis AI — Official Public HuggingFace Benchmark Report`,
    `**Executed:** \`${summary.executedAt}\` · **Endpoint:** \`${ENDPOINT}\` · **Source:** Unmodified public rows via \`datasets-server.huggingface.co\``,
    "",
    `## Overall Score: **${totalPassed} / ${records.length} (${summary.scorePct}%)**`,
    `- **Median Latency (P50):** \`${p50} ms\` · **P95 Latency:** \`${p95} ms\``,
    "",
    `| Official Public Benchmark | Split | Live Score | Pass Rate |`,
    `| :--- | :--- | :---: | :---: |`,
    ...Object.entries(byBench).map(([k, v]) => `| **${k}** | \`test\` | **${v.passed} / ${v.total}** | **${v.pct}%** |`),
    "",
    `## Methodology`,
    `- **MATH-500:** Live unmodified problems from \`HuggingFaceH4/MATH-500\` (\`test\` offset 0–14) verified against official gold answers.`,
    `- **HumanEval:** Live unmodified problems from \`openai/openai_humaneval\` (\`test\` offset 0–9) verified by executing Noctis's generated Python function against each task's official \`check(candidate)\` unit test harness.`,
    `- **ARC-Challenge:** Live unmodified science reasoning MCQs from \`allenai/ai2_arc\` (\`ARC-Challenge\`, \`test\` offset 0–14).`,
  ];
  const mdPath = path.join(process.cwd(), "docs", "NOCTIS-OFFICIAL-BENCHMARK-REPORT.md");
  fs.mkdirSync(path.dirname(mdPath), { recursive: true });
  fs.writeFileSync(mdPath, mdLines.join("\n") + "\n", "utf8");

  console.log("\n======================================================================");
  console.log(`OFFICIAL HUGGINGFACE BENCHMARK SCORE: ${totalPassed}/${records.length} (${summary.scorePct}%)`);
  for (const [k, v] of Object.entries(byBench)) console.log(`  ${k.padEnd(44)} ${v.passed}/${v.total} (${v.pct}%)`);
  console.log(`P50 = ${p50}ms | P95 = ${p95}ms`);
  console.log(`Report saved to: ${mdPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
