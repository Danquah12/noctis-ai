/**
 * ============================================================================
 * NOCTIS SYMBOLIC MATH, DIMENSIONAL ANALYSIS & ENGINEERING AUDIT ENGINE
 * Subsystem: NOCTIS-MATH-SYM-001
 * ============================================================================
 * Combines:
 *   1. Pre-Calculation Structural & Dimensional Analysis Gate:
 *      - Distinguishes Power (MW/kW/W) vs. Stored Energy (MWh/kWh/Wh)
 *      - Flags mixed units, impossible constraints (e.g., efficiency > 100%,
 *        negative duration), and missing engineering parameters (round-trip
 *        efficiency, depth of discharge, reserve margin, ambient derating)
 *      - Computes deterministic baseline energy/sizing bounds BEFORE losses
 *        and explicitly separates ideal delivered energy from usable nameplate
 *   2. Real Executable SymPy Symbolic & Numerical Engine via Firecracker
 *      MicroVM (`PACKAGES: sympy`) or local Python `sympy` — handles calculus,
 *      linear algebra, ODEs, exact limits, and asymptotic/limit sanity checks.
 *   3. Honest Tool Failure Reporting: if execution fails, reports the exact
 *      error and never invents symbolic outputs.
 */

import crypto from "node:crypto";
import {
  runAutonomousCodeInterpreterLoop,
  type CodeInterpreterResult,
} from "./noctis-code-interpreter.server.ts";
import { callNoctisActiveLlm } from "./noctis-sovereign-llm.server.ts";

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
  sympyExecution: CodeInterpreterResult | null;
  sympySucceeded: boolean;
  interpretation: string;
  durationMs: number;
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
      detail: `Converted ${minMatch[1]} minutes to ${(detectedDurationHours).toFixed(4)} hours so Power (MW) × Time (h) = Energy (MWh).`,
    });
  }

  // Extract efficiency, DoD, reserve
  const effMatch = q.match(/(?:round[- ]trip\s+)?efficiency\s*(?:of|=|:)?\s*(-?\d+(?:\.\d+)?)\s*%/i) || q.match(/(-?\d+(?:\.\d+)?)\s*%\s*(?:round[- ]trip\s+)?efficiency/i);
  const lossMatch = q.match(/(\d+(?:\.\d+)?)\s*%\s*(?:losses?|conversion\s+loss)/i);
  const dodMatch = q.match(/(?:depth\s+of\s+discharge|dod)\s*(?:of|=|:)?\s*(\d+(?:\.\d+)?)\s*%/i) || q.match(/(\d+(?:\.\d+)?)\s*%\s*(?:usable|dod)/i);
  const resMatch = q.match(/(?:reserve(?:\s+margin)?|contingency)\s*(?:of|=|:)?\s*(\d+(?:\.\d+)?)\s*%/i) || q.match(/(\d+(?:\.\d+)?)\s*%\s*reserve/i);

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

  if (isEnergyPowerProblem && detectedPowerMW !== null && detectedPowerMW > 0 && detectedDurationHours !== null && detectedDurationHours > 0) {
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

export async function executeSymbolicMathCommand(rawPrompt: string, threadKey?: string): Promise<SymbolicMathResult> {
  const t0 = performance.now();
  const timestamp = new Date().toISOString();
  const question = String(rawPrompt || "").replace(/^\/(?:math|sympy|units|calc)\s+/i, "").trim();
  const auditId = `MATH-SYM-${Date.now()}-${crypto.createHash("sha256").update(question).digest("hex").slice(0, 8)}`;

  const dimensionalAudit = runEngineeringDimensionalAudit(question);

  // Author & execute real SymPy script via Firecracker MicroVM (or local Python sympy)
  const authorPrompt = [
    "Write a concise, self-contained Python 3 script using `sympy` (declare `PACKAGES: sympy` on line 1 before the ```python block) to solve and verify the user's mathematical/engineering problem.",
    "STRICT REQUIREMENTS:",
    "1. Formulate exact symbolic equations first using `sympy` (`symbols`, `Eq`, `solve`, `diff`, `integrate`, `limit`, `Matrix`, `simplify`).",
    "2. Check dimensional consistency & units explicitly in stdout.",
    "3. Evaluate concrete numerical answers AND test sensible limit/boundary behavior (e.g., t->0, x->oo, or extreme parameter limits).",
    "4. If any engineering parameter is missing (e.g. efficiency, reserve, DoD), compute the exact unadjusted baseline first AND clearly report parameterized symbolic formulas for the missing inputs — NEVER silently fabricate missing inputs as facts.",
    "5. Print structured results clearly to stdout. Output ONLY `PACKAGES: sympy` and one ```python ... ``` block.",
  ].join("\n");

  const llmScript = await callNoctisActiveLlm(authorPrompt, question, {
    temperature: 0.05,
    maxTokens: 1100,
    timeoutMs: 14_000,
  });

  let sympyExecution: CodeInterpreterResult | null = null;
  if (llmScript?.content) {
    const codeMatch = llmScript.content.match(/```(?:python3?|py)\s*\n([\s\S]+?)```/i);
    const pyCode = codeMatch?.[1]?.trim();
    if (pyCode) {
      const wrappedPrompt = `PACKAGES: sympy\n\`\`\`python\n${pyCode}\n\`\`\``;
      sympyExecution = await runAutonomousCodeInterpreterLoop(wrappedPrompt, {
        threadKey: threadKey ? `sympy-${threadKey}` : undefined,
        maxAttempts: 2,
      }).catch(() => null);
    }
  }

  const sympySucceeded = Boolean(sympyExecution && sympyExecution.finalExitCode === 0 && sympyExecution.finalStdout.trim().length > 0);

  const synthInput = [
    `USER PROBLEM: ${question}`,
    `DIMENSIONAL AUDIT: ${JSON.stringify(dimensionalAudit)}`,
    sympyExecution
      ? `SYMPY EXECUTION (${sympyExecution.runtimeTier}, exitCode=${sympyExecution.finalExitCode}):\nSTDOUT:\n${sympyExecution.finalStdout.slice(0, 2000)}\nSTDERR:\n${sympyExecution.finalStderr.slice(0, 600)}`
      : "SYMPY EXECUTION: NOT RUN",
  ].join("\n\n");

  const interpLlm = await callNoctisActiveLlm(
    "You are Noctis's Quantitative & Mathematical Verification Specialist. Present a crisp, rigorous solution grounded strictly in the Dimensional Audit and SymPy execution stdout. Clearly distinguish: (1) Exact calculated baseline, (2) Units & dimensional verification, (3) Limit-behavior sanity check, and (4) Missing assumptions / why a calculated estimate is NOT yet a validated engineering design. If SymPy failed, state the failure honestly.",
    synthInput,
    { temperature: 0.1, maxTokens: 700, timeoutMs: 12_000 },
  );

  const interpretation =
    interpLlm?.content?.trim() ||
    (sympySucceeded
      ? `SymPy verified calculation succeeded (${sympyExecution!.runtimeTier}). See exact verified output below.`
      : `Completed pre-calculation dimensional & structural audit. SymPy execution was unavailable or exited non-zero; no unverified symbolic result was fabricated.`);

  return {
    auditId,
    timestamp,
    question,
    dimensionalAudit,
    sympyExecution,
    sympySucceeded,
    interpretation,
    durationMs: Math.round((performance.now() - t0) * 100) / 100,
  };
}

export function formatSymbolicMathReport(res: SymbolicMathResult): string {
  const dim = res.dimensionalAudit;
  const dimTable =
    dim.findings.length > 0
      ? [
          `### Pre-Calculation Structural & Dimensional Audit`,
          `| Check Class | Finding | Engineering Verification |`,
          `| :--- | :--- | :--- |`,
          ...dim.findings.map((f) => `| \`${f.severity}\` | **${f.item}** | ${f.detail} |`),
        ].join("\n")
      : "";

  const sizingCallout =
    dim.idealDeliveredMWh !== null
      ? [
          `### Deterministic Baseline Energy vs. Nameplate Separation`,
          `- **Delivered Energy (Ideal, Pre-Loss):** **\`${dim.idealDeliveredMWh} MWh\`** (\`${dim.detectedPowerMW} MW × ${dim.detectedDurationHours} h\`)`,
          dim.adjustedNameplateMWh !== null
            ? `- **Loss/Window-Adjusted Nameplate Estimate:** **\`${dim.adjustedNameplateMWh} MWh\`** *(using efficiency=${dim.detectedEfficiencyPct}%${dim.detectedDodPct ? `, DoD=${dim.detectedDodPct}%` : ""}${dim.detectedReservePct ? `, reserve=${dim.detectedReservePct}%` : ""})*`
            : `- **Validated Nameplate Sizing:** **\`INSUFFICIENT_PARAMETERS\`** — requires explicit efficiency, usable DoD window, and reserve margin before moving from baseline estimate to validated engineering design.`,
        ].join("\n")
      : "";

  const sympySection = res.sympyExecution
    ? [
        `### Executable SymPy Verification (\`${res.sympyExecution.runtimeTier}\` · Exit \`${res.sympyExecution.finalExitCode}\`)`,
        res.sympyExecution.finalStdout
          ? ["```text", res.sympyExecution.finalStdout.slice(0, 2200), "```"].join("\n")
          : `> **Honest Execution Report:** SymPy returned exit code \`${res.sympyExecution.finalExitCode}\` (${res.sympyExecution.finalStderr.slice(0, 300) || "empty stdout"}). No result was invented.`,
      ].join("\n")
    : "";

  return [
    `## Noctis Symbolic Math & Dimensional Consistency Engine (\`NOCTIS-MATH-SYM-001\`)`,
    `**Audit ID:** \`${res.auditId}\` · **SymPy Verified:** \`${res.sympySucceeded ? "YES" : "NO"}\` · **Dimensional Findings:** \`${dim.findings.length}\` · **Latency:** \`${res.durationMs} ms\``,
    "",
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
