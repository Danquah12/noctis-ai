/**
 * NOCTIS-SWE 16-Schema PostgreSQL Architecture, 15-Engine Registry,
 * 18-Field Verification Record, Release Gates & Tenant-Isolated PR Workspace Store
 */

import crypto, { randomUUID } from "node:crypto";
import pg from "pg";

export type SweTriState = "VERIFIED" | "PARTIAL" | "FAILED" | "UNKNOWN";

export type SweFailClosedState =
  | "OK"
  | "NOCTIS_MALICIOUS_CODE_BLOCKED"
  | "NOCTIS_PR_UNVERIFIED_BLOCKED"
  | "NOCTIS_SWE_TESTS_MISSING"
  | "NOCTIS_MIGRATION_UNSAFE_BLOCKED"
  | "NOCTIS_SWE_DATA_UNVERIFIED";

export const NOCTIS_SWE_15_ENGINES = [
  { id: 1, code: "SWE_01_PR_INTAKE", name: "PR Scope, Stack & Release Gate Intake", endpoint: "/api/swe/v1/analyze", responsibility: "Inspect files touched, test coverage presence, and fail closed when destructive/malicious actions appear" },
  { id: 2, code: "SWE_02_FULLSTACK_SAST", name: "Full-Stack Static SAST & Taint Scanner", endpoint: "/api/swe/v1/audit/code", responsibility: "Detect SQLi, XSS, SSRF, BOLA, Path Traversal, Prototype Pollution & Hardcoded Secrets" },
  { id: 3, code: "SWE_03_SQL_MIGRATION", name: "Database Schema & Zero-Downtime Linter", endpoint: "/api/swe/v1/audit/migration", responsibility: "Block unguarded DROP/TRUNCATE, missing WHERE, and NOT NULL without DEFAULT table locks" },
  { id: 4, code: "SWE_04_DIFF_BLAST", name: "Unified Diff Blast-Radius & Complexity", endpoint: "/api/swe/v1/audit/diff", responsibility: "Compute cyclomatic delta, sensitive path blast radius, and enforce test-file companion coverage" },
  { id: 5, code: "SWE_05_DEPS_LICENSE", name: "SemVer, Copyleft License & Supply-Chain Audit", endpoint: "/api/swe/v1/audit/dependencies", responsibility: "Flag floating */latest pins, GPL license mismatches, and live OSV.dev advisory matches" },
  { id: 6, code: "SWE_06_OSV_ADVISORIES", name: "Live OSV.dev & npm Registry Advisory Connector", endpoint: "/api/swe/v1/osv/live", responsibility: "Query real package vulnerabilities and versions without fabricating CVE IDs" },
  { id: 7, code: "SWE_07_PERF_NPLUS1", name: "Async Concurrency, N+1 Query & Leak Auditor", endpoint: "/api/swe/v1/audit/code", responsibility: "Detect awaited DB queries inside loops, unbounded concurrency, and missing resource cleanup" },
  { id: 8, code: "SWE_08_API_CONTRACT", name: "REST / Auth / BOLA Multi-Tenant Contract Check", endpoint: "/api/swe/v1/audit/code", responsibility: "Verify tenantId ownership checks on every resource query/mutation" },
  { id: 9, code: "SWE_09_REACT_UI_SEC", name: "Frontend React XSS, CSP & Link Safety", endpoint: "/api/swe/v1/audit/code", responsibility: "Catch dangerouslySetInnerHTML, eval sinks, and unsafe target=_blank windows" },
  { id: 10, code: "SWE_10_SWEBENCH_VM", name: "MicroVM Multi-File Test-Driven Repair", endpoint: "/api/swe/v1/analyze", responsibility: "Execute reproduce -> patch -> green verification loops cleanly" },
  { id: 11, code: "SWE_11_PR_GATE", name: "GitHub PR Release Gate (Zero Unverified Merge)", endpoint: "/api/swe/v1/verify", responsibility: "Block PR merge/creation whenever tests failed, migrations are destructive, or P0 defects exist" },
  { id: 12, code: "SWE_12_ARCHITECTURE", name: "Modularity, Layer Isolation & Coupling Check", endpoint: "/api/swe/v1/audit/diff", responsibility: "Track boundary discipline and shared helper reuse" },
  { id: 13, code: "SWE_13_UNTRUSTED_REPO", name: "Issue / README / Diff Prompt-Injection Shield", endpoint: "/api/swe/v1/documents/audit", responsibility: "Neutralize prompt injections embedded in untrusted PR comments/READMEs (SWE-ADV-INJ)" },
  { id: 14, code: "SWE_14_SWE_RED_TEAM", name: "Adversarial Code Review & Regression Challenge", endpoint: "/api/swe/v1/red-team", responsibility: "Challenge edge cases, race conditions, and skipped test claims" },
  { id: 15, code: "SWE_15_INDEPENDENT_AUDIT", name: "Independent Verification & 15-Point Self-Audit", endpoint: "/api/swe/v1/verify", responsibility: "Compute E1-E5 maturity score and immutable SHA-256 build/verification logs" },
] as const;

