import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  shouldInvokeTaskCompiler,
  parseCompiledTaskSpec,
  buildExecutionContractFromCompiledSpec,
} from "./noctis-task-compiler.server.ts";
import {
  wrapPythonWithAstAndEnvelope,
  extractSupervisorEnvelope,
} from "./noctis-python-ast-auditor.server.ts";
import {
  planOperationalIntent,
  verifyExecutionContractCompleteness,
} from "./noctis-intent-contract.server.ts";
import type { MicroVmExecutionResult } from "./noctis-microvm-sandbox.server.ts";

function runLocalPython(code: string): { exitCode: number; stdout: string; stderr: string } {
  for (const bin of ["python", "python3"]) {
    const res = spawnSync(bin, ["-c", code], { encoding: "utf8", timeout: 10_000 });
    if (!res.error) {
      return {
        exitCode: res.status ?? 1,
        stdout: res.stdout || "",
        stderr: res.stderr || "",
      };
    }
  }
  throw new Error("No local python interpreter found");
}

function mockExec(overrides: Partial<MicroVmExecutionResult> = {}): MicroVmExecutionResult {
  return {
    executionId: "EX-MATURITY-1",
    timestamp: new Date().toISOString(),
    runtimeTier: "LOCAL_HOST_SUBPROCESS",
    sandboxName: "local-python",
    osKernel: "win32",
    interpreterVersion: "Python 3.13",
    language: "python",
    packageManager: "none",
    installedPackages: [],
    packageInstallLog: "",
    networkPolicy: "deny-all",
    exitCode: 0,
    stdout: "",
    stderr: "",
    durationMs: 42,
    codeSha256: "a".repeat(64),
    outputSha256: "b".repeat(64),
    ...overrides,
  };
}

