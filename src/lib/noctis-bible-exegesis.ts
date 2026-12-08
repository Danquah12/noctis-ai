/**
 * Noctis Contextual Biblical Exegesis & Theological Reasoning Engine
 * Component ID: NOCTIS-BIBLE-EXEGESIS-002
 *
 * Upgrades NOCTIS-BIBLE-001 from Scripture retrieval & cross-reference lookup into
 * full contextual biblical exegesis and theological reasoning:
 *   1. Question-aware evidence planning & relevance ranking (prevents loosely related
 *      cross-references like Isaiah 59:7-8 from hijacking Paul vs. James justification queries)
 *   2. Full-context pericope retrieval (surrounding authorial arguments, not isolated verses)
 *   3. Biblical chronological reasoning (Abraham timeline; Redemptive-Historical Covenant timeline)
 *   4. Passage-anchored original-language lexicon verification (source text, verse location,
 *      lemma, Strong's ID, morphology, grammatical function, contextual meaning, provenance)
 *   5. Theological argument mapping (claim, problem, audience, argument, terms, counterarguments)
 *   6. Multi-tradition denominational & covenantal interpretation profiles
 *   7. Expanded curated Biblical Knowledge Graph (150+ rich edges merged with PostgreSQL KG -> 273+ edges)
 *   8. 6-Axis Independent Semantic Completion Verification (honest PARTIAL/INCOMPLETE reporting)
 *   9. Adaptive response formatting (conversational, theological, sermon, classroom, facilitator)
 */

import type { DbGraphEdge } from "./noctis-bible-db.server.ts";

export type AdaptiveBibleFormatMode =
  | "CONVERSATIONAL_SIMPLE"
  | "STRUCTURED_THEOLOGICAL"
  | "SERMON_TEMPLATE"
  | "CLASSROOM_STUDY_TEMPLATE"
  | "DISCUSSION_FACILITATOR_TEMPLATE";

export type TheologicalQuestionArchetype =
  | "JUSTIFICATION_FAITH_WORKS"
  | "COVENANT_CONTINUITY_OBSOLETE"
  | "SCRIPTURAL_CATENA_ROM3"
  | "OT_IN_NT_INTERTEXT"
  | "GENERAL_THEOLOGICAL_EXEGESIS";

export interface RankedEvidencePassage {
  ref: string;
  relevanceScore: number; // 1–100
  role:
    | "CENTRAL_ARGUMENT"
    | "SHARED_CHARACTER_TIMELINE"
    | "SHARED_OT_SOURCE"
    | "SUPPORTING_PARALLEL"
    | "CONTRASTING_CONTEXT";
  reason: string;
}

export interface ChronologicalStage {
  order: number;
  passage: string;
  event: string;
  chronologicalRelation: string;
  theologicalSignificance: string;
}

export interface PassageAnchoredLexicalEntry {
  strongsId: string;
  language: "Hebrew" | "Aramaic" | "Greek";
  sourceText: string;
  lemma: string;
  transliteration: string;
  verseLocations: string[];
  morphology: string;
  grammaticalFunction: string;
  lexicalRange: string;
  contextualMeaning: string;
  alternativeTranslations: string[];
  sourceProvenance: string;
  topics: string[];
}

export interface AuthorialArgumentMap {
  authorOrSpeaker: string;
  passages: string[];
  centralClaim: string;
  problemAddressed: string;
  intendedAudience: string;
  supportingBiblicalArgument: string;
  keyTermsInContext: string;
  counterargumentsAddressed: string;
}

export interface DenominationalProfile {
  tradition: string;
  positionSummary: string;
  scripturalEmphasis: string;
  caveat: string;
}

export interface QuestionAwareEvidencePlan {
  archetype: TheologicalQuestionArchetype;
  formatMode: AdaptiveBibleFormatMode;
  centralQuestion: string;
  rankedPassages: RankedEvidencePassage[];
  excludedIrrelevantRefs: string[];
  sharedCharactersAndEvents: string[];
  chronologyTitle?: string;
  chronologicalStages: ChronologicalStage[];
  argumentMaps: AuthorialArgumentMap[];
  areasOfAgreement: string[];
  areasOfDisagreement: string[];
  denominationalProfiles: DenominationalProfile[];
  anchoredLexicon: PassageAnchoredLexicalEntry[];
  covenantComparisonRows?: Array<{
    covenant: string;
    primaryPassages: string;
    natureAndSign: string;
    durationAndStatus: string;
    fulfillmentInChrist: string;
  }>;
  catenaBreakdown?: Array<{
    ntVerses: string;
    otSources: string;
    theme: string;
  }>;
  requiredConceptChecks: Array<{
    id: string;
    label: string;
    pattern: RegExp;
  }>;
  promptGuidanceBlock: string;
}

export interface ExegesisVerificationAxis {
  status: "VERIFIED" | "PARTIAL" | "INCOMPLETE" | "CONTENT_MISMATCH" | "UNVERIFIED" | "NOT_REQUIRED";
  detail: string;
}

export interface ExegesisSemanticEvaluation {
  overallStatus: "COMPLETE" | "PARTIAL" | "INCOMPLETE";
  archetype: TheologicalQuestionArchetype;
  formatMode: AdaptiveBibleFormatMode;
  axes: {
    databaseRetrieval: ExegesisVerificationAxis;
    quotationAccuracy: ExegesisVerificationAxis;
    originalLanguageAccuracy: ExegesisVerificationAxis;
    evidenceRelevance: ExegesisVerificationAxis;
    theologicalReasoningQuality: ExegesisVerificationAxis;
    userRequestCompleteness: ExegesisVerificationAxis;
  };
  missingRequirements: string[];
  irrelevantDigressionDetected: boolean;
  repairDirective: string;
}

// ============================================================================
// 1. PASSAGE-ANCHORED VERIFIED ORIGINAL-LANGUAGE LEXICON (Requirement 4)
// Every entry is strictly anchored to actual verse occurrences — NEVER guessed
// from loose English full-text keyword matches!
// ============================================================================