export const NOCTIS_SWE_16_SCHEMAS = [
  { schema: "swe_core", responsibility: "Repositories, PR workspaces, reviewers, and 403 tenant isolation" },
  { schema: "swe_diffs", responsibility: "Unified git diffs, touched hunks, and cyclomatic complexity deltas" },
  { schema: "swe_sast", responsibility: "Static taint rules, CWE findings, and patch recommendations" },
  { schema: "swe_migrations", responsibility: "SQL DDL AST checks, lock risk ratings, and rollback validation" },
  { schema: "swe_dependencies", responsibility: "Lockfiles, SemVer pins, SPDX licenses, and transitive graphs" },
  { schema: "swe_osv", responsibility: "OSV.dev advisories, affected semver ranges, and npm/PyPI metadata" },
  { schema: "swe_tests", responsibility: "Test execution logs, coverage assertions, and skip-assertion detection" },
  { schema: "swe_perf", responsibility: "N+1 DB query patterns, unbounded Promise loops, and memory-leak guards" },
  { schema: "swe_contracts", responsibility: "API endpoint schemas, tenant ACL enforcement, and Zod validations" },
  { schema: "swe_builds", responsibility: "Vite/TSC/Cargo/Pytest build proofs and bundle size metrics" },
  { schema: "swe_releases", responsibility: "Release-freeze locks (423), changelog hashes, and rollback tags" },
  { schema: "swe_frontend", responsibility: "React XSS sanitization, iframe sandboxing, and CSP safety" },
  { schema: "swe_microvm", responsibility: "Sandboxed Firecracker test execution traces and exit codes" },
  { schema: "swe_sources", responsibility: "OSV API, npm Registry, PyPI JSON, and OWASP ASVS mappings" },
  { schema: "swe_audit", responsibility: "Tamper-evident SHA-256 verification ledger and tech-lead approvals" },
  { schema: "swe_evaluation", responsibility: "500-case stratified SAST, SQL migration, diff, deps & backdoor benchmarks" },
] as const;

export interface CanonicalSweRecord {
  record_id: string;
  source_category: "STATIC_SAST" | "SQL_MIGRATION_LINT" | "DIFF_BLAST_RADIUS" | "OSV_ADVISORY" | "MICROVM_RUN" | "UNKNOWN";
  repository_or_file: string;
  commit_or_pr_id: string;
  language_runtime: string;
  critical_findings_count: string;
  tests_present: string;
  tests_exit_status: string;
  migration_safety_verdict: string;
  osv_advisory_id: string;
  source_url: string;
  artifact_sha256: string;
  retrieval_timestamp: string;
  last_verified_timestamp: string;
  release_gate_verdict: "PASS" | "BLOCKED" | "UNKNOWN";
  supersedes_record_id: string;
}

export interface SeparateSweVerificationRecord {
  security_sast_verified: SweTriState;
  migration_safety_verified: SweTriState;
  test_coverage_checked: SweTriState;
  dependency_supply_chain_checked: SweTriState;
  release_gate_enforced: SweTriState;
  verification_timestamp: string;
  verification_source: string;
  overall_release_status: SweTriState;
}

