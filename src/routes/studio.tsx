import React, { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, CheckCircle2, Download, FileSpreadsheet, FileText, Layers, Presentation } from "lucide-react";

export const Route = createFileRoute("/studio")({
  head: () => ({ meta: [{ title: "Noctis Verified Artifact Studio — Expedite Consults LLC" }] }),
  component: StudioLandingPage,
});

function StudioLandingPage() {
  const [busy, setBusy] = useState(false);
  const [sample, setSample] = useState<{ downloadUrl: string; previewUrl: string; fileName: string; sha256: string; sizeBytes: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const generateSamplePdf = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/artifacts/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "Expedite Consults Executive Assessment Brief",
          formats: ["pdf"],
          pageCount: 2,
          prompt: "Create an exactly 2-page professional executive readiness assessment in PDF.",
          content:
            "# Executive Readiness Summary\n\nThis sample deliverable was compiled and page-count verified in real time by the NOCTIS-ARTIFACT canonical document engine.\n\n## Key Capabilities Verified\n- Synchronized Word (.docx) & PDF rendering from one canonical document model\n- Interactive AcroForm fillable PDF controls & 12-column landscape tables\n- Native editable PowerPoint slides with speaker notes & multi-sheet Excel formulas",
        }),
      });
      const json = await res.json();
      const art = json.artifacts?.[0];
      if (!res.ok || !art?.downloadUrl) {
        setError(json.error || `Generation failed (HTTP ${res.status})`);
        return;
      }
      setSample({
        downloadUrl: art.downloadUrl,
        previewUrl: `${art.previewUrl}?raw=1`,
        fileName: art.fileName,
        sha256: art.sha256,
        sizeBytes: art.sizeBytes,
      });
    } catch {
      setError("Network error contacting Artifact Studio endpoint.");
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
            <Link to="/ministry" className="text-slate-400 hover:text-white">Ministry Studio</Link>
            <Link to="/pricing" className="rounded-lg bg-blue-600 px-3 py-1.5 font-semibold text-white hover:bg-blue-500">
              View Plans
            </Link>
          </div>
        </nav>

        <header className="space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-semibold text-indigo-300">
            <Layers className="size-3.5" /> Expedite Consults LLC · Universal Artifact Intelligence
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Real Downloadable Word, PDF, PowerPoint & Live-Formula Excel Files
          </h1>
          <p className="max-w-3xl text-sm text-slate-300 leading-relaxed">
            Never settles for markdown tables or mocked links. Noctis validates page count parity, native Excel formulas, editable PowerPoint slides with speaker notes, fillable PDF forms, custom brand kits, and version diffs before every download.
          </p>
        </header>

        <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 space-y-2">
            <FileText className="size-5 text-blue-400" />
            <h2 className="text-sm font-bold text-white">Canonical Word + PDF Pairs</h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              Guaranteed physical page counts (exact 2-page briefs, 4-page outlines, 12-column landscape reports) plus interactive AcroForm fillable PDF applications.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 space-y-2">
            <Presentation className="size-5 text-indigo-400" />
            <h2 className="text-sm font-bold text-white">16:9 Native PowerPoint Decks</h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              20-slide federal decks and investor presentations with editable shapes, charts, speaker notes on every slide, and synchronized PDF preview.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 space-y-2">
            <FileSpreadsheet className="size-5 text-emerald-400" />
            <h2 className="text-sm font-bold text-white">6-Sheet Formula Workbooks</h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              Verified XLSX files containing live COUNTIF/SUM/AVERAGE formulas, conditional formatting, dropdown validation lists, and CSV formula-injection neutralization.
            </p>
          </div>
        </section>

        <section className="rounded-2xl border border-indigo-500/35 bg-slate-900/90 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-base font-bold text-white">Live Test: Build & Preview an Exact 2-Page Verified PDF</h2>
              <p className="text-xs text-slate-400">
                Calls the live /api/artifacts/generate gateway right now and streams the verified PDF back for inline inspection or download.
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => void generateSamplePdf()}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
            >
              <Download className="size-3.5" />
              {busy ? "Rendering Verified PDF…" : "Generate 2-Page Sample PDF"}
            </button>
          </div>
          {error && <p className="text-xs text-rose-300">{error}</p>}
          {sample && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/35 bg-emerald-950/30 p-4 text-xs">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
                  <CheckCircle2 className="size-4" /> Generated & Verified: {sample.fileName}
                </div>
                <div className="font-mono text-[11px] text-slate-400">
                  SHA-256: {sample.sha256} · {sample.sizeBytes.toLocaleString()} bytes
                </div>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={sample.previewUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-slate-900 px-3 py-1.5 font-semibold text-emerald-200 hover:bg-slate-800"
                >
                  Open Live PDF
                </a>
                <a
                  href={sample.downloadUrl}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-500"
                >
                  <Download className="size-3.5" /> Download
                </a>
              </div>
            </div>
          )}
        </section>

        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
          <div>
            <h3 className="text-base font-bold text-white">Verified Artifact Studio — $59 / month</h3>
            <p className="text-xs text-slate-400">Includes 600 synchronized Word/PDF/PPTX/Excel deliverables, version history diff & 5 SHA-256 pipeline keys.</p>
          </div>
          <Link
            to="/pricing"
            search={{ tier: "studio" } as Record<string, string>}
            className="rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-500"
          >
            Launch Artifact Studio ($59/mo)
          </Link>
        </section>
      </div>
    </main>
  );
}
