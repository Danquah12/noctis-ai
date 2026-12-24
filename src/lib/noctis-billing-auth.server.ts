/**
 * NOCTIS COMMERCIAL BILLING, SHA-256 API KEYS, SESSION TENANCY & QUOTA METERING
 * Operated by Expedite Consults LLC (https://www.dstrike.app)
 * - Stores ONLY SHA-256 hashes of minted `noctis_live_...` API keys.
 * - Rejects unverified string prefixes or forged tenant headers on authenticated routes.
 * - Supports real Stripe Checkout / Customer Portal REST APIs & HMAC-SHA256 webhook verification.
 */

import crypto, { randomUUID } from "node:crypto";
import pg from "pg";
import {
  readMemberCookieFromHeaders,
  readVisitorCookieFromHeaders,
  resolveOrIssueVisitorCookie,
} from "./auth/member-cookie.server.ts";
import { listRecentConsultInquiries, sendBillingReceiptEmail } from "./noctis-notifications.server.ts";

export type NoctisPlanTier = "free" | "ministry" | "studio" | "rmf_enterprise";

export interface NoctisPlanDefinition {
  tier: NoctisPlanTier;
  name: string;
  tagline: string;
  monthlyUsd: number;
  annualUsd: number;
  monthlyArtifactQuota: number;
  monthlyQueryQuota: number;
  maxApiKeys: number;
  features: string[];
}

export const EXPEDITE_CONSULTS_ENTITY = {
  legalName: "Expedite Consults LLC",
  productName: "Noctis AI",
  domain: "https://www.dstrike.app",
  supportEmail: "hello@dstrike.app",
  securityEmail: "security@dstrike.app",
} as const;

export const NOCTIS_PLAN_CATALOG: Record<NoctisPlanTier, NoctisPlanDefinition> = {
  free: {
    tier: "free",
    name: "Explorer Free",
    tagline: "Evaluate core chat, Bible lookup & sample exports",
    monthlyUsd: 0,
    annualUsd: 0,
    monthlyArtifactQuota: 10,
    monthlyQueryQuota: 100,
    maxApiKeys: 1,
    features: [
      "10 verified artifact exports / month",
      "100 domain & verifier queries / month",
      "Public-domain Bible KJV & Strong's verification",
      "Inline PDF Studio preview & SHA-256 hashes",
    ],
  },
  ministry: {
    tier: "ministry",
    name: "Ministry & Seminary Studio",
    tagline: "Built for pastors, chaplains, teachers & prison ministries",
    monthlyUsd: 29,
    annualUsd: 290,
    monthlyArtifactQuota: 150,
    monthlyQueryQuota: 2000,
    maxApiKeys: 2,
    features: [
      "150 sermon Word/PDF exports / month (zero leaked telemetry)",
      "6-file Complete Ministry & Teaching ZIP bundles",
      "Exact 66-book KJV verification & explicit UNVERIFIED guard",
      "5-tradition theological comparisons & Strong's lexicon",
    ],
  },
  studio: {
    tier: "studio",
    name: "Verified Artifact Studio",
    tagline: "For consultants, analysts & legal/finance operations",
    monthlyUsd: 59,
    annualUsd: 590,
    monthlyArtifactQuota: 600,
    monthlyQueryQuota: 8000,
    maxApiKeys: 5,
    features: [
      "600 synchronized Word + PDF pairs, PPTX & Excel / month",
      "Fillable AcroForm PDFs & 6-sheet live-formula Excel workbooks",
      "Custom Brand Kits, Version History Diff & 1-click Restore",
      "5 SHA-256 REST API keys for automated document pipelines",
    ],
  },
  rmf_enterprise: {
    tier: "rmf_enterprise",
    name: "RMF & SWE Enterprise Desk",
    tagline: "High-assurance Cyber, NIST RMF & full-stack PR verification",
    monthlyUsd: 499,
    annualUsd: 4990,
    monthlyArtifactQuota: 10000,
    monthlyQueryQuota: 100000,
    maxApiKeys: 25,
    features: [
      "Full /api/cyber/v1/* (CVSS v3.1, ZTMM, KEV POA&M, SP 800-53A)",
      "Full /api/swe/v1/* (SAST CWE checks, SQL migration locks, OSV)",
      "20-slide RMF briefings, 100-finding POA&M Excel & 12-col PDFs",
      "25 tenant-isolated SHA-256 API keys & priority onboarding",
    ],
  },
};

