import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { runDeterministicMathSolver } from "./noctis-deterministic-math-engine.ts";
import {
  executeSymbolicMathCommand,
  formatSymbolicMathReport,
  auditSympyOutputSanity,
  sanitizeMathMarkdown,
} from "./noctis-symbolic-math.server.ts";
import {
  sanitizeNoctisOutDirUsage,
  runAutonomousCodeInterpreterLoop,
} from "./noctis-code-interpreter.server.ts";
import { classifySmartAutoTool } from "./noctis-smart-autorouter.server.ts";

const BENCHMARK_CASES = [
  {
    id: "MATH-001",
    prompt: "Integrate x^2 * exp(x) and evaluate from 0 to 1",
    expectedExactRe: /e\s*-\s*2/i,
    expectedNumericRe: /0\.718281828459/,
    expectedAntiderivRe: /e\^x.*x\^2\s*-\s*2x\s*\+\s*2/i,
  },
  {
    id: "MATH-002",
    prompt: "Integrate x * e^(-x) from 0 to infinity",
    expectedExactRe: /^1$/,
    expectedNumericRe: /^1$/,
  },
  {
    id: "MATH-003",
    prompt: "Evaluate lim_{x->0} (sin(x) - x) / x^3",
    expectedExactRe: /-1\/6/,
    expectedNumericRe: /-0\.166666666666/,
  },
  {
    id: "MATH-004",
    prompt: "Integrate ln(x) from 0 to 1",
    expectedExactRe: /^-1$/,
    expectedNumericRe: /^-1$/,
  },
  {
    id: "MATH-005",
    prompt: "Integrate e^(-x^2) over (-infinity, infinity)",
    expectedExactRe: /sqrt\(pi\)/i,
    expectedNumericRe: /1\.772453850905/,
  },
  {
    id: "MATH-006",
    prompt: "Solve y'' - 3y' + 2y = 0",
    expectedExactRe: /C1\*e\^x\s*\+\s*C2\*e\^\(2x\)/i,
    expectedNumericRe: null,
  },
  {
    id: "MATH-007",
    prompt: "Find eigenvalues of [[4, 2], [1, 3]]",
    expectedExactRe: /5,\s*2/,
    expectedNumericRe: /5,\s*2/,
  },
  {
    id: "MATH-008",
    prompt: "Evaluate sum_{n=1}^{\\infty} 1/n^2",
    expectedExactRe: /pi\^2\s*\/\s*6/i,
    expectedNumericRe: /1\.644934066848/,
  },
  {
    id: "MATH-009",
    prompt: "Integrate 1/x from -1 to 1",
    expectedExactRe: /Divergent.*Cauchy Principal Value = 0/i,
    expectedNumericRe: /Cauchy Principal Value = 0/i,
  },
  {
    id: "MATH-010",
    prompt: "Integrate sin(x)/x from 0 to infinity",
    expectedExactRe: /pi\s*\/\s*2/i,
    expectedNumericRe: /1\.570796326794/,
  },
] as const;

