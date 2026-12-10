/**
 * NOCTIS-LEGAL 16-Schema PostgreSQL Architecture, 15-Engine Registry,
 * 19-Field Authority Record, 8-Field Verification Record & NIST/Privilege Safeguards
 *
 * Governing Principle:
 *   "No legal conclusion without jurisdiction, applicable law, source provenance,
 *    temporal validity, and traceable reasoning."
 *
 * Missing values MUST remain explicit "UNKNOWN" — never silently converted into assumed values.
 */

import crypto from "node:crypto";

export type TriStateVerification = "VERIFIED" | "PARTIAL" | "FAILED" | "UNKNOWN";

export type LegalFiveLevelSource =
  | "PRIMARY_NATIONAL_LAW"
  | "JUDICIAL_AUTHORITY"
  | "INTERNATIONAL_AUTHORITY"
  | "REGIONAL_AUTHORITY"
  | "SECONDARY_MATERIAL";

export type LegalReasoningMode =
  | "IRAC"
  | "CREAC"
  | "CRAC"
  | "FIRAC"
  | "STATUTORY_INTERPRETATION"
  | "PRECEDENT_ANALYSIS"
  | "COMPARATIVE_LEGAL_ANALYSIS"
  | "ADVERSARIAL_ANALYSIS";

// ============================================================================
// 1. 15 INTERCONNECTED NOCTIS-LEGAL ENGINES REGISTRY
// ============================================================================

export const NOCTIS_LEGAL_15_ENGINES = [
  { id: 1, code: "ENGINE_01_LEGAL_INTAKE", name: "Legal Intake Intelligence", endpoint: "/api/legal/v1/intake", responsibility: "Extract parties, locations, dates, governing law, procedural posture, and missing info (NOCTIS_LEGAL_INTAKE_INCOMPLETE)" },
  { id: 2, code: "ENGINE_02_JURISDICTION", name: "Global Jurisdiction Intelligence", endpoint: "/api/legal/v1/jurisdiction/resolve", responsibility: "Resolve national, federal/state, regional, international courts, forum vs. governing law, and conflict of laws" },
  { id: 3, code: "ENGINE_03_LEGAL_RESEARCH", name: "Global Legal Research", endpoint: "/api/legal/v1/research", responsibility: "5-level legal source retrieval distinguishing binding, persuasive, proposed, repealed, and historical authority" },
  { id: 4, code: "ENGINE_04_AUTHORITY_VERIFICATION", name: "Authority Verification Gateway", endpoint: "/api/legal/v1/authority/verify", responsibility: "Zero-citation-fabrication gateway verifying existence, citation, proposition support, and subsequent history" },
  { id: 5, code: "ENGINE_05_LEGAL_REASONING", name: "Legal Reasoning Engine", endpoint: "/api/legal/v1/irac", responsibility: "8 reasoning modes: IRAC, CREAC, CRAC, FIRAC, Statutory, Precedent, Comparative, and Adversarial" },
  { id: 6, code: "ENGINE_06_EVIDENCE_INTELLIGENCE", name: "Evidence Intelligence", endpoint: "/api/legal/v1/evidence/analyze", responsibility: "Fact extraction with page/paragraph provenance, timelines, contradictions, FRE admissibility, chain of custody" },
  { id: 7, code: "ENGINE_07_PRECEDENT_INTELLIGENCE", name: "Precedent Intelligence", endpoint: "/api/legal/v1/precedent/analyze", responsibility: "Holdings vs. dicta, subsequent treatment, overrule impact cascades across active matters" },
  { id: 8, code: "ENGINE_08_LEGISLATION_INTELLIGENCE", name: "Legislation Intelligence", endpoint: "/api/legal/v1/legislation/analyze", responsibility: "Statutes, regulations, effective dates, amendments, repeals, retroactivity and transitional provisions" },
  { id: 9, code: "ENGINE_09_TREATY_INTELLIGENCE", name: "Treaty Intelligence", endpoint: "/api/legal/v1/treaty/analyze", responsibility: "UN Treaty Collection status, signature vs. ratification, entry into force, reservations, declarations, ICJ/ICC/UNCITRAL" },
  { id: 10, code: "ENGINE_10_COMPARATIVE_LAW", name: "Comparative Law Engine", endpoint: "/api/legal/v1/comparative-law", responsibility: "Cross-tradition legal comparison (Common, Civil, Islamic, Customary, Mixed, International) & 15-language provenance" },
  { id: 11, code: "ENGINE_11_LITIGATION_INTELLIGENCE", name: "Litigation Intelligence", endpoint: "/api/legal/v1/litigation/analyze", responsibility: "Claims, defenses, motions, procedural rules, FRCP/FRAP deadlines, and multi-forum litigation posture" },
  { id: 12, code: "ENGINE_12_CONTRACT_INTELLIGENCE", name: "Contract Intelligence", endpoint: "/api/legal/v1/contracts/review", responsibility: "Clause risk detection, redlining, governing-law/arbitration clause review, damages and remedies" },
  { id: 13, code: "ENGINE_13_COMPLIANCE_INTELLIGENCE", name: "Compliance Intelligence", endpoint: "/api/legal/v1/compliance/assess", responsibility: "Regulatory obligations (GDPR, HIPAA, CCPA, EU AI Act, FISMA, FAR/DFARS, sanctions, cross-border transfers)" },
  { id: 14, code: "ENGINE_14_RISK_AND_PREDICTION", name: "Risk and Prediction Intelligence", endpoint: "/api/legal/v1/conflicts/resolve", responsibility: "Cross-border exposure, damages calculation, competing scenarios, explicit uncertainty bounds" },
  { id: 15, code: "ENGINE_15_INDEPENDENT_VERIFICATION", name: "Independent Verification & Red-Team", endpoint: "/api/legal/v1/red-team", responsibility: "Adversarial challenge, 15-point self-audit, VERIFIED/PARTIAL/FAILED/UNKNOWN release gate" },
] as const;

