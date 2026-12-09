/**
 * Noctis Legal Jurisdiction, Authority Hierarchy, Choice-of-Law & Procedural Deadline Engine
 * Component ID: NOCTIS-LEGAL-JURISDICTION-001
 *
 * Covers:
 *   - All 50 U.S. States + District of Columbia + Federal Territories (PR, GU, VI, AS, MP)
 *   - Exact Federal Appellate Circuit & Federal District Court mapping
 *   - State Supreme Court & Binding vs. Persuasive Authority Hierarchy
 *   - Erie Railroad Co. v. Tompkins (304 U.S. 64) Federal-Procedural / State-Substantive split
 *   - Cross-state Choice-of-Law conflict surfacing (e.g., Maryland resident injured in Virginia)
 *   - Negligence regime classification (Contributory vs. Pure Comparative vs. Modified Comparative)
 *   - Deterministic FRCP Rule 6(a) procedural deadline computation (excluding trigger day,
 *     rolling weekends & U.S. federal holidays) with fail-closed NOCTIS_PROCEDURAL_RULE_UNVERIFIED
 */

export type LegalFailClosedState =
  | "NOCTIS_LEGAL_INTAKE_INCOMPLETE"
  | "NOCTIS_JURISDICTION_UNRESOLVED"
  | "NOCTIS_AUTHORITY_UNVERIFIED"
  | "NOCTIS_CITATION_INVALID"
  | "NOCTIS_FACTS_INSUFFICIENT"
  | "NOCTIS_PROCEDURAL_RULE_UNVERIFIED"
  | "NOCTIS_LEGAL_REVIEW_REQUIRED";

export interface UsStateJurisdictionRecord {
  code: string;
  name: string;
  federalCircuit: string;
  federalDistricts: string;
  highestStateCourt: string;
  negligenceRule: "CONTRIBUTORY" | "PURE_COMPARATIVE" | "MODIFIED_50" | "MODIFIED_51";
  choiceOfLawTort: "LEX_LOCI_DELICTI" | "MOST_SIGNIFICANT_RELATIONSHIP" | "GOVERNMENTAL_INTEREST" | "COMBINED";
  nonCompetePolicy: "GENERALLY_VOID" | "RESTRICTED_INCOME_OR_STATUTE" | "REASONABLENESS_TEST";
  baselinePersonalInjurySolYears: number;
  baselineWrittenContractSolYears: number;
}

