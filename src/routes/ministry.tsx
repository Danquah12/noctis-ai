import React, { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, BookOpen, CheckCircle2, Download, ScrollText, ShieldCheck } from "lucide-react";

export const Route = createFileRoute("/ministry")({
  head: () => ({ meta: [{ title: "Noctis Ministry & Seminary Studio — Expedite Consults LLC" }] }),
  component: MinistryLandingPage,
});

function MinistryLandingPage() {
  const [busy, setBusy] = useState(false);
  const [sample, setSample] = useState<{ downloadUrl: string; fileName: string; sha256: string; sizeBytes: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const generateMinistryZip = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/artifacts/ministry-package", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          passage: "Romans 3:21-26; Genesis 15:6",
          title: "Justification by Faith & Living Obedience — Prison & Congregation Study Pack",
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.artifact?.downloadUrl) {
        setError(json.error || `Package generation failed (HTTP ${res.status})`);
        return;
      }
      setSample({
        downloadUrl: json.artifact.downloadUrl,
        fileName: json.artifact.fileName,
        sha256: json.artifact.sha256,
        sizeBytes: json.artifact.sizeBytes,
      });
    } catch {
      setError("Network error contacting Ministry Studio endpoint.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="min-h-dvh bg-[#070b10] px-6 py-10 text-slate-100">
      <div className="mx-auto max-w-5xl space-y-10">
        <nav className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/noctis"
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
          >
            <ArrowLeft className="size-3.5" />
            Back to Workspace
          </Link>
          <div className="flex items-center gap-4 text-xs">
            <Link to="/rmf" className="text-slate-400 hover:text-white">RMF & SWE Suite</Link>
            <Link to="/studio" className="text-slate-400 hover:text-white">Artifact Studio</Link>
            <Link to="/pricing" className="rounded-lg bg-blue-600 px-3 py-1.5 font-semibold text-white hover:bg-blue-500">
              View Plans
            </Link>
          </div>
        </nav>

        <header className="space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3.5 py-1 text-xs font-semibold text-amber-300">
            <BookOpen className="size-3.5" /> Expedite Consults LLC · Ministry, Chaplaincy & Biblical Scholarship
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Sermon Manuscripts & Teaching Kits Verified Against Exact Scripture
          </h1>
          <p className="max-w-3xl text-sm text-slate-300 leading-relaxed">
            Purpose-built for pastors, chaplains, prison ministry directors, and seminary teachers. Every quote is checked verbatim against canonical KJV/ASV/WEB text, zero system telemetry ever leaks into your pulpit notes, and unverified verses fail closed with an explicit UNVERIFIED notice.
          </p>
        </header>

        <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 space-y-2">
            <ShieldCheck className="size-5 text-amber-400" />
            <h2 className="text-sm font-bold text-white">Zero Altered Quotations</h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              Detects subtle errors automatically (e.g., Genesis 40:23 "forgat him" vs "forgave him") and never prints a clean bill of health unless the verse text actually matched.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 space-y-2">
            <ScrollText className="size-5 text-emerald-400" />
            <h2 className="text-sm font-bold text-white">Clean Print-Ready Word & PDF</h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              Canonical single-model rendering guarantees your 4-page sermon outline preserves closing prayers, invitations, and exact page breaks identically across Word and PDF.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 space-y-2">
            <BookOpen className="size-5 text-blue-400" />
            <h2 className="text-sm font-bold text-white">Original Language & Tradition Lens</h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              Strong's Greek/Hebrew lexicon verification alongside fair Reformed, Catholic, Orthodox, Lutheran, and Evangelical summaries separating text from doctrine.
            </p>
          </div>
        </section>

        <section className="rounded-2xl border border-amber-500/35 bg-slate-900/90 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-base font-bold text-white">Live Demo: Build a 6-File Ministry & Teaching Package (ZIP)</h2>
              <p className="text-xs text-slate-400">
                Includes full sermon Word + PDF, participant handout, group discussion guide, 15-slide presentation deck, and reference manifest.
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => void generateMinistryZip()}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-amber-500 disabled:opacity-60"
            >
              <Download className="size-3.5" />
              {busy ? "Assembling 6-File Pack…" : "Generate Sample Ministry ZIP"}
            </button>
          </div>
          {error && <p className="text-xs text-rose-300">{error}</p>}
          {sample && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/35 bg-emerald-950/30 p-4 text-xs">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
                  <CheckCircle2 className="size-4" /> Verified Pack Ready: {sample.fileName}
                </div>
                <div className="font-mono text-[11px] text-slate-400">
                  SHA-256: {sample.sha256} · {sample.sizeBytes.toLocaleString()} bytes
                </div>
              </div>
              <a
                href={sample.downloadUrl}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-500"
              >
                <Download className="size-3.5" /> Download ZIP
              </a>
            </div>
          )}
        </section>

        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
          <div>
            <h3 className="text-base font-bold text-white">Ministry & Seminary Studio — $29 / month</h3>
            <p className="text-xs text-slate-400">Includes 150 clean sermon Word/PDF exports, 6-file teaching packs, and 2,000 scholarship lookups/month.</p>
          </div>
          <Link
            to="/pricing"
            search={{ tier: "ministry" } as Record<string, string>}
            className="rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-500"
          >
            Start Ministry Studio ($29/mo)
          </Link>
        </section>
      </div>
    </main>
  );
}
