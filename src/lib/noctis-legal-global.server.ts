/**
 * NOCTIS-LEGAL: GLOBAL / UNIVERSAL LEGAL INTELLIGENCE ENGINE
 * Capabilities 101–130 (extending NOCTIS-LEGAL's 12 Divisions / 100 Core Capabilities)
 *
 * Distinction (NOCTIS UNIVERSAL CORE):
 *   - NOCTIS-LEGAL   : All human legal systems, international law, treaties, jurisdictions,
 *                      cross-system conflict-of-laws, and legal obligations.
 *   - NOCTIS-SCIENCE : Physical laws, mathematics, chemistry, biology, and natural phenomena
 *                      (strictly separated — never conflated with human legal rules).
 *
 * Covers:
 *   1. Dynamic Global Country, Territory & Legal Tradition Registry across all 12 world regions
 *      + Antarctica explicitly modeled as a TREATY_GOVERNED_REGION (Antarctic Treaty System 1959).
 *   2. All major legal traditions: Common Law, Civil Law, Islamic, Customary, International/Treaty,
 *      Mixed/Hybrid, Socialist Civil, and Indigenous legal orders.
 *   3. 18 International & Supranational Institutions with strict Binding vs. Nonbinding
 *      legal-force classification (e.g., UNGA resolutions are NOT automatically binding treaties).
 *   4. 20 Global Legal Domains.
 *   5. Universal Conflict-of-Laws & Cross-Border Resolution Engine (Contract, Forum, Privacy/GDPR,
 *      1958 New York Convention Arbitration, Foreign Judgment Recognition, Service/Evidence,
 *      Mandatory Rules / lois de police, Sovereign Immunity).
 *   6. Comparative Legal Analysis & Multilingual Original-Language Provenance (15 legal languages).
 *   7. Universal Legal Knowledge Graph Edges with strict territorial-scope constraints.
 */

export type LegalTradition =
  | "COMMON_LAW"
  | "CIVIL_LAW"
  | "ISLAMIC"
  | "CUSTOMARY"
  | "INTERNATIONAL_TREATY"
  | "MIXED_HYBRID"
  | "SOCIALIST_CIVIL"
  | "INDIGENOUS";

export type WorldLegalRegion =
  | "NORTH_AMERICA"
  | "CENTRAL_AMERICA"
  | "CARIBBEAN"
  | "SOUTH_AMERICA"
  | "EUROPE"
  | "AFRICA"
  | "MIDDLE_EAST"
  | "CENTRAL_ASIA"
  | "SOUTH_ASIA"
  | "EAST_ASIA"
  | "SOUTHEAST_ASIA"
  | "OCEANIA"
  | "TREATY_GOVERNED_REGION"; // Antarctica — NEVER modeled as a sovereign state

export interface GlobalJurisdictionProfile {
  id: string;
  isoCode: string;
  name: string;
  aliases: string[];
  region: WorldLegalRegion;
  sovereigntyStatus: "SOVEREIGN_STATE" | "SUPRANATIONAL_UNION" | "SUBNATIONAL_MIXED" | "TREATY_GOVERNED_REGION";
  primaryTradition: LegalTradition;
  secondaryTraditions: LegalTradition[];
  constitutionalFramework: string;
  highestCourt: string;
  officialLegalLanguages: string[];
  primaryRepositories: string[];
  regionalOrganizations: string[];
  nyConvention1958Member: boolean;
  hagueChoiceOfCourt2005Party: boolean;
  hagueService1965Party: boolean;
  dataProtectionFramework: string;
  contractLawBaseline: string;
  foreignJudgmentNote: string;
}

export type InternationalInstrumentBindingness =
  | "BINDING_TREATY_ON_PARTIES"
  | "BINDING_UNSC_CHAPTER_VII"
  | "SUPRANATIONAL_DIRECTLY_APPLICABLE"
  | "CUSTOMARY_INTERNATIONAL_LAW"
  | "NONBINDING_RECOMMENDATION_OR_DECLARATION"
  | "ARBITRAL_AWARD_ENFORCEABLE_BY_TREATY"
  | "ADVISORY_OR_PERSUASIVE";

export interface InternationalInstitutionProfile {
  id: string;
  acronym: string;
  name: string;
  scope: "GLOBAL" | "REGIONAL" | "DISPUTE_RESOLUTION";
  foundingInstrument: string;
  bindingInstruments: string[];
  nonbindingInstruments: string[];
  jurisdictionLimitations: string;
  officialSourceUrl: string;
}

export interface UniversalKnowledgeGraphEdge {
  sourceNode: string;
  relation:
    | "IMPLEMENTS"
    | "RATIFIES"
    | "ACCEDES_TO"
    | "RECOGNIZES"
    | "CONFLICTS_WITH"
    | "INCORPORATES"
    | "ENFORCES"
    | "INVALIDATES_WITHIN_TERRITORY";
  targetNode: string;
  territorialScope: string;
  legalEffectNote: string;
}

export interface MultilingualLegalProvenance {
  originalLanguage: string;
  targetLanguage: string;
  translationStatus: "AUTHENTIC_ORIGINAL" | "OFFICIAL_TRANSLATION" | "AI_RESEARCH_TRANSLATION_NOT_AUTHORITATIVE";
  originalTextPreserved: boolean;
  definedTermsWarning: string;
  treatyAuthenticityNote?: string;
}

export interface GlobalConflictOfLawsResult {
  engineId: "NOCTIS-LEGAL-GLOBAL-001";
  detectedJurisdictions: GlobalJurisdictionProfile[];
  detectedInstitutions: InternationalInstitutionProfile[];
  antarcticaTreatyRegionTriggered: boolean;
  universalCriminalJurisdictionNote?: string;
  governingContractLawAnalysis: string;
  competentCourtsAndForumAnalysis: string;
  dataProtectionAndSovereigntyAnalysis: string;
  arbitrationAndNewYorkConventionAnalysis: string;
  foreignJudgmentEnforcementAnalysis: string;
  mandatoryOverridingRules: string[];
  internationalBindingVsNonbindingGuard: string[];
  unresolvedCrossBorderQuestions: string[];
  universalBoundaryNotice: string;
}

export interface ComparativeLegalResult {
  topic: string;
  jurisdictionsCompared: Array<{
    id: string;
    name: string;
    region: WorldLegalRegion;
    primaryTradition: LegalTradition;
    secondaryTraditions: LegalTradition[];
    highestCourt: string;
    officialLegalLanguages: string[];
    contractLawBaseline: string;
    dataProtectionFramework: string;
    nyConvention1958Member: boolean;
    primaryRepositories: string[];
  }>;
  structuralSimilarities: string[];
  structuralDifferences: string[];
  crossBorderInteractionNotes: string[];
  verificationCaveat: string;
}

// ============================================================================
// 1. GLOBAL REGIONS, 20 GLOBAL DOMAINS, 15 LANGUAGES & CAPABILITIES 101–130
// ============================================================================

export const WORLD_LEGAL_REGIONS: Array<{ id: WorldLegalRegion; label: string; sovereigntyModel: string }> = [
  { id: "NORTH_AMERICA", label: "North America", sovereigntyModel: "Federal & subnational sovereign states (US, Canada, Mexico)" },
  { id: "CENTRAL_AMERICA", label: "Central America", sovereigntyModel: "Sovereign civil-law & mixed states (Guatemala, Belize, Costa Rica, Panama, etc.)" },
  { id: "CARIBBEAN", label: "Caribbean", sovereigntyModel: "Common-law, civil-law & mixed island states (Jamaica, Barbados, Trinidad & Tobago, Cuba, Haiti, etc.)" },
  { id: "SOUTH_AMERICA", label: "South America", sovereigntyModel: "Sovereign codified civil-law republics (Brazil, Argentina, Chile, Colombia, Peru, etc.)" },
  { id: "EUROPE", label: "Europe", sovereigntyModel: "Sovereign states + EU supranational legal order + Council of Europe / ECHR" },
  { id: "AFRICA", label: "Africa", sovereigntyModel: "Common-law, civil-law, customary, Islamic & mixed systems + African Union / AfCFTA / OHADA" },
  { id: "MIDDLE_EAST", label: "Middle East", sovereigntyModel: "Civil-law, Islamic/Sharia, mixed & free-zone common-law (DIFC/ADGM) jurisdictions" },
  { id: "CENTRAL_ASIA", label: "Central Asia", sovereigntyModel: "Post-Soviet codified civil-law states (Kazakhstan, Uzbekistan, Kyrgyzstan, etc.)" },
  { id: "SOUTH_ASIA", label: "South Asia", sovereigntyModel: "Common-law, constitutional & personal-law pluralist systems (India, Pakistan, Bangladesh, Sri Lanka, etc.)" },
  { id: "EAST_ASIA", label: "East Asia", sovereigntyModel: "Civil-law, socialist-civil & hybrid systems (China, Japan, South Korea, Mongolia, Taiwan)" },
  { id: "SOUTHEAST_ASIA", label: "Southeast Asia", sovereigntyModel: "Common-law (Singapore, Malaysia), civil-law (Indonesia, Thailand, Vietnam) & mixed systems + ASEAN" },
  { id: "OCEANIA", label: "Oceania", sovereigntyModel: "Common-law & customary Pacific systems (Australia, New Zealand, Pacific island states)" },
  { id: "TREATY_GOVERNED_REGION", label: "Antarctica (Treaty-Governed Region)", sovereigntyModel: "Non-sovereign international treaty regime under the Antarctic Treaty System (1959); territorial claims frozen under Article IV" },
];

export const NOCTIS_20_GLOBAL_LEGAL_DOMAINS: string[] = [
  "Constitutional and public law",
  "International law",
  "Criminal and international criminal law",
  "Civil and commercial law",
  "Corporate and business law",
  "Human rights law",
  "Immigration and nationality law",
  "International trade and customs law",
  "Taxation and financial law",
  "Banking and securities law",
  "Employment and labor law",
  "Family and inheritance law",
  "Property and real estate law",
  "Environmental and climate law",
  "Healthcare and pharmaceutical law",
  "Technology, AI and cybersecurity law",
  "Intellectual property law",
  "Maritime, aviation and transportation law",
  "Military, defense and national security law",
  "Administrative and regulatory law",
];

export const INITIAL_15_LEGAL_LANGUAGES: Array<{ code: string; name: string; unOfficial: boolean; script: string }> = [
  { code: "en", name: "English", unOfficial: true, script: "Latin" },
  { code: "fr", name: "French", unOfficial: true, script: "Latin" },
  { code: "es", name: "Spanish", unOfficial: true, script: "Latin" },
  { code: "ar", name: "Arabic", unOfficial: true, script: "Arabic" },
  { code: "zh", name: "Chinese", unOfficial: true, script: "Han" },
  { code: "pt", name: "Portuguese", unOfficial: false, script: "Latin" },
  { code: "de", name: "German", unOfficial: false, script: "Latin" },
  { code: "ru", name: "Russian", unOfficial: true, script: "Cyrillic" },
  { code: "ja", name: "Japanese", unOfficial: false, script: "Japanese" },
  { code: "ko", name: "Korean", unOfficial: false, script: "Hangul" },
  { code: "hi", name: "Hindi", unOfficial: false, script: "Devanagari" },
  { code: "sw", name: "Swahili", unOfficial: false, script: "Latin" },
  { code: "it", name: "Italian", unOfficial: false, script: "Latin" },
  { code: "nl", name: "Dutch", unOfficial: false, script: "Latin" },
  { code: "tr", name: "Turkish", unOfficial: false, script: "Latin" },
];

export const NOCTIS_GLOBAL_CAPABILITIES_101_130: Array<{ id: number; name: string; category: string }> = [
  { id: 101, name: "Global Country Registry", category: "Global Foundation" },
  { id: 102, name: "Subnational & Territory Registry", category: "Global Foundation" },
  { id: 103, name: "Legal Tradition Classifier (8 Traditions)", category: "Global Foundation" },
  { id: 104, name: "National Constitutional Intelligence", category: "Global Foundation" },
  { id: 105, name: "National Statutory Intelligence", category: "Global Foundation" },
  { id: 106, name: "Foreign Judicial Precedent Engine", category: "Global Foundation" },
  { id: 107, name: "International Treaty Intelligence", category: "International Law" },
  { id: 108, name: "Customary International Law Engine", category: "International Law" },
  { id: 109, name: "Regional & Supranational Law Engine", category: "International Law" },
  { id: 110, name: "Universal Conflict-of-Laws Engine", category: "Cross-System Reasoning" },
  { id: 111, name: "Choice-of-Law Resolution Engine", category: "Cross-System Reasoning" },
  { id: 112, name: "Foreign Judgment Recognition & Enforcement Engine", category: "Cross-System Reasoning" },
  { id: 113, name: "International Arbitration Engine (NY Convention / ICSID / PCA)", category: "Cross-System Reasoning" },
  { id: 114, name: "Comparative Legal Analysis Engine", category: "Cross-System Reasoning" },
  { id: 115, name: "Multilingual Legal Authority Retrieval (15+ Languages)", category: "Multilingual" },
  { id: 116, name: "Legal Translation Verification & Provenance Engine", category: "Multilingual" },
  { id: 117, name: "Cross-Border Contract Intelligence", category: "Commercial Global" },
  { id: 118, name: "International Trade & Customs Intelligence (WTO / AfCFTA)", category: "Commercial Global" },
  { id: 119, name: "Global Sanctions & Export-Control Engine (OFAC / EU / UN)", category: "Compliance Global" },
  { id: 120, name: "Global Data Protection & Cross-Border Transfer Engine", category: "Compliance Global" },
  { id: 121, name: "International Tax & Double-Taxation Treaty Engine", category: "Commercial Global" },
  { id: 122, name: "Global Immigration & Nationality Engine", category: "Global Domains" },
  { id: 123, name: "International Human Rights Law Engine", category: "International Law" },
  { id: 124, name: "International Criminal & Humanitarian Law Engine", category: "International Law" },
  { id: 125, name: "Maritime, Aviation & Space Law Engine", category: "Global Domains" },
  { id: 126, name: "Diplomatic & Sovereign Immunity Engine", category: "International Law" },
  { id: 127, name: "Global Regulatory Change Intelligence", category: "Temporal Global" },
  { id: 128, name: "Universal Legal Knowledge Graph", category: "Knowledge Graph" },
  { id: 129, name: "Global Authority Provenance & Currency Verification", category: "Verification" },
  { id: 130, name: "Global Legal Governance, Data Sovereignty & Residency Guard", category: "Governance" },
];

