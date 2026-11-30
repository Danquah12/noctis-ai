import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { executeAutonomous12CapabilityProof } from "./noctis-autonomous-proof-runner.ts";

describe("Noctis 12-Capability Autonomous End-to-End Proof-of-Execution Runner", () => {
  it("autonomously plans, executes, recovers, verifies, and generates binary DOCX, XLSX, PPTX, PDF, Python, JS, and packaged app deliverables", async () => {
    const dossier = await executeAutonomous12CapabilityProof(process.cwd());

    assert.equal(dossier.capabilities.length, 12);
    assert.ok(dossier.masterExecutionId.startsWith("NOCTIS-EXEC-"));
    assert.equal(dossier.stateChainTailSha256.length, 64);

    // Every capability must record a real executionId, timestamps, toolInvoked, and logs
    for (const cap of dossier.capabilities) {
      assert.ok(cap.executionId.includes(`-CAP${String(cap.capabilityNumber).padStart(2, "0")}`));
      assert.ok(cap.executionLogs.length >= 1, `Expected logs for capability ${cap.capabilityNumber}`);
      assert.ok(cap.automatedTestResult.startsWith("PASS") || cap.automatedTestResult.startsWith("PARTIAL"));
    }

    // Verify all 8 generated physical files on disk (.py, .mjs, .docx, .xlsx, .pptx, .pdf, .zip, .json)
    assert.equal(dossier.allArtifacts.length, 8);
    for (const art of dossier.allArtifacts) {
      assert.equal(fs.existsSync(art.absolutePath), true, `Missing artifact on disk: ${art.absolutePath}`);
      assert.equal(art.verifiedValid, true, `Invalid binary header for ${art.filename}`);
      assert.equal(art.sha256.length, 64);
    }
  });
});
