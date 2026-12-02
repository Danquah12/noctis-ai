/**
 * ============================================================================
 * NOCTIS SQL QUERY OPTIMIZER, INDEX ADVISOR & INJECTION AUDITOR
 * Subsystem: NOCTIS-SQL-OPT-001 (Engine #16)
 * ============================================================================
 * Deterministic sub-5ms SQL performance & security static auditor:
 *   - Non-sargable predicate detection (YEAR(col), LOWER(col), DATE(col))
 *   - Leading-wildcard LIKE '%...%' full-scan detection -> GIN trigram fix
 *   - SELECT * & deep OFFSET pagination detection -> keyset pagination fix
 *   - Unbounded UPDATE/DELETE without WHERE guard
 *   - SQL injection string-concatenation/interpolation detection
 *   - Exact Equality -> Sort -> Range (ESR) Composite Index DDL synthesis
 */

import crypto from "node:crypto";

export interface SqlAuditFinding {
  id: string;
  severity: "CRITICAL" | "HIGH" | "MEDIUM";
  category: "SECURITY_SQLI" | "INDEX_SARGABILITY" | "SCAN_EFFICIENCY" | "DATA_SAFETY";
  title: string;
  detail: string;
  fix: string;
}

export interface SqlOptimizerResult {
  auditId: string;
  timestamp: string;
  question: string;
  tableName: string | null;
  findings: SqlAuditFinding[];
  recommendedIndexDdl: string | null;
  rewrittenSqlHint: string | null;
  verificationState: "VERIFIED_SQL_STATIC_AUDIT";
  durationMs: number;
}

export function isSqlOptimizerCommand(prompt: string): boolean {
  return /^\/(?:sql|sqlopt|explain)\s+\S+/i.test(String(prompt || "").trim());
}

