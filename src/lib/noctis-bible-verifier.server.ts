/**
 * Noctis Deterministic Biblical Verification Engine (NOCTIS-BIBLE-VERIFIER-001)
 *
 * Deterministically validates EVERY response containing Scripture before returning to users:
 *   1. Extracts every canonical Bible citation and checks exact 66-book / 1,189-chapter / 31,102-verse bounds.
 *   2. Separates: Retrieved Verses | Displayed Full Quotations | Partial Quotations | Paraphrases | Intentionally Undisplayed Verses.
 *   3. NEVER classifies intentionally undisplayed DB verses as quotation mismatches (fixes the Galatians 13-mismatch bug!).
 *   4. NEVER outputs contradictory `EXACT_MATCH` status when unresolved quotation mismatches exist.
 *   5. Computes an independently reproducible SHA-256 Quotation Verification Hash, Query Execution ID,
 *      Database Dataset Version, and Per-Operation Execution Ledger from actual runtime evidence.
 */

import crypto from "node:crypto";
import {
  extractAllBibleReferences,
  type ParsedBibleReference,
  type PublicDomainTranslation,
} from "./noctis-bible-canon.ts";
import type { DbBibleVerse } from "./noctis-bible-db.server.ts";
import type { BibleRetrievalStatus } from "./noctis-bible-misattributions.ts";
import type { TaskSemanticEvaluation } from "./noctis-bible-operations.ts";
import type { SermonQualityEvaluation } from "./noctis-bible-sermon-engine.server.ts";
import type { ExegesisSemanticEvaluation } from "./noctis-bible-exegesis.ts";

export const NOCTIS_BIBLE_DATASET_VERSION =
  "NOCTIS-BIBLE-DB-v2.2.0 (PostgreSQL: 66 books · 93,286 KJV/ASV/WEB verses · 102,036 TSK · 14,197 Strong's · 3,961 Easton's · 1,253 Matthew Henry · 182+ KG edges · NOCTIS-BIBLE-EXEGESIS-002)";

export interface OperationExecutionRecord {
  operation: string;
  status: "EXECUTED" | "PARTIAL" | "SKIPPED" | "UNAVAILABLE";
  evidence: string;
  elapsedMs?: number;
}

export interface ScriptureVerificationReport {
  status: "VERIFIED" | "PARTIALLY_VERIFIED" | "UNVERIFIED" | "CONTENT_MISMATCH" | "REJECTED_INVALID_REFERENCE" | "WARNING_UNVERIFIED_CITATION";
  queryExecutionId: string;
  datasetVersion: string;
  quotationVerificationSha256: string;
  engineSelected: string;
  retrievalStatus: BibleRetrievalStatus;
  operationsExecuted?: string[];
  operationLedger?: OperationExecutionRecord[];
  passagesRetrieved?: string[];
  versesRetrievedCount: number;
  versesDisplayedCount: number;
  fullQuotationsVerified: number;
  partialQuotationsVerified: number;
  paraphrasesDetected: number;
  intentionallyUndisplayedCount: number;
  individualVersesVerified: number;
  quotationMismatches: number;
  alteredQuotations?: Array<{ ref: string; quotedSnippet: string; canonicalText: string; reason: string }>;
  originalLanguageSources?: string[];
  knowledgeGraphSummary?: string;
  taskCompletionSummary?: string;
  taskEvaluations?: TaskSemanticEvaluation[];
  exegesisEvaluation?: ExegesisSemanticEvaluation | null;
  sermonQualityEvaluation?: SermonQualityEvaluation | null;
  unavailableCapabilities?: string[];
  referencesChecked: number;
  validReferences: string[];
  invalidReferences: Array<{ raw: string; reason: string }>;
  translationsUsed: PublicDomainTranslation[];
  quotationAccuracy: "EXACT_DB_MATCH" | "LIVE_PUBLIC_DOMAIN_MATCH" | "NON_CANONICAL_IDENTIFIED" | "CONTEXTUAL_ONLY" | "UNVERIFIED" | "CONTENT_MISMATCH" | "REJECTED";
  crossReferencesValidated: number;
  fabricatedVersesDetected: number;
  databaseBacked: boolean;
}

/**
 * Authoritative read-only local canonical KJV fallback index for high-frequency preaching & audit anchors.
 * Ensures critical quotations (including Genesis 40:23 "but forgat him", never "forgave him") are
 * deterministically verified even when PostgreSQL is momentarily unavailable.
 */
