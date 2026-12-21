/**
 * ============================================================================
 * NOCTIS SCHEMA-FIRST BIBLE INTAKE & UNIVERSAL FUZZY CANON MATCHER
 * Component ID: NOCTIS-BIBLE-INTAKE-v2.0
 *
 * Eliminates manual typo alias lists & brittle sermon/quote regexes by:
 *   1. Universal Damerau-Levenshtein + Phonetic/Prefix canonical matching across
 *      all 66 Protestant books (strictly protecting fake/non-canonical trap books).
 *   2. Flexible citation extraction handling spaces, hyphens/en-dashes, "chapter/ch",
 *      "verses/v/to", dotted chapter.verse, and misspelled book tokens.
 *   3. Schema-first BibleIntakeSchema capturing intent, audience, bounds policy,
 *      and clampable partial-overrun metadata in one unified object.
 * ============================================================================
 */

import {
  CANONICAL_BIBLE_BOOKS,
  PUBLIC_DOMAIN_TRANSLATIONS,
  detectRequestedTranslations,
  resolveCanonicalBook,
  validateParsedReference,
  type CanonicalBibleBook,
  type ParsedBibleReference,
  type PublicDomainTranslation,
  type RestrictedTranslation,
} from "./noctis-bible-canon.ts";

// Books that MUST remain rejected even if close in edit distance to a canonical book
const PROTECTED_NONCANONICAL_TRAPS = new Set([
  "hezekiah",
  "hesitations",
  "2hesitations",
  "opinions",
  "2opinions",
  "maccabees",
  "1maccabees",
  "2maccabees",
  "tobit",
  "judith",
  "sirach",
  "ecclesiasticus",
  "baruch",
  "wisdom",
  "enoch",
  "1enoch",
  "esdras",
  "1esdras",
  "2esdras",
  "barnabas",
  "thomas",
  "hermas",
  "susanna",
  "bel",
  "manasseh",
  "jasher",
]);

function damerauLevenshtein(a: string, b: string): number {
  const n = a.length;
  const m = b.length;
  if (n === 0) return m;
  if (m === 0) return n;
  const dp: number[][] = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));
  for (let i = 0; i <= n; i++) dp[i]![0] = i;
  for (let j = 0; j <= m; j++) dp[0]![j] = j;

  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(dp[i - 1]![j]! + 1, dp[i]![j - 1]! + 1, dp[i - 1]![j - 1]! + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        val = Math.min(val, dp[i - 2]![j - 2]! + cost);
      }
      dp[i]![j] = val;
    }
  }
  return dp[n]![m]!;
}

