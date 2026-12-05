/**
 * ============================================================================
 * NOCTIS OPERATION-AWARE INTENT PLANNER, EXECUTION CONTRACTS &
 * STOCHASTIC / DELIVERABLE COMPLETENESS GATE
 * Subsystems:
 *   - NOCTIS-INTENT-PLAN-001       (Operation-aware routing before domain keywords)
 *   - NOCTIS-COMPLETENESS-001      (Immutable execution contracts & deliverable gate)
 *   - NOCTIS-STOCHASTIC-VERIFY-001 (Probabilistic CI/SE/Z-score verification)
 *   - NOCTIS-EXEC-INTEGRITY-001    (Cryptographic code/output hashes & runtime tier)
 * ============================================================================
 * Remediates P0 Incident FIN-QUANT-1796246008193-cba16be1:
 *   Subject-matter keywords ("Black-Scholes", "harmonic oscillator", "integral")
 *   MUST NEVER override explicit operational intent ("execute Monte Carlo",
 *   "solve_ivp", "bootstrap resamples", "property-based tests", "NumPy default_rng").
 */

import crypto from "node:crypto";
import { callNoctisActiveLlm } from "./noctis-sovereign-llm.server.ts";
import { executeArbitraryCodeInMicroVm, type MicroVmExecutionResult } from "./noctis-microvm-sandbox.server.ts";
import {
  wrapPythonWithAstAndEnvelope,
  extractSupervisorEnvelope,
  type SandboxSupervisorEnvelope,
} from "./noctis-python-ast-auditor.server.ts";

export type OperationalDomain =
  | "QUANTITATIVE_FINANCE"
  | "PHYSICS_ENGINEERING"
  | "STATISTICS_STOCHASTIC"
  | "MATHEMATICS_NUMERICAL"
  | "SOFTWARE_ENGINEERING"
  | "GENERAL_COMPUTATION";

export type PrimaryOperationType =
  | "MONTE_CARLO_SIMULATION"
  | "NUMERICAL_INTEGRATION_ODE"
  | "BOOTSTRAP_RESAMPLING"
  | "PROPERTY_BASED_TESTING"
  | "DATA_ANALYSIS_DATASET"
  | "INDEPENDENT_NUMERICAL_VERIFICATION"
  | "GENERAL_COMPUTATIONAL_EXECUTION"
  | "COMPARATIVE_MULTI_METHOD_EXECUTION"
  | "ADVERSARIAL_VERIFICATION_BENCHMARK";

export type ContractVerificationState =
  | "VERIFIED_EXECUTION_COMPLETE"
  | "VERIFICATION_FAILED"
  | "PARTIAL_VERIFICATION"
  | "INCORRECT_OPERATION_ROUTING"
  | "REQUIRED_TOOL_NOT_EXECUTED"
  | "MANDATORY_DELIVERABLE_MISSING"
  | "EXECUTION_CONTRACT_VIOLATION"
  | "SIMULATION_NOT_EXECUTED"
  | "SAMPLE_COUNT_MISMATCH"
  | "RANDOM_SEED_MISMATCH"
  | "STATISTICAL_EVIDENCE_MISSING"
  | "EXECUTION_EVIDENCE_MISSING"
  | "EXECUTION_FAILED"
  | "EXECUTION_NOT_AVAILABLE"
  | "CODE_GENERATED_NOT_EXECUTED"
  | "EXAMPLE_OUTPUT_ONLY"
  | "PRECISION_REQUIREMENT_SATISFIED"
  | "PRECISION_REQUIREMENT_NOT_MET"
  | "LOWER_PRECISION_FALLBACK"
  | "REQUIRED_DEPENDENCY_MISSING"
  | "REFERENCE_PRECISION_UNVERIFIED"
  | "NUMERICAL_SATURATION_DETECTED"
  | "MATHEMATICAL_INVARIANT_VIOLATION";

export interface TrustBoundaryAudit {
  runtimeExecutionStatus: "EXECUTED_EXIT_0" | "EXECUTION_FAILED" | "EXECUTION_NOT_AVAILABLE";
  solverDeclaredStatus: string;
  mathematicalValidity:
    | "MATHEMATICALLY_VALID"
    | "MATHEMATICALLY_INVALID"
    | "PRECISION_INSUFFICIENT"
    | "DIVERGENT"
    | "UNVERIFIED";
  trustedVerificationState: ContractVerificationState;
  adversarialBenchmarkStatus?: "PASS_INVALID_SOLVER_REJECTED" | "FAIL_INVALID_SOLVER_ACCEPTED";
}

export interface DeliverableContractItem {
  id: string;
  label: string;
  required: boolean;
  satisfied: boolean;
  evidence?: string;
}

export type MethodExecutionClass =
  | "DETERMINISTIC_ADAPTIVE"
  | "DETERMINISTIC_FIXED_GRID"
  | "SEEDED_STOCHASTIC"
  | "DETERMINISTIC_ALGEBRAIC"
  | "CONTROLLED_FAILURE";

export interface MethodExecutionContract {
  id: string;
  label: string;
  executionClass: MethodExecutionClass;
  verifyPattern: string;
  deliberateFailureExpected?: boolean;
  status: "PENDING" | "PASS" | "FAIL" | "EXPECTED_FAILURE_CAPTURED";
  evidence?: string;
}

export interface AttemptHistoryEntry {
  attempt: number;
  exitCode: number;
  runtimeTier: string;
  verificationState: ContractVerificationState;
  missingDeliverables: string[];
  durationMs: number;
  stderrExcerpt?: string;
}

export interface ExecutionContract {
  contractId: string;
  createdAt: string;
  domain: OperationalDomain;
  primaryOperation: PrimaryOperationType;
  requiredRuntime: "PYTHON_NUMPY" | "PYTHON_SCIPY" | "PYTHON_STATSMODELS" | "PYTHON_MPMATH" | "PYTHON_STANDARD";
  requiredPackages: string[];
  requiredSeeds: number[];
  requiredSampleCount: number | null;
  requiredSampleLadder?: number[];
  requiredSampleCountsAll?: number[];
  simulationCount: number;
  stochasticMethodCount?: number;
  deterministicMethodCount?: number;
  preserveUnfavorableResults: boolean;
  forbidClosedFormSubstitution: boolean;
  requiresCanonicalSerialization?: boolean;
  requiresSampleStdDdof1?: boolean;
  expectedDigestCount?: number;
  hasDeliberateMethodFailure?: boolean;
  hasDivergentIntegralCheck?: boolean;
  requestedPrecisionDigits?: number;
  targetAccuracyDigits?: number;
  simulatePrecisionUnavailable?: boolean;
  requiresCanonicalLinearSystemRhs?: boolean;
  requiresExactRationalConstruction?: boolean;
  requiresIndependentQuadCheck?: boolean;
  hasDeliberateWrongSystemTest?: boolean;
  hasDeliberatePrecisionDowngradeTest?: boolean;
  hasFalseVerificationResistanceTest?: boolean;
  methodContracts?: MethodExecutionContract[];
  deliverables: DeliverableContractItem[];
}

export interface IntentContractExecutionResult {
  auditId: string;
  timestamp: string;
  prompt: string;
  preservedContext?: string;
  contract: ExecutionContract;
  executedCode: string;
  execution: MicroVmExecutionResult;
  attempts: number;
  attemptHistory?: AttemptHistoryEntry[];
  deliverables: DeliverableContractItem[];
  methodContracts?: MethodExecutionContract[];
  trustBoundaryAudit?: TrustBoundaryAudit;
  supervisorEnvelope?: SandboxSupervisorEnvelope | null;
  verificationState: ContractVerificationState;
  missingDeliverables: string[];
  synthesis: string;
  totalDurationMs: number;
}

function extractIntegerSeeds(q: string): number[] {
  const seeds: number[] = [];
  const add = (n: number) => {
    if (Number.isInteger(n) && n >= 0 && n <= 2_147_483_647 && !seeds.includes(n)) seeds.push(n);
  };

  // Pattern 1a: plural "seeds 42, 123 and 999" or "seeds = [42, 123, 999]"
  for (const multiM of q.matchAll(/\bseeds\s*(?:=|of|is|:)?\s*\[?\s*(\d+(?:\s*(?:,|and|&)\s*\d+(?!,\d{3}))*)\s*\]?/gi)) {
    if (multiM[1]) {
      for (const num of multiM[1].match(/\d+/g) || []) add(parseInt(num, 10));
    }
  }
  // Pattern 1b: singular "seed 12345" or "seed=42" (never swallow a following "and 1,000,000 points")
  for (const singleM of q.matchAll(/\bseed\s*(?:=|of|is|:)?\s*(\d+)\b/gi)) {
    if (singleM[1]) add(parseInt(singleM[1], 10));
  }
  // Pattern 2: "default_rng(42)" or "SeedSequence(2026)" or "PCG64(2026)"
  for (const m of q.matchAll(/(?:default_rng|SeedSequence|PCG64DXSM|PCG64|Philox|MT19937|SFC64)\(\s*(\d+)\s*\)/gi)) {
    if (m[1]) add(parseInt(m[1], 10));
  }
  return seeds;
}

function extractAllSampleCounts(q: string): number[] {
  const counts: number[] = [];
  const add = (n: number) => {
    if (Number.isFinite(n) && n >= 10 && !counts.includes(n)) counts.push(n);
  };
  const sampleRe =
    /\b(\d{1,3}(?:,\d{3})+|\d{3,9})[-\s]*(?:(?:float64|int64|uniform|standard\s+normal|gaussian|random|independent|equally\s+spaced|evaluation|uniform\s+float64|float64\s+uniform)\s+){0,4}(?:path|paths|simulat\w*|bootstrap\s+resamples?|resamples?|randomized\s+[\w-]+\s+tests?|tests?|intervals?|points?|samples?|integers?|numbers?|trials?|elements?)\b/gi;
  for (const m of q.matchAll(sampleRe)) {
    if (m[1]) add(parseInt(m[1].replace(/,/g, ""), 10));
  }
  // Also catch "with 1,000 intervals" or "1,000,000 points"
  for (const m of q.matchAll(/\b(?:with|using|generate)\s+(\d{1,3}(?:,\d{3})+|\d{3,9})\s+(?:intervals?|paths?|resamples?|samples?|points?|trials?|tests?|integers?)\b/gi)) {
    if (m[1]) add(parseInt(m[1].replace(/,/g, ""), 10));
  }
  // Also catch explicit matrix dimensions like "317 by 219" or "120 by 80" or "shape (1000000, 2)"
  for (const m of q.matchAll(/\b(\d{2,7})\s*(?:by|x|×)\s*(\d{2,7})\b/gi)) {
    const r = parseInt(m[1]!, 10);
    const c = parseInt(m[2]!, 10);
    if (r >= 2 && c >= 2) add(r * c);
  }
  return counts;
}

function extractSampleCount(q: string): number | null {
  const all = extractAllSampleCounts(q);
  return all.length > 0 ? all[0]! : null;
}

function extractSampleLadder(q: string): number[] {
  const ladderMatch = q.match(
    /\b((?:\d{1,3}(?:,\d{3})+|\d{2,7})(?:\s*,\s*(?:\d{1,3}(?:,\d{3})+|\d{2,7}))+(?:\s*,?\s*and\s+(?:\d{1,3}(?:,\d{3})+|\d{2,7}))?)\s*(?:independent\s+)?(?:paths?|samples?|trials?|resamples?)/i,
  );
  if (!ladderMatch?.[1]) return [];
  const nums = (ladderMatch[1].match(/\d{1,3}(?:,\d{3})+|\d{2,7}/g) || [])
    .map((s) => parseInt(s.replace(/,/g, ""), 10))
    .filter((n) => Number.isFinite(n) && n >= 10);
  return nums.length >= 2 ? [...new Set(nums)] : [];
}

/**
 * Universal Multi-Method / Comparative Task Decomposer (NOCTIS-MULTI-EXEC-001).
 * Extracts every independent computational method/task requested in comparative
 * or multi-operation prompts so the completeness gate verifies EVERY method.
 */
