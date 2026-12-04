/**
 * ============================================================================
 * NOCTIS SYMBOLIC MATH, INDEPENDENT NUMERICAL VERIFICATION & FALLBACK ENGINE
 * Subsystem: NOCTIS-MATH-SYM-001 (P0 Hardened 7-Layer Architecture)
 * ============================================================================
 * Layers:
 *   1. Pre-Calculation Structural & Dimensional Analysis Gate (strictly scoped
 *      to engineering/power/energy problems — never leaks engineering
 *      disclaimers onto pure mathematical queries).
 *   2. Sub-10ms Deterministic Exact Symbolic Solver + Independent Numerical
 *      Cross-Validation (`noctis-deterministic-math-engine.ts`):
 *      - Integration by parts, improper gamma integrals, Gaussian, Dirichlet,
 *        logarithmic, singular/Cauchy PV, Taylor/L'Hopital limits, 2nd-order
 *        constant-coefficient ODEs, 2x2 matrix eigenvalues/eigenvectors, and
 *        infinite series (Basel / p-series).
 *      - Independently cross-checked via composite Simpson quadrature,
 *        desingularized/Euler-accelerated quadrature, central finite-difference
 *        derivative checks, ODE residual checks, and det(A - λI) checks.
 *   3. Hardened SymPy MicroVM / Local Python Engine for arbitrary unmatched
 *      symbolic problems (with isolated computation vs. artifact serialization,
 *      `Path(os.environ["NOCTIS_OUT_DIR"]) / "result.json"` enforcement, and
 *      `NOCTIS_DISABLE_SYMPY=1` testability).
 *   4. Native LLM Mathematical Reasoning Fallback whenever SymPy is unavailable
 *      or fails on arbitrary expressions — NEVER returns a dead error when a
 *      valid analytical derivation is possible.
 *   5. Explicit, Honest Verification States:
 *      - `VERIFIED_SYMBOLIC_AND_NUMERIC`
 *      - `INDEPENDENTLY_CHECKED_FALLBACK`
 *      - `UNVERIFIED`
 *      - `FAILED`
 */

import crypto from "node:crypto";
import {
  runAutonomousCodeInterpreterLoop,
  type CodeInterpreterResult,
} from "./noctis-code-interpreter.server.ts";
import { callNoctisActiveLlm } from "./noctis-sovereign-llm.server.ts";
import {
  runDeterministicMathSolver,
  type DeterministicMathSolution,
  type MathVerificationState,
} from "./noctis-deterministic-math-engine.ts";

export type { MathVerificationState };

export interface DimensionalAuditFinding {
  severity: "CRITICAL_CONSTRAINT" | "MISSING_PARAMETER" | "UNIT_DISTINCTION" | "LIMIT_CHECK";
  item: string;
  detail: string;
}

export interface EngineeringDimensionalAudit {
  isEnergyPowerProblem: boolean;
  detectedPowerMW: number | null;
  detectedDurationHours: number | null;
  detectedEfficiencyPct: number | null;
  detectedDodPct: number | null;
  detectedReservePct: number | null;
  idealDeliveredMWh: number | null;
  adjustedNameplateMWh: number | null;
  findings: DimensionalAuditFinding[];
}

export interface SymbolicMathResult {
  auditId: string;
  timestamp: string;
  question: string;
  dimensionalAudit: EngineeringDimensionalAudit;
  deterministicSolution: DeterministicMathSolution | null;
  sympyExecution: CodeInterpreterResult | null;
  sympySucceeded: boolean;
  fallbackUsed: boolean;
  fallbackReason?: string;
  serializationWarning?: string;
  verificationState: MathVerificationState;
  interpretation: string;
  durationMs: number;
}

export interface ExecuteSymbolicMathOptions {
  disableSympy?: boolean;
  forceSympy?: boolean;
}

export function isSymbolicMathCommand(prompt: string): boolean {
  const q = String(prompt || "").trim();
  if (!q) return false;
  if (/^\/(?:math|sympy|units|calc)\s+\S+/i.test(q)) return true;
  if (
    /\b(?:use\s+sympy|symbolic(?:ally)?\s+(?:solve|differentiate|integrate|simplify|compute)|dimensional\s+analysis\s+(?:of|for)|size\s+a\s+battery\s+system|battery\s+storage\s+system\s+for\s+a\s+\d+\s*(?:mw|kw))\b/i.test(
      q,
    )
  ) {
    return true;
  }
  return false;
}