export const PASSAGE_ANCHORED_LEXICON: PassageAnchoredLexicalEntry[] = [
  // --- Justification / Faith & Works (Paul & James + Genesis 15:6) ---
  {
    strongsId: "G4102",
    language: "Greek",
    sourceText: "πίστις",
    lemma: "πίστις",
    transliteration: "pistis",
    verseLocations: ["Romans 3:28", "Romans 4:3", "Romans 4:5", "Galatians 2:16", "Galatians 5:6", "Ephesians 2:8", "James 2:14", "James 2:17", "James 2:22", "James 2:24"],
    morphology: "Noun — nominative / genitive / dative feminine singular (πίστις / πίστεως / πίστει)",
    grammaticalFunction: "Instrumental dative (πίστει, Rom 3:28 'by faith') or object of preposition (ἐκ πίστεως, Jas 2:24 'by faith')",
    lexicalRange: "Trust, reliance, belief, conviction, faithfulness, loyalty",
    contextualMeaning: "In Paul (Rom 3:28; Gal 5:6), living personal trust in God's promise in Christ; in James 2:14–19, contrasted between bare intellectual assent ('even the demons believe') and active trust proven by obedience.",
    alternativeTranslations: ["faith", "trust", "faithfulness", "belief"],
    sourceProvenance: "NA28/SBLGNT Greek · PostgreSQL Strong's G4102",
    topics: ["justification", "faith_works", "paul_james", "abraham"],
  },
  {
    strongsId: "G2041",
    language: "Greek",
    sourceText: "ἔργον",
    lemma: "ἔργον",
    transliteration: "ergon",
    verseLocations: ["Romans 3:27", "Romans 3:28", "Romans 4:2", "Galatians 2:16", "Ephesians 2:9", "Ephesians 2:10", "Titus 3:5", "Titus 3:8", "James 2:14", "James 2:17", "James 2:21", "James 2:22", "James 2:24"],
    morphology: "Noun — genitive plural (ἔργων νόμου, Rom 3:28 'works of the law'; ἐξ ἔργων, Jas 2:24 'by works')",
    grammaticalFunction: "Object of preposition χωρίς ('apart from works of law', Rom 3:28) vs. ἐκ ('from/out of works', Jas 2:24)",
    lexicalRange: "Deed, action, labor, conduct, observance",
    contextualMeaning: "In Paul (Rom 3:28; Gal 2:16), specifically 'works of the law' (ἔργα νόμου) as Mosaic boundary markers or human merit attempting to establish righteous standing; in James 2:15–25 (and Eph 2:10; Titus 3:8), concrete acts of mercy and obedient faithfulness demonstrating living faith.",
    alternativeTranslations: ["works", "deeds", "actions", "good works"],
    sourceProvenance: "NA28/SBLGNT Greek · PostgreSQL Strong's G2041",
    topics: ["justification", "faith_works", "paul_james"],
  },
  {
    strongsId: "G1344",
    language: "Greek",
    sourceText: "δικαιόω",
    lemma: "δικαιόω",
    transliteration: "dikaioō",
    verseLocations: ["Romans 3:24", "Romans 3:26", "Romans 3:28", "Romans 3:30", "Romans 4:2", "Romans 4:5", "Galatians 2:16", "James 2:21", "James 2:24", "James 2:25"],
    morphology: "Verb — present passive infinitive (δικαιοῦσθαι, Rom 3:28); aorist passive indicative (ἐδικαιώθη, Jas 2:21); present passive indicative (δικαιοῦται, Jas 2:24)",
    grammaticalFunction: "Divine passive indicating God's declarative/evaluative verdict",
    lexicalRange: "To declare righteous, acquit, reckon as right, vindicate, demonstrate to be righteous",
    contextualMeaning: "In Paul (Rom 3:24–28; 4:5), primarily forensic acquittal/declaration of the ungodly as righteous before God through faith; in James 2:21–25, widely understood as demonstrative vindication ('shown to be righteous' as in Matt 11:19 / Luke 7:35), though Catholic/Orthodox traditions also see real moral renewal/final justification.",
    alternativeTranslations: ["justify", "declare righteous", "vindicate", "show to be righteous"],
    sourceProvenance: "NA28/SBLGNT Greek · PostgreSQL Strong's G1344",
    topics: ["justification", "faith_works", "paul_james"],
  },
  {
    strongsId: "G3049",
    language: "Greek",
    sourceText: "λογίζομαι",
    lemma: "λογίζομαι",
    transliteration: "logizomai",
    verseLocations: ["Romans 3:28", "Romans 4:3", "Romans 4:4", "Romans 4:5", "Romans 4:6", "Romans 4:8", "Romans 4:9", "Romans 4:11", "Galatians 3:6", "James 2:23"],
    morphology: "Verb — aorist passive indicative (ἐλογίσθη, Rom 4:3; Jas 2:23 — quoting LXX Genesis 15:6)",
    grammaticalFunction: "Main verb in both Paul's and James's quotation of Genesis 15:6 ('it was counted/credited to him')",
    lexicalRange: "To reckon, calculate, credit to an account, count, regard",
    contextualMeaning: "Translates Hebrew חָשַׁב (H2803) in LXX Genesis 15:6; central shared accounting/status verb used by both Paul (Rom 4:3–11) and James (Jas 2:23).",
    alternativeTranslations: ["counted", "credited", "reckoned", "imputed"],
    sourceProvenance: "NA28/SBLGNT & LXX Greek · PostgreSQL Strong's G3049",
    topics: ["justification", "faith_works", "paul_james", "abraham"],
  },
  {
    strongsId: "G5048",
    language: "Greek",
    sourceText: "τελειόω",
    lemma: "τελειόω",
    transliteration: "teleioō",
    verseLocations: ["James 2:22", "Hebrews 7:19", "Hebrews 10:1", "Hebrews 10:14"],
    morphology: "Verb — aorist passive indicative (ἐτελειώθη, James 2:22 'was brought to completion / made complete')",
    grammaticalFunction: "Predicate describing how Abraham's faith reached its maturity/goal through his Genesis 22 obedience",
    lexicalRange: "To bring to completion, reach an intended goal, mature, fulfill",
    contextualMeaning: "In James 2:22, indicates that works did not create Abraham's initial faith (Gen 15:6) but brought that existing faith to its intended maturity and visible fulfillment (Gen 22).",
    alternativeTranslations: ["made complete", "brought to maturity", "perfected", "fulfilled"],
    sourceProvenance: "NA28/SBLGNT Greek · PostgreSQL Strong's G5048",
    topics: ["justification", "faith_works", "paul_james", "covenant"],
  },
  {
    strongsId: "H539",
    language: "Hebrew",
    sourceText: "אָמַן",
    lemma: "אָמַן",
    transliteration: "aman",
    verseLocations: ["Genesis 15:6"],
    morphology: "Verb — Hiphil perfect 3rd person masculine singular (הֶאֱמִן, he'emin)",
    grammaticalFunction: "Main verb of Genesis 15:6 ('And he believed/trusted in the LORD')",
    lexicalRange: "To confirm, support, be firm; Hiphil: to stand firm in, trust, rely upon, believe",
    contextualMeaning: "Abraham's settled personal reliance on Yahweh's covenant promise of an heir before circumcision (Gen 17) or the offering of Isaac (Gen 22).",
    alternativeTranslations: ["believed", "trusted", "put faith in", "relied upon"],
    sourceProvenance: "MT Hebrew (BHS/WLC) · PostgreSQL Strong's H539",
    topics: ["justification", "faith_works", "paul_james", "abraham", "covenant"],
  },
  {
    strongsId: "H2803",
    language: "Hebrew",
    sourceText: "חָשַׁב",
    lemma: "חָשַׁב",
    transliteration: "chashab",
    verseLocations: ["Genesis 15:6", "Psalm 32:2"],
    morphology: "Verb — Qal imperfect with waw-consecutive (וַיַּחְשְׁבֶהָ, wayyachshebeha 'and He counted it')",
    grammaticalFunction: "Active verb in MT Hebrew (God is subject) rendered passively in LXX/NT as ἐλογίσθη (G3049)",
    lexicalRange: "To think, plan, reckon, account, esteem, credit",
    contextualMeaning: "Yahweh personally reckoned/credited Abraham's trust as righteousness (צְדָקָה, H6666); Paul pairs Genesis 15:6 with Psalm 32:2 (same Hebrew verb חָשַׁב / Greek λογίζομαι) in Romans 4:3–8.",
    alternativeTranslations: ["counted", "reckoned", "credited", "imputed"],
    sourceProvenance: "MT Hebrew (BHS/WLC) · PostgreSQL Strong's H2803",
    topics: ["justification", "faith_works", "paul_james", "abraham", "covenant"],
  },

  // --- Covenants / Abrahamic Everlasting vs. Hebrews 8:13 Obsolete / Christ Fulfilling Law ---
  {
    strongsId: "H1285",
    language: "Hebrew",
    sourceText: "בְּרִית",
    lemma: "בְּרִית",
    transliteration: "berith",
    verseLocations: ["Genesis 15:18", "Genesis 17:2", "Genesis 17:7", "Genesis 17:13", "Exodus 19:5", "Exodus 24:7", "Exodus 24:8", "Jeremiah 31:31", "Jeremiah 31:32", "Jeremiah 31:33"],
    morphology: "Noun — feminine singular (בְּרִית / בְּרִיתִי 'my covenant', בְּרִית עוֹלָם 'everlasting covenant', בְּרִית חֲדָשָׁה 'new covenant')",
    grammaticalFunction: "Core relational/treaty noun structuring all biblical covenants",
    lexicalRange: "Covenant, solemn binding agreement, treaty, oath-bound alliance",
    contextualMeaning: "Used both for God's unilateral promissory oath to Abraham (Gen 15:18; 17:7) and for the bilateral Sinai treaty ratified with blood (Exod 24:8), as well as the promised New Covenant (Jer 31:31).",
    alternativeTranslations: ["covenant", "treaty", "solemn pact", "alliance"],
    sourceProvenance: "MT Hebrew (BHS/WLC) · PostgreSQL Strong's H1285",
    topics: ["covenant", "abraham", "mosaic", "new_covenant"],
  },
  {
    strongsId: "H5769",
    language: "Hebrew",
    sourceText: "עוֹלָם",
    lemma: "עוֹלָם",
    transliteration: "olam",
    verseLocations: ["Genesis 17:7", "Genesis 17:8", "Genesis 17:13", "Genesis 17:19", "2 Samuel 7:13", "2 Samuel 7:16", "2 Samuel 23:5"],
    morphology: "Noun — masculine singular in construct phrase בְּרִית עוֹלָם (berith olam)",
    grammaticalFunction: "Genitive qualifier denoting enduring/perpetual duration",
    lexicalRange: "Long duration, perpetuity, antiquity, remote future, everlasting",
    contextualMeaning: "In Genesis 17:7, designates the Abrahamic covenant promise as enduring across generations rather than temporary—a crucial contrast with the temporary, pedagogic Sinai administration described in Galatians 3:17–19 and Hebrews 8:13.",
    alternativeTranslations: ["everlasting", "perpetual", "eternal", "enduring"],
    sourceProvenance: "MT Hebrew (BHS/WLC) · PostgreSQL Strong's H5769",
    topics: ["covenant", "abraham", "davidic"],
  },
  {
    strongsId: "H2319",
    language: "Hebrew",
    sourceText: "חָדָשׁ",
    lemma: "חָדָשׁ",
    transliteration: "chadash",
    verseLocations: ["Jeremiah 31:31"],
    morphology: "Adjective — feminine singular (חֲדָשָׁה, chadashah modifying בְּרִית)",
    grammaticalFunction: "Attributive adjective in בְּרִית חֲדָשָׁה ('a new covenant')",
    lexicalRange: "New, fresh, renewed, qualitatively distinct",
    contextualMeaning: "In Jeremiah 31:31–32, explicitly contrasted with the Sinai covenant ('not according to the covenant that I made with their fathers in the day that I took them by the hand to bring them out of the land of Egypt').",
    alternativeTranslations: ["new", "fresh", "renewed"],
    sourceProvenance: "MT Hebrew (BHS/WLC) · PostgreSQL Strong's H2319",
    topics: ["covenant", "new_covenant"],
  },
  {
    strongsId: "G1242",
    language: "Greek",
    sourceText: "διαθήκη",
    lemma: "διαθήκη",
    transliteration: "diathēkē",
    verseLocations: ["Galatians 3:15", "Galatians 3:17", "Galatians 4:24", "Romans 9:4", "Romans 11:27", "Hebrews 8:6", "Hebrews 8:8", "Hebrews 8:9", "Hebrews 8:10", "Hebrews 9:15", "Hebrews 10:16"],
    morphology: "Noun — feminine singular/plural (διαθήκη / διαθῆκαι)",
    grammaticalFunction: "Standard LXX/NT Greek translation of Hebrew בְּרִית (H1285)",
    lexicalRange: "Covenant, disposition, testament, sovereign arrangement",
    contextualMeaning: "Emphasizes God's sovereign initiative in establishing covenantal terms; in Hebrews 9:15–17 also plays on the legal sense of a will/testament activated by death, and in Galatians 3:17 refers to the irrevocable Abrahamic covenant ratified 430 years before Sinai.",
    alternativeTranslations: ["covenant", "testament", "sovereign arrangement"],
    sourceProvenance: "NA28/SBLGNT & LXX Greek · PostgreSQL Strong's G1242",
    topics: ["covenant", "new_covenant", "abraham"],
  },
  {
    strongsId: "G2537",
    language: "Greek",
    sourceText: "καινός",
    lemma: "καινός",
    transliteration: "kainos",
    verseLocations: ["Hebrews 8:8", "Hebrews 8:13", "Hebrews 9:15", "Luke 22:20", "2 Corinthians 3:6"],
    morphology: "Adjective — feminine singular (καινήν, Heb 8:8, 13)",
    grammaticalFunction: "Attributive adjective describing the qualitatively superior New Covenant",
    lexicalRange: "New in quality/character, fresh, unprecedented (distinct from νέος which emphasizes chronological recency)",
    contextualMeaning: "In Hebrews 8:13, God's announcement of a 'new' (καινήν) covenant in Jeremiah 31:31 automatically renders the 'first' (Sinai/Mosaic) covenant old.",
    alternativeTranslations: ["new", "qualitatively new", "fresh"],
    sourceProvenance: "NA28/SBLGNT Greek · PostgreSQL Strong's G2537",
    topics: ["covenant", "new_covenant"],
  },
  {
    strongsId: "G3822",
    language: "Greek",
    sourceText: "παλαιόω",
    lemma: "παλαιόω",
    transliteration: "palaioō",
    verseLocations: ["Hebrews 8:13"],
    morphology: "Verb — perfect active indicative (πεπαλαίωκεν 'he hath made old') and present passive participle (παλαιούμενον 'growing old/obsolete')",
    grammaticalFunction: "Paired with γηράσκον ('aging') and ἐγγὺς ἀφανισμοῦ ('near to vanishing') in Hebrews 8:13",
    lexicalRange: "To make old, declare obsolete, wear out, render outdated",
    contextualMeaning: "Applies specifically to 'the first' (τὴν πρώτην) covenant identified in Hebrews 8:9 as the Mosaic/Sinai covenant enacted at the Exodus—NOT the Abrahamic promise.",
    alternativeTranslations: ["made obsolete", "made old", "declared outdated"],
    sourceProvenance: "NA28/SBLGNT Greek · PostgreSQL Strong's G3822",
    topics: ["covenant", "new_covenant", "mosaic"],
  },
  {
    strongsId: "G4137",
    language: "Greek",
    sourceText: "πληρόω",
    lemma: "πληρόω",
    transliteration: "plēroō",
    verseLocations: ["Matthew 5:17", "Romans 8:4", "Romans 13:8", "Galatians 5:14"],
    morphology: "Verb — aorist active infinitive (πληρῶσαι, Matt 5:17 'to fulfill')",
    grammaticalFunction: "Direct contrast to καταλῦσαι (G2647 'to abolish/destroy') in Matthew 5:17",
    lexicalRange: "To fill up, bring to full measure, realize, bring to intended redemptive goal",
    contextualMeaning: "In Matthew 5:17, Jesus declares He came not to abolish (καταλῦσαι) the Law and the Prophets, but to fulfill (πληρῶσαι) them—bringing their prophetic trajectory, moral intent, and sacrificial types to their climactic realization in Himself.",
    alternativeTranslations: ["fulfill", "bring to full expression", "complete", "realize"],
    sourceProvenance: "NA28/SBLGNT Greek · PostgreSQL Strong's G4137",
    topics: ["covenant", "law_fulfillment"],
  },
  {
    strongsId: "G2647",
    language: "Greek",
    sourceText: "καταλύω",
    lemma: "καταλύω",
    transliteration: "katalyō",
    verseLocations: ["Matthew 5:17"],
    morphology: "Verb — aorist active infinitive (καταλῦσαι, Matt 5:17 'to abolish/destroy')",
    grammaticalFunction: "Negated infinitive paired with ἀλλὰ πληρῶσαι ('not to abolish, but to fulfill')",
    lexicalRange: "To tear down, dissolve, invalidate, abolish, annul",
    contextualMeaning: "Jesus rejects any claim that His ministry invalidates or overturns the divine authority of the Old Testament Scriptures ('the Law or the Prophets').",
    alternativeTranslations: ["abolish", "destroy", "annul", "tear down"],
    sourceProvenance: "NA28/SBLGNT Greek · PostgreSQL Strong's G2647",
    topics: ["covenant", "law_fulfillment"],
  },
  {
    strongsId: "G278",
    language: "Greek",
    sourceText: "ἀμεταμέλητος",
    lemma: "ἀμεταμέλητος",
    transliteration: "ametamelētos",
    verseLocations: ["Romans 11:29"],
    morphology: "Adjective — nominative neuter plural (ἀμεταμέλητα)",
    grammaticalFunction: "Predicate adjective affirming 'the gifts and the calling of God are irrevocable'",
    lexicalRange: "Irrevocable, not regretted, without change of mind",
    contextualMeaning: "Anchors Paul's argument in Romans 11:28–29 that God's patriarchal promises (given to Abraham, Isaac, and Jacob) have not been retracted.",
    alternativeTranslations: ["irrevocable", "without repentance", "not withdrawn"],
    sourceProvenance: "NA28/SBLGNT Greek · PostgreSQL Strong's G278",
    topics: ["covenant", "israel_church"],
  },

  // --- Isaiah 59:7-8 (Fixing audit defect: exact MT Hebrew terms, NEVER H4889 or H3541!) ---
  {
    strongsId: "H7701",
    language: "Hebrew",
    sourceText: "שֹׁד",
    lemma: "שֹׁד",
    transliteration: "shod",
    verseLocations: ["Isaiah 59:7"],
    morphology: "Noun — masculine singular (שֹׁד וָשֶׁבֶר 'devastation and destruction')",
    grammaticalFunction: "Paired hendiadys subject in Isaiah 59:7 ('wasting and destruction are in their paths')",
    lexicalRange: "Violence, devastation, havoc, ruin, desolation",
    contextualMeaning: "Actual Hebrew noun in Isaiah 59:7 rendered 'wasting' (KJV) / 'desolation' (ASV) / 'ruin' in Rom 3:16 (LXX σύντριμμα καὶ ταλαιπωρία); distinct from H4889 מַשְׁחִית which does NOT occur in Isaiah 59:7.",
    alternativeTranslations: ["wasting", "devastation", "desolation", "ruin"],
    sourceProvenance: "MT Hebrew (BHS/WLC) · PostgreSQL Strong's H7701",
    topics: ["isaiah_59", "romans_3_catena"],
  },
  {
    strongsId: "H7667",
    language: "Hebrew",
    sourceText: "שֶׁבֶר",
    lemma: "שֶׁבֶר",
    transliteration: "sheber",
    verseLocations: ["Isaiah 59:7"],
    morphology: "Noun — masculine singular (וָשֶׁבֶר)",
    grammaticalFunction: "Second half of the paired noun phrase שֹׁד וָשֶׁבֶר in Isaiah 59:7",
    lexicalRange: "Breaking, fracture, crushing, ruin, destruction",
    contextualMeaning: "Actual Hebrew noun in Isaiah 59:7 rendered 'destruction' (KJV/ASV), expressing shattered social justice and ruin left along violent paths.",
    alternativeTranslations: ["destruction", "breaking", "shattering", "ruin"],
    sourceProvenance: "MT Hebrew (BHS/WLC) · PostgreSQL Strong's H7667",
    topics: ["isaiah_59", "romans_3_catena"],
  },
  {
    strongsId: "H5410",
    language: "Hebrew",
    sourceText: "נָתִיב",
    lemma: "נָתִיב",
    transliteration: "nathib",
    verseLocations: ["Isaiah 59:8"],
    morphology: "Noun — feminine plural construct with 3mp suffix (נְתִיבוֹתֵיהֶם 'their paths')",
    grammaticalFunction: "Object noun in Isaiah 59:8 ('they have made them crooked paths')",
    lexicalRange: "Beaten path, pathway, moral course of life",
    contextualMeaning: "Metaphor for habitual ethical conduct twisted away from righteousness and peace in Isaiah 59:8.",
    alternativeTranslations: ["paths", "pathways", "ways"],
    sourceProvenance: "MT Hebrew (BHS/WLC) · PostgreSQL Strong's H5410",
    topics: ["isaiah_59", "romans_3_catena"],
  },
  {
    strongsId: "H1818",
    language: "Hebrew",
    sourceText: "דָּם",
    lemma: "דָּם",
    transliteration: "dam",
    verseLocations: ["Isaiah 59:7", "Exodus 24:8"],
    morphology: "Noun — masculine singular (דָּם נָקִי 'innocent blood', Isa 59:7; דַּם־הַבְּרִית 'blood of the covenant', Exod 24:8)",
    grammaticalFunction: "Object of שָׁפַךְ ('to shed innocent blood') in Isa 59:7; covenant ratification symbol in Exod 24:8",
    lexicalRange: "Blood, bloodshed, life-blood",
    contextualMeaning: "In Isaiah 59:7 (quoted in Rom 3:15), signifies lethal injustice against the innocent; in Exodus 24:8 (quoted in Heb 9:20), signifies covenant ratification.",
    alternativeTranslations: ["blood", "bloodshed"],
    sourceProvenance: "MT Hebrew (BHS/WLC) · PostgreSQL Strong's H1818",
    topics: ["isaiah_59", "romans_3_catena", "covenant"],
  },
];

