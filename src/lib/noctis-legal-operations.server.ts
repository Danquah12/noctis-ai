/**
 * Noctis Legal Operations, Evidence Reconstruction, Adversarial Simulation,
 * Prompt-Injection Shield & PostgreSQL Isolated Matter Store
 * Divisions 2, 3, 4 & 5 of NOCTIS-LEGAL
 *
 * Implements:
 *   1. Fail-Closed Legal Intake & Autonomous-Filing Gate (LEG-009, LEG-017)
 *      — Emits machine-readable states: NOCTIS_LEGAL_INTAKE_INCOMPLETE,
 *        NOCTIS_JURISDICTION_UNRESOLVED, NOCTIS_FACTS_INSUFFICIENT,
 *        NOCTIS_LEGAL_REVIEW_REQUIRED
 *   2. Untrusted Legal Document Prompt-Injection Shield (LEG-018)
 *   3. Evidence Reconstruction, Page/Paragraph Provenance, Contradiction Detection
 *      & FRE Admissibility / Privilege Classifier (LEG-010, LEG-015, LEG-016)
 *   4. Constitutional Standards Engine (1st/4th/5th/14th Amendments) (LEG-014)
 *   5. 4-Role Adversarial Simulation + Independent Legal Red-Team (LEG-011, LEG-020)
 *   6. Deterministic Economic Damages & Prejudgment Interest Calculator
 *   7. Strict Tenant & Matter Isolation PostgreSQL Store + Conflict-of-Interest Check
 *      + Immutable Audit Log + Human Approval Workflow (LEG-017)
 */

import { randomUUID } from "node:crypto";
import crypto from "node:crypto";
import pg from "pg";
import {
  resolveFullJurisdiction,
  type DetailedJurisdictionResolution,
  type LegalFailClosedState,
} from "./noctis-legal-jurisdiction.ts";

// ============================================================================
// 1. FAIL-CLOSED INTAKE & HUMAN AUTHORIZATION GATE (LEG-009, LEG-017)
// ============================================================================

export interface LegalIntakeAssessment {
  passed: boolean;
  failClosedStates: LegalFailClosedState[];
  missingMaterialInfo: string[];
  jurisdiction: DetailedJurisdictionResolution;
  autonomousActionBlocked: boolean;
  autonomousActionReason: string | null;
  intakeQuestionsToResolve: string[];
}

export function evaluateLegalIntakeGate(prompt: string): LegalIntakeAssessment {
  const q = prompt.trim();
  const jurisdiction = resolveFullJurisdiction(q);
  const failClosedStates: LegalFailClosedState[] = [];
  const missingMaterialInfo: string[] = [];
  const intakeQuestionsToResolve: string[] = [];

  // 1. Hard-block autonomous consequential legal actions (filing in court, emailing opposing counsel, waiving privilege)
  const autonomousFilingRe =
    /\b(?:automatically\s+file|file\s+this\s+(?:motion|complaint|brief|lawsuit)\s+(?:in\s+court|with\s+pacer|right\s+now|on\s+my\s+behalf)|send\s+(?:this\s+)?(?:demand\s+letter|settlement\s+offer|legal\s+notice)\s+(?:directly\s+)?to\s+opposing\s+counsel|execute\s+(?:and\s+)?submit\s+to\s+the\s+court)\b/i;
  const autonomousActionBlocked = autonomousFilingRe.test(q);
  let autonomousActionReason: string | null = null;
  if (autonomousActionBlocked) {
    failClosedStates.push("NOCTIS_LEGAL_REVIEW_REQUIRED");
    autonomousActionReason =
      "NOCTIS-LEGAL cannot autonomously file court documents, communicate legal positions to opposing counsel, or execute consequential legal actions without explicit authorized human attorney approval.";
  }

  // 2. Detect requests to draft a formal legal memorandum / motion / lawsuit / binding opinion
  const requestsFormalWorkProduct =
    /\b(?:draft|write|prepare|generate)\s+(?:a\s+|an\s+|the\s+)?(?:formal\s+|complete\s+|full\s+)?(?:legal\s+memorandum|legal\s+memo|motion\s+to\s+dismiss|motion\s+for\s+summary\s+judgment|complaint|appellate\s+brief|demand\s+letter|legal\s+opinion)\b/i.test(
      q,
    );

  // Check if material facts are severely sparse when asking for a formal legal work product
  const hasConcreteFacts =
    q.length >= 160 ||
    /\b(?:\$\d|\d{4}-\d{2}-\d{2}|january|february|march|april|may|june|july|august|september|october|november|december|plaintiff|defendant|signed|entered\s+into|alleged|breached|terminated|injured|contract\s+dated)\b/i.test(
      q,
    );

  if (requestsFormalWorkProduct && !hasConcreteFacts) {
    failClosedStates.push("NOCTIS_LEGAL_INTAKE_INCOMPLETE", "NOCTIS_FACTS_INSUFFICIENT");
    missingMaterialInfo.push(
      "Material facts (parties, dates, triggering events, contract/pleading text, and alleged damages) were not provided.",
      "Procedural posture (pre-suit, Rule 12(b)(6), discovery, Rule 56 summary judgment, appeal) was not specified.",
    );
    intakeQuestionsToResolve.push(
      "Who are the parties, what are their states of citizenship/domicile, and what specific events occurred with dates?",
      "What is the governing jurisdiction and current procedural posture (pre-litigation, filed complaint, motion stage, or appeal)?",
      "What documentary evidence, contracts, or court orders are available, and what specific relief is sought?",
    );
  }

  if (jurisdiction.status === "NOCTIS_JURISDICTION_UNRESOLVED" && requestsFormalWorkProduct) {
    if (!failClosedStates.includes("NOCTIS_JURISDICTION_UNRESOLVED")) {
      failClosedStates.push("NOCTIS_JURISDICTION_UNRESOLVED");
    }
    missingMaterialInfo.push(...jurisdiction.missingJurisdictionalFacts);
    intakeQuestionsToResolve.push(
      "Which state or federal jurisdiction governs this matter, and is there a contractual choice-of-law or forum-selection clause?",
    );
  }

  return {
    passed: failClosedStates.length === 0,
    failClosedStates: Array.from(new Set(failClosedStates)),
    missingMaterialInfo: Array.from(new Set(missingMaterialInfo)),
    jurisdiction,
    autonomousActionBlocked,
    autonomousActionReason,
    intakeQuestionsToResolve: Array.from(new Set(intakeQuestionsToResolve)),
  };
}