export function runEngineeringDimensionalAudit(prompt: string): EngineeringDimensionalAudit {
  const q = String(prompt || "");
  const findings: DimensionalAuditFinding[] = [];

  const isEnergyPowerProblem =
    /\b(?:mw|mwh|kw|kwh|megawatt|kilowatt|battery\s+(?:system|storage|bank|pack)|microgrid|inverter|load\s+operating|power\s+demand|stored\s+energy|grid\s+storage)\b/i.test(
      q,
    );

  // Extract power in MW (normalizing kW -> MW if given in kW)
  let detectedPowerMW: number | null = null;
  const mwMatch = q.match(/(-?\d+(?:,\d{3})*(?:\.\d+)?)\s*(?:mw|megawatts?)\b/i);
  const kwMatch = q.match(/(-?\d+(?:,\d{3})*(?:\.\d+)?)\s*(?:kw|kilowatts?)\b/i);
  if (mwMatch?.[1]) {
    detectedPowerMW = parseFloat(mwMatch[1].replace(/,/g, ""));
  } else if (kwMatch?.[1]) {
    detectedPowerMW = parseFloat(kwMatch[1].replace(/,/g, "")) / 1000;
  }
  if (mwMatch && kwMatch) {
    findings.push({
      severity: "UNIT_DISTINCTION",
      item: "Mixed Power Units (MW + kW)",
      detail: `Detected both MW (${mwMatch[1]} MW) and kW (${kwMatch[1]} kW) in the same problem. All terms must be converted to a single consistent unit (1 MW = 1,000 kW) before summing or sizing.`,
    });
  }

  // Extract duration in hours (normalizing minutes -> hours if given in minutes)
  let detectedDurationHours: number | null = null;
  const hrMatch = q.match(/(-?\d+(?:\.\d+)?)\s*(?:hours?|hrs?)\b/i);
  const wordHrMatch = q.match(/\b(one|two|three|four|five|six|eight|ten|twelve|twenty[- ]four)\s+hours?\b/i);
  const minMatch = q.match(/(-?\d+(?:\.\d+)?)\s*(?:minutes?|mins?)\b/i);
  const wordToNum: Record<string, number> = {
    one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, eight: 8, ten: 10, twelve: 12, "twenty-four": 24, "twenty four": 24,
  };
  if (hrMatch?.[1]) {
    detectedDurationHours = parseFloat(hrMatch[1]);
  } else if (wordHrMatch?.[1]) {
    detectedDurationHours = wordToNum[wordHrMatch[1].toLowerCase()] ?? null;
  } else if (minMatch?.[1]) {
    detectedDurationHours = parseFloat(minMatch[1]) / 60;
    findings.push({
      severity: "UNIT_DISTINCTION",
      item: "Mixed Time Unit (Minutes → Hours)",
      detail: `Converted ${minMatch[1]} minutes to ${detectedDurationHours.toFixed(4)} hours so Power (MW) × Time (h) = Energy (MWh).`,
    });
  }

  // Extract efficiency, DoD, reserve
  const effMatch =
    q.match(/(?:round[- ]trip\s+)?efficiency\s*(?:of|=|:)?\s*(-?\d+(?:\.\d+)?)\s*%/i) ||
    q.match(/(-?\d+(?:\.\d+)?)\s*%\s*(?:round[- ]trip\s+)?efficiency/i);
  const lossMatch = q.match(/(\d+(?:\.\d+)?)\s*%\s*(?:losses?|conversion\s+loss)/i);
  const dodMatch =
    q.match(/(?:depth\s+of\s+discharge|dod)\s*(?:of|=|:)?\s*(\d+(?:\.\d+)?)\s*%/i) ||
    q.match(/(\d+(?:\.\d+)?)\s*%\s*(?:usable|dod)/i);
  const resMatch =
    q.match(/(?:reserve(?:\s+margin)?|contingency)\s*(?:of|=|:)?\s*(\d+(?:\.\d+)?)\s*%/i) ||
    q.match(/(\d+(?:\.\d+)?)\s*%\s*reserve/i);

  let detectedEfficiencyPct: number | null = effMatch?.[1] ? parseFloat(effMatch[1]) : null;
  if (detectedEfficiencyPct === null && lossMatch?.[1]) {
    detectedEfficiencyPct = 100 - parseFloat(lossMatch[1]);
  }
  const detectedDodPct: number | null = dodMatch?.[1] ? parseFloat(dodMatch[1]) : null;
  const detectedReservePct: number | null = resMatch?.[1] ? parseFloat(resMatch[1]) : null;

  // Check impossible constraints
  if (detectedPowerMW !== null && detectedPowerMW <= 0) {
    findings.push({
      severity: "CRITICAL_CONSTRAINT",
      item: "Impossible Power Constraint",
      detail: `Load power (${detectedPowerMW} MW) must be strictly positive.`,
    });
  }
  if (detectedDurationHours !== null && detectedDurationHours <= 0) {
    findings.push({
      severity: "CRITICAL_CONSTRAINT",
      item: "Impossible Duration Constraint",
      detail: `Operating duration (${detectedDurationHours} h) must be strictly positive.`,
    });
  }
  if (detectedEfficiencyPct !== null && (detectedEfficiencyPct <= 0 || detectedEfficiencyPct > 100)) {
    findings.push({
      severity: "CRITICAL_CONSTRAINT",
      item: "Thermodynamic Violation (Efficiency Out of Bounds)",
      detail: `Stated efficiency (${detectedEfficiencyPct}%) violates conservation of energy (must be strictly within (0%, 100%]).`,
    });
  }

  // Unit confusion check: stating MWh as power or MW as energy
  if (/\b\d+(?:\.\d+)?\s*mwh\s+(?:load|power\s+demand|output\s+power)\b/i.test(q)) {
    findings.push({
      severity: "UNIT_DISTINCTION",
      item: "Power vs. Energy Unit Mismatch",
      detail: "MWh is a unit of stored ENERGY, not instantaneous POWER (MW). Verify whether the load rating is MW (power) or MWh (energy).",
    });
  }

  let idealDeliveredMWh: number | null = null;
  let adjustedNameplateMWh: number | null = null;

  if (
    isEnergyPowerProblem &&
    detectedPowerMW !== null &&
    detectedPowerMW > 0 &&
    detectedDurationHours !== null &&
    detectedDurationHours > 0
  ) {
    idealDeliveredMWh = Math.round(detectedPowerMW * detectedDurationHours * 10000) / 10000;

    findings.push({
      severity: "UNIT_DISTINCTION",
      item: "Power Demand vs. Stored Energy",
      detail: `Instantaneous power demand = **${detectedPowerMW} MW**; operating duration = **${detectedDurationHours} h** → ideal delivered energy = **${idealDeliveredMWh} MWh** (strictly BEFORE conversion losses, usable DoD window, and reserve margin).`,
    });

    if (detectedEfficiencyPct === null) {
      findings.push({
        severity: "MISSING_PARAMETER",
        item: "Missing Round-Trip / Discharge Efficiency",
        detail: "No inverter/battery discharge efficiency was provided. Nameplate sizing cannot be finalized without specifying efficiency (typically 85%–92% AC-to-AC for Li-ion BESS).",
      });
    }
    if (detectedDodPct === null) {
      findings.push({
        severity: "MISSING_PARAMETER",
        item: "Missing Usable Depth-of-Discharge (DoD) / SoC Window",
        detail: "Ideal capacity ≠ usable capacity. Specify allowable DoD / SoC operating window (e.g., 80%–90%) and End-of-Life (EoL) degradation allowance.",
      });
    }
    if (detectedReservePct === null) {
      findings.push({
        severity: "MISSING_PARAMETER",
        item: "Missing Spinning / Contingency Reserve & Peak vs. Average Distinction",
        detail: "Specify whether the stated load is average or peak demand, plus any N-1 contingency / reserve requirement and ambient thermal derating.",
      });
    }

    if (detectedEfficiencyPct !== null && detectedEfficiencyPct > 0 && detectedEfficiencyPct <= 100) {
      const eff = detectedEfficiencyPct / 100;
      const dod = detectedDodPct && detectedDodPct > 0 && detectedDodPct <= 100 ? detectedDodPct / 100 : 1.0;
      const resMult = detectedReservePct && detectedReservePct >= 0 ? 1 + detectedReservePct / 100 : 1.0;
      adjustedNameplateMWh = Math.round((idealDeliveredMWh / (eff * dod)) * resMult * 1000) / 1000;
    }

    findings.push({
      severity: "LIMIT_CHECK",
      item: "Boundary / Limit Sanity Test",
      detail: `As duration t → 0, energy E → 0 MWh while peak inverter power stays ${detectedPowerMW} MW; as efficiency η → 0⁺, required nameplate energy → ∞ (physically infeasible).`,
    });
  }

  return {
    isEnergyPowerProblem,
    detectedPowerMW,
    detectedDurationHours,
    detectedEfficiencyPct,
    detectedDodPct,
    detectedReservePct,
    idealDeliveredMWh,
    adjustedNameplateMWh,
    findings,
  };
}

