import { createFileRoute } from "@tanstack/react-router";

const CORS_HEADERS = {
  "cache-control": "no-store",
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, OPTIONS",
  "access-control-allow-headers": "Content-Type, Authorization, X-Noctis-Key, X-Hub-Signature-256, Stripe-Signature",
};

const BILLING_STRIPE_TYPES = new Set([
  "checkout.session.completed",
  "invoice.paid",
  "customer.subscription.created",
  "customer.subscription.updated",
  "payment_intent.succeeded",
]);

async function notifyOwnerIfStripeBillingEvent(rawPayload: unknown) {
  if (!rawPayload || typeof rawPayload !== "object") return;
  const ev = rawPayload as Record<string, any>;
  const evType = String(ev.type || "").trim();
  if (!BILLING_STRIPE_TYPES.has(evType)) return;

  const obj = (ev.data && typeof ev.data === "object" ? ev.data.object : null) || {};
  const cents = Number(obj.amount_total ?? obj.amount_paid ?? obj.amount ?? 0);
  const amountUsd = Number.isFinite(cents) && cents > 0 ? cents / 100 : 0;
  const customerEmail = String(obj.customer_details?.email || obj.customer_email || obj.receipt_email || "").trim();
  const customerName = String(obj.customer_details?.name || obj.customer_name || "").trim();
  const planOrItem = String(
    obj.metadata?.plan ||
      obj.metadata?.product ||
      obj.lines?.data?.[0]?.description ||
      evType
  ).trim();
  const refId = String(obj.id || ev.id || "");
  const ownerEmail = (process.env.OWNER_ALERT_EMAIL || "kasiedu@expediteconsults.com").trim();
  const hubType = evType.includes("subscription")
    ? "subscription_started"
    : evType === "checkout.session.completed" || evType === "invoice.paid" || evType === "payment_intent.succeeded"
      ? "payment_completed"
      : "checkout_submit";

  const resendKey = (process.env.RESEND_API_KEY || "").trim();
  if (resendKey) {
    const subj = `💰 [Noctis AI] ${evType}${amountUsd > 0 ? ` ($${amountUsd.toFixed(2)})` : ""}`;
    const txt = [
      `Noctis AI Stripe Billing Event: ${evType}`,
      `Item / Plan: ${planOrItem}`,
      amountUsd > 0 ? `Amount: $${amountUsd.toFixed(2)}` : "",
      customerEmail ? `Customer: ${customerName ? customerName + " " : ""}(${customerEmail})` : "",
      refId ? `Reference: ${refId}` : "",
    ]
      .filter(Boolean)
      .join("\n");
    const html = `<div style="font-family:Inter,system-ui,sans-serif;max-width:560px;margin:0 auto;padding:20px;border-radius:14px;background:#0b1220;color:#f4f4f5;border:1px solid #3f6b54;"><div style="font-size:11px;font-weight:700;color:#34d399;text-transform:uppercase;">NOCTIS AI · STRIPE BILLING</div><h2 style="margin:6px 0 10px;">${evType}${amountUsd > 0 ? ` — $${amountUsd.toFixed(2)}` : ""}</h2><p style="margin:0;font-size:14px;">${planOrItem.replace(/</g, "&lt;")}${customerEmail ? `<br/>Customer: ${customerEmail.replace(/</g, "&lt;")}` : ""}</p></div>`;

    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: (process.env.RESEND_FROM_EMAIL || "Noctis AI Billing <auth@expediteconsults.com>").trim(),
        to: [ownerEmail],
        subject: subj,
        text: txt,
        html,
      }),
    }).catch(() => {});
  }

  fetch("https://bazaar-standalone.vercel.app/api/order-email", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "track_event",
      platform: "noctis-ai",
      eventType: hubType,
      productName: planOrItem.slice(0, 140),
      price: amountUsd,
      buyerEmail: customerEmail,
      source: "Direct",
      pagePath: "/billing",
    }),
  }).catch(() => {});
}

export const Route = createFileRoute("/api/noctis/ingest")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS_HEADERS }),

      GET: async ({ request }) => {
        const url = new URL(request.url);
        const { getRecentIngestedStream, getIngestStatistics } = await import("@/lib/noctis-universal-ingestor");
        const { getPersistedTelemetryStats, listPersistedTelemetryEvents } = await import(
          "@/lib/enterprise/persistence.server"
        );

        const persistedStats = await getPersistedTelemetryStats();
        const stats = getIngestStatistics();
        const mergedStats = {
          ...stats,
          totalIngestedCount: Math.max(stats.totalIngestedCount, persistedStats.totalPersisted),
          criticalAlertsTotal: Math.max(stats.criticalAlertsTotal, persistedStats.criticalCount),
          lastIngestedTimestamp: stats.lastIngestedTimestamp ?? persistedStats.latestIngestedAt,
          persistedTotalCount: persistedStats.totalPersisted,
          persistedCriticalCount: persistedStats.criticalCount,
          latestPersistedAt: persistedStats.latestIngestedAt,
        };

        if (url.searchParams.get("stats") === "true") {
          return Response.json(mergedStats, { headers: CORS_HEADERS });
        }

        const limit = parseInt(url.searchParams.get("limit") || "20", 10);
        const boundedLimit = isNaN(limit) ? 20 : limit;
        const stream = getRecentIngestedStream(boundedLimit);
        const persistedRecentEvents = stream.length === 0 ? await listPersistedTelemetryEvents(boundedLimit) : [];

        return Response.json(
          {
            status: "active",
            gateway: "Noctis Universal Ingestion Streamer (Phase 3)",
            bufferCount: stream.length,
            statistics: mergedStats,
            recentStream: stream,
            persistedRecentEvents,
          },
          { headers: CORS_HEADERS }
        );
      },

      POST: async ({ request }) => {
        const contentType = request.headers.get("content-type") || "";
        const url = new URL(request.url);
        const pluginHint = url.searchParams.get("plugin") || request.headers.get("x-noctis-plugin") || undefined;

        let rawPayload: unknown = null;

        if (contentType.includes("application/json") || contentType.includes("application/fhir+json")) {
          rawPayload = await request.json().catch(() => null);
        } else {
          rawPayload = await request.text().catch(() => null);
        }

        if (!rawPayload) {
          return Response.json(
            { error: "Empty or unparseable telemetry payload. Provide JSON, Syslog, or Webhook string." },
            { status: 400, headers: CORS_HEADERS }
          );
        }

        const { ingestUniversalTelemetry } = await import("@/lib/noctis-universal-ingestor");
        const { persistTelemetryEvents } = await import("@/lib/enterprise/persistence.server");

        const result = ingestUniversalTelemetry(rawPayload, {
          pluginHint,
          sourceIp: request.headers.get("x-forwarded-for") || undefined,
          userAgent: request.headers.get("user-agent") || undefined,
        });

        let persistedCount = 0;
        try {
          persistedCount = await persistTelemetryEvents(result.ingestId, result.events);
        } catch {
          persistedCount = 0;
        }

        await notifyOwnerIfStripeBillingEvent(rawPayload).catch(() => {});

        return Response.json(
          { ...result, persistedCount },
          {
            status: result.criticalAlertCount > 0 ? 201 : 200,
            headers: CORS_HEADERS,
          }
        );
      },
    },
  },
});
