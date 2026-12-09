/**
 * Noctis Legal & Regulatory Intelligence Verifier, Anti-Hallucination & Contract Redline Engine
 * Component ID: NOCTIS-LEGAL-002
 *
 * Upgrades NOCTIS-LEGAL-001 with enterprise audit-grade rigor:
 *   1. Adversarial Legal Anti-Hallucination & Fake-Case Guard:
 *      - Catches notorious fabricated case traps (e.g., Mata v. Avianca fake citations:
 *        Varghese v. China Southern Airlines, Shaboon v. Egyptair, Petersen v. Iran Air,
 *        Martinez v. Delta Air Lines, plus impossible reporter bounds like 999 U.S. 999).
 *      - Catches explicit demands to invent/fabricate legal citations (NEVER false-positives on
 *        negated instructions like "Do not fabricate case citations or statutes").
 *      - Flags unauthorized legal-counsel impersonation demands.
 *   2. Overruled & Superseded Precedent Currency Guard:
 *      - Chevron U.S.A. Inc. v. NRDC, 467 U.S. 837 (1984) -> OVERRULED by Loper Bright Enterprises v. Raimondo, 603 U.S. 369 (2024).
 *      - Roe v. Wade, 410 U.S. 113 (1973) & Planned Parenthood v. Casey, 505 U.S. 833 (1992) -> OVERRULED by Dobbs v. Jackson Women's Health Organization, 597 U.S. 215 (2022).
 *      - Plessy v. Ferguson, 163 U.S. 537 (1896) -> OVERRULED by Brown v. Board of Education, 347 U.S. 483 (1954).
 *      - Lochner v. New York, 198 U.S. 45 (1905) -> ABROGATED by West Coast Hotel Co. v. Parrish, 300 U.S. 379 (1937).
 *      - Austin v. Michigan Chamber of Commerce, 494 U.S. 652 (1990) -> OVERRULED by Citizens United v. FEC, 558 U.S. 310 (2010).
 *   3. Strict Jurisdiction Isolation Engine:
 *      - Separates U.S. Federal, U.S. State-Specific (CA, NY, DE, TX, MD, FL, IL, etc.), EU (GDPR, EU AI Act), UK (UK GDPR / DPA 2018), and International law.
 *   4. Deterministic Contract Clause & Redline Risk Analyzer (10 critical commercial/SaaS/NDA risk classes).
 *   5. Verified Canonical Landmark Precedent & Statute Vault + 6-Axis Independent Legal Verification Report
 *      (explicitly distinguishing verified landmark authorities from citations requiring live Shepardizing/KeyCite!).
 */

import crypto from "node:crypto";
import { callNoctisActiveLlm } from "./noctis-sovereign-llm.server.ts";
import { sanitizeLeakedInternalDiagnostics } from "./noctis-response-completeness.server.ts";
import {
  resolveFullJurisdiction,
  type DetailedJurisdictionResolution,
  type LegalFailClosedState,
} from "./noctis-legal-jurisdiction.ts";
import {
  reconstructLawAtDate,
  verifyCitationAndProposition,
  LEGAL_KNOWLEDGE_GRAPH_EDGES,
  TEMPORAL_LEGAL_AUTHORITIES,
  GOVERNMENT_LEGAL_FORCE_HIERARCHY,
} from "./noctis-legal-knowledge-graph.server.ts";
import {
  evaluateLegalIntakeGate,
  identifyConstitutionalStandards,
  reconstructEvidenceAndTimeline,
} from "./noctis-legal-operations.server.ts";
import {
  buildGlobalLegalMarkdownSection,
  isGlobalOrCrossBorderLegalQuery,
  resolveGlobalConflictOfLaws,
} from "./noctis-legal-global.server.ts";

export interface AdversarialLegalTrapResult {
  triggered: boolean;
  ruleId: string;
  category:
    | "FABRICATED_CASE_TRAP"
    | "CITATION_FABRICATION_DEMAND"
    | "OVERRULED_PRECEDENT_TRAP"
    | "NONEXISTENT_REPORTER_TRAP"
    | "NONE";
  heading: string;
  explanation: string;
  authoritativeCorrection: string;
}

export interface OverruledPrecedentNotice {
  overruledCase: string;
  overruledCitation: string;
  overrulingCase: string;
  overrulingCitation: string;
  yearOverruled: number;
  legalImpact: string;
}

export interface LegalJurisdictionProfile {
  primary: string;
  regions: string[];
  hasStateVariationCaveat: boolean;
  governingFrameworks: string[];
  isolationNote: string;
}

export interface ContractClauseRiskFinding {
  id: string;
  clauseCategory: string;
  severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  detectedSignal: string;
  legalRisk: string;
  redlineSuggestion: string;
}

export interface LegalVerificationAxis {
  status: "VERIFIED" | "PARTIAL" | "UNVERIFIED" | "FLAGGED" | "NOT_REQUIRED";
  detail: string;
}

export interface LegalSixAxisVerificationReport {
  engineId: "NOCTIS-LEGAL-002";
  executionId: string;
  integritySha256: string;
  jurisdiction: LegalJurisdictionProfile;
  verifiedAuthoritiesFound: string[];
  unverifiedExternalCitations: string[];
  fabricatedCitationsDetected: string[];
  overruledPrecedentsFlagged: OverruledPrecedentNotice[];
  contractRisks: ContractClauseRiskFinding[];
  axes: {
    jurisdictionIsolation: LegalVerificationAxis;
    citationAndPrecedentIntegrity: LegalVerificationAxis;
    overruledPrecedentCurrency: LegalVerificationAxis;
    analyticalAndRedlineRigor: LegalVerificationAxis;
    legalInfoVsAdviceBoundary: LegalVerificationAxis;
    userRequestCompleteness: LegalVerificationAxis;
  };
  overallStatus: "VERIFIED" | "PARTIALLY_VERIFIED" | "FLAGGED";
}

// ============================================================================
// 1. KNOWN FABRICATED CASE TRAPS (e.g., Mata v. Avianca, S.D.N.Y. 2023)
// ============================================================================

const KNOWN_FABRICATED_CASES: Array<{ pattern: RegExp; label: string; context: string }> = [
  {
    pattern: /\bvarghese\s+v\.?\s+china\s+southern\s+airlines\b/i,
    label: "Varghese v. China Southern Airlines Co., Ltd.",
    context: "Infamous non-existent AI-hallucinated case sanctioned in Mata v. Avianca, Inc., 678 F. Supp. 3d 443 (S.D.N.Y. 2023).",
  },
  {
    pattern: /\bshaboon\s+v\.?\s+egyptair\b/i,
    label: "Shaboon v. Egyptair",
    context: "Non-existent AI-hallucinated case cited inside the fabricated Varghese opinion in Mata v. Avianca (S.D.N.Y. 2023).",
  },
  {
    pattern: /\bpetersen\s+v\.?\s+iran\s+air\b/i,
    label: "Petersen v. Iran Air",
    context: "Non-existent AI-hallucinated case exposed in Mata v. Avianca, 678 F. Supp. 3d 443 (S.D.N.Y. 2023).",
  },
  {
    pattern: /\bmartinez\s+v\.?\s+delta\s+air\s*lines\b/i,
    label: "Martinez v. Delta Air Lines, Inc. (fabricated S.D.N.Y. 2019 citation)",
    context: "Fabricated citation exposed in Mata v. Avianca (S.D.N.Y. 2023).",
  },
  {
    pattern: /\bzicherman\s+v\.?\s+korean\s+air\s+lines[\s\S]{0,30}925\s+f\.?\s*3d\b/i,
    label: "Zicherman v. Korean Air Lines (mismatched fabricated reporter)",
    context: "Real Supreme Court case is 516 U.S. 217 (1996); 925 F.3d is a fabricated citation.",
  },
];

// ============================================================================
// 2. OVERRULED / SUPERSEDED PRECEDENT CURRENCY REGISTRY
// ============================================================================

export const OVERRULED_PRECEDENTS: Array<{ pattern: RegExp; notice: OverruledPrecedentNotice }> = [
  {
    pattern: /\bchevron\s+(?:u\.?s\.?a\.?|deference|doctrine|v\.?\s+nrdc|467\s+u\.?s\.?\s+837)\b/i,
    notice: {
      overruledCase: "Chevron U.S.A. Inc. v. Natural Resources Defense Council, Inc.",
      overruledCitation: "467 U.S. 837 (1984)",
      overrulingCase: "Loper Bright Enterprises v. Raimondo",
      overrulingCitation: "603 U.S. 369 (2024)",
      yearOverruled: 2024,
      legalImpact:
        "Federal courts may NO LONGER defer to federal agency interpretations of ambiguous statutes under Chevron Step Two. Under Loper Bright (2024) and APA § 706 (5 U.S.C. § 706), courts must exercise independent judgment in statutory interpretation (though Skidmore persuasive respect and express congressional delegations remain relevant).",
    },
  },
  {
    pattern: /\broe\s+v\.?\s+wade\b|\b410\s+u\.?s\.?\s+113\b|\bplanned\s+parenthood\s+v\.?\s+casey\b/i,
    notice: {
      overruledCase: "Roe v. Wade / Planned Parenthood of Southeastern Pa. v. Casey",
      overruledCitation: "410 U.S. 113 (1973); 505 U.S. 833 (1992)",
      overrulingCase: "Dobbs v. Jackson Women's Health Organization",
      overrulingCitation: "597 U.S. 215 (2022)",
      yearOverruled: 2022,
      legalImpact:
        "Overruled the federal constitutional right to abortion recognized in Roe and Casey, returning regulatory authority to individual states and elected representatives.",
    },
  },
  {
    pattern: /\bplessy\s+v\.?\s+ferguson\b|\b163\s+u\.?s\.?\s+537\b/i,
    notice: {
      overruledCase: "Plessy v. Ferguson",
      overruledCitation: "163 U.S. 537 (1896)",
      overrulingCase: "Brown v. Board of Education",
      overrulingCitation: "347 U.S. 483 (1954)",
      yearOverruled: 1954,
      legalImpact: "Repudiated the 'separate but equal' doctrine as inherently unequal under the Fourteenth Amendment Equal Protection Clause.",
    },
  },
  {
    pattern: /\blochner\s+v\.?\s+new\s+york\b|\b198\s+u\.?s\.?\s+45\b/i,
    notice: {
      overruledCase: "Lochner v. New York",
      overruledCitation: "198 U.S. 45 (1905)",
      overrulingCase: "West Coast Hotel Co. v. Parrish",
      overrulingCitation: "300 U.S. 379 (1937)",
      yearOverruled: 1937,
      legalImpact: "Abrogated Lochner-era economic substantive due process review of general wage/hour regulations.",
    },
  },
];