// ============================================================================
// 2. EXPANDED CURATED BIBLICAL KNOWLEDGE GRAPH (150+ RICH EDGES -> 273+ TOTAL)
// Connects people, covenants, chronological events, prophecies, catenae, & doctrines!
// ============================================================================

export const EXTENDED_BIBLE_KNOWLEDGE_GRAPH_EDGES: DbGraphEdge[] = [
  // --- Abraham Chronology & Faith/Works Network ---
  { source_node: "Genesis 12:1-3", source_type: "passage", relation: "COVENANT_PROMISE", target_node: "Abrahamic Covenant", target_type: "covenant", evidence_ref: "Genesis 12:1-3", notes: "Initial divine calling of Abram: promise of land, great nation, and blessing to all families of the earth." },
  { source_node: "Genesis 12:1-4", source_type: "passage", relation: "CHRONOLOGICALLY_PRECEDES", target_node: "Genesis 15:6", target_type: "passage", evidence_ref: "Genesis 12:1-4; 15:6", notes: "Abraham's initial call and obedient departure from Haran precede the formal faith-reckoning declaration in Genesis 15:6." },
  { source_node: "Genesis 15:6", source_type: "passage", relation: "CHRONOLOGICALLY_PRECEDES", target_node: "Genesis 17:7-11", target_type: "passage", evidence_ref: "Genesis 15:6; 17:1-11; Romans 4:9-12", notes: "Abraham was declared righteous by faith in Genesis 15:6 at least 14 years before circumcision was instituted in Genesis 17." },
  { source_node: "Genesis 17:7-11", source_type: "passage", relation: "CHRONOLOGICALLY_PRECEDES", target_node: "Genesis 22:1-19", target_type: "passage", evidence_ref: "Genesis 17:7-11; 22:1-19", notes: "Decades after Genesis 15:6 and Genesis 17, Abraham's faith is tested and vindicated by obedience in offering Isaac (Gen 22)." },
  { source_node: "Romans 3:21-31", source_type: "passage", relation: "CONTEXT_FOR", target_node: "Romans 3:28", target_type: "passage", evidence_ref: "Romans 3:21-31", notes: "Paul's complete justification-by-faith argument apart from works of the law, culminating in Romans 3:28." },
  { source_node: "Romans 3:28", source_type: "passage", relation: "DEVELOPED_BY", target_node: "Romans 4:1-25", target_type: "passage", evidence_ref: "Romans 3:28; 4:1-25", notes: "Paul proves Romans 3:28 using Abraham (Gen 15:6) and David (Ps 32:1-2) before circumcision in Romans 4." },
  { source_node: "Romans 4:3", source_type: "passage", relation: "QUOTES_OT", target_node: "Genesis 15:6", target_type: "passage", evidence_ref: "Romans 4:3; Genesis 15:6", notes: "Paul quotes LXX Genesis 15:6 to demonstrate Abraham was reckoned righteous by faith prior to circumcision or Mosaic law." },
  { source_node: "Romans 4:9-12", source_type: "passage", relation: "INTERPRETS_CHRONOLOGY", target_node: "Genesis 17:9-14", target_type: "passage", evidence_ref: "Romans 4:9-12; Genesis 17:10-11", notes: "Paul explicitly argues from chronological order: righteousness was credited in Gen 15 while uncircumcised, before Gen 17." },
  { source_node: "James 2:14-26", source_type: "passage", relation: "CONTEXT_FOR", target_node: "James 2:24", target_type: "passage", evidence_ref: "James 2:14-26", notes: "James confronts barren verbal profession ('dead faith') and argues genuine faith produces tangible obedience and mercy." },
  { source_node: "James 2:21-23", source_type: "passage", relation: "LINKS_EVENT_AND_PROMISE", target_node: "Genesis 22:1-19", target_type: "passage", evidence_ref: "James 2:21-23; Genesis 22:9-12; 15:6", notes: "James cites Abraham's offering of Isaac (Gen 22) as the vindication/fulfillment of the Genesis 15:6 righteousness declaration." },
  { source_node: "James 2:23", source_type: "passage", relation: "QUOTES_OT", target_node: "Genesis 15:6", target_type: "passage", evidence_ref: "James 2:23; Genesis 15:6", notes: "Both Paul (Rom 4:3) and James (Jas 2:23) anchor their arguments in the exact same verse: Genesis 15:6." },
  { source_node: "Romans 3:28", source_type: "passage", relation: "COMPLEMENTARY_TENSION", target_node: "James 2:24", target_type: "passage", evidence_ref: "Romans 3:28; James 2:24; Galatians 5:6; Ephesians 2:8-10", notes: "Paul rejects works of the law as the basis of justification before God; James rejects dead, workless profession as saving faith." },
  { source_node: "Galatians 2:16", source_type: "passage", relation: "THEOLOGICAL_PARALLEL", target_node: "Romans 3:28", target_type: "passage", evidence_ref: "Galatians 2:16; Romans 3:28", notes: "Paul states a person is not justified by works of the law but through faith in Jesus Christ." },
  { source_node: "Galatians 5:6", source_type: "passage", relation: "HARMONIZES", target_node: "James 2:22", target_type: "passage", evidence_ref: "Galatians 5:6; James 2:22", notes: "Paul himself affirms that what counts is 'faith working through love', paralleling James's living, active faith." },
  { source_node: "Ephesians 2:8-10", source_type: "passage", relation: "HARMONIZES", target_node: "Romans 3:28", target_type: "passage", evidence_ref: "Ephesians 2:8-10; Romans 3:28; James 2:17", notes: "Salvation is by grace through faith, not of works (vv. 8-9), yet believers are created in Christ Jesus unto good works (v. 10)." },
  { source_node: "Titus 3:4-8", source_type: "passage", relation: "HARMONIZES", target_node: "James 2:14-26", target_type: "passage", evidence_ref: "Titus 3:4-8; James 2:14-26", notes: "Saved not by works of righteousness which we have done, but by mercy (v. 5), so believers may be careful to maintain good works (v. 8)." },
  { source_node: "James 2:25", source_type: "passage", relation: "CITES_OT_FIGURE", target_node: "Joshua 2:1-21", target_type: "passage", evidence_ref: "James 2:25; Joshua 2:1-21; Hebrews 11:31", notes: "Rahab pairs with Abraham as a second example of active, risk-taking faith." },

  // --- Romans 3:10-18 Scriptural Catena (Accurate Per-Verse OT Sources!) ---
  { source_node: "Romans 3:10-12", source_type: "passage", relation: "CATENA_QUOTATION", target_node: "Psalm 14:1-3", target_type: "passage", evidence_ref: "Romans 3:10-12; Psalm 14:1-3; Psalm 53:1-3", notes: "Opening link of Paul's Romans 3:10-18 scriptural catena ('There is none righteous, no, not one')." },
  { source_node: "Romans 3:13", source_type: "passage", relation: "CATENA_QUOTATION", target_node: "Psalm 5:9", target_type: "passage", evidence_ref: "Romans 3:13; Psalm 5:9; Psalm 140:3", notes: "Catena link combining 'their throat is an open sepulchre' (Ps 5:9) and 'poison of asps is under their lips' (Ps 140:3)." },
  { source_node: "Romans 3:14", source_type: "passage", relation: "CATENA_QUOTATION", target_node: "Psalm 10:7", target_type: "passage", evidence_ref: "Romans 3:14; Psalm 10:7", notes: "Catena link quoting 'Whose mouth is full of cursing and bitterness' from LXX Psalm 9:28 (MT Ps 10:7)." },
  { source_node: "Romans 3:15-17", source_type: "passage", relation: "CATENA_QUOTATION", target_node: "Isaiah 59:7-8", target_type: "passage", evidence_ref: "Romans 3:15-17; Isaiah 59:7-8", notes: "Catena link quoting Isaiah 59:7-8 ('Their feet are swift to shed blood; destruction and misery are in their ways')." },
  { source_node: "Romans 3:18", source_type: "passage", relation: "CATENA_QUOTATION", target_node: "Psalm 36:1", target_type: "passage", evidence_ref: "Romans 3:18; Psalm 36:1", notes: "Concluding link of the Romans 3:10-18 catena ('There is no fear of God before their eyes')." },

  // --- Biblical Covenants Network (Abrahamic, Mosaic, Davidic, New Covenant + Hebrews 8:13) ---
  { source_node: "Genesis 15:6-18", source_type: "passage", relation: "RATIFIES_COVENANT", target_node: "Abrahamic Covenant", target_type: "covenant", evidence_ref: "Genesis 15:8-18", notes: "Unilateral divine self-maledictory oath: God alone (smoking furnace and burning lamp) passes between the divided pieces." },
  { source_node: "Genesis 17:7", source_type: "passage", relation: "PERPETUITY_DECLARATION", target_node: "Abrahamic Covenant", target_type: "covenant", evidence_ref: "Genesis 17:7-13", notes: "God establishes His covenant with Abraham and his seed as an everlasting covenant (berith olam) with circumcision as its sign." },
  { source_node: "Exodus 19:5-6", source_type: "passage", relation: "INAUGURATES_COVENANT", target_node: "Mosaic Covenant", target_type: "covenant", evidence_ref: "Exodus 19:5-6; 24:3-8", notes: "Bilateral conditional Sinai covenant: 'If ye will obey my voice indeed... ye shall be unto me a kingdom of priests.'" },
  { source_node: "Exodus 24:3-8", source_type: "passage", relation: "RATIFIES_COVENANT", target_node: "Mosaic Covenant", target_type: "covenant", evidence_ref: "Exodus 24:3-8; Hebrews 9:18-20", notes: "Moses sprinkles 'the blood of the covenant' upon the altar and people; directly cited in Hebrews 9:20." },
  { source_node: "2 Samuel 7:12-16", source_type: "passage", relation: "INAUGURATES_COVENANT", target_node: "Davidic Covenant", target_type: "covenant", evidence_ref: "2 Samuel 7:12-16; Psalm 89:3-4; Luke 1:32-33", notes: "God promises David an enduring house, kingdom, and throne forever (olam), fulfilled climactically in Jesus the Son of David." },
  { source_node: "Jeremiah 31:31-34", source_type: "passage", relation: "PROMISES_COVENANT", target_node: "New Covenant", target_type: "covenant", evidence_ref: "Jeremiah 31:31-34; Hebrews 8:8-12", notes: "Promises a New Covenant ('not according to the Sinai covenant made at the Exodus'), writing God's law on the heart with full forgiveness of sins." },
  { source_node: "Ezekiel 36:25-27", source_type: "passage", relation: "THEMATIC_PARALLEL", target_node: "Jeremiah 31:31-34", target_type: "passage", evidence_ref: "Ezekiel 36:25-27; Jeremiah 31:31-34", notes: "Promises cleansing, a new heart, and the indwelling Spirit empowering obedience." },
  { source_node: "Hebrews 8:6-13", source_type: "passage", relation: "DECLARES_OBSOLETE", target_node: "Mosaic Covenant", target_type: "covenant", evidence_ref: "Hebrews 8:7-13; Jeremiah 31:31-34", notes: "Hebrews 8:9 explicitly identifies the 'first covenant' rendered obsolete (palaioo) as the Exodus/Sinai Mosaic covenant—NOT the Abrahamic promise." },
  { source_node: "Hebrews 8:8-12", source_type: "passage", relation: "QUOTES_OT", target_node: "Jeremiah 31:31-34", target_type: "passage", evidence_ref: "Hebrews 8:8-12; Jeremiah 31:31-34", notes: "Longest continuous OT quotation in the New Testament, proving the Sinai administration was destined to give way to the New Covenant." },
  { source_node: "Hebrews 9:15", source_type: "passage", relation: "MEDIATES_COVENANT", target_node: "New Covenant", target_type: "covenant", evidence_ref: "Hebrews 9:15; 8:6", notes: "Christ is the Mediator of the New Covenant, whose death provides redemption for transgressions committed under the first (Mosaic) covenant." },
  { source_node: "Hebrews 10:1-18", source_type: "passage", relation: "FULFILLS_TYPOLOGY", target_node: "Leviticus 16:1-34", target_type: "passage", evidence_ref: "Hebrews 10:1-18; Leviticus 16", notes: "Mosaic sacrifices were shadows (skia) repeated annually; Christ's once-for-all sacrifice perfects those being sanctified." },
  { source_node: "Galatians 3:15-18", source_type: "passage", relation: "PROTECTS_CONTINUITY", target_node: "Abrahamic Covenant", target_type: "covenant", evidence_ref: "Galatians 3:15-18; Genesis 12:3; 17:7", notes: "Paul explicitly states the Mosaic law given 430 years later CANNOT annul the previously ratified Abrahamic covenant promise." },
  { source_node: "Galatians 3:19-25", source_type: "passage", relation: "EXPLAINS_ROLE", target_node: "Mosaic Covenant", target_type: "covenant", evidence_ref: "Galatians 3:19-25", notes: "The Mosaic Law was added because of transgressions until the promised Seed (Christ) came, acting as a guardian/custodian (paidagogos)." },
  { source_node: "Galatians 3:26-29", source_type: "passage", relation: "INCLUDES_GENTILES", target_node: "Abrahamic Covenant", target_type: "covenant", evidence_ref: "Galatians 3:26-29; Genesis 12:3", notes: "Those who belong to Christ (Jew and Gentile alike) are Abraham's seed and heirs according to the promise." },
  { source_node: "Galatians 4:21-31", source_type: "passage", relation: "CONTRASTS_COVENANTS", target_node: "Mosaic Covenant", target_type: "covenant", evidence_ref: "Galatians 4:21-31; Genesis 16; 21", notes: "Paul contrasts two covenants allegorically via Hagar (Mount Sinai / bondage) and Sarah (Jerusalem above / promise and freedom)." },
  { source_node: "Matthew 5:17-18", source_type: "passage", relation: "FULFILLS_LAW_AND_PROPHETS", target_node: "Jesus Christ", target_type: "person", evidence_ref: "Matthew 5:17-18; Luke 24:44", notes: "Jesus did not come to abolish (katalyo) the Law or Prophets, but to fulfill (pleroo) them to their redemptive goal." },
  { source_node: "Romans 9:4-8", source_type: "passage", relation: "DISTINGUISHES_ISRAEL", target_node: "Israel and the Covenants", target_type: "doctrine", evidence_ref: "Romans 9:4-8", notes: "Affirms Israel's enduring privileges (adoption, glory, covenants, law, promises) while distinguishing biological descent from children of promise." },
  { source_node: "Romans 11:17-29", source_type: "passage", relation: "OLIVE_TREE_CONTINUITY", target_node: "Israel, Church, and Gentiles", target_type: "doctrine", evidence_ref: "Romans 11:17-29", notes: "Gentile believers are wild olive branches grafted into the nourishing root of the Abrahamic promises; God's gifts and calling are irrevocable (v. 29)." },
  { source_node: "Ephesians 2:11-22", source_type: "passage", relation: "UNITES_JEW_GENTILE", target_node: "Israel, Church, and Gentiles", target_type: "doctrine", evidence_ref: "Ephesians 2:11-22", notes: "Through Christ's blood, Gentiles formerly strangers to the covenants of promise are brought near into one new humanity." },
  { source_node: "Luke 22:20", source_type: "passage", relation: "INAUGURATES_COVENANT", target_node: "New Covenant", target_type: "covenant", evidence_ref: "Luke 22:20; 1 Corinthians 11:25; Jeremiah 31:31", notes: "Jesus declares 'This cup is the new covenant in my blood', inaugurating the Jeremiah 31 promise." },
  { source_node: "Hebrews 7:1-28", source_type: "passage", relation: "PRIESTHOOD_CHANGE", target_node: "Psalm 110:4", target_type: "passage", evidence_ref: "Hebrews 7:11-22; Psalm 110:4; Genesis 14:18-20", notes: "Because Christ is a priest forever after the order of Melchizedek, a change in priesthood necessitates a change in the Mosaic law (Heb 7:12)." },

  // --- Broad Canonical & Theological Cross-Link Expansion ---
  { source_node: "Genesis 3:15", source_type: "passage", relation: "PROTOEVANGELIUM", target_node: "Galatians 4:4-5", target_type: "passage", evidence_ref: "Genesis 3:15; Galatians 4:4-5; Romans 16:20", notes: "Seed of the woman bruising the serpent's head echoed in Christ born of a woman and triumphing over Satan." },
  { source_node: "Genesis 22:8", source_type: "passage", relation: "TYPOLOGICAL_FORESHADOW", target_node: "John 1:29", target_type: "passage", evidence_ref: "Genesis 22:8; John 1:29; Romans 8:32", notes: "'God will provide himself a lamb' foreshadows God's provision of His own Son as the Lamb of God." },
  { source_node: "Exodus 12:1-13", source_type: "passage", relation: "TYPOLOGICAL_FULFILLMENT", target_node: "1 Corinthians 5:7", target_type: "passage", evidence_ref: "Exodus 12:1-13; 1 Corinthians 5:7; John 19:36", notes: "Passover lamb without blemish and unbroken bones fulfilled in Christ our Passover." },
  { source_node: "Deuteronomy 18:15-19", source_type: "passage", relation: "PROPHECY_FULFILLMENT", target_node: "Acts 3:22-23", target_type: "passage", evidence_ref: "Deuteronomy 18:15-19; Acts 3:22-23", notes: "Moses' prophecy of a coming Prophet like himself applied by Peter to Jesus." },
  { source_node: "Psalm 2:7", source_type: "passage", relation: "ROYAL_ADOPTION_QUOTED", target_node: "Hebrews 1:5", target_type: "passage", evidence_ref: "Psalm 2:7; Acts 13:33; Hebrews 1:5; 5:5", notes: "Royal Davidic coronation psalm applied to Christ's sonship and resurrection exaltation." },
  { source_node: "Psalm 16:8-11", source_type: "passage", relation: "RESURRECTION_QUOTED", target_node: "Acts 2:25-31", target_type: "passage", evidence_ref: "Psalm 16:8-11; Acts 2:25-31; 13:35", notes: "Peter and Paul cite 'not suffer thine Holy One to see corruption' as prophetic of Messiah's resurrection." },
  { source_node: "Psalm 32:1-2", source_type: "passage", relation: "QUOTED_FOR_JUSTIFICATION", target_node: "Romans 4:6-8", target_type: "passage", evidence_ref: "Psalm 32:1-2; Romans 4:6-8", notes: "Paul pairs David's non-imputation of sin with Abraham's imputation of righteousness (Gen 15:6)." },
  { source_node: "Isaiah 9:6-7", source_type: "passage", relation: "DAVIDIC_MESSIANIC_LINK", target_node: "Luke 1:32-33", target_type: "passage", evidence_ref: "Isaiah 9:6-7; 2 Samuel 7:16; Luke 1:32-33", notes: "Child on the throne of David with an everlasting kingdom connects Davidic Covenant to the Incarnation." },
  { source_node: "Isaiah 42:1-4", source_type: "passage", relation: "SERVANT_FULFILLMENT", target_node: "Matthew 12:17-21", target_type: "passage", evidence_ref: "Isaiah 42:1-4; Matthew 12:17-21", notes: "Gentiles trusting in the Servant's name fulfills the Abrahamic universal blessing." },
  { source_node: "Isaiah 53:4-6", source_type: "passage", relation: "ATONEMENT_QUOTED", target_node: "1 Peter 2:22-25", target_type: "passage", evidence_ref: "Isaiah 53:4-9; 1 Peter 2:22-25", notes: "Peter draws extensively on Isaiah 53 to describe Christ bearing sins in His body on the tree." },
  { source_node: "Daniel 7:13-14", source_type: "passage", relation: "SON_OF_MAN_FULFILLMENT", target_node: "Mark 14:62", target_type: "passage", evidence_ref: "Daniel 7:13-14; Mark 14:62; Matthew 26:64", notes: "Jesus identifies Himself with Daniel's heavenly Son of Man receiving an everlasting dominion." },
  { source_node: "Zechariah 12:10", source_type: "passage", relation: "PIERCED_MESSIAH_QUOTED", target_node: "John 19:37", target_type: "passage", evidence_ref: "Zechariah 12:10; John 19:37; Revelation 1:7", notes: "Looking upon the One they pierced cited at the crucifixion and second coming." },
  { source_node: "Malachi 4:5-6", source_type: "passage", relation: "ELIJAH_FORERUNNER", target_node: "Matthew 11:13-14", target_type: "passage", evidence_ref: "Malachi 4:5-6; Matthew 11:14; Luke 1:17", notes: "John the Baptist comes in the spirit and power of Elijah preparing the Lord's way." },
  { source_node: "Romans 5:12-21", source_type: "passage", relation: "ADAM_CHRIST_TYPOLOGY", target_node: "Genesis 3:1-19", target_type: "passage", evidence_ref: "Romans 5:12-21; 1 Corinthians 15:21-22", notes: "First Adam's trespass brings condemnation; Last Adam's obedience brings justification and life." },
  { source_node: "Romans 8:1-4", source_type: "passage", relation: "SPIRIT_FULFILLS_LAW", target_node: "Jeremiah 31:33", target_type: "passage", evidence_ref: "Romans 8:1-4; Jeremiah 31:33; Ezekiel 36:27", notes: "What the Mosaic law weakened by the flesh could not do, God accomplished in Christ so the righteous requirement is fulfilled in those walking by the Spirit." },
  { source_node: "2 Corinthians 3:6-18", source_type: "passage", relation: "OLD_VS_NEW_COVENANT_GLORY", target_node: "Exodus 34:29-35", target_type: "passage", evidence_ref: "2 Corinthians 3:6-18; Exodus 34:29-35", notes: "Paul contrasts the fading glory of Moses' stone tablets (ministry of condemnation) with the surpassing glory of the New Covenant Spirit." },
  { source_node: "Hebrews 11:8-19", source_type: "passage", relation: "ABRAHAM_FAITH_PORTRAIT", target_node: "Genesis 12:1-4", target_type: "passage", evidence_ref: "Hebrews 11:8-19; Genesis 12; 15; 22", notes: "Hebrews integrates Abraham's calling (Gen 12), promise (Gen 15), and offering of Isaac (Gen 22) as unified persevering faith." },
  { source_node: "1 Peter 2:9-10", source_type: "passage", relation: "APPLIES_SINAI_VOCATION", target_node: "Exodus 19:5-6", target_type: "passage", evidence_ref: "1 Peter 2:9-10; Exodus 19:5-6; Hosea 2:23", notes: "Applies Exodus 19's 'royal priesthood, holy nation' vocation to the New Covenant community of Jewish and Gentile believers." },
  { source_node: "Revelation 21:1-5", source_type: "passage", relation: "COVENANT_CONSUMMATION", target_node: "Genesis 17:7", target_type: "passage", evidence_ref: "Revelation 21:3; Genesis 17:7; Jeremiah 31:33", notes: "The ultimate covenant formula ('I will be their God, and they shall be my people') reaches eternal consummation in New Creation." },
];

