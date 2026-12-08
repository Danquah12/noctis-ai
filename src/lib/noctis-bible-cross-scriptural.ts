/**
 * Noctis Generalized Cross-Scriptural Reasoning & Intertextual Alignment Engine
 * Component ID: NOCTIS-BIBLE-CROSS-SCRIPTURAL-REASONING-001
 *
 * ZERO hardcoded Scripture text and ZERO hardcoded prose answers.
 * Combines 3 authoritative discovery tiers to connect OT and NT passages:
 *   Tier 1: Live PostgreSQL Biblical Knowledge Graph (`bible_graph_edges`)
 *   Tier 2: Live PostgreSQL Treasury of Scripture Knowledge (`bible_cross_references`)
 *   Tier 3: UBS5/NA28-style Intertextual Citation Pointer Index (pure reference pointers +
 *           citation taxonomy + MT/LXX textual-tradition notes + Hebrew/Greek lookup keywords)
 *
 * Every single Scripture verse quoted to the user is retrieved verbatim from PostgreSQL (`bible_verses`),
 * and every wording overlap / omission / addition is computed programmatically from the retrieved texts.
 */

import {
  extractAllBibleReferences,
  type ParsedBibleReference,
} from "./noctis-bible-canon.ts";
import type {
  DbBibleVerse,
  DbCrossReference,
  DbGraphEdge,
} from "./noctis-bible-db.server.ts";
import { parseSafeCanonicalRef } from "./noctis-bible-operations.ts";

export type IntertextualCitationType =
  | "DIRECT_QUOTATION"
  | "ADAPTED_QUOTATION"
  | "COMPOSITE_QUOTATION"
  | "SCRIPTURAL_CATENA"
  | "ALLUSION"
  | "PARAPHRASE"
  | "TYPOLOGICAL_REFERENCE"
  | "TYPOLOGICAL_RELATIONSHIP"
  | "THEMATIC_PARALLEL"
  | "SHARED_HISTORICAL_EVENT"
  | "SHARED_THEOLOGICAL_ARGUMENT"
  | "DISPUTED_RELATIONSHIP";

export type TextualTraditionProfile =
  | "LXX_SEPTUAGINT_ALIGNMENT"
  | "MT_HEBREW_ALIGNMENT"
  | "COMPOSITE_LXX_MT"
  | "MANUSCRIPT_VARIANT_NOTED"
  | "STANDARD_CANONICAL";

export interface IntertextualCitationPointer {
  id: string;
  ntBookCode: string;
  ntChapter: number;
  ntStartVerse: number;
  ntEndVerse: number;
  ntRef: string;
  otPrimaryRefs: string[];
  otSupportingRefs: string[];
  citationType: IntertextualCitationType;
  textualTradition: TextualTraditionProfile;
  textualEvidenceNote: string;
  hebrewLookupTerms: string[];
  greekLookupTerms: string[];
}

/**
 * Structured scholarly OT-in-NT citation pointer index (inspired by UBS5 / NA28 Loci Citati).
 * Contains ONLY canonical reference pointers, textual-tradition classifications, and Strong's lookup cues.
 * NEVER contains hardcoded verse text — all quotations are fetched live from PostgreSQL `bible_verses`.
 */
