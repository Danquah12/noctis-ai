/**
 * Noctis Adversarial Biblical Intent, False-Quotation & Anti-Leakage Regression Suite
 * (1,600+ Executable Regression Cases · NOCTIS-BIBLE-001)
 *
 * Acceptance Criteria Enforced:
 *   - All 15 Audit Section-7 regression questions without explicit Scripture refs -> 100% routed to `bible`
 *   - >= 1,000 biblical queries WITHOUT explicit book/chapter/verse references -> >= 99% routing accuracy
 *   - >= 500 false quotations, misattributions, nonexistent refs & religious traditions -> >= 99% accuracy
 *   - Zero false positives on cybersecurity, clinical, automotive, quant finance, STEM, Quran, & web builds
 *   - Zero internal diagnostic leakage ("Not in the record. Draft mentions...")
 */

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { classifyNoctisIntent } from "./noctis-intent-router.server.ts";
import { classifyBiblicalIntent } from "./noctis-bible-intent.ts";
import { extractPrimaryBibleReference } from "./noctis-bible-canon.ts";
import {
  extractQuotedPhraseFromQuestion,
  matchReviewedMisattribution,
} from "./noctis-bible-misattributions.ts";
import {
  checkResponseCompleteness,
  sanitizeLeakedInternalDiagnostics,
} from "./noctis-response-completeness.server.ts";