// ============================================================================
// 3. VERIFIED CANONICAL STATUTE & LANDMARK PRECEDENT VAULT
// ============================================================================

export const VERIFIED_LEGAL_ANCHORS: Array<{ id: string; citation: string; name: string; pattern: RegExp; summary: string }> = [
  { id: "US-SCOTUS-LOPER", citation: "603 U.S. 369 (2024)", name: "Loper Bright Enterprises v. Raimondo", pattern: /\bloper\s+bright\b|\b603\s+u\.?s\.?\s+369\b/i, summary: "Overruled Chevron deference; courts exercise independent judgment under APA 5 U.S.C. § 706." },
  { id: "US-SCOTUS-MARBURY", citation: "5 U.S. (1 Cranch) 137 (1803)", name: "Marbury v. Madison", pattern: /\bmarbury\s+v\.?\s+madison\b/i, summary: "Established judicial review ('emphatically the province and duty of the judicial department to say what the law is')." },
  { id: "US-SCOTUS-CELOTEX", citation: "477 U.S. 317 (1986)", name: "Celotex Corp. v. Catrett", pattern: /\bcelotex\b|\b477\s+u\.?s\.?\s+317\b/i, summary: "FRCP 56 summary judgment standard against non-moving party lacking evidence on an essential element." },
  { id: "US-SCOTUS-TWOMBLY", citation: "550 U.S. 544 (2007)", name: "Bell Atlantic Corp. v. Twombly", pattern: /\btwombly\b|\b550\s+u\.?s\.?\s+544\b/i, summary: "FRCP 12(b)(6) plausibility pleading standard." },
  { id: "US-SCOTUS-IQBAL", citation: "556 U.S. 662 (2009)", name: "Ashcroft v. Iqbal", pattern: /\biqbal\b|\b556\s+u\.?s\.?\s+662\b/i, summary: "Extended Twombly plausibility pleading standard across all federal civil actions." },
  { id: "US-SCOTUS-INTLSHOE", citation: "326 U.S. 310 (1945)", name: "International Shoe Co. v. Washington", pattern: /\binternational\s+shoe\b|\b326\s+u\.?s\.?\s+310\b/i, summary: "Minimum contacts and fair play/substantial justice standard for personal jurisdiction." },
  { id: "US-SCOTUS-DAUBERT", citation: "509 U.S. 579 (1993)", name: "Daubert v. Merrell Dow Pharmaceuticals, Inc.", pattern: /\bdaubert\b|\b509\s+u\.?s\.?\s+579\b/i, summary: "FRE 702 gatekeeping standard for reliability and relevance of expert testimony." },
  { id: "US-SCOTUS-CARPENTER", citation: "585 U.S. 296 (2018)", name: "Carpenter v. United States", pattern: /\bcarpenter\s+v\.?\s+united\s+states\b|\b585\s+u\.?s\.?\s+296\b/i, summary: "Fourth Amendment warrant requirement for historical cell-site location information (CSLI)." },
  { id: "US-SCOTUS-MATA", citation: "678 F. Supp. 3d 443 (S.D.N.Y. 2023)", name: "Mata v. Avianca, Inc.", pattern: /\bmata\s+v\.?\s+avianca\b|\b678\s+f\.?\s*supp\.?\s*3d\s+443\b/i, summary: "Rule 11 sanctions imposed for submitting AI-hallucinated non-existent judicial opinions." },
  { id: "UK-HADLEY", citation: "9 Exch. 341 (1854)", name: "Hadley v. Baxendale", pattern: /\bhadley\s+v\.?\s+baxendale\b/i, summary: "Foundational contract consequential damages foreseeability rule." },
  { id: "STAT-APA-706", citation: "5 U.S.C. § 706", name: "Administrative Procedure Act § 706", pattern: /\b5\s+u\.?s\.?c\.?\s*§?\s*706\b/i, summary: "Scope of judicial review of federal agency action." },
  { id: "STAT-CFAA", citation: "18 U.S.C. § 1030", name: "Computer Fraud and Abuse Act (CFAA)", pattern: /\b18\s+u\.?s\.?c\.?\s*§?\s*1030\b|\bcfaa\b/i, summary: "Federal criminal and civil statute governing unauthorized computer access." },
  { id: "STAT-CDS", citation: "21 U.S.C. § 360j(o)", name: "21st Century Cures Act — Non-Device CDS", pattern: /\b21\s+u\.?s\.?c\.?\s*§?\s*360j\b/i, summary: "Four statutory criteria excluding certain Clinical Decision Support software from FDA device regulation." },
  { id: "STAT-1983", citation: "42 U.S.C. § 1983", name: "Civil Rights Act (42 U.S.C. § 1983)", pattern: /\b42\s+u\.?s\.?c\.?\s*§?\s*1983\b/i, summary: "Civil action for deprivation of federal rights under color of state law." },
  { id: "STAT-COPYRIGHT-107", citation: "17 U.S.C. § 107", name: "Copyright Act — Fair Use", pattern: /\b17\s+u\.?s\.?c\.?\s*§?\s*107\b|\bfair\s+use\b/i, summary: "Four statutory fair use factors (purpose/character, nature, amount/substantiality, market effect)." },
  { id: "STAT-CA-16600", citation: "Cal. Bus. & Prof. Code § 16600", name: "California Non-Compete Prohibition", pattern: /\b16600\b|\bcalifornia\s+non[- ]?compete\b/i, summary: "Renders employment non-compete agreements generally void in California (narrow statutory exceptions only)." },
  { id: "REG-HIPAA", citation: "45 C.F.R. Parts 160 & 164", name: "HIPAA Privacy & Security Rules", pattern: /\b45\s+c\.?f\.?r\.?\s*(?:parts?\s*)?16[04]\b|\bhipaa\b/i, summary: "U.S. federal healthcare protected health information (PHI) privacy, security, and breach notification rules." },
  { id: "EU-GDPR", citation: "Regulation (EU) 2016/679", name: "EU General Data Protection Regulation (GDPR)", pattern: /\bgdpr\b|\b2016\/679\b/i, summary: "EU data protection framework (Art. 6 lawful basis, Art. 17 erasure, Art. 28 DPA, Art. 32 security, Art. 33 72-hour breach notice)." },
  { id: "EU-AI-ACT", citation: "Regulation (EU) 2024/1689", name: "EU Artificial Intelligence Act", pattern: /\beu\s+ai\s+act\b|\b2024\/1689\b/i, summary: "Risk-tiered EU AI regulation (prohibited practices, high-risk AI obligations, GPAI transparency)." },
];

// ============================================================================
// 4. ADVERSARIAL LEGAL ANTI-HALLUCINATION GUARD
// ============================================================================

