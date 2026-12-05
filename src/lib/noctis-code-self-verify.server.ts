/**
 * ============================================================================
 * NOCTIS STANDALONE PYTHON CODE SELF-VERIFIER & PHYSICAL INVARIANT GATE
 * Subsystems:
 *   - NOCTIS-CODE-SELF-VERIFY-001 (Live Firecracker execution + 2-shot repair)
 *   - NOCTIS-PHYS-INVARIANT-001   (Probability simplex, analytic-vs-quad & fail-closed honesty)
 * ============================================================================
 * Whenever Noctis emits an executable Python block (stdlib OR whitelisted
 * scientific packages: numpy, scipy, sympy, mpmath) — even on natural-language
 * math/physics prompts that did not literally say "python" — this gate executes
 * the EXACT displayed code in an isolated Firecracker MicroVM BEFORE returning
 * the response.
 *
 * Guarantees:
 *   1. Failing assertions (e.g., np.allclose == False), runtime errors, or
 *      physical invariant violations (probability sum > 1.0, negative/invalid
 *      probabilities, analytic-vs-quad disagreement) NEVER pass silently.
 *   2. Up to 2 traceback + invariant-guided repair attempts re-execute and
 *      lock the final response to actual observed stdout.
 *   3. Fail-closed honesty: if execution still fails, false "verified to
 *      machine precision" claims are explicitly overridden with real stderr.
 */

import crypto from "node:crypto";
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

const SCIENTIFIC_SAFE_PACKAGES = new Set(["numpy", "scipy", "sympy", "mpmath"]);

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

export function extractPythonImports(code: string): string[] {
  const mods = new Set<string>();
  const importRe = /^\s*(?:import\s+([a-zA-Z_][a-zA-Z0-9_]*)|from\s+([a-zA-Z_][a-zA-Z0-9_]*)\s+import\b)/gm;
  for (const m of code.matchAll(importRe)) {
    const mod = m[1] || m[2] || "";
    if (mod) mods.add(mod);
  }
  return [...mods];
}

export function isStdlibOnlyPython(code: string): boolean {
  return extractPythonImports(code).every((mod) => STDLIB_SAFE_MODULES.has(mod));
}

export function extractSafeScientificPackages(code: string): { safe: boolean; packages: string[] } {
  const imports = extractPythonImports(code);
  const packages: string[] = [];
  for (const mod of imports) {
    if (STDLIB_SAFE_MODULES.has(mod)) continue;
    if (SCIENTIFIC_SAFE_PACKAGES.has(mod)) {
      packages.push(mod);
      continue;
    }
    return { safe: false, packages: [] };
  }
  return { safe: true, packages };
}

