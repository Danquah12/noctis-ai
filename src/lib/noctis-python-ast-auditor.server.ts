/**
 * ============================================================================
 * NOCTIS PYTHON AST PRE-FLIGHT AUDITOR & STRUCTURED SANDBOX ENVELOPE
 * Subsystems:
 *   - NOCTIS-AST-AUDIT-001   (Real Python `ast` syntax-tree invariant checks)
 *   - NOCTIS-ENVELOPE-001    (Typed JSON execution envelope outside solver trust)
 * ============================================================================
 * Pillars 2 & 3 of Zero-Adjustment Architectural Maturity:
 *   Replaces fragile regex code checks with real Python `ast.parse()` analysis
 *   inside the sandbox (< 8 ms), immune to comments/formatting/whitespace, and
 *   returns structured telemetry (versions, AST violations, digests, precision
 *   exponents, untrusted claims) cleanly separated from raw solver stdout.
 */

import type { ExecutionContract } from "./noctis-intent-contract.server.ts";

export interface AstViolation {
  ruleId: string;
  line: number;
  message: string;
}

export interface SandboxSupervisorEnvelope {
  astPassed: boolean;
  astViolations: AstViolation[];
  invariantViolations?: string[];
  installedVersions: Record<string, string>;
  uniqueDigests: string[];
  maxSubFloat64Exponent: number | null;
  untrustedClaims: string[];
  solverDurationMs: number;
}

const ENVELOPE_START = "<<<NOCTIS_SUPERVISOR_ENVELOPE>>>";
const ENVELOPE_END = "<<<END_NOCTIS_SUPERVISOR_ENVELOPE>>>";

/**
 * Wraps an arbitrary Python solver script inside a lightweight stdlib-only
 * Noctis Supervisor Runner that:
 *   1. Audits the real Python AST against contract structural invariants (< 8 ms).
 *   2. Executes the unmodified solver script in an isolated `__main__` namespace.
 *   3. Emits a structured JSON envelope separated cleanly from raw solver stdout.
 */