export const LOCAL_CANONICAL_KJV_FALLBACK: DbBibleVerse[] = [
  { verse_id: "KJV-GEN-39-21", testament: "Old Testament", book: "Genesis", book_code: "GEN", book_number: 1, chapter: 39, verse: 21, translation: "KJV", text: "But the LORD was with Joseph, and shewed him mercy, and gave him favour in the sight of the keeper of the prison." },
  { verse_id: "KJV-GEN-40-23", testament: "Old Testament", book: "Genesis", book_code: "GEN", book_number: 1, chapter: 40, verse: 23, translation: "KJV", text: "Yet did not the chief butler remember Joseph, but forgat him." },
  { verse_id: "KJV-GEN-41-14", testament: "Old Testament", book: "Genesis", book_code: "GEN", book_number: 1, chapter: 41, verse: 14, translation: "KJV", text: "Then Pharaoh sent and called Joseph, and they brought him hastily out of the dungeon: and he shaved himself, and changed his raiment, and came in unto Pharaoh." },
  { verse_id: "KJV-GEN-45-5", testament: "Old Testament", book: "Genesis", book_code: "GEN", book_number: 1, chapter: 45, verse: 5, translation: "KJV", text: "Now therefore be not grieved, nor angry with yourselves, that ye sold me hither: for God did send me before you to preserve life." },
  { verse_id: "KJV-GEN-50-20", testament: "Old Testament", book: "Genesis", book_code: "GEN", book_number: 1, chapter: 50, verse: 20, translation: "KJV", text: "But as for you, ye thought evil against me; but God meant it unto good, to bring to pass, as it is this day, to save much people alive." },
  { verse_id: "KJV-PSA-23-1", testament: "Old Testament", book: "Psalms", book_code: "PSA", book_number: 19, chapter: 23, verse: 1, translation: "KJV", text: "The LORD is my shepherd; I shall not want." },
  { verse_id: "KJV-PSA-23-4", testament: "Old Testament", book: "Psalms", book_code: "PSA", book_number: 19, chapter: 23, verse: 4, translation: "KJV", text: "Yea, though I walk through the valley of the shadow of death, I will fear no evil: for thou art with me; thy rod and thy staff they comfort me." },
  { verse_id: "KJV-JHN-3-16", testament: "New Testament", book: "John", book_code: "JHN", book_number: 43, chapter: 3, verse: 16, translation: "KJV", text: "For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life." },
  { verse_id: "KJV-ROM-8-28", testament: "New Testament", book: "Romans", book_code: "ROM", book_number: 45, chapter: 8, verse: 28, translation: "KJV", text: "And we know that all things work together for good to them that love God, to them who are the called according to his purpose." },
];

/**
 * Detect word-level altered Scripture quotations (e.g. "but forgave him" instead of KJV "but forgat him")
 * by comparing blockquote/quoted spans against canonical verses that were cited in the response.
 */
