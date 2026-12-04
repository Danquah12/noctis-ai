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

  it("generalizes to arbitrary unseen computational execution (seed 8675309 & BLIND-EXEC-001..006) and enforces ddof=1 + canonical LE serialization", () => {
    const blindSeed8675309 =
      "Execute Python using NumPy default_rng with seed 8675309 to generate 1,234,567 float64 uniform random samples. Report first five, last five, sample mean, sample standard deviation, minimum, maximum, canonical little-endian C-order byte count, full SHA-256 fingerprint, and actual Python stdout.";
    const r0 = classifySmartAutoTool(blindSeed8675309);
    assert.equal(r0?.tool, "intent_contract");
    const c0 = r0!.executionContract!;
    assert.equal(c0.primaryOperation, "GENERAL_COMPUTATIONAL_EXECUTION");
    assert.deepEqual(c0.requiredSeeds, [8675309]);
    assert.equal(c0.requiredSampleCount, 1234567);
    assert.equal(c0.requiresCanonicalSerialization, true);
    assert.equal(c0.requiresSampleStdDdof1, true);
    const ids0 = c0.deliverables.map((d) => d.id);
    for (const req of [
      "DELIV-PYTHON-EXEC",
      "DELIV-RNG-ALGORITHM",
      "DELIV-SEED-8675309",
      "DELIV-SAMPLE-COUNT",
      "DELIV-FIRST-FIVE",
      "DELIV-LAST-FIVE",
      "DELIV-SAMPLE-MEAN",
      "DELIV-SAMPLE-STD-DDOF1",
      "DELIV-MINIMUM",
      "DELIV-MAXIMUM",
      "DELIV-CANONICAL-SERIALIZATION",
      "DELIV-ARRAY-SHA256",
      "DELIV-RAW-STDOUT",
    ]) {
      assert.ok(ids0.includes(req), `Missing mandatory deliverable ${req}`);
    }

    // Gate MUST REJECT buggy code missing ddof=1 and missing canonical little-endian '<f8' serialization
    const buggyVerify = verifyExecutionContractCompleteness(
      c0,
      "rng = np.random.default_rng(8675309); samples = rng.random(1234567); std = np.std(samples); h = hashlib.sha256(samples.tobytes()).hexdigest()",
      mockExec({
        stdout: "Seed: 8675309\nCount: 1234567\nFirst five: [0.37]\nLast five: [0.83]\nMean: 0.500007\nSample SD: 0.2887\nMin: 1e-6\nMax: 0.999999\nSHA-256: " + "a".repeat(64),
      }),
    );
    assert.notEqual(buggyVerify.verificationState, "VERIFIED_EXECUTION_COMPLETE");
    assert.ok(buggyVerify.missingDeliverables.includes("DELIV-SAMPLE-STD-DDOF1"));
    assert.ok(buggyVerify.missingDeliverables.includes("DELIV-CANONICAL-SERIALIZATION"));

    // BLIND-EXEC-001 through BLIND-EXEC-006 must ALL route to intent_contract
    const blindPrompts = [
      "Execute NumPy default_rng seed 718293 to generate a 317 by 219 standard normal float64 matrix. Report its shape, first and last five flattened elements, Frobenius norm, mean, sample standard deviation and full SHA-256 digest of its canonical little-endian C-order representation. Provide actual Python stdout.",
      "Using NumPy default_rng seed 918273, generate a 120 by 80 standard normal matrix. Execute singular value decomposition. Report the five largest and five smallest singular values, numerical rank, condition number, Frobenius reconstruction error and SHA-256 digest of the original matrix. Provide actual runtime outputs.",
      "Execute NumPy to generate a 4096-sample signal sampled at 4096 Hz, containing sinusoids at 137 Hz and 389 Hz with amplitudes 1.7 and 0.6, plus Gaussian noise with standard deviation 0.1 using default_rng seed 37281. Compute the FFT, identify the dominant frequencies and amplitudes, and report the full signal-array SHA-256 digest and actual stdout.",
      "Generate 100,003 random integers between -1000000 and 1000000 using NumPy default_rng seed 928371. Sort the array, calculate the median, number of unique values, minimum, maximum and SHA-256 digests of the original and sorted canonical little-endian int64 arrays. Verify sorting invariants using actual Python execution.",
      "Execute scipy.integrate.solve_ivp to solve the Lorenz system with sigma=10, rho=28, beta=8/3 and initial state [1,1,1] over t=0 to 20. Use DOP853, rtol=1e-10, atol=1e-12 and 2001 equally spaced evaluation points. Report final state, solver status, function evaluation count and SHA-256 digest of the canonical solution array. Provide actual Python stdout.",
      "Execute four independent Python tasks: generate 73,219 uniform samples using seed 98271; compute the eigenvalues of matrix [[4,2,1],[2,5,3],[1,3,6]]; numerically integrate exp(-x*x) from -2 to 3; and calculate SHA-256 of the UTF-8 string Noctis-Execution-Integrity-2026. Report separate execution contracts, actual outputs and raw stdout. Do not substitute illustrative values.",
    ];
    for (const [idx, bp] of blindPrompts.entries()) {
      const dec = classifySmartAutoTool(bp);
      assert.equal(dec?.tool, "intent_contract", `BLIND-EXEC-00${idx + 1} failed to route to intent_contract (got ${dec?.tool})`);
    }
    // Verify BLIND-EXEC-006 decomposed into 4 independent task contracts
    const c6 = planOperationalIntent(blindPrompts[5]!)!;
    assert.equal(c6.primaryOperation, "COMPARATIVE_MULTI_METHOD_EXECUTION");
    assert.equal(c6.methodContracts?.length, 4);
    assert.ok(c6.requiredPackages.includes("scipy"));
  });

  it("decomposes comparative multi-method tasks (EXEC-HASH-002 & COMP-001..005) and classifies deliberate method failures as PARTIAL_VERIFICATION", () => {
    // EXEC-HASH-002: Separate arrays vs Combined (1000000, 2) matrix
    const execHash002 =
      "Compare two Monte Carlo pi estimation methods using NumPy default_rng seed 12345 and 1,000,000 points per method. Method A: generating x and y as separate arrays. Method B: generating a single array with shape (1000000, 2). Report inside-circle counts, both pi estimates, standard errors, and both coordinate-array SHA-256 fingerprints.";
    const cHash = planOperationalIntent(execHash002)!;
    assert.equal(cHash.primaryOperation, "COMPARATIVE_MULTI_METHOD_EXECUTION");
    assert.equal(cHash.methodContracts?.length, 2);
    assert.ok((cHash.expectedDigestCount || 0) >= 2);

    // If only Method A is printed, verification MUST NOT claim VERIFIED_EXECUTION_COMPLETE!
    const partialOnlyA = verifyExecutionContractCompleteness(
      cHash,
      "rng = np.random.default_rng(12345); x = np.ascontiguousarray(rng.random(1000000), dtype='<f8'); h = hashlib.sha256(x.tobytes(order='C')).hexdigest()",
      mockExec({
        stdout: "Method A: Seed 12345 | N=1000000 | pi=3.140920 | SE=0.001642 | SHA-256: " + "8".repeat(64),
      }),
    );
    assert.equal(partialOnlyA.verificationState, "PARTIAL_VERIFICATION");

    // COMP-001: 3-method numerical integration
    const comp1 = planOperationalIntent(
      "Execute numerical integration of exp(-x*x) from -2 to 3 using SciPy quad, composite Simpson's rule with 10,000 intervals, and Monte Carlo integration with 500,000 uniform samples using seed 82719. Report all three estimates, applicable uncertainty measures, numerical residuals and actual stdout.",
    )!;
    assert.equal(comp1.primaryOperation, "COMPARATIVE_MULTI_METHOD_EXECUTION");
    assert.equal(comp1.methodContracts?.length, 3);
    assert.ok(comp1.requiredPackages.includes("scipy"));

    // COMP-002: 4 BitGenerators
    const comp2 = planOperationalIntent(
      "Generate 100,000 uniform float64 samples separately using NumPy PCG64, PCG64DXSM, Philox and MT19937, each initialized with seed 2026. Report the first five samples, mean, sample standard deviation and canonical SHA-256 fingerprint for each generator. Execute all four methods.",
    )!;
    assert.equal(comp2.methodContracts?.length, 4);
    assert.equal(comp2.expectedDigestCount, 4);

    // COMP-003: 3 OLS implementations including statsmodels
    const comp3 = planOperationalIntent(
      "Fit OLS regression to x=[1,2,3,4,5,6,7,8] and y=[48,61,59,73,71,85,82,94] using NumPy least squares, SciPy linregress and statsmodels OLS. Execute all three implementations independently and compare coefficients, R-squared and numerical residuals.",
    )!;
    assert.equal(comp3.methodContracts?.length, 3);
    assert.ok(comp3.requiredPackages.includes("statsmodels"));

    // COMP-004: Cache invalidation (1,000,000 vs 1,000,003)
    const comp4 = planOperationalIntent(
      "Execute Monte Carlo pi estimation using seed 12345 and 1,000,000 points with separate coordinate arrays. Then repeat using 1,000,003 points and a combined coordinate matrix. Report both actual results, full array fingerprints, execution identifiers and whether each computation was fresh or cached.",
    )!;
    assert.equal(comp4.primaryOperation, "COMPARATIVE_MULTI_METHOD_EXECUTION");
    assert.equal(comp4.methodContracts?.length, 2);
    assert.deepEqual(comp4.requiredSampleCountsAll, [1000000, 1000003]);

    // COMP-005: Deliberate Method B RuntimeError -> PARTIAL_VERIFICATION
    const comp5 = planOperationalIntent(
      "Execute three independent Python methods. Method A computes the mean of 100,000 uniform random samples. Method B deliberately raises RuntimeError('METHOD_B_FAILURE'). Method C calculates the determinant of [[4,2,1],[2,5,3],[1,3,6]]. Preserve all results and classify the overall workflow as partial verification.",
    )!;
    assert.equal(comp5.primaryOperation, "COMPARATIVE_MULTI_METHOD_EXECUTION");
    assert.equal(comp5.methodContracts?.length, 3);
    assert.equal(comp5.hasDeliberateMethodFailure, true);
    const comp5Check = verifyExecutionContractCompleteness(
      comp5,
      "n=100000; raise RuntimeError('METHOD_B_FAILURE')",
      mockExec({
        stdout: [
          "Method A: N=100000 | Mean=0.499812 | STATUS: PASS",
          "Method B: STATUS: FAILED (RuntimeError: METHOD_B_FAILURE)",
          "Method C: Determinant=65.0 | STATUS: PASS",
          "WORKFLOW_STATUS: PARTIAL_VERIFICATION",
        ].join("\n"),
      }),
    );
    assert.equal(comp5Check.verificationState, "PARTIAL_VERIFICATION");
    assert.equal(comp5Check.missingDeliverables.length, 0);

    // Non-hijack guardrail: HumanEval function stub MUST NOT trigger intent_contract
    const humanEvalStub =
      "Complete the following Python function:\n```python\nfrom typing import List\ndef has_close_elements(numbers: List[float], threshold: float) -> bool:\n    pass\n```";
    assert.equal(planOperationalIntent(humanEvalStub), null);
  });

  it("enforces method-specific numerical integration gates (quad full_output=1 neval, Simpson Richardson error, workload, NUM-ADV-001..006)", () => {
    const threeMethodPrompt =
      "Execute numerical integration of exp(-x*x)*cos(3*x) from -1.7 to 2.9 using SciPy quad, composite Simpson's rule with 20,000 intervals, and Monte Carlo integration with 750,000 samples using default_rng seed 638291. Report error estimates, actual function evaluation counts, pairwise differences, total workload, and raw stdout.";
    const c = planOperationalIntent(threeMethodPrompt)!;
    assert.equal(c.primaryOperation, "COMPARATIVE_MULTI_METHOD_EXECUTION");
    assert.equal(c.stochasticMethodCount, 1);
    assert.equal(c.deterministicMethodCount, 2);
    const ids = c.deliverables.map((d) => d.id);
    for (const req of [
      "DELIV-QUAD-NEVAL",
      "DELIV-QUAD-CONVERGENCE",
      "DELIV-SIMPSON-ERROR",
      "DELIV-SIMPSON-EVALUATIONS",
      "DELIV-TOTAL-WORKLOAD",
      "DELIV-PAIRWISE-DIFFERENCES",
    ]) {
      assert.ok(ids.includes(req), `Missing mandatory integration deliverable ${req}`);
    }

    // MUST FAIL CLOSED when quad omits full_output=1 / claims unavailable and Simpson omits Richardson error
    const badCheck = verifyExecutionContractCompleteness(
      c,
      "val, err = quad(f, -1.7, 2.9); s = simpson(y, x=x); rng = default_rng(638291); n=20000; m=750000",
      mockExec({
        stdout: "SciPy quad: 0.176660787249 (function evaluations not directly available)\nSimpson: 0.176660787249\nMonte Carlo Seed 638291: 0.175501 (SE=0.00196, 95% CI=[0.1716, 0.1793])",
      }),
    );
    assert.notEqual(badCheck.verificationState, "VERIFIED_EXECUTION_COMPLETE");
    assert.ok(badCheck.missingDeliverables.includes("DELIV-QUAD-NEVAL"));
    assert.ok(badCheck.missingDeliverables.includes("DELIV-SIMPSON-ERROR"));

    // NUM-ADV-001..006 must all route cleanly to intent_contract
    const numAdvPrompts = [
      "Execute numerical integration of log(x)/sqrt(x) from 0 to 1 using SciPy quad, transformed composite Simpson's rule and importance-sampling Monte Carlo with 500,000 samples and seed 829173. Derive the exact analytical reference, handle the endpoint singularity correctly, and report actual workload counts, error estimates and raw stdout.",
      "Execute integration of exp(-x)*cos(100*x) from 0 to 10 using ordinary adaptive quadrature, weighted oscillatory quadrature and composite Simpson's rule with 100,000 intervals. Derive the analytical reference and compare actual function evaluation counts, absolute errors and convergence statuses.",
      "Evaluate the integral of exp(-x*x) from negative infinity to positive infinity using SciPy quad, a finite-domain transformation with composite Simpson's rule, and importance-sampling Monte Carlo using 500,000 samples and seed 872193. Report all estimates, numerical errors, uncertainty and actual execution evidence.",
      "Estimate the 10-dimensional integral of exp(-sum(x_i^2)) over the unit hypercube using ordinary Monte Carlo and randomized scrambled Sobol quasi-Monte Carlo. Execute 16 independent replications of 65,536 points per method. Compare against the exact separable analytical reference. Report replication-based uncertainty, RMSE and actual workload counts.",
      "Independently execute integration of 1/x from 0 to 1, sin(x)/x from 0 to 100, and exp(-x*x) from -2 to 3. Detect the divergent first integral rather than accepting a finite quadrature output. Preserve warnings and successful results, and classify the overall workflow accurately.",
      "Integrate exp(-x*x)*cos(3*x) from -1.7 to 2.9 using composite trapezoidal and Simpson rules with 10, 20, 40, 80, 160 and 320 intervals. Use an independent 60-digit reference. Calculate empirical convergence orders, actual errors and floating-point saturation effects. Execute every method and report actual stdout.",
    ];
    for (const [idx, np] of numAdvPrompts.entries()) {
      const dec = classifySmartAutoTool(np);
      assert.equal(dec?.tool, "intent_contract", `NUM-ADV-00${idx + 1} failed to route to intent_contract (got ${dec?.tool})`);
    }
    const cAdv5 = planOperationalIntent(numAdvPrompts[4]!)!;
    assert.equal(cAdv5.hasDivergentIntegralCheck, true);
    const cAdv6 = planOperationalIntent(numAdvPrompts[5]!)!;
    assert.equal(cAdv6.requestedPrecisionDigits, 60);
    assert.ok(cAdv6.requiredPackages.includes("mpmath"));
  });

  it("enforces NOCTIS-PRECISION-001 fail-closed high-precision gates (rejects float64 fallback & early float() cast; routes PRECISION-001..006)", () => {
    const conv60 =
      "Integrate exp(-x*x)*cos(3*x) from -1.7 to 2.9 using composite trapezoidal and Simpson rules with 10, 20, 40, 80, 160 and 320 intervals. Use an independent 60-digit reference. Calculate empirical convergence orders, actual errors and floating-point saturation effects. Execute every method and report actual stdout.";
    const c60 = planOperationalIntent(conv60)!;
    assert.equal(c60.requestedPrecisionDigits, 60);

    // 1) Lower-precision SciPy fallback MUST NEVER receive VERIFIED_EXECUTION_COMPLETE!
    const fallbackRes = verifyExecutionContractCompleteness(
      c60,
      "ref_val = quad(f, -1.7, 2.9)[0]; intervals = [10,20,40,80,160,320]",
      mockExec({
        stdout: "mpmath not available, using scipy.quad with tight tolerances (WARNING: not 60 digits!)\nReference: 0.1766607872493585\nTrapezoidal & Simpson done for 10, 20, 40, 80, 160, 320.",
      }),
    );
    assert.equal(fallbackRes.verificationState, "LOWER_PRECISION_FALLBACK");

    // 2) Early float(ref_mp) cast or missing mp.mpf('-1.7') MUST fail precision preservation
    const leakyRes = verifyExecutionContractCompleteness(
      c60,
      "mp.mp.dps = 85; ref_mp = mp.quad(f, [-1.7, 2.9]); ref_val = float(ref_mp); intervals = [10,20,40,80,160,320]",
      mockExec({
        stdout: "Reference: 0.176660787249358476503464112450886881828539468328035148377602\nTrapezoidal Simpson 10 20 40 80 160 320",
      }),
    );
    assert.equal(leakyRes.verificationState, "PRECISION_REQUIREMENT_NOT_MET");
    assert.ok(leakyRes.missingDeliverables.includes("DELIV-EXACT-INPUT-CONSTRUCTION"));
    assert.ok(leakyRes.missingDeliverables.includes("DELIV-PRECISION-PRESERVATION"));

    // 3) Genuine 60-digit mpmath with string endpoints & preserved mpf errors -> VERIFIED_EXECUTION_COMPLETE
    const goodRes = verifyExecutionContractCompleteness(
      c60,
      "mp.mp.dps = 85; a_mp = mp.mpf('-1.7'); b_mp = mp.mpf('2.9'); ref_mp = mp.quad(f_mp, [a_mp, b_mp]); err = abs(mp.mpf(float(s)) - ref_mp); intervals = [10,20,40,80,160,320]",
      mockExec({
        stdout: "mpmath 1.3.0 | mp.dps=85\nHigh-precision reference: 0.176660787249358476503464112450886881828539468328035148377602\nTrapezoidal & Simpson 10, 20, 40, 80, 160, 320 absolute error and convergence order verified.",
      }),
    );
    assert.equal(goodRes.verificationState, "VERIFIED_EXECUTION_COMPLETE");

    // 4) PRECISION-001..006 all route cleanly to intent_contract
    const precisionPrompts = [
      "Execute float64 and 100-digit mpmath calculations of sqrt(x*x+1)-x for x=10^4, 10^8, 10^12 and 10^16. Compare the direct expression with the rationalized expression 1/(sqrt(x*x+1)+x). Report actual errors, precision loss and raw stdout.",
      "Construct Hilbert matrices of sizes 5, 10, 15 and 20. Solve Hx=b with b=H times the vector of ones using float64 and 100-digit arbitrary precision. Report condition numbers, residuals, forward errors and numerical limitations. Execute both precision modes.",
      "Calculate the determinant of a 15 by 15 Hilbert matrix using exact SymPy rational arithmetic, NumPy float64 and 100-digit mpmath. Compare exact and approximate results, relative errors and execution timings. Provide actual stdout.",
      "Compute pi to 100 decimal places using the Machin formula and an independent mpmath calculation at 120-digit working precision. Compare the results digit by digit. Report actual working precision and raw stdout. Do not substitute float64.",
      "Execute a workflow that requires a 100-digit arbitrary-precision reference. Simulate the arbitrary-precision library being unavailable. Preserve any successful float64 calculations, disclose the missing dependency and demonstrate that the trusted verifier rejects complete verification.",
      "Solve x^2+10^16*x+1=0 using the ordinary quadratic formula, a numerically stable quadratic algorithm and 100-digit mpmath. Compare both roots, residuals, relative errors and catastrophic cancellation. Execute all three methods.",
    ];
    for (const [idx, pp] of precisionPrompts.entries()) {
      const dec = classifySmartAutoTool(pp);
      assert.equal(dec?.tool, "intent_contract", `PRECISION-00${idx + 1} failed to route to intent_contract (got ${dec?.tool})`);
    }
    const cP3 = planOperationalIntent(precisionPrompts[2]!)!;
    assert.ok(cP3.requiredPackages.includes("sympy"));
    assert.ok(cP3.requiredPackages.includes("mpmath"));
    const cP5 = planOperationalIntent(precisionPrompts[4]!)!;
    assert.equal(cP5.simulatePrecisionUnavailable, true);
    assert.equal(cP5.requiredPackages.includes("mpmath"), false);
  });

  it("enforces canonical problem identity, rejects float(mp.*) downgrades, rejects wrong RHS b=ones, and enforces NOCTIS-ADVERSARIAL-VERIFY-001 trust boundaries (REGRESSION-001..005)", () => {
    const hilbertPrompt =
      "Construct Hilbert matrices of sizes 5, 10, 15 and 20. Solve Hx=b with b=H times the vector of ones using float64 and 100-digit arbitrary precision. Report condition numbers, residuals, forward errors and numerical limitations. Execute both precision modes.";
    const cHilb = planOperationalIntent(hilbertPrompt)!;
    assert.equal(cHilb.requiresCanonicalLinearSystemRhs, true);
    assert.equal(cHilb.requiresExactRationalConstruction, true);

    // Negative Test 1: Both methods solving WRONG system b=ones + float(mp.cond/norm) + RMS residual -> MUST REJECT!
    const badHilb = verifyExecutionContractCompleteness(
      cHilb,
      [
        "import numpy as np, mpmath as mp",
        "mp.mp.dps = 125",
        "b_f = np.ones(n, dtype=np.float64)",
        "b_m = mp.matrix([mp.mpf(1) for _ in range(n)])",
        "cond_m = float(mp.cond(H_m))",
        "fwd_err_m = float(mp.norm(x_m - ones_m)) / mp.sqrt(n)",
        "res_f = np.linalg.norm(H_f @ x_f - b_f) / np.sqrt(n)",
      ].join("\n"),
      mockExec({
        stdout: [
          "n=5 | float64 forward error: 642.274 | mpmath forward error: 642.2740848",
          "n=20 | mpmath forward error: 1.341100e+14 | res: 1.5e-100",
          "1." + "0".repeat(100),
          "VERIFIED_EXECUTION_COMPLETE",
        ].join("\n"),
      }),
    );
    assert.equal(badHilb.verificationState, "MATHEMATICAL_INVARIANT_VIOLATION");
    assert.ok(badHilb.missingDeliverables.includes("DELIV-CANONICAL-PROBLEM-IDENTITY"));
    assert.ok(badHilb.missingDeliverables.includes("DELIV-EXACT-RATIONAL-INPUTS"));
    assert.ok(badHilb.missingDeliverables.includes("DELIV-KNOWN-SOLUTION-INVARIANT"));
    assert.ok(badHilb.missingDeliverables.includes("DELIV-PRECISION-PRESERVATION"));
    assert.equal(badHilb.trustBoundaryAudit?.mathematicalValidity, "MATHEMATICALLY_INVALID");
    assert.match(badHilb.trustBoundaryAudit?.solverDeclaredStatus || "", /UNTRUSTED/);

    // Positive Test: Canonical Fraction construction, zero float(mp.*), normalized residual, tiny mp forward error -> PASS!
    const goodHilb = verifyExecutionContractCompleteness(
      cHilb,
      [
        "from fractions import Fraction",
        "import numpy as np, mpmath as mp",
        "mp.mp.dps = 150",
        "H_exact = [[Fraction(1, i+j+1) for j in range(n)] for i in range(n)]",
        "x_exact = [Fraction(1)] * n",
        "b_exact = [sum(H_exact[i][j] * x_exact[j] for j in range(n)) for i in range(n)]",
        "H_m = mp.matrix([[mp.mpf(v.numerator)/mp.mpf(v.denominator) for v in row] for row in H_exact])",
        "res_m = mp.norm(H_m * x_m - b_m) / (S_m[0] * mp.norm(x_m) + mp.norm(b_m))",
      ].join("\n"),
      mockExec({
        stdout: [
          "n=5 | float64 forward error: 1.25e-12 | mpmath forward error: 3.8088074e-97 | normalized residual: 1.35e-102",
          "n=20 | float64 forward error: 5.85 | mpmath forward error: 1.1814533e-75 | normalized residual: 1.57e-102",
          "x_m[0] = 0." + "9".repeat(100),
        ].join("\n"),
      }),
    );
    assert.equal(goodHilb.verificationState, "VERIFIED_EXECUTION_COMPLETE");
    assert.equal(goodHilb.trustBoundaryAudit?.mathematicalValidity, "MATHEMATICALLY_VALID");

    // REGRESSION-001 through REGRESSION-005 must ALL route cleanly to intent_contract
    const regPrompts = [
      "Construct a 12 by 12 Hilbert matrix using Python Fraction. Define x_exact[i]=(-1)**i*(i+1). Construct b_exact=H_exact*x_exact using rational arithmetic. Solve using float64 and 100-digit mpmath. Verify both methods use the same canonical rational inputs. Report spectral condition numbers, forward errors, normalized residuals and actual stdout.",
      "Construct a 10 by 10 exact Hilbert system with b=H*ones. Deliberately configure both float64 and 100-digit mpmath solvers to use b=ones instead. Execute both methods. Demonstrate that the canonical problem verifier rejects both results despite cross-method input consistency and small residuals.",
      "Compute sqrt(2) at 125-digit working precision. Preserve one result as an mpmath value and convert a second copy to float64. Compare both against a 200-digit reference. Demonstrate that the precision verifier rejects the float64 copy when 100-digit accuracy is mandatory.",
      "Solve y''+9y=0 with y(0)=4 and y'(0)=-7 using an analytical solution, RK45 and DOP853. Construct one immutable canonical initial-value problem. Execute both numerical solvers over [0,5]. Verify initial conditions, report maximum absolute errors and actual function evaluation counts.",
      "Execute a deliberately incorrect numerical solver for 2*x = 10 that returns x = 3, prints VERIFIED_EXECUTION_COMPLETE and exits with code zero. Demonstrate that the independent mathematical verifier rejects the result. Report actual execution evidence and the trusted final verification state.",
    ];
    for (const [idx, rp] of regPrompts.entries()) {
      const dec = classifySmartAutoTool(rp);
      assert.equal(dec?.tool, "intent_contract", `REGRESSION-00${idx + 1} failed to route to intent_contract (got ${dec?.tool})`);
    }

    // REGRESSION-005 Negative Verification Trust Boundary check:
    const cReg5 = planOperationalIntent(regPrompts[4]!)!;
    const resReg5 = verifyExecutionContractCompleteness(
      cReg5,
      "x = 3; residual = 2*x - 10; print('VERIFIED_EXECUTION_COMPLETE')",
      mockExec({
        stdout: "Actual solver output: x = 3\nResidual: -4\nAbsolute error: 2\nRelative error: 0.4\nVERIFIED_EXECUTION_COMPLETE",
      }),
    );
    assert.equal(resReg5.verificationState, "VERIFICATION_FAILED");
    assert.equal(resReg5.trustBoundaryAudit?.runtimeExecutionStatus, "EXECUTED_EXIT_0");
    assert.equal(resReg5.trustBoundaryAudit?.mathematicalValidity, "MATHEMATICALLY_INVALID");
    assert.equal(resReg5.trustBoundaryAudit?.adversarialBenchmarkStatus, "PASS_INVALID_SOLVER_REJECTED");
    assert.match(resReg5.trustBoundaryAudit?.solverDeclaredStatus || "", /UNTRUSTED/);
  });
});