// ============================================================================
// 2. DYNAMIC GLOBAL JURISDICTION & TRADITION REGISTRY
// ============================================================================

export const GLOBAL_JURISDICTION_REGISTRY: GlobalJurisdictionProfile[] = [
  {
    id: "US",
    isoCode: "US",
    name: "United States",
    aliases: ["united states", "u.s.", "usa", "american law", "federal law"],
    region: "NORTH_AMERICA",
    sovereigntyStatus: "SOVEREIGN_STATE",
    primaryTradition: "COMMON_LAW",
    secondaryTraditions: ["MIXED_HYBRID"], // Louisiana civil law heritage
    constitutionalFramework: "Constitution of the United States (1787) + 50 State Constitutions (Federalist dual sovereignty)",
    highestCourt: "Supreme Court of the United States (SCOTUS)",
    officialLegalLanguages: ["English"],
    primaryRepositories: ["GovInfo", "U.S. Code (OLRC)", "eCFR", "Federal Register", "CourtListener", "Congress.gov"],
    regionalOrganizations: ["OAS", "USMCA", "WTO", "UN"],
    nyConvention1958Member: true,
    hagueChoiceOfCourt2005Party: false, // Signed 2009, not ratified
    hagueService1965Party: true,
    dataProtectionFramework: "Sectoral federal statutes (HIPAA, GLBA, FTC Act § 5, COPPA) + state comprehensive privacy laws (CCPA/CPRA, VCDPA, etc.)",
    contractLawBaseline: "State common law (services/real estate) + Uniform Commercial Code (UCC Art. 2 for sale of goods) + CISG (if applicable & not opted out)",
    foreignJudgmentNote: "State law governs (Uniform Foreign-Country Money Judgments Recognition Act in ~30+ states; common-law comity under Hilton v. Guyot elsewhere).",
  },
  {
    id: "GH",
    isoCode: "GH",
    name: "Ghana",
    aliases: ["ghana", "ghanaian", "accra", "republic of ghana"],
    region: "AFRICA",
    sovereigntyStatus: "SOVEREIGN_STATE",
    primaryTradition: "MIXED_HYBRID",
    secondaryTraditions: ["COMMON_LAW", "CUSTOMARY"],
    constitutionalFramework: "1992 Constitution of the Republic of Ghana (Art. 11 enumerates Constitution, enactments, existing law, common law, doctrines of equity, and customary law)",
    highestCourt: "Supreme Court of Ghana",
    officialLegalLanguages: ["English"],
    primaryRepositories: ["GhanaLII", "Parliament of Ghana Acts", "Ghana Law Reports", "AfricanLII"],
    regionalOrganizations: ["African Union", "ECOWAS", "AfCFTA", "Commonwealth", "UN"],
    nyConvention1958Member: true,
    hagueChoiceOfCourt2005Party: false,
    hagueService1965Party: false,
    dataProtectionFramework: "Data Protection Act, 2012 (Act 843), enforced by the Data Protection Commission of Ghana",
    contractLawBaseline: "Contracts Act, 1960 (Act 25) (notably modifies strict English privity & consideration rules, e.g., third-party beneficiaries under § 5 and consideration reforms §§ 8–10) + Ghanaian common law & equity",
    foreignJudgmentNote: "Courts Act, 1993 (Act 459), Part V (registration on reciprocity basis for designated countries, e.g., UK, France, Brazil, etc.; otherwise common-law action on debt). Arbitral awards enforceable under Alternative Dispute Resolution Act, 2010 (Act 798) & 1958 NY Convention.",
  },
  {
    id: "EU",
    isoCode: "EU",
    name: "European Union",
    aliases: ["european union", "eu ", "eu law", "european residents", "gdpr", "eu ai act", "brussels"],
    region: "EUROPE",
    sovereigntyStatus: "SUPRANATIONAL_UNION",
    primaryTradition: "CIVIL_LAW",
    secondaryTraditions: ["INTERNATIONAL_TREATY", "COMMON_LAW"], // Ireland
    constitutionalFramework: "Treaty on European Union (TEU) & Treaty on the Functioning of the European Union (TFEU) + EU Charter of Fundamental Rights",
    highestCourt: "Court of Justice of the European Union (CJEU)",
    officialLegalLanguages: ["24 Official EU Languages (equally authentic; primary working texts include English, French, German, Spanish, Italian, Dutch)"],
    primaryRepositories: ["EUR-Lex", "CURIA (CJEU)", "EDPB Guidelines"],
    regionalOrganizations: ["European Union", "EEA", "WTO"],
    nyConvention1958Member: true, // All 27 EU Member States are parties
    hagueChoiceOfCourt2005Party: true,
    hagueService1965Party: true,
    dataProtectionFramework: "General Data Protection Regulation (Regulation (EU) 2016/679 — GDPR; Art. 3(2) extraterritorial targeting/monitoring scope; Ch. V transfer rules — adequacy, SCCs, BCRs) + EU AI Act (Reg. (EU) 2024/1689)",
    contractLawBaseline: "Rome I Regulation (EC No 593/2008) for governing law in civil/commercial contracts across EU Member States + national civil/contract codes + mandatory consumer protections",
    foreignJudgmentNote: "Intra-EU: Brussels I bis Regulation (EU 1215/2012). Non-EU judgments: Hague Choice of Court 2005, Hague Judgments Convention 2019 (in force between EU & Ukraine/Uruguay, UK joining), or national Member State rules.",
  },
  {
    id: "SG",
    isoCode: "SG",
    name: "Singapore",
    aliases: ["singapore", "singaporean", "siac"],
    region: "SOUTHEAST_ASIA",
    sovereigntyStatus: "SOVEREIGN_STATE",
    primaryTradition: "COMMON_LAW",
    secondaryTraditions: ["ISLAMIC"], // Syariah Court for Muslim personal/family law
    constitutionalFramework: "Constitution of the Republic of Singapore (1965)",
    highestCourt: "Supreme Court of Singapore (Court of Appeal)",
    officialLegalLanguages: ["English", "Malay", "Mandarin", "Tamil (English is primary statutory & court language)"],
    primaryRepositories: ["Singapore Statutes Online (SSO)", "LawNet", "Supreme Court of Singapore"],
    regionalOrganizations: ["ASEAN", "Commonwealth", "WTO", "UN"],
    nyConvention1958Member: true,
    hagueChoiceOfCourt2005Party: true,
    hagueService1965Party: true,
    dataProtectionFramework: "Personal Data Protection Act 2012 (PDPA), administered by PDPC (Transfer Limitation Obligation requires comparable standard of protection)",
    contractLawBaseline: "Singapore common law of contract (Application of English Law Act 1993) + Sale of Goods Act + Unfair Contract Terms Act + Contracts (Rights of Third Parties) Act",
    foreignJudgmentNote: "Reciprocal Enforcement of Foreign Judgments Act (REFJA), Choice of Court Agreements Act (CCAA implementing Hague 2005), or common-law enforcement; major arbitration hub (SIAC, International Arbitration Act 1994, 1958 NY Convention).",
  },
  {
    id: "GB",
    isoCode: "GB",
    name: "United Kingdom (England & Wales)",
    aliases: ["united kingdom", "uk ", "england", "english law", "english contract law", "london", "britain"],
    region: "EUROPE",
    sovereigntyStatus: "SOVEREIGN_STATE",
    primaryTradition: "COMMON_LAW",
    secondaryTraditions: ["MIXED_HYBRID"], // Scotland is mixed civil/common law
    constitutionalFramework: "Uncodified constitutional arrangement (Parliamentary sovereignty, Human Rights Act 1998, devolution statutes)",
    highestCourt: "Supreme Court of the United Kingdom",
    officialLegalLanguages: ["English", "Welsh (Wales)"],
    primaryRepositories: ["legislation.gov.uk", "BAILII", "The National Archives Find Case Law"],
    regionalOrganizations: ["Council of Europe", "Commonwealth", "WTO", "UN"],
    nyConvention1958Member: true,
    hagueChoiceOfCourt2005Party: true,
    hagueService1965Party: true,
    dataProtectionFramework: "UK GDPR & Data Protection Act 2018 (enforced by ICO)",
    contractLawBaseline: "English common law of contract (offer, acceptance, consideration, intention to create legal relations) + Contracts (Rights of Third Parties) Act 1999 + Consumer Rights Act 2015",
    foreignJudgmentNote: "Hague 2005 Convention, Hague Judgments Convention 2019 (ratified by UK), Administration of Justice Act 1920, Foreign Judgments (Reciprocal Enforcement) Act 1933, or common-law debt action.",
  },
  {
    id: "GB-SCT",
    isoCode: "GB-SCT",
    name: "Scotland",
    aliases: ["scotland", "scots law"],
    region: "EUROPE",
    sovereigntyStatus: "SUBNATIONAL_MIXED",
    primaryTradition: "MIXED_HYBRID",
    secondaryTraditions: ["CIVIL_LAW", "COMMON_LAW"],
    constitutionalFramework: "Scotland Act 1998 within the United Kingdom",
    highestCourt: "Supreme Court of the UK (civil) / High Court of Justiciary (criminal)",
    officialLegalLanguages: ["English", "Scottish Gaelic"],
    primaryRepositories: ["legislation.gov.uk", "Scottish Courts and Tribunals Service", "BAILII"],
    regionalOrganizations: ["United Kingdom", "Council of Europe"],
    nyConvention1958Member: true,
    hagueChoiceOfCourt2005Party: true,
    hagueService1965Party: true,
    dataProtectionFramework: "UK GDPR & Data Protection Act 2018",
    contractLawBaseline: "Scots law of obligations (civil-law Roman/institutional roots — notably does NOT require English-style 'consideration' for binding unilateral promises!)",
    foreignJudgmentNote: "UK statutory & Hague framework plus Scottish civil procedure.",
  },
  {
    id: "FR",
    isoCode: "FR",
    name: "France",
    aliases: ["france", "french", "code civil", "paris"],
    region: "EUROPE",
    sovereigntyStatus: "SOVEREIGN_STATE",
    primaryTradition: "CIVIL_LAW",
    secondaryTraditions: [],
    constitutionalFramework: "Constitution of the French Fifth Republic (1958) + EU Law",
    highestCourt: "Cour de cassation (judicial) / Conseil d'État (administrative) / Conseil constitutionnel",
    officialLegalLanguages: ["French"],
    primaryRepositories: ["Légifrance", "EUR-Lex"],
    regionalOrganizations: ["European Union", "Council of Europe", "UN"],
    nyConvention1958Member: true,
    hagueChoiceOfCourt2005Party: true,
    hagueService1965Party: true,
    dataProtectionFramework: "EU GDPR + Loi Informatique et Libertés (CNIL)",
    contractLawBaseline: "Code civil (as reformed by Ordonnance n° 2016-131): good faith (bonne foi, Art. 1104) mandatory at negotiation, formation, and performance; imprévision (Art. 1195).",
    foreignJudgmentNote: "Brussels I bis (EU) or exequatur proceeding before Tribunal judiciaire for non-EU judgments.",
  },
  {
    id: "DE",
    isoCode: "DE",
    name: "Germany",
    aliases: ["germany", "german", "bgb", "berlin"],
    region: "EUROPE",
    sovereigntyStatus: "SOVEREIGN_STATE",
    primaryTradition: "CIVIL_LAW",
    secondaryTraditions: [],
    constitutionalFramework: "Basic Law (Grundgesetz, 1949) + EU Law",
    highestCourt: "Bundesverfassungsgericht (Constitutional) / Bundesgerichtshof (Civil/Criminal)",
    officialLegalLanguages: ["German"],
    primaryRepositories: ["Gesetze im Internet", "Rechtsprechung im Internet", "EUR-Lex"],
    regionalOrganizations: ["European Union", "Council of Europe", "UN"],
    nyConvention1958Member: true,
    hagueChoiceOfCourt2005Party: true,
    hagueService1965Party: true,
    dataProtectionFramework: "EU GDPR + Bundesdatenschutzgesetz (BDSG)",
    contractLawBaseline: "Bürgerliches Gesetzbuch (BGB) — Treu und Glauben (§ 242 good faith) + strict AGB standard-terms control (§§ 305–310).",
    foreignJudgmentNote: "Brussels I bis (EU) or ZPO § 328 (reciprocity required for non-EU judgments).",
  },
  {
    id: "NG",
    isoCode: "NG",
    name: "Nigeria",
    aliases: ["nigeria", "nigerian", "lagos", "abuja"],
    region: "AFRICA",
    sovereigntyStatus: "SOVEREIGN_STATE",
    primaryTradition: "MIXED_HYBRID",
    secondaryTraditions: ["COMMON_LAW", "CUSTOMARY", "ISLAMIC"],
    constitutionalFramework: "Constitution of the Federal Republic of Nigeria 1999 (as amended)",
    highestCourt: "Supreme Court of Nigeria",
    officialLegalLanguages: ["English"],
    primaryRepositories: ["PLAC", "NigeriaLII", "AfricanLII"],
    regionalOrganizations: ["African Union", "ECOWAS", "AfCFTA", "Commonwealth", "UN"],
    nyConvention1958Member: true,
    hagueChoiceOfCourt2005Party: false,
    hagueService1965Party: false,
    dataProtectionFramework: "Nigeria Data Protection Act 2023 (NDPA), enforced by NDPC",
    contractLawBaseline: "Nigerian common law & state contract statutes (e.g., Lagos State Contract Law) + Arbitration and Mediation Act 2023.",
    foreignJudgmentNote: "Reciprocal Enforcement of Judgments Ordinance 1958 & Foreign Judgments (Reciprocal Enforcement) Act Cap F35 LFN 2004.",
  },
  {
    id: "ZA",
    isoCode: "ZA",
    name: "South Africa",
    aliases: ["south africa", "south african", "johannesburg", "cape town"],
    region: "AFRICA",
    sovereigntyStatus: "SOVEREIGN_STATE",
    primaryTradition: "MIXED_HYBRID",
    secondaryTraditions: ["CIVIL_LAW", "COMMON_LAW", "CUSTOMARY"],
    constitutionalFramework: "Constitution of the Republic of South Africa, 1996 (Bill of Rights + constitutional supremacy)",
    highestCourt: "Constitutional Court of South Africa",
    officialLegalLanguages: ["English", "Afrikaans", "isiZulu", "isiXhosa", "and 8 other official languages"],
    primaryRepositories: ["SAFLII", "South African Government Gazette"],
    regionalOrganizations: ["African Union", "SADC", "AfCFTA", "Commonwealth", "UN"],
    nyConvention1958Member: true,
    hagueChoiceOfCourt2005Party: false,
    hagueService1965Party: false,
    dataProtectionFramework: "Protection of Personal Information Act (POPIA, Act 4 of 2013)",
    contractLawBaseline: "Roman-Dutch civil law blended with English commercial law & constitutional values (ubuntu / public policy).",
    foreignJudgmentNote: "Common-law enforcement + Protection of Businesses Act 99 of 1978 restrictions on certain foreign punitive/commercial judgments; International Arbitration Act 15 of 2017.",
  },
  {
    id: "CA",
    isoCode: "CA",
    name: "Canada (with Quebec Civil Law Bijuralism)",
    aliases: ["canada", "canadian", "quebec", "ontario"],
    region: "NORTH_AMERICA",
    sovereigntyStatus: "SOVEREIGN_STATE",
    primaryTradition: "MIXED_HYBRID",
    secondaryTraditions: ["COMMON_LAW", "CIVIL_LAW", "INDIGENOUS"],
    constitutionalFramework: "Constitution Acts 1867 & 1982 (Canadian Charter of Rights and Freedoms)",
    highestCourt: "Supreme Court of Canada",
    officialLegalLanguages: ["English", "French"],
    primaryRepositories: ["CanLII", "Justice Laws Website (laws-lois.justice.gc.ca)"],
    regionalOrganizations: ["USMCA", "OAS", "Commonwealth", "UN"],
    nyConvention1958Member: true,
    hagueChoiceOfCourt2005Party: false,
    hagueService1965Party: true,
    dataProtectionFramework: "PIPEDA (federal private sector) + provincial laws (Quebec Law 25, Alberta/BC PIPA)",
    contractLawBaseline: "Common law in 9 provinces & 3 territories (with organizing principle of good faith per Bhasin v. Hrynew, 2014 SCC 71); Civil Code of Québec in Quebec.",
    foreignJudgmentNote: "Real and substantial connection test (Beals v. Saldanha, 2003 SCC 72).",
  },
  {
    id: "IN",
    isoCode: "IN",
    name: "India",
    aliases: ["india", "indian law", "new delhi", "mumbai"],
    region: "SOUTH_ASIA",
    sovereigntyStatus: "SOVEREIGN_STATE",
    primaryTradition: "COMMON_LAW",
    secondaryTraditions: ["CUSTOMARY", "ISLAMIC"], // Personal laws
    constitutionalFramework: "Constitution of India (1950)",
    highestCourt: "Supreme Court of India",
    officialLegalLanguages: ["English", "Hindi"],
    primaryRepositories: ["India Code", "eSCR (Supreme Court of India)", "Indian Kanoon (secondary/convenience)"],
    regionalOrganizations: ["Commonwealth", "WTO", "UN"],
    nyConvention1958Member: true,
    hagueChoiceOfCourt2005Party: false,
    hagueService1965Party: true,
    dataProtectionFramework: "Digital Personal Data Protection Act, 2023 (DPDPA)",
    contractLawBaseline: "Indian Contract Act, 1872 (codified common-law principles).",
    foreignJudgmentNote: "Code of Civil Procedure 1908 §§ 13 & 44A (reciprocating territories).",
  },
  {
    id: "CN",
    isoCode: "CN",
    name: "China (People's Republic of China)",
    aliases: ["china", "chinese law", "prc ", "beijing", "shanghai"],
    region: "EAST_ASIA",
    sovereigntyStatus: "SOVEREIGN_STATE",
    primaryTradition: "SOCIALIST_CIVIL",
    secondaryTraditions: ["CIVIL_LAW"],
    constitutionalFramework: "Constitution of the People's Republic of China (1982, as amended) — Hong Kong SAR & Macau SAR operate distinct common-law / civil-law systems under Basic Laws",
    highestCourt: "Supreme People's Court (SPC)",
    officialLegalLanguages: ["Chinese (Mandarin)"],
    primaryRepositories: ["National Laws and Regulations Database (flk.npc.gov.cn)", "SPC Guiding Cases"],
    regionalOrganizations: ["WTO", "RCEP", "UN"],
    nyConvention1958Member: true,
    hagueChoiceOfCourt2005Party: false, // Signed 2017, not ratified
    hagueService1965Party: true,
    dataProtectionFramework: "Personal Information Protection Law (PIPL, 2021), Data Security Law (DSL), Cybersecurity Law (CSL) — strict cross-border data export assessments",
    contractLawBaseline: "PRC Civil Code (2020, Book III Contracts).",
    foreignJudgmentNote: "PRC Civil Procedure Law reciprocity/treaty framework (expanding de jure reciprocity under 2022 SPC Conference Summary).",
  },
  {
    id: "JP",
    isoCode: "JP",
    name: "Japan",
    aliases: ["japan", "japanese law", "tokyo"],
    region: "EAST_ASIA",
    sovereigntyStatus: "SOVEREIGN_STATE",
    primaryTradition: "CIVIL_LAW",
    secondaryTraditions: [],
    constitutionalFramework: "Constitution of Japan (1947)",
    highestCourt: "Supreme Court of Japan",
    officialLegalLanguages: ["Japanese"],
    primaryRepositories: ["e-Gov Law Search", "Japanese Law Translation (MOJ — non-authoritative English convenience)"],
    regionalOrganizations: ["RCEP", "CPTPP", "WTO", "UN"],
    nyConvention1958Member: true,
    hagueChoiceOfCourt2005Party: false,
    hagueService1965Party: true,
    dataProtectionFramework: "Act on the Protection of Personal Information (APPI) — EU mutual adequacy recognized",
    contractLawBaseline: "Civil Code of Japan (Minpō, 2017/2020 obligations reform).",
    foreignJudgmentNote: "Code of Civil Procedure Art. 118 (jurisdiction, service, public policy, reciprocity).",
  },
  {
    id: "BR",
    isoCode: "BR",
    name: "Brazil",
    aliases: ["brazil", "brazilian law", "lgpd"],
    region: "SOUTH_AMERICA",
    sovereigntyStatus: "SOVEREIGN_STATE",
    primaryTradition: "CIVIL_LAW",
    secondaryTraditions: [],
    constitutionalFramework: "Federal Constitution of Brazil (1988)",
    highestCourt: "Supremo Tribunal Federal (STF) / Superior Tribunal de Justiça (STJ)",
    officialLegalLanguages: ["Portuguese"],
    primaryRepositories: ["Planalto Legislação", "STF", "STJ"],
    regionalOrganizations: ["Mercosur", "OAS", "WTO", "UN"],
    nyConvention1958Member: true,
    hagueChoiceOfCourt2005Party: false,
    hagueService1965Party: true,
    dataProtectionFramework: "Lei Geral de Proteção de Dados (LGPD, Law No. 13.709/2018)",
    contractLawBaseline: "Brazilian Civil Code (2002) — social function of contract (Art. 421) & objective good faith (Art. 422).",
    foreignJudgmentNote: "Homologação by STJ required before enforcement.",
  },
  {
    id: "SA",
    isoCode: "SA",
    name: "Saudi Arabia",
    aliases: ["saudi arabia", "saudi law", "riyadh"],
    region: "MIDDLE_EAST",
    sovereigntyStatus: "SOVEREIGN_STATE",
    primaryTradition: "ISLAMIC",
    secondaryTraditions: ["CIVIL_LAW"],
    constitutionalFramework: "Basic Law of Governance (1992) — Quran and Sunnah as supreme constitutional authority alongside Royal Decrees & codified statutes",
    highestCourt: "Supreme Court of Saudi Arabia",
    officialLegalLanguages: ["Arabic"],
    primaryRepositories: ["Bureau of Experts at the Council of Ministers (laws.boe.gov.sa)", "Ministry of Justice"],
    regionalOrganizations: ["GCC", "Arab League", "WTO", "UN"],
    nyConvention1958Member: true,
    hagueChoiceOfCourt2005Party: false,
    hagueService1965Party: false,
    dataProtectionFramework: "Personal Data Protection Law (PDPL, Royal Decree M/19 as amended)",
    contractLawBaseline: "Civil Transactions Law (Royal Decree M/191, effective Dec 2023) codified alongside Sharia principles (e.g., prohibition on riba/gharar).",
    foreignJudgmentNote: "Enforcement Law Art. 11 (reciprocity + Sharia/public-order compliance).",
  },
  {
    id: "AU",
    isoCode: "AU",
    name: "Australia",
    aliases: ["australia", "australian law", "sydney", "canberra"],
    region: "OCEANIA",
    sovereigntyStatus: "SOVEREIGN_STATE",
    primaryTradition: "COMMON_LAW",
    secondaryTraditions: ["INDIGENOUS"],
    constitutionalFramework: "Commonwealth of Australia Constitution Act 1900",
    highestCourt: "High Court of Australia",
    officialLegalLanguages: ["English"],
    primaryRepositories: ["Federal Register of Legislation", "AustLII"],
    regionalOrganizations: ["Commonwealth", "CPTPP", "RCEP", "WTO", "UN"],
    nyConvention1958Member: true,
    hagueChoiceOfCourt2005Party: false,
    hagueService1965Party: true,
    dataProtectionFramework: "Privacy Act 1988 (Australian Privacy Principles)",
    contractLawBaseline: "Australian common law + Australian Consumer Law (Competition and Consumer Act 2010 Sch. 2).",
    foreignJudgmentNote: "Foreign Judgments Act 1991 (Cth) & common law.",
  },
  {
    id: "AQ",
    isoCode: "AQ",
    name: "Antarctica (Treaty-Governed Region)",
    aliases: ["antarctica", "antarctic treaty"],
    region: "TREATY_GOVERNED_REGION",
    sovereigntyStatus: "TREATY_GOVERNED_REGION",
    primaryTradition: "INTERNATIONAL_TREATY",
    secondaryTraditions: [],
    constitutionalFramework: "Antarctic Treaty System (Antarctic Treaty 1959, Protocol on Environmental Protection / Madrid Protocol 1991, CCAMLR). NOT a sovereign country; Art. IV freezes territorial sovereignty claims.",
    highestCourt: "No sovereign territorial supreme court; state-party personal jurisdiction applies to nationals/observers/scientific personnel (Art. VIII) + ICJ/arbitration for treaty disputes",
    officialLegalLanguages: ["English", "French", "Russian", "Spanish (authentic texts of the 1959 Antarctic Treaty)"],
    primaryRepositories: ["Secretariat of the Antarctic Treaty (ats.aq)", "UN Treaty Series"],
    regionalOrganizations: ["Antarctic Treaty Consultative Meeting (ATCM)"],
    nyConvention1958Member: false,
    hagueChoiceOfCourt2005Party: false,
    hagueService1965Party: false,
    dataProtectionFramework: "Governed by the home-state laws of operating expeditions/stations (not a sovereign national privacy regime)",
    contractLawBaseline: "Governed by party choice of law and national law of contracting entities/expedition states",
    foreignJudgmentNote: "No domestic territorial courts; enforcement proceeds in the relevant state party's national courts.",
  },
];