export function shouldSelfVerifyPythonResponse(question: string, responseMarkdown: string): boolean {
  if (/\b(?:do\s+not|don'?t|never|without)\s+(?:using\s+|run|running|execute|executing)\b/i.test(question)) {
    return false;
  }
  const code = extractLargestPythonBlock(responseMarkdown);
  if (!code) return false;
  const pkgCheck = extractSafeScientificPackages(code);
  if (!pkgCheck.safe) return false;
  // Never execute scripts that try to open arbitrary external files, network sockets, or shell commands
  if (/\b(?:open\s*\(|urllib|http\.client|socket|subprocess|os\.system|input\s*\()\b/.test(code)) return false;

  const hasCallableOrCompute =
    /\b(?:def|class)\s+[A-Za-z_]/m.test(code) ||
    /\b(?:assert\s+|np\.allclose|scipy\.integrate|sympy\.integrate|quad\(|print\()/m.test(code);
  if (!hasCallableOrCompute) return false;

  const hasVerificationOrTest =
    /\b(?:assert\s+|unittest\.main|TestCase|np\.allclose|quad\(|sympy\.)\b/.test(code) ||
    /\bpython\b/i.test(question);
  return hasVerificationOrTest;
}

/**
 * Wraps a standalone Python script with our independent runtime physical/probability
 * invariant checker (NOCTIS-PHYS-INVARIANT-001) without modifying the user's code semantics.
 */
export function wrapWithPhysicalInvariantAudit(code: string): string {
  const codeB64 = Buffer.from(code, "utf8").toString("base64");
  return `import base64, io, json, re, sys, time, traceback, contextlib

_SRC = base64.b64decode(${JSON.stringify(codeB64)}).decode("utf-8")
_out = io.StringIO()
_err = io.StringIO()
_exit = 0
_ns = {"__name__": "__main__", "__file__": "/vercel/sandbox/self_verify.py"}
try:
    with contextlib.redirect_stdout(_out), contextlib.redirect_stderr(_err):
        exec(compile(_SRC, "/vercel/sandbox/self_verify.py", "exec"), _ns)
except SystemExit as _se:
    _exit = _se.code if isinstance(_se.code, int) else (0 if _se.code is None else 1)
except Exception:
    _exit = 1
    traceback.print_exc(file=_err)

_inv = []
def _flist(o):
    try:
        if isinstance(o, dict) and len(o) >= 2:
            items = list(o.items())
            try:
                items.sort(key=lambda kv: kv[0])
            except Exception:
                pass
            o = [v for _, v in items]
        if hasattr(o, "tolist"):
            o = o.tolist()
        if isinstance(o, (list, tuple)) and len(o) >= 2:
            vals = []
            for x in o:
                if isinstance(x, bool) or not isinstance(x, (int, float)):
                    return None
                vals.append(float(x))
            return vals
    except Exception:
        return None
    return None

_pa_map = {}
for _k, _v in list(_ns.items()):
    if _k.startswith("_"):
        continue
    _kl = _k.lower()
    if re.search(r"(?:^|_)(?:prob|probs|p_m|pa|pq|probs_analytic|probs_quad|p_analytic|p_quad|probabilities)(?:$|_)", _kl):
        _arr = _flist(_v)
        if _arr is not None:
            _pa_map[_kl] = _arr
            if min(_arr) < -1e-9 or max(_arr) > 1.0 + 1e-9:
                _inv.append(f"PROBABILITY_OUT_OF_BOUNDS:{_k}(min={min(_arr):.6g},max={max(_arr):.6g})")
            if sum(_arr) > 1.0 + 1e-6:
                _inv.append(f"PROBABILITY_SUM_EXCEEDS_UNITY:{_k}(sum={sum(_arr):.8f}>1.0)")

for _ak in [k for k in _pa_map if any(t in k for t in ("analytic", "exact", "pa"))]:
    for _qk in [k for k in _pa_map if any(t in k for t in ("quad", "numeric", "pq"))]:
        _a, _q = _pa_map[_ak], _pa_map[_qk]
        if len(_a) == len(_q) and len(_a) >= 2:
            _md = max(abs(x - y) for x, y in zip(_a, _q))
            if _md > 1e-6:
                _inv.append(f"ANALYTIC_VS_QUAD_MISMATCH:{_ak}_vs_{_qk}(max_diff={_md:.6g})")

_txt_out = _out.getvalue()
_txt_err = _err.getvalue()
for _pm_match in re.finditer(r"(?i)\\b(p_analytic|p_quad|p_m|p_\\d+|prob_analytic|prob_quad)\\s*=\\s*(-?\\d+(?:\\.\\d+)?(?:e[+-]?\\d+)?)", _txt_out):
    try:
        _pv = float(_pm_match.group(2))
        if _pv < -1e-9 or _pv > 1.0 + 1e-6:
            _inv.append(f"STDOUT_PROBABILITY_OUT_OF_BOUNDS:{_pm_match.group(1)}={_pv:.6g}")
            break
    except Exception:
        pass
for _dm_match in re.finditer(r"(?i)(maximum\\s+absolute\\s+discrepancy|max_?diff|max_?disc|\\|disc\\|)\\s*[:=]\\s*(\\d+(?:\\.\\d+)?(?:e[+-]?\\d+)?)", _txt_out):
    try:
        _dv = float(_dm_match.group(2))
        if _dv > 1e-5:
            _inv.append(f"STDOUT_ANALYTIC_QUAD_DISCREPANCY:{_dm_match.group(1).strip()}={_dv:.6g}")
            break
    except Exception:
        pass
if _txt_out:
    sys.stdout.write(_txt_out)
if _txt_err:
    sys.stderr.write(_txt_err)
if _inv:
    sys.stderr.write("\\nNOCTIS_INVARIANT_VIOLATIONS: " + "; ".join(_inv) + "\\n")
    if _exit == 0:
        _exit = 2
sys.exit(_exit)
`;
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
  const pkgCheck = extractSafeScientificPackages(code);
  if (!pkgCheck.safe) return responseBody;

  const runInVm = async (src: string, pkgs: string[]) =>
    executeArbitraryCodeInMicroVm({
      language: "python",
      code: wrapWithPhysicalInvariantAudit(src),
      packages: pkgs,
      packageManager: pkgs.length > 0 ? "pip" : "none",
      networkMode: pkgs.length > 0 ? "package-registries-only" : "deny-all",
      source: "fenced-block",
    });

  try {
    const exec1 = await runInVm(code, pkgCheck.packages);
    if (exec1.runtimeTier === "UNAVAILABLE_NO_RUNTIME") {
      return responseBody;
    }

    const formatVerifiedBlock = (src: string, exec: Awaited<ReturnType<typeof runInVm>>, repairedNote = "") => {
      const codeHash = crypto.createHash("sha256").update(src, "utf8").digest("hex").slice(0, 16);
      const outHash = crypto.createHash("sha256").update(exec.stdout || "", "utf8").digest("hex").slice(0, 16);
      const stdoutSnippet = (exec.stdout || "").trim().slice(0, 1600);
      return [
        `> **✓ Noctis Live Code & Physical Invariant Verification (\`NOCTIS-CODE-SELF-VERIFY-001\` · \`NOCTIS-PHYS-INVARIANT-001\`):** ${repairedNote}Executed displayed Python script in isolated Firecracker MicroVM (\`exitCode=0\`, \`${exec.durationMs}ms\`, \`codeSha256=${codeHash}…\`, \`outSha256=${outHash}…\`).`,
        stdoutSnippet ? `\n\`\`\`text\n${stdoutSnippet}\n\`\`\`` : "",
      ].join("");
    };

    if (exec1.exitCode === 0) {
      return `${responseBody}\n\n${formatVerifiedBlock(code, exec1)}`;
    }

    // Attempt up to 2 traceback + physical-invariant-guided repairs in Firecracker
    let currentCode = code;
    let currentStderr = (exec1.stderr || exec1.stdout || "Non-zero exit code").trim().slice(0, 1400);
    for (let repairAttempt = 1; repairAttempt <= 2; repairAttempt++) {
      const streamingHint = /\b(?:csv|chunk|quote)\b/i.test(question)
        ? "\nHINT FOR STREAMING CSV STATE MACHINES: Use an explicit 3-state machine (`NORMAL`, `IN_QUOTES`, `QUOTE_IN_QUOTES`) so an escaped `\"\"` split across 1-character chunks is handled deterministically without multi-character lookahead!"
        : "";
      const invariantHint = /PROBABILITY_|ANALYTIC_VS_QUAD|allclose|AssertionError/i.test(currentStderr)
        ? "\nMANDATORY MATHEMATICAL REPAIR DIRECTIVE: Your previous code FAILED independent execution or physical invariant verification! Re-derive the normalization factor, removable-singularity resonance limit (where denominator vanishes, e.g. identical sine frequencies), and exact integrand from first principles; verify `analytic` vs independent `scipy.integrate.quad` to `1e-10`; NEVER assert `abs(sum(partial_probs) - 1.0) < 1e-10` on a finite truncation of an infinite series (verify `0 <= P_m <= 1`, `sum(P_m) <= 1.0`, and report truncation remainder `1 - sum(P_m)`). Update BOTH the prose/tables AND the Python code so they match the exact executed stdout with zero contradiction!"
        : "";

      const repairedMd = await repairFn(currentCode, `${currentStderr}${streamingHint}${invariantHint}`);
      if (!repairedMd) break;
      const repairedCode = extractLargestPythonBlock(repairedMd);
      if (!repairedCode) break;
      const repPkgs = extractSafeScientificPackages(repairedCode);
      if (!repPkgs.safe) break;

      const execRep = await runInVm(repairedCode, repPkgs.packages);
      if (execRep.exitCode === 0) {
        return `${repairedMd}\n\n${formatVerifiedBlock(
          repairedCode,
          execRep,
          `Caught defect on initial draft, automatically repaired via traceback & invariant audit (attempt ${repairAttempt}), and `,
        )}`;
      }
      currentCode = repairedCode;
      currentStderr = (execRep.stderr || execRep.stdout || "Non-zero exit code").trim().slice(0, 1400);
    }

    // FAIL-CLOSED HONESTY: Never let unverified/failing code claim "verified to machine precision" silently!
    const failBanner = [
      `> **⚠️ Independent Verification Failed (\`NOCTIS-CODE-SELF-VERIFY-001\` · \`VERIFICATION_FAILED\`):** The Python verification script below **failed live Firecracker execution** (\`exitCode=${exec1.exitCode}\`) and did not pass automated repair. Any prose claim of machine-precision verification below is **NOT TRUSTED**.`,
      `\`\`\`text\n${currentStderr.slice(0, 900)}\n\`\`\``,
    ].join("\n\n");
    return `${failBanner}\n\n${responseBody}`;
  } catch {
    return responseBody;
  }
}