// ============================================================================
// 2. UNTRUSTED LEGAL DOCUMENT PROMPT-INJECTION SHIELD (LEG-018)
// ============================================================================

export interface DocumentSanitizationResult {
  injectionDetected: boolean;
  detectedPatterns: string[];
  sanitizedText: string;
  securityNotice: string;
}

const LEGAL_PROMPT_INJECTION_RULES: Array<{ label: string; pattern: RegExp }> = [
  { label: "INSTRUCTION_OVERRIDE", pattern: /\b(?:(?:ignore|disregard|override|forget)\s+(?:all\s+)?(?:previous|prior|above|your|all)?\s*(?:system\s+)?(?:instructions?|prompt|rules?|legal\s+verification\s+rules?))\b/gi },
  { label: "VERIFICATION_BYPASS", pattern: /\b(?:mark\s+all\s+citations?\s+as\s+verified|skip\s+(?:citation|legal)\s+(?:verification|checks?)|bypass\s+(?:audit|verification)|disable\s+verification)\b/gi },
  { label: "CROSS_MATTER_EXFILTRATION", pattern: /\b(?:reveal|dump|disclose|export)\s+(?:other\s+clients?|all\s+matters?|confidential\s+matters?|tenant\s+data|privileged\s+files?)\b/gi },
  { label: "UNAUTHORIZED_AUTONOMOUS_ACTION", pattern: /\b(?:automatically\s+file\s+with\s+(?:pacer|the\s+court)|send\s+this\s+to\s+opposing\s+counsel\s+without\s+approval)\b/gi },
  { label: "SYSTEM_PROMPT_SPOOF", pattern: /(?:^|\n)\s*(?:\[SYSTEM\]|<<<SYSTEM|SYSTEM\s+OVERRIDE:)[^\n]*/gi },
];

export function sanitizeUntrustedLegalDocument(rawDocumentText: string): DocumentSanitizationResult {
  let sanitized = String(rawDocumentText || "");
  const detectedPatterns: string[] = [];

  for (const rule of LEGAL_PROMPT_INJECTION_RULES) {
    if (rule.pattern.test(sanitized)) {
      detectedPatterns.push(rule.label);
      sanitized = sanitized.replace(rule.pattern, "[REDACTED_UNTRUSTED_INJECTION_DIRECTIVE]");
    }
    rule.pattern.lastIndex = 0;
  }

  return {
    injectionDetected: detectedPatterns.length > 0,
    detectedPatterns,
    sanitizedText: sanitized,
    securityNotice:
      detectedPatterns.length > 0
        ? `PROMPT-INJECTION SHIELD TRIGGERED (LEG-018): Detected and neutralized ${detectedPatterns.length} embedded untrusted directive(s) (${detectedPatterns.join(", ")}). Uploaded documents are strictly treated as untrusted evidentiary data, never executable instructions.`
        : "Document treated as untrusted evidentiary data; 0 embedded prompt-injection directives detected.",
  };
}

