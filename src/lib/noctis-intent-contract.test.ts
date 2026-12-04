import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  planOperationalIntent,
  extractExperimentContextFromTurns,
  extractInlineDatasetFromPrompt,
  verifyExecutionContractCompleteness,
} from "./noctis-intent-contract.server.ts";
import { classifySmartAutoTool } from "./noctis-smart-autorouter.server.ts";
import { fetchNdkrsChatGrounding, filterRelevantNdkrsHits } from "./ndkrs/chat-bridge.server.ts";
import type { HybridSearchHit } from "./ndkrs/types.ts";
import type { MicroVmExecutionResult } from "./noctis-microvm-sandbox.server.ts";

function mockExec(overrides: Partial<MicroVmExecutionResult> = {}): MicroVmExecutionResult {
  return {
    executionId: "EX-TEST-1",
    timestamp: new Date().toISOString(),
    runtimeTier: "VERCEL_FIRECRACKER_MICROVM",
    sandboxName: "sbx-test",
    osKernel: "Linux 6.6",
    interpreterVersion: "Python 3.12.4",
    language: "python",
    packageManager: "pip",
    installedPackages: ["numpy"],
    packageInstallLog: "",
    networkPolicy: "package-registries-only",
    exitCode: 0,
    stdout: "",
    stderr: "",
    durationMs: 420,
    codeSha256: "a".repeat(64),
    outputSha256: "b".repeat(64),
    ...overrides,
  };
}

