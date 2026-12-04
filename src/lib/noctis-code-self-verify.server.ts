/**
 * ============================================================================
 * NOCTIS STANDALONE PYTHON CODE SELF-VERIFIER & 1-SHOT REPAIR GATE
 * Subsystem: NOCTIS-CODE-SELF-VERIFY-001
 * ============================================================================
 * Whenever Noctis emits a standalone Python implementation with inline
 * assertions/tests for a coding request, this gate executes the emitted code
 * in an isolated zero-network Firecracker MicroVM BEFORE returning to the user.
 * If execution fails (AssertionError, SyntaxError, TypeError, etc.), it runs
 * a 1-shot LLM repair with the exact stderr traceback and re-verifies.
 */

import { executeArbitraryCodeInMicroVm } from "./noctis-microvm-sandbox.server.ts";

const STDLIB_SAFE_MODULES = new Set([
  "abc", "array", "ast", "base64", "bisect", "calendar", "cmath", "collections",
  "contextlib", "copy", "csv", "dataclasses", "datetime", "decimal", "enum",
  "fractions", "functools", "hashlib", "heapq", "hmac", "io", "itertools",
  "json", "math", "numbers", "operator", "pathlib", "pprint", "queue",
  "random", "re", "secrets", "statistics", "string", "struct", "sys",
  "textwrap", "time", "traceback", "typing", "unittest", "uuid", "warnings",
  "zoneinfo", "asyncio", "concurrent",
]);

export function extractLargestPythonBlock(markdown: string): string | null {
  const re = /```(?:python|py)\s*\n([\s\S]*?)```/gi;
  let best: string | null = null;
  for (const m of markdown.matchAll(re)) {
    const code = (m[1] || "").trim();
    if (code.length >= 40 && (!best || code.length > best.length)) {
      best = code;
    }
  }
  return best;
}

export function isStdlibOnlyPython(code: string): boolean {
  const importRe = /^\s*(?:import\s+([a-zA-Z_][a-zA-Z0-9_]*)|from\s+([a-zA-Z_][a-zA-Z0-9_]*)\s+import\b)/gm;
  for (const m of code.matchAll(importRe)) {
    const mod = m[1] || m[2] || "";
    if (mod && !STDLIB_SAFE_MODULES.has(mod)) {
      return false;
    }
  }
  return true;
}

export function shouldSelfVerifyPythonResponse(question: string, responseMarkdown: string): boolean {
  if (!/\bpython\b/i.test(question)) return false;
  if (/\b(?:do\s+not|don'?t|never|without)\s+(?:run|running|execute|executing)\b/i.test(question)) return false;
  const code = extractLargestPythonBlock(responseMarkdown);
  if (!code) return false;
  if (!/\b(?:def|class)\s+[A-Za-z_]/m.test(code)) return false;
  if (!/\b(?:assert\s+|unittest\.main|TestCase)\b/.test(code)) return false;
  if (!isStdlibOnlyPython(code)) return false;
  // Never execute scripts that try to open arbitrary external files or network sockets
  if (/\b(?:open\s*\(|urllib|http\.client|socket|subprocess|os\.system|input\s*\()\b/.test(code)) return false;
  return true;
}

export async function verifyAndRepairStandalonePython(
  question: string,
  responseBody: string,
  repairFn: (brokenCode: string, stderr: string) => Promise<string | null>,
): Promise<string> {
  if (!shouldSelfVerifyPythonResponse(question, responseBody)) {
    return responseBody;
  }
  const code = extractLargestPythonBlock(responseBody);
  if (!code) return responseBody;

  try {
    const exec1 = await executeArbitraryCodeInMicroVm({
      language: "python",
      code,
      packages: [],
      packageManager: "none",
      networkMode: "deny-all",
      source: "fenced-block",
    });

    if (exec1.runtimeTier === "UNAVAILABLE_NO_RUNTIME") {
      return responseBody;
    }

    if (exec1.exitCode === 0) {
      return `${responseBody}\n\n> **✓ Noctis Live Code Verification (\`NOCTIS-CODE-SELF-VERIFY-001\`):** Executed standalone Python code and inline test suite in isolated Firecracker MicroVM (\`exitCode=0\`, \`${exec1.durationMs}ms\`).`;
    }

    // Attempt up to 2 traceback-guided repairs in Firecracker before falling back
    let currentCode = code;
    let currentStderr = (exec1.stderr || exec1.stdout || "Non-zero exit code").trim().slice(0, 1200);
    for (let repairAttempt = 1; repairAttempt <= 2; repairAttempt++) {
      const streamingHint =
        /\b(?:csv|chunk|quote)\b/i.test(question)
          ? "\nHINT FOR STREAMING CSV STATE MACHINES: Use an explicit 3-state machine (`NORMAL`, `IN_QUOTES`, `QUOTE_IN_QUOTES`) so an escaped `\"\"` split across 1-character chunks is handled deterministically without multi-character lookahead!"
          : "";
      const repairedMd = await repairFn(currentCode, `${currentStderr}${streamingHint}`);
      if (!repairedMd) break;
      const repairedCode = extractLargestPythonBlock(repairedMd);
      if (!repairedCode || !isStdlibOnlyPython(repairedCode)) break;

      const execRep = await executeArbitraryCodeInMicroVm({
        language: "python",
        code: repairedCode,
        packages: [],
        packageManager: "none",
        networkMode: "deny-all",
        source: "fenced-block",
      });

      if (execRep.exitCode === 0) {
        return `${repairedMd}\n\n> **✓ Noctis Live Code Verification (\`NOCTIS-CODE-SELF-VERIFY-001\`):** Caught runtime/assertion defect on initial draft, automatically repaired via traceback (attempt ${repairAttempt}), and verified passing in isolated Firecracker MicroVM (\`exitCode=0\`, \`${execRep.durationMs}ms\`).`;
      }
      currentCode = repairedCode;
      currentStderr = (execRep.stderr || execRep.stdout || "Non-zero exit code").trim().slice(0, 1200);
    }

    return responseBody;
  } catch {
    return responseBody;
  }
}