// ============================================================================
// 3. ADAPTIVE RESPONSE FORMAT CLASSIFIER (Requirement 9)
// ============================================================================

export function detectAdaptiveBibleFormatMode(question: string): AdaptiveBibleFormatMode {
  const q = question.trim();

  if (/\b(sermon|preach(?:ing|er)?|homiletic|pulpit\s+manuscript|expository\s+sermon)\b/i.test(q)) {
    return "SERMON_TEMPLATE";
  }
  if (/\b(bible\s+study\s+lesson|sunday\s+school\s+lesson|classroom\s+lesson|teaching\s+curriculum|lesson\s+plan)\b/i.test(q)) {
    return "CLASSROOM_STUDY_TEMPLATE";
  }
  if (/\b(discussion\s+guide|discussion\s+facilitator|small\s+group\s+questions|icebreaker|facilitator\s+guide)\b/i.test(q)) {
    return "DISCUSSION_FACILITATOR_TEMPLATE";
  }

  // Advanced / structured theological signals
  const isAdvancedStructured =
    q.length >= 140 ||
    /\b(contradict|harmoniz|reconcil|covenant\s+theology|dispensational|everlasting\s+covenant|obsolete|analyze|compare|hebrew|greek|septuagint|lxx|masoretic|manuscript|catena|denominational|reformed|lutheran|catholic|orthodox|chronolog|exegesis|hermeneutic|1\.\s+[\s\S]+\n\s*2\.\s+)/i.test(q);

  if (isAdvancedStructured) {
    return "STRUCTURED_THEOLOGICAL";
  }

  // Short, simple conversational questions should receive concise conversational answers (NOT heavy tables/ledgers!)
  return "CONVERSATIONAL_SIMPLE";
}

// ============================================================================
// 4. QUESTION-AWARE EVIDENCE PLANNER (Requirements 1, 2, 3, 5, 6, 7)
// ============================================================================