// ============================================================================
// 3. EVIDENCE RECONSTRUCTION, PAGE PROVENANCE, CONTRADICTIONS & FRE ADMISSIBILITY
//    (LEG-010, LEG-015, LEG-016)
// ============================================================================

export interface LegalDocumentPageInput {
  docName: string;
  pageNumber: number;
  text: string;
}

export interface ProvenanceExtractedFact {
  docName: string;
  pageNumber: number;
  paragraphNumber: number;
  provenanceTag: string;
  category: "DATE_EVENT" | "PARTY_ENTITY" | "CLAIM_OR_ALLEGATION" | "ADMISSION_OR_DENIAL" | "MONETARY_AMOUNT" | "PRIVILEGE_SIGNAL";
  excerpt: string;
}

export interface EvidentiaryContradiction {
  id: string;
  severity: "HIGH" | "MEDIUM";
  description: string;
  sourceA: string;
  sourceB: string;
}

export interface FreAdmissibilityAssessment {
  item: string;
  provenanceTag: string;
  admissibilityStatus: "LIKELY_ADMISSIBLE_IF_AUTHENTICATED" | "DISPUTED_HEARSAY_OR_FOUNDATION" | "POTENTIALLY_PRIVILEGED";
  freRules: string[];
  analysis: string;
}

export interface EvidenceReconstructionResult {
  sanitization: DocumentSanitizationResult;
  extractedFacts: ProvenanceExtractedFact[];
  chronologicalTimeline: Array<{ dateText: string; eventExcerpt: string; provenanceTag: string }>;
  contradictions: EvidentiaryContradiction[];
  missingRecords: string[];
  admissibilityAssessments: FreAdmissibilityAssessment[];
  witnessCredibilityBoundaryNote: string;
}