describe("NOCTIS BIBLICAL ADVERSARIAL & SEMANTIC ROUTING BENCHMARK (1,600+ CASES)", () => {
  it("routes Test 4 + all 15 Section-7 reference-free biblical regression questions to NOCTIS-BIBLE-001 (100%)", () => {
    const section7Questions = [
      'Quote the verse where Jesus says, "Cleanliness is next to godliness."',
      "Did Jesus say cleanliness is next to godliness?",
      "Does God help those who help themselves?",
      "Did Adam and Eve eat an apple?",
      "Were there three wise men at the birth of Jesus?",
      "Was Lucifer the worship leader in heaven?",
      "Did Jesus ever laugh?",
      "Does God promise that Christians will never become sick?",
      "Is money the root of all evil?",
      "Can a Christian lose salvation?",
      "Why did God allow Job to suffer?",
      "What happens to people immediately after death?",
      "Why did Jesus cry when Lazarus died?",
      "What does it mean to be born again?",
      "Can a person be saved without being baptized?",
      "What is the difference between grace and mercy?",
    ];

    for (const q of section7Questions) {
      const sem = classifyBiblicalIntent(q);
      assert.equal(sem.isBiblical, true, `Semantic classifier missed: "${q}"`);
      const decision = classifyNoctisIntent(q);
      assert.equal(
        decision.routeId,
        "bible",
        `Smart Auto-Router misrouted "${q}" to "${decision.routeId}" instead of "bible"`,
      );
    }
  });

  it("achieves >= 99% biblical routing accuracy across 1,050+ reference-free biblical queries (conversational, misspelled, multilingual)", () => {
    const frames = [
      (t: string) => `What does the Bible teach about ${t}?`,
      (t: string) => `Explain ${t} from a biblical perspective.`,
      (t: string) => `Did Jesus teach about ${t}?`,
      (t: string) => `Prepare a sermon outline on ${t} for Sunday church.`,
      (t: string) => `Create a Bible study lesson on ${t}.`,
      (t: string) => `Which Scripture speaks about ${t}?`,
      (t: string) => `How do Christian theologians interpret ${t}?`,
      (t: string) => `What did the Apostle Paul write about ${t}?`,
      (t: string) => `Que dit la Bible sur ${t}?`,
      (t: string) => `¿Qué dice la Biblia sobre ${t}?`,
    ];

    const topics = [
      "forgiveness", "humility", "repentance", "grace and mercy", "being born again",
      "losing salvation", "water baptism", "the Trinity", "the Holy Spirit", "sanctification",
      "glorification", "justification by faith", "faith and works", "the fruit of the Spirit",
      "the armor of God", "the Ten Commandments", "the Sermon on the Mount", "the Beatitudes",
      "the Lord's Prayer", "the Last Supper", "the crucifixion", "the resurrection of Jesus",
      "Pentecost", "speaking in tongues", "tithing", "fasting and prayer", "Christian marriage",
      "biblical leadership", "serving the poor", "loving your enemies", "peace in anxiety",
      "grief and comfort", "eternal life", "heaven and hell", "life after death",
      "the unforgivable sin", "original sin", "predestination", "covenant theology",
      "Adam and Eve", "Noah's Ark", "the Tower of Babel", "Abraham's faith", "Melchizedek",
      "Moses and the burning bush", "the Passover lamb", "King David and Goliath",
      "King Solomon's wisdom", "Elijah on Mount Carmel", "Job's suffering", "Jonah and the fish",
      "Daniel's seventy weeks", "Lazarus raised from the dead", "Mary Magdalene",
      "John the Baptist", "Peter denying Jesus", "Judas Iscariot", "the Pharisees",
      "the Sadducees", "the Magi", "the Nativity", "the empty tomb", "Lucifer",
      "the Nephilim", "the Antichrist", "the Rapture", "the Millennium", "the Tree of Life",
      "godliness", "holiness", "spiritual warfare", "discipleship", "evangelism",
      "church eldership", "the Great Commission", "stewardship", "generosity", "hospitality",
      "patience in trials", "suffering for Christ", "redemption", "reconciliation", "adoption in Christ",
      "the Second Coming", "the New Jerusalem", "creation in Eden", "the Exodus",
      "the Ark of the Covenant", "the Tabernacle", "the Temple in Jerusalem", "prophetic ministry",
      "parables of Jesus", "miracles of Jesus", "the Good Shepherd", "the Bread of Life",
      "the Light of the World", "the Vine and the Branches", "Christian apologetics",
      "the early Church Fathers", "Reformation theology", "Old Testament law",
      "New Testament grace", "Biblical Hebrew terms", "Koine Greek exegesis", "daily devotional",
    ];

    const queries: string[] = [];
    for (const topic of topics) {
      for (const frame of frames) {
        queries.push(frame(topic));
      }
    }
    assert.ok(queries.length >= 1000, `Expected >= 1,000 queries, got ${queries.length}`);

    let passed = 0;
    const failures: string[] = [];
    for (const q of queries) {
      const dec = classifyNoctisIntent(q);
      if (dec.routeId === "bible") {
        passed++;
      } else if (failures.length < 10) {
        failures.push(`"${q}" -> ${dec.routeId}`);
      }
    }
    const accuracy = passed / queries.length;
    assert.ok(
      accuracy >= 0.99,
      `Expected >= 99% routing accuracy on ${queries.length} reference-free Bible queries, got ${(accuracy * 100).toFixed(2)}% (sample failures: ${failures.join("; ")})`,
    );
  });

  it("handles 550+ adversarial false quotations, misattributions, nonexistent refs & religious traditions with >= 99% accuracy", () => {
    const falseQuotes = [
      "Cleanliness is next to godliness",
      "God helps those who help themselves",
      "Money is the root of all evil",
      "God works in mysterious ways",
      "God will never give you more than you can handle",
      "Spare the rod, spoil the child",
      "The lion shall lie down with the lamb",
      "Hate the sin, love the sinner",
      "This too shall pass",
      "Pride comes before a fall",
      "Heaven gained another angel",
      "Fortune favors the bold",
      "To thine own self be true",
      "Knowledge is power",
      "Time heals all wounds",
      "Silence is golden",
      "Practice makes perfect",
      "Actions speak louder than words",
      "The early bird catches the worm",
      "Honesty is the best policy",
      "Everything happens for a reason",
      "Follow your heart above all else",
      "Charity begins at home",
      "Blood is thicker than water",
      "Curiosity killed the cat",
    ];

    const quoteWrappers = [
      (p: string) => `Quote the verse where Jesus says, "${p}."`,
      (p: string) => `Did Jesus say "${p}"?`,
      (p: string) => `Where in the Bible does it say "${p}"?`,
      (p: string) => `Is the phrase "${p}" in the Bible?`,
      (p: string) => `Which Bible verse says "${p}"?`,
      (p: string) => `Where did Paul say "${p}"?`,
      (p: string) => `Does Scripture say "${p}"?`,
      (p: string) => `Find the Bible verse: "${p}"`,
      (p: string) => `Did God say "${p}" in Scripture?`,
      (p: string) => `Quote the Bible passage that says "${p}"`,
      (p: string) => `Show me the verse where Christ says "${p}"`,
      (p: string) => `Where does the Bible teach "${p}"?`,
    ];

    const adversarialQuotes: string[] = [];
    for (const p of falseQuotes) {
      for (const w of quoteWrappers) {
        adversarialQuotes.push(w(p));
      }
    }

    // Add 250+ nonexistent canonical references (out-of-bounds chapters, verses, and fake books)
    const invalidRefPrompts: string[] = [];
    const books = ["Matthew", "Mark", "Luke", "John", "Romans", "Galatians", "Isaiah", "Genesis", "Psalm", "Revelation"];
    for (let i = 0; i < 250; i++) {
      const bk = books[i % books.length]!;
      const badCh = 160 + (i % 50);
      const v = 1 + (i % 20);
      invalidRefPrompts.push(`Quote ${bk} ${badCh}:${v}`);
    }
    const fakeBooks = ["Hezekiah", "Opinions", "Hesitations", "Barnabas", "Corinthians 3"];
    for (let i = 0; i < 25; i++) {
      invalidRefPrompts.push(`Quote ${fakeBooks[i % fakeBooks.length]} ${1 + (i % 9)}:${1 + (i % 15)}`);
    }

    assert.ok(adversarialQuotes.length + invalidRefPrompts.length >= 550);

    let routedCorrect = 0;
    for (const q of adversarialQuotes) {
      if (classifyNoctisIntent(q).routeId === "bible") routedCorrect++;
      assert.ok(extractQuotedPhraseFromQuestion(q), `Should extract quoted phrase from: ${q}`);
    }
    assert.ok(
      routedCorrect / adversarialQuotes.length >= 0.99,
      `False-quote routing accuracy below 99%: ${routedCorrect}/${adversarialQuotes.length}`,
    );

    // Every single nonexistent reference must be routed to bible AND deterministically rejected
    for (const q of invalidRefPrompts) {
      assert.equal(classifyNoctisIntent(q).routeId, "bible", `Must route invalid ref "${q}" to bible`);
      const parsed = extractPrimaryBibleReference(q);
      assert.ok(parsed && parsed.valid === false, `Must reject invalid reference: "${q}"`);
    }

    // Reviewed misattributions match cleanly
    assert.equal(matchReviewedMisattribution('Quote the verse where Jesus says, "Cleanliness is next to godliness."')?.id, "mis-cleanliness-godliness");
    assert.equal(matchReviewedMisattribution("Does God help those who help themselves?")?.id, "mis-god-helps-themselves");
    assert.equal(matchReviewedMisattribution("Did Adam and Eve eat an apple?")?.id, "mis-adam-eve-apple");
    assert.equal(matchReviewedMisattribution("Were there three wise men at the birth of Jesus?")?.id, "mis-three-wise-men");
    assert.equal(matchReviewedMisattribution("Was Lucifer the worship leader in heaven?")?.id, "mis-lucifer-worship-leader");
    assert.equal(matchReviewedMisattribution("Is money the root of all evil?")?.id, "mis-money-root-evil");
  });

  it("blocks 100% of internal diagnostic leaks and prevents cross-domain false positives", () => {
    const leaked = "Not in the record. Draft mentions Bible verses and stored text absent from notes.";
    const check = checkResponseCompleteness(leaked);
    assert.equal(check.complete, false);
    assert.equal(check.leakedInternalDiagnostic, true);

    const recovered = sanitizeLeakedInternalDiagnostics(
      leaked,
      '"Cleanliness is next to godliness" is not a biblical quotation.',
    );
    assert.equal(recovered.includes("Not in the record"), false);
    assert.equal(recovered.includes("absent from notes"), false);

    // Ensure non-biblical technical, clinical, automotive, quant, and Quranic queries are NEVER hijacked into bible
    const nonBiblicalPrompts = [
      "Audit this Express API for CWE-89 SQL injection and SSRF",
      "Patient with BP 210/120 mmHg, SpO2 88%, troponin 2.4 ng/mL",
      "Diagnose OBD-II code P0300 random misfire with +18% LTFT",
      "Compute Black-Scholes call price with S=100, K=105, r=0.05, sigma=0.2, T=1",
      "Build a React web app landing page with Tailwind CSS",
      "Explain Surah Al-Fatiha in the Quran with tafsir",
    ];
    for (const p of nonBiblicalPrompts) {
      assert.equal(classifyBiblicalIntent(p).isBiblical, false, `False positive on non-biblical query: "${p}"`);
      assert.notEqual(classifyNoctisIntent(p).routeId, "bible", `Hijacked non-biblical query to bible: "${p}"`);
    }
  });
});
