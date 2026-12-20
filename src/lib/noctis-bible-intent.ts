/**
 * Noctis Semantic Biblical Intent Classifier (NOCTIS-SMART-ROUTER-001 · Bible Layer)
 *
 * Classifies biblical intent WITHOUT relying solely on explicit Book Chapter:Verse citations.
 * Recognizes:
 *   1. Canonical & nonexistent Scripture citations (all 66 books + fake books like "Quote Hezekiah 4:1")
 *   2. Quotation / attribution requests ("Quote the verse where Jesus says...", "Did Paul say...", "Is ... in the Bible?")
 *   3. Biblical characters, events & narratives (Jesus, Adam & Eve, Job, Lazarus, Magi, Lucifer, Noah, Moses, etc.)
 *   4. Christian doctrines, soteriology, sacraments & ethics (born again, lose salvation, grace vs mercy, baptism, etc.)
 *   5. Multilingual biblical queries (French, Spanish, Portuguese, German, Twi, Swahili, etc.)
 *   6. Commonly misquoted / extra-biblical proverbs attributed to God or Scripture
 *
 * Protected by strict domain-isolation negative guards so cybersecurity, clinical medicine,
 * automotive OBD-II, quantitative finance, STEM math, and web-app builds are never hijacked.
 */

export interface BiblicalIntentClassification {
  isBiblical: boolean;
  confidence: number;
  subIntent:
    | "exact_reference"
    | "quotation_attribution"
    | "misattribution_check"
    | "theological_question"
    | "character_narrative"
    | "sermon_or_study"
    | "none";
  signals: string[];
}

import { detectAdversarialBiblicalPremise } from "./noctis-bible-modules.ts";
import { extractBibleIntakeSchema } from "./noctis-bible-intake.ts";

const AMBIGUOUS_SINGLE_WORD_BOOKS = new Set([
  "job",
  "mark",
  "john",
  "luke",
  "james",
  "peter",
  "ruth",
  "jude",
  "acts",
  "kings",
  "numbers",
  "judges",
  "chronicles",
  "wisdom",
]);

const HARD_NON_BIBLICAL_GUARD_RE =
  /\b(cwe-\d+|cve-\d{4}-\d+|sast\b|dast\b|ssrf\b|sql\s+injection|command\s+injection|bola\b|idor\b|mitre\s+att&ck|ransomware|owasp|nist\s+800|kubernetes|terraform|dockerfile|mmhg|spo2|troponin|ectopic\s+pregnancy|preeclampsia|sepsis|meningitis|appendicitis|anaphylaxis|hba1c|tsh\b|obd-?ii|fuel\s+trim|crankcase|dpf\b|ifc\s*4\.3|eurocode|microgrid|black-?scholes|monte\s+carlo|hilbert\s+matrix|eigenvalue|schrodinger|navier-stokes|operating\s+cash\s+flow|sec\s+edgar|noctis-invest-001|noctis-auto-001|noctis-arch-001)\b/i;