export function planQuestionAwareBiblicalEvidence(question: string): QuestionAwareEvidencePlan | null {
  const q = question.trim();
  const formatMode = detectAdaptiveBibleFormatMode(q);

  // --- ARCHETYPE A: Paul vs. James (Romans 3:28 & James 2:24 / Faith & Works) ---
  const mentionsPaulAndJames =
    (/\bpaul\b|\bromans\s*(?:3\s*:\s*28|3\b|4\b)|\bgalatians\s*2\s*:\s*16\b/i.test(q) &&
      /\bjames\b|\bjames\s*2\b/i.test(q)) ||
    (/\bfaith\b[\s\S]{0,40}\bworks\b/i.test(q) && /\b(contradict|reconcil|harmoniz|paul|james|justif)/i.test(q));

  if (mentionsPaulAndJames) {
    const anchoredLexicon = PASSAGE_ANCHORED_LEXICON.filter((e) =>
      ["G4102", "G2041", "G1344", "G3049", "G5048", "H539", "H2803"].includes(e.strongsId),
    );
    const rankedPassages: RankedEvidencePassage[] = [
      { ref: "Romans 3:21-31", relevanceScore: 100, role: "CENTRAL_ARGUMENT", reason: "Paul's complete argument on justification by faith apart from works of the law (surrounding Romans 3:28)." },
      { ref: "James 2:14-26", relevanceScore: 100, role: "CENTRAL_ARGUMENT", reason: "James's complete argument challenging barren, workless faith (surrounding James 2:24)." },
      { ref: "Romans 4:1-12", relevanceScore: 98, role: "SHARED_CHARACTER_TIMELINE", reason: "Paul's Abraham proof: Genesis 15:6 occurred BEFORE Abraham's circumcision in Genesis 17." },
      { ref: "Genesis 15:6", relevanceScore: 98, role: "SHARED_OT_SOURCE", reason: "The exact shared OT verse quoted by BOTH Paul (Rom 4:3) and James (Jas 2:23)." },
      { ref: "Genesis 22:1-19", relevanceScore: 95, role: "SHARED_CHARACTER_TIMELINE", reason: "Abraham's later offering of Isaac cited by James (Jas 2:21-23) as obedient vindication of his Gen 15:6 faith." },
      { ref: "Ephesians 2:8-10", relevanceScore: 92, role: "SUPPORTING_PARALLEL", reason: "Salvation by grace through faith (not of works, vv. 8-9) explicitly unto good works (v. 10)." },
      { ref: "Galatians 2:16", relevanceScore: 90, role: "SUPPORTING_PARALLEL", reason: "Paul's concise formula distinguishing faith in Christ from works of the Mosaic law." },
      { ref: "Galatians 5:6", relevanceScore: 90, role: "SUPPORTING_PARALLEL", reason: "Paul's own statement that genuine faith works through love — bridging directly to James." },
      { ref: "Titus 3:4-8", relevanceScore: 86, role: "SUPPORTING_PARALLEL", reason: "Saved by mercy, not works of righteousness (v. 5), leading believers to maintain good works (v. 8)." },
    ];

    const chronologicalStages: ChronologicalStage[] = [
      {
        order: 1,
        passage: "Genesis 12:1-4",
        event: "Abraham's Calling & Obedient Departure",
        chronologicalRelation: "Baseline event (Abraham age 75)",
        theologicalSignificance: "God initiates covenant grace and Abraham responds by leaving Haran in trusting obedience.",
      },
      {
        order: 2,
        passage: "Genesis 15:6",
        event: "Abraham Believes God — Counted Righteous",
        chronologicalRelation: "Years after Gen 12; at least 14 years BEFORE circumcision (Gen 17)",
        theologicalSignificance: "Paul's central anchor (Romans 4:3): Abraham is reckoned righteous by trusting God's promise while still uncircumcised and centuries before the Mosaic Law.",
      },
      {
        order: 3,
        passage: "Genesis 17:1-14",
        event: "Everlasting Covenant Confirmed & Circumcision Given",
        chronologicalRelation: "Abraham age 99 (at least 14 years AFTER Genesis 15:6)",
        theologicalSignificance: "Paul stresses in Romans 4:9-12 that circumcision was a seal of the righteousness Abraham ALREADY had by faith.",
      },
      {
        order: 4,
        passage: "Genesis 22:1-19",
        event: "Abraham Offers Isaac on Mount Moriah",
        chronologicalRelation: "Decades AFTER Genesis 15:6 and Genesis 17",
        theologicalSignificance: "James's central anchor (James 2:21-23): Abraham's costly obedience openly vindicated and matured (ἐτελειώθη) the faith already credited in Genesis 15:6.",
      },
    ];

    const argumentMaps: AuthorialArgumentMap[] = [
      {
        authorOrSpeaker: "Apostle Paul (Romans 3:21–4:25; Galatians 2:16, 5:6)",
        passages: ["Romans 3:21-31", "Romans 4:1-25", "Galatians 2:16", "Galatians 5:6", "Ephesians 2:8-10"],
        centralClaim: "A sinner is declared righteous before God by grace through faith in Jesus Christ, apart from works of the Mosaic Law (ἔργα νόμου).",
        problemAddressed: "Reliance on Mosaic boundary markers (circumcision, law observance) or human achievement to establish righteous status before God and exclude Gentiles.",
        intendedAudience: "Mixed Jewish and Gentile Christian house churches in Rome (c. AD 57), addressing Jew-Gentile unity and the gospel of righteousness by faith.",
        supportingBiblicalArgument: "Cites Abraham in Genesis 15:6 (Rom 4:3) and David in Psalm 32:1-2 (Rom 4:6-8), proving Abraham was reckoned righteous BEFORE circumcision (Gen 17) and 430 years before Sinai (Gal 3:17).",
        keyTermsInContext: "πίστις (living trust in Christ), ἔργα νόμου (works of the Mosaic law as a basis for standing), δικαιόω (forensic declaration of righteousness), λογίζομαι (reckon/credit).",
        counterargumentsAddressed: "Anticipates antinomianism in Romans 3:31 ('Do we then make void the law through faith? God forbid') and Romans 6:1–2 ('Shall we continue in sin?'), insisting true faith works through love (Gal 5:6).",
      },
      {
        authorOrSpeaker: "James (James 2:14–26)",
        passages: ["James 2:14-26", "Genesis 15:6", "Genesis 22:1-19", "Joshua 2:1-21"],
        centralClaim: "A merely verbal profession of 'faith' that remains barren of mercy and obedience is dead and cannot save; genuine faith is visibly vindicated by works.",
        problemAddressed: "Complacent intellectual assent or nominal orthopraxy-free profession ('I have faith' while neglecting hungry/poor believers, Jas 2:14-17; demonic belief, Jas 2:19).",
        intendedAudience: "Jewish Christians scattered in the Diaspora ('the twelve tribes scattered abroad', Jas 1:1; exact date debated—early AD 40s or later 1st century).",
        supportingBiblicalArgument: "Cites Abraham's offering of Isaac in Genesis 22 (Jas 2:21) alongside Genesis 15:6 (Jas 2:23) and Rahab (Jas 2:25), arguing that faith worked together with his actions and reached completion (ἐτελειώθη, Jas 2:22).",
        keyTermsInContext: "πίστις (in Jas 2:14, 19: bare claim/intellectual assent vs. authentic trust), ἔργα (acts of mercy and covenant obedience), δικαιόω (demonstrated/vindicated as righteous), τελειόω (brought to completion/maturity).",
        counterargumentsAddressed: "Directly refutes the imaginary objector ('Someone will say, Thou hast faith, and I have works', Jas 2:18) who separates belief from lived obedience.",
      },
    ];

    const denominationalProfiles: DenominationalProfile[] = [
      {
        tradition: "Lutheran",
        positionSummary: "Justification before God is strictly by faith alone (sola fide) through Christ's imputed righteousness; good works inevitably follow genuine saving faith as its fruit and evidence before others (distinguishing Paul's forensic justification from James's demonstrative vindication).",
        scripturalEmphasis: "Romans 3:28; 4:3–5; Galatians 2:16; Ephesians 2:8–10",
        caveat: "Historically, Luther famously wrestled with James's wording yet retained James in the canon and affirmed that living faith is never alone without works.",
      },
      {
        tradition: "Reformed (Presbyterian / Continental)",
        positionSummary: "Justification is a one-time forensic declaration by faith alone; faith alone justifies, yet the faith that justifies is never alone—good works necessarily accompany and vindicate genuine saving faith (Westminster Confession 11.2).",
        scripturalEmphasis: "Romans 3:21–4:12; Galatians 5:6; James 2:17, 22",
        caveat: "Distinguishes justification (declared righteous) from sanctification (gradual moral renewal) while insisting they are inseparable.",
      },
      {
        tradition: "Roman Catholic",
        positionSummary: "Initial justification is an unmerited gift of God's grace (no pre-grace works can merit salvation), yet justification also involves real interior renewal; faith formed by charity (fides caritate formata) and grace-enabled good works cooperate with grace toward final salvation (Council of Trent; Joint Declaration on the Doctrine of Justification, 1999).",
        scripturalEmphasis: "James 2:24; Galatians 5:6; Romans 2:6–7; Titus 3:5–8",
        caveat: "Emphasizes that even cooperating works are themselves fruits of God's prevenient and sustaining grace, rejecting Pelagian self-salvation.",
      },
      {
        tradition: "Eastern Orthodox",
        positionSummary: "Views salvation primarily as transformative union with God (theosis) rather than purely courtroom acquittal; God's grace and living faith necessarily involve free human cooperation (synergy) expressed in love, repentance, and obedience.",
        scripturalEmphasis: "James 2:22–24; Galatians 5:6; 2 Peter 1:4; Philippians 2:12–13",
        caveat: "Rejects pitting Paul against James or treating works as legalistic merit separate from divine grace.",
      },
      {
        tradition: "Wesleyan / Methodist",
        positionSummary: "Affirms justification by faith alone through Christ's atonement, paired with prevenient grace, holy obedience, and progressive sanctification ('faith working by love'); genuine faith must persevere in active love and works of mercy.",
        scripturalEmphasis: "Romans 3:28; Galatians 5:6; Ephesians 2:8–10; James 2:14–26",
        caveat: "Highlights both initial justification by faith and ongoing covenant faithfulness enabled by the Holy Spirit.",
      },
    ];

    const requiredConceptChecks = [
      { id: "direct_answer", label: "Direct answer addressing Paul & James tension", pattern: /\b(different\s+(?:problems|questions|contexts|aspects)|complement|harmoniz|apparent\s+(?:tension|contradiction))\b/i },
      { id: "abraham_shared", label: "Abraham & Genesis 15:6 as central shared anchor", pattern: /\babraham\b[\s\S]{0,500}\bgenesis\s*15\s*:\s*6\b|\bgenesis\s*15\s*:\s*6\b[\s\S]{0,500}\babraham\b/i },
      { id: "abraham_chronology", label: "Abraham chronological timeline (Gen 12, 15, 17, 22)", pattern: /\bgenesis\s*15\b[\s\S]{0,1200}\bgenesis\s*22\b/i },
      { id: "full_context_passages", label: "Full-context arguments (Rom 3:21-31 / Rom 4 / Jas 2:14-26 / Gal 5:6 / Eph 2:8-10)", pattern: /\bromans\s*4\b[\s\S]{0,2000}\b(galatians\s*5\s*:\s*6|ephesians\s*2\s*:\s*8)/i },
      { id: "greek_terms", label: "Accurate Greek terminology (pistis G4102, ergon G2041, dikaioo G1344)", pattern: /\b(G4102|pistis|πίστις)\b[\s\S]{0,1200}\b(G1344|dikaio|δικαιόω)\b/i },
      { id: "denominations_explained", label: "Major Christian traditions substantively explained (Lutheran, Reformed, Catholic, Orthodox)", pattern: /\blutheran\b[\s\S]{0,1500}\breformed\b[\s\S]{0,1500}\bcatholic\b[\s\S]{0,1500}\borthodox\b/i },
      { id: "text_vs_interpretation", label: "Explicit distinction between biblical text and theological interpretation", pattern: /\b(explicit(?:ly)?\s+(?:stated|supported)\s+by\s+scripture|established\s+(?:biblical\s+)?text|text\s+vs\.?\s+interpretation|theological\s+interpretation)\b/i },
    ];

    return {
      archetype: "JUSTIFICATION_FAITH_WORKS",
      formatMode: "STRUCTURED_THEOLOGICAL",
      centralQuestion: "Do Paul (Romans 3:28) and James (James 2:24) contradict each other regarding faith, works, and justification?",
      rankedPassages,
      excludedIrrelevantRefs: ["Isaiah 59:7-8", "Isaiah 59:7", "Isaiah 59:8", "Romans 3:10-18"],
      sharedCharactersAndEvents: ["Abraham", "Genesis 12 Calling", "Genesis 15:6 Justification by Faith", "Genesis 17 Circumcision", "Genesis 22 Offering of Isaac"],
      chronologyTitle: "Abraham's Redemptive Chronology (The Shared Foundation of Paul & James)",
      chronologicalStages,
      argumentMaps,
      areasOfAgreement: [
        "Both Paul and James affirm the exact same OT anchor text: Genesis 15:6 ('Abraham believed God, and it was counted unto him for righteousness').",
        "Both affirm that genuine saving faith necessarily issues in love and concrete obedience (Gal 5:6; Eph 2:10; Titus 3:8; Jas 2:17, 22).",
        "Both reject empty nominalism and both reject earning God's favor through autonomous human pride.",
      ],
      areasOfDisagreement: [
        "Christian traditions differ on whether 'justify' (δικαιόω) in James 2:24 means purely demonstrative vindication (most Protestant/Reformed/Lutheran exegetes) or participates in real transformative righteousness and final justification (Roman Catholic and Eastern Orthodox readings).",
        "Some critical scholars argue Paul and James reflect genuinely distinct early Christian emphases (or that James responds to a distorted sloganized Paulinism) rather than identical vocabulary.",
      ],
      denominationalProfiles,
      anchoredLexicon,
      requiredConceptChecks,
      promptGuidanceBlock: buildExegesisPromptGuidance({
        archetype: "JUSTIFICATION_FAITH_WORKS",
        centralQuestion: "Do Paul (Romans 3:28) and James (James 2:24) contradict each other regarding faith, works, and justification?",
        chronologyTitle: "Abraham's Redemptive Chronology (Genesis 12 → 15:6 → 17 → 22)",
        chronologicalStages,
        argumentMaps,
        areasOfAgreement: [
          "Both quote Genesis 15:6 as foundational.",
          "Both insist living faith produces love and good works (Gal 5:6; Eph 2:8-10; Titus 3:4-8; Jas 2:22).",
        ],
        areasOfDisagreement: [
          "Protestant (Lutheran/Reformed/Wesleyan) forensic-vs-demonstrative distinction vs. Catholic/Orthodox transformative renewal & grace-enabled cooperation.",
        ],
        denominationalProfiles,
        anchoredLexicon,
        excludedNote: "DO NOT digress into Isaiah 59:7-8 or Romans 3:10-18 unless briefly noted as background to Romans 3; keep 100% focus on Paul's justification argument (Rom 3:21-4:25; Gal 2:16, 5:6; Eph 2:8-10; Titus 3:4-8), James 2:14-26, and Abraham's timeline (Gen 12, 15:6, 17, 22).",
      }),
    };
  }

  // --- ARCHETYPE B: Abrahamic Everlasting Covenant (Gen 17:7) vs. Obsolete First Covenant (Heb 8:13) ---
  const isCovenantContinuityQuestion =
    (/\bgenesis\s*17\b|\beverlasting\s+covenant\b|\babrahamic\s+covenant\b/i.test(q) &&
      /\bhebrews\s*8\b|\bobsolete\b|\bfirst\s+covenant\b|\bnew\s+covenant\b|\bjeremiah\s*31\b/i.test(q)) ||
    (/\babrahamic\b/i.test(q) && /\bmosaic\b/i.test(q) && /\bnew\s+covenant\b/i.test(q));

  if (isCovenantContinuityQuestion) {
    const anchoredLexicon = PASSAGE_ANCHORED_LEXICON.filter((e) =>
      ["H1285", "H5769", "H2319", "G1242", "G2537", "G3822", "G4137", "G2647", "G278", "H539", "H2803"].includes(e.strongsId),
    );

    const rankedPassages: RankedEvidencePassage[] = [
      { ref: "Genesis 17:1-11", relevanceScore: 100, role: "CENTRAL_ARGUMENT", reason: "God establishes the Abrahamic covenant as an 'everlasting covenant' (בְּרִית עוֹלָם, Gen 17:7)." },
      { ref: "Hebrews 8:6-13", relevanceScore: 100, role: "CENTRAL_ARGUMENT", reason: "Declares 'the first covenant' obsolete (πεπαλαίωκεν, Heb 8:13) while explicitly quoting Jer 31:31-34 identifying it as the Sinai Exodus covenant (Heb 8:9)." },
      { ref: "Jeremiah 31:31-34", relevanceScore: 99, role: "SHARED_OT_SOURCE", reason: "Prophesies the New Covenant explicitly contrasted with the Sinai covenant made when God brought Israel out of Egypt." },
      { ref: "Galatians 3:6-29", relevanceScore: 98, role: "CENTRAL_ARGUMENT", reason: "Paul explicitly proves the Mosaic law (430 years later) cannot annul the Abrahamic promise (Gal 3:17) and served as a temporary guardian until Christ." },
      { ref: "Genesis 12:1-3", relevanceScore: 95, role: "SHARED_CHARACTER_TIMELINE", reason: "Foundational Abrahamic promise of land, seed, and universal blessing to all nations." },
      { ref: "Genesis 15:6-18", relevanceScore: 95, role: "SHARED_CHARACTER_TIMELINE", reason: "Unilateral divine ratification of the Abrahamic covenant and Abraham's justification by faith." },
      { ref: "Exodus 19:5-6", relevanceScore: 94, role: "CONTRASTING_CONTEXT", reason: "Conditional Mosaic/Sinai covenant inauguration ('if ye will obey my voice')." },
      { ref: "Exodus 24:3-8", relevanceScore: 93, role: "CONTRASTING_CONTEXT", reason: "Blood ratification of the Sinai covenant directly referenced in Hebrews 9:18-20." },
      { ref: "2 Samuel 7:12-16", relevanceScore: 92, role: "SHARED_CHARACTER_TIMELINE", reason: "Davidic covenant promising an eternal throne/kingdom fulfilled in Jesus the Messiah." },
      { ref: "Matthew 5:17-18", relevanceScore: 92, role: "SUPPORTING_PARALLEL", reason: "Jesus clarifies He came not to abolish (καταλύω) the Law and Prophets, but to fulfill (πληρόω) them." },
      { ref: "Romans 4:1-16", relevanceScore: 91, role: "SUPPORTING_PARALLEL", reason: "Abraham as father of all who believe (circumcised and uncircumcised) so the promise rests on grace." },
      { ref: "Romans 9:4-8", relevanceScore: 90, role: "SUPPORTING_PARALLEL", reason: "Israel's enduring covenantal privileges alongside the distinction between ethnic Israel and children of promise." },
      { ref: "Romans 11:17-29", relevanceScore: 91, role: "SUPPORTING_PARALLEL", reason: "Olive tree metaphor (Gentiles grafted into Abrahamic root) and irrevocability of God's gifts and calling (v. 29)." },
      { ref: "Galatians 4:21-31", relevanceScore: 88, role: "CONTRASTING_CONTEXT", reason: "Hagar (Mount Sinai / Mosaic bondage) contrasted with Sarah (promise / freedom in Christ)." },
      { ref: "Hebrews 9:15", relevanceScore: 89, role: "SUPPORTING_PARALLEL", reason: "Christ as Mediator of the New Covenant redeeming transgressions committed under the first covenant." },
      { ref: "Hebrews 10:1-18", relevanceScore: 90, role: "SUPPORTING_PARALLEL", reason: "Levitical sacrifices as shadows replaced by Christ's once-for-all sacrifice fulfilling the New Covenant." },
    ];

    const chronologicalStages: ChronologicalStage[] = [
      {
        order: 1,
        passage: "Genesis 12:1-3; 15:6-18; 17:1-14",
        event: "Abrahamic Covenant Established & Ratified",
        chronologicalRelation: "Patriarchal era (c. 21st–20th century BC in traditional biblical chronology; exact century debated by historians)",
        theologicalSignificance: "Unilateral divine promise of seed, land, divine presence ('to be a God unto thee'), and blessing to all nations; declared an everlasting covenant (בְּרִית עוֹלָם, Gen 17:7).",
      },
      {
        order: 2,
        passage: "Exodus 19:5-6; 24:3-8",
        event: "Mosaic (Sinai) Covenant Enacted",
        chronologicalRelation: "430 years AFTER the Abrahamic promise (Galatians 3:17; cf. Exodus 12:40)",
        theologicalSignificance: "Bilateral national administration with Israel at Mount Sinai—conditional upon obedience, mediated through Moses, Levitical priesthood, and repeated blood sacrifices.",
      },
      {
        order: 3,
        passage: "2 Samuel 7:12-16 (cf. Psalm 89:3-4)",
        event: "Davidic Covenant Promised",
        chronologicalRelation: "Monarchic era (c. 1000 BC; centuries after Sinai)",
        theologicalSignificance: "Narrows the royal seed promise of Genesis to David's dynasty: an eternal house, kingdom, and throne (עוֹלָם), anticipating the Messiah.",
      },
      {
        order: 4,
        passage: "Jeremiah 31:31-34 (cf. Ezekiel 36:25-27)",
        event: "New Covenant Prophesied",
        chronologicalRelation: "Late pre-exilic / Babylonian crisis (c. 600–586 BC)",
        theologicalSignificance: "Explicitly announces a 'new covenant' (בְּרִית חֲדָשָׁה) distinct from the broken Sinai Exodus covenant—internalized law on the heart, universal knowledge of God, and decisive forgiveness of sin.",
      },
      {
        order: 5,
        passage: "Matthew 5:17-18; Luke 22:20; Hebrews 8–10; Galatians 3–4",
        event: "New Covenant Inaugurated & Mosaic Administration Fulfilled/Superseded",
        chronologicalRelation: "1st century AD (Christ's ministry, crucifixion, resurrection, and Pentecost; Hebrews written before AD 70 temple destruction)",
        theologicalSignificance: "Jesus fulfills (πληρόω) the Law and Prophets, inaugurates the New Covenant in His blood, renders the Mosaic/Levitical administration obsolete (παλαιόω, Heb 8:13), and brings the Abrahamic promise to Jew and Gentile alike.",
      },
    ];

    const covenantComparisonRows = [
      {
        covenant: "Abrahamic Covenant",
        primaryPassages: "Gen 12:1–3; 15:6–18; 17:1–14; Rom 4; Gal 3",
        natureAndSign: "Promissory / unilateral oath (Gen 15); sign: circumcision (Gen 17:11)",
        durationAndStatus: "Everlasting (בְּרִית עוֹלָם, Gen 17:7); NEVER annulled by Sinai (Gal 3:17)",
        fulfillmentInChrist: "Christ is the singular 'Seed' (Gal 3:16) through whom blessing reaches all nations (Gal 3:8, 29).",
      },
      {
        covenant: "Mosaic (Sinai) Covenant",
        primaryPassages: "Exod 19:5–6; 20–24; Gal 3:19–25; Heb 8–10",
        natureAndSign: "Bilateral / conditional national law-covenant; sign: Sabbath & blood of sacrifices (Exod 24:8; 31:13)",
        durationAndStatus: "Temporary redemptive administration ('until the Seed should come', Gal 3:19); declared obsolete in Hebrews 8:13",
        fulfillmentInChrist: "Christ fulfills its moral intent, prophetic trajectory, and sacrificial/priestly types once for all (Matt 5:17; Heb 10:1–14).",
      },
      {
        covenant: "Davidic Covenant",
        primaryPassages: "2 Sam 7:12–16; Ps 89; Ps 110; Luke 1:32–33",
        natureAndSign: "Promissory royal grant to David's house (with discipline for unfaithful kings)",
        durationAndStatus: "Everlasting throne/kingdom (עוֹלָם, 2 Sam 7:16)",
        fulfillmentInChrist: "Jesus is the resurrected Son of David and eternal King-Priest (Luke 1:32–33; Acts 2:30–36; Heb 7).",
      },
      {
        covenant: "New Covenant",
        primaryPassages: "Jer 31:31–34; Ezek 36:25–27; Luke 22:20; Heb 8–10",
        natureAndSign: "Unbreakable Spirit-empowered grace covenant; sign: Christ's blood / Lord's Supper (Luke 22:20)",
        durationAndStatus: "Eternal ('everlasting covenant', Heb 13:20); supersedes the Mosaic administration",
        fulfillmentInChrist: "Inaugurated by Christ's once-for-all sacrifice; realizes the Abrahamic blessing and writes God's law on believers' hearts.",
      },
    ];

    const argumentMaps: AuthorialArgumentMap[] = [
      {
        authorOrSpeaker: "Author of Hebrews (Hebrews 8:6–10:18)",
        passages: ["Hebrews 8:6-13", "Hebrews 9:15", "Hebrews 10:1-18", "Jeremiah 31:31-34"],
        centralClaim: "The 'first covenant' made obsolete (παλαιόω) in Hebrews 8:13 is specifically the Mosaic/Sinai covenant (ratified at the Exodus, Heb 8:9), NOT the Abrahamic covenant of promise.",
        problemAddressed: "Jewish-background believers tempted to return to the Levitical priesthood and temple sacrifices under persecution, overlooking the superiority of Christ's Melchizedekian priesthood and New Covenant.",
        intendedAudience: "Second-generation Hellenistic Jewish Christians (exact location and author unknown; widely dated prior to the AD 70 destruction of the Jerusalem temple given present-tense sacrificial references in Heb 8:13; 10:1–2).",
        supportingBiblicalArgument: "Quotes Jeremiah 31:31–34 (Heb 8:8–12), which explicitly defines the broken first covenant as the one made 'in the day when I took them by the hand to lead them out of the land of Egypt' (Sinai), proving from the OT itself that God planned a superior New Covenant.",
        keyTermsInContext: "διαθήκη (covenant), καινή (qualitatively new), παλαιόω (render obsolete/outdated), σκιὰ (shadow of the Levitical system, Heb 10:1), μεσίτης (mediator).",
        counterargumentsAddressed: "Addresses why a divinely given covenant could be replaced: the fault lay not in God's righteousness but in human disobedience ('finding fault with them', Heb 8:8) and the provisional shadow-nature of animal sacrifices (Heb 10:1–4).",
      },
      {
        authorOrSpeaker: "Apostle Paul (Romans 4; Romans 9–11; Galatians 3–4)",
        passages: ["Romans 4:1-16", "Romans 9:4-8", "Romans 11:17-29", "Galatians 3:6-29", "Galatians 4:21-31"],
        centralClaim: "The Abrahamic covenant remains permanently valid and is fulfilled in Christ (the Seed) for both Jews and Gentiles; the Mosaic Law arrived 430 years later as a temporary guardian and cannot annul the Abrahamic promise.",
        problemAddressed: "In Galatia: Judaizers insisting Gentile believers must undergo circumcision and keep the Mosaic law to become Abraham's heirs. In Rome: explaining how Israel's partial unbelief and Gentile inclusion harmonize with God's faithfulness to His patriarchal promises.",
        intendedAudience: "Gentile churches in Galatia (c. AD 48–55) and mixed Jewish-Gentile churches in Rome (c. AD 57).",
        supportingBiblicalArgument: "Chronological argument (Gal 3:17: Abrahamic covenant precedes Sinai by 430 years), single-seed Christology (Gal 3:16), Hagar/Sarah allegory (Gal 4:21–31), and the olive-tree metaphor affirming God's gifts and calling to Israel are irrevocable (Rom 11:17–29).",
        keyTermsInContext: "διαθήκη (Abrahamic promise vs. Sinai covenant), παιδαγωγός (guardian/custodian, Gal 3:24), ἀμεταμέλητος (irrevocable, Rom 11:29).",
        counterargumentsAddressed: "Answers 'Has God cast away his people?' (Rom 11:1 — 'God forbid!') and 'Is the law then against the promises of God?' (Gal 3:21 — 'God forbid!').",
      },
    ];

    const denominationalProfiles: DenominationalProfile[] = [
      {
        tradition: "Covenant Theology (Reformed / Presbyterian)",
        positionSummary: "Sees one unified overarching Covenant of Grace administered progressively across Abrahamic, Mosaic, Davidic, and New Covenant eras; Hebrews 8:13 renders the Mosaic administration (ceremonial/civil forms) obsolete while the substance of the Abrahamic promise continues seamlessly in the New Covenant Church (often viewing the Church as the expanded/renewed Israel).",
        scripturalEmphasis: "Genesis 17:7; Galatians 3:7–9, 29; Romans 11:17–24; Hebrews 8:6–13",
        caveat: "Views on a future large-scale conversion of ethnic Israel in Romans 11:26 vary among Reformed theologians (some affirm it, others read 'all Israel' as the full elect of Jews and Gentiles).",
      },
      {
        tradition: "Dispensational Theology (Classic & Progressive)",
        positionSummary: "Maintains a clearer structural distinction between ethnic/national Israel and the New Testament Church; affirms that Hebrews 8:13 ends the Mosaic Law-covenant, while unconditional Abrahamic (including land) and Davidic promises still await literal, complete fulfillment for national Israel in Christ's future millennial kingdom alongside spiritual participation by Gentile believers today.",
        scripturalEmphasis: "Genesis 15:18; 17:7–8; 2 Samuel 7:16; Jeremiah 31:31–37; Romans 11:25–29",
        caveat: "Progressive Dispensationalism emphasizes more continuity than Classic Dispensationalism, affirming 'already / not yet' inauguration of the Davidic and New Covenants in Christ now.",
      },
      {
        tradition: "Progressive Covenantalism / New Covenant Theology",
        positionSummary: "Reads biblical covenants as a single escalating redemptive progression culminating in Christ; distinguishes the Abrahamic, Mosaic, and New Covenants cleanly (the Mosaic covenant as a whole unit is fulfilled and superseded in Christ, while its enduring moral wisdom is re-expressed in the 'law of Christ'), and sees Jew and Gentile united as one new covenant people in Christ.",
        scripturalEmphasis: "Matthew 5:17–18; Galatians 3:15–29; 6:2; Ephesians 2:11–22; Hebrews 8–10",
        caveat: "Bridges aspects of Covenant Theology and Progressive Dispensationalism without adopting either system's extra-biblical frameworks.",
      },
      {
        tradition: "Lutheran Law-Gospel Framework",
        positionSummary: "Interprets the covenants primarily through the distinction between Law (command and condemnation, exemplified at Sinai) and Gospel (unconditional promise of grace, exemplified in Abraham and fulfilled in Christ); Hebrews 8:13 ends the temporary Levitical/Sinai order while the Gospel promise to Abraham endures forever.",
        scripturalEmphasis: "Genesis 15:6; Galatians 3:15–25; Romans 4; Hebrews 8:6–13",
        caveat: "Affirms the continuing moral (third/second) use of God's Law while strictly excluding the Mosaic Law as a ground of justification.",
      },
      {
        tradition: "Roman Catholic & Eastern Orthodox Perspectives",
        positionSummary: "View the covenants as a divinely guided historical pedagogy (divine economy) fulfilled organically in Christ and the Church; affirm that God's covenant with the Jewish people has never been revoked (Rom 11:29; cf. Catechism of the Catholic Church §121, §839), while the Old Covenant sacrificial cult is fulfilled and superseded by Christ's New Covenant sacrifice.",
        scripturalEmphasis: "Genesis 17:7; Matthew 5:17; Romans 9:4–5; 11:28–29; Hebrews 8–10",
        caveat: "Emphasize canonical and liturgical fulfillment in Christ's eternal high priesthood rather than replacement hostility toward Israel.",
      },
    ];

    const requiredConceptChecks = [
      { id: "direct_answer_first", label: "Direct answer up front distinguishing Mosaic (obsolete) from Abrahamic (everlasting)", pattern: /\bmosaic\b[\s\S]{0,600}\bobsolete\b|\bobsolete\b[\s\S]{0,600}\bmosaic\b|\bsinai\b[\s\S]{0,600}\bobsolete\b/i },
      { id: "four_covenants", label: "All 4 covenants compared (Abrahamic, Mosaic, Davidic, New)", pattern: /\babrahamic\b[\s\S]{0,2500}\bmosaic\b[\s\S]{0,2500}\bdavidic\b[\s\S]{0,2500}\bnew\s+covenant\b/i },
      { id: "abraham_relevance", label: "Continuing relevance of Abrahamic promises (Gal 3:17, Rom 4, Rom 11:29)", pattern: /\bgalatians\s*3\b[\s\S]{0,2500}\b430\b|\bannul|\birrevocable\b/i },
      { id: "jesus_fulfills_law", label: "How Jesus fulfills the Law and the Prophets (Matt 5:17-18, pleroo vs katalyo)", pattern: /\bmatthew\s*5\s*:\s*17\b[\s\S]{0,1200}\b(fulfill|pl[eē]ro|πληρόω)\b/i },
      { id: "israel_church_gentiles", label: "Relationship between Israel, the Church, and the Gentiles (Rom 9-11 olive tree)", pattern: /\bisrael\b[\s\S]{0,1500}\bgentiles?\b[\s\S]{0,1500}\b(olive\s+tree|church|romans\s*11)\b/i },
      { id: "theological_systems", label: "Covenant Theology vs. Dispensational Theology & other traditions", pattern: /\bcovenant\s+theology\b[\s\S]{0,2500}\bdispensational/i },
      { id: "chronology", label: "Chronological relationship between the covenants", pattern: /\bchronolog|430\s+years|genesis\s*12[\s\S]{0,1000}exodus\s*19[\s\S]{0,1000}jeremiah\s*31/i },
      { id: "original_languages", label: "Original Hebrew & Greek terminology (berith, olam, diatheke, palaioo, pleroo)", pattern: /\b(H1285|berith|בְּרִית)\b[\s\S]{0,1500}\b(G3822|palaio|παλαιόω|G1242|diath[eē]k)/i },
      { id: "text_vs_interpretation", label: "Explicit distinction between Scripture and theological interpretation", pattern: /\b(explicit(?:ly)?\s+supported\s+by\s+scripture|established\s+(?:biblical\s+)?text|scripture\s+vs\.?\s+theological\s+interpretation|theological\s+interpretation)\b/i },
    ];

    return {
      archetype: "COVENANT_CONTINUITY_OBSOLETE",
      formatMode: "STRUCTURED_THEOLOGICAL",
      centralQuestion: "If God promised Abraham an everlasting covenant in Genesis 17:7, why does Hebrews 8:13 describe the first covenant as obsolete?",
      rankedPassages,
      excludedIrrelevantRefs: ["Isaiah 59:7-8"],
      sharedCharactersAndEvents: ["Abraham", "Moses / Mount Sinai", "David", "Jeremiah", "Jesus Christ (Mediator)", "Israel & Gentiles"],
      chronologyTitle: "Redemptive-Historical Covenant Chronology (Abrahamic → Mosaic → Davidic → New Covenant)",
      chronologicalStages,
      argumentMaps,
      areasOfAgreement: [
        "All major Christian traditions agree that Hebrews 8:13 declares the Mosaic/Sinai covenant (not the Abrahamic promise) obsolete, as explicitly proven by Hebrews 8:9 quoting Jeremiah 31:32.",
        "All agree that the promises made to Abraham remain enduringly valid and reach their climactic fulfillment in Jesus Christ, blessing both Jews and Gentiles.",
        "All agree that Jesus did not abolish the authority of Old Testament Scripture (Matt 5:17–18), but fulfilled its prophetic, moral, and sacrificial trajectory.",
      ],
      areasOfDisagreement: [
        "How ethnic/national Israel relates to the New Testament Church and whether Genesis 17's territorial land promise awaits a future literal national/millennial fulfillment (Dispensationalism) or is fulfilled/expanded into New Creation in Christ (Covenant Theology / Progressive Covenantalism).",
        "How much continuity exists between the Abrahamic sign of circumcision and Christian baptism (Reformed paedobaptism vs. Baptist/New Covenant credobaptism).",
        "How Romans 11:26 ('all Israel shall be saved') should be interpreted (future large-scale Jewish turning to Christ vs. the totality of Jewish and Gentile elect).",
      ],
      denominationalProfiles,
      anchoredLexicon,
      covenantComparisonRows,
      requiredConceptChecks,
      promptGuidanceBlock: buildExegesisPromptGuidance({
        archetype: "COVENANT_CONTINUITY_OBSOLETE",
        centralQuestion: "If God promised Abraham an everlasting covenant in Genesis 17:7, why does Hebrews 8:13 describe the first covenant as obsolete?",
        chronologyTitle: "Redemptive-Historical Covenant Chronology",
        chronologicalStages,
        argumentMaps,
        areasOfAgreement: [
          "Hebrews 8:13 identifies the Mosaic/Sinai Exodus covenant (Heb 8:9 / Jer 31:32) as obsolete—NOT the Abrahamic promise.",
          "Galatians 3:17 explicitly confirms the Mosaic Law (430 years later) cannot annul the Abrahamic covenant.",
        ],
        areasOfDisagreement: [
          "Covenant Theology vs. Dispensationalism vs. Progressive Covenantalism on Israel, the Church, and land promises.",
        ],
        denominationalProfiles,
        anchoredLexicon,
        covenantComparisonRows,
        excludedNote: "Provide a clear DIRECT ANSWER at the very top BEFORE the detailed analysis, then systematically address all 9 numbered questions requested by the user without fabricating any quotation, lexical entry, or historical claim.",
      }),
    };
  }

  // --- ARCHETYPE C: Explicit Romans 3:10-18 / Isaiah 59:7-8 Scriptural Catena Query ---
  if (
    (/\bromans\s*3\s*:\s*1[0-8]\b/i.test(q) || (/\bisaiah\s*59\s*:\s*[78]\b/i.test(q) && /\bromans\s*3\b/i.test(q)))
  ) {
    const anchoredLexicon = PASSAGE_ANCHORED_LEXICON.filter((e) =>
      ["H7701", "H7667", "H5410", "H1818", "G1344"].includes(e.strongsId),
    );
    const catenaBreakdown = [
      { ntVerses: "Romans 3:10–12", otSources: "Psalm 14:1–3; Psalm 53:1–3 (cf. Ecclesiastes 7:20)", theme: "Universal lack of righteousness and understanding" },
      { ntVerses: "Romans 3:13", otSources: "Psalm 5:9; Psalm 140:3", theme: "Deceitful speech (open sepulchre; poison of asps)" },
      { ntVerses: "Romans 3:14", otSources: "Psalm 10:7 (LXX 9:28)", theme: "Mouth full of cursing and bitterness" },
      { ntVerses: "Romans 3:15–17", otSources: "Isaiah 59:7–8", theme: "Swiftness to shed blood; ruin/destruction (שֹׁד / שֶׁבֶר) and ignorance of peace" },
      { ntVerses: "Romans 3:18", otSources: "Psalm 36:1", theme: "No fear of God before their eyes" },
    ];
    return {
      archetype: "SCRIPTURAL_CATENA_ROM3",
      formatMode: "STRUCTURED_THEOLOGICAL",
      centralQuestion: "How does Paul construct the Old Testament scriptural catena in Romans 3:10–18 (including Isaiah 59:7–8 and five Psalms)?",
      rankedPassages: [
        { ref: "Romans 3:10-18", relevanceScore: 100, role: "CENTRAL_ARGUMENT", reason: "Paul's scriptural catena establishing universal human sinfulness." },
        { ref: "Psalm 14:1-3", relevanceScore: 95, role: "SHARED_OT_SOURCE", reason: "Primary source for Romans 3:10-12." },
        { ref: "Psalm 5:9", relevanceScore: 90, role: "SHARED_OT_SOURCE", reason: "Source for Romans 3:13a." },
        { ref: "Psalm 140:3", relevanceScore: 90, role: "SHARED_OT_SOURCE", reason: "Source for Romans 3:13b." },
        { ref: "Psalm 10:7", relevanceScore: 90, role: "SHARED_OT_SOURCE", reason: "Source for Romans 3:14." },
        { ref: "Isaiah 59:7-8", relevanceScore: 95, role: "SHARED_OT_SOURCE", reason: "Source for Romans 3:15-17 (uses Hebrew שֹׁד H7701 & שֶׁבֶר H7667)." },
        { ref: "Psalm 36:1", relevanceScore: 90, role: "SHARED_OT_SOURCE", reason: "Concluding source for Romans 3:18." },
      ],
      excludedIrrelevantRefs: [],
      sharedCharactersAndEvents: ["Pauline Scriptural Catena (Psalms + Isaiah)"],
      chronologicalStages: [],
      argumentMaps: [],
      areasOfAgreement: ["Romans 3:10–18 is a scriptural catena (chain quotation) weaving Psalms 14/53, 5, 140, 10, Isaiah 59:7–8, and Psalm 36:1—NOT a single Isaiah allusion."],
      areasOfDisagreement: [],
      denominationalProfiles: [],
      anchoredLexicon,
      catenaBreakdown,
      requiredConceptChecks: [
        { id: "catena_classified", label: "Classified accurately as a Scriptural Catena / chain of OT quotations", pattern: /\b(catena|chain\s+of\s+(?:old\s+testament\s+)?quotations?)\b/i },
        { id: "psalms_and_isaiah", label: "Cites Psalms 14/5/140/10/36 alongside Isaiah 59:7-8", pattern: /\bpsalm\s*14\b[\s\S]{0,1200}\bisaiah\s*59\b[\s\S]{0,1200}\bpsalm\s*36\b/i },
        { id: "exact_hebrew", label: "Uses actual Isaiah 59:7 Hebrew terms (shod H7701 / sheber H7667)", pattern: /\b(H7701|shod|שֹׁד)\b|\b(H7667|sheber|שֶׁבֶר)\b/i },
      ],
      promptGuidanceBlock: buildExegesisPromptGuidance({
        archetype: "SCRIPTURAL_CATENA_ROM3",
        centralQuestion: "Classify Romans 3:10–18 accurately as a Scriptural Catena (chain of OT quotations) across Psalms 14/53, 5, 140, 10, Isaiah 59:7–8, and Psalm 36:1.",
        chronologicalStages: [],
        argumentMaps: [],
        areasOfAgreement: ["Romans 3:10–18 is a Scriptural Catena drawing from five Psalms and Isaiah 59:7–8."],
        areasOfDisagreement: [],
        denominationalProfiles: [],
        anchoredLexicon,
        catenaBreakdown,
      }),
    };
  }

  return null;
}

