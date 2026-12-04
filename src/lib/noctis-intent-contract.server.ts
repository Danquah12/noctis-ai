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
  | "INDEPENDENT_NUMERICAL_VERIFICATION";

export type ContractVerificationState =
  | "VERIFIED_EXECUTION_COMPLETE"
  | "PARTIAL_VERIFICATION"
  | "INCORRECT_OPERATION_ROUTING"
  | "REQUIRED_TOOL_NOT_EXECUTED"
  | "MANDATORY_DELIVERABLE_MISSING"
  | "EXECUTION_CONTRACT_VIOLATION"
  | "SIMULATION_NOT_EXECUTED"
  | "SAMPLE_COUNT_MISMATCH"
  | "RANDOM_SEED_MISMATCH"
  | "STATISTICAL_EVIDENCE_MISSING";

export interface DeliverableContractItem {
  id: string;
  label: string;
  required: boolean;
  satisfied: boolean;
  evidence?: string;
}

export interface ExecutionContract {
  contractId: string;
  createdAt: string;
  domain: OperationalDomain;
  primaryOperation: PrimaryOperationType;
  requiredRuntime: "PYTHON_NUMPY" | "PYTHON_SCIPY" | "PYTHON_STANDARD";
  requiredPackages: string[];
  requiredSeeds: number[];
  requiredSampleCount: number | null;
  requiredSampleLadder?: number[];
  simulationCount: number;
  preserveUnfavorableResults: boolean;
  forbidClosedFormSubstitution: boolean;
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
  deliverables: DeliverableContractItem[];
  verificationState: ContractVerificationState;
  missingDeliverables: string[];
  synthesis: string;
  totalDurationMs: number;
}

function extractIntegerSeeds(q: string): number[] {
  const seeds: number[] = [];
  const add = (n: number) => {
    if (Number.isInteger(n) && n >= 0 && n <= 1_000_000_000 && !seeds.includes(n)) seeds.push(n);
  };

  // Pattern 1: "seeds 42, 123 and 999" or "seeds = [42, 123, 999]"
  const multiM = q.match(/\bseeds?\s*(?:=|of|is|:)?\s*\[?\s*(\d+(?:\s*(?:,|and|&)\s*\d+)*)\s*\]?/i);
  if (multiM?.[1]) {
    for (const num of multiM[1].match(/\d+/g) || []) add(parseInt(num, 10));
  }
  // Pattern 2: "default_rng(42)" or "SeedSequence(2026)"
  for (const m of q.matchAll(/(?:default_rng|SeedSequence)\(\s*(\d+)\s*\)/gi)) {
    if (m[1]) add(parseInt(m[1], 10));
  }
  return seeds;
}