function detectAlteredQuotations(
  responseMarkdown: string,
  canonicalPool: DbBibleVerse[],
): Array<{ ref: string; quotedSnippet: string; canonicalText: string; reason: string }> {
  const findings: Array<{ ref: string; quotedSnippet: string; canonicalText: string; reason: string }> = [];
  // Extract candidate quotation spans: blockquotes (`> ...`) and double/curly quoted strings (>= 22 chars)
  const candidates: string[] = [];
  for (const m of responseMarkdown.matchAll(/(?:^|\n)>\s*([^\n]{18,})/g)) {
    // Sermon formatting commonly prefixes a verbatim verse with a bold reference,
    // e.g. a bold chapter:verse label. The reference is metadata, not quoted
    // prose; retaining it makes an exact quotation look like a word substitution
    // when this candidate is compared with every verse in the retrieved chapter.
    const candidate = m[1]!
      .replace(/^\s*(?:\*\*)?\d{1,3}:\d{1,3}(?:[-–]\d{1,3})?(?:\*\*)?\s*/, "")
      .trim();
    if (candidate.length >= 18) candidates.push(candidate);
  }
  for (const m of responseMarkdown.matchAll(/[“"]([^”"\n]{22,260})[”"]/g)) {
    candidates.push(m[1]!.trim());
  }
  if (candidates.length === 0) return findings;

  // A candidate that exactly matches any retrieved canonical verse must not be
  // compared as a possible mutation of every *other* verse. This matters when
  // adjacent verses share common wording: cross-comparing an exact quote against
  // a near-identical neighbour otherwise produces a false positive.
  const exactCanonicalCandidates = new Set(
    candidates.filter((candidate) => {
      const normalizedCandidate = normalizeForMatch(candidate);
      return canonicalPool.some((verse) => {
        const normalizedCanonical = normalizeForMatch(verse.text);
        return normalizedCanonical.length >= 12 &&
          (normalizedCandidate.includes(normalizedCanonical) ||
            normalizedCanonical.includes(normalizedCandidate));
      });
    }),
  );

  for (const v of canonicalPool) {
    const normCanon = normalizeForMatch(v.text);
    const canonWords = normCanon.split(" ").filter(Boolean);
    if (canonWords.length < 6) continue;
    const canonSet = new Set(canonWords);

    for (const cand of candidates) {
      if (exactCanonicalCandidates.has(cand)) continue;
      const normCand = normalizeForMatch(cand);
      if (!normCand || normCand.includes(normCanon) || normCanon.includes(normCand)) continue;
      const candWords = normCand.split(" ").filter(Boolean);
      if (candWords.length < 6) continue;

      let overlap = 0;
      for (const w of candWords) {
        if (canonSet.has(w)) overlap++;
      }
      const overlapRatio = overlap / Math.max(canonWords.length, candWords.length);
      // High lexical overlap (>= 65%) with non-identical words indicates a mutated quotation (e.g. forgave vs forgat)!
      if (overlapRatio >= 0.65 && overlapRatio < 0.999) {
        const extraInQuote = candWords.filter((w) => !canonSet.has(w));
        const missingFromCanon = canonWords.filter((w) => !new Set(candWords).has(w));
        if (extraInQuote.length > 0 && missingFromCanon.length > 0) {
          findings.push({
            ref: `${v.book} ${v.chapter}:${v.verse}`,
            quotedSnippet: cand.slice(0, 140),
            canonicalText: v.text,
            reason: `Word substitution detected: quoted "${extraInQuote.slice(0, 3).join(", ")}" instead of canonical "${missingFromCanon.slice(0, 3).join(", ")}"`,
          });
          break;
        }
      }
    }
  }
  return findings;
}

function normalizeForMatch(s: string): string {
  return s
    .toLowerCase()
    .replace(/[“”‘’"'`.,;:!?—–-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function computeReproducibleHash(verses: DbBibleVerse[], fallbackSeed: string): string {
  const hash = crypto.createHash("sha256");
  if (verses.length > 0) {
    const canonicalPayload = verses
      .slice()
      .sort((a, b) => a.verse_id.localeCompare(b.verse_id))
      .map((v) => `${v.verse_id}|${v.text.trim()}`)
      .join("\n");
    hash.update(canonicalPayload, "utf8");
  } else {
    hash.update(fallbackSeed, "utf8");
  }
  return hash.digest("hex");
}

function makeQueryExecutionId(seed: string): string {
  const now = new Date();
  const ymd = `${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, "0")}${String(now.getUTCDate()).padStart(2, "0")}`;
  const shortHex = crypto.createHash("sha256").update(`${ymd}|${seed}`).digest("hex").slice(0, 8).toUpperCase();
  return `NBQ-${ymd}-${shortHex}`;
}

export function verifyScriptureResponse(params: {
  responseMarkdown: string;
  primaryReference?: ParsedBibleReference | null;
  dbVerses?: DbBibleVerse[];
  crossRefsCount?: number;
  databaseBacked?: boolean;
  retrievalStatus?: BibleRetrievalStatus;
  engineSelected?: string;
  operationsExecuted?: string[];
  operationLedger?: OperationExecutionRecord[];
  passagesRetrieved?: string[];
  originalLanguageSources?: string[];
  knowledgeGraphSummary?: string;
  taskCompletionSummary?: string;
  taskEvaluations?: TaskSemanticEvaluation[];
  exegesisEvaluation?: ExegesisSemanticEvaluation | null;
  sermonQualityEvaluation?: SermonQualityEvaluation | null;
  unavailableCapabilities?: string[];
}): ScriptureVerificationReport {
  const {
    responseMarkdown,
    primaryReference,
    dbVerses = [],
    crossRefsCount = 0,
    databaseBacked = false,
    retrievalStatus: explicitStatus,
    engineSelected = "Noctis Biblical Intelligence & Theological Reasoning Engine (NOCTIS-BIBLE-001)",
    operationsExecuted,
    operationLedger,
    passagesRetrieved,
    originalLanguageSources,
    knowledgeGraphSummary,
    taskCompletionSummary,
    taskEvaluations,
    exegesisEvaluation,
    sermonQualityEvaluation,
    unavailableCapabilities,
  } = params;

  const allRefs = extractAllBibleReferences(responseMarkdown);
  const validReferences: string[] = [];
  const invalidReferences: Array<{ raw: string; reason: string }> = [];

  if (primaryReference && !primaryReference.valid) {
    invalidReferences.push({
      raw: primaryReference.raw,
      reason: primaryReference.errorReason || "Invalid canonical Bible reference.",
    });
  }

  for (const ref of allRefs) {
    if (ref.valid) {
      validReferences.push(ref.canonicalRef);
    } else if (!invalidReferences.some((x) => x.raw.toLowerCase() === ref.raw.toLowerCase())) {
      invalidReferences.push({
        raw: ref.raw,
        reason: ref.errorReason || "Out of canonical bounds.",
      });
    }
  }

  const translationsUsed = Array.from(new Set(dbVerses.map((v) => v.translation)));
  const normResponse = normalizeForMatch(responseMarkdown);

  // Distinguish Full Quotations, Partial Quotations, Paraphrases, and Intentionally Undisplayed Verses
  let fullQuotationsVerified = 0;
  let partialQuotationsVerified = 0;
  let paraphrasesDetected = 0;
  let intentionallyUndisplayedCount = 0;
  const verifiedVerses: DbBibleVerse[] = [];

  // Merge authoritative local KJV fallback for cited anchor verses when PostgreSQL dbVerses are missing!
  const effectiveDbVerses: DbBibleVerse[] = [...dbVerses];
  const existingIds = new Set(effectiveDbVerses.map((v) => `${v.book_code}:${v.chapter}:${v.verse}`));
  for (const fallbackV of LOCAL_CANONICAL_KJV_FALLBACK) {
    const key = `${fallbackV.book_code}:${fallbackV.chapter}:${fallbackV.verse}`;
    const refCited =
      new RegExp(`\\b${fallbackV.book.replace(/s$/, "s?")}\\s+${fallbackV.chapter}\\s*:\\s*${fallbackV.verse}\\b`, "i").test(responseMarkdown) ||
      normResponse.includes(normalizeForMatch(fallbackV.text).slice(0, 28));
    if (!existingIds.has(key) && refCited) {
      effectiveDbVerses.push(fallbackV);
      existingIds.add(key);
    }
  }

  for (const v of effectiveDbVerses) {
    const normVerse = normalizeForMatch(v.text);
    const fullSnippet = normVerse.slice(0, Math.min(60, normVerse.length));

    if (fullSnippet.length >= 12 && normResponse.includes(fullSnippet)) {
      fullQuotationsVerified++;
      verifiedVerses.push(v);
      continue;
    }

    // Check for genuine partial verbatim quotation (any contiguous 24+ char phrase of the verse)
    let foundPartial = false;
    if (normVerse.length >= 26) {
      const clauses = v.text
        .split(/[;:.!?]+|,\s+/)
        .map((c) => normalizeForMatch(c))
        .filter((c) => c.length >= 20);
      for (const c of clauses) {
        if (normResponse.includes(c)) {
          foundPartial = true;
          break;
        }
      }
      if (!foundPartial) {
        const midSlice = normVerse.slice(Math.floor(normVerse.length * 0.25), Math.floor(normVerse.length * 0.25) + 26);
        if (midSlice.length >= 22 && normResponse.includes(midSlice)) {
          foundPartial = true;
        }
      }
    }

    if (foundPartial) {
      partialQuotationsVerified++;
      verifiedVerses.push(v);
      continue;
    }

    // Check if the verse is cited by reference as a paraphrase/allusion without verbatim text
    const refRe = new RegExp(`\\b${v.book.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s+${v.chapter}\\s*:\\s*${v.verse}\\b`, "i");
    if (refRe.test(responseMarkdown)) {
      paraphrasesDetected++;
    } else {
      // Intentionally undisplayed retrieved context verse — NEVER a quotation mismatch!
      intentionallyUndisplayedCount++;
    }
  }

  const versesDisplayedCount = fullQuotationsVerified + partialQuotationsVerified + paraphrasesDetected;
  const individualVersesVerified = fullQuotationsVerified + partialQuotationsVerified;

  // Detect word-level altered Scripture quotations (e.g. Genesis 40:23 "forgave him" vs canonical KJV "forgat him")!
  const alteredQuotations = detectAlteredQuotations(responseMarkdown, effectiveDbVerses);

  // Quotation mismatches = fabricated/out-of-bounds citations + word-level altered quotations
  const quotationMismatches = invalidReferences.length + alteredQuotations.length;
  const noCanonicalVerificationPerformed = effectiveDbVerses.length === 0 && !databaseBacked;

  // Zero contradictory reports: NEVER return EXACT_MATCH or VERIFIED if retrieval was unavailable or mismatches exist!
  let retrievalStatus: BibleRetrievalStatus =
    explicitStatus ||
    (primaryReference && !primaryReference.valid
      ? "INVALID_REFERENCE"
      : alteredQuotations.length > 0
        ? "PARTIAL_MATCH"
        : individualVersesVerified > 0 && databaseBacked
          ? "EXACT_MATCH"
          : individualVersesVerified > 0
            ? "PARTIAL_MATCH"
            : databaseBacked
              ? "NO_MATCH_FOUND"
              : "RETRIEVAL_UNAVAILABLE");

  if (quotationMismatches > 0 && retrievalStatus === "EXACT_MATCH") {
    retrievalStatus = "PARTIAL_MATCH";
  }

  const quotationAccuracy: ScriptureVerificationReport["quotationAccuracy"] =
    primaryReference && !primaryReference.valid
      ? "REJECTED"
      : alteredQuotations.length > 0
        ? "CONTENT_MISMATCH"
        : retrievalStatus === "NON_CANONICAL_QUOTE" || retrievalStatus === "FALSE_ATTRIBUTION"
          ? "NON_CANONICAL_IDENTIFIED"
          : noCanonicalVerificationPerformed
            ? "UNVERIFIED"
            : quotationMismatches > 0
              ? "CONTENT_MISMATCH"
              : individualVersesVerified > 0 && databaseBacked
                ? "EXACT_DB_MATCH"
                : individualVersesVerified > 0
                  ? "LIVE_PUBLIC_DOMAIN_MATCH"
                  : "CONTEXTUAL_ONLY";

  const status: ScriptureVerificationReport["status"] =
    primaryReference && !primaryReference.valid
      ? "REJECTED_INVALID_REFERENCE"
      : alteredQuotations.length > 0
        ? "CONTENT_MISMATCH"
        : invalidReferences.length > 0
          ? "WARNING_UNVERIFIED_CITATION"
          : noCanonicalVerificationPerformed
            ? "UNVERIFIED"
            : "VERIFIED";

  const quotationVerificationSha256 = computeReproducibleHash(
    verifiedVerses.length > 0 ? verifiedVerses : effectiveDbVerses,
    responseMarkdown.slice(0, 240),
  );
  const queryExecutionId = makeQueryExecutionId(
    `${engineSelected}|${(passagesRetrieved || []).join(",")}|${quotationVerificationSha256.slice(0, 12)}`,
  );

  return {
    status,
    queryExecutionId,
    datasetVersion: NOCTIS_BIBLE_DATASET_VERSION,
    quotationVerificationSha256,
    engineSelected,
    retrievalStatus,
    operationsExecuted,
    operationLedger,
    passagesRetrieved,
    versesRetrievedCount: effectiveDbVerses.length,
    versesDisplayedCount,
    fullQuotationsVerified,
    partialQuotationsVerified,
    paraphrasesDetected,
    intentionallyUndisplayedCount,
    individualVersesVerified,
    quotationMismatches,
    alteredQuotations,
    originalLanguageSources,
    knowledgeGraphSummary,
    taskCompletionSummary,
    taskEvaluations,
    exegesisEvaluation,
    sermonQualityEvaluation,
    unavailableCapabilities,
    referencesChecked: allRefs.length + (primaryReference && !primaryReference.valid ? 1 : 0),
    validReferences: Array.from(new Set(validReferences)),
    invalidReferences,
    translationsUsed,
    quotationAccuracy,
    crossReferencesValidated: crossRefsCount,
    fabricatedVersesDetected: invalidReferences.length,
    databaseBacked,
  };
}

export function formatScriptureVerificationFooter(report: ScriptureVerificationReport): string {
  const refBadge =
    report.status === "REJECTED_INVALID_REFERENCE"
      ? "INVALID (NONEXISTENT REFERENCE REJECTED)"
      : report.invalidReferences.length === 0
        ? `VALID (${report.validReferences.length} canonical reference${report.validReferences.length === 1 ? "" : "s"} checked)`
        : `FLAGGED (${report.invalidReferences.length} out-of-bounds reference detected)`;

  const quoteBadge =
    report.quotationAccuracy === "EXACT_DB_MATCH"
      ? "EXACT MATCH (PostgreSQL Canonical Bible DB)"
      : report.quotationAccuracy === "CONTENT_MISMATCH"
        ? `CONTENT_MISMATCH (${report.quotationMismatches} quotation discrepancy detected)`
        : report.quotationAccuracy === "UNVERIFIED"
          ? "UNVERIFIED (RETRIEVAL_UNAVAILABLE — 0 canonical verses compared)"
          : report.quotationAccuracy === "NON_CANONICAL_IDENTIFIED"
            ? `${report.retrievalStatus} — Related Scriptures Verified in PostgreSQL`
            : report.quotationAccuracy === "LIVE_PUBLIC_DOMAIN_MATCH"
              ? "EXACT MATCH (Verified Canonical Public-Domain Text)"
              : report.quotationAccuracy === "REJECTED"
                ? "REJECTED — Nonexistent Passage"
                : "CONTEXTUAL ANALYSIS";

  const transLabel = report.translationsUsed.length > 0 ? report.translationsUsed.join(" / ") : "KJV / ASV / WEB (Public Domain)";
  const fabricatedLabel =
    report.status === "UNVERIFIED"
      ? "UNVERIFIED (Canonical Scripture database retrieval unavailable)"
      : report.fabricatedVersesDetected === 0
        ? "NONE DETECTED"
        : `${report.fabricatedVersesDetected} FLAGGED (${report.invalidReferences.map((x) => x.raw).join(", ")})`;

  const mismatchRowText =
    report.status === "UNVERIFIED"
      ? "UNVERIFIED (0 canonical verses verified — quotation accuracy cannot be confirmed)"
      : report.alteredQuotations && report.alteredQuotations.length > 0
        ? `${report.quotationMismatches} MISMATCH(ES) DETECTED: ${report.alteredQuotations.map((a) => `${a.ref} (${a.reason})`).join("; ")}`
        : `${report.quotationMismatches} mismatch${report.quotationMismatches === 1 ? "" : "es"} detected (intentionally undisplayed verses excluded)`;

  const defaultUnavailable = [
    "Copyright-restricted translations (NIV/ESV/NKJV/NLT/NASB) without publisher license",
    "Proprietary external lexicons (BDAG/HALOT) and external academic journal APIs",
  ];
  const unavailableList =
    report.unavailableCapabilities && report.unavailableCapabilities.length > 0
      ? report.unavailableCapabilities
      : defaultUnavailable;

  const verseBreakdown =
    report.versesRetrievedCount > 0
      ? `Retrieved: **${report.versesRetrievedCount}** · Displayed: **${report.versesDisplayedCount}** · Verified Verbatim: **${report.individualVersesVerified}** (${report.fullQuotationsVerified} full, ${report.partialQuotationsVerified} partial) · Paraphrases/Citations: **${report.paraphrasesDetected}** · Intentionally Undisplayed: **${report.intentionallyUndisplayedCount}**`
      : "0 verbatim verse blocks retrieved";

  const rows = [
    "---",
    "### Scripture Verification Report (`NOCTIS-BIBLE-VERIFIER-001`)",
    `| Check | Verified Execution Evidence |`,
    `| :--- | :--- |`,
    `| **Query Execution ID** | \`${report.queryExecutionId}\` |`,
    `| **Engine Selected** | ${report.engineSelected} |`,
    `| **Dataset Version** | \`${report.datasetVersion}\` |`,
    report.operationsExecuted && report.operationsExecuted.length > 0
      ? `| **Operations Executed** | \`${report.operationsExecuted.join(" · ")}\` |`
      : "",
    `| **Database Retrieval Status** | \`${report.retrievalStatus}\` (${report.databaseBacked ? "PostgreSQL Connected" : "Fallback / Unavailable"}) |`,
    report.passagesRetrieved && report.passagesRetrieved.length > 0
      ? `| **Passages Retrieved** | ${report.passagesRetrieved.map((p) => `\`${p}\``).join(" · ")} |`
      : "",
    `| **Verse Verification Breakdown** | ${verseBreakdown} |`,
    `| **Quotation Verification SHA-256** | \`${report.quotationVerificationSha256}\` *(verifies quoted text integrity only — does not establish theological interpretation)* |`,
    report.originalLanguageSources && report.originalLanguageSources.length > 0
      ? `| **Original-Language Sources** | PostgreSQL Strong's (\`bible_strongs\`): ${report.originalLanguageSources.join(" · ")} |`
      : "",
    report.knowledgeGraphSummary
      ? `| **Knowledge Graph Relationships** | ${report.knowledgeGraphSummary} |`
      : report.crossReferencesValidated > 0
        ? `| **Knowledge Graph Relationships** | VALIDATED (${report.crossReferencesValidated} TSK / Knowledge Graph links) |`
        : "",
    `| **Scripture Reference** | ${refBadge} |`,
    `| **Quotation Accuracy** | ${quoteBadge} |`,
    `| **Quotation Mismatches** | ${mismatchRowText} |`,
    `| **Translation(s)** | ${transLabel} |`,
    report.sermonQualityEvaluation
      ? `| **Sermon Quality & Delivery** | Score: **${report.sermonQualityEvaluation.overallScore}/100** (${report.sermonQualityEvaluation.status}) · ${report.sermonQualityEvaluation.wordCount} words · Est. Delivery: **${report.sermonQualityEvaluation.durationEstimate.estimatedMinutesLow}–${report.sermonQualityEvaluation.durationEstimate.estimatedMinutesHigh} min** (${report.sermonQualityEvaluation.durationEstimate.modeBasis}) · Coherence ${report.sermonQualityEvaluation.dimensions.coherence} · Depth ${report.sermonQualityEvaluation.dimensions.theologicalDepth} · Audience ${report.sermonQualityEvaluation.dimensions.audienceRelevance} · Readability ${report.sermonQualityEvaluation.dimensions.oralReadability} · Application ${report.sermonQualityEvaluation.dimensions.practicalApplication} |`
      : "",
    report.taskCompletionSummary
      ? `| **Task Completion Status** | ${report.taskCompletionSummary} |`
      : "",
    `| **Fabricated Verses** | ${fabricatedLabel} |`,
    `| **Unavailable Capabilities** | ${unavailableList.join("; ")} |`,
    `| **Interpretation** | CONTEXTUAL ANALYSIS (Established biblical text separated from historical estimates & denominational interpretation) |`,
  ].filter(Boolean);

  if (report.exegesisEvaluation) {
    const ax = report.exegesisEvaluation.axes;
    rows.push(
      "",
      `#### Independent 6-Axis Semantic Verification (\`NOCTIS-BIBLE-EXEGESIS-002\` · Overall: **${report.exegesisEvaluation.overallStatus}**)`,
      "| Verification Axis | Status | Independent Evidence |",
      "| :--- | :---: | :--- |",
      `| Database Retrieval | **${ax.databaseRetrieval.status}** | ${ax.databaseRetrieval.detail} |`,
      `| Scripture Quotation Accuracy | **${ax.quotationAccuracy.status}** | ${ax.quotationAccuracy.detail} |`,
      `| Original-Language Accuracy | **${ax.originalLanguageAccuracy.status}** | ${ax.originalLanguageAccuracy.detail} |`,
      `| Relevance of Retrieved Evidence | **${ax.evidenceRelevance.status}** | ${ax.evidenceRelevance.detail} |`,
      `| Theological Reasoning Quality | **${ax.theologicalReasoningQuality.status}** | ${ax.theologicalReasoningQuality.detail} |`,
      `| User-Request Completeness | **${ax.userRequestCompleteness.status}** | ${ax.userRequestCompleteness.detail} |`,
    );
  }

  if (report.operationLedger && report.operationLedger.length > 0) {
    rows.push(
      "",
      "#### Per-Operation Execution Evidence Ledger",
      "| Operation | Status | Execution Evidence | Elapsed |",
      "| :--- | :--- | :--- | :--- |",
      ...report.operationLedger.map(
        (op) =>
          `| \`${op.operation}\` | **${op.status}** | ${op.evidence} | ${op.elapsedMs !== undefined ? `${op.elapsedMs} ms` : "—"} |`,
      ),
    );
  }

  return `\n\n${rows.join("\n")}`;
}