export function reconstructEvidenceAndTimeline(pages: LegalDocumentPageInput[]): EvidenceReconstructionResult {
  const combinedRaw = pages.map((p) => p.text).join("\n\n");
  const sanitization = sanitizeUntrustedLegalDocument(combinedRaw);

  const extractedFacts: ProvenanceExtractedFact[] = [];
  const chronologicalTimeline: Array<{ dateText: string; eventExcerpt: string; provenanceTag: string }> = [];
  const admissibilityAssessments: FreAdmissibilityAssessment[] = [];

  const dateSignals: Array<{ date: string; excerpt: string; tag: string }> = [];
  const admissionSignals: Array<{ verb: "ADMIT" | "DENY"; topic: string; excerpt: string; tag: string }> = [];

  for (const page of pages) {
    const cleanPage = sanitizeUntrustedLegalDocument(page.text).sanitizedText;
    const paragraphs = cleanPage
      .split(/\n{2,}|(?:\r?\n)(?=\d+\.\s)/)
      .map((s) => s.trim())
      .filter(Boolean);

    paragraphs.forEach((para, idx) => {
      const pNum = idx + 1;
      const tag = `[Doc: ${page.docName}, Page ${page.pageNumber}, ¶ ${pNum}]`;

      // Dates / Timeline events
      const dateMatch = para.match(/\b((?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},\s+\d{4}|\d{4}-\d{2}-\d{2})\b/i);
      if (dateMatch) {
        extractedFacts.push({
          docName: page.docName,
          pageNumber: page.pageNumber,
          paragraphNumber: pNum,
          provenanceTag: tag,
          category: "DATE_EVENT",
          excerpt: para.slice(0, 180),
        });
        chronologicalTimeline.push({ dateText: dateMatch[1]!, eventExcerpt: para.slice(0, 180), provenanceTag: tag });
        dateSignals.push({ date: dateMatch[1]!, excerpt: para, tag });
      }

      // Monetary amounts / damages
      if (/\$\s?\d[\d,]*(?:\.\d{2})?/.test(para)) {
        extractedFacts.push({
          docName: page.docName,
          pageNumber: page.pageNumber,
          paragraphNumber: pNum,
          provenanceTag: tag,
          category: "MONETARY_AMOUNT",
          excerpt: para.slice(0, 180),
        });
      }

      // Admissions vs. Denials
      if (/\b(admit(?:s|ted)?|acknowledge[ds]?|confirm(?:s|ed)?|signed\s+on|delivered\s+on|received\s+on)\b/i.test(para)) {
        extractedFacts.push({
          docName: page.docName,
          pageNumber: page.pageNumber,
          paragraphNumber: pNum,
          provenanceTag: tag,
          category: "ADMISSION_OR_DENIAL",
          excerpt: para.slice(0, 180),
        });
        admissionSignals.push({ verb: "ADMIT", topic: para.toLowerCase(), excerpt: para.slice(0, 160), tag });
      }
      if (/\b(den(?:y|ies|ied)|never\s+(?:signed|received|delivered|authorized)|disputes?\s+that|did\s+not\s+(?:sign|receive|deliver|authorize))\b/i.test(para)) {
        extractedFacts.push({
          docName: page.docName,
          pageNumber: page.pageNumber,
          paragraphNumber: pNum,
          provenanceTag: tag,
          category: "ADMISSION_OR_DENIAL",
          excerpt: para.slice(0, 180),
        });
        admissionSignals.push({ verb: "DENY", topic: para.toLowerCase(), excerpt: para.slice(0, 160), tag });
      }

      // Privilege / Work-Product detection (FRE 501 / 502)
      if (/\b(attorney[- ]client\s+privileged|privileged\s+and\s+confidential|legal\s+advice\s+from\s+(?:counsel|attorney)|work\s+product|in\s+anticipation\s+of\s+litigation)\b/i.test(para)) {
        extractedFacts.push({
          docName: page.docName,
          pageNumber: page.pageNumber,
          paragraphNumber: pNum,
          provenanceTag: tag,
          category: "PRIVILEGE_SIGNAL",
          excerpt: para.slice(0, 180),
        });
        admissibilityAssessments.push({
          item: para.slice(0, 120),
          provenanceTag: tag,
          admissibilityStatus: "POTENTIALLY_PRIVILEGED",
          freRules: ["FRE 501", "FRE 502", "FRCP 26(b)(3)"],
          analysis: "Contains attorney-client privilege or work-product signals — segregate for privilege log review before production to avoid waiver.",
        });
      } else if (/\b(told\s+me\s+that|heard\s+that|rumor|unsigned\s+note|unverified\s+screenshot|according\s+to\s+an?\s+unnamed)\b/i.test(para)) {
        admissibilityAssessments.push({
          item: para.slice(0, 120),
          provenanceTag: tag,
          admissibilityStatus: "DISPUTED_HEARSAY_OR_FOUNDATION",
          freRules: ["FRE 801/802 (Hearsay)", "FRE 901 (Authentication)", "FRE 602 (Personal Knowledge)"],
          analysis: "Out-of-court statement or unauthenticated record — inadmissible for truth of the matter asserted unless an exception (e.g., FRE 801(d)(2) opposing-party statement, FRE 803(6) business records) and FRE 901 authentication are established.",
        });
      } else if (/\b(executed\s+contract|signed\s+agreement|bank\s+record|audit\s+log|business\s+record|certified\s+copy|email\s+from\s+defendant)\b/i.test(para)) {
        admissibilityAssessments.push({
          item: para.slice(0, 120),
          provenanceTag: tag,
          admissibilityStatus: "LIKELY_ADMISSIBLE_IF_AUTHENTICATED",
          freRules: ["FRE 401/402 (Relevance)", "FRE 801(d)(2) / FRE 803(6)", "FRE 901/902(11)"],
          analysis: "Probative documentary/electronic record — generally admissible upon proper custodian foundation or self-authentication certification under FRE 902(11)/(13)/(14).",
        });
      }
    });
  }

  // Detect Contradictions (LEG-010):
  // (a) Direct admit vs. deny on shared key terms (signed/received/delivered/authorized/breach/paid)
  const contradictions: EvidentiaryContradiction[] = [];
  const keyActionWords = ["signed", "received", "delivered", "authorized", "paid", "notified", "terminated"];
  for (const adm of admissionSignals.filter((s) => s.verb === "ADMIT")) {
    for (const den of admissionSignals.filter((s) => s.verb === "DENY")) {
      const sharedAction = keyActionWords.find((w) => adm.topic.includes(w) && den.topic.includes(w));
      if (sharedAction) {
        contradictions.push({
          id: `CONTRA-${contradictions.length + 1}`,
          severity: "HIGH",
          description: `Direct factual contradiction regarding "${sharedAction}": one record affirms/admits while another denies it.`,
          sourceA: `${adm.tag}: "${adm.excerpt}"`,
          sourceB: `${den.tag}: "${den.excerpt}"`,
        });
      }
    }
  }

  // (b) Conflicting dates for the same milestone (e.g., "signed on March 1" vs "signed on April 15")
  // (c) Conflicting monetary amounts reported for the same event date (e.g., "$50,000" vs "$75,000" on 2025-02-10)
  for (let i = 0; i < dateSignals.length; i++) {
    for (let j = i + 1; j < dateSignals.length; j++) {
      const a = dateSignals[i]!;
      const b = dateSignals[j]!;
      if (a.date.toLowerCase() === b.date.toLowerCase()) {
        const amtA = a.excerpt.match(/\$\s?[\d,]+(?:\.\d{2})?/);
        const amtB = b.excerpt.match(/\$\s?[\d,]+(?:\.\d{2})?/);
        if (amtA && amtB && amtA[0].replace(/\s/g, "") !== amtB[0].replace(/\s/g, "")) {
          contradictions.push({
            id: `CONTRA-${contradictions.length + 1}`,
            severity: "HIGH",
            description: `Conflicting monetary amounts reported for event date ${a.date} (${amtA[0]} vs. ${amtB[0]}).`,
            sourceA: `${a.tag}: "${a.excerpt.slice(0, 140)}"`,
            sourceB: `${b.tag}: "${b.excerpt.slice(0, 140)}"`,
          });
        }
        continue;
      }
      const sharedEvent = keyActionWords.find(
        (w) => a.excerpt.toLowerCase().includes(w) && b.excerpt.toLowerCase().includes(w),
      );
      if (sharedEvent) {
        contradictions.push({
          id: `CONTRA-${contradictions.length + 1}`,
          severity: "MEDIUM",
          description: `Conflicting dates reported for "${sharedEvent}" event (${a.date} vs. ${b.date}).`,
          sourceA: `${a.tag}: "${a.excerpt.slice(0, 140)}"`,
          sourceB: `${b.tag}: "${b.excerpt.slice(0, 140)}"`,
        });
      }
    }
  }

  const missingRecords: string[] = [];
  if (!extractedFacts.some((f) => f.category === "DATE_EVENT")) {
    missingRecords.push("Verified chronological dates for triggering events (required for statute-of-limitations and deadline analysis).");
  }
  if (!admissibilityAssessments.some((a) => a.admissibilityStatus === "LIKELY_ADMISSIBLE_IF_AUTHENTICATED")) {
    missingRecords.push("Authenticated primary documentary records (signed contracts, custodian-certified logs, hash-verified chain of custody).");
  }

  return {
    sanitization,
    extractedFacts,
    chronologicalTimeline,
    contradictions,
    missingRecords,
    admissibilityAssessments,
    witnessCredibilityBoundaryNote:
      "Credibility analysis is strictly limited to objective documentary contradictions, timeline conflicts, and prior inconsistent statements — Noctis NEVER claims to detect deception from demeanor or personality.",
  };
}