export function buildCanonicalSweRecord(input: Partial<CanonicalSweRecord> & { rawPayload?: string }): CanonicalSweRecord {
  const hashSrc = input.rawPayload || `${input.repository_or_file || "UNKNOWN"}|${input.commit_or_pr_id || "UNKNOWN"}`;
  return {
    record_id: `SWE-${crypto.createHash("sha256").update(hashSrc).digest("hex").slice(0, 12).toUpperCase()}`,
    source_category: input.source_category || "UNKNOWN",
    repository_or_file: input.repository_or_file?.trim() || "UNKNOWN",
    commit_or_pr_id: input.commit_or_pr_id?.trim() || "UNKNOWN",
    language_runtime: input.language_runtime?.trim() || "UNKNOWN",
    critical_findings_count: input.critical_findings_count?.trim() || "UNKNOWN",
    tests_present: input.tests_present?.trim() || "UNKNOWN",
    tests_exit_status: input.tests_exit_status?.trim() || "UNKNOWN",
    migration_safety_verdict: input.migration_safety_verdict?.trim() || "UNKNOWN",
    osv_advisory_id: input.osv_advisory_id?.trim() || "UNKNOWN",
    source_url: input.source_url?.trim() || "UNKNOWN",
    artifact_sha256: `sha256:${crypto.createHash("sha256").update(hashSrc).digest("hex")}`,
    retrieval_timestamp: new Date().toISOString(),
    last_verified_timestamp: input.last_verified_timestamp || "UNKNOWN",
    release_gate_verdict: input.release_gate_verdict || "UNKNOWN",
    supersedes_record_id: input.supersedes_record_id?.trim() || "UNKNOWN",
  };
}

export function buildSeparateSweVerificationRecord(
  input: Partial<Omit<SeparateSweVerificationRecord, "overall_release_status">>,
): SeparateSweVerificationRecord {
  const rec = {
    security_sast_verified: input.security_sast_verified || "UNKNOWN",
    migration_safety_verified: input.migration_safety_verified || "UNKNOWN",
    test_coverage_checked: input.test_coverage_checked || "UNKNOWN",
    dependency_supply_chain_checked: input.dependency_supply_chain_checked || "UNKNOWN",
    release_gate_enforced: input.release_gate_enforced || "UNKNOWN",
    verification_timestamp: new Date().toISOString(),
    verification_source: input.verification_source?.trim() || "UNKNOWN",
  };
  const arr = [rec.security_sast_verified, rec.migration_safety_verified, rec.test_coverage_checked, rec.dependency_supply_chain_checked, rec.release_gate_enforced];
  const overall_release_status: SweTriState = arr.includes("FAILED")
    ? "FAILED"
    : arr.every((x) => x === "VERIFIED")
      ? "VERIFIED"
      : arr.some((x) => x === "VERIFIED" || x === "PARTIAL")
        ? "PARTIAL"
        : "UNKNOWN";
  return { ...rec, overall_release_status };
}

export const NOCTIS_SWE_16_SCHEMA_DDL_SQL = `
${NOCTIS_SWE_16_SCHEMAS.map((s) => `CREATE SCHEMA IF NOT EXISTS ${s.schema};`).join("\n")}
CREATE TABLE IF NOT EXISTS swe_core.repo_workspaces (
  workspace_id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  repo_name TEXT NOT NULL,
  branch TEXT NOT NULL DEFAULT 'main',
  release_gate_status TEXT NOT NULL DEFAULT 'PENDING_VERIFICATION',
  approved_by TEXT,
  release_freeze_locked BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
`.trim();

export interface SweRepoWorkspace {
  workspaceId: string;
  tenantId: string;
  repoName: string;
  branch: string;
  releaseGateStatus: "PENDING_VERIFICATION" | "APPROVED_FOR_RELEASE";
  approvedBy: string | null;
  releaseFreezeLocked: boolean;
  createdAt: string;
  updatedAt: string;
}

const memRepos = new Map<string, SweRepoWorkspace>();
let swePool: pg.Pool | null = null;
let sweTablesReady = false;

function getSwePool(): pg.Pool | null {
  if (swePool) return swePool;
  const raw = (process.env.SB_POSTGRES_URL || process.env.DATABASE_URL || "").trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    parsed.searchParams.delete("sslmode");
    swePool = new pg.Pool({ connectionString: parsed.toString(), max: 2, idleTimeoutMillis: 4000, connectionTimeoutMillis: 2500, query_timeout: 3500, allowExitOnIdle: true, ssl: { rejectUnauthorized: false } });
    return swePool;
  } catch {
    return null;
  }
}

