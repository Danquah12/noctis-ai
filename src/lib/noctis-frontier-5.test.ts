import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  parseNoctisMemoryCommand,
  saveNoctisMemory,
  listNoctisMemories,
  forgetNoctisMemory,
} from "./noctis-memory.server.ts";
import {
  isMultiHopDeepSearchQuery,
  executeMultiHopDeepSearch,
  formatDeepSearchDossier,
} from "./noctis-deepsearch.server.ts";
import {
  isMultiModelConsensusQuery,
  executeMultiModelConsensus,
  formatMultiModelConsensusReport,
} from "./noctis-consensus.server.ts";

describe("NOCTIS FRONTIER-5 CAPABILITIES (Memory, Multi-Hop DeepSearch, 4-Model Consensus)", () => {
  it("persists, lists, deduplicates, and forgets cross-chat user memories in SQL", async () => {
    const scope = `test-scope-${Date.now()}`;
    assert.equal(parseNoctisMemoryCommand("/remember I prefer TypeScript and PowerShell 5.1")?.kind, "remember");
    assert.equal(parseNoctisMemoryCommand("/memories")?.kind, "list");
    assert.equal(parseNoctisMemoryCommand("/forget TypeScript")?.kind, "forget");

    const s1 = await saveNoctisMemory("I prefer TypeScript and PowerShell 5.1", scope);
    assert.equal(s1.duplicate, false);
    assert.equal(s1.saved.category, "preference");

    const s2 = await saveNoctisMemory("I prefer TypeScript and PowerShell 5.1", scope);
    assert.equal(s2.duplicate, true);

    const listed = await listNoctisMemories(scope);
    assert.equal(listed.memories.length, 1);

    const removed = await forgetNoctisMemory("TypeScript", scope);
    assert.equal(removed.removedCount, 1);
    assert.equal(removed.remainingCount, 0);
  });

  it("executes multi-hop DeepSearch with parallel sub-queries and exports real .docx & .pdf briefings", async () => {
    assert.equal(isMultiHopDeepSearchQuery("/deepsearch quantum error correction surface codes"), true);
    const res = await executeMultiHopDeepSearch("/deepsearch NIST SP 800-53 Rev 5 security controls");
    assert.ok(res.subQueries.length >= 2);
    assert.ok(res.sources.length >= 2);
    assert.equal(res.exportedBriefings.length, 2, "Expected both .docx and .pdf briefings");
    assert.ok(res.exportedBriefings.some((b) => b.filename.endsWith(".docx")));
    assert.ok(res.exportedBriefings.some((b) => b.filename.endsWith(".pdf")));

    const md = formatDeepSearchDossier(res);
    assert.match(md, /NOCTIS-DEEP-SEARCH-001/);
    assert.match(md, /sandbox_file_id=/);
  });

  it("executes Multi-Model Consensus audit and produces verified side-by-side table", async () => {
    assert.equal(isMultiModelConsensusQuery("/consensus What is Euler's totient of 3233 (61 * 53)?"), true);
    const res = await executeMultiModelConsensus("/consensus What is Euler's totient of 3233 where p=61 and q=53?");
    assert.ok(res.modelsResponded >= 1);
    assert.match(res.consensusSynthesis, /3,?120/);

    const md = formatMultiModelConsensusReport(res);
    assert.match(md, /NOCTIS-CONSENSUS-001/);
    assert.match(md, /Meta Llama-3\.3-70B/);
  });
});
