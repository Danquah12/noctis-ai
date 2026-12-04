/**
 * ============================================================================
 * NOCTIS COMPUTE-THEN-EXPLAIN FIRECRACKER VERIFICATION SCRATCHPAD
 * Subsystem: NOCTIS-COMPUTE-EXPLAIN-001
 * ============================================================================
 * Eliminates LLM mental-arithmetic, algebraic factor-of-2, root-finding, and
 * discrete-counting errors on concrete quantitative STEM problems by:
 *   1. Synthesizing a tiny Python 3 stdlib-only verification script (fast tier).
 *   2. Executing it live inside an isolated zero-network Firecracker MicroVM (~1s).
 *   3. Injecting the exact verified stdout as a trusted scratchpad so the final
 *      reasoning pass locks every reported number, fraction, and count to truth.
 *
 * Fails open cleanly (returns null) if the prompt isn't a concrete numeric STEM
 * computation or if sandbox execution fails/times out.
 */

import { executeArbitraryCodeInMicroVm } from "./noctis-microvm-sandbox.server.ts";
import { extractLargestPythonBlock, isStdlibOnlyPython } from "./noctis-code-self-verify.server.ts";

export type ScratchpadModelChatFn = (
  messages: { role: string; content: string }[],
  opts?: {
    maxTokens?: number;
    temperature?: number;
    tier?: "fast" | "reasoning";
    thinkingLevel?: "minimal" | "low" | "medium" | "high";
  },
) => Promise<{ text: string } | { error: string }>;

const COMPUTE_VERB_RE =
  /\b(?:compute|calculate|evaluate|solve|derive|find|count|determine|estimate|price)\b/i;

const QUANT_STEM_SIGNAL_RE =
  /\b(?:equation|integral|derivative|eigenvalue|determinant|matrix|trace|\bmod\b|congruence|pell|diophantine|probability|extinction|branching|random\s+walk|absorption|markov|queue|jackson|m\/m\/\d|wilson|odds\s+ratio|chi-?squared|bayes|ppv|npv|pharmacokinetic|half-?life|steady[- ]?state|lindblad|hamiltonian|bloch|waveguide|cutoff|relativistic|lorentz|equilibrium|\bph\b|\bpka\d?\b|enthalpy|entropy|gibbs|black[- ]?scholes|bond|duration|buck\s+converter|inductance|spring|frequency|overshoot|transfer\s+function|channel\s+capacity|rsa\b|totient|spanning\s+tree|mst\b|lora|quorum|polynomial|series|taylor|y''|ivp|initial\s+value|colorings?|dihedral)\b/i;