export function wrapPythonWithAstAndEnvelope(
  solverCode: string,
  contract: ExecutionContract,
): string {
  const codeB64 = Buffer.from(solverCode, "utf8").toString("base64");
  const cfg = {
    requiresSampleStdDdof1: Boolean(contract.requiresSampleStdDdof1),
    requiresPrecisionDigits: contract.requestedPrecisionDigits || 0,
    allowFloatDowngrade: Boolean(contract.hasDeliberatePrecisionDowngradeTest),
    requiresQuadFullOutput: contract.deliverables.some((d) => d.id === "DELIV-QUAD-NEVAL"),
    requiresIndependentQuadCheck: Boolean(contract.requiresIndependentQuadCheck),
    requiresCanonicalSerialization: Boolean(contract.requiresCanonicalSerialization),
    requiresExactFraction: Boolean(contract.requiresExactRationalConstruction),
  };

  return `import ast, base64, io, json, re, sys, time, traceback, contextlib

_SOLVER_SRC = base64.b64decode(${JSON.stringify(codeB64)}).decode("utf-8")
_CFG = json.loads(${JSON.stringify(JSON.stringify(cfg))})
_VIOLATIONS = []

def _attr_chain(node):
    parts = []
    cur = node
    while isinstance(cur, ast.Attribute):
        parts.append(cur.attr)
        cur = cur.value
    if isinstance(cur, ast.Name):
        parts.append(cur.id)
    return ".".join(reversed(parts))

def _run_ast_audit(src, cfg):
    try:
        tree = ast.parse(src)
    except SyntaxError as e:
        _VIOLATIONS.append({"ruleId": "AST-SYNTAX", "line": e.lineno or 0, "message": f"SyntaxError: {e.msg}"})
        return

    parent_map = {}
    for parent in ast.walk(tree):
        for child in ast.iter_child_nodes(parent):
            parent_map[child] = parent

    std_calls = 0
    std_has_ddof1 = False
    has_fraction_call = False
    has_le_dtype = False
    has_contiguous_or_c = False
    quad_calls = 0
    quad_full_output = False

    for node in ast.walk(tree):
        if isinstance(node, ast.Call):
            fn_name = _attr_chain(node.func)
            kw_map = {kw.arg: kw.value for kw in node.keywords if kw.arg}

            # 1. Forbid unsafe locals() method-existence checks
            if fn_name == "locals":
                _VIOLATIONS.append({"ruleId": "AST-NO-LOCALS", "line": node.lineno, "message": "Unsafe locals() call detected; use explicit structured records dict instead."})

            # 2. Sample standard deviation ddof=1 audit
            if fn_name == "std" or fn_name.endswith(".std"):
                std_calls += 1
                ddof_node = kw_map.get("ddof")
                if isinstance(ddof_node, ast.Constant) and ddof_node.value == 1:
                    std_has_ddof1 = True

            # 3. SciPy quad full_output=1/True audit
            if fn_name == "quad" or fn_name.endswith(".quad"):
                if not fn_name.startswith("mp.") and not fn_name.startswith("mpmath."):
                    quad_calls += 1
                    fo = kw_map.get("full_output")
                    if isinstance(fo, ast.Constant) and (fo.value is True or fo.value == 1):
                        quad_full_output = True

            # 4. Exact rational Fraction() audit
            if fn_name == "Fraction" or fn_name.endswith(".Fraction"):
                has_fraction_call = True

            # 5. Canonical little-endian C-order serialization audit
            if fn_name.endswith("ascontiguousarray") or fn_name.endswith(".astype"):
                if fn_name.endswith("ascontiguousarray"):
                    has_contiguous_or_c = True
                for arg in list(node.args) + list(kw_map.values()):
                    if isinstance(arg, ast.Constant) and isinstance(arg.value, str) and arg.value in ("<f8", "<i8"):
                        has_le_dtype = True
            if fn_name.endswith(".tobytes"):
                ord_node = kw_map.get("order")
                if isinstance(ord_node, ast.Constant) and ord_node.value == "C":
                    has_contiguous_or_c = True

            # 6. Unauthorized float() downgrade on arbitrary-precision mpmath values/metrics
            if cfg["requiresPrecisionDigits"] >= 20 and not cfg["allowFloatDowngrade"] and fn_name == "float" and node.args:
                parent = parent_map.get(node)
                is_upward_mpf = isinstance(parent, ast.Call) and _attr_chain(parent.func).endswith("mpf")
                if not is_upward_mpf:
                    arg_src = ast.get_source_segment(src, node.args[0]) or ""
                    if re.search(r"\\b(?:mp\\.|mpmath\\.|cond_m|fwd_err_m|err_m|res_m|norm_res_m|ref_mp|reference_mp|x_m\\b|b_m\\b|H_m\\b)", arg_src):
                        _VIOLATIONS.append({
                            "ruleId": "AST-NO-FLOAT-MP-DOWNGRADE",
                            "line": node.lineno,
                            "message": f"Unauthorized float() cast on arbitrary-precision value: float({arg_src[:60]})",
                        })

    if cfg["requiresSampleStdDdof1"] and std_calls > 0 and not std_has_ddof1:
        _VIOLATIONS.append({"ruleId": "AST-STD-DDOF1", "line": 0, "message": "std() called without ddof=1 for sample standard deviation."})
    if cfg["requiresQuadFullOutput"] and quad_calls > 0 and not quad_full_output:
        _VIOLATIONS.append({"ruleId": "AST-QUAD-FULL-OUTPUT", "line": 0, "message": "scipy.integrate.quad() called without full_output=1 to capture neval."})
    if cfg.get("requiresIndependentQuadCheck") and quad_calls == 0:
        _VIOLATIONS.append({"ruleId": "AST-INDEPENDENT-QUAD-REQUIRED", "line": 0, "message": "Symbolic overlap/transition-probability script MUST cross-check against independent scipy.integrate.quad() of the physical integrand."})
    if cfg["requiresCanonicalSerialization"] and not (has_le_dtype and has_contiguous_or_c):
        _VIOLATIONS.append({"ruleId": "AST-CANONICAL-SERIALIZATION", "line": 0, "message": "Missing canonical little-endian (<f8/<i8) C-contiguous serialization in AST."})
    if cfg["requiresExactFraction"] and not has_fraction_call:
        _VIOLATIONS.append({"ruleId": "AST-EXACT-FRACTION", "line": 0, "message": "Missing canonical fractions.Fraction exact rational construction in AST."})

    # 7. Detect calling sympy.integrate() inside large loops (N >= 500) which causes 60s SIGKILL timeouts
    _sympy_int_fns = set()
    _func_defs = [n for n in ast.walk(tree) if isinstance(n, ast.FunctionDef)]
    for _fd in _func_defs:
        for _sub in ast.walk(_fd):
            if isinstance(_sub, ast.Call):
                _cn = _attr_chain(_sub.func)
                if _cn in ("integrate", "sp.integrate", "sympy.integrate"):
                    _sympy_int_fns.add(_fd.name)
    # One transitive hop (e.g. P_m -> analytical_c_m -> sp.integrate)
    for _fd in _func_defs:
        for _sub in ast.walk(_fd):
            if isinstance(_sub, ast.Call) and _attr_chain(_sub.func) in _sympy_int_fns:
                _sympy_int_fns.add(_fd.name)
    _has_large_N = any(isinstance(n, ast.Constant) and isinstance(n.value, int) and n.value >= 1000 for n in ast.walk(tree))
    for _node in ast.walk(tree):
        if isinstance(_node, ast.For):
            _iter_src = ast.get_source_segment(src, _node.iter) or ""
            _is_large_loop = bool(re.search(r"range\\s*\\([^)]*(?:[5-9]\\d{2}|\\d{4,}|\\bN\\b)", _iter_src)) and _has_large_N
            if _is_large_loop:
                for _sub in ast.walk(_node):
                    if isinstance(_sub, ast.Call):
                        _cn = _attr_chain(_sub.func)
                        if _cn in ("integrate", "sp.integrate", "sympy.integrate") or _cn in _sympy_int_fns:
                            _VIOLATIONS.append({
                                "ruleId": "AST-NO-SYMPY-IN-LARGE-LOOP",
                                "line": _sub.lineno,
                                "message": f"Calling SymPy symbolic integrate ({_cn}) inside large loop ({_iter_src[:40]}) causes sandbox timeout; derive symbolic formula ONCE and use vectorized NumPy for large-N sums.",
                            })
                            break

_run_ast_audit(_SOLVER_SRC, _CFG)

_buf_out = io.StringIO()
_buf_err = io.StringIO()
_exit_code = 0
_t0 = time.perf_counter()
_has_timeout_bomb = any(v.get("ruleId") == "AST-NO-SYMPY-IN-LARGE-LOOP" for v in _VIOLATIONS)
if _has_timeout_bomb:
    _exit_code = 1
    _buf_err.write("AST Pre-Flight Blocked: SymPy integrate() called inside large loop (would timeout). Use closed-form vectorized NumPy for large-N sums.\\n")
else:
    try:
        _ns = {"__name__": "__main__", "__file__": "/vercel/sandbox/solver.py"}
        with contextlib.redirect_stdout(_buf_out), contextlib.redirect_stderr(_buf_err):
            exec(compile(_SOLVER_SRC, "/vercel/sandbox/solver.py", "exec"), _ns)
    except SystemExit as _se:
        _exit_code = _se.code if isinstance(_se.code, int) else (0 if _se.code is None else 1)
    except Exception:
        _exit_code = 1
        traceback.print_exc(file=_buf_err)
_dur_ms = round((time.perf_counter() - _t0) * 1000.0, 2)
if _has_timeout_bomb:
    _ns = {}

_out_txt = _buf_out.getvalue()
_err_txt = _buf_err.getvalue()
if _out_txt:
    sys.stdout.write(_out_txt)
if _err_txt:
    sys.stderr.write(_err_txt)

_versions = {"python": sys.version.split()[0]}
for _pkg in ("numpy", "scipy", "mpmath", "sympy", "statsmodels"):
    _m = sys.modules.get(_pkg)
    if _m is not None and hasattr(_m, "__version__"):
        _versions[_pkg] = str(_m.__version__)

_digests = sorted(set(h.lower() for h in re.findall(r"\\b[a-fA-F0-9]{64}\\b", _out_txt)))
_exps = [int(e) for e in re.findall(r"[1-9](?:\\.\\d+)?e-(\\d{2,3})\\b", _out_txt, re.I) if int(e) >= 35]
_claims = sorted(set(re.findall(r"\\b(?:VERIFIED_EXECUTION_COMPLETE|ALL_TESTS_PASSED|WORKFLOW_STATUS:\\s*COMPLETE|VALIDATION_SUCCESS)\\b", _out_txt)))

# Independent Runtime Physical & Probability Invariant Audit (NOCTIS-PHYS-INVARIANT-001)
_INVARIANT_VIOLATIONS = []
def _to_float_list(_obj):
    try:
        if isinstance(_obj, dict) and len(_obj) >= 2:
            _items = list(_obj.items())
            try:
                _items.sort(key=lambda kv: kv[0])
            except Exception:
                pass
            _obj = [v for _, v in _items]
        if hasattr(_obj, "tolist"):
            _obj = _obj.tolist()
        if isinstance(_obj, (list, tuple)) and len(_obj) >= 2:
            _vals = []
            for _x in _obj:
                if isinstance(_x, bool):
                    return None
                if isinstance(_x, (int, float)):
                    _vals.append(float(_x))
                else:
                    return None
            return _vals
    except Exception:
        return None
    return None

_prob_arrays = {}
for _k, _v in list(_ns.items()):
    if _k.startswith("_"):
        continue
    _kl = _k.lower()
    if re.search(r"(?:^|_)(?:prob|probs|p_m|pa|pq|probs_analytic|probs_quad|p_analytic|p_quad|probabilities)(?:$|_)", _kl):
        _arr = _to_float_list(_v)
        if _arr is not None:
            _prob_arrays[_kl] = _arr
            _mn = min(_arr)
            _mx = max(_arr)
            _sm = sum(_arr)
            if _mn < -1e-9 or _mx > 1.0 + 1e-9:
                _INVARIANT_VIOLATIONS.append(f"PROBABILITY_OUT_OF_BOUNDS:{_k}(min={_mn:.6g},max={_mx:.6g})")
            if _sm > 1.0 + 1e-6:
                _INVARIANT_VIOLATIONS.append(f"PROBABILITY_SUM_EXCEEDS_UNITY:{_k}(sum={_sm:.8f}>1.0)")

# Cross-check independent analytical vs quadrature arrays if both exist in namespace
_analytic_keys = [k for k in _prob_arrays if any(t in k for t in ("analytic", "exact", "pa"))]
_quad_keys = [k for k in _prob_arrays if any(t in k for t in ("quad", "numeric", "pq"))]
for _ak in _analytic_keys:
    for _qk in _quad_keys:
        _a, _q = _prob_arrays[_ak], _prob_arrays[_qk]
        if len(_a) == len(_q) and len(_a) >= 2:
            _md = max(abs(x - y) for x, y in zip(_a, _q))
            if _md > 1e-6:
                _INVARIANT_VIOLATIONS.append(f"ANALYTIC_VS_QUAD_MISMATCH:{_ak}_vs_{_qk}(max_diff={_md:.6g})")

# Also audit raw stdout for printed out-of-bounds probabilities or large analytic-vs-quad discrepancies
for _pm_match in re.finditer(r"(?i)\\b(p_analytic|p_quad|p_m|p_\\d+|prob_analytic|prob_quad)\\s*=\\s*(-?\\d+(?:\\.\\d+)?(?:e[+-]?\\d+)?)", _out_txt):
    try:
        _pv = float(_pm_match.group(2))
        if _pv < -1e-9 or _pv > 1.0 + 1e-6:
            _INVARIANT_VIOLATIONS.append(f"STDOUT_PROBABILITY_OUT_OF_BOUNDS:{_pm_match.group(1)}={_pv:.6g}")
            break
    except Exception:
        pass

for _dm_match in re.finditer(r"(?i)(maximum\\s+absolute\\s+discrepancy|max_?diff|max_?disc|\\|disc\\|)\\s*[:=]\\s*(\\d+(?:\\.\\d+)?(?:e[+-]?\\d+)?)", _out_txt):
    try:
        _dv = float(_dm_match.group(2))
        if _dv > 1e-5:
            _INVARIANT_VIOLATIONS.append(f"STDOUT_ANALYTIC_QUAD_DISCREPANCY:{_dm_match.group(1).strip()}={_dv:.6g}")
            break
    except Exception:
        pass

_envelope = {
    "astPassed": len(_VIOLATIONS) == 0,
    "astViolations": _VIOLATIONS,
    "invariantViolations": _INVARIANT_VIOLATIONS,
    "installedVersions": _versions,
    "uniqueDigests": _digests,
    "maxSubFloat64Exponent": max(_exps) if _exps else None,
    "untrustedClaims": _claims,
    "solverDurationMs": _dur_ms,
}
sys.stdout.write("\\n${ENVELOPE_START}\\n" + json.dumps(_envelope) + "\\n${ENVELOPE_END}\\n")
sys.exit(_exit_code)
`;
}

/**
 * Splits the structured Supervisor Envelope cleanly out of raw sandbox stdout,
 * returning 100% unmodified solver stdout alongside the parsed typed envelope.
 */
export function extractSupervisorEnvelope(rawStdout: string): {
  cleanStdout: string;
  envelope: SandboxSupervisorEnvelope | null;
} {
  const s = String(rawStdout || "");
  const startIdx = s.indexOf(ENVELOPE_START);
  const endIdx = s.indexOf(ENVELOPE_END);
  if (startIdx < 0 || endIdx <= startIdx) {
    return { cleanStdout: s, envelope: null };
  }
  const jsonText = s.slice(startIdx + ENVELOPE_START.length, endIdx).trim();
  const cleanStdout = `${s.slice(0, startIdx)}${s.slice(endIdx + ENVELOPE_END.length)}`.trim();
  try {
    const parsed = JSON.parse(jsonText) as SandboxSupervisorEnvelope;
    return { cleanStdout, envelope: parsed };
  } catch {
    return { cleanStdout, envelope: null };
  }
}