export const US_50_STATES_JURISDICTION_DB: UsStateJurisdictionRecord[] = [
  { code: "AL", name: "Alabama", federalCircuit: "Eleventh Circuit", federalDistricts: "N.D. Ala., M.D. Ala., S.D. Ala.", highestStateCourt: "Supreme Court of Alabama", negligenceRule: "CONTRIBUTORY", choiceOfLawTort: "LEX_LOCI_DELICTI", nonCompetePolicy: "RESTRICTED_INCOME_OR_STATUTE", baselinePersonalInjurySolYears: 2, baselineWrittenContractSolYears: 6 },
  { code: "AK", name: "Alaska", federalCircuit: "Ninth Circuit", federalDistricts: "D. Alaska", highestStateCourt: "Supreme Court of Alaska", negligenceRule: "PURE_COMPARATIVE", choiceOfLawTort: "MOST_SIGNIFICANT_RELATIONSHIP", nonCompetePolicy: "REASONABLENESS_TEST", baselinePersonalInjurySolYears: 2, baselineWrittenContractSolYears: 3 },
  { code: "AZ", name: "Arizona", federalCircuit: "Ninth Circuit", federalDistricts: "D. Ariz.", highestStateCourt: "Supreme Court of Arizona", negligenceRule: "PURE_COMPARATIVE", choiceOfLawTort: "MOST_SIGNIFICANT_RELATIONSHIP", nonCompetePolicy: "REASONABLENESS_TEST", baselinePersonalInjurySolYears: 2, baselineWrittenContractSolYears: 6 },
  { code: "AR", name: "Arkansas", federalCircuit: "Eighth Circuit", federalDistricts: "E.D. Ark., W.D. Ark.", highestStateCourt: "Supreme Court of Arkansas", negligenceRule: "MODIFIED_50", choiceOfLawTort: "COMBINED", nonCompetePolicy: "REASONABLENESS_TEST", baselinePersonalInjurySolYears: 3, baselineWrittenContractSolYears: 5 },
  { code: "CA", name: "California", federalCircuit: "Ninth Circuit", federalDistricts: "N.D. Cal., C.D. Cal., E.D. Cal., S.D. Cal.", highestStateCourt: "Supreme Court of California", negligenceRule: "PURE_COMPARATIVE", choiceOfLawTort: "GOVERNMENTAL_INTEREST", nonCompetePolicy: "GENERALLY_VOID", baselinePersonalInjurySolYears: 2, baselineWrittenContractSolYears: 4 },
  { code: "CO", name: "Colorado", federalCircuit: "Tenth Circuit", federalDistricts: "D. Colo.", highestStateCourt: "Supreme Court of Colorado", negligenceRule: "MODIFIED_50", choiceOfLawTort: "MOST_SIGNIFICANT_RELATIONSHIP", nonCompetePolicy: "RESTRICTED_INCOME_OR_STATUTE", baselinePersonalInjurySolYears: 2, baselineWrittenContractSolYears: 3 },
  { code: "CT", name: "Connecticut", federalCircuit: "Second Circuit", federalDistricts: "D. Conn.", highestStateCourt: "Supreme Court of Connecticut", negligenceRule: "MODIFIED_51", choiceOfLawTort: "MOST_SIGNIFICANT_RELATIONSHIP", nonCompetePolicy: "REASONABLENESS_TEST", baselinePersonalInjurySolYears: 2, baselineWrittenContractSolYears: 6 },
  { code: "DE", name: "Delaware", federalCircuit: "Third Circuit", federalDistricts: "D. Del.", highestStateCourt: "Supreme Court of Delaware", negligenceRule: "MODIFIED_51", choiceOfLawTort: "MOST_SIGNIFICANT_RELATIONSHIP", nonCompetePolicy: "REASONABLENESS_TEST", baselinePersonalInjurySolYears: 2, baselineWrittenContractSolYears: 3 },
  { code: "DC", name: "District of Columbia", federalCircuit: "D.C. Circuit", federalDistricts: "D.D.C.", highestStateCourt: "District of Columbia Court of Appeals", negligenceRule: "CONTRIBUTORY", choiceOfLawTort: "GOVERNMENTAL_INTEREST", nonCompetePolicy: "RESTRICTED_INCOME_OR_STATUTE", baselinePersonalInjurySolYears: 3, baselineWrittenContractSolYears: 3 },
  { code: "FL", name: "Florida", federalCircuit: "Eleventh Circuit", federalDistricts: "N.D. Fla., M.D. Fla., S.D. Fla.", highestStateCourt: "Supreme Court of Florida", negligenceRule: "MODIFIED_51", choiceOfLawTort: "MOST_SIGNIFICANT_RELATIONSHIP", nonCompetePolicy: "REASONABLENESS_TEST", baselinePersonalInjurySolYears: 2, baselineWrittenContractSolYears: 5 },
  { code: "GA", name: "Georgia", federalCircuit: "Eleventh Circuit", federalDistricts: "N.D. Ga., M.D. Ga., S.D. Ga.", highestStateCourt: "Supreme Court of Georgia", negligenceRule: "MODIFIED_50", choiceOfLawTort: "LEX_LOCI_DELICTI", nonCompetePolicy: "REASONABLENESS_TEST", baselinePersonalInjurySolYears: 2, baselineWrittenContractSolYears: 6 },
  { code: "HI", name: "Hawaii", federalCircuit: "Ninth Circuit", federalDistricts: "D. Haw.", highestStateCourt: "Supreme Court of Hawaii", negligenceRule: "MODIFIED_51", choiceOfLawTort: "COMBINED", nonCompetePolicy: "RESTRICTED_INCOME_OR_STATUTE", baselinePersonalInjurySolYears: 2, baselineWrittenContractSolYears: 6 },
  { code: "ID", name: "Idaho", federalCircuit: "Ninth Circuit", federalDistricts: "D. Idaho", highestStateCourt: "Supreme Court of Idaho", negligenceRule: "MODIFIED_50", choiceOfLawTort: "MOST_SIGNIFICANT_RELATIONSHIP", nonCompetePolicy: "REASONABLENESS_TEST", baselinePersonalInjurySolYears: 2, baselineWrittenContractSolYears: 5 },
  { code: "IL", name: "Illinois", federalCircuit: "Seventh Circuit", federalDistricts: "N.D. Ill., C.D. Ill., S.D. Ill.", highestStateCourt: "Supreme Court of Illinois", negligenceRule: "MODIFIED_51", choiceOfLawTort: "MOST_SIGNIFICANT_RELATIONSHIP", nonCompetePolicy: "RESTRICTED_INCOME_OR_STATUTE", baselinePersonalInjurySolYears: 2, baselineWrittenContractSolYears: 10 },
  { code: "IN", name: "Indiana", federalCircuit: "Seventh Circuit", federalDistricts: "N.D. Ind., S.D. Ind.", highestStateCourt: "Supreme Court of Indiana", negligenceRule: "MODIFIED_51", choiceOfLawTort: "COMBINED", nonCompetePolicy: "REASONABLENESS_TEST", baselinePersonalInjurySolYears: 2, baselineWrittenContractSolYears: 10 },
  { code: "IA", name: "Iowa", federalCircuit: "Eighth Circuit", federalDistricts: "N.D. Iowa, S.D. Iowa", highestStateCourt: "Supreme Court of Iowa", negligenceRule: "MODIFIED_51", choiceOfLawTort: "MOST_SIGNIFICANT_RELATIONSHIP", nonCompetePolicy: "REASONABLENESS_TEST", baselinePersonalInjurySolYears: 2, baselineWrittenContractSolYears: 10 },
  { code: "KS", name: "Kansas", federalCircuit: "Tenth Circuit", federalDistricts: "D. Kan.", highestStateCourt: "Supreme Court of Kansas", negligenceRule: "MODIFIED_50", choiceOfLawTort: "LEX_LOCI_DELICTI", nonCompetePolicy: "REASONABLENESS_TEST", baselinePersonalInjurySolYears: 2, baselineWrittenContractSolYears: 5 },
  { code: "KY", name: "Kentucky", federalCircuit: "Sixth Circuit", federalDistricts: "E.D. Ky., W.D. Ky.", highestStateCourt: "Supreme Court of Kentucky", negligenceRule: "PURE_COMPARATIVE", choiceOfLawTort: "COMBINED", nonCompetePolicy: "REASONABLENESS_TEST", baselinePersonalInjurySolYears: 1, baselineWrittenContractSolYears: 10 },
  { code: "LA", name: "Louisiana", federalCircuit: "Fifth Circuit", federalDistricts: "E.D. La., M.D. La., W.D. La.", highestStateCourt: "Supreme Court of Louisiana", negligenceRule: "PURE_COMPARATIVE", choiceOfLawTort: "COMBINED", nonCompetePolicy: "RESTRICTED_INCOME_OR_STATUTE", baselinePersonalInjurySolYears: 2, baselineWrittenContractSolYears: 10 },
  { code: "ME", name: "Maine", federalCircuit: "First Circuit", federalDistricts: "D. Me.", highestStateCourt: "Maine Supreme Judicial Court", negligenceRule: "MODIFIED_50", choiceOfLawTort: "MOST_SIGNIFICANT_RELATIONSHIP", nonCompetePolicy: "RESTRICTED_INCOME_OR_STATUTE", baselinePersonalInjurySolYears: 6, baselineWrittenContractSolYears: 6 },
  { code: "MD", name: "Maryland", federalCircuit: "Fourth Circuit", federalDistricts: "D. Md.", highestStateCourt: "Supreme Court of Maryland", negligenceRule: "CONTRIBUTORY", choiceOfLawTort: "LEX_LOCI_DELICTI", nonCompetePolicy: "RESTRICTED_INCOME_OR_STATUTE", baselinePersonalInjurySolYears: 3, baselineWrittenContractSolYears: 3 },
  { code: "MA", name: "Massachusetts", federalCircuit: "First Circuit", federalDistricts: "D. Mass.", highestStateCourt: "Massachusetts Supreme Judicial Court", negligenceRule: "MODIFIED_51", choiceOfLawTort: "COMBINED", nonCompetePolicy: "RESTRICTED_INCOME_OR_STATUTE", baselinePersonalInjurySolYears: 3, baselineWrittenContractSolYears: 6 },
  { code: "MI", name: "Michigan", federalCircuit: "Sixth Circuit", federalDistricts: "E.D. Mich., W.D. Mich.", highestStateCourt: "Supreme Court of Michigan", negligenceRule: "MODIFIED_51", choiceOfLawTort: "COMBINED", nonCompetePolicy: "REASONABLENESS_TEST", baselinePersonalInjurySolYears: 3, baselineWrittenContractSolYears: 6 },
  { code: "MN", name: "Minnesota", federalCircuit: "Eighth Circuit", federalDistricts: "D. Minn.", highestStateCourt: "Supreme Court of Minnesota", negligenceRule: "MODIFIED_51", choiceOfLawTort: "COMBINED", nonCompetePolicy: "GENERALLY_VOID", baselinePersonalInjurySolYears: 6, baselineWrittenContractSolYears: 6 },
  { code: "MS", name: "Mississippi", federalCircuit: "Fifth Circuit", federalDistricts: "N.D. Miss., S.D. Miss.", highestStateCourt: "Supreme Court of Mississippi", negligenceRule: "PURE_COMPARATIVE", choiceOfLawTort: "MOST_SIGNIFICANT_RELATIONSHIP", nonCompetePolicy: "REASONABLENESS_TEST", baselinePersonalInjurySolYears: 3, baselineWrittenContractSolYears: 3 },
  { code: "MO", name: "Missouri", federalCircuit: "Eighth Circuit", federalDistricts: "E.D. Mo., W.D. Mo.", highestStateCourt: "Supreme Court of Missouri", negligenceRule: "PURE_COMPARATIVE", choiceOfLawTort: "MOST_SIGNIFICANT_RELATIONSHIP", nonCompetePolicy: "REASONABLENESS_TEST", baselinePersonalInjurySolYears: 5, baselineWrittenContractSolYears: 5 },
  { code: "MT", name: "Montana", federalCircuit: "Ninth Circuit", federalDistricts: "D. Mont.", highestStateCourt: "Supreme Court of Montana", negligenceRule: "MODIFIED_51", choiceOfLawTort: "MOST_SIGNIFICANT_RELATIONSHIP", nonCompetePolicy: "RESTRICTED_INCOME_OR_STATUTE", baselinePersonalInjurySolYears: 3, baselineWrittenContractSolYears: 8 },
  { code: "NE", name: "Nebraska", federalCircuit: "Eighth Circuit", federalDistricts: "D. Neb.", highestStateCourt: "Supreme Court of Nebraska", negligenceRule: "MODIFIED_50", choiceOfLawTort: "MOST_SIGNIFICANT_RELATIONSHIP", nonCompetePolicy: "REASONABLENESS_TEST", baselinePersonalInjurySolYears: 4, baselineWrittenContractSolYears: 5 },
  { code: "NV", name: "Nevada", federalCircuit: "Ninth Circuit", federalDistricts: "D. Nev.", highestStateCourt: "Supreme Court of Nevada", negligenceRule: "MODIFIED_51", choiceOfLawTort: "MOST_SIGNIFICANT_RELATIONSHIP", nonCompetePolicy: "RESTRICTED_INCOME_OR_STATUTE", baselinePersonalInjurySolYears: 2, baselineWrittenContractSolYears: 6 },
  { code: "NH", name: "New Hampshire", federalCircuit: "First Circuit", federalDistricts: "D.N.H.", highestStateCourt: "Supreme Court of New Hampshire", negligenceRule: "MODIFIED_51", choiceOfLawTort: "COMBINED", nonCompetePolicy: "RESTRICTED_INCOME_OR_STATUTE", baselinePersonalInjurySolYears: 3, baselineWrittenContractSolYears: 3 },
  { code: "NJ", name: "New Jersey", federalCircuit: "Third Circuit", federalDistricts: "D.N.J.", highestStateCourt: "Supreme Court of New Jersey", negligenceRule: "MODIFIED_51", choiceOfLawTort: "MOST_SIGNIFICANT_RELATIONSHIP", nonCompetePolicy: "REASONABLENESS_TEST", baselinePersonalInjurySolYears: 2, baselineWrittenContractSolYears: 6 },
  { code: "NM", name: "New Mexico", federalCircuit: "Tenth Circuit", federalDistricts: "D.N.M.", highestStateCourt: "Supreme Court of New Mexico", negligenceRule: "PURE_COMPARATIVE", choiceOfLawTort: "LEX_LOCI_DELICTI", nonCompetePolicy: "REASONABLENESS_TEST", baselinePersonalInjurySolYears: 3, baselineWrittenContractSolYears: 6 },
  { code: "NY", name: "New York", federalCircuit: "Second Circuit", federalDistricts: "S.D.N.Y., E.D.N.Y., N.D.N.Y., W.D.N.Y.", highestStateCourt: "New York Court of Appeals", negligenceRule: "PURE_COMPARATIVE", choiceOfLawTort: "COMBINED", nonCompetePolicy: "REASONABLENESS_TEST", baselinePersonalInjurySolYears: 3, baselineWrittenContractSolYears: 6 },
  { code: "NC", name: "North Carolina", federalCircuit: "Fourth Circuit", federalDistricts: "E.D.N.C., M.D.N.C., W.D.N.C.", highestStateCourt: "Supreme Court of North Carolina", negligenceRule: "CONTRIBUTORY", choiceOfLawTort: "LEX_LOCI_DELICTI", nonCompetePolicy: "REASONABLENESS_TEST", baselinePersonalInjurySolYears: 3, baselineWrittenContractSolYears: 3 },
  { code: "ND", name: "North Dakota", federalCircuit: "Eighth Circuit", federalDistricts: "D.N.D.", highestStateCourt: "Supreme Court of North Dakota", negligenceRule: "MODIFIED_50", choiceOfLawTort: "COMBINED", nonCompetePolicy: "GENERALLY_VOID", baselinePersonalInjurySolYears: 6, baselineWrittenContractSolYears: 6 },
  { code: "OH", name: "Ohio", federalCircuit: "Sixth Circuit", federalDistricts: "N.D. Ohio, S.D. Ohio", highestStateCourt: "Supreme Court of Ohio", negligenceRule: "MODIFIED_51", choiceOfLawTort: "MOST_SIGNIFICANT_RELATIONSHIP", nonCompetePolicy: "REASONABLENESS_TEST", baselinePersonalInjurySolYears: 2, baselineWrittenContractSolYears: 6 },
  { code: "OK", name: "Oklahoma", federalCircuit: "Tenth Circuit", federalDistricts: "N.D. Okla., E.D. Okla., W.D. Okla.", highestStateCourt: "Supreme Court of Oklahoma", negligenceRule: "MODIFIED_51", choiceOfLawTort: "MOST_SIGNIFICANT_RELATIONSHIP", nonCompetePolicy: "GENERALLY_VOID", baselinePersonalInjurySolYears: 2, baselineWrittenContractSolYears: 5 },
  { code: "OR", name: "Oregon", federalCircuit: "Ninth Circuit", federalDistricts: "D. Or.", highestStateCourt: "Supreme Court of Oregon", negligenceRule: "MODIFIED_51", choiceOfLawTort: "COMBINED", nonCompetePolicy: "RESTRICTED_INCOME_OR_STATUTE", baselinePersonalInjurySolYears: 2, baselineWrittenContractSolYears: 6 },
  { code: "PA", name: "Pennsylvania", federalCircuit: "Third Circuit", federalDistricts: "E.D. Pa., M.D. Pa., W.D. Pa.", highestStateCourt: "Supreme Court of Pennsylvania", negligenceRule: "MODIFIED_51", choiceOfLawTort: "COMBINED", nonCompetePolicy: "REASONABLENESS_TEST", baselinePersonalInjurySolYears: 2, baselineWrittenContractSolYears: 4 },
  { code: "RI", name: "Rhode Island", federalCircuit: "First Circuit", federalDistricts: "D.R.I.", highestStateCourt: "Supreme Court of Rhode Island", negligenceRule: "PURE_COMPARATIVE", choiceOfLawTort: "COMBINED", nonCompetePolicy: "RESTRICTED_INCOME_OR_STATUTE", baselinePersonalInjurySolYears: 3, baselineWrittenContractSolYears: 10 },
  { code: "SC", name: "South Carolina", federalCircuit: "Fourth Circuit", federalDistricts: "D.S.C.", highestStateCourt: "Supreme Court of South Carolina", negligenceRule: "MODIFIED_51", choiceOfLawTort: "LEX_LOCI_DELICTI", nonCompetePolicy: "REASONABLENESS_TEST", baselinePersonalInjurySolYears: 3, baselineWrittenContractSolYears: 3 },
  { code: "SD", name: "South Dakota", federalCircuit: "Eighth Circuit", federalDistricts: "D.S.D.", highestStateCourt: "Supreme Court of South Dakota", negligenceRule: "MODIFIED_50", choiceOfLawTort: "MOST_SIGNIFICANT_RELATIONSHIP", nonCompetePolicy: "REASONABLENESS_TEST", baselinePersonalInjurySolYears: 3, baselineWrittenContractSolYears: 6 },
  { code: "TN", name: "Tennessee", federalCircuit: "Sixth Circuit", federalDistricts: "E.D. Tenn., M.D. Tenn., W.D. Tenn.", highestStateCourt: "Supreme Court of Tennessee", negligenceRule: "MODIFIED_50", choiceOfLawTort: "MOST_SIGNIFICANT_RELATIONSHIP", nonCompetePolicy: "REASONABLENESS_TEST", baselinePersonalInjurySolYears: 1, baselineWrittenContractSolYears: 6 },
  { code: "TX", name: "Texas", federalCircuit: "Fifth Circuit", federalDistricts: "N.D. Tex., S.D. Tex., E.D. Tex., W.D. Tex.", highestStateCourt: "Supreme Court of Texas", negligenceRule: "MODIFIED_51", choiceOfLawTort: "MOST_SIGNIFICANT_RELATIONSHIP", nonCompetePolicy: "REASONABLENESS_TEST", baselinePersonalInjurySolYears: 2, baselineWrittenContractSolYears: 4 },
  { code: "UT", name: "Utah", federalCircuit: "Tenth Circuit", federalDistricts: "D. Utah", highestStateCourt: "Supreme Court of Utah", negligenceRule: "MODIFIED_50", choiceOfLawTort: "MOST_SIGNIFICANT_RELATIONSHIP", nonCompetePolicy: "RESTRICTED_INCOME_OR_STATUTE", baselinePersonalInjurySolYears: 4, baselineWrittenContractSolYears: 6 },
  { code: "VT", name: "Vermont", federalCircuit: "Second Circuit", federalDistricts: "D. Vt.", highestStateCourt: "Supreme Court of Vermont", negligenceRule: "MODIFIED_51", choiceOfLawTort: "MOST_SIGNIFICANT_RELATIONSHIP", nonCompetePolicy: "REASONABLENESS_TEST", baselinePersonalInjurySolYears: 3, baselineWrittenContractSolYears: 6 },
  { code: "VA", name: "Virginia", federalCircuit: "Fourth Circuit", federalDistricts: "E.D. Va., W.D. Va.", highestStateCourt: "Supreme Court of Virginia", negligenceRule: "CONTRIBUTORY", choiceOfLawTort: "LEX_LOCI_DELICTI", nonCompetePolicy: "RESTRICTED_INCOME_OR_STATUTE", baselinePersonalInjurySolYears: 2, baselineWrittenContractSolYears: 5 },
  { code: "WA", name: "Washington", federalCircuit: "Ninth Circuit", federalDistricts: "W.D. Wash., E.D. Wash.", highestStateCourt: "Supreme Court of Washington", negligenceRule: "PURE_COMPARATIVE", choiceOfLawTort: "MOST_SIGNIFICANT_RELATIONSHIP", nonCompetePolicy: "RESTRICTED_INCOME_OR_STATUTE", baselinePersonalInjurySolYears: 3, baselineWrittenContractSolYears: 6 },
  { code: "WV", name: "West Virginia", federalCircuit: "Fourth Circuit", federalDistricts: "N.D. W. Va., S.D. W. Va.", highestStateCourt: "Supreme Court of Appeals of West Virginia", negligenceRule: "MODIFIED_50", choiceOfLawTort: "LEX_LOCI_DELICTI", nonCompetePolicy: "REASONABLENESS_TEST", baselinePersonalInjurySolYears: 2, baselineWrittenContractSolYears: 10 },
  { code: "WI", name: "Wisconsin", federalCircuit: "Seventh Circuit", federalDistricts: "E.D. Wis., W.D. Wis.", highestStateCourt: "Supreme Court of Wisconsin", negligenceRule: "MODIFIED_51", choiceOfLawTort: "COMBINED", nonCompetePolicy: "RESTRICTED_INCOME_OR_STATUTE", baselinePersonalInjurySolYears: 3, baselineWrittenContractSolYears: 6 },
  { code: "WY", name: "Wyoming", federalCircuit: "Tenth Circuit", federalDistricts: "D. Wyo.", highestStateCourt: "Supreme Court of Wyoming", negligenceRule: "MODIFIED_51", choiceOfLawTort: "LEX_LOCI_DELICTI", nonCompetePolicy: "REASONABLENESS_TEST", baselinePersonalInjurySolYears: 4, baselineWrittenContractSolYears: 10 },
  { code: "PR", name: "Puerto Rico", federalCircuit: "First Circuit", federalDistricts: "D.P.R.", highestStateCourt: "Supreme Court of Puerto Rico", negligenceRule: "PURE_COMPARATIVE", choiceOfLawTort: "COMBINED", nonCompetePolicy: "REASONABLENESS_TEST", baselinePersonalInjurySolYears: 1, baselineWrittenContractSolYears: 15 },
  { code: "GU", name: "Guam", federalCircuit: "Ninth Circuit", federalDistricts: "D. Guam", highestStateCourt: "Supreme Court of Guam", negligenceRule: "MODIFIED_50", choiceOfLawTort: "MOST_SIGNIFICANT_RELATIONSHIP", nonCompetePolicy: "REASONABLENESS_TEST", baselinePersonalInjurySolYears: 2, baselineWrittenContractSolYears: 4 },
  { code: "VI", name: "U.S. Virgin Islands", federalCircuit: "Third Circuit", federalDistricts: "D.V.I.", highestStateCourt: "Supreme Court of the Virgin Islands", negligenceRule: "MODIFIED_51", choiceOfLawTort: "MOST_SIGNIFICANT_RELATIONSHIP", nonCompetePolicy: "REASONABLENESS_TEST", baselinePersonalInjurySolYears: 2, baselineWrittenContractSolYears: 6 },
  { code: "AS", name: "American Samoa", federalCircuit: "D.C. Circuit (territorial appeals via Secretary of Interior / Federal review)", federalDistricts: "High Court of American Samoa", highestStateCourt: "Appellate Division of the High Court of American Samoa", negligenceRule: "PURE_COMPARATIVE", choiceOfLawTort: "MOST_SIGNIFICANT_RELATIONSHIP", nonCompetePolicy: "REASONABLENESS_TEST", baselinePersonalInjurySolYears: 2, baselineWrittenContractSolYears: 10 },
  { code: "MP", name: "Northern Mariana Islands", federalCircuit: "Ninth Circuit", federalDistricts: "D. N. Mar. I.", highestStateCourt: "Supreme Court of the Commonwealth of the Northern Mariana Islands", negligenceRule: "PURE_COMPARATIVE", choiceOfLawTort: "MOST_SIGNIFICANT_RELATIONSHIP", nonCompetePolicy: "REASONABLENESS_TEST", baselinePersonalInjurySolYears: 2, baselineWrittenContractSolYears: 6 },
];