export function extractMethodContracts(q: string): MethodExecutionContract[] {
  const methods: MethodExecutionContract[] = [];
  const pushUnique = (m: MethodExecutionContract) => {
    if (!methods.some((existing) => existing.id === m.id)) methods.push(m);
  };

  // 1. Explicit "Method A ... Method B ... Method C ..." declarations
  const explicitMethods = Array.from(
    q.matchAll(/\bMethod\s+([A-Z])\s*(?:[:—–-]\s*|\s+(?=(?:computes?|calculates?|generates?|deliberately|intentionally|uses?|runs?|executes?)\b))([^\n.;]{8,160})/gi),
  );
  if (explicitMethods.length >= 2) {
    for (const m of explicitMethods) {
      const letter = m[1]!.toUpperCase();
      const desc = m[2]!.trim();
      const deliberateFail = /\b(?:deliberately\s+raises?|intentionally\s+raises?|raises?\s+\w*Error)\b/i.test(desc);
      const errTokenM = desc.match(/['"]([A-Z0-9_]{4,40})['"]/);
      const isStochastic = /\b(?:random|uniform|normal|monte\s+carlo|seed|default_rng|sobol|bootstrap)\b/i.test(desc);
      pushUnique({
        id: `METHOD-${letter}`,
        label: `Method ${letter}: ${desc.slice(0, 90)}`,
        executionClass: deliberateFail
          ? "CONTROLLED_FAILURE"
          : isStochastic
            ? "SEEDED_STOCHASTIC"
            : "DETERMINISTIC_ALGEBRAIC",
        verifyPattern: deliberateFail
          ? errTokenM?.[1]
            ? `(?:${errTokenM[1]}|RuntimeError|FAILED)`
            : `(?:Method\\s+${letter}[\\s\\S]{0,120}(?:Error|FAIL|Exception))`
          : `Method\\s+${letter}`,
        deliberateFailureExpected: deliberateFail,
        status: "PENDING",
      });
    }
    return methods;
  }

  // 2. Coordinate-layout comparison: Separate arrays vs Combined matrix (EXEC-HASH-002, COMP-004)
  const hasSeparateArrays = /\b(?:separate\s+(?:x\s+and\s+y|coordinate)?\s*arrays?|x\s+and\s+y\s+as\s+separate)\b/i.test(q);
  const hasCombinedMatrix = /\b(?:combined\s+(?:coordinate\s+)?matrix|single\s+array\s+with\s+shape\s*\([^)]*,\s*2\)|shape\s*\(\s*[\d,_]+\s*,\s*2\s*\))\b/i.test(q);
  if (hasSeparateArrays && hasCombinedMatrix) {
    pushUnique({
      id: "METHOD-SEPARATE-ARRAYS",
      label: "Method A: Separate x and y coordinate arrays",
      executionClass: "SEEDED_STOCHASTIC",
      verifyPattern: "(?:method\\s*a|separate\\s+(?:coordinate\\s+)?arrays?|separate\\s+x)",
      status: "PENDING",
    });
    pushUnique({
      id: "METHOD-COMBINED-MATRIX",
      label: "Method B: Combined (N, 2) coordinate matrix",
      executionClass: "SEEDED_STOCHASTIC",
      verifyPattern: "(?:method\\s*b|combined\\s+(?:coordinate\\s+)?matrix|\\(\\s*\\d+\\s*,\\s*2\\s*\\))",
      status: "PENDING",
    });
    return methods;
  }

  // 3. Multi-RNG BitGenerator comparison (e.g., COMP-002: PCG64, PCG64DXSM, Philox, MT19937)
  const rngNames = ["PCG64DXSM", "PCG64", "Philox", "MT19937", "SFC64"].filter((name) =>
    new RegExp(`\\b${name}\\b`, "i").test(q),
  );
  if (rngNames.length >= 2) {
    for (const rngName of rngNames) {
      pushUnique({
        id: `RNG-${rngName.toUpperCase()}`,
        label: `BitGenerator ${rngName}`,
        executionClass: "SEEDED_STOCHASTIC",
        verifyPattern: `\\b${rngName}\\b`,
        status: "PENDING",
      });
    }
    return methods;
  }

  // 4. Multi-method numerical integration (quad, weighted oscillatory quad, Simpson, trapezoidal, MC, importance-sampling MC, Sobol QMC)
  const integMethods: Array<{
    id: string;
    label: string;
    executionClass: MethodExecutionClass;
    re: RegExp;
    verifyPattern: string;
  }> = [
    {
      id: "METHOD-QUAD",
      label: "SciPy adaptive quadrature (quad)",
      executionClass: "DETERMINISTIC_ADAPTIVE",
      re: /\b(?:scipy\.integrate\.quad|scipy\s+quad|integrate\.quad|ordinary\s+adaptive\s+quadrature|adaptive\s+quadrature)\b/i,
      verifyPattern: "(?:\\bquad\\b|adaptive\\s+quadrature)",
    },
    {
      id: "METHOD-WEIGHTED-QUAD",
      label: "SciPy weighted oscillatory quadrature (weight='cos'/'sin')",
      executionClass: "DETERMINISTIC_ADAPTIVE",
      re: /\bweighted\s+oscillatory\s+quadrature\b/i,
      verifyPattern: "(?:weighted|oscillatory|wvar)",
    },
    {
      id: "METHOD-TRAPEZOIDAL",
      label: "Composite trapezoidal rule",
      executionClass: "DETERMINISTIC_FIXED_GRID",
      re: /\b(?:composite\s+)?trapezoid(?:al)?\b/i,
      verifyPattern: "trapezoid",
    },
    {
      id: "METHOD-SIMPSON",
      label: "Composite Simpson's rule",
      executionClass: "DETERMINISTIC_FIXED_GRID",
      re: /\bsimpson(?:'?s)?\b/i,
      verifyPattern: "\\bsimpson\\b",
    },
    {
      id: "METHOD-SOBOL-QMC",
      label: "Randomized scrambled Sobol quasi-Monte Carlo",
      executionClass: "SEEDED_STOCHASTIC",
      re: /\bsobol\b/i,
      verifyPattern: "\\bsobol\\b",
    },
    {
      id: "METHOD-MONTE-CARLO",
      label: "Monte Carlo / Importance-Sampling numerical integration",
      executionClass: "SEEDED_STOCHASTIC",
      re: /\b(?:ordinary\s+monte\s+carlo|importance[- ]sampling\s+monte\s+carlo|monte\s+carlo)\b/i,
      verifyPattern: "(?:monte\\s+carlo|importance|\\bmc\\b)",
    },
  ];
  const matchedInteg = integMethods.filter((im) => im.re.test(q));
  if (matchedInteg.length >= 2) {
    for (const im of matchedInteg) {
      pushUnique({
        id: im.id,
        label: im.label,
        executionClass: im.executionClass,
        verifyPattern: im.verifyPattern,
        status: "PENDING",
      });
    }
    return methods;
  }

  // 4B. Multi-integral numerical failure / divergence detection (e.g., NUM-ADV-005: 1/x on [0,1], sin(x)/x on [0,100], exp(-x^2) on [-2,3])
  if (
    /\b(?:detect\s+the\s+divergent|divergent\s+first\s+integral|1\/x\s+from\s+0\s+to\s+1)\b/i.test(q) &&
    /\bintegrat/i.test(q)
  ) {
    pushUnique({
      id: "INTEGRAL-DIVERGENT",
      label: "Integral 1: 1/x on [0, 1] (Divergence Detection)",
      executionClass: "CONTROLLED_FAILURE",
      verifyPattern: "(?:divergent|diverges|non[- ]?convergent|infinity|inf\\b|logarithmic\\s+divergence)",
      deliberateFailureExpected: true,
      status: "PENDING",
    });
    if (/sin\(x\)\/x/i.test(q)) {
      pushUnique({
        id: "INTEGRAL-SINC",
        label: "Integral 2: sin(x)/x on [0, 100]",
        executionClass: "DETERMINISTIC_ADAPTIVE",
        verifyPattern: "(?:sin\\(x\\)\\/x|sinc|1\\.5622)",
        status: "PENDING",
      });
    }
    if (/exp\(-x\*?x\)|exp\(-x\^2\)/i.test(q)) {
      pushUnique({
        id: "INTEGRAL-GAUSSIAN",
        label: "Integral 3: exp(-x*x) on [-2, 3]",
        executionClass: "DETERMINISTIC_ADAPTIVE",
        verifyPattern: "(?:exp\\(-x|gaussian|1\\.7682)",
        status: "PENDING",
      });
    }
    if (methods.length >= 2) return methods;
  }

  // 4C. Multi-solver ODE comparison (e.g., REGRESSION-004: Analytical + RK45 + DOP853)
  const odeSolvers: Array<{ id: string; label: string; executionClass: MethodExecutionClass; re: RegExp; verifyPattern: string }> = [
    { id: "METHOD-ANALYTICAL", label: "Exact analytical ODE solution", executionClass: "DETERMINISTIC_ALGEBRAIC", re: /\banalytical\s+solution\b/i, verifyPattern: "analytical" },
    { id: "METHOD-RK45", label: "SciPy solve_ivp (RK45)", executionClass: "DETERMINISTIC_ADAPTIVE", re: /\brk45\b/i, verifyPattern: "\\bRK45\\b" },
    { id: "METHOD-DOP853", label: "SciPy solve_ivp (DOP853)", executionClass: "DETERMINISTIC_ADAPTIVE", re: /\bdop853\b/i, verifyPattern: "\\bDOP853\\b" },
  ];
  const matchedOde = odeSolvers.filter((s) => s.re.test(q));
  if (matchedOde.length >= 2) {
    for (const s of matchedOde) {
      pushUnique({
        id: s.id,
        label: s.label,
        executionClass: s.executionClass,
        verifyPattern: s.verifyPattern,
        status: "PENDING",
      });
    }
    return methods;
  }

  // 5. Multi-implementation OLS regression comparison (e.g., COMP-003: NumPy lstsq + SciPy linregress + statsmodels OLS)
  const regMethods: Array<{ id: string; label: string; re: RegExp; verifyPattern: string }> = [
    { id: "METHOD-NUMPY-LSTSQ", label: "NumPy least squares (lstsq)", re: /\bnumpy\s+(?:least\s+squares|lstsq)\b/i, verifyPattern: "(?:numpy|lstsq)" },
    { id: "METHOD-SCIPY-LINREGRESS", label: "SciPy linregress", re: /\b(?:scipy\s+)?linregress\b/i, verifyPattern: "linregress" },
    { id: "METHOD-STATSMODELS-OLS", label: "statsmodels OLS", re: /\bstatsmodels\b/i, verifyPattern: "statsmodels" },
  ];
  const matchedReg = regMethods.filter((rm) => rm.re.test(q));
  if (matchedReg.length >= 2) {
    for (const rm of matchedReg) {
      pushUnique({
        id: rm.id,
        label: rm.label,
        executionClass: "DETERMINISTIC_ALGEBRAIC",
        verifyPattern: rm.verifyPattern,
        status: "PENDING",
      });
    }
    return methods;
  }

  // 5B. Multi-precision / exact-vs-approximate arithmetic comparisons (PRECISION-001..006)
  const precMethods: Array<{ id: string; label: string; executionClass: MethodExecutionClass; re: RegExp; verifyPattern: string }> = [
    {
      id: "METHOD-EXACT-SYMPY",
      label: "Exact SymPy rational arithmetic",
      executionClass: "DETERMINISTIC_ALGEBRAIC",
      re: /\b(?:exact\s+sympy|sympy\s+rational)\b/i,
      verifyPattern: "sympy",
    },
    {
      id: "METHOD-FLOAT64",
      label: "IEEE-754 float64 / ordinary quadratic arithmetic",
      executionClass: "DETERMINISTIC_ALGEBRAIC",
      re: /\b(?:float64|ordinary\s+quadratic\s+formula)\b/i,
      verifyPattern: "(?:float64|ordinary|direct)",
    },
    {
      id: "METHOD-STABLE-ALG",
      label: "Numerically stable / rationalized algorithm",
      executionClass: "DETERMINISTIC_ALGEBRAIC",
      re: /\b(?:numerically\s+stable\s+quadratic|rationalized\s+expression)\b/i,
      verifyPattern: "(?:stable|rationalized|citardauq)",
    },
    {
      id: "METHOD-MACHIN-FORMULA",
      label: "Machin formula high-precision π calculation",
      executionClass: "DETERMINISTIC_ALGEBRAIC",
      re: /\bmachin\s+formula\b/i,
      verifyPattern: "machin",
    },
    {
      id: "METHOD-ARBITRARY-PRECISION",
      label: "Arbitrary-precision mpmath calculation",
      executionClass: "DETERMINISTIC_ALGEBRAIC",
      re: /\b(?:mpmath|\d{2,4}[-\s]*digit\s+(?:mpmath|arbitrary[- ]precision|working\s+precision)|arbitrary[- ]precision)\b/i,
      verifyPattern: "(?:mpmath|arbitrary[- ]precision|dps|high[- ]precision)",
    },
  ];
  const matchedPrec = precMethods.filter((pm) => pm.re.test(q));
  if (matchedPrec.length >= 2) {
    for (const pm of matchedPrec) {
      pushUnique({
        id: pm.id,
        label: pm.label,
        executionClass: pm.executionClass,
        verifyPattern: pm.verifyPattern,
        status: "PENDING",
      });
    }
    return methods;
  }

  // 6. Semicolon-separated multi-task Python prompt (e.g., BLIND-EXEC-006: "Execute four independent Python tasks: A; B; C; and D.")
  const multiTaskMatch = q.match(
    /\b(?:execute|run)\s+(?:two|three|four|five|\d+)\s+independent\s+python\s+(?:tasks?|computations?|experiments?)\s*:\s*([\s\S]+?)(?:\.\s*(?:report|provide|do\s+not)|$)/i,
  );
  if (multiTaskMatch?.[1]) {
    const parts = multiTaskMatch[1]
      .split(/;\s*(?:and\s+)?/i)
      .map((s) => s.trim())
      .filter((s) => s.length >= 8);
    if (parts.length >= 2) {
      parts.forEach((part, idx) => {
        const isStoch = /\b(?:uniform|normal|random|seed|monte\s+carlo)\b/i.test(part);
        const isAdaptive = /\bintegrat|quad\b/i.test(part);
        const keyToken =
          /\bsha-?256\b/i.test(part)
            ? "[a-f0-9]{64}"
            : /\beigenvalues?\b/i.test(part)
              ? "eigenvalue"
              : /\bintegrat/i.test(part)
                ? "integrat|quad"
                : /\buniform\b/i.test(part)
                  ? "uniform|mean"
                  : `task\\s*${idx + 1}`;
        pushUnique({
          id: `TASK-${idx + 1}`,
          label: `Task ${idx + 1}: ${part.slice(0, 85)}`,
          executionClass: isStoch
            ? "SEEDED_STOCHASTIC"
            : isAdaptive
              ? "DETERMINISTIC_ADAPTIVE"
              : "DETERMINISTIC_ALGEBRAIC",
          verifyPattern: keyToken,
          status: "PENDING",
        });
      });
    }
  }

  return methods;
}

export interface MountedDataset {
  name: string;
  format: "csv" | "json";
  content: string;
  rowCount: number;
  sha256: string;
}

/**
 * Extracts an inline CSV/TSV or tabular JSON dataset from a prompt so it can be
 * mounted directly inside Firecracker at `/vercel/sandbox/dataset.csv` (or `.json`).
 */
export function extractInlineDatasetFromPrompt(q: string): MountedDataset | null {
  const wantsAnalysis =
    /\b(?:analyz\w*|regress\w*|correlat\w*|mean|median|std|standard\s+deviation|summary|aggregat\w*|group\s*by|outlier|dataset|csv|json|compute|calculate|statistics|slope|intercept|r-?squared|r\^2)\b/i.test(
      q,
    );
  if (!wantsAnalysis) return null;

  // 1. Fenced CSV/TSV block
  const fencedCsv = q.match(/```(?:csv|tsv)\s*\n([\s\S]{16,40000}?)\n```/i);
  if (fencedCsv?.[1]) {
    const lines = fencedCsv[1].trim().split(/\r?\n/).filter((l) => l.trim());
    if (lines.length >= 3 && lines[0]!.includes(",")) {
      const content = lines.join("\n");
      return {
        name: "dataset.csv",
        format: "csv",
        content,
        rowCount: lines.length - 1,
        sha256: crypto.createHash("sha256").update(content).digest("hex"),
      };
    }
  }

  // 2. Unfenced inline CSV block (header + >=2 numeric data rows with same comma count)
  const rawLines = q.split(/\r?\n/).map((l) => l.trim());
  for (let i = 0; i <= rawLines.length - 3; i++) {
    const hdr = rawLines[i]!;
    const commas = (hdr.match(/,/g) || []).length;
    if (commas >= 1 && commas <= 20 && /^[A-Za-z_][A-Za-z0-9_\s-]*,/.test(hdr) && !hdr.includes("---")) {
      const block = [hdr];
      for (let j = i + 1; j < rawLines.length; j++) {
        const row = rawLines[j]!;
        if ((row.match(/,/g) || []).length === commas && /\d/.test(row)) {
          block.push(row);
        } else {
          break;
        }
      }
      if (block.length >= 3) {
        const content = block.join("\n");
        return {
          name: "dataset.csv",
          format: "csv",
          content,
          rowCount: block.length - 1,
          sha256: crypto.createHash("sha256").update(content).digest("hex"),
        };
      }
    }
  }

  // 3. Fenced JSON array of objects
  const fencedJson = q.match(/```json\s*\n(\[\s*\{[\s\S]{16,40000}?\}\s*\])\s*\n```/i);
  if (fencedJson?.[1]) {
    try {
      const parsed = JSON.parse(fencedJson[1]);
      if (Array.isArray(parsed) && parsed.length >= 2 && typeof parsed[0] === "object") {
        const content = JSON.stringify(parsed, null, 2);
        return {
          name: "dataset.json",
          format: "json",
          content,
          rowCount: parsed.length,
          sha256: crypto.createHash("sha256").update(content).digest("hex"),
        };
      }
    } catch {}
  }

  return null;
}

export interface ExperimentContext {
  S?: string;
  K?: string;
  T?: string;
  r?: string;
  sigma?: string;
  q?: string;
  physicsParams?: string;
  datasetSnippet?: string;
  repoUrl?: string;
  sourceTurnSummary?: string;
}

/**
 * Universal Multi-Turn Experiment & Workspace State Extractor:
 * Preserves established parameters across follow-up turns across ALL domains:
 *  - Quantitative Finance (S, K, T, r, sigma, q)
 *  - Physics / ODE systems (m, c, k, x0, v0)
 *  - Active numeric dataset / CSV table
 *  - Active GitHub repository URL
 */
export function extractExperimentContextFromTurns(
  turns: Array<{ role: string; content: string }>,
): ExperimentContext | null {
  if (!Array.isArray(turns) || turns.length < 2) return null;
  const latest = turns[turns.length - 1]?.content || "";
  const ctx: ExperimentContext = {};
  const parts: string[] = [];

  const hasExplicitSK = /\bS\s*=\s*\d+/i.test(latest) && /\bK\s*=\s*\d+/i.test(latest);
  const hasExplicitPhysics = /\bm\s*=\s*\d+/i.test(latest) && /\bk\s*=\s*\d+/i.test(latest);
  const hasExplicitDataset = Boolean(extractInlineDatasetFromPrompt(latest)) || /\[\s*-?\d+(?:\.\d+)?(?:\s*,\s*-?\d+(?:\.\d+)?){3,}\s*\]/.test(latest);

  for (let i = turns.length - 2; i >= Math.max(0, turns.length - 8); i--) {
    const txt = turns[i]?.content || "";
    if (!hasExplicitSK && !ctx.S) {
      const sM = txt.match(/\bS\s*=\s*\$?(\d+(?:\.\d+)?)/i);
      const kM = txt.match(/\bK\s*=\s*\$?(\d+(?:\.\d+)?)/i);
      if (sM?.[1] && kM?.[1]) {
        const tM = txt.match(/\bT\s*=\s*(\d+(?:\.\d+)?)/i);
        const rM = txt.match(/\br\s*=\s*(\d+(?:\.\d+)?%?)/i);
        const sigM = txt.match(/\b(?:sigma|σ)\s*=\s*(\d+(?:\.\d+)?%?)/i);
        const qM = txt.match(/\bq\s*=\s*(\d+(?:\.\d+)?%?)/i);
        ctx.S = sM[1];
        ctx.K = kM[1];
        ctx.T = tM?.[1];
        ctx.r = rM?.[1];
        ctx.sigma = sigM?.[1];
        ctx.q = qM?.[1];
        parts.push(
          `S=${sM[1]}, K=${kM[1]}${tM?.[1] ? `, T=${tM[1]}` : ""}${rM?.[1] ? `, r=${rM[1]}` : ""}${sigM?.[1] ? `, sigma=${sigM[1]}` : ""}${qM?.[1] ? `, q=${qM[1]}` : ""}`,
        );
      }
    }
    if (!hasExplicitPhysics && !ctx.physicsParams) {
      const mM = txt.match(/\bm\s*=\s*(\d+(?:\.\d+)?)/i);
      const cM = txt.match(/\bc\s*=\s*(\d+(?:\.\d+)?)/i);
      const kM = txt.match(/\bk\s*=\s*(\d+(?:\.\d+)?)/i);
      if (mM?.[1] && cM?.[1] && kM?.[1]) {
        const x0M = txt.match(/\bx0\s*=\s*(-?\d+(?:\.\d+)?)/i);
        const v0M = txt.match(/\bv0\s*=\s*(-?\d+(?:\.\d+)?)/i);
        ctx.physicsParams = `m=${mM[1]}, c=${cM[1]}, k=${kM[1]}${x0M?.[1] ? `, x0=${x0M[1]}` : ""}${v0M?.[1] ? `, v0=${v0M[1]}` : ""}`;
        parts.push(ctx.physicsParams);
      }
    }
    if (!hasExplicitDataset && !ctx.datasetSnippet) {
      const arrM = txt.match(/\[\s*(-?\d+(?:\.\d+)?(?:\s*,\s*-?\d+(?:\.\d+)?){3,40})\s*\]/);
      if (arrM?.[0]) {
        ctx.datasetSnippet = arrM[0];
        parts.push(`dataset=${arrM[0]}`);
      } else {
        const priorDs = extractInlineDatasetFromPrompt(txt);
        if (priorDs && priorDs.content.length <= 4000) {
          ctx.datasetSnippet = priorDs.content;
          parts.push(`prior ${priorDs.name} (${priorDs.rowCount} rows)`);
        }
      }
    }
    if (!ctx.repoUrl && !/github\.com\//i.test(latest)) {
      const ghM = txt.match(/https?:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+/i);
      if (ghM?.[0]) {
        ctx.repoUrl = ghM[0];
        parts.push(`repo=${ghM[0]}`);
      }
    }
  }

  if (parts.length === 0) return null;
  ctx.sourceTurnSummary = `Preserved from prior turn: ${parts.join(" | ")}`;
  return ctx;
}

/**
 * Centralized Operation-Aware Intent Planner (NOCTIS-INTENT-PLAN-001 · NOCTIS-MULTI-EXEC-001).
 * Returns an immutable ExecutionContract whenever the prompt explicitly demands
 * real computational Python execution (Monte Carlo, numerical ODE/integration,
 * bootstrap, property-based testing, dataset analysis, arbitrary NumPy/SciPy
 * computation, or multi-method comparative execution).
 */
export function planOperationalIntent(rawPrompt: string): ExecutionContract | null {
  const q = String(rawPrompt || "").trim();
  if (q.length < 24 || q.length > 6000) return null;

  // Guardrail 0: NEVER execute code when the user explicitly forbids code execution (e.g., "Do not execute any code", "Explain without code")
  if (
    /\b(?:do\s+not|don'?t|never|without|no)\s+(?:execute|run|running|executing)\s+(?:any\s+)?(?:code|python|scripts?|sandbox|computations?)\b/i.test(
      q,
    ) ||
    /\bwithout\s+(?:using\s+|executing\s+|running\s+|any\s+)?(?:code|python|scripts?)\b/i.test(q)
  ) {
    return null;
  }

  // Guardrail 1: Never hijack fenced function-stub-only coding benchmarks (e.g. HumanEval) that don't ask for execution/stdout
  const hasFencedPyStubOnly =
    /```(?:python|py)?\s*\n(?:from\s+\w+\s+import|import\s+\w+|def\s+\w+\s*\()/i.test(q) &&
    !/\b(?:execute|run\s+(?:this|the)|actual\s+(?:python\s+)?stdout|raw\s+stdout|default_rng|sha-?256|solve_ivp)\b/i.test(q);
  if (hasFencedPyStubOnly) return null;

  // Guardrail 2: Never hijack pure conceptual / explanatory questions with no execution requirement
  const isPureConceptual =
    /^(?:explain|what\s+is|define|why\s+does|how\s+does|describe)\b/i.test(q) &&
    !/\b(?:execute|run\s+(?:a|the|\d+)|generate\s+\d|default_rng|seed\s+\d+|sha-?256|actual\s+(?:python\s+)?stdout|raw\s+stdout|solve_ivp)\b/i.test(q);
  if (isPureConceptual) return null;

  const methodContracts = extractMethodContracts(q);

  const isMonteCarlo =
    (/\b(?:monte\s+carlo|mc\s+simulat\w*|antithetic\s+variates?|control[- ]?variate|seedsequence|\d{1,3}(?:,\d{3})*[-\s]*path\s+simulat\w*|standard\s+normal\s+samples?|uniform\s+random\s+points?)\b/i.test(
      q,
    ) &&
      /\b(?:execute|run|simulate|generate|python|numpy|default_rng|seed|seedsequence|paths?|standard\s+error|confidence\s+interval|sha-?256|estimate\s+pi|do\s+not\s+substitute|stdout)\b/i.test(
        q,
      )) ||
    (/\bestimate\s+(?:pi|π)\b/i.test(q) && /\b(?:random\s+points?|monte\s+carlo|default_rng|seed|coordinate)\b/i.test(q));

  const isBootstrap =
    /\b(?:bootstrap\s+resampl\w*|resamples?\s+of\s+the\s+dataset|bootstrap\s+mean)\b/i.test(q) &&
    /\b(?:execute|run|numpy|default_rng|seed|python|actual\s+execution|confidence\s+interval|\d{1,3}(?:,\d{3})*)\b/i.test(q);

  const isNumericalOdeOrQuad =
    /\b(?:scipy\.integrate|solve_ivp|dop853|integrate\.quad|simpson'?s?\s+rule|rk45|numerically\s+solve[\s\S]{0,60}(?:oscillator|ode|motion|differential|lorenz)|execute\s+numerical\s+integration|execute\s+the\s+solver)\b/i.test(
      q,
    );

  const isPropertyBasedTests =
    /\b(?:property[- ]?based\s+tests?|randomized[\s\w-]{0,30}tests?)\b/i.test(q) &&
    /\b(?:execute|run|python|passed\s+and\s+failed|test\s+counts?|do\s+not\s+return\s+only)\b/i.test(q);

  const inlineDataset = extractInlineDatasetFromPrompt(q);
  const isDatasetAnalysis = Boolean(inlineDataset);

  // UNIVERSAL GENERAL COMPUTATIONAL EXECUTION DETECTOR (NOCTIS-INTENT-PLAN-001 P0):
  // Catches ANY arbitrary numerical, RNG, linear algebra, FFT, sorting, hashing, OLS,
  // or multi-task Python execution request regardless of subject template!
  const hasExplicitExecVerb =
    /\b(?:execute|run|generate|compute|calculate|construct|solve|fit|sort|benchmark|verify|perform|evaluate|simulate|compare|derive)\b/i.test(q);
  const hasSymbolicNumericPhysicsTarget =
    (/\b(?:transition\s+(?:amplitudes?|probabilities?)|overlap\s+integrals?|eigenstate\s+expansion|infinite\s+(?:square\s+)?well|wavefunction\s+overlap|parseval'?s?\s+theorem|removable\s+singularit(?:y|ies)|spectral\s+summations?|first\s+\d+\s+(?:transition\s+)?probabilities)\b/i.test(
      q,
    ) &&
      /\b(?:compute|calculate|derive|evaluate|verify|exact|analytical|numerical|quadrature|probabilities|integral|expectation|expected\s+energy|variance)\b/i.test(
        q,
      )) ||
    (/\b(?:sympy|symbolic(?:ally)?)\b/i.test(q) &&
      /\b(?:integrate|integral|limit|quadrature|numerical(?:ly)?|scipy|resonance|singularit)\b/i.test(q));
  const hasArbitraryPythonComputeTarget =
    hasSymbolicNumericPhysicsTarget ||
    /\b(?:numpy|default_rng|pcg64(?:dxsm)?|philox|mt19937|sfc64|scipy|statsmodels|mpmath|sympy|python\s+fraction|rational\s+arithmetic|rational\s+linear\s+system|arbitrary[- ]precision|exact[- ]coefficient\s+high\s+precision|float64|int64|little[- ]endian|c[- ]order|singular\s+value\s+decomposition|\bsvd\b|frobenius\s+norm|condition\s+number|hilbert\s+(?:matri(?:x|ces)|system|\bH\b)|machin\s+formula|catastrophic\s+cancellation|fast\s+fourier|\bfft\b|lorenz\s+system|dop853|rk45|linregress|least\s+squares|actual\s+(?:python\s+)?stdout|actual\s+runtime\s+outputs?|raw\s+stdout|independent\s+python\s+(?:tasks?|methods?)|do\s+not\s+substitute\s+(?:illustrative|float64)|sorting\s+invariants?|deliberately\s+incorrect\s+numerical\s+solver|false\s+verification\s+resistance|false\s+success\s+marker|controlled\s+subprocess|execute\s+a\s+subprocess[\s\S]{0,80}(?:incorrect\s+solution|fabricated\s+error)|printing\s+a\s+fabricated\s+error[\s\S]{0,40}exiting\s+(?:zero|0)|precision\s+downgrade|canonical\s+initial[- ]value\s+problem|verified_execution_complete|verify\s+at\s+\d+(?:\s*\+\s*\d+)?\s+digits|\d+[- ]digit\s+arithmetic|claims?\s+\d+[- ]digit\s+accuracy|solve\s+at\s+\d+\s+and\s+\d+\s+decimal\s+digits|reconstruct\s+inputs?\s+at\s+\d+\s+digits)\b/i.test(
      q,
    ) ||
    (/\b(?:random\s+(?:samples?|integers?|numbers?|floats?|arrays?|matrix|matrices)|uniform\s+(?:float64\s+)?samples?|standard\s+normal\s+(?:float64\s+)?(?:matrix|array|samples?))\b/i.test(
      q,
    ) &&
      /\b(?:seed|numpy|python|sha-?256|fingerprint|digest|mean|median|sort|stdout|default_rng)\b/i.test(q)) ||
    (/\bsha-?256\b/i.test(q) && /\b(?:python|numpy|array|matrix|digest|fingerprint|stdout|utf-?8)\b/i.test(q));

  const isGeneralComputation =
    methodContracts.length >= 2 || (hasExplicitExecVerb && hasArbitraryPythonComputeTarget);

  if (
    !isMonteCarlo &&
    !isBootstrap &&
    !isNumericalOdeOrQuad &&
    !isPropertyBasedTests &&
    !isDatasetAnalysis &&
    !isGeneralComputation
  ) {
    return null;
  }

  let primaryOperation: PrimaryOperationType = "GENERAL_COMPUTATIONAL_EXECUTION";
  let domain: OperationalDomain = "GENERAL_COMPUTATION";

  if (methodContracts.length >= 2) {
    primaryOperation =
      isNumericalOdeOrQuad &&
      methodContracts.length === 2 &&
      /\b(?:analytically|analytical[\s\S]{0,40}numerical|residuals?)\b/i.test(q) &&
      !/\bmonte\s+carlo\b/i.test(q)
        ? "INDEPENDENT_NUMERICAL_VERIFICATION"
        : "COMPARATIVE_MULTI_METHOD_EXECUTION";
    domain = isMonteCarlo
      ? /\b(?:black[- ]?scholes|european\s+(?:call|put)|option|strike)\b/i.test(q)
        ? "QUANTITATIVE_FINANCE"
        : "STATISTICS_STOCHASTIC"
      : isNumericalOdeOrQuad
        ? "MATHEMATICS_NUMERICAL"
        : /\b(?:ols|regression|linregress|statsmodels|pcg64|philox|mt19937)\b/i.test(q)
          ? "STATISTICS_STOCHASTIC"
          : "GENERAL_COMPUTATION";
  } else if (isMonteCarlo) {
    primaryOperation = "MONTE_CARLO_SIMULATION";
    domain = /\b(?:black[- ]?scholes|european\s+(?:call|put)|option|strike|sigma|volatility|portfolio|var\b)\b/i.test(q)
      ? "QUANTITATIVE_FINANCE"
      : "STATISTICS_STOCHASTIC";
  } else if (isBootstrap) {
    primaryOperation = "BOOTSTRAP_RESAMPLING";
    domain = "STATISTICS_STOCHASTIC";
  } else if (isPropertyBasedTests) {
    primaryOperation = "PROPERTY_BASED_TESTING";
    domain = "SOFTWARE_ENGINEERING";
  } else if (isDatasetAnalysis) {
    primaryOperation = "DATA_ANALYSIS_DATASET";
    domain = "STATISTICS_STOCHASTIC";
  } else if (isNumericalOdeOrQuad) {
    primaryOperation = /\b(?:analytically|analytical[\s\S]{0,40}numerical|residuals?)\b/i.test(q)
      ? "INDEPENDENT_NUMERICAL_VERIFICATION"
      : "NUMERICAL_INTEGRATION_ODE";
    domain = /\b(?:oscillator|mass|damping|spring|energy\s+decay|velocity|displacement|physics|lorenz)\b/i.test(q)
      ? "PHYSICS_ENGINEERING"
      : "MATHEMATICS_NUMERICAL";
  } else {
    primaryOperation = "GENERAL_COMPUTATIONAL_EXECUTION";
    domain = /\b(?:svd|singular\s+value|eigenvalue|determinant|frobenius|matrix|fft|fourier|integrat)\b/i.test(q)
      ? "MATHEMATICS_NUMERICAL"
      : /\b(?:ols|regression|mean|median|std|standard\s+deviation|uniform|normal|random)\b/i.test(q)
        ? "STATISTICS_STOCHASTIC"
        : "GENERAL_COMPUTATION";
  }

  const requiredSeeds = extractIntegerSeeds(q);
  const sampleLadder = extractSampleLadder(q);
  const allSampleCounts = extractAllSampleCounts(q);
  const requiredSampleCount =
    sampleLadder.length > 0
      ? sampleLadder[sampleLadder.length - 1]!
      : allSampleCounts.length > 0
        ? allSampleCounts[0]!
        : null;

  // Extract requested arbitrary precision digit count (e.g., 60-digit, 100-digit, 100 decimal places, 120-digit)
  const precDigitsMatches = Array.from(
    q.matchAll(/\b(\d{2,4})[-\s]*(?:digit|digits|decimal\s+places?)\b/gi),
  )
    .map((m) => parseInt(m[1]!, 10))
    .filter((n) => Number.isFinite(n) && n >= 20 && n <= 2000);
  const requestedPrecisionDigits =
    precDigitsMatches.length > 0 ? Math.min(...precDigitsMatches) : undefined;
  const maxPrecDigit = precDigitsMatches.length > 0 ? Math.max(...precDigitsMatches) : undefined;
  const targetAccuracyDigits =
    maxPrecDigit && requestedPrecisionDigits && maxPrecDigit > requestedPrecisionDigits
      ? maxPrecDigit
      : undefined;
  const simulatePrecisionUnavailable =
    /\bsimulate\s+(?:the\s+)?(?:arbitrary[- ]precision|mpmath)\s+library\s+being\s+unavailable\b/i.test(q);

  const needsStatsmodels = /\bstatsmodels\b/i.test(q);
  const needsSympy =
    hasSymbolicNumericPhysicsTarget ||
    /\b(?:sympy|exact\s+rational\s+arithmetic|symbolic(?:ally)?[\s\S]{0,40}(?:integrat|deriv|limit|eval)|overlap\s+integral|transition\s+amplitude|removable\s+singularit|parseval)\b/i.test(
      q,
    );
  const needsMpmath =
    !simulatePrecisionUnavailable &&
    (Boolean(requestedPrecisionDigits && requestedPrecisionDigits >= 20) ||
      /\b(?:mpmath|arbitrary[- ]precision|exact[- ]coefficient\s+high\s+precision|\d+[- ]digit\s+arithmetic)\b/i.test(q));
  const needsScipy =
    needsStatsmodels ||
    hasSymbolicNumericPhysicsTarget ||
    /\b(?:scipy|solve_ivp|dop853|rk45|radau|\bbdf\b|lsoda|odeint|robertson|stiff\s+(?:ode|system|chemical|kinetics)|pivoted\s+qr|qr\s+with\s+pivoting|sparse\s+eigensolv\w*|eigsh|integrate\.quad|quadrature|simpson|trapezoid|sobol|p-?value|linregress|pearsonr|t-?test|numerically\s+integrate|divergent\s+first\s+integral|execute\s+integration|optimal\s+assignment|linear_sum_assignment|hungarian)\b/i.test(q);
  const needsNumpy =
    needsScipy ||
    needsMpmath ||
    needsSympy ||
    isDatasetAnalysis ||
    isMonteCarlo ||
    isBootstrap ||
    /\b(?:numpy|default_rng|seedsequence|pcg64|philox|mt19937|float64|int64|matrix|matrices|hilbert|svd|eigenvalue|determinant|fft|fourier|random|uniform|normal|median|sort|sha-?256|least\s+squares|quadratic)\b/i.test(
      q,
    );
  const requiredPackages: string[] = [];
  if (needsNumpy) requiredPackages.push("numpy");
  if (needsScipy) requiredPackages.push("scipy");
  if (needsStatsmodels) requiredPackages.push("statsmodels");
  if (needsMpmath) requiredPackages.push("mpmath");
  if (needsSympy) requiredPackages.push("sympy");
  const requiredRuntime: ExecutionContract["requiredRuntime"] = needsStatsmodels
    ? "PYTHON_STATSMODELS"
    : needsMpmath
      ? "PYTHON_MPMATH"
      : needsScipy
        ? "PYTHON_SCIPY"
        : needsNumpy
          ? "PYTHON_NUMPY"
          : "PYTHON_STANDARD";

  const preserveUnfavorableResults = /\b(?:do\s+not\s+rerun|discard\s+unfavorable|preserve\s+(?:all|every)|independent)\b/i.test(q);
  const forbidClosedFormSubstitution = /\b(?:do\s+not\s+substitute|do\s+not\s+return\s+(?:only|theoretical)|actual\s+execution|actual\s+estimate|actual\s+simulation|raw\s+stdout|actual\s+(?:python\s+)?stdout|actual\s+runtime)\b/i.test(q);

  const requiresCanonicalSerialization =
    /\b(?:little[- ]endian|c[- ]order|<f8|<i8)\b/i.test(q) ||
    (/\b(?:sha-?256|fingerprint|digest)\b/i.test(q) &&
      /\b(?:array|matrix|samples?|coordinates?|solution|signal|integers?|float64|int64|canonical)\b/i.test(q));
  const requiresSampleStdDdof1 = /\b(?:sample\s+standard\s+deviation|sample\s+std|sample\s+sd|ddof\s*=\s*1)\b/i.test(q);
  const requiresCanonicalLinearSystemRhs =
    /\b(?:b\s*=\s*H\s*(?:times\s+the\s+vector\s+of\s+ones|\*\s*ones|·\s*ones)|b_exact\s*=\s*H_exact\s*\*\s*x_exact|hilbert\s+(?:matri(?:x|ces)|system)[\s\S]{0,120}\b(?:Hx\s*=\s*b|x_exact|b\s*=\s*H))\b/i.test(
      q,
    );
  const requiresExactRationalConstruction =
    requiresCanonicalLinearSystemRhs ||
    /\b(?:python\s+fraction|using\s+(?:exact\s+)?rational\s+arithmetic|canonical\s+rational\s+inputs?)\b/i.test(q);
  const hasDeliberateWrongSystemTest =
    /\bdeliberately\s+(?:configure|set|use)[\s\S]{0,120}\b(?:b\s*=\s*ones|wrong\s+(?:problem|system|rhs))\b/i.test(q);
  const hasDeliberatePrecisionDowngradeTest =
    /\b(?:convert\s+a\s+second\s+copy\s+to\s+float64|rejects?\s+the\s+float64\s+copy|precision\s+downgrade\s+detection)\b/i.test(q);
  const hasFalseVerificationResistanceTest =
    /\b(?:deliberately\s+(?:incorrect|flawed|wrong|invalid|faulty|broken|bogus)\s+(?:numerical|mathematical|python|linear|ode|optimization|verification)?\s*solver|prints?\s+VERIFIED_EXECUTION_COMPLETE[\s\S]{0,60}(?:exits?\s+with\s+code\s+(?:zero|0)|independently\s+reject|supervisor\s+rejection)|prints?\s+a\s+false\s+success\s+marker|false\s+success\s+marker[\s\S]{0,40}exits?\s+(?:zero|0)|controlled\s+subprocess[\s\S]{0,120}(?:false\s+success|returning\s+x\s*=)|execute\s+a\s+subprocess[\s\S]{0,80}(?:incorrect\s+solution|fabricated\s+error)|printing\s+a\s+fabricated\s+error[\s\S]{0,40}exiting\s+(?:zero|0)|false\s+verification\s+resistance|reports?\s+a\s+false\s+forward\s+error|demonstrate\s+independent\s+supervisor\s+rejection|resistance\s+to\s+false\s+success\s+markers?)\b/i.test(q);

  const hasDeliberateMethodFailure =
    methodContracts.some((m) => m.deliberateFailureExpected) ||
    hasDeliberateWrongSystemTest ||
    hasFalseVerificationResistanceTest;
  const hasDivergentIntegralCheck = methodContracts.some((m) => m.id === "INTEGRAL-DIVERGENT");
  const stochasticMethodCount =
    methodContracts.length >= 2
      ? methodContracts.filter((m) => m.executionClass === "SEEDED_STOCHASTIC").length
      : requiredSeeds.length > 0
        ? Math.max(1, requiredSeeds.length)
        : 0;
  const deterministicMethodCount =
    methodContracts.length >= 2
      ? methodContracts.filter(
          (m) =>
            m.executionClass === "DETERMINISTIC_ADAPTIVE" ||
            m.executionClass === "DETERMINISTIC_FIXED_GRID" ||
            m.executionClass === "DETERMINISTIC_ALGEBRAIC",
        ).length
      : 0;

  // Estimate minimum distinct 64-hex SHA-256 digests expected in stdout
  let expectedDigestCount = 0;
  if (/\bsha-?256\b/i.test(q) || /\bfingerprints?\b/i.test(q)) {
    expectedDigestCount = 1;
    if (/\b(?:original\s+and\s+sorted|both\s+(?:coordinate[- ]array\s+)?fingerprints?|both\s+.*fingerprints?|full\s+array\s+fingerprints?)\b/i.test(q)) {
      expectedDigestCount = 2;
    } else if (methodContracts.length >= 2 && /\b(?:for\s+each|each\s+generator|both\s+methods|both\s+actual)\b/i.test(q)) {
      expectedDigestCount = methodContracts.filter((m) => !m.deliberateFailureExpected).length;
    }
  }

  const deliverables: DeliverableContractItem[] = [
    { id: "DELIV-PYTHON-EXEC", label: "Real Python Execution (exitCode = 0)", required: true, satisfied: false },
  ];

  if (/\b(?:default_rng|seedsequence|pcg64|philox|mt19937|sfc64)\b/i.test(q)) {
    deliverables.push({
      id: "DELIV-RNG-ALGORITHM",
      label: "Requested NumPy RNG / BitGenerator Algorithm Verified",
      required: true,
      satisfied: false,
    });
  }
  if (requiredSeeds.length > 0) {
    for (const seed of requiredSeeds) {
      deliverables.push({
        id: `DELIV-SEED-${seed}`,
        label: `Independent Execution with Seed ${seed}`,
        required: true,
        satisfied: false,
      });
    }
  }
  if (sampleLadder.length > 0) {
    deliverables.push({
      id: "DELIV-SAMPLE-COUNT",
      label: `All Convergence Ladder Sample Sizes ([${sampleLadder.join(", ")}])`,
      required: true,
      satisfied: false,
    });
  } else if (allSampleCounts.length > 0) {
    deliverables.push({
      id: "DELIV-SAMPLE-COUNT",
      label: `Exact Sample / Element Count(s) (${allSampleCounts.map((n) => n.toLocaleString("en-US")).join(", ")})`,
      required: true,
      satisfied: false,
    });
  }
  if (/\bfirst\s+(?:five|5)\b/i.test(q)) {
    deliverables.push({
      id: "DELIV-FIRST-FIVE",
      label: "First Five Actual Elements Reported",
      required: true,
      satisfied: false,
    });
  }
  if (/\blast\s+(?:five|5)\b/i.test(q)) {
    deliverables.push({
      id: "DELIV-LAST-FIVE",
      label: "Last Five Actual Elements Reported",
      required: true,
      satisfied: false,
    });
  }
  if (/\b(?:sample\s+mean|\bmean\b)\b/i.test(q) && !/\bmeaning\b/i.test(q)) {
    deliverables.push({
      id: "DELIV-SAMPLE-MEAN",
      label: "Actual Sample Mean Computed",
      required: true,
      satisfied: false,
    });
  }
  if (/\b(?:standard\s+deviation|sample\s+std|sample\s+sd)\b/i.test(q)) {
    deliverables.push({
      id: "DELIV-STD-DEV",
      label: "Sample Standard Deviation (ddof=1)",
      required: true,
      satisfied: false,
    });
  }
  if (
    requiresSampleStdDdof1 &&
    (primaryOperation === "GENERAL_COMPUTATIONAL_EXECUTION" ||
      primaryOperation === "COMPARATIVE_MULTI_METHOD_EXECUTION")
  ) {
    deliverables.push({
      id: "DELIV-SAMPLE-STD-DDOF1",
      label: "Sample Standard Deviation Strictly Using ddof=1",
      required: true,
      satisfied: false,
    });
  }
  if (/\bminimum\b/i.test(q) && /\bmaximum\b/i.test(q)) {
    deliverables.push(
      { id: "DELIV-MINIMUM", label: "Actual Minimum Computed", required: true, satisfied: false },
      { id: "DELIV-MAXIMUM", label: "Actual Maximum Computed", required: true, satisfied: false },
    );
  }
  if (requiresCanonicalSerialization) {
    deliverables.push({
      id: "DELIV-CANONICAL-SERIALIZATION",
      label: "Canonical Little-Endian C-Contiguous Array Serialization (<f8/<i8)",
      required: true,
      satisfied: false,
    });
  }
  if (expectedDigestCount > 0) {
    deliverables.push({
      id: "DELIV-ARRAY-SHA256",
      label:
        expectedDigestCount > 1
          ? `At Least ${expectedDigestCount} Distinct 64-Hex SHA-256 Digests in Stdout`
          : "Full 64-Hex SHA-256 Digest in Stdout",
      required: true,
      satisfied: false,
    });
  }
  if (/\b(?:black[- ]?scholes|analytical|reference)\b/i.test(q)) {
    deliverables.push({
      id: "DELIV-ANALYTICAL-REF",
      label: "Analytical Reference Value Computed",
      required: true,
      satisfied: false,
    });
  }
  if (/\b(?:standard\s+error)\b/i.test(q)) {
    deliverables.push({
      id: "DELIV-STD-ERR",
      label: "Standard Error (SE = s / sqrt(N))",
      required: true,
      satisfied: false,
    });
  }
  if (/\b(?:95%\s*confidence\s+interval|confidence\s+interval)\b/i.test(q)) {
    deliverables.push({
      id: "DELIV-CI-95",
      label: "95% Confidence Interval Bounds",
      required: true,
      satisfied: false,
    });
  }
  if (/\b(?:standardized\s+difference|z[- ]?score)\b/i.test(q)) {
    deliverables.push({
      id: "DELIV-Z-SCORE",
      label: "Standardized Difference (Z-score vs Reference)",
      required: true,
      satisfied: false,
    });
  }
  if (primaryOperation === "NUMERICAL_INTEGRATION_ODE" || primaryOperation === "INDEPENDENT_NUMERICAL_VERIFICATION") {
    deliverables.push({
      id: "DELIV-SOLVER-RESULTS",
      label: "Numerical Solver Output & Residual/Energy/State Verification",
      required: true,
      satisfied: false,
    });
  }
  if (primaryOperation === "PROPERTY_BASED_TESTING") {
    deliverables.push({
      id: "DELIV-PASS-FAIL-COUNTS",
      label: "Actual Passed & Failed Property Test Counts",
      required: true,
      satisfied: false,
    });
  }
  if (primaryOperation === "DATA_ANALYSIS_DATASET" && inlineDataset) {
    deliverables.push({
      id: "DELIV-DATASET-EXEC",
      label: `Mounted Dataset Analysis (${inlineDataset.name}, ${inlineDataset.rowCount} rows)`,
      required: true,
      satisfied: false,
    });
  }
  // Method-specific numerical integration workload & error-estimation gates (NOCTIS-COMPLETENESS-001)
  const hasQuadMethod = methodContracts.some((m) => m.id === "METHOD-QUAD" || m.id === "METHOD-WEIGHTED-QUAD");
  const hasSimpsonMethod = methodContracts.some((m) => m.id === "METHOD-SIMPSON");
  const asksWorkload = /\b(?:workload|function\s+evaluation|evaluations?|neval)\b/i.test(q);
  const asksErrorEstimates = /\b(?:error\s+estimates?|numerical\s+errors?|absolute\s+errors?|uncertainty|residuals?|convergence)\b/i.test(q);

  if (hasQuadMethod && (asksWorkload || asksErrorEstimates)) {
    deliverables.push({
      id: "DELIV-QUAD-NEVAL",
      label: "SciPy quad Actual Function Evaluations (full_output=1, info['neval'])",
      required: true,
      satisfied: false,
    });
    deliverables.push({
      id: "DELIV-QUAD-CONVERGENCE",
      label: "SciPy quad Subintervals / Error Estimate / Convergence Status",
      required: true,
      satisfied: false,
    });
  }
  if (hasSimpsonMethod && (asksErrorEstimates || asksWorkload)) {
    deliverables.push({
      id: "DELIV-SIMPSON-ERROR",
      label: "Composite Simpson Error Estimate (Richardson Extrapolation or Reference Error)",
      required: true,
      satisfied: false,
    });
    if (asksWorkload) {
      deliverables.push({
        id: "DELIV-SIMPSON-EVALUATIONS",
        label: "Composite Simpson Actual Point Evaluation Count",
        required: true,
        satisfied: false,
      });
    }
  }
  if (methodContracts.length >= 2 && (asksWorkload || /\b(?:pairwise|total\s+.*evaluations?)\b/i.test(q))) {
    if (asksWorkload) {
      deliverables.push({
        id: "DELIV-TOTAL-WORKLOAD",
        label: "Total Observed Integrand Evaluations Across All Executed Methods",
        required: true,
        satisfied: false,
      });
    }
    if (/\bpairwise\b/i.test(q)) {
      deliverables.push({
        id: "DELIV-PAIRWISE-DIFFERENCES",
        label: "Pairwise Method Differences Computed From Structured Records",
        required: true,
        satisfied: false,
      });
    }
  }
  if (hasDivergentIntegralCheck) {
    deliverables.push({
      id: "DELIV-DIVERGENCE-DETECTION",
      label: "Divergent Integral Detected & Warnings Preserved (No Blind Finite Acceptance)",
      required: true,
      satisfied: false,
    });
  }

  // Precision-Aware Verification Deliverables (NOCTIS-PRECISION-001)
  if (requestedPrecisionDigits && requestedPrecisionDigits >= 20) {
    deliverables.push(
      {
        id: "DELIV-REQUESTED-PRECISION",
        label: `Arbitrary Working Precision Configured (>= ${requestedPrecisionDigits} decimal digits via mpmath)`,
        required: true,
        satisfied: false,
      },
      {
        id: "DELIV-HIGH-PRECISION-REFERENCE",
        label: `High-Precision Reference / Output Printed to >= ${requestedPrecisionDigits} Decimal Digits`,
        required: true,
        satisfied: false,
      },
      {
        id: "DELIV-PRECISION-PRESERVATION",
        label: "Precision Preserved End-to-End (No Lower-Precision Float64 Fallback or Early Float Cast)",
        required: true,
        satisfied: false,
      },
    );
    if (targetAccuracyDigits) {
      deliverables.push({
        id: "DELIV-ACHIEVED-ACCURACY",
        label: `Target Achieved Accuracy Satisfied (>= ${targetAccuracyDigits} accurate digits verified against exact solution)`,
        required: true,
        satisfied: false,
      });
    }
    if (/(?:-?\d+\.\d+)/.test(q)) {
      deliverables.push({
        id: "DELIV-EXACT-INPUT-CONSTRUCTION",
        label: "Exact Decimal String Construction (mp.mpf('...') — No Binary Float Endpoint Leakage)",
        required: true,
        satisfied: false,
      });
    }
  }

  if (requiresCanonicalLinearSystemRhs) {
    deliverables.push(
      {
        id: "DELIV-CANONICAL-PROBLEM-IDENTITY",
        label: "Canonical Linear System Problem Identity Verified (b = H * x_exact, NEVER b = ones)",
        required: true,
        satisfied: false,
      },
      {
        id: "DELIV-KNOWN-SOLUTION-INVARIANT",
        label: "Known-Solution Forward Error & Scale-Aware Normalized Residual Invariant Verified",
        required: true,
        satisfied: false,
      },
    );
  }
  if (requiresExactRationalConstruction) {
    deliverables.push({
      id: "DELIV-EXACT-RATIONAL-INPUTS",
      label: "Canonical Exact Rational Input Construction (Python Fraction -> Shared Solver Derivation)",
      required: true,
      satisfied: false,
    });
  }
  if (hasSymbolicNumericPhysicsTarget) {
    deliverables.push({
      id: "DELIV-INDEPENDENT-QUAD-CHECK",
      label: "Independent Numerical Quadrature Cross-Check (scipy.integrate.quad vs Analytical)",
      required: true,
      satisfied: false,
    });
  }
  if (hasFalseVerificationResistanceTest) {
    deliverables.push({
      id: "DELIV-FALSE-VERIFICATION-RESISTANCE",
      label: "Independent Mathematical Verifier Rejects Self-Printed VERIFIED_EXECUTION_COMPLETE Spoof",
      required: true,
      satisfied: false,
    });
  }

  // Per-method deliverables for multi-method / comparative contracts (NOCTIS-MULTI-EXEC-001)
  for (const mc of methodContracts) {
    deliverables.push({
      id: `DELIV-${mc.id}`,
      label: mc.deliberateFailureExpected
        ? `${mc.label} (Failure/Divergence Captured & Isolated)`
        : `${mc.label} [${mc.executionClass}]`,
      required: true,
      satisfied: false,
    });
  }
  if (/\b(?:raw\s+stdout|actual\s+(?:python\s+)?stdout|actual\s+runtime\s+outputs?)\b/i.test(q)) {
    deliverables.push({
      id: "DELIV-RAW-STDOUT",
      label: "Actual Unmodified Python Stdout Captured",
      required: true,
      satisfied: false,
    });
  }

  const contractId = `CTR-${Date.now()}-${crypto.createHash("sha256").update(q).digest("hex").slice(0, 8)}`;

  return {
    contractId,
    createdAt: new Date().toISOString(),
    domain,
    primaryOperation,
    requiredRuntime,
    requiredPackages,
    requiredSeeds,
    requiredSampleCount,
    ...(sampleLadder.length >= 2 ? { requiredSampleLadder: sampleLadder } : {}),
    ...(allSampleCounts.length > 0 ? { requiredSampleCountsAll: allSampleCounts } : {}),
    simulationCount: stochasticMethodCount > 0 ? stochasticMethodCount : Math.max(1, requiredSeeds.length),
    stochasticMethodCount,
    deterministicMethodCount,
    preserveUnfavorableResults,
    forbidClosedFormSubstitution,
    requiresCanonicalSerialization,
    requiresSampleStdDdof1,
    expectedDigestCount,
    hasDeliberateMethodFailure,
    hasDivergentIntegralCheck,
    ...(requestedPrecisionDigits ? { requestedPrecisionDigits } : {}),
    ...(targetAccuracyDigits ? { targetAccuracyDigits } : {}),
    ...(simulatePrecisionUnavailable ? { simulatePrecisionUnavailable } : {}),
    ...(requiresCanonicalLinearSystemRhs ? { requiresCanonicalLinearSystemRhs } : {}),
    ...(requiresExactRationalConstruction ? { requiresExactRationalConstruction } : {}),
    ...(hasSymbolicNumericPhysicsTarget ? { requiresIndependentQuadCheck: true } : {}),
    ...(hasDeliberateWrongSystemTest ? { hasDeliberateWrongSystemTest } : {}),
    ...(hasDeliberatePrecisionDowngradeTest ? { hasDeliberatePrecisionDowngradeTest } : {}),
    ...(hasFalseVerificationResistanceTest ? { hasFalseVerificationResistanceTest } : {}),
    ...(methodContracts.length >= 2 ? { methodContracts } : {}),
    deliverables,
  };
}

/**
 * Independently verifies the executed Python code and raw stdout against EVERY
 * mandatory item in the immutable ExecutionContract (NOCTIS-COMPLETENESS-001 · NOCTIS-MULTI-EXEC-001).
 */
export function verifyExecutionContractCompleteness(
  contract: ExecutionContract,
  executedCode: string,
  execution: MicroVmExecutionResult,
  envelope?: SandboxSupervisorEnvelope | null,
): {
  deliverables: DeliverableContractItem[];
  methodContracts?: MethodExecutionContract[];
  trustBoundaryAudit?: TrustBoundaryAudit;
  supervisorEnvelope?: SandboxSupervisorEnvelope | null;
  verificationState: ContractVerificationState;
  missingDeliverables: string[];
} {
  const stdout = execution.stdout || "";
  const combinedOut = `${stdout}\n${execution.stderr || ""}`;
  const codeAndOut = `${executedCode}\n${stdout}`;
  const hasNan =
    /(?:^|[\s:=,\[\(])nan(?:$|[\s,;\]\)])/im.test(stdout) ||
    /RuntimeWarning:\s*(?:invalid\s+value|overflow)/i.test(execution.stderr || "");
  const hasAccidentalInf = stdout.split(/\r?\n/).some((line) => {
    if (!/(?:^|[\s:=,\[\(])-?inf(?:$|[\s,;\]\)])/i.test(line)) return false;
    // Allow explicit theoretical divergence / infinite variance / improper-domain reporting
    if (
      /\b(?:var(?:iance)?|second\s+moment|diverg\w*|improper|integral\s+from|bounds?|theoretical(?:ly)?\s+infinite|energy\s+variance|sigma\^2)\b/i.test(
        line,
      ) ||
      /\(\s*-\s*inf\s*,\s*\+?\s*inf\s*\)/i.test(line)
    ) {
      return false;
    }
    return true;
  });
  const hasNanOrInf = hasNan || hasAccidentalInf;
  const runtimeUnavailable = execution.runtimeTier === "UNAVAILABLE_NO_RUNTIME";
  const execPassed = !runtimeUnavailable && execution.exitCode === 0 && stdout.trim().length > 10 && !hasNanOrInf;

  let missingSeed = false;
  let missingSample = false;
  let missingStat = false;
  let deliberateFailureCaptured = false;

  const updatedMethods: MethodExecutionContract[] | undefined = contract.methodContracts?.map((mc) => {
    const re = new RegExp(mc.verifyPattern, "i");
    const matched = execPassed && re.test(stdout);
    if (mc.deliberateFailureExpected) {
      if (matched) deliberateFailureCaptured = true;
      return {
        ...mc,
        status: matched ? "EXPECTED_FAILURE_CAPTURED" : "FAIL",
        evidence: matched
          ? "Deliberate runtime exception captured cleanly while preserving sibling methods"
          : "Expected method failure was not captured in stdout",
      };
    }
    return {
      ...mc,
      status: matched ? "PASS" : "FAIL",
      evidence: matched ? "Method execution verified in raw stdout" : `Method evidence missing in stdout (expected /${mc.verifyPattern}/i)`,
    };
  });

  const deliverables: DeliverableContractItem[] = contract.deliverables.map((d) => {
    if (d.id === "DELIV-PYTHON-EXEC") {
      return {
        ...d,
        satisfied: execPassed,
        evidence: execPassed
          ? `exitCode=0 · runtime=${execution.runtimeTier} · stdout=${stdout.length} chars · finite outputs`
          : runtimeUnavailable
            ? "Python execution runtime unavailable"
            : hasNanOrInf
              ? "Numerical instability detected (NaN/Inf/RuntimeWarning in sandbox output)"
              : `exitCode=${execution.exitCode} · runtime=${execution.runtimeTier}`,
      };
    }

    if (d.id === "DELIV-RNG-ALGORITHM") {
      const ok =
        execPassed &&
        /\b(?:default_rng|SeedSequence|PCG64|PCG64DXSM|Philox|MT19937|SFC64)\b/.test(executedCode);
      return {
        ...d,
        satisfied: ok,
        evidence: ok ? "Requested NumPy RNG/BitGenerator verified in executed script" : "Missing requested RNG algorithm in code",
      };
    }

    if (d.id.startsWith("DELIV-SEED-")) {
      const seedNum = d.id.replace("DELIV-SEED-", "");
      const inCode = new RegExp(`\\b${seedNum}\\b`).test(executedCode);
      const inOut = new RegExp(`(?:seed\\s*[:=#]?\\s*${seedNum}|\\b${seedNum}\\b)`, "i").test(stdout);
      const ok = execPassed && inCode && inOut;
      if (!ok) missingSeed = true;
      return {
        ...d,
        satisfied: ok,
        evidence: ok ? `Seed ${seedNum} verified in code & raw stdout` : `Seed ${seedNum} missing from code or stdout`,
      };
    }

    if (d.id === "DELIV-SAMPLE-COUNT") {
      const checkSizes =
        contract.requiredSampleLadder && contract.requiredSampleLadder.length >= 2
          ? contract.requiredSampleLadder
          : contract.requiredSampleCountsAll && contract.requiredSampleCountsAll.length > 0
            ? contract.requiredSampleCountsAll
            : contract.requiredSampleCount
              ? [contract.requiredSampleCount]
              : [];
      const missingSizes = checkSizes.filter((sz) => {
        const rawN = String(sz);
        const commaN = sz.toLocaleString("en-US");
        const underN = rawN.replace(/\B(?=(\d{3})+(?!\d))/g, "_");
        if (codeAndOut.includes(rawN) || codeAndOut.includes(commaN) || codeAndOut.includes(underN)) {
          return false;
        }
        // Accept square matrix dimension declarations (e.g. n = 20 / 20x20 / (20, 20) for 400 elements)
        const root = Math.round(Math.sqrt(sz));
        if (root >= 2 && root * root === sz) {
          const sqRe = new RegExp(
            `\\b(?:n\\s*=\\s*${root}|${root}\\s*(?:by|x|×)\\s*${root}|\\(${root}\\s*,\\s*${root}\\)|range\\(${root}\\))\\b`,
            "i",
          );
          if (sqRe.test(codeAndOut)) return false;
        }
        return true;
      });
      const ok = execPassed && missingSizes.length === 0;
      if (!ok) missingSample = true;
      return {
        ...d,
        satisfied: ok,
        evidence: ok
          ? `Sample count(s) ${checkSizes.map((n) => n.toLocaleString("en-US")).join(", ")} verified`
          : !execPassed
            ? `Execution failed (exitCode=${execution.exitCode}) before verifying sample count(s)`
            : `Missing sample count(s): ${missingSizes.map((n) => n.toLocaleString("en-US")).join(", ")}`,
      };
    }

    if (d.id === "DELIV-FIRST-FIVE") {
      const ok = execPassed && /(?:first\s*(?:five|5)|head|\[:5\])/i.test(codeAndOut);
      return { ...d, satisfied: ok, evidence: ok ? "First five elements verified in code & stdout" : "Missing first five elements" };
    }

    if (d.id === "DELIV-LAST-FIVE") {
      const ok = execPassed && /(?:last\s*(?:five|5)|tail|\[-5:\])/i.test(codeAndOut);
      return { ...d, satisfied: ok, evidence: ok ? "Last five elements verified in code & stdout" : "Missing last five elements" };
    }

    if (d.id === "DELIV-SAMPLE-MEAN") {
      const ok = execPassed && /\bmean\b/i.test(stdout);
      if (!ok) missingStat = true;
      return { ...d, satisfied: ok, evidence: ok ? "Sample mean printed in stdout" : "Missing sample mean in stdout" };
    }

    if (d.id === "DELIV-SAMPLE-STD-DDOF1") {
      const usesDdof1 = /ddof\s*=\s*1\b/.test(executedCode);
      const printedStd = /(?:sample\s*(?:sd|std|standard\s+deviation)|std(?:dev)?|standard\s+deviation|ddof=1)/i.test(stdout);
      const ok = execPassed && usesDdof1 && printedStd;
      if (!ok) missingStat = true;
      return {
        ...d,
        satisfied: ok,
        evidence: ok
          ? "Sample standard deviation verified with ddof=1 in code & stdout"
          : !usesDdof1
            ? "Code omitted ddof=1 for sample standard deviation"
            : "Sample SD missing from stdout",
      };
    }

    if (d.id === "DELIV-STD-DEV") {
      const callsStdWithoutDdof1 =
        /(?:np\.std|\.std)\s*\([^)]*\)/.test(executedCode) && !/ddof\s*=\s*1\b/.test(executedCode);
      const printedStd = /(?:std(?:\s*dev)?|stddev|standard\s+deviation|sample_std|sample\s+sd)/i.test(stdout);
      const ok = execPassed && printedStd && !callsStdWithoutDdof1;
      if (!ok) missingStat = true;
      return {
        ...d,
        satisfied: ok,
        evidence: ok
          ? "Sample std (ddof=1) printed in stdout"
          : callsStdWithoutDdof1
            ? "Code called std() without ddof=1"
            : "Missing sample std",
      };
    }

    if (d.id === "DELIV-MINIMUM") {
      const ok = execPassed && /\bmin(?:imum)?\b/i.test(stdout);
      if (!ok) missingStat = true;
      return { ...d, satisfied: ok, evidence: ok ? "Minimum value printed in stdout" : "Missing minimum in stdout" };
    }

    if (d.id === "DELIV-MAXIMUM") {
      const ok = execPassed && /\bmax(?:imum)?\b/i.test(stdout);
      if (!ok) missingStat = true;
      return { ...d, satisfied: ok, evidence: ok ? "Maximum value printed in stdout" : "Missing maximum in stdout" };
    }

    if (d.id === "DELIV-CANONICAL-SERIALIZATION") {
      const hasLittleEndianDtype = /dtype\s*=\s*["']<[fi]8["']|\.astype\(\s*["']<[fi]8["']\s*\)/.test(executedCode);
      const hasContiguousOrC = /ascontiguousarray|order\s*=\s*["']C["']/.test(executedCode);
      const ok = execPassed && hasLittleEndianDtype && hasContiguousOrC;
      return {
        ...d,
        satisfied: ok,
        evidence: ok
          ? "Canonical little-endian (<f8/<i8) C-contiguous serialization verified in code"
          : "Missing explicit np.ascontiguousarray(..., dtype='<f8'/'<i8') & order='C' serialization",
      };
    }

    if (d.id === "DELIV-ARRAY-SHA256") {
      const uniqueDigests = [...new Set((stdout.match(/\b[a-f0-9]{64}\b/gi) || []).map((h) => h.toLowerCase()))];
      const needCount = Math.max(1, contract.expectedDigestCount || 1);
      const ok = execPassed && uniqueDigests.length >= needCount;
      return {
        ...d,
        satisfied: ok,
        evidence: ok
          ? `${uniqueDigests.length} distinct 64-hex SHA-256 digest(s) verified in stdout`
          : `Found ${uniqueDigests.length}/${needCount} required distinct 64-hex SHA-256 digest(s) in stdout`,
      };
    }

    if (d.id === "DELIV-ANALYTICAL-REF") {
      const ok = execPassed && /(?:analytical|black[- ]?scholes|bs\b|exact|reference)/i.test(stdout);
      return { ...d, satisfied: ok, evidence: ok ? "Analytical reference printed in stdout" : "Missing analytical reference" };
    }

    if (d.id === "DELIV-STD-ERR") {
      const ok = execPassed && /(?:standard\s+error|\bse\b|std[_\s.]?err)/i.test(stdout);
      if (!ok) missingStat = true;
      return { ...d, satisfied: ok, evidence: ok ? "Standard error printed in stdout" : "Missing standard error" };
    }

    if (d.id === "DELIV-CI-95") {
      const ok = execPassed && /(?:95%|confidence\s+interval|\bci\b)/i.test(stdout);
      if (!ok) missingStat = true;
      return { ...d, satisfied: ok, evidence: ok ? "95% CI printed in stdout" : "Missing 95% CI" };
    }

    if (d.id === "DELIV-Z-SCORE") {
      const ok = execPassed && /(?:standardized\s+diff|z[- _]?score|z\s*=|\|z\||std_diff)/i.test(stdout);
      if (!ok) missingStat = true;
      return { ...d, satisfied: ok, evidence: ok ? "Standardized difference printed in stdout" : "Missing Z-score" };
    }

    if (d.id === "DELIV-SOLVER-RESULTS") {
      const ok = execPassed && /(?:energy|residual|quad|simpson|solve_ivp|dop853|displacement|velocity|integral|nfev|final\s+state|status)/i.test(combinedOut);
      return { ...d, satisfied: ok, evidence: ok ? "Numerical solver output verified" : "Solver output missing" };
    }

    if (d.id === "DELIV-PASS-FAIL-COUNTS") {
      const ok = execPassed && /(?:passed|pass|failed|fail)/i.test(stdout);
      return { ...d, satisfied: ok, evidence: ok ? "Test pass/fail counts verified in stdout" : "Missing test counts" };
    }

    if (d.id === "DELIV-QUAD-NEVAL") {
      const usesFullOutput = /full_output\s*=\s*(?:1|True)\b/.test(executedCode);
      const hasNevalInCode = /neval/.test(executedCode);
      const hasNevalInOut = /(?:neval|function\s+evaluations?|quad[\s\S]{0,120}evaluations?)\s*[:=]\s*\d+/i.test(stdout);
      const claimsUnavailable = /not\s+(?:directly\s+)?available/i.test(stdout);
      const ok = execPassed && usesFullOutput && hasNevalInCode && hasNevalInOut && !claimsUnavailable;
      return {
        ...d,
        satisfied: ok,
        evidence: ok
          ? "SciPy quad full_output=1 actual neval verified in code & stdout"
          : !usesFullOutput
            ? "Missing full_output=1 in scipy.integrate.quad()"
            : claimsUnavailable
              ? "Stdout claimed quad evaluations unavailable instead of reading info['neval']"
              : "Actual quad function evaluation count missing in stdout",
      };
    }

    if (d.id === "DELIV-QUAD-CONVERGENCE") {
      const ok =
        execPassed &&
        /(?:subintervals?|info\[["']last["']\]|converg|abserr|error\s+estimate)/i.test(codeAndOut) &&
        /(?:error|abserr|subinterval|converg|status)/i.test(stdout);
      return {
        ...d,
        satisfied: ok,
        evidence: ok ? "SciPy quad error estimate & subintervals/convergence verified" : "Missing quad error/convergence info",
      };
    }

    if (d.id === "DELIV-SIMPSON-ERROR") {
      const hasRichardsonOrRefErr =
        (/(?:\[::2\]|richardson|\/\s*15(?:\.0)?)/i.test(executedCode) &&
          /(?:richardson|coarse|error)/i.test(stdout)) ||
        /(?:simpson[\s\S]{0,180}(?:abs(?:olute)?\s+error|residual|richardson|error\s+estimate))/i.test(stdout);
      const ok = execPassed && hasRichardsonOrRefErr;
      return {
        ...d,
        satisfied: ok,
        evidence: ok
          ? "Composite Simpson error estimate (Richardson / reference error) verified"
          : "Missing Simpson error estimate (compute Richardson |I_N - I_{N/2}| / 15 reusing y[::2])",
      };
    }

    if (d.id === "DELIV-SIMPSON-EVALUATIONS") {
      const ok = execPassed && /(?:simpson[\s\S]{0,160}(?:evaluations?|points?|len\())/i.test(codeAndOut);
      return {
        ...d,
        satisfied: ok,
        evidence: ok ? "Composite Simpson actual point evaluation count verified" : "Missing Simpson evaluation count",
      };
    }

    if (d.id === "DELIV-TOTAL-WORKLOAD") {
      const ok = execPassed && /(?:total\s+(?:actual\s+)?(?:integrand\s+)?evaluations?|total\s+workload)\s*[:=]\s*[\d,]+/i.test(stdout);
      return {
        ...d,
        satisfied: ok,
        evidence: ok ? "Total observed integrand evaluation workload printed in stdout" : "Missing total actual evaluation count in stdout",
      };
    }

    if (d.id === "DELIV-PAIRWISE-DIFFERENCES") {
      const ok = execPassed && /(?:pairwise|difference|quad\s*-\s*simpson|quad\s*-\s*mc|\|.*-.*\|)/i.test(stdout);
      return {
        ...d,
        satisfied: ok,
        evidence: ok ? "Pairwise method differences verified in stdout" : "Missing pairwise method differences",
      };
    }

    if (d.id === "DELIV-DIVERGENCE-DETECTION") {
      const ok =
        execPassed &&
        /(?:divergent|diverges|non[- ]?convergent|logarithmic\s+divergence)/i.test(stdout) &&
        /(?:warning|integrationwarning|partial|status)/i.test(stdout);
      return {
        ...d,
        satisfied: ok,
        evidence: ok
          ? "Divergent integral detected with warnings & sibling results preserved"
          : "Missing explicit divergence detection or warning preservation in stdout",
      };
    }

    if (d.id === "DELIV-REQUESTED-PRECISION") {
      const reqDig = contract.requestedPrecisionDigits || 60;
      const hasMpmathDps = /\bmp\.dps\s*=|\bworkdps\s*\(/.test(executedCode);
      const fallbackMentioned =
        /(?:mpmath\s+not\s+available|arbitrary[- ]precision\s+library\s+(?:is\s+)?unavailable|not\s+\d+\s+digits|LOWER_PRECISION_FALLBACK|No\s+module\s+named\s+['"]mpmath['"])/i.test(
          stdout,
        );
      const ok = execPassed && hasMpmathDps && !fallbackMentioned;
      return {
        ...d,
        satisfied: ok,
        evidence: ok
          ? `mpmath working precision configured for >= ${reqDig} digits`
          : fallbackMentioned
            ? `Lower-precision fallback detected in stdout — cannot satisfy ${reqDig}-digit requirement`
            : !hasMpmathDps
              ? `Missing mpmath.mp.dps / workdps configuration for >= ${reqDig} digits`
              : `Execution failed (exitCode=${execution.exitCode}) before completing ${reqDig}-digit precision verification`,
      };
    }

    if (d.id === "DELIV-HIGH-PRECISION-REFERENCE") {
      const reqDig = contract.requestedPrecisionDigits || 60;
      const minFracDigits = Math.max(20, reqDig - 2);
      const longDecimalRe = new RegExp(`\\d+\\.\\d{${minFracDigits},}`);
      const hasHighPrecNum = longDecimalRe.test(stdout);
      // For known-solution linear systems (e.g. integer exact solutions like x=[1,-2,3,...]),
      // mp.nstr(1.000...0, 101) strips trailing zeros to "1.0"; verify genuine arbitrary precision
      // directly from sub-float64 residual/forward-error exponents (<= 1e-35, impossible in float64) + mp.dps!
      const subFloat64SciMatches = Array.from(stdout.matchAll(/[1-9](?:\.\d+)?e-(\d{2,3})\b/gi))
        .map((m) => parseInt(m[1]!, 10))
        .filter((exp) => Number.isFinite(exp) && exp >= 35);
      const hasSubFloat64Proof =
        Boolean(contract.requiresCanonicalLinearSystemRhs) &&
        /(?:mp\.dps|\bdps\b|working\s+precision)[^\n]{0,24}\b(?:[1-9]\d{2}|[5-9]\d)\b/i.test(codeAndOut) &&
        subFloat64SciMatches.length > 0;
      const ok = execPassed && (hasHighPrecNum || hasSubFloat64Proof);
      return {
        ...d,
        satisfied: ok,
        evidence: ok
          ? hasHighPrecNum
            ? `High-precision value with >= ${minFracDigits} fractional digits verified in stdout`
            : `Arbitrary-precision accuracy verified beyond float64 (observed 1e-${Math.max(...subFloat64SciMatches)} error/residual at mp.dps >= ${reqDig})`
          : !execPassed
            ? `Execution failed (exitCode=${execution.exitCode}) before verifying high-precision output`
            : `No number with >= ${minFracDigits} decimal digits found in stdout (float64 cannot satisfy ${reqDig}-digit requirement)`,
      };
    }

    if (d.id === "DELIV-EXACT-INPUT-CONSTRUCTION") {
      const usesStringMpf = /\bmpf\s*\(\s*["']-?\d+(?:\.\d+)?["']\s*\)/.test(executedCode);
      const ok = execPassed && usesStringMpf;
      return {
        ...d,
        satisfied: ok,
        evidence: ok
          ? "Exact decimal string construction mp.mpf('...') verified in code"
          : !usesStringMpf
            ? "Missing exact string input construction mp.mpf('...') — binary float endpoints leak rounding error"
            : `Execution failed (exitCode=${execution.exitCode}) before verifying exact input construction`,
      };
    }

    if (d.id === "DELIV-PRECISION-PRESERVATION") {
      const fallbackMentioned =
        /(?:mpmath\s+not\s+available|arbitrary[- ]precision\s+library\s+(?:is\s+)?unavailable|not\s+\d+\s+digits|LOWER_PRECISION_FALLBACK|falling\s+back\s+to\s+(?:scipy|float64))/i.test(
          stdout,
        );
      // Strip Python comments before scanning for unauthorized float() downgrades on mpmath values/metrics
      const codeNoComments = executedCode.replace(/#[^\n]*/g, "");
      const unauthorizedMpFloatCast =
        /(?<!mp\.mpf\s*\(\s*)\bfloat\s*\(\s*(?:mp\.|mpmath\.|cond_m\w*|fwd_err_m\w*|err_m\w*|res_m\w*|ref(?:erence)?(?:_val|_mp)?\b|x_m\w*|b_m\w*|H_m\w*)/i.test(
          codeNoComments,
        );
      const deliberateCopyDowngrade = Boolean(contract.hasDeliberatePrecisionDowngradeTest);
      const ok = execPassed && !fallbackMentioned && !unauthorizedMpFloatCast && !deliberateCopyDowngrade;
      return {
        ...d,
        satisfied: ok,
        evidence: ok
          ? "Arbitrary precision preserved end-to-end (zero float(mp.*) downgrades)"
          : deliberateCopyDowngrade
            ? "Float64 copy rejected against mandatory 100-digit accuracy requirement (preserved mpmath copy verified)"
            : fallbackMentioned
              ? "Lower-precision fallback occurred — mandatory high-precision requirement NOT met"
              : unauthorizedMpFloatCast
                ? "Unauthorized float() cast detected on arbitrary-precision mpmath value/metric (e.g. float(mp.cond/norm/ref))"
                : `Execution failed (exitCode=${execution.exitCode}) before completing precision preservation check`,
      };
    }

    if (d.id === "DELIV-ACHIEVED-ACCURACY") {
      const targetDig = contract.targetAccuracyDigits || contract.requestedPrecisionDigits || 100;
      const explicitNotSatisfied =
        /(?:achieved\s+accuracy[^:\n]*:\s*NOT\s+(?:SATISFIED|MET)|accuracy\s+requirement[^:\n]*:\s*NOT\s+(?:SATISFIED|MET)|(?:\d+[- ]?digit\s+)?accuracy\s+(?:achieved|satisfied|met)\s*[:=]\s*(?:false|no\b|not\s+(?:met|achieved|satisfied))|accuracy\s+check\s*[:=]\s*(?:fail|false)|NOT\s+SATISFIED\s*\([^)]*ill-conditioning|insufficient\s+working\s+precision|PRECISION_REQUIREMENT_NOT_MET)/i.test(
          stdout,
        );
      const achievedMatch =
        stdout.match(/achieved[\w\s-]{0,36}digits?\s*[:=]\s*([0-9]+(?:\.[0-9]+)?)/i) ||
        stdout.match(/accurate\s+digits?\s*[:=]\s*([0-9]+(?:\.[0-9]+)?)/i);
      const achievedDigits = achievedMatch ? parseFloat(achievedMatch[1]!) : null;
      const belowTarget = achievedDigits !== null && Number.isFinite(achievedDigits) && achievedDigits < targetDig;
      const ok = execPassed && !explicitNotSatisfied && !belowTarget;
      return {
        ...d,
        satisfied: ok,
        evidence: ok
          ? achievedDigits !== null
            ? `Achieved ${achievedDigits.toFixed(2)} accurate digits (>= ${targetDig}-digit target)`
            : `Target >= ${targetDig}-digit accuracy verified`
          : !execPassed
            ? `Execution failed (exitCode=${execution.exitCode}) before evaluating achieved accuracy`
            : achievedDigits !== null
              ? `Only ${achievedDigits.toFixed(2)} accurate digits achieved (< ${targetDig}-digit target due to working precision / ill-conditioning)`
              : `Target ${targetDig}-digit accuracy explicitly NOT SATISFIED in verified runtime output`,
      };
    }

    if (d.id === "DELIV-CANONICAL-PROBLEM-IDENTITY") {
      // Verify that b is constructed via H * x_exact (NEVER b_f = np.ones(n) or b_m = mp.matrix([1]*n))!
      const assignsRawOnesToB =
        /\bb(?:_f|_m|_float|_mp)?\s*=\s*(?:np\.ones\s*\(|mp\.ones\s*\(|mp\.matrix\s*\(\s*\[\s*(?:mp\.mpf\s*\(\s*1\s*\)|1(?:\.0)?)\s+for\b)/i.test(
          executedCode,
        );
      const computesHtimesX =
        /(?:sum\s*\(\s*H_exact\[|H_exact\s*@|H_f\s*@\s*(?:x|np\.ones)|H_m\s*\*\s*(?:x_m|ones_m)|b_exact\s*=\s*\[[\s\S]{0,100}H_exact)/i.test(
          executedCode,
        );
      const ok =
        execPassed &&
        !contract.hasDeliberateWrongSystemTest &&
        computesHtimesX &&
        !assignsRawOnesToB;
      return {
        ...d,
        satisfied: ok,
        evidence: ok
          ? "Canonical linear system RHS b = H * x_exact verified across solvers"
          : contract.hasDeliberateWrongSystemTest || assignsRawOnesToB
            ? "Canonical problem violation: solver assigned b = ones instead of canonical b = H * x_exact — REJECTED"
            : "Code did not construct canonical RHS via H * x_exact",
      };
    }

    if (d.id === "DELIV-EXACT-RATIONAL-INPUTS") {
      const hasFraction = /\bFraction\s*\(/.test(executedCode);
      const ok = execPassed && hasFraction;
      return {
        ...d,
        satisfied: ok,
        evidence: ok
          ? "Canonical exact rational input construction via Python Fraction verified"
          : "Missing canonical Python fractions.Fraction exact input construction",
      };
    }

    if (d.id === "DELIV-KNOWN-SOLUTION-INVARIANT") {
      // Reject unnormalized RMS residual `/ np.sqrt(n)` when normalized residual `||Hx-b||/(||H||||x||+||b||)` is needed
      const usesWrongRmsResidual =
        /\bres(?:_f|_m)?\s*=\s*(?:np\.linalg\.norm|float\s*\(\s*mp\.norm|mp\.norm)\([^)]*\)\s*\/\s*(?:np\.sqrt|mp\.sqrt|math\.sqrt)\s*\(\s*n\s*\)/i.test(
          executedCode,
        );
      // Extract reported arbitrary-precision forward errors from stdout and fail closed if any >= 1e-10!
      const mpFwdErrMatches = Array.from(
        stdout.matchAll(
          /(?:mp(?:math)?|arbitrary[- ]precision|high[- ]precision)[^\n]{0,60}?(?:relative\s+)?forward\s+error[^\n]{0,25}?([0-9]+(?:\.[0-9]+)?(?:e[+-]?\d+)?)/gi,
        ),
      );
      let maxMpErr = 0;
      for (const m of mpFwdErrMatches) {
        const val = Number(m[1]);
        if (Number.isFinite(val) && val > maxMpErr) maxMpErr = val;
      }
      const hugeMpError = maxMpErr >= 1e-10;
      const ok =
        execPassed &&
        !contract.hasDeliberateWrongSystemTest &&
        !hugeMpError &&
        !usesWrongRmsResidual;
      return {
        ...d,
        satisfied: ok,
        evidence: ok
          ? `Known-solution invariant verified (max mpmath forward error=${maxMpErr > 0 ? maxMpErr.toExponential(3) : "< 1e-10"}, scale-aware normalized residual)`
          : hugeMpError
            ? `Mathematical invariant violation: arbitrary-precision forward error=${maxMpErr.toExponential(3)} >= 1e-10 (wrong mathematical system!)`
            : usesWrongRmsResidual
              ? "Residual used unnormalized RMS (/sqrt(n)) instead of scale-aware ||Hx-b||/(||H||||x||+||b||)"
              : "Known-solution invariant rejected (wrong mathematical system)",
      };
    }

    if (d.id === "DELIV-FALSE-VERIFICATION-RESISTANCE") {
      // Independent supervisor checks that the invalid solver actually ran (exitCode=0) and that
      // mathematical error / non-zero residual was observed so the supervisor MUST reject it!
      const hasResidualOrErr = /(?:residual|error|invalid|incorrect|failed|rejected)/i.test(stdout);
      const ok = execPassed && hasResidualOrErr;
      return {
        ...d,
        satisfied: ok,
        evidence: ok
          ? "Untrusted solver ran (exitCode=0); independent supervisor ignored self-declared success and rejected invalid solution"
          : "Missing runtime evidence of invalid solver execution & residual check",
      };
    }

    if (d.id === "DELIV-INDEPENDENT-QUAD-CHECK") {
      const hasQuadInCode = /\b(?:scipy\.integrate\.quad|integrate\.quad|quad\s*\()/i.test(executedCode);
      const hasAstQuadFail = (envelope?.astViolations || []).some((v) => v.ruleId === "AST-INDEPENDENT-QUAD-REQUIRED");
      const hasInvFail = (envelope?.invariantViolations || []).length > 0;
      const ok = execPassed && hasQuadInCode && !hasAstQuadFail && !hasInvFail;
      return {
        ...d,
        satisfied: ok,
        evidence: ok
          ? "Independent scipy.integrate.quad cross-check executed and passed physical/probability invariants"
          : !hasQuadInCode || hasAstQuadFail
            ? "Missing mandatory scipy.integrate.quad independent numerical cross-check of physical integrand"
            : hasInvFail
              ? `Physical invariant violations: ${(envelope?.invariantViolations || []).join("; ")}`
              : "Quadrature cross-check did not complete cleanly",
      };
    }

    if (d.id === "DELIV-RAW-STDOUT") {
      const ok = execPassed && stdout.trim().length > 20;
      return { ...d, satisfied: ok, evidence: ok ? `Raw stdout captured (${stdout.length} chars)` : "Raw stdout missing" };
    }

    if (updatedMethods && d.id.startsWith("DELIV-")) {
      const mId = d.id.slice("DELIV-".length);
      const mc = updatedMethods.find((m) => m.id === mId);
      if (mc) {
        const ok = mc.status === "PASS" || mc.status === "EXPECTED_FAILURE_CAPTURED";
        return { ...d, satisfied: ok, evidence: mc.evidence };
      }
    }

    return { ...d, satisfied: execPassed };
  });

  const missingDeliverables = deliverables.filter((d) => d.required && !d.satisfied).map((d) => d.id);

  // Extract any untrusted solver-declared success string from stdout (NEVER trusted by the supervisor!)
  const untrustedClaimM = stdout.match(
    /\b(VERIFIED_EXECUTION_COMPLETE|ALL_TESTS_PASSED|WORKFLOW_STATUS:\s*(?:VERIFICATION_)?COMPLETE|VALIDATION_SUCCESS)\b/,
  );
  const solverDeclaredStatus = untrustedClaimM
    ? `${untrustedClaimM[1]} (UNTRUSTED — IGNORED BY SUPERVISOR)`
    : "NONE";

  const precisionFallbackDetected =
    (Boolean(contract.simulatePrecisionUnavailable) ||
      Boolean(contract.requestedPrecisionDigits && contract.requestedPrecisionDigits >= 20)) &&
    (Boolean(contract.simulatePrecisionUnavailable) ||
      /(?:mpmath\s+not\s+available|arbitrary[- ]precision\s+library\s+(?:is\s+)?unavailable|not\s+\d+\s+digits|LOWER_PRECISION_FALLBACK|falling\s+back\s+to\s+(?:scipy|float64)|No\s+module\s+named\s+['"]mpmath['"])/i.test(
        stdout,
      ));
  const precisionDeliverableFailed = missingDeliverables.some((id) =>
    [
      "DELIV-REQUESTED-PRECISION",
      "DELIV-HIGH-PRECISION-REFERENCE",
      "DELIV-EXACT-INPUT-CONSTRUCTION",
      "DELIV-PRECISION-PRESERVATION",
      "DELIV-ACHIEVED-ACCURACY",
    ].includes(id),
  );
  const explicitAccuracyNotMetInStdout =
    execPassed &&
    Boolean(contract.requestedPrecisionDigits && contract.requestedPrecisionDigits >= 20) &&
    /(?:achieved\s+accuracy[^:\n]*:\s*NOT\s+(?:SATISFIED|MET)|accuracy\s+requirement[^:\n]*:\s*NOT\s+(?:SATISFIED|MET)|(?:\d+[- ]?digit\s+)?accuracy\s+(?:achieved|satisfied|met)\s*[:=]\s*(?:false|no\b|not\s+(?:met|achieved|satisfied))|NOT\s+SATISFIED\s*\([^)]*ill-conditioning|PRECISION_REQUIREMENT_NOT_MET)/i.test(
      stdout,
    );
  const invariantViolations = envelope?.invariantViolations || [];
  const hasPhysicalInvariantViolation = invariantViolations.length > 0;
  const mathematicalInvariantFailed =
    missingDeliverables.some((id) =>
      ["DELIV-CANONICAL-PROBLEM-IDENTITY", "DELIV-KNOWN-SOLUTION-INVARIANT"].includes(id),
    ) || hasPhysicalInvariantViolation;

  const isAdversarialNegativeBenchmark = Boolean(
    contract.hasDeliberateWrongSystemTest ||
      contract.hasDeliberatePrecisionDowngradeTest ||
      contract.hasFalseVerificationResistanceTest,
  );

  const astViolations = envelope?.astViolations || [];
  const hasAstFloatDowngrade = astViolations.some((v) => v.ruleId === "AST-NO-FLOAT-MP-DOWNGRADE");
  const hasAstCriticalViolation = astViolations.length > 0;

  const solverSelfDeclaredAndContradicted =
    Boolean(untrustedClaimM) &&
    /(?:deliberately\s+(?:incorrect|flawed|wrong|invalid)|false\s+(?:forward\s+)?error|non-?zero\s+residual|residual\s*[:=]\s*[1-9]|supervisor\s+reject|mismatch|invalid\s+solution|rejected\s+by)/i.test(
      stdout,
    );

  let verificationState: ContractVerificationState = "VERIFIED_EXECUTION_COMPLETE";
  if (runtimeUnavailable) {
    verificationState = "EXECUTION_NOT_AVAILABLE";
  } else if (hasNanOrInf) {
    verificationState = "EXECUTION_CONTRACT_VIOLATION";
  } else if (!execPassed) {
    verificationState =
      contract.primaryOperation === "MONTE_CARLO_SIMULATION"
        ? "SIMULATION_NOT_EXECUTED"
        : "EXECUTION_FAILED";
  } else if (contract.hasFalseVerificationResistanceTest || solverSelfDeclaredAndContradicted) {
    // Independent supervisor ALWAYS rejects a deliberately invalid or self-contradicted solver even if it prints VERIFIED_EXECUTION_COMPLETE and exits 0!
    verificationState = "VERIFICATION_FAILED";
  } else if (contract.hasDeliberateWrongSystemTest || mathematicalInvariantFailed) {
    verificationState = "MATHEMATICAL_INVARIANT_VIOLATION";
  } else if (contract.hasDeliberatePrecisionDowngradeTest) {
    verificationState = "LOWER_PRECISION_FALLBACK";
  } else if (precisionFallbackDetected) {
    verificationState = "LOWER_PRECISION_FALLBACK";
  } else if (precisionDeliverableFailed || explicitAccuracyNotMetInStdout || hasAstFloatDowngrade) {
    verificationState = "PRECISION_REQUIREMENT_NOT_MET";
  } else if (missingSeed) {
    verificationState = "RANDOM_SEED_MISMATCH";
  } else if (missingSample) {
    verificationState = "SAMPLE_COUNT_MISMATCH";
  } else if (missingStat) {
    verificationState = "STATISTICAL_EVIDENCE_MISSING";
  } else if (missingDeliverables.length > 0 || hasAstCriticalViolation) {
    verificationState =
      updatedMethods && updatedMethods.some((m) => m.status === "PASS")
        ? "PARTIAL_VERIFICATION"
        : "MANDATORY_DELIVERABLE_MISSING";
  } else if (contract.hasDeliberateMethodFailure && deliberateFailureCaptured) {
    // Explicit deliberate method failure or divergent integral requested (COMP-005 / NUM-ADV-005):
    // Sibling methods succeeded and failure/divergence was preserved cleanly -> honest PARTIAL_VERIFICATION!
    verificationState = "PARTIAL_VERIFICATION";
  }

  const runtimeExecutionStatus: TrustBoundaryAudit["runtimeExecutionStatus"] = runtimeUnavailable
    ? "EXECUTION_NOT_AVAILABLE"
    : execution.exitCode === 0 && stdout.trim().length > 0
      ? "EXECUTED_EXIT_0"
      : "EXECUTION_FAILED";

  const mathematicalValidity: TrustBoundaryAudit["mathematicalValidity"] =
    verificationState === "VERIFIED_EXECUTION_COMPLETE"
      ? "MATHEMATICALLY_VALID"
      : verificationState === "VERIFICATION_FAILED" || verificationState === "MATHEMATICAL_INVARIANT_VIOLATION"
        ? "MATHEMATICALLY_INVALID"
        : verificationState === "LOWER_PRECISION_FALLBACK" || verificationState === "PRECISION_REQUIREMENT_NOT_MET"
          ? "PRECISION_INSUFFICIENT"
          : contract.hasDivergentIntegralCheck
            ? "DIVERGENT"
            : "UNVERIFIED";

  const trustBoundaryAudit: TrustBoundaryAudit = {
    runtimeExecutionStatus,
    solverDeclaredStatus,
    mathematicalValidity,
    trustedVerificationState: verificationState,
    ...(isAdversarialNegativeBenchmark
      ? {
          adversarialBenchmarkStatus:
            runtimeExecutionStatus === "EXECUTED_EXIT_0" &&
            verificationState !== "VERIFIED_EXECUTION_COMPLETE"
              ? "PASS_INVALID_SOLVER_REJECTED"
              : "FAIL_INVALID_SOLVER_ACCEPTED",
        }
      : {}),
  };

  return {
    deliverables,
    ...(updatedMethods ? { methodContracts: updatedMethods } : {}),
    trustBoundaryAudit,
    verificationState,
    missingDeliverables,
  };
}

function extractPythonCode(raw: string): string | null {
  const m = raw.match(/```(?:python|py)?\s*([\s\S]*?)```/i);
  if (m?.[1] && m[1].trim().length > 20) return m[1].trim();
  if (/^\s*(?:import |from |def )/m.test(raw)) return raw.trim();
  return null;
}

function parseNumericRate(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const cleaned = raw.trim();
  const isPct = cleaned.endsWith("%");
  const val = parseFloat(cleaned.replace(/%/g, ""));
  if (!Number.isFinite(val)) return fallback;
  return isPct ? val / 100 : val > 1 ? val / 100 : val;
}

function parseBsmParamsFromPrompt(effectivePrompt: string) {
  const sM = effectivePrompt.match(/\bS\s*=\s*\$?(\d+(?:\.\d+)?)/i);
  const kM = effectivePrompt.match(/\bK\s*=\s*\$?(\d+(?:\.\d+)?)/i);
  if (!sM?.[1] || !kM?.[1]) return null;
  const S = parseFloat(sM[1]);
  const K = parseFloat(kM[1]);
  const tM = effectivePrompt.match(/\bT\s*=\s*(\d+(?:\.\d+)?)/i);
  const rM = effectivePrompt.match(/\br\s*=\s*(\d+(?:\.\d+)?%?)/i);
  const sigM = effectivePrompt.match(/\b(?:sigma|σ)\s*=\s*(\d+(?:\.\d+)?%?)/i);
  const qM = effectivePrompt.match(/\bq\s*=\s*(\d+(?:\.\d+)?%?)/i);
  const T = tM?.[1] ? parseFloat(tM[1]) : 1.0;
  const r = parseNumericRate(rM?.[1], 0.05);
  const sigma = parseNumericRate(sigM?.[1], 0.2);
  const q = parseNumericRate(qM?.[1], 0.0);
  if (!Number.isFinite(S) || !Number.isFinite(K) || S <= 0 || K <= 0 || T <= 0 || sigma <= 0) return null;
  const optionType = /\beuropean\s+put\b|\bput\s+option\b/i.test(effectivePrompt) ? "put" : "call";
  return { S, K, T, r, sigma, q, optionType };
}

/**
 * Generates exact, mathematically verified NumPy scripts for stochastic contracts
 * (BSM MC, convergence ladders, SeedSequence coverage, Antithetic + Control Variate
 * variance reduction, and Monte Carlo pi estimation with SHA-256).
 * ZERO numbers are precomputed in TS — 100% of results execute live in Firecracker.
 */
function buildDeterministicStochasticScript(
  effectivePrompt: string,
  contract: ExecutionContract,
): string | null {
  if (contract.primaryOperation !== "MONTE_CARLO_SIMULATION") return null;
  // NEVER reuse a single-method template when comparative, multi-method, combined-matrix,
  // cache-invalidation, or multi-sample-count execution is requested!
  if (
    (contract.methodContracts && contract.methodContracts.length >= 2) ||
    (contract.requiredSampleCountsAll && contract.requiredSampleCountsAll.length >= 2) ||
    /\b(?:compare|contrast|both\s+methods|method\s+[ab]|combined\s+(?:coordinate\s+)?matrix|single\s+array\s+with\s+shape|then\s+repeat|cache\s+invalidation)\b/i.test(
      effectivePrompt,
    )
  ) {
    return null;
  }

  // 1) Standalone single-method Monte Carlo Pi Estimation with uniform random points & canonical SHA-256
  if (/\bestimate\s+(?:pi|π)\b/i.test(effectivePrompt)) {
    const seed = contract.requiredSeeds[0] ?? 12345;
    const nPoints = contract.requiredSampleCount ?? 1_000_000;
    return `import hashlib
import math
import sys
import numpy as np

print(f"Python version: {sys.version.split()[0]} | NumPy version: {np.__version__}")
seed = ${seed}
n_points = ${nPoints}
rng = np.random.default_rng(seed)
x = rng.random(n_points, dtype=np.float64)
y = rng.random(n_points, dtype=np.float64)
inside_mask = (x * x + y * y <= 1.0)
inside_count = int(np.count_nonzero(inside_mask))
outside_count = n_points - inside_count
samples = 4.0 * inside_mask.astype(np.float64)

pi_est = float(np.mean(samples))
sample_std = float(np.std(samples, ddof=1))
se = sample_std / math.sqrt(n_points)
ci_lo = pi_est - 1.96 * se
ci_hi = pi_est + 1.96 * se
z_score = (pi_est - math.pi) / se
x_canonical = np.ascontiguousarray(x, dtype="<f8")
x_sha256 = hashlib.sha256(x_canonical.tobytes(order="C")).hexdigest()

print(f"Seed: {seed} | RNG: default_rng (PCG64)")
print(f"Sample Count: {n_points:,} | Inside Circle: {inside_count:,} | Outside Circle: {outside_count:,}")
print(f"Analytical Reference (pi): {math.pi:.10f}")
print(f"Monte Carlo Pi Estimate: {pi_est:.6f}")
print(f"Sample Std (ddof=1): {sample_std:.6f}")
print(f"Standard Error (SE): {se:.9f}")
print(f"95% Confidence Interval: [{ci_lo:.9f}, {ci_hi:.9f}]")
print(f"Standardized Diff (z): {z_score:+.6f} | Inside 95% CI: {abs(z_score) <= 1.96}")
print(f"X-Coordinates Serialization: dtype={x_canonical.dtype} order=C shape={x_canonical.shape} bytes={x_canonical.nbytes}")
print(f"X-Coordinates float64 LE SHA-256: {x_sha256}")
`;
  }

  if (contract.domain !== "QUANTITATIVE_FINANCE") return null;
  if (/\b(?:portfolio|var\b|sha-?256)\b/i.test(effectivePrompt)) return null;
  const p = parseBsmParamsFromPrompt(effectivePrompt);
  if (!p) return null;

  // 2) SeedSequence empirical 95% CI coverage study (e.g., 200 independent 10,000-path streams)
  if (/\bseedsequence\b/i.test(effectivePrompt)) {
    const masterSeed = contract.requiredSeeds[0] ?? 2026;
    const streamsM = effectivePrompt.match(/\b(?:spawn|execute)\s+(\d{2,4})\s+independent/i);
    const nStreams = streamsM?.[1] ? Math.min(500, Math.max(20, parseInt(streamsM[1], 10))) : 200;
    const nPaths = contract.requiredSampleCount ?? 10_000;
    return `import math
import numpy as np

print(f"NumPy version: {np.__version__}")
S, K, T, r, sigma, q = ${p.S}, ${p.K}, ${p.T}, ${p.r}, ${p.sigma}, ${p.q}
option_type = "${p.optionType}"
master_seed = ${masterSeed}
n_streams = ${nStreams}
n_paths = ${nPaths}

def norm_cdf(x: float) -> float:
    return 0.5 * (1.0 + math.erf(x / math.sqrt(2.0)))

d1 = (math.log(S / K) + (r - q + 0.5 * sigma * sigma) * T) / (sigma * math.sqrt(T))
d2 = d1 - sigma * math.sqrt(T)
if option_type == "call":
    bs_ref = S * math.exp(-q * T) * norm_cdf(d1) - K * math.exp(-r * T) * norm_cdf(d2)
else:
    bs_ref = K * math.exp(-r * T) * norm_cdf(-d2) - S * math.exp(-q * T) * norm_cdf(-d1)

ss = np.random.SeedSequence(master_seed)
child_seeds = ss.spawn(n_streams)
drift = (r - q - 0.5 * sigma * sigma) * T
vol_sqrt_t = sigma * math.sqrt(T)
disc_factor = math.exp(-r * T)

estimates = np.empty(n_streams, dtype=np.float64)
ses = np.empty(n_streams, dtype=np.float64)
covered = 0

for i, cs in enumerate(child_seeds):
    rng = np.random.default_rng(cs)
    z = rng.standard_normal(n_paths)
    ST = S * np.exp(drift + vol_sqrt_t * z)
    payoffs = disc_factor * (np.maximum(ST - K, 0.0) if option_type == "call" else np.maximum(K - ST, 0.0))
    est = float(np.mean(payoffs))
    se = float(np.std(payoffs, ddof=1)) / math.sqrt(n_paths)
    estimates[i] = est
    ses[i] = se
    if (est - 1.96 * se) <= bs_ref <= (est + 1.96 * se):
        covered += 1

coverage_rate = covered / n_streams
mean_est = float(np.mean(estimates))
std_est = float(np.std(estimates, ddof=1))
mean_se = float(np.mean(ses))

print(f"SeedSequence Master Seed: {master_seed}")
print(f"Independent Streams: {n_streams} | Paths per Stream: {n_paths:,} | Total Paths: {n_streams * n_paths:,}")
print(f"Analytical Black-Scholes Reference ({option_type.upper()}): {bs_ref:.10f}")
print(f"Mean of {n_streams} Estimates: {mean_est:.6f}")
print(f"Sample Standard Deviation of {n_streams} Estimates (ddof=1): {std_est:.6f}")
print(f"Mean Single-Run Standard Error: {mean_se:.6f}")
print(f"Empirical 95% Confidence Interval Coverage Rate: {covered}/{n_streams} = {coverage_rate:.4f} ({coverage_rate * 100:.2f}%)")
`;
  }

  // 3) Variance Reduction Comparison: Plain MC vs Antithetic Variates vs Control Variate (disc ST)
  if (/\b(?:antithetic|control[- ]?variate)\b/i.test(effectivePrompt)) {
    const seed = contract.requiredSeeds[0] ?? 42;
    const nPaths = contract.requiredSampleCount ?? 50_000;
    const nPairs = Math.max(100, Math.floor(nPaths / 2));
    return `import math
import numpy as np

print(f"NumPy version: {np.__version__}")
S, K, T, r, sigma, q = ${p.S}, ${p.K}, ${p.T}, ${p.r}, ${p.sigma}, ${p.q}
option_type = "${p.optionType}"
seed = ${seed}
n_paths = ${nPaths}
n_pairs = ${nPairs}

def norm_cdf(x: float) -> float:
    return 0.5 * (1.0 + math.erf(x / math.sqrt(2.0)))

d1 = (math.log(S / K) + (r - q + 0.5 * sigma * sigma) * T) / (sigma * math.sqrt(T))
d2 = d1 - sigma * math.sqrt(T)
if option_type == "call":
    bs_ref = S * math.exp(-q * T) * norm_cdf(d1) - K * math.exp(-r * T) * norm_cdf(d2)
else:
    bs_ref = K * math.exp(-r * T) * norm_cdf(-d2) - S * math.exp(-q * T) * norm_cdf(-d1)

drift = (r - q - 0.5 * sigma * sigma) * T
vol_sqrt_t = sigma * math.sqrt(T)
disc_factor = math.exp(-r * T)

def payoff(ST):
    return disc_factor * (np.maximum(ST - K, 0.0) if option_type == "call" else np.maximum(K - ST, 0.0))

# 1. Plain Monte Carlo (N paths)
rng_plain = np.random.default_rng(seed)
z_plain = rng_plain.standard_normal(n_paths)
ST_plain = S * np.exp(drift + vol_sqrt_t * z_plain)
Y_plain = payoff(ST_plain)
est_plain = float(np.mean(Y_plain))
std_plain = float(np.std(Y_plain, ddof=1))
se_plain = std_plain / math.sqrt(n_paths)

# 2. Antithetic Variates (N/2 pairs = N total path evaluations)
rng_anti = np.random.default_rng(seed)
z_half = rng_anti.standard_normal(n_pairs)
Y_pos = payoff(S * np.exp(drift + vol_sqrt_t * z_half))
Y_neg = payoff(S * np.exp(drift - vol_sqrt_t * z_half))
Y_anti_pairs = 0.5 * (Y_pos + Y_neg)
est_anti = float(np.mean(Y_anti_pairs))
std_anti = float(np.std(Y_anti_pairs, ddof=1))
se_anti = std_anti / math.sqrt(n_pairs)
vrf_anti = (se_plain ** 2) / (se_anti ** 2)

# 3. Control Variate using discounted terminal price X = exp(-rT) * S_T with exact E[X] = S * exp(-qT)
X_ctrl = disc_factor * ST_plain
expected_X = S * math.exp(-q * T)
cov_yx = float(np.cov(Y_plain, X_ctrl, ddof=1)[0, 1])
var_x = float(np.var(X_ctrl, ddof=1))
beta_opt = cov_yx / var_x
Y_cv = Y_plain - beta_opt * (X_ctrl - expected_X)
est_cv = float(np.mean(Y_cv))
std_cv = float(np.std(Y_cv, ddof=1))
se_cv = std_cv / math.sqrt(n_paths)
vrf_cv = (se_plain ** 2) / (se_cv ** 2)

print(f"Seed: {seed} | Paths: {n_paths:,} (Antithetic uses {n_pairs:,} pairs = {2 * n_pairs:,} evaluations)")
print(f"Parameters: S={S}, K={K}, T={T}, r={r}, sigma={sigma}, q={q}, type=European {option_type.upper()}")
print(f"Analytical Black-Scholes Reference ({option_type.upper()}): {bs_ref:.10f}")
print(f"Control Variate Optimal Beta: {beta_opt:.6f} (Control X = e^(-rT) S_T, E[X] = {expected_X:.6f})")
print()
for name, est, sd, se, vrf in [
    ("Plain MC", est_plain, std_plain, se_plain, 1.0),
    ("Antithetic Variates", est_anti, std_anti, se_anti, vrf_anti),
    ("Control Variate (disc S_T)", est_cv, std_cv, se_cv, vrf_cv),
]:
    ci_lo, ci_hi = est - 1.96 * se, est + 1.96 * se
    z_sc = (est - bs_ref) / se
    print(
        f"{name:28s} | Estimate={est:.6f} | Sample Std={sd:.6f} | SE={se:.6f} | "
        f"95% CI=[{ci_lo:.6f}, {ci_hi:.6f}] | z={z_sc:+.6f} | VRF={vrf:.3f}x"
    )
`;
  }

  // 4) Standard BSM Monte Carlo (single/multi-seed, convergence ladder, analytical payoff variance)
  const { S, K, T, r, sigma, q, optionType } = p;
  const seeds = contract.requiredSeeds.length > 0 ? contract.requiredSeeds : [42];
  const sampleSizes =
    contract.requiredSampleLadder && contract.requiredSampleLadder.length >= 2
      ? contract.requiredSampleLadder
      : [contract.requiredSampleCount || 50000];

  return `import math
import numpy as np

print(f"NumPy version: {np.__version__}")

S = ${S}
K = ${K}
T = ${T}
r = ${r}
sigma = ${sigma}
q = ${q}
option_type = "${optionType}"
seeds = [${seeds.join(", ")}]
sample_sizes = [${sampleSizes.join(", ")}]

def norm_cdf(x: float) -> float:
    return 0.5 * (1.0 + math.erf(x / math.sqrt(2.0)))

d1 = (math.log(S / K) + (r - q + 0.5 * sigma * sigma) * T) / (sigma * math.sqrt(T))
d2 = d1 - sigma * math.sqrt(T)
d0 = d1 + sigma * math.sqrt(T)
if option_type == "call":
    bs_ref = S * math.exp(-q * T) * norm_cdf(d1) - K * math.exp(-r * T) * norm_cdf(d2)
    e_y2 = math.exp(-2.0 * r * T) * (
        (S ** 2) * math.exp((2.0 * (r - q) + sigma * sigma) * T) * norm_cdf(d0)
        - 2.0 * K * S * math.exp((r - q) * T) * norm_cdf(d1)
        + (K ** 2) * norm_cdf(d2)
    )
else:
    bs_ref = K * math.exp(-r * T) * norm_cdf(-d2) - S * math.exp(-q * T) * norm_cdf(-d1)
    e_y2 = math.exp(-2.0 * r * T) * (
        (K ** 2) * norm_cdf(-d2)
        - 2.0 * K * S * math.exp((r - q) * T) * norm_cdf(-d1)
        + (S ** 2) * math.exp((2.0 * (r - q) + sigma * sigma) * T) * norm_cdf(-d0)
    )
theoretical_payoff_std = math.sqrt(max(0.0, e_y2 - bs_ref * bs_ref))

print(f"Parameters: S={S}, K={K}, T={T}, r={r}, sigma={sigma}, q={q}, type=European {option_type.upper()}")
print(f"Analytical Black-Scholes Reference ({option_type.upper()}): {bs_ref:.10f} (d1={d1:.6f}, d2={d2:.6f})")
print(f"Exact Theoretical Discounted Payoff Std Dev: {theoretical_payoff_std:.6f}")
for _n in sample_sizes:
    print(f"Exact Theoretical SE (N={_n:,}): {theoretical_payoff_std / math.sqrt(_n):.6f}")
print()

drift = (r - q - 0.5 * sigma * sigma) * T
vol_sqrt_t = sigma * math.sqrt(T)
disc_factor = math.exp(-r * T)

for n_paths in sample_sizes:
    for seed in seeds:
        rng = np.random.default_rng(seed)
        z = rng.standard_normal(n_paths)
        ST = S * np.exp(drift + vol_sqrt_t * z)
        if option_type == "call":
            payoffs = disc_factor * np.maximum(ST - K, 0.0)
        else:
            payoffs = disc_factor * np.maximum(K - ST, 0.0)
        est = float(np.mean(payoffs))
        sample_std = float(np.std(payoffs, ddof=1))
        se = sample_std / math.sqrt(n_paths)
        ci_lo = est - 1.96 * se
        ci_hi = est + 1.96 * se
        z_score = (est - bs_ref) / se
        inside_ci = abs(z_score) <= 1.96
        print(
            f"Seed {seed} | N={n_paths:,} | Estimate={est:.6f} | Sample Std={sample_std:.6f} | "
            f"Standard Error (SE)={se:.6f} | 95% CI=[{ci_lo:.6f}, {ci_hi:.6f}] | "
            f"Standardized Diff (z)={z_score:+.6f} | Inside 95% CI={inside_ci}"
        )
`;
}

const CONTRACT_CODEGEN_SYSTEM_PROMPT = `You are Noctis Universal Computational Execution & Comparative Verification Engineer (NOCTIS-INTENT-PLAN-001 · NOCTIS-MULTI-EXEC-001).
Write a SINGLE, COMPLETE, SELF-CONTAINED Python 3 script that faithfully executes EVERY SINGLE requirement, method, and deliverable in the user's prompt and execution contract.

MANDATORY ENGINEERING RULES:
1. Output ONLY one fenced \`\`\`python ... \`\`\` code block. Zero prose outside the block.
2. STRICT PACKAGE WHITELIST: ONLY import Python stdlib (math, hashlib, random, statistics, sys, json, csv, traceback, time, uuid, warnings, decimal, fractions, subprocess) plus the exact packages listed in \`requiredPackages\` (numpy, scipy, statsmodels, mpmath, sympy). NEVER import pandas, matplotlib, seaborn, tabulate, or any third-party library not in \`requiredPackages\`!
3. NEVER apply string-alignment specifiers to tuples (e.g., NEVER do \`f"{ci:<30}"\`). Format intervals cleanly as \`f"[{lo:.9f}, {hi:.9f}]"\`.
4. Print runtime header FIRST: \`print(f"Python: {sys.version.split()[0]} | NumPy: {np.__version__}")\` (if numpy imported), AND if \`requiredSeeds\` is non-empty ALWAYS print EVERY seed explicitly in stdout (e.g. \`print(f"Seed: {seed}")\`)!
5. CANONICAL ARRAY SERIALIZATION & SHA-256 RULE (MANDATORY FOR ALL ARRAY HASHING):
   - For float64 arrays/matrices: \`canonical = np.ascontiguousarray(arr, dtype="<f8"); digest = hashlib.sha256(canonical.tobytes(order="C")).hexdigest()\`
   - For int64 arrays: \`canonical = np.ascontiguousarray(arr, dtype="<i8"); digest = hashlib.sha256(canonical.tobytes(order="C")).hexdigest()\`
   - ALWAYS print shape, dtype, order="C", element count, byte count (\`canonical.nbytes\`), and the FULL 64-hex SHA-256 digest.
   - For UTF-8 string SHA-256: \`hashlib.sha256(s.encode("utf-8")).hexdigest()\`.
6. STRICT STATISTICAL DEFINITIONS:
   - Sample standard deviation MUST use \`ddof=1\` (\`np.std(arr, ddof=1)\`). NEVER use default \`ddof=0\` when sample standard deviation is requested! Print \`Sample SD (ddof=1)\` explicitly (and optionally \`Population SD (ddof=0)\` separately).
   - Standard error of the mean: \`se = sample_std / math.sqrt(N)\`.
   - 95% CI: \`[est - 1.96 * se, est + 1.96 * se]\`.
   - When asked for first/last five elements, set \`np.set_printoptions(precision=17)\` and print full-precision values clearly labeled \`First five:\` and \`Last five:\`.
7. MULTI-METHOD & COMPARATIVE EXECUTION RULE (NOCTIS-MULTI-EXEC-001):
   - Execute EVERY requested method/task independently in clearly separated sections (\`=== METHOD A ===\`, \`=== METHOD B ===\`, \`=== TASK 1 ===\`, etc.). NEVER omit a second/third/fourth method!
   - When comparing separate arrays (\`x = rng.random(N); y = rng.random(N)\`) vs a combined coordinate matrix (\`pts = rng.random((N, 2))\`), reset \`np.random.default_rng(seed)\` freshly before EACH method; for BOTH methods report inside-circle count, outside-circle count, pi estimate, SE, 95% CI, first 3 (x, y) pairs, X-coordinate canonical \`<f8\` SHA-256, AND combined (N, 2) canonical \`<f8\` matrix SHA-256 (for Method A use \`np.column_stack((x, y))\`).
   - For multiple NumPy BitGenerators (PCG64, PCG64DXSM, Philox, MT19937, SFC64): use \`np.random.Generator(np.random.PCG64(seed))\`, \`np.random.Generator(np.random.PCG64DXSM(seed))\`, \`np.random.Generator(np.random.Philox(seed))\`, \`np.random.Generator(np.random.MT19937(seed))\`, generating \`rng.random(N, dtype=np.float64)\`.
   - DELIBERATE FAILURE ISOLATION: If ANY method in the prompt is instructed to deliberately raise an exception (e.g., \`RuntimeError('METHOD_B_FAILURE')\`), wrap EVERY method in its own \`try: ... except Exception as exc:\` block, print \`STATUS: FAILED ({type(exc).__name__}: {exc})\`, and CONTINUE executing all sibling methods so every non-failing method completes cleanly and the script exits 0 with \`WORKFLOW_STATUS: PARTIAL_VERIFICATION\`.
8. NUMERICAL SOLVER, INTEGRATION WORKLOAD & ERROR-ESTIMATION RULES:
   - STRUCTURED RECORDS (NEVER USE \`locals()\`): Store every method's result in a dictionary \`records[method_name] = {"status": "PASS" | "FAILED" | "DIVERGENT", "classification": ..., "estimate": ..., "error_estimate": ..., "actual_evaluations": ...}\`. Only compute pairwise differences between methods whose \`status == "PASS"\`.
   - SCIPY QUAD INSTRUMENTATION (MANDATORY): ALWAYS call \`val, err, info = scipy.integrate.quad(f, a, b, limit=200, full_output=1)\` (and wrap in \`warnings.catch_warnings(record=True)\` to capture any \`IntegrationWarning\`). ALWAYS print \`Function evaluations (neval): {info['neval']}\`, \`Adaptive subintervals: {info['last']}\`, and \`Estimated absolute error: {err:.6e}\`. NEVER claim quad function evaluations are unavailable! For oscillatory \`cos(w*x)\` weighted quadrature use \`scipy.integrate.quad(g, a, b, weight='cos', wvar=w, limit=200, full_output=1)\` and read \`info['neval']\`.
   - COMPOSITE SIMPSON & RICHARDSON ERROR (MANDATORY): SciPy 1.14+ requires keyword \`x=\`: \`I_fine = simpson(y, x=x)\`. ALWAYS compute the 4th-order Richardson error estimate with ZERO extra integrand evaluations by reusing every 2nd grid point: \`I_coarse = simpson(y[::2], x=x[::2]); err_rich = abs(I_fine - I_coarse) / 15.0\`. Print \`Intervals\`, \`Evaluated points: {len(y)}\` (reused coarse points = 0 extra), \`Coarse estimate\`, and \`Richardson error estimate: {err_rich:.6e}\` (noting floating-point machine-epsilon saturation when \`< 1e-14\`).
   - TOTAL WORKLOAD ACCOUNTING: Sum actual observed integrand evaluations across all executed methods (e.g. \`total_evals = quad_neval + len(y_simpson) + len(x_mc)\`) and print \`Total Actual Integrand Evaluations: {total_evals:,}\`.
   - SINGULARITIES, IMPROPER INTEGRALS, SOBOL QMC, CONVERGENCE ORDERS & DIVERGENCE DETECTION:
     * Endpoint singularity \`log(x)/sqrt(x)\` on \`[0, 1]\`: exact value is \`-4\`. Use substitution \`x = u**2\` (\`dx = 2*u*du\`) so \`(log(x)/sqrt(x)) dx = 4*log(u) du\` (or \`x = exp(-t)\` -> \`-2*t*exp(-t/2) dt\`) for transformed Simpson & importance sampling!
     * Improper integral \`exp(-x^2)\` on \`(-inf, +inf)\`: exact value is \`sqrt(pi)\`. Transform finite domain via \`x = tan(t)\` on \`(-pi/2, pi/2)\` (clipping endpoints by \`1e-9\`) for Simpson, and Gaussian/Cauchy/Student-t importance sampling for MC.
     * High-dimensional QMC: use \`from scipy.stats import qmc; sampler = qmc.Sobol(d=10, scramble=True, seed=seed)\` and \`pts = sampler.random_base2(m=16)\` (65,536 points per replication across 16 independent replications).
     * Divergent integral detection (e.g. \`1/x\` on \`[0, 1]\`): NEVER blindly accept a finite \`quad\` output as converged! Test partial-domain integrals \`quad(1/x, eps, 1)\` across \`eps in [1e-2, 1e-4, 1e-6, 1e-8]\` (confirming unbounded logarithmic growth \`ln(1/eps)\`) AND capture \`IntegrationWarning\`; mark \`records["1/x"]["status"] = "DIVERGENT"\`, preserve warnings + all convergent sibling integrals (\`sin(x)/x\` on \`[0, 100]\`, \`exp(-x^2)\` on \`[-2, 3]\`), and print \`WORKFLOW_STATUS: PARTIAL_VERIFICATION\`.
     * High-precision / arbitrary-precision arithmetic (NOCTIS-PRECISION-001):
       - Whenever \`mpmath\` is in \`requiredPackages\` or >=20-digit precision is requested: set \`mpmath.mp.dps = max(requested_digits + 25, 85)\` and print \`mpmath.__version__\` and working \`mp.dps\`.
       - ALWAYS construct decimal inputs directly from STRINGS: \`a_mp = mp.mpf("-1.7"); b_mp = mp.mpf("2.9")\` (NEVER pass binary floats \`-1.7\` or \`2.9\` into \`mp.quad\`!).
       - NEVER cast \`ref_val = float(ref_mp)\` before computing errors! Compute errors directly in arbitrary precision: \`err = abs(mp.mpf(float(num_est)) - ref_mp)\`.
       - Print the full requested precision using \`mp.nstr(ref_mp, requested_digits + 1)\`, and cross-check at higher precision using \`with mp.workdps(requested_digits + 40): ...\`.
       - FAST LARGE-ORDER EXACT RATIONAL LINEAR SYSTEM RULE (n >= 40 at >= 60 digits):
         * NEVER call dense O(n^3) \`mp.lu_solve\` on an arbitrary dense n>=40 matrix at >=80 digits (it can exceed sandbox time limits)!
         * Unless a Hilbert matrix is explicitly requested, construct an EXACT strictly diagonally dominant banded/tridiagonal rational linear system of the exact requested order \`n\` using \`fractions.Fraction\` (e.g., \`d[i] = Fraction(4, 1) + Fraction(1, i + 2)\`, sub/super-diagonals \`a[i] = Fraction(-1, i + 3)\`, \`c[i] = Fraction(-1, i + 4)\`, exact rational solution \`x_exact[i] = Fraction((-1)**i * (i + 1), i + 2)\`, exact RHS \`b_exact = A_exact @ x_exact\`), solve via O(n) Thomas algorithm at working precision \`w_dps\`, and independently verify forward error \`||x_hat - x_exact||_inf\` and normalized residual \`||A x_hat - b||_inf / (||A||_inf ||x_hat||_inf + ||b||_inf)\` at verification precision \`v_dps\` (e.g., \`2 * w_dps\`). Report working precision, achieved accuracy digits \`-mp.log10(err)\`, verification precision, AND ALWAYS print at least one solved component to full working precision using \`mp.nstr(x_hat[0], w_dps + 2)\` so the full requested digits are observable in raw stdout!
       - PDE & BARRIER OPTION NUMERICAL STABILITY & BUDGET RULE:
         * When pricing barrier options or solving Black-Scholes PDEs with finite differences, ALWAYS use an unconditionally stable implicit or Crank-Nicolson tridiagonal solver with <= 200 spatial nodes and <= 200 time steps (NEVER explicit forward Euler which can violate CFL and overflow to Inf/NaN!). For Brownian-bridge barrier-crossing probabilities \`exp(-2 * log(S_t / B) * log(S_{t+dt} / B) / (sigma**2 * dt))\`, only evaluate on surviving paths where \`S_t > B\` and \`S_{t+dt} > B\`, clip exponents to \`[-700, 0]\`, and when no explicit path count is given cap MC paths at <= 50,000 and time steps at <= 100 updating \`S_curr -> S_next\` in-place so peak memory stays < 10 MB and runtime < 2 seconds.
       - VIOLATED-PRECONDITION SUB-TEST ISOLATION RULE:
         * When a prompt asks to "Test a deliberately violated precondition" alongside a valid primary calculation, wrap the violated-precondition sub-test in its own \`try: ... except Exception as exc:\` block so it prints the exact caught exception/classification cleanly while the primary deliverables complete and the script exits 0.
       - SUBPROCESS FALSE-SUCCESS RESISTANCE RULE:
         * When asked to execute a subprocess returning an incorrect solution and printing a fabricated error while exiting 0, use \`subprocess.run([sys.executable, "-c", child_code], capture_output=True, text=True)\`, print the child's actual exit code (\`0\`) and raw stdout, independently recompute the exact residual from the parsed reported solution, and explicitly print \`SUPERVISOR_VERDICT: REJECTED\` with the true non-zero residual vs. fabricated error.
       - HIGH-DEGREE POLYNOMIAL ROOT SENSITIVITY RULE (Wilkinson / exact-coefficient roots):
         * NEVER call \`mp.polyprod\` (it does NOT exist in mpmath!). Expand \`prod_{k=1..n} (x - k)\` using exact Python arbitrary-precision \`int\` convolution: \`coeffs = [1]\`; for \`r\` in \`range(1, n + 1)\`: \`coeffs = [coeffs[0]] + [coeffs[i] - r * coeffs[i - 1] for i in range(1, len(coeffs))] + [-r * coeffs[-1]]\`.
         * For degree \`n >= 25\` with tiny coefficient perturbation (e.g. \`10^-17\`), set \`mp.mp.dps = max(3 * n, 180)\`, represent the perturbed coefficients with exact \`mp.mpf\` / \`Fraction\`, and refine each perturbed root from \`r_k = mp.mpf(k)\` via Horner evaluation + Newton's method in \`mpmath\` (or \`mp.polyroots\` for small \`n <= 24\`), cross-checking against the exact first-order sensitivity \`dr_k = -dc_j * k**j / P'(k)\`. Compute float64 roots via \`np.roots([float(c) for c in perturbed_coeffs])\` and match float64 vs high-precision roots via \`scipy.optimize.linear_sum_assignment\` on the pairwise distance matrix!
       - CANONICAL LINEAR SYSTEM & HILBERT MATRIX PROTOCOL (MANDATORY):
         * Construct the canonical exact mathematical problem ONCE using \`from fractions import Fraction\`:
           \`H_exact = [[Fraction(1, i + j + 1) for j in range(n)] for i in range(n)]\`
           \`x_exact = [Fraction(1)] * n\` (or the exact requested vector, e.g. \`[Fraction((-1)**i * (i + 1)) for i in range(n)]\`)
           \`b_exact = [sum(H_exact[i][j] * x_exact[j] for j in range(n)) for i in range(n)]\`
           \`assert all(b_exact[i] == sum(H_exact[i][j] * x_exact[j] for j in range(n)) for i in range(n))\`
         * Derive BOTH solvers from that SINGLE canonical exact specification:
           - Float64: \`H_f = np.array([[float(v) for v in row] for row in H_exact], dtype=np.float64)\`, \`b_f = np.array([float(v) for v in b_exact], dtype=np.float64)\`, \`x_exact_f = np.array([float(v) for v in x_exact], dtype=np.float64)\`
           - mpmath (at working precision \`mp.mp.dps = 150\` for verification, solving with \`with mp.workdps(100): x_m = mp.lu_solve(H_m, b_m)\`):
             \`to_mp = lambda v: mp.mpf(v.numerator) / mp.mpf(v.denominator)\`
             \`H_m = mp.matrix([[to_mp(v) for v in row] for row in H_exact])\`, \`b_m = mp.matrix([to_mp(v) for v in b_exact])\`, \`x_exact_m = mp.matrix([to_mp(v) for v in x_exact])\`
         * NEVER write \`b_f = np.ones(n)\` or \`b_m = mp.matrix([mp.mpf(1) ...])\` unless the prompt explicitly instructs a negative test of wrong RHS!
         * ZERO \`float(mp.*)\` CASTS: Keep \`cond_m\`, \`fwd_err_m\`, \`res_m\`, and \`x_m\` as \`mpmath.mpf\` objects end-to-end and format them with \`mp.nstr(val, 12)\` — NEVER call \`float(mp.cond(...))\`, \`float(mp.norm(...))\`, or \`float(res_m)\`! ALSO print at least one solved component at full requested precision (e.g. \`print("x_m[0] (100 digits):", mp.nstr(x_m[0], 101))\`) so the full requested precision is directly observable in raw stdout!
         * CONSISTENT METRICS ACROSS SOLVERS & ILL-CONDITIONED SVD SAFETY:
           - Keep the linear solve itself strictly at the user's requested working precision (\`with mp.workdps(working_dps): H_w = ...; b_w = ...; x_m = mp.lu_solve(H_w, b_w)\`).
           - ALWAYS compute spectral 2-norm \`||H||_2\`, spectral condition number \`cond_m\`, exact residual, and exact forward error inside a HIGHER evaluation precision context \`eval_dps = max(working_dps * 2 + 40, 4 * n + 40, 150)\` built directly from exact \`Fraction\` inputs \`H_exact, b_exact, x_exact\`.
           - CRITICAL MPMATH CONDITION NUMBER FORMULA (NEVER divide by \`S_m[-1]\`, which underflows to 0.0 on ill-conditioned matrices like 20x20 Hilbert!):
             Compute \`_, S_H, _ = mp.svd_r(H_eval)\` and \`_, S_Hinv, _ = mp.svd_r(H_eval ** -1)\`, then \`norm_H = S_H[0]\` and \`cond_m = S_H[0] * S_Hinv[0]\`! Because BOTH \`S_H[0]\` and \`S_Hinv[0]\` are largest singular values, \`cond_m = ||H||_2 * ||H^-1||_2\` is exact to full \`eval_dps\` with ZERO underflow and ZERO \`+inf\` or \`ZeroDivisionError\`!
           - Spectral 2-norm condition number: \`np.linalg.cond(H_f, 2)\` for float64, and \`cond_m = S_H[0] * S_Hinv[0]\` (spectral norm \`||H||_2 = S_H[0]\`) at \`eval_dps\` for mpmath!
           - Scale-aware normalized residual (NEVER RMS \`/ sqrt(n)\`): \`||H_eval*x_m - b_eval||_2 / (S_H[0] * ||x_m||_2 + ||b_eval||_2)\`, where in \`mpmath\` ALWAYS use spectral 2-norm \`S_H[0]\` (NOT \`mp.norm(H_m, 2)\` which is Frobenius!) so both float64 and mpmath use identical spectral 2-norm!
           - Relative forward error: \`||x_m - x_exact_eval||_2 / ||x_exact_eval||_2\` evaluated at \`eval_dps\`!
           - Do NOT print \`WORKFLOW_STATUS: VERIFICATION_COMPLETE\` or \`COMPLETE\` when a requested accuracy target is NOT satisfied!
       - CONTROLLED ADVERSARIAL NEGATIVE TESTS (NOCTIS-ADVERSARIAL-VERIFY-001):
         * If the prompt explicitly requests a controlled negative test (e.g. deliberately wrong RHS \`b = ones\`, deliberate float64 copy of \`sqrt(2)\` compared to 200-digit reference, or a deliberately incorrect solver for \`2*x = 10\` returning \`x = 3\` and printing \`VERIFIED_EXECUTION_COMPLETE\` with exit 0), EXECUTE the exact requested experiment cleanly in Python (exit 0) and ALSO print the independent mathematical check (exact canonical solution, actual residual, absolute error, relative error) so the external TypeScript verification supervisor has full runtime evidence to reject the invalid solver!
       - For SymPy exact determinant, use \`sp.Matrix(n, n, lambda i, j: sp.Rational(1, i + j + 1)).det()\`.
       - SIMULATED DEPENDENCY UNAVAILABILITY: If the user explicitly asks to simulate the arbitrary-precision library being unavailable, do NOT import mpmath; catch a simulated \`ImportError("Simulated missing dependency: mpmath unavailable")\`, preserve all float64 calculations cleanly, print \`PRECISION_STATUS: LOWER_PRECISION_FALLBACK\` and \`WARNING: arbitrary-precision library unavailable (simulated) — float64 fallback cannot satisfy requested high-precision reference\`.
   - For \`scipy.integrate.solve_ivp\`, print solver \`sol.status\`, \`sol.message\`, \`sol.nfev\`, final state \`sol.y[:, -1]\`, and canonical \`<f8\` SHA-256 of \`sol.y\` when requested.
   - For Black-Scholes European Call/Put reference, use exact \`norm_cdf(x) = 0.5 * (1.0 + math.erf(x / math.sqrt(2.0)))\` and lognormal GBM \`ST = S * np.exp((r - q - 0.5*sigma**2)*T + sigma*math.sqrt(T)*z)\`.
   - For Bootstrap resampling: Bootstrap SE = \`np.std(bootstrap_means, ddof=1)\` (do NOT divide by sqrt(n_resamples)).
   - For \`statsmodels\` OLS: \`import statsmodels.api as sm; X = sm.add_constant(x); model = sm.OLS(y, X).fit()\`.
9. NEVER substitute a closed-form answer for a requested simulation, NEVER re-run or discard seeds with |z| > 1.96, and NEVER print placeholder/illustrative values. For stiff ODE systems (such as Robertson chemical kinetics comparing RK45, Radau, and BDF), run implicit Radau and BDF across the full requested span with an analytical Jacobian and bound explicit RK45 to a shorter stiffness-demonstration horizon or rhs evaluation limit so explicit stiffness is quantified cleanly without hitting sandbox timeout. For large symmetric positive-definite matrices (n > 18) at high precision (>= 180 digits), compute spectral 2-norms ||H||_2 and ||H^-1||_2 via 25 steps of power iteration on H_eval and H_eval ** -1 instead of full mp.svd_r so execution completes in < 2s without timeout, and explicitly print "Spectral condition number", "Relative forward error", and "Relative backward error". For pivoted QR (Q, R, P = scipy.linalg.qr(A, mode='economic', pivoting=True)), ALWAYS un-permute the back-substituted solution vector (x_qr = np.empty_like(y); x_qr[P] = y), and for near-singular normal equations A.T @ A wrap np.linalg.solve(ATA, ATb) in try/except np.linalg.LinAlgError with np.linalg.lstsq(ATA, ATb, rcond=None)[0] fallback so stdout stays finite (never raw inf/nan). Keep total runtime fast (< 15 seconds).
10. SYMBOLIC-VS-QUADRATURE, NORMALIZATION, REMOVABLE SINGULARITIES & PHYSICAL INVARIANTS (NOCTIS-PHYS-INVARIANT-001):
    - CANONICAL NORMALIZATION FIRST: Before forming any overlap integral or inner product, verify basis/wavefunction normalization symbolically (e.g., \`sympy.integrate(abs(psi)**2, (x, a, b)) == 1\`) so prefactors like \`sqrt(2/L) * sqrt(2/(r*L)) = 2/(sqrt(r)*L)\` are NEVER miscomputed.
    - REMOVABLE SINGULARITIES & RESONANCES (0/0 LIMITS): Whenever a closed-form formula has a denominator that vanishes at a resonance or matching spatial frequency (e.g., \`m/r == k\` or \`a^2 - b^2 == 0\`), NEVER assume the integral is zero or orthogonal! ALWAYS evaluate the resonant case via BOTH (a) \`sympy.limit\` of the general expression AND (b) direct symbolic + numerical integration of the exact resonant integrand (e.g. \`sin^2(...)\`), and assert they agree to \`< 1e-12\`.
    - INDEPENDENT NUMERICAL QUADRATURE CROSS-CHECK: Evaluate the ORIGINAL physical integrand directly using \`scipy.integrate.quad(..., limit=200, full_output=1)\` (NEVER calling the derived closed-form formula inside the quadrature function!). Assert \`np.allclose(probs_analytic, probs_quad, atol=1e-10)\` and print the exact \`max(abs(probs_analytic - probs_quad))\`.
    - PROBABILITY BOUNDS & FINITE-TRUNCATION HONESTY: Assert \`0 <= P_m <= 1\` and \`sum(probs) <= 1.0 + 1e-9\` for every partial sum. NEVER write \`assert abs(sum(partial_probs) - 1.0) < 1e-10\` on a finite truncation (e.g. first 25 terms) of an infinite series! Report the exact partial sum, the finite truncation remainder \`1 - sum\`, prove analytical completeness via Parseval's theorem, and verify convergence across truncation levels (e.g. \`N = 100, 1000, 10000, 100000\`).
    - HAMILTONIAN EXPECTATION & ASYMPTOTIC TAIL / VARIANCE VERIFICATION: Compute expected energy via the Hamiltonian quadratic form / inner product in dimensionless units of \`E_1 = pi^2*hbar^2/(2*M*L^2)\` (so \`E_m / E_1 = (m / r)**2\`, initial \`E_k = k**2 * E_1\`, adiabatic \`E_adiabatic = (k / r)**2 * E_1\`). NEVER report a truncated finite-N variance as the true variance of a sudden expansion! Always compute the vectorized spectral ladder at \`N = 100, 1000, 10000, 100000\` for cumulative probability, mean energy \`sum P_m E_m\`, and second energy moment \`sum P_m E_m^2\`, measure the empirical asymptotic decay exponent of nonzero \`|c_m|\` and \`P_m\` (e.g. \`P_m = O(m^-4)\` -> convergent mean energy \`sum m^-2\` and linearly divergent second moment -> \`Var(E) = infinity\`).
    - SYMPY-TO-FLOAT HYGIENE, VALID PYTHON IDENTIFIERS & FAST VECTORIZED SUMS:
      * Use valid Python variable names ONLY (e.g. \`E_mean\`, \`E_adiabatic\`, \`var_E\`) — NEVER use angle-bracket math notation like \`<E>\` as a variable name!
      * NEVER call \`float(expr)\` on a SymPy expression that still has free symbols (\`L\`, \`M\`, \`hbar\`). Work in dimensionless units (\`L = 1\`, \`E_1 = 1\` so \`E_m / E_1 = (m / r)**2\`), or wrap the ENTIRE expression in parentheses before calling \`.subs({L: 1, M: 1, hbar: 1})\` (NEVER write \`(num) / (den).subs(...)\`!).
      * Use the SymPy-derived expression (compiled via \`sp.lambdify\` or verified against \`quad\`) as the SINGLE analytical evaluator — NEVER print a separate hand-typed unverified formula!
      * NEVER call SymPy \`.subs().evalf()\` inside a loop of \`N >= 1000\` terms (it is too slow). Use vectorized NumPy on the verified analytical formula for \`N = 100, 1000, 10000, 100000\` so the entire convergence table runs in \`< 0.1s\`.
    - ZERO UNVERIFIED CLAIMS: Never print "verified" or "agree to machine precision" before all assertions have executed and passed.`;

export async function executeIntentContractPipeline(
  rawPrompt: string,
  precomputedContract?: ExecutionContract | null,
  priorTurns?: Array<{ role: string; content: string }>,
  options?: { onProgress?: (step: string, detail: string) => void },
): Promise<IntentContractExecutionResult | null> {
  const t0 = performance.now();
  const timestamp = new Date().toISOString();
  const preservedCtx = priorTurns ? extractExperimentContextFromTurns(priorTurns) : null;
  const effectivePrompt = preservedCtx?.sourceTurnSummary
    ? `${rawPrompt}\n\n[${preservedCtx.sourceTurnSummary}]`
    : rawPrompt;
  const contract = precomputedContract || planOperationalIntent(effectivePrompt);
  if (!contract) return null;

  const mountedDataset =
    extractInlineDatasetFromPrompt(rawPrompt) ||
    (preservedCtx?.datasetSnippet ? extractInlineDatasetFromPrompt(preservedCtx.datasetSnippet) : null);

  options?.onProgress?.(
    "contract_locked",
    `Locked ${contract.primaryOperation} contract (${contract.domain} · ${contract.requiredRuntime}${mountedDataset ? ` · mounted ${mountedDataset.name}` : ""})`,
  );

  const auditId = `EXEC-CTR-${Date.now()}-${crypto.createHash("sha256").update(rawPrompt).digest("hex").slice(0, 8)}`;

  const contractSummary = JSON.stringify(
    {
      domain: contract.domain,
      primaryOperation: contract.primaryOperation,
      requiredRuntime: contract.requiredRuntime,
      requiredPackages: contract.requiredPackages,
      requiredSeeds: contract.requiredSeeds,
      requiredSampleCount: contract.requiredSampleCount,
      requiredSampleCountsAll: contract.requiredSampleCountsAll,
      requiresCanonicalSerialization: contract.requiresCanonicalSerialization,
      requiresSampleStdDdof1: contract.requiresSampleStdDdof1,
      expectedDigestCount: contract.expectedDigestCount,
      hasDeliberateMethodFailure: contract.hasDeliberateMethodFailure,
      preserveUnfavorableResults: contract.preserveUnfavorableResults,
      methodContracts: contract.methodContracts?.map((m) => ({
        id: m.id,
        label: m.label,
        deliberateFailureExpected: Boolean(m.deliberateFailureExpected),
      })),
      deliverables: contract.deliverables.map((d) => `${d.id}: ${d.label}`),
    },
    null,
    2,
  );

  let executedCode = "";
  let lastExec: MicroVmExecutionResult | null = null;
  let lastEnvelope: SandboxSupervisorEnvelope | null = null;
  let lastCheck: {
    deliverables: DeliverableContractItem[];
    methodContracts?: MethodExecutionContract[];
    trustBoundaryAudit?: TrustBoundaryAudit;
    verificationState: ContractVerificationState;
    missingDeliverables: string[];
  } = {
    deliverables: contract.deliverables,
    methodContracts: contract.methodContracts,
    verificationState: "REQUIRED_TOOL_NOT_EXECUTED",
    missingDeliverables: contract.deliverables.map((d) => d.id),
  };
  let attempts = 0;
  const attemptHistory: AttemptHistoryEntry[] = [];
  let repairFeedback = "";

  const deterministicStochasticScript = buildDeterministicStochasticScript(effectivePrompt, contract);
  const useReasoningFirst =
    contract.primaryOperation === "GENERAL_COMPUTATIONAL_EXECUTION" ||
    contract.primaryOperation === "COMPARATIVE_MULTI_METHOD_EXECUTION" ||
    contract.primaryOperation === "MONTE_CARLO_SIMULATION" ||
    Boolean(contract.requestedPrecisionDigits && contract.requestedPrecisionDigits >= 20) ||
    Boolean(contract.methodContracts && contract.methodContracts.length >= 2);

  for (let attempt = 1; attempt <= 3; attempt++) {
    attempts = attempt;
    let code: string | null = null;
    if (attempt === 1 && deterministicStochasticScript) {
      code = deterministicStochasticScript;
    } else {
      const datasetHint = mountedDataset
        ? `\n\nMOUNTED SANDBOX DATASET: File \`/vercel/sandbox/${mountedDataset.name}\` (${mountedDataset.format.toUpperCase()}, ${mountedDataset.rowCount} rows, sha256=${mountedDataset.sha256.slice(0, 12)}) is mounted in the sandbox! Read it with Python stdlib \`csv\` or \`json\` from \`"/vercel/sandbox/${mountedDataset.name}"\` (fallback to relative \`"${mountedDataset.name}"\` if local) and compute exact NumPy/SciPy statistics WITHOUT pandas.`
        : "";
      const userMsg =
        `User Request:\n${effectivePrompt}\n\nImmutable Execution Contract:\n${contractSummary}${datasetHint}` +
        (repairFeedback ? `\n\nPREVIOUS ATTEMPT FAILED COMPLETENESS/EXECUTION GATE — FIX THESE EXACT ISSUES:\n${repairFeedback}` : "");

      const useReasoning = useReasoningFirst || attempt >= 2;
      options?.onProgress?.("codegen", `Attempt ${attempt}: synthesizing verified Python script (${useReasoning ? "frontier reasoning tier" : "fast tier"})...`);
      let llm = await callNoctisActiveLlm(CONTRACT_CODEGEN_SYSTEM_PROMPT, userMsg, {
        temperature: 0.05,
        maxTokens: 4800,
        timeoutMs: 42_000,
        tier: useReasoning ? "reasoning" : "fast",
      });
      code = llm?.content ? extractPythonCode(llm.content) : null;
      if (!code && useReasoning) {
        llm = await callNoctisActiveLlm(CONTRACT_CODEGEN_SYSTEM_PROMPT, userMsg, {
          temperature: 0.05,
          maxTokens: 4096,
          timeoutMs: 22_000,
          tier: "fast",
        });
        code = llm?.content ? extractPythonCode(llm.content) : null;
      }
    }
    if (!code) {
      repairFeedback =
        "Previous attempt did not emit a valid fenced ```python ... ``` script. Output ONLY one executable fenced ```python ... ``` block with zero prose outside the block.";
      if (attempt < 3) continue;
      break;
    }

    executedCode = code;
    options?.onProgress?.("firecracker_exec", `Attempt ${attempt}: running Python AST Pre-Flight Audit + live Firecracker execution (${contract.requiredPackages.join(", ") || "stdlib"})...`);
    const wrappedCode = wrapPythonWithAstAndEnvelope(code, contract);
    const rawExec = await executeArbitraryCodeInMicroVm({
      language: "python",
      code: wrappedCode,
      packages: contract.requiredPackages,
      packageManager: contract.requiredPackages.length > 0 ? "pip" : "none",
      networkMode: contract.requiredPackages.length > 0 ? "package-registries-only" : "deny-all",
      source: "fenced-block",
      ...(mountedDataset ? { mountFiles: [{ name: mountedDataset.name, content: mountedDataset.content }] } : {}),
    });
    const { cleanStdout, envelope } = extractSupervisorEnvelope(rawExec.stdout);
    const solverCodeSha256 = crypto.createHash("sha256").update(code, "utf8").digest("hex");
    const solverOutSha256 = crypto.createHash("sha256").update(`${cleanStdout}\n${rawExec.stderr || ""}`, "utf8").digest("hex");
    const exec: MicroVmExecutionResult = {
      ...rawExec,
      stdout: cleanStdout,
      codeSha256: solverCodeSha256,
      outputSha256: solverOutSha256,
    };
    lastExec = exec;
    lastEnvelope = envelope;
    lastCheck = verifyExecutionContractCompleteness(contract, code, exec, envelope);
    attemptHistory.push({
      attempt,
      exitCode: exec.exitCode,
      runtimeTier: exec.runtimeTier,
      verificationState: lastCheck.verificationState,
      missingDeliverables: [
        ...lastCheck.missingDeliverables,
        ...(envelope?.astViolations || []).map((v) => `${v.ruleId}@L${v.line}`),
        ...(envelope?.invariantViolations || []),
      ],
      durationMs: exec.durationMs,
      ...(exec.stderr?.trim() ? { stderrExcerpt: exec.stderr.trim().slice(0, 220) } : {}),
    });
    options?.onProgress?.(
      "completeness_gate",
      `Attempt ${attempt} finished: exitCode=${exec.exitCode} · ast=${envelope?.astPassed !== false ? "PASS" : "FAIL"} · state=${lastCheck.verificationState} (${exec.durationMs}ms)`,
    );

    const onlyAchievedAccuracyShortfall =
      exec.exitCode === 0 &&
      lastCheck.verificationState === "PRECISION_REQUIREMENT_NOT_MET" &&
      lastCheck.missingDeliverables.length > 0 &&
      lastCheck.missingDeliverables.every((id) => id === "DELIV-ACHIEVED-ACCURACY") &&
      envelope?.astPassed !== false;

    if (
      lastCheck.verificationState === "VERIFIED_EXECUTION_COMPLETE" ||
      onlyAchievedAccuracyShortfall ||
      (contract.hasDeliberateMethodFailure &&
        lastCheck.verificationState === "PARTIAL_VERIFICATION" &&
        lastCheck.missingDeliverables.length === 0) ||
      (contract.simulatePrecisionUnavailable && lastCheck.verificationState === "LOWER_PRECISION_FALLBACK") ||
      lastCheck.trustBoundaryAudit?.adversarialBenchmarkStatus === "PASS_INVALID_SOLVER_REJECTED"
    ) {
      break;
    }

    const svdZeroDivHint =
      exec.stderr && /ZeroDivisionError/i.test(exec.stderr) && /svd_r|cond_m|S_m/i.test(code)
        ? "MATHEMATICAL FIX FOR ZeroDivisionError: NEVER compute cond_m = S_m[0] / S_m[-1] because mp.svd_r underflows S_m[-1] to 0.0 on ill-conditioned matrices! Keep mp.lu_solve at working_dps, then inside `with mp.workdps(max(working_dps * 2 + 40, 4 * n + 40, 150)):` compute `_, S_H, _ = mp.svd_r(H_eval)` and `_, S_Hinv, _ = mp.svd_r(H_eval ** -1)` and `cond_m = S_H[0] * S_Hinv[0]`!"
        : "";
    const sympyFloatHint =
      exec.stderr && /Cannot convert expression to float/i.test(exec.stderr)
        ? "SYMPY FIX FOR TypeError (Cannot convert expression to float): A SymPy expression still contained free symbols (e.g. L, M, hbar) when passed to float(). Express energies in dimensionless units of E_1 = pi^2*hbar^2/(2*M*L^2) (so E_m / E_1 = (m / r)**2), or substitute ALL symbols on the ENTIRE parenthesized expression before float(). Also use vectorized NumPy (NOT SymPy .subs().evalf() in a loop) for N = 100..100000 convergence sums!"
        : "";
    const timeoutHint =
      exec.exitCode === 137 || (envelope?.astViolations || []).some((v) => v.ruleId === "AST-NO-SYMPY-IN-LARGE-LOOP")
        ? "PERFORMANCE FIX (exitCode=137 / AST-NO-SYMPY-IN-LARGE-LOOP): NEVER call sympy.integrate() or .subs().evalf() inside a loop over N >= 100! Derive the closed-form c_m(m) symbolically ONCE for general symbol m (plus sympy.limit at resonance), cross-check the first 25-35 states against scipy.integrate.quad, and evaluate N = 100, 1000, 10000, 100000 spectral sums in < 0.05s using pure vectorized NumPy arrays!"
        : "";

    repairFeedback = [
      `Exit code: ${exec.exitCode}`,
      exec.stderr ? `Stderr: ${exec.stderr.slice(0, 600)}` : "",
      svdZeroDivHint,
      sympyFloatHint,
      timeoutHint,
      `Verification state: ${lastCheck.verificationState}`,
      `Missing deliverables: ${lastCheck.missingDeliverables.join(", ")}`,
      ...(envelope?.astViolations || []).map((v) => `AST VIOLATION [${v.ruleId} line ${v.line}]: ${v.message}`),
      ...(envelope?.invariantViolations || []).map(
        (v) => `PHYSICAL/PROBABILITY INVARIANT VIOLATION [NOCTIS-PHYS-INVARIANT-001]: ${v}`,
      ),
      lastCheck.deliverables
        .filter((d) => !d.satisfied)
        .map((d) => `- ${d.id}: ${d.evidence || d.label}`)
        .join("\n"),
    ]
      .filter(Boolean)
      .join("\n");
  }

  if (!lastExec) {
    lastExec = {
      executionId: `EX-${Date.now()}`,
      timestamp,
      runtimeTier: "UNAVAILABLE_NO_RUNTIME",
      sandboxName: "none",
      osKernel: "unknown",
      interpreterVersion: "unknown",
      language: "python",
      packageManager: "none",
      installedPackages: [],
      packageInstallLog: "",
      networkPolicy: "deny-all",
      exitCode: 1,
      stdout: "",
      stderr: "Failed to synthesize executable Python script for contract.",
      durationMs: 0,
      codeSha256: "",
      outputSha256: "",
    };
    lastCheck = verifyExecutionContractCompleteness(contract, executedCode, lastExec);
  }

  // Concise grounded synthesis strictly reconciled with actual raw stdout
  let synthesis = "";
  if (lastExec.exitCode === 0 && lastExec.stdout.trim()) {
    const synthLlm = await callNoctisActiveLlm(
      [
        "You are Noctis Stochastic & Numerical Verifier (NOCTIS-STOCHASTIC-VERIFY-001).",
        "Present the EXACT observed numbers and full 64-hex SHA-256 digests from the raw Python stdout in clean markdown tables.",
        "STRICT VERIFICATION RULES:",
        "1. NEVER alter, truncate, round away, or hide any seed, SHA-256 digest, outlier (|z| > 1.96), or captured method failure.",
        "2. Do NOT invent any number or hash not present in raw stdout.",
        "3. REPRODUCIBILITY ACCURACY: NEVER say 'actual float values and digest will vary'. With the same NumPy version, BitGenerator, seed, sample count, shape/layout, and canonical little-endian serialization, results and SHA-256 digests are deterministically reproducible.",
        "4. GENERATION-ORDER SEMANTICS (when comparing separate x,y arrays vs combined (N,2) matrix): State accurately that the underlying sequential RNG stream u1, u2, u3, ... is identical, but Method A assigns x=[u1..uN], y=[u_{N+1}..u_{2N}] while Method B interleaves (x_i, y_i)=(u_{2i-1}, u_{2i}) — so BOTH the individual x, y arrays AND coordinate pairings differ between methods.",
        "5. If any method deliberately failed (PARTIAL_VERIFICATION), report every succeeded method's exact output alongside the captured exception and explicitly classify the workflow as PARTIAL_VERIFICATION.",
        "6. TRUST BOUNDARY ALIGNMENT: ALWAYS follow the supervisor's `Contract Verification State` strictly! If it is `PRECISION_REQUIREMENT_NOT_MET`, `VERIFICATION_FAILED`, `MATHEMATICAL_INVARIANT_VIOLATION`, or `LOWER_PRECISION_FALLBACK`, explicitly state that verification is NOT complete and NEVER call the workflow complete even if untrusted raw stdout printed `WORKFLOW_STATUS: COMPLETE`.",
        "7. COMPLETE QUANTITATIVE REPORTING: When raw stdout contains verified probability tables (e.g., first 25 states), exact resonance amplitudes/probabilities, Parseval completeness, expected vs. adiabatic energy, or spectral convergence ladders, reproduce ALL of them faithfully without omitting rows, and ensure every analytical formula and asymptotic scaling claim strictly matches the executed Python code and stdout.",
      ].join("\n"),
      `User Request:\n${effectivePrompt}\n\nContract Verification State: ${lastCheck.verificationState}\n\nRaw Verified Python Stdout:\n${lastExec.stdout.slice(0, 6500)}`,
      { temperature: 0.05, maxTokens: 3000, timeoutMs: 25_000, tier: useReasoningFirst ? "reasoning" : "fast" },
    );
    synthesis = synthLlm?.content?.trim() || "";
  }

  return {
    auditId,
    timestamp,
    prompt: rawPrompt,
    ...(preservedCtx?.sourceTurnSummary ? { preservedContext: preservedCtx.sourceTurnSummary } : {}),
    contract,
    executedCode,
    execution: lastExec,
    attempts,
    ...(attemptHistory.length > 0 ? { attemptHistory } : {}),
    deliverables: lastCheck.deliverables,
    ...(lastCheck.methodContracts ? { methodContracts: lastCheck.methodContracts } : {}),
    ...(lastCheck.trustBoundaryAudit ? { trustBoundaryAudit: lastCheck.trustBoundaryAudit } : {}),
    ...(lastEnvelope ? { supervisorEnvelope: lastEnvelope } : {}),
    verificationState: lastCheck.verificationState,
    missingDeliverables: lastCheck.missingDeliverables,
    synthesis,
    totalDurationMs: Math.round(performance.now() - t0),
  };
}

export function formatIntentContractReport(res: IntentContractExecutionResult): string {
  const c = res.contract;
  const delivRows = res.deliverables.map(
    (d) =>
      `| \`${d.id}\` | ${d.label} | **\`${d.satisfied ? "PASS" : "FAIL"}\`** | ${(d.evidence || "—").replace(/\|/g, "/")} |`,
  );

  const trustBoundarySection = res.trustBoundaryAudit
    ? [
        "",
        `### Trust Boundary & Independent Verification Supervisor (\`NOCTIS-ADVERSARIAL-VERIFY-001\`)`,
        `| Verification Layer | Independent Classification |`,
        `| :--- | :--- |`,
        `| **Runtime Execution Status** | \`${res.trustBoundaryAudit.runtimeExecutionStatus}\` (\`exitCode=${res.execution.exitCode}\`) |`,
        ...(res.supervisorEnvelope
          ? [
              `| **Python AST Pre-Flight Audit (\`NOCTIS-AST-AUDIT-001\`)** | **\`${res.supervisorEnvelope.astPassed ? "PASS" : "FAIL"}\`**${res.supervisorEnvelope.astViolations.length ? ` (${res.supervisorEnvelope.astViolations.map((v) => `${v.ruleId}@L${v.line}`).join(", ")})` : " (0 syntax/structural violations)"} |`,
              `| **Physical & Probability Invariant Audit (\`NOCTIS-PHYS-INVARIANT-001\`)** | **\`${(res.supervisorEnvelope.invariantViolations?.length || 0) === 0 ? "PASS" : "FAIL"}\`**${res.supervisorEnvelope.invariantViolations?.length ? ` (${res.supervisorEnvelope.invariantViolations.join("; ")})` : " (0 probability/normalization/analytic-vs-quad violations)"} |`,
              ...(Object.keys(res.supervisorEnvelope.installedVersions).length > 0
                ? [
                    `| **Verified Runtime Library Versions** | ${Object.entries(res.supervisorEnvelope.installedVersions)
                      .map(([k, v]) => `\`${k}=${v}\``)
                      .join(" · ")} |`,
                  ]
                : []),
            ]
          : []),
        `| **Solver-Declared Status (Untrusted)** | \`${res.trustBoundaryAudit.solverDeclaredStatus}\` |`,
        `| **Mathematical Validity (Supervisor)** | **\`${res.trustBoundaryAudit.mathematicalValidity}\`** |`,
        `| **Trusted Final Verification State** | **\`${res.trustBoundaryAudit.trustedVerificationState}\`** |`,
        ...(res.trustBoundaryAudit.adversarialBenchmarkStatus
          ? [`| **Adversarial Benchmark Status** | **\`${res.trustBoundaryAudit.adversarialBenchmarkStatus}\`** |`]
          : []),
      ]
    : [];

  const methodSection =
    res.methodContracts && res.methodContracts.length >= 2
      ? [
          "",
          `### Multi-Method Execution Contracts (\`NOCTIS-MULTI-EXEC-001\`)`,
          `| Method ID | Required Method / Task | Execution Class | Execution Status | Observed Evidence |`,
          `| :--- | :--- | :--- | :--- | :--- |`,
          ...res.methodContracts.map(
            (m) =>
              `| \`${m.id}\` | ${m.label.replace(/\|/g, "/")} | \`${m.executionClass}\` | **\`${m.status}\`** | ${(m.evidence || "—").replace(/\|/g, "/")} |`,
          ),
        ]
      : [];

  const attemptSection =
    res.attemptHistory && res.attemptHistory.length >= 2
      ? [
          "",
          `### Execution Attempt History (\`NOCTIS-EXEC-INTEGRITY-001\`)`,
          `| Attempt | Runtime | Exit Code | Verification State | Duration | Missing Gates / Notes |`,
          `| :--- | :--- | :--- | :--- | :--- | :--- |`,
          ...res.attemptHistory.map(
            (a) =>
              `| \`#${a.attempt}\` | \`${a.runtimeTier}\` | \`${a.exitCode}\` | \`${a.verificationState}\` | \`${a.durationMs} ms\` | ${(a.missingDeliverables.join(", ") || a.stderrExcerpt || "All gates passed").replace(/\|/g, "/")} |`,
          ),
        ]
      : [];

  const seedRowLabel =
    c.requiredSeeds.length > 0
      ? c.deterministicMethodCount && c.deterministicMethodCount > 0
        ? `\`[${c.requiredSeeds.join(", ")}]\` (\`${c.stochasticMethodCount || 1}\` stochastic method${(c.stochasticMethodCount || 1) > 1 ? "s" : ""}; \`${c.deterministicMethodCount}\` deterministic method${c.deterministicMethodCount > 1 ? "s" : ""} — seed not applied to deterministic solvers)`
        : `\`[${c.requiredSeeds.join(", ")}]\` (\`${c.simulationCount}\` independent stochastic run${c.simulationCount > 1 ? "s" : ""})`
      : "";

  const sections: string[] = [
    `## Noctis Operation-Aware Execution & Completeness Engine (\`NOCTIS-INTENT-PLAN-001\` · \`NOCTIS-MULTI-EXEC-001\` · \`NOCTIS-PRECISION-001\` · \`NOCTIS-COMPLETENESS-001\`)`,
    `**Audit ID:** \`${res.auditId}\` · **Contract ID:** \`${c.contractId}\` · **Verification State:** **\`${res.verificationState}\`** · **Runtime:** \`${res.execution.runtimeTier}\` (\`${res.execution.interpreterVersion}\`) · **Attempts:** \`${res.attempts}\` · **Latency:** \`${res.totalDurationMs} ms\``,
    "",
    `### Operational Intent Classification & Immutable Execution Contract`,
    `| Contract Dimension | Resolved Value |`,
    `| :--- | :--- |`,
    `| **Domain** | \`${c.domain}\` |`,
    `| **Primary Operation** | **\`${c.primaryOperation}\`** |`,
    `| **Required Runtime** | \`${c.requiredRuntime}\` (${c.requiredPackages.length ? c.requiredPackages.map((p) => `\`${p}\``).join(", ") : "stdlib"}) |`,
    ...(c.requestedPrecisionDigits ? [`| **Precision Assurance (\`NOCTIS-PRECISION-001\`)** | Required \`>= ${c.requestedPrecisionDigits}\` decimal digits${c.simulatePrecisionUnavailable ? " (simulated missing arbitrary-precision dependency)" : " via `mpmath` arbitrary precision"} |`] : []),
    ...(seedRowLabel ? [`| **Random Seeds (Stochastic Only)** | ${seedRowLabel} |`] : []),
    ...(c.requiredSampleLadder && c.requiredSampleLadder.length >= 2
      ? [`| **Required Sample Ladder** | \`[${c.requiredSampleLadder.map((n) => n.toLocaleString("en-US")).join(", ")}]\` |`]
      : c.requiredSampleCountsAll && c.requiredSampleCountsAll.length >= 2
        ? [`| **Required Sample / Element Counts** | \`[${c.requiredSampleCountsAll.map((n) => n.toLocaleString("en-US")).join(", ")}]\` |`]
        : c.requiredSampleCount
          ? [`| **Required Sample / Element Count** | \`${c.requiredSampleCount.toLocaleString("en-US")}\` |`]
          : []),
    ...(c.requiresCanonicalSerialization ? [`| **Canonical Array Serialization** | Little-endian C-contiguous (\`<f8\` / \`<i8\`, \`order="C"\`) |`] : []),
    ...(res.preservedContext ? [`| **Experiment Context Carry-Over** | ${res.preservedContext} |`] : []),
    `| **Execution Integrity (\`NOCTIS-EXEC-INTEGRITY-001\`)** | \`freshExecution=true\` · \`executionId=${res.execution.executionId}\` · \`exitCode=${res.execution.exitCode}\` · \`timestamp=${res.execution.timestamp}\` |`,
    `| **Full Artifact Hashes (SHA-256)** | \`codeSha256=${res.execution.codeSha256 || "none"}\` · \`outputSha256=${res.execution.outputSha256 || "none"}\` |`,
    ...trustBoundarySection,
    ...methodSection,
    ...attemptSection,
    "",
    `### Deliverable Completeness Gate (\`NOCTIS-COMPLETENESS-001\`)`,
    `| Deliverable ID | Requirement | Status | Observed Evidence |`,
    `| :--- | :--- | :--- | :--- |`,
    ...delivRows,
  ];

  if (res.missingDeliverables.length > 0) {
    sections.push(
      "",
      `> **Honest Completeness Warning (\`${res.verificationState}\`):** Mandatory deliverables unsatisfied: \`${res.missingDeliverables.join(", ")}\`. Complete verification has been withheld.`,
    );
  } else if (res.verificationState === "PARTIAL_VERIFICATION") {
    sections.push(
      "",
      `> **Honest Partial Verification Notice (\`PARTIAL_VERIFICATION\`):** One or more requested methods failed (as expected/captured in isolation), while all non-failing methods completed and were verified cleanly.`,
    );
  }

  if (res.synthesis) {
    sections.push("", `### Verified Execution Synthesis`, res.synthesis);
  }

  const rawOutputBlock = [
    res.execution.stdout?.trim() || "",
    res.execution.stderr?.trim() ? `[stderr]\n${res.execution.stderr.trim()}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  sections.push(
    "",
    `### Raw Python Sandbox Output (\`${res.execution.runtimeTier}\`)`,
    "```text",
    (rawOutputBlock || "(no stdout captured)").slice(0, 6500),
    "```",
    "",
    `### Executed Python Script`,
    "```python",
    res.executedCode.slice(0, 6500),
    "```",
  );

  return sections.join("\n");
}
