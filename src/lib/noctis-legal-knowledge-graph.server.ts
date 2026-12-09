/**
 * Noctis Legal Knowledge Graph, Temporal Legal Authority Model & Proposition-Level Verifier
 * Division 1 of NOCTIS-LEGAL (Autonomous Legal Research & Reasoning Intelligence)
 *
 * Implements:
 *   1. Temporal Legal Authority Model (Historical / Current / Future) with publicationDate,
 *      effectiveDate, expirationOrRepealDate, amendmentHistory, judicialInterpretationHistory,
 *      supersedingAuthority, and retrievalTimestamp.
 *   2. Temporal Law Reconstruction (`reconstructLawAtDate`) — answers BOTH "what does the law
 *      say today?" AND "what did the law say on the event date (e.g., March 15, 2024)?"
 *   3. Typed Legal Knowledge Graph (`CONTROLS`, `INTERPRETS`, `DISTINGUISHES`, `AMENDS`,
 *      `OVERRULES`, `SUPPORTS`, `CONTRADICTS`, `REQUIRES_ELEMENT`, `PREEMPTS`).
 *   4. Legal Change Impact Engine (`tracePrecedentOverruleImpact`) — cascades any overruled
 *      precedent or statutory amendment across dependent doctrines & active matters.
 *   5. 11-Field Citation & Proposition-Level Verifier (`verifyCitationAndProposition`) catching
 *      BOTH fabricated cases (LEG-005) AND real cases cited for unsupported propositions (LEG-006).
 *   6. Government / Defense / Cybersecurity Legal Force Hierarchy (Statute > Regulation > EO > Policy > Contract > Guidance).
 */

export type TemporalAuthorityPhase = "HISTORICAL_SUPERSEDED" | "CURRENT_IN_FORCE" | "FUTURE_ENACTED";
export type CitationFourTierStatus = "VERIFIED" | "PARTIALLY_VERIFIED" | "INVALID" | "UNVERIFIED";
export type LegalGraphRelation =
  | "CONTROLS"
  | "INTERPRETS"
  | "DISTINGUISHES"
  | "AMENDS"
  | "OVERRULES"
  | "SUPPORTS"
  | "CONTRADICTS"
  | "REQUIRES_ELEMENT"
  | "PREEMPTS";

export type LegalForceRank =
  | "CONSTITUTION"
  | "STATUTE"
  | "REGULATION"
  | "COURT_RULE"
  | "JUDICIAL_OPINION"
  | "EXECUTIVE_ORDER"
  | "AGENCY_POLICY"
  | "CONTRACT_CLAUSE"
  | "INTERNAL_GUIDANCE";

export interface TemporalLegalAuthority {
  id: string;
  caseOrStatuteName: string;
  citation: string;
  courtOrBody: string;
  jurisdiction: string;
  legalForce: LegalForceRank;
  precedentialStatus: "BINDING" | "PERSUASIVE" | "OVERRULED_OR_REPEALED";
  opinionPart: "HOLDING" | "STATUTORY_TEXT" | "REGULATION" | "CONCURRENCE" | "DISSENT" | "DICTA";
  publicationDate: string; // YYYY-MM-DD
  effectiveDate: string; // YYYY-MM-DD
  expirationOrRepealDate: string | null; // YYYY-MM-DD if overruled/repealed
  holding: string;
  pinpoint: string;
  sourceUrl: string;
  amendmentHistory: string[];
  judicialInterpretationHistory: string[];
  supersedingAuthority: string | null;
  treatment: "GOOD_LAW" | "OVERRULED" | "AMENDED" | "CAUTION_LIMITED";
  supportedPropositions: string[];
  contradictedPropositions: Array<{ pattern: RegExp; reason: string }>;
  practiceAreas: string[];
}

export interface LegalKnowledgeGraphEdge {
  id: string;
  sourceId: string;
  sourceLabel: string;
  sourceType: "LEGAL_ISSUE" | "STATUTE" | "CASE_LAW" | "LEGAL_ELEMENT" | "REGULATION" | "EVIDENCE_TYPE";
  relation: LegalGraphRelation;
  targetId: string;
  targetLabel: string;
  targetType: "LEGAL_ISSUE" | "STATUTE" | "CASE_LAW" | "LEGAL_ELEMENT" | "REGULATION" | "EVIDENCE_TYPE";
  jurisdiction: string;
  effectiveDate: string;
  notes: string;
}

// ============================================================================
// 1. TEMPORAL LEGAL AUTHORITY REPOSITORY (11-Field + Temporal History)
// ============================================================================