// ============================================================================
// 2. 16-SCHEMA POSTGRESQL LEGAL ARCHITECTURE
// ============================================================================

export const NOCTIS_LEGAL_16_SCHEMAS = [
  { schema: "legal_core", responsibility: "Matters, parties, claims, legal issues, and tenant-isolated access control" },
  { schema: "legal_jurisdictions", responsibility: "Sovereign states, federal subdivisions, territories, courts, and legal traditions" },
  { schema: "legal_authority", responsibility: "19-field canonical authority records (statutes, regulations, judicial opinions)" },
  { schema: "legal_treaties", responsibility: "Treaties, state parties, ratifications, reservations, declarations, and entry-into-force" },
  { schema: "legal_reasoning", responsibility: "IRAC, CREAC, CRAC, FIRAC analyses, rules, element mappings, and counterarguments" },
  { schema: "legal_evidence", responsibility: "Documents, page/paragraph provenance facts, exhibits, contradictions, and chain of custody" },
  { schema: "legal_precedent", responsibility: "Judicial holdings, dicta, citations, negative treatment, and overrule cascades" },
  { schema: "legal_temporal", responsibility: "Historical versions, enactment/effective/repeal dates, retroactivity, and transitional provisions" },
  { schema: "legal_graph", responsibility: "Typed legal knowledge graph edges (ratifies, implements, interprets, overrules, conflicts)" },
  { schema: "legal_languages", responsibility: "Original-language authoritative text, official vs. machine translations, and defined legal terms" },
  { schema: "legal_litigation", responsibility: "Court proceedings, dockets, motions, procedural rules, and verified filing deadlines" },
  { schema: "legal_contracts", responsibility: "Contract clauses, obligations, redlines, governing law, and arbitration provisions" },
  { schema: "legal_compliance", responsibility: "Regulatory obligations, cross-border privacy/sanctions rules, and compliance assessments" },
  { schema: "legal_sources", responsibility: "Authoritative source registry (GovInfo, CourtListener, UNTC, EUR-Lex, HUDOC, WIPO Lex, ILO NATLEX, UNCITRAL)" },
  { schema: "legal_audit", responsibility: "Immutable/tamper-evident SHA-256 audit logs, legal holds, and human approval records" },
  { schema: "legal_evaluation", responsibility: "500-case stratified qualification benchmarks, regression results, and release gates" },
] as const;

