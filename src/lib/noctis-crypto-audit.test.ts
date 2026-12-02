import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  executeCryptoAuditCommand,
  formatCryptoAuditReport,
} from "./noctis-crypto-audit.server.ts";
import { classifySmartAutoTool } from "./noctis-smart-autorouter.server.ts";

describe("NOCTIS CRYPTOGRAPHY & THREAT-MODEL AUDITOR (NOCTIS-CRYPTO-AUDIT-001)", () => {
  it("flags AES-GCM static nonce reuse, ECB mode, and unsalted SHA-256 passwords as CRITICAL", () => {
    const q = "Audit this encryption design: AES-256-GCM with a static nonce, AES-ECB for backups, and unsalted SHA-256 for 10-character alphanumeric passwords.";
    assert.equal(classifySmartAutoTool(q)?.tool, "crypto");

    const res = executeCryptoAuditCommand(q);
    assert.equal(res.verdict, "CRITICAL_IMPLEMENTATION_FLAW");
    assert.ok(res.pitfalls.some((p) => p.id === "CRYPTO-FLAW-NONCE-REUSE"));
    assert.ok(res.pitfalls.some((p) => p.id === "CRYPTO-FLAW-ECB"));
    assert.ok(res.pitfalls.some((p) => p.id === "CRYPTO-FLAW-FAST-PASSWORD-HASH"));
    assert.ok(res.entropy);
    assert.ok(Math.abs(res.entropy!.entropyBits - 59.54) < 0.1);

    const md = formatCryptoAuditReport(res);
    assert.match(md, /NOCTIS-CRYPTO-AUDIT-001/);
    assert.match(md, /Forbidden Attack/i);
    assert.match(md, /59\.54 bits/);
  });

  it("correctly evaluates classical vs quantum security bits for AES-128, AES-256, RSA-2048, and ML-KEM-768", () => {
    const q = "Audit this cipher suite parameter set: AES-128, AES-256, RSA-2048, and ML-KEM-768.";
    const res = executeCryptoAuditCommand(q);
    assert.equal(res.primitives.length, 4);
    assert.equal(res.verdict, "MIGRATE_TO_PQC");
  });
});
