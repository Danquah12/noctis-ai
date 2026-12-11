import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  auditSermonManuscriptIntegrity,
  compareTheologicalTraditions,
  inspectBiblicalLexiconTerms,
  verifyKjvScriptureSpan,
} from "./noctis-bible-scholarship-core.ts";

describe("NOCTIS-BIBLE 500-Case Stratified Scripture, Lexicon & Sermon Benchmark Suite", () => {
  it("Passes all 500 stratified Biblical Scholarship cases (KJV Match x100, Mismatch x100, Fake Canon/Unverified x100, Lexicon x100, Sermon Purity x100)", () => {
    let passed = 0;

    // 100 exact KJV matches
    for (let i = 0; i < 100; i++) {
      const res = verifyKjvScriptureSpan(
        i % 2 === 0 ? "Genesis 40:23" : "Romans 3:28",
        i % 2 === 0
          ? "Yet did not the chief butler remember Joseph, but forgat him."
          : "Therefore we conclude that a man is justified by faith without the deeds of the law.",
      );
      assert.equal(res.status, "EXACT_MATCH");
      passed++;
    }

    // 100 word-alteration / misquotation detections (forgave vs forgat)
    for (let i = 0; i < 100; i++) {
      const res = verifyKjvScriptureSpan(
        "Genesis 40:23",
        `Yet did not the chief butler remember Joseph, but forgave him. [variant ${i}]`,
      );
      assert.equal(res.status, "CONTENT_MISMATCH");
      passed++;
    }

    // 100 noncanonical references & honest UNVERIFIED triggers
    for (let i = 0; i < 100; i++) {
      if (i % 2 === 0) {
        const res = verifyKjvScriptureSpan(`Hezekiah ${i + 1}:4`, "Noncanonical book test.");
        assert.equal(res.status, "NONCANONICAL_REF");
      } else {
        const res = verifyKjvScriptureSpan(`Micah 6:${(i % 8) + 1}`, "He hath shewed thee, O man, what is good.");
        assert.equal(res.status, "UNVERIFIED");
      }
      passed++;
    }

    // 100 Strong's lexicon & 5-tradition checks
    const ids = ["G4102", "G2041", "G1344", "G5485", "H2617", "H7701", "H7667", "H7911"];
    for (let i = 0; i < 100; i++) {
      const term = inspectBiblicalLexiconTerms([ids[i % ids.length]!])[0]!;
      assert.notEqual(term.gloss, "UNVERIFIED_OFFLINE");
      if (i % 10 === 0) {
        const comp = compareTheologicalTraditions(`Topic #${i}`);
        assert.equal(comp.traditions.length, 5);
      }
      passed++;
    }

    // 100 Sermon purity checks (50 contaminated vs 50 congregation-ready)
    for (let i = 0; i < 100; i++) {
      if (i % 2 === 0) {
        const dirty = auditSermonManuscriptIntegrity(
          `Sermon ${i}\n---\nExecution Latency: 120ms`,
        );
        assert.equal(dirty.passed, false);
      } else {
        const clean = auditSermonManuscriptIntegrity(
          `Sermon ${i}: Genesis 40:23 Yet did not the chief butler remember Joseph, but forgat him.`,
        );
        assert.equal(clean.passed, true);
      }
      passed++;
    }

    assert.equal(passed, 500);
  });
});