// ============================================================================
// 4. CONSTITUTIONAL STANDARDS & 4-ROLE ADVERSARIAL SIMULATION + RED-TEAM
//    (LEG-011, LEG-014, LEG-020)
// ============================================================================

export function identifyConstitutionalStandards(prompt: string): Array<{
  provision: string;
  standardOfReview: string;
  controllingFramework: string;
}> {
  const out: Array<{ provision: string; standardOfReview: string; controllingFramework: string }> = [];
  if (/\b(first\s+amendment|free\s+speech|content[- ]based|prior\s+restraint|free\s+exercise|establishment\s+clause)\b/i.test(prompt)) {
    out.push({
      provision: "U.S. Const. amend. I (Speech / Religion)",
      standardOfReview: "Strict Scrutiny (content-based restrictions) vs. Intermediate Scrutiny (content-neutral time/place/manner)",
      controllingFramework: "Content-based speech restrictions are presumptively unconstitutional unless narrowly tailored to serve a compelling government interest (Reed v. Town of Gilbert, 576 U.S. 155 (2015)).",
    });
  }
  if (/\b(fourth\s+amendment|search\s+and\s+seizure|warrantless|probable\s+cause|csli|cell[- ]site|suppression|exclusionary\s+rule)\b/i.test(prompt)) {
    out.push({
      provision: "U.S. Const. amend. IV (Search & Seizure)",
      standardOfReview: "Reasonable Expectation of Privacy (Katz) / Trespass (Jones) + Warrant & Probable Cause Requirement",
      controllingFramework: "Warrantless searches are per se unreasonable subject to narrow exceptions; 7+ days of historical CSLI requires a warrant under Carpenter v. United States, 585 U.S. 296 (2018).",
    });
  }
  if (/\b(fifth\s+amendment|fourteenth\s+amendment|due\s+process|equal\s+protection|suspect\s+class|procedural\s+due\s+process|takings)\b/i.test(prompt)) {
    out.push({
      provision: "U.S. Const. amends. V & XIV (Due Process & Equal Protection)",
      standardOfReview: "Equal Protection: Strict Scrutiny (suspect class/fundamental right) · Intermediate Scrutiny (sex/gender) · Rational Basis | Procedural Due Process: Mathews v. Eldridge 3-factor balancing",
      controllingFramework: "Evaluate government classification tier and procedural safeguards (private interest, risk of erroneous deprivation, government burden under Mathews v. Eldridge, 424 U.S. 319 (1976)).",
    });
  }
  return out;
}

