/**
 * ============================================================================
 * NOCTIS COMPLIANCE & CERTIFICATION READINESS ENGINE (NOCTIS-AUDIT-READINESS-001)
 * ============================================================================
 * Generates a machine-verifiable compliance readiness package for external
 * auditors (3PAO, HIPAA Security Officer, FDA Pre-Sub counsel) exposed via
 * `GET /api/noctis?audit_package=1`.
 *
 * Strictly distinguishes:
 *  - `IMPLEMENTED_IN_CODE` (verifiable technical controls in this repository)
 *  - `REQUIRES_EXTERNAL_ORGANIZATION_CERTIFICATION` (legal BAA, 3PAO assessment,
 *    FedRAMP JAB/Agency ATO, FDA 510(k)/De Novo clearance — NEVER claimed falsely)
 */

import crypto from "node:crypto";

export interface ComplianceControlMapping {
  controlId: string;
  framework: "NIST-800-53-R5 / FedRAMP-Moderate" | "HIPAA-45-CFR-164.312" | "FDA-21-USC-360j(o)(1)(E)";
  title: string;
  technicalStatus: "IMPLEMENTED_IN_CODE" | "PARTIALLY_IMPLEMENTED" | "ORGANIZATIONAL_DEPENDENCY";
  codeEvidence: string;
  externalCertificationGap: string;
}

export const NOCTIS_COMPLIANCE_CONTROL_MATRIX: readonly ComplianceControlMapping[] = [
  // FedRAMP Moderate / NIST SP 800-53 Rev 5
  {
    controlId: "AC-3 / AC-6",
    framework: "NIST-800-53-R5 / FedRAMP-Moderate",
    title: "Access Enforcement & Least Privilege",
    technicalStatus: "IMPLEMENTED_IN_CODE",
    codeEvidence:
      "src/lib/noctis-microvm-sandbox.server.ts (evaluateSandboxSecurityGate + deny-all egress), src/lib/dod-ic/classification-gateway.ts (FAIL_CLOSED_BLOCK on TS/SCI/NOFORN)",
    externalCertificationGap: "Requires formal RBAC SSO/IdP boundary review by an accredited FedRAMP 3PAO.",
  },
  {
    controlId: "AU-2 / AU-9",
    framework: "NIST-800-53-R5 / FedRAMP-Moderate",
    title: "Event Logging & Protection of Audit Information",
    technicalStatus: "IMPLEMENTED_IN_CODE",
    codeEvidence:
      "src/lib/noctis-nuaee-engine.server.ts (SHA-256 execution IDs & artifact digests persisted to SQL), src/lib/noctis-response-store.server.ts (routed response ledger)",
    externalCertificationGap: "Requires WORM/immutable SIEM log shipping (Splunk/Sentinel/Chronicle) and 1-year retention SLA for FedRAMP ATO.",
  },
  {
    controlId: "CM-2 / SI-7",
    framework: "NIST-800-53-R5 / FedRAMP-Moderate",
    title: "Baseline Configuration & Software/Information Integrity",
    technicalStatus: "IMPLEMENTED_IN_CODE",
    codeEvidence:
      "scripts/watch-continuous-daemon.mjs (NCIVE-001 5,803 deterministic invariant suite), SHA-256 verification on all generated binary artifacts and trained LoRA weights",
    externalCertificationGap: "Requires signed SBOM (CycloneDX/SPDX) and FIPS 140-3 validated cryptographic modules inside GovCloud enclave.",
  },
  {
    controlId: "RA-5 / SI-4",
    framework: "NIST-800-53-R5 / FedRAMP-Moderate",
    title: "Vulnerability Monitoring & System Monitoring",
    technicalStatus: "IMPLEMENTED_IN_CODE",
    codeEvidence:
      "src/lib/noctis-live-search.server.ts (live CISA KEV + FIRST EPSS + NVD/CIRCL enrichment), src/lib/noctis-nuaee-engine.server.ts (Prometheus /metrics + 14.4x SLO burn-rate rollback)",
    externalCertificationGap: "Requires continuous monthly 3PAO ConMon vulnerability scanning (Nessus/Tenable/Wiz) of production infrastructure.",
  },
  {
    controlId: "SC-7 / SC-8",
    framework: "NIST-800-53-R5 / FedRAMP-Moderate",
    title: "Boundary Protection & Transmission Confidentiality",
    technicalStatus: "IMPLEMENTED_IN_CODE",
    codeEvidence:
      "Ephemeral Firecracker microVM isolation (@vercel/sandbox) with default `networkPolicy: deny-all`, SSRF private-IP blocklist in fetchReadablePageExcerpt(), TLS 1.3 HTTPS on dstrike.app",
    externalCertificationGap: "Requires FedRAMP-authorized cloud boundary (AWS GovCloud / Azure Government) with accredited TIC/MTIPS boundary.",
  },
  // HIPAA Technical Safeguards (45 CFR § 164.312)
  {
    controlId: "45 CFR § 164.312(a)(1)",
    framework: "HIPAA-45-CFR-164.312",
    title: "Access Control & Unique User Identification",
    technicalStatus: "PARTIALLY_IMPLEMENTED",
    codeEvidence: "better-auth session management & server-side authentication guards (src/lib/security.server.ts)",
    externalCertificationGap: "Requires signed HIPAA Business Associate Agreements (BAAs) with database, hosting, and any external LLM inference providers before ingesting live PHI.",
  },
  {
    controlId: "45 CFR § 164.312(b)",
    framework: "HIPAA-45-CFR-164.312",
    title: "Audit Controls",
    technicalStatus: "IMPLEMENTED_IN_CODE",
    codeEvidence: "Cryptographic execution IDs, routed response audit store, and clinical safety gate audit trail",
    externalCertificationGap: "Requires organizational HIPAA Security Risk Analysis (SRA) and formal PHI access log review SOP.",
  },
  {
    controlId: "45 CFR § 164.312(c)(1) & (e)(1)",
    framework: "HIPAA-45-CFR-164.312",
    title: "Integrity & Transmission Security",
    technicalStatus: "IMPLEMENTED_IN_CODE",
    codeEvidence: "HTTPS/TLS encryption in transit, prompt-injection quarantine, SHA-256 artifact integrity verification",
    externalCertificationGap: "Requires customer-managed KMS encryption keys (CMEK) and zero-data-retention (ZDR) BAA on LLM endpoints for live PHI.",
  },
  // FDA 21st Century Cures Act Non-Device CDS Criteria
  {
    controlId: "21 U.S.C. § 360j(o)(1)(E) Criteria 1-4",
    framework: "FDA-21-USC-360j(o)(1)(E)",
    title: "Non-Device Clinical Decision Support (CDS) Boundary",
    technicalStatus: "IMPLEMENTED_IN_CODE",
    codeEvidence:
      "Deterministic clinical safety gates (hyperkalemia/BRASH, missing-value abstention, 911/EMS red-flag escalation, explicit reasoning transparency enabling independent HCP review)",
    externalCertificationGap: "Noctis is NOT FDA 510(k)/De Novo cleared as a Software as a Medical Device (SaMD); must remain HCP decision-support only until clinical validation trials and FDA Q-Submission are completed.",
  },
];

