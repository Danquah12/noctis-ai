import React, { useEffect, useState } from "react";
import {
  BarChart3,
  BookOpen,
  Check,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Eye,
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
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";

function renderInlineDocumentText(text: string): React.ReactNode[] {
  const tokenRe = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;
  while ((match = tokenRe.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      parts.push(
        <strong key={key++} className="font-semibold text-slate-900">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      parts.push(
        <em key={key++} className="italic text-slate-800">
          {token.slice(1, -1)}
        </em>,
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      parts.push(
        <code key={key++} className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px] text-slate-800">
          {token.slice(1, -1)}
        </code>,
      );
    } else {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch) {
        const [, label, href] = linkMatch;
        const safeHref = /^(https?:\/\/|\/api\/|\/)/i.test(href) ? href : "#";
        parts.push(
          <a
            key={key++}
            href={safeHref}
            target={safeHref.startsWith("http") ? "_blank" : undefined}
            rel={safeHref.startsWith("http") ? "noopener noreferrer" : undefined}
            className="text-blue-700 underline underline-offset-2 hover:text-blue-900"
          >
            {label}
          </a>,
        );
      } else {
        parts.push(token);
      }
    }
    lastIndex = match.index + token.length;
  }
  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

function FormattedArtifactPreview({ text }: { text: string }) {
  const cleaned = text.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
  if (!cleaned) return <p className="text-xs italic text-slate-400">No preview content available.</p>;

  const lines = cleaned.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const rawLine = lines[i]!;
    const trimmed = rawLine.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    if (/^(?:---|\*\*\*|___)$/.test(trimmed)) {
      blocks.push(<hr key={key++} className="my-3 border-slate-200" />);
      i += 1;
      continue;
    }

    // Callout / blockquote group (`> [!NOTE]` etc.)
    if (trimmed.startsWith(">")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i]!.trim().startsWith(">")) {
        quoteLines.push(lines[i]!.trim().replace(/^>\s?/, ""));
        i += 1;
      }
      let badge: string | null = null;
      if (quoteLines[0]) {
        const alertMatch = quoteLines[0].match(/^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*(.*)$/i);
        if (alertMatch) {
          badge = alertMatch[1]!.toUpperCase();
          if (alertMatch[2]) quoteLines[0] = alertMatch[2];
          else quoteLines.shift();
        }
      }
      blocks.push(
        <div
          key={key++}
          className="my-2.5 rounded-r-md border-l-4 border-blue-600 bg-blue-50/70 px-3 py-2 text-xs leading-relaxed text-slate-800 space-y-1"
        >
          {badge ? (
            <span className="inline-block rounded bg-blue-700 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-white">
              {badge}
            </span>
          ) : null}
          {quoteLines.filter(Boolean).map((ql, idx) => (
            <p key={idx}>{renderInlineDocumentText(ql)}</p>
          ))}
        </div>,
      );
      continue;
    }

    // Markdown pipe table
    if (trimmed.startsWith("|")) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i]!.trim().startsWith("|")) {
        const t = lines[i]!.trim();
        if (!/^\|[\s:|-]+\|$/.test(t)) {
          tableLines.push(t);
        }
        i += 1;
      }
      if (tableLines.length > 0) {
        const parseCells = (row: string) =>
          row
            .replace(/^\|/, "")
            .replace(/\|$/, "")
            .split("|")
            .map((c) => c.trim());
        const header = parseCells(tableLines[0]!);
        const bodyRows = tableLines.slice(1).map(parseCells);
        blocks.push(
          <div key={key++} className="my-2.5 overflow-x-auto rounded border border-slate-200">
            <table className="w-full border-collapse text-left text-[11px] text-slate-800">
              <thead className="bg-slate-100 text-slate-900">
                <tr>
                  {header.map((cell, ci) => (
                    <th key={ci} className="border-b border-slate-200 px-2.5 py-1.5 font-semibold">
                      {renderInlineDocumentText(cell)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {bodyRows.map((cells, ri) => (
                  <tr key={ri} className="odd:bg-white even:bg-slate-50/70">
                    {cells.map((cell, ci) => (
                      <td key={ci} className="border-t border-slate-200 px-2.5 py-1.5">
                        {renderInlineDocumentText(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>,
        );
        continue;
      }
    }

    // Headings & Page break headers
    const hMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
    if (hMatch) {
      const level = hMatch[1]!.length;
      const headingText = hMatch[2]!.trim();
      const pageBreakMatch = headingText.match(/^Page\s+(\d+)(?:\s*[:—-]\s*(.*))?$/i);
      if (pageBreakMatch) {
        blocks.push(
          <div key={key++} className="mt-4 mb-2 flex items-center gap-2 border-t border-slate-200 pt-2">
            <span className="rounded bg-blue-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-blue-900">
              Page {pageBreakMatch[1]}
            </span>
            {pageBreakMatch[2] ? (
              <span className="text-xs font-semibold text-slate-800">{renderInlineDocumentText(pageBreakMatch[2])}</span>
            ) : null}
          </div>,
        );
      } else if (level === 1) {
        blocks.push(
          <h1 key={key++} className="mt-3 mb-2 text-base font-bold leading-snug text-blue-950">
            {renderInlineDocumentText(headingText)}
          </h1>,
        );
      } else if (level === 2) {
        blocks.push(
          <h2 key={key++} className="mt-3 mb-1.5 text-sm font-bold leading-snug text-blue-900">
            {renderInlineDocumentText(headingText)}
          </h2>,
        );
      } else {
        blocks.push(
          <h3 key={key++} className="mt-2.5 mb-1 text-xs font-bold uppercase tracking-wide text-slate-800">
            {renderInlineDocumentText(headingText)}
          </h3>,
        );
      }
      i += 1;
      continue;
    }

    // Unordered list
    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i]!.trim())) {
        items.push(lines[i]!.trim().replace(/^[-*•]\s+/, ""));
        i += 1;
      }
      blocks.push(
        <ul key={key++} className="my-1.5 list-disc space-y-1 pl-5 text-xs leading-relaxed text-slate-800">
          {items.map((item, idx) => (
            <li key={idx}>{renderInlineDocumentText(item)}</li>
          ))}
        </ul>,
      );
      continue;
    }

    // Numbered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i]!.trim())) {
        items.push(lines[i]!.trim().replace(/^\d+\.\s+/, ""));
        i += 1;
      }
      blocks.push(
        <ol key={key++} className="my-1.5 list-decimal space-y-1 pl-5 text-xs leading-relaxed text-slate-800">
          {items.map((item, idx) => (
            <li key={idx}>{renderInlineDocumentText(item)}</li>
          ))}
        </ol>,
      );
      continue;
    }

    // Paragraph (gather wrapped consecutive lines until blank or block token)
    const paraLines: string[] = [];
    while (i < lines.length) {
      const cur = lines[i]!.trim();
      if (
        !cur ||
        cur.startsWith(">") ||
        cur.startsWith("|") ||
        /^(#{1,6})\s+/.test(cur) ||
        /^[-*•]\s+/.test(cur) ||
        /^\d+\.\s+/.test(cur) ||
        /^(?:---|\*\*\*|___)$/.test(cur)
      ) {
        break;
      }
      paraLines.push(cur);
      i += 1;
    }
    blocks.push(
      <p key={key++} className="my-1.5 text-xs leading-relaxed text-slate-800">
        {renderInlineDocumentText(paraLines.join(" "))}
      </p>,
    );
  }

  return <div className="space-y-1 font-sans">{blocks}</div>;
}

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
  onArtifactDeleted?: (deletedId: string) => void;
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

function stripInternalThink(text: string): string {
  if (!text) return "";
  return String(text)
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/^[\s\S]*?<\/think>\s*/i, "")
    .replace(/<\/?think>/gi, "")
    .replace(/<!--\s*noctis-[^>]*-->/gi, "")
    .trim();
}

function escapeHtml(value: string): string {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function copyTextReliable(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fallback below */
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-9999px";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export function NoctisArtifactWorkspace({
  artifacts,
  activeArtifactId,
  onSelectArtifact,
  onClose,
  onArtifactUpdated,
  onArtifactDeleted,
  onContinueInChat,
}: Props) {
  const active = artifacts.find((a) => a.id === activeArtifactId) || artifacts[0] || null;
  const [previewText, setPreviewText] = useState("");
  const [sourceContent, setSourceContent] = useState("");
  const [meta, setMeta] = useState<Record<string, unknown>>({});
  const [loading, setLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editDraft, setEditDraft] = useState("");
  const [renameDraft, setRenameDraft] = useState("");
  const [activeDrawer, setActiveDrawer] = useState<"versions" | "library" | "brand" | "audit" | null>(null);
  const [versions, setVersions] = useState<ArtifactVersionItem[]>([]);
  const [loadingVersions, setLoadingVersions] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [slideIdx, setSlideIdx] = useState(0);
  const [copied, setCopied] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [printing, setPrinting] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ text: string; tone: "info" | "success" | "error" } | null>(null);
  const [converting, setConverting] = useState(false);
  const [brandKits, setBrandKits] = useState<WorkspaceBrandKit[]>([]);
  const [loadingBrandKits, setLoadingBrandKits] = useState(false);
  const [applyingBrandKitId, setApplyingBrandKitId] = useState<string | null>(null);
  const [bkName, setBkName] = useState("");
  const [bkPrimary, setBkPrimary] = useState("#1E3A8A");
  const [bkAccent, setBkAccent] = useState("#0EA5E9");
  const [bkFont, setBkFont] = useState("Calibri");
  const [bkLogoPng, setBkLogoPng] = useState<string | null>(null);
  const [savingBrand, setSavingBrand] = useState(false);
  const [libraryItems, setLibraryItems] = useState<WorkspaceArtifactSummary[]>([]);
  const [loadingLibrary, setLoadingLibrary] = useState(false);
  const [libQuery, setLibQuery] = useState("");
  const [libFormat, setLibFormat] = useState("all");
  const [diffResult, setDiffResult] = useState<{
    fromVersion: number;
    toVersion: number;
    fromSha256?: string;
    toSha256?: string;
    addedLines: number;
    removedLines: number;
    unchangedLines?: number;
    lines: Array<{ type: "context" | "add" | "remove"; line: string }>;
  } | null>(null);
  const [diffFromVersion, setDiffFromVersion] = useState<number | null>(null);
  const [diffToVersion, setDiffToVersion] = useState<number | null>(null);
  const [previewMode, setPreviewMode] = useState<"studio" | "text">("studio");
  const [loadingAudit, setLoadingAudit] = useState(false);
  const [auditReport, setAuditReport] = useState<{
    valid: boolean;
    sha256: string;
    sizeBytes: number;
    actualPageCount?: number;
    actualSlideCount?: number;
    actualWorksheetCount?: number;
    actualFormulaCount?: number;
    securityPassed?: boolean;
    validationAxes?: Record<string, { status: string; detail: string }>;
    checks?: Array<{ name: string; passed: boolean; detail: string }>;
  } | null>(null);
  const [syncingCanonicalPair, setSyncingCanonicalPair] = useState(false);
  const [canonicalPairResult, setCanonicalPairResult] = useState<{
    parityReport?: {
      valid?: boolean;
      status?: string;
      docxWordCount?: number;
      pdfWordCount?: number;
      pdfPageCount?: number;
      wordOverlapRatio?: number;
    };
    docx?: { fileName: string; sizeBytes: number; base64Content: string };
    pdf?: { fileName: string; sizeBytes: number; base64Content: string };
  } | null>(null);
  const [buildingMinistryZip, setBuildingMinistryZip] = useState(false);

  const showVersions = activeDrawer === "versions";
  const showLibrary = activeDrawer === "library";
  const showBrandStudio = activeDrawer === "brand";
  const showAudit = activeDrawer === "audit";

  const notify = (text: string, tone: "info" | "success" | "error" = "info") => {
    setStatusMsg({ text, tone });
  };

  useEffect(() => {
    if (!fullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFullscreen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [fullscreen]);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    setRenameDraft(active.title);
    setSlideIdx(0);
    setIsEditing(false);
    setDiffResult(null);
    setDiffFromVersion(null);
    setDiffToVersion(null);
    setAuditReport(null);
    setCanonicalPairResult(null);
    setLoading(true);
    fetch(active.previewUrl)
      .then(async (r) => {
        const data = await r.json().catch(() => ({}));
        if (!r.ok || !data?.ok) {
          throw new Error(data?.error || `HTTP ${r.status}`);
        }
        return data;
      })
      .then((data) => {
        if (cancelled) return;
        const cleanPreview = stripInternalThink(data.previewText || "") || data.previewText || "";
        const cleanSource = stripInternalThink(data.sourceContent || data.previewText || "") || data.sourceContent || data.previewText || "";
        setPreviewText(cleanPreview);
        setSourceContent(cleanSource);
        setEditDraft(cleanSource);
        setMeta(data.meta || {});
      })
      .catch((err) => {
        if (!cancelled) {
          notify(`Could not load artifact preview (${err instanceof Error ? err.message : "network error"})`, "error");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [active?.id, active?.version]);

  if (!active) return null;

  const slides = Array.isArray(meta.slides)
    ? (meta.slides as Array<{ index: number; title: string; bullets: string[]; speakerNotes: string }>)
    : [];
  const sheets = Array.isArray(meta.sheets)
    ? (meta.sheets as Array<{ name: string; headers: string[]; rows: Array<Array<{ value?: string | number; formula?: string }>> }>)
    : [];

  const shareUrlForActive = active.sharedToken
    ? `${typeof window !== "undefined" ? window.location.origin : ""}/api/artifacts/${encodeURIComponent(active.id)}/download?share=${encodeURIComponent(active.sharedToken)}`
    : null;

  const handleDownload = async (item: WorkspaceArtifactSummary) => {
    setDownloadingId(item.id);
    try {
      const res = await fetch(item.downloadUrl);
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        notify(`Download failed: ${errData?.error || `HTTP ${res.status}`}`, "error");
        return;
      }
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = item.fileName;
      a.style.display = "none";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 4000);
      notify(`Downloaded ${item.fileName} (${(blob.size / 1024).toFixed(1)} KB)`, "success");
    } catch {
      notify(`Download failed for ${item.fileName}.`, "error");
    } finally {
      setDownloadingId(null);
    }
  };

  const handleSaveEdit = async () => {
    setSavingEdit(true);
    notify("Saving & rebuilding verified artifact binary…", "info");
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
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok || !data.artifact) {
        notify(`Save failed: ${data?.error || `HTTP ${res.status}`}`, "error");
        return;
      }
      const cleanPreview = stripInternalThink(data.artifact.previewText || editDraft) || editDraft;
      const cleanSource = stripInternalThink(data.artifact.sourceContent || editDraft) || editDraft;
      setPreviewText(cleanPreview);
      setSourceContent(cleanSource);
      setEditDraft(cleanSource);
      if (data.artifact.meta) setMeta(data.artifact.meta);
      setIsEditing(false);
      notify(`Saved v${data.artifact.version} (SHA-256 ${String(data.artifact.sha256 || "").slice(0, 10)} verified)`, "success");
      onArtifactUpdated?.(data.artifact);
    } catch {
      notify("Save failed — network or server error.", "error");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConvert = async (targetFormat: string) => {
    setConverting(true);
    notify(`Converting to ${targetFormat.toUpperCase()}…`, "info");
    try {
      const res = await fetch(`/api/artifacts/${encodeURIComponent(active.id)}/convert`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetFormat }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok || !data.artifact) {
        notify(`Conversion failed: ${data?.error || `HTTP ${res.status}`}`, "error");
        return;
      }
      onArtifactUpdated?.(data.artifact);
      onSelectArtifact(data.artifact.id);
      notify(`Converted to ${targetFormat.toUpperCase()} (${data.conversionType || "verified"})`, "success");
    } catch {
      notify(`Conversion to ${targetFormat.toUpperCase()} failed.`, "error");
    } finally {
      setConverting(false);
    }
  };

  const fetchVersionsList = async () => {
    setLoadingVersions(true);
    try {
      const res = await fetch(`/api/artifacts/${encodeURIComponent(active.id)}/versions`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        notify(`Could not load versions: ${data?.error || `HTTP ${res.status}`}`, "error");
        return;
      }
      if (Array.isArray(data.versions)) setVersions(data.versions);
    } catch {
      notify("Could not load version history.", "error");
    } finally {
      setLoadingVersions(false);
    }
  };

  const handleLoadVersions = async () => {
    const next = !showVersions;
    setActiveDrawer(next ? "versions" : null);
    setDiffResult(null);
    if (next) await fetchVersionsList();
  };

  const handleLoadDiff = async (fromV: number, toV: number) => {
    setDiffFromVersion(fromV);
    setDiffToVersion(toV);
    try {
      const res = await fetch(`/api/artifacts/${encodeURIComponent(active.id)}/diff?from=${fromV}&to=${toV}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok || !data.diff) {
        notify(`Diff unavailable: ${data?.error || `HTTP ${res.status}`}`, "error");
        return;
      }
      setDiffResult(data.diff);
    } catch {
      notify("Could not compute version diff.", "error");
    }
  };

  const triggerBase64Download = (fileName: string, mime: string, b64: string) => {
    try {
      const binStr = atob(b64);
      const bytes = new Uint8Array(binStr.length);
      for (let i = 0; i < binStr.length; i += 1) bytes[i] = binStr.charCodeAt(i);
      const blob = new Blob([bytes], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch {
      notify(`Download decode failed for ${fileName}`, "error");
    }
  };

  const handleRunAudit = async () => {
    const next = !showAudit;
    setActiveDrawer(next ? "audit" : null);
    if (!next) return;
    setLoadingAudit(true);
    try {
      const res = await fetch(`/api/artifacts/${encodeURIComponent(active.id)}/validate`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok || !data.validation) {
        notify(`Audit failed: ${data?.error || `HTTP ${res.status}`}`, "error");
        return;
      }
      setAuditReport(data.validation);
    } catch {
      notify("Could not run binary integrity audit.", "error");
    } finally {
      setLoadingAudit(false);
    }
  };

  const handleSyncCanonicalPair = async () => {
    setSyncingCanonicalPair(true);
    setActiveDrawer("audit");
    notify("Generating canonical single-model Word + PDF pair & verifying parity…", "info");
    try {
      const res = await fetch("/api/artifacts/generate-canonical-pair", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: active.title,
          markdown: sourceContent || previewText,
          pageCount: active.pageCount,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        notify(`Canonical pair sync failed: ${data?.error || `HTTP ${res.status}`}`, "error");
        return;
      }
      setCanonicalPairResult({
        parityReport: data.parityReport,
        docx: data.docx,
        pdf: data.pdf,
      });
      if (data.docx?.validation && !auditReport) {
        setAuditReport(data.docx.validation);
      }
      notify(
        data.parityReport?.valid
          ? "Canonical DOCX + PDF pair synchronized (Parity PASS)"
          : "Canonical DOCX + PDF generated — review parity report",
        "success",
      );
    } catch {
      notify("Canonical DOCX + PDF sync failed.", "error");
    } finally {
      setSyncingCanonicalPair(false);
    }
  };

  const handleRestoreVersion = async (targetV: number) => {
    notify(`Restoring verified snapshot from v${targetV}…`, "info");
    try {
      const res = await fetch(`/api/artifacts/${encodeURIComponent(active.id)}/restore`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ version: targetV }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok || !data.artifact) {
        notify(`Restore failed: ${data?.error || `HTTP ${res.status}`}`, "error");
        return;
      }
      const cleanPreview = stripInternalThink(data.artifact.previewText || "") || data.artifact.previewText || "";
      const cleanSource = stripInternalThink(data.artifact.sourceContent || cleanPreview) || cleanPreview;
      if (cleanPreview) setPreviewText(cleanPreview);
      if (cleanSource) {
        setSourceContent(cleanSource);
        setEditDraft(cleanSource);
      }
      if (data.artifact.meta) setMeta(data.artifact.meta);
      onArtifactUpdated?.(data.artifact);
      notify(`Restored v${targetV} as new verified v${data.artifact.version}`, "success");
      setActiveDrawer(null);
      setDiffResult(null);
    } catch {
      notify("Restore failed.", "error");
    }
  };

  const handleFetchLibrary = async (q = libQuery, fmt = libFormat) => {
    setLoadingLibrary(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (fmt && fmt !== "all") params.set("format", fmt);
      const res = await fetch(`/api/artifacts/library?${params.toString()}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        notify(`Library load failed: ${data?.error || `HTTP ${res.status}`}`, "error");
        return;
      }
      if (Array.isArray(data.artifacts)) setLibraryItems(data.artifacts);
    } catch {
      notify("Could not load Saved Artifact Library.", "error");
    } finally {
      setLoadingLibrary(false);
    }
  };

  const handleToggleLibrary = async () => {
    const next = !showLibrary;
    setActiveDrawer(next ? "library" : null);
    if (next) await handleFetchLibrary(libQuery, libFormat);
  };

  const handleDeleteFromLibrary = async (item: WorkspaceArtifactSummary) => {
    try {
      const res = await fetch(`/api/artifacts/${encodeURIComponent(item.id)}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        notify(`Delete failed: ${data?.error || `HTTP ${res.status}`}`, "error");
        return;
      }
      setLibraryItems((prev) => prev.filter((x) => x.id !== item.id));
      onArtifactDeleted?.(item.id);
      notify(`Deleted ${item.fileName}`, "success");
    } catch {
      notify(`Could not delete ${item.fileName}.`, "error");
    }
  };

  const handleRevokeShare = async (id: string) => {
    try {
      const res = await fetch(`/api/artifacts/${encodeURIComponent(id)}/share`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        notify(`Revoke failed: ${data?.error || `HTTP ${res.status}`}`, "error");
        return;
      }
      setLibraryItems((prev) => prev.map((it) => (it.id === id ? { ...it, sharedToken: null } : it)));
      if (id === active.id) {
        onArtifactUpdated?.({ ...active, sharedToken: null });
      }
      notify("Share link revoked", "success");
    } catch {
      notify("Could not revoke share link.", "error");
    }
  };

  const handleBuildMinistryPackageZip = async () => {
    setBuildingMinistryZip(true);
    notify("Compiling 6-file Complete Ministry & Teaching Package ZIP…", "info");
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
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok || !data.artifact) {
        notify(`Ministry ZIP failed: ${data?.error || `HTTP ${res.status}`}`, "error");
        return;
      }
      onArtifactUpdated?.(data.artifact);
      onSelectArtifact(data.artifact.id);
      notify(`Ministry ZIP ready (${data.manifest?.length || 6} files verified)`, "success");
    } catch {
      notify("Ministry ZIP packaging failed.", "error");
    } finally {
      setBuildingMinistryZip(false);
    }
  };

  const handleToggleBrandStudio = async () => {
    const next = !showBrandStudio;
    setActiveDrawer(next ? "brand" : null);
    if (next) {
      setLoadingBrandKits(true);
      try {
        const res = await fetch("/api/artifacts/brand-kits");
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.ok) {
          notify(`Could not load Brand Kits: ${data?.error || `HTTP ${res.status}`}`, "error");
          return;
        }
        if (Array.isArray(data.brandKits)) setBrandKits(data.brandKits);
      } catch {
        notify("Could not load Brand Kits.", "error");
      } finally {
        setLoadingBrandKits(false);
      }
    }
  };

  const handleApplyBrandKit = async (brandKitId: string) => {
    setApplyingBrandKitId(brandKitId);
    notify("Applying Brand Kit & regenerating artifact…", "info");
    try {
      const res = await fetch(`/api/artifacts/${encodeURIComponent(active.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brandKitId,
          changeNote: "Applied custom Brand Kit inside Noctis Artifact Workspace",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok || !data.artifact) {
        notify(`Brand Kit apply failed: ${data?.error || `HTTP ${res.status}`}`, "error");
        return;
      }
      onArtifactUpdated?.(data.artifact);
      notify(`Re-branded v${data.artifact.version} (${data.artifact.brandKitName || "Brand Kit"})`, "success");
    } catch {
      notify("Brand Kit apply failed.", "error");
    } finally {
      setApplyingBrandKitId(null);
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
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok || !data.brandKit) {
        notify(`Could not save Brand Kit: ${data?.error || `HTTP ${res.status}`}`, "error");
        return;
      }
      setBrandKits((prev) => [data.brandKit, ...prev.filter((k) => k.id !== data.brandKit.id)]);
      setBkName("");
      setBkLogoPng(null);
      await handleApplyBrandKit(data.brandKit.id);
    } catch {
      notify("Could not save Brand Kit.", "error");
    } finally {
      setSavingBrand(false);
    }
  };

  const handleShare = async () => {
    setSharing(true);
    try {
      const res = await fetch(`/api/artifacts/${encodeURIComponent(active.id)}/share`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok || !data.shareUrl) {
        notify(`Share failed: ${data?.error || `HTTP ${res.status}`}`, "error");
        return;
      }
      const fullUrl = `${window.location.origin}${data.shareUrl}`;
      const copiedOk = await copyTextReliable(fullUrl);
      onArtifactUpdated?.({ ...active, sharedToken: data.sharedToken });
      setLibraryItems((prev) =>
        prev.map((it) => (it.id === active.id ? { ...it, sharedToken: data.sharedToken } : it)),
      );
      notify(
        copiedOk ? "Share download link copied to clipboard" : "Share link created — copy from the bar below",
        "success",
      );
    } catch {
      notify("Could not create share link.", "error");
    } finally {
      setSharing(false);
    }
  };

  const handleCopy = async () => {
    const cleanText = stripInternalThink(sourceContent || previewText) || sourceContent || previewText;
    if (!cleanText) {
      notify("Nothing to copy yet — artifact content is still loading.", "error");
      return;
    }
    const ok = await copyTextReliable(cleanText);
    if (ok) {
      setCopied(true);
      notify("Copied artifact text to clipboard", "success");
      setTimeout(() => setCopied(false), 1800);
    } else {
      notify("Clipboard copy blocked by browser permissions.", "error");
    }
  };

  const handlePrint = async () => {
    setPrinting(true);
    try {
      const printViaIframe = (htmlContent: string) => {
        const iframe = document.createElement("iframe");
        iframe.style.position = "fixed";
        iframe.style.right = "0";
        iframe.style.bottom = "0";
        iframe.style.width = "0";
        iframe.style.height = "0";
        iframe.style.border = "0";
        document.body.appendChild(iframe);
        const doc = iframe.contentDocument || iframe.contentWindow?.document;
        if (!doc || !iframe.contentWindow) {
          document.body.removeChild(iframe);
          window.print();
          return;
        }
        doc.open();
        doc.write(htmlContent);
        doc.close();
        setTimeout(() => {
          try {
            iframe.contentWindow?.focus();
            iframe.contentWindow?.print();
          } finally {
            setTimeout(() => {
              if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
            }, 1500);
          }
        }, 250);
      };

      if (active.format === "html" || active.format === "svg") {
        const res = await fetch(`${active.previewUrl}?raw=1`);
        if (res.ok) {
          const raw = await res.text();
          printViaIframe(raw);
          notify(`Opened print dialog for ${active.fileName}`, "success");
          return;
        }
      }

      if (active.format === "pdf") {
        const res = await fetch(active.downloadUrl);
        if (res.ok) {
          const blob = await res.blob();
          const pdfUrl = URL.createObjectURL(blob);
          const iframe = document.createElement("iframe");
          iframe.style.position = "fixed";
          iframe.style.right = "0";
          iframe.style.bottom = "0";
          iframe.style.width = "0";
          iframe.style.height = "0";
          iframe.style.border = "0";
          iframe.src = pdfUrl;
          iframe.onload = () => {
            try {
              iframe.contentWindow?.focus();
              iframe.contentWindow?.print();
            } catch {
              window.open(pdfUrl, "_blank", "noopener,noreferrer");
            }
            setTimeout(() => {
              if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
              URL.revokeObjectURL(pdfUrl);
            }, 60000);
          };
          document.body.appendChild(iframe);
          notify(`Prepared PDF print preview for ${active.fileName}`, "success");
          return;
        }
      }

      let bodyHtml = "";
      if (active.format === "pptx" && slides.length > 0) {
        bodyHtml = slides
          .map(
            (s) =>
              `<section class="slide"><h2>Slide ${s.index}: ${escapeHtml(s.title)}</h2><ul>${(s.bullets || [])
                .map((b) => `<li>${escapeHtml(b)}</li>`)
                .join("")}</ul>${
                s.speakerNotes
                  ? `<p class="notes"><strong>Speaker Notes:</strong> ${escapeHtml(s.speakerNotes)}</p>`
                  : ""
              }</section>`,
          )
          .join("");
      } else if (active.format === "xlsx" && sheets.length > 0) {
        bodyHtml = sheets
          .map(
            (sh) =>
              `<section class="sheet"><h2>Worksheet: ${escapeHtml(sh.name)}</h2><table><thead><tr>${sh.headers
                .map((h) => `<th>${escapeHtml(h)}</th>`)
                .join("")}</tr></thead><tbody>${sh.rows
                .slice(0, 100)
                .map(
                  (r) =>
                    `<tr>${r
                      .map((c) => `<td>${escapeHtml(String(c.value ?? ""))}</td>`)
                      .join("")}</tr>`,
                )
                .join("")}</tbody></table></section>`,
          )
          .join("");
      } else {
        const cleanBody = stripInternalThink(previewText || sourceContent) || previewText || sourceContent;
        bodyHtml = `<pre class="doc-body">${escapeHtml(cleanBody)}</pre>`;
      }

      const printableHtml = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(active.title)}</title>
<style>
  @page { margin: 0.75in; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; background: #fff; margin: 0; line-height: 1.55; font-size: 11pt; }
  header { border-bottom: 2px solid #1d4ed8; padding-bottom: 10px; margin-bottom: 18px; display: flex; justify-content: space-between; align-items: baseline; }
  header h1 { font-size: 16pt; margin: 0; color: #0f172a; }
  header .meta { font-size: 9pt; color: #475569; }
  pre.doc-body { white-space: pre-wrap; font-family: Georgia, "Times New Roman", serif; font-size: 11pt; line-height: 1.6; margin: 0; }
  section.slide { border: 1px solid #cbd5e1; border-radius: 8px; padding: 14px 18px; margin-bottom: 14px; page-break-inside: avoid; }
  section.slide h2 { margin: 0 0 8px; font-size: 13pt; color: #1e3a8a; }
  section.slide .notes { margin-top: 10px; font-size: 9.5pt; color: #475569; border-top: 1px solid #e2e8f0; padding-top: 6px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 16px; font-size: 9.5pt; }
  th, td { border: 1px solid #cbd5e1; padding: 5px 8px; text-align: left; }
  th { background: #f1f5f9; font-weight: 600; }
</style>
</head>
<body>
  <header>
    <h1>${escapeHtml(active.title)}</h1>
    <div class="meta">${escapeHtml(active.fileName)} · v${active.version} · SHA ${escapeHtml(active.sha256.slice(0, 10))}</div>
  </header>
  ${bodyHtml}
</body>
</html>`;
      printViaIframe(printableHtml);
      notify(`Opened clean print view for ${active.fileName}`, "success");
    } catch {
      notify("Could not open print dialog.", "error");
    } finally {
      setPrinting(false);
    }
  };

  const handleEditViaChat = () => {
    if (!onContinueInChat) return;
    if (fullscreen) setFullscreen(false);
    onContinueInChat(`Edit "${active.title}" (${active.id}): `);
    notify("Ready in chat composer — type your edit instructions and send", "info");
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
          ? "fixed inset-3 z-[80]"
          : "w-full md:w-[440px] lg:w-[460px] xl:w-[540px] h-full shrink-0"
      } flex flex-col rounded-2xl border border-slate-700/80 bg-slate-950/95 text-slate-100 shadow-2xl overflow-hidden backdrop-blur-xl`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-800 px-4 py-3 bg-slate-900/90">
        <div className="flex items-center gap-2 min-w-0">
          <Icon className="h-4 w-4 text-blue-400 shrink-0" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate text-sm font-semibold text-white">{active.fileName}</span>
              <span className="rounded bg-blue-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-blue-300 shrink-0">
                {active.format} · v{active.version}
              </span>
              {(active.hasEmbeddedChart || Boolean(meta.hasEmbeddedChart)) && (
                <span className="inline-flex items-center gap-0.5 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300 shrink-0">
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
            title={fullscreen ? "Exit Fullscreen (Esc)" : "Full-Screen Editor"}
            aria-label={fullscreen ? "Exit Fullscreen" : "Expand Workspace"}
          >
            {fullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => {
              setFullscreen(false);
              onClose();
            }}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            title="Close Workspace"
            aria-label="Close Workspace"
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
        <button
          type="button"
          disabled={downloadingId === active.id}
          onClick={() => void handleDownload(active)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-2.5 py-1.5 font-semibold text-white hover:bg-blue-500 disabled:opacity-60"
        >
          {downloadingId === active.id ? (
            <RefreshCw className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Download className="h-3.5 w-3.5" />
          )}
          {downloadingId === active.id ? "Downloading…" : "Download"}
        </button>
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
          onClick={() => void handleCopy()}
          className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2 py-1.5 text-slate-200 hover:bg-slate-700"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />} Copy
        </button>
        <button
          type="button"
          disabled={printing}
          onClick={() => void handlePrint()}
          className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2 py-1.5 text-slate-200 hover:bg-slate-700 disabled:opacity-60"
        >
          <Printer className="h-3.5 w-3.5" /> {printing ? "Printing…" : "Print"}
        </button>
        <button
          type="button"
          onClick={() => void handleLoadVersions()}
          className={`inline-flex items-center gap-1 rounded-lg px-2 py-1.5 font-medium ${
            showVersions ? "bg-blue-600 text-white" : "bg-slate-800 text-slate-200 hover:bg-slate-700"
          }`}
          title="Revision History & Diff"
        >
          <History className="h-3.5 w-3.5" /> v{active.version}
        </button>
        <button
          type="button"
          onClick={() => void handleToggleLibrary()}
          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-medium ${
            showLibrary ? "bg-cyan-600 text-white" : "bg-slate-800 text-slate-200 hover:bg-slate-700"
          }`}
        >
          <Library className="h-3.5 w-3.5" /> Library
        </button>
        <button
          type="button"
          onClick={() => void handleToggleBrandStudio()}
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
            onClick={() => void handleBuildMinistryPackageZip()}
            className="inline-flex items-center gap-1 rounded-lg bg-amber-600/30 border border-amber-500/40 px-2.5 py-1.5 font-medium text-amber-200 hover:bg-amber-600/50 disabled:opacity-50"
          >
            <BookOpen className="h-3.5 w-3.5" /> {buildingMinistryZip ? "Packing…" : "Ministry ZIP"}
          </button>
        )}
        <button
          type="button"
          onClick={() => void handleRunAudit()}
          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-medium ${
            showAudit ? "bg-emerald-600 text-white" : "bg-slate-800 text-slate-200 hover:bg-slate-700"
          }`}
          title="Inspect 5-axis verification, XLSX formula audit, AcroForm count & SHA-256"
        >
          <ShieldCheck className="h-3.5 w-3.5" /> Audit
        </button>
        {(active.format === "docx" || active.format === "pdf" || active.format === "md") && (
          <button
            type="button"
            disabled={syncingCanonicalPair}
            onClick={() => void handleSyncCanonicalPair()}
            className="inline-flex items-center gap-1 rounded-lg bg-cyan-600/25 border border-cyan-500/40 px-2.5 py-1.5 font-medium text-cyan-200 hover:bg-cyan-600/40 disabled:opacity-50"
            title="Build synchronized single-model DOCX + PDF pair and verify parity"
          >
            <GitCompare className="h-3.5 w-3.5" /> {syncingCanonicalPair ? "Syncing…" : "Sync Word+PDF"}
          </button>
        )}
        <button
          type="button"
          disabled={sharing}
          onClick={() => void handleShare()}
          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-medium disabled:opacity-60 ${
            active.sharedToken ? "bg-amber-600/30 border border-amber-500/40 text-amber-200 hover:bg-amber-600/50" : "bg-slate-800 text-slate-200 hover:bg-slate-700"
          }`}
        >
          <Share2 className="h-3.5 w-3.5" /> {sharing ? "Sharing…" : active.sharedToken ? "Shared" : "Share"}
        </button>
        <select
          disabled={converting}
          value=""
          onChange={(e) => {
            if (e.target.value) void handleConvert(e.target.value);
          }}
          className="rounded-lg border border-slate-700 bg-slate-800 px-2 py-1.5 text-xs text-slate-200 disabled:opacity-60"
          aria-label="Convert artifact format"
        >
          <option value="">{converting ? "Converting…" : "Convert to…"}</option>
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
            onClick={handleEditViaChat}
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-600/30 border border-indigo-500/40 px-2 py-1.5 text-indigo-200 hover:bg-indigo-600/50"
          >
            <Sparkles className="h-3.5 w-3.5" /> Edit via Chat
          </button>
        )}
      </div>

      {/* Status Toast Bar */}
      {statusMsg && (
        <div
          className={`border-b border-slate-800 px-4 py-1.5 text-[11px] flex items-center justify-between gap-2 ${
            statusMsg.tone === "error"
              ? "bg-rose-950/60 text-rose-200"
              : statusMsg.tone === "success"
                ? "bg-emerald-950/50 text-emerald-200"
                : "bg-blue-950/40 text-blue-200"
          }`}
        >
          <span className="truncate">{statusMsg.text}</span>
          <button type="button" onClick={() => setStatusMsg(null)} className="text-slate-400 hover:text-white shrink-0">
            ✕
          </button>
        </div>
      )}

      {/* Active Share Link Bar */}
      {shareUrlForActive && (
        <div className="border-b border-slate-800 bg-amber-950/25 px-4 py-1.5 text-[11px] text-amber-100 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300 shrink-0">
              Shared Link
            </span>
            <a
              href={shareUrlForActive}
              target="_blank"
              rel="noopener noreferrer"
              className="truncate text-amber-200 underline hover:text-white inline-flex items-center gap-1"
            >
              <ExternalLink className="h-3 w-3 shrink-0" />
              <span className="truncate">{shareUrlForActive}</span>
            </a>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={async () => {
                const ok = await copyTextReliable(shareUrlForActive);
                notify(ok ? "Share URL copied to clipboard" : "Could not copy share URL", ok ? "success" : "error");
              }}
              className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-200 hover:bg-slate-700"
            >
              Copy URL
            </button>
            <button
              type="button"
              onClick={() => void handleRevokeShare(active.id)}
              className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] text-rose-300 hover:bg-rose-500/35"
            >
              Revoke
            </button>
          </div>
        </div>
      )}

      {/* Brand Kit Studio Drawer */}
      {showBrandStudio && (
        <div className="border-b border-slate-800 bg-slate-900/95 px-4 py-3 space-y-2.5 text-xs max-h-72 overflow-y-auto">
          <div className="flex items-center justify-between">
            <span className="font-semibold uppercase tracking-wider text-[11px] text-violet-300">
              Custom Brand Kits (PostgreSQL)
            </span>
            <button type="button" onClick={() => setActiveDrawer(null)} className="text-slate-400 hover:text-white">
              ✕
            </button>
          </div>
          {loadingBrandKits ? (
            <div className="flex items-center gap-2 text-slate-400 text-[11px]">
              <RefreshCw className="h-3.5 w-3.5 animate-spin" /> Loading saved Brand Kits…
            </div>
          ) : brandKits.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {brandKits.map((kit) => {
                const isApplied = (active.brandKitName || String(meta.brandKitName || "")) === kit.name;
                return (
                  <button
                    key={kit.id}
                    type="button"
                    disabled={applyingBrandKitId !== null}
                    onClick={() => void handleApplyBrandKit(kit.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] transition disabled:opacity-60 ${
                      isApplied
                        ? "border-violet-400 bg-violet-950/60 text-violet-200"
                        : "border-slate-700 bg-slate-800/90 text-slate-200 hover:border-violet-400"
                    }`}
                  >
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: kit.primaryColor }} />
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: kit.accentColor }} />
                    <span>{applyingBrandKitId === kit.id ? "Applying…" : kit.name}</span>
                    {isApplied && <Check className="h-3 w-3 text-violet-300" />}
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="text-[11px] text-slate-500">No custom Brand Kits saved yet — create one below.</p>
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
            onClick={() => void handleSaveAndApplyBrandKit()}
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
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleFetchLibrary(libQuery, libFormat)}
                className="text-slate-400 hover:text-white"
                title="Refresh Library"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingLibrary ? "animate-spin" : ""}`} />
              </button>
              <button type="button" onClick={() => setActiveDrawer(null)} className="text-slate-400 hover:text-white">
                ✕
              </button>
            </div>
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
              <option value="csv">CSV</option>
              <option value="html">HTML</option>
              <option value="zip">ZIP</option>
            </select>
          </div>
          {loadingLibrary && libraryItems.length === 0 ? (
            <div className="flex items-center gap-2 text-slate-400 text-[11px]">
              <RefreshCw className="h-3.5 w-3.5 animate-spin" /> Loading saved artifacts…
            </div>
          ) : libraryItems.length === 0 ? (
            <p className="text-slate-500">No saved artifacts matching filter.</p>
          ) : (
            <div className="space-y-1.5">
              {libraryItems.slice(0, 20).map((item) => (
                <div
                  key={item.id}
                  className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 ${
                    item.id === active.id
                      ? "border-cyan-500/60 bg-cyan-950/25"
                      : "border-slate-800 bg-slate-950/70"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onArtifactUpdated?.(item);
                      onSelectArtifact(item.id);
                      setActiveDrawer(null);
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
                        onClick={() => void handleRevokeShare(item.id)}
                        className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-300 hover:bg-amber-500/30"
                      >
                        Revoke
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={downloadingId === item.id}
                      onClick={() => void handleDownload(item)}
                      className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-50"
                      title="Download"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteFromLibrary(item)}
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
        <div className="border-b border-slate-800 bg-slate-900/90 px-4 py-2.5 max-h-72 overflow-y-auto space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
              {"Revision History & Diff"}
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {versions.length >= 2 && (
                <>
                  <select
                    aria-label="Compare from version"
                    value={diffFromVersion ?? versions[Math.min(1, versions.length - 1)]!.version}
                    onChange={(e) => setDiffFromVersion(Number(e.target.value))}
                    className="rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[10px] text-slate-200"
                  >
                    {versions.map((v) => (
                      <option key={`from-${v.version}`} value={v.version}>
                        From v{v.version}
                      </option>
                    ))}
                  </select>
                  <span className="text-[10px] text-slate-500">→</span>
                  <select
                    aria-label="Compare to version"
                    value={diffToVersion ?? versions[0]!.version}
                    onChange={(e) => setDiffToVersion(Number(e.target.value))}
                    className="rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[10px] text-slate-200"
                  >
                    {versions.map((v) => (
                      <option key={`to-${v.version}`} value={v.version}>
                        To v{v.version}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      const fV = diffFromVersion ?? versions[Math.min(1, versions.length - 1)]!.version;
                      const tV = diffToVersion ?? versions[0]!.version;
                      void handleLoadDiff(fV, tV);
                    }}
                    className="inline-flex items-center gap-1 rounded bg-blue-600/30 px-2 py-0.5 text-[10px] font-semibold text-blue-200 hover:bg-blue-600/50"
                  >
                    <GitCompare className="h-3 w-3" /> Compare
                  </button>
                </>
              )}
              <button type="button" onClick={() => setActiveDrawer(null)} className="text-slate-400 hover:text-white text-xs">
                ✕
              </button>
            </div>
          </div>
          {loadingVersions ? (
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <RefreshCw className="h-3.5 w-3.5 animate-spin" /> Loading revisions…
            </div>
          ) : versions.length === 0 ? (
            <p className="text-xs text-slate-500">v{active.version} — Verified initial release</p>
          ) : (
            versions.map((v) => (
              <div key={`${v.version}-${v.createdAt}`} className="flex items-center justify-between gap-2 text-xs text-slate-300 border-b border-slate-800/60 pb-1">
                <span className="truncate">
                  <strong className="text-blue-300">v{v.version}</strong> · {v.changeNote}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[10px] text-slate-500 font-mono">{v.sha256.slice(0, 8)}</span>
                  {v.version !== active.version && (
                    <>
                      <button
                        type="button"
                        onClick={() => void handleLoadDiff(v.version, active.version)}
                        className="inline-flex items-center gap-0.5 rounded bg-blue-600/20 px-1.5 py-0.5 text-[10px] text-blue-300 hover:bg-blue-600/40"
                        title={`Compare v${v.version} to v${active.version}`}
                      >
                        <GitCompare className="h-2.5 w-2.5" /> Diff
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleRestoreVersion(v.version)}
                        className="inline-flex items-center gap-0.5 rounded bg-emerald-600/25 px-1.5 py-0.5 text-[10px] text-emerald-300 hover:bg-emerald-600/40"
                      >
                        <RotateCcw className="h-2.5 w-2.5" /> Restore
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))
          )}
          {diffResult && (
            <div className="rounded-lg border border-slate-700 bg-slate-950 p-2 font-mono text-[11px] space-y-0.5 max-h-40 overflow-y-auto">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400 pb-1 border-b border-slate-800">
                <span>
                  Diff v{diffResult.fromVersion} → v{diffResult.toVersion}
                  {diffResult.fromSha256 && diffResult.toSha256
                    ? ` (${diffResult.fromSha256.slice(0, 8)} → ${diffResult.toSha256.slice(0, 8)})`
                    : ""}
                </span>
                <span>
                  <span className="text-emerald-400">+{diffResult.addedLines}</span>{" "}
                  <span className="text-rose-400">-{diffResult.removedLines}</span>
                  {typeof diffResult.unchangedLines === "number" ? ` · =${diffResult.unchangedLines}` : ""}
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

      {/* Validation & Cross-Format Parity Inspector Drawer */}
      {showAudit && (
        <div className="border-b border-slate-800 bg-slate-900/95 px-4 py-3 max-h-72 overflow-y-auto space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" /> 5-Axis Validation & Cross-Format Parity Audit
            </span>
            <button type="button" onClick={() => setActiveDrawer(null)} className="text-slate-400 hover:text-white text-xs">
              ✕
            </button>
          </div>
          {loadingAudit ? (
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <RefreshCw className="h-3.5 w-3.5 animate-spin" /> Running structural, pagination, content & download verification…
            </div>
          ) : auditReport ? (
            <div className="space-y-2 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded px-2 py-0.5 text-[10px] font-bold ${auditReport.valid ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40" : "bg-rose-500/20 text-rose-300 border border-rose-500/40"}`}>
                  {auditReport.valid ? "VERIFIED VALID" : "AUDIT FAILED"}
                </span>
                <span className="font-mono text-[10px] text-slate-400">SHA-256: {auditReport.sha256.slice(0, 16)}…</span>
                <span className="text-[10px] text-slate-400">{(auditReport.sizeBytes / 1024).toFixed(1)} KB</span>
                {typeof auditReport.actualFormulaCount === "number" && (
                  <span className="text-[10px] text-emerald-300">{auditReport.actualFormulaCount} live formulas</span>
                )}
              </div>
              {auditReport.validationAxes && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {Object.entries(auditReport.validationAxes).map(([axis, info]) => (
                    <div key={axis} className="rounded border border-slate-800 bg-slate-950/70 p-2">
                      <div className="flex items-center justify-between text-[10px] font-semibold uppercase">
                        <span className="text-slate-300">{axis}</span>
                        <span className={info.status === "PASS" || info.status === "VERIFIED" ? "text-emerald-400" : "text-amber-300"}>
                          {info.status}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[10px] text-slate-400 leading-snug">{info.detail}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : null}
          {canonicalPairResult && (
            <div className="rounded-lg border border-cyan-800/60 bg-cyan-950/30 p-2.5 text-xs space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-cyan-200">
                  Canonical Single-Model Word + PDF Pair ({canonicalPairResult.parityReport?.valid ? "PARITY PASS" : canonicalPairResult.parityReport?.status || "CHECK PARITY"})
                </span>
              </div>
              {canonicalPairResult.parityReport && (
                <p className="text-[11px] text-slate-300">
                  {`DOCX ${canonicalPairResult.parityReport.docxWordCount ?? 0} words · PDF ${canonicalPairResult.parityReport.pdfWordCount ?? 0} words (${canonicalPairResult.parityReport.pdfPageCount ?? 0} pg) · overlap ${Math.round((canonicalPairResult.parityReport.wordOverlapRatio ?? 0) * 100)}%`}
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                {canonicalPairResult.docx && (
                  <button
                    type="button"
                    onClick={() =>
                      triggerBase64Download(
                        canonicalPairResult.docx!.fileName,
                        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                        canonicalPairResult.docx!.base64Content,
                      )
                    }
                    className="inline-flex items-center gap-1 rounded bg-blue-600/30 border border-blue-500/40 px-2 py-1 text-[11px] font-medium text-blue-200 hover:bg-blue-600/50"
                  >
                    <Download className="h-3 w-3" /> {canonicalPairResult.docx.fileName} ({(canonicalPairResult.docx.sizeBytes / 1024).toFixed(1)} KB)
                  </button>
                )}
                {canonicalPairResult.pdf && (
                  <button
                    type="button"
                    onClick={() =>
                      triggerBase64Download(
                        canonicalPairResult.pdf!.fileName,
                        "application/pdf",
                        canonicalPairResult.pdf!.base64Content,
                      )
                    }
                    className="inline-flex items-center gap-1 rounded bg-rose-600/30 border border-rose-500/40 px-2 py-1 text-[11px] font-medium text-rose-200 hover:bg-rose-600/50"
                  >
                    <Download className="h-3 w-3" /> {canonicalPairResult.pdf.fileName} ({(canonicalPairResult.pdf.sizeBytes / 1024).toFixed(1)} KB)
                  </button>
                )}
              </div>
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
                disabled={savingEdit}
                onClick={() => {
                  setEditDraft(sourceContent);
                  setRenameDraft(active.title);
                  setIsEditing(false);
                }}
                className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-700 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingEdit}
                onClick={() => void handleSaveEdit()}
                className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
              >
                {savingEdit ? "Saving & Rebuilding…" : "Save New Version & Rebuild Binary"}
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
        ) : active.format === "pdf" ? (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-300">
                <Eye className="h-3.5 w-3.5 text-cyan-400" />
                {previewMode === "studio" ? "Interactive PDF Studio Render" : "Canonical Extracted Text"}
              </span>
              <div className="inline-flex rounded-md border border-slate-700 bg-slate-950 p-0.5">
                <button
                  type="button"
                  onClick={() => setPreviewMode("studio")}
                  className={`rounded px-2 py-0.5 text-[11px] font-medium ${previewMode === "studio" ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white"}`}
                >
                  Studio PDF
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode("text")}
                  className={`rounded px-2 py-0.5 text-[11px] font-medium ${previewMode === "text" ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white"}`}
                >
                  Extracted Text
                </button>
              </div>
            </div>
            {previewMode === "studio" ? (
              <iframe
                title={`${active.title} PDF Studio`}
                src={`${active.previewUrl}?raw=1#view=FitH`}
                className="w-full h-[560px] rounded-xl border border-slate-700 bg-slate-950"
              />
            ) : (
              <div className="rounded-xl border border-slate-700 bg-white text-slate-900 p-6 shadow-inner">
                <div className="border-b-2 border-blue-700 pb-2 mb-4 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-blue-900">NOCTIS INTELLIGENCE</span>
                  <span className="text-[11px] text-slate-500">PDF Extracted Text</span>
                </div>
                <FormattedArtifactPreview text={previewText} />
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-xl border border-slate-700 bg-white text-slate-900 p-6 shadow-inner">
            <div className="border-b-2 border-blue-700 pb-2 mb-4 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-900">NOCTIS INTELLIGENCE</span>
              <span className="text-[11px] text-slate-500">{active.format.toUpperCase()} Preview</span>
            </div>
            {["json", "csv", "tsv", "xml", "yaml", "yml"].includes(active.format) ? (
              <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-slate-800">
                {previewText}
              </pre>
            ) : (
              <FormattedArtifactPreview text={previewText} />
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
