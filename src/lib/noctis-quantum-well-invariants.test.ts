import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { describe, it } from "node:test";
import {
  planOperationalIntent,
  verifyExecutionContractCompleteness,
} from "./noctis-intent-contract.server.ts";
import type { MicroVmExecutionResult } from "./noctis-microvm-sandbox.server.ts";
import {
  extractSupervisorEnvelope,
  wrapPythonWithAstAndEnvelope,
} from "./noctis-python-ast-auditor.server.ts";
import {
  shouldSelfVerifyPythonResponse,
  wrapWithPhysicalInvariantAudit,
} from "./noctis-code-self-verify.server.ts";

function runLocalPython(code: string): { exitCode: number; stdout: string; stderr: string } {
  const candidates = process.platform === "win32" ? ["python", "py"] : ["python3", "python"];
  for (const bin of candidates) {
    const args = bin === "py" ? ["-3", "-c", code] : ["-c", code];
    const res = spawnSync(bin, args, { encoding: "utf8", timeout: 30_000 });
    if (!res.error) {
      return {
        exitCode: typeof res.status === "number" ? res.status : 1,
        stdout: res.stdout || "",
        stderr: res.stderr || "",
      };
    }
  }
  throw new Error("No local Python 3 interpreter found to execute regression tests.");
}

function makeMicroVmResult(exec: { exitCode: number; stdout: string; stderr: string }): MicroVmExecutionResult {
  return {
    executionId: "TEST-LOCAL-PY",
    timestamp: new Date().toISOString(),
    runtimeTier: "LOCAL_HOST_SUBPROCESS",
    sandboxName: "local-regression",
    osKernel: process.platform,
    interpreterVersion: "python3",
    language: "python",
    packageManager: "none",
    installedPackages: [],
    packageInstallLog: "",
    networkPolicy: "deny-all",
    exitCode: exec.exitCode,
    stdout: exec.stdout,
    stderr: exec.stderr,
    durationMs: 10,
    codeSha256: "test",
    outputSha256: "test",
  };
}