// ============================================================================
// 3. 19-FIELD AUTHORITY RECORD & SEPARATE 8-FIELD VERIFICATION RECORD
//    Missing values MUST remain explicit "UNKNOWN" — never silently assumed!
// ============================================================================

export interface CanonicalLegalAuthorityRecord {
  authority_id: string;
  authority_type: LegalFiveLevelSource | "UNKNOWN";
  jurisdiction_id: string;
  court_id: string;
  title: string;
  citation: string;
  source_url: string;
  source_type: string;
  original_language: string;
  publication_date: string;
  effective_date: string;
  termination_date: string;
  legal_status: "IN_FORCE" | "OVERRULED" | "REPEALED" | "AMENDED" | "PROPOSED" | "NONBINDING" | "UNKNOWN";
  precedential_status: "BINDING" | "PERSUASIVE" | "NONBINDING" | "OVERRULED_OR_REPEALED" | "UNKNOWN";
  official_source: boolean | "UNKNOWN";
  document_hash: string;
  retrieval_timestamp: string;
  last_verified_timestamp: string;
  supersedes_authority_id: string;
}

export interface SeparateLegalVerificationRecord {
  citation_verified: TriStateVerification;
  document_verified: TriStateVerification;
  jurisdiction_verified: TriStateVerification;
  temporal_status_verified: TriStateVerification;
  proposition_supported: TriStateVerification;
  subsequent_history_checked: TriStateVerification;
  verification_timestamp: string;
  verification_source: string;
  overall_release_status: TriStateVerification;
}

export function buildCanonicalLegalAuthorityRecord(
  input: Partial<CanonicalLegalAuthorityRecord> & { title?: string; citation?: string; rawTextForHash?: string },
): CanonicalLegalAuthorityRecord {
  const now = new Date().toISOString();
  const title = input.title?.trim() || "UNKNOWN";
  const citation = input.citation?.trim() || "UNKNOWN";
  const hashSource = input.rawTextForHash || `${title}|${citation}|${input.source_url || "UNKNOWN"}`;
  const document_hash =
    input.document_hash ||
    `sha256:${crypto.createHash("sha256").update(hashSource).digest("hex")}`;

  return {
    authority_id: input.authority_id || `AUTH-${crypto.createHash("sha256").update(`${title}:${citation}`).digest("hex").slice(0, 12).toUpperCase()}`,
    authority_type: input.authority_type || "UNKNOWN",
    jurisdiction_id: input.jurisdiction_id?.trim() || "UNKNOWN",
    court_id: input.court_id?.trim() || "UNKNOWN",
    title,
    citation,
    source_url: input.source_url?.trim() || "UNKNOWN",
    source_type: input.source_type?.trim() || "UNKNOWN",
    original_language: input.original_language?.trim() || "UNKNOWN",
    publication_date: input.publication_date?.trim() || "UNKNOWN",
    effective_date: input.effective_date?.trim() || "UNKNOWN",
    termination_date: input.termination_date?.trim() || "UNKNOWN",
    legal_status: input.legal_status || "UNKNOWN",
    precedential_status: input.precedential_status || "UNKNOWN",
    official_source: input.official_source !== undefined ? input.official_source : "UNKNOWN",
    document_hash,
    retrieval_timestamp: input.retrieval_timestamp || now,
    last_verified_timestamp: input.last_verified_timestamp || "UNKNOWN",
    supersedes_authority_id: input.supersedes_authority_id?.trim() || "UNKNOWN",
  };
}