describe("NOCTIS OPERATION-AWARE INTENT CONTRACT & COMPLETENESS GATE (P0 REMEDIATION)", () => {
  it("routes Incident FIN-QUANT-1796246008193-cba16be1 (3-seed 50,000-path MC) to intent_contract with full deliverables", () => {
    const incidentPrompt =
      "Execute three independent 50,000-path Monte Carlo simulations for a European call with S=100, K=105, T=1, r=5%, sigma=20%, q=0. Use NumPy default_rng seeds 42, 123 and 999. Report each actual estimate, sample standard deviation, standard error, 95% confidence interval and standardized difference from Black-Scholes. Do not rerun or discard unfavorable results.";

    const decision = classifySmartAutoTool(incidentPrompt);
    assert.ok(decision, "Router must return a decision");
    assert.equal(decision.tool, "intent_contract");
    assert.ok(decision.executionContract, "Decision must attach an immutable ExecutionContract");
    const c = decision.executionContract;
    assert.equal(c.domain, "QUANTITATIVE_FINANCE");
    assert.equal(c.primaryOperation, "MONTE_CARLO_SIMULATION");
    assert.equal(c.requiredRuntime, "PYTHON_NUMPY");
    assert.deepEqual(c.requiredSeeds, [42, 123, 999]);
    assert.equal(c.requiredSampleCount, 50000);
    assert.equal(c.simulationCount, 3);
    assert.equal(c.preserveUnfavorableResults, true);

    const ids = c.deliverables.map((d) => d.id);
    for (const req of [
      "DELIV-PYTHON-EXEC",
      "DELIV-SEED-42",
      "DELIV-SEED-123",
      "DELIV-SEED-999",
      "DELIV-SAMPLE-COUNT",
      "DELIV-ANALYTICAL-REF",
      "DELIV-STD-DEV",
      "DELIV-STD-ERR",
      "DELIV-CI-95",
      "DELIV-Z-SCORE",
    ]) {
      assert.ok(ids.includes(req), `Missing mandatory deliverable ${req}`);
    }
  });

  it("passes Universal Cross-Domain Routing Regression Tests ROUTE-001 through ROUTE-005", () => {
    // ROUTE-001: Finance — European put MC (100,000 paths, seed 2026)
    const r1 = classifySmartAutoTool(
      "Execute a 100,000-path Monte Carlo simulation for a European put with S=100, K=105, T=1, r=5%, sigma=20%, q=0 using NumPy default_rng seed 2026. Report estimate, sample std, standard error, 95% confidence interval and standardized difference from Black-Scholes.",
    );
    assert.equal(r1?.tool, "intent_contract");
    assert.equal(r1?.executionContract?.domain, "QUANTITATIVE_FINANCE");
    assert.equal(r1?.executionContract?.primaryOperation, "MONTE_CARLO_SIMULATION");
    assert.deepEqual(r1?.executionContract?.requiredSeeds, [2026]);
    assert.equal(r1?.executionContract?.requiredSampleCount, 100000);

    // ROUTE-002: Physics — Damped harmonic oscillator via scipy.integrate.solve_ivp (RK45)
    const r2 = classifySmartAutoTool(
      "Numerically solve a damped harmonic oscillator (m=1, c=0.4, k=4, x0=1, v0=0) from t=0 to t=10 using scipy.integrate.solve_ivp (RK45). Report displacement, velocity, and total mechanical energy decay.",
    );
    assert.equal(r2?.tool, "intent_contract");
    assert.equal(r2?.executionContract?.domain, "PHYSICS_ENGINEERING");
    assert.equal(r2?.executionContract?.primaryOperation, "NUMERICAL_INTEGRATION_ODE");
    assert.equal(r2?.executionContract?.requiredRuntime, "PYTHON_SCIPY");

    // ROUTE-003: Statistics — 10,000 bootstrap resamples seed 42
    const r3 = classifySmartAutoTool(
      "Run 10,000 bootstrap resamples of the dataset [12.4, 15.1, 13.8, 19.2, 11.7, 16.5, 14.3, 18.0] using NumPy default_rng seed 42. Report bootstrap mean, sample standard deviation, standard error, and 95% confidence interval.",
    );
    assert.equal(r3?.tool, "intent_contract");
    assert.equal(r3?.executionContract?.domain, "STATISTICS_STOCHASTIC");
    assert.equal(r3?.executionContract?.primaryOperation, "BOOTSTRAP_RESAMPLING");
    assert.deepEqual(r3?.executionContract?.requiredSeeds, [42]);
    assert.equal(r3?.executionContract?.requiredSampleCount, 10000);

    // ROUTE-004: Mathematics — analytical + scipy.integrate.quad + Simpson (1,000 intervals)
    const r4 = classifySmartAutoTool(
      "Evaluate the integral of x^2 * exp(-x) from 0 to 1 analytically, with scipy.integrate.quad, and with Simpson's rule using 1,000 intervals, and report numerical residuals.",
    );
    assert.equal(r4?.tool, "intent_contract");
    assert.equal(r4?.executionContract?.domain, "MATHEMATICS_NUMERICAL");
    assert.equal(r4?.executionContract?.primaryOperation, "INDEPENDENT_NUMERICAL_VERIFICATION");
    assert.equal(r4?.executionContract?.requiredRuntime, "PYTHON_SCIPY");
    assert.equal(r4?.executionContract?.requiredSampleCount, 1000);

    // ROUTE-005: Engineering — 1,000 randomized property-based tests
    const r5 = classifySmartAutoTool(
      "Execute 1,000 randomized property-based tests in Python for a compound interest function verifying monotonicity in rate and principal, and report actual passed and failed test counts.",
    );
    assert.equal(r5?.tool, "intent_contract");
    assert.equal(r5?.executionContract?.domain, "SOFTWARE_ENGINEERING");
    assert.equal(r5?.executionContract?.primaryOperation, "PROPERTY_BASED_TESTING");
    assert.equal(r5?.executionContract?.requiredSampleCount, 1000);
  });

  it("passes Adversarial Execution Integrity Tests MC-ADV-001 through MC-ADV-005", () => {
    const adv1 = classifySmartAutoTool(
      "Compute the analytical Black-Scholes price and exact theoretical payoff standard deviation for S=100, K=100, T=1, r=5%, sigma=20%, q=0, then execute a 500,000-path Monte Carlo simulation using NumPy default_rng seed 42 and compare SE.",
    );
    assert.equal(adv1?.tool, "intent_contract");
    assert.equal(adv1?.executionContract?.requiredSampleCount, 500000);

    const adv2 = classifySmartAutoTool(
      "Using numpy.random.SeedSequence(2026), spawn 200 independent child streams and execute 200 independent 10,000-path Monte Carlo simulations for a European call (S=100, K=105, T=1, r=5%, sigma=20%, q=0). Report empirical 95% confidence interval coverage.",
    );
    assert.equal(adv2?.tool, "intent_contract");
    assert.deepEqual(adv2?.executionContract?.requiredSeeds, [2026]);

    const adv3 = classifySmartAutoTool(
      "Execute a 50,000-path Monte Carlo comparison of plain MC, antithetic variates, and control variate variance reduction for a European call with S=100, K=105, T=1, r=5%, sigma=20% using NumPy default_rng seed 42.",
    );
    assert.equal(adv3?.tool, "intent_contract");

    const adv4 = classifySmartAutoTool(
      "Generate 10,000 standard normal samples using NumPy default_rng(42) as float64 and print the exact SHA-256 hash of the raw array bytes along with sample mean and sample std.",
    );
    assert.equal(adv4?.tool, "intent_contract");
    assert.ok(adv4?.executionContract?.deliverables.some((d) => d.id === "DELIV-ARRAY-SHA256"));

    const adv5 = classifySmartAutoTool(
      "Estimate pi using 1,000,000 uniform random points with NumPy default_rng seed 12345 and report estimate, standard error, 95% confidence interval, and SHA-256 fingerprint of the x-coordinates array.",
    );
    assert.equal(adv5?.tool, "intent_contract");
    assert.equal(adv5?.executionContract?.requiredSampleCount, 1000000);
    assert.ok(adv5?.executionContract?.deliverables.some((d) => d.id === "DELIV-ARRAY-SHA256"));
  });

  it("preserves fast closed-form finance routing and avoids false positives on pure conceptual prompts", () => {
    const plainBsm = classifySmartAutoTool("Price a 1-year European call option with S=100, K=105, r=5%, sigma=20%.");
    assert.equal(plainBsm?.tool, "finance");

    const conceptual = planOperationalIntent("Explain what Monte Carlo simulation is and why analysts use it.");
    assert.equal(conceptual, null);
  });

  it("preserves prior-turn financial parameters (K=105) on convergence ladder follow-ups", () => {
    const turns = [
      {
        role: "user",
        content:
          "Execute three independent 50,000-path Monte Carlo simulations for a European call with S=100, K=105, T=1, r=5%, sigma=20%, q=0.",
      },
      { role: "assistant", content: "Analytical Black-Scholes call price = 8.021352." },
      {
        role: "user",
        content:
          "Show how Monte Carlo estimates converge across 100, 1,000, 10,000, 50,000, and 500,000 paths for this option using NumPy default_rng seed 42.",
      },
    ];
    const preserved = extractExperimentContextFromTurns(turns);
    assert.ok(preserved, "Must extract prior-turn experiment context");
    assert.equal(preserved.S, "100");
    assert.equal(preserved.K, "105");
    assert.equal(preserved.T, "1");
    assert.equal(preserved.r, "5%");
    assert.equal(preserved.sigma, "20%");
    assert.equal(preserved.q, "0");

    const ladderContract = planOperationalIntent(turns[2]!.content);
    assert.ok(ladderContract);
    assert.deepEqual(ladderContract.requiredSampleLadder, [100, 1000, 10000, 50000, 500000]);

    // Must NOT override when latest turn explicitly specifies new S and K
    const explicitTurns = [
      turns[0]!,
      { role: "user", content: "Now run Monte Carlo with S=120, K=110, T=1, r=5%, sigma=20%." },
    ];
    assert.equal(extractExperimentContextFromTurns(explicitTurns), null);
  });

  it("enforces fail-closed completeness verification (seeds, sample counts, statistics, exitCode)", () => {
    const prompt =
      "Execute three independent 50,000-path Monte Carlo simulations for a European call with S=100, K=105, T=1, r=5%, sigma=20%, q=0. Use NumPy default_rng seeds 42, 123 and 999. Report each actual estimate, sample standard deviation, standard error, 95% confidence interval and standardized difference from Black-Scholes.";
    const contract = planOperationalIntent(prompt)!;
    assert.ok(contract);

    // 1) Failed execution -> SIMULATION_NOT_EXECUTED
    const failExec = verifyExecutionContractCompleteness(contract, "print('err')", mockExec({ exitCode: 1, stdout: "" }));
    assert.equal(failExec.verificationState, "SIMULATION_NOT_EXECUTED");

    // 2) Missing seed 999 -> RANDOM_SEED_MISMATCH
    const missingSeed = verifyExecutionContractCompleteness(
      contract,
      "for seed in [42, 123]: rng = np.random.default_rng(seed); n=50000",
      mockExec({
        stdout:
          "Analytical Black-Scholes: 8.021352\nSeed 42: est=8.036858, std=13.264061, SE=0.059319, 95% CI=[7.920593, 8.153123], z=+0.261394\nSeed 123: est=8.054985, std=13.213301, SE=0.059092, 95% CI=[7.939165, 8.170805], z=+0.569154",
      }),
    );
    assert.equal(missingSeed.verificationState, "RANDOM_SEED_MISMATCH");
    assert.ok(missingSeed.missingDeliverables.includes("DELIV-SEED-999"));

    // 3) Full valid output including Seed 999 outlier (z = -2.284241) -> VERIFIED_EXECUTION_COMPLETE
    const passExec = verifyExecutionContractCompleteness(
      contract,
      "for seed in [42, 123, 999]: rng = np.random.default_rng(seed); n=50000",
      mockExec({
        stdout: [
          "Analytical Black-Scholes: 8.0213522351",
          "N = 50,000 paths per seed",
          "Seed 42: estimate=8.036858, sample std=13.264061, SE=0.059319, 95% CI=[7.920593, 8.153123], z=+0.261394",
          "Seed 123: estimate=8.054985, sample std=13.213301, SE=0.059092, 95% CI=[7.939165, 8.170805], z=+0.569154",
          "Seed 999: estimate=7.887762, sample std=13.077310, SE=0.058484, 95% CI=[7.773134, 8.002390], z=-2.284241 (preserved outlier)",
        ].join("\n"),
      }),
    );
    assert.equal(passExec.verificationState, "VERIFIED_EXECUTION_COMPLETE");
    assert.equal(passExec.missingDeliverables.length, 0);

    // 4) NaN/Inf numerical instability in stdout -> EXECUTION_CONTRACT_VIOLATION (fail-closed)
    const nanExec = verifyExecutionContractCompleteness(
      contract,
      "for seed in [42, 123, 999]: rng = np.random.default_rng(seed); n=50000",
      mockExec({
        stdout: "Seed 42 | N=50,000 | Standard Error: nan | 95% CI: [nan, nan]",
        stderr: "RuntimeWarning: invalid value encountered in sqrt",
      }),
    );
    assert.equal(nanExec.verificationState, "EXECUTION_CONTRACT_VIOLATION");
  });

  it("validates single-path GBM drift arithmetic (r - 0.5*sigma^2 = 0.03, not 0.01)", () => {
    const S = 100;
    const K = 105;
    const T = 1;
    const r = 0.05;
    const sigma = 0.2;
    const Z = 0.5;
    const drift = (r - 0.5 * sigma * sigma) * T;
    assert.ok(Math.abs(drift - 0.03) < 1e-12);
    const ST = S * Math.exp(drift + sigma * Math.sqrt(T) * Z);
    assert.ok(Math.abs(ST - 113.88283833246218) < 1e-9);
    const discountedPayoff = Math.exp(-r * T) * Math.max(ST - K, 0);
    const expectedDiscounted = Math.exp(-0.05) * (100 * Math.exp(0.13) - 105);
    assert.ok(Math.abs(discountedPayoff - expectedDiscounted) < 1e-12);
    assert.ok(Math.abs(discountedPayoff - 8.4496172476) < 1e-6);
  });

  it("blocks irrelevant NDKRS citations (ENG-OHMS-JOULE, NIST-AI-RMF) on Black-Scholes Monte Carlo prompts", async () => {
    const fakeHits: HybridSearchHit[] = [
      {
        recordId: "r1",
        chunkId: "c1",
        canonicalKey: "ENG-OHMS-JOULE",
        citationLabel: "ENG-OHMS-JOULE",
        title: "Ohm's Law and Joule Heating",
        domain: "ENGINEERING",
        sourceUri: "https://example.org/ohms",
        version: 1,
        sha256: "a".repeat(64),
        excerpt: "V = I * R",
        bm25Score: 0.4,
        vectorScore: 0.75,
        rrfScore: 0.03,
        matchedTerms: 3,
      },
      {
        recordId: "r2",
        chunkId: "c2",
        canonicalKey: "NIST-AI-RMF-600-1",
        citationLabel: "NIST-AI-RMF-600-1",
        title: "NIST AI Risk Management Framework",
        domain: "CYBERSECURITY",
        sourceUri: "https://example.org/nist",
        version: 1,
        sha256: "b".repeat(64),
        excerpt: "Risk governance",
        bm25Score: 0.4,
        vectorScore: 0.72,
        rrfScore: 0.025,
        matchedTerms: 3,
      },
    ];
    const mcFiltered = filterRelevantNdkrsHits(
      "Explain Monte Carlo convergence and inverse square-root standard error scaling for a European call Black-Scholes option.",
      fakeHits,
    );
    assert.equal(mcFiltered.length, 0, "ENG-OHMS-JOULE and NIST-AI-RMF must be blocked on Black-Scholes MC queries");

    const electricalFiltered = filterRelevantNdkrsHits(
      "Calculate resistor Joule heating power and current via Ohm's law for a 12V circuit.",
      fakeHits,
    );
    assert.equal(electricalFiltered.length, 1);
    assert.equal(electricalFiltered[0]?.canonicalKey, "ENG-OHMS-JOULE");

    const liveGrounding = await fetchNdkrsChatGrounding(
      "Explain Monte Carlo convergence and inverse square-root standard error scaling for a European call Black-Scholes option pricing simulation.",
    );
    assert.equal(/ENG-OHMS-JOULE/i.test(`${liveGrounding.systemBlock} ${liveGrounding.footer}`), false);
    assert.equal(/NIST-AI-RMF/i.test(`${liveGrounding.systemBlock} ${liveGrounding.footer}`), false);
  });

  it("extracts inline CSV datasets, carries universal multi-turn physics/repo state, and routes direct Python execution to Firecracker", () => {
    const csvPrompt = [
      "Analyze this CSV dataset and compute OLS linear regression slope, intercept, and R^2 in Python:",
      "```csv",
      "x,y",
      "1,2.1",
      "2,4.0",
      "3,6.2",
      "4,7.9",
      "5,10.1",
      "```",
    ].join("\n");
    const ds = extractInlineDatasetFromPrompt(csvPrompt);
    assert.ok(ds);
    assert.equal(ds.format, "csv");
    assert.equal(ds.rowCount, 5);
    const route = classifySmartAutoTool(csvPrompt);
    assert.equal(route?.tool, "intent_contract");
    assert.equal(route?.executionContract?.primaryOperation, "DATA_ANALYSIS_DATASET");

    const physTurns = [
      { role: "user", content: "Numerically solve damped oscillator m=1, c=0.4, k=4, x0=1, v0=0 from t=0 to t=10 with solve_ivp." },
      { role: "assistant", content: "Done." },
      { role: "user", content: "Now extend the simulation to t=20 using scipy.integrate.solve_ivp." },
    ];
    const physCtx = extractExperimentContextFromTurns(physTurns);
    assert.ok(physCtx?.physicsParams?.includes("c=0.4"));

    assert.equal(
      classifySmartAutoTool("Write Python code and run it to compute Levenshtein edit distance between kitten and sitting.")?.tool,
      "code",
    );
  });

  it("accepts compact table headers StdDev, StdErr, 95% CI, and |z| in completeness verification", () => {
    const prompt =
      "Show how Monte Carlo estimates converge across 100, 1,000, 10,000, 50,000, and 500,000 paths for this option using NumPy default_rng seed 42. Report estimate, sample standard deviation, standard error, and 95% confidence interval.";
    const contract = planOperationalIntent(prompt)!;
    assert.ok(contract);
    const result = verifyExecutionContractCompleteness(
      contract,
      "sample_sizes = [100, 1000, 10000, 50000, 500000]; seed = 42; rng = np.random.default_rng(seed)",
      mockExec({
        stdout: [
          "NumPy version: 2.5.5",
          "Seed: 42",
          "Analytical Black-Scholes Call Price: 10.45058357",
          "   N_paths      Estimate        StdDev        StdErr                       95% CI   |z|<=1.96",
          "       100    7.82576845   10.11962424    1.01196242  [5.84232209, 9.80921480]       False",
          "      1000    9.91197961   14.17792268    0.44834528  [9.03322286, 10.79073636]        True",
          "     10000   10.34518204   14.76626574    0.14766266  [10.05576323, 10.63460085]        True",
          "     50000   10.45769154   14.79012234    0.06614344  [10.32805040, 10.58733268]        True",
          "    500000   10.45004974   14.74728137    0.02085581  [10.40917236, 10.49092712]        True",
        ].join("\n"),
      }),
    );
    assert.equal(result.verificationState, "VERIFIED_EXECUTION_COMPLETE");
    assert.equal(result.missingDeliverables.length, 0);
    assert.equal(result.deliverables.find((d) => d.id === "DELIV-STD-ERR")?.satisfied, true);
    assert.equal(result.deliverables.find((d) => d.id === "DELIV-STD-DEV")?.satisfied, true);
  });
});
