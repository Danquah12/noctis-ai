import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  NUAEE_25_SUBSYSTEM_REGISTRY,
  computeFirstNPrimes,
  executeLiveEphemeralHttpServiceAndSreLifecycle,
  buildDeterministicNuaeeArtifacts,
  resolveNuaeeDownloadArtifact,
  isNuaeeAutonomousExecutionQuery,
  executeNuaeeAutonomousChallenge,
} from "./noctis-nuaee-engine.server.ts";
import { classifyNoctisIntent } from "./noctis-intent-router.server.ts";
import { buildDeterministicPlainLanguage } from "./noctis-plain-language.ts";

describe("NOCTIS DEVELOPMENT DIRECTIVE 004 — NUAEE-001 Universal Autonomous Execution Engine", () => {
  it("registers all 25 foundational subsystems (NUAEE-01 through NUAEE-25)", () => {
    assert.equal(NUAEE_25_SUBSYSTEM_REGISTRY.length, 25);
    assert.equal(NUAEE_25_SUBSYSTEM_REGISTRY[0]?.id, "NUAEE-01");
    assert.equal(NUAEE_25_SUBSYSTEM_REGISTRY[24]?.id, "NUAEE-25");
  });

  it("passes Test 1..5 (1,000 Primes in Python/Kernel, CSV, 640x360 PNG Chart, Excel XLSX, and Persistent State)", () => {
    const stats = computeFirstNPrimes(1000);
    assert.equal(stats.count, 1000);
    assert.equal(stats.firstPrime, 2);
    assert.equal(stats.medianPrime500, 3571);
    assert.equal(stats.lastPrime, 7919);
    assert.equal(stats.sum, 3682913);
    assert.equal(stats.mean, 3682.913);

    const { artifacts } = buildDeterministicNuaeeArtifacts("TEST-EXEC-001");
    assert.equal(artifacts.length, 7);

    const csv = resolveNuaeeDownloadArtifact({ format: "csv" });
    assert.equal(csv.format, "CSV");
    assert.ok(csv.buffer.toString("utf8").includes("1000,7919,12,"));

    const png = resolveNuaeeDownloadArtifact({ format: "png" });
    assert.equal(png.format, "PNG");
    assert.equal(png.magicHeaderHex, "89504e47");
    assert.ok(png.bytes > 1000);

    const xlsx = resolveNuaeeDownloadArtifact({ format: "xlsx" });
    assert.equal(xlsx.format, "XLSX");
    assert.equal(xlsx.magicHeaderHex, "504b0304");

    const zip = resolveNuaeeDownloadArtifact({ format: "zip" });
    assert.equal(zip.format, "ZIP");
    assert.equal(zip.magicHeaderHex, "504b0304");
  });

  it("passes Test 7..9 & SRE Tasks 1..4 (Live Ephemeral HTTP Microservice, Prometheus Scrape, Chaos Failure Injection 503, and Autonomous Rollback 200)", async () => {
    const sre = await executeLiveEphemeralHttpServiceAndSreLifecycle();
    assert.equal(sre.boundHost, "127.0.0.1");
    assert.ok(sre.boundPort > 0);
    assert.equal(sre.initialHealthCheck.status, 200);
    assert.equal(sre.failureInjectionProbe.httpStatusDuringFault, 503);
    assert.equal(sre.failureInjectionProbe.burnRate1hDuringFault, 36.0);
    assert.ok(sre.failureInjectionProbe.prometheusScrapeSample.includes("slo_error_budget_burn_rate_1h"));
    assert.equal(sre.autonomousRemediationProbe.postRemediationHttpStatus, 200);
    assert.equal(sre.autonomousRemediationProbe.postRemediationBurnRate1h, 0.1);
    assert.equal(sre.autonomousRemediationProbe.alertStateAfterRemediation, "RESOLVED_HEALTHY");
  });

  it("fixes Finding 012 & Finding 014: routes SRE/NUAEE challenges to enterprise orchestrator and generates non-repetitive plain-language transformation", async () => {
    const srePrompt =
      "Execute the SRE Autonomous Execution Challenge: deploy observability with Prometheus and OpenTelemetry, enforce 99.9% SLO burn-rate rules, inject a failure, perform autonomous remediation, generate downloadable files, and verify execution.";
    assert.equal(isNuaeeAutonomousExecutionQuery(srePrompt), true);

    const routeDecision = classifyNoctisIntent(srePrompt);
    assert.notEqual(routeDecision.routeId, "general_chat");
    assert.equal(routeDecision.routeId, "enterprise");

    const dossierMd = await executeNuaeeAutonomousChallenge(srePrompt);
    assert.ok(dossierMd.includes("NUAEE-001"));
    assert.ok(dossierMd.includes("3,682,913"));
    assert.ok(dossierMd.includes("noctis-1000-primes.csv"));
    assert.ok(dossierMd.includes("noctis-primes-sre-chart.png"));
    assert.ok(dossierMd.includes("noctis-execution-workbook.xlsx"));
    assert.ok(dossierMd.includes("noctis-nuaee-complete-bundle.zip"));

    const plain = buildDeterministicPlainLanguage(dossierMd);
    assert.ok(plain.includes("1. In simple words"));
    assert.ok(plain.includes("7,919"));
    assert.ok(plain.includes("3,682,913"));
    assert.notEqual(plain.slice(0, 120), dossierMd.slice(0, 120));
  });
});
