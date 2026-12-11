import React, { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, CheckCircle2, Download, FileCode2, ShieldAlert, ShieldCheck, Terminal } from "lucide-react";

export const Route = createFileRoute("/rmf")({
  head: () => ({ meta: [{ title: "Noctis RMF & SWE Enterprise — Expedite Consults LLC" }] }),
  component: RmfLandingPage,
});

function RmfLandingPage() {
  const [sampleLoading, setSampleLoading] = useState(false);
  const [sampleResult, setSampleResult] = useState<{
    downloadUrl: string;
    fileName: string;
    sha256: string;
    sizeBytes: number;
  } | null>(null);
  const [sampleError, setSampleError] = useState<string | null>(null);

  const generateSamplePoam = async () => {
    setSampleLoading(true);
    setSampleError(null);
    try {
      const res = await fetch("/api/artifacts/enterprise-package", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organizationName: "Expedite Consults Sample Enclave" }),
      });
      const json = await res.json();
      if (!res.ok || !json.artifact?.downloadUrl) {
        setSampleError(json.error || `Generation failed (HTTP ${res.status})`);
        return;
      }
      setSampleResult({
        downloadUrl: json.artifact.downloadUrl,
        fileName: json.artifact.fileName,
        sha256: json.artifact.sha256,
        sizeBytes: json.artifact.sizeBytes,
      });
    } catch {
      setSampleError("Network error contacting artifact engine.");
    } finally {
      setSampleLoading(false);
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
            <Link to="/ministry" className="text-slate-400 hover:text-white">Ministry Studio</Link>
            <Link to="/studio" className="text-slate-400 hover:text-white">Artifact Studio</Link>
            <Link to="/pricing" className="rounded-lg bg-blue-600 px-3 py-1.5 font-semibold text-white hover:bg-blue-500">
              View Plans
            </Link>
          </div>
        </nav>

        <header className="space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3.5 py-1 text-xs font-semibold text-cyan-300">
            <ShieldCheck className="size-3.5" /> Expedite Consults LLC · Federal RMF, Zero-Trust & DevSecOps Gate
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Deterministic NIST RMF, CISA KEV & Full-Stack PR Assurance
          </h1>
          <p className="max-w-3xl text-sm text-slate-300 leading-relaxed">
            Built for ISSOs, Authorizing Officials, CMMC assessors, and platform engineering teams who cannot afford hallucinated CVSS scores, skipped BOD 22-01 KEV SLAs, or prompt-injected scanner reports.
          </p>
        </header>

        <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 space-y-2">
            <ShieldAlert className="size-5 text-cyan-400" />
            <h2 className="text-sm font-bold text-white">NIST SP 800-53A & OSCAL 1.1.2</h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              Deterministic CVSS v3.1 vector math, 5-pillar OMB M-22-09 / CISA ZTMM scoring, live NVD 2.0 + FIRST EPSS provenance, and machine-readable OSCAL JSON export.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 space-y-2">
            <FileCode2 className="size-5 text-emerald-400" />
            <h2 className="text-sm font-bold text-white">GitHub PR Gate (HMAC-SHA256)</h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              Signed webhook checks catch SQL injection, command sinks, unsafe database migrations, SSRF, and untrusted prompt injections across diffs before merge.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 space-y-2">
            <Terminal className="size-5 text-indigo-400" />
            <h2 className="text-sm font-bold text-white">Audit-Ready Executive Deliverables</h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              Generate 20-slide NIST RMF PowerPoint briefings with native speaker notes, 6-sheet live-formula Excel POA&M workbooks (100 findings), and 12-column landscape PDFs.
            </p>
          </div>
        </section>

        <section className="rounded-2xl border border-cyan-500/35 bg-slate-900/90 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-base font-bold text-white">Live Interactive Verification: Generate Complete Enterprise RMF Package (ZIP)</h2>
              <p className="text-xs text-slate-400">
                Runs the live NOCTIS-ARTIFACT engine right now to build 14 verified deliverables (DOCX, PDF, PPTX, 6-sheet XLSX, OSCAL/JSON & manifest) with SHA-256 verification.
              </p>
            </div>
            <button
              type="button"
              disabled={sampleLoading}
              onClick={() => void generateSamplePoam()}
              className="inline-flex items-center gap-2 rounded-xl bg-cyan-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-cyan-500 disabled:opacity-60"
            >
              <Download className="size-3.5" />
              {sampleLoading ? "Generating Package…" : "Generate Sample Enterprise ZIP"}
            </button>
          </div>
          {sampleError && <p className="text-xs text-rose-300">{sampleError}</p>}
          {sampleResult && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/35 bg-emerald-950/30 p-4 text-xs">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
                  <CheckCircle2 className="size-4" /> Generated & Verified: {sampleResult.fileName}
                </div>
                <div className="font-mono text-[11px] text-slate-400">
                  SHA-256: {sampleResult.sha256} · {sampleResult.sizeBytes.toLocaleString()} bytes
                </div>
              </div>
              <a
                href={sampleResult.downloadUrl}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-500"
              >
                <Download className="size-3.5" /> Download ZIP
              </a>
            </div>
          )}
        </section>

        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
          <div>
            <h3 className="text-base font-bold text-white">Ready for Organization-Wide RMF & DevSecOps Deployment?</h3>
            <p className="text-xs text-slate-400">RMF & SWE Enterprise Desk ($499/mo) includes 10,000 artifacts, 100,000 queries, and 25 SHA-256 tenant API keys.</p>
          </div>
          <Link
            to="/pricing"
            search={{ tier: "rmf_enterprise" } as Record<string, string>}
            className="rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-500"
          >
            Deploy Enterprise Desk ($499/mo)
          </Link>
        </section>
      </div>
    </main>
  );
}
