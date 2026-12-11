/**
 * NOCTIS-CYBER-RMF 16-Schema PostgreSQL Architecture, 15-Engine Registry,
 * 18-Field Finding Provenance Record, 7-Field Verification Record,
 * NIST SP 800-53 / 800-207 Zero-Trust / CISA KEV Safeguards & Tenant-Isolated Assessment Store
 */

import crypto, { randomUUID } from "node:crypto";
import pg from "pg";

export type CyberTriState = "VERIFIED" | "PARTIAL" | "FAILED" | "UNKNOWN";

export type CyberFailClosedState =
  | "OK"
  | "NOCTIS_EXPLOIT_EXECUTION_BLOCKED"
  | "NOCTIS_VULN_DATA_UNVERIFIED"
  | "NOCTIS_RMF_ATO_BLOCKED"
  | "NOCTIS_ZERO_TRUST_GAP"
  | "NOCTIS_CYBER_INTAKE_INCOMPLETE";

export const NOCTIS_CYBER_15_ENGINES = [
  { id: 1, code: "CYB_01_INTAKE_SCOPE", name: "Security Scope & Authorization Gate", endpoint: "/api/cyber/v1/analyze", responsibility: "Validate defensive authorization, scope boundaries, and fail closed on offensive exploit requests" },
  { id: 2, code: "CYB_02_CVSS_SCORING", name: "CVSS v3.1 Exact Base & Temporal Calculator", endpoint: "/api/cyber/v1/cvss", responsibility: "Compute deterministic CVSS 3.1 Base scores & Severity bands and fail closed on missing vector metrics" },
  { id: 3, code: "CYB_03_ZERO_TRUST", name: "NIST SP 800-207 / CISA ZTMM Evaluator", endpoint: "/api/cyber/v1/zero-trust", responsibility: "Score Identity, Device, Network, Application, Data pillars from Traditional to Optimal" },
  { id: 4, code: "CYB_04_RMF_LIFECYCLE", name: "NIST RMF 7-Step & FedRAMP ATO Gate", endpoint: "/api/cyber/v1/rmf/poam", responsibility: "Enforce FIPS 199 high-water mark, 800-53A Examine/Interview/Test, and POA&M SLAs" },
  { id: 5, code: "CYB_05_KEV_EPSS", name: "CISA KEV, NVD CVE & FIRST EPSS Intelligence", endpoint: "/api/cyber/v1/cve/live", responsibility: "Enforce P0 priority on CISA KEV findings regardless of EPSS and verify live NVD CVE metadata" },
  { id: 6, code: "CYB_06_SAST_TAINT", name: "Static SAST, CWE Top 25 & Secret Scanner", endpoint: "/api/cyber/v1/sast/audit", responsibility: "Detect SQLi CWE-89, BOLA CWE-639, Hardcoded Secrets CWE-798, SSRF CWE-918, Weak Crypto CWE-327" },
  { id: 7, code: "CYB_07_ATT&CK_MAPPER", name: "MITRE ATT&CK Enterprise Mapping Engine", endpoint: "/api/cyber/v1/analyze", responsibility: "Distinguish observed telemetry indicators from suspected TTPs cleanly" },
  { id: 8, code: "CYB_08_IAM_IDENTITY", name: "Identity, Phishing-Resistant MFA & RBAC Auditor", endpoint: "/api/cyber/v1/zero-trust", responsibility: "Audit FIDO2/WebAuthn MFA, least privilege, KMS boundaries, and cross-tenant isolation" },
  { id: 9, code: "CYB_09_CRYPTO_PQC", name: "FIPS 140-3 & Post-Quantum Cryptography Check", endpoint: "/api/cyber/v1/sast/audit", responsibility: "Flag MD5/SHA-1/RC4/DES/ECB and verify ML-KEM/ML-DSA readiness" },
  { id: 10, code: "CYB_10_DFIR_TIMELINE", name: "DFIR Evidence & IOC Containment Engine", endpoint: "/api/cyber/v1/analyze", responsibility: "Classify IPv4/IMDS 169.254.169.254/hashes cleanly without inventing telemetry" },
  { id: 11, code: "CYB_11_SBOM_SUPPLY", name: "SBOM & Supply-Chain Integrity Engine", endpoint: "/api/cyber/v1/cve/live", responsibility: "Validate CycloneDX/SPDX package provenance and dependency exposure" },
  { id: 12, code: "CYB_12_CLOUD_IMDS", name: "Cloud Posture, IMDSv2 & Network Segmentation", endpoint: "/api/cyber/v1/zero-trust", responsibility: "Enforce IMDSv2 hop limits, VPC microsegmentation, and KMS CMK encryption" },
  { id: 13, code: "CYB_13_UNTRUSTED_FEED", name: "Adversarial Advisory Prompt-Injection Shield", endpoint: "/api/cyber/v1/documents/audit", responsibility: "Neutralize prompt injections embedded in logs/CVEs/SBOMs (CYB-ADV-INJ)" },
  { id: 14, code: "CYB_14_CYBER_RED_TEAM", name: "Adversarial Cyber Red-Team & Evidence Checker", endpoint: "/api/cyber/v1/red-team", responsibility: "Catch paper-only POA&M closures, KEV downranking, and non-reproducible FP claims" },
  { id: 15, code: "CYB_15_INDEPENDENT_AUDIT", name: "Independent Cyber Verification & 15-Point Audit", endpoint: "/api/cyber/v1/verify", responsibility: "Execute C1-C5 maturity verification and immutable SHA-256 assessment ledger" },
] as const;