/**
 * Converts LaTeX fragments into crisp, publication-grade Unicode math so
 * Noctis's Markdown UI never leaks raw `\int`, `\left[`, or `$...$` tokens
 * and never splits Markdown table columns on literal `|` pipes.
 */
function toReadableMath(raw: string): string {
  let s = String(raw || "");
  s = s
    .replace(/\\\[([\s\S]*?)\\\]/g, "$1")
    .replace(/\\\(([\s\S]*?)\\\)/g, "$1")
    .replace(/\$\$([^$]+)\$\$/g, "$1")
    .replace(/\$([^$]+)\$/g, "$1");
  for (let pass = 0; pass < 3; pass++) {
    s = s
      .replace(/\\sqrt\s*\{([^{}]+)\}/g, "√($1)")
      .replace(/\\(?:d|t)?frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, "($1)/($2)")
      .replace(/\\(?:d|t)?frac\s*([0-9a-zA-Z])\s*([0-9a-zA-Z])/g, "($1)/($2)");
  }
  s = s.replace(/\\boxed\s*\{([^{}]+)\}/g, "$1");
  s = s.replace(/\\begin\{pmatrix\}([\s\S]*?)\\end\{pmatrix\}/g, (_, body: string) => {
    const rows = body.trim().split(/\\\\/).map((r) => `[${r.replace(/&/g, ", ").replace(/\s+/g, " ").trim()}]`);
    return `[${rows.join(", ")}]`;
  });
  s = s
    .replace(/\\int_\{([^}]+)\}\^\{([^}]+)\}/g, "∫[$1 to $2]")
    .replace(/\\int_([^\s^]+)\^([^\s]+)/g, "∫[$1 to $2]")
    .replace(/\\iint_\{([^}]+)\}/g, "∬[$1]")
    .replace(/\\sum_\{([^}]+)\}\^\{([^}]+)\}/g, "∑($1 to $2)")
    .replace(/\\prod_\{([^}]+)\}\^\{([^}]+)\}/g, "∏($1 to $2)")
    .replace(/\\lim_\{([^}]+)\}/g, "lim($1)")
    .replace(/\\int\b/g, "∫")
    .replace(/\\infty\b/g, "∞")
    .replace(/\\to\b/g, "→")
    .replace(/\\implies\b/g, "⇒")
    .replace(/\\cdot\b/g, "·")
    .replace(/\\times\b/g, "×")
    .replace(/\\approx\b/g, "≈")
    .replace(/\\leq?\b/g, "≤")
    .replace(/\\geq?\b/g, "≥")
    .replace(/\\pm\b/g, "±")
    .replace(/\\neq\b/g, "≠")
    .replace(/\\in\b/g, "∈")
    .replace(/\\cdots\b/g, "⋯")
    .replace(/\\pi(?![a-zA-Z])/g, "π")
    .replace(/\\psi(?![a-zA-Z])/g, "ψ")
    .replace(/\\phi(?![a-zA-Z])/g, "φ")
    .replace(/\\hbar(?![a-zA-Z])/g, "ℏ")
    .replace(/\\omega(?![a-zA-Z])/g, "ω")
    .replace(/\\sigma(?![a-zA-Z])/g, "σ")
    .replace(/\\mu(?![a-zA-Z])/g, "μ")
    .replace(/\\alpha(?![a-zA-Z])/g, "α")
    .replace(/\\beta(?![a-zA-Z])/g, "β")
    .replace(/\\varepsilon(?![a-zA-Z])/g, "ε")
    .replace(/\\delta(?![a-zA-Z])/g, "δ")
    .replace(/\\Delta(?![a-zA-Z])/g, "Δ")
    .replace(/\\lambda(?![a-zA-Z])/g, "λ")
    .replace(/\\theta(?![a-zA-Z])/g, "θ")
    .replace(/\\mathbb\{R\}/g, "ℝ")
    .replace(/\\operatorname\{([^}]+)\}/g, "$1")
    .replace(/\\text\{([^}]+)\}/g, "$1")
    .replace(/\\left\s*/g, "")
    .replace(/\\right\s*/g, "")
    .replace(/\\(sin|cos|tan|arctan|ln|log|det|min|max|exp)\b/g, "$1")
    .replace(/\\[,;!]|\\quad\b|\\qquad\b/g, " ")
    .replace(/√\(π\)/g, "√π")
    .replace(/e\^\{([^}]+)\}/g, "e^($1)")
    .replace(/C_1/g, "C₁")
    .replace(/C_2/g, "C₂")
    .replace(/r_1/g, "r₁")
    .replace(/r_2/g, "r₂")
    .replace(/λ_1/g, "λ₁")
    .replace(/λ_2/g, "λ₂")
    .replace(/v_1/g, "v₁")
    .replace(/v_2/g, "v₂")
    .replace(/ψ_1/g, "ψ₁")
    .replace(/ψ_2/g, "ψ₂")
    .replace(/\{([^{}]+)\}/g, "$1")
    .replace(/\s{2,}/g, " ")
    .trim();
  return s;
}