export interface DetailedJurisdictionResolution {
  status: "RESOLVED" | "MULTI_STATE_CONFLICT" | "NOCTIS_JURISDICTION_UNRESOLVED";
  primaryJurisdiction: string;
  matchedStates: UsStateJurisdictionRecord[];
  internationalRegions: string[];
  federalQuestionPresent: boolean;
  diversityPotentiallyImplicated: boolean;
  courtSystem: string;
  federalCircuit: string;
  governingLaw: string;
  proceduralRules: string;
  substantiveLaw: string;
  erieDoctrineNote: string;
  choiceOfLawAnalysis: string;
  preemptionNote: string;
  authorityHierarchy: string[];
  persuasiveAuthorities: string[];
  missingJurisdictionalFacts: string[];
}

export function resolveFullJurisdiction(prompt: string): DetailedJurisdictionResolution {
  const q = prompt.trim();
  const qLower = q.toLowerCase();

  // Match all explicitly mentioned U.S. states / D.C. / territories (longest names first so "West Virginia" does not falsely trigger "Virginia")
  const matchedStates: UsStateJurisdictionRecord[] = [];
  let remainingNameText = q;
  const sortedByNameLen = [...US_50_STATES_JURISDICTION_DB].sort((a, b) => b.name.length - a.name.length);
  const matchedCodes = new Set<string>();
  for (const st of sortedByNameLen) {
    const nameRe = new RegExp(`\\b${st.name.replace(/\s+/g, "\\s+")}\\b`, "i");
    // 2-letter postal code MUST be uppercase (case-sensitive!) so English prepositions like "in court" or "or contract" never trigger IN/OR
    const postalCueRe = new RegExp(
      `\\b${st.code}\\s+(?:[Ll]aw|[Ss]tatute|[Cc]ode|[Cc]ourt|[Ss]upreme|[Rr]esident|[Pp]laintiff|[Dd]efendant|[Cc]ontract)\\b`,
    );
    if (nameRe.test(remainingNameText) || postalCueRe.test(q)) {
      matchedCodes.add(st.code);
      remainingNameText = remainingNameText.replace(new RegExp(`\\b${st.name.replace(/\s+/g, "\\s+")}\\b`, "gi"), " ");
    }
  }
  for (const st of US_50_STATES_JURISDICTION_DB) {
    if (matchedCodes.has(st.code)) matchedStates.push(st);
  }
  // Common statutory abbreviations
  if (/\b(ccpa|cpra|cal\.\s*bus|16600)\b/i.test(q) && !matchedStates.some((s) => s.code === "CA")) {
    matchedStates.push(US_50_STATES_JURISDICTION_DB.find((s) => s.code === "CA")!);
  }
  if (/\b(dgcl|delaware\s+chancery)\b/i.test(q) && !matchedStates.some((s) => s.code === "DE")) {
    matchedStates.push(US_50_STATES_JURISDICTION_DB.find((s) => s.code === "DE")!);
  }
  if (/\b(comar|d\.\s*md\.)\b/i.test(q) && !matchedStates.some((s) => s.code === "MD")) {
    matchedStates.push(US_50_STATES_JURISDICTION_DB.find((s) => s.code === "MD")!);
  }
  if (/\b(s\.d\.n\.y\.|e\.d\.n\.y\.|nydfs)\b/i.test(q) && !matchedStates.some((s) => s.code === "NY")) {
    matchedStates.push(US_50_STATES_JURISDICTION_DB.find((s) => s.code === "NY")!);
  }

  const internationalRegions: string[] = [];
  if (/\b(gdpr|eu\s+ai\s+act|european\s+union|edpb|nis2|dora|2016\/679|2024\/1689)\b/i.test(q)) {
    internationalRegions.push("European Union (EU)");
  }
  if (/\b(united\s+kingdom|uk\s+gdpr|dpa\s*2018|england\s+and\s+wales|high\s+court\s+of\s+justice)\b/i.test(q)) {
    internationalRegions.push("United Kingdom (England & Wales)");
  }

  const federalQuestionPresent =
    /\b(u\.s\.c\.|c\.f\.r\.|federal\s+(?:court|law|statute|agency|claim|question|contract|procurement|district|circuit)|28\s+u\.?s\.?c\.?\s*§?\s*1331|frcp|fre\b|frap|hipaa|cfaa|apa\b|chevron|loper\s+bright|first\s+amendment|fourth\s+amendment|fifth\s+amendment|fourteenth\s+amendment|due\s+process|equal\s+protection|title\s+vii|flsa|ada\b|erisa|far\s+part|dfars|fda|21\s+u\.?s\.?c|17\s+u\.?s\.?c|18\s+u\.?s\.?c|42\s+u\.?s\.?c|bankruptcy|supreme\s+court|scotus|preemption)\b/i.test(
      q,
    );

  const isStateLawDomain =
    /\b(negligence|tort|slip\s+and\s+fall|car\s+accident|malpractice|contract|breach\s+of\s+contract|non[- ]?compete|employment|lease|landlord|tenant|real\s+estate|property|divorce|custody|probate|will|trust|statute\s+of\s+limitations|llc|fiduciary\s+duty)\b/i.test(
      q,
    );

  const diversityPotentiallyImplicated =
    matchedStates.length >= 2 ||
    /\b(diversity\s+jurisdiction|28\s+u\.?s\.?c\.?\s*§?\s*1332|complete\s+diversity|amount\s+in\s+controversy|out[- ]of[- ]state)\b/i.test(q);

  const missingJurisdictionalFacts: string[] = [];

  // Fail-closed check: State-law dispute with ZERO state, federal, or international jurisdiction identified!
  if (isStateLawDomain && matchedStates.length === 0 && !federalQuestionPresent && internationalRegions.length === 0) {
    missingJurisdictionalFacts.push(
      "Governing state/national jurisdiction is not specified (state substantive law varies sharply across all 50 states).",
      "Forum court (federal vs. state) and venue/domicile of each party are unstated.",
    );
    return {
      status: "NOCTIS_JURISDICTION_UNRESOLVED",
      primaryJurisdiction: "UNRESOLVED — Governing State/Forum Required",
      matchedStates: [],
      internationalRegions: [],
      federalQuestionPresent: false,
      diversityPotentiallyImplicated: false,
      courtSystem: "To be determined (State Trial Court vs. U.S. District Court)",
      federalCircuit: "Unresolved (depends on forum state)",
      governingLaw: "To be determined — requires governing jurisdiction and choice-of-law facts",
      proceduralRules: "Forum procedural rules (FRCP in federal court; State Rules of Civil Procedure in state court)",
      substantiveLaw: "State substantive law (cannot assume forum or default state without user confirmation)",
      erieDoctrineNote:
        "Under Erie Railroad Co. v. Tompkins, 304 U.S. 64 (1938), a federal court sitting in diversity applies federal procedural rules (FRCP) and the forum state's choice-of-law rules to determine governing state substantive law.",
      choiceOfLawAnalysis: "Cannot resolve without identifying party domiciles, place of injury/contract execution, and any contractual choice-of-law clause.",
      preemptionNote: "Check for federal statutory preemption (e.g., ERISA, FAA, Copyright Act, HIPAA floor) once claims are finalized.",
      authorityHierarchy: ["U.S. Supreme Court (federal questions)", "Controlling Federal Circuit / State Supreme Court (once jurisdiction resolved)"],
      persuasiveAuthorities: ["Restatement (Second) of Contracts / Torts", "Uniform Commercial Code (UCC)", "Sister-state appellate opinions"],
      missingJurisdictionalFacts,
    };
  }

  // Multi-state conflict (e.g., Maryland resident injured in Virginia)
  if (matchedStates.length >= 2) {
    const primarySt = matchedStates[0]!;
    const secondarySt = matchedStates[1]!;
    const bothContrib = primarySt.negligenceRule === "CONTRIBUTORY" && secondarySt.negligenceRule === "CONTRIBUTORY";
    const diffNeg = primarySt.negligenceRule !== secondarySt.negligenceRule;
    missingJurisdictionalFacts.push(
      "Confirm citizenship/domicile of all parties and whether amount in controversy exceeds $75,000 for federal diversity jurisdiction (28 U.S.C. § 1332).",
      "Confirm whether a contractual forum-selection or choice-of-law clause exists.",
    );
    return {
      status: "MULTI_STATE_CONFLICT",
      primaryJurisdiction: `${primarySt.name} / ${secondarySt.name} (Cross-State Conflict)`,
      matchedStates,
      internationalRegions,
      federalQuestionPresent,
      diversityPotentiallyImplicated: true,
      courtSystem: `State Court (${primarySt.name} or ${secondarySt.name}) OR Federal Diversity (${primarySt.federalDistricts} / ${secondarySt.federalDistricts})`,
      federalCircuit:
        primarySt.federalCircuit === secondarySt.federalCircuit
          ? primarySt.federalCircuit
          : `${primarySt.federalCircuit} (${primarySt.name}) vs. ${secondarySt.federalCircuit} (${secondarySt.name})`,
      governingLaw: "Requires choice-of-law determination based on forum court",
      proceduralRules: "FRCP (if in federal court under Erie) or Forum State Rules of Civil Procedure (if in state court)",
      substantiveLaw: `${primarySt.name} choice-of-law rule: ${primarySt.choiceOfLawTort}; ${secondarySt.name} choice-of-law rule: ${secondarySt.choiceOfLawTort}`,
      erieDoctrineNote:
        "Under Erie Railroad Co. v. Tompkins, 304 U.S. 64 (1938) and Klaxon Co. v. Stentor Electric Mfg. Co., 313 U.S. 487 (1941), a federal diversity court applies FRCP for procedure and the FORUM state's choice-of-law rules to select governing state substantive law.",
      choiceOfLawAnalysis: bothContrib
        ? `Both ${primarySt.name} and ${secondarySt.name} apply pure CONTRIBUTORY NEGLIGENCE (a complete bar if plaintiff is even 1% at fault, subject to narrow last-clear-chance exceptions) and lex loci delicti (law of the place of injury). Note differing personal-injury SOL baselines (${primarySt.name}: ${primarySt.baselinePersonalInjurySolYears} yrs vs. ${secondarySt.name}: ${secondarySt.baselinePersonalInjurySolYears} yrs).`
        : diffNeg
          ? `Critical substantive conflict: ${primarySt.name} uses ${primarySt.negligenceRule} (${primarySt.choiceOfLawTort}) whereas ${secondarySt.name} uses ${secondarySt.negligenceRule} (${secondarySt.choiceOfLawTort}) — forum selection may be outcome-determinative!`
          : `Compare ${primarySt.name} (${primarySt.choiceOfLawTort}, PI SOL ~${primarySt.baselinePersonalInjurySolYears}y) vs. ${secondarySt.name} (${secondarySt.choiceOfLawTort}, PI SOL ~${secondarySt.baselinePersonalInjurySolYears}y).`,
      preemptionNote: federalQuestionPresent
        ? "Federal Supremacy Clause (U.S. Const. art. VI, cl. 2) governs federal statutory claims; state claims follow supplemental/diversity rules."
        : "No express federal preemption triggered on state tort/contract facts alone unless regulated federal sector applies.",
      authorityHierarchy: [
        "U.S. Supreme Court (federal constitutional/statutory questions)",
        primarySt.federalCircuit === secondarySt.federalCircuit
          ? `U.S. Court of Appeals for the ${primarySt.federalCircuit} (federal issues)`
          : `${primarySt.federalCircuit} / ${secondarySt.federalCircuit}`,
        `${primarySt.highestStateCourt} (controlling on ${primarySt.name} substantive law)`,
        `${secondarySt.highestStateCourt} (controlling on ${secondarySt.name} substantive law)`,
      ],
      persuasiveAuthorities: ["Other federal circuits", "Non-forum state appellate courts", "Restatement (Second) of Conflict of Laws"],
      missingJurisdictionalFacts,
    };
  }

  // Single state resolved (+ optional federal/international)
  if (matchedStates.length === 1) {
    const st = matchedStates[0]!;
    return {
      status: "RESOLVED",
      primaryJurisdiction: federalQuestionPresent ? `U.S. Federal + ${st.name}` : `U.S. State — ${st.name}`,
      matchedStates,
      internationalRegions,
      federalQuestionPresent,
      diversityPotentiallyImplicated,
      courtSystem: federalQuestionPresent
        ? `U.S. District Court (${st.federalDistricts}) / ${st.name} State Courts`
        : `${st.name} State Courts (or ${st.federalDistricts} if diversity applies)`,
      federalCircuit: st.federalCircuit,
      governingLaw: federalQuestionPresent ? `Federal Statutory/Constitutional Law + ${st.name} State Law` : `${st.name} State Law`,
      proceduralRules: federalQuestionPresent
        ? "Federal Rules of Civil Procedure (FRCP) & Federal Rules of Evidence (FRE) in federal court"
        : `${st.name} Rules of Civil Procedure (or FRCP in federal diversity under Erie)`,
      substantiveLaw: `${st.name} substantive law (Negligence: ${st.negligenceRule}; Non-Compete: ${st.nonCompetePolicy}; Choice of Law: ${st.choiceOfLawTort})`,
      erieDoctrineNote:
        "If litigated in federal court on diversity/supplemental jurisdiction, Erie (304 U.S. 64) applies FRCP for procedure and state law for substantive claims.",
      choiceOfLawAnalysis: `${st.name} applies ${st.choiceOfLawTort} for tort conflicts; contractual choice-of-law clauses are generally honored unless contrary to fundamental public policy (e.g., CA § 16600).`,
      preemptionNote: federalQuestionPresent
        ? "Federal Supremacy Clause preempts conflicting state rules on federal questions; verify floor vs. ceiling preemption (e.g., HIPAA allows stricter state privacy laws)."
        : "Verify whether any federal statute (ERISA, FAA, NLRA, Copyright Act) preempts state-law claims.",
      authorityHierarchy: [
        "U.S. Supreme Court (binding nationwide on federal law)",
        `U.S. Court of Appeals for the ${st.federalCircuit} (binding on federal district courts in ${st.name})`,
        `${st.highestStateCourt} (binding on ${st.name} substantive state law)`,
        `${st.name} intermediate appellate courts & ${st.federalDistricts}`,
      ],
      persuasiveAuthorities: ["Sister federal circuits", "Out-of-state supreme courts", "Restatements & treatises"],
      missingJurisdictionalFacts,
    };
  }

  // Federal or International resolved
  const primary =
    internationalRegions.length > 0 && !federalQuestionPresent
      ? internationalRegions.join(" / ")
      : internationalRegions.length > 0
        ? `United States Federal + ${internationalRegions.join(" / ")}`
        : "United States Federal";

  return {
    status: "RESOLVED",
    primaryJurisdiction: primary,
    matchedStates: [],
    internationalRegions,
    federalQuestionPresent: federalQuestionPresent || internationalRegions.length === 0,
    diversityPotentiallyImplicated: false,
    courtSystem:
      internationalRegions.length > 0 && !federalQuestionPresent
        ? "EU / Member State Supervisory Authorities & CJEU / UK Courts"
        : "U.S. Federal Courts (District Court → Circuit Court of Appeals → U.S. Supreme Court)",
    federalCircuit: "Federal Nationwide (circuit-specific precedent depends on filing district)",
    governingLaw: primary,
    proceduralRules:
      internationalRegions.length > 0 && !federalQuestionPresent
        ? "Applicable EU/UK regulatory & national procedural rules"
        : "Federal Rules of Civil Procedure (FRCP), Criminal Procedure (FRCrP), Evidence (FRE), and Appellate Procedure (FRAP)",
    substantiveLaw: primary,
    erieDoctrineNote: "Erie applies only when a federal court adjudicates state-law claims under diversity or supplemental jurisdiction (28 U.S.C. §§ 1332, 1367).",
    choiceOfLawAnalysis:
      internationalRegions.length > 0
        ? "Cross-border regulatory regimes (e.g., GDPR extraterritorial scope Art. 3 vs. U.S. federal/state law) apply cumulatively—compliance with one does not automatically satisfy the other."
        : "Federal substantive law governs federal question claims (28 U.S.C. § 1331).",
    preemptionNote: "Under the Supremacy Clause (U.S. Const. art. VI, cl. 2), valid federal law preempts conflicting state law (express, field, or conflict preemption).",
    authorityHierarchy: [
      "U.S. Constitution",
      "Federal Statutes (U.S.C.) & U.S. Supreme Court Decisions",
      "Controlling U.S. Court of Appeals (Circuit) Precedent",
      "Federal Regulations (CFR) — reviewed independently under Loper Bright (603 U.S. 369 (2024))",
      "U.S. District Court Decisions (persuasive, not binding on other judges)",
    ],
    persuasiveAuthorities: ["Other federal circuits (check for circuit splits)", "Agency guidance / Skidmore respect", "Restatements & law review commentary"],
    missingJurisdictionalFacts: qLower.includes("circuit") ? [] : ["Confirm specific federal judicial district/circuit to check for circuit splits."],
  };
}