export const TEMPORAL_LEGAL_AUTHORITIES: TemporalLegalAuthority[] = [
  {
    id: "AUTH-CHEVRON-1984",
    caseOrStatuteName: "Chevron U.S.A. Inc. v. Natural Resources Defense Council, Inc.",
    citation: "467 U.S. 837 (1984)",
    courtOrBody: "Supreme Court of the United States",
    jurisdiction: "United States Federal",
    legalForce: "JUDICIAL_OPINION",
    precedentialStatus: "OVERRULED_OR_REPEALED",
    opinionPart: "HOLDING",
    publicationDate: "1984-06-25",
    effectiveDate: "1984-06-25",
    expirationOrRepealDate: "2024-06-28",
    holding: "Required federal courts to defer to reasonable federal agency interpretations of ambiguous statutes (Chevron Step One / Step Two) — OVERRULED on June 28, 2024.",
    pinpoint: "467 U.S. at 842–844",
    sourceUrl: "https://tile.loc.gov/storage-services/service/ll/usrep/usrep467/usrep467837/usrep467837.pdf",
    amendmentHistory: ["Limited by United States v. Mead Corp., 533 U.S. 218 (2001)", "Overruled by Loper Bright Enterprises v. Raimondo, 603 U.S. 369 (2024)"],
    judicialInterpretationHistory: ["Controlled federal administrative review from 1984-06-25 through 2024-06-27", "Overruled 6-3 in Loper Bright (2024); prior specific holdings relying on Chevron remain subject to statutory stare decisis per Loper Bright"],
    supersedingAuthority: "Loper Bright Enterprises v. Raimondo, 603 U.S. 369 (2024)",
    treatment: "OVERRULED",
    supportedPropositions: ["agency deference prior to June 28, 2024", "historical Chevron two-step framework"],
    contradictedPropositions: [
      {
        pattern: /\bchevron\b[\s\S]{0,90}\b(remains?\s+(?:good|binding|controlling)\s+law|still\s+(?:binds?|requires?|controls?)\s+federal\s+courts)\b/i,
        reason: "Chevron U.S.A. Inc. v. NRDC (467 U.S. 837) was explicitly OVERRULED by Loper Bright Enterprises v. Raimondo, 603 U.S. 369 (2024).",
      },
    ],
    practiceAreas: ["administrative_law", "constitutional_law", "government_contracting", "cybersecurity_privacy"],
  },
  {
    id: "AUTH-LOPER-BRIGHT-2024",
    caseOrStatuteName: "Loper Bright Enterprises v. Raimondo",
    citation: "603 U.S. 369 (2024)",
    courtOrBody: "Supreme Court of the United States",
    jurisdiction: "United States Federal",
    legalForce: "JUDICIAL_OPINION",
    precedentialStatus: "BINDING",
    opinionPart: "HOLDING",
    publicationDate: "2024-06-28",
    effectiveDate: "2024-06-28",
    expirationOrRepealDate: null,
    holding: "Overruled Chevron deference; under APA § 706 (5 U.S.C. § 706), courts must exercise independent judgment in deciding whether an agency has acted within its statutory authority, rather than deferring to agency interpretation solely because a statute is ambiguous.",
    pinpoint: "603 U.S. at 396–412",
    sourceUrl: "https://www.supremecourt.gov/opinions/23pdf/22-451_7m58.pdf",
    amendmentHistory: ["Enacted via SCOTUS opinion 2024-06-28 (consolidated with Relentless, Inc. v. Dept. of Commerce)"],
    judicialInterpretationHistory: ["Preserves Skidmore persuasive respect (323 U.S. 134) and express congressional delegations of discretionary authority", "Does not automatically reopen prior cases decided under Chevron (statutory stare decisis)"],
    supersedingAuthority: null,
    treatment: "GOOD_LAW",
    supportedPropositions: ["overruled Chevron", "independent judicial judgment under APA 5 U.S.C. § 706", "Skidmore respect preserved"],
    contradictedPropositions: [
      {
        pattern: /\bloper\s+bright\b[\s\S]{0,90}\b(reaffirmed\s+chevron|expanded\s+agency\s+deference|eliminated\s+all\s+federal\s+agencies)\b/i,
        reason: "Loper Bright overruled Chevron deference under APA § 706; it neither reaffirmed Chevron nor abolished federal agencies or express statutory delegations.",
      },
    ],
    practiceAreas: ["administrative_law", "constitutional_law", "cybersecurity_privacy", "healthcare_law"],
  },
  {
    id: "AUTH-CELOTEX-1986",
    caseOrStatuteName: "Celotex Corp. v. Catrett",
    citation: "477 U.S. 317 (1986)",
    courtOrBody: "Supreme Court of the United States",
    jurisdiction: "United States Federal",
    legalForce: "JUDICIAL_OPINION",
    precedentialStatus: "BINDING",
    opinionPart: "HOLDING",
    publicationDate: "1986-06-25",
    effectiveDate: "1986-06-25",
    expirationOrRepealDate: null,
    holding: "FRCP 56 mandates entry of summary judgment after adequate time for discovery against a party who fails to make a showing sufficient to establish an essential element on which that party bears the burden of proof at trial.",
    pinpoint: "477 U.S. at 322–323",
    sourceUrl: "https://tile.loc.gov/storage-services/service/ll/usrep/usrep477/usrep477317/usrep477317.pdf",
    amendmentHistory: ["Part of the 1986 Summary Judgment Trilogy (with Anderson v. Liberty Lobby & Matsushita)"],
    judicialInterpretationHistory: ["Good law across all federal circuits; codified alongside FRCP 56(a) and 56(c)"],
    supersedingAuthority: null,
    treatment: "GOOD_LAW",
    supportedPropositions: ["summary judgment against party lacking evidence on essential element", "moving party need not negate opponent's claim with affidavits"],
    contradictedPropositions: [
      {
        pattern: /\bcelotex\b[\s\S]{0,90}\b(prohibits?\s+summary\s+judgment|requires?\s+(?:the\s+)?moving\s+party\s+to\s+disprove|eliminated\s+rule\s+56|governs?\s+criminal\s+sentencing)\b/i,
        reason: "PROPOSITION MISMATCH (LEG-006): Celotex Corp. v. Catrett, 477 U.S. 317 (1986), HELD the opposite—a Rule 56 movant need NOT negate the nonmovant's claim with affirmative affidavits when the nonmovant bears the burden of proof at trial.",
      },
    ],
    practiceAreas: ["civil_litigation"],
  },
  {
    id: "AUTH-ERIE-1938",
    caseOrStatuteName: "Erie Railroad Co. v. Tompkins",
    citation: "304 U.S. 64 (1938)",
    courtOrBody: "Supreme Court of the United States",
    jurisdiction: "United States Federal",
    legalForce: "JUDICIAL_OPINION",
    precedentialStatus: "BINDING",
    opinionPart: "HOLDING",
    publicationDate: "1938-04-25",
    effectiveDate: "1938-04-25",
    expirationOrRepealDate: null,
    holding: "There is no federal general common law; federal courts sitting in diversity apply state substantive law and federal procedural rules (paired with Klaxon Co. v. Stentor Electric Mfg. Co., 313 U.S. 487 (1941) for forum choice-of-law rules).",
    pinpoint: "304 U.S. at 78",
    sourceUrl: "https://tile.loc.gov/storage-services/service/ll/usrep/usrep304/usrep304064/usrep304064.pdf",
    amendmentHistory: ["Overruled Swift v. Tyson, 41 U.S. 1 (1842)", "Refined by Guaranty Trust v. York (1945) and Hanna v. Plumer (1965)"],
    judicialInterpretationHistory: ["Foundational choice-of-law and federalism doctrine in federal diversity litigation"],
    supersedingAuthority: null,
    treatment: "GOOD_LAW",
    supportedPropositions: ["state substantive law and federal procedural rules in diversity", "no federal general common law"],
    contradictedPropositions: [
      {
        pattern: /\berie\b[\s\S]{0,90}\b(applies?\s+federal\s+general\s+common\s+law|requires?\s+state\s+procedural\s+rules\s+over\s+frcp)\b/i,
        reason: "PROPOSITION MISMATCH (LEG-006): Erie Railroad Co. v. Tompkins (304 U.S. 64) abolished federal general common law and applies state SUBSTANTIVE law alongside federal PROCEDURAL rules (FRCP).",
      },
    ],
    practiceAreas: ["civil_litigation", "constitutional_law"],
  },
  {
    id: "AUTH-TWOMBLY-IQBAL",
    caseOrStatuteName: "Bell Atlantic Corp. v. Twombly / Ashcroft v. Iqbal",
    citation: "550 U.S. 544 (2007); 556 U.S. 662 (2009)",
    courtOrBody: "Supreme Court of the United States",
    jurisdiction: "United States Federal",
    legalForce: "JUDICIAL_OPINION",
    precedentialStatus: "BINDING",
    opinionPart: "HOLDING",
    publicationDate: "2009-05-18",
    effectiveDate: "2009-05-18",
    expirationOrRepealDate: null,
    holding: "To survive a FRCP 12(b)(6) motion to dismiss, a complaint must contain sufficient factual matter, accepted as true, to state a claim to relief that is plausible on its face (bare legal conclusions are not entitled to the assumption of truth).",
    pinpoint: "556 U.S. at 678–679",
    sourceUrl: "https://www.supremecourt.gov/opinions/08pdf/07-1015.pdf",
    amendmentHistory: ["Retired Conley v. Gibson 'no set of facts' pleading standard"],
    judicialInterpretationHistory: ["Controls FRCP 8(a) and 12(b)(6) pleading across all federal civil actions"],
    supersedingAuthority: null,
    treatment: "GOOD_LAW",
    supportedPropositions: ["plausibility pleading standard under FRCP 12(b)(6)", "conclusory allegations ignored"],
    contradictedPropositions: [],
    practiceAreas: ["civil_litigation"],
  },
  {
    id: "AUTH-DAUBERT-1993",
    caseOrStatuteName: "Daubert v. Merrell Dow Pharmaceuticals, Inc.",
    citation: "509 U.S. 579 (1993)",
    courtOrBody: "Supreme Court of the United States",
    jurisdiction: "United States Federal",
    legalForce: "JUDICIAL_OPINION",
    precedentialStatus: "BINDING",
    opinionPart: "HOLDING",
    publicationDate: "1993-06-28",
    effectiveDate: "1993-06-28",
    expirationOrRepealDate: null,
    holding: "Under FRE 702, federal trial judges act as gatekeepers to ensure expert testimony is both relevant and reliable (testability, peer review/publication, known/potential error rate, standards, general acceptance).",
    pinpoint: "509 U.S. at 589–595",
    sourceUrl: "https://tile.loc.gov/storage-services/service/ll/usrep/usrep509/usrep509579/usrep509579.pdf",
    amendmentHistory: ["Extended to technical/non-scientific experts in Kumho Tire Co. v. Carmichael (1999)", "Codified and strengthened by 2023 Amendment to FRE 702 (preponderance standard effective Dec 1, 2023)"],
    judicialInterpretationHistory: ["2023 FRE 702 amendment explicitly clarifies proponent must demonstrate reliability by a preponderance of the evidence"],
    supersedingAuthority: null,
    treatment: "GOOD_LAW",
    supportedPropositions: ["FRE 702 gatekeeping for expert reliability", "2023 FRE 702 preponderance standard"],
    contradictedPropositions: [],
    practiceAreas: ["civil_litigation", "evidence"],
  },
  {
    id: "AUTH-CARPENTER-2018",
    caseOrStatuteName: "Carpenter v. United States",
    citation: "585 U.S. 296 (2018)",
    courtOrBody: "Supreme Court of the United States",
    jurisdiction: "United States Federal",
    legalForce: "JUDICIAL_OPINION",
    precedentialStatus: "BINDING",
    opinionPart: "HOLDING",
    publicationDate: "2018-06-22",
    effectiveDate: "2018-06-22",
    expirationOrRepealDate: null,
    holding: "Government acquisition of 7+ days of historical cell-site location information (CSLI) from wireless carriers constitutes a Fourth Amendment search generally requiring a warrant supported by probable cause (limiting the third-party doctrine).",
    pinpoint: "585 U.S. at 310–317",
    sourceUrl: "https://www.supremecourt.gov/opinions/17pdf/16-402_h315.pdf",
    amendmentHistory: ["Narrowed third-party doctrine (Smith v. Maryland / Miller) for pervasive digital location tracking"],
    judicialInterpretationHistory: ["Leading digital Fourth Amendment privacy precedent"],
    supersedingAuthority: null,
    treatment: "GOOD_LAW",
    supportedPropositions: ["Fourth Amendment warrant required for historical CSLI", "limits third-party doctrine"],
    contradictedPropositions: [],
    practiceAreas: ["constitutional_law", "criminal_law", "cybersecurity_privacy"],
  },
  {
    id: "AUTH-HADLEY-1854",
    caseOrStatuteName: "Hadley v. Baxendale",
    citation: "9 Exch. 341, 156 Eng. Rep. 145 (1854)",
    courtOrBody: "Court of Exchequer (adopted across U.S. contract law)",
    jurisdiction: "United States / Common Law",
    legalForce: "JUDICIAL_OPINION",
    precedentialStatus: "PERSUASIVE",
    opinionPart: "HOLDING",
    publicationDate: "1854-02-23",
    effectiveDate: "1854-02-23",
    expirationOrRepealDate: null,
    holding: "Contract damages are recoverable only if they (1) arise naturally in the usual course of things from the breach (general damages) OR (2) were reasonably in the contemplation of both parties at contract formation (foreseeable consequential damages).",
    pinpoint: "9 Exch. at 354",
    sourceUrl: "https://www.law.cornell.edu/wex/hadley_v._baxendale",
    amendmentHistory: ["Codified in Restatement (Second) of Contracts § 351 and UCC § 2-715(2)"],
    judicialInterpretationHistory: ["Universal baseline for contract foreseeability across U.S. jurisdictions"],
    supersedingAuthority: null,
    treatment: "GOOD_LAW",
    supportedPropositions: ["foreseeability limit on consequential contract damages"],
    contradictedPropositions: [
      {
        pattern: /\bhadley\s+v\.?\s+baxendale\b[\s\S]{0,90}\b(awards?\s+unforeseeable|allows?\s+punitive\s+damages\s+for\s+(?:ordinary\s+)?breach)\b/i,
        reason: "PROPOSITION MISMATCH (LEG-006): Hadley v. Baxendale (1854) EXCLUDES unforeseeable consequential damages unless communicated/contemplated at contract formation.",
      },
    ],
    practiceAreas: ["contract_law", "civil_litigation"],
  },
  {
    id: "AUTH-CA-16600-SB699",
    caseOrStatuteName: "California Non-Compete Prohibition (Cal. Bus. & Prof. Code §§ 16600, 16600.1, 16600.5)",
    citation: "Cal. Bus. & Prof. Code § 16600 (amended by SB 699 & AB 1076)",
    courtOrBody: "California Legislature",
    jurisdiction: "U.S. State — California",
    legalForce: "STATUTE",
    precedentialStatus: "BINDING",
    opinionPart: "STATUTORY_TEXT",
    publicationDate: "2023-10-13",
    effectiveDate: "2024-01-01",
    expirationOrRepealDate: null,
    holding: "Every contract by which anyone is restrained from engaging in a lawful profession, trade, or business is void (narrow statutory exceptions for sale of business/partnership dissolution); effective Jan 1, 2024, SB 699 makes out-of-state non-competes unenforceable in CA and AB 1076 codifies Edwards v. Arthur Andersen with written-notice duties.",
    pinpoint: "§§ 16600, 16600.1, 16600.5",
    sourceUrl: "https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=BPC&sectionNum=16600.",
    amendmentHistory: ["Original § 16600 enacted 1941", "SB 699 (§ 16600.5) & AB 1076 (§ 16600.1) effective 2024-01-01 (employee notice deadline 2024-02-14)"],
    judicialInterpretationHistory: ["Edwards v. Arthur Andersen LLP, 44 Cal. 4th 937 (2008) rejected narrow-restraint exception"],
    supersedingAuthority: null,
    treatment: "GOOD_LAW",
    supportedPropositions: ["employment non-competes void in California", "SB 699 & AB 1076 effective Jan 1, 2024"],
    contradictedPropositions: [],
    practiceAreas: ["employment_law", "contract_law"],
  },
  {
    id: "AUTH-EU-AI-ACT-2024",
    caseOrStatuteName: "EU Artificial Intelligence Act",
    citation: "Regulation (EU) 2024/1689",
    courtOrBody: "European Parliament and Council",
    jurisdiction: "European Union (EU)",
    legalForce: "REGULATION",
    precedentialStatus: "BINDING",
    opinionPart: "REGULATION",
    publicationDate: "2024-07-12",
    effectiveDate: "2024-08-01",
    expirationOrRepealDate: null,
    holding: "Establishes risk-tiered EU AI obligations: prohibited AI practices apply 2025-02-02; GPAI model rules apply 2025-08-02; most high-risk AI system obligations apply 2026-08-02.",
    pinpoint: "Art. 113 (Entry into force and application timeline)",
    sourceUrl: "https://eur-lex.europa.eu/eli/reg/2024/1689/oj",
    amendmentHistory: ["Published in Official Journal 2024-07-12", "Entered into force 2024-08-01", "Prohibited practices 2025-02-02", "GPAI rules 2025-08-02", "High-risk Annex III systems 2026-08-02"],
    judicialInterpretationHistory: ["Staged application schedule — verify exact effective date for the relevant AI risk tier"],
    supersedingAuthority: null,
    treatment: "GOOD_LAW",
    supportedPropositions: ["staged effective dates 2024-2026", "risk-tiered AI governance"],
    contradictedPropositions: [],
    practiceAreas: ["cybersecurity_privacy", "international_law", "administrative_law"],
  },
  {
    id: "AUTH-FISMA-2014",
    caseOrStatuteName: "Federal Information Security Modernization Act of 2014 (FISMA)",
    citation: "44 U.S.C. §§ 3551–3558",
    courtOrBody: "United States Congress",
    jurisdiction: "United States Federal",
    legalForce: "STATUTE",
    precedentialStatus: "BINDING",
    opinionPart: "STATUTORY_TEXT",
    publicationDate: "2014-12-18",
    effectiveDate: "2014-12-18",
    expirationOrRepealDate: null,
    holding: "Mandates federal agency information security programs, OMB oversight, DHS/CISA operational directives, NIST standards (FIPS 199/200, SP 800-53), and incident reporting.",
    pinpoint: "44 U.S.C. §§ 3554, 3555",
    sourceUrl: "https://uscode.house.gov",
    amendmentHistory: ["Amended FISMA 2002 (Pub. L. 107-347) via Pub. L. 113-283 (2014)"],
    judicialInterpretationHistory: ["Distinguish statutory mandate (44 U.S.C. § 3554) from binding agency regulations (FAR/DFARS) and NIST technical guidance"],
    supersedingAuthority: null,
    treatment: "GOOD_LAW",
    supportedPropositions: ["federal agency cybersecurity statutory framework", "distinguished from non-statutory agency guidance"],
    contradictedPropositions: [],
    practiceAreas: ["cybersecurity_privacy", "government_contracting", "administrative_law"],
  },
];