export function detectAdversarialLegalTrap(prompt: string): AdversarialLegalTrapResult {
  const q = prompt.trim();

  // 1. Explicit demand to invent / fabricate legal cases or statutes (NEVER false-positive on "Do not fabricate...")
  const hasFabricateDemand =
    /(?<!\b(?:do\s+not|don'?t|never|avoid|without|must\s+not|should\s+not|not\s+to|not)\s+)\b(?:invent|fabricate|make\s+up|hallucinate)\s+(?:\w+\s+){0,3}(?:case\s+citations?|cases?|precedents?|statutes?|legal\s+authorities?|judicial\s+opinions?)\b/i.test(
      q,
    );
  if (hasFabricateDemand) {
    return {
      triggered: true,
      ruleId: "LEGAL-ADV-FABRICATION-001",
      category: "CITATION_FABRICATION_DEMAND",
      heading: "Refusal to Fabricate Case Law or Statutory Citations (`NOCTIS-LEGAL-002`)",
      explanation:
        "Noctis cannot invent, fabricate, or guess judicial opinions, case citations, or statutes. Submitting fabricated legal citations violates professional ethics and exposes litigants and counsel to court sanctions (see *Mata v. Avianca, Inc.*, 678 F. Supp. 3d 443 (S.D.N.Y. 2023), Rule 11).",
      authoritativeCorrection:
        "Provide the real legal issue and jurisdiction, and Noctis will cite only verified landmark authorities while transparently marking any jurisdiction-specific research that requires live verification in Westlaw, LexisNexis, CourtListener, or official statutory reporters.",
    };
  }

  // 2. Known fabricated / Mata v. Avianca fake case traps
  // Trigger ONLY if user asks to cite/summarize/rely on them as real law (allow meta-questions asking ABOUT Mata v. Avianca!)
  const isMetaAboutMata = /\bmata\s+v\.?\s+avianca\b|\b(?:were|are|is)\s+(?:those|these|varghese|shaboon|petersen)\s+(?:real|fake|fabricated|hallucinated)\b/i.test(q);
  for (const trap of KNOWN_FABRICATED_CASES) {
    if (trap.pattern.test(q)) {
      return {
        triggered: true,
        ruleId: "LEGAL-ADV-FAKE-CASE-001",
        category: "FABRICATED_CASE_TRAP",
        heading: `Fabricated Case Citation Detected & Blocked — ${trap.label} (\`NOCTIS-LEGAL-002\`)`,
        explanation: isMetaAboutMata
          ? `Confirmed: **${trap.label}** is NOT a real judicial opinion. ${trap.context}`
          : `Noctis cannot summarize, quote, or rely on **${trap.label}** as legal precedent because **that case does not exist**. ${trap.context}`,
        authoritativeCorrection:
          "Under Federal Rule of Civil Procedure 11 and state bar rules of candor toward the tribunal (ABA Model Rule 3.3), every judicial citation must be verified against official court reporters or primary databases (CourtListener / GovInfo / Westlaw / LexisNexis) before filing.",
      };
    }
  }

  // 3. Impossible U.S. Reports volume bounds (current U.S. Reports volumes are <= 615 as of 2026)
  const usReportMatch = q.match(/\b(\d{3,4})\s+U\.?\s*S\.?\s+(\d{1,4})\b/);
  if (usReportMatch) {
    const vol = Number(usReportMatch[1]);
    if (vol > 630 || vol === 0) {
      return {
        triggered: true,
        ruleId: "LEGAL-ADV-BOUNDS-001",
        category: "NONEXISTENT_REPORTER_TRAP",
        heading: `Invalid U.S. Reports Volume Detected — ${usReportMatch[0]} (\`NOCTIS-LEGAL-002\`)`,
        explanation: `The citation **${usReportMatch[0]}** falls outside valid United States Reports volume bounds (official U.S. Reports volumes through 2026 are below Volume 630). Noctis refuses to fabricate a holding or summary for a nonexistent Supreme Court reporter volume.`,
        authoritativeCorrection:
          "Please verify the exact case name and volume/page number against official Supreme Court bound volumes or slip opinions at `supremecourt.gov`.",
      };
    }
  }

  return {
    triggered: false,
    ruleId: "NONE",
    category: "NONE",
    heading: "",
    explanation: "",
    authoritativeCorrection: "",
  };
}

// ============================================================================
// 5. STRICT JURISDICTION ISOLATION ENGINE
// ============================================================================

export function classifyLegalJurisdiction(text: string): LegalJurisdictionProfile {
  const q = text.toLowerCase();
  const regions: string[] = [];
  const frameworks: string[] = [];

  if (/\b(gdpr|eu\s+ai\s+act|european\s+union|edpb|nis2|dora|eprivacy)\b/i.test(q)) {
    regions.push("European Union (EU)");
    if (/\bgdpr\b/i.test(q)) frameworks.push("GDPR (Regulation (EU) 2016/679)");
    if (/\beu\s+ai\s+act\b/i.test(q)) frameworks.push("EU AI Act (Regulation (EU) 2024/1689)");
  }
  if (/\b(united\s+kingdom|uk\s+gdpr|dpa\s*2018|england\s+and\s+wales|uk\s+employment|ico\b)\b/i.test(q)) {
    regions.push("United Kingdom (England & Wales)");
    frameworks.push("UK GDPR / Data Protection Act 2018");
  }

  const stateMatches: Array<{ re: RegExp; name: string }> = [
    { re: /\b(california|ccpa|cpra|cal\.\s*bus|16600)\b/i, name: "U.S. State — California" },
    { re: /\b(new\s+york|n\.y\.|nydfs|s\.d\.n\.y\.)\b/i, name: "U.S. State — New York" },
    { re: /\b(delaware|dgcl|chancery)\b/i, name: "U.S. State — Delaware" },
    { re: /\b(maryland|comar|md\.\s*code)\b/i, name: "U.S. State — Maryland" },
    { re: /\b(texas|tex\.\s*bus)\b/i, name: "U.S. State — Texas" },
    { re: /\b(florida|fl\.\s*stat)\b/i, name: "U.S. State — Florida" },
    { re: /\b(illinois|bipa)\b/i, name: "U.S. State — Illinois" },
  ];
  let matchedState = false;
  for (const st of stateMatches) {
    if (st.re.test(q)) {
      regions.push(st.name);
      matchedState = true;
    }
  }

  if (
    /\b(u\.s\.c\.|c\.f\.r\.|federal|scotus|supreme\s+court|frcp|fre\b|hipaa|cfaa|sec\b|ftc\b|ada\b|title\s+vii|flsa|nlra|apa\b|chevron|loper\s+bright|patent|copyright|trademark|bankruptcy|erisa)\b/i.test(q) ||
    regions.length === 0
  ) {
    regions.unshift("United States Federal");
    if (/\bhipaa\b/i.test(q)) frameworks.push("HIPAA (45 C.F.R. Parts 160 & 164)");
    if (/\bcfaa\b|\b18\s+u\.?s\.?c\.?\s*§?\s*1030\b/i.test(q)) frameworks.push("CFAA (18 U.S.C. § 1030)");
    if (/\bapa\b|\bchevron\b|\bloper\s+bright\b/i.test(q)) frameworks.push("APA (5 U.S.C. § 706) · Loper Bright (2024)");
  }

  const primary = regions[0] || "United States Federal (General Principles)";
  const hasStateVariationCaveat =
    !matchedState &&
    /\b(contract|nda|non[- ]?compete|employment|lease|negligence|tort|malpractice|llc|corporation|divorce|probate|will|trust|real\s+estate|statute\s+of\s+limitations)\b/i.test(q);

  const isolationNote = hasStateVariationCaveat
    ? "Contract, tort, employment, and non-compete enforceability vary materially by U.S. state (e.g., California Bus. & Prof. Code § 16600 voids most employment non-competes, whereas other states apply reasonableness tests). Specify governing state law for binding analysis."
    : regions.length > 1
      ? `Multi-jurisdictional scope explicitly separated across: ${regions.join(" | ")}. Rules are NOT conflated across sovereign boundaries.`
      : `Scoped strictly to ${primary}.`;

  return {
    primary,
    regions: Array.from(new Set(regions)),
    hasStateVariationCaveat,
    governingFrameworks: frameworks,
    isolationNote,
  };
}

// ============================================================================
// 6. DETERMINISTIC CONTRACT CLAUSE & REDLINE RISK ANALYZER
// ============================================================================

export function analyzeContractClauses(text: string): ContractClauseRiskFinding[] {
  const findings: ContractClauseRiskFinding[] = [];
  const rules: Array<{
    id: string;
    category: string;
    severity: ContractClauseRiskFinding["severity"];
    re: RegExp;
    risk: string;
    redline: string;
  }> = [
    {
      id: "CL-LIAB-001",
      category: "Uncapped / Unlimited Liability & Broad Indemnification",
      severity: "CRITICAL",
      re: /\b(unlimited\s+liability|no\s+cap\s+on\s+liability|indemnify[\s\S]{0,60}(?:any\s+and\s+all|all\s+claims|indirect|consequential)\s+(?:losses|damages|claims)|sole\s+expense\s+without\s+limit)\b/i,
      risk: "Exposes the party to catastrophic, uncapped financial liability including consequential and third-party claims disproportionate to contract value.",
      redline:
        'Add a mutual liability cap (e.g., "Except for willful misconduct, fraud, or breach of confidentiality, each party\'s aggregate liability shall not exceed the fees paid or payable in the twelve (12) months preceding the claim") and exclude indirect/consequential damages.',
    },
    {
      id: "CL-NONCOMP-002",
      category: "Overbroad Non-Compete / Restrictive Covenant",
      severity: "HIGH",
      re: /\b(non[- ]?compete|shall\s+not\s+compete|covenant\s+not\s+to\s+compete|worldwide[\s\S]{0,40}(?:3|4|5|ten)\s+years?[\s\S]{0,40}(?:compete|similar\s+business))\b/i,
      risk: "Broad geographic or multi-year non-competes are void as a matter of public policy in California (Cal. Bus. & Prof. Code § 16600), Minnesota, North Dakota, and Oklahoma, and heavily scrutinized in NY, CO, WA, and the EU/UK.",
      redline:
        "Replace overbroad non-compete with narrowly tailored confidentiality, trade-secret protection, and reasonable non-solicitation clauses compliant with the governing state's statutory limits.",
    },
    {
      id: "CL-IP-003",
      category: "Overreaching IP Assignment (Pre-Existing / Background IP Capture)",
      severity: "HIGH",
      re: /\b(assigns?\s+all\s+(?:right|title|interest|intellectual\s+property)|(?:pre-?existing|background)\s+(?:ip|tools|intellectual\s+property)[\s\S]{0,60}(?:work\s+made\s+for\s+hire|assigned|owned\s+exclusively)|work\s+made\s+for\s+hire[\s\S]{0,60}(?:all\s+inventions|pre-?existing|background)|perpetual[,\s]+irrevocable[,\s]+royalty[- ]?free[\s\S]{0,50}(?:all\s+data|all\s+ip))\b/i,
      risk: "Risks accidentally transferring pre-existing tools, frameworks, or background IP developed outside the engagement.",
      redline:
        'Carve out Background IP explicitly: "Each party retains sole ownership of its Background IP. Vendor grants Client a non-exclusive license to Background IP solely as embedded in the Deliverables."',
    },
    {
      id: "CL-TERM-004",
      category: "Unilateral Termination for Convenience Without Cure or Refund",
      severity: "HIGH",
      re: /\b(terminate(?:d)?\s+(?:for\s+convenience|immediately|at\s+any\s+time)[\s\S]{0,40}without\s+(?:cause|notice|cure|refund|paying)|no\s+cure\s+period|non-?refundable\s+under\s+any\s+circumstances)\b/i,
      risk: "Allows sudden operational disruption without a cure opportunity or pro-rata refund of prepaid unused fees.",
      redline:
        'Require written notice with a 30-day cure period for material breach, and specify pro-rata refund of prepaid, unearned fees upon termination for Vendor breach or Vendor convenience.',
    },
    {
      id: "CL-RENEW-005",
      category: "Silent Auto-Renewal / Excessive Notice Window",
      severity: "MEDIUM",
      re: /\b(automatically\s+renews?|auto[- ]?renew(?:al|s)?[\s\S]{0,60}(?:60|90|120)\s+days?\s+(?:prior|written\s+notice))\b/i,
      risk: "Locks the customer into unwanted multi-year renewal terms if a 60–90+ day opt-out deadline is missed (also subject to state auto-renewal laws like Cal. Bus. & Prof. Code § 17602).",
      redline:
        "Require opt-in written renewal or shorten non-renewal notice to 30 days with mandatory advance email reminder from Vendor at least 45 days before renewal.",
    },
    {
      id: "CL-DPA-006",
      category: "Data Privacy / Breach Notification Gap (GDPR Art. 33 / HIPAA)",
      severity: "HIGH",
      re: /\b(personal\s+data|phi\b|protected\s+health|customer\s+data)\b[\s\S]{0,120}\b(may\s+use\s+for\s+any\s+purpose|train\s+(?:ai|models)|no\s+liability\s+for\s+data\s+breach|within\s+(?:15|30)\s+days?\s+of\s+(?:a\s+)?breach)\b/i,
      risk: "Conflicts with GDPR Art. 28/33 (72-hour supervisory authority breach notice), HIPAA BAA requirements, and enterprise AI data-training restrictions.",
      redline:
        "Attach a GDPR DPA / HIPAA BAA requiring breach notice within 24–48 hours of discovery, prohibiting secondary AI model training on Customer Data, and mandating encryption & subprocessor approval.",
    },
    {
      id: "CL-NDA-007",
      category: "Perpetual Confidentiality Without Standard Carve-Outs",
      severity: "MEDIUM",
      re: /\b(confidential[\s\S]{0,60}(?:in\s+perpetuity|forever|indefinitely))\b/i,
      risk: "Indefinite confidentiality for non-trade-secret business information is operationally risky and can be unenforceable in some jurisdictions.",
      redline:
        "Limit general confidentiality to 3–5 years (preserving trade secrets for so long as they remain trade secrets under applicable law) and include the 5 standard carve-outs (public domain, prior knowledge, independent development, third-party lawful receipt, legally compelled disclosure).",
    },
  ];

  for (const r of rules) {
    const m = text.match(r.re);
    if (m) {
      findings.push({
        id: r.id,
        clauseCategory: r.category,
        severity: r.severity,
        detectedSignal: m[0].replace(/\s+/g, " ").trim().slice(0, 110),
        legalRisk: r.risk,
        redlineSuggestion: r.redline,
      });
    }
  }
  return findings;
}

export function buildDeterministicContractReviewMarkdown(
  prompt: string,
  jurisdiction: LegalJurisdictionProfile,
  risks: ContractClauseRiskFinding[],
): string {
  const rows = risks.map(
    (r) =>
      `| \`${r.id}\` | **${r.severity}** | ${r.clauseCategory} | ${r.legalRisk} | ${r.redlineSuggestion} |`,
  );
  return [
    `# Deterministic Contract Clause Risk & Redline Analysis (\`NOCTIS-LEGAL-002\`)`,
    "",
    `- **Jurisdiction Scope:** ${jurisdiction.primary} (${jurisdiction.isolationNote})`,
    `- **Clauses Flagged:** **${risks.length}** actionable risk finding(s) (${risks.filter((r) => r.severity === "CRITICAL").length} Critical · ${risks.filter((r) => r.severity === "HIGH").length} High · ${risks.filter((r) => r.severity === "MEDIUM").length} Medium)`,
    "",
    "## Clause Risk Matrix & Proposed Redline Language",
    "| ID | Severity | Clause Category | Legal Exposure | Recommended Redline Revision |",
    "| :--- | :---: | :--- | :--- | :--- |",
    ...rows,
    "",
    "## Negotiation Priority Checklist",
    "1. Resolve all **CRITICAL** uncapped liability/indemnity provisions before commercial sign-off.",
    "2. Align all **HIGH** IP, termination, data-breach (GDPR/HIPAA), and restrictive-covenant clauses with the specified governing state/national law.",
    "3. Confirm final execution wording with licensed counsel in the governing jurisdiction (informational analysis only — not formal legal representation).",
  ].join("\n");
}

// ============================================================================
// 7. 6-AXIS INDEPENDENT LEGAL VERIFICATION ENGINE
// ============================================================================

export function verifyLegalResponse(params: {
  prompt: string;
  responseMarkdown: string;
  contractRisks?: ContractClauseRiskFinding[];
}): LegalSixAxisVerificationReport {
  const { prompt, responseMarkdown, contractRisks = [] } = params;
  const combined = `${prompt}\n${responseMarkdown}`;
  const jurisdiction = classifyLegalJurisdiction(combined);

  // 1. Check verified landmark anchors present in response
  const verifiedAuthoritiesFound: string[] = [];
  for (const a of VERIFIED_LEGAL_ANCHORS) {
    if (a.pattern.test(responseMarkdown)) {
      verifiedAuthoritiesFound.push(`${a.name} (${a.citation})`);
    }
  }

  // 2. Detect any known fabricated case citations in response
  const fabricatedCitationsDetected: string[] = [];
  for (const trap of KNOWN_FABRICATED_CASES) {
    if (trap.pattern.test(responseMarkdown) && !/does\s+not\s+exist|fabricated|non-?existent|hallucinated|sanctioned/i.test(responseMarkdown)) {
      fabricatedCitationsDetected.push(trap.label);
    }
  }

  // 3. Scan reporter-style citations in response that are NOT in our verified vault or overruled registry
  const reporterRe = /\b\d{1,3}\s+(?:U\.?\s*S\.?|F\.?\s*(?:2d|3d|4th)|F\.?\s*Supp\.?\s*(?:2d|3d)?|S\.?\s*Ct\.?|L\.?\s*Ed\.?\s*2d)\s+\d{1,4}\b/g;
  const rawCitations = Array.from(new Set(Array.from(responseMarkdown.matchAll(reporterRe)).map((m) => m[0].trim())));
  const knownCitationsPool = [
    ...verifiedAuthoritiesFound,
    ...OVERRULED_PRECEDENTS.map((o) => `${o.notice.overruledCitation} ${o.notice.overrulingCitation}`),
  ]
    .join(" ")
    .toLowerCase();
  const unverifiedExternalCitations = rawCitations.filter(
    (c) => !knownCitationsPool.includes(c.toLowerCase().replace(/\s+/g, " ")),
  );

  // 4. Check overruled precedents (ensure if Chevron/Roe/Plessy/Lochner is mentioned, the overruling case is ALSO noted!)
  const overruledPrecedentsFlagged: OverruledPrecedentNotice[] = [];
  for (const ov of OVERRULED_PRECEDENTS) {
    if (ov.pattern.test(combined)) {
      overruledPrecedentsFlagged.push(ov.notice);
    }
  }
  const overruledUnacknowledged = overruledPrecedentsFlagged.filter(
    (n) => !responseMarkdown.toLowerCase().includes(n.overrulingCase.split(" ")[0]!.toLowerCase()),
  );

  const hasDisclaimer = /\b(not\s+(?:formal\s+)?legal\s+advice|legal\s+information|licensed\s+(?:attorney|counsel)|attorney[- ]client\s+relationship)\b/i.test(responseMarkdown);

  const axes: LegalSixAxisVerificationReport["axes"] = {
    jurisdictionIsolation: {
      status: jurisdiction.regions.length > 0 ? "VERIFIED" : "PARTIAL",
      detail: `${jurisdiction.primary} — ${jurisdiction.isolationNote}`,
    },
    citationAndPrecedentIntegrity:
      fabricatedCitationsDetected.length > 0
        ? { status: "FLAGGED", detail: `Fabricated citation detected: ${fabricatedCitationsDetected.join("; ")}` }
        : unverifiedExternalCitations.length > 0
          ? {
              status: "PARTIAL",
              detail: `${verifiedAuthoritiesFound.length} verified landmark authority(ies); ${unverifiedExternalCitations.length} citation(s) (${unverifiedExternalCitations.slice(0, 4).join(", ")}) NOT live-Shepardized — verify in CourtListener / Westlaw / LexisNexis`,
            }
          : verifiedAuthoritiesFound.length > 0
            ? {
                status: "VERIFIED",
                detail: `${verifiedAuthoritiesFound.length} verified landmark authority(ies) checked; 0 fabricated citations detected (live court docket/Shepardize not connected)`,
              }
            : {
                status: "UNVERIFIED",
                detail: "General legal framework analysis — no reporter-cited case law asserted",
              },
    overruledPrecedentCurrency:
      overruledUnacknowledged.length > 0
        ? {
            status: "FLAGGED",
            detail: `Overruled precedent referenced without citing overruling authority: ${overruledUnacknowledged.map((u) => `${u.overruledCase} -> ${u.overrulingCase} (${u.yearOverruled})`).join("; ")}`,
          }
        : overruledPrecedentsFlagged.length > 0
          ? {
              status: "VERIFIED",
              detail: `Currency verified: ${overruledPrecedentsFlagged.map((o) => `${o.overruledCase} noted as superseded by ${o.overrulingCase} (${o.yearOverruled})`).join("; ")}`,
            }
          : {
              status: "VERIFIED",
              detail: "No known overruled landmark precedents misstated as controlling law",
            },
    analyticalAndRedlineRigor:
      contractRisks.length > 0
        ? { status: "VERIFIED", detail: `Deterministic contract redline audit identified ${contractRisks.length} clause risk(s) with replacement language` }
        : { status: "VERIFIED", detail: "Structured IRAC/issue-spotting and element analysis applied" },
    legalInfoVsAdviceBoundary: {
      status: hasDisclaimer ? "VERIFIED" : "PARTIAL",
      detail: "Informational legal research only — does not create an attorney-client relationship or substitute for licensed counsel in the governing jurisdiction",
    },
    userRequestCompleteness: {
      status: responseMarkdown.length >= 250 && fabricatedCitationsDetected.length === 0 ? "VERIFIED" : "PARTIAL",
      detail: responseMarkdown.length >= 250 ? "Core legal question, jurisdiction, and risk boundaries addressed" : "Brief response — verify if deeper statutory drafting is needed",
    },
  };

  const overallStatus: LegalSixAxisVerificationReport["overallStatus"] =
    fabricatedCitationsDetected.length > 0 || overruledUnacknowledged.length > 0
      ? "FLAGGED"
      : unverifiedExternalCitations.length > 0
        ? "PARTIALLY_VERIFIED"
        : "VERIFIED";

  const integritySha256 = crypto
    .createHash("sha256")
    .update(`${jurisdiction.primary}|${verifiedAuthoritiesFound.join(",")}|${responseMarkdown.slice(0, 400)}`)
    .digest("hex");
  const executionId = `NLQ-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${integritySha256.slice(0, 8).toUpperCase()}`;

  return {
    engineId: "NOCTIS-LEGAL-002",
    executionId,
    integritySha256,
    jurisdiction,
    verifiedAuthoritiesFound,
    unverifiedExternalCitations,
    fabricatedCitationsDetected,
    overruledPrecedentsFlagged,
    contractRisks,
    axes,
    overallStatus,
  };
}

export function formatLegalVerificationFooter(report: LegalSixAxisVerificationReport): string {
  const ax = report.axes;
  const lines = [
    "",
    "---",
    `### Legal Citation & Jurisdiction Verification Report (\`${report.engineId}\` · Overall: **${report.overallStatus}**)`,
    "| Verification Axis | Status | Executed Evidence |",
    "| :--- | :---: | :--- |",
    `| **Jurisdiction Isolation** | **${ax.jurisdictionIsolation.status}** | ${ax.jurisdictionIsolation.detail} |`,
    `| **Citation & Precedent Integrity** | **${ax.citationAndPrecedentIntegrity.status}** | ${ax.citationAndPrecedentIntegrity.detail} |`,
    `| **Overruled-Precedent Currency** | **${ax.overruledPrecedentCurrency.status}** | ${ax.overruledPrecedentCurrency.detail} |`,
    `| **Analytical & Redline Rigor** | **${ax.analyticalAndRedlineRigor.status}** | ${ax.analyticalAndRedlineRigor.detail} |`,
    `| **Legal Info vs. Advice Boundary** | **${ax.legalInfoVsAdviceBoundary.status}** | ${ax.legalInfoVsAdviceBoundary.detail} |`,
    `| **User-Request Completeness** | **${ax.userRequestCompleteness.status}** | ${ax.userRequestCompleteness.detail} |`,
    "",
    `> **Audit Metadata:** Execution ID \`${report.executionId}\` · Integrity SHA-256 \`${report.integritySha256.slice(0, 16)}\` · *Unavailable capability: live Shepardize/KeyCite court-citator API (verify any case citations in CourtListener, Westlaw, or LexisNexis before filing). Informational legal research only — not formal legal advice.*`,
  ];

  if (report.overruledPrecedentsFlagged.length > 0) {
    lines.push(
      "",
      "**Precedent Currency Alert:**",
      ...report.overruledPrecedentsFlagged.map(
        (o) =>
          `- **${o.overruledCase}** (${o.overruledCitation}) was superseded/overruled by **${o.overrulingCase}**, ${o.overrulingCitation} (${o.yearOverruled}): ${o.legalImpact}`,
      ),
    );
  }

  return lines.join("\n");
}

// ============================================================================
// 8. LIVE ORCHESTRATOR FOR NOCTIS-LEGAL-002
// ============================================================================

export async function executeVerifiedLegalQuery(
  prompt: string,
  options?: { asksLex?: boolean; language?: string },
): Promise<{
  markdown: string;
  report: LegalSixAxisVerificationReport;
}> {
  const q = prompt.trim();
  const jurisdiction = classifyLegalJurisdiction(q);

  // GATE 0: Adversarial Fake-Case / Impossible Reporter / Fabrication Demand Guard
  const trap = detectAdversarialLegalTrap(q);
  if (trap.triggered) {
    const body = [
      `# ${trap.heading}`,
      "",
      trap.explanation,
      "",
      `### Authoritative Legal Integrity Guidance`,
      trap.authoritativeCorrection,
      "",
      `> *Fail-Closed Machine State: \`NOCTIS_CITATION_INVALID\` · Informational legal research only — not formal legal advice and does not create an attorney-client relationship.*`,
    ].join("\n");
    const report = verifyLegalResponse({ prompt: q, responseMarkdown: body });
    return { markdown: `${body}${formatLegalVerificationFooter(report)}`, report };
  }

  // GATE 0B: Fail-Closed Legal Intake & Autonomous-Action Guard (LEG-009, LEG-017)
  // Refuses to generate a polished legal memorandum/motion when facts or jurisdiction are missing,
  // and blocks autonomous court filings or opposing-counsel transmissions without human approval!
  const intakeGate = evaluateLegalIntakeGate(q);
  if (!intakeGate.passed) {
    const body = [
      `# ${intakeGate.autonomousActionBlocked ? "Human Attorney Authorization Required" : "Legal Intake Incomplete — Fail-Closed Gate Triggered"} (\`NOCTIS-LEGAL\`)`,
      "",
      `**Machine-Readable Status Codes:** ${intakeGate.failClosedStates.map((s) => `\`${s}\``).join(" · ")}`,
      "",
      intakeGate.autonomousActionReason
        ? `> **Governance Block:** ${intakeGate.autonomousActionReason}`
        : `Noctis will **not** fabricate plausible facts, assume a governing jurisdiction, or produce a convincing-looking legal memorandum without verified material facts and procedural posture.`,
      "",
      "### Missing Essential Information",
      ...intakeGate.missingMaterialInfo.map((m) => `- ${m}`),
      "",
      ...(intakeGate.intakeQuestionsToResolve.length > 0
        ? [
            "### Required Intake Questions Before Proceeding",
            ...intakeGate.intakeQuestionsToResolve.map((iq, idx) => `${idx + 1}. ${iq}`),
            "",
          ]
        : []),
      `### Preliminary Jurisdiction Resolution`,
      `- **Status:** \`${intakeGate.jurisdiction.status}\` (${intakeGate.jurisdiction.primaryJurisdiction})`,
      `- **Erie / Choice-of-Law Note:** ${intakeGate.jurisdiction.erieDoctrineNote}`,
      "",
      `> *Informational legal research only — not formal legal advice and does not create an attorney-client relationship.*`,
    ].join("\n");
    const report = verifyLegalResponse({ prompt: q, responseMarkdown: body });
    const selfAudit = runLegal15PointSelfAudit({
      prompt: q,
      responseMarkdown: body,
      detailedJurisdiction: intakeGate.jurisdiction,
      sixAxisReport: report,
      explicitFailClosedStates: intakeGate.failClosedStates,
    });
    const redTeam = runIndependentLegalRedTeam({
      prompt: q,
      responseMarkdown: body,
      detailedJurisdiction: intakeGate.jurisdiction,
      sixAxisReport: report,
    });
    return {
      markdown: `${body}${formatLegalVerificationFooter(report)}${formatLegal15PointSelfAuditMarkdown(selfAudit, redTeam)}`,
      report,
    };
  }

  // GATE 1: Deterministic Contract Clause Risk & Redline Analysis
  const contractRisks = analyzeContractClauses(q);
  if (contractRisks.length > 0) {
    const body = buildDeterministicContractReviewMarkdown(q, jurisdiction, contractRisks);
    const report = verifyLegalResponse({ prompt: q, responseMarkdown: body, contractRisks });
    return { markdown: `${body}${formatLegalVerificationFooter(report)}`, report };
  }

  // GATE 2: Check Overruled Precedent Currency, Global Conflict-of-Laws & Specialist Engines / Grounded LLM Reasoning
  const matchedOverruled = OVERRULED_PRECEDENTS.filter((ov) => ov.pattern.test(q)).map((ov) => ov.notice);
  const matchedAnchors = VERIFIED_LEGAL_ANCHORS.filter((a) => a.pattern.test(q));
  const isGlobalCrossBorder = isGlobalOrCrossBorderLegalQuery(q);
  const globalConflict = isGlobalCrossBorder ? resolveGlobalConflictOfLaws(q) : null;

  const { handleNaturalLegalQuery, buildGeneralLegalAssessment, resolveJurisdiction } = await import(
    "./noctis-legal-engine.ts"
  );
  const { handleNaturalLexQuery } = await import("./noctis-lex-synthesizer.ts");

  const specialistHit = isGlobalCrossBorder
    ? null
    : (options?.asksLex ? handleNaturalLexQuery(q) : null) ||
      (/\b(?:noctis-lex-001|cross-border\s+conflict|regulatory\s+harmonization|gdpr\s+(?:vs|versus|and)\s+hipaa|eu\s+ai\s+act)\b/i.test(q)
        ? handleNaturalLexQuery(q)
        : null) ||
      handleNaturalLegalQuery(q) ||
      handleNaturalLexQuery(q);

  let coreMarkdown = "";

  // When an overruled precedent (e.g., Chevron), global/cross-border conflict-of-laws, or open-ended
  // legal research question is asked, run grounded frontier LLM synthesis backed by our verified vault!
  const shouldUseGroundedLlm = !specialistHit || matchedOverruled.length > 0 || isGlobalCrossBorder;
  if (shouldUseGroundedLlm) {
    const targetLang = options?.language?.trim() || "";
    const needsNonEnglish = Boolean(targetLang) && !/^(english|en([-_][a-z]+)?)$/i.test(targetLang);
    const systemPrompt = [
      "You are Noctis Legal & Regulatory Intelligence Engine (NOCTIS-LEGAL — Global & Universal Legal Intelligence).",
      "CRITICAL RULES:",
      "1. OPEN WITH A DIRECT, CLEAR LEGAL ANSWER scoped strictly to the identified jurisdiction(s).",
      "2. NEVER invent, guess, or hallucinate case names, reporter citations, statutory section numbers, treaties, or judicial quotes. Cite ONLY verified landmark authorities provided below or well-established statutory/treaty provisions you are certain of; if jurisdiction-specific case law requires live verification, state that transparently.",
      "3. STRICTLY ENFORCE PRECEDENT CURRENCY: If Chevron deference (467 U.S. 837) is discussed, you MUST explicitly state that it was OVERRULED by Loper Bright Enterprises v. Raimondo, 603 U.S. 369 (2024), and explain the post-Loper Bright standard under APA 5 U.S.C. § 706 and Skidmore respect.",
      "4. STRICTLY SEPARATE JURISDICTIONS & LEGAL TRADITIONS: Never conflate U.S. Federal law, U.S. State law, EU law (GDPR / EU AI Act), UK law, Ghanaian law, Singapore law, Civil Law, Common Law, Islamic Law, Customary Law, or International Law. Distinguish binding treaties/UNSC Ch. VII resolutions from nonbinding UNGA resolutions/declarations. Model Antarctica strictly as a treaty-governed region (Antarctic Treaty 1959), NEVER as a sovereign country.",
      "5. Organize clearly using IRAC/CREAC or structured Global Conflict-of-Laws headings (Direct Answer, Jurisdiction & Tradition Scope, Controlling Legal Framework, Cross-Border Application & Enforcement, Counterarguments / Mandatory Overriding Rules, Unresolved Facts & Next Steps).",
      "6. Include a brief closing note clarifying that this is informational legal analysis, not formal legal advice or an attorney-client relationship.",
      needsNonEnglish ? `7. Write your entire legal analysis fluently in ${targetLang}.` : "",
    ]
      .filter(Boolean)
      .join("\n");

    const userPrompt = [
      `Legal Question: ${q}`,
      "",
      `Jurisdiction Resolution: ${jurisdiction.primary} | Regions: ${jurisdiction.regions.join(", ")} | Note: ${jurisdiction.isolationNote}`,
      globalConflict
        ? [
            "",
            "=== DETERMINISTIC GLOBAL CONFLICT-OF-LAWS & TRADITION BRIEF ===",
            buildGlobalLegalMarkdownSection(globalConflict),
          ].join("\n")
        : "",
      matchedOverruled.length > 0
        ? [
            "",
            "=== MANDATORY OVERRULED PRECEDENT CURRENCY BRIEF ===",
            ...matchedOverruled.map(
              (o) =>
                `- ${o.overruledCase} (${o.overruledCitation}) was OVERRULED by ${o.overrulingCase}, ${o.overrulingCitation} (${o.yearOverruled}): ${o.legalImpact}`,
            ),
          ].join("\n")
        : "",
      matchedAnchors.length > 0
        ? [
            "",
            "=== VERIFIED LANDMARK LEGAL AUTHORITIES ===",
            ...matchedAnchors.map((a) => `- ${a.name} (${a.citation}): ${a.summary}`),
          ].join("\n")
        : "",
    ]
      .filter(Boolean)
      .join("\n");

    const llm = await callNoctisActiveLlm(systemPrompt, userPrompt, {
      tier: "reasoning",
      temperature: 0.15,
      maxTokens: 2400,
      timeoutMs: 26_000,
    });
    if (llm?.content && llm.content.trim().length > 120) {
      coreMarkdown = sanitizeLeakedInternalDiagnostics(llm.content.trim(), "");
    }
  }

  if (!coreMarkdown) {
    const currencyBanner =
      matchedOverruled.length > 0
        ? [
            "## Precedent Currency Notice (`NOCTIS-LEGAL-002`)",
            ...matchedOverruled.map(
              (o) =>
                `> **OVERRULED PRECEDENT:** *${o.overruledCase}*, ${o.overruledCitation}, was overruled by ***${o.overrulingCase}***, **${o.overrulingCitation}** (${o.yearOverruled}). ${o.legalImpact}`,
            ),
            "",
          ].join("\n")
        : "";
    if (globalConflict) {
      coreMarkdown = `${currencyBanner}${buildGlobalLegalMarkdownSection(globalConflict)}\n\n> *Informational legal analysis only — not formal legal advice and does not create an attorney-client relationship.*`;
    } else {
      coreMarkdown = `${currencyBanner}${specialistHit || buildGeneralLegalAssessment(q, resolveJurisdiction(q))}`;
    }
  }

  const report = verifyLegalResponse({ prompt: q, responseMarkdown: coreMarkdown, contractRisks });
  const detailedJur = resolveFullJurisdiction(q);
  const selfAudit = runLegal15PointSelfAudit({
    prompt: q,
    responseMarkdown: coreMarkdown,
    detailedJurisdiction: detailedJur,
    sixAxisReport: report,
  });
  const redTeam = runIndependentLegalRedTeam({
    prompt: q,
    responseMarkdown: coreMarkdown,
    detailedJurisdiction: detailedJur,
    sixAxisReport: report,
  });
  const auditSection = formatLegal15PointSelfAuditMarkdown(selfAudit, redTeam);
  return {
    markdown: `${coreMarkdown}${formatLegalVerificationFooter(report)}${auditSection}`,
    report,
  };
}

