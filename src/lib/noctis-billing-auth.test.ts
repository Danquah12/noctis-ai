import { describe, it } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import {
  authorizeDomainApiRequest,
  checkAndConsumeTenantQuota,
  checkRateLimit,
  clearRateLimitBucketsForTest,
  EXPEDITE_CONSULTS_ENTITY,
  getCorsHeadersForRequest,
  getOrCreateBillingTenant,
  hashApiKeySecret,
  issueTenantApiKey,
  processStripeWebhookPayload,
  revokeTenantApiKey,
  setTenantPlanTier,
  verifyApiKeyToken,
  verifyStripeWebhookSignature,
} from "./noctis-billing-auth.server.ts";
import { handleNoctisBillingRequest } from "./noctis-billing-api.server.ts";
import { handleNoctisCyberApiRequest } from "./noctis-cyber-api.server.ts";
import { handleNoctisSweApiRequest, verifyGitHubWebhookSignature } from "./noctis-swe-api.server.ts";
import { sendTransactionalEmail } from "./noctis-notifications.server.ts";

describe("NOCTIS COMMERCIAL BILLING — SHA-256 API Keys, Quotas, Stripe Webhook & Expedite Consults LLC", () => {
  it("Exposes Expedite Consults LLC entity metadata and plan catalog via /api/billing/plans", async () => {
    assert.equal(EXPEDITE_CONSULTS_ENTITY.legalName, "Expedite Consults LLC");
    const res = await handleNoctisBillingRequest(new Request("https://www.dstrike.app/api/billing/plans"), "plans");
    assert.equal(res.status, 200);
    const json = (await res.json()) as { entity: { legalName: string }; plans: Array<{ tier: string }> };
    assert.equal(json.entity.legalName, "Expedite Consults LLC");
    assert.equal(json.plans.length, 4);
  });

  it("Mints SHA-256 hashed noctis_live_ API keys, rejects forged prefixes, enforces cross-tenant revocation 403, and enforces 402 quotas", async () => {
    const tid = `tenant-${crypto.randomUUID().slice(0, 8)}`;
    await getOrCreateBillingTenant(tid, "founder@expediteconsults.com");

    // Forged unissued prefix MUST fail closed!
    const forged = await verifyApiKeyToken("noctis_live_deadbeef_00000000000000000000000000000000");
    assert.equal(forged.valid, false);

    // Mint legitimate key (free tier allows max 1 active key)
    const issued = await issueTenantApiKey({ tenantId: tid, label: "CI Runner" });
    assert.equal(issued.ok, true);
    if (!issued.ok) return;
    assert.ok(issued.plaintextToken.startsWith("noctis_live_"));
    assert.equal(issued.record.sha256Hash, hashApiKeySecret(issued.plaintextToken));

    // Second key exceeds Free limit -> 402
    const second = await issueTenantApiKey({ tenantId: tid, label: "Second Key" });
    assert.equal(second.ok, false);
    if (!second.ok) assert.equal(second.status, 402);

    // Verify valid token
    const verified = await verifyApiKeyToken(issued.plaintextToken);
    assert.equal(verified.valid, true);
    assert.equal(verified.tenantId, tid);
    assert.equal(verified.planTier, "free");

    // Exhaust 10 free artifacts -> 11th returns 402 NOCTIS_QUOTA_EXCEEDED
    for (let i = 0; i < 10; i++) {
      const q = await checkAndConsumeTenantQuota(tid, "artifact");
      assert.equal(q.allowed, true);
    }
    const over = await checkAndConsumeTenantQuota(tid, "artifact");
    assert.equal(over.allowed, false);
    if (!over.allowed) assert.equal(over.status, 402);

    // Cross-tenant revoke -> 403
    const crossRevoke = await revokeTenantApiKey(issued.record.keyId, "other-tenant");
    assert.equal(crossRevoke.status, 403);

    // Owner revoke -> 200 and token invalidates immediately
    const ownerRevoke = await revokeTenantApiKey(issued.record.keyId, tid);
    assert.equal(ownerRevoke.status, 200);
    const afterRevoke = await verifyApiKeyToken(issued.plaintextToken);
    assert.equal(afterRevoke.valid, false);
  });

  it("Verifies Stripe HMAC-SHA256 webhook signatures cleanly and upgrades/cancels tenant plans idempotently", async () => {
    const tid = `stripe-${crypto.randomUUID().slice(0, 8)}`;
    const secret = "whsec_test_expedite_consults_123456";
    const ts = Math.floor(Date.now() / 1000);
    const payload = JSON.stringify({
      id: `evt_${crypto.randomUUID().slice(0, 8)}`,
      type: "checkout.session.completed",
      data: {
        object: {
          customer: "cus_live_999",
          subscription: "sub_live_999",
          client_reference_id: tid,
          customer_email: "ceo@client.org",
          metadata: { tenantId: tid, planTier: "rmf_enterprise" },
        },
      },
    });
    const sigHex = crypto.createHmac("sha256", secret).update(`${ts}.${payload}`, "utf8").digest("hex");
    const validHeader = `t=${ts},v1=${sigHex}`;
    assert.equal(verifyStripeWebhookSignature(payload, validHeader, secret), true);
    assert.equal(verifyStripeWebhookSignature(payload, `t=${ts},v1=deadbeef`, secret), false);

    // Tampered webhook rejected with 401
    const badRes = await processStripeWebhookPayload({
      rawBody: payload,
      sigHeader: `t=${ts},v1=bad`,
      webhookSecretOverride: secret,
    });
    assert.equal(badRes.status, 401);

    // Valid webhook upgrades tenant to rmf_enterprise (25 keys allowed!)
    const okRes = await processStripeWebhookPayload({
      rawBody: payload,
      sigHeader: validHeader,
      webhookSecretOverride: secret,
    });
    assert.equal(okRes.status, 200);
    const upgraded = await getOrCreateBillingTenant(tid);
    assert.equal(upgraded.planTier, "rmf_enterprise");

    // Cancel event downgrades back to free
    await setTenantPlanTier({ tenantId: tid, planTier: "rmf_enterprise" });
    const cancelPayload = JSON.stringify({
      id: `evt_${crypto.randomUUID().slice(0, 8)}`,
      type: "customer.subscription.deleted",
      data: { object: { client_reference_id: tid, metadata: { tenantId: tid } } },
    });
    const cancelSig = crypto.createHmac("sha256", secret).update(`${ts}.${cancelPayload}`, "utf8").digest("hex");
    const cancelRes = await processStripeWebhookPayload({
      rawBody: cancelPayload,
      sigHeader: `t=${ts},v1=${cancelSig}`,
      webhookSecretOverride: secret,
    });
    assert.equal(cancelRes.status, 200);
    const canceled = await getOrCreateBillingTenant(tid);
    assert.equal(canceled.planTier, "free");
    assert.equal(canceled.subscriptionStatus, "canceled");
  });

  it("Rejects unauthenticated /api/billing/status calls with 401 and honors same-origin session calls", async () => {
    const anon = await handleNoctisBillingRequest(new Request("https://www.dstrike.app/api/billing/status"), "status");
    assert.equal(anon.status, 401);

    const sameOrigin = await handleNoctisBillingRequest(
      new Request("https://www.dstrike.app/api/billing/status", {
        headers: { origin: "https://www.dstrike.app", host: "www.dstrike.app", "sec-fetch-site": "same-origin" },
      }),
      "status",
    );
    assert.equal(sameOrigin.status, 200);
    const j = (await sameOrigin.json()) as { entity: { legalName: string }; identity: { planTier: string } };
    assert.equal(j.entity.legalName, "Expedite Consults LLC");
    assert.equal(j.identity.planTier, "free");
  });

  it("Enforces sliding-window rate limits (429), strict CORS allowlisting, and anti-spoofing tenant isolation", async () => {
    clearRateLimitBucketsForTest();
    const bucket = `test-bucket-${crypto.randomUUID().slice(0, 8)}`;
    for (let i = 0; i < 3; i++) {
      assert.equal(checkRateLimit(bucket, 3, 60_000).allowed, true);
    }
    const blocked = checkRateLimit(bucket, 3, 60_000);
    assert.equal(blocked.allowed, false);
    assert.ok(blocked.retryAfterSec >= 1);

    // Malicious Origin MUST NOT be reflected
    const evilCors = getCorsHeadersForRequest(
      new Request("https://www.dstrike.app/api/cyber/v1/cvss", { headers: { origin: "https://evil-attacker.example" } }),
    );
    assert.equal(evilCors["access-control-allow-origin"], "https://www.dstrike.app");

    // Allowlisted Origin is permitted with credentials
    const goodCors = getCorsHeadersForRequest(
      new Request("https://www.dstrike.app/api/cyber/v1/cvss", { headers: { origin: "https://www.dstrike.app" } }),
    );
    assert.equal(goodCors["access-control-allow-origin"], "https://www.dstrike.app");
    assert.equal(goodCors["access-control-allow-credentials"], "true");

    // In strict production, anonymous x-tenant-id spoofing CANNOT assume another tenant's identity
    const spoofed = await authorizeDomainApiRequest(
      new Request("https://www.dstrike.app/api/cyber/v1/cvss", {
        method: "POST",
        headers: { "x-tenant-id": "victim-enterprise", "x-forwarded-for": "198.51.100.77" },
      }),
      { strictProduction: true, scope: "test-spoof" },
    );
    assert.equal(spoofed.ok, true);
    if (spoofed.ok) {
      assert.notEqual(spoofed.effectiveTenantId, "victim-enterprise");
      assert.ok(spoofed.effectiveTenantId.startsWith("public-ip:"));
    }

    // Invalid bearer token rejected with 401 across domain APIs
    const badCyber = await handleNoctisCyberApiRequest(
      new Request("https://www.dstrike.app/api/cyber/v1/cvss", {
        method: "POST",
        headers: { "x-noctis-key": "noctis_live_fake_invalid", "content-type": "application/json" },
        body: JSON.stringify({ vector: "CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:C/C:H/I:H/A:H" }),
      }),
      "v1/cvss",
    );
    assert.equal(badCyber.status, 401);
  });

  it("Gated /api/billing/admin/summary, /api/billing/verify-key, /api/billing/consult & notifications adapter", async () => {
    const tid = `adm-${crypto.randomUUID().slice(0, 8)}`;
    const issued = await issueTenantApiKey({ tenantId: tid, label: "Verify Key Probe" });
    assert.equal(issued.ok, true);
    if (!issued.ok) return;

    const verifyOk = await handleNoctisBillingRequest(
      new Request("https://www.dstrike.app/api/billing/verify-key", {
        headers: { "x-noctis-key": issued.plaintextToken },
      }),
      "verify-key",
    );
    assert.equal(verifyOk.status, 200);
    const vJson = (await verifyOk.json()) as { valid: boolean; tenantId: string };
    assert.equal(vJson.valid, true);
    assert.equal(vJson.tenantId, tid);

    // Non-admin user key receives 403 on admin/summary
    const nonAdmin = await handleNoctisBillingRequest(
      new Request("https://www.dstrike.app/api/billing/admin/summary", {
        headers: { "x-noctis-key": issued.plaintextToken },
      }),
      "admin/summary",
    );
    assert.equal(nonAdmin.status, 403);

    // Admin NOCTIS_API_KEY succeeds cleanly
    const prevAdminKey = process.env.NOCTIS_API_KEY;
    process.env.NOCTIS_API_KEY = "test-admin-secret-expedite";
    try {
      const adminOk = await handleNoctisBillingRequest(
        new Request("https://www.dstrike.app/api/billing/admin/summary", {
          headers: { "x-noctis-key": "test-admin-secret-expedite" },
        }),
        "admin/summary",
      );
      assert.equal(adminOk.status, 200);
      const aJson = (await adminOk.json()) as { entity: { legalName: string }; totalTenants: number };
      assert.equal(aJson.entity.legalName, "Expedite Consults LLC");
      assert.ok(aJson.totalTenants >= 1);
    } finally {
      if (prevAdminKey === undefined) delete process.env.NOCTIS_API_KEY;
      else process.env.NOCTIS_API_KEY = prevAdminKey;
    }

    // Consult inquiry & email adapter fail honestly when RESEND_API_KEY is unset
    const prevResend = process.env.RESEND_API_KEY;
    delete process.env.RESEND_API_KEY;
    try {
      const emailRes = await sendTransactionalEmail({
        to: "buyer@example.org",
        subject: "Test",
        html: "<p>Hi</p>",
        text: "Hi",
      });
      assert.equal(emailRes.sent, false);
      assert.equal(emailRes.status, "EMAIL_PROVIDER_NOT_CONFIGURED");

      const consultRes = await handleNoctisBillingRequest(
        new Request("https://www.dstrike.app/api/billing/consult", {
          method: "POST",
          headers: { "content-type": "application/json", "x-forwarded-for": "203.0.113.42" },
          body: JSON.stringify({
            name: "Jane CISO",
            email: "jane@agency.gov",
            organization: "Federal Pilot",
            message: "Need RMF package",
          }),
        }),
        "consult",
      );
      assert.equal(consultRes.status, 201);
      const cJson = (await consultRes.json()) as { ok: boolean; referenceId: string; emailDeliveryStatus: string };
      assert.equal(cJson.ok, true);
      assert.ok(cJson.referenceId.startsWith("CONSULT-"));
      assert.equal(cJson.emailDeliveryStatus, "EMAIL_PROVIDER_NOT_CONFIGURED");
    } finally {
      if (prevResend !== undefined) process.env.RESEND_API_KEY = prevResend;
    }
  });

  it("Exports valid NIST OSCAL 1.1.2 JSON & enforces HMAC-SHA256 GitHub PR webhook gate", async () => {
    // 1. NIST OSCAL 1.1.2 Export
    const oscalRes = await handleNoctisCyberApiRequest(
      new Request("https://www.dstrike.app/api/cyber/v1/oscal/export", { method: "GET" }),
      "v1/oscal/export",
    );
    assert.equal(oscalRes.status, 200);
    const oscalJson = (await oscalRes.json()) as {
      "oscal-version": string;
      "assessment-results": { results: Array<{ findings: unknown[] }> };
      "plan-of-action-and-milestones": { "poam-items": unknown[] };
    };
    assert.equal(oscalJson["oscal-version"], "1.1.2");
    assert.ok(oscalJson["assessment-results"].results[0]!.findings.length >= 1);
    assert.ok(oscalJson["plan-of-action-and-milestones"]["poam-items"].length >= 1);

    // 2. GitHub Webhook PR Gate (fail-closed + HMAC-SHA256 + SQLi block)
    const ghSecret = "ghsec_test_expedite_987";
    const prevGhSecret = process.env.GITHUB_WEBHOOK_SECRET;
    process.env.GITHUB_WEBHOOK_SECRET = ghSecret;
    try {
      const vulnBody = JSON.stringify({
        repository: { full_name: "expedite-consults/enclave-app" },
        pull_request: { number: 42 },
        code: 'const sql = "SELECT * FROM users WHERE id = \'" + req.query.id + "\'";',
        sql: "DROP TABLE audit_logs;",
      });
      const sig = `sha256=${crypto.createHmac("sha256", ghSecret).update(vulnBody, "utf8").digest("hex")}`;
      assert.equal(verifyGitHubWebhookSignature(vulnBody, sig, ghSecret), true);

      const badSigRes = await handleNoctisSweApiRequest(
        new Request("https://www.dstrike.app/api/swe/v1/github/webhook", {
          method: "POST",
          headers: { "x-hub-signature-256": "sha256=deadbeef" },
          body: vulnBody,
        }),
        "v1/github/webhook",
      );
      assert.equal(badSigRes.status, 401);

      const blockedPr = await handleNoctisSweApiRequest(
        new Request("https://www.dstrike.app/api/swe/v1/github/webhook", {
          method: "POST",
          headers: { "x-hub-signature-256": sig, "x-github-event": "pull_request" },
          body: vulnBody,
        }),
        "v1/github/webhook",
      );
      assert.equal(blockedPr.status, 422);
      const prJson = (await blockedPr.json()) as { gateConclusion: string };
      assert.equal(prJson.gateConclusion, "BLOCKED");
    } finally {
      if (prevGhSecret === undefined) delete process.env.GITHUB_WEBHOOK_SECRET;
      else process.env.GITHUB_WEBHOOK_SECRET = prevGhSecret;
    }
  });
});