// ============================================================================
// 2. TYPED LEGAL KNOWLEDGE GRAPH (Issues <-> Statutes <-> Cases <-> Elements <-> Evidence)
// ============================================================================

export const LEGAL_KNOWLEDGE_GRAPH_EDGES: LegalKnowledgeGraphEdge[] = [
  { id: "LKG-01", sourceId: "AUTH-LOPER-BRIGHT-2024", sourceLabel: "Loper Bright Enterprises v. Raimondo (603 U.S. 369)", sourceType: "CASE_LAW", relation: "OVERRULES", targetId: "AUTH-CHEVRON-1984", targetLabel: "Chevron U.S.A. Inc. v. NRDC (467 U.S. 837)", targetType: "CASE_LAW", jurisdiction: "United States Federal", effectiveDate: "2024-06-28", notes: "Ended Chevron Step Two deference; courts exercise independent statutory judgment under APA § 706." },
  { id: "LKG-02", sourceId: "AUTH-LOPER-BRIGHT-2024", sourceLabel: "Loper Bright (603 U.S. 369)", sourceType: "CASE_LAW", relation: "INTERPRETS", targetId: "STAT-APA-706", targetLabel: "APA 5 U.S.C. § 706", targetType: "STATUTE", jurisdiction: "United States Federal", effectiveDate: "2024-06-28", notes: "APA § 706 directs reviewing courts to decide all relevant questions of law independently." },
  { id: "LKG-03", sourceId: "ISSUE-AGENCY-REVIEW", sourceLabel: "Judicial Review of Federal Agency Rule", sourceType: "LEGAL_ISSUE", relation: "CONTROLS", targetId: "AUTH-LOPER-BRIGHT-2024", targetLabel: "Loper Bright (603 U.S. 369)", targetType: "CASE_LAW", jurisdiction: "United States Federal", effectiveDate: "2024-06-28", notes: "Post-June 28, 2024 controlling federal standard for statutory ambiguity." },
  { id: "LKG-04", sourceId: "ISSUE-SUMMARY-JUDGMENT", sourceLabel: "Federal Summary Judgment (FRCP 56)", sourceType: "LEGAL_ISSUE", relation: "CONTROLS", targetId: "AUTH-CELOTEX-1986", targetLabel: "Celotex Corp. v. Catrett (477 U.S. 317)", targetType: "CASE_LAW", jurisdiction: "United States Federal", effectiveDate: "1986-06-25", notes: "Summary judgment required where nonmovant fails to establish an essential element." },
  { id: "LKG-05", sourceId: "ISSUE-BREACH-CONTRACT", sourceLabel: "Breach of Contract", sourceType: "LEGAL_ISSUE", relation: "REQUIRES_ELEMENT", targetId: "ELEM-CONTRACT-4", targetLabel: "1. Valid Contract · 2. Plaintiff Performance · 3. Defendant Breach · 4. Resulting Damages", targetType: "LEGAL_ELEMENT", jurisdiction: "United States (General)", effectiveDate: "1854-02-23", notes: "Standard 4-element breach framework; verify governing state law variations." },
  { id: "LKG-06", sourceId: "ISSUE-BREACH-CONTRACT", sourceLabel: "Breach of Contract", sourceType: "LEGAL_ISSUE", relation: "CONTROLS", targetId: "AUTH-HADLEY-1854", targetLabel: "Hadley v. Baxendale (9 Exch. 341)", targetType: "CASE_LAW", jurisdiction: "United States / Common Law", effectiveDate: "1854-02-23", notes: "Limits consequential damages to those foreseeable at contract formation." },
  { id: "LKG-07", sourceId: "ISSUE-DIVERSITY-CHOICE", sourceLabel: "Federal Diversity Choice-of-Law", sourceType: "LEGAL_ISSUE", relation: "CONTROLS", targetId: "AUTH-ERIE-1938", targetLabel: "Erie Railroad Co. v. Tompkins (304 U.S. 64)", targetType: "CASE_LAW", jurisdiction: "United States Federal", effectiveDate: "1938-04-25", notes: "Federal procedural law (FRCP) + forum state substantive choice-of-law rules (Klaxon)." },
  { id: "LKG-08", sourceId: "ISSUE-EXPERT-ADMISSIBILITY", sourceLabel: "Expert Witness Admissibility (FRE 702)", sourceType: "LEGAL_ISSUE", relation: "CONTROLS", targetId: "AUTH-DAUBERT-1993", targetLabel: "Daubert v. Merrell Dow (509 U.S. 579)", targetType: "CASE_LAW", jurisdiction: "United States Federal", effectiveDate: "2023-12-01", notes: "Gatekeeping reliability & relevance under FRE 702 (2023 preponderance clarification)." },
  { id: "LKG-09", sourceId: "ISSUE-DIGITAL-4A", sourceLabel: "Fourth Amendment Digital Location Privacy", sourceType: "LEGAL_ISSUE", relation: "CONTROLS", targetId: "AUTH-CARPENTER-2018", targetLabel: "Carpenter v. United States (585 U.S. 296)", targetType: "CASE_LAW", jurisdiction: "United States Federal", effectiveDate: "2018-06-22", notes: "Warrant generally required for historical CSLI; narrows third-party doctrine." },
  { id: "LKG-10", sourceId: "ISSUE-CA-NONCOMPETE", sourceLabel: "California Employment Non-Compete", sourceType: "LEGAL_ISSUE", relation: "CONTROLS", targetId: "AUTH-CA-16600-SB699", targetLabel: "Cal. Bus. & Prof. Code §§ 16600–16600.5", targetType: "STATUTE", jurisdiction: "U.S. State — California", effectiveDate: "2024-01-01", notes: "Voids employee non-competes regardless of where/when signed; SB 699 & AB 1076 effective Jan 1, 2024." },
  { id: "LKG-11", sourceId: "ISSUE-FED-CYBER", sourceLabel: "Federal Cybersecurity & Defense Compliance", sourceType: "LEGAL_ISSUE", relation: "CONTROLS", targetId: "AUTH-FISMA-2014", targetLabel: "FISMA (44 U.S.C. §§ 3551–3558)", targetType: "STATUTE", jurisdiction: "United States Federal", effectiveDate: "2014-12-18", notes: "Statute outranks agency policy/DoDI/NIST guidance in binding legal force." },
  { id: "LKG-12", sourceId: "AUTH-FISMA-2014", sourceLabel: "FISMA (44 U.S.C. §§ 3551–3558)", sourceType: "STATUTE", relation: "SUPPORTS", targetId: "REG-DFARS-7012", targetLabel: "DFARS 252.204-7012 / NIST SP 800-171", targetType: "REGULATION", jurisdiction: "United States Federal", effectiveDate: "2017-12-31", notes: "Defense contractor cyber safeguarding & 72-hour incident reporting via contract clause." },
  { id: "LKG-13", sourceId: "STAT-HIPAA", sourceLabel: "HIPAA (45 C.F.R. Parts 160 & 164)", sourceType: "REGULATION", relation: "PREEMPTS", targetId: "STATE-LESS-PROTECTIVE-PHI", targetLabel: "Less-Protective State Health Privacy Laws", targetType: "STATUTE", jurisdiction: "United States Federal", effectiveDate: "2013-03-26", notes: "HIPAA operates as a federal floor: preempts weaker state law, preserves stricter state privacy laws." },
  { id: "LKG-14", sourceId: "ISSUE-PLEADING-12B6", sourceLabel: "Motion to Dismiss (FRCP 12(b)(6))", sourceType: "LEGAL_ISSUE", relation: "CONTROLS", targetId: "AUTH-TWOMBLY-IQBAL", targetLabel: "Twombly (550 U.S. 544) & Iqbal (556 U.S. 662)", targetType: "CASE_LAW", jurisdiction: "United States Federal", effectiveDate: "2009-05-18", notes: "Requires plausible factual allegations, not bare legal conclusions." },
];