// ============================================================================
// 3. 18 INTERNATIONAL & SUPRANATIONAL INSTITUTIONS REGISTRY
// ============================================================================

export const INTERNATIONAL_INSTITUTIONS_REGISTRY: InternationalInstitutionProfile[] = [
  {
    id: "UN",
    acronym: "UN",
    name: "United Nations",
    scope: "GLOBAL",
    foundingInstrument: "Charter of the United Nations (1945)",
    bindingInstruments: [
      "UN Charter obligations for Member States",
      "UN Security Council (UNSC) Resolutions adopted under Chapter VII (Art. 25 & Ch. VII)",
      "Ratified multilateral UN treaties (binding ONLY on state parties that have ratified/acceded and where in force)",
    ],
    nonbindingInstruments: [
      "UN General Assembly (UNGA) Resolutions (generally nonbinding recommendations under Charter Arts. 10–14, unless reflecting/crystallizing customary international law)",
      "Universal Declaration of Human Rights (UDHR 1948 — adopted as a nonbinding UNGA declaration, though key norms have attained customary international law status and are codified in binding ICCPR/ICESCR treaties)",
    ],
    jurisdictionLimitations: "UNGA cannot legislate directly binding domestic law; state consent governs treaties except jus cogens / customary international law / UNSC Ch. VII.",
    officialSourceUrl: "https://treaties.un.org",
  },
  {
    id: "ICJ",
    acronym: "ICJ",
    name: "International Court of Justice",
    scope: "DISPUTE_RESOLUTION",
    foundingInstrument: "UN Charter & Statute of the ICJ (1945)",
    bindingInstruments: ["Contentious judgments (binding ONLY between the disputing states and for that particular case per Art. 59 of the ICJ Statute)"],
    nonbindingInstruments: ["Advisory opinions (authoritative legal statements, formally nonbinding unless a separate instrument makes them decisive)"],
    jurisdictionLimitations: "Contentious jurisdiction strictly requires State consent (special agreement, treaty compromissory clause, or Art. 36(2) optional clause). Individuals & corporations cannot be parties.",
    officialSourceUrl: "https://www.icj-cij.org",
  },
  {
    id: "ICC",
    acronym: "ICC",
    name: "International Criminal Court",
    scope: "DISPUTE_RESOLUTION",
    foundingInstrument: "Rome Statute of the International Criminal Court (1998, in force 2002)",
    bindingInstruments: ["Prosecution of genocide, crimes against humanity, war crimes, and aggression for individuals under Rome Statute jurisdiction"],
    nonbindingInstruments: ["OTP policy papers"],
    jurisdictionLimitations: "Complementarity principle (acts only when national courts are unwilling or unable); territorial/nationality jurisdiction over State Parties unless UNSC referral or Art. 12(3) declaration (note: US, China, Russia, India are non-parties).",
    officialSourceUrl: "https://www.icc-cpi.int",
  },
  {
    id: "ILO",
    acronym: "ILO",
    name: "International Labour Organization",
    scope: "GLOBAL",
    foundingInstrument: "ILO Constitution (1919)",
    bindingInstruments: ["Ratified ILO Conventions (binding on ratifying Member States)"],
    nonbindingInstruments: ["ILO Recommendations and Declarations (nonbinding policy standards, though Fundamental Principles carry constitutional weight)"],
    jurisdictionLimitations: "No direct judicial enforcement against private employers; relies on state ratification & supervisory reporting.",
    officialSourceUrl: "https://www.ilo.org",
  },
  {
    id: "WTO",
    acronym: "WTO",
    name: "World Trade Organization",
    scope: "GLOBAL",
    foundingInstrument: "Marrakesh Agreement Establishing the WTO (1994)",
    bindingInstruments: ["GATT 1994, GATS, TRIPS, DSU; adopted Panel / Appellate Body reports"],
    nonbindingInstruments: ["Ministerial declarations & trade policy reviews"],
    jurisdictionLimitations: "State-to-state trade disputes only; Appellate Body quorum impasse since Dec 2019 affects appeals unless parties use MPIA.",
    officialSourceUrl: "https://www.wto.org",
  },
  {
    id: "IMO",
    acronym: "IMO",
    name: "International Maritime Organization",
    scope: "GLOBAL",
    foundingInstrument: "IMO Convention (1948)",
    bindingInstruments: ["Ratified maritime conventions (SOLAS, MARPOL, STCW, COLREGs)"],
    nonbindingInstruments: ["IMO Assembly resolutions and non-mandatory codes/guidelines"],
    jurisdictionLimitations: "Enforced by flag states and port state control under national implementing statutes.",
    officialSourceUrl: "https://www.imo.org",
  },
  {
    id: "ICAO",
    acronym: "ICAO",
    name: "International Civil Aviation Organization",
    scope: "GLOBAL",
    foundingInstrument: "Chicago Convention on International Civil Aviation (1944)",
    bindingInstruments: ["Chicago Convention & SARPs (Standards and Recommended Practices; states must notify differences under Art. 38)"],
    nonbindingInstruments: ["Recommended Practices & guidance manuals"],
    jurisdictionLimitations: "No direct enforcement against airlines; implemented through national aviation authorities (FAA, EASA, GCAA, CAAS).",
    officialSourceUrl: "https://www.icao.int",
  },
  {
    id: "WIPO",
    acronym: "WIPO",
    name: "World Intellectual Property Organization",
    scope: "GLOBAL",
    foundingInstrument: "WIPO Convention (1967)",
    bindingInstruments: ["Administered treaties for contracting states (Berne, Paris, PCT, Madrid Protocol, WCT)"],
    nonbindingInstruments: ["Joint Recommendations & model laws"],
    jurisdictionLimitations: "IP rights remain territorial — granted and enforced under national/regional law.",
    officialSourceUrl: "https://www.wipo.int",
  },
  {
    id: "WHO",
    acronym: "WHO",
    name: "World Health Organization",
    scope: "GLOBAL",
    foundingInstrument: "WHO Constitution (1946)",
    bindingInstruments: ["International Health Regulations (IHR 2005, as amended) & Framework Convention on Tobacco Control (FCTC) for parties"],
    nonbindingInstruments: ["WHO technical guidance, clinical recommendations, World Health Assembly nonbinding resolutions"],
    jurisdictionLimitations: "Cannot override national domestic legislation without state consent.",
    officialSourceUrl: "https://www.who.int",
  },
  {
    id: "ITU",
    acronym: "ITU",
    name: "International Telecommunication Union",
    scope: "GLOBAL",
    foundingInstrument: "ITU Constitution and Convention",
    bindingInstruments: ["ITU Radio Regulations (treaty-level spectrum/orbital allocation rules for Member States)"],
    nonbindingInstruments: ["ITU-T / ITU-R technical recommendations"],
    jurisdictionLimitations: "Implemented domestically via national telecom regulators.",
    officialSourceUrl: "https://www.itu.int",
  },
  {
    id: "ICSID",
    acronym: "ICSID",
    name: "International Centre for Settlement of Investment Disputes",
    scope: "DISPUTE_RESOLUTION",
    foundingInstrument: "ICSID Convention (Washington Convention, 1965)",
    bindingInstruments: ["ICSID arbitral awards (directly enforceable in all Contracting States as final domestic court judgments under Art. 54, subject to annulment under Art. 52)"],
    nonbindingInstruments: ["Conciliation reports"],
    jurisdictionLimitations: "Requires investor-state dispute, Contracting State involvement, and written consent (BIT/MIT/contract); sovereign execution immunity preserved under Art. 55.",
    officialSourceUrl: "https://icsid.worldbank.org",
  },
  {
    id: "PCA",
    acronym: "PCA",
    name: "Permanent Court of Arbitration",
    scope: "DISPUTE_RESOLUTION",
    foundingInstrument: "1899 & 1907 Hague Conventions for the Pacific Settlement of International Disputes",
    bindingInstruments: ["Arbitral awards rendered under party consent (commercial/investment awards generally enforceable under 1958 New York Convention)"],
    nonbindingInstruments: ["Fact-finding & conciliation reports"],
    jurisdictionLimitations: "Administering institution (not a standing court with compulsory jurisdiction); jurisdiction depends entirely on party agreement.",
    officialSourceUrl: "https://pca-cpa.org",
  },
  {
    id: "EU",
    acronym: "EU",
    name: "European Union",
    scope: "REGIONAL",
    foundingInstrument: "TEU & TFEU (Lisbon Treaty)",
    bindingInstruments: ["EU Regulations (directly applicable in all 27 Member States, e.g., GDPR, EU AI Act)", "EU Directives (binding as to result upon transposition)", "CJEU rulings"],
    nonbindingInstruments: ["EU Recommendations, Opinions, Commission Communications"],
    jurisdictionLimitations: "Principle of conferral (competences conferred by Member States); territorial focus on EEA/EU plus statutory extraterritorial scope (e.g., GDPR Art. 3(2)).",
    officialSourceUrl: "https://eur-lex.europa.eu",
  },
  {
    id: "AU",
    acronym: "AU",
    name: "African Union",
    scope: "REGIONAL",
    foundingInstrument: "Constitutive Act of the African Union (2000)",
    bindingInstruments: ["Ratified AU treaties & protocols (African Charter on Human and Peoples' Rights, AfCFTA Agreement, Malabo Convention for ratifying states)"],
    nonbindingInstruments: ["AU Assembly declarations, model laws, nonbinding policy frameworks"],
    jurisdictionLimitations: "Binding force depends on individual state ratification and domestic incorporation (dualist vs. monist constitutions).",
    officialSourceUrl: "https://au.int",
  },
  {
    id: "COE",
    acronym: "CoE",
    name: "Council of Europe",
    scope: "REGIONAL",
    foundingInstrument: "Statute of the Council of Europe (1949)",
    bindingInstruments: ["European Convention on Human Rights (ECHR) & ECtHR judgments (binding on respondent Contracting States); Budapest Cybercrime Convention; AI Framework Convention (for ratifying states)"],
    nonbindingInstruments: ["Committee of Ministers recommendations, Venice Commission opinions"],
    jurisdictionLimitations: "Distinct from the EU (46 Member States); requires exhaustion of domestic remedies before ECtHR.",
    officialSourceUrl: "https://www.coe.int",
  },
  {
    id: "OAS",
    acronym: "OAS",
    name: "Organization of American States",
    scope: "REGIONAL",
    foundingInstrument: "Charter of the OAS (1948)",
    bindingInstruments: ["American Convention on Human Rights (for ratifying states) & IACtHR contentious judgments (for states accepting court jurisdiction)"],
    nonbindingInstruments: ["American Declaration of the Rights and Duties of Man (authoritative interpretation of Charter rights), OAS General Assembly resolutions"],
    jurisdictionLimitations: "Not all OAS members have ratified the American Convention or accepted IACtHR contentious jurisdiction (e.g., U.S., Canada).",
    officialSourceUrl: "https://www.oas.org",
  },
  {
    id: "ASEAN",
    acronym: "ASEAN",
    name: "Association of Southeast Asian Nations",
    scope: "REGIONAL",
    foundingInstrument: "Bangkok Declaration (1967) & ASEAN Charter (2007)",
    bindingInstruments: ["Ratified ASEAN economic/trade agreements (ATIGA, ASEAN Comprehensive Investment Agreement)"],
    nonbindingInstruments: ["ASEAN Human Rights Declaration, ASEAN AI Governance Guide, consensus declarations ('ASEAN Way')"],
    jurisdictionLimitations: "Intergovernmental consensus model (no EU-style supranational court or directly applicable regulations).",
    officialSourceUrl: "https://asean.org",
  },
  {
    id: "HCCH",
    acronym: "HCCH",
    name: "Hague Conference on Private International Law",
    scope: "GLOBAL",
    foundingInstrument: "Statute of the HCCH (1955)",
    bindingInstruments: ["Ratified Hague Conventions (1961 Apostille, 1965 Service, 1970 Evidence, 1980 Child Abduction, 2005 Choice of Court, 2019 Judgments — binding ONLY between Contracting Parties)"],
    nonbindingInstruments: ["Hague Principles on Choice of Law in International Commercial Contracts (soft law)"],
    jurisdictionLimitations: "Each Hague Convention has its own independent list of Contracting Parties — NEVER assume universal membership.",
    officialSourceUrl: "https://www.hcch.net",
  },
];

