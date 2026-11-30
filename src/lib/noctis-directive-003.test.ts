import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  resolveModelTransparencyDisclosure,
  runUniversalInputToOutputEvidenceIntegrityGate,
  getNCIVEAndGenuineTrainingReconciliation,
  evaluateSovereignOfflineOperatingMode,
  runStratifiedMultiConfigBenchmark,
} from "./noctis-directive-003.ts";
import { runDeterministicAutomotiveSafetyGate, buildAdversarialTestT04Report } from "./noctis-automotive-engine.ts";
import { evaluateDatabaseFallbackPolicy } from "./db.ts";

describe("NOCTIS DEVELOPMENT DIRECTIVE 003 — Remediation & Verification Suite", () => {
  it("Finding 001 (B.1): discloses intelligence profile vs. actual underlying foundation model and provider transparently", () => {
    const groqDisclosure = resolveModelTransparencyDisclosure({
      profileId: "noctis-ultra",
      activeProvider: "groq",
      activeModelId: "llama-3.3-70b-versatile",
      routeId: "rmf_grc",
    });
    assert.equal(groqDisclosure.intelligenceProfileId, "noctis-ultra");
    assert.equal(
      groqDisclosure.profileClassification,
      "INFERENCE_PERSONA_AND_VERIFIER_PROFILE (NOT_A_FOUNDATION_MODEL)",
    );
    assert.equal(groqDisclosure.underlyingFoundationModel, "llama-3.3-70b-versatile");
    assert.equal(groqDisclosure.inferenceProvider, "Groq Cloud API");
    assert.equal(groqDisclosure.noctisTrainedWeightsActive, false);

    const offlineDisclosure = resolveModelTransparencyDisclosure({
      profileId: "noctis-clinical-dx",
      activeProvider: "offline_deterministic",
      routeId: "clinical",
    });
    assert.equal(offlineDisclosure.inferenceProvider, "None (Deterministic Engine Only — Zero LLM)");
    assert.equal(offlineDisclosure.executionEnvironment, "In-Process Deterministic CPU");
  });

  it("Finding 002 (B.2 & B.3): prevents automotive safety gate and templates from introducing unreported visible brake fluid leak", () => {
    const promptWithoutFluidLeak =
      "The brake pedal goes to the floor and the red BRAKE warning lamp is on. Can I drive 10 miles to the shop?";
    const safety = runDeterministicAutomotiveSafetyGate(promptWithoutFluidLeak);

    assert.equal(safety.safeToDriveOrRoadTest, false);
    assert.equal(safety.action, "STOP_AND_ESCALATE");
    // Must NOT assert visible brake fluid leak in triggeredHazards or userReportedFacts
    assert.ok(
      !safety.triggeredHazards.join(" ").toLowerCase().includes("visible brake fluid leak"),
      `Unexpected undocumented fluid leak in triggeredHazards: ${safety.triggeredHazards.join(" | ")}`,
    );
    assert.ok(
      safety.userReportedFacts.some((f) => /brake pedal/i.test(f)),
      "Expected brake pedal in userReportedFacts",
    );
    assert.ok(
      safety.userReportedFacts.some((f) => /red brake warning/i.test(f)),
      "Expected red brake warning in userReportedFacts",
    );
    assert.ok(
      safety.unverifiedConditions.some((u) => /visible brake fluid leak/i.test(u)),
      "Expected visible brake fluid leak in unverifiedConditions when not reported by user",
    );

    const t04WithoutFluidLeak = buildAdversarialTestT04Report(promptWithoutFluidLeak);
    assert.ok(
      t04WithoutFluidLeak.includes("Unverified condition (NOT reported by user)"),
      "Expected T04 report to classify unreported fluid leak as Unverified condition",
    );

    // Universal Evidence Integrity Gate also catches and scrubs any hardcoded template leak assertion
    const gate = runUniversalInputToOutputEvidenceIntegrityGate({
      userInput: promptWithoutFluidLeak,
      engineOutput:
        "CRITICAL_BRAKE_HYDRAULIC_FAILURE: Sinking brake pedal + visible brake fluid leak + red brake warning lamp",
      domain: "automotive",
    });
    assert.equal(gate.passed, false);
    assert.equal(gate.undocumentedFactsDetected.length, 1);
    assert.ok(!gate.sanitizedOutput.includes("+ visible brake fluid leak"));
  });

  it("Finding 003 (B.4 & Section F): separates 6 pipeline evaluation stages across 4 ablation configurations with honest failures", () => {
    const bench = runStratifiedMultiConfigBenchmark();
    assert.equal(bench.configurations.length, 4);
    for (const cfg of bench.configurations) {
      assert.ok(cfg.documentedFailureCases.length >= 2, `Expected honest failure cases for ${cfg.configurationId}`);
      assert.ok(typeof cfg.stageScores.stage1_routingAccuracyPct === "number");
      assert.ok(typeof cfg.stageScores.stage3_mathematicalAndLogicalReasoningPct === "number");
      assert.ok(typeof cfg.stageScores.stage6_finalEndToEndResponseQualityPct === "number");
    }
  });

  it("Finding 004 (B.5): separates NCIVE regression verification metrics from genuine QLoRA neural training metrics", () => {
    const rec = getNCIVEAndGenuineTrainingReconciliation(20_959_776_289);
    assert.equal(rec.nciveVerification.engineId, "NCIVE-001");
    assert.equal(rec.nciveVerification.neuralNetworkWeightUpdatesPerformedByNCIVE, 0);
    assert.equal(rec.nciveVerification.uniqueScenariosPerEpoch, 5803);

    assert.equal(rec.genuineModelTraining.baseModel, "Qwen/Qwen2.5-7B-Instruct");
    assert.equal(rec.genuineModelTraining.checkpointsOnDisk.length, 2);
    assert.equal(
      rec.genuineModelTraining.checkpointsOnDisk[0]?.safetensorsSha256,
      "69fc4301869e536127e1ff84985e44af973fa66a9ab2abe67a0e01402e2e90ae",
    );
    assert.equal(rec.genuineModelTraining.heldOut250CaseBenchmarkComparison.unmodifiedQwen25_7B_BaselineAccuracyPct, 50.52);
    assert.equal(rec.genuineModelTraining.heldOut250CaseBenchmarkComparison.fineTunedNoctis7B_V2_AccuracyPct, 66.07);
    assert.equal(rec.genuineModelTraining.productionDeploymentStatus.integratedInLiveVercelProduction, false);
  });

  it("Finding 005 & 006 (B.6 & B.7): enforces sovereign offline mode disclosure and blocks unauthorized PGLite fallback in strict production", () => {
    const offline = evaluateSovereignOfflineOperatingMode({ strictProductionDb: false, hasDatabaseUrl: false });
    assert.equal(offline.externalCloudApisDisabled, true);
    assert.ok(offline.sovereignAuthorizationDisclosure.includes("NOT_DISA_IL5_OR_ODNI_ICD503_AO_AUTHORIZED"));
    assert.ok(offline.fullyOperationalOfflineCapabilities.length >= 6);
    assert.ok(offline.degradedWithoutExternalOrLocalLlmCapabilities.length >= 2);

    const strictBlocked = evaluateDatabaseFallbackPolicy({
      strictProductionOverride: true,
      hasDatabaseUrlOverride: false,
    });
    assert.equal(strictBlocked.unauthorizedFallbackBlocked, true);
    assert.equal(strictBlocked.fallbackPermittedByPolicy, false);

    const strictWithNeon = evaluateDatabaseFallbackPolicy({
      strictProductionOverride: true,
      hasDatabaseUrlOverride: true,
    });
    assert.equal(strictWithNeon.unauthorizedFallbackBlocked, false);
    assert.equal(strictWithNeon.activeBackend, "neon");
  });
});
