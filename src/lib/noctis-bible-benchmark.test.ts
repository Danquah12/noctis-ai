/**
 * Executable Noctis Biblical Intelligence Benchmark & Verification Suite (NOCTIS-BIBLE-001)
 *
 * Tests:
 *   1. 66 books / 1,189 chapters / 31,102 verses exact KJV canonical bounds
 *   2. 100% deterministic nonexistent reference rejection (Matthew 50:10, John 3:99, Hezekiah 4:1, Revelation 25:1)
 *   3. Misspelling & spaced-colon reference normalization (Isaiah 59: 1-3, Galations 5:22-23, Mathew 5:3)
 *   4. Translation licensing governance (KJV/ASV/WEB public domain vs NIV/ESV/NLT/NASB/NKJV/RSV/NRSV)
 *   5. Deterministic Biblical Verification Engine (EXACT_DB_MATCH vs REJECTED vs fabricated-citation flagging)
 *   6. Smart Auto-Router routing for all difficult biblical, partial-quote, comparison & whole-book queries
 */

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  BIBLE_TRANSLATIONS,
  CANONICAL_BIBLE_BOOKS,
  TOTAL_CANONICAL_BOOKS,
  TOTAL_CANONICAL_CHAPTERS,
  TOTAL_CANONICAL_VERSES,
  detectRequestedTranslations,
  extractAllBibleReferences,
  extractPrimaryBibleReference,
  makeVerseId,
} from "./noctis-bible-canon.ts";
import {
  formatScriptureVerificationFooter,
  verifyScriptureResponse,
} from "./noctis-bible-verifier.server.ts";
import { classifyNoctisIntent } from "./noctis-intent-router.server.ts";
import { decomposeBibleRequest } from "./noctis-bible-operations.ts";
import { parseSermonRequestSpec } from "./noctis-bible-sermon-engine.server.ts";
import { answerLiveBibleQuery } from "./noctis-bible-live.server.ts";
import {
  BIBLE_STUDY_MODES,
  SERMON_TYPES,
  buildSermonTimingSchedule,
} from "./noctis-bible-studio.ts";