// ============================================================================
// 4. UNIVERSAL LEGAL KNOWLEDGE GRAPH EDGES (with strict territorial scope)
// ============================================================================

export const UNIVERSAL_LEGAL_KNOWLEDGE_GRAPH_EDGES: UniversalKnowledgeGraphEdge[] = [
  {
    sourceNode: "UN_NEW_YORK_CONVENTION_1958",
    relation: "ENFORCES",
    targetNode: "FOREIGN_ARBITRAL_AWARDS",
    territorialScope: "170+ Contracting States (including US, Ghana, Singapore, UK, France, Germany, India, China, Brazil, South Africa)",
    legalEffectNote: "Creates strong pro-enforcement presumption subject only to narrow Article V defenses (incapacity, lack of notice, excess of authority, public policy).",
  },
  {
    sourceNode: "GHANA_ADR_ACT_2010_ACT_798",
    relation: "IMPLEMENTS",
    targetNode: "UN_NEW_YORK_CONVENTION_1958",
    territorialScope: "Republic of Ghana",
    legalEffectNote: "Domestically incorporates New York Convention enforcement procedures in Ghanaian High Court.",
  },
  {
    sourceNode: "US_FAA_CHAPTER_2_9_USC_201",
    relation: "IMPLEMENTS",
    targetNode: "UN_NEW_YORK_CONVENTION_1958",
    territorialScope: "United States Federal & State Courts",
    legalEffectNote: "Grants federal district courts original jurisdiction to compel international arbitration and confirm NY Convention awards.",
  },
  {
    sourceNode: "EU_GDPR_2016_679",
    relation: "CONFLICTS_WITH",
    targetNode: "UNRESTRICTED_CROSS_BORDER_DISCOVERY_OR_TRANSFER",
    territorialScope: "EEA + Extraterritorial under Art. 3(2) (targeting or monitoring EU data subjects)",
    legalEffectNote: "Requires Chapter V transfer mechanism (adequacy decision, SCCs, BCRs, or Art. 49 derogation) and triggers Art. 48 blocking restrictions against non-treaty foreign orders.",
  },
  {
    sourceNode: "ANTARCTIC_TREATY_1959",
    relation: "INCORPORATES",
    targetNode: "ARTICLE_IV_SOVEREIGNTY_FREEZE",
    territorialScope: "Area south of 60° South Latitude",
    legalEffectNote: "Freezes existing sovereignty claims and bars new claims; Antarctica is governed as a treaty region, not a sovereign nation.",
  },
  {
    sourceNode: "NATIONAL_CONSTITUTIONAL_COURT",
    relation: "INVALIDATES_WITHIN_TERRITORY",
    targetNode: "UNCONSTITUTIONAL_DOMESTIC_STATUTE",
    territorialScope: "Strictly within the court's own sovereign territorial jurisdiction",
    legalEffectNote: "A national court NEVER automatically invalidates another sovereign state's laws (territoriality & sovereign equality of states).",
  },
];