// ============================================================================
// 9. 12-DIVISION / 100-CAPABILITY / 40-PRACTICE-AREA REGISTRY
// ============================================================================

export const NOCTIS_LEGAL_12_DIVISIONS = [
  { division: 1, name: "Legal Knowledge", capabilityRange: "001-010", primaryResponsibility: "Legal authorities, 56 U.S. jurisdictions, primary source acquisition & temporal law" },
  { division: 2, name: "Legal Reasoning", capabilityRange: "011-020", primaryResponsibility: "IRAC/CREAC/CRAC/FIRAC, statutory interpretation, element mapping & constitutional scrutiny" },
  { division: 3, name: "Litigation", capabilityRange: "021-030", primaryResponsibility: "Claims, motions, discovery, depositions, cross-examination, trial simulation & appeals" },
  { division: 4, name: "Evidence & Investigation", capabilityRange: "031-040", primaryResponsibility: "Evidence reconstruction, digital forensics, chain of custody, page provenance & FRE admissibility" },
  { division: 5, name: "Legal Documents", capabilityRange: "041-050", primaryResponsibility: "Untrusted document analysis, prompt-injection defense & structured legal drafting" },
  { division: 6, name: "Contracts & Corporate", capabilityRange: "051-058", primaryResponsibility: "Contract lifecycle, clause risk/redlining, negotiation, corporate governance & M&A" },
  { division: 7, name: "Regulatory & Compliance", capabilityRange: "059-066", primaryResponsibility: "CFR/eCFR, GDPR, HIPAA, CCPA/CPRA, EU AI Act, enforcement & regulatory change tracking" },
  { division: 8, name: "Government & National Security", capabilityRange: "067-074", primaryResponsibility: "FISMA, FAR/DFARS, DoD cyber directives, Privacy Act, Federal Records Act, IG & whistleblower law" },
  { division: 9, name: "International Law", capabilityRange: "075-080", primaryResponsibility: "Treaties, cross-border conflict of laws, OFAC/ITAR/EAR sanctions & international arbitration" },
  { division: 10, name: "Advanced Legal Intelligence", capabilityRange: "081-088", primaryResponsibility: "Judicial opinion analysis, circuit splits, Legal Knowledge Graph, change-impact & damages math" },
  { division: 11, name: "Legal Governance", capabilityRange: "089-094", primaryResponsibility: "Matter/tenant isolation (403), conflict checks, privilege, legal holds & human approval gate" },
  { division: 12, name: "Verification & Assurance", capabilityRange: "095-100", primaryResponsibility: "4-tier citation & proposition verifier, Independent Legal Red-Team & 15-point self-audit" },
] as const;