const QURAN_ONLY_GUARD_RE = /\b(quran|qur'an|surah|hadith|tafseer|tafsir|muhammad\s+pbuh)\b/i;

const APP_BUILD_GUARD_RE =
  /\b(?:build|create|develop|design|scaffold|code)\s+(?:a|an|the|my|our)?\s*(?:[\w-]+\s+){0,4}(?:website|web\s*app|mobile\s*app|landing\s*page|api\s+endpoint|react\s+component|sql\s+schema|database\s+migration)\b/i;

const ALL_66_BOOKS_REF_RE =
  /\b(?:[1-3]\s*)?(?:genesis|gen|exodus|exod|leviticus|lev|numbers|num|deuteronomy|deut|joshua|josh|judges|judg|ruth|samuel|sam|kings|kgs|chronicles|chr|ezra|nehemiah|neh|esther|esth|job|psalms?|psa|proverbs|prov|ecclesiastes|eccl|song\s+of\s+(?:solomon|songs)|isaiah|isiah|isa|jeremiah|jer|lamentations|lam|ezekiel|ezek|daniel|dan|hosea|hos|joel|amos|obadiah|obad|jonah|micah|mic|nahum|nah|habakkuk|hab|zephaniah|zeph|haggai|hag|zechariah|zech|malachi|mal|matthew|mathew|matt|mark|luke|john|acts|romans|rom|corinthians|cor|galatians|galations|gal|ephesians|eph|philippians|phillipians|phil|colossians|col|thessalonians|thess|timothy|tim|titus|philemon|phlm|hebrews|heb|james|jas|peter|pet|jude|revelations?|rev)\.?\s+\d{1,3}\s*:\s*\d{1,3}(?:\s*[–—-]\s*\d{1,3})?\b/i;

const EXPLICIT_BIBLE_META_RE =
  /\b(noctis-bible-001|noctis\s+bible|bible|biblical|scripture|scriptures|scriptural|old\s+testament|new\s+testament|gospel\s+of|four\s+gospels|synoptic\s+gospels|koine\s+greek|biblical\s+hebrew|strong'?s\s+concordance|septuagint|apocrypha|deuterocanonical|hermeneutic|exegesis|pentateuch|torah|la\s+biblia|vers[ií]culo|la\s+bible|verset|bibelvers|twerɛ\s+kronkron|nyame\s+asɛm)\b/i;

const SERMON_STUDY_RE =
  /\b(sermon|preach(?:ing|er)?|homiletic|pulpit|bible\s+study|sunday\s+school|devotional|discipleship|pastoral\s+counseling|christian\s+apologetics|church\s+fathers|expository\s+outline|youth\s+camp|church\s+camp|prison\s+ministry)\b/i;

const QUOTE_ATTRIBUTION_RE =
  /\b((?:quote|find|read|give\s+me|show\s+me|what|which|where)\s+(?:is\s+)?(?:the\s+)?(?:bible\s+)?(?:verse|scripture|passage|chapter)|(?:did|does|where\s+did|where\s+does)\s+(?:jesus|christ|god|the\s+lord|paul|peter|moses|david|solomon|isaiah|john|james|the\s+bible|scripture)\s+(?:ever\s+)?(?:say|teach|promise|command|cry|weep|laugh|write|tell|forbid|allow|claim|mention|speak)|is\s+(?:the\s+(?:phrase|quote|saying|proverb)\s+)?["'“][^"'”]{3,120}["'”]\s+(?:in\s+the\s+bible|a\s+bible\s+verse|biblical|from\s+the\s+bible)|quote\s+[1-3]?\s*[a-z]{3,16}\s+\d{1,3}\s*:\s*\d{1,3}|entire\s+book\s+of\s+(?:genesis|exodus|psalms?|proverbs|isaiah|galatians|ephesians|philippians|colossians|romans|james|jude|ruth|jonah|philemon|matthew|mark|luke|john|acts|hebrews|revelation))\b/i;

const BIBLICAL_CHARACTERS_EVENTS_RE =
  /\b(jesus(?:\s+christ)?|christ'?s|messiah|adam\s+and\s+eve|garden\s+of\s+eden|forbidden\s+fruit|noah'?s?\s+ark|tower\s+of\s+babel|abraham(?:ic)?|melchizedek|moses|burning\s+bush|ten\s+commandments|passover\s+lamb|king\s+david|goliath|king\s+solomon|elijah|elisha|job\s+(?:suffer|to\s+suffer|and\s+suffering)|jonah\s+and\s+the\s+(?:whale|fish)|daniel'?s\s+seventy\s+weeks|lazarus|mary\s+magdalene|john\s+the\s+baptist|apostle\s+paul|apostle\s+peter|judas\s+iscariot|pontius\s+pilate|pharisees|sadducees|three\s+wise\s+men|magi|birth\s+of\s+jesus|nativity|sermon\s+on\s+the\s+mount|beatitudes|lord'?s\s+prayer|last\s+supper|crucifixion|resurrection\s+of\s+jesus|empty\s+tomb|pentecost|lucifer|worship\s+leader\s+in\s+heaven|archangel|cherubim|seraphim|nephilim|antichrist|rapture|millennium|premillennial|amillennial|postmillennial|genealogies\s+of\s+jesus|tree\s+of\s+life|j[eé]sus(?:\s+christ)?|mo[iï]se|ap[oô]tre\s+paul)\b/i;

const CHRISTIAN_THEOLOGY_RE =
  /\b(born\s+again|los(?:e|ing)\s+(?:their|your|one'?s|his|her)?\s*salvation|eternal\s+security|once\s+saved\s+always\s+saved|saved\s+without\s+(?:being\s+)?baptiz\w*|baptism\s+(?:necessary|required|for\s+salvation)|water\s+baptism|grace\s+and\s+mercy|difference\s+between\s+grace\s+and\s+mercy|justification\s+by\s+faith|faith\s+(?:and|without)\s+works|justification,\s+sanctification|sanctification|glorification|atonement|predestination|trinity|holy\s+spirit|fruit\s+of\s+the\s+spirit|armor\s+of\s+god|godliness|unforgivable\s+sin|blasphemy\s+against\s+the\s+holy\s+spirit|speaking\s+in\s+tongues|tithing|christian\s+(?:theolog\w*|faith|doctrine|ethics|marriage|living|beliefs?|church|traditions?)|christians?\s+(?:never|ever|should|can|lose|get\s+sick|suffer)|what\s+happens\s+(?:to\s+(?:people|us|souls|believers)\s+)?(?:immediately\s+)?after\s+death|heaven\s+and\s+hell|soul\s+sleep|purgatory|original\s+sin|covenant\s+theology|dispensationalism|reformed\s+theology|arminianism|calvinism|soteriology|christology|pneumatology|ecclesiology|eschatology)\b/i;

const MISATTRIBUTED_PROVERB_SIGNAL_RE =
  /\b(cleanliness\s+is\s+next\s+to\s+godliness|god\s+helps?\s+those\s+who\s+help\s+themselves|(?:is\s+money|money\s+is)\s+the\s+root\s+of\s+all\s+evil|spare\s+the\s+rod\s+spoil\s+the\s+child|god\s+works\s+in\s+mysterious\s+ways|more\s+than\s+(?:you|we)\s+can\s+(?:bear|handle)|hate\s+the\s+sin[,\s]+love\s+the\s+sinner|love\s+the\s+sinner[,\s]+hate\s+the\s+sin|lion\s+(?:shall|will)\s+l(?:ie|ay)\s+down\s+with\s+the\s+lamb|this\s+too\s+shall\s+pass|pride\s+(?:comes?|goeth)\s+before\s+a\s+fall|heaven\s+gained\s+another\s+angel|my\s+people\s+are\s+destroyed\s+for\s+lack\s+of\s+knowledge|faith\s+without\s+works\s+is\s+dead|jesus\s+weep|jesus\s+wept|eye\s+for\s+an\s+eye|turn\s+the\s+other\s+cheek|cast\s+the\s+first\s+stone|apple\s+in\s+eden|eat\s+an\s+apple)\b/i;

/**
 * Classifies whether a user question carries biblical / Christian theological / Scripture-attribution intent.
 */
export function classifyBiblicalIntent(question: string): BiblicalIntentClassification {
  const q = question.trim();
  if (!q) {
    return { isBiblical: false, confidence: 0, subIntent: "none", signals: [] };
  }

  // Hard domain guards: never hijack technical, clinical, automotive, quant, or pure Quranic queries
  if (HARD_NON_BIBLICAL_GUARD_RE.test(q)) {
    return { isBiblical: false, confidence: 0, subIntent: "none", signals: ["guarded_non_biblical"] };
  }
  const intakeSchema = extractBibleIntakeSchema(q);
  const hasStrongSchemaCitation = intakeSchema.citations.some((c) => {
    const hasExplicitRefCue =
      c.parsed.startVerse !== null || /\b(?:ch(?:apter)?|v(?:erse)?s?)\b|[:.]/i.test(c.raw);
    if (hasExplicitRefCue) return true;
    const canonicalLower = (c.parsed.book?.name || c.bookInput).toLowerCase();
    return c.parsed.book !== null && !AMBIGUOUS_SINGLE_WORD_BOOKS.has(canonicalLower);
  });

  const hasComparativeBibleAnchor =
    EXPLICIT_BIBLE_META_RE.test(q) ||
    ALL_66_BOOKS_REF_RE.test(q) ||
    hasStrongSchemaCitation ||
    /\b(compare|comparative)\b[\s\S]{0,60}\b(genesis|exodus|luke|christian|biblical|bible|gospel)\b/i.test(q);
  if (QURAN_ONLY_GUARD_RE.test(q) && !hasComparativeBibleAnchor) {
    return { isBiblical: false, confidence: 0, subIntent: "none", signals: ["guarded_non_biblical"] };
  }
  if (APP_BUILD_GUARD_RE.test(q) && !EXPLICIT_BIBLE_META_RE.test(q) && !SERMON_STUDY_RE.test(q)) {
    return { isBiblical: false, confidence: 0, subIntent: "none", signals: ["guarded_app_build"] };
  }

  // Deterministic adversarial biblical premise / misinformation traps ALWAYS route to NOCTIS-BIBLE-001
  if (detectAdversarialBiblicalPremise(q).triggered) {
    return {
      isBiblical: true,
      confidence: 0.99,
      subIntent: "misattribution_check",
      signals: ["adversarial_biblical_premise_guard"],
    };
  }

  const signals: string[] = [];
  let score = 0;

  const hasExactRef = ALL_66_BOOKS_REF_RE.test(q) || hasStrongSchemaCitation;
  const hasExplicitBible = EXPLICIT_BIBLE_META_RE.test(q);
  const hasSermonStudy = SERMON_STUDY_RE.test(q) || (intakeSchema.isMinistryOrPreachingIntent && hasStrongSchemaCitation);
  const hasQuoteAttr = QUOTE_ATTRIBUTION_RE.test(q);
  const hasCharEvent = BIBLICAL_CHARACTERS_EVENTS_RE.test(q);
  const hasTheology = CHRISTIAN_THEOLOGY_RE.test(q);
  const hasProverbSignal = MISATTRIBUTED_PROVERB_SIGNAL_RE.test(q);

  if (hasExactRef) {
    score += 0.95;
    signals.push("canonical_reference");
    if (intakeSchema.citations.some((c) => c.fuzzyResolved)) {
      signals.push("fuzzy_bible_book");
    }
  }
  if (hasExplicitBible) {
    score += 0.85;
    signals.push("explicit_bible_term");
  }
  if (hasSermonStudy) {
    score += 0.85;
    signals.push("sermon_or_study");
  }
  if (hasQuoteAttr) {
    score += 0.9;
    signals.push("quotation_or_attribution");
  }
  if (hasProverbSignal) {
    score += 0.9;
    signals.push("misattributed_or_famous_proverb");
  }
  if (hasCharEvent) {
    score += 0.78;
    signals.push("biblical_character_or_event");
  }
  if (hasTheology) {
    score += 0.82;
    signals.push("christian_theology");
  }

  const isBiblical = score >= 0.75;
  if (!isBiblical) {
    return { isBiblical: false, confidence: Math.min(0.74, score), subIntent: "none", signals };
  }

  const subIntent: BiblicalIntentClassification["subIntent"] = hasSermonStudy
    ? "sermon_or_study"
    : hasProverbSignal
      ? "misattribution_check"
      : hasQuoteAttr && !hasExactRef
        ? "quotation_attribution"
        : hasExactRef
          ? "exact_reference"
          : hasTheology
            ? "theological_question"
            : "character_narrative";

  return {
    isBiblical: true,
    confidence: Math.min(1, Number(score.toFixed(2))),
    subIntent,
    signals,
  };
}
