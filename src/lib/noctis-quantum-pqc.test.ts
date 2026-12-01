import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  isQuantumPqcCommand,
  extractTargetHostname,
  runBb84Simulation,
  auditLiveTlsPqc,
  executeQuantumPqcCommand,
} from "./noctis-quantum-pqc.server.ts";

describe("NOCTIS LIVE QUANTUM ENCRYPTION, PQC TLS AUDITOR & BB84 QKD SIMULATOR", () => {
  it("routes /pqc, /qkd, and natural BB84/TLS-audit prompts accurately", () => {
    assert.equal(isQuantumPqcCommand("/pqc audit cloudflare.com"), true);
    assert.equal(isQuantumPqcCommand("/pqc bb84 simulator"), true);
    assert.equal(isQuantumPqcCommand("audit pqc tls on dstrike.app"), true);
    assert.equal(isQuantumPqcCommand("What is the capital of France?"), false);
    assert.equal(extractTargetHostname("/pqc audit cloudflare.com"), "cloudflare.com");
    assert.equal(extractTargetHostname("/pqc audit 127.0.0.1"), null); // SSRF blocked
  });

  it("computes deterministic BB84 QKD QBER and Shor-Preskill abort boundary accurately", () => {
    const clean = runBb84Simulation(2048, 0);
    assert.equal(clean.observedQberPct, 0);
    assert.equal(clean.shorPreskillKeyRate, 1);
    assert.equal(clean.eavesdropperDetected, false);
    assert.equal(clean.verdict, "CHANNEL_SECURE_DISTILLABLE");

    const tapped = runBb84Simulation(4096, 100);
    assert.ok(tapped.observedQberPct > 20 && tapped.observedQberPct < 30, `expected ~25% QBER, got ${tapped.observedQberPct}%`);
    assert.equal(tapped.eavesdropperDetected, true);
    assert.equal(tapped.shorPreskillKeyRate, 0);
    assert.equal(tapped.estimatedSecureKeyBits, 0);
    assert.equal(tapped.verdict, "EAVESDROPPER_DETECTED_ABORT");
  });

  it("performs real live HTTPS TLS handshake audit and generates interactive BB84 HTML", async () => {
    const tlsAudit = await auditLiveTlsPqc("cloudflare.com");
    assert.equal(tlsAudit.ok, true);
    assert.equal(tlsAudit.protocol, "TLSv1.3");
    assert.ok(tlsAudit.quantumReadinessScore >= 50);

    const bb84Md = await executeQuantumPqcCommand("/pqc bb84 simulator eve 60%");
    assert.match(bb84Md, /NOCTIS-QUANTUM-PQC-002/);
    assert.match(bb84Md, /EAVESDROPPER_DETECTED_ABORT/);
    assert.match(bb84Md, /```html[\s\S]*<!DOCTYPE html>[\s\S]*<\/html>[\s\S]*```/);
  });
});
