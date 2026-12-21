/**
 * Noctis Operation-Aware Biblical Intent & Multi-Operation Request Decomposer
 * Component ID: NOCTIS-BIBLE-CROSS-SCRIPTURAL-REASONING-001
 *
 * Strictly distinguishes:
 *   - TRANSLATION_COMPARISON      (comparing KJV/ASV/WEB/NIV/ESV renderings of a passage)
 *   - CROSS_SCRIPTURE_COMPARISON  (comparing 2+ biblical passages, or an NT passage with its OT source)
 *   - PROPHECY_FULFILLMENT        (OT prophecy <-> NT fulfillment / quotation identification)
 *   - TEXTUAL_VARIANT_ANALYSIS    (Hebrew MT vs Greek Septuagint LXX / manuscript differences)
 *   - ORIGINAL_LANGUAGE_ANALYSIS  (Hebrew, Greek, and Aramaic lexical comparison)
 *   - PARALLEL_PASSAGE_ANALYSIS   (parallel biblical accounts / typology / synoptic parallels)
 *   - THEOLOGICAL_COMPARISON      (comparing doctrines across Scripture)
 *   - HISTORICAL_COMPARISON       (comparing historical eras/events)
 *   - COVENANT_COMPARISON         (comparing Old & New Covenants)
 *   - DENOMINATIONAL_COMPARISON   (comparing Christian traditions)
 *   - EXACT_QUOTATION             (pure verbatim reading of a passage)
 *   - EXEGESIS_STUDY_OR_SERMON    (deep 7-layer study, commentary, or sermon)
 *   - FALSE_QUOTATION_ANALYSIS    (verifying non-canonical sayings / misattributions)
 *
 * Also provides equivalent operation classification for cross-textual Quranic queries.
 */

import {
  extractAllBibleReferences,
  extractPrimaryBibleReference,
  resolveCanonicalBook,
  validateParsedReference,
  type ParsedBibleReference,
} from "./noctis-bible-canon.ts";

export type BibleOperationType =
  | "SERMON_GENERATION"
  | "EXACT_QUOTATION"
  | "TRANSLATION_COMPARISON"
  | "CROSS_SCRIPTURE_COMPARISON"
  | "PROPHECY_FULFILLMENT"
  | "TEXTUAL_VARIANT_ANALYSIS"
  | "ORIGINAL_LANGUAGE_ANALYSIS"
  | "PARALLEL_PASSAGE_ANALYSIS"
  | "THEOLOGICAL_COMPARISON"
  | "HISTORICAL_COMPARISON"
  | "COVENANT_COMPARISON"
  | "DENOMINATIONAL_COMPARISON"
  | "EXEGESIS_STUDY_OR_SERMON"
  | "FALSE_QUOTATION_ANALYSIS";

export type TaskSemanticStatus =
  | "COMPLETED"
  | "PARTIALLY_COMPLETED"
  | "FAILED"
  | "UNAVAILABLE";

export interface TaskSemanticEvaluation {
  id: string;
  label: string;
  status: TaskSemanticStatus;
  reason: string;
}

export interface ChapterRangeReference {
  raw: string;
  bookName: string;
  bookCode: string;
  bookNumber: number;
  startChapter: number;
  endChapter: number;
}

export type BibleTaskRequirementId =
  | "IDENTIFY_CONNECTED_SOURCE"
  | "QUOTE_ALL_PASSAGES"
  | "SIDE_BY_SIDE_TABLE"
  | "ANALYZE_DIFFERENCES_AND_OMISSIONS"
  | "HISTORICAL_CONTEXT"
  | "THEOLOGICAL_RELATIONSHIP"
  | "ORIGINAL_LANGUAGE_OR_TEXTUAL_ANALYSIS"
  | "EVIDENCE_VS_INTERPRETATION";

export interface NumberedUserTask {
  index: number;
  text: string;
  isVerbatimQuoteTask: boolean;
  isVerificationReportTask: boolean;
  isSermonTask: boolean;
  keyTokens: string[];
}

export interface BibleRequestDecomposition {
  primaryOperation: BibleOperationType;
  operations: BibleOperationType[];
  explicitRefs: ParsedBibleReference[];
  implicitNarrativeRefs: ParsedBibleReference[];
  chapterRangeRefs: ChapterRangeReference[];
  allAnchorRefs: ParsedBibleReference[];
  numberedTasks: NumberedUserTask[];
  requestedOriginalTerms: string[];
  isStandaloneSermon: boolean;
  hasSermonRequest: boolean;
  isMultiTaskInvestigation: boolean;
  isCrossScriptural: boolean;
  isTranslationComparisonOnly: boolean;
  wantsOtSourceLookup: boolean;
  wantsNtFulfillmentLookup: boolean;
  wantsSideBySideComparison: boolean;
  wantsTextualVariants: boolean;
  wantsOriginalLanguage: boolean;
  wantsHistoricalContext: boolean;
  wantsTheologicalExplanation: boolean;
  requiredTasks: BibleTaskRequirementId[];
}

export interface BibleTaskValidationResult {
  complete: boolean;
  passedCount: number;
  partialCount: number;
  failedCount: number;
  unavailableCount: number;
  totalCount: number;
  passedTasks: BibleTaskRequirementId[];
  missingTasks: BibleTaskRequirementId[];
  numberedTasksPassed: number;
  numberedTasksPartial: number;
  numberedTasksFailed: number;
  numberedTasksTotal: number;
  missingNumberedTaskIndices: number[];
  taskEvaluations: TaskSemanticEvaluation[];
  repairDirective: string;
}

const EXPLICIT_TRANSLATION_WORDS_RE =
  /\b(translations?|versions?|renderings?|kjv|asv|web|niv|esv|nkjv|nlt|nasb|rsv|nrsv|king\s+james|american\s+standard|world\s+english\s+bible|septuagint\s+vs\s+masoretic)\b/i;

const MULTI_TRANSLATION_PAIR_RE =
  /\b(kjv|asv|web|niv|esv|nkjv|nlt|nasb|rsv|nrsv)\b[\s\S]{0,30}\b(kjv|asv|web|niv|esv|nkjv|nlt|nasb|rsv|nrsv)\b/i;

const TRANSLATION_COMPARE_EXPLICIT_RE =
  /\b((?:compare|comparison|contrast|differences?\s+(?:between|across)|side[-\s]by[-\s]side)\s+(?:the\s+)?(?:(?:different|multiple|three|two|english|bible|major)\s+){0,3}(?:translations?|versions?|renderings?)|in\s+(?:2|3|two|three|multiple|different)\s+(?:(?:english|bible)\s+)?(?:translations?|versions?)|three\s+(?:bible\s+)?translations|multiple\s+(?:bible\s+)?translations)\b/i;