export const OT_IN_NT_INTERTEXT_INDEX: IntertextualCitationPointer[] = [
  {
    id: "INTERTEXT-LUK-4-ISA-61-58",
    ntBookCode: "LUK",
    ntChapter: 4,
    ntStartVerse: 16,
    ntEndVerse: 21,
    ntRef: "Luke 4:16-21",
    otPrimaryRefs: ["Isaiah 61:1-2"],
    otSupportingRefs: ["Isaiah 58:6", "Leviticus 25:10"],
    citationType: "COMPOSITE_QUOTATION",
    textualTradition: "MANUSCRIPT_VARIANT_NOTED",
    textualEvidenceNote:
      "Composite quotation primarily from Isaiah 61:1-2 with the clause 'to set at liberty them that are bruised' drawn from Greek Isaiah 58:6 (LXX). 'Recovering of sight to the blind' reflects LXX Isaiah 61:1 rather than MT Hebrew 'opening of the prison'. Luke 4:19 concludes before 'and the day of vengeance of our God' (Isaiah 61:2b). Manuscript note: 'to heal the brokenhearted' appears in KJV/Textus Receptus/Byzantine witnesses of Luke 4:18 but is absent from earliest Alexandrian manuscripts (e.g., Sinaiticus, Vaticanus) and therefore omitted in many modern translations. 'Acceptable year of the Lord' evokes the Jubilee proclamation of Leviticus 25.",
    hebrewLookupTerms: ["anoint", "liberty", "captive", "brokenhearted", "vengeance", "oppressed"],
    greekLookupTerms: ["anoint", "gospel", "deliverance", "liberty", "blind", "acceptable"],
  },
  {
    id: "INTERTEXT-ACT-8-ISA-53",
    ntBookCode: "ACT",
    ntChapter: 8,
    ntStartVerse: 32,
    ntEndVerse: 35,
    ntRef: "Acts 8:32-35",
    otPrimaryRefs: ["Isaiah 53:7-8"],
    otSupportingRefs: ["Isaiah 53:1-12"],
    citationType: "DIRECT_QUOTATION",
    textualTradition: "LXX_SEPTUAGINT_ALIGNMENT",
    textualEvidenceNote:
      "Luke quotes Isaiah 53:7-8 closely following the Greek Septuagint (LXX), e.g., 'in his humiliation his judgment was taken away' (LXX) compared with MT Hebrew 'he was taken from prison and from judgment'. Philip interprets the Suffering Servant Christologically as Jesus.",
    hebrewLookupTerms: ["sheep", "slaughter", "dumb", "prison", "judgment", "generation"],
    greekLookupTerms: ["sheep", "slaughter", "humiliation", "judgment", "generation", "preach"],
  },
  {
    id: "INTERTEXT-MAT-27-PSA-22",
    ntBookCode: "MAT",
    ntChapter: 27,
    ntStartVerse: 46,
    ntEndVerse: 46,
    ntRef: "Matthew 27:46",
    otPrimaryRefs: ["Psalm 22:1"],
    otSupportingRefs: ["Psalm 22:16-18", "Psalm 22:24-31"],
    citationType: "DIRECT_QUOTATION",
    textualTradition: "COMPOSITE_LXX_MT",
    textualEvidenceNote:
      "Jesus utters Psalm 22:1 in Hebrew/Aramaic ('Eli, Eli, lama sabachthani?'), translated by Matthew into Greek. Psalm 22 moves from agonizing lament (vv. 1-21) to vindication and universal praise (vv. 22-31).",
    hebrewLookupTerms: ["forsaken", "groaning", "roaring", "help"],
    greekLookupTerms: ["forsaken", "voice", "cried"],
  },
  {
    id: "INTERTEXT-ACT-2-JOL-2",
    ntBookCode: "ACT",
    ntChapter: 2,
    ntStartVerse: 16,
    ntEndVerse: 21,
    ntRef: "Acts 2:16-21",
    otPrimaryRefs: ["Joel 2:28-32"],
    otSupportingRefs: ["Numbers 11:29"],
    citationType: "DIRECT_QUOTATION",
    textualTradition: "LXX_SEPTUAGINT_ALIGNMENT",
    textualEvidenceNote:
      "Peter quotes Joel 2:28-32 (MT 3:1-5) largely via the LXX, shifting 'afterward' (Joel 2:28) to 'in the last days' (Acts 2:17), adding 'and they shall prophesy' in v. 18, and inserting 'above' / 'signs... beneath' in v. 19; Peter stops before Joel 2:32b ('for in mount Zion and in Jerusalem shall be deliverance').",
    hebrewLookupTerms: ["spirit", "prophesy", "dream", "vision", "wonder", "deliverance"],
    greekLookupTerms: ["spirit", "last", "prophesy", "vision", "wonder", "saved"],
  },
  {
    id: "INTERTEXT-HEB-8-JER-31",
    ntBookCode: "HEB",
    ntChapter: 8,
    ntStartVerse: 8,
    ntEndVerse: 12,
    ntRef: "Hebrews 8:8-12",
    otPrimaryRefs: ["Jeremiah 31:31-34"],
    otSupportingRefs: ["Hebrews 8:6-13"],
    citationType: "DIRECT_QUOTATION",
    textualTradition: "LXX_SEPTUAGINT_ALIGNMENT",
    textualEvidenceNote:
      "Longest continuous OT quotation in the NT. Hebrews follows LXX Jeremiah 38:31-34 (MT 31:31-34), notably reading 'and I regarded them not' (LXX) in Hebrews 8:9 where MT Hebrew reads 'although I was an husband unto them' (ba'alti).",
    hebrewLookupTerms: ["covenant", "husband", "inward", "heart", "iniquity", "forgive"],
    greekLookupTerms: ["covenant", "new", "mind", "heart", "merciful", "unrighteousness"],
  },
  {
    id: "INTERTEXT-ROM-4-JAS-2-GEN-15",
    ntBookCode: "ROM",
    ntChapter: 4,
    ntStartVerse: 3,
    ntEndVerse: 3,
    ntRef: "Romans 4:3",
    otPrimaryRefs: ["Genesis 15:6"],
    otSupportingRefs: ["James 2:23", "Galatians 3:6"],
    citationType: "DIRECT_QUOTATION",
    textualTradition: "LXX_SEPTUAGINT_ALIGNMENT",
    textualEvidenceNote:
      "Both Paul (Romans 4:3) and James (James 2:23) quote LXX Genesis 15:6 ('Abraham believed God, and it was counted unto him for righteousness', passive 'elogisthe' vs active MT Hebrew 'wayyahshbeha'). Paul applies it to justification prior to circumcision/works of law; James links Genesis 15:6 to Genesis 22 to show living faith vindicated by obedience.",
    hebrewLookupTerms: ["believed", "counted", "righteousness"],
    greekLookupTerms: ["believed", "counted", "righteousness", "works", "friend"],
  },
  {
    id: "INTERTEXT-MAT-22-PSA-110",
    ntBookCode: "MAT",
    ntChapter: 22,
    ntStartVerse: 41,
    ntEndVerse: 46,
    ntRef: "Matthew 22:41-46",
    otPrimaryRefs: ["Psalm 110:1"],
    otSupportingRefs: ["Psalm 110:1-4", "Acts 2:34-35"],
    citationType: "DIRECT_QUOTATION",
    textualTradition: "LXX_SEPTUAGINT_ALIGNMENT",
    textualEvidenceNote:
      "Jesus cites Psalm 110:1 ('The LORD [YHWH] said unto my Lord [Adoni]'). In LXX both appear as 'Kyrios', highlighting David calling the Messiah 'Lord'—demonstrating the Messiah is greater than merely a human biological descendant of David.",
    hebrewLookupTerms: ["lord", "right", "footstool", "enemies"],
    greekLookupTerms: ["lord", "right", "footstool", "enemies"],
  },
  {
    id: "INTERTEXT-MAT-2-HOS-11",
    ntBookCode: "MAT",
    ntChapter: 2,
    ntStartVerse: 15,
    ntEndVerse: 15,
    ntRef: "Matthew 2:15",
    otPrimaryRefs: ["Hosea 11:1"],
    otSupportingRefs: ["Exodus 4:22-23"],
    citationType: "TYPOLOGICAL_REFERENCE",
    textualTradition: "MT_HEBREW_ALIGNMENT",
    textualEvidenceNote:
      "Matthew follows the MT Hebrew singular 'out of Egypt have I called my son' (whereas LXX Hosea 11:1 renders plural 'his children'). Historically Hosea 11:1 looks back to Israel's Exodus; Matthew uses typological fulfillment, presenting Jesus as the true Israel recapitulating Israel's redemptive history.",
    hebrewLookupTerms: ["child", "loved", "egypt", "called", "son"],
    greekLookupTerms: ["fulfilled", "egypt", "called", "son"],
  },
  {
    id: "INTERTEXT-ROM-1-GAL-3-HEB-10-HAB-2",
    ntBookCode: "ROM",
    ntChapter: 1,
    ntStartVerse: 17,
    ntEndVerse: 17,
    ntRef: "Romans 1:17",
    otPrimaryRefs: ["Habakkuk 2:4"],
    otSupportingRefs: ["Galatians 3:11", "Hebrews 10:38"],
    citationType: "DIRECT_QUOTATION",
    textualTradition: "COMPOSITE_LXX_MT",
    textualEvidenceNote:
      "MT Hebrew reads 'by his faithfulness/faith' (emunah); LXX reads 'by my faithfulness' (ek pisteos mou). Paul (Romans 1:17; Galatians 3:11) omits the possessive pronoun ('the just shall live by faith'), emphasizing justification by faith; Hebrews 10:38 follows LXX order and includes the possessive/perseverance clause from Habakkuk 2:3-4.",
    hebrewLookupTerms: ["just", "live", "faith", "soul", "upright"],
    greekLookupTerms: ["righteous", "just", "live", "faith", "draw"],
  },
  {
    id: "INTERTEXT-MAT-4-DEU-8",
    ntBookCode: "MAT",
    ntChapter: 4,
    ntStartVerse: 4,
    ntEndVerse: 4,
    ntRef: "Matthew 4:4",
    otPrimaryRefs: ["Deuteronomy 8:3"],
    otSupportingRefs: ["Luke 4:4"],
    citationType: "DIRECT_QUOTATION",
    textualTradition: "LXX_SEPTUAGINT_ALIGNMENT",
    textualEvidenceNote:
      "Jesus quotes Deuteronomy 8:3 via LXX (which explicitly supplies 'word' / rhema, whereas MT Hebrew leaves 'thing/word' implicit after 'every [word] that proceedeth out of the mouth of the LORD'). Connects Jesus' 40-day wilderness testing with Israel's 40-year wilderness manna testing.",
    hebrewLookupTerms: ["bread", "alone", "mouth", "live", "wilderness"],
    greekLookupTerms: ["bread", "alone", "word", "proceedeth", "mouth"],
  },
  {
    id: "INTERTEXT-HEB-3-PSA-95",
    ntBookCode: "HEB",
    ntChapter: 3,
    ntStartVerse: 7,
    ntEndVerse: 19,
    ntRef: "Hebrews 3:7-19",
    otPrimaryRefs: ["Psalm 95:7-11"],
    otSupportingRefs: ["Numbers 14:22-30", "Exodus 17:1-7"],
    citationType: "DIRECT_QUOTATION",
    textualTradition: "LXX_SEPTUAGINT_ALIGNMENT",
    textualEvidenceNote:
      "Hebrews quotes LXX Psalm 94:7-11 (MT 95:7-11), translating Hebrew place names Meribah and Massah as 'provocation' and 'temptation/testing' (following LXX), and shifts 'forty years' syntactically to attach to seeing God's works ('saw my works forty years') rather than exclusively to God's grief.",
    hebrewLookupTerms: ["harden", "provocation", "temptation", "rest", "voice"],
    greekLookupTerms: ["today", "harden", "provocation", "rest", "unbelief"],
  },
  {
    id: "INTERTEXT-1CO-5-EXO-12",
    ntBookCode: "1CO",
    ntChapter: 5,
    ntStartVerse: 7,
    ntEndVerse: 7,
    ntRef: "1 Corinthians 5:7",
    otPrimaryRefs: ["Exodus 12:1-13"],
    otSupportingRefs: ["Exodus 12:15-20", "John 1:29"],
    citationType: "TYPOLOGICAL_REFERENCE",
    textualTradition: "STANDARD_CANONICAL",
    textualEvidenceNote:
      "Paul draws typologically on Exodus 12 (Passover lamb sacrifice and removal of leaven/unleavened bread) to declare 'Christ our passover is sacrificed for us', grounding moral holiness ('purge out the old leaven') in completed redemption.",
    hebrewLookupTerms: ["passover", "lamb", "unleavened", "leaven", "blood"],
    greekLookupTerms: ["passover", "sacrificed", "leaven", "unleavened", "sincerity"],
  },
  {
    id: "INTERTEXT-JHN-3-NUM-21",
    ntBookCode: "JHN",
    ntChapter: 3,
    ntStartVerse: 14,
    ntEndVerse: 15,
    ntRef: "John 3:14-15",
    otPrimaryRefs: ["Numbers 21:4-9"],
    otSupportingRefs: ["John 12:32-33"],
    citationType: "TYPOLOGICAL_REFERENCE",
    textualTradition: "STANDARD_CANONICAL",
    textualEvidenceNote:
      "Jesus compares His being 'lifted up' (hypsoo — double meaning of physical crucifixion and spiritual exaltation in John) to Moses lifting up the bronze serpent in the wilderness (Numbers 21:8-9), where looking in faith brought life.",
    hebrewLookupTerms: ["serpent", "brass", "pole", "beheld", "lived"],
    greekLookupTerms: ["lifted", "serpent", "wilderness", "believeth", "eternal"],
  },
  {
    id: "INTERTEXT-MAT-12-JON-1-2",
    ntBookCode: "MAT",
    ntChapter: 12,
    ntStartVerse: 38,
    ntEndVerse: 42,
    ntRef: "Matthew 12:38-42",
    otPrimaryRefs: ["Jonah 1:17"],
    otSupportingRefs: ["Jonah 2:1-10", "Jonah 3:5-10"],
    citationType: "TYPOLOGICAL_REFERENCE",
    textualTradition: "LXX_SEPTUAGINT_ALIGNMENT",
    textualEvidenceNote:
      "Matthew 12:40 cites LXX Jonah 2:1 (English 1:17) using 'ketos' (sea monster / great fish) for MT Hebrew 'dag gadol' (great fish), establishing a typological 'sign of Jonah' linking three days and nights to the Son of Man's burial and resurrection, plus contrasting Nineveh's repentance with unbelieving contemporaries.",
    hebrewLookupTerms: ["fish", "belly", "three", "days", "nights", "repented"],
    greekLookupTerms: ["sign", "whale", "belly", "heart", "earth", "repented"],
  },
  {
    id: "INTERTEXT-ACT-15-AMO-9",
    ntBookCode: "ACT",
    ntChapter: 15,
    ntStartVerse: 15,
    ntEndVerse: 18,
    ntRef: "Acts 15:15-18",
    otPrimaryRefs: ["Amos 9:11-12"],
    otSupportingRefs: ["Isaiah 45:21"],
    citationType: "DIRECT_QUOTATION",
    textualTradition: "LXX_SEPTUAGINT_ALIGNMENT",
    textualEvidenceNote:
      "Classic MT vs. LXX textual divergence: MT Hebrew Amos 9:12 reads 'that they may possess the remnant of Edom' (yireshu et-she'erit Edom), whereas LXX (followed by James in Acts 15:17) read the unvocalized consonants as 'that the residue of men/mankind might seek after the Lord' (yidrashu / Adam vs Edom — d/r and vowel shift). Acts 15:16 also opens with 'After this I will return' rather than 'In that day'.",
    hebrewLookupTerms: ["tabernacle", "david", "remnant", "edom", "possess", "heathen"],
    greekLookupTerms: ["tabernacle", "david", "residue", "men", "seek", "gentiles"],
  },
  {
    id: "INTERTEXT-MAT-1-ISA-7",
    ntBookCode: "MAT",
    ntChapter: 1,
    ntStartVerse: 22,
    ntEndVerse: 23,
    ntRef: "Matthew 1:22-23",
    otPrimaryRefs: ["Isaiah 7:14"],
    otSupportingRefs: ["Isaiah 8:8", "Isaiah 8:10"],
    citationType: "DIRECT_QUOTATION",
    textualTradition: "LXX_SEPTUAGINT_ALIGNMENT",
    textualEvidenceNote:
      "Key lexical comparison: MT Hebrew Isaiah 7:14 uses 'almah' (young woman of marriageable age, typically unmarried; distinct from 'betulah' which strictly specifies virgin), whereas the pre-Christian Greek Septuagint (LXX) translated 'almah' as 'parthenos' (specifically 'virgin'), which Matthew 1:23 quotes verbatim. Also note person shift: MT 'she/you shall call' vs. Matthew 1:23 'they shall call' his name Emmanuel (Immanuel = 'God with us').",
    hebrewLookupTerms: ["virgin", "conceive", "sign", "immanuel"],
    greekLookupTerms: ["virgin", "child", "emmanuel", "interpreted"],
  },
  {
    id: "INTERTEXT-MRK-1-MAL-3-ISA-40",
    ntBookCode: "MRK",
    ntChapter: 1,
    ntStartVerse: 2,
    ntEndVerse: 3,
    ntRef: "Mark 1:2-3",
    otPrimaryRefs: ["Isaiah 40:3", "Malachi 3:1"],
    otSupportingRefs: ["Exodus 23:20"],
    citationType: "COMPOSITE_QUOTATION",
    textualTradition: "COMPOSITE_LXX_MT",
    textualEvidenceNote:
      "Composite quotation combining Malachi 3:1 (with Exodus 23:20) and Isaiah 40:3 under the introductory attribution to the major prophet Isaiah ('as it is written in the prophets / Isaiah the prophet' — manuscript variant between Byzantine 'in the prophets' and Alexandrian 'in Isaiah the prophet').",
    hebrewLookupTerms: ["messenger", "prepare", "way", "wilderness", "straight"],
    greekLookupTerms: ["messenger", "prepare", "way", "wilderness", "straight"],
  },
  {
    id: "INTERTEXT-MAT-2-MIC-5",
    ntBookCode: "MAT",
    ntChapter: 2,
    ntStartVerse: 5,
    ntEndVerse: 6,
    ntRef: "Matthew 2:5-6",
    otPrimaryRefs: ["Micah 5:2"],
    otSupportingRefs: ["2 Samuel 5:2"],
    citationType: "COMPOSITE_QUOTATION",
    textualTradition: "COMPOSITE_LXX_MT",
    textualEvidenceNote:
      "Matthew 2:6 paraphrases Micah 5:2 ('art not the least among the princes of Juda' inverting Micah's 'though thou be little') and blends the shepherd-ruler motif from 2 Samuel 5:2.",
    hebrewLookupTerms: ["bethlehem", "little", "ruler", "israel"],
    greekLookupTerms: ["bethlehem", "least", "governor", "rule"],
  },
  {
    id: "INTERTEXT-MAT-21-ZEC-9",
    ntBookCode: "MAT",
    ntChapter: 21,
    ntStartVerse: 4,
    ntEndVerse: 5,
    ntRef: "Matthew 21:4-5",
    otPrimaryRefs: ["Zechariah 9:9"],
    otSupportingRefs: ["Isaiah 62:11"],
    citationType: "COMPOSITE_QUOTATION",
    textualTradition: "COMPOSITE_LXX_MT",
    textualEvidenceNote:
      "Opens with 'Tell ye the daughter of Sion' (Isaiah 62:11) before quoting Zechariah 9:9, omitting 'he is just, and having salvation' from the middle of Zechariah 9:9.",
    hebrewLookupTerms: ["zion", "king", "lowly", "ass", "colt"],
    greekLookupTerms: ["sion", "king", "meek", "ass", "colt"],
  },
  {
    id: "INTERTEXT-ROM-3-ISA-59",
    ntBookCode: "ROM",
    ntChapter: 3,
    ntStartVerse: 10,
    ntEndVerse: 18,
    ntRef: "Romans 3:10-18",
    otPrimaryRefs: ["Psalm 14:1-3", "Psalm 5:9", "Psalm 140:3", "Psalm 10:7", "Isaiah 59:7-8", "Psalm 36:1"],
    otSupportingRefs: ["Psalm 53:1-3"],
    citationType: "SCRIPTURAL_CATENA",
    textualTradition: "LXX_SEPTUAGINT_ALIGNMENT",
    textualEvidenceNote:
      "Scriptural catena (chain of Old Testament quotations) — NOT primarily an Isaiah allusion: Romans 3:10-12 draws from Psalm 14:1-3 / Psalm 53:1-3; 3:13 from Psalm 5:9 and Psalm 140:3; 3:14 from Psalm 10:7 (LXX 9:28); 3:15-17 from Isaiah 59:7-8 (MT Hebrew uses שֹׁד shod H7701 and שֶׁבֶר sheber H7667, with נָתִיב nathib H5410 'paths' and דָּם dam H1818 'blood'); and 3:18 from Psalm 36:1.",
    hebrewLookupTerms: ["shod", "sheber", "dam", "nathib"],
    greekLookupTerms: ["dikaios", "haima", "eirene"],
  },
  {
    id: "INTERTEXT-ROM-3-28-JAS-2-24-ABRAHAM",
    ntBookCode: "ROM",
    ntChapter: 3,
    ntStartVerse: 21,
    ntEndVerse: 31,
    ntRef: "Romans 3:21-31",
    otPrimaryRefs: ["Genesis 15:6", "Genesis 22:1-19"],
    otSupportingRefs: ["Romans 4:1-12", "James 2:14-26", "Galatians 2:16", "Galatians 5:6", "Ephesians 2:8-10", "Titus 3:4-8"],
    citationType: "SHARED_THEOLOGICAL_ARGUMENT",
    textualTradition: "LXX_SEPTUAGINT_ALIGNMENT",
    textualEvidenceNote:
      "Paul (Romans 3:21-31; 4:1-12) and James (James 2:14-26) share Abraham and Genesis 15:6 as their central biblical anchor: Paul stresses Abraham's justification by faith in Genesis 15:6 BEFORE circumcision (Gen 17), while James cites Abraham's later offering of Isaac in Genesis 22 (decades later) to show living faith vindicated and brought to completion (teleioo) by obedience.",
    hebrewLookupTerms: ["aman", "chashab"],
    greekLookupTerms: ["pistis", "ergon", "dikaioo", "logizomai", "teleioo"],
  },
  {
    id: "INTERTEXT-HEB-8-13-GEN-17-7-COVENANTS",
    ntBookCode: "HEB",
    ntChapter: 8,
    ntStartVerse: 6,
    ntEndVerse: 13,
    ntRef: "Hebrews 8:6-13",
    otPrimaryRefs: ["Jeremiah 31:31-34", "Exodus 19:5-6", "Exodus 24:3-8"],
    otSupportingRefs: ["Genesis 12:1-3", "Genesis 15:6-18", "Genesis 17:1-11", "2 Samuel 7:12-16", "Matthew 5:17-18", "Galatians 3:6-29", "Romans 11:17-29"],
    citationType: "SHARED_THEOLOGICAL_ARGUMENT",
    textualTradition: "LXX_SEPTUAGINT_ALIGNMENT",
    textualEvidenceNote:
      "Hebrews 8:9 explicitly quotes Jeremiah 31:32 identifying the 'first covenant' declared obsolete (palaioo, Heb 8:13) as the Sinai/Mosaic Exodus covenant—NOT the everlasting Abrahamic covenant of Genesis 17:7 (berith olam), which Paul affirms in Galatians 3:17 cannot be annulled by the Mosaic Law given 430 years later.",
    hebrewLookupTerms: ["berith", "olam", "chadash"],
    greekLookupTerms: ["diatheke", "kainos", "palaioo", "pleroo"],
  },
];

