/**
 * Noctis Commercial Billing, API Keys & Stripe Webhook REST Handler (/api/billing/*)
 */

import {
  createStripeCheckoutSession,
  createStripePortalSession,
  EXPEDITE_CONSULTS_ENTITY,
  getOrCreateBillingTenant,
  getTenantUsageSnapshot,
  isStripeConfigured,
  issueTenantApiKey,
  listTenantApiKeys,
  NOCTIS_PLAN_CATALOG,
  processStripeWebhookPayload,
  resolveBillingIdentity,
  revokeTenantApiKey,
  type NoctisPlanTier,
} from "./noctis-billing-auth.server.ts";

const CORS_HEADERS: Record<string, string> = {
  "cache-control": "no-store",
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, DELETE, OPTIONS",
  "access-control-allow-headers": "content-type, authorization, x-noctis-key, x-tenant-id, stripe-signature",
};

function jsonRes(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", ...CORS_HEADERS },
  });
}

async function readJson(req: Request): Promise<Record<string, unknown>> {
  try {
    const p = (await req.json()) as unknown;
    return p && typeof p === "object" && !Array.isArray(p) ? (p as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export async function handleNoctisBillingRequest(request: Request, splatPath: string): Promise<Response> {
  if (request.method.toUpperCase() === "OPTIONS") return new Response(null, { status: 204, headers: CORS_HEADERS });
  const clean = (splatPath || "").replace(/^\/+|\/+$/g, "");
  const segs = clean ? clean.split("/").filter(Boolean) : [];
  const routeKey = segs.join("/");
  const method = request.method.toUpperCase();

  // 1. Public plan catalog & entity identity
  if (method === "GET" && (routeKey === "" || routeKey === "plans" || routeKey === "health")) {
    return jsonRes({
      status: "ok",
      entity: EXPEDITE_CONSULTS_ENTITY,
      stripeConfigured: isStripeConfigured(),
      plans: Object.values(NOCTIS_PLAN_CATALOG),
    });
  }

  // 2. Stripe Webhook (signed HMAC-SHA256 verification)
  if (method === "POST" && routeKey === "webhook") {
    const rawBody = await request.text();
    const sig = request.headers.get("stripe-signature") || "";
    const out = await processStripeWebhookPayload({ rawBody, sigHeader: sig });
    return jsonRes(out, out.status);
  }

  // Authenticated billing endpoints
  const identity = await resolveBillingIdentity(request);
  if (!identity.authenticated) {
    return jsonRes(
      { ok: false, error: "UNAUTHORIZED: Sign in via same-origin workspace or present a verified API key." },
      401,
    );
  }

  // 3. GET /api/billing/status
  if (method === "GET" && routeKey === "status") {
    const [tenant, usage, keys] = await Promise.all([
      getOrCreateBillingTenant(identity.tenantId, identity.email),
      getTenantUsageSnapshot(identity.tenantId),
      listTenantApiKeys(identity.tenantId),
    ]);
    return jsonRes({
      ok: true,
      entity: EXPEDITE_CONSULTS_ENTITY,
      stripeConfigured: isStripeConfigured(),
      identity: { tenantId: tenant.tenantId, authMethod: identity.authMethod, planTier: tenant.planTier, subscriptionStatus: tenant.subscriptionStatus },
      usage,
      apiKeys: keys.map((k) => ({
        keyId: k.keyId,
        label: k.label,
        keyPrefix: k.keyPrefix,
        status: k.status,
        createdAt: k.createdAt,
        lastUsedAt: k.lastUsedAt,
        revokedAt: k.revokedAt,
      })),
    });
  }

  // 4. POST /api/billing/keys (mint SHA-256 hashed API key)
  if (method === "POST" && routeKey === "keys") {
    const body = await readJson(request);
    const issued = await issueTenantApiKey({ tenantId: identity.tenantId, label: String(body.label || "API Key") });
    if (!issued.ok) return jsonRes({ ok: false, error: issued.error }, issued.status);
    return jsonRes(
      {
        ok: true,
        plaintextToken: issued.plaintextToken,
        warning: "Save this token now — only its SHA-256 hash is stored server-side and the plaintext cannot be shown again.",
        key: {
          keyId: issued.record.keyId,
          label: issued.record.label,
          keyPrefix: issued.record.keyPrefix,
          status: issued.record.status,
          createdAt: issued.record.createdAt,
        },
      },
      201,
    );
  }

  // 5. DELETE /api/billing/keys/:id
  if (method === "DELETE" && segs[0] === "keys" && segs[1]) {
    const res = await revokeTenantApiKey(segs[1], identity.tenantId);
    return jsonRes(res.status === 200 ? { ok: true, revoked: true } : { ok: false, error: res.error }, res.status);
  }

  // 6. POST /api/billing/checkout
  if (method === "POST" && routeKey === "checkout") {
    const body = await readJson(request);
    const tier = String(body.planTier || "studio") as Exclude<NoctisPlanTier, "free">;
    if (!["ministry", "studio", "rmf_enterprise"].includes(tier)) {
      return jsonRes({ ok: false, error: "Invalid paid planTier (expected ministry, studio, or rmf_enterprise)." }, 400);
    }
    const interval = body.billingInterval === "year" ? "year" : "month";
    const originUrl = new URL(request.url).origin;
    const out = await createStripeCheckoutSession({
      tenantId: identity.tenantId,
      planTier: tier,
      billingInterval: interval,
      originUrl,
      email: identity.email,
    });
    return jsonRes(out, out.ok ? 200 : out.status);
  }

  // 7. POST /api/billing/portal
  if (method === "POST" && routeKey === "portal") {
    const originUrl = new URL(request.url).origin;
    const out = await createStripePortalSession({ tenantId: identity.tenantId, returnUrl: `${originUrl}/pricing` });
    return jsonRes(out, out.ok ? 200 : out.status);
  }

  return jsonRes({ ok: false, error: `Unknown /api/billing route: ${method} /api/billing/${clean}` }, 404);
}
