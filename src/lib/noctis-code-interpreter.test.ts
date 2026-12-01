import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  isAutonomousCodeInterpreterQuery,
  extractInlineInputFiles,
  runAutonomousCodeInterpreterLoop,
  resolveSandboxOutputFile,
  formatCodeInterpreterReport,
} from "./noctis-code-interpreter.server.ts";

describe("NOCTIS-CODE-INTERPRETER-001 Autonomous Loop & Arbitrary File Export", () => {
  it("detects natural-language code interpreter prompts and inline attached CSV files", () => {
    assert.equal(isAutonomousCodeInterpreterQuery("/code simulate 100 coin flips and export a CSV"), true);
    assert.equal(
      isAutonomousCodeInterpreterQuery("Write and run python to compute compound interest and save results"),
      true,
    );

    const attached = "--- sales.csv ---\nmonth,revenue\nJan,100\nFeb,150\nMar,200";
    const files = extractInlineInputFiles(`Analyze this CSV and compute mean revenue:\n${attached}`);
    assert.equal(files.length, 1);
    assert.equal(files[0]!.filename, "sales.csv");
  });

  it("runs arbitrary user CSV analysis, exports arbitrary output files to SQL, and resolves them by sandbox_file_id", async () => {
    const prompt = [
      "/code analyze the attached CSV and write summary_report.json to NOCTIS_OUT_DIR",
      "```python",
      "import csv, json, os, statistics",
      "in_dir = os.environ['NOCTIS_IN_DIR']",
      "out_dir = os.environ['NOCTIS_OUT_DIR']",
      "with open(os.path.join(in_dir, 'metrics.csv')) as f:",
      "    vals = [float(r['rev']) for r in csv.DictReader(f)]",
      "res = {'mean_rev': statistics.mean(vals), 'total_rev': sum(vals)}",
      "with open(os.path.join(out_dir, 'summary_report.json'), 'w') as f:",
      "    json.dump(res, f)",
      "print(json.dumps(res))",
      "```",
      "--- metrics.csv ---",
      "q,rev",
      "Q1,120",
      "Q2,180",
      "Q3,300",
    ].join("\n");

    const res = await runAutonomousCodeInterpreterLoop(prompt, { maxAttempts: 2 });
    assert.equal(res.finalExitCode, 0);
    assert.match(res.finalStdout, /"mean_rev": 200/);
    assert.equal(res.exportedFiles.length, 1);
    assert.equal(res.exportedFiles[0]!.filename, "summary_report.json");

    const resolved = await resolveSandboxOutputFile(res.exportedFiles[0]!.fileId);
    assert.ok(resolved, "Expected arbitrary sandbox output file to resolve from storage");
    assert.equal(resolved.sha256, res.exportedFiles[0]!.sha256);
    assert.match(resolved.buffer.toString("utf8"), /"total_rev": 600/);

    const md = formatCodeInterpreterReport(res);
    assert.match(md, /sandbox_file_id=/);
  });

  it("autonomously catches a Python runtime bug in Attempt 1 and repairs it in Attempt 2", async () => {
    const buggyPrompt = [
      "Debug and fix this python script and execute it:",
      "```python",
      "nums = [10, 20, 30, 40]",
      "# Intentional bug: ZeroDivisionError on wrong divisor variable",
      "divisor = 0",
      "print('avg=', sum(nums) / divisor)",
      "```",
    ].join("\n");

    const res = await runAutonomousCodeInterpreterLoop(buggyPrompt, { maxAttempts: 3 });
    assert.ok(res.attempts.length >= 2, `Expected >=2 attempts, got ${res.attempts.length}`);
    assert.notEqual(res.attempts[0]!.exitCode, 0);
    assert.equal(res.finalExitCode, 0, `Expected final attempt to succeed; stderr=${res.finalStderr}`);
    assert.match(res.finalStdout, /25/);
  });
});