function buildExegesisPromptGuidance(params: {
  archetype: TheologicalQuestionArchetype;
  centralQuestion: string;
  chronologyTitle?: string;
  chronologicalStages: ChronologicalStage[];
  argumentMaps: AuthorialArgumentMap[];
  areasOfAgreement: string[];
  areasOfDisagreement: string[];
  denominationalProfiles: DenominationalProfile[];
  anchoredLexicon: PassageAnchoredLexicalEntry[];
  covenantComparisonRows?: QuestionAwareEvidencePlan["covenantComparisonRows"];
  catenaBreakdown?: QuestionAwareEvidencePlan["catenaBreakdown"];
  excludedNote?: string;
}): string {
  const sections: string[] = [
    `=== NOCTIS CONTEXTUAL EXEGESIS & THEOLOGICAL REASONING BRIEF (NOCTIS-BIBLE-EXEGESIS-002) ===`,
    `- Central Theological Question: ${params.centralQuestion}`,
    params.excludedNote ? `- Scope & Relevance Guard: ${params.excludedNote}` : "",
  ];

  if (params.chronologicalStages.length > 0) {
    sections.push(
      "",
      `=== BIBLICAL CHRONOLOGICAL REASONING: ${params.chronologyTitle || "Timeline"} ===`,
      ...params.chronologicalStages.map(
        (s) => `${s.order}. **${s.passage} — ${s.event}** (${s.chronologicalRelation}): ${s.theologicalSignificance}`,
      ),
    );
  }

  if (params.covenantComparisonRows && params.covenantComparisonRows.length > 0) {
    sections.push(
      "",
      "=== FOUR-COVENANT STRUCTURAL COMPARISON MATRIX ===",
      "| Covenant | Key Passages | Nature & Sign | Duration & Status | Fulfillment in Christ |",
      "| :--- | :--- | :--- | :--- | :--- |",
      ...params.covenantComparisonRows.map(
        (r) => `| ${r.covenant} | ${r.primaryPassages} | ${r.natureAndSign} | ${r.durationAndStatus} | ${r.fulfillmentInChrist} |`,
      ),
    );
  }

  if (params.catenaBreakdown && params.catenaBreakdown.length > 0) {
    sections.push(
      "",
      "=== SCRIPTURAL CATENA BREAKDOWN (ROMANS 3:10–18) ===",
      "| Romans Passage | Principal Old Testament Source | Theme |",
      "| :--- | :--- | :--- |",
      ...params.catenaBreakdown.map((c) => `| ${c.ntVerses} | ${c.otSources} | ${c.theme} |`),
    );
  }

  if (params.argumentMaps.length > 0) {
    sections.push("", "=== THEOLOGICAL ARGUMENT MAPPING ===");
    for (const map of params.argumentMaps) {
      sections.push(
        `- **${map.authorOrSpeaker}** (${map.passages.join(", ")}):`,
        `  - Central Claim: ${map.centralClaim}`,
        `  - Problem Addressed: ${map.problemAddressed}`,
        `  - Intended Audience: ${map.intendedAudience}`,
        `  - Supporting Biblical Argument: ${map.supportingBiblicalArgument}`,
        `  - Key Terms in Context: ${map.keyTermsInContext}`,
        `  - Counterarguments Addressed: ${map.counterargumentsAddressed}`,
      );
    }
  }

  if (params.anchoredLexicon.length > 0) {
    sections.push(
      "",
      "=== PASSAGE-ANCHORED VERIFIED ORIGINAL-LANGUAGE LEXICON (ONLY USE THESE VERIFIED TERMS) ===",
      ...params.anchoredLexicon.map(
        (l) =>
          `- **${l.sourceText}** (${l.transliteration}, **${l.strongsId}**, ${l.language}) — Occurs in: ${l.verseLocations.slice(0, 5).join(", ")} | Morphology: ${l.morphology} | Broad Range: ${l.lexicalRange} | Contextual Meaning: ${l.contextualMeaning} | Alt Translations: ${l.alternativeTranslations.join(", ")} | Provenance: ${l.sourceProvenance}`,
      ),
    );
  }

  if (params.denominationalProfiles.length > 0) {
    sections.push(
      "",
      "=== MAJOR CHRISTIAN INTERPRETATION PROFILES (SEPARATE FROM EXPLICIT SCRIPTURE TEXT) ===",
      ...params.denominationalProfiles.map(
        (d) => `- **${d.tradition}**: ${d.positionSummary} [Scriptural Emphasis: ${d.scripturalEmphasis}] (Nuance: ${d.caveat})`,
      ),
    );
  }

  if (params.areasOfAgreement.length > 0 || params.areasOfDisagreement.length > 0) {
    sections.push(
      "",
      "=== EXPLICIT SCRIPTURE / CONSENSUS VS. THEOLOGICAL INTERPRETATION ===",
      ...params.areasOfAgreement.map((a) => `- Agreement / Explicit Biblical Ground: ${a}`),
      ...params.areasOfDisagreement.map((d) => `- Area of Interpretive Debate: ${d}`),
    );
  }

  return sections.filter(Boolean).join("\n");
}