// ============================================================================
// 5. GLOBAL CONFLICT-OF-LAWS & CROSS-BORDER ENGINE
// ============================================================================

export function detectGlobalJurisdictionsAndInstitutions(text: string): {
  jurisdictions: GlobalJurisdictionProfile[];
  institutions: InternationalInstitutionProfile[];
} {
  const lower = ` ${text.toLowerCase()} `;
  const matchedJ = new Map<string, GlobalJurisdictionProfile>();
  for (const j of GLOBAL_JURISDICTION_REGISTRY) {
    if (j.aliases.some((alias) => lower.includes(alias))) {
      matchedJ.set(j.id, j);
    }
  }
  const matchedInst = new Map<string, InternationalInstitutionProfile>();
  for (const inst of INTERNATIONAL_INSTITUTIONS_REGISTRY) {
    const tokens = [inst.name.toLowerCase(), ` ${inst.acronym.toLowerCase()} `, ` ${inst.acronym.toLowerCase()},`, ` ${inst.acronym.toLowerCase()}.`];
    if (
      tokens.some((tok) => lower.includes(tok)) ||
      (inst.id === "UN" && /\b(?:united nations|un general assembly|unga|un security council|unsc|new york convention)\b/i.test(text)) ||
      (inst.id === "HCCH" && /\bhague\s+(?:convention|choice of court|service|evidence|judgments)\b/i.test(text))
    ) {
      matchedInst.set(inst.id, inst);
    }
  }
  return {
    jurisdictions: Array.from(matchedJ.values()),
    institutions: Array.from(matchedInst.values()),
  };
}

export function resolveGlobalConflictOfLaws(prompt: string, explicitJurisdictionIds?: string[]): GlobalConflictOfLawsResult {
  const detected = detectGlobalJurisdictionsAndInstitutions(prompt);
  const byId = new Map<string, GlobalJurisdictionProfile>();
  for (const j of detected.jurisdictions) byId.set(j.id, j);
  if (explicitJurisdictionIds?.length) {
    for (const rawId of explicitJurisdictionIds) {
      const found = GLOBAL_JURISDICTION_REGISTRY.find(
        (j) => j.id.toLowerCase() === rawId.toLowerCase() || j.name.toLowerCase() === rawId.toLowerCase(),
      );
      if (found) byId.set(found.id, found);
    }
  }
  const jurisdictions = Array.from(byId.values());
  const institutions = detected.institutions;
  const ids = new Set(jurisdictions.map((j) => j.id));

  const antarcticaTreatyRegionTriggered = ids.has("AQ") || /\bantarctic/i.test(prompt);
  const asksUniversalCriminal = /\buniversal\s+(?:criminal\s+)?jurisdiction|piracy|genocide|crimes against humanity|war crimes|torture convention\b/i.test(prompt);

  // Governing Contract Law
  const contractParts: string[] = [];
  if (jurisdictions.length >= 2) {
    contractParts.push(
      `Multiple legal systems are implicated (${jurisdictions.map((j) => `${j.name} [${j.primaryTradition}]`).join(", ")}). Under prevailing private international law principles, **party autonomy** (an express choice-of-law clause) generally governs commercial contract validity and interpretation, subject to mandatory overriding rules (*lois de police*) and public policy of the forum.`,
    );
    contractParts.push(
      `In the absence of an express choice-of-law clause, the governing law depends on the forum's conflict-of-laws rule: U.S. courts typically apply the *Restatement (Second) of Conflict of Laws* ("most significant relationship"), EU Member State courts apply **Rome I Regulation (EC No 593/2008) Art. 4** (habitual residence of the characteristic performer), and Commonwealth courts (e.g., Ghana, Singapore, England & Wales) apply the **proper law of the contract** (closest and most real connection).`,
    );
    if (ids.has("US") && ids.has("SG")) {
      contractParts.push(
        `If the contract involves an international sale of goods between parties in Contracting States (both the United States and Singapore are CISG Contracting States, whereas Ghana and the UK are not), the **UN Convention on Contracts for the International Sale of Goods (CISG)** may apply automatically unless expressly excluded under Art. 6.`,
      );
    }
  } else if (jurisdictions.length === 1) {
    contractParts.push(`Single identified jurisdiction (${jurisdictions[0].name}): ${jurisdictions[0].contractLawBaseline}`);
  } else {
    contractParts.push("NOCTIS_JURISDICTION_UNRESOLVED: Specify the contracting parties' domiciles, place of performance, and any express governing-law / forum-selection clause to determine applicable contract law.");
  }

  // Competent Courts & Forum Selection
  const hague2005Parties = jurisdictions.filter((j) => j.hagueChoiceOfCourt2005Party).map((j) => j.name);
  const nonHague2005 = jurisdictions.filter((j) => !j.hagueChoiceOfCourt2005Party && j.sovereigntyStatus !== "TREATY_GOVERNED_REGION").map((j) => j.name);
  const forumParts: string[] = [
    `Competent courts depend on (1) any exclusive **forum-selection / choice-of-court clause** or **arbitration agreement**, (2) **personal jurisdiction / presence** (e.g., incorporation in ${ids.has("GH") ? "Ghana" : "home state"}, commercial operations in ${ids.has("US") ? "the United States" : "operating states"}, counterparty domicile in ${ids.has("SG") ? "Singapore" : "counterparty state"}), and (3) *forum non conveniens* or *lis pendens* doctrines.`,
  ];
  if (hague2005Parties.length > 0 || nonHague2005.length > 0) {
    forumParts.push(
      `Under the **2005 Hague Choice of Court Convention**, exclusive court-selection clauses are treaty-enforced between Contracting Parties (${hague2005Parties.length ? hague2005Parties.join(", ") : "none of the detected jurisdictions"}), whereas non-parties (${nonHague2005.length ? nonHague2005.join(", ") : "none"}) evaluate court clauses under domestic procedural law (e.g., *Atlantic Marine* in U.S. federal courts; common-law stay principles in Ghana).`,
    );
  }

  // Data Protection & Cross-Border Sovereignty
  const privacyParts: string[] = [];
  if (ids.has("EU") || /\bgdpr|european\s+residents|eu\s+data/i.test(prompt)) {
    privacyParts.push(
      `**EU GDPR (Reg. (EU) 2016/679) Applicability**: Under **Article 3(2)**, the GDPR applies extraterritorially to non-EU controllers/processors if they offer goods/services to or monitor the behavior of individuals in the EU — regardless of incorporation in Ghana, operations in the U.S., or contracting in Singapore. Cross-border transfers outside the EEA require a **Chapter V** lawful mechanism (adequacy decision, Standard Contractual Clauses [SCCs] + Transfer Impact Assessment, or Binding Corporate Rules) and an **Art. 27 EU Representative** where applicable.`,
    );
  }
  for (const j of jurisdictions.filter((x) => x.id !== "EU")) {
    privacyParts.push(`**${j.name}**: ${j.dataProtectionFramework}.`);
  }
  if (privacyParts.length === 0) {
    privacyParts.push("Identify where data subjects reside, where data is hosted, and where processing occurs to determine applicable data-sovereignty and cross-border transfer obligations.");
  }

  // Arbitration & 1958 New York Convention
  const nyMembers = jurisdictions.filter((j) => j.nyConvention1958Member).map((j) => j.name);
  const nonNy = jurisdictions.filter((j) => !j.nyConvention1958Member).map((j) => j.name);
  const arbitrationAnalysis =
    jurisdictions.length > 0
      ? `**1958 New York Convention Status**: ${nyMembers.length > 0 ? `Contracting States/territories among detected jurisdictions: **${nyMembers.join(", ")}** — international commercial arbitral awards (e.g., seated in Singapore under SIAC, London under LCIA, Paris under ICC, or Accra under Ghana ADR Act 2010) are broadly enforceable across all NY Convention states subject only to narrow Article V defenses.` : "No NY Convention contracting states detected."} ${nonNy.length > 0 ? `Non-member / special regime: ${nonNy.join(", ")}.` : ""} Arbitral awards generally enjoy far wider cross-border enforceability than national court judgments.`
      : "Specify the arbitral seat and jurisdictions where enforcement assets are located to assess 1958 New York Convention or ICSID enforceability.";

  // Foreign Judgment Recognition
  const foreignJudgmentParts = jurisdictions.map((j) => `- **${j.name}**: ${j.foreignJudgmentNote}`);
  const foreignJudgmentAnalysis =
    foreignJudgmentParts.length > 0
      ? `Foreign court judgments are NOT automatically enforceable worldwide (unlike NY Convention arbitral awards); recognition depends on bilateral/multilateral treaties, statutory reciprocity, or comity:\n${foreignJudgmentParts.join("\n")}`
      : "Foreign judgment recognition depends on the enforcing country's domestic reciprocity statutes, common-law comity, or applicable treaties (e.g., Hague 2005 / Hague 2019 Judgments Convention).";

  // Mandatory Overriding Rules (lois de police)
  const mandatoryOverridingRules: string[] = [
    "Data protection and privacy statutes (e.g., EU GDPR Art. 3(2), Ghana Act 843, Singapore PDPA, U.S. state privacy laws) cannot be waived by private choice-of-law clauses.",
    "Sanctions, export controls (OFAC, EU sanctions, UNSC Ch. VII), anti-bribery (FCPA, UK Bribery Act), and competition/antitrust laws apply mandatorily regardless of contract governing law.",
    "Mandatory local employment, tax withholding, corporate registration, and consumer-protection rules override inconsistent private contract choices.",
  ];

  // Binding vs. Nonbinding International Law Guard
  const bindingGuard: string[] = [
    "**Primary Binding International Law**: Ratified treaties (binding ONLY on state parties in force), customary international law (state practice + *opinio juris*), *jus cogens* peremptory norms, and UN Security Council resolutions under Chapter VII.",
    "**Nonbinding International Instruments**: UN General Assembly (UNGA) resolutions, nonbinding declarations, agency guidelines, and soft-law model principles are NOT automatically binding law unless incorporated by treaty, domestic legislation, or crystallized into customary international law.",
  ];
  if (antarcticaTreatyRegionTriggered) {
    bindingGuard.push(
      "**Antarctica Classification**: Antarctica is modeled strictly as a **treaty-governed region** under the Antarctic Treaty System (1959, Art. IV sovereignty freeze) — NEVER as a sovereign national legal system.",
    );
  }

  const unresolvedCrossBorderQuestions: string[] = [
    "Does the written contract contain an express governing-law clause, exclusive choice-of-court clause, or international arbitration clause (and arbitral seat)?",
    "Which corporate entity acts as data controller versus data processor for EU/other personal data, and are EU Standard Contractual Clauses (SCCs) / Data Processing Agreements executed?",
    "Where are the counterparty's attachable assets located for practical judgment or arbitral-award enforcement?",
    "Are any sector-specific regulatory licenses, tax permanent-establishment thresholds, or sanctions/export-control restrictions triggered?",
  ];

  return {
    engineId: "NOCTIS-LEGAL-GLOBAL-001",
    detectedJurisdictions: jurisdictions,
    detectedInstitutions: institutions,
    antarcticaTreatyRegionTriggered,
    universalCriminalJurisdictionNote: asksUniversalCriminal
      ? "**Critical Legal Distinction**: *Universal Legal Intelligence* (researching all human legal systems worldwide) is distinct from *Universal Criminal Jurisdiction* in international law, which is a narrow doctrine permitting states to prosecute grave international crimes (e.g., piracy, genocide, war crimes, crimes against humanity, torture under the CAT) regardless of territoriality or nationality, subject to each state's domestic enabling statutes and official-immunity rules."
      : undefined,
    governingContractLawAnalysis: contractParts.join("\n\n"),
    competentCourtsAndForumAnalysis: forumParts.join("\n\n"),
    dataProtectionAndSovereigntyAnalysis: privacyParts.join("\n\n"),
    arbitrationAndNewYorkConventionAnalysis: arbitrationAnalysis,
    foreignJudgmentEnforcementAnalysis: foreignJudgmentAnalysis,
    mandatoryOverridingRules,
    internationalBindingVsNonbindingGuard: bindingGuard,
    unresolvedCrossBorderQuestions,
    universalBoundaryNotice:
      "NOCTIS UNIVERSAL CORE Architecture Boundary: NOCTIS-LEGAL governs all human legal systems, treaties, jurisdictions, and cross-border conflict-of-laws; physical and mathematical laws of nature belong separately to NOCTIS-SCIENCE.",
  };
}