function normalizeBookToken(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\bfirst\b|\b1st\b/gi, "1")
    .replace(/\bsecond\b|\b2nd\b/gi, "2")
    .replace(/\bthird\b|\b3rd\b/gi, "3")
    .replace(/^(iii|ii|i)\s+/i, (_, rom: string) => `${rom.length}`)
    .replace(/[.'’`]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function consonantSkeleton(s: string): string {
  return s.replace(/^[0-3]\s*/, "").replace(/[aeiouyh]/g, "").slice(0, 5);
}

export interface FuzzyBookResolution {
  book: CanonicalBibleBook | null;
  matchType: "EXACT" | "FUZZY_SPELLING" | "NONE";
  editDistance: number;
  normalizedToken: string;
}

/**
 * Resolves ANY canonical Bible book across exact names, standard abbreviations,
 * ordinals ("1st Corintians"), and up to edit-distance-2 typos ("Phillipeans",
 * "Ecclesiates", "Galations", "Thesalonians", "Deutronomy", "Habakuk") while
 * never fuzzy-aliasing synthetic trap books (e.g. "Hezekiah", "Maccabees").
 */
export function resolveCanonicalBookFuzzy(rawBook: string): FuzzyBookResolution {
  const norm = normalizeBookToken(rawBook);
  const compact = norm.replace(/\s+/g, "");
  if (!compact || compact.length < 2) {
    return { book: null, matchType: "NONE", editDistance: 99, normalizedToken: norm };
  }

  if (PROTECTED_NONCANONICAL_TRAPS.has(compact) || PROTECTED_NONCANONICAL_TRAPS.has(compact.replace(/^[1-3]/, ""))) {
    return { book: null, matchType: "NONE", editDistance: 99, normalizedToken: norm };
  }

  // Exact match via canonical alias map first
  const exact = resolveCanonicalBook(norm);
  if (exact) {
    return { book: exact, matchType: "EXACT", editDistance: 0, normalizedToken: norm };
  }

  // Ordinal prefix extraction if numbered book (e.g. "1 corintians" -> prefix "1", stem "corintians")
  const ordMatch = norm.match(/^([1-3])\s*([a-z]{3,})$/);
  const targetPrefix = ordMatch ? ordMatch[1]! : "";
  const targetStem = ordMatch ? ordMatch[2]! : compact;

  if (targetStem.length < 4) {
    return { book: null, matchType: "NONE", editDistance: 99, normalizedToken: norm };
  }

  let bestBook: CanonicalBibleBook | null = null;
  let bestDist = 99;
  let ties = 0;

  for (const book of CANONICAL_BIBLE_BOOKS) {
    const bookNorm = book.name.toLowerCase().replace(/\s+/g, "");
    const bookOrd = bookNorm.match(/^([1-3])([a-z]+)$/);
    const bookPrefix = bookOrd ? bookOrd[1]! : "";
    const bookStem = bookOrd ? bookOrd[2]! : bookNorm;

    if (targetPrefix !== bookPrefix) continue;
    // Must share leading letter or soundalike (Ph vs F) to avoid random short swaps
    const sameHead =
      targetStem[0] === bookStem[0] ||
      (targetStem.startsWith("ph") && bookStem.startsWith("f")) ||
      (targetStem.startsWith("f") && bookStem.startsWith("ph"));
    if (!sameHead) continue;

    // Plural-s / common double-consonant or vowel typos ("Phillipeans" -> "philipeans" vs "philipians" = 1!)
    const candidateClean = targetStem.replace(/s$/, "");
    const bookClean = bookStem.replace(/s$/, "");
    const dedupA = candidateClean.replace(/([a-z])\1+/g, "$1");
    const dedupB = bookClean.replace(/([a-z])\1+/g, "$1");
    const d1 = damerauLevenshtein(targetStem, bookStem);
    const d2 = damerauLevenshtein(candidateClean, bookClean);
    const dDedup = damerauLevenshtein(dedupA, dedupB);
    const d = Math.min(d1, d2, dDedup + (dDedup <= 1 ? 0 : 1));
    const maxAllowed = bookStem.length >= 7 ? 2 : bookStem.length >= 5 ? 1 : 0;

    // Additional safeguard for short (5-6 char) words: consonant skeletons must strongly align
    if (d <= maxAllowed) {
      const skelA = consonantSkeleton(targetStem);
      const skelB = consonantSkeleton(bookStem);
      if (bookStem.length <= 6 && d >= 1 && skelA.slice(0, 2) !== skelB.slice(0, 2)) {
        continue;
      }
      if (d < bestDist) {
        bestDist = d;
        bestBook = book;
        ties = 1;
      } else if (d === bestDist && bestBook?.code !== book.code) {
        ties++;
      }
    }
  }

  if (bestBook && ties === 1) {
    return { book: bestBook, matchType: "FUZZY_SPELLING", editDistance: bestDist, normalizedToken: norm };
  }
  return { book: null, matchType: "NONE", editDistance: 99, normalizedToken: norm };
}

export interface BibleIntakeCitationRecord {
  raw: string;
  bookInput: string;
  fuzzyResolved: boolean;
  parsed: ParsedBibleReference;
  clampable: boolean;
}

export type BibleIntakeIntentCategory =
  | "SERMON_OR_MINISTRY"
  | "EXEGESIS_OR_STUDY"
  | "EXACT_QUOTE"
  | "TRANSLATION_COMPARISON"
  | "CROSS_SCRIPTURE"
  | "TOPICAL_SEARCH"
  | "FALSE_QUOTE_VERIFICATION";

export interface BibleIntakeSchema {
  rawQuestion: string;
  intentCategory: BibleIntakeIntentCategory;
  isMinistryOrPreachingIntent: boolean;
  isPureQuoteIntent: boolean;
  audience: "PRISON_MINISTRY" | "YOUTH_MINISTRY" | "FUNERAL" | "REVIVAL" | "LEADERSHIP_CONFERENCE" | "BIBLE_STUDY" | "GENERAL_CONGREGATION";
  citations: BibleIntakeCitationRecord[];
  requestedTranslations: {
    publicDomain: PublicDomainTranslation[];
    restricted: RestrictedTranslation[];
    wantsComparison: boolean;
  };
}

// Generic candidate citation matcher capturing ANY likely book + ch:vs (conversational colons, "ch.", "verses", "to")
const GENERIC_CITATION_CANDIDATE_RE =
  /\b((?:[1-3](?:st|nd|rd)?\s+|(?:first|second|third)\s+)?(?:Song\s+of\s+(?:Solomon|Songs)|[A-Z][a-z]{2,18}))\.?\s+(?:ch(?:apter)?\.?\s*)?(\d{1,3})(?:\s*(?::|v(?:erse)?s?\.?\s*|chapter\s+\d+\s+verses?\s+)\s*(\d{1,3})(?:\s*(?:[–—-]|\bto\b|\bthrough\b)\s*(\d{1,3}))?)?\b/gi;

const NON_BOOK_PRECEDERS = new Set([
  "chapter", "verse", "verses", "page", "pages", "part", "section", "item", "step",
  "stage", "point", "grade", "level", "phase", "hour", "minute", "minutes", "day",
  "days", "week", "weeks", "month", "months", "year", "years", "score", "code",
  "version", "audit", "test", "case", "benchmark", "surah", "ayah", "sura", "article",
  "rule", "icd", "bsa", "scorten", "alvarado", "sofa", "kdigo", "nh", "npde", "crit",
  "the", "this", "that", "for", "from", "with", "about", "into", "under", "aged",
]);

/**
 * Schema-first Bible citation extractor that handles unseen spelling typos across all 66 books
 * AND conversational chapter/verse delimiters ("Galations ch 5 verses 19 to 29", "Phillipians 4 v 13").
 */
export function extractFlexibleBibleCitations(text: string): BibleIntakeCitationRecord[] {
  const results: BibleIntakeCitationRecord[] = [];
  const seen = new Set<string>();
  const q = text || "";

  let m: RegExpExecArray | null;
  const re = new RegExp(GENERIC_CITATION_CANDIDATE_RE.source, "gi");
  while ((m = re.exec(q)) !== null) {
    const rawBook = m[1]!.trim();
    const lastWord = rawBook.split(/\s+/).pop()?.toLowerCase() || "";
    if (NON_BOOK_PRECEDERS.has(lastWord) || NON_BOOK_PRECEDERS.has(rawBook.toLowerCase())) continue;

    const chapter = parseInt(m[2]!, 10);
    const startVerse = m[3] ? parseInt(m[3], 10) : null;
    const endVerse = m[4] ? parseInt(m[4], 10) : null;

    // Require either a verse delimiter OR an exact/fuzzy canonical book when only chapter is given
    const hasVersePart = startVerse !== null;
    const afterMatch = q.slice(m.index + m[0]!.length);
    const hasChapterOrVerseCue = /\b(?:ch(?:apter)?|v(?:erse)?s?)\b|[:.]/i.test(m[0]!);
    if (
      !hasVersePart &&
      !hasChapterOrVerseCue &&
      /^\s*(?:minutes?|mins?|hours?|hrs?|seconds?|secs?|days?|weeks?|months?|years?|times?|steps?|items?|percent|%|mg|kg|mb|gb|km)\b/i.test(
        afterMatch,
      )
    ) {
      continue;
    }
    const preContext = q.slice(Math.max(0, m.index - 35), m.index);
    if (!hasVersePart && !hasChapterOrVerseCue && /\bcron\s*$/i.test(preContext)) {
      continue;
    }
    const fuzzy = resolveCanonicalBookFuzzy(rawBook);

    // Avoid matching arbitrary prose words followed by a bare integer unless it matched a book OR looks like explicit trap book before ch:vs
    const isTrapBook = PROTECTED_NONCANONICAL_TRAPS.has(normalizeBookToken(rawBook).replace(/\s+/g, ""));
    const isExplicitFakeCite =
      !fuzzy.book &&
      hasVersePart &&
      (/\b(?:quote|read|explain|cite|compare|verify|check|what\s+does)\s*$/i.test(preContext) || isTrapBook);

    if (!fuzzy.book && !isExplicitFakeCite) continue;
    // Ignore bare 4-digit numbers / non-plausible chapters unless it matched a book clearly
    if (!fuzzy.book && chapter > 200) continue;

    const bookTarget = fuzzy.book ? fuzzy.book.name : rawBook;
    const parsed = validateParsedReference(bookTarget, chapter, startVerse, endVerse, false);
    // Preserve user's raw book string in `raw` and `bookNameRaw` so clarification notices report exact original token
    const rebuiltRaw = m[0]!.trim();
    const parsedWithRaw: ParsedBibleReference = {
      ...parsed,
      raw: rebuiltRaw,
      bookNameRaw: rawBook,
    };

    const key = `${(parsed.book?.code || rawBook).toLowerCase()}:${chapter}:${startVerse || 0}:${endVerse || 0}`;
    if (!seen.has(key)) {
      seen.add(key);
      results.push({
        raw: rebuiltRaw,
        bookInput: rawBook,
        fuzzyResolved: fuzzy.matchType === "FUZZY_SPELLING",
        parsed: parsedWithRaw,
        clampable: Boolean(parsedWithRaw.clampableValidRef),
      });
    }
  }

  return results;
}

/**
 * Classifies natural Bible requests into a unified schema without brittle per-phrase hacks.
 */
export function extractBibleIntakeSchema(question: string): BibleIntakeSchema {
  const q = (question || "").trim();
  const citations = extractFlexibleBibleCitations(q);
  const { requestedPublic, requestedRestricted, wantsComparison } = detectRequestedTranslations(q);

  let audience: BibleIntakeSchema["audience"] = "GENERAL_CONGREGATION";
  if (/\b(?:prison|jail|inmates?|incarc[ae]rated|incacerated|correctional|behind\s+bars|re[- ]?entry)\b/i.test(q)) audience = "PRISON_MINISTRY";
  else if (/\b(?:youth|teens?|teenagers?|students?|college|young\s+adults?)\b/i.test(q)) audience = "YOUTH_MINISTRY";
  else if (/\b(?:funeral|memorial|grief|bereaved)\b/i.test(q)) audience = "FUNERAL";
  else if (/\b(?:revival|crusade|awakening)\b/i.test(q)) audience = "REVIVAL";
  else if (/\b(?:leadership|pastors?|elders?)\b/i.test(q)) audience = "LEADERSHIP_CONFERENCE";
  else if (/\b(?:bible\s+study|small\s+group|sunday\s+school)\b/i.test(q)) audience = "BIBLE_STUDY";

  const isMinistryOrPreachingIntent =
    audience !== "GENERAL_CONGREGATION" ||
    /\b(?:sermon|preach|ministry|pulpit|homily|gospel\s+message|tell\s+(?:them\s+)?about\s+(?:the\s+lord\s+)?jesus|share\s+(?:christ|the\s+gospel)|expand\s+(?:more|on))\b/i.test(
      q,
    );
  const isPureQuoteIntent =
    /^\s*(?:please\s+)?(?:quote|read|recite|cite|look\s+up|verify|check)\b/i.test(q) && !isMinistryOrPreachingIntent;

  let intentCategory: BibleIntakeIntentCategory = "EXEGESIS_OR_STUDY";
  const validCites = citations.filter((c) => c.parsed.valid || c.clampable);
  if (isPureQuoteIntent && validCites.length <= 1 && !wantsComparison) {
    intentCategory = "EXACT_QUOTE";
  } else if (wantsComparison && validCites.length <= 1 && !isMinistryOrPreachingIntent) {
    intentCategory = "TRANSLATION_COMPARISON";
  } else if (validCites.length >= 2 && /\b(?:compare|contrast|relationship|fulfill|old\s+testament|vs\.?|versus)\b/i.test(q)) {
    intentCategory = "CROSS_SCRIPTURE";
  } else if (isMinistryOrPreachingIntent) {
    intentCategory = "SERMON_OR_MINISTRY";
  } else if (citations.length === 0) {
    intentCategory = /\b(?:did\s+the\s+bible\s+say|fake\s+verse|misattribut|quote\s+by)\b/i.test(q)
      ? "FALSE_QUOTE_VERIFICATION"
      : "TOPICAL_SEARCH";
  }

  return {
    rawQuestion: q,
    intentCategory,
    isMinistryOrPreachingIntent,
    isPureQuoteIntent,
    audience,
    citations,
    requestedTranslations: {
      publicDomain: requestedPublic,
      restricted: requestedRestricted,
      wantsComparison,
    },
  };
}