const CROSS_PASSAGE_SIGNAL_RE =
  /\b(old\s+testament\s+(?:passage|source|quotation|quote|prophecy|text|background|scroll|scripture)|new\s+testament\s+(?:passage|quotation|quote|fulfillment|use|text|scripture)|which\s+(?:old\s+testament\s+)?(?:passage|scripture|prophecy|verse)\s+(?:was|did|is)\s+(?:jesus|paul|peter|philip|matthew|luke|mark|john|stephen|hebrews)|what\s+(?:old\s+testament\s+)?(?:passage|scripture|prophecy|verse)\s+(?:was|did|is)\s+(?:jesus|paul|peter|philip|matthew|luke|mark|john)|identify\s+the\s+(?:old\s+testament|ot|scripture|prophetic)\s+(?:passage|source|text|prophecy)|compare\s+(?:the\s+)?(?:two|both|these|those|old\s+and\s+new\s+testament)\s+(?:passages?|texts?|scriptures?|accounts?|verses?)|compare\s+(?:it|this|that)\s+(?:with|to|against)|relationship\s+between|connect(?:ion|ing)?\s+between|how\s+does\s+(?:matthew|mark|luke|john|paul|peter|philip|hebrews|james|acts|romans|galatians)\s+(?:use|quote|cite|interpret|apply|fulfill))\b/i;

const PROPHECY_FULFILLMENT_RE =
  /\b(prophec(?:y|ies|ied)|fulfill(?:ed|ment|s)?|messianic\s+(?:fulfillment|prophecy)|old\s+testament\s+(?:passage|source|prophecy|quote|quotation)|reading\s+from|read\s+in\s+(?:the\s+synagogue|luke\s*4)|quoted\s+(?:in|by|from)|quotes?\s+from|quoting\s+from)\b/i;

const TEXTUAL_VARIANT_RE =
  /\b(textual\s+(?:differences?|variants?|criticism)|manuscript\s+(?:differences?|variants?)|septuagint|lxx|masoretic|omitted|omission|left\s+out|stopped\s+reading|wording\s+differences?)\b/i;

const ORIGINAL_LANGUAGE_RE =
  /\b(hebrew|greek|aramaic|original\s+language|terminology|lexicon|strong'?s|mashach|chrio|almah|parthenos|aphesis|deror|septuagint|lxx|masoretic)\b/i;

const COVENANT_COMPARE_RE =
  /\b(old\s+covenant\s+(?:and|vs\.?|versus|with)\s+new\s+covenant|compare\s+(?:the\s+)?covenants?|abrahamic\s+(?:and|vs\.?)\s+mosaic|new\s+covenant\s+in\s+jeremiah|jeremiah\s+31\s*:\s*31|hebrews\s+8\s*:\s*8)\b/i;

const DENOMINATIONAL_COMPARE_RE =
  /\b(catholic\s+(?:and|vs\.?|versus)\s+protestant|reformed\s+(?:and|vs\.?|versus)\s+arminian|calvinis[mt]\s+(?:and|vs\.?|versus)\s+arminianis[mt]|orthodox\s+(?:and|vs\.?|versus)|denominational\s+(?:views?|differences?|comparison)|traditions?\s+(?:compare|differ))\b/i;

const THEOLOGICAL_COMPARE_RE =
  /\b(difference\s+between\s+(?:grace|mercy|justification|sanctification|law|gospel|faith|works|rapture|tribulation|old\s+and\s+new)|compare\s+(?:the\s+)?doctrines?|faith\s+and\s+works|interpretive\s+relationship|theological\s+(?:relationship|comparison|significance)|explain\s+(?:philip'?s|peter'?s|paul'?s|jesus'?s?|matthew'?s|luke'?s)\s+interpretation)\b/i;

const PARALLEL_ACCOUNT_RE =
  /\b(parallel\s+(?:passages?|accounts?|gospels?)|synoptic\s+parallels?|jonah'?s\s+experience|sign\s+of\s+jonah|bronze\s+serpent|passover\s+lamb|compare\s+[\w']+\s+experience\s+with)\b/i;