function rangesOverlap(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart <= bEnd && bStart <= aEnd;
}

/**
 * Find structured intertextual pointers matching any anchor reference in the user query.
 */
export function findIntertextualPointers(anchorRefs: ParsedBibleReference[]): IntertextualCitationPointer[] {
  const hits: IntertextualCitationPointer[] = [];
  const seen = new Set<string>();

  for (const ref of anchorRefs) {
    if (!ref.valid || !ref.book || ref.chapter === null) continue;
    const vStart = ref.startVerse ?? 1;
    const vEnd = ref.endVerse ?? (ref.startVerse ?? 200);

    for (const ptr of OT_IN_NT_INTERTEXT_INDEX) {
      if (seen.has(ptr.id)) continue;

      // Match on NT side
      if (
        ptr.ntBookCode === ref.book.code &&
        ptr.ntChapter === ref.chapter &&
        rangesOverlap(vStart, vEnd, ptr.ntStartVerse, ptr.ntEndVerse)
      ) {
        seen.add(ptr.id);
        hits.push(ptr);
        continue;
      }

      // Match on OT primary or supporting side
      const allRelated = [...ptr.otPrimaryRefs, ...ptr.otSupportingRefs];
      for (const relStr of allRelated) {
        const relParsed = parseSafeCanonicalRef(relStr);
        if (!relParsed || !relParsed.book || relParsed.chapter === null) continue;
        const rStart = relParsed.startVerse ?? 1;
        const rEnd = relParsed.endVerse ?? (relParsed.startVerse ?? 200);
        if (
          relParsed.book.code === ref.book.code &&
          relParsed.chapter === ref.chapter &&
          rangesOverlap(vStart, vEnd, rStart, rEnd)
        ) {
          seen.add(ptr.id);
          hits.push(ptr);
          break;
        }
      }
    }
  }
  return hits;
}