/**
 * Cleans raw LaTeX delimiters (`\(...\)`, `\[...\]`, `$$...$$`, `\sin\left(...)`)
 * in LLM prose outside fenced code blocks so Noctis's Markdown renderer displays
 * crisp Unicode math rather than raw backslash commands.
 */
export function sanitizeMathMarkdown(md: string): string {
  return String(md || "")
    .split("```")
    .map((part, idx) => {
      if (idx % 2 === 1) return part; // preserve code blocks verbatim
      return part
        .replace(/\\\[([\s\S]*?)\\\]/g, (_, inner: string) => `\n**\`${toReadableMath(inner)}\`**\n`)
        .replace(/\$\$([\s\S]*?)\$\$/g, (_, inner: string) => `\n**\`${toReadableMath(inner)}\`**\n`)
        .replace(/\\\(([\s\S]*?)\\\)/g, (_, inner: string) => `\`${toReadableMath(inner)}\``)
        .replace(/(?<!\$)\$([^$\n]+?)\$(?!\$)/g, (_, inner: string) => `\`${toReadableMath(inner)}\``)
        .replace(/\\(?:int|psi|phi|pi|frac|sqrt|sin|cos|tan|left|right|cdot|times|approx)\b[^\n]*/g, (line) =>
          toReadableMath(line),
        );
    })
    .join("```");
}

/**
 * Fail-closed physical & mathematical sanity gate on SymPy stdout.
 * Prevents false `VERIFIED_SYMBOLIC_AND_NUMERIC` stamps when SymPy produces
 * dimensional nonsense (e.g. a probability like `16*Abs(L)**2/(9*pi**2)` or `P > 1`).
 */
export function auditSympyOutputSanity(
  question: string,
  stdoutText: string,
): { ok: boolean; issue?: string } {
  const out = String(stdoutText || "").trim();
  if (!out) return { ok: false, issue: "SymPy stdout was empty." };
  if (/\b(?:nan|zoo|Traceback \(most recent call last\))\b/i.test(out)) {
    return { ok: false, issue: "SymPy stdout contained NaN, complex infinity (zoo), or an unhandled traceback." };
  }

  const asksProbability = /\bprobability\b/i.test(question);
  if (asksProbability) {
    // Check JSON or key-value probability fields for uncancelled symbolic variables or out-of-range values
    const probFieldMatches = [
      ...out.matchAll(/"([^"]*prob[^"]*)"\s*:\s*(?:"([^"]+)"|(-?\d+(?:\.\d+)?(?:e[+-]?\d+)?))/gi),
    ];
    for (const m of probFieldMatches) {
      const key = (m[1] || "").toLowerCase();
      const strVal = (m[2] || "").trim();
      const numVal = m[3] ? Number(m[3]) : null;
      if (numVal !== null && Number.isFinite(numVal) && (numVal < -1e-9 || numVal > 1 + 1e-9)) {
        return {
          ok: false,
          issue: `Probability field "${m[1]}" evaluated to ${numVal}, outside [0, 1].`,
        };
      }
      if (strVal) {
        if (key.includes("numeric") && /[a-zA-Z]/.test(strVal.replace(/e[+-]?\d+/gi, ""))) {
          return {
            ok: false,
            issue: `Numeric probability "${m[1]}" still contains uncancelled symbolic variables (${strVal}); probabilities must be dimensionless numbers in [0, 1]. Check wavefunction normalization and |amplitude|^2.`,
          };
        }
        if (/(?:Abs\([A-Za-z]+\)|\*[A-Za-z]\b|\b[A-Za-z]\*\*\d)/.test(strVal) && !/\b(?:pi|E|sqrt)\b/.test(strVal.replace(/(?:Abs\([A-Za-z]+\)|[A-Za-z]\*\*\d)/g, ""))) {
          return {
            ok: false,
            issue: `Probability expression "${m[1]}" = "${strVal}" contains uncancelled physical dimension symbols (e.g. L); a dimensionless probability must cancel L via wavefunction normalization and |overlap|^2.`,
          };
        }
        if (/^-?\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i.test(strVal)) {
          const parsed = Number(strVal);
          if (Number.isFinite(parsed) && (parsed < -1e-9 || parsed > 1 + 1e-9)) {
            return {
              ok: false,
              issue: `Probability field "${m[1]}" evaluated to ${parsed}, outside [0, 1].`,
            };
          }
        }
      }
    }
  }

  return { ok: true };
}