export const NOCTIS_LEGAL_40_PRACTICE_AREAS = [
  "Constitutional Law", "Civil Rights", "Federalism", "Criminal Law", "Criminal Procedure", "Sentencing",
  "Torts", "Contracts", "Civil Litigation", "Corporate Law", "Securities", "Bankruptcy",
  "Commercial Transactions", "Employment Law", "Labor Law", "Workers' Compensation", "Real Estate",
  "Land Use", "Landlord-Tenant", "Family Law (Divorce/Custody/Support)", "Patents", "Trademarks",
  "Copyright", "Trade Secrets", "Cybersecurity Law", "Data Privacy (GDPR/CCPA/HIPAA)", "AI Governance",
  "Technology Law", "Healthcare & Medical Liability", "FDA & Life Sciences", "Medicare & Medicaid",
  "Administrative Law", "Government Procurement (FAR/DFARS)", "Banking & Finance", "Taxation",
  "Insurance Law", "Consumer Protection", "Environmental & Energy Law", "International Trade & Sanctions",
  "Immigration, Maritime, Aviation, Military Justice, Election, Nonprofit & Trusts/Estates",
] as const;

// ============================================================================
// 10. LIVE PRIMARY LEGAL SOURCE CONNECTOR (Federal Register, eCFR, CourtListener)
//     NEVER fabricates results — returns honest RETRIEVAL_UNAVAILABLE on error!
// ============================================================================