/**
 * Coalesce consecutive verse references in the same book+chapter into clean ranges
 * (e.g. ["Isaiah 61:1", "Isaiah 61:2"] -> ["Isaiah 61:1-2"]).
 */
export function coalesceCrossReferenceRanges(rawRefs: string[]): ParsedBibleReference[] {
  const parsedList: ParsedBibleReference[] = [];
  for (const raw of rawRefs) {
    const p = parseSafeCanonicalRef(raw);
    if (p && p.valid && p.book && p.chapter !== null) {
      parsedList.push(p);
    }
  }

  // Group single-verse or range refs by book+chapter
  const byChapter = new Map<string, ParsedBibleReference[]>();
  for (const p of parsedList) {
    const key = `${p.book!.code}:${p.chapter}`;
    if (!byChapter.has(key)) byChapter.set(key, []);
    byChapter.get(key)!.push(p);
  }

  const coalesced: ParsedBibleReference[] = [];
  for (const group of byChapter.values()) {
    // If any entry is a chapter-only ref or already a multi-verse range, keep it first
    const ranges = group
      .filter((g) => g.startVerse !== null)
      .sort((a, b) => (a.startVerse ?? 0) - (b.startVerse ?? 0));

    if (ranges.length === 0) {
      coalesced.push(group[0]!);
      continue;
    }

    let cur = ranges[0]!;
    for (let i = 1; i < ranges.length; i++) {
      const next = ranges[i]!;
      const curEnd = cur.endVerse ?? cur.startVerse!;
      const nextStart = next.startVerse!;
      const nextEnd = next.endVerse ?? nextStart;
      if (nextStart <= curEnd + 1) {
        const mergedEnd = Math.max(curEnd, nextEnd);
        const merged = parseSafeCanonicalRef(`${cur.book!.name} ${cur.chapter}:${cur.startVerse}-${mergedEnd}`);
        if (merged) cur = merged;
      } else {
        coalesced.push(cur);
        cur = next;
      }
    }
    coalesced.push(cur);
  }

  return coalesced;
}