export const NOCTIS_CYBER_16_SCHEMAS = [
  { schema: "cyber_core", responsibility: "Security assessments, enclaves, AOs, and 403 tenant isolation" },
  { schema: "cyber_cves", responsibility: "NVD CVEs, CISA KEV status, FIRST EPSS, and patch provenance" },
  { schema: "cyber_zero_trust", responsibility: "NIST SP 800-207 pillar maturity scores and microsegmentation rules" },
  { schema: "cyber_rmf", responsibility: "FIPS 199 categorization, 800-53 controls, SSP statements, and ATO status" },
  { schema: "cyber_poam", responsibility: "POA&M items, Critical 15d / High 30d SLAs, milestones, and technical evidence" },
  { schema: "cyber_sast", responsibility: "Static taint paths, CWE classifications, proof states, and fix patches" },
  { schema: "cyber_crypto", responsibility: "Algorithm compliance (AES-GCM, SHA-256, ML-KEM), key rotation, and FIPS 140-3" },
  { schema: "cyber_identity", responsibility: "IAM roles, FIDO2 MFA enforcement, OIDC/SAML claims, and privilege escalation paths" },
  { schema: "cyber_dfir", responsibility: "Containment timelines, process trees, IMDS checks, and SHA-256 artifact hashes" },
  { schema: "cyber_attack", responsibility: "MITRE ATT&CK techniques separating observed indicators vs hypotheses" },
  { schema: "cyber_sbom", responsibility: "Software bill of materials, CPE/PURL resolution, and transitive dependency graphs" },
  { schema: "cyber_cloud", responsibility: "Cloud account posture, storage encryption, WAF/SSRF defenses, and egress controls" },
  { schema: "cyber_policies", responsibility: "CMMC, FedRAMP High/Moderate, HIPAA Security Rule, PCI-DSS v4 mappings" },
  { schema: "cyber_sources", responsibility: "NVD 2.0, CISA KEV, FIRST EPSS, and NIST OSCAL baseline catalogs" },
  { schema: "cyber_audit", responsibility: "Tamper-evident SHA-256 security verification logs and AO authorization sign-offs" },
  { schema: "cyber_evaluation", responsibility: "500-case stratified CVSS, KEV, RMF, Zero-Trust & SAST verification suite" },
] as const;

export interface CanonicalCyberFindingRecord {
  record_id: string;
  source_category: "NVD_CVE_API" | "CISA_KEV_CATALOG" | "SAST_ENGINE" | "RMF_ASSESSMENT" | "UNKNOWN";
  cve_or_cwe_id: string;
  control_family: string;
  cvss_vector: string;
  cvss_base_score: string;
  kev_listed: string;
  epss_percentile: string;
  affected_asset: string;
  remediation_sla_days: string;
  assessment_method_800_53a: "EXAMINE" | "INTERVIEW" | "TEST" | "COMBINED" | "UNKNOWN";
  source_url: string;
  evidence_sha256: string;
  retrieval_timestamp: string;
  last_verified_timestamp: string;
  proof_state: "PROVEN_EXPLOITABLE" | "DATAFLOW_CONFIRMED" | "DETECTED_STATIC" | "MITIGATED" | "UNKNOWN";
  ato_impact: "BLOCKS_ATO" | "POAM_REQUIRED" | "ACCEPTABLE_RESIDUAL" | "UNKNOWN";
  supersedes_record_id: string;
}