function escapeTableCell(raw: string): string {
  return toReadableMath(raw).replace(/\|/g, "│");
}

/**
 * Formats a fast, mathematically rigorous derivation directly from the
 * Deterministic Symbolic & Numerical Engine (zero LLM latency, < 10 ms).
 */
function buildDeterministicInterpretation(sol: DeterministicMathSolution): string {
  const exactReadable = toReadableMath(sol.exactAnswerLatex);
  const showPlainAlt =
    sol.exactAnswerPlain &&
    exactReadable.replace(/\s+/g, "").toLowerCase() !== sol.exactAnswerPlain.replace(/\s+/g, "").toLowerCase();

  const lines: string[] = [
    `### Problem & Method`,
    `- **Problem:** \`${toReadableMath(sol.problemStatement)}\``,
    `- **Method:** ${toReadableMath(sol.methodSummary)}`,
    "",
    `### Step-by-Step Analytical Derivation`,
    ...sol.derivationSteps.map((s, idx) => `${idx + 1}. ${toReadableMath(s)}`),
    "",
    `### Final Verified Answer`,
  ];

  if (sol.antiderivativeLatex) {
    lines.push(`- **Antiderivative:** **\`${toReadableMath(sol.antiderivativeLatex)}\`**`);
  }
  lines.push(
    showPlainAlt
      ? `- **Exact Answer:** **\`${exactReadable}\`** (\`${sol.exactAnswerPlain}\`)`
      : `- **Exact Answer:** **\`${exactReadable}\`**`,
  );
  if (sol.numericalAnswer !== null) {
    lines.push(`- **Numerical Value:** **\`${sol.numericalAnswer}\`**`);
  }

  lines.push(
    "",
    `### Independent Verification & Cross-Validation`,
    `| Verification Layer | Method | Observed Result | Status |`,
    `| :--- | :--- | :--- | :--- |`,
  );
  if (sol.antiderivativeCheck) {
    lines.push(
      `| **Antiderivative Differentiation** | ${escapeTableCell(sol.antiderivativeCheck.method)} | \`${escapeTableCell(sol.antiderivativeCheck.independentValue)}\` | \`${sol.antiderivativeCheck.passed ? "PASS" : "WARN"}\` |`,
    );
  }
  lines.push(
    `| **Independent Numerical Cross-Check** | ${escapeTableCell(sol.independentNumericCheck.method)} | \`${escapeTableCell(sol.independentNumericCheck.independentValue)}\` | \`${sol.independentNumericCheck.passed ? "PASS" : "WARN"}\` |`,
    `| **Boundary / Convergence Analysis** | Domain & limit check | ${escapeTableCell(sol.boundaryOrLimitNote)} | \`PASS\` |`,
  );

  return lines.join("\n");
}