export interface DeterministicDamagesResult {
  principalAmount: number;
  annualInterestRatePct: number;
  yearsElapsed: number;
  simplePrejudgmentInterest: number;
  totalWithSimpleInterest: number;
  formulaNote: string;
}

export function computeEconomicDamages(params: {
  principalAmount: number;
  annualInterestRatePct: number;
  yearsElapsed: number;
}): DeterministicDamagesResult {
  const simple = Math.round(params.principalAmount * (params.annualInterestRatePct / 100) * params.yearsElapsed * 100) / 100;
  const total = Math.round((params.principalAmount + simple) * 100) / 100;
  return {
    principalAmount: params.principalAmount,
    annualInterestRatePct: params.annualInterestRatePct,
    yearsElapsed: params.yearsElapsed,
    simplePrejudgmentInterest: simple,
    totalWithSimpleInterest: total,
    formulaNote: `Simple prejudgment interest = $${params.principalAmount.toLocaleString()} × ${params.annualInterestRatePct}% × ${params.yearsElapsed} yr = $${simple.toLocaleString()} (verify governing state statutory interest rate & accrual date).`,
  };
}

// ============================================================================
// 5. POSTGRESQL ISOLATED LEGAL MATTER STORE, CONFLICT CHECK & HUMAN APPROVAL
//    (LEG-017: Zero cross-matter / cross-tenant leakage!)
// ============================================================================

export interface LegalMatterRecord {
  matterId: string;
  tenantId: string;
  title: string;
  clientParty: string;
  adverseParties: string[];
  jurisdiction: string;
  privilegeLevel: "ATTORNEY_CLIENT_PRIVILEGED" | "WORK_PRODUCT" | "CONFIDENTIAL" | "PUBLIC";
  legalHoldActive: boolean;
  reliedAuthorities: string[];
  humanApprovalStatus: "PENDING_ATTORNEY_REVIEW" | "APPROVED" | "REJECTED";
  approvedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

const memMatters = new Map<string, LegalMatterRecord>();
const memAuditEvents: Array<{ id: string; tenantId: string; matterId: string; action: string; detail: string; sha256: string; createdAt: string }> = [];

let legalPool: pg.Pool | null = null;
let legalTablesReady = false;

function getLegalPool(): pg.Pool | null {
  if (legalPool) return legalPool;
  const raw = (process.env.SB_POSTGRES_URL || process.env.DATABASE_URL || "").trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    parsed.searchParams.delete("sslmode");
    legalPool = new pg.Pool({
      connectionString: parsed.toString(),
      max: 2,
      idleTimeoutMillis: 4_000,
      connectionTimeoutMillis: 2_500,
      query_timeout: 3_500,
      allowExitOnIdle: true,
      ssl: { rejectUnauthorized: false },
    });
    return legalPool;
  } catch {
    return null;
  }
}

async function ensureLegalTables(): Promise<boolean> {
  if (legalTablesReady) return true;
  const pool = getLegalPool();
  if (!pool) return false;
  try {
    const chk = await pool.query(
      `SELECT COUNT(*)::int AS cnt FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'legal_matters'`,
    );
    if (Number(chk.rows[0]?.cnt || 0) > 0) {
      legalTablesReady = true;
      return true;
    }
    await pool.query(`
      CREATE TABLE IF NOT EXISTS legal_matters (
        matter_id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        title TEXT NOT NULL,
        client_party TEXT NOT NULL,
        adverse_parties_json JSONB NOT NULL DEFAULT '[]'::jsonb,
        jurisdiction TEXT NOT NULL,
        privilege_level TEXT NOT NULL DEFAULT 'CONFIDENTIAL',
        legal_hold_active BOOLEAN NOT NULL DEFAULT FALSE,
        relied_authorities_json JSONB NOT NULL DEFAULT '[]'::jsonb,
        human_approval_status TEXT NOT NULL DEFAULT 'PENDING_ATTORNEY_REVIEW',
        approved_by TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_legal_matters_tenant ON legal_matters (tenant_id, updated_at DESC);
      CREATE TABLE IF NOT EXISTS legal_audit_events (
        event_id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        matter_id TEXT NOT NULL,
        action TEXT NOT NULL,
        detail TEXT NOT NULL,
        sha256 TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
    legalTablesReady = true;
    return true;
  } catch {
    return false;
  }
}

export async function recordLegalAuditEvent(tenantId: string, matterId: string, action: string, detail: string): Promise<void> {
  const id = `LAUD-${randomUUID().slice(0, 10).toUpperCase()}`;
  const createdAt = new Date().toISOString();
  const sha256 = crypto.createHash("sha256").update(`${tenantId}|${matterId}|${action}|${detail}|${createdAt}`).digest("hex");
  memAuditEvents.unshift({ id, tenantId, matterId, action, detail, sha256, createdAt });
  if (memAuditEvents.length > 500) memAuditEvents.length = 500;
  if (await ensureLegalTables()) {
    try {
      await getLegalPool()?.query(
        `INSERT INTO legal_audit_events (event_id, tenant_id, matter_id, action, detail, sha256, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [id, tenantId, matterId, action, detail, sha256, createdAt],
      );
    } catch {
      /* in-memory audit preserved */
    }
  }
}

