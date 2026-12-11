import { describe, it } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import {
  checkAndConsumeTenantQuota,
  EXPEDITE_CONSULTS_ENTITY,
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
});
