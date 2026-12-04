/**
 * ============================================================================
 * NOCTIS UNIVERSAL SEMANTIC TASK COMPILER (NOCTIS-TASK-COMPILER-001)
 * ============================================================================
 * Pillar 1 of Zero-Adjustment Architectural Maturity:
 *   When fast deterministic rules in `classifySmartAutoTool` do not match an
 *   unseen prompt, this semantic compiler inspects candidate computational
 *   prompts once via a strict JSON schema (< 600 ms) and compiles ANY arbitrary
 *   computational, numerical, algorithmic, statistical, or verification request
 *   into an immutable `ExecutionContract` — eliminating regex-by-regex patching.
 *
 * Strict Non-Hijack Guardrails:
 *   - Zero overhead (< 0.1 ms) on greetings, conceptual explanations, clinical
 *     triage, RMF/CVE compliance, interactive HTML/SVG builds, MCQs, and pure
 *     code-completion stubs (e.g. HumanEval).
 */

import crypto from "node:crypto";
import { callNoctisActiveLlm } from "./noctis-sovereign-llm.server.ts";
import { detectEvidenceGuardSignals } from "./noctis-evidence-guard.server.ts";
import type {
  DeliverableContractItem,
  ExecutionContract,
  MethodExecutionClass,
  MethodExecutionContract,
  OperationalDomain,
  PrimaryOperationType,
} from "./noctis-intent-contract.server.ts";

export interface CompiledTaskMethod {
  id: string;
  label: string;
  executionClass: MethodExecutionClass;
  verifyToken: string;
  deliberateFailureExpected?: boolean;
}

export interface CompiledTaskSpec {
  needsExecution: boolean;
  reason: string;
  domain: OperationalDomain;
  primaryOperation: PrimaryOperationType;
  packages: string[];
  precisionDigits: number | null;
  seeds: number[];
  sampleCounts: number[];
  requiresSampleStdDdof1: boolean;
  requiresCanonicalSerialization: boolean;
  expectedDigestCount: number;
  requiresExactRationalInputs: boolean;
  isAdversarialNegativeTest: boolean;
  methods: CompiledTaskMethod[];
  mathematicalInvariants: string[];
}

const APPROVED_PACKAGES = new Set([
  "numpy",
  "scipy",
  "mpmath",
  "sympy",
  "statsmodels",
  "scikit-learn",
  "networkx",
]);

const VALID_DOMAINS = new Set<OperationalDomain>([
  "QUANTITATIVE_FINANCE",
  "PHYSICS_ENGINEERING",
  "STATISTICS_STOCHASTIC",
  "MATHEMATICS_NUMERICAL",
  "SOFTWARE_ENGINEERING",
  "GENERAL_COMPUTATION",
]);

const VALID_OPERATIONS = new Set<PrimaryOperationType>([
  "MONTE_CARLO_SIMULATION",
  "NUMERICAL_INTEGRATION_ODE",
  "BOOTSTRAP_RESAMPLING",
  "PROPERTY_BASED_TESTING",
  "DATA_ANALYSIS_DATASET",
  "INDEPENDENT_NUMERICAL_VERIFICATION",
  "GENERAL_COMPUTATIONAL_EXECUTION",
  "COMPARATIVE_MULTI_METHOD_EXECUTION",
  "ADVERSARIAL_VERIFICATION_BENCHMARK",
]);

const VALID_METHOD_CLASSES = new Set<MethodExecutionClass>([
  "DETERMINISTIC_ADAPTIVE",
  "DETERMINISTIC_FIXED_GRID",
  "SEEDED_STOCHASTIC",
  "DETERMINISTIC_ALGEBRAIC",
  "CONTROLLED_FAILURE",
]);