export function buildComplianceReadinessPackage(): Record<string, unknown> {
  const timestamp = new Date().toISOString();
  const oscalSspFragment = {
    "system-security-plan": {
      uuid: "7a1d5e80-9f12-4c3b-a482-noctis001ssp",
      metadata: {
        title: "Noctis Sovereign Intelligence Platform — OSCAL 1.1.2 Readiness SSP Fragment",
        "last-modified": timestamp,
        version: "2.0.0-readiness",
        "oscal-version": "1.1.2",
      },
      "system-characteristics": {
        "system-name": "Noctis Intelligence Platform (dstrike.app)",
        "security-sensitivity-level": "moderate",
        status: { state: "operational-commercial-pre-ato" },
      },
      "control-implementation": {
        description:
          "Automated mapping of implemented technical controls in repository code; organizational 3PAO assessment and ATO remain pending.",
        "implemented-requirements": NOCTIS_COMPLIANCE_CONTROL_MATRIX.filter((c) =>
          c.framework.startsWith("NIST"),
        ).map((c) => ({
          "control-id": c.controlId,
          status: c.technicalStatus,
          "implementation-evidence": c.codeEvidence,
          "poam-gap": c.externalCertificationGap,
        })),
      },
    },
  };

  const summary = {
    packageId: `NOCTIS-AUDIT-PKG-${Date.now()}`,
    timestamp,
    honestCertificationDisclosure: {
      fedrampAtoGranted: false,
      hipaaBaaExecuted: false,
      fdaSamdCleared: false,
      status: "TECHNICAL_CONTROLS_READY_FOR_EXTERNAL_3PAO_AND_LEGAL_AUDIT",
    },
    counts: {
      totalMappedControls: NOCTIS_COMPLIANCE_CONTROL_MATRIX.length,
      implementedInCode: NOCTIS_COMPLIANCE_CONTROL_MATRIX.filter((c) => c.technicalStatus === "IMPLEMENTED_IN_CODE")
        .length,
      partiallyImplemented: NOCTIS_COMPLIANCE_CONTROL_MATRIX.filter(
        (c) => c.technicalStatus === "PARTIALLY_IMPLEMENTED",
      ).length,
    },
    controlMatrix: NOCTIS_COMPLIANCE_CONTROL_MATRIX,
    oscalSspFragment,
  };

  const packageSha256 = crypto.createHash("sha256").update(JSON.stringify(summary)).digest("hex");
  return { ...summary, packageSha256 };
}