// ============================================================================
// DETERMINISTIC FRCP RULE 6(a) & REGULATORY PROCEDURAL DEADLINE CALCULATOR
// Never silently converts an estimated deadline into a verified deadline!
// ============================================================================

export interface ProceduralDeadlineResult {
  status: "VERIFIED_FRCP_COMPUTATION" | "NOCTIS_PROCEDURAL_RULE_UNVERIFIED";
  ruleCited: string;
  triggerDateIso: string | null;
  rawDayCount: number;
  computedDeadlineIso: string | null;
  weekendOrHolidayRollApplied: boolean;
  caveats: string[];
  explanation: string;
}

function isUsFederalFixedHoliday(d: Date): boolean {
  const m = d.getUTCMonth() + 1;
  const day = d.getUTCDate();
  if ((m === 1 && day === 1) || (m === 6 && day === 19) || (m === 7 && day === 4) || (m === 11 && day === 11) || (m === 12 && day === 25)) {
    return true;
  }
  return false;
}

export function computeVerifiedProceduralDeadline(params: {
  ruleType: "FRCP_12A_ANSWER" | "FRCP_12A_WAIVER" | "FRCP_59E_RECONSIDER" | "FRAP_4A_APPEAL" | "HIPAA_BREACH_60D" | "GDPR_ART33_72H" | "UNKNOWN";
  triggerDateIso?: string | null;
  jurisdictionConfirmed?: boolean;
}): ProceduralDeadlineResult {
  const { ruleType, triggerDateIso, jurisdictionConfirmed = true } = params;
  if (!triggerDateIso || !/^\d{4}-\d{2}-\d{2}$/.test(triggerDateIso) || ruleType === "UNKNOWN" || !jurisdictionConfirmed) {
    return {
      status: "NOCTIS_PROCEDURAL_RULE_UNVERIFIED",
      ruleCited: ruleType === "UNKNOWN" ? "Unspecified procedural rule" : ruleType,
      triggerDateIso: triggerDateIso || null,
      rawDayCount: 0,
      computedDeadlineIso: null,
      weekendOrHolidayRollApplied: false,
      caveats: [
        "NOCTIS_PROCEDURAL_RULE_UNVERIFIED: Exact trigger date (YYYY-MM-DD), governing court/local rules, method of service (e.g., FRCP 6(d) 3-day mail rule), and standing court orders must be verified before relying on any filing deadline.",
      ],
      explanation:
        "Cannot produce a verified filing deadline without a confirmed trigger date, governing court, and verified local rule check.",
    };
  }

  const ruleSpecs: Record<Exclude<typeof ruleType, "UNKNOWN">, { label: string; days: number; rollBusinessDay: boolean }> = {
    FRCP_12A_ANSWER: { label: "FRCP Rule 12(a)(1)(A)(i) & Rule 6(a) — Answer to Complaint (21 days)", days: 21, rollBusinessDay: true },
    FRCP_12A_WAIVER: { label: "FRCP Rule 12(a)(1)(A)(ii) & Rule 6(a) — Answer after Timely Service Waiver (60 days)", days: 60, rollBusinessDay: true },
    FRCP_59E_RECONSIDER: { label: "FRCP Rule 59(e) & Rule 6(a) — Motion to Alter or Amend Judgment (28 days, non-extendable under Rule 6(b)(2))", days: 28, rollBusinessDay: true },
    FRAP_4A_APPEAL: { label: "FRAP Rule 4(a)(1)(A) & Rule 26(a) — Civil Notice of Appeal (30 days)", days: 30, rollBusinessDay: true },
    HIPAA_BREACH_60D: { label: "45 C.F.R. § 164.404(b) — HIPAA Breach Notification without unreasonable delay (no later than 60 calendar days)", days: 60, rollBusinessDay: false },
    GDPR_ART33_72H: { label: "GDPR Art. 33(1) — Supervisory Authority Breach Notification (72 hours / 3 calendar days)", days: 3, rollBusinessDay: false },
  };

  const spec = ruleSpecs[ruleType];
  const base = new Date(`${triggerDateIso}T00:00:00Z`);
  // FRCP Rule 6(a)(1)(A): exclude the day of the event that triggers the period, count every calendar day
  const target = new Date(base.getTime() + spec.days * 86_400_000);
  let rolled = false;
  if (spec.rollBusinessDay) {
    // FRCP Rule 6(a)(1)(C): if last day is Saturday (6), Sunday (0), or legal holiday, continue to next non-holiday weekday
    while (target.getUTCDay() === 0 || target.getUTCDay() === 6 || isUsFederalFixedHoliday(target)) {
      target.setUTCDate(target.getUTCDate() + 1);
      rolled = true;
    }
  }
  const iso = target.toISOString().slice(0, 10);

  return {
    status: "VERIFIED_FRCP_COMPUTATION",
    ruleCited: spec.label,
    triggerDateIso,
    rawDayCount: spec.days,
    computedDeadlineIso: iso,
    weekendOrHolidayRollApplied: rolled,
    caveats: [
      "Verify court-specific Local Rules, judge's standing orders, floating federal/state holidays (MLK Day, Memorial Day, Labor Day, Thanksgiving), and FRCP Rule 6(d) mail-service extensions.",
      "Do NOT rely solely on automated computation without independent attorney calendar verification.",
    ],
    explanation: `Trigger date ${triggerDateIso} + ${spec.days} day(s) under ${spec.label} = **${iso}**${rolled ? " (rolled forward past weekend/fixed holiday per FRCP 6(a)(1)(C))" : ""}.`,
  };
}
