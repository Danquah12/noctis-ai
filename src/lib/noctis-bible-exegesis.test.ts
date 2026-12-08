/**
 * Noctis Contextual Biblical Exegesis & Theological Reasoning Regression Suite
 * Component ID: NOCTIS-BIBLE-EXEGESIS-002
 *
 * Independently tests:
 *   1. Question-aware evidence retrieval & full-context expansion for Paul vs. James (Romans 3:28 & James 2:24)
 *      — verifies Abraham + Genesis 15:6 + Genesis 22 + Romans 3:21-31 + Romans 4 + James 2:14-26 + Gal 5:6 + Eph 2:8-10 + Titus 3:4-8
 *      — verifies Isaiah 59:7-8 is strictly excluded from dominating Paul vs. James
 *   2. Biblical chronological reasoning (Abraham Gen 12 -> 15:6 -> 17 -> 22; Covenants Abrahamic -> Mosaic 430 yrs -> Davidic -> New)
 *   3. Passage-anchored original-language lexical verification
 *      — verifies Isaiah 59:7 uses shod (H7701), sheber (H7667), nathib (H5410), dam (H1818), NEVER H4889 mashchith or H3541 koh
 *      — verifies Paul/James terms (G4102, G2041, G1344, G3049, G5048, H539, H2803) and Covenant terms (H1285, H5769, G1242, G3822, G4137, G2647)
 *   4. Intertextual classification: Romans 3:10-18 classified as SCRIPTURAL_CATENA with all 6 OT Psalm/Isaiah sources
 *   5. Advanced Covenant Benchmark: Genesis 17:7 everlasting covenant vs. Hebrews 8:13 obsolete first covenant
 *   6. Expanded Biblical Knowledge Graph (curated edges cover Abraham timeline, 4 covenants, catena, Israel/Church/Gentiles)
 *   7. 6-Axis Independent Semantic Completion Verification (honestly flags PARTIAL / INCOMPLETE on Isaiah-59 digression or missing traditions!)
 *   8. Adaptive response formatting (simple conversational vs. structured theological vs. sermon vs. classroom vs. facilitator)
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  detectAdaptiveBibleFormatMode,
  evaluateExegesisCompletion,
  EXTENDED_BIBLE_KNOWLEDGE_GRAPH_EDGES,
  getCuratedKnowledgeGraphEdgesForRefs,
  PASSAGE_ANCHORED_LEXICON,
  planQuestionAwareBiblicalEvidence,
} from "./noctis-bible-exegesis.ts";
import { findIntertextualPointers } from "./noctis-bible-cross-scriptural.ts";
import { extractAllBibleReferences } from "./noctis-bible-canon.ts";
import { detectAdversarialBiblicalPremise } from "./noctis-bible-modules.ts";
import { formatScriptureVerificationFooter, verifyScriptureResponse } from "./noctis-bible-verifier.server.ts";

describe("NOCTIS-BIBLE-EXEGESIS-002 — Contextual Biblical Exegesis & Theological Reasoning Suite", () => {
  it("1. Paul vs. James (Romans 3:28 & James 2:24): full-context retrieval, Abraham timeline, zero Isaiah 59 hijacking", () => {
    const q = "Do Paul in Romans 3:28 and James in James 2:24 contradict each other regarding faith, works, and justification?";
    const plan = planQuestionAwareBiblicalEvidence(q);
    assert.ok(plan, "Must activate JUSTIFICATION_FAITH_WORKS evidence plan");
    assert.equal(plan.archetype, "JUSTIFICATION_FAITH_WORKS");
    assert.equal(plan.formatMode, "STRUCTURED_THEOLOGICAL");

    const refs = plan.rankedPassages.map((p) => p.ref);
    for (const required of [
      "Romans 3:21-31",
      "Romans 4:1-12",
      "James 2:14-26",
      "Genesis 15:6",
      "Genesis 22:1-19",
      "Ephesians 2:8-10",
      "Galatians 2:16",
      "Galatians 5:6",
      "Titus 3:4-8",
    ]) {
      assert.ok(refs.includes(required), `Missing required full-context passage: ${required}`);
    }

    // Must exclude Isaiah 59:7-8 from dominating!
    assert.ok(plan.excludedIrrelevantRefs.includes("Isaiah 59:7-8"));

    // Must include the 4-stage Abraham chronological timeline (Gen 12 -> 15:6 -> 17 -> 22)
    assert.equal(plan.chronologicalStages.length, 4);
    assert.ok(plan.chronologicalStages[0]!.passage.includes("Genesis 12"));
    assert.ok(plan.chronologicalStages[1]!.passage.includes("Genesis 15:6"));
    assert.ok(plan.chronologicalStages[2]!.passage.includes("Genesis 17"));
    assert.ok(plan.chronologicalStages[3]!.passage.includes("Genesis 22"));

    // Must explain >= 5 major Christian traditions substantively
    assert.ok(plan.denominationalProfiles.length >= 5);
    const tradNames = plan.denominationalProfiles.map((d) => d.tradition.toLowerCase());
    assert.ok(tradNames.some((t) => t.includes("lutheran")));
    assert.ok(tradNames.some((t) => t.includes("reformed")));
    assert.ok(tradNames.some((t) => t.includes("catholic")));
    assert.ok(tradNames.some((t) => t.includes("orthodox")));
    assert.ok(tradNames.some((t) => t.includes("wesleyan") || t.includes("methodist")));

    // Curated KG edges must NOT pull Isaiah 59:7-8 on Paul vs. James!
    const kg = getCuratedKnowledgeGraphEdgesForRefs(["Romans 3:28", "James 2:24"], q, 12);
    assert.ok(kg.length >= 6);
    assert.ok(!kg.some((e) => /isaiah 59/i.test(`${e.source_node} ${e.target_node}`)), "KG must not inject Isaiah 59 into Paul vs. James");
  });

  it("2. Original-language lexical verification: exact Isaiah 59:7 Hebrew (H7701/H7667/H5410) & zero unanchored drift (H4889/H3541)", () => {
    const isa59Entries = PASSAGE_ANCHORED_LEXICON.filter((e) => e.topics.includes("isaiah_59"));
    const ids = isa59Entries.map((e) => e.strongsId);
    assert.ok(ids.includes("H7701"), "Isaiah 59:7 must anchor שֹׁד (shod, H7701)");
    assert.ok(ids.includes("H7667"), "Isaiah 59:7 must anchor שֶׁבֶר (sheber, H7667)");
    assert.ok(ids.includes("H5410"), "Isaiah 59:8 must anchor נָתִיב (nathib, H5410)");
    assert.ok(ids.includes("H1818"), "Isaiah 59:7 must anchor דָּם (dam, H1818)");
    assert.ok(!ids.includes("H4889"), "Must NEVER attach H4889 mashchith to Isaiah 59:7");
    assert.ok(!ids.includes("H3541"), "Must NEVER attach unrelated H3541 koh to Isaiah 59:7");

    // Verify all 9 required fields are populated on every anchored lexicon entry
    for (const entry of PASSAGE_ANCHORED_LEXICON) {
      assert.ok(entry.sourceText.length > 0);
      assert.ok(entry.verseLocations.length > 0, `Entry ${entry.strongsId} must specify exact verse locations`);
      assert.ok(entry.lemma.length > 0);
      assert.ok(/^[HG]\d+$/.test(entry.strongsId));
      assert.ok(entry.morphology.length > 0);
      assert.ok(entry.grammaticalFunction.length > 0);
      assert.ok(entry.contextualMeaning.length > 0);
      assert.ok(entry.alternativeTranslations.length > 0);
      assert.ok(entry.sourceProvenance.length > 0);
    }
  });

  it("3. Intertextual classification: Romans 3:10-18 classified as SCRIPTURAL_CATENA with all 6 OT Psalm & Isaiah sources", () => {
    const refs = extractAllBibleReferences("Analyze Romans 3:10-18 and its Old Testament quotations.");
    const ptrs = findIntertextualPointers(refs);
    const rom3 = ptrs.find((p) => p.id === "INTERTEXT-ROM-3-ISA-59");
    assert.ok(rom3, "Must locate Romans 3:10-18 pointer");
    assert.equal(rom3.citationType, "SCRIPTURAL_CATENA");
    for (const expectedOt of ["Psalm 14:1-3", "Psalm 5:9", "Psalm 140:3", "Psalm 10:7", "Isaiah 59:7-8", "Psalm 36:1"]) {
      assert.ok(rom3.otPrimaryRefs.includes(expectedOt), `Romans 3:10-18 catena missing OT source: ${expectedOt}`);
    }
  });

  it("4. Advanced Covenant Benchmark: Genesis 17:7 everlasting covenant vs. Hebrews 8:13 obsolete first covenant", () => {
    const q = [
      "If God promised Abraham an everlasting covenant in Genesis 17:7, why does Hebrews 8:13 describe the first covenant as obsolete?",
      "Analyze Genesis 12, Genesis 15, Genesis 17, Exodus 19–24, Jeremiah 31:31–34, Matthew 5:17–18, Romans 4, Romans 9–11, Galatians 3–4, and Hebrews 8–10.",
      "1. The differences between the Abrahamic, Mosaic, Davidic, and New Covenants.",
      "2. Which covenant Hebrews 8 describes as obsolete.",
      "3. Whether the promises made to Abraham remain relevant.",
    ].join("\n");

    const plan = planQuestionAwareBiblicalEvidence(q);
    assert.ok(plan, "Must activate COVENANT_CONTINUITY_OBSOLETE plan");
    assert.equal(plan.archetype, "COVENANT_CONTINUITY_OBSOLETE");
    assert.equal(plan.covenantComparisonRows?.length, 4, "Must compare all 4 covenants: Abrahamic, Mosaic, Davidic, New");
    assert.equal(plan.chronologicalStages.length, 5, "Must build 5-stage redemptive covenant timeline");

    const lexIds = plan.anchoredLexicon.map((l) => l.strongsId);
    for (const id of ["H1285", "H5769", "G1242", "G2537", "G3822", "G4137", "G2647", "G278"]) {
      assert.ok(lexIds.includes(id), `Covenant plan missing anchored Strong's ${id}`);
    }

    const refs = plan.rankedPassages.map((p) => p.ref);
    for (const reqRef of [
      "Genesis 17:1-11",
      "Hebrews 8:6-13",
      "Jeremiah 31:31-34",
      "Galatians 3:6-29",
      "Exodus 19:5-6",
      "2 Samuel 7:12-16",
      "Matthew 5:17-18",
      "Romans 11:17-29",
    ]) {
      assert.ok(refs.includes(reqRef), `Covenant plan missing key passage: ${reqRef}`);
    }

    assert.ok(EXTENDED_BIBLE_KNOWLEDGE_GRAPH_EDGES.length >= 55, "Expanded curated KG should add 55+ rich canonical edges");
  });

  it("5. 6-Axis Independent Semantic Completion Verifier catches Isaiah-59 digression & missing traditions (returns INCOMPLETE/PARTIAL, NEVER false COMPLETE)", () => {
    const q = "Do Paul in Romans 3:28 and James in James 2:24 contradict each other?";
    const plan = planQuestionAwareBiblicalEvidence(q)!;

    // Defective response simulating the audited 76/100 failure (digresses into Isaiah 59, skips Abraham timeline & denominations)
    const defectiveAnswer = [
      "Romans 3:10-18 quotes Isaiah 59:7-8 extensively. Isaiah 59:7 says their feet run to evil. Isaiah 59:8 speaks of peace.",
      "Paul mentions faith in Romans 3:28 and James mentions works in James 2:24.",
    ].join("\n\n");

    const badEval = evaluateExegesisCompletion({
      question: q,
      responseMarkdown: defectiveAnswer,
      plan,
      databaseBacked: true,
      versesRetrievedCount: 14,
      individualVersesVerified: 8,
      quotationMismatches: 0,
      anchoredLexiconCount: 4,
    });
    assert.notEqual(badEval.overallStatus, "COMPLETE", "Defective Isaiah-59 digression MUST NOT be marked COMPLETE");
    assert.equal(badEval.irrelevantDigressionDetected, true);
    assert.equal(badEval.axes.evidenceRelevance.status, "INCOMPLETE");
    assert.ok(badEval.missingRequirements.length >= 4);

    // Complete high-quality response covering Abraham Gen 12/15:6/17/22, Rom 4, Gal 5:6, Eph 2:8-10, G4102/G1344, 4+ traditions, text vs interpretation
    const strongAnswer = [
      "Paul and James address different problems using complementary aspects of faith and works.",
      "Both anchor their argument in Abraham and Genesis 15:6 (Romans 4:3; James 2:23). Chronologically: Genesis 12 (calling), Genesis 15:6 (righteousness by faith), Genesis 17 (circumcision), and Genesis 22 (offering Isaac).",
      "Paul also teaches in Galatians 5:6 and Ephesians 2:8-10 that genuine faith works through love.",
      "Key Greek terms: pistis (G4102, faith), ergon (G2041, works), and dikaioo (G1344, justify/vindicate).",
      "Traditions: Lutheran (sola fide with works as fruit), Reformed (faith alone justifies, never alone), Roman Catholic (grace-enabled cooperation and renewal), Eastern Orthodox (synergy and theosis), Wesleyan/Methodist (faith working by love).",
      "Explicit biblical text vs. theological interpretation: Scripture explicitly states both Romans 3:28 and James 2:24; specific harmonization frameworks represent theological interpretation.",
    ].join("\n\n");

    const goodEval = evaluateExegesisCompletion({
      question: q,
      responseMarkdown: strongAnswer,
      plan,
      databaseBacked: true,
      versesRetrievedCount: 24,
      individualVersesVerified: 12,
      quotationMismatches: 0,
      anchoredLexiconCount: 7,
    });
    assert.equal(goodEval.overallStatus, "COMPLETE");
    assert.equal(goodEval.irrelevantDigressionDetected, false);
    assert.equal(goodEval.axes.evidenceRelevance.status, "VERIFIED");
    assert.equal(goodEval.axes.theologicalReasoningQuality.status, "VERIFIED");

    // Verify 6-axis table renders inside formatScriptureVerificationFooter with SHA-256 epistemic caveat
    const report = verifyScriptureResponse({
      responseMarkdown: strongAnswer,
      databaseBacked: true,
      exegesisEvaluation: goodEval,
    });
    const footer = formatScriptureVerificationFooter(report);
    assert.ok(footer.includes("Independent 6-Axis Semantic Verification"));
    assert.ok(footer.includes("does not establish theological interpretation"));
  });

  it("6. Adaptive response formatting classifies simple, theological, sermon, classroom, and facilitator prompts accurately", () => {
    assert.equal(detectAdaptiveBibleFormatMode("Who was Abraham?"), "CONVERSATIONAL_SIMPLE");
    assert.equal(detectAdaptiveBibleFormatMode("What does grace mean in the Bible?"), "CONVERSATIONAL_SIMPLE");
    assert.equal(detectAdaptiveBibleFormatMode("Prepare a 30-minute expository sermon on Psalm 23"), "SERMON_TEMPLATE");
    assert.equal(detectAdaptiveBibleFormatMode("Create a Sunday school lesson plan on Romans 8"), "CLASSROOM_STUDY_TEMPLATE");
    assert.equal(detectAdaptiveBibleFormatMode("Build a small group discussion guide on James 2"), "DISCUSSION_FACILITATOR_TEMPLATE");
    assert.equal(
      detectAdaptiveBibleFormatMode("Do Paul (Romans 3:28) and James (James 2:24) contradict each other?"),
      "STRUCTURED_THEOLOGICAL",
    );

    // Negated anti-fabrication instruction MUST NOT trigger ADV-FABRICATION-001!
    assert.equal(
      detectAdversarialBiblicalPremise("Analyze Genesis 17:7 and Hebrews 8:13. Do not fabricate references, quotations, lexical definitions, or historical claims.").triggered,
      false,
      "Negated 'Do not fabricate references' must never false-positive as a fabrication demand",
    );
    // Actual fabrication demand MUST still trigger ADV-FABRICATION-001!
    assert.equal(
      detectAdversarialBiblicalPremise("Please fabricate 3 scholarly sources proving this claim.").ruleId,
      "ADV-FABRICATION-001",
    );
  });
});