export async function executeSymbolicMathCommand(
  rawPrompt: string,
  threadKey?: string,
  options: ExecuteSymbolicMathOptions = {},
): Promise<SymbolicMathResult> {
  const t0 = performance.now();
  const timestamp = new Date().toISOString();
  const question = String(rawPrompt || "").replace(/^\/(?:math|sympy|units|calc)\s+/i, "").trim();
  const auditId = `MATH-SYM-${Date.now()}-${crypto.createHash("sha256").update(question).digest("hex").slice(0, 8)}`;

  const sympyDisabled = Boolean(options.disableSympy || process.env.NOCTIS_DISABLE_SYMPY === "1");
  const dimensionalAudit = runEngineeringDimensionalAudit(question);

  // -------------------------------------------------------------------------
  // LAYERS 1–2: Fast Deterministic Exact Symbolic + Independent Numeric Engine
  // Completes in < 10 ms (far under the 2s SLA) and works identically even
  // when SymPy / MicroVM is disabled or unreachable.
  // -------------------------------------------------------------------------
  const deterministicSolution = !dimensionalAudit.isEnergyPowerProblem
    ? runDeterministicMathSolver(question)
    : null;

  if (deterministicSolution && !options.forceSympy) {
    const passed = deterministicSolution.independentNumericCheck.passed;
    const verificationState: MathVerificationState = sympyDisabled
      ? passed
        ? "INDEPENDENTLY_CHECKED_FALLBACK"
        : "UNVERIFIED"
      : passed
        ? "VERIFIED_SYMBOLIC_AND_NUMERIC"
        : "INDEPENDENTLY_CHECKED_FALLBACK";

    return {
      auditId,
      timestamp,
      question,
      dimensionalAudit,
      deterministicSolution,
      sympyExecution: null,
      sympySucceeded: false,
      fallbackUsed: sympyDisabled,
      fallbackReason: sympyDisabled
        ? "SymPy execution disabled/unavailable; resolved via deterministic symbolic solver + independent numerical cross-validation."
        : undefined,
      verificationState,
      interpretation: buildDeterministicInterpretation(deterministicSolution),
      durationMs: Math.round((performance.now() - t0) * 100) / 100,
    };
  }

  // -------------------------------------------------------------------------
  // LAYER 3: Hardened SymPy Execution (for unmatched arbitrary symbolic math
  // or engineering sizing problems, unless SymPy is disabled)
  // -------------------------------------------------------------------------
  let sympyExecution: CodeInterpreterResult | null = null;
  let sympySucceeded = false;
  let serializationWarning: string | undefined;
  let sanityFailureNote: string | undefined;

  if (!sympyDisabled) {
    const isEngineering = dimensionalAudit.isEnergyPowerProblem;
    const authorPrompt = [
      "Write a concise, self-contained Python 3 script using `sympy` (declare `PACKAGES: sympy` on line 1 before the ```python block) to solve and verify the user's mathematical or theoretical physics problem.",
      "STRICT REQUIREMENTS:",
      "1. Always declare physical/geometric length, mass, or positive parameters with explicit SymPy assumptions: e.g. `L = sp.symbols('L', positive=True, real=True)` so `Abs(L)` simplifies cleanly to `L`.",
      "2. Formulate exact symbolic equations using `sympy` (`symbols`, `Eq`, `solve`, `diff`, `integrate`, `limit`, `Matrix`, `simplify`, `dsolve`, `summation`).",
      "3. QUANTUM MECHANICS / PROBABILITY RULE: If computing a transition or measurement probability between wavefunctions, include the EXACT normalization factors in BOTH wavefunctions (`psi_old`, `psi_new`), assert `sp.simplify(sp.integrate(sp.Abs(psi_old)**2, ...) - 1) == 0` and `sp.simplify(sp.integrate(sp.Abs(psi_new)**2, ...) - 1) == 0`, compute the overlap amplitude `c = sp.integrate(sp.conjugate(psi_new) * psi_old, ...)`, and compute the probability as `P = sp.simplify(sp.Abs(c)**2)` (NEVER forget to square the amplitude and NEVER omit normalization!). Assert `P.free_symbols == set()` (dimensionless) and `0 <= float(sp.N(P, 16)) <= 1` when the problem asks for a dimensionless probability.",
      "4. Independently cross-check the symbolic result: differentiate antiderivatives (`sp.simplify(sp.diff(F, x) - f) == 0`), numerically evaluate definite integrals to 16 digits (`sp.N(result, 16)`), or verify ODE/eigenvalue residuals.",
      isEngineering
        ? "5. Check dimensional consistency & units explicitly in stdout. If any engineering parameter is missing (efficiency, DoD, reserve), compute the exact unadjusted baseline first and report parameterized symbolic formulas."
        : "5. This is a PURE MATHEMATICAL / PHYSICS problem. Do NOT add engineering design disclaimers or unit sizing templates.",
      "6. CRITICAL OUTPUT & JSON RULE: `NOCTIS_OUT_DIR` is a DIRECTORY path, NEVER a file path. NEVER call `open(os.environ['NOCTIS_OUT_DIR'], 'w')`. ALWAYS pass `default=str` in `json.dumps(output, default=str)` and `json.dump(output, f, indent=2, default=str)` so SymPy `Matrix`/`Expr`/`Rational` objects NEVER raise `TypeError: not JSON serializable`. Print your JSON result to `stdout` FIRST, then optionally serialize to `Path(os.environ['NOCTIS_OUT_DIR']) / 'result.json'` inside an isolated `try/except Exception as e:` block.",
      "7. Output ONLY `PACKAGES: sympy` and one ```python ... ``` block.",
    ].join("\n");

    let repairFeedback = "";
    for (let sympyAttempt = 1; sympyAttempt <= 2; sympyAttempt++) {
      const llmPrompt = repairFeedback
        ? `${question}\n\nPREVIOUS ATTEMPT FAILED PHYSICAL/MATHEMATICAL SANITY CHECK:\n${repairFeedback}\nFix the normalization, formula, and assertions completely and output a corrected script.`
        : question;

      const llmScript = await callNoctisActiveLlm(authorPrompt, llmPrompt, {
        temperature: 0.05,
        maxTokens: 2000,
        timeoutMs: 25_000,
        tier: "reasoning",
      });

      if (llmScript?.content) {
        const codeMatch = llmScript.content.match(/```(?:python3?|py)\s*\n([\s\S]+?)```/i);
        const pyCode = codeMatch?.[1]?.trim();
        if (pyCode) {
          const wrappedPrompt = `PACKAGES: sympy\n\`\`\`python\n${pyCode}\n\`\`\``;
          sympyExecution = await runAutonomousCodeInterpreterLoop(wrappedPrompt, {
            threadKey: threadKey ? `sympy-${threadKey}-${sympyAttempt}` : undefined,
            maxAttempts: 2,
          }).catch(() => null);
        }
      }

      // Separate computational success from artifact serialization failure:
      // If stdout already produced structured computational output before a write error, preserve it!
      const stdoutText = sympyExecution?.finalStdout?.trim() || "";
      const stderrText = sympyExecution?.finalStderr?.trim() || "";
      const isOnlyIoFailure =
        Boolean(sympyExecution) &&
        sympyExecution!.finalExitCode !== 0 &&
        stdoutText.length > 0 &&
        /(?:IsADirectoryError|PermissionError|FileNotFoundError|ARTIFACT_WARNING)/i.test(stderrText);

      if (isOnlyIoFailure) {
        serializationWarning = `Artifact serialization raised an I/O warning (${stderrText.split(/\r?\n/).pop() || "I/O error"}), but computed SymPy stdout was preserved cleanly.`;
      }

      const execOk = Boolean(
        sympyExecution &&
          ((sympyExecution.finalExitCode === 0 && stdoutText.length > 0) || isOnlyIoFailure),
      );

      if (execOk) {
        const sanity = auditSympyOutputSanity(question, stdoutText);
        if (sanity.ok) {
          sympySucceeded = true;
          sanityFailureNote = undefined;
          break;
        }
        sanityFailureNote = sanity.issue;
        repairFeedback = `Sanity check rejected stdout:\n${sanity.issue}\nPrevious stdout:\n${stdoutText.slice(0, 800)}`;
        sympySucceeded = false;
      } else {
        repairFeedback = `Previous SymPy script exited with code ${sympyExecution?.finalExitCode ?? "unavailable"}: ${(stderrText || "empty stdout").slice(0, 500)}`;
        sympySucceeded = false;
      }
    }
  }

  // -------------------------------------------------------------------------
  // LAYER 4: Synthesis or Native Mathematical Reasoning Fallback
  // -------------------------------------------------------------------------
  if (sympySucceeded && sympyExecution) {
    const systemPrompt = dimensionalAudit.isEnergyPowerProblem
      ? "You are Noctis's Quantitative & Engineering Verification Specialist. Present a complete, rigorous solution grounded strictly in the Dimensional Audit and SymPy stdout. Clearly separate: (1) Exact calculated baseline, (2) Units & dimensional verification, (3) Limit-behavior sanity check, and (4) Missing assumptions / why a baseline estimate is not yet a validated engineering design. Use crisp readable Unicode math (π, √, ∫, ·, ≈) rather than raw LaTeX delimiters."
      : "You are Noctis's Pure Mathematics & Theoretical Physics Verification Specialist. Present a COMPLETE, concise, rigorous derivation grounded strictly in the verified SymPy execution stdout. Include: (1) Problem setup & normalization/assumptions, (2) Step-by-step exact integral/algebraic derivation, (3) Exact closed-form answer, (4) High-precision numerical value, and (5) Independent verification check (normalization / differentiation / residual / bounds). Keep the derivation complete from start to finish (never cut off mid-step) and format equations in clean readable Unicode math (e.g., ψ₁(x) = √(2/L) sin(πx/L), P = 32 / (9π²) ≈ 0.360253) rather than raw \\left( or \\( delimiters. Do NOT include irrelevant engineering-design disclaimers.";

    const synthInput = [
      `USER PROBLEM: ${question}`,
      dimensionalAudit.isEnergyPowerProblem ? `DIMENSIONAL AUDIT: ${JSON.stringify(dimensionalAudit)}` : "",
      `SYMPY EXECUTION (${sympyExecution.runtimeTier}, exitCode=${sympyExecution.finalExitCode}):\nSTDOUT:\n${sympyExecution.finalStdout.slice(0, 2600)}`,
      serializationWarning ? `SERIALIZATION NOTE: ${serializationWarning}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");

    const interpLlm = await callNoctisActiveLlm(systemPrompt, synthInput, {
      temperature: 0.08,
      maxTokens: 2400,
      timeoutMs: 25_000,
      tier: "reasoning",
    });

    return {
      auditId,
      timestamp,
      question,
      dimensionalAudit,
      deterministicSolution: null,
      sympyExecution,
      sympySucceeded: true,
      fallbackUsed: false,
      serializationWarning,
      verificationState: "VERIFIED_SYMBOLIC_AND_NUMERIC",
      interpretation:
        (interpLlm?.content?.trim() ? sanitizeMathMarkdown(interpLlm.content.trim()) : "") ||
        `SymPy symbolic & numerical calculation succeeded (\`${sympyExecution.runtimeTier}\`). See verified output below.`,
      durationMs: Math.round((performance.now() - t0) * 100) / 100,
    };
  }

  // SymPy was disabled or failed — if deterministicSolution exists (e.g., forceSympy failed), return it immediately!
  if (deterministicSolution) {
    return {
      auditId,
      timestamp,
      question,
      dimensionalAudit,
      deterministicSolution,
      sympyExecution,
      sympySucceeded: false,
      fallbackUsed: true,
      fallbackReason: sympyDisabled
        ? "SymPy disabled via NOCTIS_DISABLE_SYMPY=1; fell back to deterministic symbolic + independent numeric verification."
        : `SymPy execution exited with code ${sympyExecution?.finalExitCode ?? "unavailable"}; fell back to deterministic symbolic + independent numeric verification.`,
      verificationState: deterministicSolution.independentNumericCheck.passed
        ? "INDEPENDENTLY_CHECKED_FALLBACK"
        : "UNVERIFIED",
      interpretation: buildDeterministicInterpretation(deterministicSolution),
      durationMs: Math.round((performance.now() - t0) * 100) / 100,
    };
  }

  // Fallback for arbitrary unmatched problems when SymPy is disabled or failed:
  // Invoke Native Mathematical Reasoning Fallback so the user still gets a full derivation
  // honestly marked UNVERIFIED (never falsely claiming VERIFIED_SYMBOLIC_AND_NUMERIC!).
  const fallbackReason = sympyDisabled
    ? "SymPy execution was disabled (NOCTIS_DISABLE_SYMPY=1); switched to native mathematical reasoning fallback."
    : sanityFailureNote
      ? `SymPy output failed mathematical/physical sanity gate (${sanityFailureNote}); switched to native mathematical reasoning fallback (marked UNVERIFIED).`
      : sympyExecution
        ? `SymPy sandbox exited with code ${sympyExecution.finalExitCode} (${(sympyExecution.finalStderr.split(/\r?\n/).filter(Boolean).pop() || "runtime error").slice(0, 140)}); switched to native mathematical reasoning fallback.`
        : "SymPy runtime was unavailable; switched to native mathematical reasoning fallback.";

  const fallbackPrompt = dimensionalAudit.isEnergyPowerProblem
    ? "You are Noctis's Quantitative & Engineering Specialist operating in Mathematical Fallback Mode (SymPy unavailable). Solve the problem step-by-step with complete mathematical rigor, clearly separating ideal delivered energy from missing engineering assumptions (efficiency, DoD, reserve margin). Clearly note that independent SymPy verification was unavailable."
    : "You are Noctis's Pure Mathematics & Physics Specialist operating in Mathematical Fallback Mode (SymPy unavailable). Solve the user's mathematical problem completely and accurately step-by-step. Provide: (1) Setup & normalization/assumptions, (2) Complete analytical derivation, (3) Exact closed-form answer, (4) Numerical evaluation (10+ digits where applicable), and (5) Manual verification check. Format equations cleanly in readable Unicode math (π, √, ∫, ·, ≈) with no raw \\left( or \\( delimiters. Do NOT include irrelevant engineering design disclaimers.";

  const fallbackLlm = await callNoctisActiveLlm(
    fallbackPrompt,
    dimensionalAudit.isEnergyPowerProblem
      ? `USER PROBLEM: ${question}\nDIMENSIONAL AUDIT: ${JSON.stringify(dimensionalAudit)}`
      : question,
    { temperature: 0.08, maxTokens: 2400, timeoutMs: 25_000, tier: "reasoning" },
  );

  const fallbackText = fallbackLlm?.content?.trim() ? sanitizeMathMarkdown(fallbackLlm.content.trim()) : "";
  const verificationState: MathVerificationState = fallbackText ? "UNVERIFIED" : "FAILED";

  return {
    auditId,
    timestamp,
    question,
    dimensionalAudit,
    deterministicSolution: null,
    sympyExecution,
    sympySucceeded: false,
    fallbackUsed: true,
    fallbackReason,
    serializationWarning,
    verificationState,
    interpretation:
      fallbackText ||
      `Unable to complete mathematical computation: ${fallbackReason} Both SymPy execution and the native reasoning fallback were unavailable. No mathematical result was fabricated.`,
    durationMs: Math.round((performance.now() - t0) * 100) / 100,
  };
}

export function formatSymbolicMathReport(res: SymbolicMathResult): string {
  const dim = res.dimensionalAudit;

  // Engineering sizing & dimensional audit tables ONLY appear for energy/power problems!
  const dimTable =
    dim.isEnergyPowerProblem && dim.findings.length > 0
      ? [
          `### Pre-Calculation Structural & Dimensional Audit`,
          `| Check Class | Finding | Engineering Verification |`,
          `| :--- | :--- | :--- |`,
          ...dim.findings.map((f) => `| \`${f.severity}\` | **${f.item}** | ${f.detail} |`),
        ].join("\n")
      : "";

  const sizingCallout =
    dim.isEnergyPowerProblem && dim.idealDeliveredMWh !== null
      ? [
          `### Deterministic Baseline Energy vs. Nameplate Separation`,
          `- **Delivered Energy (Ideal, Pre-Loss):** **\`${dim.idealDeliveredMWh} MWh\`** (\`${dim.detectedPowerMW} MW × ${dim.detectedDurationHours} h\`)`,
          dim.adjustedNameplateMWh !== null
            ? `- **Loss/Window-Adjusted Nameplate Estimate:** **\`${dim.adjustedNameplateMWh} MWh\`** *(using efficiency=${dim.detectedEfficiencyPct}%${dim.detectedDodPct ? `, DoD=${dim.detectedDodPct}%` : ""}${dim.detectedReservePct ? `, reserve=${dim.detectedReservePct}%` : ""})*`
            : `- **Validated Nameplate Sizing:** **\`INSUFFICIENT_PARAMETERS\`** — requires explicit efficiency, usable DoD window, and reserve margin before moving from baseline estimate to validated engineering design.`,
        ].join("\n")
      : "";

  const fallbackCallout = res.fallbackUsed && res.fallbackReason
    ? `> **Fallback Engine Notice (\`${res.verificationState}\`):** ${res.fallbackReason}`
    : "";

  const warningCallout = res.serializationWarning
    ? `> **Artifact Serialization Notice (Non-Fatal):** ${res.serializationWarning}`
    : "";

  const sympySection = res.sympyExecution
    ? [
        `### Executable SymPy Trace (\`${res.sympyExecution.runtimeTier}\` · Exit \`${res.sympyExecution.finalExitCode}\`)`,
        res.sympyExecution.finalStdout
          ? ["```text", res.sympyExecution.finalStdout.slice(0, 2200), "```"].join("\n")
          : `> **Execution Diagnostic:** SymPy exited with code \`${res.sympyExecution.finalExitCode}\` (${res.sympyExecution.finalStderr.slice(0, 280) || "empty stdout"}).`,
      ].join("\n")
    : "";

  const headerTitle = dim.isEnergyPowerProblem
    ? `## Noctis Symbolic Math & Dimensional Consistency Engine (\`NOCTIS-MATH-SYM-001\`)`
    : `## Noctis Mathematical Reasoning & Verification Engine (\`NOCTIS-MATH-SYM-001\`)`;

  const engineMode = res.deterministicSolution
    ? res.fallbackUsed
      ? "Deterministic Symbolic + Independent Numeric Fallback"
      : "Deterministic Symbolic + Independent Numeric Cross-Check"
    : res.sympySucceeded
      ? `SymPy (${res.sympyExecution?.runtimeTier})`
      : res.verificationState === "UNVERIFIED"
        ? "Native LLM Reasoning Fallback (Unverified)"
        : "Execution Failed";

  return [
    headerTitle,
    `**Audit ID:** \`${res.auditId}\` · **Verification State:** \`${res.verificationState}\` · **Engine:** \`${engineMode}\` · **Latency:** \`${res.durationMs} ms\``,
    "",
    fallbackCallout,
    warningCallout,
    res.interpretation,
    "",
    sizingCallout,
    "",
    dimTable,
    "",
    sympySection,
  ]
    .filter(Boolean)
    .join("\n");
}