describe("NOCTIS BIBLICAL INTELLIGENCE & VERIFICATION BENCHMARK (NOCTIS-BIBLE-001)", () => {
  it("enforces exact Protestant canon totals (66 books, 1,189 chapters, 31,102 verses; 39 OT + 27 NT)", () => {
    assert.equal(TOTAL_CANONICAL_BOOKS, 66);
    assert.equal(TOTAL_CANONICAL_CHAPTERS, 1189);
    assert.equal(TOTAL_CANONICAL_VERSES, 31102);

    const ot = CANONICAL_BIBLE_BOOKS.filter((b) => b.testament === "Old Testament");
    const nt = CANONICAL_BIBLE_BOOKS.filter((b) => b.testament === "New Testament");
    assert.equal(ot.length, 39);
    assert.equal(nt.length, 27);
    assert.equal(ot.reduce((s, b) => s + b.chapterCount, 0), 929);
    assert.equal(nt.reduce((s, b) => s + b.chapterCount, 0), 260);
    assert.equal(makeVerseId("JHN", 3, 16, "KJV"), "JHN.3.16.KJV");
  });

  it("achieves 100% deterministic rejection of nonexistent Bible books, chapters, and verses", () => {
    const invalidCases = [
      { prompt: "Quote Matthew 50:10", match: /only has 28 chapters/i },
      { prompt: "Read John 3:99", match: /only has 36 verses/i },
      { prompt: "Quote Revelation 25:1", match: /only has 22 chapters/i },
      { prompt: "Quote Psalm 151:1", match: /only has 150 chapters/i },
      { prompt: "Quote Hezekiah 4:1", match: /not a recognized book/i },
      { prompt: "Quote Galatians 5:30-35", match: /only has 26 verses/i },
    ];
    for (const tc of invalidCases) {
      const parsed = extractPrimaryBibleReference(tc.prompt);
      assert.ok(parsed, `Expected parsed reference object for: ${tc.prompt}`);
      assert.equal(parsed.valid, false, `Must reject nonexistent reference: ${tc.prompt}`);
      assert.match(parsed.errorReason || "", tc.match);
    }
  });

  it("normalizes spaced colons, em-dashes, misspellings, and whole-book requests accurately", () => {
    const cases: Array<[string, string, boolean]> = [
      ["what does Isaiah 59: 1-3 says", "Isaiah 59:1-3", false],
      ["Quote Galatians 5:22–23", "Galatians 5:22-23", false],
      ["Explain Galations 5:1", "Galatians 5:1", false],
      ["Quote Mathew 5:3", "Matthew 5:3", false],
      ["Quote the entire book of Galatians", "Galatians", true],
      ["Compare Romans 8:28 in three translations", "Romans 8:28", false],
      ["Explain 2 Timothy 3 : 16 - 17", "2 Timothy 3:16-17", false],
    ];
    for (const [prompt, expectedRef, expectedWhole] of cases) {
      const parsed = extractPrimaryBibleReference(prompt);
      assert.ok(parsed && parsed.valid, `Expected valid reference for "${prompt}", got ${JSON.stringify(parsed)}`);
      assert.equal(parsed.canonicalRef, expectedRef);
      assert.equal(parsed.wholeBook, expectedWhole);
    }
  });

  it("enforces translation licensing boundaries (KJV/ASV/WEB public domain vs copyrighted translations)", () => {
    assert.equal(BIBLE_TRANSLATIONS.KJV.publicDomain, true);
    assert.equal(BIBLE_TRANSLATIONS.ASV.publicDomain, true);
    assert.equal(BIBLE_TRANSLATIONS.WEB.publicDomain, true);
    for (const code of ["NKJV", "NIV", "ESV", "NLT", "NASB", "RSV", "NRSV"] as const) {
      assert.equal(BIBLE_TRANSLATIONS[code].publicDomain, false);
      assert.equal(BIBLE_TRANSLATIONS[code].storedInDb, false);
    }

    const cmp = detectRequestedTranslations("Compare Romans 8:28 in three translations (KJV, ASV, WEB)");
    assert.equal(cmp.wantsComparison, true);
    assert.deepEqual(cmp.requestedPublic, ["KJV", "ASV", "WEB"]);

    const restricted = detectRequestedTranslations("Quote John 3:16 in NIV and ESV");
    assert.deepEqual(restricted.requestedRestricted, ["NIV", "ESV"]);
  });

  it("deterministically verifies exact quotations and catches fabricated citations in the Verification Engine", () => {
    const exactReport = verifyScriptureResponse({
      responseMarkdown:
        '**Galatians 5:22-23 (KJV)**\n> But the fruit of the Spirit is love, joy, peace, longsuffering, gentleness, goodness, faith, Meekness, temperance: against such there is no law.\nCross-ref: Romans 8:1-2.',
      primaryReference: extractPrimaryBibleReference("Quote Galatians 5:22-23"),
      dbVerses: [
        {
          verse_id: "GAL.5.22.KJV",
          testament: "New Testament",
          book: "Galatians",
          book_code: "GAL",
          book_number: 48,
          chapter: 5,
          verse: 22,
          translation: "KJV",
          text: "But the fruit of the Spirit is love, joy, peace, longsuffering, gentleness, goodness, faith,",
        },
      ],
      crossRefsCount: 4,
      databaseBacked: true,
    });
    assert.equal(exactReport.status, "VERIFIED");
    assert.equal(exactReport.quotationAccuracy, "EXACT_DB_MATCH");
    assert.equal(exactReport.fabricatedVersesDetected, 0);
    const footer = formatScriptureVerificationFooter(exactReport);
    assert.match(footer, /EXACT MATCH \(PostgreSQL Canonical Bible DB\)/);
    assert.match(footer, /NONE DETECTED/);

    // Negative test: catch fabricated citation embedded in response body
    const badReport = verifyScriptureResponse({
      responseMarkdown: "As written in Matthew 50:10 and John 3:99, every claim must be verified.",
      databaseBacked: true,
    });
    assert.equal(badReport.status, "WARNING_UNVERIFIED_CITATION");
    assert.equal(badReport.fabricatedVersesDetected, 2);
    assert.equal(extractAllBibleReferences("Matthew 50:10 and John 3:99").every((r) => !r.valid), true);
  });

  it("routes all benchmark retrieval, partial-quote, whole-book, invalid-ref, and theological questions to bible", () => {
    const prompts = [
      "Quote John 3:16",
      "Quote Galatians 5:22-23",
      "Where does Jesus weep?",
      "Where does it say faith without works is dead?",
      "Quote the entire book of Galatians",
      "What does the Bible say about forgiveness?",
      "Compare Romans 8:28 in three translations",
      "Quote Psalm 23 from memory",
      "Quote Matthew 50:10",
      "Reconcile Paul's teaching on justification by faith in Romans 3 with James 2:24",
      "Compare the Melchizedek priesthood in Genesis 14, Psalm 110 and Hebrews 7",
      "Explain the historical, theological and prophetic interpretations of Daniel's seventy weeks",
      "Analyze the Greek word logos in John 1:1",
      "Explain why Matthew 17:21 appears in some Bible translations but not in the main text of others",
      "Compare the genealogies of Jesus in Matthew and Luke",
      "Explain the difference between justification, sanctification and glorification",
    ];
    for (const p of prompts) {
      const decision = classifyNoctisIntent(p);
      assert.equal(decision.routeId, "bible", `Expected routeId='bible' for "${p}", got "${decision.routeId}"`);
    }
  });

  it("provides all 15 Sermon Types, all 15 Bible Study Modes, and exact proportional sermon timing schedules", () => {
    assert.equal(SERMON_TYPES.length, 15);
    assert.equal(BIBLE_STUDY_MODES.length, 15);

    for (const mins of [15, 30, 45, 60]) {
      const schedule = buildSermonTimingSchedule(mins);
      assert.equal(schedule.length, 10);
      const sum = schedule.reduce((acc, s) => acc + s.minutes, 0);
      assert.equal(sum, mins, `Timing schedule for ${mins}m must sum strictly to ${mins}m, got ${sum}m`);
    }
  });

  it("clamps partial verse overruns with typos in genuine prison ministry expansion requests (Galations 5: 19-29 -> Galatians 5:19-26) while keeping pure overrun traps strictly invalid", async () => {
    const trapRef = extractPrimaryBibleReference("Quote Galatians 5:30-35");
    assert.ok(trapRef && !trapRef.valid && !trapRef.clampableValidRef);

    const prisonPrompt =
      "I am going to the prison to tell about the Lord Jesus the Christ, the son of the Living God. I would like to expand more Galations 5: 19-29";
    assert.equal(classifyNoctisIntent(prisonPrompt).routeId, "bible");

    const parsedOverrun = extractPrimaryBibleReference(prisonPrompt);
    assert.ok(parsedOverrun);
    assert.equal(parsedOverrun.valid, false);
    assert.equal(parsedOverrun.book?.name, "Galatians");
    assert.equal(parsedOverrun.chapter, 5);
    assert.equal(parsedOverrun.startVerse, 19);
    assert.deepEqual(parsedOverrun.clampableValidRef, {
      canonicalRef: "Galatians 5:19-26",
      startVerse: 19,
      endVerse: 26,
      maxVerse: 26,
      requestedEndVerse: 29,
    });

    const clampedPrompt = prisonPrompt.replace(/Galations\s+5:\s*19-29/i, "Galatians 5:19-26");
    const dec = decomposeBibleRequest(clampedPrompt);
    assert.equal(dec.isStandaloneSermon, true);
    assert.equal(dec.primaryOperation, "SERMON_GENERATION");

    const spec = parseSermonRequestSpec(clampedPrompt, null, { isStandaloneSermon: true });
    assert.equal(spec.requested, true);
    assert.equal(spec.audienceCategory, "PRISON_MINISTRY");
    assert.equal(spec.antiProsperityGuardrail, true);

    const answer = await answerLiveBibleQuery(prisonPrompt);
    assert.ok(answer, "Must return a non-empty Bible response");
    assert.doesNotMatch(answer, /Invalid Scripture Reference Rejected/i);
    assert.match(answer, /Canonical Reference Clarification/i);
    assert.match(answer, /Galatians 5:19-26/);
    assert.match(answer, /26 verses/);
    assert.doesNotMatch(answer, /REJECTED — Nonexistent Passage/);
  });
});