export function buildSeparateVerificationRecord(
  input: Partial<Omit<SeparateLegalVerificationRecord, "overall_release_status">>,
): SeparateLegalVerificationRecord {
  const rec = {
    citation_verified: input.citation_verified || "UNKNOWN",
    document_verified: input.document_verified || "UNKNOWN",
    jurisdiction_verified: input.jurisdiction_verified || "UNKNOWN",
    temporal_status_verified: input.temporal_status_verified || "UNKNOWN",
    proposition_supported: input.proposition_supported || "UNKNOWN",
    subsequent_history_checked: input.subsequent_history_checked || "UNKNOWN",
    verification_timestamp: input.verification_timestamp || new Date().toISOString(),
    verification_source: input.verification_source?.trim() || "UNKNOWN",
  };

  const fields = [
    rec.citation_verified,
    rec.document_verified,
    rec.jurisdiction_verified,
    rec.temporal_status_verified,
    rec.proposition_supported,
    rec.subsequent_history_checked,
  ];
  const overall_release_status: TriStateVerification = fields.includes("FAILED")
    ? "FAILED"
    : fields.every((f) => f === "VERIFIED")
      ? "VERIFIED"
      : fields.some((f) => f === "VERIFIED" || f === "PARTIAL")
        ? "PARTIAL"
        : "UNKNOWN";

  return { ...rec, overall_release_status };
}

// ============================================================================
// 4. IDEMPOTENT POSTGRESQL 16-SCHEMA DDL MIGRATION SCRIPT
// ============================================================================

export const NOCTIS_LEGAL_16_SCHEMA_DDL_SQL = `
-- NOCTIS-LEGAL 16-Schema PostgreSQL Foundation (Idempotent Migration)
CREATE SCHEMA IF NOT EXISTS legal_core;
CREATE SCHEMA IF NOT EXISTS legal_jurisdictions;
CREATE SCHEMA IF NOT EXISTS legal_authority;
CREATE SCHEMA IF NOT EXISTS legal_treaties;
CREATE SCHEMA IF NOT EXISTS legal_reasoning;
CREATE SCHEMA IF NOT EXISTS legal_evidence;
CREATE SCHEMA IF NOT EXISTS legal_precedent;
CREATE SCHEMA IF NOT EXISTS legal_temporal;
CREATE SCHEMA IF NOT EXISTS legal_graph;
CREATE SCHEMA IF NOT EXISTS legal_languages;
CREATE SCHEMA IF NOT EXISTS legal_litigation;
CREATE SCHEMA IF NOT EXISTS legal_contracts;
CREATE SCHEMA IF NOT EXISTS legal_compliance;
CREATE SCHEMA IF NOT EXISTS legal_sources;
CREATE SCHEMA IF NOT EXISTS legal_audit;
CREATE SCHEMA IF NOT EXISTS legal_evaluation;

CREATE TABLE IF NOT EXISTS legal_authority.authorities (
  authority_id TEXT PRIMARY KEY,
  authority_type TEXT NOT NULL DEFAULT 'UNKNOWN',
  jurisdiction_id TEXT NOT NULL DEFAULT 'UNKNOWN',
  court_id TEXT NOT NULL DEFAULT 'UNKNOWN',
  title TEXT NOT NULL,
  citation TEXT NOT NULL DEFAULT 'UNKNOWN',
  source_url TEXT NOT NULL DEFAULT 'UNKNOWN',
  source_type TEXT NOT NULL DEFAULT 'UNKNOWN',
  original_language TEXT NOT NULL DEFAULT 'UNKNOWN',
  publication_date TEXT NOT NULL DEFAULT 'UNKNOWN',
  effective_date TEXT NOT NULL DEFAULT 'UNKNOWN',
  termination_date TEXT NOT NULL DEFAULT 'UNKNOWN',
  legal_status TEXT NOT NULL DEFAULT 'UNKNOWN',
  precedential_status TEXT NOT NULL DEFAULT 'UNKNOWN',
  official_source TEXT NOT NULL DEFAULT 'UNKNOWN',
  document_hash TEXT NOT NULL,
  retrieval_timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_verified_timestamp TEXT NOT NULL DEFAULT 'UNKNOWN',
  supersedes_authority_id TEXT NOT NULL DEFAULT 'UNKNOWN'
);

CREATE TABLE IF NOT EXISTS legal_authority.verification_records (
  verification_id TEXT PRIMARY KEY,
  authority_id TEXT NOT NULL REFERENCES legal_authority.authorities(authority_id) ON DELETE CASCADE,
  citation_verified TEXT NOT NULL DEFAULT 'UNKNOWN',
  document_verified TEXT NOT NULL DEFAULT 'UNKNOWN',
  jurisdiction_verified TEXT NOT NULL DEFAULT 'UNKNOWN',
  temporal_status_verified TEXT NOT NULL DEFAULT 'UNKNOWN',
  proposition_supported TEXT NOT NULL DEFAULT 'UNKNOWN',
  subsequent_history_checked TEXT NOT NULL DEFAULT 'UNKNOWN',
  overall_release_status TEXT NOT NULL DEFAULT 'UNKNOWN',
  verification_timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  verification_source TEXT NOT NULL DEFAULT 'UNKNOWN'
);

CREATE TABLE IF NOT EXISTS legal_treaties.treaty_party_status (
  treaty_id TEXT NOT NULL,
  country_iso TEXT NOT NULL,
  is_party TEXT NOT NULL DEFAULT 'UNKNOWN',
  action_type TEXT NOT NULL DEFAULT 'UNKNOWN',
  signature_date TEXT NOT NULL DEFAULT 'UNKNOWN',
  ratification_date TEXT NOT NULL DEFAULT 'UNKNOWN',
  entry_into_force_date TEXT NOT NULL DEFAULT 'UNKNOWN',
  reservations_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  declarations_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  remains_in_force TEXT NOT NULL DEFAULT 'UNKNOWN',
  source_url TEXT NOT NULL DEFAULT 'UNKNOWN',
  last_verified_timestamp TEXT NOT NULL DEFAULT 'UNKNOWN',
  PRIMARY KEY (treaty_id, country_iso)
);
`.trim();