export interface BillingTenantRecord {
  tenantId: string;
  email: string | null;
  planTier: NoctisPlanTier;
  subscriptionStatus: "active" | "trialing" | "past_due" | "canceled";
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BillingApiKeyRecord {
  keyId: string;
  tenantId: string;
  label: string;
  keyPrefix: string;
  sha256Hash: string;
  status: "ACTIVE" | "REVOKED";
  createdAt: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
}

export interface BillingUsageSnapshot {
  tenantId: string;
  periodYm: string;
  queriesUsed: number;
  artifactsUsed: number;
  plan: NoctisPlanDefinition;
}

const memTenants = new Map<string, BillingTenantRecord>();
const memApiKeys = new Map<string, BillingApiKeyRecord>(); // keyId -> record
const memHashToKeyId = new Map<string, string>(); // sha256Hash -> keyId
const memUsage = new Map<string, { queriesUsed: number; artifactsUsed: number }>();
const memWebhookEvents = new Set<string>();

let billingPool: pg.Pool | null = null;
let billingTablesReady = false;

function currentYm(): string {
  const d = new Date();
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function hashApiKeySecret(rawToken: string): string {
  return crypto.createHash("sha256").update((rawToken || "").trim(), "utf8").digest("hex");
}

function getBillingPool(): pg.Pool | null {
  if (billingPool) return billingPool;
  const raw = (process.env.SB_POSTGRES_URL || process.env.DATABASE_URL || "").trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    parsed.searchParams.delete("sslmode");
    billingPool = new pg.Pool({
      connectionString: parsed.toString(),
      max: 2,
      idleTimeoutMillis: 4000,
      connectionTimeoutMillis: 2500,
      query_timeout: 3500,
      allowExitOnIdle: true,
      ssl: { rejectUnauthorized: false },
    });
    return billingPool;
  } catch {
    return null;
  }
}

async function ensureBillingTables(): Promise<boolean> {
  if (billingTablesReady) return true;
  const pool = getBillingPool();
  if (!pool) return false;
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS billing_tenants (
        tenant_id TEXT PRIMARY KEY,
        email TEXT,
        plan_tier TEXT NOT NULL DEFAULT 'free',
        subscription_status TEXT NOT NULL DEFAULT 'active',
        stripe_customer_id TEXT,
        stripe_subscription_id TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS billing_api_keys (
        key_id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        label TEXT NOT NULL,
        key_prefix TEXT NOT NULL,
        sha256_hash TEXT NOT NULL UNIQUE,
        status TEXT NOT NULL DEFAULT 'ACTIVE',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        last_used_at TIMESTAMPTZ,
        revoked_at TIMESTAMPTZ
      );
      CREATE TABLE IF NOT EXISTS billing_usage_monthly (
        usage_key TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        period_ym TEXT NOT NULL,
        queries_used INTEGER NOT NULL DEFAULT 0,
        artifacts_used INTEGER NOT NULL DEFAULT 0,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS billing_webhook_events (
        event_id TEXT PRIMARY KEY,
        event_type TEXT NOT NULL,
        processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
    billingTablesReady = true;
    return true;
  } catch {
    return false;
  }
}

export async function getOrCreateBillingTenant(tenantId: string, email?: string | null): Promise<BillingTenantRecord> {
  const cleanId = (tenantId || "default").trim() || "default";
  let found = memTenants.get(cleanId);
  if (!found && (await ensureBillingTables())) {
    try {
      const res = await getBillingPool()?.query(`SELECT * FROM billing_tenants WHERE tenant_id = $1 LIMIT 1`, [cleanId]);
      const r = res?.rows?.[0];
      if (r) {
        found = {
          tenantId: r.tenant_id,
          email: r.email || null,
          planTier: (NOCTIS_PLAN_CATALOG[r.plan_tier as NoctisPlanTier] ? r.plan_tier : "free") as NoctisPlanTier,
          subscriptionStatus: r.subscription_status || "active",
          stripeCustomerId: r.stripe_customer_id || null,
          stripeSubscriptionId: r.stripe_subscription_id || null,
          createdAt: new Date(r.created_at).toISOString(),
          updatedAt: new Date(r.updated_at).toISOString(),
        };
        memTenants.set(cleanId, found);
      }
    } catch {
      /* fallback below */
    }
  }
  if (!found) {
    const now = new Date().toISOString();
    found = {
      tenantId: cleanId,
      email: email || null,
      planTier: "free",
      subscriptionStatus: "active",
      stripeCustomerId: null,
      stripeSubscriptionId: null,
      createdAt: now,
      updatedAt: now,
    };
    memTenants.set(cleanId, found);
    if (await ensureBillingTables()) {
      try {
        await getBillingPool()?.query(
          `INSERT INTO billing_tenants (tenant_id, email, plan_tier, subscription_status, created_at, updated_at) VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (tenant_id) DO NOTHING`,
          [found.tenantId, found.email, found.planTier, found.subscriptionStatus, found.createdAt, found.updatedAt],
        );
      } catch {
        /* ignore */
      }
    }
  }
  return found;
}

export async function setTenantPlanTier(params: {
  tenantId: string;
  planTier: NoctisPlanTier;
  subscriptionStatus?: BillingTenantRecord["subscriptionStatus"];
  stripeCustomerId?: string | null;
  stripeSubscriptionId?: string | null;
  email?: string | null;
}): Promise<BillingTenantRecord> {
  const existing = await getOrCreateBillingTenant(params.tenantId, params.email);
  const updated: BillingTenantRecord = {
    ...existing,
    email: params.email ?? existing.email,
    planTier: params.planTier,
    subscriptionStatus: params.subscriptionStatus ?? existing.subscriptionStatus,
    stripeCustomerId: params.stripeCustomerId ?? existing.stripeCustomerId,
    stripeSubscriptionId: params.stripeSubscriptionId ?? existing.stripeSubscriptionId,
    updatedAt: new Date().toISOString(),
  };
  memTenants.set(updated.tenantId, updated);
  if (await ensureBillingTables()) {
    try {
      await getBillingPool()?.query(
        `UPDATE billing_tenants SET email=$2, plan_tier=$3, subscription_status=$4, stripe_customer_id=$5, stripe_subscription_id=$6, updated_at=$7 WHERE tenant_id=$1`,
        [
          updated.tenantId,
          updated.email,
          updated.planTier,
          updated.subscriptionStatus,
          updated.stripeCustomerId,
          updated.stripeSubscriptionId,
          updated.updatedAt,
        ],
      );
    } catch {
      /* ignore */
    }
  }
  return updated;
}

export async function listTenantApiKeys(tenantId: string): Promise<BillingApiKeyRecord[]> {
  const cleanId = tenantId.trim() || "default";
  if (await ensureBillingTables()) {
    try {
      const res = await getBillingPool()?.query(
        `SELECT * FROM billing_api_keys WHERE tenant_id = $1 ORDER BY created_at DESC`,
        [cleanId],
      );
      if (res?.rows) {
        for (const r of res.rows) {
          const rec: BillingApiKeyRecord = {
            keyId: r.key_id,
            tenantId: r.tenant_id,
            label: r.label,
            keyPrefix: r.key_prefix,
            sha256Hash: r.sha256_hash,
            status: r.status,
            createdAt: new Date(r.created_at).toISOString(),
            lastUsedAt: r.last_used_at ? new Date(r.last_used_at).toISOString() : null,
            revokedAt: r.revoked_at ? new Date(r.revoked_at).toISOString() : null,
          };
          memApiKeys.set(rec.keyId, rec);
          memHashToKeyId.set(rec.sha256Hash, rec.keyId);
        }
      }
    } catch {
      /* memory fallback */
    }
  }
  return Array.from(memApiKeys.values())
    .filter((k) => k.tenantId === cleanId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function issueTenantApiKey(params: {
  tenantId: string;
  label: string;
}): Promise<{ ok: true; record: BillingApiKeyRecord; plaintextToken: string } | { ok: false; status: number; error: string }> {
  const tenant = await getOrCreateBillingTenant(params.tenantId);
  const plan = NOCTIS_PLAN_CATALOG[tenant.planTier];
  const activeCount = (await listTenantApiKeys(tenant.tenantId)).filter((k) => k.status === "ACTIVE").length;
  if (activeCount >= plan.maxApiKeys) {
    return {
      ok: false,
      status: 402,
      error: `NOCTIS_KEY_LIMIT_EXCEEDED: Plan "${plan.name}" allows at most ${plan.maxApiKeys} active API key(s). Upgrade at /pricing.`,
    };
  }
  const prefixHex = crypto.randomBytes(4).toString("hex");
  const secretHex = crypto.randomBytes(20).toString("hex");
  const plaintextToken = `noctis_live_${prefixHex}_${secretHex}`;
  const sha256Hash = hashApiKeySecret(plaintextToken);
  const keyPrefix = `noctis_live_${prefixHex}_…`;
  const now = new Date().toISOString();
  const record: BillingApiKeyRecord = {
    keyId: `KEY-${randomUUID().slice(0, 10).toUpperCase()}`,
    tenantId: tenant.tenantId,
    label: (params.label || "Production API Key").trim().slice(0, 80),
    keyPrefix,
    sha256Hash,
    status: "ACTIVE",
    createdAt: now,
    lastUsedAt: null,
    revokedAt: null,
  };
  memApiKeys.set(record.keyId, record);
  memHashToKeyId.set(sha256Hash, record.keyId);
  if (await ensureBillingTables()) {
    try {
      await getBillingPool()?.query(
        `INSERT INTO billing_api_keys (key_id, tenant_id, label, key_prefix, sha256_hash, status, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [record.keyId, record.tenantId, record.label, record.keyPrefix, record.sha256Hash, record.status, record.createdAt],
      );
    } catch {
      /* memory preserved */
    }
  }
  return { ok: true, record, plaintextToken };
}

export async function verifyApiKeyToken(rawToken: string): Promise<{
  valid: boolean;
  tenantId?: string;
  planTier?: NoctisPlanTier;
  keyId?: string;
}> {
  const token = (rawToken || "").trim();
  if (!token || !token.startsWith("noctis_live_") || token.length < 28) {
    return { valid: false };
  }
  const hash = hashApiKeySecret(token);
  let keyId = memHashToKeyId.get(hash);
  let rec = keyId ? memApiKeys.get(keyId) : undefined;
  if (!rec && (await ensureBillingTables())) {
    try {
      const res = await getBillingPool()?.query(`SELECT * FROM billing_api_keys WHERE sha256_hash = $1 LIMIT 1`, [hash]);
      const r = res?.rows?.[0];
      if (r) {
        rec = {
          keyId: r.key_id,
          tenantId: r.tenant_id,
          label: r.label,
          keyPrefix: r.key_prefix,
          sha256Hash: r.sha256_hash,
          status: r.status,
          createdAt: new Date(r.created_at).toISOString(),
          lastUsedAt: r.last_used_at ? new Date(r.last_used_at).toISOString() : null,
          revokedAt: r.revoked_at ? new Date(r.revoked_at).toISOString() : null,
        };
        memApiKeys.set(rec.keyId, rec);
        memHashToKeyId.set(rec.sha256Hash, rec.keyId);
      }
    } catch {
      /* ignore */
    }
  }
  if (!rec || rec.status !== "ACTIVE") {
    return { valid: false };
  }
  // Timing-safe hash confirmation
  const a = Buffer.from(rec.sha256Hash, "utf8");
  const b = Buffer.from(hash, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { valid: false };
  }
  const now = new Date().toISOString();
  rec = { ...rec, lastUsedAt: now };
  memApiKeys.set(rec.keyId, rec);
  const tenant = await getOrCreateBillingTenant(rec.tenantId);
  if (tenant.subscriptionStatus === "canceled") {
    return { valid: true, tenantId: rec.tenantId, planTier: "free", keyId: rec.keyId };
  }
  return { valid: true, tenantId: rec.tenantId, planTier: tenant.planTier, keyId: rec.keyId };
}

export async function revokeTenantApiKey(keyId: string, tenantId: string): Promise<{ status: 200 | 403 | 404; revoked?: boolean; error?: string }> {
  const keys = await listTenantApiKeys(tenantId);
  let target = memApiKeys.get(keyId) || keys.find((k) => k.keyId === keyId);
  if (!target && (await ensureBillingTables())) {
    try {
      const res = await getBillingPool()?.query(`SELECT * FROM billing_api_keys WHERE key_id = $1 LIMIT 1`, [keyId]);
      const r = res?.rows?.[0];
      if (r) {
        target = {
          keyId: r.key_id,
          tenantId: r.tenant_id,
          label: r.label,
          keyPrefix: r.key_prefix,
          sha256Hash: r.sha256_hash,
          status: r.status,
          createdAt: new Date(r.created_at).toISOString(),
          lastUsedAt: null,
          revokedAt: null,
        };
      }
    } catch {
      /* ignore */
    }
  }
  if (!target) return { status: 404, error: "API key not found." };
  if (target.tenantId !== (tenantId.trim() || "default")) {
    return { status: 403, error: "403 Forbidden: Cannot revoke an API key belonging to another tenant." };
  }
  const updated: BillingApiKeyRecord = { ...target, status: "REVOKED", revokedAt: new Date().toISOString() };
  memApiKeys.set(keyId, updated);
  if (await ensureBillingTables()) {
    try {
      await getBillingPool()?.query(`UPDATE billing_api_keys SET status='REVOKED', revoked_at=$2 WHERE key_id=$1`, [keyId, updated.revokedAt]);
    } catch {
      /* ignore */
    }
  }
  return { status: 200, revoked: true };
}

export async function getTenantUsageSnapshot(tenantId: string): Promise<BillingUsageSnapshot> {
  const tenant = await getOrCreateBillingTenant(tenantId);
  const ym = currentYm();
  const usageKey = `${tenant.tenantId}|${ym}`;
  let entry = memUsage.get(usageKey);
  if (!entry && (await ensureBillingTables())) {
    try {
      const res = await getBillingPool()?.query(`SELECT queries_used, artifacts_used FROM billing_usage_monthly WHERE usage_key=$1 LIMIT 1`, [usageKey]);
      const r = res?.rows?.[0];
      if (r) {
        entry = { queriesUsed: Number(r.queries_used || 0), artifactsUsed: Number(r.artifacts_used || 0) };
        memUsage.set(usageKey, entry);
      }
    } catch {
      /* ignore */
    }
  }
  return {
    tenantId: tenant.tenantId,
    periodYm: ym,
    queriesUsed: entry?.queriesUsed ?? 0,
    artifactsUsed: entry?.artifactsUsed ?? 0,
    plan: NOCTIS_PLAN_CATALOG[tenant.planTier],
  };
}

export async function checkAndConsumeTenantQuota(
  tenantId: string,
  kind: "query" | "artifact",
): Promise<{ allowed: true; usage: BillingUsageSnapshot } | { allowed: false; status: 402; error: string; usage: BillingUsageSnapshot }> {
  const snap = await getTenantUsageSnapshot(tenantId);
  if (kind === "query" && snap.queriesUsed >= snap.plan.monthlyQueryQuota) {
    return {
      allowed: false,
      status: 402,
      error: `NOCTIS_QUOTA_EXCEEDED: Monthly query limit (${snap.plan.monthlyQueryQuota}) reached on ${snap.plan.name}. Upgrade at /pricing.`,
      usage: snap,
    };
  }
  if (kind === "artifact" && snap.artifactsUsed >= snap.plan.monthlyArtifactQuota) {
    return {
      allowed: false,
      status: 402,
      error: `NOCTIS_QUOTA_EXCEEDED: Monthly artifact limit (${snap.plan.monthlyArtifactQuota}) reached on ${snap.plan.name}. Upgrade at /pricing.`,
      usage: snap,
    };
  }
  const usageKey = `${snap.tenantId}|${snap.periodYm}`;
  const next = {
    queriesUsed: snap.queriesUsed + (kind === "query" ? 1 : 0),
    artifactsUsed: snap.artifactsUsed + (kind === "artifact" ? 1 : 0),
  };
  memUsage.set(usageKey, next);
  if (await ensureBillingTables()) {
    try {
      await getBillingPool()?.query(
        `INSERT INTO billing_usage_monthly (usage_key, tenant_id, period_ym, queries_used, artifacts_used, updated_at)
         VALUES ($1,$2,$3,$4,$5,NOW())
         ON CONFLICT (usage_key) DO UPDATE SET queries_used = billing_usage_monthly.queries_used + $6, artifacts_used = billing_usage_monthly.artifacts_used + $7, updated_at = NOW()`,
        [usageKey, snap.tenantId, snap.periodYm, next.queriesUsed, next.artifactsUsed, kind === "query" ? 1 : 0, kind === "artifact" ? 1 : 0],
      );
    } catch {
      /* ignore */
    }
  }
  return { allowed: true, usage: { ...snap, ...next } };
}

function timingSafeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

const memRateBuckets = new Map<string, number[]>();

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSec: number;
  resetAtSec: number;
}

/** Sliding-window request rate limiter across API & chat endpoints. */
export function checkRateLimit(key: string, maxRequests = 60, windowMs = 60_000): RateLimitResult {
  const now = Date.now();
  const cutoff = now - windowMs;
  const cleanKey = (key || "global").trim().slice(0, 140);
  const existing = (memRateBuckets.get(cleanKey) || []).filter((ts) => ts > cutoff);
  if (memRateBuckets.size > 10_000 && !memRateBuckets.has(cleanKey)) {
    const oldestKey = memRateBuckets.keys().next().value;
    if (oldestKey) memRateBuckets.delete(oldestKey);
  }
  if (existing.length >= maxRequests) {
    const oldestInWindow = existing[0] ?? now;
    const retryMs = Math.max(1000, windowMs - (now - oldestInWindow));
    const retryAfterSec = Math.ceil(retryMs / 1000);
    memRateBuckets.set(cleanKey, existing);
    return {
      allowed: false,
      limit: maxRequests,
      remaining: 0,
      retryAfterSec,
      resetAtSec: Math.ceil((now + retryMs) / 1000),
    };
  }
  existing.push(now);
  memRateBuckets.set(cleanKey, existing);
  return {
    allowed: true,
    limit: maxRequests,
    remaining: Math.max(0, maxRequests - existing.length),
    retryAfterSec: 0,
    resetAtSec: Math.ceil((now + windowMs) / 1000),
  };
}

export function clearRateLimitBucketsForTest(): void {
  memRateBuckets.clear();
}

export function resolveClientIpHash(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || "127.0.0.1";
  const clientIp = forwarded.split(",")[0]?.trim() || "127.0.0.1";
  return crypto.createHash("sha256").update(clientIp, "utf8").digest("hex").slice(0, 12);
}

const ALLOWED_STATIC_ORIGINS = new Set([
  "https://www.dstrike.app",
  "https://dstrike.app",
  "https://noctis.social",
  "https://www.noctis.social",
  "http://localhost:8080",
  "http://127.0.0.1:8080",
  "http://localhost:3000",
  "http://127.0.0.1:3000",
]);

function isAllowlistedOrigin(origin: string, requestHost?: string | null): boolean {
  if (!origin) return false;
  if (ALLOWED_STATIC_ORIGINS.has(origin)) return true;
  try {
    const parsed = new URL(origin);
    if (requestHost && parsed.host === requestHost) return true;
    if (parsed.protocol === "https:" && (parsed.hostname.endsWith(".vercel.app") || parsed.hostname.endsWith(".grok-sandbox.com"))) {
      return true;
    }
    if (parsed.protocol === "http:" && (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

/**
 * Origin-allowlisted CORS headers (replaces blind `*` on tenant/credentialed routes).
 * Public read-only endpoints can pass `allowPublicReadAny = true`.
 */
export function getCorsHeadersForRequest(
  request?: Request,
  methods = "GET, POST, PUT, PATCH, DELETE, OPTIONS",
  allowPublicReadAny = false,
): Record<string, string> {
  const origin = request?.headers.get("origin")?.trim() || "";
  const host = request?.headers.get("host")?.trim() || "";
  let allowedOrigin = "https://www.dstrike.app";
  let credentialed = false;
  if (origin && isAllowlistedOrigin(origin, host)) {
    allowedOrigin = origin;
    credentialed = true;
  } else if (allowPublicReadAny && !origin) {
    allowedOrigin = "*";
  } else if (allowPublicReadAny && !credentialed) {
    allowedOrigin = "*";
  }
  const base: Record<string, string> = {
    "cache-control": "no-store",
    vary: "Origin",
    "access-control-allow-origin": allowedOrigin,
    "access-control-allow-methods": methods,
    "access-control-allow-headers": "content-type, authorization, x-noctis-key, x-tenant-id, stripe-signature, x-hub-signature-256",
  };
  if (credentialed && allowedOrigin !== "*") {
    base["access-control-allow-credentials"] = "true";
  }
  return base;
}

async function resolveBetterAuthUserFromHeaders(
  headers: Headers,
): Promise<{ id: string; email: string | null } | null> {
  const cookie = headers.get("cookie") || "";
  const authHeader = headers.get("authorization") || "";
  const maybeHasBetterAuth =
    cookie.includes("better-auth") ||
    (authHeader.toLowerCase().startsWith("bearer ") && !authHeader.includes("noctis_live_"));
  if (!maybeHasBetterAuth) return null;
  try {
    const mod = await import("./auth/server");
    const session = await mod.auth.api.getSession({ headers });
    if (session?.user?.id) {
      return {
        id: String(session.user.id),
        email: typeof session.user.email === "string" ? session.user.email : null,
      };
    }
  } catch {
    /* Running under standalone Node test loader without Vite alias or auth disabled */
  }
  return null;
}

/**
 * Cryptographic & Same-Origin Identity Resolver:
 * Never trusts unsigned `noctis_live_` prefixes or cross-origin raw `x-tenant-id` headers!
 */
export async function resolveBillingIdentity(request: Request): Promise<{
  authenticated: boolean;
  authMethod: "api_key" | "admin_env_key" | "member_cookie" | "better_auth_session" | "same_origin_session" | "anonymous";
  tenantId: string;
  planTier: NoctisPlanTier;
  email: string | null;
}> {
  const authHeader = request.headers.get("authorization") || "";
  const bearer = authHeader.replace(/^Bearer\s+/i, "").trim();
  const explicitKeyHeader = request.headers.get("x-noctis-key")?.trim() || "";
  const supplied = explicitKeyHeader || bearer;
  const requiredKey = process.env.NOCTIS_API_KEY?.trim();

  if (supplied) {
    if (requiredKey && timingSafeStringEqual(supplied, requiredKey)) {
      const requestedTenant = request.headers.get("x-tenant-id")?.trim() || "enterprise-admin";
      const t = await getOrCreateBillingTenant(requestedTenant);
      return { authenticated: true, authMethod: "admin_env_key", tenantId: t.tenantId, planTier: t.planTier, email: t.email };
    }
    const dbKey = await verifyApiKeyToken(supplied);
    if (dbKey.valid && dbKey.tenantId) {
      const t = await getOrCreateBillingTenant(dbKey.tenantId);
      return { authenticated: true, authMethod: "api_key", tenantId: dbKey.tenantId, planTier: dbKey.planTier || t.planTier, email: t.email };
    }
    if (!explicitKeyHeader && bearer && !bearer.startsWith("noctis_live_")) {
      const baUser = await resolveBetterAuthUserFromHeaders(request.headers);
      if (baUser?.id) {
        const t = await getOrCreateBillingTenant(`user:${baUser.id}`, baUser.email);
        return { authenticated: true, authMethod: "better_auth_session", tenantId: t.tenantId, planTier: t.planTier, email: baUser.email || t.email };
      }
    }
    // Explicitly invalid token supplied — fail closed!
    return { authenticated: false, authMethod: "anonymous", tenantId: "unauthenticated", planTier: "free", email: null };
  }

  try {
    const member = readMemberCookieFromHeaders(request.headers);
    if (member?.id) {
      const t = await getOrCreateBillingTenant(`user:${member.id}`, member.email);
      return { authenticated: true, authMethod: "member_cookie", tenantId: t.tenantId, planTier: t.planTier, email: member.email };
    }
  } catch {
    /* ignore */
  }

  const baUser = await resolveBetterAuthUserFromHeaders(request.headers);
  const isLegacySharedGuest = (baUser?.email || "").trim().toLowerCase() === "guest@dstrike.app";
  if (baUser?.id && !isLegacySharedGuest) {
    const t = await getOrCreateBillingTenant(`user:${baUser.id}`, baUser.email);
    return { authenticated: true, authMethod: "better_auth_session", tenantId: t.tenantId, planTier: t.planTier, email: baUser.email || t.email };
  }

  const verifiedVisitorId = readVisitorCookieFromHeaders(request.headers);
  const site = request.headers.get("sec-fetch-site");
  const origin = request.headers.get("origin");
  const urlHost = (() => {
    try {
      return new URL(request.url).host.toLowerCase();
    } catch {
      return "";
    }
  })();
  const headerHost = (request.headers.get("x-forwarded-host") || request.headers.get("host") || "")
    .split(",")[0]
    .trim()
    .toLowerCase();
  const effectiveHost = headerHost || urlHost;
  let sameOrigin = site === "same-origin" || Boolean(verifiedVisitorId);
  if (!sameOrigin && origin && effectiveHost) {
    try {
      sameOrigin = new URL(origin).host.toLowerCase() === effectiveHost;
    } catch {
      sameOrigin = false;
    }
  }
  if (sameOrigin) {
    const isSecureReq = !/^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?\//i.test(request.url);
    const visitor = resolveOrIssueVisitorCookie(request.headers, isSecureReq);
    const t = await getOrCreateBillingTenant(`vid:${visitor.visitorId}`);
    return {
      authenticated: true,
      authMethod: "same_origin_session",
      tenantId: t.tenantId,
      planTier: t.planTier,
      email: t.email,
      visitorSetCookie: visitor.setCookieHeader,
    } as {
      authenticated: boolean;
      authMethod: "api_key" | "admin_env_key" | "member_cookie" | "better_auth_session" | "same_origin_session" | "anonymous";
      tenantId: string;
      planTier: NoctisPlanTier;
      email: string | null;
      visitorSetCookie?: string | null;
    };
  }

  return { authenticated: false, authMethod: "anonymous", tenantId: "anonymous", planTier: "free", email: null };
}

export type DomainApiAuthSuccess = {
  ok: true;
  identity: Awaited<ReturnType<typeof resolveBillingIdentity>> & { visitorSetCookie?: string | null };
  effectiveTenantId: string;
  setCookieHeader?: string | null;
  rateLimit: RateLimitResult;
  corsHeaders: Record<string, string>;
};

export type DomainApiAuthFailure = {
  ok: false;
  status: 401 | 402 | 429;
  error: string;
  corsHeaders: Record<string, string>;
  rateLimitHeaders: Record<string, string>;
};

/**
 * Shared security, session-tenancy, sliding-window rate limit, and monthly quota guard
 * across ALL Noctis domain APIs (/api/artifacts, /api/cyber, /api/swe, /api/bible, etc.).
 * - Rejects invalid API keys with 401 even on public evaluation endpoints.
 * - Ignores spoofed `x-tenant-id` headers when authenticated by user session/API key OR in deployed production.
 * - Preserves `x-tenant-id` mock support in local test runs when no auth headers are sent.
 */
export async function authorizeDomainApiRequest(
  request: Request,
  opts?: {
    quotaKind?: "query" | "artifact";
    requirePrivateTenantAuth?: boolean;
    allowPublicReadCors?: boolean;
    rateLimitMax?: number;
    strictProduction?: boolean;
    scope?: string;
  },
): Promise<DomainApiAuthSuccess | DomainApiAuthFailure> {
  const corsHeaders = getCorsHeadersForRequest(request, "GET, POST, PUT, PATCH, DELETE, OPTIONS", Boolean(opts?.allowPublicReadCors));
  const identity = (await resolveBillingIdentity(request)) as DomainApiAuthSuccess["identity"];

  const authHeader = (request.headers.get("authorization") || "").trim();
  const keyHeader = (request.headers.get("x-noctis-key") || "").trim();
  if ((authHeader || keyHeader) && !identity.authenticated) {
    return {
      ok: false,
      status: 401,
      error: "UNAUTHORIZED: Invalid or revoked Noctis API key / bearer token.",
      corsHeaders,
      rateLimitHeaders: {},
    };
  }

  const ipHash = resolveClientIpHash(request);
  const defaultLimit = identity.authMethod === "api_key" || identity.authMethod === "admin_env_key" || identity.planTier !== "free" ? 240 : 60;
  const maxReq = opts?.rateLimitMax ?? defaultLimit;
  const rlScope = opts?.scope || "domain-api";
  const rlKey = `${rlScope}:${identity.authenticated ? identity.tenantId : `ip:${ipHash}`}`;
  const rl = checkRateLimit(rlKey, maxReq, 60_000);
  const rateLimitHeaders: Record<string, string> = {
    "x-ratelimit-limit": String(rl.limit),
    "x-ratelimit-remaining": String(rl.remaining),
    "x-ratelimit-reset": String(rl.resetAtSec),
  };
  if (!rl.allowed) {
    rateLimitHeaders["retry-after"] = String(rl.retryAfterSec);
    return {
      ok: false,
      status: 429,
      error: `RATE_LIMIT_EXCEEDED: Limit of ${rl.limit} requests/min exceeded. Retry after ${rl.retryAfterSec}s.`,
      corsHeaders,
      rateLimitHeaders,
    };
  }

  const strictMode =
    opts?.strictProduction ??
    (process.env.VERCEL === "1" || process.env.NODE_ENV === "production" || process.env.NOCTIS_STRICT_AUTH === "1");

  let effectiveTenantId: string;
  if (identity.authMethod === "api_key" || identity.authMethod === "member_cookie" || identity.authMethod === "better_auth_session") {
    effectiveTenantId = identity.tenantId;
  } else if (identity.authMethod === "admin_env_key") {
    effectiveTenantId = request.headers.get("x-tenant-id")?.trim() || identity.tenantId;
  } else if (strictMode) {
    if (opts?.requirePrivateTenantAuth && identity.authMethod === "anonymous") {
      return {
        ok: false,
        status: 401,
        error: "UNAUTHORIZED: Sign in or present a verified x-noctis-key API token to access tenant-isolated storage.",
        corsHeaders,
        rateLimitHeaders,
      };
    }
    effectiveTenantId = identity.authMethod === "same_origin_session" ? identity.tenantId : `public-ip:${ipHash}`;
  } else {
    // Non-production unit tests without explicit auth headers preserve `x-tenant-id` header routing
    effectiveTenantId =
      request.headers.get("x-tenant-id")?.trim() ||
      (identity.authMethod === "same_origin_session" ? identity.tenantId : "default");
  }

  if (opts?.quotaKind) {
    const quota = await checkAndConsumeTenantQuota(effectiveTenantId, opts.quotaKind);
    if (!quota.allowed) {
      return {
        ok: false,
        status: 402,
        error: quota.error,
        corsHeaders,
        rateLimitHeaders,
      };
    }
  }

  return {
    ok: true,
    identity,
    effectiveTenantId,
    setCookieHeader: identity.visitorSetCookie || null,
    rateLimit: rl,
    corsHeaders: { ...corsHeaders, ...rateLimitHeaders },
  };
}

/**
 * Resolves a verified per-user / per-visitor tenant and memory scope for chat & memory endpoints.
 * Prevents strangers from sharing a global `"default"` memory or artifact namespace in production.
 */
export async function resolveRequestSessionScope(
  request: Request,
  requestedSubScope?: string,
): Promise<{
  tenantId: string;
  memoryScope: string;
  setCookieHeader: string | null;
}> {
  const strictProd = process.env.VERCEL === "1" || process.env.NODE_ENV === "production" || process.env.NOCTIS_STRICT_AUTH === "1";
  const identity = (await resolveBillingIdentity(request)) as DomainApiAuthSuccess["identity"];
  const rawRequested = typeof requestedSubScope === "string" ? requestedSubScope.trim() : "";
  const cleanSub = /^[a-zA-Z0-9._-]{1,48}$/.test(rawRequested) && rawRequested.toLowerCase() !== "default" ? rawRequested : "";

  if (
    identity.authMethod === "api_key" ||
    identity.authMethod === "admin_env_key" ||
    identity.authMethod === "member_cookie" ||
    identity.authMethod === "better_auth_session" ||
    identity.authMethod === "same_origin_session"
  ) {
    const owner = identity.tenantId;
    const scope = cleanSub && !cleanSub.startsWith(owner) ? `${owner}:${cleanSub}` : cleanSub || owner;
    return {
      tenantId: owner,
      memoryScope: scope.slice(0, 80),
      setCookieHeader: identity.visitorSetCookie || null,
    };
  }

  if (strictProd) {
    const isSecureReq = !/^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?\//i.test(request.url);
    const visitor = resolveOrIssueVisitorCookie(request.headers, isSecureReq);
    const owner = `vid:${visitor.visitorId}`;
    return {
      tenantId: owner,
      memoryScope: cleanSub ? `${owner}:${cleanSub}`.slice(0, 80) : owner,
      setCookieHeader: visitor.setCookieHeader,
    };
  }

  return {
    tenantId: "default",
    memoryScope: cleanSub || "default",
    setCookieHeader: null,
  };
}

export function isStripeConfigured(): boolean {
  return Boolean((process.env.STRIPE_SECRET_KEY || "").trim());
}

export async function createStripeCheckoutSession(params: {
  tenantId: string;
  planTier: Exclude<NoctisPlanTier, "free">;
  billingInterval: "month" | "year";
  originUrl: string;
  email?: string | null;
}): Promise<{ ok: true; checkoutUrl: string; sessionId: string } | { ok: false; status: number; error: string }> {
  const secretKey = (process.env.STRIPE_SECRET_KEY || "").trim();
  if (!secretKey) {
    return {
      ok: false,
      status: 503,
      error: "STRIPE_SECRET_KEY_NOT_CONFIGURED: Configure STRIPE_SECRET_KEY in Vercel env vars for Expedite Consults LLC to enable live card checkout.",
    };
  }
  const plan = NOCTIS_PLAN_CATALOG[params.planTier];
  const amountCents = (params.billingInterval === "year" ? plan.annualUsd : plan.monthlyUsd) * 100;
  const form = new URLSearchParams();
  form.set("mode", "subscription");
  form.set("success_url", `${params.originUrl}/pricing?checkout=success&tier=${params.planTier}`);
  form.set("cancel_url", `${params.originUrl}/pricing?checkout=canceled`);
  form.set("client_reference_id", params.tenantId);
  if (params.email) form.set("customer_email", params.email);
  form.set("metadata[tenantId]", params.tenantId);
  form.set("metadata[planTier]", params.planTier);
  form.set("metadata[operator]", EXPEDITE_CONSULTS_ENTITY.legalName);

  const envPriceId =
    params.planTier === "ministry"
      ? process.env.STRIPE_PRICE_MINISTRY
      : params.planTier === "studio"
        ? process.env.STRIPE_PRICE_STUDIO
        : process.env.STRIPE_PRICE_RMF_ENTERPRISE;

  if (envPriceId?.trim() && params.billingInterval === "month") {
    form.set("line_items[0][price]", envPriceId.trim());
    form.set("line_items[0][quantity]", "1");
  } else {
    form.set("line_items[0][quantity]", "1");
    form.set("line_items[0][price_data][currency]", "usd");
    form.set("line_items[0][price_data][unit_amount]", String(amountCents));
    form.set("line_items[0][price_data][recurring][interval]", params.billingInterval);
    form.set("line_items[0][price_data][product_data][name]", `Noctis AI — ${plan.name} (Expedite Consults LLC)`);
    form.set("line_items[0][price_data][product_data][description]", plan.tagline);
  }

  try {
    const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        authorization: `Bearer ${secretKey}`,
        "content-type": "application/x-www-form-urlencoded",
      },
      body: form.toString(),
      signal: AbortSignal.timeout(8000),
    });
    const json = (await res.json()) as { id?: string; url?: string; error?: { message?: string } };
    if (!res.ok || !json.url || !json.id) {
      return { ok: false, status: res.status >= 400 ? res.status : 502, error: json.error?.message || "Stripe checkout session failed" };
    }
    return { ok: true, checkoutUrl: json.url, sessionId: json.id };
  } catch (err) {
    return { ok: false, status: 502, error: `Stripe request failed: ${err instanceof Error ? err.message : String(err)}` };
  }
}

export async function createStripePortalSession(params: {
  tenantId: string;
  returnUrl: string;
}): Promise<{ ok: true; portalUrl: string } | { ok: false; status: number; error: string }> {
  const secretKey = (process.env.STRIPE_SECRET_KEY || "").trim();
  if (!secretKey) return { ok: false, status: 503, error: "STRIPE_SECRET_KEY_NOT_CONFIGURED" };
  const tenant = await getOrCreateBillingTenant(params.tenantId);
  if (!tenant.stripeCustomerId) {
    return { ok: false, status: 400, error: "NO_ACTIVE_STRIPE_CUSTOMER: Complete a checkout before opening Billing Portal." };
  }
  const form = new URLSearchParams();
  form.set("customer", tenant.stripeCustomerId);
  form.set("return_url", params.returnUrl);
  try {
    const res = await fetch("https://api.stripe.com/v1/billing_portal/sessions", {
      method: "POST",
      headers: { authorization: `Bearer ${secretKey}`, "content-type": "application/x-www-form-urlencoded" },
      body: form.toString(),
      signal: AbortSignal.timeout(8000),
    });
    const json = (await res.json()) as { url?: string; error?: { message?: string } };
    if (!res.ok || !json.url) return { ok: false, status: 502, error: json.error?.message || "Billing portal unavailable" };
    return { ok: true, portalUrl: json.url };
  } catch (err) {
    return { ok: false, status: 502, error: err instanceof Error ? err.message : String(err) };
  }
}

export function verifyStripeWebhookSignature(rawBody: string, sigHeader: string, webhookSecret: string): boolean {
  if (!rawBody || !sigHeader || !webhookSecret) return false;
  const parts = Object.fromEntries(
    sigHeader
      .split(",")
      .map((kv) => kv.split("=") as [string, string])
      .filter(([k, v]) => k && v),
  );
  const t = parts.t;
  const v1 = parts.v1;
  if (!t || !v1) return false;
  const ageSec = Math.abs(Math.floor(Date.now() / 1000) - Number(t));
  if (!Number.isFinite(ageSec) || ageSec > 300) return false;
  const expected = crypto.createHmac("sha256", webhookSecret).update(`${t}.${rawBody}`, "utf8").digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(v1, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function processStripeWebhookPayload(params: {
  rawBody: string;
  sigHeader: string;
  webhookSecretOverride?: string;
}): Promise<{ ok: boolean; status: number; eventType?: string; error?: string }> {
  const secret = (params.webhookSecretOverride ?? process.env.STRIPE_WEBHOOK_SECRET ?? "").trim();
  if (!secret) return { ok: false, status: 503, error: "STRIPE_WEBHOOK_SECRET_NOT_CONFIGURED" };
  if (!verifyStripeWebhookSignature(params.rawBody, params.sigHeader, secret)) {
    return { ok: false, status: 401, error: "INVALID_STRIPE_SIGNATURE" };
  }
  const event = JSON.parse(params.rawBody) as {
    id?: string;
    type?: string;
    data?: {
      object?: {
        id?: string;
        customer?: string;
        subscription?: string;
        client_reference_id?: string;
        customer_email?: string;
        status?: string;
        metadata?: { tenantId?: string; planTier?: string };
      };
    };
  };
  const eventId = event.id || "";
  if (eventId && memWebhookEvents.has(eventId)) {
    return { ok: true, status: 200, eventType: event.type };
  }
  if (eventId) memWebhookEvents.add(eventId);
  const obj = event.data?.object || {};
  const tenantId = obj.metadata?.tenantId || obj.client_reference_id;
  const rawTier = obj.metadata?.planTier as NoctisPlanTier | undefined;

  if (event.type === "checkout.session.completed" && tenantId && rawTier && NOCTIS_PLAN_CATALOG[rawTier]) {
    const updatedTenant = await setTenantPlanTier({
      tenantId,
      planTier: rawTier,
      subscriptionStatus: "active",
      stripeCustomerId: typeof obj.customer === "string" ? obj.customer : null,
      stripeSubscriptionId: typeof obj.subscription === "string" ? obj.subscription : null,
      email: typeof obj.customer_email === "string" ? obj.customer_email : null,
    });
    if (updatedTenant.email) {
      void sendBillingReceiptEmail({
        to: updatedTenant.email,
        planName: NOCTIS_PLAN_CATALOG[rawTier].name,
        tenantId: updatedTenant.tenantId,
      });
    }
  } else if (event.type === "invoice.payment_failed" && tenantId) {
    const existing = await getOrCreateBillingTenant(tenantId);
    await setTenantPlanTier({ tenantId, planTier: existing.planTier, subscriptionStatus: "past_due" });
  } else if (event.type === "customer.subscription.updated" && tenantId && rawTier && NOCTIS_PLAN_CATALOG[rawTier]) {
    const statusMap: Record<string, BillingTenantRecord["subscriptionStatus"]> = {
      active: "active",
      trialing: "trialing",
      past_due: "past_due",
      canceled: "canceled",
      unpaid: "past_due",
    };
    const nextStatus = statusMap[String(obj.status || "active")] || "active";
    await setTenantPlanTier({
      tenantId,
      planTier: nextStatus === "canceled" ? "free" : rawTier,
      subscriptionStatus: nextStatus,
      stripeCustomerId: typeof obj.customer === "string" ? obj.customer : null,
      stripeSubscriptionId: typeof obj.subscription === "string" ? obj.subscription : null,
    });
  } else if (event.type === "customer.subscription.deleted" && tenantId) {
    await setTenantPlanTier({ tenantId, planTier: "free", subscriptionStatus: "canceled" });
  }
  return { ok: true, status: 200, eventType: event.type };
}

function maskEmail(email: string | null): string | null {
  if (!email || !email.includes("@")) return null;
  const [local, domain] = email.split("@");
  return `${(local || "*").slice(0, 2)}***@${domain}`;
}

export async function getAdminBillingSummary(): Promise<{
  entity: typeof EXPEDITE_CONSULTS_ENTITY;
  periodYm: string;
  totalTenants: number;
  estimatedMonthlyUsd: number;
  activeApiKeys: number;
  totalQueriesThisMonth: number;
  totalArtifactsThisMonth: number;
  tierCounts: Record<NoctisPlanTier, number>;
  recentConsultInquiries: ReturnType<typeof listRecentConsultInquiries>;
  tenants: Array<{
    tenantId: string;
    emailMasked: string | null;
    planTier: NoctisPlanTier;
    subscriptionStatus: string;
    queriesUsed: number;
    artifactsUsed: number;
  }>;
}> {
  if (await ensureBillingTables()) {
    try {
      const tRes = await getBillingPool()?.query(`SELECT * FROM billing_tenants ORDER BY updated_at DESC LIMIT 250`);
      for (const r of tRes?.rows || []) {
        memTenants.set(r.tenant_id, {
          tenantId: r.tenant_id,
          email: r.email || null,
          planTier: (NOCTIS_PLAN_CATALOG[r.plan_tier as NoctisPlanTier] ? r.plan_tier : "free") as NoctisPlanTier,
          subscriptionStatus: r.subscription_status || "active",
          stripeCustomerId: r.stripe_customer_id || null,
          stripeSubscriptionId: r.stripe_subscription_id || null,
          createdAt: new Date(r.created_at).toISOString(),
          updatedAt: new Date(r.updated_at).toISOString(),
        });
      }
      const kRes = await getBillingPool()?.query(`SELECT * FROM billing_api_keys WHERE status = 'ACTIVE' LIMIT 500`);
      for (const r of kRes?.rows || []) {
        memApiKeys.set(r.key_id, {
          keyId: r.key_id,
          tenantId: r.tenant_id,
          label: r.label,
          keyPrefix: r.key_prefix,
          sha256Hash: r.sha256_hash,
          status: r.status,
          createdAt: new Date(r.created_at).toISOString(),
          lastUsedAt: r.last_used_at ? new Date(r.last_used_at).toISOString() : null,
          revokedAt: null,
        });
      }
      const uRes = await getBillingPool()?.query(`SELECT * FROM billing_usage_monthly WHERE period_ym = $1`, [currentYm()]);
      for (const r of uRes?.rows || []) {
        memUsage.set(r.usage_key, {
          queriesUsed: Number(r.queries_used || 0),
          artifactsUsed: Number(r.artifacts_used || 0),
        });
      }
    } catch {
      /* fallback to memory */
    }
  }
  const ym = currentYm();
  const tierCounts: Record<NoctisPlanTier, number> = { free: 0, ministry: 0, studio: 0, rmf_enterprise: 0 };
  let estimatedMonthlyUsd = 0;
  let totalQueriesThisMonth = 0;
  let totalArtifactsThisMonth = 0;
  const tenantsSummary: Array<{
    tenantId: string;
    emailMasked: string | null;
    planTier: NoctisPlanTier;
    subscriptionStatus: string;
    queriesUsed: number;
    artifactsUsed: number;
  }> = [];

  for (const t of memTenants.values()) {
    tierCounts[t.planTier] = (tierCounts[t.planTier] || 0) + 1;
    if (t.subscriptionStatus === "active" || t.subscriptionStatus === "trialing") {
      estimatedMonthlyUsd += NOCTIS_PLAN_CATALOG[t.planTier].monthlyUsd;
    }
    const usage = memUsage.get(`${t.tenantId}|${ym}`) || { queriesUsed: 0, artifactsUsed: 0 };
    totalQueriesThisMonth += usage.queriesUsed;
    totalArtifactsThisMonth += usage.artifactsUsed;
    tenantsSummary.push({
      tenantId: t.tenantId,
      emailMasked: maskEmail(t.email),
      planTier: t.planTier,
      subscriptionStatus: t.subscriptionStatus,
      queriesUsed: usage.queriesUsed,
      artifactsUsed: usage.artifactsUsed,
    });
  }
  const activeApiKeys = Array.from(memApiKeys.values()).filter((k) => k.status === "ACTIVE").length;
  return {
    entity: EXPEDITE_CONSULTS_ENTITY,
    periodYm: ym,
    totalTenants: memTenants.size,
    estimatedMonthlyUsd,
    activeApiKeys,
    totalQueriesThisMonth,
    totalArtifactsThisMonth,
    tierCounts,
    recentConsultInquiries: listRecentConsultInquiries(),
    tenants: tenantsSummary.slice(0, 50),
  };
}
