import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  auditSermonManuscriptIntegrity,
  compareTheologicalTraditions,
  inspectBiblicalLexiconTerms,
  verifyKjvScriptureSpan,
} from "./noctis-bible-scholarship-core.ts";
import { handleNoctisBibleApiRequest } from "./noctis-bible-api.server.ts";
import { NOCTIS_BIBLE_15_ENGINES, NOCTIS_BIBLE_16_SCHEMAS } from "./noctis-bible-schema.server.ts";

describe("NOCTIS-BIBLE — Canon Honesty, Gen 40:23 Guard, Strong's Lexicon, Sermon Purity & API", () => {
  it("Verifies exact KJV matches, catches Genesis 40:23 'forgave' vs 'forgat', rejects noncanonical refs, and returns UNVERIFIED when absent", () => {
    const exact = verifyKjvScriptureSpan("Genesis 40:23", "Yet did not the chief butler remember Joseph, but forgat him.");
    assert.equal(exact.status, "EXACT_MATCH");

    const altered = verifyKjvScriptureSpan("Genesis 40:23", "Yet did not the chief butler remember Joseph, but forgave him.");
    assert.equal(altered.status, "CONTENT_MISMATCH");
    assert.ok(altered.canonicalText?.includes("forgat him"));

    const fakeRef = verifyKjvScriptureSpan("Hezekiah 6:4", "Any fabricated verse text.");
    assert.equal(fakeRef.status, "NONCANONICAL_REF");

    const unretrieved = verifyKjvScriptureSpan("Habakkuk 2:4", "Behold, his soul which is lifted up is not upright in him.");
    assert.equal(unretrieved.status, "UNVERIFIED");
  });

  it("Resolves verified Greek/Hebrew Strong's lexicon anchors (including Isa 59:7 shod/shever) and compares 5 traditions neutrally", () => {
    const lex = inspectBiblicalLexiconTerms(["G4102", "G1344", "H7701", "H7667"]);
    assert.equal(lex.length, 4);
    assert.equal(lex[0]!.gloss, "faith, trust, faithfulness");
    assert.equal(lex[2]!.lemma, "שֹׁד");
    assert.equal(lex[3]!.lemma, "שֶׁבֶר");

    const comp = compareTheologicalTraditions("Paul and James on Justification");
    assert.equal(comp.traditions.length, 5);
    assert.ok(comp.establishTextVsInterpretationNote.includes("Paul") || comp.establishTextVsInterpretationNote.includes("Rom 3:28"));
  });

  it("Enforces sermon manuscript purity (strips telemetry & raw separators) and blocks Genesis 40:23 misquotes", () => {
    const dirtySermon = auditSermonManuscriptIntegrity(
      "# From the Prison to the Palace\n\nGenesis 40:23: Yet did not the chief butler remember Joseph, but forgave him.\n\n---\n\nScripture Verification Report: 0 errors",
    );
    assert.equal(dirtySermon.passed, false);
    assert.equal(dirtySermon.hasLeakedExecutionTelemetry, true);
    assert.equal(dirtySermon.hasRawMarkdownSeparators, true);
    assert.equal(dirtySermon.misquotedVerses.length, 1);

    const cleanSermon = auditSermonManuscriptIntegrity(
      "# From the Prison to the Palace\n\nGenesis 40:23: Yet did not the chief butler remember Joseph, but forgat him.\n\nClosing Prayer: Lord, sustain Thy servants in quiet faithfulness.",
    );
    assert.equal(cleanSermon.passed, true);
    assert.equal(cleanSermon.verifiedVersesCount, 1);
  });

  it("Executes /api/bible/v1/* endpoints and enforces 403/423/reviewer-approved ministry study isolation", async () => {
    assert.equal(NOCTIS_BIBLE_15_ENGINES.length, 15);
    assert.equal(NOCTIS_BIBLE_16_SCHEMAS.length, 16);

    const covRes = await handleNoctisBibleApiRequest(new Request("https://www.dstrike.app/api/bible/v1/coverage"), "v1/coverage");
    assert.equal(covRes.status, 200);

    const timelineRes = await handleNoctisBibleApiRequest(
      new Request("https://www.dstrike.app/api/bible/v1/timeline/catena", { method: "POST" }),
      "v1/timeline/catena",
    );
    assert.equal(timelineRes.status, 200);
    const tl = (await timelineRes.json()) as { abrahamTimeline: Array<{ passage: string }>; romans3CatenaSources: Array<{ romansRef: string }> };
    assert.equal(tl.abrahamTimeline.length, 4);
    assert.equal(tl.romans3CatenaSources.length, 5);

    const createRes = await handleNoctisBibleApiRequest(
      new Request("https://www.dstrike.app/api/bible/v1/studies", {
        method: "POST",
        headers: { "content-type": "application/json", "x-tenant-id": "chapel-north" },
        body: JSON.stringify({ title: "Prison Ministry Joseph Series", primaryPassage: "Genesis 37-50", archiveLocked: true }),
      }),
      "v1/studies",
    );
    assert.equal(createRes.status, 201);
    const created = (await createRes.json()) as { study: { studyId: string; reviewStatus: string } };
    assert.equal(created.study.reviewStatus, "PENDING_PASTOR_OR_SCHOLAR_REVIEW");

    const crossTenant = await handleNoctisBibleApiRequest(
      new Request(`https://www.dstrike.app/api/bible/v1/studies/${created.study.studyId}`, {
        headers: { "x-tenant-id": "chapel-south" },
      }),
      `v1/studies/${created.study.studyId}`,
    );
    assert.equal(crossTenant.status, 403);

    const lockedDel = await handleNoctisBibleApiRequest(
      new Request(`https://www.dstrike.app/api/bible/v1/studies/${created.study.studyId}`, {
        method: "DELETE",
        headers: { "x-tenant-id": "chapel-north" },
      }),
      `v1/studies/${created.study.studyId}`,
    );
    assert.equal(lockedDel.status, 423);

    const approveRes = await handleNoctisBibleApiRequest(
      new Request(`https://www.dstrike.app/api/bible/v1/studies/${created.study.studyId}/approve`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-tenant-id": "chapel-north" },
        body: JSON.stringify({ reviewerName: "Pastor David Kim" }),
      }),
      `v1/studies/${created.study.studyId}/approve`,
    );
    assert.equal(approveRes.status, 200);
    const approved = (await approveRes.json()) as { study: { reviewStatus: string; reviewedBy: string } };
    assert.equal(approved.study.reviewStatus, "REVIEWED_FOR_TEACHING");
    assert.equal(approved.study.reviewedBy, "Pastor David Kim");
  });
});
