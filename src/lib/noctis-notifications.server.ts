/**
 * Transactional Email & Enterprise Inquiry Adapter
 * Operated by Expedite Consults LLC (https://www.dstrike.app)
 * Uses Resend HTTP API when RESEND_API_KEY is configured; fails honestly when unconfigured.
 */

import { randomUUID } from "node:crypto";

export interface TransactionalEmailResult {
  sent: boolean;
  status: "SENT" | "EMAIL_PROVIDER_NOT_CONFIGURED" | "PROVIDER_ERROR" | "INVALID_RECIPIENT";
  messageId?: string;
  error?: string;
}

export interface EnterpriseConsultRecord {
  referenceId: string;
  name: string;
  email: string;
  organization: string;
  track: string;
  message: string;
  emailDeliveryStatus: TransactionalEmailResult["status"];
  createdAt: string;
}

const memConsultInquiries: EnterpriseConsultRecord[] = [];

export function isEmailProviderConfigured(): boolean {
  return Boolean((process.env.RESEND_API_KEY || "").trim());
}

export async function sendTransactionalEmail(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
  fetchImpl?: typeof fetch;
}): Promise<TransactionalEmailResult> {
  const recipient = (params.to || "").trim();
  if (!recipient || !recipient.includes("@")) {
    return { sent: false, status: "INVALID_RECIPIENT", error: "Valid recipient email address is required." };
  }
  const apiKey = (process.env.RESEND_API_KEY || "").trim();
  if (!apiKey) {
    return {
      sent: false,
      status: "EMAIL_PROVIDER_NOT_CONFIGURED",
      error: "Configure RESEND_API_KEY in Vercel environment variables to enable outbound transactional emails.",
    };
  }
  const from = (process.env.NOCTIS_FROM_EMAIL || "Noctis AI — Expedite Consults LLC <noreply@dstrike.app>").trim();
  const doFetch = params.fetchImpl || fetch;
  try {
    const res = await doFetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        authorization: `Bearer ${apiKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [recipient],
        subject: params.subject,
        html: params.html,
        text: params.text,
      }),
      signal: AbortSignal.timeout(6000),
    });
    const body = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
    if (!res.ok) {
      return {
        sent: false,
        status: "PROVIDER_ERROR",
        error: body.message || `Email provider returned HTTP ${res.status}`,
      };
    }
    return { sent: true, status: "SENT", messageId: body.id || randomUUID() };
  } catch (err) {
    return {
      sent: false,
      status: "PROVIDER_ERROR",
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export async function sendBillingReceiptEmail(params: {
  to: string;
  planName: string;
  tenantId: string;
  fetchImpl?: typeof fetch;
}): Promise<TransactionalEmailResult> {
  const safePlan = params.planName.replace(/[<>&]/g, "");
  return sendTransactionalEmail({
    to: params.to,
    subject: `Noctis AI Subscription Active — ${safePlan} (Expedite Consults LLC)`,
    html: `<p>Your Noctis AI subscription for <strong>${safePlan}</strong> is now active for workspace <code>${params.tenantId}</code>.</p><p>Manage API keys, usage quotas, and your Stripe Customer Portal anytime at <a href="https://www.dstrike.app/pricing">dstrike.app/pricing</a>.</p><p>— Expedite Consults LLC</p>`,
    text: `Your Noctis AI subscription for ${params.planName} is now active (${params.tenantId}). Manage billing and API keys at https://www.dstrike.app/pricing — Expedite Consults LLC`,
    fetchImpl: params.fetchImpl,
  });
}

export async function recordEnterpriseConsultInquiry(params: {
  name: string;
  email: string;
  organization: string;
  track: string;
  message: string;
  fetchImpl?: typeof fetch;
}): Promise<EnterpriseConsultRecord> {
  const notifyTo = (process.env.NOCTIS_CONSULT_NOTIFY_EMAIL || "hello@dstrike.app").trim();
  const delivery = await sendTransactionalEmail({
    to: notifyTo,
    subject: `[Noctis Enterprise Inquiry] ${params.organization || params.name} (${params.track})`,
    html: `<p><strong>Organization:</strong> ${params.organization}</p><p><strong>Contact:</strong> ${params.name} (${params.email})</p><p><strong>Track:</strong> ${params.track}</p><p>${params.message}</p>`,
    text: `Organization: ${params.organization}\nContact: ${params.name} (${params.email})\nTrack: ${params.track}\nMessage: ${params.message}`,
    fetchImpl: params.fetchImpl,
  });
  const record: EnterpriseConsultRecord = {
    referenceId: `CONSULT-${randomUUID().slice(0, 8).toUpperCase()}`,
    name: params.name.trim().slice(0, 120),
    email: params.email.trim().slice(0, 160),
    organization: params.organization.trim().slice(0, 160),
    track: params.track.trim().slice(0, 60),
    message: params.message.trim().slice(0, 2000),
    emailDeliveryStatus: delivery.status,
    createdAt: new Date().toISOString(),
  };
  memConsultInquiries.unshift(record);
  if (memConsultInquiries.length > 200) memConsultInquiries.pop();
  return record;
}

export function listRecentConsultInquiries(): EnterpriseConsultRecord[] {
  return [...memConsultInquiries];
}