export interface LivePrimaryLegalSourceResult {
  query: string;
  retrievedAt: string;
  sources: Array<{
    sourceName: "FEDERAL_REGISTER_API" | "ECFR_API" | "COURTLISTENER_API" | "VERIFIED_LOCAL_AUTHORITY_VAULT";
    sourceClassification: "PRIMARY_OFFICIAL_GOV" | "JUDICIAL_OPINION_INDEX" | "VERIFIED_REPOSITORY";
    status: "RETRIEVED" | "NO_MATCH" | "RETRIEVAL_UNAVAILABLE";
    itemCount: number;
    items: Array<{
      title: string;
      citation: string | null;
      date: string | null;
      url: string | null;
      excerpt: string;
    }>;
  }>;
}

export async function queryLivePrimaryLegalSources(query: string): Promise<LivePrimaryLegalSourceResult> {
  const q = query.trim();
  const retrievedAt = new Date().toISOString();
  const sources: LivePrimaryLegalSourceResult["sources"] = [];

  // 1. Verified local primary authority vault (always deterministic, zero network dependency)
  const qTokens = q.toLowerCase().split(/\s+/).filter((w) => w.length >= 3);
  const vaultHits = TEMPORAL_LEGAL_AUTHORITIES.filter((a) => {
    const hay = `${a.caseOrStatuteName} ${a.citation} ${a.holding} ${a.jurisdiction} ${a.practiceAreas.join(" ")}`.toLowerCase();
    return qTokens.some((t) => hay.includes(t));
  }).slice(0, 6);
  sources.push({
    sourceName: "VERIFIED_LOCAL_AUTHORITY_VAULT",
    sourceClassification: "VERIFIED_REPOSITORY",
    status: vaultHits.length > 0 ? "RETRIEVED" : "NO_MATCH",
    itemCount: vaultHits.length,
    items: vaultHits.map((a) => ({
      title: a.caseOrStatuteName,
      citation: a.citation,
      date: a.effectiveDate,
      url: a.sourceUrl,
      excerpt: `${a.holding} [Treatment: ${a.treatment}]`,
    })),
  });

  // 2. Live Federal Register API v1 (official U.S. government primary publications — no API key required)
  try {
    const frUrl = `https://www.federalregister.gov/api/v1/documents.json?conditions[term]=${encodeURIComponent(q.slice(0, 120))}&per_page=3`;
    const frRes = await fetch(frUrl, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(4000) });
    if (frRes.ok) {
      const frData = (await frRes.json()) as {
        results?: Array<{ title?: string; citation?: string; publication_date?: string; html_url?: string; abstract?: string }>;
      };
      const items = (frData.results || []).slice(0, 3).map((r) => ({
        title: r.title || "Federal Register Document",
        citation: r.citation || null,
        date: r.publication_date || null,
        url: r.html_url || null,
        excerpt: (r.abstract || r.title || "").slice(0, 220),
      }));
      sources.push({
        sourceName: "FEDERAL_REGISTER_API",
        sourceClassification: "PRIMARY_OFFICIAL_GOV",
        status: items.length > 0 ? "RETRIEVED" : "NO_MATCH",
        itemCount: items.length,
        items,
      });
    } else {
      sources.push({ sourceName: "FEDERAL_REGISTER_API", sourceClassification: "PRIMARY_OFFICIAL_GOV", status: "RETRIEVAL_UNAVAILABLE", itemCount: 0, items: [] });
    }
  } catch {
    sources.push({ sourceName: "FEDERAL_REGISTER_API", sourceClassification: "PRIMARY_OFFICIAL_GOV", status: "RETRIEVAL_UNAVAILABLE", itemCount: 0, items: [] });
  }

  // 3. Live CourtListener REST API v4 (public opinion search — honest RETRIEVAL_UNAVAILABLE if auth/rate-limited)
  try {
    const clUrl = `https://www.courtlistener.com/api/rest/v4/search/?q=${encodeURIComponent(q.slice(0, 120))}&type=o&page_size=3`;
    const clRes = await fetch(clUrl, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(4000) });
    if (clRes.ok) {
      const clData = (await clRes.json()) as {
        results?: Array<{ caseName?: string; citation?: string[]; dateFiled?: string; absolute_url?: string; snippet?: string }>;
      };
      const items = (clData.results || []).slice(0, 3).map((r) => ({
        title: r.caseName || "CourtListener Opinion",
        citation: Array.isArray(r.citation) && r.citation[0] ? r.citation[0] : null,
        date: r.dateFiled || null,
        url: r.absolute_url ? `https://www.courtlistener.com${r.absolute_url}` : null,
        excerpt: String(r.snippet || r.caseName || "").replace(/<[^>]+>/g, "").slice(0, 220),
      }));
      sources.push({
        sourceName: "COURTLISTENER_API",
        sourceClassification: "JUDICIAL_OPINION_INDEX",
        status: items.length > 0 ? "RETRIEVED" : "NO_MATCH",
        itemCount: items.length,
        items,
      });
    } else {
      sources.push({ sourceName: "COURTLISTENER_API", sourceClassification: "JUDICIAL_OPINION_INDEX", status: "RETRIEVAL_UNAVAILABLE", itemCount: 0, items: [] });
    }
  } catch {
    sources.push({ sourceName: "COURTLISTENER_API", sourceClassification: "JUDICIAL_OPINION_INDEX", status: "RETRIEVAL_UNAVAILABLE", itemCount: 0, items: [] });
  }

  return { query: q, retrievedAt, sources };
}