const CLINICAL_VETO_RE =
  /\b(?:patient|years?-old|\byo\b|\by\/o\b|triage|resuscitation|chest\s+pain|bp\s+\d{2,3}\/\d{2,3}|hr\s+\d{2,3}|spo2|troponin|ecg|ekg|sepsis|stemi|myocardial|hyperkalemia|creatinine|egfr)\b/i;

const INTERACTIVE_HTML_VETO_RE =
  /\b(?:build|create|make|design|generate|write)\b[\s\S]{0,60}\b(?:html|html5|svg|web\s*page|webpage|website|landing\s+page|dashboard|kanban|widget|workflow\s+editor|browser\s+application|functional\s+local\s+prototype|interactive\s+visualization|stability\s+lab|queue\s+simulator)\b/i;

const RMF_CVE_VETO_RE =
  /\b(?:nist\s+sp\s*800-53|800-53|poa&m|poam|fedramp|oscal|cve-\d{4}-\d{4,7}|cisa\s+kev|dodi\s*8510|icd\s*503)\b/i;

/**
 * Ultra-fast (< 0.1 ms) pre-filter deciding whether an unmatched prompt is a
 * plausible candidate for real Python computational execution. Keeps casual
 * chat, conceptual questions, MCQs, and safety-vetoed domains at 0 ms overhead.
 */