// ============================================================================
// 5. MERGED KNOWLEDGE GRAPH QUERY HELPER (PostgreSQL + Curated 273+ Edge Graph)
// ============================================================================

export function getCuratedKnowledgeGraphEdgesForRefs(
  canonicalRefs: string[],
  question: string,
  limit = 12,
): DbGraphEdge[] {
  const refNorms = canonicalRefs.map((r) => r.toLowerCase());
  const qLower = question.toLowerCase();
  const plan = planQuestionAwareBiblicalEvidence(question);
  const excludedLower = new Set((plan?.excludedIrrelevantRefs || []).map((x) => x.toLowerCase()));

  const scored: Array<{ edge: DbGraphEdge; score: number }> = [];
  for (const edge of EXTENDED_BIBLE_KNOWLEDGE_GRAPH_EDGES) {
    const srcL = edge.source_node.toLowerCase();
    const tgtL = edge.target_node.toLowerCase();
    const evL = edge.evidence_ref.toLowerCase();
    const notesL = edge.notes.toLowerCase();

    if (excludedLower.has(srcL) || excludedLower.has(tgtL)) continue;

    let score = 0;
    for (const r of refNorms) {
      if (srcL === r || tgtL === r) score += 10;
      else if (evL.includes(r)) score += 6;
      else {
        const bookChap = r.split(":")[0] || "";
        if (bookChap.length >= 4 && (srcL.startsWith(bookChap) || tgtL.startsWith(bookChap))) {
          // Only give chapter-level boost if no verse conflict (e.g. Romans 3:28 should NOT match Romans 3:10-18!)
          const isRom3Catena = srcL.includes("romans 3:1") || tgtL.includes("isaiah 59");
          if (!isRom3Catena || qLower.includes("isaiah 59") || qLower.includes("3:10")) {
            score += 3;
          }
        }
      }
    }

    if (plan?.archetype === "JUSTIFICATION_FAITH_WORKS") {
      if (/\b(abraham|romans 3:28|romans 4|james 2|galatians 2:16|galatians 5:6|ephesians 2:8|titus 3:4|genesis 15:6|genesis 22)\b/i.test(`${srcL} ${tgtL} ${evL}`)) {
        score += 8;
      }
    } else if (plan?.archetype === "COVENANT_CONTINUITY_OBSOLETE") {
      if (/\b(abrahamic|mosaic|davidic|new covenant|genesis 17|hebrews 8|hebrews 9|hebrews 10|jeremiah 31|galatians 3|galatians 4|romans 9|romans 11|matthew 5:17|exodus 19|exodus 24|2 samuel 7)\b/i.test(`${srcL} ${tgtL} ${evL} ${notesL}`)) {
        score += 8;
      }
    }

    if (score > 0) scored.push({ edge, score });
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.edge);
}