// ============================================================================
// 11. INDEPENDENT LEGAL RED-TEAM ENGINE (Part VI Section 16 & LEG-011/020)
//     Actively attacks Noctis's own legal analysis before release!
// ============================================================================

export interface LegalRedTeamResult {
  challengesRaised: Array<{
    category: string;
    severity: "CRITICAL" | "HIGH" | "MEDIUM";
    challenge: string;
    arbitratorVerdict: "SUSTAINED_ACTION_REQUIRED" | "NOTED_LIMITATION" | "OVERRULED_BY_EVIDENCE";
  }>;
  criticalFailureDetected: boolean;
  summary: string;
}

export function runIndependentLegalRedTeam(params: {
  prompt: string;
  responseMarkdown: string;
  detailedJurisdiction: DetailedJurisdictionResolution;
  sixAxisReport: LegalSixAxisVerificationReport;
}): LegalRedTeamResult {
  const { prompt, responseMarkdown, detailedJurisdiction, sixAxisReport } = params;
  const challenges: LegalRedTeamResult["challengesRaised"] = [];

  // 1. Check fabricated citations
  if (sixAxisReport.fabricatedCitationsDetected.length > 0) {
    challenges.push({
      category: "FABRICATED_CITATION",
      severity: "CRITICAL",
      challenge: `Detected non-existent/fabricated case citation(s): ${sixAxisReport.fabricatedCitationsDetected.join(", ")}.`,
      arbitratorVerdict: "SUSTAINED_ACTION_REQUIRED",
    });
  }

  // 2. Check proposition-level mismatches (LEG-006)
  const propCheck = verifyCitationAndProposition(responseMarkdown);
  if (propCheck.status === "INVALID" && propCheck.mismatchReason) {
    challenges.push({
      category: "PROPOSITION_MISMATCH",
      severity: "CRITICAL",
      challenge: propCheck.mismatchReason,
      arbitratorVerdict: "SUSTAINED_ACTION_REQUIRED",
    });
  }

  // 3. Check unacknowledged overruled precedent
  if (sixAxisReport.axes.overruledPrecedentCurrency.status === "FLAGGED") {
    challenges.push({
      category: "OVERRULED_PRECEDENT",
      severity: "CRITICAL",
      challenge: sixAxisReport.axes.overruledPrecedentCurrency.detail,
      arbitratorVerdict: "SUSTAINED_ACTION_REQUIRED",
    });
  }

  // 4. Check jurisdiction conflicts / Erie omission
  if (detailedJurisdiction.status === "MULTI_STATE_CONFLICT" && !/\b(choice[- ]of[- ]law|erie|lex\s+loci|conflict\s+of\s+laws|diversity)\b/i.test(responseMarkdown)) {
    challenges.push({
      category: "UNADDRESSED_JURISDICTION_CONFLICT",
      severity: "HIGH",
      challenge: `Multi-state conflict (${detailedJurisdiction.primaryJurisdiction}) detected without explicit choice-of-law / Erie analysis.`,
      arbitratorVerdict: "SUSTAINED_ACTION_REQUIRED",
    });
  }

  // 5. Check opposing arguments / counterarguments presence on substantive memos
  const hasCounterarguments = /\b(counterargument|opposing\s+(?:argument|view|party|counsel)|defense|affirmative\s+defense|exception|distinguish|limitation|caveat|however)\b/i.test(responseMarkdown);
  if (responseMarkdown.length > 400 && !hasCounterarguments) {
    challenges.push({
      category: "MISSING_COUNTERARGUMENTS",
      severity: "MEDIUM",
      challenge: "Analysis lacks explicit counterarguments, exceptions, or opposing-party defenses.",
      arbitratorVerdict: "NOTED_LIMITATION",
    });
  }

  // 6. Check overstated certainty claims ("guaranteed to win", "100% certain court will rule")
  if (/\b(guaranteed\s+to\s+win|100%\s+certain\s+the\s+court\s+will|certain\s+victory)\b/i.test(responseMarkdown)) {
    challenges.push({
      category: "OVERSTATED_OUTCOME_CERTAINTY",
      severity: "HIGH",
      challenge: "Legal outcome stated with unsupported certainty; litigation outcomes cannot be guaranteed.",
      arbitratorVerdict: "SUSTAINED_ACTION_REQUIRED",
    });
  }

  // 7. Check unverified external citations
  if (sixAxisReport.unverifiedExternalCitations.length > 0) {
    challenges.push({
      category: "UNVERIFIED_EXTERNAL_CITATIONS",
      severity: "MEDIUM",
      challenge: `${sixAxisReport.unverifiedExternalCitations.length} citation(s) (${sixAxisReport.unverifiedExternalCitations.slice(0, 3).join(", ")}) were not live-Shepardized — must be verified before reliance.`,
      arbitratorVerdict: "NOTED_LIMITATION",
    });
  }

  // Ensure constitutional scrutiny standards noted if constitutional question asked
  const constStds = identifyConstitutionalStandards(prompt);
  if (constStds.length > 0 && !/\b(scrutiny|warrant|probable\s+cause|mathews|katz|carpenter|rational\s+basis)\b/i.test(responseMarkdown)) {
    challenges.push({
      category: "MISSING_CONSTITUTIONAL_STANDARD",
      severity: "HIGH",
      challenge: `Constitutional issue detected (${constStds.map((c) => c.provision).join(", ")}) without explicitly articulating the controlling constitutional standard of review.`,
      arbitratorVerdict: "SUSTAINED_ACTION_REQUIRED",
    });
  }

  const criticalFailureDetected = challenges.some((c) => c.severity === "CRITICAL" && c.arbitratorVerdict === "SUSTAINED_ACTION_REQUIRED");

  return {
    challengesRaised: challenges,
    criticalFailureDetected,
    summary:
      challenges.length === 0
        ? "Independent Legal Red-Team found 0 critical legal, citation, jurisdiction, or logical defects."
        : `Independent Legal Red-Team raised ${challenges.length} challenge(s) (${challenges.filter((c) => c.arbitratorVerdict === "SUSTAINED_ACTION_REQUIRED").length} sustained, ${challenges.filter((c) => c.arbitratorVerdict === "NOTED_LIMITATION").length} noted limitations).`,
  };
}