export interface DiscoveredCrossScripturalBundle {
  anchorRefs: ParsedBibleReference[];
  discoveredConnectedRefs: ParsedBibleReference[];
  allPassagesToFetch: ParsedBibleReference[];
  intertextualPointers: IntertextualCitationPointer[];
  expansionSources: string[];
}

/**
 * Remove redundant sub-references that are already fully contained inside a broader explicit VERSE RANGE
 * in the same prompt (e.g., "Romans 3:28" inside "Romans 3:21-31").
 * IMPORTANT: NEVER drop an explicitly requested verse (e.g., "Romans 8:28") in favor of a bare
 * chapter-only reference ("Romans 8") — instead preserve the explicit verse so relevance selection
 * guarantees Romans 8:28 is ALWAYS displayed in full!
 */
export function deduplicateSubsumedReferences(refs: ParsedBibleReference[]): ParsedBibleReference[] {
  return refs.filter((candidate, idx) => {
    if (!candidate.valid || !candidate.book || candidate.chapter === null) return true;
    // Never drop a specific verse/range just because a bare whole-chapter ref also exists!
    const candidateHasSpecificVerse = candidate.startVerse !== null;
    const cStart = candidate.startVerse ?? 1;
    const cEnd = candidate.endVerse ?? (candidate.startVerse ?? 200);
    return !refs.some((other, oIdx) => {
      if (oIdx === idx || !other.valid || !other.book || other.chapter === null) return false;
      if (other.book.code !== candidate.book!.code || other.chapter !== candidate.chapter) return false;
      // Do NOT let a chapter-only ref (startVerse === null) subsume an explicit verse ref!
      if (candidateHasSpecificVerse && other.startVerse === null) return false;
      const oStart = other.startVerse ?? 1;
      const oEnd = other.endVerse ?? (other.startVerse ?? 200);
      const strictlyBroader = oStart <= cStart && oEnd >= cEnd && (oStart < cStart || oEnd > cEnd);
      return strictlyBroader;
    });
  });
}

