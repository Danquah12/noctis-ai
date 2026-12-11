/**
 * Noctis Commercial Billing, API Keys & Stripe Webhook REST Handler (/api/billing/*)
 */

import {
  checkRateLimit,
  createStripeCheckoutSession,
  createStripePortalSession,
  EXPEDITE_CONSULTS_ENTITY,
  getAdminBillingSummary,
  getCorsHeadersForRequest,
  getOrCreateBillingTenant,
  getTenantUsageSnapshot,
  isStripeConfigured,
  issueTenantApiKey,
  listTenantApiKeys,
  NOCTIS_PLAN_CATALOG,
  processStripeWebhookPayload,
  resolveBillingIdentity,
  resolveClientIpHash,
  revokeTenantApiKey,
  type NoctisPlanTier,
} from "./noctis-billing-auth.server.ts";
import { isEmailProviderConfigured, recordEnterpriseConsultInquiry } from "./noctis-notifications.server.ts";

function jsonRes(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", ...headers },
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
  const clean = (splatPath || "").replace(/^\/+|\/+$/g, "");
  const segs = clean ? clean.split("/").filter(Boolean) : [];
  const routeKey = segs.join("/");
  const method = request.method.toUpperCase();
  const isPublicRead = method === "GET" && (routeKey === "" || routeKey === "plans" || routeKey === "health");
  const cors = getCorsHeadersForRequest(request, "GET, POST, DELETE, OPTIONS", isPublicRead);

  if (method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

  // 1. Public plan catalog & entity identity
  if (isPublicRead) {
    return jsonRes(
      {
        status: "ok",
        entity: EXPEDITE_CONSULTS_ENTITY,
        stripeConfigured: isStripeConfigured(),
        emailConfigured: isEmailProviderConfigured(),
        plans: Object.values(NOCTIS_PLAN_CATALOG),
      },
      200,
      cors,
    );
  }

  // 2. Stripe Webhook (signed HMAC-SHA256 verification)
  if (method === "POST" && routeKey === "webhook") {
    const rawBody = await request.text();
    const sig = request.headers.get("stripe-signature") || "";
    const out = await processStripeWebhookPayload({ rawBody, sigHeader: sig });
    return jsonRes(out, out.status, cors);
  }

  // 2b. Enterprise Advisory & Consult Request (rate-limited, honest email adapter)
  if (method === "POST" && routeKey === "consult") {
    const ipHash = resolveClientIpHash(request);
    const rl = checkRateLimit(`consult:${ipHash}`, 10, 60_000);
    if (!rl.allowed) {
      return jsonRes(
        { ok: false, error: `RATE_LIMIT_EXCEEDED: Retry in ${rl.retryAfterSec}s.` },
        429,
        { ...cors, "retry-after": String(rl.retryAfterSec) },
      );
    }
    const body = await readJson(request);
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim();
    const organization = String(body.organization || "").trim();
    const track = String(body.track || "RMF / Enterprise").trim();
    const message = String(body.message || "").trim();
    if (!name || !email.includes("@")) {
      return jsonRes({ ok: false, error: "Valid name and email address are required." }, 400, cors);
    }
    const inquiry = await recordEnterpriseConsultInquiry({ name, email, organization, track, message });
    return jsonRes(
      {
        ok: true,
        referenceId: inquiry.referenceId,
        emailDeliveryStatus: inquiry.emailDeliveryStatus,
        emailConfigured: isEmailProviderConfigured(),
        createdAt: inquiry.createdAt,
      },
      201,
      cors,
    );
  }

  // Authenticated billing endpoints
  const identity = await resolveBillingIdentity(request);
  const ipHash = resolveClientIpHash(request);
  const rl = checkRateLimit(`billing:${identity.authenticated ? identity.tenantId : ipHash}`, 90, 60_000);
  if (!rl.allowed) {
    return jsonRes(
      { ok: false, error: `RATE_LIMIT_EXCEEDED: Retry in ${rl.retryAfterSec}s.` },
      429,
      { ...cors, "retry-after": String(rl.retryAfterSec) },
    );
  }
  if (!identity.authenticated) {
    return jsonRes(
      { ok: false, error: "UNAUTHORIZED: Sign in via same-origin workspace or present a verified API key." },
      401,
      cors,
    );
  }

  // 2c. GET /api/billing/verify-key — inspect resolved key/session validity and quota
  if (method === "GET" && routeKey === "verify-key") {
    const usage = await getTenantUsageSnapshot(identity.tenantId);
    return jsonRes(
      {
        ok: true,
        valid: true,
        authMethod: identity.authMethod,
        tenantId: identity.tenantId,
        planTier: identity.planTier,
        usage,
      },
      200,
      cors,
    );
  }

  // 2d. GET /api/billing/admin/summary — owner/operator summary gated by NOCTIS_API_KEY or NOCTIS_ADMIN_EMAILS
  if (method === "GET" && routeKey === "admin/summary") {
    const adminEmails = (process.env.NOCTIS_ADMIN_EMAILS || "")
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    const isAdminEmail = Boolean(identity.email && adminEmails.includes(identity.email.toLowerCase()));
    if (identity.authMethod !== "admin_env_key" && !isAdminEmail) {
      return jsonRes(
        { ok: false, error: "FORBIDDEN: Admin operator credentials (NOCTIS_API_KEY or NOCTIS_ADMIN_EMAILS) required." },
        403,
        cors,
      );
    }
    const summary = await getAdminBillingSummary();
    return jsonRes({ ok: true, ...summary }, 200, cors);
  }

  // 3. GET /api/billing/status
  if (method === "GET" && routeKey === "status") {
    const [tenant, usage, keys] = await Promise.all([
      getOrCreateBillingTenant(identity.tenantId, identity.email),
      getTenantUsageSnapshot(identity.tenantId),
      listTenantApiKeys(identity.tenantId),
    ]);
    return jsonRes(
      {
        ok: true,
        entity: EXPEDITE_CONSULTS_ENTITY,
        stripeConfigured: isStripeConfigured(),
        emailConfigured: isEmailProviderConfigured(),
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
      },
      200,
      cors,
    );
  }

  // 4. POST /api/billing/keys (mint SHA-256 hashed API key)
  if (method === "POST" && routeKey === "keys") {
    const body = await readJson(request);
    const issued = await issueTenantApiKey({ tenantId: identity.tenantId, label: String(body.label || "API Key") });
    if (!issued.ok) return jsonRes({ ok: false, error: issued.error }, issued.status, cors);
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
      cors,
    );
  }

  // 5. DELETE /api/billing/keys/:id
  if (method === "DELETE" && segs[0] === "keys" && segs[1]) {
    const res = await revokeTenantApiKey(segs[1], identity.tenantId);
    return jsonRes(res.status === 200 ? { ok: true, revoked: true } : { ok: false, error: res.error }, res.status, cors);
  }

  // 6. POST /api/billing/checkout
  if (method === "POST" && routeKey === "checkout") {
    const body = await readJson(request);
    const tier = String(body.planTier || "studio") as Exclude<NoctisPlanTier, "free">;
    if (!["ministry", "studio", "rmf_enterprise"].includes(tier)) {
      return jsonRes({ ok: false, error: "Invalid paid planTier (expected ministry, studio, or rmf_enterprise)." }, 400, cors);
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
    return jsonRes(out, out.ok ? 200 : out.status, cors);
  }

  // 7. POST /api/billing/portal
  if (method === "POST" && routeKey === "portal") {
    const originUrl = new URL(request.url).origin;
    const out = await createStripePortalSession({ tenantId: identity.tenantId, returnUrl: `${originUrl}/pricing` });
    return jsonRes(out, out.ok ? 200 : out.status, cors);
  }

  return jsonRes({ ok: false, error: `Unknown /api/billing route: ${method} /api/billing/${clean}` }, 404, cors);
}