export function shouldInvokeTaskCompiler(rawPrompt: string): boolean {
  const q = String(rawPrompt || "").trim();
  if (q.length < 30 || q.length > 6000) return false;
  if (q.startsWith("/")) return false;
  if (CLINICAL_VETO_RE.test(q) || INTERACTIVE_HTML_VETO_RE.test(q) || RMF_CVE_VETO_RE.test(q)) {
    return false;
  }
  if (detectEvidenceGuardSignals(q).length > 0) return false;

  // Guardrail 0: NEVER compile or execute code when the user explicitly forbids code execution
  if (
    /\b(?:do\s+not|don'?t|never|without|no)\s+(?:execute|run|running|executing)\s+(?:any\s+)?(?:code|python|scripts?|sandbox|computations?)\b/i.test(
      q,
    ) ||
    /\bwithout\s+(?:using\s+|executing\s+|running\s+|any\s+)?(?:code|python|scripts?)\b/i.test(q)
  ) {
    return false;
  }

  // Never hijack multiple-choice benchmark questions (ARC / GPQA / MMLU)
  if (/(?:^|\n)\s*[A-D][).]\s+\S+[\s\S]{0,300}\n\s*[B-D][).]\s+\S+/m.test(q)) {
    return false;
  }

  // Never hijack fenced code-completion stubs (e.g., HumanEval) without execution demand
  if (
    /```(?:python|py)?\s*\n(?:from\s+\w+\s+import|import\s+\w+|def\s+\w+\s*\()/i.test(q) &&
    !/\b(?:execute|run\s+(?:this|the)|actual\s+(?:python\s+)?stdout|raw\s+stdout|sha-?256|benchmark)\b/i.test(q)
  ) {
    return false;
  }

  // Never hijack pure conceptual / explanatory / creative prompts with no numeric execution signal
  if (
    /^(?:explain|what\s+is|define|why\s+does|how\s+does|summarize|translate|rewrite|write\s+a\s+(?:story|poem|email|essay|letter|blog))\b/i.test(
      q,
    ) &&
    !/\b(?:execute|run\s+(?:a|the|\d+)|simulate|compute\s+in\s+python|benchmark|stdout|sha-?256|seed\s+\d+)\b/i.test(q)
  ) {
    return false;
  }

  // Must exhibit at least one clear computational / numerical / algorithmic execution signal
  const hasComputeAction =
    /\b(?:execute|simulate|benchmark|compute|calculate|solve|estimate|generate|sample|verify|compare|fit|optimize|factor|invert|transform|convolve|cluster|interpolat\w*|minim\w*|maxim\w*|hash)\b/i.test(
      q,
    );
  const hasQuantitativeObject =
    /\b(?:python|numpy|scipy|mpmath|sympy|statsmodels|scikit|networkx|matrix|matrices|vector|array|tensor|polynomial|eigen\w*|svd|qr\b|cholesky|lu\b|fft|dft|wavelet|signal|ode|pde|markov|mcmc|gibbs|metropolis|kalman|spline|interpolat\w*|regression|distribution|quantile|percentile|bootstrap|permutation\s+test|chi-?square|anova|kruskal|mann-?whitney|kolmogorov|sha-?256|md5|crc32|graph|shortest\s+path|dijkstra|prime\s+factors?|modular|precision|digits?|decimals?|stdout|seed\s+\d+|\d{3,})\b/i.test(
      q,
    );

  return hasComputeAction && hasQuantitativeObject;
}

const TASK_COMPILER_SYSTEM_PROMPT = `You are Noctis Universal Semantic Task Compiler (NOCTIS-TASK-COMPILER-001).
Analyze the user's prompt and decide whether answering it faithfully requires REAL Python computational execution (not just conceptual explanation or closed-form prose).

Return ONLY a single raw JSON object (no markdown fences, no commentary) matching this exact schema:
{
  "needsExecution": boolean,
  "reason": "brief 1-sentence reason",
  "domain": "QUANTITATIVE_FINANCE" | "PHYSICS_ENGINEERING" | "STATISTICS_STOCHASTIC" | "MATHEMATICS_NUMERICAL" | "SOFTWARE_ENGINEERING" | "GENERAL_COMPUTATION",
  "primaryOperation": "GENERAL_COMPUTATIONAL_EXECUTION" | "COMPARATIVE_MULTI_METHOD_EXECUTION" | "MONTE_CARLO_SIMULATION" | "NUMERICAL_INTEGRATION_ODE" | "BOOTSTRAP_RESAMPLING" | "PROPERTY_BASED_TESTING" | "DATA_ANALYSIS_DATASET" | "INDEPENDENT_NUMERICAL_VERIFICATION" | "ADVERSARIAL_VERIFICATION_BENCHMARK",
  "packages": ["numpy", "scipy", "mpmath", "sympy", "statsmodels", "scikit-learn", "networkx"],
  "precisionDigits": number | null,
  "seeds": number[],
  "sampleCounts": number[],
  "requiresSampleStdDdof1": boolean,
  "requiresCanonicalSerialization": boolean,
  "expectedDigestCount": number,
  "requiresExactRationalInputs": boolean,
  "isAdversarialNegativeTest": boolean,
  "methods": [
    {
      "id": "UPPER_SNAKE_ID",
      "label": "Human readable method description",
      "executionClass": "DETERMINISTIC_ADAPTIVE" | "DETERMINISTIC_FIXED_GRID" | "SEEDED_STOCHASTIC" | "DETERMINISTIC_ALGEBRAIC" | "CONTROLLED_FAILURE",
      "verifyToken": "short plain alphanumeric token expected in stdout for this method",
      "deliberateFailureExpected": false
    }
  ],
  "mathematicalInvariants": ["short invariant strings, e.g. '0 <= probability <= 1'"]
}

STRICT RULES:
1. Set needsExecution=false for conceptual questions, opinion/advice questions, writing tasks, history/trivia, or pure code-writing questions that do NOT ask for actual computed numbers/outputs.
2. Set needsExecution=true when the user asks to actually execute/run/simulate/compute/benchmark/verify numerical arrays, random sampling, linear algebra, signal processing, differential equations, optimization, statistical tests on data, cryptographic digests, or arbitrary-precision calculations.
3. ONLY include packages actually needed from the allowlist: numpy, scipy, mpmath, sympy, statsmodels, scikit-learn, networkx.
4. Set precisionDigits to an integer >= 20 ONLY if the user explicitly requests high/arbitrary precision (e.g. 50/60/100 digits). Otherwise null.
5. Set requiresCanonicalSerialization=true ONLY if hashing arrays/matrices or explicitly mentioning little-endian / C-order serialization.
6. Populate methods[] with >= 2 entries ONLY if the user asks to compare/run multiple distinct methods or independent tasks.`;

export function parseCompiledTaskSpec(raw: string): CompiledTaskSpec | null {
  if (!raw || !raw.trim()) return null;
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start < 0 || end <= start) return null;

  try {
    const obj = JSON.parse(cleaned.slice(start, end + 1)) as Record<string, unknown>;
    if (typeof obj.needsExecution !== "boolean") return null;

    const domain = VALID_DOMAINS.has(obj.domain as OperationalDomain)
      ? (obj.domain as OperationalDomain)
      : "GENERAL_COMPUTATION";
    const primaryOperation = VALID_OPERATIONS.has(obj.primaryOperation as PrimaryOperationType)
      ? (obj.primaryOperation as PrimaryOperationType)
      : "GENERAL_COMPUTATIONAL_EXECUTION";
    const packages = Array.isArray(obj.packages)
      ? [...new Set(obj.packages.map((p) => String(p).trim().toLowerCase()).filter((p) => APPROVED_PACKAGES.has(p)))]
      : [];
    const precisionDigits =
      typeof obj.precisionDigits === "number" &&
      Number.isInteger(obj.precisionDigits) &&
      obj.precisionDigits >= 20 &&
      obj.precisionDigits <= 2000
        ? obj.precisionDigits
        : null;
    const seeds = Array.isArray(obj.seeds)
      ? [...new Set(obj.seeds.map((s) => Number(s)).filter((n) => Number.isInteger(n) && n >= 0 && n <= 2_147_483_647))]
      : [];
    const sampleCounts = Array.isArray(obj.sampleCounts)
      ? [...new Set(obj.sampleCounts.map((s) => Number(s)).filter((n) => Number.isInteger(n) && n >= 10 && n <= 100_000_000))]
      : [];
    const rawMethods = Array.isArray(obj.methods) ? obj.methods : [];
    const methods: CompiledTaskMethod[] = rawMethods
      .slice(0, 6)
      .map((m, idx) => {
        const rec = (m && typeof m === "object" ? m : {}) as Record<string, unknown>;
        const id = String(rec.id || `METHOD-${idx + 1}`)
          .toUpperCase()
          .replace(/[^A-Z0-9_-]/g, "_")
          .slice(0, 32);
        const label = String(rec.label || `Method ${idx + 1}`).slice(0, 100);
        const executionClass = VALID_METHOD_CLASSES.has(rec.executionClass as MethodExecutionClass)
          ? (rec.executionClass as MethodExecutionClass)
          : "DETERMINISTIC_ALGEBRAIC";
        const verifyToken = String(rec.verifyToken || id)
          .replace(/[^a-zA-Z0-9 _.-]/g, "")
          .trim()
          .slice(0, 40);
        return {
          id,
          label,
          executionClass,
          verifyToken: verifyToken || id,
          deliberateFailureExpected: Boolean(rec.deliberateFailureExpected),
        };
      })
      .filter((m) => m.id.length >= 2);

    const mathematicalInvariants = Array.isArray(obj.mathematicalInvariants)
      ? obj.mathematicalInvariants.map((s) => String(s).trim()).filter(Boolean).slice(0, 6)
      : [];

    return {
      needsExecution: obj.needsExecution,
      reason: String(obj.reason || "Semantic task compiler classification").slice(0, 200),
      domain,
      primaryOperation: methods.length >= 2 ? "COMPARATIVE_MULTI_METHOD_EXECUTION" : primaryOperation,
      packages,
      precisionDigits,
      seeds,
      sampleCounts,
      requiresSampleStdDdof1: Boolean(obj.requiresSampleStdDdof1),
      requiresCanonicalSerialization: Boolean(obj.requiresCanonicalSerialization),
      expectedDigestCount:
        typeof obj.expectedDigestCount === "number" && obj.expectedDigestCount > 0
          ? Math.min(8, Math.floor(obj.expectedDigestCount))
          : 0,
      requiresExactRationalInputs: Boolean(obj.requiresExactRationalInputs),
      isAdversarialNegativeTest: Boolean(obj.isAdversarialNegativeTest),
      methods,
      mathematicalInvariants,
    };
  } catch {
    return null;
  }
}

export function buildExecutionContractFromCompiledSpec(
  prompt: string,
  spec: CompiledTaskSpec,
): ExecutionContract | null {
  if (!spec.needsExecution) return null;

  const requiredPackages = [...spec.packages];
  if (spec.precisionDigits && spec.precisionDigits >= 20 && !requiredPackages.includes("mpmath")) {
    requiredPackages.push("mpmath");
  }
  const requiredRuntime: ExecutionContract["requiredRuntime"] = requiredPackages.includes("statsmodels")
    ? "PYTHON_STATSMODELS"
    : requiredPackages.includes("mpmath")
      ? "PYTHON_MPMATH"
      : requiredPackages.includes("scipy")
        ? "PYTHON_SCIPY"
        : requiredPackages.includes("numpy")
          ? "PYTHON_NUMPY"
          : "PYTHON_STANDARD";

  const methodContracts: MethodExecutionContract[] =
    spec.methods.length >= 2
      ? spec.methods.map((m) => ({
          id: m.id,
          label: m.label,
          executionClass: m.executionClass,
          verifyPattern: m.verifyToken.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
          deliberateFailureExpected: m.deliberateFailureExpected,
          status: "PENDING",
        }))
      : [];

  const deliverables: DeliverableContractItem[] = [
    { id: "DELIV-PYTHON-EXEC", label: "Real Python Execution (exitCode = 0)", required: true, satisfied: false },
  ];

  for (const seed of spec.seeds) {
    deliverables.push({
      id: `DELIV-SEED-${seed}`,
      label: `Independent Execution with Seed ${seed}`,
      required: true,
      satisfied: false,
    });
  }
  if (spec.sampleCounts.length > 0) {
    deliverables.push({
      id: "DELIV-SAMPLE-COUNT",
      label: `Exact Sample / Element Count(s) (${spec.sampleCounts.map((n) => n.toLocaleString("en-US")).join(", ")})`,
      required: true,
      satisfied: false,
    });
  }
  if (spec.requiresSampleStdDdof1) {
    deliverables.push({
      id: "DELIV-SAMPLE-STD-DDOF1",
      label: "Sample Standard Deviation Strictly Using ddof=1",
      required: true,
      satisfied: false,
    });
  }
  if (spec.requiresCanonicalSerialization) {
    deliverables.push({
      id: "DELIV-CANONICAL-SERIALIZATION",
      label: "Canonical Little-Endian C-Contiguous Array Serialization (<f8/<i8)",
      required: true,
      satisfied: false,
    });
  }
  if (spec.expectedDigestCount > 0) {
    deliverables.push({
      id: "DELIV-ARRAY-SHA256",
      label:
        spec.expectedDigestCount > 1
          ? `At Least ${spec.expectedDigestCount} Distinct 64-Hex SHA-256 Digests in Stdout`
          : "Full 64-Hex SHA-256 Digest in Stdout",
      required: true,
      satisfied: false,
    });
  }
  if (spec.precisionDigits && spec.precisionDigits >= 20) {
    deliverables.push(
      {
        id: "DELIV-REQUESTED-PRECISION",
        label: `Arbitrary Working Precision Configured (>= ${spec.precisionDigits} decimal digits via mpmath)`,
        required: true,
        satisfied: false,
      },
      {
        id: "DELIV-HIGH-PRECISION-REFERENCE",
        label: `High-Precision Output Printed to >= ${spec.precisionDigits} Decimal Digits`,
        required: true,
        satisfied: false,
      },
      {
        id: "DELIV-PRECISION-PRESERVATION",
        label: "Precision Preserved End-to-End (Zero float(mp.*) Downgrades)",
        required: true,
        satisfied: false,
      },
    );
  }
  if (spec.requiresExactRationalInputs) {
    deliverables.push({
      id: "DELIV-EXACT-RATIONAL-INPUTS",
      label: "Canonical Exact Rational Input Construction (Python Fraction)",
      required: true,
      satisfied: false,
    });
  }
  for (const mc of methodContracts) {
    deliverables.push({
      id: `DELIV-${mc.id}`,
      label: `${mc.label} [${mc.executionClass}]`,
      required: true,
      satisfied: false,
    });
  }
  deliverables.push({
    id: "DELIV-RAW-STDOUT",
    label: "Actual Unmodified Python Stdout Captured",
    required: true,
    satisfied: false,
  });

  const stochasticMethodCount = methodContracts.filter((m) => m.executionClass === "SEEDED_STOCHASTIC").length;
  const deterministicMethodCount = methodContracts.filter(
    (m) =>
      m.executionClass === "DETERMINISTIC_ADAPTIVE" ||
      m.executionClass === "DETERMINISTIC_FIXED_GRID" ||
      m.executionClass === "DETERMINISTIC_ALGEBRAIC",
  ).length;

  const contractId = `CTR-SEM-${Date.now()}-${crypto.createHash("sha256").update(prompt).digest("hex").slice(0, 8)}`;

  return {
    contractId,
    createdAt: new Date().toISOString(),
    domain: spec.domain,
    primaryOperation: spec.primaryOperation,
    requiredRuntime,
    requiredPackages,
    requiredSeeds: spec.seeds,
    requiredSampleCount: spec.sampleCounts[0] ?? null,
    ...(spec.sampleCounts.length > 0 ? { requiredSampleCountsAll: spec.sampleCounts } : {}),
    simulationCount: stochasticMethodCount > 0 ? stochasticMethodCount : Math.max(1, spec.seeds.length),
    stochasticMethodCount,
    deterministicMethodCount,
    preserveUnfavorableResults: true,
    forbidClosedFormSubstitution: true,
    requiresCanonicalSerialization: spec.requiresCanonicalSerialization,
    requiresSampleStdDdof1: spec.requiresSampleStdDdof1,
    expectedDigestCount: spec.expectedDigestCount,
    requiresExactRationalConstruction: spec.requiresExactRationalInputs,
    hasDeliberateMethodFailure: methodContracts.some((m) => m.deliberateFailureExpected),
    hasFalseVerificationResistanceTest: spec.isAdversarialNegativeTest,
    ...(spec.precisionDigits ? { requestedPrecisionDigits: spec.precisionDigits } : {}),
    ...(methodContracts.length >= 2 ? { methodContracts } : {}),
    deliverables,
  };
}

/**
 * End-to-end Semantic Task Compiler entry point for unseen computational prompts.
 * Returns null cleanly (never blocks chat) if the prompt does not require Python execution.
 */
export async function compileUnseenTaskSpecToContract(
  rawPrompt: string,
): Promise<ExecutionContract | null> {
  if (!shouldInvokeTaskCompiler(rawPrompt)) return null;

  try {
    const llm = await callNoctisActiveLlm(TASK_COMPILER_SYSTEM_PROMPT, rawPrompt, {
      temperature: 0,
      maxTokens: 700,
      timeoutMs: 7_500,
      tier: "fast",
    });
    if (!llm?.content) return null;
    const spec = parseCompiledTaskSpec(llm.content);
    if (!spec || !spec.needsExecution) return null;
    return buildExecutionContractFromCompiledSpec(rawPrompt, spec);
  } catch {
    return null;
  }
}
