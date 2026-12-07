/**
 * Noctis Independent Sermon Intelligence (NOCTIS-SERMON-001) & Advanced Scholarship Acceptance Suite
 *
 * Verifies:
 *   1. >= 99% (100%) SERMON_GENERATION primary intent classification (never misclassified as CROSS_SCRIPTURE_COMPARISON)
 *   2. Automatic detection of topic, audience (all 7 contexts), duration, page count, format (all 4), & chapter ranges (Genesis 37-50)
 *   3. Galatians 13-mismatch bug permanently fixed (intentionally undisplayed verses != mismatches; zero contradictory reports)
 *   4. Reproducible SHA-256 quotation verification hash, Query Execution ID, Dataset Version & Per-Operation Execution Ledger
 *   5. Semantic 4-state task completion validation (NEVER marks heading-only or bare-time-stub sermons COMPLETE)
 *   6. Contextual Greek/Hebrew morphology & authoritative primary denominational sources
 *   7. Printable paginated PDF (%PDF-1.4) & OOXML DOCX (with explicit page breaks) sermon export
 *   8. Equivalent Quranic scholarship & Khutbah protocol with 0% unrelated domain bleed
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  classifyQuranCrossTextualOperation,
  decomposeBibleRequest,
  validateBibleTaskCompletion,
} from "./noctis-bible-operations.ts";
import {
  estimateSermonDuration,
  evaluateSermonQuality,
  parseSermonRequestSpec,
} from "./noctis-bible-sermon-engine.server.ts";
import {
  AUTHORITATIVE_DENOMINATIONAL_SOURCES,
  buildScholarshipDisciplineBlock,
  detectPastoralSufferingContext,
  detectRequestedDenominationalPerspective,
  detectScholarshipTopic,
  getContextualMorphologyForTerms,
  selectRelevantDenominationalSources,
} from "./noctis-bible-scholarship.ts";
import {
  addYearsFromBc,
  computeDaniel70WeeksCalculations,
  convert360DayYearsToSolar,
  detectChronologicalComputationNeed,
} from "./noctis-bible-chronology.ts";
import { deduplicateSubsumedReferences } from "./noctis-bible-cross-scriptural.ts";
import {
  formatScriptureVerificationFooter,
  verifyScriptureResponse,
} from "./noctis-bible-verifier.server.ts";
import {
  buildPaginatedSermonDocx,
  buildPaginatedSermonPdf,
} from "./noctis-sermon-export.server.ts";
import { classifyNoctisIntent } from "./noctis-intent-router.server.ts";
import { inferNaturalLanguage200Domains } from "./noctis-200d-natural-router.ts";
import type { DbBibleVerse } from "./noctis-bible-db.server.ts";

const PRISON_JOSEPH_SERMON_PROMPT = `I am going to preach at a prison this Sunday. Prepare a powerful 45-minute sermon titled "From the Prison to the Palace," based on the life of Joseph in Genesis 37–50.

Make it approximately four pages, organized as expanded preaching notes that I can easily read while standing before the congregation.

Explain how Joseph experienced betrayal, false accusations, imprisonment, disappointment, forgiveness and eventual restoration. Connect his experiences to the struggles of incarcerated individuals today.

Use verified King James Version Scripture quotations throughout. Include meaningful preaching illustrations, practical applications, encouragement, smooth transitions and a closing prayer.

Emphasize that faithfulness to God does not guarantee immediate physical release, wealth or earthly promotion.

Write the actual sermon, not a research report, a list of requirements or a brief outline. Make it spiritually meaningful, biblically accurate and suitable for oral delivery.`;

describe("NOCTIS-SERMON-001 & NOCTIS-BIBLE-SCHOLARSHIP-001 — Executable Acceptance Suite", () => {
  it("classifies standalone sermons across all 7 audiences as SERMON_GENERATION (NEVER CROSS_SCRIPTURE_COMPARISON) with 0% unrelated domain bleed", () => {
    const sermonPrompts: Array<{ prompt: string; expectedAudience: string; expectedFormat?: string }> = [
      { prompt: PRISON_JOSEPH_SERMON_PROMPT, expectedAudience: "PRISON_MINISTRY", expectedFormat: "PULPIT_NOTES" },
      { prompt: "Prepare a 30-minute expository sermon on Galatians 5:1-26 for our Sunday church congregation.", expectedAudience: "GENERAL_CONGREGATION" },
      { prompt: "Write a 20-minute sermon for youth and teenagers on 1 Timothy 4:12 as a brief outline.", expectedAudience: "YOUTH_MINISTRY", expectedFormat: "BRIEF_OUTLINE" },
      { prompt: "Prepare a comforting funeral sermon on Psalm 23 and John 14:1-6 as a full sermon manuscript.", expectedAudience: "FUNERAL", expectedFormat: "FULL_MANUSCRIPT" },
      { prompt: "Prepare a 40-minute revival sermon on Isaiah 55:6-7 as an expanded outline.", expectedAudience: "REVIVAL", expectedFormat: "EXPANDED_OUTLINE" },
      { prompt: "Write a 35-minute sermon for a leadership conference on Nehemiah 1-2.", expectedAudience: "LEADERSHIP_CONFERENCE" },
      { prompt: "Prepare a 25-minute sermon for a Bible study group on Romans 8:28-39.", expectedAudience: "BIBLE_STUDY" },
    ];

    for (const { prompt, expectedAudience, expectedFormat } of sermonPrompts) {
      const dec = decomposeBibleRequest(prompt);
      assert.equal(dec.primaryOperation, "SERMON_GENERATION", `Expected SERMON_GENERATION primary op for: ${prompt.slice(0, 60)}`);
      assert.equal(dec.isStandaloneSermon, true);
      assert.equal(dec.isCrossScriptural, false, `Must NOT misclassify sermon as CROSS_SCRIPTURE_COMPARISON: ${prompt.slice(0, 60)}`);

      const spec = parseSermonRequestSpec(prompt, null, { isStandaloneSermon: true });
      assert.equal(spec.audienceCategory, expectedAudience, `Audience mismatch for: ${prompt.slice(0, 60)}`);
      if (expectedFormat) {
        assert.equal(spec.format, expectedFormat, `Format mismatch for: ${prompt.slice(0, 60)}`);
      }

      const intent = classifyNoctisIntent(prompt);
      assert.equal(intent.routeId, "bible");

      const domains = inferNaturalLanguage200Domains(prompt, "bible", 3);
      for (const m of domains.matchedDomains) {
        assert.equal(m.routeId, "bible", `Unrelated domain bleed on sermon prompt: STEP ${m.step} ${m.domain}`);
      }
    }
  });

  it("extracts full Prison Sermon spec (title, 45 min, 4 pages, KJV, anti-prosperity guardrail, Genesis 37-50 chapter range)", () => {
    const dec = decomposeBibleRequest(PRISON_JOSEPH_SERMON_PROMPT);
    assert.equal(dec.chapterRangeRefs.length, 1);
    assert.equal(dec.chapterRangeRefs[0]?.bookCode, "GEN");
    assert.equal(dec.chapterRangeRefs[0]?.startChapter, 37);
    assert.equal(dec.chapterRangeRefs[0]?.endChapter, 50);

    const spec = parseSermonRequestSpec(PRISON_JOSEPH_SERMON_PROMPT, null, { isStandaloneSermon: true });
    assert.equal(spec.title, "From the Prison to the Palace");
    assert.equal(spec.durationMinutes, 45);
    assert.equal(spec.requestedPages, 4);
    assert.equal(spec.format, "PULPIT_NOTES");
    assert.equal(spec.audienceCategory, "PRISON_MINISTRY");
    assert.equal(spec.translation, "KJV");
    assert.equal(spec.antiProsperityGuardrail, true);
  });

  it("permanently fixes the Galatians 13-mismatch bug: intentionally undisplayed DB verses are NEVER mismatches, and contradictory reports are blocked", () => {
    const dbVerses: DbBibleVerse[] = Array.from({ length: 26 }, (_, i) => ({
      verse_id: `GAL.5.${i + 1}.KJV`,
      testament: "New Testament",
      book: "Galatians",
      book_code: "GAL",
      book_number: 48,
      chapter: 5,
      verse: i + 1,
      translation: "KJV",
      text: `Verse ${i + 1} standalone witness alpha${i + 1}beta${(i + 1) * 7} stand fast therefore in the liberty wherewith Christ hath made us free.`,
    }));

    // Sermon intentionally quotes verses 1–13 verbatim and omits verses 14–26
    const sermonText = dbVerses
      .slice(0, 13)
      .map((v) => `> **5:${v.verse}** ${v.text}`)
      .join("\n");

    const report = verifyScriptureResponse({
      responseMarkdown: sermonText,
      dbVerses,
      databaseBacked: true,
      operationsExecuted: ["SERMON_GENERATION"],
      passagesRetrieved: ["Galatians 5:1-26"],
    });

    assert.equal(report.versesRetrievedCount, 26);
    assert.equal(report.versesDisplayedCount, 13);
    assert.equal(report.fullQuotationsVerified, 13);
    assert.equal(report.intentionallyUndisplayedCount, 13);
    assert.equal(report.quotationMismatches, 0, "Intentionally undisplayed verses must NEVER be counted as mismatches!");
    assert.equal(report.retrievalStatus, "EXACT_MATCH");
    assert.match(report.quotationVerificationSha256, /^[a-f0-9]{64}$/);
    assert.match(report.queryExecutionId, /^NBQ-\d{8}-[A-F0-9]{8}$/);

    // Negative check: if an out-of-bounds reference (Galatians 7:1) IS present, NEVER report EXACT_MATCH
    const badReport = verifyScriptureResponse({
      responseMarkdown: `${sermonText}\nSee Galatians 7:1 for more.`,
      dbVerses,
      databaseBacked: true,
    });
    assert.equal(badReport.quotationMismatches, 1);
    assert.notEqual(badReport.retrievalStatus, "EXACT_MATCH", "Contradictory EXACT_MATCH with mismatches must be impossible");

    const footer = formatScriptureVerificationFooter(report);
    assert.ok(footer.includes("Query Execution ID"));
    assert.ok(footer.includes("Quotation Verification SHA-256"));
    assert.ok(footer.includes("Intentionally Undisplayed: **13**"));
  });

  it("semantic 4-state validator rejects heading-only / bare-time-stub sermons and distinguishes speaking-rate durations", () => {
    const spec = parseSermonRequestSpec(PRISON_JOSEPH_SERMON_PROMPT, null, { isStandaloneSermon: true });
    const bareStub = "# From the Prison to the Palace\n0-5 min: Intro.\n5-20 min: Point 1.\n20-35 min: Point 2.\n35-45 min: Prayer. Amen.";
    const stubEval = evaluateSermonQuality(bareStub, spec);
    assert.notEqual(stubEval.status, "COMPLETED", "Bare time stub must NEVER be marked COMPLETED");
    assert.equal(stubEval.isMereTimeStub, true);

    const msEst = estimateSermonDuration("word ".repeat(2000), "FULL_MANUSCRIPT");
    const notesEst = estimateSermonDuration("word ".repeat(2000), "PULPIT_NOTES");
    assert.ok(
      notesEst.estimatedMinutesHigh > msEst.estimatedMinutesHigh,
      "Expanded pulpit notes must estimate longer oral delivery duration than identical word count in verbatim manuscript",
    );

    // Multi-task prompt where Task 15 is only a 2-line stub MUST report PARTIAL/FAILED, never COMPLETE
    const multiPrompt = `Compare Romans 3:28 and James 2:24.\n1. Quote Romans 3:28.\n2. Analyze Greek pistis.\n3. Prepare a 30-minute sermon titled "Faith That Works".`;
    const dec = decomposeBibleRequest(multiPrompt);
    const badMulti = `## 1. Verbatim\n> 3:28 Therefore we conclude...\n## 2. Greek\nPistis means faith.\n## 3. Sermon\n0-30 min: Preach faith that works. Amen.`;
    const val = validateBibleTaskCompletion({
      decomposition: dec,
      responseMarkdown: badMulti,
      requiredCanonicalRefs: ["Romans 3:28", "James 2:24"],
    });
    assert.equal(val.complete, false, "Thin stub multi-task draft must NOT be marked complete");
    assert.ok(val.partialCount + val.failedCount >= 1);
  });

  it("provides contextual Greek/Hebrew morphology and authoritative primary denominational sources", () => {
    const morph = getContextualMorphologyForTerms(["G4102", "G2041", "G1344", "G3551", "G5485"], []);
    assert.equal(morph.length, 5);
    for (const m of morph) {
      assert.ok(m.contextualForms.length >= 2, `Expected >=2 contextual parsed forms for ${m.strongsId}`);
      assert.ok(m.lexicalVsTheologicalNote.length > 20);
    }

    assert.ok(AUTHORITATIVE_DENOMINATIONAL_SOURCES.some((s) => s.primaryDocuments.some((d) => /Augsburg Confession/i.test(d))));
    assert.ok(AUTHORITATIVE_DENOMINATIONAL_SOURCES.some((s) => s.primaryDocuments.some((d) => /Westminster Confession/i.test(d))));
    assert.ok(AUTHORITATIVE_DENOMINATIONAL_SOURCES.some((s) => s.primaryDocuments.some((d) => /Council of Trent/i.test(d))));
    assert.ok(AUTHORITATIVE_DENOMINATIONAL_SOURCES.some((s) => s.primaryDocuments.some((d) => /Dositheus|Chrysostom/i.test(d))));

    assert.equal(detectRequestedDenominationalPerspective("Compare Protestant, Roman Catholic and Eastern Orthodox views"), "NEUTRAL_COMPARATIVE");
    assert.equal(detectRequestedDenominationalPerspective("Explain this from an Eastern Orthodox perspective"), "EASTERN_ORTHODOX");

    const block = buildScholarshipDisciplineBlock({ perspective: "NEUTRAL_COMPARATIVE", morphologyEntries: morph });
    assert.ok(block.includes("EXPLICIT BIBLICAL CHRONOLOGY"));
    assert.ok(block.includes("Luke 23:42"));
  });

  it("generates real, valid multi-page paginated PDF and OOXML DOCX sermon exports", () => {
    const sample4PageSermon = [
      "# From the Prison to the Palace",
      "## Page 1",
      "Opening introduction and Point 1 content with verified Scripture.",
      "> **39:2** And the LORD was with Joseph, and he was a prosperous man.",
      "## Page 2",
      "Point 2 content covering false accusation and prison endurance.",
      "## Page 3",
      "Point 3 content covering forgiveness and God's sovereign purpose.",
      "## Page 4",
      "Practical applications, conclusion, and closing prayer. Amen.",
    ].join("\n\n");

    const pdf = buildPaginatedSermonPdf("From the Prison to the Palace", sample4PageSermon);
    const pdfStr = Buffer.from(pdf).toString("latin1");
    assert.ok(pdfStr.startsWith("%PDF-1.4"), "Valid PDF header required");
    assert.ok(pdfStr.includes("/Count 4"), "PDF must preserve all 4 explicit sermon pages");
    assert.ok(pdfStr.includes("%%EOF"), "Valid PDF EOF required");

    const docx = buildPaginatedSermonDocx("From the Prison to the Palace", sample4PageSermon);
    assert.equal(docx[0], 0x50, "Valid ZIP/DOCX magic byte P");
    assert.equal(docx[1], 0x4b, "Valid ZIP/DOCX magic byte K");
    assert.ok(docx.length > 600, "Non-trivial DOCX archive expected");
  });

  it("applies equivalent advanced scholarship & Khutbah standards to Quranic queries (Action #26)", () => {
    const q = "Prepare a Friday Khutbah comparing Surah Yusuf (12) and Surah Al-Qasas (28) with Arabic sarf/nahw morphology and classical Sunni and Shia tafsir.";
    const op = classifyQuranCrossTextualOperation(q);
    assert.equal(op.isQuranQuery, true);
    assert.ok(op.operations.includes("KHUTBAH_SERMON_GENERATION"));
    assert.ok(op.systemGuidance.includes("sarf"));
    assert.ok(op.systemGuidance.includes("Asbab al-Nuzul"));
  });

  it("fixes Test 10 defects: topic-ranked providence sources, pastoral protocol, Romans 8:28 preserved, no unrequested SIDE_BY_SIDE_TABLE, & synergei 6-layer morphology", () => {
    const test10 = `Why does God allow righteous people to suffer while wicked people sometimes prosper? Explain Psalm 73, Romans 8, Romans 8:28, Ecclesiastes 9:11, John 9:1-3, Luke 13:1-5, Psalm 91.
1. Explain Job's suffering.
2. Explain Psalm 73.
3. Explain unanswered prayers.
4. Explain Romans 8:28.
5. Provide compassionate pastoral applications for cancer, bereavement, imprisonment, and financial hardship.`;

    assert.equal(detectScholarshipTopic(test10), "PROVIDENCE_SUFFERING_EVIL");
    const sources = selectRelevantDenominationalSources(test10);
    assert.ok(sources.some((s) => s.primaryDocuments.some((d) => /Chapter V.*Providence/i.test(d))));
    assert.ok(sources.some((s) => s.primaryDocuments.some((d) => /§§302–314/.test(d))));
    assert.ok(!sources.some((s) => s.primaryDocuments.some((d) => /Council of Trent/i.test(d))), "Justification sources must NOT bleed into suffering/providence queries");

    const pastoral = detectPastoralSufferingContext(test10);
    assert.equal(pastoral.isPastoralSuffering, true);
    assert.ok(pastoral.recommendedSupportingRefs.includes("2 Corinthians 12:7-9"));
    assert.ok(pastoral.pastoralProtocolBlock.includes("medical treatment"));

    const dec = decomposeBibleRequest(test10);
    assert.ok(!dec.requiredTasks.includes("SIDE_BY_SIDE_TABLE"), "Must NOT require SIDE_BY_SIDE_TABLE when user never requested a table!");

    // Explicitly requested Romans 8:28 must NOT be dropped when bare Romans 8 also appears
    const deduped = deduplicateSubsumedReferences(dec.explicitRefs);
    assert.ok(deduped.some((r) => r.canonicalRef === "Romans 8:28"), "Explicit Romans 8:28 must never be subsumed away by bare Romans 8");

    // 6-layer Romans 8:28 synergei morphology profile including P46/B manuscript variant
    const morph = getContextualMorphologyForTerms([], [], test10);
    assert.ok(morph.some((m) => m.strongsId === "G4903" && /P46/i.test(m.contextualForms[0]?.inflectedForm || "")));
  });

  it("computes exact BC/AD chronology with NO year zero and separates 360-day assumption vs. solar/lunisolar calendar (Test 11 — Daniel 9:24-27)", () => {
    // Verify exact NO year-zero arithmetic
    assert.equal(addYearsFromBc(457, 483).label, "AD 27");
    assert.equal(addYearsFromBc(457, 490).label, "AD 34");
    assert.equal(addYearsFromBc(445, 483).label, "AD 39");
    assert.equal(addYearsFromBc(444, 476).label, "AD 33");
    assert.equal(addYearsFromBc(421, 490).label, "AD 70");
    assert.equal(addYearsFromBc(538, 483).label, "55 BC");

    // Verify exact 360-day prophetic-year conversion
    const conv = convert360DayYearsToSolar(483);
    assert.equal(conv.totalDays, 173880);
    assert.equal(conv.wholeYears, 476);

    const models = computeDaniel70WeeksCalculations();
    assert.ok(models.length >= 6);

    const test11 = "Conduct a comprehensive historical, mathematical, linguistic and theological investigation of Daniel's prophecy of the seventy weeks in Daniel 9:24-27.";
    assert.equal(detectScholarshipTopic(test11), "PROPHECY_ESCHATOLOGY_DANIEL");
    const chrono = detectChronologicalComputationNeed(test11);
    assert.equal(chrono.needed, true);
    assert.ok(chrono.formattedEvidenceBlock.includes("NO YEAR ZERO"));
    assert.ok(chrono.formattedEvidenceBlock.includes("LUNISOLAR"));

    const morph = getContextualMorphologyForTerms([], [], test11);
    assert.ok(morph.some((m) => m.strongsId === "H7620"));
    assert.ok(morph.some((m) => m.strongsId === "H4899"));
    assert.ok(morph.some((m) => m.strongsId === "H8251"));
  });
});