export function compareGlobalLegalSystems(jurisdictionIds: string[], topic: string): ComparativeLegalResult {
  const matched = jurisdictionIds
    .map((id) =>
      GLOBAL_JURISDICTION_REGISTRY.find(
        (j) =>
          j.id.toLowerCase() === id.toLowerCase() ||
          j.isoCode.toLowerCase() === id.toLowerCase() ||
          j.name.toLowerCase().includes(id.toLowerCase()) ||
          j.aliases.some((a) => a.trim() === id.toLowerCase()),
      ),
    )
    .filter((x): x is GlobalJurisdictionProfile => Boolean(x));

  const unique = Array.from(new Map(matched.map((j) => [j.id, j])).values());

  const similarities: string[] = [];
  const differences: string[] = [];
  const crossBorderNotes: string[] = [];

  const traditions = new Set(unique.map((u) => u.primaryTradition));
  if (unique.every((u) => u.nyConvention1958Member) && unique.length >= 2) {
    similarities.push("All compared jurisdictions are Contracting States to the 1958 New York Convention on Recognition and Enforcement of Foreign Arbitral Awards.");
  }
  if (unique.some((u) => u.id === "GH") && unique.some((u) => u.id === "GB")) {
    similarities.push("Both Ghana and England & Wales share a foundational common-law heritage, adversarial procedure, and equitable remedies.");
    differences.push(
      "Ghana's **Contracts Act, 1960 (Act 25)** statutorily reformed classical English consideration and privity doctrines decades earlier (e.g., § 5 third-party rights, §§ 8–10 consideration exceptions), AND Article 11 of Ghana's 1992 Constitution explicitly integrates **customary law** alongside common law and statutory enactments.",
    );
  }
  if (traditions.size > 1) {
    differences.push(
      `Distinct primary legal traditions (${Array.from(traditions).join(" vs. ")}): Common-law jurisdictions prioritize binding judicial precedent (*stare decisis*) and party-driven drafting, whereas civil-law systems prioritize codified statutes (e.g., Code civil / BGB) with statutory good-faith obligations, and mixed/customary/Islamic systems integrate constitutional, statutory, customary, or religious sources.`,
    );
  }
  if (unique.some((u) => u.id === "US") && unique.some((u) => u.id === "EU")) {
    differences.push(
      "U.S. vs. EU Regulatory Philosophy: The EU relies on comprehensive horizontal supranational regulations (GDPR, EU AI Act Reg. (EU) 2024/1689 risk-tier framework) directly applicable across 27 Member States, whereas the U.S. combines federal sectoral statutes, agency enforcement (FTC, NIST RMF guidance), and state-by-state legislation (CCPA/CPRA, Colorado AI Act).",
    );
  }

  crossBorderNotes.push(
    "A court decision in one sovereign state is NOT automatically binding precedent in another sovereign state (at most persuasive authority in shared common-law traditions).",
    "When comparing non-English legal systems, the official-language text controls over any English translation.",
  );

  return {
    topic: topic || "Comparative Legal System Analysis",
    jurisdictionsCompared: unique.map((u) => ({
      id: u.id,
      name: u.name,
      region: u.region,
      primaryTradition: u.primaryTradition,
      secondaryTraditions: u.secondaryTraditions,
      highestCourt: u.highestCourt,
      officialLegalLanguages: u.officialLegalLanguages,
      contractLawBaseline: u.contractLawBaseline,
      dataProtectionFramework: u.dataProtectionFramework,
      nyConvention1958Member: u.nyConvention1958Member,
      primaryRepositories: u.primaryRepositories,
    })),
    structuralSimilarities: similarities.length
      ? similarities
      : ["Both systems recognize constitutional/statutory hierarchy and distinguish primary authority from commentary."],
    structuralDifferences: differences.length
      ? differences
      : ["Review jurisdiction-specific statutory codes, procedural rules, and highest-court interpretations before relying on comparative analogies."],
    crossBorderInteractionNotes: crossBorderNotes,
    verificationCaveat:
      "Comparative summaries identify structural rules and primary repositories; verify exact statutory wording and current amendments in each jurisdiction's official gazette or court database before filing or executing cross-border instruments.",
  };
}

export function buildMultilingualLegalProvenance(params: {
  originalLanguage: string;
  targetLanguage?: string;
  isOfficialTranslation?: boolean;
  isMultilateralTreaty?: boolean;
}): MultilingualLegalProvenance {
  const orig = params.originalLanguage.trim() || "English";
  const target = (params.targetLanguage || "English").trim();
  const sameLang = orig.toLowerCase() === target.toLowerCase();

  return {
    originalLanguage: orig,
    targetLanguage: target,
    translationStatus: sameLang
      ? "AUTHENTIC_ORIGINAL"
      : params.isOfficialTranslation
        ? "OFFICIAL_TRANSLATION"
        : "AI_RESEARCH_TRANSLATION_NOT_AUTHORITATIVE",
    originalTextPreserved: true,
    definedTermsWarning: sameLang
      ? "Operating in the source authority's original language; verify official gazette publication."
      : `Original ${orig} text must be preserved alongside the ${target} translation. Machine/AI translations are NOT legally authoritative; legal terms of art (e.g., force majeure, bonne foi, Treu und Glauben, bona fide, consideration, wakf) often carry jurisdiction-specific meanings that cannot be assumed equivalent across legal traditions.`,
    treatyAuthenticityNote: params.isMultilateralTreaty
      ? "Under Vienna Convention on the Law of Treaties (1969) Art. 33, multilateral treaties authenticated in multiple languages (e.g., all 6 UN official languages: Arabic, Chinese, English, French, Russian, Spanish) are equally authoritative in each authentic language unless the treaty provides that a particular text prevails."
      : undefined,
  };
}

export function isGlobalOrCrossBorderLegalQuery(prompt: string): boolean {
  const lower = prompt.toLowerCase();
  const detected = detectGlobalJurisdictionsAndInstitutions(prompt);
  if (detected.jurisdictions.length >= 2) return true;
  if (detected.institutions.length >= 1) return true;
  if (detected.jurisdictions.some((j) => j.id !== "US")) return true;
  return /\b(?:conflict\s+of\s+laws|private\s+international\s+law|public\s+international\s+law|customary\s+international\s+law|treaty\s+ratification|un\s+general\s+assembly|unga\s+resolution|new\s+york\s+convention|icsid|permanent\s+court\s+of\s+arbitration|international\s+court\s+of\s+justice|international\s+criminal\s+court|foreign\s+judgment\s+enforcement|antarctic\s+treaty|hague\s+convention|rome\s+i\b|cisg\b|comparative\s+law|cross-border\s+(?:contract|dispute|transfer|litigation))\b/i.test(
    lower,
  );
}

export function buildGlobalLegalMarkdownSection(result: GlobalConflictOfLawsResult): string {
  const lines: string[] = [];
  lines.push("## Global / Universal Cross-System Legal Analysis (`NOCTIS-LEGAL-GLOBAL-001`)");
  if (result.detectedJurisdictions.length > 0) {
    lines.push(
      `**Detected Legal Systems**: ${result.detectedJurisdictions
        .map((j) => `${j.name} (${j.primaryTradition}${j.secondaryTraditions.length ? ` / ${j.secondaryTraditions.join(", ")}` : ""}, ${j.region})`)
        .join(" · ")}`,
    );
  }
  if (result.detectedInstitutions.length > 0) {
    lines.push(
      `**International / Supranational Institutions**: ${result.detectedInstitutions.map((i) => `${i.name} (${i.acronym})`).join(" · ")}`,
    );
  }
  if (result.universalCriminalJurisdictionNote) {
    lines.push(`\n${result.universalCriminalJurisdictionNote}`);
  }
  lines.push(`\n### 1. Governing Contract & Substantive Law\n${result.governingContractLawAnalysis}`);
  lines.push(`\n### 2. Competent Courts & Forum Selection\n${result.competentCourtsAndForumAnalysis}`);
  lines.push(`\n### 3. Data Protection & Cross-Border Sovereignty\n${result.dataProtectionAndSovereigntyAnalysis}`);
  lines.push(`\n### 4. International Arbitration (1958 New York Convention)\n${result.arbitrationAndNewYorkConventionAnalysis}`);
  lines.push(`\n### 5. Foreign Judgment Recognition & Enforcement\n${result.foreignJudgmentEnforcementAnalysis}`);
  lines.push(
    `\n### 6. Mandatory Overriding Rules (*Lois de Police*) & International Legal-Force Hierarchy\n${[
      ...result.mandatoryOverridingRules,
      ...result.internationalBindingVsNonbindingGuard,
    ]
      .map((x) => `- ${x}`)
      .join("\n")}`,
  );
  lines.push(
    `\n### 7. Unresolved Cross-Border Facts Requiring Verification\n${result.unresolvedCrossBorderQuestions
      .map((q) => `- ${q}`)
      .join("\n")}`,
  );
  return lines.join("\n");
}


// ============================================================================
// 6. ENGINE 1: STRUCTURED GLOBAL LEGAL INTAKE INTELLIGENCE
//    Extracts matterType, parties, locations, dates, governingLaw, disputeResolution,
//    relevantFacts, desiredOutcome, proceduralStatus, missingInformation[] — NEVER invents facts!
// ============================================================================

export interface StructuredLegalIntakeResult {
  engineId: "ENGINE_01_LEGAL_INTAKE";
  status: "COMPLETE_FOR_ANALYSIS" | "NOCTIS_LEGAL_INTAKE_INCOMPLETE";
  matterType: string;
  parties: string[];
  locations: string[];
  contractOrEventDate: string;
  governingLaw: string;
  disputeResolution: string;
  relevantFacts: string[];
  desiredOutcome: string;
  proceduralStatus: string;
  missingInformation: string[];
  requiredIntakeQuestions: string[];
  privilegeWarning: string;
}

export function runStructuredLegalIntake(prompt: string): StructuredLegalIntakeResult {
  const q = prompt.trim();
  const detected = detectGlobalJurisdictionsAndInstitutions(q);

  const matterType = /\b(arbitrat|commercial\s+(?:agreement|contract|dispute)|payment\s+dispute|breach\s+of\s+contract)\b/i.test(q)
    ? "Commercial contract / cross-border dispute"
    : /\b(treaty|convention|ratif|international\s+court|icj|icc|unga)\b/i.test(q)
      ? "International law / treaty obligation inquiry"
      : /\b(gdpr|hipaa|ccpa|cpra|privacy|data\s+protection|ai\s+act)\b/i.test(q)
        ? "Data protection / regulatory compliance"
        : /\b(fourth\s+amendment|first\s+amendment|due\s+process|constitutional)\b/i.test(q)
          ? "Constitutional / public law"
          : /\b(negligence|tort|injury|malpractice)\b/i.test(q)
            ? "Civil tort / liability"
            : /\b(criminal|indictment|suppress|sentencing)\b/i.test(q)
              ? "Criminal law / procedure"
              : "General legal inquiry (specify exact practice area)";

  const parties: string[] = [];
  const partyMatches = q.match(/\b(?:U\.?S\.?|American|German|French|Ghanaian|Singapore(?:an)?|UK|British|EU|Chinese|Japanese)\s+(?:company|corporation|entity|resident|business|party|government)\b/gi);
  if (partyMatches) {
    for (const pm of partyMatches) {
      if (!parties.includes(pm)) parties.push(pm);
    }
  }
  if (parties.length === 0) parties.push("UNKNOWN — parties not explicitly named");

  const locations = detected.jurisdictions.map((j) => j.name);
  const dateMatch = q.match(/\b((?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},\s+\d{4}|\d{4}-\d{2}-\d{2}|\b(?:19|20)\d{2}\b)\b/i);
  const contractOrEventDate = dateMatch ? dateMatch[1]! : "UNKNOWN — exact contract/event date required";

  const govLawMatch = q.match(/\bgoverned\s+by\s+([A-Za-z\s]+?)\s+law\b/i);
  const governingLaw = govLawMatch ? `${govLawMatch[1]!.trim()} law (stated by user — verify written clause)` : "UNKNOWN — governing-law clause not provided";

  const disputeResolution = /\barbitration\s+clause|siac|icc\s+arbitration|lcia|aaa|icsid\b/i.test(q)
    ? "Arbitration clause referenced (verify seat, institution, scope, and lex arbitri)"
    : /\bforum\s+selection|exclusive\s+jurisdiction|court\b/i.test(q)
      ? "Litigation / court forum referenced (verify exclusive choice-of-court clause)"
      : "UNKNOWN — court vs. arbitration clause not provided";

  const proceduralStatus = /\b(judgment|award\s+rendered|enforce\s+an?\s+(?:judgment|award))\b/i.test(q)
    ? "Post-judgment / enforcement stage"
    : /\b(filed|complaint|motion|pending\s+litigation|lawsuit\s+filed|appeal)\b/i.test(q)
      ? "Pending court / tribunal proceeding"
      : "Pre-litigation or UNKNOWN (confirm whether proceedings have commenced)";

  const desiredOutcome = /\benforce|recover|payment|damages\b/i.test(q)
    ? "Enforcement / payment recovery / damages assessment"
    : /\bdefend|dismiss|defense\b/i.test(q)
      ? "Defense / risk mitigation"
      : "Legal rights, obligations, and risk assessment";

  const relevantFacts: string[] = [];
  if (/\bnegotiat(?:ed|ion)\b/i.test(q)) relevantFacts.push("Negotiation location referenced (allegation/user fact)");
  if (/\bpayment\b/i.test(q)) relevantFacts.push("Payment obligation / dispute referenced (verify invoice & contract terms)");
  if (/\bperform(?:ed|ance)\b/i.test(q)) relevantFacts.push("Place of performance referenced (verify delivery milestones)");
  if (/\bpersonal\s+(?:data|information)|gdpr\b/i.test(q)) relevantFacts.push("Cross-border personal data processing referenced");
  if (relevantFacts.length === 0) relevantFacts.push("Limited factual narrative supplied — material facts require verification");

  const missingInformation: string[] = [];
  const requiredIntakeQuestions: string[] = [];
  if (contractOrEventDate.startsWith("UNKNOWN")) {
    missingInformation.push("Exact date of contract execution, conduct, or breach (needed for temporal law & limitation periods).");
    requiredIntakeQuestions.push("When was the agreement executed and when did the disputed conduct or breach occur?");
  }
  if (governingLaw.startsWith("UNKNOWN")) {
    missingInformation.push("Written governing-law clause (if any) and whether CISG was expressly excluded.");
    requiredIntakeQuestions.push("Does the written contract contain an express governing-law clause (and for goods, does it opt out of the CISG)?");
  }
  if (disputeResolution.startsWith("UNKNOWN") || /verify seat/i.test(disputeResolution)) {
    missingInformation.push("Exact text of the dispute-resolution / arbitration clause (seat, arbitral rules, institution, scope).");
    requiredIntakeQuestions.push("What is the exact wording, seat, and administering institution of any forum-selection or arbitration clause?");
  }
  if (locations.length === 0) {
    missingInformation.push("Countries, states, or legal systems implicated by parties, performance, and assets.");
    requiredIntakeQuestions.push("Which countries or U.S. states are involved (incorporation, performance, injury, assets)?");
  }

  const isIncomplete = missingInformation.length >= 3 || (locations.length === 0 && q.length < 90);

  return {
    engineId: "ENGINE_01_LEGAL_INTAKE",
    status: isIncomplete ? "NOCTIS_LEGAL_INTAKE_INCOMPLETE" : "COMPLETE_FOR_ANALYSIS",
    matterType,
    parties,
    locations: locations.length > 0 ? locations : ["UNKNOWN"],
    contractOrEventDate,
    governingLaw,
    disputeResolution,
    relevantFacts,
    desiredOutcome,
    proceduralStatus,
    missingInformation,
    requiredIntakeQuestions,
    privilegeWarning:
      "Uploading facts or documents into NOCTIS-LEGAL does NOT automatically create attorney-client privilege or work-product protection.",
  };
}

