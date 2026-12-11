import React, { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Building2,
  Check,
  Copy,
  CreditCard,
  KeyRound,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";

export const Route = createFileRoute("/pricing")({
  head: () => ({ meta: [{ title: "Plans & Pricing · Noctis AI by Expedite Consults LLC" }] }),
  component: PricingPage,
});

interface PlanItem {
  tier: "free" | "ministry" | "studio" | "rmf_enterprise";
  name: string;
  tagline: string;
  monthlyUsd: number;
  annualUsd: number;
  monthlyArtifactQuota: number;
  monthlyQueryQuota: number;
  maxApiKeys: number;
  features: string[];
}

interface BillingStatusPayload {
  ok: boolean;
  stripeConfigured: boolean;
  identity?: {
    tenantId: string;
    planTier: string;
    subscriptionStatus: string;
  };
  usage?: {
    periodYm: string;
    queriesUsed: number;
    artifactsUsed: number;
    plan: PlanItem;
  };
  apiKeys?: Array<{
    keyId: string;
    label: string;
    keyPrefix: string;
    status: "ACTIVE" | "REVOKED";
    createdAt: string;
  }>;
}

function PricingPage() {
  const [interval, setInterval] = useState<"month" | "year">("month");
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [stripeConfigured, setStripeConfigured] = useState<boolean>(false);
  const [status, setStatus] = useState<BillingStatusPayload | null>(null);
  const [newKeyLabel, setNewKeyLabel] = useState("");
  const [mintedSecret, setMintedSecret] = useState<string | null>(null);
  const [testKeyInput, setTestKeyInput] = useState("");
  const [verifyKeyResult, setVerifyKeyResult] = useState<string | null>(null);
  const [consultOpen, setConsultOpen] = useState(false);
  const [consultName, setConsultName] = useState("");
  const [consultEmail, setConsultEmail] = useState("");
  const [consultOrg, setConsultOrg] = useState("");
  const [consultMsg, setConsultMsg] = useState("");
  const [portalBusy, setPortalBusy] = useState(false);
  const [highlightTier, setHighlightTier] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ text: string; tone: "info" | "error" | "success" } | null>(null);
  const [busyTier, setBusyTier] = useState<string | null>(null);

  const loadAll = async () => {
    try {
      const [pRes, sRes] = await Promise.all([fetch("/api/billing/plans"), fetch("/api/billing/status")]);
      if (pRes.ok) {
        const pJson = await pRes.json();
        setPlans(Array.isArray(pJson.plans) ? pJson.plans : []);
        setStripeConfigured(Boolean(pJson.stripeConfigured));
      }
      if (sRes.ok) {
        const sJson = (await sRes.json()) as BillingStatusPayload;
        setStatus(sJson);
      }
    } catch {
      /* handled softly */
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const checkout = params.get("checkout");
    const tier = params.get("tier");
    if (tier) setHighlightTier(tier);
    if (checkout === "success") {
      setBanner({
        tone: "success",
        text: `Checkout confirmed${tier ? ` for ${tier.toUpperCase()}` : ""}! Your Expedite Consults LLC / Noctis AI subscription & increased quotas are active.`,
      });
    } else if (checkout === "canceled") {
      setBanner({
        tone: "info",
        text: "Stripe checkout was canceled — no charges were made. You can select any plan below whenever ready.",
      });
    }
    void loadAll();
  }, []);

  const handlePortal = async () => {
    setPortalBusy(true);
    setBanner(null);
    try {
      const res = await fetch("/api/billing/portal", { method: "POST" });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.portalUrl) {
        window.location.href = json.portalUrl;
        return;
      }
      setBanner({
        tone: res.status === 503 || res.status === 400 ? "info" : "error",
        text: json.error || `Billing portal unavailable (HTTP ${res.status})`,
      });
    } catch {
      setBanner({ tone: "error", text: "Network error opening Stripe Customer Portal." });
    } finally {
      setPortalBusy(false);
    }
  };

  const handleVerifyKey = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = testKeyInput.trim();
    if (!token) return;
    setVerifyKeyResult("Checking SHA-256 signature…");
    try {
      const res = await fetch("/api/billing/verify-key", {
        headers: { "x-noctis-key": token },
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.valid) {
        setVerifyKeyResult(`VALID (${json.planTier}) · Tenant ${json.tenantId} · ${json.usage?.queriesUsed ?? 0}/${json.usage?.plan?.monthlyQueryQuota ?? 0} queries`);
      } else {
        setVerifyKeyResult(`REJECTED (HTTP ${res.status}): ${json.error || "Invalid or revoked API key"}`);
      }
    } catch {
      setVerifyKeyResult("Network error testing API key.");
    }
  };

  const handleConsultSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    const res = await fetch("/api/billing/consult", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: consultName,
        email: consultEmail,
        organization: consultOrg,
        track: "RMF & Enterprise Compliance Concierge",
        message: consultMsg,
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setBanner({ tone: "error", text: json.error || `Inquiry error (HTTP ${res.status})` });
      return;
    }
    setBanner({
      tone: "success",
      text: `Concierge request logged (${json.referenceId}). Delivery status: ${json.emailDeliveryStatus}. Our engineering team replies from hello@dstrike.app.`,
    });
    setConsultOpen(false);
    setConsultMsg("");
  };

  const handleCheckout = async (tier: string) => {
    if (tier === "free") return;
    setBusyTier(tier);
    setBanner(null);
    try {
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planTier: tier, billingInterval: interval }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.checkoutUrl) {
        window.location.href = json.checkoutUrl;
        return;
      }
      setBanner({
        tone: res.status === 503 ? "info" : "error",
        text: json.error || `Checkout unavailable (HTTP ${res.status})`,
      });
    } catch {
      setBanner({ tone: "error", text: "Network error starting Stripe Checkout." });
    } finally {
      setBusyTier(null);
    }
  };

  const handleMintKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    setMintedSecret(null);
    const res = await fetch("/api/billing/keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ label: newKeyLabel || "Workspace API Key" }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setBanner({ tone: "error", text: json.error || `Key creation failed (HTTP ${res.status})` });
      return;
    }
    setMintedSecret(json.plaintextToken || null);
    setNewKeyLabel("");
    setBanner({ tone: "success", text: "SHA-256 verified API key created. Copy the secret below now." });
    await loadAll();
  };

  const handleRevokeKey = async (keyId: string) => {
    const res = await fetch(`/api/billing/keys/${encodeURIComponent(keyId)}`, { method: "DELETE" });
    if (res.ok) {
      setBanner({ tone: "info", text: `Revoked ${keyId}` });
      await loadAll();
    }
  };

  return (
    <main className="min-h-dvh bg-[#070b10] px-6 py-10 text-slate-100">
      <div className="mx-auto max-w-6xl space-y-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/noctis"
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
          >
            <ArrowLeft className="size-3.5" />
            Back to Noctis Workspace
          </Link>
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <Link to="/rmf" className="text-cyan-300 hover:text-white hover:underline">
              RMF & SWE Suite
            </Link>
            <Link to="/ministry" className="text-amber-300 hover:text-white hover:underline">
              Ministry Studio
            </Link>
            <Link to="/studio" className="text-indigo-300 hover:text-white hover:underline">
              Artifact Studio
            </Link>
            <Link to="/terms" className="text-slate-400 hover:text-white hover:underline">
              Terms of Service
            </Link>
            <Link to="/privacy" className="text-slate-400 hover:text-white hover:underline">
              Privacy Policy
            </Link>
          </div>
        </div>

        <header className="space-y-4 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3.5 py-1 text-xs font-semibold text-blue-300">
            <Building2 className="size-3.5" />
            Operated by Expedite Consults LLC · dstrike.app
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Deterministic Verification & Artifact Intelligence Plans
          </h1>
          <p className="mx-auto max-w-2xl text-sm text-slate-400">
            Choose the vertical workspace built for your team — from clean KJV/Strong's ministry manuscripts and verified Word/PDF/Excel generation to NIST RMF & full-stack PR verification.
          </p>
          <div className="inline-flex items-center rounded-xl border border-slate-800 bg-slate-900 p-1 text-xs">
            <button
              type="button"
              onClick={() => setInterval("month")}
              className={`rounded-lg px-3.5 py-1.5 font-medium ${interval === "month" ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white"}`}
            >
              Monthly Billing
            </button>
            <button
              type="button"
              onClick={() => setInterval("year")}
              className={`rounded-lg px-3.5 py-1.5 font-medium ${interval === "year" ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white"}`}
            >
              Annual (2 months free)
            </button>
          </div>
        </header>

        {banner && (
          <div
            className={`rounded-xl border px-4 py-3 text-xs ${
              banner.tone === "error"
                ? "border-rose-500/40 bg-rose-950/40 text-rose-200"
                : banner.tone === "success"
                  ? "border-emerald-500/40 bg-emerald-950/40 text-emerald-200"
                  : "border-amber-500/40 bg-amber-950/30 text-amber-200"
            }`}
          >
            {banner.text}
          </div>
        )}

        {!stripeConfigured && (
          <div className="rounded-xl border border-cyan-500/30 bg-cyan-950/20 px-4 py-3 text-xs text-cyan-200 leading-relaxed">
            <strong>Stripe Ready Hook:</strong>{" "}
            Set{" "}
            <code className="rounded bg-cyan-900/50 px-1 py-0.5 font-mono">STRIPE_SECRET_KEY</code>{" "}
            and{" "}
            <code className="rounded bg-cyan-900/50 px-1 py-0.5 font-mono">STRIPE_WEBHOOK_SECRET</code>{" "}
            for{" "}
            <strong>Expedite Consults LLC</strong>{" "}
            in Vercel Environment Variables to turn on live card processing on every button below.
          </div>
        )}

        <section className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
          {plans.map((p) => {
            const price = interval === "year" ? Math.round(p.annualUsd / 12) : p.monthlyUsd;
            const isCurrent = status?.identity?.planTier === p.tier;
            return (
              <div
                key={p.tier}
                className={`flex flex-col justify-between rounded-2xl border p-5 ${
                  highlightTier === p.tier
                    ? "border-emerald-400 bg-slate-900/95 shadow-lg shadow-emerald-950/40"
                    : p.tier === "studio"
                      ? "border-blue-500/60 bg-slate-900/95 shadow-lg shadow-blue-950/40"
                      : "border-slate-800 bg-slate-900/70"
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-base font-bold text-white">{p.name}</h2>
                    {isCurrent && (
                      <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                        Active
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400">{p.tagline}</p>
                  <div className="pt-1">
                    <span className="text-3xl font-extrabold text-white">${price}</span>
                    <span className="text-xs text-slate-400"> / mo {interval === "year" && p.annualUsd > 0 ? `(billed $${p.annualUsd}/yr)` : ""}</span>
                  </div>
                  <ul className="space-y-2 border-t border-slate-800 pt-3 text-xs text-slate-300">
                    {p.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <Check className="mt-0.5 size-3.5 shrink-0 text-emerald-400" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={p.tier === "free" || busyTier === p.tier}
                  onClick={() => void handleCheckout(p.tier)}
                  className={`mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
                    p.tier === "free"
                      ? "border border-slate-700 bg-slate-800/60 text-slate-400 cursor-default"
                      : "bg-blue-600 text-white hover:bg-blue-500 disabled:opacity-60"
                  }`}
                >
                  <CreditCard className="size-3.5" />
                  {p.tier === "free" ? "Included Free Tier" : busyTier === p.tier ? "Opening Checkout…" : `Subscribe to ${p.name}`}
                </button>
              </div>
            );
          })}
        </section>

        {/* Concierge Consulting Wedge */}
        <section className="flex flex-col justify-between gap-4 rounded-2xl border border-indigo-500/35 bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 p-6 sm:flex-row sm:items-center">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-300">
              <Sparkles className="size-3.5" /> Expedite Consults LLC — Concierge Compliance & Readiness Pack
            </div>
            <h3 className="text-lg font-bold text-white">Done-With-You RMF, CMMC & POA&M Package ($3,500+)</h3>
            <p className="max-w-2xl text-xs text-slate-300">
              Need executive deliverables fast? Our engineers use Noctis internally to deliver your 20-slide executive deck, 100-finding live-formula Excel POA&M tracker, 12-column vulnerability PDF, and SP 800-53A evidence roadmap in days.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setConsultOpen((v) => !v)}
              className="rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              Request Concierge Pilot
            </button>
            <a
              href="mailto:hello@dstrike.app?subject=Expedite%20Consults%20LLC%20-%20Concierge%20RMF%20Assessment"
              className="rounded-xl border border-indigo-400/40 bg-slate-900/80 px-4 py-2.5 text-xs font-semibold text-indigo-200 hover:bg-slate-800"
            >
              Email Directly
            </a>
          </div>
        </section>

        {consultOpen && (
          <form onSubmit={(e) => void handleConsultSubmit(e)} className="grid grid-cols-1 gap-3 rounded-2xl border border-indigo-500/40 bg-slate-900/90 p-5 sm:grid-cols-3">
            <input
              type="text"
              required
              value={consultName}
              onChange={(e) => setConsultName(e.target.value)}
              placeholder="Your Name"
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
            />
            <input
              type="email"
              required
              value={consultEmail}
              onChange={(e) => setConsultEmail(e.target.value)}
              placeholder="Work Email"
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
            />
            <input
              type="text"
              value={consultOrg}
              onChange={(e) => setConsultOrg(e.target.value)}
              placeholder="Organization / Agency"
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
            />
            <textarea
              required
              rows={2}
              value={consultMsg}
              onChange={(e) => setConsultMsg(e.target.value)}
              placeholder="Scope summary (e.g., 100-finding RMF POA&M + 20-slide ATO briefing + GitHub PR gate)…"
              className="sm:col-span-3 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
            />
            <div className="sm:col-span-3 flex justify-end gap-2">
              <button type="button" onClick={() => setConsultOpen(false)} className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300">
                Cancel
              </button>
              <button type="submit" className="rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500">
                Submit Pilot Request
              </button>
            </div>
          </form>
        )}

        {/* Tenant Usage & SHA-256 API Keys */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/75 p-5">
            <div className="flex items-center justify-between">
              <h3 className="inline-flex items-center gap-2 text-sm font-bold text-white">
                <ShieldCheck className="size-4 text-emerald-400" /> Workspace Usage & Quotas
              </h3>
              <span className="font-mono text-[11px] text-slate-400">
                {status?.usage ? `Period ${status.usage.periodYm}` : "Loading…"}
              </span>
            </div>
            {status?.usage ? (
              <div className="space-y-2 text-xs text-slate-300">
                <p>
                  Tenant:{" "}
                  <code className="text-blue-300">{status.identity?.tenantId}</code>{" "}
                  · Plan:{" "}
                  <strong className="text-white">{status.usage.plan.name}</strong>
                </p>
                <div className="rounded-lg border border-slate-800 bg-slate-950 p-3 space-y-1.5">
                  <div className="flex justify-between">
                    <span>Verified Queries ({status.usage.periodYm})</span>
                    <span className="font-mono">{status.usage.queriesUsed} / {status.usage.plan.monthlyQueryQuota}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Generated Binary Artifacts</span>
                    <span className="font-mono">{status.usage.artifactsUsed} / {status.usage.plan.monthlyArtifactQuota}</span>
                  </div>
                </div>
                <div className="pt-1 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={portalBusy}
                    onClick={() => void handlePortal()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-60"
                  >
                    <CreditCard className="size-3.5 text-blue-400" />
                    {portalBusy ? "Opening Billing Portal…" : "Manage / Cancel Subscription"}
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500">Sign in at dstrike.app to view live workspace quota.</p>
            )}
          </div>

          <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/75 p-5">
            <h3 className="inline-flex items-center gap-2 text-sm font-bold text-white">
              <KeyRound className="size-4 text-cyan-400" /> SHA-256 API Keys
            </h3>
            <form onSubmit={(e) => void handleMintKey(e)} className="flex gap-2">
              <input
                type="text"
                value={newKeyLabel}
                onChange={(e) => setNewKeyLabel(e.target.value)}
                placeholder="Key label (e.g. GitHub CI PR Gate)"
                className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
              />
              <button
                type="submit"
                className="rounded-lg bg-cyan-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-cyan-500"
              >
                Mint API Key
              </button>
            </form>
            {mintedSecret && (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-500/40 bg-emerald-950/40 px-3 py-2 font-mono text-[11px] text-emerald-200">
                <span className="truncate">{mintedSecret}</span>
                <button
                  type="button"
                  onClick={() => void navigator.clipboard.writeText(mintedSecret)}
                  className="inline-flex items-center gap-1 rounded bg-emerald-700/50 px-2 py-0.5 text-[10px] hover:bg-emerald-700"
                >
                  <Copy className="size-3" /> Copy
                </button>
              </div>
            )}
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {(status?.apiKeys || []).map((k) => (
                <div
                  key={k.keyId}
                  className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 text-xs"
                >
                  <div>
                    <span className="font-medium text-white">{k.label}</span>{" "}
                    <span className="font-mono text-[10px] text-slate-400">{k.keyPrefix}</span>
                    <span className={`ml-2 text-[10px] ${k.status === "ACTIVE" ? "text-emerald-400" : "text-rose-400"}`}>
                      {k.status}
                    </span>
                  </div>
                  {k.status === "ACTIVE" && (
                    <button
                      type="button"
                      onClick={() => void handleRevokeKey(k.keyId)}
                      className="text-slate-400 hover:text-rose-400"
                      title="Revoke API key"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <form onSubmit={(e) => void handleVerifyKey(e)} className="border-t border-slate-800 pt-3 space-y-2">
              <div className="flex gap-2">
                <input
                  type="password"
                  value={testKeyInput}
                  onChange={(e) => setTestKeyInput(e.target.value)}
                  placeholder="Paste noctis_live_… token to verify live"
                  className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                />
                <button
                  type="submit"
                  className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
                >
                  Verify API Key
                </button>
              </div>
              {verifyKeyResult && (
                <p className="font-mono text-[11px] text-cyan-300">{verifyKeyResult}</p>
              )}
            </form>
          </div>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-6 text-xs text-slate-500">
          <span>Operated by Expedite Consults LLC · Noctis AI Platform</span>
          <div className="flex gap-4">
            <Link to="/terms" className="hover:text-slate-300">
              Terms of Service
            </Link>
            <Link to="/privacy" className="hover:text-slate-300">
              Privacy Policy
            </Link>
          </div>
        </footer>
      </div>
    </main>
  );
}