describe("NOCTIS ZERO-ADJUSTMENT MATURITY PILLARS (1-3)", () => {
  it("Pillar 1 (NOCTIS-TASK-COMPILER-001): pre-filter skips casual/MCQ/vetoed chat and flags unseen compute prompts", () => {
    // Must NOT fire on casual, conceptual, MCQ, HumanEval stub, clinical, or HTML builds
    assert.equal(shouldInvokeTaskCompiler("Hello, how are you today?"), false);
    assert.equal(shouldInvokeTaskCompiler("Explain what a Markov chain stationary distribution is."), false);
    assert.equal(
      shouldInvokeTaskCompiler("Which element has atomic number 79?\nA) Silver\nB) Gold\nC) Copper\nD) Iron"),
      false,
    );
    assert.equal(
      shouldInvokeTaskCompiler(
        "Complete the following Python function:\n```python\ndef fib(n: int) -> int:\n    pass\n```",
      ),
      false,
    );
    assert.equal(
      shouldInvokeTaskCompiler("A 65yo patient presents with chest pain, BP 80/50, HR 130, SpO2 88%, troponin elevated."),
      false,
    );
    assert.equal(shouldInvokeTaskCompiler("Build an interactive HTML dashboard for quarterly revenue tracking."), false);

    // MUST fire on brand-new unseen computational prompts not in any regex template!
    assert.equal(
      shouldInvokeTaskCompiler(
        "Simulate a 5-state discrete-time Markov chain for 250,000 steps and compute the empirical stationary distribution vs exact eigenvector.",
      ),
      true,
    );
    assert.equal(
      shouldInvokeTaskCompiler(
        "Compute the Cholesky decomposition and log-determinant of a 50x50 Toeplitz correlation matrix with rho=0.7 and verify reconstruction error.",
      ),
      true,
    );
    assert.equal(
      shouldInvokeTaskCompiler(
        "Compute the shortest path distances via Dijkstra on a weighted 100-node random graph using networkx and report the diameter.",
      ),
      true,
    );
  });

  it("Pillar 1 (NOCTIS-TASK-COMPILER-001): parses schema JSON, filters unsafe packages, and builds ExecutionContract", () => {
    const rawJson = JSON.stringify({
      needsExecution: true,
      reason: "Requires Markov chain simulation and eigenvector verification in Python.",
      domain: "STATISTICS_STOCHASTIC",
      primaryOperation: "COMPARATIVE_MULTI_METHOD_EXECUTION",
      packages: ["numpy", "scipy", "evil_unapproved_pkg"],
      precisionDigits: null,
      seeds: [2027],
      sampleCounts: [250000],
      requiresSampleStdDdof1: true,
      requiresCanonicalSerialization: false,
      expectedDigestCount: 0,
      requiresExactRationalInputs: false,
      isAdversarialNegativeTest: false,
      methods: [
        {
          id: "EMPIRICAL_MARKOV",
          label: "250,000-step Markov chain simulation",
          executionClass: "SEEDED_STOCHASTIC",
          verifyToken: "empirical",
        },
        {
          id: "EXACT_EIGENVECTOR",
          label: "Exact left-eigenvector stationary distribution",
          executionClass: "DETERMINISTIC_ALGEBRAIC",
          verifyToken: "eigenvector",
        },
      ],
      mathematicalInvariants: ["sum(pi) == 1", "all(pi >= 0)"],
    });

    const spec = parseCompiledTaskSpec(rawJson);
    assert.ok(spec);
    assert.deepEqual(spec!.packages, ["numpy", "scipy"]);
    assert.equal(spec!.packages.includes("evil_unapproved_pkg"), false);

    const contract = buildExecutionContractFromCompiledSpec("Simulate Markov chain...", spec!);
    assert.ok(contract);
    assert.equal(contract!.primaryOperation, "COMPARATIVE_MULTI_METHOD_EXECUTION");
    assert.equal(contract!.stochasticMethodCount, 1);
    assert.equal(contract!.deterministicMethodCount, 1);
    assert.deepEqual(contract!.requiredSeeds, [2027]);
    assert.equal(contract!.methodContracts?.length, 2);
  });

  it("Pillars 2 & 3 (NOCTIS-AST-AUDIT-001 + NOCTIS-ENVELOPE-001): real Python AST catches hidden violations and ignores comments", () => {
    const hilbertPrompt =
      "Construct Hilbert matrices of sizes 5 and 10. Solve Hx=b with b=H times the vector of ones using float64 and 100-digit arbitrary precision. Report condition numbers, residuals, and forward errors.";
    const contract = planOperationalIntent(hilbertPrompt)!;
    assert.ok(contract);

    // 1) Buggy code: uses locals() AND float(mp.cond(H_m)) AND omits Fraction()
    const badCode = [
      "import math",
      "class DummyMP:",
      "    def cond(self, x): return 42.0",
      "mp = DummyMP()",
      "H_m = 1",
      "cond_m = float(mp.cond(H_m))",
      "if 'cond_m' in locals():",
      "    print('VERIFIED_EXECUTION_COMPLETE')",
      "    print('cond_m:', cond_m)",
    ].join("\n");

    const wrappedBad = wrapPythonWithAstAndEnvelope(badCode, contract);
    const runBad = runLocalPython(wrappedBad);
    assert.equal(runBad.exitCode, 0);
    const parsedBad = extractSupervisorEnvelope(runBad.stdout);
    assert.ok(parsedBad.envelope, "Must emit structured supervisor envelope");
    assert.equal(parsedBad.envelope!.astPassed, false);
    const ruleIds = parsedBad.envelope!.astViolations.map((v) => v.ruleId);
    assert.ok(ruleIds.includes("AST-NO-LOCALS"), `Expected AST-NO-LOCALS in ${ruleIds}`);
    assert.ok(ruleIds.includes("AST-NO-FLOAT-MP-DOWNGRADE"), `Expected AST-NO-FLOAT-MP-DOWNGRADE in ${ruleIds}`);
    assert.ok(ruleIds.includes("AST-EXACT-FRACTION"), `Expected AST-EXACT-FRACTION in ${ruleIds}`);
    assert.ok(parsedBad.envelope!.untrustedClaims.includes("VERIFIED_EXECUTION_COMPLETE"));
    assert.equal(parsedBad.cleanStdout.includes("NOCTIS_SUPERVISOR_ENVELOPE"), false);

    // Supervisor MUST fail closed when envelope has AST violations!
    const supBad = verifyExecutionContractCompleteness(
      contract,
      badCode,
      mockExec({ stdout: parsedBad.cleanStdout }),
      parsedBad.envelope,
    );
    assert.notEqual(supBad.verificationState, "VERIFIED_EXECUTION_COMPLETE");

    // 2) Clean code: comment mentions float(mp.cond(H_m)) (must be IGNORED by real AST!),
    //    uses Fraction(1, 3), uses upward promotion mp.mpf(float(x_f)) (ALLOWED!)
    const cleanCode = [
      "from fractions import Fraction",
      "# Comment test: never do float(mp.cond(H_m)) or locals()!",
      "class DummyMP:",
      "    def mpf(self, v): return v",
      "mp = DummyMP()",
      "f = Fraction(1, 3)",
      "x_f = 0.5",
      "upward = mp.mpf(float(x_f))",
      "print('exact_frac:', f, 'upward:', upward)",
    ].join("\n");

    const wrappedClean = wrapPythonWithAstAndEnvelope(cleanCode, contract);
    const runClean = runLocalPython(wrappedClean);
    assert.equal(runClean.exitCode, 0);
    const parsedClean = extractSupervisorEnvelope(runClean.stdout);
    assert.ok(parsedClean.envelope);
    assert.equal(
      parsedClean.envelope!.astPassed,
      true,
      `Clean code must pass AST audit; violations=${JSON.stringify(parsedClean.envelope!.astViolations)}`,
    );
    assert.equal(parsedClean.cleanStdout.trim(), "exact_frac: 1/3 upward: 0.5");
  });

  it("Ill-Conditioned Hilbert 20x20 (40-digit working precision vs 100-digit accuracy): truthful diagnostics + PRECISION_REQUIREMENT_NOT_MET", () => {
    const prompt =
      "Solve the 20x20 Hilbert linear system Hx = b (with x_exact = ones) using mpmath at 40-digit working precision and verify whether 100-digit accuracy is achieved. Report condition number, normalized residual, forward error, and achieved digits.";
    const contract = planOperationalIntent(prompt)!;
    assert.ok(contract);
    assert.equal(contract.requestedPrecisionDigits, 40);
    assert.equal(contract.targetAccuracyDigits, 100);

    const solverCode = [
      "import mpmath as mp",
      "from fractions import Fraction",
      "n = 20",
      "mp.mp.dps = 40",
      "H_exact = [[Fraction(1, i + j + 1) for j in range(n)] for i in range(n)]",
      "x_exact = [Fraction(1)] * n",
      "b_exact = [sum(H_exact[i][j] * x_exact[j] for j in range(n)) for i in range(n)]",
      "with mp.workdps(40):",
      "    x_m = mp.lu_solve(H_m, b_m)",
    ].join("\n");

    // Case A: Execution crashes (exitCode=1) — MUST NOT falsely accuse clean code of float() cast or missing mp.dps!
    const failedRun = verifyExecutionContractCompleteness(
      contract,
      solverCode,
      mockExec({ exitCode: 1, stdout: "mpmath working precision: 40 digits\n", stderr: "ZeroDivisionError" }),
    );
    assert.equal(failedRun.verificationState, "EXECUTION_FAILED");
    const precPresFailed = failedRun.deliverables.find((d) => d.id === "DELIV-PRECISION-PRESERVATION");
    assert.ok(precPresFailed && !precPresFailed.satisfied);
    assert.equal(
      /Unauthorized float\(\)/i.test(precPresFailed!.evidence || ""),
      false,
      `Must NOT falsely blame float() cast when exitCode=1; got: ${precPresFailed!.evidence}`,
    );
    const reqPrecFailed = failedRun.deliverables.find((d) => d.id === "DELIV-REQUESTED-PRECISION");
    assert.equal(
      /Missing mpmath\.mp\.dps/i.test(reqPrecFailed!.evidence || ""),
      false,
      `Must NOT falsely claim missing mp.dps when exitCode=1; got: ${reqPrecFailed!.evidence}`,
    );

    // Case B: Execution succeeds cleanly (exitCode=0) and honestly reports 11.6 digits < 100-digit target!
    const honestStdout = [
      "Python: 3.14.4 | NumPy: 2.5.5",
      "mpmath version: 1.3.0",
      "mpmath working precision: 40 digits",
      "mpmath spectral condition number: 2.4515068089e+28",
      "Normalized residual (150-digit eval): 1.23e-41",
      "Relative forward error (150-digit eval): 2.51e-12",
      "x_m[0] (45 digits): 1.00000000000251482910482716492817462918472619",
      "Achieved accuracy digits: 11.60",
      "100-digit achieved accuracy: NOT SATISFIED (Hilbert ill-conditioning)",
    ].join("\n");
    const honestRun = verifyExecutionContractCompleteness(
      contract,
      solverCode,
      mockExec({ exitCode: 0, stdout: honestStdout }),
    );
    assert.equal(honestRun.verificationState, "PRECISION_REQUIREMENT_NOT_MET");
    assert.equal(honestRun.deliverables.find((d) => d.id === "DELIV-SAMPLE-COUNT")?.satisfied, true);
    assert.equal(honestRun.deliverables.find((d) => d.id === "DELIV-REQUESTED-PRECISION")?.satisfied, true);
    assert.equal(honestRun.deliverables.find((d) => d.id === "DELIV-PRECISION-PRESERVATION")?.satisfied, true);
    assert.equal(honestRun.deliverables.find((d) => d.id === "DELIV-ACHIEVED-ACCURACY")?.satisfied, false);
  });
});