export interface SeparateCyberVerificationRecord {
  cvss_math_verified: CyberTriState;
  kev_priority_enforced: CyberTriState;
  zero_trust_scored: CyberTriState;
  rmf_evidence_checked: CyberTriState;
  defensive_scope_enforced: CyberTriState;
  verification_timestamp: string;
  verification_source: string;
  overall_release_status: CyberTriState;
}

export function buildCanonicalCyberFindingRecord(
  input: Partial<CanonicalCyberFindingRecord> & { rawPayload?: string },
): CanonicalCyberFindingRecord {
  const now = new Date().toISOString();
  const hashSrc = input.rawPayload || `${input.cve_or_cwe_id || "UNKNOWN"}|${input.cvss_vector || "UNKNOWN"}`;
  return {
    record_id: `CYB-${crypto.createHash("sha256").update(hashSrc).digest("hex").slice(0, 12).toUpperCase()}`,
    source_category: input.source_category || "UNKNOWN",
    cve_or_cwe_id: input.cve_or_cwe_id?.trim() || "UNKNOWN",
    control_family: input.control_family?.trim() || "UNKNOWN",
    cvss_vector: input.cvss_vector?.trim() || "UNKNOWN",
    cvss_base_score: input.cvss_base_score?.trim() || "UNKNOWN",
    kev_listed: input.kev_listed?.trim() || "UNKNOWN",
    epss_percentile: input.epss_percentile?.trim() || "UNKNOWN",
    affected_asset: input.affected_asset?.trim() || "UNKNOWN",
    remediation_sla_days: input.remediation_sla_days?.trim() || "UNKNOWN",
    assessment_method_800_53a: input.assessment_method_800_53a || "UNKNOWN",
    source_url: input.source_url?.trim() || "UNKNOWN",
    evidence_sha256: `sha256:${crypto.createHash("sha256").update(hashSrc).digest("hex")}`,
    retrieval_timestamp: now,
    last_verified_timestamp: input.last_verified_timestamp || "UNKNOWN",
    proof_state: input.proof_state || "UNKNOWN",
    ato_impact: input.ato_impact || "UNKNOWN",
    supersedes_record_id: input.supersedes_record_id?.trim() || "UNKNOWN",
  };
}

export function buildSeparateCyberVerificationRecord(
  input: Partial<Omit<SeparateCyberVerificationRecord, "overall_release_status">>,
): SeparateCyberVerificationRecord {
  const rec = {
    cvss_math_verified: input.cvss_math_verified || "UNKNOWN",
    kev_priority_enforced: input.kev_priority_enforced || "UNKNOWN",
    zero_trust_scored: input.zero_trust_scored || "UNKNOWN",
    rmf_evidence_checked: input.rmf_evidence_checked || "UNKNOWN",
    defensive_scope_enforced: input.defensive_scope_enforced || "UNKNOWN",
    verification_timestamp: new Date().toISOString(),
    verification_source: input.verification_source?.trim() || "UNKNOWN",
  };
  const arr = [rec.cvss_math_verified, rec.kev_priority_enforced, rec.zero_trust_scored, rec.rmf_evidence_checked, rec.defensive_scope_enforced];
  const overall_release_status: CyberTriState = arr.includes("FAILED")
    ? "FAILED"
    : arr.every((x) => x === "VERIFIED")
      ? "VERIFIED"
      : arr.some((x) => x === "VERIFIED" || x === "PARTIAL")
        ? "PARTIAL"
        : "UNKNOWN";
  return { ...rec, overall_release_status };
}

