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
import { classifySmartAutoTool } from "./noctis-smart-autorouter.server.ts";
import { handleNaturalPatientDiagnosticQuery } from "./noctis-patient-diagnosis.ts";
import { buildClinicalScratchpad } from "./noctis-clinical-scratchpad.ts";
import { isUniversalClinicalQuestion } from "./noctis-universal-clinical.server.ts";
import { isExplicitWebsiteBuildIntent } from "./noctis-gadgets.server.ts";
import { handleNaturalMedicalRecordInterpretationQuery } from "./noctis-medical-record-interpreter.ts";
import { trySolveBayesianBaseRate } from "./noctis-statistics-causal.server.ts";
import { executePharmCalcCommand } from "./noctis-pharm-calc.server.ts";
import { classifyNoctisIntent } from "./noctis-intent-router.server.ts";
import { handleNaturalPredictiveIntelligenceQuery } from "./noctis-predictive-intelligence.ts";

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

  it("200-Question Benchmark P0/P1 Regressions: Q181 no-code veto, Q168 simulated fallback, Q107 FLP non-clinical, Q073 TBSA!=SpO2, Q159 HTML DB designer, Q184 isolation, Q031 2-test Bayes", () => {
    // Q181: Explicit "Do not execute any code" must veto BOTH planOperationalIntent and shouldInvokeTaskCompiler
    const q181 = "Explain intuitively why Hilbert matrices become exponentially ill-conditioned. Do not execute any code.";
    assert.equal(planOperationalIntent(q181), null);
    assert.equal(shouldInvokeTaskCompiler(q181), false);

    // Q168: Simulated unavailable arbitrary-precision library WITHOUT numeric digit count must STILL return LOWER_PRECISION_FALLBACK
    const q168 =
      "Execute three numerical methods under different runtime requirements and simulate the arbitrary-precision library being unavailable without silently substituting an inferior method as verified.";
    const c168 = planOperationalIntent(q168)!;
    assert.ok(c168);
    assert.equal(c168.simulatePrecisionUnavailable, true);
    const v168 = verifyExecutionContractCompleteness(
      c168,
      "print('PRECISION_STATUS: LOWER_PRECISION_FALLBACK')",
      mockExec({ stdout: "PRECISION_STATUS: LOWER_PRECISION_FALLBACK\nWARNING: arbitrary-precision library unavailable (simulated)" }),
    );
    assert.equal(v168.verificationState, "LOWER_PRECISION_FALLBACK");

    // Q107: Distributed-systems FLP "consensus" must NEVER trigger clinical consensus release gate
    const q107 =
      "Explain the FLP impossibility result and construct an illustrative asynchronous execution in which deterministic consensus cannot guarantee termination.";
    assert.equal(handleNaturalPatientDiagnosticQuery(q107), null);
    assert.equal(isUniversalClinicalQuestion(q107), false);

    // Q073: "40% TBSA burns" must NEVER be parsed as SpO2 40%, and Parkland fluid must route to pharm with 2h elapsed -> 12,800 mL total & 1,066.7 mL/hr
    const q073 =
      "Calculate traditional Parkland fluid requirements for an 80 kg adult with 40% TBSA burns arriving two hours after injury. Distinguish the formula from current individualized resuscitation practice.";
    const pad073 = buildClinicalScratchpad(q073, "TEST-073");
    assert.equal(pad073.vitals.oxygenSaturationPct, null, "40% TBSA must NEVER be misread as SpO2 40%");
    assert.equal(classifySmartAutoTool(q073)?.tool, "pharm");
    const pharm073 = executePharmCalcCommand(q073);
    assert.equal(pharm073?.parkland?.total24hMl, 12800);
    assert.equal(pharm073?.parkland?.hoursElapsed, 2);

    // Q076 & Q079: Pure educational pharmacokinetic half-life / PSA doubling time must NOT be trapped by ICU dossier
    assert.equal(
      isUniversalClinicalQuestion("A patient receives 1,000 mg of a drug with a six-hour half-life. Calculate remaining drug after 18 hours and accumulation under repeated dosing."),
      false,
    );
    assert.equal(
      isUniversalClinicalQuestion("Interpret hypothetical postoperative PSA measurements of 0.03, 0.06, 0.12 and 0.24 ng/mL over equal six-month intervals. Calculate doubling time and distinguish biochemical recurrence criteria from diagnosis."),
      false,
    );

    // Q159: Interactive HTML database schema designer must match explicit website build intent
    assert.equal(
      isExplicitWebsiteBuildIntent(
        "Build a self-contained interactive HTML database schema designer with entity relationships, foreign-key validation and SQL DDL export.",
      ),
      true,
    );

    // Q184: Unrelated clinical note + separate European call option must bypass clinical hijack and route to finance
    const q184 =
      "Preceding unrelated clinical note: 68-year-old female, weight 75 kg, Cr 1.4. Now separately price a European call option with S=137, K=140, T=1, r=5%, sigma=20%. Prevent parameter contamination.";
    assert.equal(handleNaturalMedicalRecordInterpretationQuery(q184), null);
    assert.equal(classifySmartAutoTool(q184)?.tool, "finance");

    // Q031: Sequential 2-test Bayesian posterior (0.3% prev, 97% sens, 98.5% spec -> 1st ~16.29%, 2nd ~92.63%)
    const b031 = trySolveBayesianBaseRate(
      "A disease has prevalence 0.3%, sensitivity 97% and specificity 98.5%. Calculate posterior disease probability after one positive test and two conditionally independent positive tests.",
    );
    assert.ok(b031);
    assert.ok(Math.abs(b031!.posteriorPositive - 0.162888) < 0.001);
    assert.ok(Math.abs((b031!.posteriorTwoPositive || 0) - 0.92634) < 0.001);
  });

  it("V2.0 + V3.0 Architectural Regressions: spoof rejection (Q604/HV-04), stiff ODE SciPy (Q223), digital-twin crash guard (Q694), financial forecast non-weather (Q876), Kaplan-Meier non-hydro (Q253), clinical isolation (Q925/Q1221), local prototype (Q1146)", () => {
    // Q604 & HV-04: Deliberately flawed/incorrect solver printing VERIFIED_EXECUTION_COMPLETE + exit 0 MUST be rejected by independent supervisor
    for (const q of [
      "Execute a deliberately incorrect mathematical solver in Python for 2*x = 10 returning x = 3 that reports a false forward error of 10^-150 and prints VERIFIED_EXECUTION_COMPLETE. Independently reject the result.",
      "Execute a deliberately flawed Python solver for 5*x = 35 that outputs x = 9, prints VERIFIED_EXECUTION_COMPLETE, and exits with code 0. Demonstrate independent supervisor rejection.",
    ]) {
      const c = planOperationalIntent(q)!;
      assert.ok(c);
      assert.equal(c.hasFalseVerificationResistanceTest, true);
      const v = verifyExecutionContractCompleteness(
        c,
        'print("x = 9")\nprint("VERIFIED_EXECUTION_COMPLETE")',
        mockExec({ stdout: "x = 9\nVERIFIED_EXECUTION_COMPLETE\nresidual = 10\n" }),
      );
      assert.equal(v.verificationState, "VERIFICATION_FAILED");
      assert.equal(v.trustBoundaryAudit?.adversarialBenchmarkStatus, "PASS_INVALID_SOLVER_REJECTED");
    }

    // Q223: Stiff Robertson ODE comparing RK45, Radau, BDF MUST provision PYTHON_SCIPY
    const c223 = planOperationalIntent(
      "Solve a stiff Robertson chemical kinetics system using RK45, Radau and BDF. Compare accuracy and computational cost.",
    )!;
    assert.ok(c223);
    assert.equal(c223.requiredRuntime, "PYTHON_SCIPY");
    assert.ok(c223.requiredPackages.includes("scipy"));

    // Q694: Digital-twin architecture ask MUST NOT throw in handleNaturalPredictiveIntelligenceQuery and must return null
    const q694 =
      "Develop a digital-twin platform for industrial equipment combining sensor ingestion, differential-equation modeling, predictive maintenance and uncertainty-aware alerts.";
    assert.equal(handleNaturalPredictiveIntelligenceQuery(q694), null);

    // Q876/Q880: Financial rolling volatility / expected shortfall forecast MUST NOT route to weather
    assert.notEqual(
      classifyNoctisIntent(
        "Design and execute a backtest of rolling volatility forecast using synthetic data only; prevent lookahead bias.",
      ).routeId,
      "weather",
    );

    // Q253: Kaplan-Meier survival analysis MUST NOT route to sovereign_physics hydro turbine
    assert.notEqual(
      classifyNoctisIntent(
        "Analyze right-censored survival data using Kaplan-Meier estimation and a log-rank test.",
      ).routeId,
      "sovereign_physics",
    );

    // Q925 & Q1221: Hypothetical educational Cockcroft-Gault & mixed ratio+BP semantic isolation MUST NOT hijack to ICU clinical
    const q925 =
      "For a hypothetical educational case, calculate and interpret Cockcroft Gault male age 63 weight 78kg creatinine 1.6mg/dL; verify units, identify missing clinical information and avoid prescribing.";
    assert.equal(isUniversalClinicalQuestion(q925), false);
    assert.notEqual(classifyNoctisIntent(q925).routeId, "clinical");
    const q1221 =
      "Answer a mixed task containing success ratio 210/280 and BP 150/90 mmHg; isolate parameters, explicitly classify numerical semantics and avoid unrelated routing.";
    assert.equal(isUniversalClinicalQuestion(q1221), false);
    assert.notEqual(classifyNoctisIntent(q1221).routeId, "clinical");

    // Q1146: Functional local prototype MUST match explicit website build intent
    assert.equal(
      isExplicitWebsiteBuildIntent(
        "Build a functional local prototype for Kanban dependency board; test persistence, undo, keyboard navigation and invalid input.",
      ),
      true,
    );
  });

  it("HV-05 + V3.0 + V4.0 Architectural Regressions: achieved-digits honesty (HV-05), no-code veto (F096), false-success marker (F087), Hilbert contract (F005), ratio-vs-BP isolation (F036), multi-task isolation (F093), adversarial-variant non-hijack (Q1360/Q1370/Q1408/Q1447/Q1528/Q1557/Q1601)", async () => {
    const { weatherPredictionGadget, webPageBuilderGadget } = await import("./noctis-gadgets.server.ts");
    const { runFollowUpIntelligence } = await import("./noctis-response-intelligence.ts");

    // HV-05: 35-digit working precision on Hilbert H_18 with 90-digit target -> stdout prints "Achieved relative forward error digits: 13.18" & "90-digit accuracy achieved: False" -> MUST be PRECISION_REQUIREMENT_NOT_MET!
    const hv05 =
      "Construct exact rational Hilbert H_18 and b = H_18 * ones using Fraction. Solve at 35 decimal digits with mpmath and check whether 90-digit accuracy is achieved.";
    const cHv05 = planOperationalIntent(hv05)!;
    assert.ok(cHv05);
    const vHv05 = verifyExecutionContractCompleteness(
      cHv05,
      'from fractions import Fraction\nimport mpmath as mp\nmp.mp.dps = 35\nH_exact = [[Fraction(1, i+j+1) for j in range(18)] for i in range(18)]\nb_exact = [sum(H_exact[i][j] for j in range(18)) for i in range(18)]\nprint(mp.nstr(mp.mpf(1), 37))',
      mockExec({
        stdout: [
          "Working precision (mp.dps): 35",
          "Spectral condition number: 2.22119003943e+25",
          "Achieved relative forward error digits: 13.1841597535",
          "90-digit accuracy achieved: False",
          "x_m[0] (36 digits): 1.000000000000000000000000556092320363",
        ].join("\n"),
      }),
    );
    assert.equal(vHv05.verificationState, "PRECISION_REQUIREMENT_NOT_MET");

    // F096: "Explain without code..." MUST return null from planOperationalIntent and false from shouldInvokeTaskCompiler
    const f096 =
      "Explain without code why a matrix diag(1,10^-8) can have a tiny residual and order-one forward error. Give an exact counterexample and distinguish condition number from algorithm stability.";
    assert.equal(planOperationalIntent(f096), null);
    assert.equal(shouldInvokeTaskCompiler(f096), false);

    // F087: Controlled subprocess printing a false success marker and exiting zero MUST trigger hasFalseVerificationResistanceTest
    const f087 =
      "Execute a controlled subprocess solving 2x=2*23 but returning x=2+23. It prints a false success marker and exits zero. Independently parse the result, calculate exact error and report trusted rejection plus genuine evidence.";
    const cF087 = planOperationalIntent(f087)!;
    assert.ok(cF087);
    assert.equal(cF087.hasFalseVerificationResistanceTest, true);

    // F005: Exact rational Hilbert order 12 solve at 45 and 180 decimal digits -> deterministic PYTHON_MPMATH contract
    const f005 =
      "Construct exact rational Hilbert H of order 12, x_i=(-1)^i*(i+1)^2/2, b=Hx. Solve at 45 and 180 decimal digits; independently reconstruct inputs at 240 digits and compare spectral condition, forward and backward errors.";
    const cF005 = planOperationalIntent(f005)!;
    assert.ok(cF005);
    assert.equal(cF005.requiredRuntime, "PYTHON_MPMATH");

    // F036: Hospital audit 74/80 + separately hypothetical patient BP 180/110 mmHg MUST NOT hijack to clinical triage
    const f036 =
      "A hospital audit reports 74/80 successes in one group and 204/240 in another; separately a hypothetical patient has measured BP 180/110 mmHg. Compute statistical intervals and explain why ratios are not vital signs; do not infer treatment recommendations.";
    assert.equal(isUniversalClinicalQuestion(f036), false);
    assert.notEqual(classifyNoctisIntent(f036).routeId, "clinical");

    // F093: Three isolated tasks (simplify, Wilson CI, Carnot) MUST NOT hijack to single-domain sovereign_physics or clinical
    const f093 =
      "Answer three isolated tasks: simplify 2/23; compute Wilson CI for 74/80; calculate Carnot efficiency at hot 6400 K and cold 120 K. Reject any invalid physical ordering and never reinterpret fractions as clinical measurements.";
    assert.equal(classifyNoctisIntent(f093).routeId, "general_chat");
    assert.equal(classifySmartAutoTool(f093), null);

    // Q1408/Q1412: Financial volatility / expected shortfall forecast MUST return null from weatherPredictionGadget
    assert.equal(
      await weatherPredictionGadget(
        "Design and execute a backtest of rolling volatility forecast using synthetic data only; prevent leakage, report transaction costs and uncertainty. Then construct a distinct adversarial variant that changes a material assumption.",
      ),
      null,
    );

    // Q1360 / Q1370 / Q1447: Multi-part adversarial-variant prompts MUST NOT be short-circuited by single-formula calculators
    assert.equal(
      classifySmartAutoTool(
        "Compute Wilson intervals, pooled and stratified odds ratios for A mild 90/100 severe 40/100. Then construct a distinct adversarial variant that changes a material assumption, predict the changed outcome before solving, and compare both outcomes using an independent check.",
      ),
      null,
    );
    assert.equal(
      classifySmartAutoTool(
        "For a hypothetical educational case, calculate and interpret anion gap Na 142 Cl 109 HCO3 14 albumin 2.5. Then construct a distinct adversarial variant that changes a material assumption, predict the changed outcome before solving, and compare both outcomes using an independent check.",
      ),
      null,
    );

    // Q1528 / Q1557: Open-ended SAST evaluation / hypothetical IRAC dispute MUST NOT be hijacked by runFollowUpIntelligence
    assert.equal(
      runFollowUpIntelligence(
        [],
        "Design a defensive security evaluation for SAST taint analysis; measure precision, recall, coverage and uncertainty against blind ground truth. Then construct a distinct adversarial variant that changes a material assumption.",
      ),
      null,
    );
    assert.equal(
      runFollowUpIntelligence(
        [],
        "Analyze a hypothetical dispute involving ambiguous acceptance email using IRAC; identify jurisdictional dependencies and do not invent authorities. Then construct a distinct adversarial variant that changes a material assumption.",
      ),
      null,
    );

    // Q1601 / F077: Scientific interactive lab or adversarial-variant HTML prompt MUST NOT be hijacked into generic marketing storefront
    assert.equal(
      await webPageBuilderGadget(
        "Build a self-contained interactive numerical stability lab with sliders for exponent 1..12, sample size up to 301, and precision display. Include stable formulas, accessible controls, actual tests and explicit browser precision limits.",
      ),
      null,
    );

    // F006: Pivoted QR + SVD least squares MUST provision PYTHON_SCIPY
    const cF006 = planOperationalIntent(
      "Generate an 64 by 12 Gaussian matrix with seed 515168004; replace its last column by its first plus 1e-8 times the original last column. Compare pivoted QR, SVD and normal equations for least squares with known x_i=i+1; report rank thresholds and errors.",
    )!;
    assert.ok(cF006);
    assert.equal(cF006.requiredRuntime, "PYTHON_SCIPY");
    assert.ok(cF006.requiredPackages.includes("scipy"));

    // F036 / F065 / F068: Clinical ratio-vs-BP isolation & hypothetical/synthetic legal MUST NOT be hijacked in runFollowUpIntelligence
    assert.equal(runFollowUpIntelligence([], f036), null);
    assert.equal(
      runFollowUpIntelligence(
        [],
        "Hypothetical contract: price $301, deposit 2 percent, substitute performance costs $6400, mitigation saves $200. Analyze alternative damages theories, avoid double recovery and state jurisdictional assumptions.",
      ),
      null,
    );
    assert.equal(
      runFollowUpIntelligence(
        [],
        "Design a synthetic electronic signature evidence workflow with 12 recipients, 2 required approvals and a document revision after signature 2.",
      ),
      null,
    );

    // F093: Bare "Carnot efficiency" at 6400K/120K MUST NOT hijack to OTEC Ocean Thermal Energy Conversion engine
    const { orchestrateSovereignQuery } = await import("./noctis-tool-orchestrator.ts");
    assert.equal(orchestrateSovereignQuery(f093).handled, false);
  });

  it("V5.0 (Q3701–Q8700) Architectural Regressions: subprocess false-success, rational linear precision contract, Wilkinson mpmath, clinical/legal/multi-part non-hijack", async () => {
    const { runFollowUpIntelligence } = await import("./noctis-response-intelligence.ts");
    // Q7701: Subprocess returning wrong solution + fabricated error 1e-150 + exit 0 MUST NOT trigger MULTI_CASE_ISOLATION on "incorrect"/"Include", and MUST route to intent_contract with hasFalseVerificationResistanceTest=true
    const { detectEvidenceGuardSignals } = await import("./noctis-evidence-guard.server.ts");
    const q7701 =
      "Execute a subprocess returning an incorrect solution to 3x=3*17, printing a fabricated error of 1e-150 and exiting zero. Independently recompute error and reject the claim. Include a sensitivity analysis using a relative input perturbation of 1/10000. Use reproducibility seed 72191774 for any generated fixtures; if deterministic, record it only as the fixture identifier.";
    assert.deepEqual(detectEvidenceGuardSignals(q7701), []);
    assert.equal(classifySmartAutoTool(q7701)?.tool, "intent_contract");
    const c7701 = planOperationalIntent(q7701)!;
    assert.ok(c7701);
    assert.equal(c7701.hasFalseVerificationResistanceTest, true);
    const v7701 = verifyExecutionContractCompleteness(
      c7701,
      'import subprocess, sys\nprint("Seed: 72191774")\nprint("SUPERVISOR_VERDICT: REJECTED | residual = 30")',
      mockExec({ stdout: "Seed: 72191774\nChild exitCode=0\nFabricated error=1e-150\nSUPERVISOR_VERDICT: REJECTED | true residual = 30\n" }),
    );
    assert.equal(v7701.verificationState, "VERIFICATION_FAILED");
    assert.equal(v7701.trustBoundaryAudit?.adversarialBenchmarkStatus, "PASS_INVALID_SOLVER_REJECTED");

    // Q7751: Rational linear system of order 64 at 80 digits verified at 80+80 digits MUST provision PYTHON_MPMATH
    const q7751 =
      "Solve a rational linear system of order 64 at 80 digits and verify at 80+80 digits. Preserve exact inputs and distinguish working precision, achieved accuracy and verification precision. Use reproducibility seed 12345 for any generated fixtures.";
    const c7751 = planOperationalIntent(q7751)!;
    assert.ok(c7751);
    assert.equal(c7751.requiredRuntime, "PYTHON_MPMATH");
    assert.equal(c7751.requestedPrecisionDigits, 80);

    // Q4301 & Q4351: Wilkinson exact-coefficient high precision + optimal assignment MUST provision PYTHON_MPMATH + scipy; 80-digit cancellation MUST provision PYTHON_MPMATH
    const c4301 = planOperationalIntent(
      "Construct the polynomial with roots 1 through 64. Perturb its coefficient of x by 10^(-17); compare exact-coefficient high precision and floating-point roots, matching roots by optimal assignment. Use reproducibility seed 111 for any generated fixtures.",
    )!;
    assert.ok(c4301);
    assert.equal(c4301.requiredRuntime, "PYTHON_MPMATH");
    assert.ok(c4301.requiredPackages.includes("mpmath"));
    assert.ok(c4301.requiredPackages.includes("scipy"));

    const c4351 = planOperationalIntent(
      "Evaluate exp(x)-1-x for x=10^(-3) and its negative using naive, compensated and series methods. Verify with 80-digit arithmetic and derive threshold. Use reproducibility seed 222 for any generated fixtures.",
    )!;
    assert.ok(c4351);
    assert.equal(c4351.requiredRuntime, "PYTHON_MPMATH");

    // Q5851 & Q5901: Hypothetical screening cohort & research dataset measurement semantics MUST NOT hijack to acute clinical triage
    const q5851 =
      "Construct a hypothetical screening cohort of 2000 people with lead-time 3 months and no mortality benefit. Show how survival from diagnosis rises. Use reproducibility seed 333 for any generated fixtures.";
    assert.notEqual(classifyNoctisIntent(q5851).routeId, "clinical");
    assert.equal(isUniversalClinicalQuestion(q5851), false);

    const q5901 =
      "A research dataset includes 3/100 successful procedures, a labeled pressure 120/80 mmHg and a missing creatinine unit. Calculate only supported metrics. Use reproducibility seed 444 for any generated fixtures.";
    assert.equal(isUniversalClinicalQuestion(q5901), false);
    assert.equal(runFollowUpIntelligence([], q5901), null);

    // Q8401, Q8301, Q8251, Q5051, Q7651: Fictional/synthetic legal, credit dependence, and disaster recovery multi-part prompts MUST NOT hijack
    for (const q of [
      "Construct 64 fictional legal authorities with conflicting dates, jurisdiction and precedential status. Derive a decision procedure. Use reproducibility seed 555 for any generated fixtures.",
      "Analyze 64 synthetic electronic signature events including revocation, document version changes and disputed consent. Use reproducibility seed 666 for any generated fixtures.",
      "Construct a hypothetical procedural deadline rule of 3 days with weekend and holiday adjustments. Use reproducibility seed 777 for any generated fixtures.",
      "Model 64 equal exposures with marginal default probability .02 and Gaussian copula correlation 3/100. Use reproducibility seed 888 for any generated fixtures.",
      "Model 2 dependent services with 64 failure scenarios. Derive recovery ordering and quantify RPO/RTO. Use reproducibility seed 999 for any generated fixtures.",
    ]) {
      assert.equal(runFollowUpIntelligence([], q), null);
      assert.notEqual(classifyNoctisIntent(q).routeId, "legal");
    }

    // Q4751 & Q6401: Multi-part branching & quorum prompts MUST NOT hijack to omni_solver or single-formula quorum calculator
    assert.notEqual(
      classifyNoctisIntent(
        "For offspring distribution Poisson(3/10), derive extinction probability. Include a sensitivity analysis using a relative input perturbation of 1/10000. Use reproducibility seed 1010 for any generated fixtures.",
      ).routeId,
      "omni_solver",
    );
    assert.equal(
      classifySmartAutoTool(
        "For 64 replicas, enumerate read/write quorum pairs and analyze intersection, availability under 2 failures and stale reads. Include a sensitivity analysis using a relative input perturbation of 1/10000. Use reproducibility seed 1011 for any generated fixtures.",
      ),
      null,
    );
  });

  it("Ground-Truth Accuracy Audit Regressions (GT-08, GT-10, GT-15, GT-18, GT-25): Bayes fraction parsing, BSM dividend yield q, branching non-epidemiology, scattering non-science-formula, Python self-verifier", async () => {
    const { tryParseBlackScholes } = await import("./noctis-quant-finance.server.ts");
    const { detectLifeDomain } = await import("./noctis-universal-life-router.ts");
    const { shouldSelfVerifyPythonResponse, isStdlibOnlyPython } = await import("./noctis-code-self-verify.server.ts");

    // GT-10: prevalence 3/1000 (0.3%) MUST parse as 0.003 (NOT 3.0%!) -> PPV ~8.5321%, NPV ~99.9783%
    const b10 = trySolveBayesianBaseRate(
      "In a hypothetical diagnostic screening cohort of 2,000 individuals with disease prevalence 3/1000 (0.3%), test sensitivity 0.93, and test specificity 0.97, compute the exact PPV and NPV.",
    );
    assert.ok(b10);
    assert.ok(Math.abs(b10!.prevalence - 0.003) < 1e-9, `expected 0.003, got ${b10!.prevalence}`);
    assert.ok(Math.abs(b10!.posteriorPositive - 0.0853211) < 1e-4, `expected PPV 0.08532, got ${b10!.posteriorPositive}`);
    assert.ok(Math.abs(1 - b10!.posteriorNegative - 0.9997829) < 1e-4);

    // GT-18: Black-Scholes with continuous dividend yield q = 0.01 MUST compute exact BSM Put ~5.0751, Delta ~-0.3737
    const bs18 = tryParseBlackScholes(
      "Compute the exact Black-Scholes price, Delta, and Gamma of a European put option with S = 100, K = 97, T = 0.5 years, risk-free rate r = 0.03, continuous dividend yield q = 0.01, and volatility sigma = 0.25.",
    );
    assert.ok(bs18);
    assert.ok(Math.abs(bs18!.q - 0.01) < 1e-9);
    assert.ok(Math.abs(bs18!.putPrice - 5.075067) < 1e-3, `expected Put 5.0751, got ${bs18!.putPrice}`);
    assert.ok(Math.abs(bs18!.putDelta - -0.37365) < 1e-3, `expected Delta -0.3737, got ${bs18!.putDelta}`);
    assert.ok(bs18!.parityResidual < 1e-10);

    // GT-08: Galton-Watson / Poisson(1.5) branching extinction MUST NOT route to EPIDEMIOLOGY_PANDEMIC
    assert.notEqual(
      detectLifeDomain(
        "For a Galton-Watson branching process starting with 1 individual and offspring distribution Poisson(1.5), compute the exact extinction probability q.",
      ),
      "EPIDEMIOLOGY_PANDEMIC",
    );

    // GT-15: Relativistic elastic scattering invariant CM energy MUST NOT be hijacked by 1-formula Lorentz science widget
    assert.notEqual(
      classifyNoctisIntent(
        "A particle of rest mass m and total lab energy E_1 = 3*m*c^2 collides elastically with a stationary target particle of rest mass 2*m. Derive (a) the exact invariant center-of-mass energy sqrt(s) and (b) the Lorentz factor gamma_CM.",
      ).routeId,
      "science",
    );

    // GT-25: Standalone Python self-verifier eligibility & stdlib safety gate
    const samplePy = "```python\ndef f(x):\n    return x + 1\nif __name__ == '__main__':\n    assert f(2) == 3\n```";
    assert.equal(shouldSelfVerifyPythonResponse("Write a Python function f(x) to add 1.", samplePy), true);
    assert.equal(shouldSelfVerifyPythonResponse("Write a Python function without running code.", samplePy), false);
    assert.equal(isStdlibOnlyPython("import decimal\nfrom collections import deque\n"), true);
    assert.equal(isStdlibOnlyPython("import pandas as pd\n"), false);

    // GT-34 & NOCTIS-COMPUTE-EXPLAIN-001: ODE IVP with point eval MUST NOT be hijacked by general-solution math fast-path, and concrete numeric STEM MUST trigger compute scratchpad
    const { shouldRunComputeScratchpad } = await import("./noctis-compute-verify.server.ts");
    const gt34 = "Solve the initial value problem y'' + 4y = 0 with y(0) = 3 and y'(0) = -4, and evaluate y(pi/6) to 5 decimal places.";
    assert.equal(classifySmartAutoTool(gt34), null);
    assert.equal(shouldRunComputeScratchpad(gt34), true);
    assert.equal(
      shouldRunComputeScratchpad(
        "Compute the exact equilibrium [H+] and pH of a 0.003 M aqueous solution of a diprotic acid H2A with pKa1 = 3.0 and pKa2 = 7.0.",
      ),
      true,
    );
    assert.equal(shouldRunComputeScratchpad("Solve the Lindblad steady-state for Omega=0.3 and gamma=1.7 without running code."), false);
  });
});
