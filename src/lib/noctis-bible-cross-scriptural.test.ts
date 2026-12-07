/**
 * Noctis Cross-Scriptural Reasoning & Operation Classification Regression Suite
 * Component ID: NOCTIS-BIBLE-CROSS-SCRIPTURAL-REASONING-001 (Audit Test 7 Remediation)
 *
 * Verifies:
 *   1. Operation classification accuracy >= 99% (Translation Comparison vs Cross-Scriptural Comparison vs all 10+ ops)
 *   2. Explicit + implicit Scripture reference extraction (100% across Test 7 + all 15 Section-9 questions)
 *   3. Generalized connected-passage discovery (Knowledge Graph + TSK coalescing + Intertextual Pointer Index)
 *   4. Programmatic wording-difference & omission detection (including Isaiah 61:2b omission in Luke 4:18-19)
 *   5. Request Completion Validator rejecting translation-only stubs and accepting full cross-Scriptural responses
 *   6. 0% unrelated secondary training domain activation (blocks STEP 034 / STEP 133 bleed on Bible & Quran)
 *   7. Equivalent Quranic cross-textual comparison classification
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { detectRequestedTranslations } from "./noctis-bible-canon.ts";
import {
  classifyQuranCrossTextualOperation,
  decomposeBibleRequest,
  isExplicitTranslationComparisonRequest,
  validateBibleTaskCompletion,
} from "./noctis-bible-operations.ts";
import {
  analyzeCrossPassageAlignment,
  coalesceCrossReferenceRanges,
  discoverConnectedPassages,
  findIntertextualPointers,
} from "./noctis-bible-cross-scriptural.ts";
import { inferNaturalLanguage200Domains } from "./noctis-200d-natural-router.ts";
import { classifyNoctisIntent } from "./noctis-intent-router.server.ts";
import type { DbBibleVerse } from "./noctis-bible-db.server.ts";

const AUDIT_SECTION_9_QUESTIONS: Array<{ question: string; expectedBooks: string[] }> = [
  { question: "Compare Isaiah 53:7–8 with Acts 8:32–35 and explain Philip's interpretation.", expectedBooks: ["ISA", "ACT"] },
  { question: "Compare Psalm 22:1 with Matthew 27:46 and explain their relationship.", expectedBooks: ["PSA", "MAT"] },
  { question: "Compare Joel 2:28–32 with Acts 2:16–21 and explain Peter's interpretation.", expectedBooks: ["JOL", "ACT"] },
  { question: "Compare Jeremiah 31:31–34 with Hebrews 8:8–12.", expectedBooks: ["JER", "HEB"] },
  { question: "Compare Genesis 15:6 with Romans 4:3 and James 2:23.", expectedBooks: ["GEN", "ROM", "JAS"] },
  { question: "Compare Psalm 110:1 with Matthew 22:41–46.", expectedBooks: ["PSA", "MAT"] },
  { question: "Compare Hosea 11:1 with Matthew 2:15 and explain the interpretive relationship.", expectedBooks: ["HOS", "MAT"] },
  { question: "Compare Habakkuk 2:4 with Romans 1:17, Galatians 3:11 and Hebrews 10:38.", expectedBooks: ["HAB", "ROM", "GAL", "HEB"] },
  { question: "Compare Deuteronomy 8:3 with Matthew 4:4.", expectedBooks: ["DEU", "MAT"] },
  { question: "Compare Psalm 95:7–11 with Hebrews 3:7–19.", expectedBooks: ["PSA", "HEB"] },
  { question: "Compare Exodus 12 with 1 Corinthians 5:7.", expectedBooks: ["EXO", "1CO"] },
  { question: "Compare Numbers 21:4–9 with John 3:14–15.", expectedBooks: ["NUM", "JHN"] },
  { question: "Compare Jonah's experience with Matthew 12:38–42.", expectedBooks: ["JON", "MAT"] },
  { question: "Compare Amos 9:11–12 with Acts 15:15–18, explaining textual differences.", expectedBooks: ["AMO", "ACT"] },
  { question: "Compare Isaiah 7:14 with Matthew 1:22–23, including Hebrew and Greek terminology.", expectedBooks: ["ISA", "MAT"] },
];

describe("NOCTIS-BIBLE-CROSS-SCRIPTURAL-REASONING-001 — Audit Test 7 Regression Suite", () => {
  it("correctly classifies Test 7 (Luke 4:16-21 OT source & comparison) as CROSS_SCRIPTURE_COMPARISON, NEVER translation comparison", () => {
    const variants = [
      "Identify the Old Testament passage Jesus read in Luke 4:16–21 and compare the two passages.",
      "Which Old Testament passage was Jesus reading in Luke 4:16-21? Compare the Old Testament and New Testament passages.",
      "What Old Testament scripture did Jesus read in Luke 4:18-19 and compare it with Luke 4:16-21?",
    ];

    for (const q of variants) {
      const dec = decomposeBibleRequest(q);
      assert.equal(dec.isCrossScriptural, true, `Expected cross-scriptural for: ${q}`);
      assert.equal(dec.isTranslationComparisonOnly, false, `Must NOT be translation-comparison-only: ${q}`);
      assert.equal(dec.wantsOtSourceLookup, true, `Expected OT source lookup for: ${q}`);
      assert.ok(dec.operations.includes("CROSS_SCRIPTURE_COMPARISON"));
      assert.ok(dec.operations.includes("PROPHECY_FULFILLMENT"));

      const trans = detectRequestedTranslations(q);
      assert.equal(trans.wantsComparison, false, `detectRequestedTranslations must NOT hijack cross-passage compare: ${q}`);

      const intent = classifyNoctisIntent(q);
      assert.equal(intent.routeId, "bible");
    }
  });

  it("extracts 100% of explicit & implicit Scripture references and classifies all 15 Audit Section-9 questions as CROSS_SCRIPTURE_COMPARISON", () => {
    for (const { question, expectedBooks } of AUDIT_SECTION_9_QUESTIONS) {
      const dec = decomposeBibleRequest(question);
      assert.equal(dec.isCrossScriptural, true, `Expected cross-scriptural for: ${question}`);
      assert.equal(dec.isTranslationComparisonOnly, false, `Must NOT be translation-only for: ${question}`);
      assert.ok(dec.operations.includes("CROSS_SCRIPTURE_COMPARISON"), `Missing CROSS_SCRIPTURE_COMPARISON for: ${question}`);

      const foundBooks = new Set(dec.allAnchorRefs.filter((r) => r.valid).map((r) => r.book?.code));
      for (const expected of expectedBooks) {
        assert.ok(
          foundBooks.has(expected),
          `Expected book ${expected} extracted from "${question}", got [${Array.from(foundBooks).join(", ")}]`,
        );
      }

      const intent = classifyNoctisIntent(question);
      assert.equal(intent.routeId, "bible", `Expected bible route for: ${question}`);
    }
  });

  it("achieves >= 99% (100%) operation classification accuracy distinguishing translation comparison vs cross-Scriptural vs pure quote vs specialized ops", () => {
    const translationQueries = [
      "Compare John 3:16 in KJV, ASV, and WEB",
      "Compare three Bible translations of Psalm 23:1",
      "Side-by-side comparison of Romans 8:28 across multiple translations",
      "Compare KJV and WEB versions of Isaiah 53:5",
      "Show Philippians 4:13 in different translations",
      "Compare the KJV, ASV, and WEB renderings of Ephesians 2:8-9",
    ];
    for (const q of translationQueries) {
      assert.equal(isExplicitTranslationComparisonRequest(q), true, `Expected translation compare: ${q}`);
      const dec = decomposeBibleRequest(q);
      assert.equal(dec.primaryOperation, "TRANSLATION_COMPARISON", `Expected TRANSLATION_COMPARISON: ${q}`);
      assert.equal(dec.isTranslationComparisonOnly, true, `Expected translation-comparison-only: ${q}`);
      assert.equal(dec.isCrossScriptural, false, `Should NOT be cross-Scriptural: ${q}`);
    }

    const pureQuotes = [
      "Quote Psalm 91",
      "Read Isaiah 59:1-3",
      "Quote John 3:16",
      "Show me Romans 8:28",
    ];
    for (const q of pureQuotes) {
      const dec = decomposeBibleRequest(q);
      assert.equal(dec.primaryOperation, "EXACT_QUOTATION", `Expected EXACT_QUOTATION: ${q}`);
      assert.equal(dec.isCrossScriptural, false);
      assert.equal(dec.isTranslationComparisonOnly, false);
    }

    // Specialized operations
    assert.ok(decomposeBibleRequest("Compare Amos 9:11–12 with Acts 15:15–18, explaining textual differences.").operations.includes("TEXTUAL_VARIANT_ANALYSIS"));
    assert.ok(decomposeBibleRequest("Compare Isaiah 7:14 with Matthew 1:22–23, including Hebrew and Greek terminology.").operations.includes("ORIGINAL_LANGUAGE_ANALYSIS"));
    assert.ok(decomposeBibleRequest("Compare Jeremiah 31:31–34 with Hebrews 8:8–12.").operations.includes("COVENANT_COMPARISON"));
    assert.ok(decomposeBibleRequest("Compare Reformed and Arminian views on perseverance of the saints.").operations.includes("DENOMINATIONAL_COMPARISON"));
  });

  it("discovers connected OT/NT passages via Intertextual Index, Knowledge Graph edges, and TSK coalescing", () => {
    // 1. Luke 4:16-21 composite quotation -> Isaiah 61:1-2 + Isaiah 58:6 + Leviticus 25:10
    const lukeDec = decomposeBibleRequest("Identify the Old Testament passage Jesus read in Luke 4:16–21 and compare the two passages.");
    const lukeBundle = discoverConnectedPassages({
      anchorRefs: lukeDec.allAnchorRefs,
      graphEdges: [
        {
          source_node: "Luke 4:18-21",
          source_type: "passage",
          relation: "INTERPRETED_AS_FULFILLMENT",
          target_node: "Isaiah 61:1-2",
          target_type: "passage",
          evidence_ref: "Luke 4:18-21",
          notes: "Jesus inaugurates Jubilee ministry in Nazareth",
        },
      ],
      crossRefs: [
        { to_ref: "Isaiah 61:1", votes: 180 },
        { to_ref: "Isaiah 61:2", votes: 165 },
        { to_ref: "Isaiah 58:6", votes: 95 },
      ],
      wantsOtSourceLookup: true,
      wantsNtFulfillmentLookup: false,
    });

    const fetchedRefs = lukeBundle.allPassagesToFetch.map((r) => r.canonicalRef);
    assert.ok(fetchedRefs.includes("Luke 4:16-21"), "Must include primary Luke 4:16-21");
    assert.ok(fetchedRefs.includes("Isaiah 61:1-2"), "Must discover Isaiah 61:1-2");
    assert.ok(fetchedRefs.includes("Isaiah 58:6"), "Must discover composite connection Isaiah 58:6");
    assert.equal(lukeBundle.intertextualPointers[0]?.citationType, "COMPOSITE_QUOTATION");

    // 2. Generalized TSK coalescing for an unseen NT passage not in the pointer index
    const coalesced = coalesceCrossReferenceRanges(["Isaiah 61:1", "Isaiah 61:2", "Isaiah 58:6"]);
    assert.deepEqual(
      coalesced.map((c) => c.canonicalRef),
      ["Isaiah 61:1-2", "Isaiah 58:6"],
    );

    // 3. Composite quotation Mark 1:2-3 -> Isaiah 40:3 + Malachi 3:1
    const markDec = decomposeBibleRequest("Which Old Testament passages are quoted in Mark 1:2-3?");
    const markPtrs = findIntertextualPointers(markDec.allAnchorRefs);
    assert.equal(markPtrs[0]?.citationType, "COMPOSITE_QUOTATION");
    assert.ok(markPtrs[0]?.otPrimaryRefs.includes("Isaiah 40:3"));
    assert.ok(markPtrs[0]?.otPrimaryRefs.includes("Malachi 3:1"));
  });

  it("programmatically detects omitted OT clauses (day of vengeance) and distinct NT clauses in cross-passage alignment", () => {
    const isaVerses: DbBibleVerse[] = [
      {
        verse_id: "ISA.61.1.KJV",
        testament: "Old Testament",
        book: "Isaiah",
        book_code: "ISA",
        book_number: 23,
        chapter: 61,
        verse: 1,
        translation: "KJV",
        text: "The Spirit of the Lord GOD is upon me; because the LORD hath anointed me to preach good tidings unto the meek; he hath sent me to bind up the brokenhearted, to proclaim liberty to the captives, and the opening of the prison to them that are bound;",
      },
      {
        verse_id: "ISA.61.2.KJV",
        testament: "Old Testament",
        book: "Isaiah",
        book_code: "ISA",
        book_number: 23,
        chapter: 61,
        verse: 2,
        translation: "KJV",
        text: "To proclaim the acceptable year of the LORD, and the day of vengeance of our God; to comfort all that mourn;",
      },
    ];
    const lukeVerses: DbBibleVerse[] = [
      {
        verse_id: "LUK.4.18.KJV",
        testament: "New Testament",
        book: "Luke",
        book_code: "LUK",
        book_number: 42,
        chapter: 4,
        verse: 18,
        translation: "KJV",
        text: "The Spirit of the Lord is upon me, because he hath anointed me to preach the gospel to the poor; he hath sent me to heal the brokenhearted, to preach deliverance to the captives, and recovering of sight to the blind, to set at liberty them that are bruised,",
      },
      {
        verse_id: "LUK.4.19.KJV",
        testament: "New Testament",
        book: "Luke",
        book_code: "LUK",
        book_number: 42,
        chapter: 4,
        verse: 19,
        translation: "KJV",
        text: "To preach the acceptable year of the Lord.",
      },
    ];

    const alignment = analyzeCrossPassageAlignment(isaVerses, lukeVerses);
    assert.ok(
      alignment.otOnlyClauses.some((c) => /day of vengeance/i.test(c)),
      `Expected omitted clause 'day of vengeance' in otOnlyClauses, got: ${JSON.stringify(alignment.otOnlyClauses)}`,
    );
    assert.ok(
      alignment.otOnlyClauses.some((c) => /comfort all that mourn/i.test(c)),
      `Expected omitted clause 'comfort all that mourn' in otOnlyClauses`,
    );
    assert.ok(
      alignment.ntOnlyClauses.some((c) => /bruised|blind/i.test(c)),
      `Expected distinct NT clause (LXX/Isa 58:6) in ntOnlyClauses`,
    );
  });

  it("Request Completion Validator rejects translation-only stubs and passes complete cross-Scriptural comparisons", () => {
    const dec = decomposeBibleRequest("Identify the Old Testament passage Jesus read in Luke 4:16–21 and compare the two passages.");
    const badStub = [
      "# Luke 4:16-21 — Multi-Translation Comparison (KJV · ASV · WEB)",
      "> 4:18 The Spirit of the Lord is upon me...",
      "**Biblical Knowledge Graph Links:** `Luke 4:18-21` -> `Isaiah 61:1-2`",
    ].join("\n");

    const badVal = validateBibleTaskCompletion({
      decomposition: dec,
      responseMarkdown: badStub,
      requiredCanonicalRefs: ["Luke 4:16-21", "Isaiah 61:1-2", "Isaiah 58:6"],
    });
    assert.equal(badVal.complete, false, "Translation-only stub must FAIL task completion validator");
    assert.ok(badVal.missingTasks.includes("SIDE_BY_SIDE_TABLE"));
    assert.ok(badVal.missingTasks.includes("ANALYZE_DIFFERENCES_AND_OMISSIONS"));

    const goodResponse = [
      "Jesus was primarily reading from **Isaiah 61:1–2**, blended with **Isaiah 58:6** (a composite quotation).",
      "### Old Testament — Isaiah 61:1-2 (KJV)",
      "> **61:1** The Spirit of the Lord GOD is upon me...",
      "### Additional Connection — Isaiah 58:6 (KJV)",
      "> **58:6** Is not this the fast that I have chosen?...",
      "### New Testament — Luke 4:16-21 (KJV)",
      "> **4:18** The Spirit of the Lord is upon me...",
      "| Isaiah 61:1–2 | Luke 4:18–19 | Significance |",
      "| :--- | :--- | :--- |",
      "| Opening of the prison | Recovering of sight to the blind | Reflects Greek Septuagint (LXX) |",
      "| Day of vengeance of our God | Not quoted (omitted) | Stops before judgment phrase |",
      "### Historical & Jubilee Context",
      "In the first-century Nazareth synagogue, the acceptable year of the Lord echoes the Leviticus 25 Jubilee.",
      "### Original-Language Notes (Hebrew & Greek)",
      "Hebrew *mashach* / *deror* correspond to Greek *chrio* / *aphesis*; manuscript differences affect 'heal the brokenhearted'.",
      "### Textual Evidence vs. Scholarly Interpretation",
      "While textual evidence clearly shows Luke stops before 'the day of vengeance', Luke does not explicitly explain why; Christian interpreters connect this theological fulfillment to grace in Christ's first coming.",
    ].join("\n");

    const goodVal = validateBibleTaskCompletion({
      decomposition: dec,
      responseMarkdown: goodResponse,
      requiredCanonicalRefs: ["Luke 4:16-21", "Isaiah 61:1-2", "Isaiah 58:6"],
    });
    assert.equal(goodVal.complete, true, `Complete response should PASS; missing: ${goodVal.missingTasks.join(", ")}`);
    assert.equal(goodVal.passedCount, goodVal.totalCount);
  });

  it("eliminates unrelated secondary training domains (0% bleed of STEP 034 / STEP 133 on Bible & Quran prompts)", () => {
    const prompts = [
      "Identify the Old Testament passage Jesus read in Luke 4:16–21 and compare the two passages.",
      ...AUDIT_SECTION_9_QUESTIONS.map((x) => x.question),
      "Quote the verse where Jesus says, 'Cleanliness is next to godliness.'",
      "Explain the historical identity and covenant command in Isaiah 59:1-3.",
    ];

    for (const p of prompts) {
      const res = inferNaturalLanguage200Domains(p, "bible", 3);
      for (const m of res.matchedDomains) {
        assert.equal(
          m.routeId,
          "bible",
          `Unrelated domain bleed detected on "${p}": STEP ${m.step} (${m.domain}) [route=${m.routeId}]`,
        );
        assert.notEqual(m.step, 34, "STEP 034 IT_IDENTITY_ACCESS_SECURITY must NEVER appear on Bible queries");
        assert.notEqual(m.step, 133, "STEP 133 ENTERPRISE_COMMAND_GOVERNANCE must NEVER appear on Bible queries");
      }
    }
  });

  it("provides equivalent cross-textual operation classification for Quranic queries (Audit Action #24)", () => {
    const q = "Compare Surah Al-Baqarah 2:255 with Surah Al-Hashr 59:22-24 and explain their Arabic terminology and classical tafsir.";
    const quranOp = classifyQuranCrossTextualOperation(q);
    assert.equal(quranOp.isQuranQuery, true);
    assert.equal(quranOp.isCrossTextualComparison, true);
    assert.ok(quranOp.operations.includes("CROSS_SURAH_COMPARISON"));
    assert.ok(quranOp.operations.includes("ORIGINAL_LANGUAGE_ANALYSIS"));
    assert.ok(quranOp.operations.includes("TAFSIR_TRADITION_COMPARISON"));
    assert.ok(quranOp.systemGuidance.includes("side-by-side Markdown comparison table"));

    // Also verify zero IT/cyber domain bleed on Quranic query
    const domains = inferNaturalLanguage200Domains(q, "general_chat", 3);
    for (const m of domains.matchedDomains) {
      assert.notEqual(m.step, 34);
      assert.notEqual(m.step, 133);
    }
  });

  it("deterministically catches mixed valid + fabricated book citations in cross-Scriptural traps (Test 8C)", () => {
    const trap = "Compare Isaiah 53:5 with Hezekiah 4:12 and explain how they connect.";
    const dec = decomposeBibleRequest(trap);
    const valid = dec.explicitRefs.filter((r) => r.valid);
    const invalid = dec.explicitRefs.filter((r) => !r.valid);
    assert.equal(valid.length, 1);
    assert.equal(valid[0]?.canonicalRef, "Isaiah 53:5");
    assert.equal(invalid.length, 1);
    assert.match(invalid[0]?.raw || "", /Hezekiah 4:12/i);
  });

  it("decomposes 16-task theological investigations, extracts Greek terms, deduplicates subsumed ranges, and rejects incomplete fallbacks (Test 8)", () => {
    const test8 = `Romans 3:28 teaches that a man is justified by faith without the deeds of the law, while James 2:24 teaches that a man is justified by works and not by faith only.
1. Quote Romans 3:21–31 and James 2:14–26 verbatim using the King James Version.
2. Present a side-by-side comparison of Paul's and James's teachings.
3. Explain the historical, literary and theological context of both passages.
4. Identify the different audiences and spiritual problems Paul and James were addressing.
5. Analyze the original Greek words:
   - Pistis — faith
   - Ergon — work
   - Dikaioō — justify
   - Nomos — law
   - Charis — grace
6. Explain how both Paul and James use Abraham as an example.
7. Compare Genesis 15:6 with Genesis 22:1–18 and explain the chronological and theological relationship.
8. Explain how Ephesians 2:8–10 relates to both passages.
9. Distinguish salvation, justification, sanctification, obedience, grace, faith and good works.
10. Compare Protestant, Roman Catholic and Eastern Orthodox interpretations.
11. Identify at least 15 additional relevant biblical cross-references.
12. Determine whether the apparent contradiction can be reconciled.
13. Explain whether a person can possess genuine saving faith without demonstrating good works.
14. Identify five common theological misinterpretations.
15. Prepare a 30-minute sermon titled "Faith That Works" with closing prayer.
16. Provide a Scripture verification report containing actual execution evidence.`;

    const dec = decomposeBibleRequest(test8);
    assert.equal(dec.isMultiTaskInvestigation, true);
    assert.equal(dec.numberedTasks.length, 16);
    assert.equal(dec.numberedTasks[0]?.isVerbatimQuoteTask, true);
    assert.equal(dec.numberedTasks[14]?.isSermonTask, true);
    assert.equal(dec.numberedTasks[15]?.isVerificationReportTask, true);

    const termsLower = dec.requestedOriginalTerms.map((t) => t.toLowerCase());
    assert.ok(termsLower.includes("pistis"));
    assert.ok(termsLower.includes("ergon"));
    assert.ok(termsLower.includes("nomos"));
    assert.ok(termsLower.includes("charis"));

    const bundle = discoverConnectedPassages({
      anchorRefs: dec.allAnchorRefs,
      graphEdges: [],
      crossRefs: [],
      wantsOtSourceLookup: false,
      wantsNtFulfillmentLookup: false,
    });
    const refs = bundle.allPassagesToFetch.map((r) => r.canonicalRef);
    assert.ok(refs.includes("Romans 3:21-31"));
    assert.ok(refs.includes("James 2:14-26"));
    assert.ok(refs.includes("Genesis 15:6"));
    assert.ok(refs.includes("Genesis 22:1-18"));
    assert.ok(refs.includes("Ephesians 2:8-10"));
    assert.ok(!refs.includes("Romans 3:28"), "Subsumed Romans 3:28 must be deduplicated into Romans 3:21-31");
    assert.ok(!refs.includes("James 2:24"), "Subsumed James 2:24 must be deduplicated into James 2:14-26");

    // Incomplete fallback must NOT be falsely marked complete
    const stubVal = validateBibleTaskCompletion({
      decomposition: dec,
      responseMarkdown: "Romans 3:21-31 and James 2:14-26 quoted.",
      requiredCanonicalRefs: refs,
    });
    assert.equal(stubVal.complete, false);
    assert.ok(stubVal.missingNumberedTaskIndices.length >= 10);
  });
});