// ============================================================================
// 7. ENGINE 9: INTERNATIONAL LAW & TREATY INTELLIGENCE (UNTC / ICJ / ICC / UNCITRAL)
//    Explicitly verifies party status, signature vs. ratification, entry into force,
//    reservations/declarations, and returns "UNKNOWN" rather than guessing!
// ============================================================================

export interface TreatyPartyStatusRecord {
  treatyId: string;
  treatyName: string;
  countryIso: string;
  countryName: string;
  isParty: "YES" | "NO" | "UNKNOWN";
  actionType: "RATIFIED" | "ACCEDED" | "SIGNED_NOT_RATIFIED" | "NON_PARTY" | "UNKNOWN";
  entryIntoForceDate: string;
  reservationsAndDeclarations: string[];
  amendmentsApplied: string[];
  remainsInForce: "YES" | "NO" | "UNKNOWN";
  bindingClassification: InternationalInstrumentBindingness;
  officialRepository: string;
  verificationStatus: "VERIFIED" | "PARTIAL" | "UNKNOWN";
  verificationNote: string;
}

const VERIFIED_TREATY_MATRIX: TreatyPartyStatusRecord[] = [
  {
    treatyId: "UN_NEW_YORK_CONVENTION_1958",
    treatyName: "Convention on the Recognition and Enforcement of Foreign Arbitral Awards (New York, 1958)",
    countryIso: "US",
    countryName: "United States",
    isParty: "YES",
    actionType: "ACCEDED",
    entryIntoForceDate: "1970-12-29",
    reservationsAndDeclarations: ["Reciprocity reservation (Art. I(3))", "Commercial reservation (Art. I(3))"],
    amendmentsApplied: ["Implemented domestically via Federal Arbitration Act Chapter 2 (9 U.S.C. §§ 201–208)"],
    remainsInForce: "YES",
    bindingClassification: "BINDING_TREATY_ON_PARTIES",
    officialRepository: "https://treaties.un.org (UN Treaty Collection) / https://uncitral.un.org",
    verificationStatus: "VERIFIED",
    verificationNote: "Contracting State with reciprocity and commercial reservations; verify exact territorial declarations on UNTC.",
  },
  {
    treatyId: "UN_NEW_YORK_CONVENTION_1958",
    treatyName: "Convention on the Recognition and Enforcement of Foreign Arbitral Awards (New York, 1958)",
    countryIso: "DE",
    countryName: "Germany",
    isParty: "YES",
    actionType: "RATIFIED",
    entryIntoForceDate: "1961-09-28",
    reservationsAndDeclarations: ["Reciprocity reservation withdrawn in 1998; broad pro-enforcement under ZPO § 1061"],
    amendmentsApplied: ["Implemented via German Code of Civil Procedure (ZPO) Book 10, § 1061"],
    remainsInForce: "YES",
    bindingClassification: "BINDING_TREATY_ON_PARTIES",
    officialRepository: "https://treaties.un.org (UN Treaty Collection) / https://uncitral.un.org",
    verificationStatus: "VERIFIED",
    verificationNote: "Contracting State since 1961; German courts enforce NY Convention awards under ZPO § 1061.",
  },
  {
    treatyId: "UN_NEW_YORK_CONVENTION_1958",
    treatyName: "Convention on the Recognition and Enforcement of Foreign Arbitral Awards (New York, 1958)",
    countryIso: "FR",
    countryName: "France",
    isParty: "YES",
    actionType: "RATIFIED",
    entryIntoForceDate: "1959-09-24",
    reservationsAndDeclarations: ["Reciprocity reservation (Art. I(3)); commercial reservation withdrawn in 1989"],
    amendmentsApplied: ["French Code of Civil Procedure Arts. 1514–1527 (even more favorable domestic regime under Art. VII(1))"],
    remainsInForce: "YES",
    bindingClassification: "BINDING_TREATY_ON_PARTIES",
    officialRepository: "https://treaties.un.org (UN Treaty Collection)",
    verificationStatus: "VERIFIED",
    verificationNote: "Original 1959 party; French law applies favorable domestic exequatur rules via Art. VII(1).",
  },
  {
    treatyId: "UN_NEW_YORK_CONVENTION_1958",
    treatyName: "Convention on the Recognition and Enforcement of Foreign Arbitral Awards (New York, 1958)",
    countryIso: "GH",
    countryName: "Ghana",
    isParty: "YES",
    actionType: "ACCEDED",
    entryIntoForceDate: "1968-07-08",
    reservationsAndDeclarations: ["No Art. I(3) reciprocity or commercial reservations recorded"],
    amendmentsApplied: ["Implemented domestically via Ghana Alternative Dispute Resolution Act, 2010 (Act 798)"],
    remainsInForce: "YES",
    bindingClassification: "BINDING_TREATY_ON_PARTIES",
    officialRepository: "https://treaties.un.org (UN Treaty Collection)",
    verificationStatus: "VERIFIED",
    verificationNote: "Contracting State since 1968; enforceable through Ghanaian High Court under Act 798.",
  },
  {
    treatyId: "UN_NEW_YORK_CONVENTION_1958",
    treatyName: "Convention on the Recognition and Enforcement of Foreign Arbitral Awards (New York, 1958)",
    countryIso: "SG",
    countryName: "Singapore",
    isParty: "YES",
    actionType: "ACCEDED",
    entryIntoForceDate: "1986-11-19",
    reservationsAndDeclarations: ["Reciprocity reservation (Art. I(3))"],
    amendmentsApplied: ["Implemented domestically via International Arbitration Act 1994"],
    remainsInForce: "YES",
    bindingClassification: "BINDING_TREATY_ON_PARTIES",
    officialRepository: "https://treaties.un.org (UN Treaty Collection)",
    verificationStatus: "VERIFIED",
    verificationNote: "Major international arbitration hub (SIAC); Contracting State with reciprocity reservation.",
  },
  {
    treatyId: "UN_CISG_1980",
    treatyName: "United Nations Convention on Contracts for the International Sale of Goods (CISG, 1980)",
    countryIso: "US",
    countryName: "United States",
    isParty: "YES",
    actionType: "RATIFIED",
    entryIntoForceDate: "1988-01-01",
    reservationsAndDeclarations: ["Article 95 reservation (declares not bound by Art. 1(1)(b) indirect conflict-of-law application)"],
    amendmentsApplied: ["Applies automatically to qualifying commercial sales of goods unless opted out under Art. 6"],
    remainsInForce: "YES",
    bindingClassification: "BINDING_TREATY_ON_PARTIES",
    officialRepository: "https://treaties.un.org / https://uncitral.un.org",
    verificationStatus: "VERIFIED",
    verificationNote: "U.S. Article 95 reservation is critical: CISG applies via Art. 1(1)(a) when BOTH parties are in Contracting States (e.g., US + Germany + France + Singapore).",
  },
  {
    treatyId: "UN_CISG_1980",
    treatyName: "United Nations Convention on Contracts for the International Sale of Goods (CISG, 1980)",
    countryIso: "DE",
    countryName: "Germany",
    isParty: "YES",
    actionType: "RATIFIED",
    entryIntoForceDate: "1991-01-01",
    reservationsAndDeclarations: ["Declaration regarding Art. 95 states (Art. 1(1)(b) not applied where other state made Art. 95 reservation)"],
    amendmentsApplied: ["Applies automatically to B2B international sale of goods unless excluded under Art. 6"],
    remainsInForce: "YES",
    bindingClassification: "BINDING_TREATY_ON_PARTIES",
    officialRepository: "https://treaties.un.org / https://uncitral.un.org",
    verificationStatus: "VERIFIED",
    verificationNote: "Both Germany and the U.S. are CISG Contracting States — verify whether contract is for goods vs. services and whether CISG was excluded under Art. 6.",
  },
  {
    treatyId: "UN_CISG_1980",
    treatyName: "United Nations Convention on Contracts for the International Sale of Goods (CISG, 1980)",
    countryIso: "GB",
    countryName: "United Kingdom",
    isParty: "NO",
    actionType: "NON_PARTY",
    entryIntoForceDate: "NOT_APPLICABLE",
    reservationsAndDeclarations: [],
    amendmentsApplied: [],
    remainsInForce: "NO",
    bindingClassification: "BINDING_TREATY_ON_PARTIES",
    officialRepository: "https://treaties.un.org / https://uncitral.un.org",
    verificationStatus: "VERIFIED",
    verificationNote: "The United Kingdom is NOT a Contracting State to the CISG.",
  },
  {
    treatyId: "UN_CISG_1980",
    treatyName: "United Nations Convention on Contracts for the International Sale of Goods (CISG, 1980)",
    countryIso: "GH",
    countryName: "Ghana",
    isParty: "NO",
    actionType: "SIGNED_NOT_RATIFIED",
    entryIntoForceDate: "NOT_IN_FORCE_FOR_STATE",
    reservationsAndDeclarations: ["Signed April 11, 1980; ratification/accession not completed"],
    amendmentsApplied: [],
    remainsInForce: "NO",
    bindingClassification: "BINDING_TREATY_ON_PARTIES",
    officialRepository: "https://treaties.un.org",
    verificationStatus: "VERIFIED",
    verificationNote: "Signature alone does NOT bind Ghana as a Contracting Party to the CISG without ratification/accession and entry into force.",
  },
  {
    treatyId: "HAGUE_CHOICE_OF_COURT_2005",
    treatyName: "Hague Convention of 30 June 2005 on Choice of Court Agreements",
    countryIso: "US",
    countryName: "United States",
    isParty: "NO",
    actionType: "SIGNED_NOT_RATIFIED",
    entryIntoForceDate: "NOT_IN_FORCE_FOR_STATE",
    reservationsAndDeclarations: ["Signed January 19, 2009; NOT ratified by U.S. Senate"],
    amendmentsApplied: [],
    remainsInForce: "NO",
    bindingClassification: "BINDING_TREATY_ON_PARTIES",
    officialRepository: "https://www.hcch.net",
    verificationStatus: "VERIFIED",
    verificationNote: "Signed but NOT ratified by the United States; NOT binding on U.S. courts.",
  },
  {
    treatyId: "ROME_STATUTE_ICC_1998",
    treatyName: "Rome Statute of the International Criminal Court (1998)",
    countryIso: "US",
    countryName: "United States",
    isParty: "NO",
    actionType: "NON_PARTY",
    entryIntoForceDate: "NOT_IN_FORCE_FOR_STATE",
    reservationsAndDeclarations: ["Signed Dec 31, 2000; notified UN Secretary-General May 6, 2002 of intent not to become a party"],
    amendmentsApplied: [],
    remainsInForce: "NO",
    bindingClassification: "BINDING_TREATY_ON_PARTIES",
    officialRepository: "https://treaties.un.org / https://www.icc-cpi.int",
    verificationStatus: "VERIFIED",
    verificationNote: "The United States is NOT a State Party to the Rome Statute.",
  },
];

export function analyzeTreatyObligation(params: {
  treatyQuery: string;
  countryQuery?: string;
}): {
  engineId: "ENGINE_09_TREATY_INTELLIGENCE";
  query: string;
  matchedRecords: TreatyPartyStatusRecord[];
  isNonbindingInstrumentAlert: boolean;
  nonbindingExplanation: string | null;
  verificationSummary: string;
} {
  const tq = (params.treatyQuery || "").trim();
  const cq = (params.countryQuery || "").trim();
  const combined = `${tq} ${cq}`.toLowerCase();

  // Catch nonbinding UNGA resolutions / declarations explicitly!
  const isNonbinding = /\b(general\s+assembly\s+resolution|unga\s+resolution|universal\s+declaration|nonbinding\s+declaration|soft\s+law|model\s+law)\b/i.test(combined);

  const detectedJ = detectGlobalJurisdictionsAndInstitutions(combined).jurisdictions;
  const targetIsos = new Set(detectedJ.map((j) => j.id));
  if (cq && cq.length === 2) targetIsos.add(cq.toUpperCase());

  const matchesTreatyKey = (rec: TreatyPartyStatusRecord): boolean => {
    if (/new\s+york\s+convention|arbitral\s+award|1958/i.test(combined) && rec.treatyId === "UN_NEW_YORK_CONVENTION_1958") return true;
    if (/\bcisg\b|sale\s+of\s+goods|1980/i.test(combined) && rec.treatyId === "UN_CISG_1980") return true;
    if (/choice\s+of\s+court|hague\s+2005/i.test(combined) && rec.treatyId === "HAGUE_CHOICE_OF_COURT_2005") return true;
    if (/rome\s+statute|\bicc\b|international\s+criminal\s+court/i.test(combined) && rec.treatyId === "ROME_STATUTE_ICC_1998") return true;
    return rec.treatyName.toLowerCase().includes(tq.toLowerCase()) && tq.length >= 4;
  };

  let matched = VERIFIED_TREATY_MATRIX.filter(
    (rec) => matchesTreatyKey(rec) && (targetIsos.size === 0 || targetIsos.has(rec.countryIso)),
  );

  // If a country was asked for a treaty not in our verified matrix, return explicit UNKNOWN — NEVER guess!
  if (matched.length === 0 && !isNonbinding) {
    matched = [
      {
        treatyId: "UNKNOWN_TREATY_OR_STATE_PAIR",
        treatyName: tq || "UNKNOWN",
        countryIso: Array.from(targetIsos)[0] || "UNKNOWN",
        countryName: cq || detectedJ[0]?.name || "UNKNOWN",
        isParty: "UNKNOWN",
        actionType: "UNKNOWN",
        entryIntoForceDate: "UNKNOWN",
        reservationsAndDeclarations: ["UNKNOWN — verify live depositary status on UN Treaty Collection (treaties.un.org)"],
        amendmentsApplied: ["UNKNOWN"],
        remainsInForce: "UNKNOWN",
        bindingClassification: "BINDING_TREATY_ON_PARTIES",
        officialRepository: "https://treaties.un.org",
        verificationStatus: "UNKNOWN",
        verificationNote:
          "Live depositary status for this exact treaty/country pair is not verified in the local treaty vault. Noctis marks status as UNKNOWN rather than assuming ratification or reservations.",
      },
    ];
  }

  return {
    engineId: "ENGINE_09_TREATY_INTELLIGENCE",
    query: `${tq}${cq ? ` (${cq})` : ""}`,
    matchedRecords: matched,
    isNonbindingInstrumentAlert: isNonbinding,
    nonbindingExplanation: isNonbinding
      ? "UN General Assembly resolutions, declarations, and UNCITRAL model laws are generally NONBINDING international instruments (unlike ratified treaties or UNSC Chapter VII resolutions), unless specific provisions have crystallized into customary international law or been enacted into domestic legislation."
      : null,
    verificationSummary: isNonbinding
      ? "Instrument classified as NONBINDING international soft law / declaration."
      : matched.every((m) => m.verificationStatus === "VERIFIED")
        ? `Verified ${matched.length} treaty-party record(s) with signature/ratification, entry-into-force, and reservations.`
        : "Treaty party status marked UNKNOWN pending live UN Treaty Collection / depositary verification.",
  };
}