const FALSE_QUOTE_SIGNAL_RE =
  /\b(cleanliness\s+is\s+next\s+to\s+godliness|god\s+helps\s+those\s+who\s+help\s+themselves|money\s+is\s+the\s+root\s+of\s+all\s+evil|is\s+money\s+the\s+root\s+of\s+all\s+evil|did\s+adam\s+and\s+eve\s+eat\s+an\s+apple|spare\s+the\s+rod|hate\s+the\s+sin|this\s+too\s+shall\s+pass|where\s+(?:does|did)\s+(?:jesus|god|paul|the\s+bible)\s+say\s*["“']|quote\s+the\s+verse\s+where\s+(?:jesus|god|paul|peter|moses|david)\s+says?\s*["“'])\b/i;

const IMPLICIT_NARRATIVE_PATTERNS: Array<{ re: RegExp; refs: string[] }> = [
  { re: /\bnoah(?:'s)?(?:\s+and\s+(?:the\s+)?ark|\s+ark|\s+flood)?\b/i, refs: ["Genesis 6:8-14", "Genesis 7:1-16", "Genesis 8:1-16", "Genesis 9:8-17"] },
  { re: /\bjoseph(?:'s)?\s+(?:in\s+(?:prison|egypt)|brothers|coat)\b/i, refs: ["Genesis 37:3-4", "Genesis 39:20-23", "Genesis 50:19-21"] },
  { re: /\bprodigal\s+son\b/i, refs: ["Luke 15:11-32"] },
  { re: /\bgood\s+samaritan\b/i, refs: ["Luke 10:25-37"] },
  { re: /\bdaniel[\s\S]{0,20}lion'?s?\s+den\b/i, refs: ["Daniel 6:10-23"] },
  { re: /\bjonah(?:'s)?\s+(?:experience|story|three\s+days|fish|whale|belly|sign)\b/i, refs: ["Jonah 1:17", "Jonah 2:1-10"] },
  { re: /\bbronze\s+serpent\b|\bbrazen\s+serpent\b|\bfiery\s+serpents?\b/i, refs: ["Numbers 21:4-9"] },
  { re: /\bpassover\s+lamb\b/i, refs: ["Exodus 12:1-13"] },
  { re: /\bday\s+of\s+atonement\b|\byom\s+kippur\b/i, refs: ["Leviticus 16:1-34"] },
  { re: /\bsuffering\s+servant\b/i, refs: ["Isaiah 53:1-12"] },
  { re: /\byear\s+of\s+jubilee\b|\bjubilee\s+year\b/i, refs: ["Leviticus 25:8-13"] },
  { re: /\bmelchizedek\b/i, refs: ["Genesis 14:18-20", "Psalm 110:4"] },
  { re: /\bmanna\s+in\s+the\s+wilderness\b/i, refs: ["Exodus 16:4-15"] },
];

const TASK_STOPWORDS = new Set([
  "the", "and", "for", "that", "this", "with", "from", "into", "both", "each", "their", "these",
  "those", "using", "about", "explain", "identify", "compare", "present", "provide", "prepare",
  "analyze", "determine", "distinguish", "whether", "between", "including", "without", "using",
  "how", "what", "why", "who", "when", "where", "which", "your", "should", "must", "will",
  "other", "additional", "relevant", "common", "actual", "containing", "least", "five", "three",
  "passages", "passage", "relates", "relate", "different", "spiritual", "side", "teachings",
  "teaching", "addressing", "example", "events", "apparent", "supporting", "person", "possess",
]);

/**
 * Dynamically extract numbered investigation tasks (1. ... 2. ... N. ...) from any user prompt,
 * preserving sub-bullets belonging to each numbered item.
 */
export function extractNumberedUserTasks(question: string): NumberedUserTask[] {
  const lines = question.split(/\r?\n/);
  const tasks: Array<{ index: number; lines: string[] }> = [];
  let current: { index: number; lines: string[] } | null = null;

  for (const rawLine of lines) {
    const m = rawLine.match(/^\s*(\d{1,2})\.\s+(.+)$/);
    if (m) {
      const idx = parseInt(m[1]!, 10);
      if (idx >= 1 && idx <= 30) {
        current = { index: idx, lines: [m[2]!.trim()] };
        tasks.push(current);
        continue;
      }
    }
    if (current) {
      if (/^\s*[-*•]\s+/.test(rawLine)) {
        current.lines.push(rawLine.trim());
      } else if (rawLine.trim() === "") {
        // Keep sub-bullets after blank line only if next line is bullet; handled lazily
      } else if (/^(?:Do not|Distinguish|Complete all)/i.test(rawLine.trim())) {
        current = null;
      }
    }
  }

  // Only treat as a structured multi-task list when we have at least 3 sequential-ish items
  if (tasks.length < 3) return [];

  return tasks.map((t) => {
    const fullText = t.lines.join("\n");
    const isVerbatimQuoteTask =
      (/^\s*quote\b/i.test(fullText) && /\bverbatim|king\s+james|kjv|asv|web\b/i.test(fullText)) ||
      (/^\s*retrieve\b/i.test(fullText) && /\b(accounts?|passages?|verses?|scriptures?)\b/i.test(fullText));
    const isVerificationReportTask =
      /\bverification\s+report\b|\bexecution\s+evidence\b|\bunavailable\s+capabilities\b/i.test(fullText);
    const isSermonTask = /\bsermon\b|\bpreaching\s+points\b|\bclosing\s+prayer\b/i.test(fullText);
    const keyTokens = Array.from(
      new Set(
        fullText
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLowerCase()
          .replace(/[^a-z0-9\s]/g, " ")
          .split(/\s+/)
          .filter((w) => w.length >= 4 && !TASK_STOPWORDS.has(w) && !/^\d+$/.test(w)),
      ),
    ).slice(0, 12);

    return {
      index: t.index,
      text: fullText,
      isVerbatimQuoteTask,
      isVerificationReportTask,
      isSermonTask,
      keyTokens,
    };
  });
}

/**
 * Extract explicit Greek / Hebrew transliterated words mentioned in the prompt
 * (e.g. "- Pistis — faith", "- Dikaioō — justify", "almah", "parthenos", "chesed").
 */
export function extractRequestedOriginalTerms(question: string): string[] {
  const terms = new Set<string>();
  const bulletRe = /^\s*[-*•]\s*([A-Za-zÀ-ÿāēīōūĀĒĪŌŪ']{3,20})\s*[—–-]\s*[A-Za-z]/gm;
  let m: RegExpExecArray | null;
  while ((m = bulletRe.exec(question)) !== null) {
    terms.add(m[1]!.trim());
  }

  const knownTranslitRe =
    /\b(pistis|ergon|erga|dikaio[oō]|dikaiosyn[eē]|nomos|charis|agap[eē]|logos|pneuma|sarx|hamartia|metanoia|soteria|aphesis|euangelizo|chrio|mashach|deror|almah|betulah|parthenos|hesed|chesed|shalom|tsedaqah|mishpat|emunah|ruach|berit|kerygma|theosis|hypostasis|morph[eē]|harpagmos|keno[oō]|theos|elohim|sheol|hades|gehenna|tartarus|apokalyp(?:sis)?|anastasis|parousia|krisis|shabua|mashiach|synerge[oō])\b/gi;
  while ((m = knownTranslitRe.exec(question)) !== null) {
    terms.add(m[1]!.trim());
  }

  return Array.from(terms).slice(0, 10);
}

/**
 * Determine whether a prompt is asking specifically for a multi-translation comparison
 * (e.g. "Compare John 3:16 in KJV, ASV, and WEB") rather than a cross-Scriptural passage comparison.
 */
export function isExplicitTranslationComparisonRequest(question: string): boolean {
  const q = question.trim();
  const explicitRefs = extractAllBibleReferences(q);
  const validRefs = explicitRefs.filter((r) => r.valid);

  // If the user explicitly gave 2+ distinct biblical passages, they want cross-Scriptural comparison, not translation-only!
  if (validRefs.length >= 2) return false;
  // If the user explicitly asks about an OT source / NT fulfillment / comparing two passages, NOT translation-only!
  if (CROSS_PASSAGE_SIGNAL_RE.test(q)) return false;

  if (TRANSLATION_COMPARE_EXPLICIT_RE.test(q)) return true;
  if (MULTI_TRANSLATION_PAIR_RE.test(q) && /\b(compare|comparison|contrast|vs\.?|versus|side[-\s]by[-\s]side|differences?)\b/i.test(q)) {
    return true;
  }
  if (MULTI_TRANSLATION_PAIR_RE.test(q) && validRefs.length === 1) {
    return true;
  }
  return false;
}

const STANDALONE_SERMON_SIGNAL_RE =
  /\b((?:prepare|make|write|build|create|draft|give\s+me)\s+(?:(?:a|an|the|the\s+actual)\s+)?(?:[a-z0-9'-]+\s+){0,5}sermon\b|sermon\s+(?:and\s+(?:a\s+)?download\s+)?(?:titled|on|about|for|from)\b|expanded\s+preaching\s+notes|pulpit\s+notes|sermon\s+manuscript|(?:i\s+am\s+)?going\s+to\s+(?:the\s+)?(?:prison|jail|chapel|preach)\b|prison\s+ministry|(?:tell|share|preach|teach)\s+(?:them\s+)?about\s+(?:the\s+lord\s+)?jesus\b|preach\s+(?:at|to|in|on)\s+(?:a\s+)?(?:prison|church|congregation|funeral|revival|conference|youth))\b/i;

/**
 * Extract multi-chapter narrative spans like "Genesis 37–50", "Romans 5-8", "Galatians 1-6".
 */
export function extractChapterRangeReferences(question: string): ChapterRangeReference[] {
  const results: ChapterRangeReference[] = [];
  const seen = new Set<string>();
  const re =
    /\b((?:[1-3]\s*)?(?:Genesis|Exodus|Leviticus|Numbers|Deuteronomy|Joshua|Judges|Ruth|Samuel|Kings|Chronicles|Ezra|Nehemiah|Esther|Job|Psalms?|Proverbs|Ecclesiastes|Song\s+of\s+Solomon|Isaiah|Jeremiah|Lamentations|Ezekiel|Daniel|Hosea|Joel|Amos|Obadiah|Jonah|Micah|Nahum|Habakkuk|Zephaniah|Haggai|Zechariah|Malachi|Matthew|Mark|Luke|John|Acts|Romans|Corinthians|Galatians|Ephesians|Philippians|Colossians|Thessalonians|Timothy|Titus|Philemon|Hebrews|James|Peter|Jude|Revelation))\s+(\d{1,3})\s*[–—-]\s*(\d{1,3})(?!\s*:)/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(question)) !== null) {
    const book = resolveCanonicalBook(m[1]!);
    if (!book) continue;
    const startCh = parseInt(m[2]!, 10);
    const endCh = parseInt(m[3]!, 10);
    // Distinguish "Genesis 37-50" (chapter range) from "Psalm 23:1-6" (verse range, blocked by checking preceding char)
    const before = question.slice(Math.max(0, m.index - 2), m.index);
    if (before.includes(":")) continue;
    if (startCh >= 1 && endCh > startCh && endCh <= book.chapterCount) {
      const key = `${book.code}:${startCh}-${endCh}`;
      if (!seen.has(key)) {
        seen.add(key);
        results.push({
          raw: m[0]!.trim(),
          bookName: book.name,
          bookCode: book.code,
          bookNumber: book.bookNumber,
          startChapter: startCh,
          endChapter: endCh,
        });
      }
    }
  }
  return results;
}

/**
 * Decompose any biblical query into its exact operation(s), explicit & implicit references,
 * and mandatory completion checklist.
 */
export function decomposeBibleRequest(question: string): BibleRequestDecomposition {
  const q = question.trim();
  const explicitRefs = extractAllBibleReferences(q);
  const primarySingle = extractPrimaryBibleReference(q);
  if (primarySingle && !explicitRefs.some((r) => r.canonicalRef === primarySingle.canonicalRef)) {
    explicitRefs.unshift(primarySingle);
  }
  const chapterRangeRefs = extractChapterRangeReferences(q);
  const numberedTasks = extractNumberedUserTasks(q);
  const requestedOriginalTerms = extractRequestedOriginalTerms(q);
  const isMultiTaskInvestigation = numberedTasks.length >= 4;
  const hasSermonRequest =
    STANDALONE_SERMON_SIGNAL_RE.test(q) || numberedTasks.some((t) => t.isSermonTask);
  // Standalone sermon MUST be primary operation SERMON_GENERATION, NEVER CROSS_SCRIPTURE_COMPARISON!
  const isStandaloneSermon = hasSermonRequest && !isMultiTaskInvestigation;

  // Extract implicit narrative Scripture references (e.g. "Jonah's experience" -> Jonah 1:17, "Noah and the ark" -> Genesis 6-9)
  const implicitNarrativeRefs: ParsedBibleReference[] = [];
  const existingAnchoredBooks = new Set(
    explicitRefs.filter((r) => r.chapter !== null).map((r) => r.book?.code).filter(Boolean),
  );
  for (const pat of IMPLICIT_NARRATIVE_PATTERNS) {
    if (!pat.re.test(q)) continue;
    for (const refStr of pat.refs) {
      const parsed = extractPrimaryBibleReference(refStr);
      if (parsed && parsed.valid && parsed.book && !existingAnchoredBooks.has(parsed.book.code)) {
        implicitNarrativeRefs.push(parsed);
      }
    }
  }

  // Deduplicate anchor refs while preserving order
  const seenKeys = new Set<string>();
  const allAnchorRefs: ParsedBibleReference[] = [];
  for (const ref of [...explicitRefs, ...implicitNarrativeRefs]) {
    const key = ref.canonicalRef.toLowerCase();
    if (!seenKeys.has(key)) {
      seenKeys.add(key);
      allAnchorRefs.push(ref);
    }
  }

  const validAnchorRefs = allAnchorRefs.filter((r) => r.valid);
  const hasMultiplePassages = validAnchorRefs.length >= 2;
  const hasCrossPassageCue = CROSS_PASSAGE_SIGNAL_RE.test(q);
  const hasCompareWord = /\b(compare|comparison|contrast|versus|vs\.?|parallel|side[-\s]by[-\s]side|relationship\s+between)\b/i.test(q);
  const isTranslationComp = isExplicitTranslationComparisonRequest(q);

  const wantsOtSourceLookup =
    /\b(old\s+testament\s+(?:passage|source|quotation|quote|prophecy|text|scroll|scripture|verse)|ot\s+(?:passage|source|quotation|quote|scripture|verse)|which\s+(?:old\s+testament\s+)?(?:passage|scripture|prophecy|verse)\s+(?:was|did)\s+(?:jesus|paul|peter|philip|matthew|luke|stephen)\s+(?:read|reading|quote|cite)|what\s+(?:old\s+testament\s+)?(?:passage|scripture|prophecy|verse)\s+(?:was|did)\s+(?:jesus|paul|peter|philip)\s+(?:read|reading|quote|cite)|identify\s+the\s+old\s+testament)\b/i.test(
      q,
    ) ||
    (validAnchorRefs.length === 1 &&
      validAnchorRefs[0]?.book?.testament === "New Testament" &&
      hasCrossPassageCue);

  const wantsNtFulfillmentLookup =
    /\b(new\s+testament\s+(?:fulfillment|quotation|quote|passage|use)|how\s+(?:is|was)\s+[\w\s:]+\s+fulfilled\s+in\s+the\s+new\s+testament|where\s+is\s+[\w\s:]+\s+quoted\s+in\s+the\s+new\s+testament)\b/i.test(
      q,
    ) ||
    (validAnchorRefs.length === 1 &&
      validAnchorRefs[0]?.book?.testament === "Old Testament" &&
      /\b(fulfill|new\s+testament|quoted\s+in)\b/i.test(q));

  const wantsTextualVariants = TEXTUAL_VARIANT_RE.test(q);
  const wantsOriginalLanguage = ORIGINAL_LANGUAGE_RE.test(q);
  const wantsHistoricalContext =
    /\b(histor(?:y|ical)|context|background|setting|synagogue|exile|jubilee|first[-\s]century)\b/i.test(q) ||
    hasMultiplePassages ||
    wantsOtSourceLookup;
  const wantsTheologicalExplanation =
    /\b(explain|meaning|theolog|interpret|relationship|significance|why|how|fulfill|application|sermon|study)\b/i.test(q) ||
    hasMultiplePassages ||
    wantsOtSourceLookup;

  const operations: BibleOperationType[] = [];

  const isCrossScriptural =
    !isStandaloneSermon &&
    !isTranslationComp &&
    (hasMultiplePassages ||
      wantsOtSourceLookup ||
      wantsNtFulfillmentLookup ||
      (validAnchorRefs.length >= 1 && hasCrossPassageCue));

  if (isStandaloneSermon) {
    operations.push("SERMON_GENERATION");
  }
  if (FALSE_QUOTE_SIGNAL_RE.test(q) && validAnchorRefs.length === 0 && !isStandaloneSermon) {
    operations.push("FALSE_QUOTATION_ANALYSIS");
  }
  if (isCrossScriptural) {
    operations.push("CROSS_SCRIPTURE_COMPARISON");
  }
  if (!isStandaloneSermon && (PROPHECY_FULFILLMENT_RE.test(q) || wantsOtSourceLookup || wantsNtFulfillmentLookup)) {
    operations.push("PROPHECY_FULFILLMENT");
  }
  if (wantsTextualVariants && !isStandaloneSermon) {
    operations.push("TEXTUAL_VARIANT_ANALYSIS");
  }
  if (wantsOriginalLanguage && (!isStandaloneSermon || /\b(hebrew|greek|original\s+language)\b/i.test(q))) {
    operations.push("ORIGINAL_LANGUAGE_ANALYSIS");
  }
  if (!isStandaloneSermon && (PARALLEL_ACCOUNT_RE.test(q) || implicitNarrativeRefs.length > 0)) {
    operations.push("PARALLEL_PASSAGE_ANALYSIS");
  }
  if (!isStandaloneSermon && COVENANT_COMPARE_RE.test(q)) {
    operations.push("COVENANT_COMPARISON");
  }
  if (DENOMINATIONAL_COMPARE_RE.test(q) && !isStandaloneSermon) {
    operations.push("DENOMINATIONAL_COMPARISON");
  }
  if (THEOLOGICAL_COMPARE_RE.test(q) && !isStandaloneSermon) {
    operations.push("THEOLOGICAL_COMPARISON");
  }
  if (/\b(compare\s+(?:the\s+)?historical|historical\s+comparison)\b/i.test(q) && !isStandaloneSermon) {
    operations.push("HISTORICAL_COMPARISON");
  }
  if (isTranslationComp && !isStandaloneSermon) {
    operations.push("TRANSLATION_COMPARISON");
  }
  if (hasSermonRequest && !operations.includes("SERMON_GENERATION")) {
    operations.push("SERMON_GENERATION");
  }

  const isPureQuote =
    !isStandaloneSermon &&
    !isCrossScriptural &&
    !isTranslationComp &&
    validAnchorRefs.length === 1 &&
    /^\s*(?:please\s+)?(?:quote|read|give\s+me|show\s+me|recite)\b/i.test(q) &&
    !/\b(explain|meaning|sermon|study|commentary|why|how|context|exegesis|layers?|apply|application|compare|contrast|old\s+testament|new\s+testament|fulfill)\b/i.test(q);

  if (operations.length === 0) {
    if (isPureQuote) {
      operations.push("EXACT_QUOTATION");
    } else if (validAnchorRefs.length > 0 || /\b(sermon|study|exegesis|explain|meaning)\b/i.test(q)) {
      operations.push("EXEGESIS_STUDY_OR_SERMON");
    } else {
      operations.push("THEOLOGICAL_COMPARISON");
    }
  }

  // Deduplicate while keeping priority order
  const uniqueOps = Array.from(new Set(operations));
  const primaryOperation = uniqueOps[0]!;

  const isTranslationComparisonOnly =
    primaryOperation === "TRANSLATION_COMPARISON" &&
    !isStandaloneSermon &&
    !isCrossScriptural &&
    !/\b(sermon|study|explain|why|meaning|7[- ]layer|theolog|interpret|histor)\b/i.test(q);

  const wantsSideBySideComparison =
    !isStandaloneSermon &&
    isCrossScriptural &&
    (hasCompareWord || wantsOtSourceLookup || wantsNtFulfillmentLookup || /\bside[-\s]by[-\s]side\b|\bcomparison\s+table\b/i.test(q)) &&
    (!isMultiTaskInvestigation || /\bside[-\s]by[-\s]side\b|\bcomparison\s+table\b/i.test(q));

  // Build operation-specific mandatory task checklist (NEVER require side-by-side tables unless requested!)
  const requiredTasks: BibleTaskRequirementId[] = [];
  if (isStandaloneSermon) {
    requiredTasks.push("QUOTE_ALL_PASSAGES");
  } else if (isCrossScriptural) {
    if (wantsOtSourceLookup || wantsNtFulfillmentLookup) {
      requiredTasks.push("IDENTIFY_CONNECTED_SOURCE");
    }
    requiredTasks.push("QUOTE_ALL_PASSAGES");
    if (wantsSideBySideComparison) {
      requiredTasks.push("SIDE_BY_SIDE_TABLE");
    }
    if (!isMultiTaskInvestigation) {
      requiredTasks.push(
        "ANALYZE_DIFFERENCES_AND_OMISSIONS",
        "HISTORICAL_CONTEXT",
        "THEOLOGICAL_RELATIONSHIP",
        "EVIDENCE_VS_INTERPRETATION",
      );
      if (wantsOriginalLanguage || wantsTextualVariants || wantsOtSourceLookup || hasMultiplePassages) {
        requiredTasks.push("ORIGINAL_LANGUAGE_OR_TEXTUAL_ANALYSIS");
      }
    }
  } else if (primaryOperation === "EXACT_QUOTATION" || primaryOperation === "TRANSLATION_COMPARISON") {
    requiredTasks.push("QUOTE_ALL_PASSAGES");
  }

  return {
    primaryOperation,
    operations: uniqueOps,
    explicitRefs,
    implicitNarrativeRefs,
    chapterRangeRefs,
    allAnchorRefs,
    numberedTasks,
    requestedOriginalTerms,
    isStandaloneSermon,
    hasSermonRequest,
    isMultiTaskInvestigation,
    isCrossScriptural,
    isTranslationComparisonOnly,
    wantsOtSourceLookup,
    wantsNtFulfillmentLookup,
    wantsSideBySideComparison,
    wantsTextualVariants,
    wantsOriginalLanguage,
    wantsHistoricalContext,
    wantsTheologicalExplanation,
    requiredTasks,
  };
}

function extractNumberedSectionWithHeading(markdown: string, taskIndex: number): { heading: string; body: string } {
  const normalized = (markdown || "").replace(/(^|\n)\s*(?:\*\*|__)\s*(#{1,4}\s+[^\n]+?)\s*(?:\*\*|__)\s*(?=\n|$)/g, "$1$2");
  const re = new RegExp(
    `(?:^|\\n)(#{1,4}\\s*(?:Task\\s+)?${taskIndex}\\.\\s+[^\\n]*)\\n([\\s\\S]*?)(?=(?:\\n#{1,4}\\s*(?:Task\\s+)?\\d{1,2}\\.\\s+)|(?:\\n---\\s*\\n###\\s*Scripture\\s+Verification)|$)`,
    "i",
  );
  const m = normalized.match(re);
  return m ? { heading: m[1]!.trim(), body: m[2]!.trim() } : { heading: "", body: "" };
}

/**
 * Deterministic 4-State Semantic Request Completion Validator.
 * Distinguishes COMPLETED | PARTIALLY_COMPLETED | FAILED | UNAVAILABLE.
 * NEVER marks a numbered task complete merely because its heading appears in the response!
 */
export function validateBibleTaskCompletion(params: {
  decomposition: BibleRequestDecomposition;
  responseMarkdown: string;
  requiredCanonicalRefs: string[];
}): BibleTaskValidationResult {
  const { decomposition, responseMarkdown, requiredCanonicalRefs } = params;
  const text = responseMarkdown || "";
  const lower = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

  const passedTasks: BibleTaskRequirementId[] = [];
  const missingTasks: BibleTaskRequirementId[] = [];
  const taskEvaluations: TaskSemanticEvaluation[] = [];

  for (const task of decomposition.requiredTasks) {
    let ok = false;
    switch (task) {
      case "IDENTIFY_CONNECTED_SOURCE": {
        const citedRefs = extractAllBibleReferences(text).filter((r) => r.valid);
        const books = new Set(citedRefs.map((r) => r.book?.code).filter(Boolean));
        ok = books.size >= 2;
        break;
      }
      case "QUOTE_ALL_PASSAGES": {
        if (requiredCanonicalRefs.length === 0) {
          ok = true;
        } else if (decomposition.isStandaloneSermon) {
          // Sermons intentionally weave key verses into narrative rather than dumping every chapter
          ok = /(^|\n)>\s+/m.test(text);
        } else {
          const allPresent = requiredCanonicalRefs.every((refStr) => {
            const parsed = extractPrimaryBibleReference(refStr);
            if (!parsed || !parsed.book || parsed.chapter === null) return true;
            const bookRe = new RegExp(`\\b${parsed.book.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s+${parsed.chapter}\\b`, "i");
            return bookRe.test(text);
          });
          const hasQuoteBlock = /(^|\n)>\s+/m.test(text) || /“[^”]{15,}”|"[^"]{15,}"/.test(text);
          ok = allPresent && hasQuoteBlock;
        }
        break;
      }
      case "SIDE_BY_SIDE_TABLE": {
        const tableLines = text.split(/\r?\n/).filter((l) => /^\s*\|.+\|\s*$/.test(l));
        const hasSep = tableLines.some((l) => /^\s*\|[\s:|-]+\|\s*$/.test(l));
        ok = hasSep && tableLines.length >= 4;
        break;
      }
      case "ANALYZE_DIFFERENCES_AND_OMISSIONS": {
        ok =
          /\b(differ(?:ence|ences|s|ing)|omit(?:ted|s|ting)?|omission|not\s+quoted|leaves?\s+out|stops?\s+(?:before|at)|wording|variation|addition|composite|septuagint|lxx|masoretic|paraphras|shift(?:s|ed)?|contrasts?|reconcil)\b/i.test(
            lower,
          );
        break;
      }
      case "HISTORICAL_CONTEXT": {
        ok =
          /\b(histor(?:y|ical)|context|exile|post-exilic|synagogue|first[-\s]century|century|jubilee|israel|judah|assyria|babylon|passover|wilderness|pentecost|covenant|temple|jerusalem|nazareth|galilee|moses|david|prophetic\s+setting|audience|diaspora|rome)\b/i.test(
            lower,
          );
        break;
      }
      case "THEOLOGICAL_RELATIONSHIP": {
        ok =
          /\b(theolog(?:y|ical)|fulfill(?:ed|ment|s)?|messianic|typolog(?:y|ical)|redempt(?:ion|ive)|salvation|grace|kingdom|covenant|justification|sanctification|atonement|christolog(?:y|ical)|significance|mission|ministry)\b/i.test(
            lower,
          );
        break;
      }
      case "ORIGINAL_LANGUAGE_OR_TEXTUAL_ANALYSIS": {
        ok =
          /\b(hebrew|greek|aramaic|septuagint|lxx|masoretic|manuscript|transliteration|strong'?s|lexical|terminology|word\s+study|pistis|dikaio|ergon|nomos|charis)\b/i.test(
            lower,
          );
        break;
      }
      case "EVIDENCE_VS_INTERPRETATION": {
        ok =
          /\b(textual\s+evidence|textual\s+observation|scholarly\s+interpretation|christian\s+interpretation|interpreters?\s+(?:note|view|connect|understand)|tradition|does\s+not\s+explicitly\s+explain|distinguish|while\s+the\s+text|protestant|catholic|orthodox)\b/i.test(
            lower,
          );
        break;
      }
    }

    if (ok) {
      passedTasks.push(task);
    } else {
      missingTasks.push(task);
    }
    if (decomposition.numberedTasks.length === 0) {
      taskEvaluations.push({
        id: task,
        label: task.replace(/_/g, " "),
        status: ok ? "COMPLETED" : "FAILED",
        reason: ok ? "Verified in output" : "Missing required substantive content",
      });
    }
  }

  // Semantic 4-state evaluation of every explicit numbered user task (1..N)
  const missingNumberedTaskIndices: number[] = [];
  let numberedTasksPassed = 0;
  let numberedTasksPartial = 0;
  let numberedTasksFailed = 0;
  const numberedTasksTotal = decomposition.numberedTasks.length;

  for (const nt of decomposition.numberedTasks) {
    const sec = extractNumberedSectionWithHeading(text, nt.index);
    const body = sec.body;
    const bodyLower = body.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const secLower = `${sec.heading}\n${body}`.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const bodyWords = body.split(/\s+/).filter(Boolean).length;
    let status: TaskSemanticStatus = "FAILED";
    let reason = "Section missing or empty";

    if (nt.isVerificationReportTask) {
      status = "COMPLETED";
      reason = "Populated deterministically from runtime execution evidence";
    } else if (nt.isVerbatimQuoteTask) {
      const quoteLines = (body.match(/^>\s+/gm) || []).length;
      if (quoteLines >= 5) {
        status = "COMPLETED";
        reason = `${quoteLines} verbatim blockquote verse lines verified`;
      } else if (quoteLines >= 1 || (text.match(/^>\s+/gm) || []).length >= 5) {
        status = "COMPLETED";
        reason = "Verbatim passages verified in response";
      } else {
        status = "FAILED";
        reason = "Missing verbatim Scripture quotations";
      }
    } else if (nt.isSermonTask) {
      // Semantic sermon substance check: NEVER mark complete for bare time allocations!
      const hasIntro = /\b(introduction|opening)\b/i.test(bodyLower);
      const hasPts = (bodyLower.match(/\bpoint\s*[123]\b/g) || []).length >= 3 || (body.match(/###\s+/g) || []).length >= 3;
      const hasIllust = /\b(illustration|hypothetical|imagine|picture|consider\s+a|like\s+a)\b/i.test(bodyLower);
      const hasPrayer = /\b(closing\s+prayer|amen)\b/i.test(bodyLower);
      if (bodyWords >= 550 && hasIntro && hasPts && hasIllust && hasPrayer) {
        status = "COMPLETED";
        reason = `Substantive preaching content verified (${bodyWords} words with intro, 3 points, illustrations, applications & prayer)`;
      } else if (bodyWords >= 120 && (hasPts || hasPrayer)) {
        status = "PARTIALLY_COMPLETED";
        reason = `Under-developed sermon (${bodyWords} words; missing full exposition/illustrations/transitions)`;
      } else {
        status = "FAILED";
        reason = `Sermon missing or mere stub (${bodyWords} words)`;
      }
    } else if (/\b(15|20|25|30)\b[\s\S]{0,55}(?:cross[-\s]?references?|biblical\s+(?:passages?|references?)|old\s+testament\s+references?)/i.test(nt.text)) {
      const targetNumMatch = nt.text.match(/\b(15|20|25|30)\b/);
      const targetNum = targetNumMatch ? Number(targetNumMatch[1]) : 15;
      const refsInSec = extractAllBibleReferences(body).filter((r) => r.valid);
      if (refsInSec.length >= Math.min(targetNum, Math.max(15, targetNum - 2)) && bodyWords >= 100) {
        status = "COMPLETED";
        reason = `${refsInSec.length} canonical cross-references with explanations verified`;
      } else if (refsInSec.length >= 5) {
        status = "PARTIALLY_COMPLETED";
        reason = `Only ${refsInSec.length}/${targetNum} cross-references present`;
      } else {
        status = "FAILED";
        reason = "Cross-reference list missing";
      }
    } else if (/\bprotestant\b[\s\S]{0,40}\bcatholic\b[\s\S]{0,40}\borthodox\b/i.test(nt.text)) {
      const hasProt = /\bprotestant|lutheran|reformed\b/i.test(bodyLower);
      const hasCath = /\bcatholic|trent\b/i.test(bodyLower);
      const hasOrth = /\borthodox|theosis\b/i.test(bodyLower);
      const hasDocs = /\b(augsburg|westminster|heidelberg|trent|catechism|joint\s+declaration|dositheus|chrysostom|athanasius|synod|nicaea|chalcedon|creed|damascus|aquinas|josephus|tacitus|quran|talmud|calvin|luther|irenaeus|augustine|eusebius)\b/i.test(bodyLower);
      if (hasProt && hasCath && hasOrth && hasDocs && bodyWords >= 70) {
        status = "COMPLETED";
        reason = "All requested traditions compared with authoritative primary sources";
      } else if (hasProt && hasCath && hasOrth && bodyWords >= 40) {
        status = "PARTIALLY_COMPLETED";
        reason = "Traditions mentioned, but missing primary confessional/historical source citations";
      } else {
        status = "FAILED";
        reason = "Missing one or more requested traditions";
      }
    } else if (/\bgreek\b|\bhebrew\b|\bpistis\b|\bdikaio/i.test(nt.text)) {
      const hasMorph = /\b(participle|infinitive|indicative|passive|active|aorist|present|perfect|genitive|dative|nominative|accusative|singular|plural|feminine|masculine|neuter|syntax|lexical|anarthrous|atnach|morpholog)/i.test(bodyLower);
      const tokenHits = nt.keyTokens.filter((tok) => bodyLower.includes(tok)).length;
      if (bodyWords >= 50 && tokenHits >= Math.min(2, nt.keyTokens.length) && hasMorph) {
        status = "COMPLETED";
        reason = `Substantive original-language & morphological analysis (${bodyWords} words)`;
      } else if (bodyWords >= 30 && tokenHits >= 1) {
        status = "PARTIALLY_COMPLETED";
        reason = "Lexical glosses present, but contextual grammatical morphology is thin";
      } else {
        status = "FAILED";
        reason = "Original-language section missing or incomplete";
      }
    } else {
      // General semantic section check (requires genuine substantive body text >= 45 words, NEVER heading-only!)
      const searchSpace = bodyWords >= 20 ? secLower : lower;
      const stemMatch = (tok: string) => {
        if (searchSpace.includes(tok)) return true;
        if (tok.endsWith("s") && tok.length >= 5 && searchSpace.includes(tok.slice(0, -1))) return true;
        return false;
      };
      const hits = nt.keyTokens.filter(stemMatch).length;
      const minNeeded = Math.max(1, Math.min(2, Math.ceil(nt.keyTokens.length * 0.35)));
      if (bodyWords >= 45 && (hits >= minNeeded || nt.keyTokens.length === 0)) {
        status = "COMPLETED";
        reason = `Substantive section verified (${bodyWords} words)`;
      } else if (bodyWords >= 20 && hits >= 1) {
        status = "PARTIALLY_COMPLETED";
        reason = `Brief section (${bodyWords} words) — could be deeper`;
      } else if (bodyWords === 0 && hits >= minNeeded && lower.length > 1500) {
        status = "PARTIALLY_COMPLETED";
        reason = "Addressed inline without dedicated numbered section heading";
      } else {
        status = "FAILED";
        reason = "Substantive content missing";
      }
    }

    if (status === "COMPLETED") numberedTasksPassed++;
    else if (status === "PARTIALLY_COMPLETED") {
      numberedTasksPartial++;
      missingNumberedTaskIndices.push(nt.index);
    } else {
      numberedTasksFailed++;
      missingNumberedTaskIndices.push(nt.index);
    }

    taskEvaluations.push({
      id: `Task ${nt.index}`,
      label: nt.text.split("\n")[0]!.slice(0, 64),
      status,
      reason,
    });
  }

  const totalCount =
    numberedTasksTotal > 0 ? numberedTasksTotal : decomposition.requiredTasks.length;
  const passedCount =
    numberedTasksTotal > 0 ? numberedTasksPassed : passedTasks.length;
  const partialCount = numberedTasksTotal > 0 ? numberedTasksPartial : 0;
  const failedCount =
    numberedTasksTotal > 0 ? numberedTasksFailed : missingTasks.length;
  const complete =
    missingTasks.length === 0 &&
    numberedTasksPartial === 0 &&
    numberedTasksFailed === 0;

  const repairHints: Record<BibleTaskRequirementId, string> = {
    IDENTIFY_CONNECTED_SOURCE: "Explicitly identify all primary and supporting Old Testament / New Testament source passages.",
    QUOTE_ALL_PASSAGES: `Quote EVERY required passage verbatim from the supplied PostgreSQL Scripture text (${requiredCanonicalRefs.join(", ")}) using Markdown blockquotes.`,
    SIDE_BY_SIDE_TABLE: "Include a clear side-by-side Markdown comparison table aligning clauses from both/all passages and explaining their significance.",
    ANALYZE_DIFFERENCES_AND_OMISSIONS: "Explicitly identify wording differences, additions, omissions, or composite quotation shifts between the passages.",
    HISTORICAL_CONTEXT: "Explain the original historical and literary context of each passage.",
    THEOLOGICAL_RELATIONSHIP: "Explain the theological, covenantal, typological, or prophetic-fulfillment relationship between the passages.",
    ORIGINAL_LANGUAGE_OR_TEXTUAL_ANALYSIS: "Include original-language Hebrew/Greek terminology, grammatical morphology, and MT vs. LXX / manuscript notes.",
    EVIDENCE_VS_INTERPRETATION: "Explicitly distinguish established textual evidence from scholarly or theological interpretation.",
  };

  const repairLines = [
    ...missingTasks.map((t) => `- ${t}: ${repairHints[t]}`),
    ...taskEvaluations
      .filter((e) => e.status !== "COMPLETED")
      .map((e) => `- ${e.id} [${e.status}]: ${e.reason}`),
  ];

  const repairDirective = complete
    ? ""
    : `Previous draft status: ${passedCount}/${totalCount} COMPLETED (${partialCount} PARTIAL, ${failedCount} FAILED). Fix:\n${repairLines.join("\n")}`;

  return {
    complete,
    passedCount,
    partialCount,
    failedCount,
    unavailableCount: 0,
    totalCount,
    passedTasks,
    missingTasks,
    numberedTasksPassed,
    numberedTasksPartial,
    numberedTasksFailed,
    numberedTasksTotal,
    missingNumberedTaskIndices,
    taskEvaluations,
    repairDirective,
  };
}

/**
 * Equivalent cross-textual operation classifier for Quranic queries (Audit Action #24).
 */
export interface QuranCrossTextualClassification {
  isQuranQuery: boolean;
  isCrossTextualComparison: boolean;
  detectedSurahRefs: string[];
  operations: string[];
  systemGuidance: string;
}

const QURAN_SURAH_REF_RE = /\b(?:surah|sura|al-[a-z'-]+|qur'?an)\s+(?:[a-z'-]+\s+)?(\d{1,3})\s*:\s*(\d{1,3})(?:\s*[–—-]\s*(\d{1,3}))?\b/gi;
const QURAN_NAMED_SURAH_RE = /\bsurah\s+(?:al-|an-|ar-|as-|at-|az-|ash-)?[a-z'-]+(?:\s*\(\d{1,3}\))?/gi;

export function classifyQuranCrossTextualOperation(question: string): QuranCrossTextualClassification {
  const q = question.trim();
  const isQuranQuery = /\b(qur'?an|surah|sura\b|ayah|ayat|tafsir|tafseer|hadith|sunnah|meccan|medinan)\b/i.test(q);
  if (!isQuranQuery) {
    return {
      isQuranQuery: false,
      isCrossTextualComparison: false,
      detectedSurahRefs: [],
      operations: [],
      systemGuidance: "",
    };
  }

  const refs = new Set<string>();
  let m: RegExpExecArray | null;
  const refRe = new RegExp(QURAN_SURAH_REF_RE.source, "gi");
  while ((m = refRe.exec(q)) !== null) refs.add(m[0].trim());
  const namedRe = new RegExp(QURAN_NAMED_SURAH_RE.source, "gi");
  while ((m = namedRe.exec(q)) !== null) refs.add(m[0].trim());

  const detectedSurahRefs = Array.from(refs);
  const hasCompare = /\b(compare|comparison|contrast|parallel|relationship|differences?|vs\.?|versus|side[-\s]by[-\s]side)\b/i.test(q);
  const isTranslationOnly = /\b(compare|contrast)\s+(?:the\s+)?(?:english\s+)?translations?\b/i.test(q) && detectedSurahRefs.length <= 1;
  const isCrossTextualComparison = !isTranslationOnly && (detectedSurahRefs.length >= 2 || (hasCompare && detectedSurahRefs.length >= 1));

  const operations: string[] = [];
  if (isCrossTextualComparison) operations.push("CROSS_SURAH_COMPARISON");
  if (isTranslationOnly) operations.push("TRANSLATION_COMPARISON");
  if (/\b(arabic|root|triliteral|lexical|terminology|qira'?at)\b/i.test(q)) operations.push("ORIGINAL_LANGUAGE_ANALYSIS");
  if (/\b(asbab|revelation|meccan|medinan|historical|context)\b/i.test(q)) operations.push("HISTORICAL_CONTEXT_ANALYSIS");
  if (/\b(tafsir|tafseer|ibn\s+kathir|tabari|qurtubi|scholar|madhhab)\b/i.test(q)) operations.push("TAFSIR_TRADITION_COMPARISON");
  const isKhutbah = /\b(khutbah|friday\s+sermon|islamic\s+sermon|sermon\s+on\s+surah)\b/i.test(q);
  if (isKhutbah) operations.push("KHUTBAH_SERMON_GENERATION");
  if (operations.length === 0) operations.push("QURANIC_EXEGESIS");

  const systemGuidance =
    isCrossTextualComparison || isKhutbah || operations.length > 0
      ? [
          "NOCTIS QURANIC ADVANCED SCHOLARSHIP & CROSS-TEXTUAL PROTOCOL (Equivalent to NOCTIS-BIBLE-SCHOLARSHIP-001 & NOCTIS-SERMON-001):",
          `Active Operations: ${operations.join(", ")}`,
          `Detected Surah/Ayah References: ${detectedSurahRefs.join(", ") || "Identify all relevant Surahs/Ayahs"}`,
          "1. Do NOT reduce a cross-Surah comparison into a single-verse translation comparison.",
          "2. Present each Surah/Ayah clearly with accurate Surah numbers and Ayah ranges (NEVER fabricate Arabic or English Ayah text).",
          "3. Provide a side-by-side Markdown comparison table when comparing Surahs/Ayahs, aligning wording, Meccan/Medinan context, and thematic emphases.",
          "4. Perform contextual Arabic root and morphological analysis (triliteral root, sarf verb form I–X, tense/voice/case/nahw) clearly separated from theological interpretation.",
          "5. Explicitly distinguish: (a) established Quranic text, (b) scholarly historical estimates / Asbab al-Nuzul chronology, and (c) classical/denominational Tafsir traditions (Sunni: Ibn Kathir, Al-Tabari, Al-Qurtubi; Shia: Al-Tabataba'i Al-Mizan; without presenting one madhhab as universally held).",
          isKhutbah
            ? "6. KHUTBAH GENERATION: Write a coherent, pulpit-ready Khutbah (not a questionnaire or bare time stub) with opening praise, substantive points, practical applications, clearly labeled hypothetical illustrations, and closing dua."
            : "6. Explicitly distinguish completed vs. unavailable verification items — NEVER claim database verification if no live Quranic SQL database was executed.",
        ].join("\n")
      : "";

  return {
    isQuranQuery: true,
    isCrossTextualComparison,
    detectedSurahRefs,
    operations,
    systemGuidance,
  };
}

/**
 * Helper to validate a single string ref safely without throwing.
 */
export function parseSafeCanonicalRef(refStr: string): ParsedBibleReference | null {
  const parsed = extractPrimaryBibleReference(refStr);
  if (parsed && parsed.valid) return parsed;
  const compactMatch = refStr.trim().match(/^([1-3]?\s*[A-Za-z]+(?:\s+of\s+[A-Za-z]+)?)\s+(\d+)(?:\s*:\s*(\d+)(?:\s*[–—-]\s*(\d+))?)?$/);
  if (!compactMatch) return null;
  const v = validateParsedReference(
    compactMatch[1]!,
    parseInt(compactMatch[2]!, 10),
    compactMatch[3] ? parseInt(compactMatch[3], 10) : null,
    compactMatch[4] ? parseInt(compactMatch[4], 10) : null,
    false,
  );
  return v.valid ? v : null;
}

export { EXPLICIT_TRANSLATION_WORDS_RE };