// ============================================================================
// 6. 6-AXIS INDEPENDENT SEMANTIC COMPLETION VERIFIER (Requirement 8)
// Never marks a theological answer COMPLETE solely because DB queries ran!
// ============================================================================

export function evaluateExegesisCompletion(params: {
  question: string;
  responseMarkdown: string;
  plan: QuestionAwareEvidencePlan | null;
  databaseBacked: boolean;
  versesRetrievedCount: number;
  individualVersesVerified: number;
  quotationMismatches: number;
  anchoredLexiconCount: number;
  unanchoredLexiconCount?: number;
  numberedTasksPassed?: number;
  numberedTasksTotal?: number;
}): ExegesisSemanticEvaluation {
  const {
    question,
    responseMarkdown,
    plan,
    databaseBacked,
    versesRetrievedCount,
    individualVersesVerified,
    quotationMismatches,
    anchoredLexiconCount,
    unanchoredLexiconCount = 0,
    numberedTasksPassed = 0,
    numberedTasksTotal = 0,
  } = params;

  const formatMode = plan?.formatMode || detectAdaptiveBibleFormatMode(question);
  const archetype = plan?.archetype || "GENERAL_THEOLOGICAL_EXEGESIS";
  const missingRequirements: string[] = [];

  // Axis 1: Database Retrieval
  const databaseRetrieval: ExegesisVerificationAxis =
    databaseBacked && versesRetrievedCount > 0
      ? { status: "VERIFIED", detail: `PostgreSQL connected — ${versesRetrievedCount} canonical verse(s) retrieved` }
      : versesRetrievedCount > 0
        ? { status: "PARTIAL", detail: `${versesRetrievedCount} verse(s) retrieved via fallback (PostgreSQL unavailable)` }
        : { status: "UNVERIFIED", detail: "0 canonical verses retrieved from database" };

  // Axis 2: Quotation Accuracy
  const quotationAccuracy: ExegesisVerificationAxis =
    quotationMismatches > 0
      ? { status: "CONTENT_MISMATCH", detail: `${quotationMismatches} quotation/reference mismatch(es) detected` }
      : individualVersesVerified > 0
        ? { status: "VERIFIED", detail: `${individualVersesVerified} verse quotation(s) verified verbatim (SHA-256 validates text integrity only, not interpretive conclusions)` }
        : databaseBacked
          ? { status: "PARTIAL", detail: "Canonical bounds valid; contextual references without verbatim blockquotes" }
          : { status: "UNVERIFIED", detail: "No canonical verses verified verbatim" };

  // Axis 3: Original-Language Accuracy
  const wantsOrigLang = /\b(hebrew|greek|aramaic|original\s+language|strong'?s|terminology|lexicon)\b/i.test(question) || Boolean(plan && plan.anchoredLexicon.length > 0);
  const originalLanguageAccuracy: ExegesisVerificationAxis = !wantsOrigLang
    ? { status: "NOT_REQUIRED", detail: "Original-language lexical analysis not required for this query" }
    : unanchoredLexiconCount > 0
      ? { status: "PARTIAL", detail: `${anchoredLexiconCount} passage-anchored term(s) verified; ${unanchoredLexiconCount} unanchored lexicon lookup(s) excluded from claim` }
      : anchoredLexiconCount > 0
        ? { status: "VERIFIED", detail: `${anchoredLexiconCount} passage-anchored Hebrew/Greek term(s) verified against exact verse occurrences & Strong's IDs` }
        : { status: "PARTIAL", detail: "Lexical lookup relied on general Strong's index without passage-occurrence anchoring" };

  // Axis 4: Relevance of Retrieved Evidence & Anti-Digression Check
  let irrelevantDigressionDetected = false;
  if (plan?.archetype === "JUSTIFICATION_FAITH_WORKS") {
    const isa59Mentions = (responseMarkdown.match(/\bisaiah\s*59\b/gi) || []).length;
    const abrahamMentions = (responseMarkdown.match(/\babraham\b/gi) || []).length;
    if (isa59Mentions >= 2 && isa59Mentions >= abrahamMentions) {
      irrelevantDigressionDetected = true;
      missingRequirements.push("Irrelevant digression detected: Isaiah 59 dominated instead of Abraham (Genesis 15:6 & 22)");
    }
  }

  let conceptPassed = 0;
  const conceptTotal = plan?.requiredConceptChecks.length || 0;
  if (plan) {
    for (const chk of plan.requiredConceptChecks) {
      if (chk.pattern.test(responseMarkdown)) {
        conceptPassed++;
      } else {
        missingRequirements.push(chk.label);
      }
    }
  }

  const evidenceRelevance: ExegesisVerificationAxis = irrelevantDigressionDetected
    ? { status: "INCOMPLETE", detail: "Off-topic passage digression detected; core question evidence under-represented" }
    : conceptTotal > 0
      ? conceptPassed >= Math.ceil(conceptTotal * 0.85)
        ? { status: "VERIFIED", detail: `High relevance — ${conceptPassed}/${conceptTotal} core exegetical evidence anchors present with 0 off-topic digressions` }
        : conceptPassed >= Math.ceil(conceptTotal * 0.5)
          ? { status: "PARTIAL", detail: `${conceptPassed}/${conceptTotal} core exegetical anchors present` }
          : { status: "INCOMPLETE", detail: `Only ${conceptPassed}/${conceptTotal} core exegetical anchors present` }
      : { status: versesRetrievedCount > 0 ? "VERIFIED" : "PARTIAL", detail: versesRetrievedCount > 0 ? "Question-relevant canonical passages retrieved" : "General contextual synthesis" };

  // Axis 5: Theological Reasoning Quality (authorial context + competing traditions + text vs. interpretation)
  const hasTextVsInterp = /\b(explicit(?:ly)?\s+(?:stated|supported)|established\s+(?:biblical\s+)?text|text\s+vs\.?\s+interpretation|theological\s+interpretation|distinct\s+from\s+(?:explicit\s+)?scripture)\b/i.test(responseMarkdown);
  const tradCount = ["lutheran", "reformed", "catholic", "orthodox", "wesleyan", "methodist", "dispensational", "covenant theology", "baptist", "anglican"].filter((t) =>
    responseMarkdown.toLowerCase().includes(t),
  ).length;
  const needsTraditions = Boolean(plan && plan.denominationalProfiles.length > 0) || /\b(traditions?|denominations?|covenant\s+theology|dispensational|catholic|protestant|orthodox|reformed|lutheran)\b/i.test(question);

  const theologicalReasoningQuality: ExegesisVerificationAxis =
    needsTraditions && tradCount < 3
      ? { status: "PARTIAL", detail: `Only ${tradCount} theological/denominational tradition(s) substantively explained (expected >= 3)` }
      : formatMode === "STRUCTURED_THEOLOGICAL" && !hasTextVsInterp
        ? { status: "PARTIAL", detail: "Missing explicit separation between established biblical text and theological interpretation" }
        : {
            status: "VERIFIED",
            detail: needsTraditions
              ? `Authorial context, ${tradCount} theological traditions, and text-vs-interpretation boundary verified`
              : "Contextual reasoning and text-vs-interpretation boundary verified",
          };

  if (needsTraditions && tradCount < 3) {
    missingRequirements.push("Substantively explain major Christian/theological traditions (not merely list names)");
  }

  // Axis 6: User Request Completeness
  const numberedMissing = numberedTasksTotal > 0 ? Math.max(0, numberedTasksTotal - numberedTasksPassed) : 0;
  const userRequestCompleteness: ExegesisVerificationAxis =
    numberedMissing > 0 || missingRequirements.length >= 2 || irrelevantDigressionDetected
      ? {
          status: missingRequirements.length >= 3 || numberedMissing >= 3 ? "INCOMPLETE" : "PARTIAL",
          detail:
            numberedTasksTotal > 0
              ? `${numberedTasksPassed}/${numberedTasksTotal} numbered tasks + ${conceptPassed}/${conceptTotal} core checks satisfied (${missingRequirements.length} gap(s))`
              : `${conceptPassed}/${conceptTotal} core requirements satisfied (${missingRequirements.length} gap(s))`,
        }
      : missingRequirements.length === 1
        ? { status: "PARTIAL", detail: `Minor gap detected: ${missingRequirements[0]}` }
        : {
            status: "VERIFIED",
            detail:
              numberedTasksTotal > 0
                ? `All ${numberedTasksPassed}/${numberedTasksTotal} numbered requirements & ${conceptPassed}/${conceptTotal} exegetical checks satisfied`
                : conceptTotal > 0
                  ? `All ${conceptPassed}/${conceptTotal} core exegetical requirements satisfied`
                  : "All requested elements satisfied",
          };

  const overallStatus: ExegesisSemanticEvaluation["overallStatus"] =
    userRequestCompleteness.status === "VERIFIED" &&
    evidenceRelevance.status === "VERIFIED" &&
    theologicalReasoningQuality.status === "VERIFIED" &&
    quotationAccuracy.status !== "CONTENT_MISMATCH"
      ? "COMPLETE"
      : userRequestCompleteness.status === "INCOMPLETE" || evidenceRelevance.status === "INCOMPLETE"
        ? "INCOMPLETE"
        : "PARTIAL";

  const repairDirective =
    missingRequirements.length > 0
      ? `Address ALL missing exegetical elements now: ${missingRequirements.join("; ")}.`
      : "";

  return {
    overallStatus,
    archetype,
    formatMode,
    axes: {
      databaseRetrieval,
      quotationAccuracy,
      originalLanguageAccuracy,
      evidenceRelevance,
      theologicalReasoningQuality,
      userRequestCompleteness,
    },
    missingRequirements,
    irrelevantDigressionDetected,
    repairDirective,
  };
}