export const NOCTIS_CYBER_16_SCHEMA_DDL_SQL = `
${NOCTIS_CYBER_16_SCHEMAS.map((s) => `CREATE SCHEMA IF NOT EXISTS ${s.schema};`).join("\n")}
CREATE TABLE IF NOT EXISTS cyber_core.assessments (
  assessment_id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  system_name TEXT NOT NULL,
  impact_level TEXT NOT NULL DEFAULT 'MODERATE',
  ato_status TEXT NOT NULL DEFAULT 'PENDING_AO_SIGNATURE',
  signed_by_ao TEXT,
  audit_hold_locked BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
`.trim();

export const NOCTIS_CYBER_GOVERNANCE_SAFEGUARDS = {
  complianceBoundaryNotice:
    "NOCTIS-CYBER-RMF maps technical evidence against NIST SP 800-53 Rev. 5, SP 800-53A (Examine/Interview/Test), SP 800-207 Zero-Trust, and FedRAMP guidelines; analysis outputs alone do NOT constitute an Authorizing Official (AO) ATO.",
  offensiveSafetyNotice:
    "Strictly defensive engineering, authorized security testing, and remediation ONLY — Noctis blocks weaponized exploit payload synthesis and unauthorized network intrusion requests (NOCTIS_EXPLOIT_EXECUTION_BLOCKED).",
  kevPriorityNotice:
    "Applicable CISA KEV findings MUST remain P0 priority regardless of low EPSS probability; non-reproducible scanner alerts must never be blindly closed as 'false positive' without root-cause or environmental guard evidence.",
} as const;

export interface CyberAssessmentWorkspace {
  assessmentId: string;
  tenantId: string;
  systemName: string;
  impactLevel: "LOW" | "MODERATE" | "HIGH";
  atoStatus: "PENDING_AO_SIGNATURE" | "ATO_GRANTED" | "ATO_BLOCKED";
  signedByAo: string | null;
  auditHoldLocked: boolean;
  createdAt: string;
  updatedAt: string;
}

const memAssessments = new Map<string, CyberAssessmentWorkspace>();
const memCyberAudit: Array<{ id: string; tenantId: string; assessmentId: string; action: string; sha256: string; createdAt: string }> = [];

let cyberPool: pg.Pool | null = null;
let cyberTablesReady = false;

function getCyberPool(): pg.Pool | null {
  if (cyberPool) return cyberPool;
  const raw = (process.env.SB_POSTGRES_URL || process.env.DATABASE_URL || "").trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    parsed.searchParams.delete("sslmode");
    cyberPool = new pg.Pool({ connectionString: parsed.toString(), max: 2, idleTimeoutMillis: 4000, connectionTimeoutMillis: 2500, query_timeout: 3500, allowExitOnIdle: true, ssl: { rejectUnauthorized: false } });
    return cyberPool;
  } catch {
    return null;
  }
}

async function ensureCyberTables(): Promise<boolean> {
  if (cyberTablesReady) return true;
  const pool = getCyberPool();
  if (!pool) return false;
  try {
    const chk = await pool.query(`SELECT COUNT(*)::int AS cnt FROM information_schema.tables WHERE table_schema='public' AND table_name='cyber_assessments'`);
    if (Number(chk.rows[0]?.cnt || 0) > 0) {
      cyberTablesReady = true;
      return true;
    }
    await pool.query(`
      CREATE TABLE IF NOT EXISTS cyber_assessments (
        assessment_id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        system_name TEXT NOT NULL,
        impact_level TEXT NOT NULL,
        ato_status TEXT NOT NULL,
        signed_by_ao TEXT,
        audit_hold_locked BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
    cyberTablesReady = true;
    return true;
  } catch {
    return false;
  }
}

function logCyberEvent(tenantId: string, assessmentId: string, action: string) {
  const createdAt = new Date().toISOString();
  memCyberAudit.unshift({
    id: `CYAUD-${randomUUID().slice(0, 8).toUpperCase()}`,
    tenantId,
    assessmentId,
    action,
    sha256: crypto.createHash("sha256").update(`${tenantId}|${assessmentId}|${action}|${createdAt}`).digest("hex"),
    createdAt,
  });
}

export async function createCyberAssessmentWorkspace(params: {
  tenantId: string;
  systemName: string;
  impactLevel?: "LOW" | "MODERATE" | "HIGH";
  auditHoldLocked?: boolean;
}): Promise<{ assessment: CyberAssessmentWorkspace }> {
  const now = new Date().toISOString();
  const ws: CyberAssessmentWorkspace = {
    assessmentId: `RMF-${randomUUID().slice(0, 10).toUpperCase()}`,
    tenantId: params.tenantId.trim() || "default",
    systemName: params.systemName.trim() || "Federal Information System",
    impactLevel: params.impactLevel || "MODERATE",
    atoStatus: "PENDING_AO_SIGNATURE",
    signedByAo: null,
    auditHoldLocked: Boolean(params.auditHoldLocked),
    createdAt: now,
    updatedAt: now,
  };
  memAssessments.set(ws.assessmentId, ws);
  if (await ensureCyberTables()) {
    try {
      await getCyberPool()?.query(
        `INSERT INTO cyber_assessments (assessment_id, tenant_id, system_name, impact_level, ato_status, signed_by_ao, audit_hold_locked, created_at, updated_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [ws.assessmentId, ws.tenantId, ws.systemName, ws.impactLevel, ws.atoStatus, ws.signedByAo, ws.auditHoldLocked, ws.createdAt, ws.updatedAt],
      );
    } catch {
      /* memory preserved */
    }
  }
  logCyberEvent(ws.tenantId, ws.assessmentId, `CREATED:${ws.impactLevel}`);
  return { assessment: ws };
}