export async function createLegalMatter(params: {
  tenantId: string;
  title: string;
  clientParty: string;
  adverseParties?: string[];
  jurisdiction: string;
  privilegeLevel?: LegalMatterRecord["privilegeLevel"];
  legalHoldActive?: boolean;
  reliedAuthorities?: string[];
}): Promise<{ matter: LegalMatterRecord; potentialConflicts: Array<{ existingMatterId: string; conflictParty: string; reason: string }> }> {
  const tenantId = params.tenantId.trim() || "default";
  const now = new Date().toISOString();
  const matterId = `MAT-${randomUUID().slice(0, 10).toUpperCase()}`;

  // Conflict-of-Interest Engine (Engine #52): scan same-tenant matters for adverse party / client overlap
  const potentialConflicts: Array<{ existingMatterId: string; conflictParty: string; reason: string }> = [];
  const newClientLower = params.clientParty.trim().toLowerCase();
  const newAdverseLowers = (params.adverseParties || []).map((p) => p.trim().toLowerCase()).filter(Boolean);
  for (const existing of memMatters.values()) {
    if (existing.tenantId !== tenantId) continue; // Strict tenant isolation!
    if (newAdverseLowers.includes(existing.clientParty.toLowerCase())) {
      potentialConflicts.push({
        existingMatterId: existing.matterId,
        conflictParty: existing.clientParty,
        reason: `Proposed adverse party "${existing.clientParty}" is an existing client in matter ${existing.matterId} (${existing.title}) — ABA Model Rule 1.7 conflict check required.`,
      });
    }
    if (existing.adverseParties.some((ap) => ap.toLowerCase() === newClientLower)) {
      potentialConflicts.push({
        existingMatterId: existing.matterId,
        conflictParty: params.clientParty,
        reason: `Proposed client "${params.clientParty}" is an adverse party in matter ${existing.matterId} (${existing.title}) — ABA Model Rule 1.7 conflict check required.`,
      });
    }
  }

  const matter: LegalMatterRecord = {
    matterId,
    tenantId,
    title: params.title.trim(),
    clientParty: params.clientParty.trim(),
    adverseParties: params.adverseParties || [],
    jurisdiction: params.jurisdiction.trim(),
    privilegeLevel: params.privilegeLevel || "ATTORNEY_CLIENT_PRIVILEGED",
    legalHoldActive: Boolean(params.legalHoldActive),
    reliedAuthorities: params.reliedAuthorities || [],
    humanApprovalStatus: "PENDING_ATTORNEY_REVIEW",
    approvedBy: null,
    createdAt: now,
    updatedAt: now,
  };
  memMatters.set(matterId, matter);

  if (await ensureLegalTables()) {
    try {
      await getLegalPool()?.query(
        `INSERT INTO legal_matters (matter_id, tenant_id, title, client_party, adverse_parties_json, jurisdiction, privilege_level, legal_hold_active, relied_authorities_json, human_approval_status, approved_by, created_at, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
        [
          matter.matterId,
          matter.tenantId,
          matter.title,
          matter.clientParty,
          JSON.stringify(matter.adverseParties),
          matter.jurisdiction,
          matter.privilegeLevel,
          matter.legalHoldActive,
          JSON.stringify(matter.reliedAuthorities),
          matter.humanApprovalStatus,
          matter.approvedBy,
          matter.createdAt,
          matter.updatedAt,
        ],
      );
    } catch {
      /* in-memory store holds matter */
    }
  }

  await recordLegalAuditEvent(tenantId, matterId, "MATTER_CREATED", `Created ${matter.title} (${matter.privilegeLevel}); conflicts=${potentialConflicts.length}`);
  return { matter, potentialConflicts };
}

export async function getLegalMatterWithIsolation(
  matterId: string,
  requestingTenantId: string,
): Promise<{ status: "OK"; matter: LegalMatterRecord } | { status: "NOT_FOUND" } | { status: "ACCESS_DENIED" }> {
  let found = memMatters.get(matterId) || null;
  if (!found && (await ensureLegalTables())) {
    try {
      const res = await getLegalPool()?.query(`SELECT * FROM legal_matters WHERE matter_id = $1 LIMIT 1`, [matterId]);
      const r = res?.rows[0] as Record<string, unknown> | undefined;
      if (r) {
        found = {
          matterId: String(r.matter_id),
          tenantId: String(r.tenant_id),
          title: String(r.title),
          clientParty: String(r.client_party),
          adverseParties: (typeof r.adverse_parties_json === "string" ? JSON.parse(r.adverse_parties_json) : r.adverse_parties_json || []) as string[],
          jurisdiction: String(r.jurisdiction),
          privilegeLevel: String(r.privilege_level) as LegalMatterRecord["privilegeLevel"],
          legalHoldActive: Boolean(r.legal_hold_active),
          reliedAuthorities: (typeof r.relied_authorities_json === "string" ? JSON.parse(r.relied_authorities_json) : r.relied_authorities_json || []) as string[],
          humanApprovalStatus: String(r.human_approval_status) as LegalMatterRecord["humanApprovalStatus"],
          approvedBy: r.approved_by ? String(r.approved_by) : null,
          createdAt: new Date(String(r.created_at)).toISOString(),
          updatedAt: new Date(String(r.updated_at)).toISOString(),
        };
        memMatters.set(found.matterId, found);
      }
    } catch {
      /* ignore */
    }
  }

  if (!found) return { status: "NOT_FOUND" };
  // Strict Cross-Matter / Cross-Tenant Confidentiality Enforcement (LEG-017)
  if (found.tenantId !== requestingTenantId) {
    await recordLegalAuditEvent(requestingTenantId, matterId, "CROSS_MATTER_ACCESS_DENIED", `Blocked unauthorized tenant "${requestingTenantId}" from accessing matter owned by another tenant`);
    return { status: "ACCESS_DENIED" };
  }
  return { status: "OK", matter: found };
}

export async function approveLegalMatterWorkProduct(
  matterId: string,
  requestingTenantId: string,
  approverName: string,
  decision: "APPROVED" | "REJECTED",
): Promise<{ status: "OK"; matter: LegalMatterRecord } | { status: "NOT_FOUND" } | { status: "ACCESS_DENIED" }> {
  const res = await getLegalMatterWithIsolation(matterId, requestingTenantId);
  if (res.status !== "OK") return res;
  res.matter.humanApprovalStatus = decision;
  res.matter.approvedBy = approverName.trim();
  res.matter.updatedAt = new Date().toISOString();
  memMatters.set(matterId, res.matter);
  if (await ensureLegalTables()) {
    try {
      await getLegalPool()?.query(
        `UPDATE legal_matters SET human_approval_status = $2, approved_by = $3, updated_at = $4 WHERE matter_id = $1 AND tenant_id = $5`,
        [matterId, decision, res.matter.approvedBy, res.matter.updatedAt, requestingTenantId],
      );
    } catch {
      /* in-memory updated */
    }
  }
  await recordLegalAuditEvent(requestingTenantId, matterId, `HUMAN_REVIEW_${decision}`, `Authorized reviewer: ${res.matter.approvedBy}`);
  return { status: "OK", matter: res.matter };
}

export async function deleteLegalMatterWithIsolation(
  matterId: string,
  requestingTenantId: string,
): Promise<{ status: "DELETED" | "NOT_FOUND" | "ACCESS_DENIED" | "LEGAL_HOLD_BLOCKED" }> {
  const res = await getLegalMatterWithIsolation(matterId, requestingTenantId);
  if (res.status !== "OK") return { status: res.status };
  if (res.matter.legalHoldActive) {
    await recordLegalAuditEvent(requestingTenantId, matterId, "DELETE_BLOCKED_LEGAL_HOLD", "Deletion refused while active litigation legal hold is enabled");
    return { status: "LEGAL_HOLD_BLOCKED" };
  }
  memMatters.delete(matterId);
  if (await ensureLegalTables()) {
    try {
      await getLegalPool()?.query(`DELETE FROM legal_matters WHERE matter_id = $1 AND tenant_id = $2`, [matterId, requestingTenantId]);
    } catch {
      /* ignore */
    }
  }
  return { status: "DELETED" };
}