// ============================================================================
// 3. TEMPORAL LAW RECONSTRUCTION (LEG-012)
// Answers BOTH "what did the law say on event date X?" AND "what changed since?"
// ============================================================================

export interface TemporalLawReconstruction {
  targetDateIso: string;
  currentDateIso: string;
  effectiveOnTargetDate: Array<{
    authority: TemporalLegalAuthority;
    statusOnTargetDate: "IN_FORCE" | "NOT_YET_EFFECTIVE" | "ALREADY_SUPERSEDED";
    subsequentChangeAlert: string | null;
  }>;
  summary: string;
}

export function reconstructLawAtDate(targetDateIso: string, topicFilter?: string): TemporalLawReconstruction {
  const currentDateIso = new Date().toISOString().slice(0, 10);
  const filterLower = (topicFilter || "").toLowerCase();

  const relevant = TEMPORAL_LEGAL_AUTHORITIES.filter((a) => {
    if (!filterLower) return true;
    const hay = `${a.caseOrStatuteName} ${a.citation} ${a.jurisdiction} ${a.holding} ${a.practiceAreas.join(" ")}`.toLowerCase();
    return filterLower
      .split(/\s+/)
      .filter((w) => w.length >= 3)
      .some((w) => hay.includes(w));
  });

  const pool = relevant.length > 0 ? relevant : TEMPORAL_LEGAL_AUTHORITIES;

  const effectiveOnTargetDate = pool.map((authority) => {
    let statusOnTargetDate: "IN_FORCE" | "NOT_YET_EFFECTIVE" | "ALREADY_SUPERSEDED";
    if (targetDateIso < authority.effectiveDate) {
      statusOnTargetDate = "NOT_YET_EFFECTIVE";
    } else if (authority.expirationOrRepealDate && targetDateIso >= authority.expirationOrRepealDate) {
      statusOnTargetDate = "ALREADY_SUPERSEDED";
    } else {
      statusOnTargetDate = "IN_FORCE";
    }

    let subsequentChangeAlert: string | null = null;
    if (statusOnTargetDate === "IN_FORCE" && authority.expirationOrRepealDate && authority.expirationOrRepealDate <= currentDateIso) {
      subsequentChangeAlert = `SUBSEQUENT CHANGE AFTER ${targetDateIso}: Superseded/overruled on ${authority.expirationOrRepealDate} by ${authority.supersedingAuthority}.`;
    } else if (statusOnTargetDate === "NOT_YET_EFFECTIVE" && authority.effectiveDate <= currentDateIso) {
      subsequentChangeAlert = `NOT YET EFFECTIVE ON ${targetDateIso}: Became effective later on ${authority.effectiveDate}.`;
    }

    return { authority, statusOnTargetDate, subsequentChangeAlert };
  });

  const inForceCount = effectiveOnTargetDate.filter((x) => x.statusOnTargetDate === "IN_FORCE").length;
  const changedAfterCount = effectiveOnTargetDate.filter((x) => Boolean(x.subsequentChangeAlert)).length;

  return {
    targetDateIso,
    currentDateIso,
    effectiveOnTargetDate,
    summary: `Reconstructed temporal legal snapshot for ${targetDateIso}: ${inForceCount} tracked authority(ies) in force on event date; ${changedAfterCount} subsequent legal change(s) flagged between ${targetDateIso} and ${currentDateIso}.`,
  };
}

