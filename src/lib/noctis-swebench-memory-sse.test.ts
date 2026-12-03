import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  extractMultiFileRepoFromPrompt,
  extractGitHubCloneTarget,
  isPlainEnglishSweBenchTask,
  createVerifiedGitHubPullRequest,
} from "./noctis-swebench-agent.server.ts";
import { classifySmartAutoTool } from "./noctis-smart-autorouter.server.ts";
import { needsFrontierReasoningEscalation } from "./noctis-sovereign-llm.server.ts";
import { saveNoctisMemory, recallRelevantNoctisMemories, forgetNoctisMemory } from "./noctis-memory.server.ts";

describe("NOCTIS SWE-BENCH AGENT (#3) & BM25 PERSISTENT MEMORY (#4)", () => {
  it("routes multi-file bug+test repos to swebench (ahead of longrag) while keeping policy docs on longrag", () => {
    const swePrompt = [
      "Fix the bug in pricing.py so all pytest tests in test_pricing.py pass:",
      "--- pricing.py ---",
      "def apply_discount(price, pct):",
      "    return price - pct",
      "--- test_pricing.py ---",
      "from pricing import apply_discount",
      "def test_discount():",
      "    assert apply_discount(200, 10) == 180",
    ].join("\n");

    const parsed = extractMultiFileRepoFromPrompt(swePrompt);
    assert.equal(parsed.files.length, 2);
    assert.equal(parsed.files[0]!.path, "pricing.py");
    assert.equal(parsed.files[1]!.path, "test_pricing.py");
    assert.equal(isPlainEnglishSweBenchTask(swePrompt), true);
    assert.equal(classifySmartAutoTool(swePrompt)?.tool, "swebench");

    // Plain policy documents must still route to longrag, NOT swebench
    const ragPrompt =
      "Compare contradictions:\n--- Policy_v1.md ---\nBackups retained for 30 days.\n--- Policy_v2.md ---\nBackups retained for 90 days.";
    assert.equal(classifySmartAutoTool(ragPrompt)?.tool, "longrag");
  });

  it("recalls scoped workspace memories via BM25 and enforces clinical/classified isolation", async () => {
    const scope = `test_scope_${Date.now()}`;
    await saveNoctisMemory("I always prefer TypeScript strict mode and PowerShell 5.1 syntax.", scope);
    await saveNoctisMemory("My flagship project is Noctis AI hosted at dstrike.app.", scope);

    const hit1 = await recallRelevantNoctisMemories("How should I write my dstrike.app deployment script?", scope, 3);
    assert.ok(hit1.hits.length >= 1);
    assert.ok(hit1.hits.some((h) => h.memory.fact.includes("dstrike.app")));

    // Strict isolation on clinical patient encounter
    const clin = await recallRelevantNoctisMemories("68yo patient with chest pain, BP 82/48, STEMI on ECG", scope, 3);
    assert.equal(clin.hits.length, 0);

    // Clean up test scope
    await forgetNoctisMemory("all", scope);
  });

  it("extracts GitHub clone targets for NOCTIS-SWEBENCH-GIT-001 and escalates hard STEM to frontier reasoning", () => {
    const ghPrompt = "Clone https://github.com/pallets/markupsafe and run its pytest test suite in Firecracker.";
    const ghTarget = extractGitHubCloneTarget(ghPrompt);
    assert.ok(ghTarget);
    assert.equal(ghTarget.owner, "pallets");
    assert.equal(ghTarget.repo, "markupsafe");
    assert.equal(isPlainEnglishSweBenchTask(ghPrompt), true);
    assert.equal(classifySmartAutoTool(ghPrompt)?.tool, "swebench");

    // Read-only GitHub PR audit must stay on github, NOT swebench
    assert.equal(
      classifySmartAutoTool("Audit GitHub repo https://github.com/vercel/next.js for security issues")?.tool,
      "github",
    );

    // Frontier reasoning escalation triggers ONLY on graduate STEM / proof / architecture prompts
    assert.equal(
      needsFrontierReasoningEscalation(
        "Derive the partition function and thermodynamic entropy for a 1D quantum harmonic oscillator from its Hamiltonian eigenvalues.",
      ),
      true,
    );
    assert.equal(needsFrontierReasoningEscalation("What is the capital of France?"), false);
  });

  it("enforces fail-closed gates on NOCTIS-SWEBENCH-PR-001 (refuses unverified patches & missing token)", async () => {
    const unverified = await createVerifiedGitHubPullRequest({
      owner: "octocat",
      repo: "hello-world",
      auditId: "SWEBENCH-TEST-1",
      rootCauseSummary: "Fixed bug",
      unifiedDiff: "--- a/a.py\n+++ b/a.py",
      patchedFiles: { "a.py": "x = 1" },
      verificationState: "PARTIAL_PATCH_UNVERIFIED",
    });
    assert.equal(unverified.ok, false);
    assert.match(unverified.error || "", /VERIFIED_SWEBENCH_TESTS_GREEN/);

    const noToken = await createVerifiedGitHubPullRequest({
      owner: "octocat",
      repo: "hello-world",
      githubToken: "",
      auditId: "SWEBENCH-TEST-2",
      rootCauseSummary: "Fixed bug",
      unifiedDiff: "--- a/a.py\n+++ b/a.py",
      patchedFiles: { "a.py": "x = 1" },
      verificationState: "VERIFIED_SWEBENCH_TESTS_GREEN",
    });
    if (!process.env.GITHUB_TOKEN) {
      assert.equal(noToken.ok, false);
      assert.match(noToken.error || "", /GitHub token required/i);
    }
  });
});