function extractSampleCount(q: string): number | null {
  const m =
    q.match(
      /\b(\d{1,3}(?:,\d{3})+|\d{3,8})[-\s]*(?:path|paths|simulat\w*|bootstrap\s+resamples?|resamples?|randomized\s+[\w-]+\s+tests?|tests?|intervals?|(?:(?:uniform|standard\s+normal)\s+)?(?:random\s+)?(?:points?|samples?)|trials?)\b/i,
    ) ||
    q.match(/\bwith\s+(\d{1,3}(?:,\d{3})+|\d{3,8})\s+(?:intervals?|paths?|resamples?|samples?|points?|trials?|tests?)\b/i);
  if (!m?.[1]) return null;
  const n = parseInt(m[1].replace(/,/g, ""), 10);
  return Number.isFinite(n) && n > 0 ? n : null;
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
 * Centralized Operation-Aware Intent Planner (NOCTIS-INTENT-PLAN-001).
 * Returns an immutable ExecutionContract whenever the prompt explicitly demands
 * executable Python simulation, numerical integration/ODE, bootstrap resampling,
 * property-based testing, or multi-method independent numerical verification.
 */
export function planOperationalIntent(rawPrompt: string): ExecutionContract | null {
  const q = String(rawPrompt || "").trim();
  if (q.length < 24 || q.length > 5000) return null;

  const isMonteCarlo =
    (/\b(?:monte\s+carlo|mc\s+simulat\w*|antithetic\s+variates?|control[- ]?variate|seedsequence|\d{1,3}(?:,\d{3})*[-\s]*path\s+simulat\w*|standard\s+normal\s+samples?|uniform\s+random\s+points?)\b/i.test(
      q,
    ) &&
      /\b(?:execute|run|simulate|generate|python|numpy|default_rng|seed|seedsequence|paths?|standard\s+error|confidence\s+interval|sha-?256|estimate\s+pi|do\s+not\s+substitute|stdout)\b/i.test(
        q,
      )) ||
    (/\bestimate\s+pi\b/i.test(q) && /\b(?:random\s+points?|monte\s+carlo|default_rng|seed)\b/i.test(q));

  const isBootstrap =
    /\b(?:bootstrap\s+resampl\w*|resamples?\s+of\s+the\s+dataset|bootstrap\s+mean)\b/i.test(q) &&
    /\b(?:execute|run|numpy|default_rng|seed|python|actual\s+execution|confidence\s+interval|\d{1,3}(?:,\d{3})*)\b/i.test(q);

  const isNumericalOdeOrQuad =
    /\b(?:scipy\.integrate|solve_ivp|integrate\.quad|simpson'?s?\s+rule|rk45|numerically\s+solve[\s\S]{0,60}(?:oscillator|ode|motion|differential)|execute\s+numerical\s+integration|execute\s+the\s+solver)\b/i.test(
      q,
    );

  const isPropertyBasedTests =
    /\b(?:property[- ]?based\s+tests?|randomized[\s\w-]{0,30}tests?)\b/i.test(q) &&
    /\b(?:execute|run|python|passed\s+and\s+failed|test\s+counts?|do\s+not\s+return\s+only)\b/i.test(q);

  const inlineDataset = extractInlineDatasetFromPrompt(q);
  const isDatasetAnalysis = Boolean(inlineDataset);

  if (!isMonteCarlo && !isBootstrap && !isNumericalOdeOrQuad && !isPropertyBasedTests && !isDatasetAnalysis) {
    return null;
  }

  let primaryOperation: PrimaryOperationType = "MONTE_CARLO_SIMULATION";
  let domain: OperationalDomain = "GENERAL_COMPUTATION";
  if (isMonteCarlo) {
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
  } else {
    primaryOperation = /\b(?:analytically|analytical[\s\S]{0,40}numerical|residuals?)\b/i.test(q)
      ? "INDEPENDENT_NUMERICAL_VERIFICATION"
      : "NUMERICAL_INTEGRATION_ODE";
    domain = /\b(?:oscillator|mass|damping|spring|energy\s+decay|velocity|displacement|physics)\b/i.test(q)
      ? "PHYSICS_ENGINEERING"
      : "MATHEMATICS_NUMERICAL";
  }

  const requiredSeeds = extractIntegerSeeds(q);
  const sampleLadder = extractSampleLadder(q);
  const requiredSampleCount = sampleLadder.length > 0 ? sampleLadder[sampleLadder.length - 1]! : extractSampleCount(q);
  const needsScipy = /\b(?:scipy|solve_ivp|integrate\.quad|simpson|p-?value|linregress|pearsonr|t-?test)\b/i.test(q);
  const needsNumpy =
    needsScipy ||
    isDatasetAnalysis ||
    /\b(?:numpy|default_rng|seedsequence|monte\s+carlo|bootstrap|float64)\b/i.test(q);
  const requiredPackages = needsScipy ? ["numpy", "scipy"] : needsNumpy ? ["numpy"] : [];
  const requiredRuntime: ExecutionContract["requiredRuntime"] = needsScipy
    ? "PYTHON_SCIPY"
    : needsNumpy
      ? "PYTHON_NUMPY"
      : "PYTHON_STANDARD";

  const preserveUnfavorableResults = /\b(?:do\s+not\s+rerun|discard\s+unfavorable|preserve\s+(?:all|every)|independent)\b/i.test(q);
  const forbidClosedFormSubstitution = /\b(?:do\s+not\s+substitute|do\s+not\s+return\s+(?:only|theoretical)|actual\s+execution|actual\s+estimate|actual\s+simulation|raw\s+stdout)\b/i.test(q);

  const deliverables: DeliverableContractItem[] = [
    { id: "DELIV-PYTHON-EXEC", label: "Real Python Execution (exitCode = 0)", required: true, satisfied: false },
  ];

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
  } else if (requiredSampleCount) {
    deliverables.push({
      id: "DELIV-SAMPLE-COUNT",
      label: `Exact Sample / Path / Test Count (${requiredSampleCount.toLocaleString("en-US")})`,
      required: true,
      satisfied: false,
    });
  }
  if (/\bsha-?256\b/i.test(q)) {
    deliverables.push({
      id: "DELIV-ARRAY-SHA256",
      label: "SHA-256 Fingerprint of Generated NumPy Array",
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
  if (/\b(?:standard\s+deviation|sample\s+std)\b/i.test(q)) {
    deliverables.push({
      id: "DELIV-STD-DEV",
      label: "Sample Standard Deviation (ddof=1)",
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
      label: "Numerical Solver Output & Residual/Energy Verification",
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
    simulationCount: Math.max(1, requiredSeeds.length),
    preserveUnfavorableResults,
    forbidClosedFormSubstitution,
    deliverables,
  };
}

/**
 * Independently verifies the executed Python code and raw stdout against EVERY
 * mandatory item in the immutable ExecutionContract (NOCTIS-COMPLETENESS-001).
 */
export function verifyExecutionContractCompleteness(
  contract: ExecutionContract,
  executedCode: string,
  execution: MicroVmExecutionResult,
): {
  deliverables: DeliverableContractItem[];
  verificationState: ContractVerificationState;
  missingDeliverables: string[];
} {
  const stdout = execution.stdout || "";
  const combinedOut = `${stdout}\n${execution.stderr || ""}`;
  const codeAndOut = `${executedCode}\n${stdout}`;
  const hasNanOrInf = /(?:^|[\s:=,\[\(])(?:nan|-?inf)(?:$|[\s,;\]\)])/im.test(stdout) || /RuntimeWarning:\s*invalid\s+value/i.test(execution.stderr || "");
  const execPassed = execution.exitCode === 0 && stdout.trim().length > 10 && !hasNanOrInf;

  let missingSeed = false;
  let missingSample = false;
  let missingStat = false;

  const deliverables: DeliverableContractItem[] = contract.deliverables.map((d) => {
    if (d.id === "DELIV-PYTHON-EXEC") {
      return {
        ...d,
        satisfied: execPassed,
        evidence: execPassed
          ? `exitCode=0 · runtime=${execution.runtimeTier} · stdout=${stdout.length} chars · finite outputs`
          : hasNanOrInf
            ? `Numerical instability detected (NaN/Inf/RuntimeWarning in sandbox output)`
            : `exitCode=${execution.exitCode} · runtime=${execution.runtimeTier}`,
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

    if (d.id === "DELIV-SAMPLE-COUNT" && contract.requiredSampleCount) {
      const checkSizes =
        contract.requiredSampleLadder && contract.requiredSampleLadder.length >= 2
          ? contract.requiredSampleLadder
          : [contract.requiredSampleCount];
      const missingSizes = checkSizes.filter((sz) => {
        const rawN = String(sz);
        const commaN = sz.toLocaleString("en-US");
        const underN = rawN.replace(/\B(?=(\d{3})+(?!\d))/g, "_");
        return !(codeAndOut.includes(rawN) || codeAndOut.includes(commaN) || codeAndOut.includes(underN));
      });
      const ok = execPassed && missingSizes.length === 0;
      if (!ok) missingSample = true;
      return {
        ...d,
        satisfied: ok,
        evidence: ok
          ? `Sample size(s) ${checkSizes.map((n) => n.toLocaleString("en-US")).join(", ")} verified`
          : !execPassed
            ? `Execution failed (exitCode=${execution.exitCode}) before verifying sample size(s)`
            : `Missing sample size(s): ${missingSizes.map((n) => n.toLocaleString("en-US")).join(", ")}`,
      };
    }

    if (d.id === "DELIV-ARRAY-SHA256") {
      const ok = execPassed && /\b[a-f0-9]{64}\b/i.test(stdout);
      return { ...d, satisfied: ok, evidence: ok ? "Full 64-hex SHA-256 digest printed in stdout" : "Missing full 64-hex SHA-256 digest" };
    }

    if (d.id === "DELIV-ANALYTICAL-REF") {
      const ok = execPassed && /(?:analytical|black[- ]?scholes|bs\b|exact|reference)/i.test(stdout);
      return { ...d, satisfied: ok, evidence: ok ? "Analytical reference printed in stdout" : "Missing analytical reference" };
    }

    if (d.id === "DELIV-STD-DEV") {
      const ok = execPassed && /(?:std(?:\s*dev)?|stddev|standard\s+deviation|sample_std)/i.test(stdout);
      if (!ok) missingStat = true;
      return { ...d, satisfied: ok, evidence: ok ? "Sample std printed in stdout" : "Missing sample std" };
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
      const ok = execPassed && /(?:energy|residual|quad|simpson|solve_ivp|displacement|velocity|integral)/i.test(combinedOut);
      return { ...d, satisfied: ok, evidence: ok ? "Numerical solver output verified" : "Solver output missing" };
    }

    if (d.id === "DELIV-PASS-FAIL-COUNTS") {
      const ok = execPassed && /(?:passed|pass|failed|fail)/i.test(stdout);
      return { ...d, satisfied: ok, evidence: ok ? "Test pass/fail counts verified in stdout" : "Missing test counts" };
    }

    return { ...d, satisfied: execPassed };
  });

  const missingDeliverables = deliverables.filter((d) => d.required && !d.satisfied).map((d) => d.id);

  let verificationState: ContractVerificationState = "VERIFIED_EXECUTION_COMPLETE";
  if (hasNanOrInf) {
    verificationState = "EXECUTION_CONTRACT_VIOLATION";
  } else if (!execPassed) {
    verificationState =
      contract.primaryOperation === "MONTE_CARLO_SIMULATION"
        ? "SIMULATION_NOT_EXECUTED"
        : "REQUIRED_TOOL_NOT_EXECUTED";
  } else if (missingSeed) {
    verificationState = "RANDOM_SEED_MISMATCH";
  } else if (missingSample) {
    verificationState = "SAMPLE_COUNT_MISMATCH";
  } else if (missingStat) {
    verificationState = "STATISTICAL_EVIDENCE_MISSING";
  } else if (missingDeliverables.length > 0) {
    verificationState = "MANDATORY_DELIVERABLE_MISSING";
  }

  return { deliverables, verificationState, missingDeliverables };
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

  // 1) Monte Carlo Pi Estimation with uniform random points & optional SHA-256
  if (/\bestimate\s+(?:pi|π)\b/i.test(effectivePrompt)) {
    const seed = contract.requiredSeeds[0] ?? 12345;
    const nPoints = contract.requiredSampleCount ?? 1_000_000;
    return `import hashlib
import math
import numpy as np

print(f"NumPy version: {np.__version__}")
seed = ${seed}
n_points = ${nPoints}
rng = np.random.default_rng(seed)
x = rng.random(n_points, dtype=np.float64)
y = rng.random(n_points, dtype=np.float64)
inside = (x * x + y * y <= 1.0).astype(np.float64)
samples = 4.0 * inside

pi_est = float(np.mean(samples))
sample_std = float(np.std(samples, ddof=1))
se = sample_std / math.sqrt(n_points)
ci_lo = pi_est - 1.96 * se
ci_hi = pi_est + 1.96 * se
z_score = (pi_est - math.pi) / se
x_sha256 = hashlib.sha256(x.tobytes()).hexdigest()

print(f"Seed: {seed}")
print(f"Sample Count: {n_points:,}")
print(f"Analytical Reference (pi): {math.pi:.10f}")
print(f"Monte Carlo Pi Estimate: {pi_est:.6f}")
print(f"Sample Std (ddof=1): {sample_std:.6f}")
print(f"Standard Error (SE): {se:.6f}")
print(f"95% Confidence Interval: [{ci_lo:.6f}, {ci_hi:.6f}]")
print(f"Standardized Diff (z): {z_score:+.6f} | Inside 95% CI: {abs(z_score) <= 1.96}")
print(f"X-Coordinates float64 SHA-256: {x_sha256}")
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

const CONTRACT_CODEGEN_SYSTEM_PROMPT = `You are Noctis Stochastic & Numerical Python Execution Engineer (NOCTIS-INTENT-PLAN-001).
Write a SINGLE, COMPLETE, SELF-CONTAINED Python 3 script that faithfully executes EVERY SINGLE requirement in the user's prompt and execution contract.

MANDATORY ENGINEERING RULES:
1. Output ONLY one fenced \`\`\`python ... \`\`\` code block. Zero prose outside the block.
2. STRICT PACKAGE WHITELIST: ONLY import Python stdlib (math, hashlib, random, statistics, sys) plus the exact packages listed in \`requiredPackages\` (numpy and/or scipy). NEVER import pandas, matplotlib, seaborn, tabulate, or any third-party library not in \`requiredPackages\`!
3. NEVER apply string-alignment specifiers to tuples (e.g., NEVER do \`f"{ci:<30}"\`). Format intervals cleanly as \`f"[{lo:.6f}, {hi:.6f}]"\`.
4. Execute the EXACT requested computation (Monte Carlo simulations with np.random.default_rng(seed), scipy.integrate.solve_ivp / quad / simpson, bootstrap resamples, or property-based tests).
5. NEVER substitute a closed-form answer for a requested simulation, and NEVER re-run or discard seeds whose estimate falls outside the 95% confidence interval (e.g., |z| > 1.96 is a normal stochastic event and MUST be preserved and reported honestly!).
6. For Monte Carlo / stochastic calculations:
   - Use sample standard deviation with ddof=1 (np.std(payoffs, ddof=1))
   - Standard error = sample_std / math.sqrt(n_paths)
   - 95% CI = (estimate - 1.96 * se, estimate + 1.96 * se)
   - Standardized difference (z-score) = (estimate - analytical_ref) / se
   - ALWAYS print NumPy/SciPy versions, exact sample count, and EVERY seed explicitly in stdout (e.g., print("Seed: 42")), plus estimate, sample std, standard error, 95% CI bounds, standardized difference, and whether |z| <= 1.96.
7. For Bootstrap resampling:
   - ALWAYS print the seed explicitly (e.g., print("Seed: 42")) and resample count (e.g., print("Resamples: 10000")) in stdout.
   - Sample standard deviation of the dataset = np.std(data, ddof=1).
   - Bootstrap Standard Error of the mean = np.std(bootstrap_means, ddof=1) (NEVER divide by sqrt(n_resamples)!).
   - 95% Confidence Interval = percentile interval np.percentile(bootstrap_means, [2.5, 97.5]).
8. For Black-Scholes European Call/Put reference, ALWAYS use the exact normal CDF:
   def norm_cdf(x): return 0.5 * (1.0 + math.erf(x / math.sqrt(2.0)))
   d1 = (math.log(S / K) + (r - q + 0.5 * sigma**2) * T) / (sigma * math.sqrt(T))
   d2 = d1 - sigma * math.sqrt(T)
   Exact lognormal GBM terminal price: z = rng.standard_normal(n_paths); ST = S * np.exp((r - q - 0.5 * sigma**2) * T + sigma * math.sqrt(T) * z), discounted payoff = math.exp(-r * T) * np.maximum(ST - K, 0.0) (or K - ST for Put). NEVER use normal-price Bachelier approximation!
8. For scipy.integrate.simpson, remember SciPy 1.14+ uses \`simpson(y, x=x)\` (keyword \`x=\`, NOT positional).
9. Keep execution fast (< 8 seconds), clean, and print clear human-readable tables + labels for every required output.`;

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
      preserveUnfavorableResults: contract.preserveUnfavorableResults,
      deliverables: contract.deliverables.map((d) => d.label),
    },
    null,
    2,
  );

  let executedCode = "";
  let lastExec: MicroVmExecutionResult | null = null;
  let lastCheck = {
    deliverables: contract.deliverables,
    verificationState: "REQUIRED_TOOL_NOT_EXECUTED" as ContractVerificationState,
    missingDeliverables: contract.deliverables.map((d) => d.id),
  };
  let attempts = 0;
  let repairFeedback = "";

  const deterministicStochasticScript = buildDeterministicStochasticScript(effectivePrompt, contract);

  for (let attempt = 1; attempt <= 2; attempt++) {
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

      options?.onProgress?.("codegen", `Attempt ${attempt}: synthesizing verified Python script (${attempt >= 2 ? "frontier reasoning tier" : "fast tier"})...`);
      const llm = await callNoctisActiveLlm(CONTRACT_CODEGEN_SYSTEM_PROMPT, userMsg, {
        temperature: 0.05,
        maxTokens: 1500,
        timeoutMs: 18_000,
        tier: attempt >= 2 ? "reasoning" : "fast",
      });
      code = llm?.content ? extractPythonCode(llm.content) : null;
    }
    if (!code) break;

    executedCode = code;
    options?.onProgress?.("firecracker_exec", `Attempt ${attempt}: executing live Python in Firecracker MicroVM (${contract.requiredPackages.join(", ") || "stdlib"})...`);
    const exec = await executeArbitraryCodeInMicroVm({
      language: "python",
      code,
      packages: contract.requiredPackages,
      packageManager: contract.requiredPackages.length > 0 ? "pip" : "none",
      networkMode: contract.requiredPackages.length > 0 ? "package-registries-only" : "deny-all",
      source: "fenced-block",
      ...(mountedDataset ? { mountFiles: [{ name: mountedDataset.name, content: mountedDataset.content }] } : {}),
    });
    lastExec = exec;
    lastCheck = verifyExecutionContractCompleteness(contract, code, exec);
    options?.onProgress?.(
      "completeness_gate",
      `Attempt ${attempt} finished: exitCode=${exec.exitCode} · state=${lastCheck.verificationState} (${exec.durationMs}ms)`,
    );

    if (lastCheck.verificationState === "VERIFIED_EXECUTION_COMPLETE") {
      break;
    }

    repairFeedback = [
      `Exit code: ${exec.exitCode}`,
      exec.stderr ? `Stderr: ${exec.stderr.slice(0, 600)}` : "",
      `Verification state: ${lastCheck.verificationState}`,
      `Missing deliverables: ${lastCheck.missingDeliverables.join(", ")}`,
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
  }

  // Concise grounded synthesis strictly reconciled with actual raw stdout
  let synthesis = "";
  if (lastExec.exitCode === 0 && lastExec.stdout.trim()) {
    const synthLlm = await callNoctisActiveLlm(
      "You are Noctis Stochastic & Numerical Verifier (NOCTIS-STOCHASTIC-VERIFY-001). Present the EXACT observed numbers from the raw Python stdout in clean markdown tables. NEVER alter, round away, or hide any seed or outlier (e.g., if |z| > 1.96, explicitly note it as an expected statistical fluctuation preserved without selective rerun). Do NOT invent any number not present in stdout.",
      `User Request:\n${effectivePrompt}\n\nContract Verification State: ${lastCheck.verificationState}\n\nRaw Verified Python Stdout:\n${lastExec.stdout.slice(0, 2600)}`,
      { temperature: 0.05, maxTokens: 1100, timeoutMs: 11_000 },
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
    deliverables: lastCheck.deliverables,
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

  const sections: string[] = [
    `## Noctis Operation-Aware Execution & Completeness Engine (\`NOCTIS-INTENT-PLAN-001\` · \`NOCTIS-COMPLETENESS-001\`)`,
    `**Audit ID:** \`${res.auditId}\` · **Contract ID:** \`${c.contractId}\` · **Verification State:** **\`${res.verificationState}\`** · **Runtime:** \`${res.execution.runtimeTier}\` (\`${res.execution.interpreterVersion}\`) · **Attempts:** \`${res.attempts}\` · **Latency:** \`${res.totalDurationMs} ms\``,
    "",
    `### Operational Intent Classification & Immutable Execution Contract`,
    `| Contract Dimension | Resolved Value |`,
    `| :--- | :--- |`,
    `| **Domain** | \`${c.domain}\` |`,
    `| **Primary Operation** | **\`${c.primaryOperation}\`** |`,
    `| **Required Runtime** | \`${c.requiredRuntime}\` (${c.requiredPackages.length ? c.requiredPackages.map((p) => `\`${p}\``).join(", ") : "stdlib"}) |`,
    ...(c.requiredSeeds.length ? [`| **Random Seeds** | \`[${c.requiredSeeds.join(", ")}]\` (\`${c.simulationCount}\` independent run${c.simulationCount > 1 ? "s" : ""}) |`] : []),
    ...(c.requiredSampleLadder && c.requiredSampleLadder.length >= 2
      ? [`| **Required Sample Ladder** | \`[${c.requiredSampleLadder.map((n) => n.toLocaleString("en-US")).join(", ")}]\` |`]
      : c.requiredSampleCount
        ? [`| **Required Sample / Path Count** | \`${c.requiredSampleCount.toLocaleString("en-US")}\` per run (\`${(c.requiredSampleCount * c.simulationCount).toLocaleString("en-US")}\` total) |`]
        : []),
    ...(res.preservedContext ? [`| **Experiment Context Carry-Over** | ${res.preservedContext} |`] : []),
    `| **Execution Integrity (\`NOCTIS-EXEC-INTEGRITY-001\`)** | \`exitCode=${res.execution.exitCode}\` · \`codeSha256=${res.execution.codeSha256.slice(0, 12)}\` · \`outputSha256=${res.execution.outputSha256.slice(0, 12)}\` |`,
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
    (rawOutputBlock || "(no stdout captured)").slice(0, 3200),
    "```",
    "",
    `### Executed Python Script`,
    "```python",
    res.executedCode.slice(0, 3500),
    "```",
  );

  return sections.join("\n");
}