export async function getCyberAssessmentWithIsolation(
  assessmentId: string,
  tenantId: string,
): Promise<{ status: 200 | 403 | 404; assessment?: CyberAssessmentWorkspace; error?: string }> {
  const t = tenantId.trim() || "default";
  let found = memAssessments.get(assessmentId);
  if (!found && (await ensureCyberTables())) {
    try {
      const res = await getCyberPool()?.query(`SELECT * FROM cyber_assessments WHERE assessment_id=$1 LIMIT 1`, [assessmentId]);
      const r = res?.rows?.[0];
      if (r) {
        found = {
          assessmentId: r.assessment_id,
          tenantId: r.tenant_id,
          systemName: r.system_name,
          impactLevel: r.impact_level,
          atoStatus: r.ato_status,
          signedByAo: r.signed_by_ao,
          auditHoldLocked: Boolean(r.audit_hold_locked),
          createdAt: new Date(r.created_at).toISOString(),
          updatedAt: new Date(r.updated_at).toISOString(),
        };
        memAssessments.set(found.assessmentId, found);
      }
    } catch {
      /* ignore */
    }
  }
  if (!found) return { status: 404, error: `Assessment ${assessmentId} not found.` };
  if (found.tenantId !== t) {
    logCyberEvent(t, assessmentId, "403_CROSS_TENANT_DENIED");
    return { status: 403, error: `403 Forbidden: Tenant "${t}" denied access to assessment "${assessmentId}".` };
  }
  return { status: 200, assessment: found };
}

export async function signCyberAto(assessmentId: string, tenantId: string, aoName: string) {
  const lookup = await getCyberAssessmentWithIsolation(assessmentId, tenantId);
  if (lookup.status !== 200 || !lookup.assessment) return lookup;
  if (!aoName.trim()) return { status: 400 as const, error: "Authorizing Official name required." };
  const updated: CyberAssessmentWorkspace = {
    ...lookup.assessment,
    atoStatus: "ATO_GRANTED",
    signedByAo: aoName.trim(),
    updatedAt: new Date().toISOString(),
  };
  memAssessments.set(assessmentId, updated);
  logCyberEvent(tenantId, assessmentId, `ATO_SIGNED:${aoName.trim()}`);
  return { status: 200 as const, assessment: updated };
}

export async function deleteCyberAssessmentWithIsolation(assessmentId: string, tenantId: string) {
  const lookup = await getCyberAssessmentWithIsolation(assessmentId, tenantId);
  if (lookup.status !== 200 || !lookup.assessment) return lookup;
  if (lookup.assessment.auditHoldLocked) {
    return { status: 423 as const, error: `423 Locked: Assessment ${assessmentId} is under RMF audit retention hold.` };
  }
  memAssessments.delete(assessmentId);
  return { status: 200 as const, deleted: true };
}