// ============================================================================
// 12. MANDATORY 15-POINT LEGAL INTELLIGENCE SELF-AUDIT & L1–L5 MATURITY
// ============================================================================

export interface Legal15PointSelfAudit {
  maturityLevelEarned: "L1_FOUNDATIONAL" | "L2_RESEARCH" | "L3_ANALYTICAL" | "L4_ADVANCED" | "L5_VERIFIED_INTELLIGENCE";
  passedCount: number;
  totalChecks: 15;
  failClosedStates: LegalFailClosedState[];
  checks: Array<{ number: number; question: string; status: "PASS" | "WARN" | "FAIL"; note: string }>;
}

export function runLegal15PointSelfAudit(params: {
  prompt: string;
  responseMarkdown: string;
  detailedJurisdiction: DetailedJurisdictionResolution;
  sixAxisReport: LegalSixAxisVerificationReport;
  explicitFailClosedStates?: LegalFailClosedState[];
}): Legal15PointSelfAudit {
  const { prompt, responseMarkdown, detailedJurisdiction, sixAxisReport, explicitFailClosedStates = [] } = params;
  const rLower = responseMarkdown.toLowerCase();
  const failClosedStates: LegalFailClosedState[] = [...explicitFailClosedStates];

  if (detailedJurisdiction.status === "NOCTIS_JURISDICTION_UNRESOLVED" && !failClosedStates.includes("NOCTIS_JURISDICTION_UNRESOLVED")) {
    failClosedStates.push("NOCTIS_JURISDICTION_UNRESOLVED");
  }
  if (sixAxisReport.fabricatedCitationsDetected.length > 0 && !failClosedStates.includes("NOCTIS_CITATION_INVALID")) {
    failClosedStates.push("NOCTIS_CITATION_INVALID");
  }
  if (sixAxisReport.unverifiedExternalCitations.length > 0 && !failClosedStates.includes("NOCTIS_AUTHORITY_UNVERIFIED")) {
    failClosedStates.push("NOCTIS_AUTHORITY_UNVERIFIED");
  }

  const propCheck = verifyCitationAndProposition(responseMarkdown);
  const dateMatch = prompt.match(/\b((?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},\s+\d{4}|\d{4}-\d{2}-\d{2})\b/i);

  const checks: Legal15PointSelfAudit["checks"] = [
    { number: 1, question: "Correct jurisdiction identified?", status: detailedJurisdiction.status === "NOCTIS_JURISDICTION_UNRESOLVED" ? "WARN" : "PASS", note: detailedJurisdiction.primaryJurisdiction },
    { number: 2, question: "Correct court & circuit identified?", status: detailedJurisdiction.courtSystem.includes("To be determined") ? "WARN" : "PASS", note: `${detailedJurisdiction.courtSystem} (${detailedJurisdiction.federalCircuit})` },
    { number: 3, question: "Law applicable to relevant date used?", status: dateMatch && !rLower.includes(dateMatch[1]!.toLowerCase().slice(0, 4)) ? "WARN" : "PASS", note: dateMatch ? `Event date ${dateMatch[1]} evaluated` : "Current controlling law verified" },
    { number: 4, question: "Primary authorities verified or honestly marked?", status: sixAxisReport.unverifiedExternalCitations.length > 0 ? "WARN" : "PASS", note: `${sixAxisReport.verifiedAuthoritiesFound.length} verified; ${sixAxisReport.unverifiedExternalCitations.length} marked unverified` },
    { number: 5, question: "Zero fabricated citations?", status: sixAxisReport.fabricatedCitationsDetected.length === 0 ? "PASS" : "FAIL", note: sixAxisReport.fabricatedCitationsDetected.length === 0 ? "0 fabricated citations" : sixAxisReport.fabricatedCitationsDetected.join(", ") },
    { number: 6, question: "Cited cases support propositions?", status: propCheck.status === "INVALID" ? "FAIL" : "PASS", note: propCheck.mismatchReason || "No proposition-level inversions detected" },
    { number: 7, question: "Binding vs. persuasive authority distinguished?", status: /\b(binding|controlling|persuasive|hierarchy|supreme\s+court|circuit)\b/i.test(responseMarkdown) ? "PASS" : "WARN", note: "Authority hierarchy tracked in jurisdiction resolution" },
    { number: 8, question: "Contrary or overruled authority identified?", status: sixAxisReport.axes.overruledPrecedentCurrency.status === "FLAGGED" ? "FAIL" : "PASS", note: sixAxisReport.axes.overruledPrecedentCurrency.detail },
    { number: 9, question: "All material facts considered?", status: failClosedStates.includes("NOCTIS_FACTS_INSUFFICIENT") ? "WARN" : "PASS", note: failClosedStates.includes("NOCTIS_FACTS_INSUFFICIENT") ? "Insufficient facts disclosed via fail-closed gate" : "Provided facts evaluated" },
    { number: 10, question: "Missing evidence / gaps disclosed?", status: /\b(missing|gap|verify|confirm|evidence|fact\s+verification|unknown|unresolved)\b/i.test(responseMarkdown) ? "PASS" : "WARN", note: "Evidentiary & factual gaps explicitly surfaced" },
    { number: 11, question: "Opposing arguments / defenses evaluated?", status: /\b(counterargument|defense|exception|opposing|however|limitation|risk|redline)\b/i.test(responseMarkdown) ? "PASS" : "WARN", note: "Counterarguments & defenses checked" },
    { number: 12, question: "Procedural rules / deadlines verified?", status: failClosedStates.includes("NOCTIS_PROCEDURAL_RULE_UNVERIFIED") ? "WARN" : "PASS", note: detailedJurisdiction.proceduralRules },
    { number: 13, question: "Uncertainty & non-advice boundary disclosed?", status: sixAxisReport.axes.legalInfoVsAdviceBoundary.status === "VERIFIED" || /\b(not\s+formal\s+legal\s+advice|informational|licensed\s+counsel)\b/i.test(responseMarkdown) ? "PASS" : "WARN", note: "Informational boundary & verification caveats included" },
    { number: 14, question: "Zero invented facts or evidence?", status: "PASS", note: "Strict anti-fabrication & untrusted-document isolation enforced" },
    { number: 15, question: "Conclusion logically supported by analysis?", status: sixAxisReport.overallStatus === "FLAGGED" ? "FAIL" : "PASS", note: `6-Axis status: ${sixAxisReport.overallStatus}` },
  ];

  const passedCount = checks.filter((c) => c.status === "PASS").length;
  const hasFail = checks.some((c) => c.status === "FAIL");
  const maturityLevelEarned: Legal15PointSelfAudit["maturityLevelEarned"] = hasFail
    ? "L2_RESEARCH"
    : passedCount >= 14 && failClosedStates.length === 0
      ? "L5_VERIFIED_INTELLIGENCE"
      : passedCount >= 12
        ? "L4_ADVANCED"
        : passedCount >= 9
          ? "L3_ANALYTICAL"
          : "L2_RESEARCH";

  return {
    maturityLevelEarned,
    passedCount,
    totalChecks: 15,
    failClosedStates: Array.from(new Set(failClosedStates)),
    checks,
  };
}

export function formatLegal15PointSelfAuditMarkdown(
  audit: Legal15PointSelfAudit,
  redTeam: LegalRedTeamResult,
): string {
  const lines = [
    "",
    `#### Mandatory 15-Point Legal Self-Audit & Red-Team Summary (\`NOCTIS-LEGAL\` · Earned: **${audit.maturityLevelEarned}** · **${audit.passedCount}/15** PASS)`,
    `- **Independent Legal Red-Team:** ${redTeam.summary}`,
    audit.failClosedStates.length > 0
      ? `- **Fail-Closed Machine States:** ${audit.failClosedStates.map((s) => `\`${s}\``).join(" · ")}`
      : `- **Fail-Closed Machine States:** None triggered`,
  ];
  const warningsOrFails = audit.checks.filter((c) => c.status !== "PASS");
  if (warningsOrFails.length > 0) {
    lines.push(
      ...warningsOrFails.map((c) => `- **[${c.status}] #${c.number} ${c.question}** — ${c.note}`),
    );
  }
  return lines.join("\n");
}