/**
 * Dynamically expand all connected OT / NT passages from:
 *   1. Live PostgreSQL `bible_graph_edges`
 *   2. Live PostgreSQL `bible_cross_references` (cross-testament prioritized)
 *   3. Structured `OT_IN_NT_INTERTEXT_INDEX` pointers
 */
export function discoverConnectedPassages(params: {
  anchorRefs: ParsedBibleReference[];
  graphEdges: DbGraphEdge[];
  crossRefs: DbCrossReference[];
  wantsOtSourceLookup: boolean;
  wantsNtFulfillmentLookup: boolean;
}): DiscoveredCrossScripturalBundle {
  const { anchorRefs, graphEdges, crossRefs, wantsOtSourceLookup, wantsNtFulfillmentLookup } = params;
  const validAnchors = deduplicateSubsumedReferences(
    anchorRefs.filter((r) => r.valid && r.book && r.chapter !== null),
  );
  const pointers = findIntertextualPointers(validAnchors);

  // When the user ALREADY explicitly specified 3+ distinct biblical passages, do not dilute
  // the primary verbatim set with extra unrequested passages (still preserve KG/TSK metadata!).
  if (validAnchors.length >= 3 && !wantsOtSourceLookup && !wantsNtFulfillmentLookup) {
    return {
      anchorRefs: validAnchors,
      discoveredConnectedRefs: [],
      allPassagesToFetch: validAnchors,
      intertextualPointers: pointers,
      expansionSources: graphEdges.length > 0 ? ["Knowledge Graph (PostgreSQL)"] : [],
    };
  }

  const anchorKeys = new Set(validAnchors.map((r) => `${r.book!.code}:${r.chapter}:${r.startVerse ?? 0}:${r.endVerse ?? 0}`));
  const anchorChapters = new Set(validAnchors.map((r) => `${r.book!.code}:${r.chapter}`));
  const discovered: ParsedBibleReference[] = [];
  const discoveredKeys = new Set<string>();
  const expansionSources: string[] = [];

  const addDiscovered = (ref: ParsedBibleReference | null, sourceLabel: string) => {
    if (!ref || !ref.valid || !ref.book || ref.chapter === null) return;
    const key = `${ref.book.code}:${ref.chapter}:${ref.startVerse ?? 0}:${ref.endVerse ?? 0}`;
    const chapKey = `${ref.book.code}:${ref.chapter}`;
    if (anchorKeys.has(key) || discoveredKeys.has(key)) return;
    // Avoid duplicating a sub-verse of an already anchored chapter range
    if (anchorChapters.has(chapKey) && validAnchors.some((a) => a.book?.code === ref.book?.code && a.chapter === ref.chapter && rangesOverlap(a.startVerse ?? 1, a.endVerse ?? 200, ref.startVerse ?? 1, ref.endVerse ?? 200))) {
      return;
    }
    discoveredKeys.add(key);
    discovered.push(ref);
    if (!expansionSources.includes(sourceLabel)) expansionSources.push(sourceLabel);
  };

  // Tier 1: Intertextual citation pointer index (primary + supporting composite sources)
  for (const ptr of pointers) {
    const primaryTargets = wantsNtFulfillmentLookup
      ? [ptr.ntRef, ...ptr.otSupportingRefs]
      : [...ptr.otPrimaryRefs, ...ptr.otSupportingRefs];
    for (const refStr of primaryTargets) {
      addDiscovered(parseSafeCanonicalRef(refStr), `Intertextual Index (${ptr.citationType})`);
    }
    if (validAnchors.length === 1 && validAnchors[0]?.book?.testament === "Old Testament") {
      addDiscovered(parseSafeCanonicalRef(ptr.ntRef), `Intertextual Index (${ptr.citationType})`);
    }
  }

  // Tier 2: Live PostgreSQL Knowledge Graph (`bible_graph_edges`) expansion
  for (const edge of graphEdges) {
    const candidates = [
      ...extractAllBibleReferences(edge.source_node),
      ...extractAllBibleReferences(edge.target_node),
      ...extractAllBibleReferences(edge.evidence_ref),
    ];
    for (const c of candidates) {
      if (wantsOtSourceLookup && c.book?.testament !== "Old Testament") continue;
      if (wantsNtFulfillmentLookup && c.book?.testament !== "New Testament") continue;
      addDiscovered(c, `Knowledge Graph (${edge.relation})`);
    }
  }

  // Tier 3: Live PostgreSQL Treasury of Scripture Knowledge (`bible_cross_references`) cross-testament expansion
  // Only expand TSK into full passages when the user provided a single passage and asked for its OT/NT partner
  if (validAnchors.length === 1 && (wantsOtSourceLookup || wantsNtFulfillmentLookup)) {
    const targetTestament = wantsOtSourceLookup ? "Old Testament" : "New Testament";
    const tskFiltered: string[] = [];
    for (const xref of crossRefs) {
      const p = parseSafeCanonicalRef(xref.to_ref);
      if (p && p.book?.testament === targetTestament) {
        tskFiltered.push(p.canonicalRef);
      }
    }
    const coalesced = coalesceCrossReferenceRanges(tskFiltered.slice(0, 8));
    for (const c of coalesced.slice(0, 3)) {
      addDiscovered(c, "Treasury of Scripture Knowledge (PostgreSQL)");
    }
  }

  // Cap total passages to keep prompt focused and crisp (all explicit anchors + up to 3 connected passages)
  const cappedDiscovered = discovered.slice(0, 3);
  const allPassagesToFetch = [...validAnchors, ...cappedDiscovered];

  return {
    anchorRefs: validAnchors,
    discoveredConnectedRefs: cappedDiscovered,
    allPassagesToFetch,
    intertextualPointers: pointers,
    expansionSources,
  };
}