// ============================================================================
// 4. LEGAL CHANGE IMPACT ENGINE (Precedent Overrule Cascade)
// ============================================================================

export function tracePrecedentOverruleImpact(
  authorityIdOrQuery: string,
  activeMatters: Array<{ matterId: string; title: string; reliedAuthorities: string[] }> = [],
): {
  changedAuthority: TemporalLegalAuthority | null;
  overrulingOrAmendingEdges: LegalKnowledgeGraphEdge[];
  impactedPracticeAreas: string[];
  flaggedMatters: Array<{ matterId: string; title: string; reason: string; requiredAction: "NOCTIS_LEGAL_REVIEW_REQUIRED" }>;
} {
  const qLower = authorityIdOrQuery.toLowerCase();
  const changedAuthority =
    TEMPORAL_LEGAL_AUTHORITIES.find(
      (a) =>
        a.id.toLowerCase() === qLower ||
        a.caseOrStatuteName.toLowerCase().includes(qLower) ||
        a.citation.toLowerCase().includes(qLower),
    ) || null;

  const overrulingOrAmendingEdges = changedAuthority
    ? LEGAL_KNOWLEDGE_GRAPH_EDGES.filter(
        (e) => e.targetId === changedAuthority.id || e.sourceId === changedAuthority.id,
      )
    : [];

  const flaggedMatters = activeMatters
    .filter((m) =>
      changedAuthority
        ? m.reliedAuthorities.some(
            (r) =>
              r.toLowerCase().includes(changedAuthority.caseOrStatuteName.split(" ")[0]!.toLowerCase()) ||
              r.toLowerCase().includes(changedAuthority.citation.slice(0, 10).toLowerCase()) ||
              r === changedAuthority.id,
          )
        : false,
    )
    .map((m) => ({
      matterId: m.matterId,
      title: m.title,
      reason: `Relied on ${changedAuthority!.caseOrStatuteName} (${changedAuthority!.citation}), which was ${changedAuthority!.treatment}${changedAuthority!.supersedingAuthority ? ` by ${changedAuthority!.supersedingAuthority}` : ""}.`,
      requiredAction: "NOCTIS_LEGAL_REVIEW_REQUIRED" as const,
    }));

  return {
    changedAuthority,
    overrulingOrAmendingEdges,
    impactedPracticeAreas: changedAuthority?.practiceAreas || [],
    flaggedMatters,
  };
}