describe("NOCTIS P0 MATHEMATICAL COMPUTATION & FALLBACK REGRESSION SUITE", () => {
  it("auto-routes all 10 plain-English benchmark questions (MATH-001..MATH-010) to math without slash commands", () => {
    for (const tc of BENCHMARK_CASES) {
      const decision = classifySmartAutoTool(tc.prompt);
      assert.ok(decision, `${tc.id} should trigger Smart Auto-Router`);
      assert.equal(decision!.tool, "math", `${tc.id} should route to 'math', got '${decision!.tool}'`);
    }
  });

  it("solves & independently verifies all 10 benchmark problems (MATH-001..MATH-010) in < 2s with zero engineering disclaimers", async () => {
    for (const tc of BENCHMARK_CASES) {
      const t0 = performance.now();
      const res = await executeSymbolicMathCommand(tc.prompt);
      const elapsed = performance.now() - t0;

      assert.ok(elapsed < 2000, `${tc.id} took ${elapsed.toFixed(1)}ms (> 2000ms SLA)`);
      assert.equal(
        res.verificationState,
        "VERIFIED_SYMBOLIC_AND_NUMERIC",
        `${tc.id} expected VERIFIED_SYMBOLIC_AND_NUMERIC, got ${res.verificationState}`,
      );
      assert.ok(res.deterministicSolution, `${tc.id} should have deterministicSolution`);
      assert.equal(res.deterministicSolution!.independentNumericCheck.passed, true, `${tc.id} numeric check must pass`);
      assert.match(res.deterministicSolution!.exactAnswerPlain, tc.expectedExactRe, `${tc.id} exact answer mismatch`);
      if (tc.expectedNumericRe) {
        assert.match(
          res.deterministicSolution!.numericalAnswer || "",
          tc.expectedNumericRe,
          `${tc.id} numerical answer mismatch`,
        );
      }
      if ("expectedAntiderivRe" in tc && tc.expectedAntiderivRe) {
        assert.match(
          res.deterministicSolution!.antiderivativePlain || "",
          tc.expectedAntiderivRe,
          `${tc.id} antiderivative mismatch`,
        );
        assert.equal(res.deterministicSolution!.antiderivativeCheck?.passed, true, `${tc.id} antiderivative check must pass`);
      }

      const md = formatSymbolicMathReport(res);
      assert.doesNotMatch(
        md,
        /validated engineering design|INSUFFICIENT_PARAMETERS|Delivered Energy|Nameplate Sizing/i,
        `${tc.id} pure math report must NOT contain irrelevant engineering design disclaimers`,
      );
      assert.match(md, /Verification State:\*\* `VERIFIED_SYMBOLIC_AND_NUMERIC`/);
    }
  });

  it("passes mandatory acceptance test (MATH-001) with SymPy deliberately disabled (NOCTIS_DISABLE_SYMPY=1)", async () => {
    const prev = process.env.NOCTIS_DISABLE_SYMPY;
    process.env.NOCTIS_DISABLE_SYMPY = "1";
    try {
      const res = await executeSymbolicMathCommand("Integrate x^2 * exp(x) and evaluate from 0 to 1");
      assert.equal(res.sympyExecution, null, "SymPy must not run when disabled");
      assert.equal(res.fallbackUsed, true, "fallbackUsed must be true when SymPy is disabled");
      assert.equal(
        res.verificationState,
        "INDEPENDENTLY_CHECKED_FALLBACK",
        "Must report honest INDEPENDENTLY_CHECKED_FALLBACK state when SymPy is disabled",
      );
      assert.ok(res.durationMs < 2000, `Fallback latency (${res.durationMs}ms) must be < 2000ms`);
      assert.equal(res.deterministicSolution?.exactAnswerPlain, "e - 2");
      assert.match(res.deterministicSolution?.numericalAnswer || "", /0\.718281828459/);

      const report = formatSymbolicMathReport(res);
      assert.match(report, /e - 2/);
      assert.match(report, /0\.718281828459/);
      assert.match(report, /INDEPENDENTLY_CHECKED_FALLBACK/);
      assert.doesNotMatch(report, /IsADirectoryError/i);
      assert.doesNotMatch(report, /validated engineering design/i);
    } finally {
      if (prev === undefined) delete process.env.NOCTIS_DISABLE_SYMPY;
      else process.env.NOCTIS_DISABLE_SYMPY = prev;
    }
  });

  it("sanitizes bare NOCTIS_OUT_DIR open() calls and prevents IsADirectoryError in live Python execution", async () => {
    const buggySnippet = [
      "import os, json, math",
      "out = {'exact': 'e - 2', 'numeric': round(math.e - 2, 15)}",
      "with open(os.environ['NOCTIS_OUT_DIR'], 'w') as f:",
      "    json.dump(out, f)",
      "print(json.dumps(out))",
    ].join("\n");

    const sanitized = sanitizeNoctisOutDirUsage(buggySnippet);
    assert.equal(sanitized.patched, true);
    assert.match(sanitized.code, /os\.path\.join\(os\.environ\.get\('NOCTIS_OUT_DIR'/);

    const pathOpenBug = "from pathlib import Path\nimport os\nwith Path(os.environ['NOCTIS_OUT_DIR']).open('w') as f:\n    f.write('ok')";
    const sanitizedPath = sanitizeNoctisOutDirUsage(pathOpenBug);
    assert.equal(sanitizedPath.patched, true);
    assert.match(sanitizedPath.code, /\/ 'result\.json'\)\.open\(/);

    // Run the buggy snippet end-to-end through the real code interpreter locally!
    const prevSbx = process.env.NOCTIS_DISABLE_VERCEL_SANDBOX;
    process.env.NOCTIS_DISABLE_VERCEL_SANDBOX = "1";
    try {
      const execRes = await runAutonomousCodeInterpreterLoop(`\`\`\`python\n${buggySnippet}\n\`\`\``, {
        maxAttempts: 1,
      });
      assert.equal(execRes.finalExitCode, 0, `Expected exit 0 after NOCTIS_OUT_DIR sanitization; stderr=${execRes.finalStderr}`);
      assert.doesNotMatch(execRes.finalStderr, /IsADirectoryError/i);
      assert.match(execRes.finalStdout, /0\.718281828459/);
      assert.ok(
        execRes.exportedFiles.some((f) => f.filename === "result.json"),
        "Sanitized write should export result.json cleanly",
      );
    } finally {
      if (prevSbx === undefined) delete process.env.NOCTIS_DISABLE_VERCEL_SANDBOX;
      else process.env.NOCTIS_DISABLE_VERCEL_SANDBOX = prevSbx;
    }
  });

  it("preserves engineering dimensional audit for battery/power sizing without breaking existing behavior", async () => {
    const res = await executeSymbolicMathCommand(
      "/math Size a battery storage system for a 15 MW load operating for 4 hours",
      undefined,
      { disableSympy: true },
    );
    assert.equal(res.dimensionalAudit.isEnergyPowerProblem, true);
    assert.equal(res.dimensionalAudit.idealDeliveredMWh, 60);
    const md = formatSymbolicMathReport(res);
    assert.match(md, /60 MWh/);
    assert.match(md, /INSUFFICIENT_PARAMETERS/);
  });

  it("never falsely claims VERIFIED_SYMBOLIC_AND_NUMERIC on unmatched problems when SymPy is disabled", async () => {
    const sol = runDeterministicMathSolver("Compute the Galois group of x^5 - x - 1 over Q");
    assert.equal(sol, null);
    const res = await executeSymbolicMathCommand("Compute the Galois group of x^5 - x - 1 over Q", undefined, {
      disableSympy: true,
    });
    assert.notEqual(res.verificationState, "VERIFIED_SYMBOLIC_AND_NUMERIC");
    assert.ok(
      res.verificationState === "UNVERIFIED" || res.verificationState === "FAILED",
      `Expected UNVERIFIED or FAILED, got ${res.verificationState}`,
    );
  });

  it("rejects dimensionally invalid quantum probability outputs (e.g. 16*Abs(L)**2/(9*pi**2)) and cleans raw LaTeX", () => {
    const q =
      "A quantum particle of mass m is in the ground state of a 1D infinite square well of width L. Suddenly the right wall expands instantaneously to 2L. What is the exact probability of measuring the particle in the new ground state (n=1) of the 2L well?";
    const badStdout = JSON.stringify({
      integral: "4*L/(3*pi)",
      probability_expression: "16*Abs(L)**2/(9*pi**2)",
      probability_numeric: "0.1801265486974894*Abs(L)**2",
    });
    const badAudit = auditSympyOutputSanity(q, badStdout);
    assert.equal(badAudit.ok, false, "Must reject uncancelled Abs(L)**2 inside a dimensionless probability");

    const goodStdout = JSON.stringify({
      overlap_amplitude: "4*sqrt(2)/(3*pi)",
      probability_expression: "32/(9*pi**2)",
      probability_numeric: "0.3602530973949788",
    });
    const goodAudit = auditSympyOutputSanity(q, goodStdout);
    assert.equal(goodAudit.ok, true, `Valid dimensionless probability must pass; issue=${goodAudit.issue}`);

    const rawMd =
      "The ground state is \\(\\psi_1(x) = \\sqrt{\\frac{2}{L}} \\sin\\left(\\frac{\\pi x}{L}\\right)\\), amplitude \\(c_1 = \\frac{4\\sqrt{2}}{3\\pi}\\), and \\[\\boxed{P = \\frac{32}{9\\pi^2} \\approx 0.360253}\\]";
    const cleanMd = sanitizeMathMarkdown(rawMd);
    assert.doesNotMatch(cleanMd, /\\left|\\right|\\\(|\\\)|\\\[|\\\]|\\frac|\\psi|\\boxed/);
    assert.match(cleanMd, /ψ₁\(x\)/);
    assert.match(cleanMd, /\(4√\(2\)\)\/\(3π\)/);
    assert.match(cleanMd, /0\.360253/);
  });
});