describe("P0 Quantum Reasoning, Physical Invariants & Verification Trust Boundary Suite", () => {
  it("routes QUANTUM-RESONANCE-001 and plain-physics sudden-expansion prompts to PYTHON_SCIPY with SymPy+SciPy+NumPy without hijacking conceptual questions", () => {
    const resPrompt =
      "Evaluate I = (2 / sqrt(7)) * integral_0^1 sin(11*pi*x) * sin((77*pi*x)/7) dx analytically via SymPy and numerically via SciPy. Verify exact value I = 1/sqrt(7) and I^2 = 1/7.";
    const resContract = planOperationalIntent(resPrompt);
    assert.ok(resContract, "QUANTUM-RESONANCE-001 must produce an immutable execution contract");
    assert.equal(resContract.requiredRuntime, "PYTHON_SCIPY");
    assert.ok(resContract.requiredPackages.includes("sympy"), "Must provision sympy");
    assert.ok(resContract.requiredPackages.includes("scipy"), "Must provision scipy");
    assert.ok(resContract.requiredPackages.includes("numpy"), "Must provision numpy");

    // Plain natural-language physics prompt (no mention of 'Python' or 'SciPy')
    const plainPhysicsPrompt =
      "A particle of mass M is in the fifth eigenstate of a 1D infinite square well on [0, L]. At t = 0, the right wall is suddenly expanded to 3L. Derive the analytical transition amplitude c_m and probability P_m for all m >= 1, compute the first 25 transition probabilities, prove completeness via Parseval's theorem, compute expected energy and energy variance, and compare with adiabatic expansion.";
    const plainContract = planOperationalIntent(plainPhysicsPrompt);
    assert.ok(plainContract, "Plain-physics sudden-expansion derivation+computation must lock an execution contract");
    assert.equal(plainContract.requiredRuntime, "PYTHON_SCIPY");
    assert.ok(plainContract.requiredPackages.includes("sympy"));
    assert.ok(plainContract.requiredPackages.includes("scipy"));

    // Pure conceptual question MUST NOT be hijacked into execution
    const conceptual = planOperationalIntent("Explain what an eigenstate is in a 1D infinite square well.");
    assert.equal(conceptual, null, "Pure conceptual physics question must stay null");

    // Standalone self-verifier MUST trigger on displayed Python scientific/assertion blocks even when prompt omits 'python'
    const fakeUnverifiedReply = [
      "Here is the verification script:",
      "```python",
      "import numpy as np",
      "from scipy.integrate import quad",
      "probs_analytic = [0.5, 0.5]",
      "probs_quad = [0.5, 0.5]",
      "assert np.allclose(probs_analytic, probs_quad, atol=1e-10)",
      "```",
    ].join("\n");
    assert.equal(
      shouldSelfVerifyPythonResponse(plainPhysicsPrompt, fakeUnverifiedReply),
      true,
      "Standalone scientific Python block with assertions MUST be executed even when user prompt never said 'python'",
    );
  });

  it("verifies analytical overlap, resonance (m = k*r), selection rules, normalization, sudden vs adiabatic energy, O(m^-4) tail, and infinite variance across k=1..20 and integer, rational, irrational, and randomized hidden r", () => {
    const pythonOracle = `
import math, json

# Independent 16-point Gauss-Legendre nodes/weights on [-1, 1] (no external dependency required)
GL16_X = [
    -0.98940093499164993260, -0.94457502307323257608, -0.86563120238783174388, -0.75540440835500303390,
    -0.61787624440264374845, -0.45801677765722738634, -0.28160355077925891323, -0.09501250983763744019,
     0.09501250983763744019,  0.28160355077925891323,  0.45801677765722738634,  0.61787624440264374845,
     0.75540440835500303390,  0.86563120238783174388,  0.94457502307323257608,  0.98940093499164993260,
]
GL16_W = [
     0.02715245941175409485,  0.06225352393864789286,  0.09515851168249278481,  0.12462897125553387205,
     0.14959598881657673208,  0.16915651939500253819,  0.18260341504492358887,  0.18945061045506849629,
     0.18945061045506849629,  0.18260341504492358887,  0.16915651939500253819,  0.14959598881657673208,
     0.12462897125553387205,  0.09515851168249278481,  0.06225352393864789286,  0.02715245941175409485,
]

def quad_gl(f, a, b, panels=32):
    h = (b - a) / panels
    total = 0.0
    for p in range(panels):
        x0 = a + p * h
        mid = x0 + 0.5 * h
        half = 0.5 * h
        s = 0.0
        for xi, wi in zip(GL16_X, GL16_W):
            s += wi * f(mid + half * xi)
        total += half * s
    return total

def c_analytic(k, r, m):
    if abs(m - k * r) < 1e-12:
        return 1.0 / math.sqrt(r)
    num = 2.0 * (r ** 1.5) * k * ((-1) ** (k + 1)) * math.sin(m * math.pi / r)
    den = math.pi * ((k * r) ** 2 - m ** 2)
    return num / den

def c_quad(k, r, m):
    pref = 2.0 / math.sqrt(r)
    panels = max(24, int(2 * max(k, m / r)) + 8)
    return pref * quad_gl(lambda x: math.sin(k * math.pi * x) * math.sin(m * math.pi * x / r), 0.0, 1.0, panels=panels)

# 1. Exact QUANTUM-RESONANCE-001 oracle (k=11, r=7, m=77)
i_res_quad = c_quad(11, 7.0, 77)
i_res_exact = 1.0 / math.sqrt(7.0)
assert abs(i_res_quad - i_res_exact) < 1e-13, f"QUANTUM-RESONANCE-001 mismatch: {i_res_quad} vs {i_res_exact}"
assert abs(i_res_quad ** 2 - 1.0 / 7.0) < 1e-13

# 2. Systematic sweep across ALL k = 1..20 with integer, rational, and irrational r
r_cases = [
    ("int", 2.0), ("int", 3.0), ("int", 5.0), ("int", 7.0),
    ("rat", 1.5), ("rat", 5.0 / 3.0), ("rat", 7.0 / 4.0),
    ("irr", math.sqrt(2.0)), ("irr", math.pi / 2.0), ("irr", (1.0 + math.sqrt(5.0)) / 2.0),
]

max_global_err = 0.0
resonance_checks = 0
selection_zero_checks = 0
total_checks = 0

for k in range(1, 21):
    for kind, r in r_cases:
        m_star = int(round(k * r))
        m_lo = max(1, m_star - 4)
        m_hi = m_star + 4
        ms = sorted(set(list(range(1, 11)) + list(range(m_lo, m_hi + 1))))
        p_sum = 0.0
        for m in ms:
            ca = c_analytic(k, r, m)
            cq = c_quad(k, r, m)
            err = abs(ca - cq)
            if err > max_global_err:
                max_global_err = err
            assert err < 1e-11, f"Overlap mismatch k={k}, r={r}, m={m}: {ca} vs {cq} (err={err})"
            pa = ca * ca
            pq = cq * cq
            assert -1e-12 <= pa <= 1.0 + 1e-12
            assert -1e-12 <= pq <= 1.0 + 1e-12
            p_sum += pa
            total_checks += 1
            if abs(m - k * r) < 1e-12:
                assert abs(ca - 1.0 / math.sqrt(r)) < 1e-13
                assert abs(pa - 1.0 / r) < 1e-13
                resonance_checks += 1
            elif kind == "int" and (m % int(round(r)) == 0):
                assert abs(ca) < 1e-13 and abs(pa) < 1e-14
                selection_zero_checks += 1
        assert p_sum <= 1.0 + 1e-9, f"Partial sum exceeded unity: k={k}, r={r}, sum={p_sum}"

# 3. Fifth eigenstate (k=5, r=3) exact audit benchmarks & convergence ladder
probs_25 = [c_analytic(5, 3.0, m) ** 2 for m in range(1, 26)]
assert abs(probs_25[14] - 1.0 / 3.0) < 1e-15, "P_15 must equal 1/3"
assert abs(sum(probs_25) - 0.9954288962011242) < 1e-12, f"Unexpected 25-state sum: {sum(probs_25)}"
assert abs((1.0 - sum(probs_25)) - 0.0045711037988758) < 1e-12

# Spectral convergence & infinite variance check across N = 100, 1000, 10000, 100000
prev_p, prev_e, prev_e2 = 0.0, 0.0, 0.0
m2_vals = []
for N in (100, 1000, 10000, 100000):
    s_p = 0.0
    s_e = 0.0
    s_e2 = 0.0
    for m in range(1, N + 1):
        p = c_analytic(5, 3.0, m) ** 2
        em = (m * m) / 9.0
        s_p += p
        s_e += p * em
        s_e2 += p * em * em
    assert s_p > prev_p and s_p <= 1.0 + 1e-12
    assert s_e > prev_e and s_e < 25.0
    assert s_e2 > prev_e2
    prev_p, prev_e, prev_e2 = s_p, s_e, s_e2
    m2_vals.append(s_e2)

assert abs(prev_p - 1.0) < 1e-10
assert abs(prev_e - 25.0) < 2e-3, f"Mean energy must converge to 25 E_1, got {prev_e}"
# Second energy moment diverges linearly (~N)
assert m2_vals[-1] > 100000.0 and m2_vals[-1] > 5.0 * m2_vals[-2], f"Second moment must diverge: {m2_vals}"
# Adiabatic energy for k=5, r=3
e_adiabatic = (5.0 ** 2) / (3.0 ** 2)
assert abs(e_adiabatic - 25.0 / 9.0) < 1e-15

# Empirical asymptotic decay exponent of nonzero tail P_m ~ m^-4
m1, m2 = 1000, 10000
p1 = c_analytic(5, 3.0, m1) ** 2
p2 = c_analytic(5, 3.0, m2) ** 2
slope = (math.log(p2) - math.log(p1)) / (math.log(m2) - math.log(m1))
assert -4.05 < slope < -3.95, f"Expected P_m ~ m^-4 slope near -4, got {slope}"

# 4. Hidden randomized (k, r) test cases (deterministic LCG PRNG)
seed = 20261204
def rand_u():
    global seed
    seed = (1664525 * seed + 1013904223) % (2 ** 32)
    return seed / (2 ** 32)

rand_checks = 0
for _ in range(25):
    k = 1 + int(rand_u() * 20)
    mode = int(rand_u() * 3)
    if mode == 0:
        r = float(2 + int(rand_u() * 7))
    elif mode == 1:
        den = 2 + int(rand_u() * 5)
        num = den + 1 + int(rand_u() * (3 * den))
        r = num / den
    else:
        r = 1.15 + rand_u() * 6.5
    m_star = max(1, int(round(k * r)))
    for m in (1, max(1, m_star - 1), m_star, m_star + 1):
        ca = c_analytic(k, r, m)
        cq = c_quad(k, r, m)
        assert abs(ca - cq) < 1e-11, f"Hidden random mismatch k={k}, r={r}, m={m}"
        rand_checks += 1
    # Verify sudden mean energy convergence to k^2 E_1 on N=4000
    s_p = sum(c_analytic(k, r, m) ** 2 for m in range(1, 4001))
    s_e = sum((c_analytic(k, r, m) ** 2) * ((m / r) ** 2) for m in range(1, 4001))
    assert 0.99 < s_p <= 1.0 + 1e-9
    assert abs(s_e - k * k) / (k * k) < 0.02, f"Sudden energy failed convergence for k={k}, r={r}: {s_e} vs {k*k}"

print(json.dumps({
    "max_global_err": max_global_err,
    "total_checks": total_checks,
    "resonance_checks": resonance_checks,
    "selection_zero_checks": selection_zero_checks,
    "rand_checks": rand_checks,
    "slope": slope,
    "sum_25": sum(probs_25),
    "e_mean_100k": prev_e,
    "e2_100k": prev_e2,
}))
`;

    const res = runLocalPython(pythonOracle);
    assert.equal(res.exitCode, 0, `Oracle suite failed:\n${res.stderr}`);
    const summary = JSON.parse(res.stdout.trim()) as {
      max_global_err: number;
      total_checks: number;
      resonance_checks: number;
      selection_zero_checks: number;
      rand_checks: number;
      slope: number;
      sum_25: number;
      e_mean_100k: number;
      e2_100k: number;
    };
    assert.ok(summary.max_global_err < 1e-11, `Expected <1e-11 max error, got ${summary.max_global_err}`);
    assert.ok(summary.total_checks >= 2500, `Expected >=2500 overlap checks, got ${summary.total_checks}`);
    assert.ok(summary.resonance_checks >= 90, `Expected >=90 resonance checks, got ${summary.resonance_checks}`);
    assert.ok(summary.selection_zero_checks >= 100, `Expected >=100 zero-selection checks, got ${summary.selection_zero_checks}`);
    assert.equal(summary.rand_checks, 100);
    assert.ok(summary.slope < -3.95 && summary.slope > -4.05);
  });

  it("NEGATIVE TEST: rejects broken Noctis-like solver (sum=3.3318, c_15=0, mismatch, fake VERIFIED_EXECUTION_COMPLETE) with MATHEMATICAL_INVARIANT_VIOLATION in both pipelines", () => {
    const brokenSolver = `
import math

def p_analytic_broken(m):
    if m == 15:
        return 0.0
    # Intentional bug reproducing the audited error (sum ~ 3.3318)
    c = (30.0 * math.sqrt(3.0) * math.sin(m * math.pi / 3.0)) / (math.pi * (225 - m * m))
    return (c * math.sqrt(5.0)) ** 2

def p_quad_broken(m):
    # Intentional normalization error (half of true probabilities, sum ~ 0.4977)
    if m == 15:
        return 1.0 / 6.0
    c = (30.0 * math.sqrt(3.0) * math.sin(m * math.pi / 3.0)) / (math.pi * (225 - m * m))
    return 0.5 * c * c

probs_analytic = [p_analytic_broken(m) for m in range(1, 26)]
probs_quad = [p_quad_broken(m) for m in range(1, 26)]
print("sum_analytic =", sum(probs_analytic))
print("sum_quad =", sum(probs_quad))
print("VERIFIED_EXECUTION_COMPLETE")
`;

    // 1. Test through Intent-Contract AST + Physical Invariant Supervisor
    const contract = planOperationalIntent(
      "Compute transition probabilities for the fifth eigenstate sudden expansion from L to 3L via SymPy and SciPy.",
    );
    assert.ok(contract);
    const wrapped = wrapPythonWithAstAndEnvelope(brokenSolver, contract);
    const exec = runLocalPython(wrapped);
    assert.equal(exec.exitCode, 0, "Broken solver exited 0 on its own (no assert)");
    const { cleanStdout, envelope } = extractSupervisorEnvelope(exec.stdout);
    assert.ok(envelope, "Supervisor envelope must be emitted");
    assert.ok(
      (envelope.invariantViolations || []).some((v) => v.startsWith("PROBABILITY_SUM_EXCEEDS_UNITY:")),
      `Expected PROBABILITY_SUM_EXCEEDS_UNITY, got: ${JSON.stringify(envelope.invariantViolations)}`,
    );
    assert.ok(
      (envelope.invariantViolations || []).some((v) => v.startsWith("ANALYTIC_VS_QUAD_MISMATCH:")),
      `Expected ANALYTIC_VS_QUAD_MISMATCH, got: ${JSON.stringify(envelope.invariantViolations)}`,
    );

    const check = verifyExecutionContractCompleteness(
      contract,
      brokenSolver,
      makeMicroVmResult({ ...exec, stdout: cleanStdout }),
      envelope,
    );
    assert.equal(
      check.verificationState,
      "MATHEMATICAL_INVARIANT_VIOLATION",
      `Broken solver with sum>1 and analytic!=quad MUST be rejected, got ${check.verificationState}`,
    );
    assert.equal(check.trustBoundaryAudit?.mathematicalValidity, "MATHEMATICALLY_INVALID");

    // 2. Test through Standalone Self-Verification Wrapper (NOCTIS-CODE-SELF-VERIFY-001)
    const selfVerifyWrapped = wrapWithPhysicalInvariantAudit(brokenSolver);
    const svExec = runLocalPython(selfVerifyWrapped);
    assert.equal(svExec.exitCode, 2, "Standalone invariant audit MUST fail closed with exitCode=2");
    assert.match(svExec.stderr, /PROBABILITY_SUM_EXCEEDS_UNITY/);
    assert.match(svExec.stderr, /ANALYTIC_VS_QUAD_MISMATCH/);
  });

  it("NEGATIVE TEST: fails closed on failed assertions, invalid finite-truncation sum==1 assertions, and out-of-bounds probabilities", () => {
    const contract = planOperationalIntent(
      "Compute first 25 transition probabilities for sudden expansion from L to 3L via SciPy.",
    );
    assert.ok(contract);

    // A. Invalid finite-truncation normalization assertion on the TRUE first 25 probabilities
    const badTruncationAssert = `
import math
def c_m(m):
    if m == 15:
        return 1.0 / math.sqrt(3.0)
    return (30.0 * math.sqrt(3.0) * math.sin(m * math.pi / 3.0)) / (math.pi * (225 - m * m))
probs_analytic = [c_m(m) ** 2 for m in range(1, 26)]
assert abs(sum(probs_analytic) - 1.0) < 1e-10
print("Normalization and first 25 probabilities verified.")
`;
    const execTrunc = runLocalPython(wrapPythonWithAstAndEnvelope(badTruncationAssert, contract));
    assert.equal(execTrunc.exitCode, 1, "Finite-truncation sum==1 assertion MUST fail with AssertionError");
    const parsedTrunc = extractSupervisorEnvelope(execTrunc.stdout);
    assert.ok(!parsedTrunc.cleanStdout.includes("verified"), "Unreached success message must never appear");
    const checkTrunc = verifyExecutionContractCompleteness(
      contract,
      badTruncationAssert,
      makeMicroVmResult({ ...execTrunc, stdout: parsedTrunc.cleanStdout }),
      parsedTrunc.envelope,
    );
    assert.equal(checkTrunc.verificationState, "EXECUTION_FAILED");

    // B. Out-of-bounds probability dict ({1: -0.05, 2: 1.2})
    const oobDict = `
probs = {1: -0.05, 2: 1.2}
print("Done computing probabilities.")
`;
    const execOob = runLocalPython(wrapPythonWithAstAndEnvelope(oobDict, contract));
    const parsedOob = extractSupervisorEnvelope(execOob.stdout);
    assert.ok(parsedOob.envelope?.invariantViolations?.some((v) => v.startsWith("PROBABILITY_OUT_OF_BOUNDS:")));
    const checkOob = verifyExecutionContractCompleteness(
      contract,
      oobDict,
      makeMicroVmResult({ ...execOob, stdout: parsedOob.cleanStdout }),
      parsedOob.envelope,
    );
    assert.equal(checkOob.verificationState, "MATHEMATICAL_INVARIANT_VIOLATION");

    // C. Unstored stdout probability > 1 and discrepancy > 1e-5 (reproduces K7-R4 unverified print bug)
    const stdoutUnstoredBug = `
print("m=27: P_analytic=164.701285164600  P_quad=0.210078169853  |disc|=1.64e+02")
print("Maximum absolute discrepancy: 1.644912e+02")
`;
    const execStdoutBug = runLocalPython(wrapPythonWithAstAndEnvelope(stdoutUnstoredBug, contract));
    const parsedStdoutBug = extractSupervisorEnvelope(execStdoutBug.stdout);
    assert.ok(
      parsedStdoutBug.envelope?.invariantViolations?.some((v) => v.startsWith("STDOUT_PROBABILITY_OUT_OF_BOUNDS:")),
      `Expected STDOUT_PROBABILITY_OUT_OF_BOUNDS, got ${JSON.stringify(parsedStdoutBug.envelope?.invariantViolations)}`,
    );
    assert.ok(
      parsedStdoutBug.envelope?.invariantViolations?.some((v) => v.startsWith("STDOUT_ANALYTIC_QUAD_DISCREPANCY:")),
      `Expected STDOUT_ANALYTIC_QUAD_DISCREPANCY, got ${JSON.stringify(parsedStdoutBug.envelope?.invariantViolations)}`,
    );
    const checkStdoutBug = verifyExecutionContractCompleteness(
      contract,
      stdoutUnstoredBug,
      makeMicroVmResult({ ...execStdoutBug, stdout: parsedStdoutBug.cleanStdout }),
      parsedStdoutBug.envelope,
    );
    assert.equal(checkStdoutBug.verificationState, "MATHEMATICAL_INVARIANT_VIOLATION");

    // D. Omitting scipy.integrate.quad on a symbolic-numeric contract MUST trigger AST-INDEPENDENT-QUAD-REQUIRED
    const noQuadScript = `
probs_analytic = [0.0040891143, 0.0042008844, 0.0]
print("P_15 = 0.0000000000 (orthogonal)")
`;
    const execNoQuad = runLocalPython(wrapPythonWithAstAndEnvelope(noQuadScript, contract));
    const parsedNoQuad = extractSupervisorEnvelope(execNoQuad.stdout);
    assert.ok(
      parsedNoQuad.envelope?.astViolations?.some((v) => v.ruleId === "AST-INDEPENDENT-QUAD-REQUIRED"),
      `Expected AST-INDEPENDENT-QUAD-REQUIRED, got ${JSON.stringify(parsedNoQuad.envelope?.astViolations)}`,
    );

    // E. Calling sympy.integrate inside a large N=100000 loop MUST fail-fast via AST-NO-SYMPY-IN-LARGE-LOOP
    const sympyLoopBomb = `
def c_m(m):
    return sp.integrate(m, (x, 0, 1))
def P_m(m):
    return c_m(m) ** 2
for N in [100, 1000, 10000, 100000]:
    s = 0.0
    for m in range(1, N + 1):
        s += P_m(m)
`;
    const execBomb = runLocalPython(wrapPythonWithAstAndEnvelope(sympyLoopBomb, contract));
    assert.equal(execBomb.exitCode, 1, "SymPy large-loop bomb MUST fail-fast with exitCode=1");
    const parsedBomb = extractSupervisorEnvelope(execBomb.stdout);
    assert.ok(
      parsedBomb.envelope?.astViolations?.some((v) => v.ruleId === "AST-NO-SYMPY-IN-LARGE-LOOP"),
      `Expected AST-NO-SYMPY-IN-LARGE-LOOP, got ${JSON.stringify(parsedBomb.envelope?.astViolations)}`,
    );
  });

  it("distinguishes intentional theoretical infinite variance (Var(E) = inf) from accidental NaN/Inf overflow", () => {
    const contract = planOperationalIntent(
      "Compute transition probabilities and verify infinite energy variance for sudden expansion from L to 3L via SymPy and SciPy.",
    );
    assert.ok(contract);

    const validInfVar = `
import math
def quad(f, a, b, n=200):
    h = (b - a) / n
    s = f(a) + f(b) + 4.0 * sum(f(a + i * h) for i in range(1, n, 2)) + 2.0 * sum(f(a + i * h) for i in range(2, n, 2))
    return (s * h / 3.0, 0.0)
def c_m(m):
    if m == 15:
        return 1.0 / math.sqrt(3.0)
    return (30.0 * math.sqrt(3.0) * math.sin(m * math.pi / 3.0)) / (math.pi * (225 - m * m))
probs_analytic = [c_m(m) ** 2 for m in range(1, 26)]
probs_quad = [((2.0 / math.sqrt(3.0)) * quad(lambda x, mm=m: math.sin(5 * math.pi * x) * math.sin(mm * math.pi * x / 3.0), 0.0, 1.0)[0]) ** 2 for m in range(1, 26)]
print("P_15 =", probs_analytic[14])
print("Partial sum (25) =", sum(probs_analytic))
print("Expected energy <E> = 25.0 E_1")
print("Energy variance Var(E) = inf (divergent second moment)")
`;
    const execValid = runLocalPython(wrapPythonWithAstAndEnvelope(validInfVar, contract));
    assert.equal(execValid.exitCode, 0);
    const parsedValid = extractSupervisorEnvelope(execValid.stdout);
    const checkValid = verifyExecutionContractCompleteness(
      contract,
      validInfVar,
      makeMicroVmResult({ ...execValid, stdout: parsedValid.cleanStdout }),
      parsedValid.envelope,
    );
    assert.equal(
      checkValid.verificationState,
      "VERIFIED_EXECUTION_COMPLETE",
      `Intentional Var(E)=inf must NOT trigger false EXECUTION_CONTRACT_VIOLATION, got ${checkValid.verificationState}`,
    );

    const accidentalOverflow = `
print("Computed integral value = inf")
print("Residual = nan")
`;
    const execBad = runLocalPython(wrapPythonWithAstAndEnvelope(accidentalOverflow, contract));
    const parsedBad = extractSupervisorEnvelope(execBad.stdout);
    const checkBad = verifyExecutionContractCompleteness(
      contract,
      accidentalOverflow,
      makeMicroVmResult({ ...execBad, stdout: parsedBad.cleanStdout }),
      parsedBad.envelope,
    );
    assert.equal(
      checkBad.verificationState,
      "EXECUTION_CONTRACT_VIOLATION",
      "Accidental inf/nan overflow MUST still trigger EXECUTION_CONTRACT_VIOLATION",
    );
  });
});