// ============================================================================
// 5. GOVERNANCE, SECURITY & PROFESSIONAL SAFEGUARDS (Section 13)
// ============================================================================

export const NOCTIS_LEGAL_GOVERNANCE_SAFEGUARDS = {
  designFrameworks: ["NIST SP 800-53 Rev. 5 (design reference)", "NIST SP 800-171 Rev. 3 (design reference)"],
  complianceBoundaryNotice:
    "Implementing security controls informed by NIST SP 800-53 Rev. 5 or NIST SP 800-171 Rev. 3 does NOT by itself establish certification, compliance, FedRAMP authorization, or an Authority to Operate (ATO).",
  privilegeBoundaryNotice:
    "Uploading a document or entering facts into NOCTIS-LEGAL does NOT automatically create attorney-client privilege, work-product protection, or an attorney-client relationship.",
  professionalRepresentationNotice:
    "NOCTIS-LEGAL provides structured legal research, reasoning, and verification intelligence — NOT formal legal representation or legal advice from licensed counsel.",
  domainBoundaryNotice:
    "NOCTIS-LEGAL is scoped strictly to human legal systems (national, subnational, regional, international, and transnational law). Physical, mathematical, and natural scientific laws remain cleanly separated in NOCTIS-SCIENCE.",
  mandatoryControls: [
    "Matter-level access control & strict tenant isolation (403 on cross-tenant access)",
    "Document SHA-256 integrity hashing & immutable audit trails",
    "Active Legal Hold deletion protection (423 Locked)",
    "Untrusted-document prompt-injection neutralization",
    "Explicit human attorney approval gate for consequential legal actions (NOCTIS_LEGAL_REVIEW_REQUIRED)",
    "Separate permission boundaries for research, drafting, filing, and external communications",
  ],
} as const;
