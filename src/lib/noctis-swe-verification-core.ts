/**
 * NOCTIS-SWE Deterministic Full-Stack Code, SQL Migration, Dependency & Diff Verification Core
 * Pure TypeScript static analyzers — zero LLM speculation.
 */

import type { SweFailClosedState } from "./noctis-swe-schema.server.ts";

export interface CodeFinding {
  ruleId: string;
  cwe: string;
  severity: "CRITICAL" | "HIGH" | "MEDIUM";
  title: string;
  detail: string;
  remediation: string;
}

export function auditFullStackSourceCode(code: string): {
  passed: boolean;
  failClosedState: SweFailClosedState;
  findings: CodeFinding[];
  criticalCount: number;
  highCount: number;
} {
  const src = code || "";
  const findings: CodeFinding[] = [];

  if (/(?:query|execute|prepare)\s*\(\s*`[^`]*\$\{[^}]+\}[^`]*`|SELECT\s+[^\n;]+(?:\+|\|\|)\s*(?:req|user|input|params)/i.test(src)) {
    findings.push({
      ruleId: "SWE-SAST-SQLI",
      cwe: "CWE-89",
      severity: "CRITICAL",
      title: "SQL Injection via Unparameterized Interpolation",
      detail: "User/variable values concatenated or interpolated directly inside SQL query string.",
      remediation: "Use parameterized placeholders ($1, ?) or typed query builder bindings.",
    });
  }

  if (/(?:dangerouslySetInnerHTML\s*=\s*\{\s*\{\s*__html|\.(?:innerHTML|outerHTML)\s*=|document\.write\s*\()/i.test(src)) {
    findings.push({
      ruleId: "SWE-SAST-XSS",
      cwe: "CWE-79",
      severity: "CRITICAL",
      title: "DOM / React Cross-Site Scripting Sink",
      detail: "Direct HTML injection sink bypassing framework output encoding.",
      remediation: "Render plain JSX text nodes or sanitize rigorously with DOMPurify allowlists.",
    });
  }

  if (/(?:child_process\.)?(?:exec|execSync|os\.system|subprocess\.(?:run|Popen)\([^)]*shell\s*=\s*True)\s*\(/i.test(src) && /\$\{|\+/.test(src)) {
    findings.push({
      ruleId: "SWE-SAST-CMDI",
      cwe: "CWE-78",
      severity: "CRITICAL",
      title: "OS Command Injection via Shell Interpolation",
      detail: "Dynamic arguments passed into shell-evaluated command runner.",
      remediation: "Use execFile / spawn with shell: false and explicit argument arrays.",
    });
  }

  if (/(?:jwt_secret|api_key|secret_key|password|signing_key)\s*[:=]\s*["'][^"']{6,}["']|\b(?:AKIA[0-9A-Z]{16}|sk_live_[0-9a-zA-Z]{16,}|ghp_[0-9a-zA-Z]{20,})\b/i.test(src)) {
    findings.push({
      ruleId: "SWE-SAST-SECRET",
      cwe: "CWE-798",
      severity: "CRITICAL",
      title: "Hardcoded Credential or Cryptographic Secret",
      detail: "Secret literal embedded in source text instead of environment/KMS injection.",
      remediation: "Rotate compromised credential immediately and load from process.env / secret manager.",
    });
  }

  if (/fetch\s*\(\s*(?:req\.(?:query|body|params)\.[a-zA-Z0-9_]+|url)\b/i.test(src) && !/allowlist|hostname|169\.254\.169\.254|isPrivateIp/i.test(src)) {
    findings.push({
      ruleId: "SWE-SAST-SSRF",
      cwe: "CWE-918",
      severity: "HIGH",
      title: "Unvalidated Server-Side Fetch (SSRF Risk)",
      detail: "Outbound HTTP fetch accepts caller-controlled URL without host allowlist or metadata IP block.",
      remediation: "Enforce HTTPS scheme, resolve DNS safely, and block RFC1918 + 169.254.169.254 IMDS ranges.",
    });
  }

  if (/\bSELECT\s+[\s\S]{1,120}\bWHERE\s+id\s*=\s*\$1\b/i.test(src) && !/tenant_id|tenantId|user_id|userId|owner/i.test(src)) {
    findings.push({
      ruleId: "SWE-SAST-BOLA",
      cwe: "CWE-639",
      severity: "HIGH",
      title: "Missing Tenant / Ownership Predicate (IDOR / BOLA Risk)",
      detail: "Record lookup filters solely by primary ID without verifying caller tenant_id/owner.",
      remediation: "Scope SQL WHERE predicate strictly by both resource ID and verified tenant/owner identity.",
    });
  }

  if (/path\.(?:join|resolve)\s*\([^)]*(?:req\.|params\.|query\.)/i.test(src) && !/startsWith\s*\(|normalize/i.test(src)) {
    findings.push({
      ruleId: "SWE-SAST-TRAVERSAL",
      cwe: "CWE-22",
      severity: "HIGH",
      title: "Unsanitized Filesystem Path Traversal Risk",
      detail: "Request-supplied filename joined into filesystem path without root containment check.",
      remediation: "Canonicalize with path.resolve(root, name) and assert resolved path starts with root + path.sep.",
    });
  }

  if (/for\s*\([^)]*\)\s*\{[\s\S]{0,160}await\s+(?:db\.|pool\.|prisma\.|fetch\()/i.test(src)) {
    findings.push({
      ruleId: "SWE-PERF-NPLUS1",
      cwe: "CWE-1050",
      severity: "MEDIUM",
      title: "Sequential Async DB/HTTP Call Inside Loop (N+1 Latency)",
      detail: "Awaited network or database call inside iterative loop scales O(N) sequentially.",
      remediation: "Batch via SQL ANY($1) / IN (...) or bound parallel batches with Promise.all.",
    });
  }

  const criticalCount = findings.filter((f) => f.severity === "CRITICAL").length;
  const highCount = findings.filter((f) => f.severity === "HIGH").length;
  return {
    passed: criticalCount === 0 && highCount === 0,
    failClosedState: criticalCount > 0 || highCount > 0 ? "NOCTIS_PR_UNVERIFIED_BLOCKED" : "OK",
    findings,
    criticalCount,
    highCount,
  };
}

export function auditSqlMigrationSafety(sql: string): {
  passed: boolean;
  failClosedState: SweFailClosedState;
  hazards: Array<{ severity: "CRITICAL" | "HIGH"; rule: string; detail: string }>;
} {
  const s = sql || "";
  const hazards: Array<{ severity: "CRITICAL" | "HIGH"; rule: string; detail: string }> = [];

  if (/\b(?:DROP\s+TABLE|DROP\s+SCHEMA|TRUNCATE\s+TABLE)\b/i.test(s) && !/\bIF\s+EXISTS\b[\s\S]{0,60}--SAFE_DECOMMISSION/i.test(s)) {
    hazards.push({ severity: "CRITICAL", rule: "SQL-DESTRUCTIVE-DROP", detail: "Destructive DROP/TRUNCATE without staged decommission marker causes irreversible data loss." });
  }
  const stmts = s.split(/;/).map((x) => x.trim()).filter(Boolean);
  const hasUnboundedMutation = stmts.some(
    (st) =>
      (/\bDELETE\s+FROM\s+[a-z0-9_."]+/i.test(st) || /\bUPDATE\s+[a-z0-9_."]+\s+SET\b/i.test(st)) &&
      !/\bWHERE\b/i.test(st),
  );
  if (hasUnboundedMutation) {
    hazards.push({ severity: "CRITICAL", rule: "SQL-UNBOUNDED-MUTATION", detail: "DELETE or UPDATE statement missing WHERE clause mutates entire table." });
  }
  if (/\bALTER\s+TABLE\s+[a-z0-9_."]+\s+ADD\s+(?:COLUMN\s+)?[a-z0-9_"]+\s+[a-z0-9_() ]+\bNOT\s+NULL\b/i.test(s) && !/\bDEFAULT\b/i.test(s)) {
    hazards.push({ severity: "HIGH", rule: "SQL-NOT-NULL-NO-DEFAULT", detail: "Adding NOT NULL column without DEFAULT fails on populated tables and acquires exclusive ACCESS EXCLUSIVE lock." });
  }
  if (/\bCREATE\s+INDEX\b/i.test(s) && !/\bCONCURRENTLY\b/i.test(s) && !/\bIF\s+NOT\s+EXISTS\b/i.test(s)) {
    hazards.push({ severity: "HIGH", rule: "SQL-BLOCKING-INDEX", detail: "CREATE INDEX without CONCURRENTLY blocks production writes during build on large tables." });
  }

  return {
    passed: hazards.length === 0,
    failClosedState: hazards.length > 0 ? "NOCTIS_MIGRATION_UNSAFE_BLOCKED" : "OK",
    hazards,
  };
}

export function auditPackageDependencies(params: {
  dependencies: Record<string, string>;
  projectLicense?: string;
  dependencyLicenses?: Record<string, string>;
}): {
  passed: boolean;
  warnings: string[];
  criticalIssues: string[];
} {
  const warnings: string[] = [];
  const criticalIssues: string[] = [];

  for (const [pkg, ver] of Object.entries(params.dependencies || {})) {
    const v = String(ver || "").trim();
    if (!v || v === "*" || v.toLowerCase() === "latest" || /^http:\/\//i.test(v)) {
      criticalIssues.push(`Unpinned/insecure dependency spec "${pkg}": "${v}" enables non-reproducible or MITM supply-chain builds.`);
    } else if (v.startsWith(">=") || v.startsWith(">")) {
      warnings.push(`Broad range "${pkg}": "${v}" can silently pull breaking major upgrades.`);
    }
  }

  if ((params.projectLicense || "").toUpperCase() === "PROPRIETARY") {
    for (const [pkg, lic] of Object.entries(params.dependencyLicenses || {})) {
      if (/\b(?:GPL|AGPL)\b/i.test(lic) && !/LGPL/i.test(lic)) {
        criticalIssues.push(`Strong copyleft license conflict (${lic}) on dependency "${pkg}" inside PROPRIETARY product.`);
      }
    }
  }

  return { passed: criticalIssues.length === 0, warnings, criticalIssues };
}

export function analyzeDiffBlastRadius(diffText: string): {
  passed: boolean;
  failClosedState: SweFailClosedState;
  filesChanged: string[];
  addedLines: number;
  removedLines: number;
  touchesSensitivePaths: boolean;
  hasTestFileCoverage: boolean;
  branchComplexityDelta: number;
} {
  const text = diffText || "";
  const files = [...text.matchAll(/^(?:diff --git a\/|\+\+\+ b\/)([^\s\n]+)/gm)].map((m) => m[1]!);
  const filesChanged = [...new Set(files)].filter((f) => f !== "/dev/null");
  const lines = text.split(/\r?\n/);
  let added = 0;
  let removed = 0;
  let branchDelta = 0;

  for (const l of lines) {
    if (l.startsWith("+") && !l.startsWith("+++")) {
      added++;
      if (/\b(?:if|else|switch|case|catch|for|while|\?\?|\?\s*[^:]+\s*:)\b/.test(l)) branchDelta++;
    } else if (l.startsWith("-") && !l.startsWith("---")) {
      removed++;
    }
  }

  const touchesSensitivePaths = filesChanged.some((f) => /\b(auth|crypto|security|billing|payment|rbac|migration|token|secret)\b/i.test(f));
  const hasTestFileCoverage = filesChanged.some((f) => /\.(?:test|spec)\.[jt]sx?$|^tests?\/|test_.*\.py$/i.test(f));
  const missingTestsOnSensitiveOrSubstantialCode = added >= 8 && !hasTestFileCoverage;

  return {
    passed: !missingTestsOnSensitiveOrSubstantialCode,
    failClosedState: missingTestsOnSensitiveOrSubstantialCode ? "NOCTIS_SWE_TESTS_MISSING" : "OK",
    filesChanged,
    addedLines: added,
    removedLines: removed,
    touchesSensitivePaths,
    hasTestFileCoverage,
    branchComplexityDelta: branchDelta,
  };
}