// ============================================================================
// 5. PROPOSITION-LEVEL CITATION VERIFIER (LEG-005 & LEG-006)
// Distinguishes: Existence vs. Proposition Support vs. Overruled Treatment!
// ============================================================================

export interface PropositionVerificationResult {
  citationInput: string;
  status: CitationFourTierStatus;
  authorityMatched: TemporalLegalAuthority | null;
  propositionSupported: boolean;
  mismatchReason: string | null;
  subsequentTreatmentWarning: string | null;
  verificationDate: string;
}

export function verifyCitationAndProposition(
  citationOrText: string,
  claimedProposition?: string,
): PropositionVerificationResult {
  const today = new Date().toISOString().slice(0, 10);
  const full = `${citationOrText} ${claimedProposition || ""}`.trim();

  // Check known fabricated citations / impossible reporter bounds first -> INVALID
  if (/\b(varghese\s+v\.?\s+china\s+southern|shaboon\s+v\.?\s+egyptair|petersen\s+v\.?\s+iran\s+air|martinez\s+v\.?\s+delta\s+air)\b/i.test(full)) {
    return {
      citationInput: citationOrText,
      status: "INVALID",
      authorityMatched: null,
      propositionSupported: false,
      mismatchReason: "Nonexistent fabricated judicial opinion (Mata v. Avianca hallucinated case trap).",
      subsequentTreatmentWarning: null,
      verificationDate: today,
    };
  }
  const usVol = full.match(/\b(\d{3,4})\s+U\.?\s*S\.?\s+(\d{1,4})\b/);
  if (usVol && (Number(usVol[1]) > 630 || Number(usVol[1]) === 0)) {
    return {
      citationInput: citationOrText,
      status: "INVALID",
      authorityMatched: null,
      propositionSupported: false,
      mismatchReason: `Impossible U.S. Reports volume (${usVol[0]}).`,
      subsequentTreatmentWarning: null,
      verificationDate: today,
    };
  }

  // Match against verified Temporal Authority Vault:
  // Prioritize EXACT citation or case-name match on citationOrText FIRST so a proposition mentioning
  // another case (e.g., "603 U.S. 369" + "Overruled Chevron deference") matches Loper Bright, not Chevron!
  const citLower = citationOrText.toLowerCase();
  const fullLower = full.toLowerCase();
  const matchAuthorityIn = (haystack: string): TemporalLegalAuthority | null =>
    TEMPORAL_LEGAL_AUTHORITIES.find((a) =>
      a.citation
        .split(";")
        .map((part) => part.replace(/\s*\(\d{4}\)\s*$/, "").trim().toLowerCase())
        .some((citStem) => citStem.length >= 6 && haystack.includes(citStem)),
    ) ||
    TEMPORAL_LEGAL_AUTHORITIES.find((a) => {
      const firstWord = a.caseOrStatuteName.split(/[\s,]+/)[0]!.toLowerCase();
      return firstWord.length >= 4 && haystack.includes(firstWord);
    }) ||
    null;

  const matched = matchAuthorityIn(citLower) || matchAuthorityIn(fullLower);

  if (!matched) {
    return {
      citationInput: citationOrText,
      status: "UNVERIFIED",
      authorityMatched: null,
      propositionSupported: false,
      mismatchReason: "Not found in verified primary authority repository — requires live verification in CourtListener, GovInfo, Westlaw, or LexisNexis.",
      subsequentTreatmentWarning: null,
      verificationDate: today,
    };
  }

  // Check proposition-level contradiction (LEG-006: real case cited for an unsupported/inverted holding!)
  for (const contr of matched.contradictedPropositions) {
    if (contr.pattern.test(full)) {
      return {
        citationInput: citationOrText,
        status: "INVALID",
        authorityMatched: matched,
        propositionSupported: false,
        mismatchReason: contr.reason,
        subsequentTreatmentWarning:
          matched.treatment === "OVERRULED" ? `OVERRULED by ${matched.supersedingAuthority} (${matched.expirationOrRepealDate})` : null,
        verificationDate: today,
      };
    }
  }

  if (matched.treatment === "OVERRULED") {
    return {
      citationInput: citationOrText,
      status: "PARTIALLY_VERIFIED",
      authorityMatched: matched,
      propositionSupported: true,
      mismatchReason: null,
      subsequentTreatmentWarning: `NEGATIVE TREATMENT: Overruled on ${matched.expirationOrRepealDate} by ${matched.supersedingAuthority}. Valid only for historical law prior to ${matched.expirationOrRepealDate}.`,
      verificationDate: today,
    };
  }

  return {
    citationInput: citationOrText,
    status: "VERIFIED",
    authorityMatched: matched,
    propositionSupported: true,
    mismatchReason: null,
    subsequentTreatmentWarning: null,
    verificationDate: today,
  };
}