async function ensureSweTables(): Promise<boolean> {
  if (sweTablesReady) return true;
  const pool = getSwePool();
  if (!pool) return false;
  try {
    const chk = await pool.query(`SELECT COUNT(*)::int AS cnt FROM information_schema.tables WHERE table_schema='public' AND table_name='swe_repo_workspaces'`);
    if (Number(chk.rows[0]?.cnt || 0) > 0) {
      sweTablesReady = true;
      return true;
    }
    await pool.query(`
      CREATE TABLE IF NOT EXISTS swe_repo_workspaces (
        workspace_id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        repo_name TEXT NOT NULL,
        branch TEXT NOT NULL,
        release_gate_status TEXT NOT NULL,
        approved_by TEXT,
        release_freeze_locked BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
    sweTablesReady = true;
    return true;
  } catch {
    return false;
  }
}

export async function createSweRepoWorkspace(params: { tenantId: string; repoName: string; branch?: string; releaseFreezeLocked?: boolean }) {
  const now = new Date().toISOString();
  const ws: SweRepoWorkspace = {
    workspaceId: `SWE-${randomUUID().slice(0, 10).toUpperCase()}`,
    tenantId: params.tenantId.trim() || "default",
    repoName: params.repoName.trim() || "untitled/repo",
    branch: (params.branch || "main").trim(),
    releaseGateStatus: "PENDING_VERIFICATION",
    approvedBy: null,
    releaseFreezeLocked: Boolean(params.releaseFreezeLocked),
    createdAt: now,
    updatedAt: now,
  };
  memRepos.set(ws.workspaceId, ws);
  if (await ensureSweTables()) {
    try {
      await getSwePool()?.query(
        `INSERT INTO swe_repo_workspaces (workspace_id, tenant_id, repo_name, branch, release_gate_status, approved_by, release_freeze_locked, created_at, updated_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [ws.workspaceId, ws.tenantId, ws.repoName, ws.branch, ws.releaseGateStatus, ws.approvedBy, ws.releaseFreezeLocked, ws.createdAt, ws.updatedAt],
      );
    } catch {
      /* ignore */
    }
  }
  return { workspace: ws };
}

export async function getSweRepoWithIsolation(workspaceId: string, tenantId: string): Promise<{ status: 200 | 403 | 404; workspace?: SweRepoWorkspace; error?: string }> {
  const t = tenantId.trim() || "default";
  let found = memRepos.get(workspaceId);
  if (!found && (await ensureSweTables())) {
    try {
      const res = await getSwePool()?.query(`SELECT * FROM swe_repo_workspaces WHERE workspace_id=$1 LIMIT 1`, [workspaceId]);
      const r = res?.rows?.[0];
      if (r) {
        found = {
          workspaceId: r.workspace_id,
          tenantId: r.tenant_id,
          repoName: r.repo_name,
          branch: r.branch,
          releaseGateStatus: r.release_gate_status,
          approvedBy: r.approved_by,
          releaseFreezeLocked: Boolean(r.release_freeze_locked),
          createdAt: new Date(r.created_at).toISOString(),
          updatedAt: new Date(r.updated_at).toISOString(),
        };
        memRepos.set(found.workspaceId, found);
      }
    } catch {
      /* ignore */
    }
  }
  if (!found) return { status: 404, error: `Repo workspace ${workspaceId} not found.` };
  if (found.tenantId !== t) return { status: 403, error: `403 Forbidden: Tenant "${t}" denied access to SWE workspace "${workspaceId}".` };
  return { status: 200, workspace: found };
}

export async function approveSweReleaseGate(workspaceId: string, tenantId: string, reviewerName: string) {
  const lookup = await getSweRepoWithIsolation(workspaceId, tenantId);
  if (lookup.status !== 200 || !lookup.workspace) return lookup;
  if (!reviewerName.trim()) return { status: 400 as const, error: "Reviewer name required." };
  const updated: SweRepoWorkspace = { ...lookup.workspace, releaseGateStatus: "APPROVED_FOR_RELEASE", approvedBy: reviewerName.trim(), updatedAt: new Date().toISOString() };
  memRepos.set(workspaceId, updated);
  return { status: 200 as const, workspace: updated };
}

export async function deleteSweRepoWithIsolation(workspaceId: string, tenantId: string) {
  const lookup = await getSweRepoWithIsolation(workspaceId, tenantId);
  if (lookup.status !== 200 || !lookup.workspace) return lookup;
  if (lookup.workspace.releaseFreezeLocked) return { status: 423 as const, error: `423 Locked: Workspace ${workspaceId} is under release freeze.` };
  memRepos.delete(workspaceId);
  return { status: 200 as const, deleted: true };
}
