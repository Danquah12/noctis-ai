import React, { useEffect, useState } from "react";
import {
  BarChart3,
  BookOpen,
  Check,
  Copy,
  Download,
  Edit3,
  FileSpreadsheet,
  FileText,
  FolderArchive,
  GitCompare,
  History,
  Library,
  Maximize2,
  Minimize2,
  Palette,
  Presentation,
  Printer,
  RefreshCw,
  RotateCcw,
  Share2,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";

export interface WorkspaceArtifactSummary {
  id: string;
  jobId?: string;
  title: string;
  domain?: string;
  format: string;
  fileName: string;
  mimeType?: string;
  sizeBytes: number;
  sha256: string;
  version: number;
  valid: boolean;
  pageCount?: number;
  slideCount?: number;
  worksheetCount?: number;
  formulaCount?: number;
  hasEmbeddedChart?: boolean;
  chartTitle?: string;
  brandKitName?: string;
  downloadUrl: string;
  previewUrl: string;
  sharedToken?: string | null;
  updatedAt?: string;
}

interface WorkspaceBrandKit {
  id: string;
  name: string;
  organizationName: string;
  primaryColor: string;
  accentColor: string;
  fontFamily: string;
  logoText: string;
  isDefault: boolean;
}

interface ArtifactVersionItem {
  version: number;
  format: string;
  fileName: string;
  sizeBytes: number;
  sha256: string;
  changeNote: string;
  createdAt: string;
}

interface Props {
  artifacts: WorkspaceArtifactSummary[];
  activeArtifactId: string | null;
  onSelectArtifact: (id: string) => void;
  onClose: () => void;
  onArtifactUpdated?: (updated: WorkspaceArtifactSummary) => void;
  onContinueInChat?: (prefillPrompt: string) => void;
}

export function extractArtifactsFromReplyText(text: string): WorkspaceArtifactSummary[] {
  const match = text.match(/<!--\s*noctis-artifacts:(\[[\s\S]*?\])\s*-->/);
  if (!match?.[1]) return [];
  try {
    const parsed = JSON.parse(match[1]);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function NoctisArtifactWorkspace({
  artifacts,
  activeArtifactId,
  onSelectArtifact,
  onClose,
  onArtifactUpdated,
  onContinueInChat,
}: Props) {
  const active = artifacts.find((a) => a.id === activeArtifactId) || artifacts[0] || null;
  const [previewText, setPreviewText] = useState("");
  const [sourceContent, setSourceContent] = useState("");
  const [meta, setMeta] = useState<Record<string, unknown>>({});
  const [loading, setLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editDraft, setEditDraft] = useState("");
  const [renameDraft, setRenameDraft] = useState("");
  const [showVersions, setShowVersions] = useState(false);
  const [versions, setVersions] = useState<ArtifactVersionItem[]>([]);
  const [fullscreen, setFullscreen] = useState(false);
  const [slideIdx, setSlideIdx] = useState(0);
  const [copied, setCopied] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [converting, setConverting] = useState(false);
  const [showBrandStudio, setShowBrandStudio] = useState(false);
  const [brandKits, setBrandKits] = useState<WorkspaceBrandKit[]>([]);
  const [bkName, setBkName] = useState("");
  const [bkPrimary, setBkPrimary] = useState("#1E3A8A");
  const [bkAccent, setBkAccent] = useState("#0EA5E9");
  const [bkFont, setBkFont] = useState("Calibri");
  const [bkLogoPng, setBkLogoPng] = useState<string | null>(null);
  const [savingBrand, setSavingBrand] = useState(false);
  const [showLibrary, setShowLibrary] = useState(false);
  const [libraryItems, setLibraryItems] = useState<WorkspaceArtifactSummary[]>([]);
  const [libQuery, setLibQuery] = useState("");
  const [libFormat, setLibFormat] = useState("all");
  const [diffResult, setDiffResult] = useState<{
    fromVersion: number;
    toVersion: number;
    addedLines: number;
    removedLines: number;
    lines: Array<{ type: "context" | "add" | "remove"; line: string }>;
  } | null>(null);
  const [buildingMinistryZip, setBuildingMinistryZip] = useState(false);

  useEffect(() => {
    if (!active) return;
    setRenameDraft(active.title);
    setSlideIdx(0);
    setIsEditing(false);
    setShowVersions(false);
    setLoading(true);
    fetch(active.previewUrl)
      .then((r) => r.json())
      .then((data) => {
        if (data?.ok) {
          setPreviewText(data.previewText || "");
          setSourceContent(data.sourceContent || data.previewText || "");
          setEditDraft(data.sourceContent || data.previewText || "");
          setMeta(data.meta || {});
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [active?.id, active?.version]);

  if (!active) return null;

  const slides = Array.isArray(meta.slides)
    ? (meta.slides as Array<{ index: number; title: string; bullets: string[]; speakerNotes: string }>)
    : [];
  const sheets = Array.isArray(meta.sheets)
    ? (meta.sheets as Array<{ name: string; headers: string[]; rows: Array<Array<{ value?: string | number; formula?: string }>> }>)
    : [];

  const handleSaveEdit = async () => {
    setStatusMsg("Saving & re-validating artifact…");
    try {
      const res = await fetch(`/api/artifacts/${encodeURIComponent(active.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: renameDraft.trim() || active.title,
          content: editDraft,
          changeNote: "Edited directly inside Noctis Artifact Workspace",
        }),
      });
      const data = await res.json();
      if (data?.ok && data.artifact) {
        setIsEditing(false);
        setStatusMsg(`Saved v${data.artifact.version} (SHA-256 verified)`);
        onArtifactUpdated?.(data.artifact);
      }
    } catch {
      setStatusMsg("Save failed.");
    }
  };

  const handleConvert = async (targetFormat: string) => {
    setConverting(true);
    setStatusMsg(`Converting to ${targetFormat.toUpperCase()}…`);
    try {
      const res = await fetch(`/api/artifacts/${encodeURIComponent(active.id)}/convert`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetFormat }),
      });
      const data = await res.json();
      if (data?.ok && data.artifact) {
        onArtifactUpdated?.(data.artifact);
        onSelectArtifact(data.artifact.id);
        setStatusMsg(`Converted to ${targetFormat.toUpperCase()} (${data.conversionType})`);
      }
    } catch {
      setStatusMsg("Conversion failed.");
    } finally {
      setConverting(false);
    }
  };

  const handleLoadVersions = async () => {
    const next = !showVersions;
    setShowVersions(next);
    setDiffResult(null);
    if (next) {
      try {
        const res = await fetch(`/api/artifacts/${encodeURIComponent(active.id)}/versions`);
        const data = await res.json();
        if (data?.ok && Array.isArray(data.versions)) setVersions(data.versions);
      } catch {}
    }
  };

  const handleLoadDiff = async (fromV: number, toV: number) => {
    try {
      const res = await fetch(`/api/artifacts/${encodeURIComponent(active.id)}/diff?from=${fromV}&to=${toV}`);
      const data = await res.json();
      if (data?.ok && data.diff) setDiffResult(data.diff);
    } catch {}
  };

  const handleRestoreVersion = async (targetV: number) => {
    setStatusMsg(`Restoring verified snapshot from v${targetV}…`);
    try {
      const res = await fetch(`/api/artifacts/${encodeURIComponent(active.id)}/restore`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ version: targetV }),
      });
      const data = await res.json();
      if (data?.ok && data.artifact) {
        onArtifactUpdated?.(data.artifact);
        setStatusMsg(`Restored v${targetV} as new verified v${data.artifact.version}`);
        setShowVersions(false);
        setDiffResult(null);
      }
    } catch {
      setStatusMsg("Restore failed.");
    }
  };

  const handleFetchLibrary = async (q = libQuery, fmt = libFormat) => {
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (fmt && fmt !== "all") params.set("format", fmt);
      const res = await fetch(`/api/artifacts/library?${params.toString()}`);
      const data = await res.json();
      if (data?.ok && Array.isArray(data.artifacts)) setLibraryItems(data.artifacts);
    } catch {}
  };

  const handleToggleLibrary = async () => {
    const next = !showLibrary;
    setShowLibrary(next);
    if (next) await handleFetchLibrary(libQuery, libFormat);
  };

  const handleDeleteFromLibrary = async (id: string) => {
    try {
      await fetch(`/api/artifacts/${encodeURIComponent(id)}`, { method: "DELETE" });
      setLibraryItems((prev) => prev.filter((item) => item.id !== id));
    } catch {}
  };

  const handleRevokeShare = async (id: string) => {
    try {
      const res = await fetch(`/api/artifacts/${encodeURIComponent(id)}/share`, { method: "DELETE" });
      if (res.ok) {
        setLibraryItems((prev) => prev.map((it) => (it.id === id ? { ...it, sharedToken: null } : it)));
        setStatusMsg("Share link revoked");
      }
    } catch {}
  };

  const handleBuildMinistryPackageZip = async () => {
    setBuildingMinistryZip(true);
    setStatusMsg("Compiling 6-file Complete Ministry & Teaching Package ZIP…");
    try {
      const res = await fetch("/api/artifacts/ministry-package", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: active.title,
          title: `${active.title} — Complete Ministry Package`,
          sermonMarkdown: sourceContent || previewText,
        }),
      });
      const data = await res.json();
      if (data?.ok && data.artifact) {
        onArtifactUpdated?.(data.artifact);
        onSelectArtifact(data.artifact.id);
        setStatusMsg(`Ministry ZIP ready (${data.manifest?.length || 6} files verified)`);
      }
    } catch {
      setStatusMsg("Ministry ZIP packaging failed.");
    } finally {
      setBuildingMinistryZip(false);
    }
  };

  const handleToggleBrandStudio = async () => {
    const next = !showBrandStudio;
    setShowBrandStudio(next);
    if (next) {
      try {
        const res = await fetch("/api/artifacts/brand-kits");
        const data = await res.json();
        if (data?.ok && Array.isArray(data.brandKits)) setBrandKits(data.brandKits);
      } catch {}
    }
  };

  const handleApplyBrandKit = async (brandKitId: string) => {
    setStatusMsg("Applying Brand Kit & regenerating artifact…");
    try {
      const res = await fetch(`/api/artifacts/${encodeURIComponent(active.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brandKitId,
          changeNote: "Applied custom Brand Kit inside Noctis Artifact Workspace",
        }),
      });
      const data = await res.json();
      if (data?.ok && data.artifact) {
        onArtifactUpdated?.(data.artifact);
        setStatusMsg(`Re-branded v${data.artifact.version} (${data.artifact.brandKitName || "Brand Kit"})`);
      }
    } catch {
      setStatusMsg("Brand Kit apply failed.");
    }
  };

  const handleSaveAndApplyBrandKit = async () => {
    if (!bkName.trim()) return;
    setSavingBrand(true);
    try {
      const res = await fetch("/api/artifacts/brand-kits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: bkName.trim(),
          organizationName: bkName.trim(),
          primaryColor: bkPrimary,
          accentColor: bkAccent,
          fontFamily: bkFont,
          logoText: bkName.trim(),
          logoBase64Png: bkLogoPng,
          isDefault: true,
        }),
      });
      const data = await res.json();
      if (data?.ok && data.brandKit) {
        setBrandKits((prev) => [data.brandKit, ...prev.filter((k) => k.id !== data.brandKit.id)]);
        await handleApplyBrandKit(data.brandKit.id);
      }
    } catch {
      setStatusMsg("Could not save Brand Kit.");
    } finally {
      setSavingBrand(false);
    }
  };

  const handleShare = async () => {
    try {
      const res = await fetch(`/api/artifacts/${encodeURIComponent(active.id)}/share`, { method: "POST" });
      const data = await res.json();
      if (data?.ok && data.shareUrl) {
        const fullUrl = `${window.location.origin}${data.shareUrl}`;
        await navigator.clipboard?.writeText(fullUrl);
        setStatusMsg("Share download link copied to clipboard");
      }
    } catch {}
  };

  const handleCopy = async () => {
    await navigator.clipboard?.writeText(sourceContent || previewText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const Icon =
    active.format === "pptx"
      ? Presentation
      : active.format === "xlsx" || active.format === "csv"
        ? FileSpreadsheet
        : active.format === "zip"
          ? FolderArchive
          : FileText;

  return (
    <aside
      className={`${
        fullscreen
          ? "fixed inset-3 z-50"
          : "w-full lg:w-[460px] xl:w-[540px] h-full shrink-0"
      } flex flex-col rounded-2xl border border-slate-700/80 bg-slate-950/95 text-slate-100 shadow-2xl overflow-hidden backdrop-blur-xl`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-800 px-4 py-3 bg-slate-900/90">
        <div className="flex items-center gap-2 min-w-0">
          <Icon className="h-4 w-4 text-blue-400 shrink-0" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate text-sm font-semibold text-white">{active.fileName}</span>
              <span className="rounded bg-blue-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-blue-300">
                {active.format} · v{active.version}
              </span>
              {(active.hasEmbeddedChart || Boolean(meta.hasEmbeddedChart)) && (
                <span className="inline-flex items-center gap-0.5 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                  <BarChart3 className="h-2.5 w-2.5" /> Chart
                </span>
              )}
              {(active.brandKitName || typeof meta.brandKitName === "string") && (
                <span className="rounded bg-violet-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-violet-300 truncate max-w-[110px]">
                  {active.brandKitName || String(meta.brandKitName)}
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-400 truncate">
              {(active.sizeBytes / 1024).toFixed(1)} KB
              {active.pageCount ? ` · ${active.pageCount} pg` : ""}
              {active.slideCount ? ` · ${active.slideCount} slides` : ""}
              {active.formulaCount ? ` · ${active.formulaCount} formulas` : ""}
              {` · SHA ${active.sha256.slice(0, 10)}`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setFullscreen((f) => !f)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            title={fullscreen ? "Exit Fullscreen" : "Full-Screen Editor"}
          >
            {fullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            title="Close Workspace"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Multi-Artifact Switcher Tabs */}
      {artifacts.length > 1 && (
        <div className="flex items-center gap-1.5 overflow-x-auto border-b border-slate-800 px-3 py-2 bg-slate-900/50">
          {artifacts.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => onSelectArtifact(a.id)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium whitespace-nowrap transition ${
                a.id === active.id
                  ? "bg-blue-600 text-white"
                  : "bg-slate-800/80 text-slate-300 hover:bg-slate-700"
              }`}
            >
              {a.format.toUpperCase()} · {a.fileName.slice(0, 22)}
            </button>
          ))}
        </div>
      )}

      {/* Action Toolbar */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-800 px-3 py-2 bg-slate-900/40 text-xs">
        <a
          href={active.downloadUrl}
          download={active.fileName}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-2.5 py-1.5 font-semibold text-white hover:bg-blue-500"
        >
          <Download className="h-3.5 w-3.5" /> Download
        </a>
        <button
          type="button"
          onClick={() => setIsEditing((e) => !e)}
          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-medium ${
            isEditing ? "bg-emerald-600 text-white" : "bg-slate-800 text-slate-200 hover:bg-slate-700"
          }`}
        >
          <Edit3 className="h-3.5 w-3.5" /> {isEditing ? "Preview" : "Edit"}
        </button>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2 py-1.5 text-slate-200 hover:bg-slate-700"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />} Copy
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2 py-1.5 text-slate-200 hover:bg-slate-700"
        >
          <Printer className="h-3.5 w-3.5" /> Print
        </button>
        <button
          type="button"
          onClick={handleLoadVersions}
          className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2 py-1.5 text-slate-200 hover:bg-slate-700"
        >
          <History className="h-3.5 w-3.5" /> v{active.version}
        </button>
        <button
          type="button"
          onClick={handleToggleLibrary}
          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-medium ${
            showLibrary ? "bg-cyan-600 text-white" : "bg-slate-800 text-slate-200 hover:bg-slate-700"
          }`}
        >
          <Library className="h-3.5 w-3.5" /> Library
        </button>
        <button
          type="button"
          onClick={handleToggleBrandStudio}
          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-medium ${
            showBrandStudio ? "bg-violet-600 text-white" : "bg-slate-800 text-slate-200 hover:bg-slate-700"
          }`}
        >
          <Palette className="h-3.5 w-3.5" /> Brand Kit
        </button>
        {String(active.domain || "").toUpperCase().includes("BIBLE") && active.format !== "zip" && (
          <button
            type="button"
            disabled={buildingMinistryZip}
            onClick={handleBuildMinistryPackageZip}
            className="inline-flex items-center gap-1 rounded-lg bg-amber-600/30 border border-amber-500/40 px-2.5 py-1.5 font-medium text-amber-200 hover:bg-amber-600/50 disabled:opacity-50"
          >
            <BookOpen className="h-3.5 w-3.5" /> {buildingMinistryZip ? "Packing…" : "Ministry ZIP"}
          </button>
        )}
        <button
          type="button"
          onClick={handleShare}
          className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 text-slate-200 hover:bg-slate-700"
        >
          <Share2 className="h-3.5 w-3.5" /> Share
        </button>
        <select
          disabled={converting}
          value=""
          onChange={(e) => {
            if (e.target.value) handleConvert(e.target.value);
          }}
          className="rounded-lg border border-slate-700 bg-slate-800 px-2 py-1.5 text-xs text-slate-200"
          aria-label="Convert artifact format"
        >
          <option value="">Convert to…</option>
          <option value="pdf">PDF (.pdf)</option>
          <option value="docx">Word (.docx)</option>
          <option value="pptx">PowerPoint (.pptx)</option>
          <option value="xlsx">Excel (.xlsx)</option>
          <option value="csv">CSV (.csv)</option>
          <option value="html">Interactive HTML</option>
          <option value="zip">ZIP Bundle</option>
        </select>
        {onContinueInChat && (
          <button
            type="button"
            onClick={() => onContinueInChat(`Edit "${active.title}" (${active.id}): `)}
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-600/30 border border-indigo-500/40 px-2 py-1.5 text-indigo-200 hover:bg-indigo-600/50"
          >
            <Sparkles className="h-3.5 w-3.5" /> Edit via Chat
          </button>
        )}
      </div>

      {statusMsg && (
        <div className="border-b border-slate-800 bg-blue-950/40 px-4 py-1.5 text-[11px] text-blue-200 flex items-center justify-between">
          <span>{statusMsg}</span>
          <button type="button" onClick={() => setStatusMsg(null)} className="text-slate-400 hover:text-white">
            ✕
          </button>
        </div>
      )}

      {/* Brand Kit Studio Drawer */}
      {showBrandStudio && (
        <div className="border-b border-slate-800 bg-slate-900/95 px-4 py-3 space-y-2.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold uppercase tracking-wider text-[11px] text-violet-300">
              Custom Brand Kits (PostgreSQL)
            </span>
            <button type="button" onClick={() => setShowBrandStudio(false)} className="text-slate-400 hover:text-white">
              ✕
            </button>
          </div>
          {brandKits.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {brandKits.map((kit) => (
                <button
                  key={kit.id}
                  type="button"
                  onClick={() => handleApplyBrandKit(kit.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/90 px-2 py-1 text-[11px] text-slate-200 hover:border-violet-400"
                >
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: kit.primaryColor }} />
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: kit.accentColor }} />
                  <span>{kit.name}</span>
                </button>
              ))}
            </div>
          )}
          <div className="grid grid-cols-2 gap-2">
            <input
              value={bkName}
              onChange={(e) => setBkName(e.target.value)}
              placeholder="Org / Brand Kit Name"
              className="col-span-2 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
            />
            <label className="flex items-center justify-between rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-300">
              Primary
              <input type="color" value={bkPrimary} onChange={(e) => setBkPrimary(e.target.value)} className="h-5 w-7 bg-transparent cursor-pointer" />
            </label>
            <label className="flex items-center justify-between rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-300">
              Accent
              <input type="color" value={bkAccent} onChange={(e) => setBkAccent(e.target.value)} className="h-5 w-7 bg-transparent cursor-pointer" />
            </label>
            <select
              value={bkFont}
              onChange={(e) => setBkFont(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-200"
            >
              <option value="Calibri">Calibri</option>
              <option value="Georgia">Georgia</option>
              <option value="Arial">Arial</option>
              <option value="Helvetica">Helvetica</option>
              <option value="Times New Roman">Times New Roman</option>
            </select>
            <label className="flex items-center justify-center rounded-lg border border-dashed border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-300 cursor-pointer hover:border-violet-400">
              {bkLogoPng ? "PNG Logo Ready ✓" : "Upload PNG Logo"}
              <input
                type="file"
                accept="image/png"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    if (typeof reader.result === "string") setBkLogoPng(reader.result);
                  };
                  reader.readAsDataURL(file);
                }}
              />
            </label>
          </div>
          <button
            type="button"
            disabled={savingBrand || !bkName.trim()}
            onClick={handleSaveAndApplyBrandKit}
            className="w-full rounded-lg bg-violet-600 py-1.5 text-xs font-semibold text-white hover:bg-violet-500 disabled:opacity-50"
          >
            {savingBrand ? "Saving Brand Kit…" : "Save Brand Kit & Apply to Artifact"}
          </button>
        </div>
      )}

      {/* Artifact Library Drawer (PostgreSQL Saved Artifacts + Share Manager) */}
      {showLibrary && (
        <div className="border-b border-slate-800 bg-slate-900/95 px-4 py-3 space-y-2.5 text-xs max-h-64 overflow-y-auto">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold uppercase tracking-wider text-[11px] text-cyan-300">
              Saved Artifact Library (PostgreSQL)
            </span>
            <button type="button" onClick={() => setShowLibrary(false)} className="text-slate-400 hover:text-white">
              ✕
            </button>
          </div>
          <div className="flex gap-1.5">
            <input
              value={libQuery}
              onChange={(e) => {
                setLibQuery(e.target.value);
                void handleFetchLibrary(e.target.value, libFormat);
              }}
              placeholder="Search saved artifacts…"
              className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs text-white"
            />
            <select
              value={libFormat}
              onChange={(e) => {
                setLibFormat(e.target.value);
                void handleFetchLibrary(libQuery, e.target.value);
              }}
              className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-200"
            >
              <option value="all">All</option>
              <option value="docx">DOCX</option>
              <option value="pdf">PDF</option>
              <option value="pptx">PPTX</option>
              <option value="xlsx">XLSX</option>
              <option value="html">HTML</option>
              <option value="zip">ZIP</option>
            </select>
          </div>
          {libraryItems.length === 0 ? (
            <p className="text-slate-500">No saved artifacts matching filter.</p>
          ) : (
            <div className="space-y-1.5">
              {libraryItems.slice(0, 15).map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onArtifactUpdated?.(item);
                      onSelectArtifact(item.id);
                      setShowLibrary(false);
                    }}
                    className="min-w-0 text-left flex-1"
                  >
                    <div className="truncate font-medium text-slate-200">{item.fileName}</div>
                    <div className="text-[10px] text-slate-400">
                      {item.format.toUpperCase()} · v{item.version} · {(item.sizeBytes / 1024).toFixed(1)} KB
                      {item.sharedToken ? " · Shared" : ""}
                    </div>
                  </button>
                  <div className="flex items-center gap-1 shrink-0">
                    {item.sharedToken && (
                      <button
                        type="button"
                        onClick={() => handleRevokeShare(item.id)}
                        className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-300 hover:bg-amber-500/30"
                      >
                        Revoke
                      </button>
                    )}
                    <a
                      href={item.downloadUrl}
                      download={item.fileName}
                      className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
                      title="Download"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={() => handleDeleteFromLibrary(item.id)}
                      className="rounded p-1 text-slate-400 hover:bg-rose-950 hover:text-rose-300"
                      title="Delete"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Version History & Line Diff Viewer Drawer */}
      {showVersions && (
        <div className="border-b border-slate-800 bg-slate-900/90 px-4 py-2.5 max-h-64 overflow-y-auto space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Revision History &amp; Diff</span>
            {versions.length >= 2 && (
              <button
                type="button"
                onClick={() => handleLoadDiff(versions[1]!.version, versions[0]!.version)}
                className="inline-flex items-center gap-1 rounded bg-blue-600/30 px-2 py-0.5 text-[10px] font-semibold text-blue-200 hover:bg-blue-600/50"
              >
                <GitCompare className="h-3 w-3" /> Diff v{versions[1]!.version} → v{versions[0]!.version}
              </button>
            )}
          </div>
          {versions.length === 0 ? (
            <p className="text-xs text-slate-500">v{active.version} — Verified initial release</p>
          ) : (
            versions.map((v) => (
              <div key={v.version} className="flex items-center justify-between gap-2 text-xs text-slate-300 border-b border-slate-800/60 pb-1">
                <span className="truncate">
                  <strong className="text-blue-300">v{v.version}</strong> · {v.changeNote}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[10px] text-slate-500 font-mono">{v.sha256.slice(0, 8)}</span>
                  {v.version !== active.version && (
                    <button
                      type="button"
                      onClick={() => handleRestoreVersion(v.version)}
                      className="inline-flex items-center gap-0.5 rounded bg-emerald-600/25 px-1.5 py-0.5 text-[10px] text-emerald-300 hover:bg-emerald-600/40"
                    >
                      <RotateCcw className="h-2.5 w-2.5" /> Restore
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
          {diffResult && (
            <div className="rounded-lg border border-slate-700 bg-slate-950 p-2 font-mono text-[11px] space-y-0.5 max-h-36 overflow-y-auto">
              <div className="flex items-center justify-between text-[10px] text-slate-400 pb-1 border-b border-slate-800">
                <span>Diff v{diffResult.fromVersion} → v{diffResult.toVersion}</span>
                <span>
                  <span className="text-emerald-400">+{diffResult.addedLines}</span>{" "}
                  <span className="text-rose-400">-{diffResult.removedLines}</span>
                </span>
              </div>
              {diffResult.lines.slice(0, 60).map((d, idx) => (
                <div
                  key={idx}
                  className={
                    d.type === "add"
                      ? "bg-emerald-950/60 text-emerald-300 px-1"
                      : d.type === "remove"
                        ? "bg-rose-950/60 text-rose-300 px-1"
                        : "text-slate-400 px-1"
                  }
                >
                  {d.type === "add" ? "+ " : d.type === "remove" ? "- " : "  "}
                  {d.line}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Main Preview / Inline Editor Body */}
      <div className="flex-1 overflow-y-auto p-4">
        {loading ? (
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <RefreshCw className="h-4 w-4 animate-spin" /> Loading validated artifact preview…
          </div>
        ) : isEditing ? (
          <div className="space-y-3 h-full flex flex-col">
            <input
              value={renameDraft}
              onChange={(e) => setRenameDraft(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm font-semibold text-white"
              placeholder="Artifact title"
            />
            <textarea
              value={editDraft}
              onChange={(e) => setEditDraft(e.target.value)}
              className="w-full flex-1 min-h-[280px] rounded-lg border border-slate-700 bg-slate-900 p-3 font-mono text-xs text-slate-100"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveEdit}
                className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                Save New Version &amp; Rebuild Binary
              </button>
            </div>
          </div>
        ) : active.format === "html" || active.format === "svg" ? (
          <iframe
            title={active.title}
            src={`${active.previewUrl}?raw=1`}
            sandbox="allow-scripts"
            className="w-full h-full min-h-[440px] rounded-xl border border-slate-700 bg-slate-900"
          />
        ) : active.format === "pptx" && slides.length > 0 ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-blue-500/30 bg-gradient-to-br from-slate-900 to-blue-950/60 p-6 min-h-[260px] flex flex-col justify-between">
              <div>
                <div className="text-[11px] uppercase tracking-wider text-blue-300 mb-2">
                  Slide {slideIdx + 1} of {slides.length}
                </div>
                <h3 className="text-lg font-bold text-white mb-4">{slides[slideIdx]?.title}</h3>
                <ul className="space-y-2 text-sm text-slate-200 list-disc pl-5">
                  {(slides[slideIdx]?.bullets || []).map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              </div>
              <div className="mt-6 pt-3 border-t border-slate-700/60 text-xs text-slate-400">
                <strong className="text-slate-200">Speaker Notes:</strong> {slides[slideIdx]?.speakerNotes}
              </div>
            </div>
            <div className="flex items-center justify-between">
              <button
                type="button"
                disabled={slideIdx === 0}
                onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
                className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs disabled:opacity-40"
              >
                ← Previous Slide
              </button>
              <span className="text-xs text-slate-400">
                {slideIdx + 1} / {slides.length}
              </span>
              <button
                type="button"
                disabled={slideIdx >= slides.length - 1}
                onClick={() => setSlideIdx((i) => Math.min(slides.length - 1, i + 1))}
                className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs disabled:opacity-40"
              >
                Next Slide →
              </button>
            </div>
          </div>
        ) : active.format === "xlsx" && sheets.length > 0 ? (
          <div className="space-y-4">
            {sheets.map((sh) => (
              <div key={sh.name} className="rounded-xl border border-slate-700 overflow-hidden">
                <div className="bg-slate-800 px-3 py-1.5 text-xs font-semibold text-blue-300">
                  Worksheet: {sh.name} ({sh.rows.length} rows)
                </div>
                <div className="overflow-x-auto max-h-64">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-900 text-slate-300 sticky top-0">
                      <tr>
                        {sh.headers.map((h, i) => (
                          <th key={i} className="border border-slate-800 px-2 py-1.5 font-semibold whitespace-nowrap">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {sh.rows.slice(0, 20).map((row, rIdx) => (
                        <tr key={rIdx} className="odd:bg-slate-950 even:bg-slate-900/40">
                          {row.map((cell, cIdx) => (
                            <td key={cIdx} className="border border-slate-800/80 px-2 py-1 whitespace-nowrap">
                              <span>{String(cell.value ?? "")}</span>
                              {cell.formula && (
                                <span className="ml-1.5 rounded bg-emerald-500/15 px-1 py-0.5 font-mono text-[10px] text-emerald-300">
                                  ={cell.formula}
                                </span>
                              )}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-slate-700 bg-white text-slate-900 p-6 shadow-inner">
            <div className="border-b-2 border-blue-700 pb-2 mb-4 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-900">NOCTIS INTELLIGENCE</span>
              <span className="text-[11px] text-slate-500">{active.format.toUpperCase()} Preview</span>
            </div>
            <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-800">
              {previewText}
            </pre>
          </div>
        )}
      </div>
    </aside>
  );
}