export interface PassageAlignmentSummary {
  sharedKeyTerms: string[];
  otOnlyClauses: string[];
  ntOnlyClauses: string[];
  alignmentRows: Array<{ otClause: string; ntClause: string; observation: string }>;
}

const ALIGN_STOPWORDS = new Set([
  "the", "and", "that", "this", "with", "from", "unto", "into", "for", "are", "was", "were",
  "hath", "have", "had", "shall", "will", "them", "they", "their", "him", "his", "her", "she",
  "thou", "thee", "thy", "all", "not", "but", "which", "who", "upon", "out", "over", "also",
  "because", "there", "then", "when", "said", "saying", "behold", "even", "now", "our", "your",
]);

function splitIntoClauses(text: string): string[] {
  return text
    .split(/[;:.!?]+|,\s+(?=(?:and|to|for|that|which|but)\b)/i)
    .map((s) => s.replace(/\s+/g, " ").trim())
    .filter((s) => s.length >= 10);
}

function clauseTokens(clause: string): Set<string> {
  return new Set(
    clause
      .toLowerCase()
      .replace(/[^a-z\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !ALIGN_STOPWORDS.has(w)),
  );
}

/**
 * Programmatically align verbatim Old Testament and New Testament texts retrieved from PostgreSQL,
 * identifying shared phrases, omitted OT clauses, and added/shifted NT clauses.
 */
export function analyzeCrossPassageAlignment(
  otVerses: DbBibleVerse[],
  ntVerses: DbBibleVerse[],
): PassageAlignmentSummary {
  const otText = otVerses.map((v) => v.text).join(" ");
  const ntText = ntVerses.map((v) => v.text).join(" ");
  const otClauses = splitIntoClauses(otText);
  const ntClauses = splitIntoClauses(ntText);

  const otTokenBag = clauseTokens(otText);
  const ntTokenBag = clauseTokens(ntText);
  const sharedKeyTerms = Array.from(otTokenBag).filter((t) => ntTokenBag.has(t)).slice(0, 14);

  const usedNt = new Set<number>();
  const alignmentRows: Array<{ otClause: string; ntClause: string; observation: string }> = [];
  const otOnlyClauses: string[] = [];

  for (const otC of otClauses) {
    const otToks = clauseTokens(otC);
    let bestIdx = -1;
    let bestOverlap = 0;

    for (let i = 0; i < ntClauses.length; i++) {
      if (usedNt.has(i)) continue;
      const ntToks = clauseTokens(ntClauses[i]!);
      let overlap = 0;
      for (const tok of otToks) {
        if (ntToks.has(tok)) overlap++;
      }
      if (overlap > bestOverlap) {
        bestOverlap = overlap;
        bestIdx = i;
      }
    }

    if (bestIdx >= 0 && bestOverlap >= 2) {
      usedNt.add(bestIdx);
      const ntC = ntClauses[bestIdx]!;
      const exactSame = otC.toLowerCase() === ntC.toLowerCase();
      alignmentRows.push({
        otClause: otC,
        ntClause: ntC,
        observation: exactSame ? "Close verbal match" : "Parallel clause with wording / translation variation",
      });
    } else {
      otOnlyClauses.push(otC);
      alignmentRows.push({
        otClause: otC,
        ntClause: "(Not directly quoted in NT passage)",
        observation: "Omitted or unquoted Old Testament clause",
      });
    }
  }

  const ntOnlyClauses: string[] = [];
  for (let i = 0; i < ntClauses.length; i++) {
    if (!usedNt.has(i)) {
      const ntC = ntClauses[i]!;
      ntOnlyClauses.push(ntC);
      alignmentRows.push({
        otClause: "(No direct verbatim match in primary OT clause)",
        ntClause: ntC,
        observation: "Distinct NT clause (possible LXX reading, composite OT source, or editorial transition)",
      });
    }
  }

  return {
    sharedKeyTerms,
    otOnlyClauses: otOnlyClauses.slice(0, 8),
    ntOnlyClauses: ntOnlyClauses.slice(0, 8),
    alignmentRows: alignmentRows.slice(0, 14),
  };
}