export function executeSqlOptimizerCommand(rawPrompt: string): SqlOptimizerResult | null {
  const t0 = performance.now();
  const timestamp = new Date().toISOString();
  const question = String(rawPrompt || "").replace(/^\/(?:sql|sqlopt|explain)\s+/i, "").trim();
  const auditId = `SQL-OPT-${Date.now()}-${crypto.createHash("sha256").update(question).digest("hex").slice(0, 8)}`;

  if (!/\b(?:SELECT|UPDATE|DELETE|INSERT)\b/i.test(question)) return null;

  const findings: SqlAuditFinding[] = [];
  const tableM = question.match(/\b(?:FROM|UPDATE|DELETE\s+FROM)\s+([a-zA-Z_][a-zA-Z0-9_."]*)/i);
  const tableName = tableM?.[1]?.replace(/"/g, "") || null;

  // 1. SQL Injection Sinks (f-string, template literal ${}, + concatenation)
  if (/(?:f["']\s*(?:SELECT|UPDATE|DELETE)|`\s*(?:SELECT|UPDATE|DELETE)[\s\S]*?\$\{|\+\s*(?:req\.|user|input|params|id\b)|%s[\s\S]{0,30}%\s*\()/i.test(question)) {
    findings.push({
      id: "SQL-SEC-INJECTION",
      severity: "CRITICAL",
      category: "SECURITY_SQLI",
      title: "SQL Injection String Interpolation Sink",
      detail: "User input is concatenated/interpolated directly into SQL text instead of bound via query parameters.",
      fix: "Use parameterized prepared statements (`WHERE id = $1` / `WHERE id = ?`) and pass user values strictly in the bind parameter array.",
    });
  }

  // 2. Unbounded UPDATE / DELETE without WHERE
  if (/\b(?:UPDATE\s+\w+\s+SET|DELETE\s+FROM\s+\w+)\b/i.test(question) && !/\bWHERE\b/i.test(question)) {
    findings.push({
      id: "SQL-SAFE-NO-WHERE",
      severity: "CRITICAL",
      category: "DATA_SAFETY",
      title: "Destructive UPDATE/DELETE Without WHERE Clause",
      detail: "Executing UPDATE or DELETE without a WHERE predicate mutates or wipes every row in the table.",
      fix: "Add an explicit indexed primary-key/tenant WHERE predicate and wrap in a transaction with `RETURNING` or `LIMIT` verification.",
    });
  }

  // 3. Non-Sargable Function Wrapped Around Indexed Column in WHERE
  const nonSargM = question.match(/\bWHERE\b[\s\S]*?\b(YEAR|MONTH|DAY|DATE|LOWER|UPPER|TRIM|COALESCE|CAST|SUBSTR(?:ING)?)\s*\(\s*([a-zA-Z_][a-zA-Z0-9_.]*)\s*\)\s*=/i);
  let rewrittenSqlHint: string | null = null;
  if (nonSargM?.[1] && nonSargM?.[2]) {
    const fn = nonSargM[1].toUpperCase();
    const col = nonSargM[2];
    const isDateFn = /^(?:YEAR|MONTH|DAY|DATE)$/.test(fn);
    const fix = isDateFn
      ? `Rewrite \`${fn}(${col}) = ...\` as a sargable half-open range: \`${col} >= 'YYYY-01-01' AND ${col} < 'YYYY+1-01-01'\` so B-Tree indexes can perform an Index Range Scan.`
      : `Create a functional expression index \`CREATE INDEX idx_${tableName || "tbl"}_${fn.toLowerCase()}_${col} ON ${tableName || "tbl"} (${fn}(${col}));\` or normalize on write (e.g., PostgreSQL \`citext\`).`;
    rewrittenSqlHint = isDateFn
      ? `WHERE ${col} >= '2025-01-01' AND ${col} < '2026-01-01'`
      : `CREATE INDEX CONCURRENTLY idx_${tableName || "tbl"}_${fn.toLowerCase()}_${col.replace(/\./g, "_")} ON ${tableName || "tbl"} (${fn}(${col}));`;
    findings.push({
      id: "SQL-PERF-NONSARGABLE",
      severity: "HIGH",
      category: "INDEX_SARGABILITY",
      title: `Non-Sargable Predicate: ${fn}(${col}) = ...`,
      detail: `Wrapping column \`${col}\` in \`${fn}()\` prevents standard B-Tree index seeks, forcing a full sequential table scan O(N).`,
      fix,
    });
  }

  // 4. Leading Wildcard LIKE '%...'
  const likeM = question.match(/\b([a-zA-Z_][a-zA-Z0-9_.]*)\s+I?LIKE\s+['"]%[^'"]+['"]/i);
  if (likeM?.[1]) {
    findings.push({
      id: "SQL-PERF-LEADING-WILDCARD",
      severity: "HIGH",
      category: "SCAN_EFFICIENCY",
      title: `Leading-Wildcard Substring Scan on \`${likeM[1]}\``,
      detail: `\`LIKE '%...'\` cannot use a standard B-Tree prefix index, causing O(N) sequential scans across all rows.`,
      fix: `Enable \`pg_trgm\` and add \`CREATE INDEX CONCURRENTLY idx_${tableName || "tbl"}_${likeM[1]}_trgm ON ${tableName || "tbl"} USING gin (${likeM[1]} gin_trgm_ops);\` (or use \`tsvector\` full-text search).`,
    });
  }

  // 5. SELECT * Anti-Pattern
  if (/\bSELECT\s+\*/i.test(question)) {
    findings.push({
      id: "SQL-PERF-SELECT-STAR",
      severity: "MEDIUM",
      category: "SCAN_EFFICIENCY",
      title: "SELECT * Blocks Index-Only Scans & Inflates I/O",
      detail: "Fetching all columns prevents covering Index-Only Scans, increases network/buffer deserialization, and breaks consumers when schemas evolve.",
      fix: "Project only the exact required columns (`SELECT id, status, created_at ...`) so a covering index can satisfy the query without heap fetches.",
    });
  }

  // 6. Deep OFFSET Pagination
  const offM = question.match(/\bOFFSET\s+(\d+)/i);
  if (offM?.[1] && parseInt(offM[1], 10) >= 100) {
    findings.push({
      id: "SQL-PERF-DEEP-OFFSET",
      severity: "MEDIUM",
      category: "SCAN_EFFICIENCY",
      title: `Deep OFFSET ${offM[1]} Pagination Penalty`,
      detail: `\`OFFSET ${offM[1]}\` forces the database to scan and discard ${offM[1]} rows before returning page results (O(offset + limit) degradation).`,
      fix: "Switch to Keyset / Cursor pagination (`WHERE (created_at, id) < ($1, $2) ORDER BY created_at DESC, id DESC LIMIT N`) for constant O(log N) page latency.",
    });
  }

  // 7. Synthesize ESR (Equality -> Sort -> Range) Composite Index Recommendation
  const eqCols: string[] = [];
  const rangeCols: string[] = [];
  const sortCols: string[] = [];

  const whereBlock = question.match(/\bWHERE\b([\s\S]*?)(?:\bORDER\s+BY\b|\bGROUP\s+BY\b|\bLIMIT\b|;|$)/i)?.[1] || "";
  for (const m of whereBlock.matchAll(/\b([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*(?!\s*\()/g)) {
    const col = m[1]!;
    if (!/^(?:AND|OR|NOT|WHERE|YEAR|LOWER|UPPER|DATE)$/i.test(col) && !eqCols.includes(col)) eqCols.push(col);
  }
  for (const m of whereBlock.matchAll(/\b([a-zA-Z_][a-zA-Z0-9_]*)\s*(?:>=|<=|>|<|BETWEEN)\b/gi)) {
    const col = m[1]!;
    if (!eqCols.includes(col) && !rangeCols.includes(col)) rangeCols.push(col);
  }
  if (nonSargM?.[2] && !eqCols.includes(nonSargM[2]) && !rangeCols.includes(nonSargM[2])) {
    rangeCols.push(nonSargM[2].split(".").pop()!);
  }
  const orderBlock = question.match(/\bORDER\s+BY\s+([a-zA-Z0-9_.,\s]+?)(?:\bLIMIT\b|\bOFFSET\b|;|$)/i)?.[1] || "";
  for (const part of orderBlock.split(",")) {
    const col = part.trim().split(/\s+/)[0]?.split(".").pop();
    if (col && /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(col) && !eqCols.includes(col) && !sortCols.includes(col)) {
      sortCols.push(col);
    }
  }

  // ESR rule: Equality first, then Sort (if no range conflict), then Range
  const esrCols = Array.from(new Set([...eqCols, ...sortCols, ...rangeCols])).slice(0, 4);
  const recommendedIndexDdl =
    tableName && esrCols.length > 0
      ? `CREATE INDEX CONCURRENTLY idx_${tableName.replace(/\./g, "_")}_${esrCols.join("_")} ON ${tableName} (${esrCols.join(", ")});`
      : null;

  return {
    auditId,
    timestamp,
    question,
    tableName,
    findings,
    recommendedIndexDdl,
    rewrittenSqlHint,
    verificationState: "VERIFIED_SQL_STATIC_AUDIT",
    durationMs: Math.round((performance.now() - t0) * 100) / 100,
  };
}

export function formatSqlOptimizerReport(res: SqlOptimizerResult): string {
  const sections: string[] = [
    `## Noctis SQL Query Optimizer, Index Advisor & Injection Auditor (\`NOCTIS-SQL-OPT-001\`)`,
    `**Audit ID:** \`${res.auditId}\` · **Target Table:** \`${res.tableName || "detected SQL"}\` · **Findings:** \`${res.findings.length}\` · **Verification State:** \`${res.verificationState}\` · **Latency:** \`${res.durationMs} ms\``,
  ];

  if (res.findings.length > 0) {
    sections.push(
      "",
      `### Static SQL Performance & Security Findings`,
      `| Severity | Rule ID | Issue | Exact Remediation |`,
      `| :--- | :--- | :--- | :--- |`,
      ...res.findings.map(
        (f) => `| **\`${f.severity}\`** | \`${f.id}\` | **${f.title}** — ${f.detail} | ${f.fix} |`,
      ),
    );
  } else {
    sections.push("", `> **Clean Static Check:** No critical SQLi, non-sargable, or unbounded scan patterns detected; confirm execution plan via \`EXPLAIN (ANALYZE, BUFFERS)\`.`);
  }

  if (res.recommendedIndexDdl) {
    sections.push(
      "",
      `### Recommended Composite Index (Equality → Sort → Range / ESR Rule)`,
      "```sql",
      res.recommendedIndexDdl,
      "```",
    );
  }
  if (res.rewrittenSqlHint) {
    sections.push("", `### Sargable Predicate / Index Rewrite`, "```sql", res.rewrittenSqlHint, "```");
  }

  return sections.join("\n");
}