// ============================================================================
// 8. ENGINE 8: LEGISLATION & STATUTORY INTERPRETATION INTELLIGENCE
// ============================================================================

export function analyzeLegislationProvision(params: {
  statuteQuery: string;
  jurisdiction?: string;
  eventDateIso?: string;
}): {
  engineId: "ENGINE_08_LEGISLATION_INTELLIGENCE";
  sourceLevel: "PRIMARY_NATIONAL_LAW" | "REGIONAL_AUTHORITY" | "UNKNOWN";
  statuteTitle: string;
  jurisdiction: string;
  legalStatus: "IN_FORCE" | "REPEALED" | "PROPOSED" | "UNKNOWN";
  retroactivityRule: string;
  interpretiveMethods: string[];
  officialRepository: string;
  verificationStatus: "VERIFIED" | "PARTIAL" | "UNKNOWN";
} {
  const q = (params.statuteQuery || "").trim();
  const lower = q.toLowerCase();

  let sourceLevel: "PRIMARY_NATIONAL_LAW" | "REGIONAL_AUTHORITY" | "UNKNOWN" = "UNKNOWN";
  let jurisdiction = params.jurisdiction || "UNKNOWN";
  let legalStatus: "IN_FORCE" | "REPEALED" | "PROPOSED" | "UNKNOWN" = "UNKNOWN";
  let officialRepository = "UNKNOWN — verify against official national gazette or parliament repository";
  let verificationStatus: "VERIFIED" | "PARTIAL" | "UNKNOWN" = "UNKNOWN";

  if (/\bgdpr|2016\/679|eu\s+ai\s+act|2024\/1689|rome\s+i|593\/2008\b/i.test(lower)) {
    sourceLevel = "REGIONAL_AUTHORITY";
    jurisdiction = "European Union (Directly Applicable Regulation across 27 Member States)";
    legalStatus = "IN_FORCE";
    officialRepository = "https://eur-lex.europa.eu";
    verificationStatus = "VERIFIED";
  } else if (/\b5\s+u\.?s\.?c|44\s+u\.?s\.?c|9\s+u\.?s\.?c|42\s+u\.?s\.?c|18\s+u\.?s\.?c|45\s+c\.?f\.?r|cal\.\s*bus\.?\s*&\s*prof\.\s*code\s*§?\s*16600\b/i.test(lower)) {
    sourceLevel = "PRIMARY_NATIONAL_LAW";
    jurisdiction = /cal\./i.test(lower) ? "United States — California" : "United States Federal";
    legalStatus = "IN_FORCE";
    officialRepository = "https://uscode.house.gov / https://www.govinfo.gov / https://www.ecfr.gov";
    verificationStatus = "VERIFIED";
  } else if (/\bcontracts\s+act.*1960|act\s+25\b|act\s+843|act\s+798/i.test(lower)) {
    sourceLevel = "PRIMARY_NATIONAL_LAW";
    jurisdiction = "Republic of Ghana";
    legalStatus = "IN_FORCE";
    officialRepository = "https://ghalii.org / Parliament of Ghana Acts";
    verificationStatus = "VERIFIED";
  } else if (/\bbgb\b|\bzpo\b|code\s+civil/i.test(lower)) {
    sourceLevel = "PRIMARY_NATIONAL_LAW";
    jurisdiction = /\bcode\s+civil\b/i.test(lower) ? "France" : "Germany";
    legalStatus = "IN_FORCE";
    officialRepository = /\bcode\s+civil\b/i.test(lower) ? "https://www.legifrance.gouv.fr" : "https://www.gesetze-im-internet.de";
    verificationStatus = "PARTIAL";
  }

  return {
    engineId: "ENGINE_08_LEGISLATION_INTELLIGENCE",
    sourceLevel,
    statuteTitle: q || "UNKNOWN",
    jurisdiction,
    legalStatus,
    retroactivityRule: params.eventDateIso
      ? `Temporal Non-Retroactivity Guard (event date ${params.eventDateIso}): Do NOT assume post-${params.eventDateIso} statutory amendments apply retroactively; verify explicit transitional provisions and the version in force on ${params.eventDateIso}.`
      : "General presumption against retroactive application of substantive statutory amendments unless the legislature clearly provides transitional/retroactive effect.",
    interpretiveMethods: [
      "Plain textual meaning & statutory definitions within the act's original language",
      "Structural / whole-act context & statutory exceptions",
      "Jurisdiction-specific interpretive doctrine (e.g., U.S. textualism/Loper Bright independent review vs. EU teleological interpretation vs. civil-code systematic reading)",
      "Transitional provisions & effective-date verification",
    ],
    officialRepository,
    verificationStatus,
  };
}

// ============================================================================
// 9. SECTION 15: 8-SECTION NOCTIS GLOBAL LEGAL REPORT BUILDER
//    Handles complex multi-country disputes (e.g., U.S. + Germany + France + arbitration)
// ============================================================================

export function buildNoctisGlobalLegalReport(prompt: string): {
  title: string;
  intake: StructuredLegalIntakeResult;
  conflictAnalysis: GlobalConflictOfLawsResult;
  treatyChecks: TreatyPartyStatusRecord[];
  eightSections: {
    jurisdictionAssessment: string;
    governingLawAssessment: string;
    arbitrationAssessment: string;
    legalAuthorities: string[];
    evidenceAssessment: {
      establishedOrProvidedFacts: string[];
      unverifiedOrMissingFacts: string[];
      distinctionNotice: string;
    };
    potentialClaimsAndDefenses: string[];
    verificationRecord: {
      overallStatus: "VERIFIED" | "PARTIAL" | "FAILED" | "UNKNOWN";
      unresolvedIssues: string[];
    };
    finalLegalAssessment: string;
  };
  markdown: string;
} {
  const intake = runStructuredLegalIntake(prompt);
  const conflictAnalysis = resolveGlobalConflictOfLaws(prompt);
  const treatyChecks = [
    ...analyzeTreatyObligation({ treatyQuery: "New York Convention", countryQuery: prompt }).matchedRecords,
    ...analyzeTreatyObligation({ treatyQuery: "CISG", countryQuery: prompt }).matchedRecords,
  ].filter((r) => r.verificationStatus === "VERIFIED");

  const jurNames = conflictAnalysis.detectedJurisdictions.map((j) => j.name);
  const jurisdictionAssessment =
    jurNames.length > 0
      ? `${jurNames.join(", ")} identified as potentially relevant. **Court jurisdiction vs. governing law are distinct legal questions**: adjudicatory jurisdiction depends on the contract's forum/arbitration clause, domicile/incorporation, place of performance, and procedural rules (e.g., U.S. personal jurisdiction / FAA, EU Brussels I bis, French/German civil procedure).`
      : "NOCTIS_JURISDICTION_UNRESOLVED: Identify all implicated countries, party domiciles, and forum clauses.";

  const governingLawAssessment = `${conflictAnalysis.governingContractLawAnalysis} Status of express governing-law clause: ${intake.governingLaw}.`;
  const arbitrationAssessment = `${conflictAnalysis.arbitrationAndNewYorkConventionAnalysis} Disputed clause parameters to verify: arbitration scope, arbitral seat (*lex arbitri*), administering institution (e.g., ICC, DIS, AAA/ICDR, SIAC), and mandatory overriding rules.`;

  const legalAuthorities = [
    ...treatyChecks.map(
      (t) => `[INTERNATIONAL_AUTHORITY · ${t.verificationStatus}] ${t.treatyName} — ${t.countryName}: isParty=${t.isParty} (${t.actionType}, in force ${t.entryIntoForceDate}; reservations: ${t.reservationsAndDeclarations.join("; ") || "None recorded"})`,
    ),
    ...conflictAnalysis.detectedJurisdictions.map(
      (j) => `[PRIMARY_NATIONAL_OR_REGIONAL_LAW] ${j.name} (${j.primaryTradition}): ${j.contractLawBaseline} | Official repos: ${j.primaryRepositories.join(", ")}`,
    ),
  ];

  const evidenceAssessment = {
    establishedOrProvidedFacts: intake.relevantFacts,
    unverifiedOrMissingFacts: intake.missingInformation,
    distinctionNotice:
      "NOCTIS-LEGAL strictly separates established documentary facts, user allegations, disputed facts, inferences, and missing facts — never fabricating missing contract terms or dates.",
  };

  const potentialClaimsAndDefenses = [
    "Potential Claims: Breach of commercial contract / non-payment, expectation damages, statutory/contractual prejudgment interest, petition to compel arbitration or confirm/enforce foreign arbitral award.",
    "Potential Defenses & Objections: Lack of personal/subject-matter jurisdiction, defective or non-binding arbitration agreement (Art. II / Art. V NY Convention), non-conforming performance or set-off, force majeure / hardship (*imprévision* under French Code civil Art. 1195 / German *Störung der Geschäftsgrundlage* BGB § 313), expired limitation period, and mandatory *lois de police*.",
  ];

  const verificationRecord = {
    overallStatus: (intake.missingInformation.length > 0 ? "PARTIAL" : "VERIFIED") as "VERIFIED" | "PARTIAL" | "FAILED" | "UNKNOWN",
    unresolvedIssues: [
      ...intake.missingInformation,
      "Exact written contract text, arbitration seat, and live docket/statutory currency must be verified before relying on conclusions for filing.",
    ],
  };

  const finalLegalAssessment =
    "Enforcement viability turns primarily on (1) whether a valid written arbitration clause covers the payment dispute (making any resulting award broadly enforceable across NY Convention Contracting States including the U.S., Germany, France, Ghana, and Singapore subject to narrow Art. V defenses), (2) which substantive law governs (express choice-of-law clause vs. Rome I / Restatement (Second) / CISG Art. 1(1)(a) for sale of goods), and (3) documentary proof of performance, notice, and non-payment. *Informational legal intelligence only — not formal legal representation; uploading facts does not create attorney-client privilege.*";

  const markdown = [
    `# NOCTIS GLOBAL LEGAL REPORT`,
    `> **Matter Type:** ${intake.matterType} · **Verification Status:** \`${verificationRecord.overallStatus}\``,
    "",
    `## 1. Jurisdiction Assessment`,
    jurisdictionAssessment,
    "",
    `## 2. Governing Law Assessment`,
    governingLawAssessment,
    "",
    `## 3. Arbitration Assessment`,
    arbitrationAssessment,
    "",
    `## 4. Legal Authorities (5-Level Classification & Treaty Status)`,
    ...legalAuthorities.map((a) => `- ${a}`),
    "",
    `## 5. Evidence Assessment`,
    `- **User-Supplied Facts / Allegations:** ${evidenceAssessment.establishedOrProvidedFacts.join("; ")}`,
    `- **Missing / Unverified Facts:** ${evidenceAssessment.unverifiedOrMissingFacts.join(" | ") || "None identified"}`,
    `- **Evidentiary Discipline:** ${evidenceAssessment.distinctionNotice}`,
    "",
    `## 6. Potential Claims and Defenses`,
    ...potentialClaimsAndDefenses.map((c) => `- ${c}`),
    "",
    `## 7. Verification Record`,
    `- **Overall Status:** \`${verificationRecord.overallStatus}\``,
    `- **Unresolved Issues:** ${verificationRecord.unresolvedIssues.join(" | ")}`,
    "",
    `## 8. Final Legal Assessment & Governance Notice`,
    finalLegalAssessment,
  ].join("\n");

  return {
    title: "NOCTIS GLOBAL LEGAL REPORT",
    intake,
    conflictAnalysis,
    treatyChecks,
    eightSections: {
      jurisdictionAssessment,
      governingLawAssessment,
      arbitrationAssessment,
      legalAuthorities,
      evidenceAssessment,
      potentialClaimsAndDefenses,
      verificationRecord,
      finalLegalAssessment,
    },
    markdown,
  };
}