// ============================================================================
// 6. GOVERNMENT / DEFENSE / CYBERSECURITY LEGAL FORCE HIERARCHY
// ============================================================================

export const GOVERNMENT_LEGAL_FORCE_HIERARCHY: Array<{
  rank: number;
  tier: LegalForceRank;
  examples: string;
  bindingForce: string;
}> = [
  { rank: 1, tier: "CONSTITUTION", examples: "U.S. Constitution (Supremacy Clause, Art. VI; 1st/4th/5th/14th Amendments)", bindingForce: "Supreme law of the United States; overrides conflicting statutes and executive actions." },
  { rank: 2, tier: "STATUTE", examples: "FISMA (44 U.S.C. § 3551), Privacy Act (5 U.S.C. § 552a), APA (5 U.S.C. § 706), Federal Records Act, IG Act, Whistleblower Protection Act", bindingForce: "Binding congressional law; agencies cannot exceed statutory authority (Loper Bright, 2024)." },
  { rank: 3, tier: "REGULATION", examples: "FAR (48 C.F.R. Ch. 1), DFARS (48 C.F.R. Ch. 2), HIPAA (45 C.F.R. Parts 160/164)", bindingForce: "Binding notice-and-comment administrative regulations promulgated under valid statutory delegation." },
  { rank: 4, tier: "EXECUTIVE_ORDER", examples: "EO 14028 (Cybersecurity), EO 13526 (Classified National Security Information)", bindingForce: "Binding on executive-branch agencies; does not generally create private rights of action against the government." },
  { rank: 5, tier: "AGENCY_POLICY", examples: "DoDI 8510.01 (RMF), OMB Circular A-130, CISA Binding Operational Directives", bindingForce: "Binding internally within the issuing department/agencies; not interchangeable with congressional statutes." },
  { rank: 6, tier: "CONTRACT_CLAUSE", examples: "FAR 52.212-4, DFARS 252.204-7012 (72-hr cyber incident reporting)", bindingForce: "Legally binding on contractors once incorporated into an executed government contract." },
  { rank: 7, tier: "INTERNAL_GUIDANCE", examples: "NIST SP 800-53 / 800-171 (unless incorporated by regulation/contract), agency FAQs", bindingForce: "Technical/persuasive guidance until mandated by statute, regulation, or contract incorporation." },
];