const EXCLUDE_RE =
  /\b(?:do\s+not|don'?t|never|without)\s+(?:using\s+|running\s+|executing\s+|any\s+)?(?:code|python|scripts?)|\b(?:build|create)\s+(?:a\s+|an\s+)?(?:(?:self-?contained|functional)\s+){0,2}(?:browser-?based|interactive)\b|\bwrite\s+(?:a\s+)?(?:complete|self-?contained)?\s*python\s*(?:3\s+)?(?:function|class|script)\b|\b(?:hypothetical\s+software\s+agreement|fictional\s+legal|data\s+retention\s+policy|electronic\s+signature)\b/i;

export function shouldRunComputeScratchpad(question: string): boolean {
  const q = String(question || "").trim();
  if (q.length < 24 || q.length > 2600) return false;
  if (EXCLUDE_RE.test(q)) return false;
  if (!COMPUTE_VERB_RE.test(q)) return false;
  if (!QUANT_STEM_SIGNAL_RE.test(q)) return false;
  const numMatches = q.match(/\d+/g);
  if (!numMatches || numMatches.length < 2) return false;
  return true;
}

const SCRATCHPAD_SYSTEM_PROMPT = `You are Noctis Exact Numeric Verification Scratchpad Generator (NOCTIS-COMPUTE-EXPLAIN-001).
Write a SHORT, SELF-CONTAINED Python 3 script using ONLY the Python standard library (math, cmath, fractions, decimal, itertools, statistics) that computes EVERY numerical value, exact fraction, root, eigenvalue, matrix entry, or discrete count requested by the user.

STRICT RULES:
1. Output ONLY one fenced \`\`\`python ... \`\`\` code block. Zero prose outside the block.
2. STDLIB ONLY: NEVER import numpy, scipy, sympy, mpmath, or any third-party package!
3. EXACT & FIRST-PRINCIPLES VERIFICATION:
   - Use \`fractions.Fraction\` or exact \`int\` arithmetic for rational/combinatorial/number-theory/random-walk/queueing problems, and print BOTH the exact fraction and 10-digit decimal.
   - For transcendental/polynomial root-finding (e.g., branching extinction \`q = exp(lam*(q-1))\`, acid-base charge balance), use high-accuracy bisection or Newton's method (100 iterations) and assert \`abs(f(root)) < 1e-12\`.
   - For quantum Lindblad master equations \`d(rho)/dt = -1j*(H@rho - rho@H) + L@rho@L_dag - 0.5*(L_dag@L@rho + rho@L_dag@L) = 0\`, build the EXACT 2x2 complex matrices \`H\` and \`L\` directly from the prompt (respecting every factor of 1/2 in \`H = (Omega/2)*sigma_x\`), form the linear system for \`rho\` + \`Tr(rho)=1\`, solve by Gaussian elimination in \`cmath\`, and assert \`max(abs(residual)) < 1e-12\`!
   - For ODE initial value problems, derive exact constants from the initial conditions, verify \`y(0)\`, \`y'(0)\`, and \`a*y''+b*y'+c*y == 0\` numerically, and print \`y(t_eval)\` to 10 decimal places.
   - For discrete enumerations (waveguide modes below frequency f, modular solutions, MST edges, dihedral orbits), enumerate EVERY qualifying item explicitly and print the full list AND its exact \`len()\`.
4. Keep runtime < 0.5 seconds and print clear \`KEY = VALUE\` lines.`;

export async function runComputeVerifyScratchpad(
  question: string,
  modelChatFn: ScratchpadModelChatFn,
): Promise<{ systemBlock: string; stdout: string; durationMs: number } | null> {
  if (!shouldRunComputeScratchpad(question)) return null;

  try {
    const draft = await modelChatFn(
      [
        { role: "system", content: SCRATCHPAD_SYSTEM_PROMPT },
        { role: "user", content: question },
      ],
      { temperature: 0.0, maxTokens: 1800, tier: "reasoning", thinkingLevel: "medium" },
    );
    if ("error" in draft || !draft.text) return null;

    const code = extractLargestPythonBlock(draft.text);
    if (!code || !isStdlibOnlyPython(code)) return null;
    if (/\b(?:open\s*\(|urllib|http\.client|socket|subprocess|os\.system|input\s*\()\b/.test(code)) return null;

    const exec = await executeArbitraryCodeInMicroVm({
      language: "python",
      code,
      packages: [],
      packageManager: "none",
      networkMode: "deny-all",
      source: "fenced-block",
    });

    if (exec.runtimeTier === "UNAVAILABLE_NO_RUNTIME" || exec.exitCode !== 0) {
      return null;
    }

    const cleanOut = (exec.stdout || "").trim();
    if (cleanOut.length < 4 || /(?:^|[\s:=])(?:nan|-?inf)(?:$|[\s,;])/im.test(cleanOut)) {
      return null;
    }

    const boundedOut = cleanOut.slice(0, 2400);
    const boundedCode = code.slice(0, 1800);
    const systemBlock = [
      "### VERIFIED PYTHON COMPUTATION SCRATCHPAD (`NOCTIS-COMPUTE-EXPLAIN-001` · Isolated Firecracker `exitCode=0`)",
      "The following Python 3 script was executed in an isolated sandbox on the user's inputs:",
      "```python",
      boundedCode,
      "```",
      "Executed stdout:",
      "```text",
      boundedOut,
      "```",
      "MANDATORY GROUNDING & SANITY-CHECK RULE: First verify that the script's formulas, matrix entries, and basis conventions (e.g., excited-state population `rho_ee < 0.5` under passive spontaneous emission, exact Wilson score formula `z*sqrt((p(1-p) + z^2/(4n))/n)/(1+z^2/n)`, exact quadratic roots) match the user's prompt. Once verified, lock EVERY final numerical value, exact fraction, root, and discrete count in your explanation to these exact executed Python results so zero mental-arithmetic drift occurs. If you detect a setup/basis bug in the script, explicitly correct it rather than blindly copying an erroneous line.",
    ].join("\n");

    return { systemBlock, stdout: boundedOut, durationMs: exec.durationMs };
  } catch {
    return null;
  }
}
