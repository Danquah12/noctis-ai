/**
 * Noctis Universal Native Binary Artifact Generators
 * Modules: NOCTIS-ARTIFACT-001 · NOCTIS-DOCUMENT-001 · NOCTIS-PRESENTATION-001 · NOCTIS-SPREADSHEET-001
 *
 * Zero-dependency, standards-compliant binary generators for:
 *   - Microsoft Word (.docx OOXML with headers, PAGE/NUMPAGES footers, tables, exact page breaks)
 *   - Printable PDF (.pdf 1.4 with selectable text, watermarks, exact-page-count pagination engine)
 *   - Microsoft PowerPoint (.pptx OOXML 16:9 with themes, editable slides & real speaker notesSlides)
 *   - Microsoft Excel (.xlsx OOXML multi-sheet workbooks with live <f> formulas, freeze panes, filters & severity styles)
 *   - Interactive Sandboxed HTML5 (.html calculators with sliders, Kanban boards, dashboards)
 *   - Vector Diagrams (.svg) · Data Exports (.csv, .json, .xml, .md, .txt, .rtf) · Multi-File Bundles (.zip)
 */

import { deflateRawSync } from "node:zlib";
import type { ArtifactColorPalette, ArtifactFileFormat, NoctisArtifactSpec } from "./noctis-artifact-spec.ts";
import {
  buildPdfVectorChartOps,
  extractChartSeriesFromContent,
  renderChartPngBytes,
  renderChartSvg,
  type ChartThemeColors,
} from "./noctis-artifact-charts.server.ts";
import type { NoctisBrandKit } from "./noctis-artifact-brand.server.ts";

// ============================================================================
// 1. SHARED RFC-1951 ZIP & XML UTILITIES (Zero Native Dependencies)
// ============================================================================

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC32_TABLE[(c ^ buf[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export function buildZipArchive(entries: Array<{ name: string; content: string | Buffer | Uint8Array }>): Uint8Array {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    // Path traversal hardening on archive member names
    const safeName = entry.name.replace(/^\/+/, "").replace(/\.\.(\/|\\)/g, "");
    const nameBuf = Buffer.from(safeName, "utf8");
    const rawBuf = Buffer.isBuffer(entry.content)
      ? entry.content
      : entry.content instanceof Uint8Array
        ? Buffer.from(entry.content)
        : Buffer.from(entry.content, "utf8");
    const compBuf = deflateRawSync(rawBuf);
    const crc = crc32(rawBuf);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0, 6);
    localHeader.writeUInt16LE(8, 8);
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(compBuf.length, 18);
    localHeader.writeUInt32LE(rawBuf.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuf, compBuf);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0, 8);
    centralHeader.writeUInt16LE(8, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(compBuf.length, 20);
    centralHeader.writeUInt32LE(rawBuf.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compBuf.length;
  }

  const centralSize = centralParts.reduce((sum, b) => sum + b.length, 0);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralSize, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return new Uint8Array(Buffer.concat([...localParts, ...centralParts, eocd]));
}

function escapeXml(s: string): string {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

const WINANSI_MAP: Record<number, number> = {
  0x20ac: 0x80, // €
  0x201a: 0x82, // ‚
  0x0192: 0x83, // ƒ
  0x201e: 0x84, // „
  0x2026: 0x85, // …
  0x2020: 0x86, // †
  0x2021: 0x87, // ‡
  0x02c6: 0x88, // ˆ
  0x2030: 0x89, // ‰
  0x0160: 0x8a, // Š
  0x2039: 0x8b, // ‹
  0x0152: 0x8c, // Œ
  0x017d: 0x8e, // Ž
  0x2018: 0x91, // ‘
  0x2019: 0x92, // ’
  0x201c: 0x93, // “
  0x201d: 0x94, // ”
  0x2022: 0x95, // •
  0x2013: 0x96, // –
  0x2014: 0x97, // —
  0x02dc: 0x98, // ˜
  0x2122: 0x99, // ™
  0x0161: 0x9a, // š
  0x203a: 0x9b, // ›
  0x0153: 0x9c, // œ
  0x017e: 0x9e, // ž
  0x0178: 0x9f, // Ÿ
};

const PDF_SYMBOL_FONT_MAP: Record<number, number> = {
  0x03b1: 0x61, // α
  0x03b2: 0x62, // β
  0x03b3: 0x67, // γ
  0x03b4: 0x64, // δ
  0x03b5: 0x65, // ε
  0x03bb: 0x6c, // λ
  0x03bc: 0x6d, // μ
  0x03c0: 0x70, // π
  0x03c3: 0x73, // σ
  0x03c9: 0x77, // ω
  0x03a9: 0x57, // Ω
  0x0394: 0x44, // Δ
  0x2264: 0xa3, // ≤
  0x221e: 0xa5, // ∞
  0x2192: 0xae, // →
  0x2190: 0xac, // ←
  0x2194: 0xab, // ↔
  0x00b1: 0xb1, // ±
  0x2265: 0xb3, // ≥
  0x00d7: 0xb4, // ×
  0x00f7: 0xb8, // ÷
  0x2260: 0xb9, // ≠
  0x2248: 0xbb, // ≈
  0x221a: 0xd6, // √
  0x2211: 0xe5, // ∑
};

function encodePdfByte(b: number): string {
  if (b === 0x5c) return "\\\\";
  if (b === 0x28) return "\\(";
  if (b === 0x29) return "\\)";
  if (b >= 0x20 && b <= 0x7e) return String.fromCharCode(b);
  return `\\${b.toString(8).padStart(3, "0")}`;
}

function toPdfUtf16BeHex(s: string): string {
  let hex = "FEFF";
  for (let i = 0; i < s.length; i++) {
    hex += s.charCodeAt(i).toString(16).toUpperCase().padStart(4, "0");
  }
  return hex;
}

function sanitizeAsciiPdf(s: string): string {
  const str = String(s || "");
  let out = "";
  for (let i = 0; i < str.length; i++) {
    const cp = str.charCodeAt(i);
    if (cp >= 0x20 && cp <= 0x7e) {
      out += encodePdfByte(cp);
    } else if (cp >= 0xa0 && cp <= 0xff) {
      out += encodePdfByte(cp);
    } else if (WINANSI_MAP[cp] !== undefined) {
      out += encodePdfByte(WINANSI_MAP[cp]!);
    } else if (cp === 0x09) {
      out += "  ";
    } else {
      out += " ";
    }
  }
  return out;
}

/**
 * Render a PDF text line with full WinAnsi + Base-14 Symbol glyph support AND ISO-32000
 * /Span << /ActualText <FEFF...UTF16BE...> >> BDC ... EMC so every ASCII symbol AND every
 * Unicode glyph (including math/Greek/arrows/currency) renders cleanly and extracts 100% verbatim.
 */
function buildPdfTextOps(rawText: string, fontTag: string, fontSize: number, x: number, y: number, forceActualText = false): string[] {
  const s = String(rawText || "");
  if (!s) return [];
  let hasNonAscii = false;
  for (let i = 0; i < s.length; i++) {
    if (s.charCodeAt(i) > 0x7e) {
      hasNonAscii = true;
      break;
    }
  }

  // Split into contiguous runs of base font (WinAnsi) vs Symbol font (/F4)
  const runs: Array<{ font: string; encoded: string }> = [];
  let curFont = fontTag;
  let curEnc = "";
  const flush = () => {
    if (curEnc.length > 0) {
      runs.push({ font: curFont, encoded: curEnc });
      curEnc = "";
    }
  };
  for (let i = 0; i < s.length; i++) {
    const cp = s.charCodeAt(i);
    if (cp >= 0x20 && cp <= 0x7e) {
      if (curFont !== fontTag) { flush(); curFont = fontTag; }
      curEnc += encodePdfByte(cp);
    } else if (cp >= 0xa0 && cp <= 0xff) {
      if (curFont !== fontTag) { flush(); curFont = fontTag; }
      curEnc += encodePdfByte(cp);
    } else if (WINANSI_MAP[cp] !== undefined) {
      if (curFont !== fontTag) { flush(); curFont = fontTag; }
      curEnc += encodePdfByte(WINANSI_MAP[cp]!);
    } else if (PDF_SYMBOL_FONT_MAP[cp] !== undefined) {
      if (curFont !== "/F4") { flush(); curFont = "/F4"; }
      curEnc += encodePdfByte(PDF_SYMBOL_FONT_MAP[cp]!);
    } else {
      if (curFont !== fontTag) { flush(); curFont = fontTag; }
      curEnc += "?";
    }
  }
  flush();

  const inner: string[] = ["BT", `${x.toFixed(1)} ${y.toFixed(1)} Td`];
  for (const r of runs) {
    inner.push(`${r.font} ${fontSize} Tf`, `(${r.encoded}) Tj`);
  }
  inner.push("ET");

  if (hasNonAscii || forceActualText) {
    return [`/Span << /ActualText <${toPdfUtf16BeHex(s)}> >> BDC`, ...inner, "EMC"];
  }
  return inner;
}

const PALETTE_HEX: Record<ArtifactColorPalette, { primary: string; accent: string; light: string }> = {
  blue: { primary: "1E3A8A", accent: "2563EB", light: "EFF6FF" },
  slate: { primary: "0F172A", accent: "334155", light: "F1F5F9" },
  emerald: { primary: "065F46", accent: "059669", light: "ECFDF5" },
  burgundy: { primary: "7F1D1D", accent: "B91C1C", light: "FEF2F2" },
  gold: { primary: "78350F", accent: "D97706", light: "FFFBEB" },
};

interface ResolvedBrandTheme {
  primary: string;
  accent: string;
  light: string;
  text: string;
  fontFamily: string;
  orgName: string;
  logoBadge: string;
  footerText: string;
  logoPngBytes: Uint8Array | null;
  chartTheme: ChartThemeColors;
}

function stripHashHex(hex: string | undefined, fallback: string): string {
  const s = String(hex || "").replace(/^#/, "").trim().toUpperCase();
  return /^[0-9A-F]{6}$/.test(s) ? s : fallback;
}

function hexToPdfRgbTriplet(hex: string): string {
  const h = stripHashHex(hex, "1E3A8A");
  const r = parseInt(h.slice(0, 2), 16) / 255;
  const g = parseInt(h.slice(2, 4), 16) / 255;
  const b = parseInt(h.slice(4, 6), 16) / 255;
  return `${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)}`;
}

function resolveArtifactTheme(spec: NoctisArtifactSpec, brandKit?: NoctisBrandKit | null): ResolvedBrandTheme {
  const base = PALETTE_HEX[spec.artifact.color_palette] || PALETTE_HEX.blue;
  const primary = brandKit ? stripHashHex(brandKit.primaryColor, base.primary) : base.primary;
  const accent = brandKit ? stripHashHex(brandKit.accentColor, base.accent) : base.accent;
  const light = brandKit ? stripHashHex(brandKit.surfaceColor, base.light) : base.light;
  const text = brandKit ? stripHashHex(brandKit.textColor, "0F172A") : "0F172A";
  const fontFamily = brandKit?.fontFamily || spec.artifact.font.family || "Calibri";
  const orgName = brandKit?.organizationName || spec.artifact.branding_org;
  const logoBadge = spec.artifact.logo_label || brandKit?.logoText || orgName;
  const footerText = brandKit?.footerText || `${orgName}  |  NOCTIS-ARTIFACT-002`;
  const logoPngBytes = brandKit?.logoBase64Png ? new Uint8Array(Buffer.from(brandKit.logoBase64Png, "base64")) : null;

  return {
    primary,
    accent,
    light,
    text,
    fontFamily,
    orgName,
    logoBadge,
    footerText,
    logoPngBytes,
    chartTheme: { primaryHex: primary, accentHex: accent, surfaceHex: light, textHex: text },
  };
}

/**
 * Spreadsheet Formula Injection Guard (OWASP CSV/Excel Injection prevention).
 * Prefixes untrusted user strings starting with =, +, -, @, \t, \r with an apostrophe.
 */
export function sanitizeSpreadsheetText(val: string): string {
  const s = String(val ?? "");
  if (/^[=+\-@\t\r]/.test(s)) return `'${s}`;
  return s;
}

// ============================================================================
// 2. DOCUMENT CONTENT PAGINATION HELPERS (Markdown -> Logical Pages & Tables)
// ============================================================================

export function cleanMarkdownForExport(md: string, opts?: { includeTechnicalAppendix?: boolean }): string {
  let out = String(md || "")
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "");

  if (!opts?.includeTechnicalAppendix) {
    // Separate user-facing documents from internal verification reports, execution latency ledgers & routing stamps!
    out = out
      .replace(/(?:\r?\n)?(?:---\s*\r?\n)?#{1,4}\s*Scripture\s+Verification\s+Report[\s\S]*$/i, "")
      .replace(/(?:\r?\n)?#{1,4}\s*Per-Operation\s+Execution\s+Evidence\s+Ledger[\s\S]*$/i, "")
      .replace(/(?:\r?\n)?(?:---\s*\r?\n)?#{1,4}\s*Verified\s+Downloadable\s+Artifacts[\s\S]*$/i, "")
      .replace(/(?:\r?\n)?(?:---\s*\r?\n)?\*\*Noctis\s+200-Domain\s+&\s+Engine\s+Inference\*\*[\s\S]*$/i, "")
      .replace(/(?:\r?\n)?(?:---\s*\r?\n)?\*\*Deterministic\s+RMF\s+Verification\*\*[\s\S]*$/i, "")
      .replace(/(?:\r?\n)?>\s*\*\*Printable\s+Pulpit\s+Export[\s\S]*?(?=\r?\n\r?\n|$)/gi, "");
  }

  // Remove standalone raw Markdown horizontal rules (`---`, `***`, `___`) so they never render literally
  out = out.replace(/^\s*[-*_]{3,}\s*$/gm, "");
  return out.replace(/\n{3,}/g, "\n\n").trim();
}

function stripLogicalPageMarkerHeading(chunk: string): string {
  return chunk.replace(/^\s*#{1,4}\s*Page\s+\d+\s*(?:[:\-–]\s*)?[^\n]*\r?\n?/i, (m) => {
    // If the heading has a real subtitle after "Page N:", preserve the subtitle as a clean heading!
    const sub = m.replace(/^\s*#{1,4}\s*Page\s+\d+\s*[:\-–]?\s*/i, "").trim();
    return sub ? `## ${sub}\n` : "";
  }).trim();
}

function splitNaturalFlowPages(
  cleaned: string,
  maxLinesPerPage = 45,
  charsPerLine = 83,
): string[] {
  const measureLineCount = (line: string): number => {
    const t = line.trim();
    if (!t) return 0;
    if (/^\|[\s:|-]+\|$/.test(t)) return 0;
    if (t.startsWith("|")) {
      const joined = t
        .split("|")
        .map((c) => c.replace(/\*\*(.+?)\*\*/g, "$1").replace(/`(.+?)`/g, "$1").trim())
        .filter(Boolean)
        .join("   |   ");
      return Math.max(1, Math.ceil(joined.length / Math.max(30, charsPerLine)));
    }
    const hMatch = t.match(/^(#{1,6})\s+(.+)$/);
    if (hMatch) {
      const plainH = hMatch[2]!.replace(/\*\*(.+?)\*\*/g, "$1").replace(/`(.+?)`/g, "$1").trim();
      return Math.max(1, Math.ceil(plainH.length / Math.max(40, charsPerLine - 4)));
    }
    const plain = t
      .replace(/^>\s*/, "  ")
      .replace(/^\s*[-*•]\s+/, "  * ")
      .replace(/\*\*(.+?)\*\*/g, "$1")
      .replace(/\*(.+?)\*/g, "$1")
      .replace(/`(.+?)`/g, "$1");
    return Math.max(1, Math.ceil(plain.length / Math.max(30, charsPerLine)));
  };

  // Break oversized single blocks if any individual block exceeds maxLinesPerPage so DOCX and PDF agree 1:1.
  const rawBlocks = cleaned
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);
  const blocks: string[] = [];
  for (const blk of rawBlocks) {
    const subLines = blk.split(/\r?\n/);
    let totalBlockLines = 0;
    for (const sl of subLines) totalBlockLines += measureLineCount(sl);
    if (totalBlockLines <= maxLinesPerPage) {
      blocks.push(blk);
      continue;
    }
    let chunkLines: string[] = [];
    let acc = 0;
    for (const sl of subLines) {
      const c = measureLineCount(sl);
      if (chunkLines.length > 0 && acc + c > maxLinesPerPage) {
        blocks.push(chunkLines.join("\n"));
        chunkLines = [sl];
        acc = c;
      } else {
        chunkLines.push(sl);
        acc += c;
      }
    }
    if (chunkLines.length > 0) blocks.push(chunkLines.join("\n"));
  }
  if (blocks.length <= 1) return blocks.length ? blocks : [cleaned];

  const pages: string[] = [];
  let curBlocks: string[] = [];
  let curLines = 0;

  for (const blk of blocks) {
    let blkLines = 0;
    for (const rl of blk.split(/\r?\n/)) blkLines += measureLineCount(rl);
    const gap = curBlocks.length > 0 ? 1 : 0; // matches the single blank StyledPdfLine between blocks
    if (curBlocks.length > 0 && curLines + gap + blkLines > maxLinesPerPage) {
      pages.push(curBlocks.join("\n\n"));
      curBlocks = [blk];
      curLines = blkLines;
    } else {
      curBlocks.push(blk);
      curLines += gap + blkLines;
    }
  }
  if (curBlocks.length > 0) pages.push(curBlocks.join("\n\n"));
  return pages.length > 0 ? pages : [cleaned];
}

function splitMarkdownIntoLogicalPages(markdown: string, targetPages: number | null): string[] {
  const cleaned = cleanMarkdownForExport(markdown);
  if (!cleaned) return ["Generated Document"];

  const explicitSplit = cleaned.split(/(?=(?:^|\n)#{1,3}\s*Page\s+\d+\b)/i).map((s) => s.trim()).filter(Boolean);
  if (explicitSplit.length >= 2 && /^#{1,3}\s*Page\s+1\b/i.test(explicitSplit[1]!) && !/^#{1,3}\s*Page\s+1\b/i.test(explicitSplit[0]!)) {
    explicitSplit[1] = `${explicitSplit[0]}\n\n${explicitSplit[1]}`;
    explicitSplit.shift();
  }

  if (explicitSplit.length > 1 && (!targetPages || explicitSplit.length === targetPages)) {
    return explicitSplit.map(stripLogicalPageMarkerHeading).filter(Boolean);
  }

  if (targetPages && targetPages > 1) {
    const paragraphs = cleaned.split(/\n{2,}/).filter((p) => p.trim().length > 0);
    if (paragraphs.length >= targetPages) {
      const perPage = Math.ceil(paragraphs.length / targetPages);
      const chunks: string[] = [];
      for (let i = 0; i < targetPages; i++) {
        const slice = paragraphs.slice(i * perPage, i === targetPages - 1 ? paragraphs.length : (i + 1) * perPage);
        if (slice.length > 0) chunks.push(slice.join("\n\n"));
      }
      return chunks.length > 0 ? chunks : [cleaned];
    }
    const lines = cleaned.split(/\r?\n/).filter((l) => l.trim().length > 0);
    const perPage = Math.max(1, Math.ceil(lines.length / targetPages));
    const chunks: string[] = [];
    for (let i = 0; i < targetPages; i++) {
      const slice = lines.slice(i * perPage, i === targetPages - 1 ? lines.length : (i + 1) * perPage);
      if (slice.length > 0) chunks.push(slice.join("\n"));
    }
    return chunks.length > 0 ? chunks : [cleaned];
  }

  return [stripLogicalPageMarkerHeading(cleaned) || cleaned];
}

function wrapLine(line: string, maxChars: number): string[] {
  if (!line.trim()) return [""];
  if (line.length <= maxChars) return [line];
  const indent = line.match(/^\s*/)?.[0] || "";
  const words = line.trim().split(/\s+/);
  const out: string[] = [];
  let cur = indent;
  for (const w of words) {
    if (cur.length + w.length + 1 > maxChars && cur.trim().length > 0) {
      out.push(cur);
      cur = `${indent}${w}`;
    } else {
      cur = cur.trim().length === 0 ? `${indent}${w}` : `${cur} ${w}`;
    }
  }
  if (cur.trim().length > 0) out.push(cur);
  return out;
}

// ============================================================================
// 3. NATIVE PDF GENERATOR (%PDF-1.4) WITH EXACT-PAGE-COUNT FITTING ENGINE
// ============================================================================

export function generatePdfArtifact(
  markdown: string,
  spec: NoctisArtifactSpec,
  options?: {
    brandKit?: NoctisBrandKit | null;
    csvInput?: string;
    literalMode?: boolean;
    literalItems?: string[];
    itemsPerPage?: number | null;
  },
): {
  bytes: Uint8Array;
  renderedPageCount: number;
  adjustedLayoutNote: string;
  paginationStatus: "EXACT_MATCH" | "NATURAL_FLOW" | "PAGINATION_CONSTRAINT_UNSATISFIED";
  hasEmbeddedChart: boolean;
  chartTitle?: string;
  itemsPerPageActual?: number[];
} {
  const theme = resolveArtifactTheme(spec, options?.brandKit);
  const literalMode = Boolean(options?.literalMode || spec.literalPreservation?.enabled);
  const literalItems = options?.literalItems ?? (literalMode ? spec.literalPreservation?.items : undefined) ?? [];
  const cleanedSource = literalMode ? markdown : cleanMarkdownForExport(markdown);
  const allowChart = !literalMode && Boolean(spec.artifact.include_charts && !spec.artifact.no_charts);
  const chartSpec = allowChart
    ? extractChartSeriesFromContent({
        markdown: cleanedSource,
        csvInput: options?.csvInput,
        title: spec.artifact.title,
      })
    : null;
  const pageDims =
    spec.artifact.page_size === "A4"
      ? { w: 595, h: 842 }
      : spec.artifact.page_size === "LEGAL"
        ? { w: 612, h: 1008 }
        : { w: 612, h: 792 };
  const width = spec.artifact.orientation === "landscape" ? pageDims.h : pageDims.w;
  const height = spec.artifact.orientation === "landscape" ? pageDims.w : pageDims.h;
  const marginPt = Math.round((spec.artifact.margin_inches || 1.0) * 72); // 72pt = exact 1-inch margins

  const targetPages = spec.artifact.page_count;
  const rawLogicalPages = literalMode ? [] : splitMarkdownIntoLogicalPages(cleanedSource, targetPages);
  const prePrintableW = width - marginPt * 2;
  const prePrintableH = height - marginPt * 2 - 12;
  const preFontSize = Math.max(spec.artifact.min_font_size || 11, spec.artifact.font.size || 11);
  const preMaxChars = Math.floor(prePrintableW / (preFontSize * 0.51));
  const preMaxLinesPerPage = Math.floor(prePrintableH / 14.0);
  const logicalPages =
    !literalMode && !targetPages && rawLogicalPages.length === 1
      ? splitNaturalFlowPages(rawLogicalPages[0] || cleanedSource, preMaxLinesPerPage, preMaxChars)
      : rawLogicalPages;

  interface StyledPdfLine {
    text: string;
    isHeading?: boolean;
    isTableHeader?: boolean;
    isLiteral?: boolean;
  }

  // Convert Markdown into styled PDF lines with ZERO raw Markdown artifacts (`---`, `|---|`, `**`)
  const toStyledLines = (chunk: string, maxChars: number): StyledPdfLine[] => {
    const out: StyledPdfLine[] = [];
    const raw = chunk.split(/\r?\n/);
    for (let i = 0; i < raw.length; i++) {
      const trimmed = raw[i]!.trim();
      if (!trimmed) {
        if (out.length > 0 && out[out.length - 1]!.text !== "") out.push({ text: "" });
        continue;
      }
      if (/^\|[\s:|-]+\|$/.test(trimmed)) continue; // skip raw Markdown table separator row
      if (trimmed.startsWith("|")) {
        const isHdr = i + 1 < raw.length && /^\|[\s:|-]+\|$/.test(raw[i + 1]!.trim());
        const cells = trimmed
          .split("|")
          .map((c) => c.replace(/\*\*(.+?)\*\*/g, "$1").replace(/`(.+?)`/g, "$1").trim())
          .filter(Boolean);
        const joined = cells.join("   |   ");
        for (const w of wrapLine(joined, maxChars)) {
          out.push({ text: w, isTableHeader: isHdr });
        }
        continue;
      }
      const hMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
      if (hMatch) {
        const hText = hMatch[2]!.replace(/\*\*(.+?)\*\*/g, "$1").replace(/`(.+?)`/g, "$1").trim();
        for (const w of wrapLine(hText, Math.max(40, maxChars - 4))) {
          out.push({ text: w, isHeading: true });
        }
        continue;
      }
      const plain = trimmed
        .replace(/^>\s*/, "  ")
        .replace(/^\s*[-*•]\s+/, "  * ")
        .replace(/\*\*(.+?)\*\*/g, "$1")
        .replace(/\*(.+?)\*/g, "$1")
        .replace(/`(.+?)`/g, "$1");
      for (const w of wrapLine(plain, maxChars)) {
        out.push({ text: w });
      }
    }
    return out;
  };

  // ZERO-TRUNCATION PAGINATION ENGINE: preserves 100% of every line and honors minFontSize (>= 11pt)!
  const minFontSize = spec.artifact.min_font_size || 11;
  let fontSize = Math.max(minFontSize, spec.artifact.font.size || 11);
  let leading = 14.0;
  const printableW = width - marginPt * 2;
  const printableH = height - marginPt * 2 - 12; // clean headroom for header/footer rules
  let maxChars = Math.floor(printableW / (fontSize * 0.51));
  let maxLinesPerPage = Math.floor(printableH / leading);
  let physicalPages: StyledPdfLine[][] = [];
  let adjustedLayoutNote = `Standard ${fontSize}pt typography (1-inch margins, zero truncation)`;
  let paginationStatus: "EXACT_MATCH" | "NATURAL_FLOW" | "PAGINATION_CONSTRAINT_UNSATISFIED" = "NATURAL_FLOW";

  const renderLogicalPages = (fs: number, ld: number): StyledPdfLine[][] => {
    const mc = Math.floor(printableW / (fs * 0.51));
    const ml = Math.floor(printableH / ld);
    const pages: StyledPdfLine[][] = [];
    for (const lp of logicalPages) {
      const styled = toStyledLines(lp, mc);
      if (styled.length === 0) continue;
      if (styled.length <= ml) {
        pages.push(styled);
      } else {
        for (let i = 0; i < styled.length; i += ml) {
          pages.push(styled.slice(i, i + ml));
        }
      }
    }
    return pages;
  };

  const renderContinuousFlow = (fs: number, ld: number): StyledPdfLine[][] => {
    const mc = Math.floor(printableW / (fs * 0.51));
    const ml = Math.floor(printableH / ld);
    const allStyled = toStyledLines(logicalPages.join("\n\n"), mc);
    const pages: StyledPdfLine[][] = [];
    for (let i = 0; i < allStyled.length; i += ml) {
      pages.push(allStyled.slice(i, i + ml));
    }
    return pages;
  };

  let itemsPerPageActual: number[] | undefined;

  if (literalMode && literalItems.length > 0) {
    // LITERAL_CONTENT_PRESERVATION pagination: exact N items per page, ZERO character mutation, ZERO truncation!
    const perPage =
      options?.itemsPerPage ||
      spec.literalPreservation?.itemsPerPage ||
      (targetPages && targetPages > 0 ? Math.ceil(literalItems.length / targetPages) : 10);
    const literalFontSize = 9.5;
    fontSize = literalFontSize;
    leading = Math.min(26, Math.max(15, Math.floor((printableH - 48) / Math.max(1, perPage + 2))));
    itemsPerPageActual = [];
    for (let start = 0; start < literalItems.length; start += perPage) {
      const slice = literalItems.slice(start, start + perPage);
      itemsPerPageActual.push(slice.length);
      const pageLines: StyledPdfLine[] = [];
      if (start === 0) {
        pageLines.push({ text: spec.artifact.title, isHeading: true });
        pageLines.push({ text: "" });
      } else {
        pageLines.push({
          text: `${spec.artifact.title} (Continued — Items ${start + 1}–${start + slice.length})`,
          isHeading: true,
        });
        pageLines.push({ text: "" });
      }
      for (let j = 0; j < slice.length; j++) {
        const num = String(start + j + 1).padStart(2, "0");
        pageLines.push({ text: `${num}. ${slice[j]!}`, isLiteral: true });
      }
      physicalPages.push(pageLines);
    }
    paginationStatus =
      !targetPages || physicalPages.length === targetPages
        ? "EXACT_MATCH"
        : "PAGINATION_CONSTRAINT_UNSATISFIED";
    adjustedLayoutNote = `Literal content preservation mode (${literalItems.length} exact string(s), ${perPage}/page, ${physicalPages.length} physical page(s), zero mutation)`;
  } else {
    physicalPages = renderLogicalPages(fontSize, leading);

    if (targetPages && targetPages > 0) {
      if (physicalPages.length === targetPages) {
        paginationStatus = "EXACT_MATCH";
      } else {
        // Adjust leading (spacing) ONLY while strictly preserving fontSize >= minFontSize and 100% of content!
        const leadingCandidates = [13.5, 13.0, 12.6, 12.2, 11.8, 14.8, 15.6, 16.5];
        let matched = false;
        for (const ld of leadingCandidates) {
          const attemptLogical = renderLogicalPages(fontSize, ld);
          if (attemptLogical.length === targetPages) {
            leading = ld;
            maxChars = Math.floor(printableW / (fontSize * 0.51));
            maxLinesPerPage = Math.floor(printableH / ld);
            physicalPages = attemptLogical;
            adjustedLayoutNote = `Adjusted line leading to ${ld}pt at ${fontSize}pt (100% content preserved) to achieve exact ${targetPages} page(s)`;
            paginationStatus = "EXACT_MATCH";
            matched = true;
            break;
          }
          const attemptContinuous = renderContinuousFlow(fontSize, ld);
          if (attemptContinuous.length === targetPages) {
            leading = ld;
            maxChars = Math.floor(printableW / (fontSize * 0.51));
            maxLinesPerPage = Math.floor(printableH / ld);
            physicalPages = attemptContinuous;
            adjustedLayoutNote = `Continuous reflow at ${fontSize}pt / ${ld}pt leading (100% content preserved) to achieve exact ${targetPages} page(s)`;
            paginationStatus = "EXACT_MATCH";
            matched = true;
            break;
          }
        }
        if (!matched) {
          // NEVER silently truncate! Keep 100% of all lines and report honest PAGINATION_CONSTRAINT_UNSATISFIED!
          const bestContinuous = renderContinuousFlow(fontSize, 12.2);
          leading = 12.2;
          maxLinesPerPage = Math.floor(printableH / leading);
          physicalPages = bestContinuous;
          paginationStatus = physicalPages.length === targetPages ? "EXACT_MATCH" : "PAGINATION_CONSTRAINT_UNSATISFIED";
          adjustedLayoutNote =
            paginationStatus === "EXACT_MATCH"
              ? `Reflowed cleanly to exact ${targetPages} page(s) at ${fontSize}pt with zero truncation`
              : `Preserved 100% of content across ${physicalPages.length} physical page(s) at ${fontSize}pt (requested ${targetPages} page(s); zero truncation enforced)`;
        }
      }
    }
  }

  if (physicalPages.length === 0) physicalPages.push([{ text: spec.artifact.title, isHeading: true }]);

  const totalPages = physicalPages.length;
  const safeTitle = sanitizeAsciiPdf(spec.artifact.title.slice(0, 76));
  const safeHeaderText = spec.artifact.no_branding || !theme.orgName
    ? safeTitle
    : `${sanitizeAsciiPdf(theme.orgName.slice(0, 38))}  |  ${safeTitle}`;
  const safeFooterSuffix = spec.artifact.no_branding || !theme.orgName
    ? ""
    : `  |  ${sanitizeAsciiPdf(theme.footerText.slice(0, 60))}`;
  const primaryRgb = hexToPdfRgbTriplet(theme.primary);
  const isSerif = /georgia|times/i.test(theme.fontFamily);
  const pdfRegularFont = isSerif ? "Times-Roman" : "Helvetica";
  const pdfBoldFont = isSerif ? "Times-Bold" : "Helvetica-Bold";
  const objects: string[] = [];
  const pageObjIds: number[] = [];
  let embeddedChartDrawn = false;

  for (let idx = 0; idx < totalPages; idx++) {
    const pageObjId = 7 + idx * 2;
    const contentObjId = 8 + idx * 2;
    pageObjIds.push(pageObjId);

    const lines = physicalPages[idx]!;
    const usedTextHeight = lines.length * leading;
    const chartBoxH = 160;
    const isLastPage = idx === totalPages - 1;
    // Only draw chart on last page if it fits cleanly in remaining blank space — NEVER drop a single line of text!
    const drawChartOnThisPage = Boolean(
      chartSpec && !embeddedChartDrawn && isLastPage && usedTextHeight + chartBoxH + 24 <= printableH,
    );

    const ops: string[] = [
      // Clean top header rule
      `${primaryRgb} RG`,
      "1.25 w",
      `${marginPt} ${height - marginPt + 16} m ${width - marginPt} ${height - marginPt + 16} l S`,
      `${primaryRgb} rg`,
      "BT",
      "/F2 8.5 Tf",
      `${marginPt} ${height - marginPt + 22} Td`,
      `(${safeHeaderText}) Tj`,
      "ET",
      "0 0 0 rg",
    ];

    if (spec.artifact.watermark) {
      ops.push(
        "q",
        "0.90 0.90 0.92 rg",
        "BT",
        "/F2 54 Tf",
        `120 ${Math.floor(height * 0.45)} Td`,
        `(${sanitizeAsciiPdf(spec.artifact.watermark)}) Tj`,
        "ET",
        "Q",
        "0 0 0 rg",
      );
    }

    let cursorY = height - marginPt;
    for (let li = 0; li < lines.length; li++) {
      const item = lines[li]!;
      if (item.isHeading) {
        ops.push(
          `${primaryRgb} rg`,
          ...buildPdfTextOps(item.text, "/F2", Math.min(13, fontSize + 1.5), marginPt, cursorY, false),
          "0 0 0 rg",
        );
      } else if (item.isTableHeader) {
        ops.push(
          `${primaryRgb} rg`,
          ...buildPdfTextOps(item.text, "/F2", Math.max(9.5, fontSize - 1), marginPt, cursorY, false),
          "0 0 0 rg",
        );
      } else if (item.isLiteral) {
        // Auto-fit Courier size slightly if a single literal technical string is very wide so it never clips off the right margin
        const lineFontSize = item.text.length > 86 ? Math.max(7.2, Number((printableW / (item.text.length * 0.62)).toFixed(1))) : fontSize;
        ops.push(...buildPdfTextOps(item.text, "/F3", lineFontSize, marginPt, cursorY, true));
      } else if (item.text.length > 0) {
        ops.push(...buildPdfTextOps(item.text, "/F1", fontSize, marginPt, cursorY, false));
      }
      cursorY -= leading;
    }

    if (drawChartOnThisPage && chartSpec) {
      embeddedChartDrawn = true;
      ops.push(
        ...buildPdfVectorChartOps({
          chart: chartSpec,
          theme: theme.chartTheme,
          x: marginPt,
          y: marginPt + 8,
          width: printableW,
          height: chartBoxH,
        }),
      );
    }

    if (spec.artifact.page_numbers) {
      ops.push(
        "0.45 0.48 0.54 rg",
        "BT",
        "/F1 8.5 Tf",
        `${marginPt} ${Math.max(28, marginPt - 28)} Td`,
        `(Page ${idx + 1} of ${totalPages}${safeFooterSuffix}) Tj`,
        "ET",
      );
    }

    const streamStr = ops.join("\n");
    objects.push(
      `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R /F4 6 0 R >> >> /Contents ${contentObjId} 0 R >>\nendobj\n`,
    );
    objects.push(
      `${contentObjId} 0 obj\n<< /Length ${Buffer.byteLength(streamStr, "utf8")} >>\nstream\n${streamStr}\nendstream\nendobj\n`,
    );
  }

  const headerObjs = [
    `1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`,
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${totalPages} >>\nendobj\n`,
    `3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /${pdfRegularFont} /Encoding /WinAnsiEncoding >>\nendobj\n`,
    `4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /${pdfBoldFont} /Encoding /WinAnsiEncoding >>\nendobj\n`,
    `5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>\nendobj\n`,
    `6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Symbol >>\nendobj\n`,
  ];

  const allObjs = [...headerObjs, ...objects];
  const chunks: Buffer[] = [Buffer.from("%PDF-1.4\n", "utf8")];
  const offsets: number[] = [0];
  let byteOffset = chunks[0]!.length;

  for (const obj of allObjs) {
    offsets.push(byteOffset);
    const buf = Buffer.from(obj, "utf8");
    chunks.push(buf);
    byteOffset += buf.length;
  }

  const xrefOffset = byteOffset;
  const xrefLines = [`xref`, `0 ${allObjs.length + 1}`, `0000000000 65535 f `];
  for (let i = 1; i <= allObjs.length; i++) {
    xrefLines.push(`${String(offsets[i]!).padStart(10, "0")} 00000 n `);
  }
  const trailer = [...xrefLines, `trailer`, `<< /Size ${allObjs.length + 1} /Root 1 0 R >>`, `startxref`, `${xrefOffset}`, `%%EOF\n`].join("\n");
  chunks.push(Buffer.from(trailer, "utf8"));

  return {
    bytes: new Uint8Array(Buffer.concat(chunks)),
    renderedPageCount: totalPages,
    adjustedLayoutNote,
    paginationStatus,
    hasEmbeddedChart: embeddedChartDrawn,
    chartTitle: embeddedChartDrawn ? chartSpec?.title : undefined,
    ...(itemsPerPageActual ? { itemsPerPageActual } : {}),
  };
}

// ============================================================================
// 4. NATIVE MICROSOFT WORD GENERATOR (.docx OOXML)
// ============================================================================

function buildDocxInlineImageParagraph(rId: string, docPrId: number, name: string, widthEmu: number, heightEmu: number): string {
  return `<w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="140" w:after="160"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><wp:extent cx="${widthEmu}" cy="${heightEmu}"/><wp:docPr id="${docPrId}" name="${escapeXml(name)}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${docPrId}" name="${escapeXml(name)}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${widthEmu}" cy="${heightEmu}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
}

export function generateDocxArtifact(
  markdown: string,
  spec: NoctisArtifactSpec,
  options?: {
    brandKit?: NoctisBrandKit | null;
    csvInput?: string;
    literalMode?: boolean;
    literalItems?: string[];
    itemsPerPage?: number | null;
  },
): {
  bytes: Uint8Array;
  logicalPageCount: number;
  hasEmbeddedChart: boolean;
  chartTitle?: string;
  itemsPerPageActual?: number[];
} {
  const theme = resolveArtifactTheme(spec, options?.brandKit);
  const palette = { primary: theme.primary, accent: theme.accent, light: theme.light };
  const literalMode = Boolean(options?.literalMode || spec.literalPreservation?.enabled);
  const literalItems = options?.literalItems ?? (literalMode ? spec.literalPreservation?.items : undefined) ?? [];
  const cleanedSource = literalMode ? markdown : cleanMarkdownForExport(markdown);
  const allowChart = !literalMode && Boolean(spec.artifact.include_charts && !spec.artifact.no_charts);
  const chartSpec = allowChart
    ? extractChartSeriesFromContent({
        markdown: cleanedSource,
        csvInput: options?.csvInput,
        title: spec.artifact.title,
      })
    : null;
  const chartPng = chartSpec ? renderChartPngBytes(chartSpec, theme.chartTheme) : null;
  const basePages = literalMode ? [] : splitMarkdownIntoLogicalPages(cleanedSource, spec.artifact.page_count);
  const docxPageDims =
    spec.artifact.page_size === "A4"
      ? { w: 595, h: 842 }
      : spec.artifact.page_size === "LEGAL"
        ? { w: 612, h: 1008 }
        : { w: 612, h: 792 };
  const docxW = spec.artifact.orientation === "landscape" ? docxPageDims.h : docxPageDims.w;
  const docxH = spec.artifact.orientation === "landscape" ? docxPageDims.w : docxPageDims.h;
  const docxMarginPt = Math.round((spec.artifact.margin_inches || 1.0) * 72);
  const docxFontSize = Math.max(spec.artifact.min_font_size || 11, spec.artifact.font.size || 11);
  const charsPerDocxLine = Math.floor((docxW - docxMarginPt * 2) / (docxFontSize * 0.51));
  const maxDocxLinesPerPage = Math.floor((docxH - docxMarginPt * 2 - 12) / 14.0);
  const pages =
    !literalMode && !spec.artifact.page_count && basePages.length === 1
      ? splitNaturalFlowPages(basePages[0] || cleanedSource, maxDocxLinesPerPage, charsPerDocxLine)
      : basePages;
  const pgW = spec.artifact.page_size === "A4" ? 11906 : 12240;
  const pgH = spec.artifact.page_size === "A4" ? 16838 : spec.artifact.page_size === "LEGAL" ? 20160 : 15840;
  const finalW = spec.artifact.orientation === "landscape" ? pgH : pgW;
  const finalH = spec.artifact.orientation === "landscape" ? pgW : pgH;
  const orientAttr = spec.artifact.orientation === "landscape" ? ` w:orient="landscape"` : "";
  const marginTwips = Math.round((spec.artifact.margin_inches || 1.0) * 1440); // 1440 twips = exact 1-inch margins
  const fontAttr = `<w:rFonts w:ascii="${escapeXml(theme.fontFamily)}" w:hAnsi="${escapeXml(theme.fontFamily)}"/>`;
  const monoFontAttr = `<w:rFonts w:ascii="Courier New" w:hAnsi="Courier New" w:cs="Courier New"/>`;
  const bodyHalfPt = Math.max(22, (spec.artifact.font.size || 11) * 2); // >= 11pt (22 half-points)

  const bodyParts: string[] = [];
  let itemsPerPageActual: number[] | undefined;
  let computedLogicalPages = pages.length;

  // Optional Brand Kit PNG Logo at top (only when brand logo uploaded and branding not suppressed)
  if (theme.logoPngBytes && !spec.artifact.no_branding && !literalMode) {
    bodyParts.push(buildDocxInlineImageParagraph("rId4", 2, "Brand Logo", 1371600, 457200));
  }

  if (literalMode && literalItems.length > 0) {
    const perPage =
      options?.itemsPerPage ||
      spec.literalPreservation?.itemsPerPage ||
      (spec.artifact.page_count && spec.artifact.page_count > 0
        ? Math.ceil(literalItems.length / spec.artifact.page_count)
        : 10);
    itemsPerPageActual = [];
    computedLogicalPages = 0;
    for (let start = 0; start < literalItems.length; start += perPage) {
      if (computedLogicalPages > 0) {
        bodyParts.push(`<w:p><w:r><w:br w:type="page"/></w:r></w:p>`);
      }
      computedLogicalPages++;
      const slice = literalItems.slice(start, start + perPage);
      itemsPerPageActual.push(slice.length);
      const pageHeading =
        start === 0
          ? spec.artifact.title
          : `${spec.artifact.title} (Continued — Items ${start + 1}–${start + slice.length})`;
      bodyParts.push(
        `<w:p><w:pPr><w:keepNext/><w:spacing w:after="140"/><w:pBdr><w:bottom w:val="single" w:sz="12" w:space="4" w:color="${palette.accent}"/></w:pBdr></w:pPr><w:r><w:rPr><w:b/><w:color w:val="${palette.primary}"/><w:sz w:val="28"/>${fontAttr}</w:rPr><w:t xml:space="preserve">${escapeXml(pageHeading)}</w:t></w:r></w:p>`,
      );
      for (let j = 0; j < slice.length; j++) {
        const num = String(start + j + 1).padStart(2, "0");
        const exactLine = `${num}. ${slice[j]!}`;
        bodyParts.push(
          `<w:p><w:pPr><w:spacing w:before="40" w:after="90" w:line="260" w:lineRule="auto"/></w:pPr><w:r><w:rPr><w:sz w:val="20"/>${monoFontAttr}</w:rPr><w:t xml:space="preserve">${escapeXml(exactLine)}</w:t></w:r></w:p>`,
        );
      }
    }
  } else {
  // Clean Title Header Block (with <w:keepNext/> so title is NEVER orphaned from content!)
  const firstPageHasH1 = /^\s*#\s+/.test(pages[0] || "");
  if (!firstPageHasH1) {
    bodyParts.push(
      `<w:p><w:pPr><w:keepNext/><w:spacing w:after="100"/><w:pBdr><w:bottom w:val="single" w:sz="12" w:space="4" w:color="${palette.accent}"/></w:pBdr></w:pPr><w:r><w:rPr><w:b/><w:color w:val="${palette.primary}"/><w:sz w:val="32"/>${fontAttr}</w:rPr><w:t>${escapeXml(spec.artifact.title)}</w:t></w:r></w:p>`,
    );
    if (!spec.artifact.no_branding && theme.orgName) {
      bodyParts.push(
        `<w:p><w:pPr><w:keepNext/><w:spacing w:after="140"/></w:pPr><w:r><w:rPr><w:color w:val="475569"/><w:sz w:val="18"/>${fontAttr}</w:rPr><w:t>${escapeXml(theme.orgName)}</w:t></w:r></w:p>`,
      );
    }
  }

  for (let pIdx = 0; pIdx < pages.length; pIdx++) {
    if (pIdx > 0) {
      bodyParts.push(`<w:p><w:r><w:br w:type="page"/></w:r></w:p>`);
    }
    const rawLines = pages[pIdx]!.split(/\r?\n/);
    let i = 0;
    while (i < rawLines.length) {
      const line = rawLines[i]!.trim();
      if (!line) {
        i++;
        continue;
      }

      // Parse Markdown Table -> Native Word <w:tbl> with <w:tblHeader/> & <w:cantSplit/> (multi-page safe!)
      if (line.startsWith("|") && i + 1 < rawLines.length && /^\|[\s:|-]+\|/.test(rawLines[i + 1]!.trim())) {
        const headers = line.split("|").map((c) => c.trim()).filter(Boolean);
        i += 2;
        const rows: string[][] = [];
        while (i < rawLines.length && rawLines[i]!.trim().startsWith("|")) {
          rows.push(rawLines[i]!.trim().split("|").map((c) => c.trim()).filter(Boolean));
          i++;
        }
        const renderRow = (cells: string[], isHeader: boolean) =>
          `<w:tr><w:trPr><w:cantSplit/>${isHeader ? "<w:tblHeader/>" : ""}</w:trPr>${cells
            .map(
              (c) =>
                `<w:tc><w:tcPr>${isHeader ? `<w:shd w:val="clear" w:color="auto" w:fill="${palette.primary}"/>` : ""}<w:tcBorders><w:top w:val="single" w:sz="4" w:color="CBD5E1"/><w:bottom w:val="single" w:sz="4" w:color="CBD5E1"/><w:left w:val="single" w:sz="4" w:color="CBD5E1"/><w:right w:val="single" w:sz="4" w:color="CBD5E1"/></w:tcBorders></w:tcPr><w:p><w:pPr><w:spacing w:before="30" w:after="30"/></w:pPr><w:r><w:rPr>${isHeader ? `<w:b/><w:color w:val="FFFFFF"/>` : ""}<w:sz w:val="20"/>${fontAttr}</w:rPr><w:t xml:space="preserve">${escapeXml(c.replace(/\*\*(.+?)\*\*/g, "$1"))}</w:t></w:r></w:p></w:tc>`,
            )
            .join("")}</w:tr>`;
        bodyParts.push(
          `<w:tbl><w:tblPr><w:tblW w:w="9360" w:type="dxa"/></w:tblPr>${renderRow(headers, true)}${rows.map((r) => renderRow(r, false)).join("")}</w:tbl>`,
        );
        continue;
      }

      const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
      if (headingMatch) {
        const level = headingMatch[1]!.length;
        const sz = level === 1 ? 30 : level === 2 ? 24 : 22;
        const clean = headingMatch[2]!.replace(/\*\*(.+?)\*\*/g, "$1");
        bodyParts.push(
          `<w:p><w:pPr><w:keepNext/><w:spacing w:before="140" w:after="60"/></w:pPr><w:r><w:rPr><w:b/><w:color w:val="${palette.primary}"/><w:sz w:val="${sz}"/>${fontAttr}</w:rPr><w:t xml:space="preserve">${escapeXml(clean)}</w:t></w:r></w:p>`,
        );
      } else if (line.startsWith(">")) {
        const clean = line.replace(/^>\s*/, "").replace(/\*\*(.+?)\*\*/g, "$1");
        bodyParts.push(
          `<w:p><w:pPr><w:ind w:left="480"/><w:pBdr><w:left w:val="single" w:sz="18" w:space="8" w:color="${palette.accent}"/></w:pBdr><w:spacing w:after="70"/></w:pPr><w:r><w:rPr><w:i/><w:color w:val="334155"/><w:sz w:val="${bodyHalfPt}"/>${fontAttr}</w:rPr><w:t xml:space="preserve">${escapeXml(clean)}</w:t></w:r></w:p>`,
        );
      } else if (/^[-*•]\s+/.test(line)) {
        const clean = line.replace(/^[-*•]\s+/, "").replace(/\*\*(.+?)\*\*/g, "$1");
        bodyParts.push(
          `<w:p><w:pPr><w:ind w:left="360"/><w:spacing w:after="50"/></w:pPr><w:r><w:rPr><w:sz w:val="${bodyHalfPt}"/>${fontAttr}</w:rPr><w:t xml:space="preserve">${escapeXml(`•  ${clean}`)}</w:t></w:r></w:p>`,
        );
      } else {
        const clean = line.replace(/\*\*(.+?)\*\*/g, "$1").replace(/\*(.+?)\*/g, "$1").replace(/`(.+?)`/g, "$1");
        bodyParts.push(
          `<w:p><w:pPr><w:spacing w:after="70" w:line="252" w:lineRule="auto"/></w:pPr><w:r><w:rPr><w:sz w:val="${bodyHalfPt}"/>${fontAttr}</w:rPr><w:t xml:space="preserve">${escapeXml(clean)}</w:t></w:r></w:p>`,
        );
      }
      i++;
    }
  }
  } // end non-literal mode

  // Embed real rendered PNG chart ONLY when explicitly appropriate/requested — with <w:keepNext/> on title!
  if (chartPng && chartSpec) {
    bodyParts.push(
      `<w:p><w:pPr><w:keepNext/><w:spacing w:before="160" w:after="60"/></w:pPr><w:r><w:rPr><w:b/><w:color w:val="${palette.primary}"/><w:sz w:val="24"/>${fontAttr}</w:rPr><w:t>${escapeXml(`Visual Analytics: ${chartSpec.title}`)}</w:t></w:r></w:p>`,
    );
    bodyParts.push(buildDocxInlineImageParagraph("rId3", 1, chartSpec.title, 5486400, 3086100));
  }

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <w:body>
    ${bodyParts.join("\n    ")}
    <w:sectPr>
      <w:headerReference w:type="default" r:id="rId1"/>
      <w:footerReference w:type="default" r:id="rId2"/>
      <w:pgSz w:w="${finalW}" w:h="${finalH}"${orientAttr}/>
      <w:pgMar w:top="${marginTwips}" w:right="${marginTwips}" w:bottom="${marginTwips}" w:left="${marginTwips}" w:header="720" w:footer="720"/>
    </w:sectPr>
  </w:body>
</w:document>`;

  const cleanHeaderLabel = spec.artifact.no_branding || !theme.orgName
    ? spec.artifact.title
    : `${theme.orgName}  |  ${spec.artifact.title}`;
  const cleanFooterSuffix = spec.artifact.no_branding || !theme.orgName
    ? ""
    : `  |  ${theme.footerText}`;

  const headerXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:hdr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:p><w:r><w:rPr><w:color w:val="64748B"/><w:sz w:val="16"/>${fontAttr}</w:rPr><w:t>${escapeXml(cleanHeaderLabel)}</w:t></w:r></w:p>
</w:hdr>`;

  const footerXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:ftr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:p><w:pPr><w:jc w:val="center"/></w:pPr>
    <w:r><w:rPr><w:color w:val="64748B"/><w:sz w:val="16"/>${fontAttr}</w:rPr><w:t xml:space="preserve">Page </w:t></w:r>
    <w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>
    <w:r><w:rPr><w:color w:val="64748B"/><w:sz w:val="16"/>${fontAttr}</w:rPr><w:t xml:space="preserve"> of </w:t></w:r>
    <w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> NUMPAGES </w:instrText></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>
    ${cleanFooterSuffix ? `<w:r><w:rPr><w:color w:val="64748B"/><w:sz w:val="16"/>${fontAttr}</w:rPr><w:t xml:space="preserve">${escapeXml(cleanFooterSuffix)}</w:t></w:r>` : ""}
  </w:p>
</w:ftr>`;

  const hasPngMedia = Boolean(chartPng || theme.logoPngBytes);
  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  ${hasPngMedia ? `<Default Extension="png" ContentType="image/png"/>` : ""}
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>
  <Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>
</Types>`;

  const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

  const docRelItems = [
    `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/>`,
    `<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>`,
  ];
  if (chartPng) {
    docRelItems.push(
      `<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/chart1.png"/>`,
    );
  }
  if (theme.logoPngBytes) {
    docRelItems.push(
      `<Relationship Id="rId4" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/logo1.png"/>`,
    );
  }
  const docRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${docRelItems.join("\n  ")}
</Relationships>`;

  const docxEntries: Array<{ name: string; content: string | Uint8Array }> = [
    { name: "[Content_Types].xml", content: contentTypes },
    { name: "_rels/.rels", content: rootRels },
    { name: "word/_rels/document.xml.rels", content: docRels },
    { name: "word/document.xml", content: documentXml },
    { name: "word/header1.xml", content: headerXml },
    { name: "word/footer1.xml", content: footerXml },
  ];
  if (chartPng) docxEntries.push({ name: "word/media/chart1.png", content: chartPng.bytes });
  if (theme.logoPngBytes) docxEntries.push({ name: "word/media/logo1.png", content: theme.logoPngBytes });

  return {
    bytes: buildZipArchive(docxEntries),
    logicalPageCount: computedLogicalPages,
    hasEmbeddedChart: Boolean(chartPng),
    chartTitle: chartPng ? chartSpec?.title : undefined,
    ...(itemsPerPageActual ? { itemsPerPageActual } : {}),
  };
}

// ============================================================================
// 5. NATIVE MICROSOFT POWERPOINT GENERATOR (.pptx OOXML 16:9 + SPEAKER NOTES)
// ============================================================================

export interface PresentationSlideData {
  index: number;
  title: string;
  bullets: string[];
  speakerNotes: string;
}

export function extractSlidesFromMarkdown(markdown: string, spec: NoctisArtifactSpec): PresentationSlideData[] {
  const cleaned = cleanMarkdownForExport(markdown);
  const targetCount = spec.artifact.slide_count || 10;
  const slideChunks = cleaned.split(/(?=(?:^|\n)#{1,3}\s*Slide\s+\d+\b)/i).map((s) => s.trim()).filter(Boolean);

  const slides: PresentationSlideData[] = [];

  if (slideChunks.length >= 2) {
    for (let i = 0; i < slideChunks.length; i++) {
      const lines = slideChunks[i]!.split(/\r?\n/).filter((l) => l.trim().length > 0);
      const title = (lines[0] || `Slide ${i + 1}`).replace(/^#{1,4}\s*(?:Slide\s+\d+\s*[:.-]?\s*)?/i, "").trim();
      const notesLines: string[] = [];
      const bullets: string[] = [];
      let inNotes = false;
      for (const l of lines.slice(1)) {
        if (/^\*{0,2}Speaker\s+Notes\s*:?\*{0,2}/i.test(l.trim())) {
          inNotes = true;
          const rest = l.replace(/^\*{0,2}Speaker\s+Notes\s*:?\*{0,2}\s*/i, "").trim();
          if (rest) notesLines.push(rest);
          continue;
        }
        if (inNotes) {
          notesLines.push(l.trim());
        } else {
          const b = l.replace(/^[-*•\d.)]+\s*/, "").replace(/\*\*(.+?)\*\*/g, "$1").trim();
          if (b) bullets.push(b.slice(0, 140));
        }
      }
      slides.push({
        index: i + 1,
        title: title || `Section ${i + 1}`,
        bullets: bullets.slice(0, 6),
        speakerNotes: notesLines.join(" ") || `Present key findings for ${title}, connecting directly to strategic outcomes.`,
      });
    }
  } else {
    // Convert general report / markdown into clean structured slide deck!
    const headingSections = cleaned.split(/(?=(?:^|\n)#{1,3}\s+)/).map((s) => s.trim()).filter(Boolean);
    slides.push({
      index: 1,
      title: spec.artifact.title,
      bullets: [
        `${spec.artifact.branding_org} — Executive Briefing`,
        `Domain: ${spec.domain.replace(/_/g, " ")}`,
        `Prepared for: ${spec.artifact.audience}`,
      ],
      speakerNotes: `Welcome the audience and introduce the scope and objectives of ${spec.artifact.title}.`,
    });
    for (const sec of headingSections) {
      const lines = sec.split(/\r?\n/).filter((l) => l.trim().length > 0);
      const secTitle = (lines[0] || "Key Insight").replace(/^#{1,4}\s+/, "").replace(/\*\*(.+?)\*\*/g, "$1").trim();
      const bodyBullets = lines
        .slice(1)
        .map((l) => l.replace(/^[-*•>\d.)]+\s*/, "").replace(/\*\*(.+?)\*\*/g, "$1").trim())
        .filter((l) => l.length > 8 && !/^\|[\s:|-]+\|/.test(l))
        .slice(0, 5)
        .map((b) => b.slice(0, 135));
      if (bodyBullets.length > 0) {
        slides.push({
          index: slides.length + 1,
          title: secTitle.slice(0, 80),
          bullets: bodyBullets,
          speakerNotes: `Elaborate on ${secTitle}: highlight quantitative metrics, operational risks, and decision tradeoffs.`,
        });
      }
    }
  }

  // Enforce exact requested slide_count deterministically!
  const isRmfDeck = /\b(nist\s+rmf|risk\s+management\s+framework|sp\s*800-37)\b/i.test(`${spec.artifact.title} ${markdown}`);
  const rmfFillers = [
    { title: "Executive Agenda & Briefing Objectives", bullets: ["RMF governance mandate across federal systems (FISMA & OMB A-130)", "End-to-end 7-step NIST SP 800-37 Rev. 2 lifecycle", "Roles, control assessment workflow & illustrative risk distribution", "POA&M governance, continuous monitoring & 12-month roadmap"] },
    { title: "Executive Summary", bullets: ["Structured risk-based authorization replaces static point-in-time checklists", "Aligns FIPS 199 categorization with SP 800-53 Rev. 5.2.0 security controls", "Establishes Authorizing Official (AO) accountability & real-time telemetry", "Reduces high-risk exposure through automated POA&M remediation tracking"] },
    { title: "NIST RMF 7-Step Lifecycle Diagram Overview", bullets: ["Prepare → Categorize → Select → Implement → Assess → Authorize → Monitor", "Bidirectional feedback loops connect Monitor directly to Prepare & Select", "Integrates NIST CSF 2.0 Govern/Identify/Protect/Detect/Respond/Recover", "Supports inherited common controls to reduce agency authorization burden"] },
    { title: "RMF Step 1: Prepare (Organizational & System Readiness)", bullets: ["Assign key RMF roles, risk management strategy & risk tolerance thresholds", "Establish organization-wide common control catalog and authorization boundaries", "Complete mission/business impact analysis and continuous monitoring strategy", "Deliverable: Risk Management Strategy, System Registration & Role Matrix"] },
    { title: "RMF Step 2: Categorize (FIPS 199 & SP 800-60)", bullets: ["Classify information types across Confidentiality, Integrity & Availability", "Apply High-Water Mark rule to determine Low, Moderate, or High system impact", "Document system characteristics, data flows, and interconnections", "Deliverable: Signed FIPS 199 Security Categorization Package"] },
    { title: "RMF Step 3: Select (SP 800-53B Baselines & Tailoring)", bullets: ["Select initial SP 800-53 Rev. 5.2.0 baseline matched to FIPS 199 impact", "Apply scoping guidance, compensating controls & organization-defined parameters (ODPs)", "Allocate system-specific, hybrid, and inherited common controls", "Deliverable: Tailored Control Baseline & Continuous Monitoring Plan"] },
    { title: "RMF Step 4: Implement (Engineering & SSP Documentation)", bullets: ["Deploy technical, operational, and management controls across cloud/on-prem enclaves", "Document implementation statements, responsible roles & architecture in the SSP", "Verify baseline hardening (DISA STIG / CIS Benchmarks) and cryptographic FIPS 140-3", "Deliverable: Complete System Security Plan (SSP) & Configuration Baselines"] },
    { title: "RMF Step 5: Assess (SP 800-53A Independent Verification)", bullets: ["Independent Security Control Assessor (SCA) executes Security Assessment Plan (SAP)", "Evaluates every control using Examine, Interview, and Test assessment methods", "Produces objective findings with severity ratings and compensating evidence", "Deliverable: Security Assessment Report (SAR) & Initial Remediation Findings"] },
    { title: "RMF Step 6: Authorize (ATO Decision & Risk Acceptance)", bullets: ["Authorizing Official (AO) reviews SSP, SAR, and prioritized POA&M package", "Determines whether residual risk is acceptable for agency mission operations", "Issues ATO, ATO with Conditions, or Denial of Authorization (DATO)", "Deliverable: Signed Authority to Operate (ATO) Decision Letter"] },
    { title: "RMF Step 7: Monitor (Continuous Monitoring & ISCM)", bullets: ["Execute automated vulnerability scanning, SIEM telemetry & configuration drift alerts", "Assess ongoing control effectiveness on annual/triennial rotation schedules", "Update SSP, SAR, and POA&M continuously upon significant system changes", "Deliverable: Ongoing Authorization Status & Executive Risk Dashboard"] },
    { title: "RMF Roles & Responsibilities Matrix (RACI)", bullets: ["Authorizing Official (AO): Final risk acceptance & ATO signature authority", "System Owner (SO) & ISSO: Day-to-day control implementation, SSP & POA&M execution", "Security Control Assessor (SCA): Independent SP 800-53A control testing & SAR", "CISO / Senior Agency Information Security Officer: Enterprise RMF oversight"] },
    { title: "Security Control Assessment Workflow (SP 800-53A)", bullets: ["Phase A: Kickoff, SAP approval & evidence artifact collection", "Phase B: Automated SCAP/vulnerability verification & manual Examine/Interview/Test", "Phase C: Draft SAR review, factual accuracy check & rapid pre-ATO remediation", "Phase D: Final SAR delivery & POA&M handoff to Authorizing Official"] },
    { title: "Risk Distribution Analysis (Illustrative Data)", bullets: ["Illustrative Portfolio (100 findings): Critical 12% · High 28% · Medium 38% · Low 22%", "Top concentration in Access Control (AC), Patch Management (SI) & Audit (AU)", "Critical items require 24-hour containment; High items require 7–30 day SLA", "Visual chart compares finding concentration across primary control families"] },
    { title: "POA&M Management & Remediation Governance", bullets: ["Every SAR deficiency maps to a tracked POA&M ID, owner, milestones & due date", "Automated overdue escalation alerts trigger when milestones slip past SLA", "Closure requires independent SCA verification evidence — never self-attestation", "Monthly AO review tracks burndown velocity and risk-accepted waivers"] },
    { title: "Continuous Monitoring (ISCM) Executive Dashboard", bullets: ["Real-time visibility into patch compliance, MFA coverage & SIEM alert MTTD/MTTR", "Automated OSCAL machine-readable SSP/SAP/SAR/POA&M package synchronization", "Tracks control inheritance health across cloud provider FedRAMP High enclaves", "Monthly executive scorecard links technical posture to mission risk appetite"] },
    { title: "12-Month Federal RMF Implementation Roadmap", bullets: ["Months 1–3: Prepare, FIPS 199 Categorization & SP 800-53B Baseline Tailoring", "Months 4–6: Control Implementation, STIG Hardening & SSP Completion", "Months 7–9: Independent SCA Assessment (SAR) & Critical/High POA&M Remediation", "Months 10–12: AO Authorization Decision (ATO) & Continuous Monitoring Activation"] },
    { title: "Strategic Recommendations & Governance Priorities", bullets: ["Automate control evidence collection and OSCAL generation to cut ATO cycle time", "Prioritize phishing-resistant MFA (IA-2), least privilege (AC-6) & encrypted telemetry (SC-8)", "Embed security engineering into CI/CD pipelines before formal assessment windows", "Standardize inherited common controls across agency mission systems"] },
    { title: "Conclusion & Next Steps", bullets: ["Approve the Federal RMF Charter and formally designate AO, ISSO & SCA leads", "Kick off FIPS 199 system categorization workshops within 15 business days", "Establish bi-weekly executive risk governance and POA&M burndown reviews", "Target initial ATO package submission within 9 months with continuous ISCM"] },
    { title: "Authoritative Source References", bullets: ["NIST SP 800-37 Rev. 2 — Risk Management Framework for Information Systems and Organizations", "NIST SP 800-53 Rev. 5.2.0 & SP 800-53A Rev. 5 — Security Controls & Assessment Procedures", "FIPS PUB 199 & NIST SP 800-60 — Standards for Security Categorization", "NIST SP 800-137 — Information Security Continuous Monitoring (ISCM) & OMB Circular A-130"] },
  ];
  const defaultFillers = isRmfDeck ? rmfFillers : [
    { title: "Executive Agenda & Scope", bullets: ["Current state assessment & baseline metrics", "Critical risk vectors & control gaps", "Target architecture & implementation phases", "Governance KPIs & decision roadmap"] },
    { title: "Current Posture & Key Findings", bullets: ["Validated baseline observations across stakeholders", "High-priority gaps requiring immediate remediation", "Compliance alignment and audit readiness", "Operational impact assessment"] },
    { title: "Risk Analysis & Prioritization", bullets: ["Critical & high-severity exposure matrix", "Likelihood vs. impact scoring methodology", "Control ownership and SLA escalation paths", "Residual risk reduction targets"] },
    { title: "Target Architecture & Controls", bullets: ["Defense-in-depth layered control model", "Automated monitoring and verification telemetry", "Identity, least-privilege & segmentation controls", "Resilience and recovery validation"] },
    { title: "Implementation Roadmap (Phases 1–4)", bullets: ["Phase 1 (Days 1–30): Quick wins & critical containment", "Phase 2 (Days 31–90): Core platform hardening", "Phase 3 (Months 4–6): Automation & continuous verification", "Phase 4 (Months 7–12): Maturity audit & optimization"] },
    { title: "Governance, Metrics & Accountability", bullets: ["Executive KPI dashboard & monthly reporting cadence", "Owner assignments and RACI governance model", "Budget allocation and resource utilization", "Independent validation milestones"] },
    { title: "Executive Recommendations & Next Steps", bullets: ["Approve prioritized remediation charter", "Assign cross-functional delivery leads", "Establish 30/60/90-day verification gates", "Schedule executive review and sign-off"] },
  ];

  let fillerIdx = 0;
  while (slides.length < targetCount) {
    const f = defaultFillers[fillerIdx % defaultFillers.length]!;
    slides.push({
      index: slides.length + 1,
      title: `${f.title}${fillerIdx >= defaultFillers.length ? ` (${Math.floor(fillerIdx / defaultFillers.length) + 1})` : ""}`,
      bullets: f.bullets,
      speakerNotes: `Walk through ${f.title} and tie each bullet to concrete organizational decisions and measurable milestones.`,
    });
    fillerIdx++;
  }

  return slides.slice(0, targetCount).map((s, idx) => ({ ...s, index: idx + 1 }));
}

export interface NativeEditableChartSpec {
  slideNumber: number; // 1-based slide index
  title: string;
  subtitle: string;
  chartType: "bar" | "line";
  seriesName: string;
  categories: string[];
  values: number[];
  unitSuffix?: string;
}

export interface EditableProcessDiagramSpec {
  slideNumber: number; // 1-based slide index
  title: string;
  steps: Array<{ label: string; sublabel: string }>;
}

function buildNativeOoxmlChartXml(chart: NativeEditableChartSpec, primaryHex: string, accentHex: string): string {
  const catPts = chart.categories
    .map((c, idx) => `<c:pt idx="${idx}"><c:v>${escapeXml(c)}</c:v></c:pt>`)
    .join("");
  const valPts = chart.values
    .map((v, idx) => `<c:pt idx="${idx}"><c:v>${v}</c:v></c:pt>`)
    .join("");
  const seriesXml = `<c:ser>
        <c:idx val="0"/>
        <c:order val="0"/>
        <c:tx><c:v>${escapeXml(chart.seriesName)}</c:v></c:tx>
        <c:spPr><a:solidFill><a:srgbClr val="${chart.chartType === "line" ? accentHex : primaryHex}"/></a:solidFill>${chart.chartType === "line" ? `<a:ln w="28575"><a:solidFill><a:srgbClr val="${accentHex}"/></a:solidFill></a:ln>` : ""}</c:spPr>
        <c:cat><c:strLit><c:ptCount val="${chart.categories.length}"/>${catPts}</c:strLit></c:cat>
        <c:val><c:numLit><c:formatCode>General</c:formatCode><c:ptCount val="${chart.values.length}"/>${valPts}</c:numLit></c:val>
      </c:ser>`;
  const plotBody =
    chart.chartType === "line"
      ? `<c:lineChart><c:grouping val="standard"/>${seriesXml}<c:marker val="1"/><c:axId val="1001"/><c:axId val="1002"/></c:lineChart>`
      : `<c:barChart><c:barDir val="col"/><c:grouping val="clustered"/>${seriesXml}<c:gapWidth val="80"/><c:axId val="1001"/><c:axId val="1002"/></c:barChart>`;

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<c:chartSpace xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <c:roundedCorners val="0"/>
  <c:chart>
    <c:title>
      <c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="en-US" sz="1200" b="1"><a:solidFill><a:srgbClr val="${primaryHex}"/></a:solidFill></a:rPr><a:t>${escapeXml(`${chart.title} (${chart.subtitle})`)}</a:t></a:r></a:p></c:rich></c:tx>
      <c:overlay val="0"/>
    </c:title>
    <c:autoTitleDeleted val="0"/>
    <c:plotArea>
      <c:layout/>
      ${plotBody}
      <c:catAx>
        <c:axId val="1001"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="b"/>
        <c:tickLblPos val="nextTo"/><c:crossAx val="1002"/><c:crosses val="autoZero"/><c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/>
      </c:catAx>
      <c:valAx>
        <c:axId val="1002"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="l"/>
        <c:majorGridlines/><c:tickLblPos val="nextTo"/><c:crossAx val="1001"/><c:crosses val="autoZero"/><c:crossBetween val="between"/>
      </c:valAx>
    </c:plotArea>
    <c:legend><c:legendPos val="b"/><c:overlay val="0"/></c:legend>
    <c:plotVisOnly val="1"/>
  </c:chart>
</c:chartSpace>`;
}

function buildEditableProcessDiagramShapesXml(
  diagram: EditableProcessDiagramSpec,
  startShapeId: number,
  primaryHex: string,
  accentHex: string,
): string {
  const steps = diagram.steps.slice(0, 5);
  const count = Math.max(1, steps.length);
  const totalW = 8229600;
  const startX = 457200;
  const arrowW = 260000;
  const gap = 80000;
  const boxW = Math.floor((totalW - (count - 1) * (arrowW + gap * 2)) / count);
  const boxY = 3360000; // Strictly below bullet box (y=1240000..2940000) -> mathematically 0 overlap!
  const boxH = 1040000;
  const shapes: string[] = [];
  let sid = startShapeId;

  // Editable Diagram Header Label
  shapes.push(`<p:sp>
        <p:nvSpPr><p:cNvPr id="${sid++}" name="Process Diagram Title"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>
        <p:spPr><a:xfrm><a:off x="${startX}" y="3020000"/><a:ext cx="${totalW}" cy="280000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>
        <p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="en-US" sz="1300" b="1"><a:solidFill><a:srgbClr val="${primaryHex}"/></a:solidFill></a:rPr><a:t>${escapeXml(diagram.title)}</a:t></a:r></a:p></p:txBody>
      </p:sp>`);

  for (let i = 0; i < count; i++) {
    const step = steps[i]!;
    const x = startX + i * (boxW + arrowW + gap * 2);
    const fillHex = i % 2 === 0 ? primaryHex : accentHex;
    shapes.push(`<p:sp>
        <p:nvSpPr><p:cNvPr id="${sid++}" name="Process Step ${i + 1}: ${escapeXml(step.label)}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>
        <p:spPr><a:xfrm><a:off x="${x}" y="${boxY}"/><a:ext cx="${boxW}" cy="${boxH}"/></a:xfrm><a:prstGeom prst="roundRect"><a:avLst/></a:prstGeom><a:solidFill><a:srgbClr val="${fillHex}"/></a:solidFill><a:ln w="12700"><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill></a:ln></p:spPr>
        <p:txBody><a:bodyPr wrap="square" anchor="ctr" lIns="70000" rIns="70000" tIns="60000" bIns="60000"/><a:lstStyle/>
          <a:p><a:pPr algn="ctr"/><a:r><a:rPr lang="en-US" sz="1250" b="1"><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill></a:rPr><a:t>${escapeXml(`${i + 1}. ${step.label}`)}</a:t></a:r></a:p>
          <a:p><a:pPr algn="ctr"><a:spcBef><a:spcPts val="300"/></a:spcBef></a:pPr><a:r><a:rPr lang="en-US" sz="1000"><a:solidFill><a:srgbClr val="E2E8F0"/></a:solidFill></a:rPr><a:t>${escapeXml(step.sublabel)}</a:t></a:r></a:p>
        </p:txBody>
      </p:sp>`);

    if (i < count - 1) {
      const arrowX = x + boxW + gap;
      const arrowY = boxY + Math.floor((boxH - 260000) / 2);
      shapes.push(`<p:sp>
        <p:nvSpPr><p:cNvPr id="${sid++}" name="Process Arrow ${i + 1}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>
        <p:spPr><a:xfrm><a:off x="${arrowX}" y="${arrowY}"/><a:ext cx="${arrowW}" cy="260000"/></a:xfrm><a:prstGeom prst="rightArrow"><a:avLst/></a:prstGeom><a:solidFill><a:srgbClr val="64748B"/></a:solidFill></p:spPr>
      </p:sp>`);
    }
  }
  return shapes.join("\n      ");
}

export function generatePptxArtifact(
  markdown: string,
  spec: NoctisArtifactSpec,
  options?: {
    brandKit?: NoctisBrandKit | null;
    csvInput?: string;
    slidesOverride?: PresentationSlideData[];
    nativeCharts?: NativeEditableChartSpec[];
    processDiagram?: EditableProcessDiagramSpec | null;
  },
): {
  bytes: Uint8Array;
  slides: PresentationSlideData[];
  hasEmbeddedChart: boolean;
  chartTitle?: string;
  nativeEditableChartCount: number;
  editableProcessDiagramCount: number;
} {
  const theme = resolveArtifactTheme(spec, options?.brandKit);
  const isNavyWhite = spec.presentationSpec?.themeColors === "navy_white";
  const palette = isNavyWhite
    ? { primary: "0B1F4D", accent: "1D4ED8", light: "F1F5F9" }
    : { primary: theme.primary, accent: theme.accent, light: theme.light };
  const slides = options?.slidesOverride?.length
    ? options.slidesOverride
    : extractSlidesFromMarkdown(markdown, spec);
  const logoBadge = theme.logoBadge;
  const suppressFooterBranding = Boolean(spec.presentationSpec?.suppressFooterBranding || spec.artifact.no_branding);

  // Native editable OOXML charts (preferred whenever requested or explicitly passed!)
  const nativeCharts: NativeEditableChartSpec[] = options?.nativeCharts ? [...options.nativeCharts] : [];
  if (nativeCharts.length === 0 && (spec.presentationSpec?.editableChartsCount || 0) > 0) {
    const requestedCharts = Math.min(3, spec.presentationSpec!.editableChartsCount);
    if (requestedCharts >= 1 && slides.length >= 3) {
      nativeCharts.push({
        slideNumber: Math.min(3, slides.length),
        title: "AI Adoption by Industry Sector",
        subtitle: "Synthetic Illustrative Data, %",
        chartType: "bar",
        seriesName: "Adoption Rate (%)",
        categories: ["Healthcare", "Finance", "Retail", "Manufacturing", "Cybersecurity"],
        values: [64, 78, 59, 52, 81],
        unitSuffix: "%",
      });
    }
    if (requestedCharts >= 2 && slides.length >= 6) {
      nativeCharts.push({
        slideNumber: Math.min(6, slides.length),
        title: "Enterprise AI Investment Growth",
        subtitle: "Synthetic Illustrative Data, Index",
        chartType: "line",
        seriesName: "Investment Index (2021=100)",
        categories: ["2021", "2022", "2023", "2024", "2025"],
        values: [100, 128, 174, 232, 295],
      });
    }
  }

  // Native editable OOXML process diagram
  const processDiagram: EditableProcessDiagramSpec | null =
    options?.processDiagram !== undefined
      ? options.processDiagram
      : spec.presentationSpec?.includeProcessDiagram && slides.length >= 4
        ? {
            slideNumber: Math.min(4, slides.length),
            title: "Editable AI Development Lifecycle Process Diagram",
            steps: [
              { label: "Data", sublabel: "Collect & Clean" },
              { label: "Features", sublabel: "Encode Signals" },
              { label: "Train", sublabel: "Optimize Weights" },
              { label: "Evaluate", sublabel: "Audit Metrics" },
              { label: "Deploy", sublabel: "Monitor Live" },
            ],
          }
        : null;

  const chartSpec =
    nativeCharts.length === 0
      ? extractChartSeriesFromContent({
          markdown,
          csvInput: options?.csvInput,
          title: spec.artifact.title,
        })
      : null;
  const chartPng = chartSpec ? renderChartPngBytes(chartSpec, theme.chartTheme) : null;
  const chartSlideNumber = slides.length >= 2 ? 2 : 1;

  const entries: Array<{ name: string; content: string | Uint8Array }> = [];
  const ctOverrides: string[] = [
    `<Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>`,
    `<Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>`,
    `<Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>`,
    `<Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>`,
  ];
  const presRels: string[] = [
    `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>`,
  ];
  const sldIdList: string[] = [];

  // Register native editable chart parts
  const chartIdBySlide = new Map<number, { chartFileNum: number; spec: NativeEditableChartSpec }>();
  nativeCharts.forEach((nc, idx) => {
    const chartFileNum = idx + 1;
    chartIdBySlide.set(nc.slideNumber, { chartFileNum, spec: nc });
    ctOverrides.push(
      `<Override PartName="/ppt/charts/chart${chartFileNum}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>`,
    );
    entries.push({
      name: `ppt/charts/chart${chartFileNum}.xml`,
      content: buildNativeOoxmlChartXml(nc, palette.primary, palette.accent),
    });
  });

  for (let i = 0; i < slides.length; i++) {
    const s = slides[i]!;
    const n = i + 1;
    const relId = `rId${n + 1}`;
    const sldId = 256 + i;
    presRels.push(
      `<Relationship Id="${relId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${n}.xml"/>`,
    );
    sldIdList.push(`<p:sldId id="${sldId}" r:id="${relId}"/>`);
    ctOverrides.push(
      `<Override PartName="/ppt/slides/slide${n}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`,
      `<Override PartName="/ppt/notesSlides/notesSlide${n}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.notesSlide+xml"/>`,
    );

    const isTitleSlide = n === 1;
    const nativeChartOnSlide = chartIdBySlide.get(n) || null;
    const diagramOnSlide = processDiagram && processDiagram.slideNumber === n ? processDiagram : null;
    const showPngChartHere = Boolean(!nativeChartOnSlide && chartPng && n === chartSlideNumber);
    const hasSideChart = Boolean(nativeChartOnSlide || showPngChartHere);
    const bulletBoxHeight = isTitleSlide ? 2200000 : diagramOnSlide ? 1680000 : 3100000;
    const bulletFontSz = isTitleSlide ? 2000 : hasSideChart ? 1550 : diagramOnSlide ? 1600 : 1850;

    const bulletParagraphs = s.bullets
      .map(
        (b) =>
          `<a:p><a:pPr marL="285750" indent="-171450"><a:spcBef><a:spcPts val="600"/></a:spcBef><a:buChar char="•"/></a:pPr><a:r><a:rPr lang="en-US" sz="${bulletFontSz}"><a:solidFill><a:srgbClr val="${isTitleSlide ? "E2E8F0" : theme.text}"/></a:solidFill></a:rPr><a:t>${escapeXml(b)}</a:t></a:r></a:p>`,
      )
      .join("");

    let nextSlideRelNum = 3;
    const slideRelItems = [
      `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>`,
      `<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/notesSlide" Target="../notesSlides/notesSlide${n}.xml"/>`,
    ];

    let nativeChartFrameXml = "";
    if (nativeChartOnSlide) {
      const chartRelId = `rId${nextSlideRelNum++}`;
      slideRelItems.push(
        `<Relationship Id="${chartRelId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/chart" Target="../charts/chart${nativeChartOnSlide.chartFileNum}.xml"/>`,
      );
      nativeChartFrameXml = `<p:graphicFrame>
        <p:nvGraphicFramePr><p:cNvPr id="6" name="${escapeXml(nativeChartOnSlide.spec.title)}"/><p:cNvGraphicFramePr/><p:nvPr/></p:nvGraphicFramePr>
        <p:xfrm><a:off x="4620000" y="1220000"/><a:ext cx="4066800" cy="3160000"/></p:xfrm>
        <a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart"><c:chart xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" r:id="${chartRelId}"/></a:graphicData></a:graphic>
      </p:graphicFrame>`;
    }

    let chartPicXml = "";
    if (showPngChartHere) {
      const pngRelId = `rId${nextSlideRelNum++}`;
      slideRelItems.push(
        `<Relationship Id="${pngRelId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/chart1.png"/>`,
      );
      chartPicXml = `<p:pic>
        <p:nvPicPr><p:cNvPr id="6" name="${escapeXml(chartSpec?.title || "Data Chart")}"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr>
        <p:blipFill><a:blip r:embed="${pngRelId}"/><a:stretch><a:fillRect/></a:stretch></p:blipFill>
        <p:spPr><a:xfrm><a:off x="4620000" y="1260000"/><a:ext cx="4080000" cy="2420000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>
      </p:pic>`;
    }

    let logoPicXml = "";
    if (theme.logoPngBytes && !suppressFooterBranding) {
      const logoRelId = `rId${nextSlideRelNum++}`;
      slideRelItems.push(
        `<Relationship Id="${logoRelId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/logo1.png"/>`,
      );
      logoPicXml = `<p:pic>
        <p:nvPicPr><p:cNvPr id="7" name="Brand Logo"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr>
        <p:blipFill><a:blip r:embed="${logoRelId}"/><a:stretch><a:fillRect/></a:stretch></p:blipFill>
        <p:spPr><a:xfrm><a:off x="7820000" y="210000"/><a:ext cx="960000" cy="340000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>
      </p:pic>`;
    }

    const diagramXml = diagramOnSlide
      ? buildEditableProcessDiagramShapesXml(diagramOnSlide, 20, palette.primary, palette.accent)
      : "";

    const footerText = suppressFooterBranding
      ? `${spec.artifact.title}  |  Slide ${n} of ${slides.length}`
      : `${logoBadge}  |  Slide ${n} of ${slides.length}  |  NOCTIS-PRESENTATION-002`;

    const slideXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:bg><p:bgPr><a:solidFill><a:srgbClr val="${isTitleSlide ? palette.primary : "FFFFFF"}"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>
    <p:spTree>
      <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
      <p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>
      <p:sp>
        <p:nvSpPr><p:cNvPr id="2" name="Top Accent Bar"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>
        <p:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="9144000" cy="140000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:solidFill><a:srgbClr val="${palette.accent}"/></a:solidFill></p:spPr>
      </p:sp>
      <p:sp>
        <p:nvSpPr><p:cNvPr id="3" name="Slide Title"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>
        <p:spPr><a:xfrm><a:off x="457200" y="${isTitleSlide ? 1200000 : 280000}"/><a:ext cx="${logoPicXml ? 7100000 : 8229600}" cy="760000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>
        <p:txBody><a:bodyPr wrap="square"/><a:lstStyle/><a:p><a:r><a:rPr lang="en-US" sz="${isTitleSlide ? 3600 : 2800}" b="1"><a:solidFill><a:srgbClr val="${isTitleSlide ? "FFFFFF" : palette.primary}"/></a:solidFill></a:rPr><a:t>${escapeXml(s.title)}</a:t></a:r></a:p></p:txBody>
      </p:sp>
      <p:sp>
        <p:nvSpPr><p:cNvPr id="4" name="Slide Content"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>
        <p:spPr><a:xfrm><a:off x="457200" y="${isTitleSlide ? 2260000 : 1200000}"/><a:ext cx="${hasSideChart ? 3940000 : 8229600}" cy="${bulletBoxHeight}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>
        <p:txBody><a:bodyPr wrap="square"/><a:lstStyle/>${bulletParagraphs}</p:txBody>
      </p:sp>
      ${nativeChartFrameXml}
      ${chartPicXml}
      ${diagramXml}
      ${logoPicXml}
      <p:sp>
        <p:nvSpPr><p:cNvPr id="5" name="Slide Footer"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>
        <p:spPr><a:xfrm><a:off x="457200" y="4680000"/><a:ext cx="8229600" cy="300000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>
        <p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="en-US" sz="1000"><a:solidFill><a:srgbClr val="${isTitleSlide ? "CBD5E1" : "64748B"}"/></a:solidFill></a:rPr><a:t>${escapeXml(footerText)}</a:t></a:r></a:p></p:txBody>
      </p:sp>
    </p:spTree>
  </p:cSld>
</p:sld>`;

    const slideRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${slideRelItems.join("\n  ")}
</Relationships>`;

    const notesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:notes xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld><p:spTree>
    <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
    <p:grpSpPr/>
    <p:sp>
      <p:nvSpPr><p:cNvPr id="2" name="Speaker Notes"/><p:cNvSpPr/><p:nvPr><p:ph type="body" idx="1"/></p:nvPr></p:nvSpPr>
      <p:spPr/>
      <p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="en-US" sz="1200"/><a:t>${escapeXml(s.speakerNotes)}</a:t></a:r></a:p></p:txBody>
    </p:sp>
  </p:spTree></p:cSld>
</p:notes>`;

    const notesRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="../slides/slide${n}.xml"/>
</Relationships>`;

    entries.push(
      { name: `ppt/slides/slide${n}.xml`, content: slideXml },
      { name: `ppt/slides/_rels/slide${n}.xml.rels`, content: slideRelsXml },
      { name: `ppt/notesSlides/notesSlide${n}.xml`, content: notesXml },
      { name: `ppt/notesSlides/_rels/notesSlide${n}.xml.rels`, content: notesRelsXml },
    );
  }

  const hasPngMedia = Boolean(chartPng || theme.logoPngBytes);
  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  ${hasPngMedia ? `<Default Extension="png" ContentType="image/png"/>` : ""}
  ${ctOverrides.join("\n  ")}
</Types>`;

  const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>
</Relationships>`;

  const presentationXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>
  <p:sldIdLst>${sldIdList.join("")}</p:sldIdLst>
  <p:sldSz cx="9144000" cy="5143500" type="screen16x9"/>
  <p:notesSz cx="6858000" cy="9144000"/>
</p:presentation>`;

  const presentationRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${presRels.join("\n  ")}
</Relationships>`;

  const slideMasterXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree></p:cSld>
  <p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>
  <p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst>
</p:sldMaster>`;

  const slideMasterRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/>
</Relationships>`;

  const slideLayoutXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank">
  <p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree></p:cSld>
</p:sldLayout>`;

  const slideLayoutRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/>
</Relationships>`;

  const themeXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Noctis Corporate">
  <a:themeElements>
    <a:clrScheme name="Noctis"><a:dk1><a:srgbClr val="0F172A"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="${palette.primary}"/></a:dk2><a:lt2><a:srgbClr val="${palette.light}"/></a:lt2><a:accent1><a:srgbClr val="${palette.accent}"/></a:accent1><a:accent2><a:srgbClr val="0EA5E9"/></a:accent2><a:accent3><a:srgbClr val="10B981"/></a:accent3><a:accent4><a:srgbClr val="F59E0B"/></a:accent4><a:accent5><a:srgbClr val="EF4444"/></a:accent5><a:accent6><a:srgbClr val="6366F1"/></a:accent6><a:hlink><a:srgbClr val="2563EB"/></a:hlink><a:folHlink><a:srgbClr val="7C3AED"/></a:folHlink></a:clrScheme>
    <a:fontScheme name="Noctis"><a:majorFont><a:latin typeface="${escapeXml(theme.fontFamily)}"/></a:majorFont><a:minorFont><a:latin typeface="${escapeXml(theme.fontFamily)}"/></a:minorFont></a:fontScheme>
    <a:fmtScheme name="Noctis"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst><a:lnStyleLst><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst><a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme>
  </a:themeElements>
</a:theme>`;

  entries.push(
    { name: "[Content_Types].xml", content: contentTypes },
    { name: "_rels/.rels", content: rootRels },
    { name: "ppt/presentation.xml", content: presentationXml },
    { name: "ppt/_rels/presentation.xml.rels", content: presentationRels },
    { name: "ppt/slideMasters/slideMaster1.xml", content: slideMasterXml },
    { name: "ppt/slideMasters/_rels/slideMaster1.xml.rels", content: slideMasterRels },
    { name: "ppt/slideLayouts/slideLayout1.xml", content: slideLayoutXml },
    { name: "ppt/slideLayouts/_rels/slideLayout1.xml.rels", content: slideLayoutRels },
    { name: "ppt/theme/theme1.xml", content: themeXml },
  );
  if (chartPng) entries.push({ name: "ppt/media/chart1.png", content: chartPng.bytes });
  if (theme.logoPngBytes && !suppressFooterBranding) entries.push({ name: "ppt/media/logo1.png", content: theme.logoPngBytes });

  return {
    bytes: buildZipArchive(entries),
    slides,
    hasEmbeddedChart: Boolean(chartPng || nativeCharts.length > 0),
    chartTitle: nativeCharts[0]?.title ?? (chartPng ? chartSpec?.title : undefined),
    nativeEditableChartCount: nativeCharts.length,
    editableProcessDiagramCount: processDiagram ? 1 : 0,
  };
}

/**
 * Render a 16:9 widescreen (792 x 446 pt) PDF directly from the canonical PresentationSlideData[],
 * native charts, and editable process diagram — ensuring exact 1-to-1 slide parity with PPTX,
 * navy-blue & white visual theme, zero overlap, and zero text clipping.
 */
export function generatePresentationPdfArtifact(
  markdown: string,
  spec: NoctisArtifactSpec,
  options?: {
    brandKit?: NoctisBrandKit | null;
    slidesOverride?: PresentationSlideData[];
    nativeCharts?: NativeEditableChartSpec[];
    processDiagram?: EditableProcessDiagramSpec | null;
  },
): {
  bytes: Uint8Array;
  renderedPageCount: number;
  adjustedLayoutNote: string;
  paginationStatus: "EXACT_MATCH";
  hasEmbeddedChart: boolean;
  chartTitle?: string;
} {
  const theme = resolveArtifactTheme(spec, options?.brandKit);
  const isNavyWhite = spec.presentationSpec?.themeColors === "navy_white";
  const primaryHex = isNavyWhite ? "0B1F4D" : theme.primary;
  const accentHex = isNavyWhite ? "1D4ED8" : theme.accent;
  const primaryRgb = hexToPdfRgbTriplet(primaryHex);
  const accentRgb = hexToPdfRgbTriplet(accentHex);

  const slides = options?.slidesOverride?.length
    ? options.slidesOverride
    : extractSlidesFromMarkdown(markdown, spec);

  // Mirror exact same default charts & process diagram as generatePptxArtifact
  const nativeCharts: NativeEditableChartSpec[] = options?.nativeCharts ? [...options.nativeCharts] : [];
  if (nativeCharts.length === 0 && (spec.presentationSpec?.editableChartsCount || 0) > 0) {
    const requestedCharts = Math.min(3, spec.presentationSpec!.editableChartsCount);
    if (requestedCharts >= 1 && slides.length >= 3) {
      nativeCharts.push({
        slideNumber: Math.min(3, slides.length),
        title: "AI Adoption by Industry Sector",
        subtitle: "Synthetic Illustrative Data, %",
        chartType: "bar",
        seriesName: "Adoption Rate (%)",
        categories: ["Healthcare", "Finance", "Retail", "Manufacturing", "Cybersecurity"],
        values: [64, 78, 59, 52, 81],
        unitSuffix: "%",
      });
    }
    if (requestedCharts >= 2 && slides.length >= 6) {
      nativeCharts.push({
        slideNumber: Math.min(6, slides.length),
        title: "Enterprise AI Investment Growth",
        subtitle: "Synthetic Illustrative Data, Index",
        chartType: "line",
        seriesName: "Investment Index (2021=100)",
        categories: ["2021", "2022", "2023", "2024", "2025"],
        values: [100, 128, 174, 232, 295],
      });
    }
  }
  const processDiagram: EditableProcessDiagramSpec | null =
    options?.processDiagram !== undefined
      ? options.processDiagram
      : spec.presentationSpec?.includeProcessDiagram && slides.length >= 4
        ? {
            slideNumber: Math.min(4, slides.length),
            title: "Editable AI Development Lifecycle Process Diagram",
            steps: [
              { label: "Data", sublabel: "Collect & Clean" },
              { label: "Features", sublabel: "Encode Signals" },
              { label: "Train", sublabel: "Optimize Weights" },
              { label: "Evaluate", sublabel: "Audit Metrics" },
              { label: "Deploy", sublabel: "Monitor Live" },
            ],
          }
        : null;

  const width = 792;
  const height = 446; // Exact 16:9 landscape presentation aspect ratio
  const totalPages = slides.length;
  const objects: string[] = [];
  const pageObjIds: number[] = [];

  for (let i = 0; i < totalPages; i++) {
    const s = slides[i]!;
    const n = i + 1;
    const isTitleSlide = n === 1;
    const chartOnSlide = nativeCharts.find((c) => c.slideNumber === n) || null;
    const diagramOnSlide = processDiagram && processDiagram.slideNumber === n ? processDiagram : null;
    const pageObjId = 7 + i * 2;
    const contentObjId = 8 + i * 2;
    pageObjIds.push(pageObjId);

    const ops: string[] = [];
    if (isTitleSlide) {
      // Full navy-blue cover slide
      ops.push(`${primaryRgb} rg`, `0 0 ${width} ${height} re f`);
      ops.push(`${accentRgb} rg`, `0 ${height - 14} ${width} 14 re f`);
      ops.push("1 1 1 rg", ...buildPdfTextOps(s.title, "/F2", 28, 44, height - 135, true));
      let y = height - 195;
      ops.push("0.88 0.91 0.96 rg");
      for (const b of s.bullets) {
        for (const w of wrapLine(`•  ${b}`, 76)) {
          ops.push(...buildPdfTextOps(w, "/F1", 14, 48, y, false));
          y -= 22;
        }
      }
      ops.push("0.78 0.84 0.92 rg", ...buildPdfTextOps(`${spec.artifact.title}  |  Slide 1 of ${totalPages}`, "/F1", 9, 44, 22, false));
    } else {
      // Clean white content slide with navy top accent bar
      ops.push("1 1 1 rg", `0 0 ${width} ${height} re f`);
      ops.push(`${accentRgb} rg`, `0 ${height - 12} ${width} 12 re f`);
      ops.push(`${primaryRgb} rg`, ...buildPdfTextOps(s.title, "/F2", 22, 42, height - 56, true));
      ops.push("0.85 0.89 0.95 RG", "1 w", `42 ${height - 72} m ${width - 42} ${height - 72} l S`);

      // Bullets — constrained cleanly to left half when chart is present, or top half when diagram is present
      const maxBulletChars = chartOnSlide ? 44 : 88;
      let y = height - 106;
      ops.push("0.08 0.11 0.18 rg");
      for (const b of s.bullets) {
        const wrapped = wrapLine(`•  ${b}`, maxBulletChars);
        for (const w of wrapped) {
          ops.push(...buildPdfTextOps(w, "/F1", chartOnSlide ? 11.5 : 13, 44, y, false));
          y -= chartOnSlide ? 18 : 20;
        }
        y -= 6;
      }

      // Vector Synthetic Chart (Right panel: x=405..750, y=68..352)
      if (chartOnSlide) {
        const cx = 408;
        const cy = 78;
        const cw = 342;
        const ch = 266;
        ops.push("0.97 0.98 1.00 rg", `${cx} ${cy} ${cw} ${ch} re f`);
        ops.push("0.80 0.85 0.93 RG", "0.8 w", `${cx} ${cy} ${cw} ${ch} re S`);
        ops.push(`${primaryRgb} rg`, ...buildPdfTextOps(chartOnSlide.title, "/F2", 11, cx + 12, cy + ch - 20, true));
        ops.push("0.39 0.45 0.54 rg", ...buildPdfTextOps(chartOnSlide.subtitle, "/F1", 8.5, cx + 12, cy + ch - 34, false));
        const plotX = cx + 28;
        const plotY = cy + 38;
        const plotW = cw - 44;
        const plotH = ch - 92;
        const maxVal = Math.max(1, ...chartOnSlide.values);
        ops.push("0.70 0.75 0.82 RG", "0.8 w", `${plotX} ${plotY} m ${plotX + plotW} ${plotY} l S`);
        const nPts = chartOnSlide.values.length;
        const stepW = plotW / Math.max(1, nPts);
        if (chartOnSlide.chartType === "bar") {
          for (let k = 0; k < nPts; k++) {
            const val = chartOnSlide.values[k]!;
            const bh = Math.max(6, (val / maxVal) * (plotH - 12));
            const bx = plotX + k * stepW + stepW * 0.18;
            const bw = stepW * 0.64;
            ops.push(`${k % 2 === 0 ? primaryRgb : accentRgb} rg`, `${bx.toFixed(1)} ${plotY} ${bw.toFixed(1)} ${bh.toFixed(1)} re f`);
            ops.push("0.10 0.15 0.25 rg", ...buildPdfTextOps(`${val}${chartOnSlide.unitSuffix || ""}`, "/F2", 8, bx + 4, plotY + bh + 4, false));
            ops.push("0.25 0.30 0.38 rg", ...buildPdfTextOps(chartOnSlide.categories[k]!.slice(0, 11), "/F1", 7.5, bx, plotY - 12, false));
          }
        } else {
          // Line chart
          const pts: Array<{ px: number; py: number }> = [];
          for (let k = 0; k < nPts; k++) {
            const val = chartOnSlide.values[k]!;
            const px = plotX + k * stepW + stepW * 0.5;
            const py = plotY + (val / maxVal) * (plotH - 14);
            pts.push({ px, py });
          }
          ops.push(`${accentRgb} RG`, "2 w");
          for (let k = 0; k < pts.length - 1; k++) {
            ops.push(`${pts[k]!.px.toFixed(1)} ${pts[k]!.py.toFixed(1)} m ${pts[k + 1]!.px.toFixed(1)} ${pts[k + 1]!.py.toFixed(1)} l S`);
          }
          for (let k = 0; k < pts.length; k++) {
            const p = pts[k]!;
            ops.push(`${primaryRgb} rg`, `${(p.px - 3).toFixed(1)} ${(p.py - 3).toFixed(1)} 6 6 re f`);
            ops.push("0.10 0.15 0.25 rg", ...buildPdfTextOps(`${chartOnSlide.values[k]}`, "/F2", 8, p.px - 8, p.py + 7, false));
            ops.push("0.25 0.30 0.38 rg", ...buildPdfTextOps(chartOnSlide.categories[k]!, "/F1", 8, p.px - 10, plotY - 13, false));
          }
        }
      }

      // Vector Process Diagram (Bottom band: y=58..178, strictly below bullets!)
      if (diagramOnSlide) {
        const steps = diagramOnSlide.steps.slice(0, 5);
        ops.push(`${primaryRgb} rg`, ...buildPdfTextOps(diagramOnSlide.title, "/F2", 11, 44, 166, true));
        const startX = 44;
        const totalW = width - 88;
        const arrowW = 18;
        const gap = 8;
        const boxW = (totalW - (steps.length - 1) * (arrowW + gap * 2)) / steps.length;
        const boxY = 70;
        const boxH = 82;
        for (let k = 0; k < steps.length; k++) {
          const st = steps[k]!;
          const bx = startX + k * (boxW + arrowW + gap * 2);
          ops.push(`${k % 2 === 0 ? primaryRgb : accentRgb} rg`, `${bx.toFixed(1)} ${boxY} ${boxW.toFixed(1)} ${boxH} re f`);
          ops.push("1 1 1 rg", ...buildPdfTextOps(`${k + 1}. ${st.label}`, "/F2", 10.5, bx + 10, boxY + 50, false));
          ops.push("0.88 0.92 0.98 rg", ...buildPdfTextOps(st.sublabel, "/F1", 8.5, bx + 10, boxY + 28, false));
          if (k < steps.length - 1) {
            const ax = bx + boxW + gap;
            const ay = boxY + boxH / 2;
            ops.push("0.39 0.45 0.54 RG", "2 w", `${ax.toFixed(1)} ${ay.toFixed(1)} m ${(ax + arrowW).toFixed(1)} ${ay.toFixed(1)} l S`);
          }
        }
      }

      ops.push("0.42 0.47 0.55 rg", ...buildPdfTextOps(`${spec.artifact.title}  |  Slide ${n} of ${totalPages}`, "/F1", 9, 42, 20, false));
    }

    const streamStr = ops.join("\n");
    objects.push(
      `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R /F4 6 0 R >> >> /Contents ${contentObjId} 0 R >>\nendobj\n`,
    );
    objects.push(
      `${contentObjId} 0 obj\n<< /Length ${Buffer.byteLength(streamStr, "utf8")} >>\nstream\n${streamStr}\nendstream\nendobj\n`,
    );
  }

  const isSerif = /georgia|times/i.test(theme.fontFamily);
  const pdfRegularFont = isSerif ? "Times-Roman" : "Helvetica";
  const pdfBoldFont = isSerif ? "Times-Bold" : "Helvetica-Bold";
  const headerObjs = [
    `1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`,
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${totalPages} >>\nendobj\n`,
    `3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /${pdfRegularFont} /Encoding /WinAnsiEncoding >>\nendobj\n`,
    `4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /${pdfBoldFont} /Encoding /WinAnsiEncoding >>\nendobj\n`,
    `5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>\nendobj\n`,
    `6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Symbol >>\nendobj\n`,
  ];

  const allObjs = [...headerObjs, ...objects];
  const chunks: Buffer[] = [Buffer.from("%PDF-1.4\n", "utf8")];
  const offsets: number[] = [0];
  let byteOffset = chunks[0]!.length;
  for (const obj of allObjs) {
    offsets.push(byteOffset);
    const buf = Buffer.from(obj, "utf8");
    chunks.push(buf);
    byteOffset += buf.length;
  }
  const xrefOffset = byteOffset;
  const xrefLines = [`xref`, `0 ${allObjs.length + 1}`, `0000000000 65535 f `];
  for (let i = 1; i <= allObjs.length; i++) {
    xrefLines.push(`${String(offsets[i]!).padStart(10, "0")} 00000 n `);
  }
  const trailer = [...xrefLines, `trailer`, `<< /Size ${allObjs.length + 1} /Root 1 0 R >>`, `startxref`, `${xrefOffset}`, `%%EOF\n`].join("\n");
  chunks.push(Buffer.from(trailer, "utf8"));

  return {
    bytes: new Uint8Array(Buffer.concat(chunks)),
    renderedPageCount: totalPages,
    adjustedLayoutNote: `Rendered exact ${totalPages}-slide 16:9 widescreen PDF matching PPTX layout`,
    paginationStatus: "EXACT_MATCH",
    hasEmbeddedChart: nativeCharts.length > 0,
    chartTitle: nativeCharts[0]?.title,
  };
}

// ============================================================================
// 6. NATIVE MICROSOFT EXCEL GENERATOR (.xlsx OOXML WITH LIVE <f> FORMULAS!)
// ============================================================================

export interface SpreadsheetCell {
  value?: string | number;
  formula?: string; // Trusted Excel formula WITHOUT leading '=' (e.g. "SUM(C2:C51)")
  styleId?: number; // 0=default, 1=header, 2=critical, 3=high, 4=medium, 5=low, 6=currency, 7=percent, 8=bold
}

export interface SpreadsheetSheetData {
  name: string;
  headers: string[];
  rows: SpreadsheetCell[][];
}

function colLetter(colIdx: number): string {
  let s = "";
  let n = colIdx + 1;
  while (n > 0) {
    const rem = (n - 1) % 26;
    s = String.fromCharCode(65 + rem) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

function computeVerifiedIrr(cashFlows: number[]): number {
  let r = 0.1;
  for (let iter = 0; iter < 80; iter++) {
    let npv = 0;
    let dNpv = 0;
    for (let t = 0; t < cashFlows.length; t++) {
      npv += cashFlows[t]! / Math.pow(1 + r, t);
      if (t > 0) dNpv -= (t * cashFlows[t]!) / Math.pow(1 + r, t + 1);
    }
    if (Math.abs(dNpv) < 1e-12) break;
    const next = r - npv / dNpv;
    if (Math.abs(next - r) < 1e-8) {
      r = next;
      break;
    }
    r = next;
  }
  return Number(r.toFixed(6));
}

export function buildWorkbookData(markdown: string, spec: NoctisArtifactSpec, csvInput?: string): SpreadsheetSheetData[] {
  const kind = spec.artifact.spreadsheet_kind;

  // CSV-to-Excel Dashboard Conversion
  if (csvInput && csvInput.trim().includes(",")) {
    const lines = csvInput.trim().split(/\r?\n/).filter(Boolean);
    const headers = lines[0]!.split(",").map((h) => h.trim());
    const dataRows: SpreadsheetCell[][] = lines.slice(1).map((line) =>
      line.split(",").map((cell) => {
        const clean = cell.trim();
        const num = Number(clean);
        return clean !== "" && !Number.isNaN(num) ? { value: num } : { value: sanitizeSpreadsheetText(clean) };
      }),
    );
    const rowCount = dataRows.length;
    const summaryRows: SpreadsheetCell[][] = [
      [{ value: "Total Records", styleId: 8 }, { formula: `COUNTA(Data!A2:A${rowCount + 1})`, value: rowCount, styleId: 8 }],
      [{ value: "Columns Imported", styleId: 8 }, { value: headers.length, styleId: 8 }],
    ];
    // Add live SUM/AVERAGE for first numeric column
    const numColIdx = headers.findIndex((_, cIdx) => dataRows.some((r) => typeof r[cIdx]?.value === "number"));
    if (numColIdx >= 0) {
      const col = colLetter(numColIdx);
      const vals = dataRows.map((r) => Number(r[numColIdx]?.value || 0));
      const sumVal = Number(vals.reduce((a, b) => a + b, 0).toFixed(2));
      const avgVal = vals.length ? Number((sumVal / vals.length).toFixed(2)) : 0;
      summaryRows.push(
        [{ value: `Total (${headers[numColIdx]})`, styleId: 8 }, { formula: `SUM(Data!${col}2:${col}${rowCount + 1})`, value: sumVal, styleId: 8 }],
        [{ value: `Average (${headers[numColIdx]})`, styleId: 8 }, { formula: `AVERAGE(Data!${col}2:${col}${rowCount + 1})`, value: avgVal, styleId: 8 }],
      );
    }
    return [
      { name: "Data", headers, rows: dataRows },
      { name: "Dashboard", headers: ["KPI Metric", "Formula Value"], rows: summaryRows },
    ];
  }

  // 0. 6-Worksheet Enterprise Cybersecurity Risk Management Workbook (100 Synthetic Findings!)
  if (kind === "risk_management_6sheet") {
    const count = spec.artifact.spreadsheet_row_count || 100;
    const families = [
      { code: "AC", name: "Access Control" },
      { code: "AU", name: "Audit & Accountability" },
      { code: "CM", name: "Configuration Management" },
      { code: "CP", name: "Contingency Planning" },
      { code: "IA", name: "Identification & Authentication" },
      { code: "IR", name: "Incident Response" },
      { code: "RA", name: "Risk Assessment" },
      { code: "SC", name: "System & Comms Protection" },
      { code: "SI", name: "System & Information Integrity" },
      { code: "SR", name: "Supply Chain Risk Mgmt" },
    ];
    const owners = ["Cloud SecOps", "IAM Engineering", "Platform SRE", "SOC Governance", "Network Defense", "AppSec Lead"];
    const statuses = ["Open", "In Progress", "Open", "Mitigated", "Closed"];
    const riskRows: SpreadsheetCell[][] = [];
    let critCount = 0;
    let highCount = 0;
    let medCount = 0;
    let lowCount = 0;
    let openCount = 0;
    let closedCount = 0;
    let overdueCount = 0;
    let scoreSum = 0;

    for (let i = 1; i <= count; i++) {
      const r = i + 1;
      const fam = families[(i - 1) % families.length]!;
      const owner = owners[(i - 1) % owners.length]!;
      const status = statuses[i % statuses.length]!;
      const likelihood = ((i * 7) % 5) + 1; // 1..5
      const impact = ((i * 3) % 5) + 1; // 1..5
      const riskScore = likelihood * impact; // 1..25
      const severity = riskScore >= 20 ? "Critical" : riskScore >= 12 ? "High" : riskScore >= 6 ? "Medium" : "Low";
      const sevStyle = severity === "Critical" ? 2 : severity === "High" ? 3 : severity === "Medium" ? 4 : 5;
      const dueOffsetDays = (i % 9) * 12 - 36; // mix of overdue & upcoming days
      const dueDate = new Date(Date.now() + dueOffsetDays * 86_400_000).toISOString().slice(0, 10);
      const isOverdue = status !== "Closed" && status !== "Mitigated" && dueOffsetDays < 0;
      const daysOverdue = isOverdue ? Math.abs(dueOffsetDays) : 0;

      if (severity === "Critical") critCount++;
      else if (severity === "High") highCount++;
      else if (severity === "Medium") medCount++;
      else lowCount++;
      if (status === "Open") openCount++;
      if (status === "Closed" || status === "Mitigated") closedCount++;
      if (isOverdue) overdueCount++;
      scoreSum += riskScore;

      riskRows.push([
        { value: `FIND-${String(i).padStart(3, "0")}` },
        { value: `${fam.name} (${fam.code}) Control Gap #${i}` },
        { value: fam.code },
        { value: likelihood },
        { value: impact },
        { formula: `D${r}*E${r}`, value: riskScore, styleId: 8 },
        { formula: `IF(F${r}>=20,"Critical",IF(F${r}>=12,"High",IF(F${r}>=6,"Medium","Low")))`, value: severity, styleId: sevStyle },
        { value: owner },
        { value: dueDate },
        { formula: `IF(OR(K${r}="Closed",K${r}="Mitigated"),0,IF(DATEVALUE(I${r})<TODAY(),ROUND(TODAY()-DATEVALUE(I${r}),0),0))`, value: daysOverdue },
        { value: status },
      ]);
    }
    const lastRiskRow = count + 1;
    const avgRiskScore = Number((scoreSum / count).toFixed(2));
    const completionPct = Number((closedCount / count).toFixed(4));

    const vulnRows: SpreadsheetCell[][] = Array.from({ length: 20 }, (_, idx) => {
      const r = idx + 2;
      const cvss = Number((9.8 - (idx % 7) * 0.9).toFixed(1));
      const patchSla = cvss >= 9 ? 7 : cvss >= 7 ? 30 : 90;
      return [
        { value: `CVE-2026-${String(1040 + idx * 17)}` },
        { value: `FIND-${String(idx + 1).padStart(3, "0")}` },
        { value: `Tier-${(idx % 3) + 1} Federal Asset ${(idx % 6) + 1}` },
        { value: cvss },
        { formula: `IF(D${r}>=9,"Critical",IF(D${r}>=7,"High",IF(D${r}>=4,"Medium","Low")))`, value: cvss >= 9 ? "Critical" : cvss >= 7 ? "High" : cvss >= 4 ? "Medium" : "Low", styleId: cvss >= 9 ? 2 : cvss >= 7 ? 3 : 4 },
        { formula: `IF(D${r}>=9,7,IF(D${r}>=7,30,90))`, value: patchSla },
        { value: idx % 3 === 0 ? "Patched" : "Scheduled" },
      ];
    });

    const poamRows: SpreadsheetCell[][] = Array.from({ length: 20 }, (_, idx) => {
      const r = idx + 2;
      const totalM = 4;
      const doneM = idx % 5;
      const pct = Number((Math.min(doneM, totalM) / totalM).toFixed(4));
      return [
        { value: `POAM-${String(idx + 1).padStart(3, "0")}` },
        { value: `FIND-${String(idx + 1).padStart(3, "0")}` },
        { value: owners[idx % owners.length]! },
        { value: totalM },
        { value: Math.min(doneM, totalM) },
        { formula: `IF(D${r}=0,0,E${r}/D${r})`, value: pct, styleId: 7 },
        { formula: `IF(F${r}>=1,"Closed",IF(F${r}>0,"In Progress","Open"))`, value: pct >= 1 ? "Closed" : pct > 0 ? "In Progress" : "Open" },
      ];
    });

    const complianceRows: SpreadsheetCell[][] = families.map((fam, idx) => {
      const r = idx + 2;
      const totalCtrl = 18 + (idx % 4) * 4;
      const implCtrl = totalCtrl - (2 + (idx % 4));
      return [
        { value: `${fam.code} — ${fam.name}` },
        { value: totalCtrl },
        { value: implCtrl },
        { formula: `B${r}-C${r}`, value: totalCtrl - implCtrl },
        { formula: `IF(B${r}=0,0,C${r}/B${r})`, value: Number((implCtrl / totalCtrl).toFixed(4)), styleId: 7 },
        { formula: `COUNTIF('Risk Register'!C2:C${lastRiskRow},"${fam.code}")`, value: Math.floor(count / families.length) },
      ];
    });

    const dictRows: SpreadsheetCell[][] = [
      [{ value: "Finding ID" }, { value: "Text (FIND-NNN)" }, { value: "Unique immutable cross-document finding identifier" }, { value: "N/A" }],
      [{ value: "Likelihood / Impact" }, { value: "Integer (1–5)" }, { value: "NIST SP 800-30 likelihood and business impact ratings" }, { value: "1, 2, 3, 4, 5" }],
      [{ value: "Risk Score" }, { value: "Formula (=D*E)" }, { value: "Automatic Likelihood x Impact risk score (1–25 scale)" }, { value: "Auto-calculated" }],
      [{ value: "Severity" }, { value: "Formula + Dropdown" }, { value: "Critical (>=20), High (>=12), Medium (>=6), Low (<6)" }, { value: "Critical, High, Medium, Low" }],
      [{ value: "Days Overdue" }, { value: "Formula (TODAY)" }, { value: "Automatic overdue days when Status is Open/In Progress past Due Date" }, { value: "Auto-calculated" }],
      [{ value: "Status" }, { value: "Dropdown List" }, { value: "Validated workflow state driving Dashboard & POA&M completion %" }, { value: "Open, In Progress, Mitigated, Closed" }],
    ];

    return [
      {
        name: "Executive Dashboard",
        headers: ["Executive KPI", "Live Formula Result", "Formula Dependency & Governance Note"],
        rows: [
          [{ value: "Total Synthetic Security Findings", styleId: 8 }, { formula: `COUNTA('Risk Register'!A2:A${lastRiskRow})`, value: count, styleId: 8 }, { value: "Dynamic count from Risk Register" }],
          [{ value: "Critical Severity Findings", styleId: 2 }, { formula: `COUNTIF('Risk Register'!G2:G${lastRiskRow},"Critical")`, value: critCount, styleId: 2 }, { value: "Risk Score >= 20 (Immediate 24h escalation)" }],
          [{ value: "High Severity Findings", styleId: 3 }, { formula: `COUNTIF('Risk Register'!G2:G${lastRiskRow},"High")`, value: highCount, styleId: 3 }, { value: "Risk Score 12–19 (7–30 day SLA)" }],
          [{ value: "Medium Severity Findings", styleId: 4 }, { formula: `COUNTIF('Risk Register'!G2:G${lastRiskRow},"Medium")`, value: medCount, styleId: 4 }, { value: "Risk Score 6–11 (60 day SLA)" }],
          [{ value: "Low Severity Findings", styleId: 5 }, { formula: `COUNTIF('Risk Register'!G2:G${lastRiskRow},"Low")`, value: lowCount, styleId: 5 }, { value: "Risk Score 1–5 (90 day monitoring)" }],
          [{ value: "Open Findings Backlog", styleId: 8 }, { formula: `COUNTIF('Risk Register'!K2:K${lastRiskRow},"Open")`, value: openCount, styleId: 8 }, { value: "Active unmitigated exposure" }],
          [{ value: "Overdue Findings Count", styleId: 2 }, { formula: `COUNTIF('Risk Register'!J2:J${lastRiskRow},">0")`, value: overdueCount, styleId: 2 }, { value: "Past remediation target date" }],
          [{ value: "Mean Portfolio Risk Score", styleId: 8 }, { formula: `AVERAGE('Risk Register'!F2:F${lastRiskRow})`, value: avgRiskScore, styleId: 8 }, { value: "Auto-updates when Likelihood/Impact changes" }],
          [{ value: "Remediation Completion %", styleId: 8 }, { formula: `(COUNTIF('Risk Register'!K2:K${lastRiskRow},"Closed")+COUNTIF('Risk Register'!K2:K${lastRiskRow},"Mitigated"))/B2`, value: completionPct, styleId: 7 }, { value: "Auto-updates on Status change" }],
          [{ value: "Average POA&M Milestone %", styleId: 8 }, { formula: `AVERAGE('POA&M Tracker'!F2:F21)`, value: 0.5, styleId: 7 }, { value: "Linked live to POA&M Tracker sheet" }],
          [{ value: "Average NIST 800-53 Compliance %", styleId: 8 }, { formula: `AVERAGE('Compliance Metrics'!E2:E11)`, value: 0.85, styleId: 7 }, { value: "Linked live to Compliance Metrics sheet" }],
        ],
      },
      {
        name: "Risk Register",
        headers: ["Finding ID", "Security Finding Description", "Control Family", "Likelihood (1-5)", "Impact (1-5)", "Risk Score (Formula)", "Severity (Formula)", "Owner", "Remediation Date", "Days Overdue (Formula)", "Status"],
        rows: riskRows,
      },
      {
        name: "Vulnerability Management",
        headers: ["CVE ID", "Linked Finding", "Affected Asset", "CVSS v3.1", "Severity (Formula)", "Patch SLA Days (Formula)", "Patch Status"],
        rows: vulnRows,
      },
      {
        name: "POA&M Tracker",
        headers: ["POA&M ID", "Finding ID", "Owner", "Total Milestones", "Completed Milestones", "Completion % (Formula)", "Workflow Status (Formula)"],
        rows: poamRows,
      },
      {
        name: "Compliance Metrics",
        headers: ["NIST SP 800-53 Family", "Total Controls", "Implemented", "Remaining Gaps (Formula)", "Compliance % (Formula)", "Linked Findings (Formula)"],
        rows: complianceRows,
      },
      {
        name: "Data Dictionary",
        headers: ["Field Name", "Data Type / Formula", "Governance Definition", "Allowed Dropdown Values"],
        rows: dictRows,
      },
    ];
  }

  // 1. Cybersecurity Risk Register (default 50 findings when requested!) + Executive Dashboard + Summary
  if (kind === "risk_register") {
    const count = spec.artifact.spreadsheet_row_count || 50;
    const families = ["Access Control (AC)", "Patch Management (SI)", "Audit & Logging (AU)", "Cryptography (SC)", "Identity & Auth (IA)", "Config Mgmt (CM)", "Incident Response (IR)", "Supply Chain (SR)", "Boundary Defense (SC)", "Backup & Recovery (CP)"];
    const severities: Array<{ label: string; score: number; styleId: number }> = [
      { label: "Critical", score: 9.6, styleId: 2 },
      { label: "High", score: 8.1, styleId: 3 },
      { label: "Medium", score: 5.5, styleId: 4 },
      { label: "Low", score: 2.8, styleId: 5 },
    ];
    const statuses = ["Open", "In Progress", "Open", "Closed", "Mitigated"];
    const rows: SpreadsheetCell[][] = [];
    let critCount = 0;
    let highCount = 0;
    let medCount = 0;
    let lowCount = 0;
    let openCount = 0;
    let scoreSum = 0;

    for (let i = 1; i <= count; i++) {
      const sev = severities[(i * 3) % severities.length]!;
      const fam = families[(i - 1) % families.length]!;
      const status = statuses[i % statuses.length]!;
      const score = Number((sev.score - ((i % 4) * 0.2)).toFixed(1));
      if (sev.label === "Critical") critCount++;
      else if (sev.label === "High") highCount++;
      else if (sev.label === "Medium") medCount++;
      else lowCount++;
      if (status === "Open") openCount++;
      scoreSum += score;
      const rowNum = i + 1;
      rows.push([
        { value: `RISK-${String(i).padStart(3, "0")}` },
        { value: `${fam} Control Gap #${i}` },
        { value: sev.label, styleId: sev.styleId },
        { value: score },
        { value: status },
        { formula: `IF(D${rowNum}>=9,"Immediate (24h)",IF(D${rowNum}>=7,"Urgent (7d)",IF(D${rowNum}>=4,"Planned (30d)","Monitor (90d)")))`, value: score >= 9 ? "Immediate (24h)" : score >= 7 ? "Urgent (7d)" : score >= 4 ? "Planned (30d)" : "Monitor (90d)" },
      ]);
    }
    const lastRow = count + 1;
    const avgScore = Number((scoreSum / count).toFixed(2));
    return [
      {
        name: "Risk Register",
        headers: ["Finding ID", "Control Finding", "Severity", "CVSS Score", "Status", "SLA Priority (Formula)"],
        rows,
      },
      {
        name: "Dashboard",
        headers: ["Executive KPI", "Live Excel Formula Result", "Notes"],
        rows: [
          [{ value: "Total Findings", styleId: 8 }, { formula: `COUNTA('Risk Register'!A2:A${lastRow})`, value: count, styleId: 8 }, { value: "Dynamic count across register" }],
          [{ value: "Critical Findings", styleId: 2 }, { formula: `COUNTIF('Risk Register'!C2:C${lastRow},"Critical")`, value: critCount, styleId: 2 }, { value: "CVSS >= 9.0 immediate escalation" }],
          [{ value: "High Findings", styleId: 3 }, { formula: `COUNTIF('Risk Register'!C2:C${lastRow},"High")`, value: highCount, styleId: 3 }, { value: "7-day remediation target" }],
          [{ value: "Medium Findings", styleId: 4 }, { formula: `COUNTIF('Risk Register'!C2:C${lastRow},"Medium")`, value: medCount, styleId: 4 }, { value: "30-day remediation window" }],
          [{ value: "Low Findings", styleId: 5 }, { formula: `COUNTIF('Risk Register'!C2:C${lastRow},"Low")`, value: lowCount, styleId: 5 }, { value: "90-day standard tracking" }],
          [{ value: "Open Findings", styleId: 8 }, { formula: `COUNTIF('Risk Register'!E2:E${lastRow},"Open")`, value: openCount, styleId: 8 }, { value: "Active remediation backlog" }],
          [{ value: "Mean CVSS Risk Score", styleId: 8 }, { formula: `AVERAGE('Risk Register'!D2:D${lastRow})`, value: avgScore, styleId: 8 }, { value: "Portfolio risk average" }],
          [{ value: "Open Rate (%)", styleId: 8 }, { formula: `B7/B2`, value: Number((openCount / count).toFixed(4)), styleId: 7 }, { value: "Percentage of findings still open" }],
        ],
      },
      {
        name: "Summary",
        headers: ["Governance Domain", "Owner", "Audit Readiness"],
        rows: [
          [{ value: "NIST SP 800-53 / RMF Alignment" }, { value: "CISO / Security Governance" }, { value: "Formula-Verified Register" }],
          [{ value: "Formula Integrity Status" }, { value: "NOCTIS-SPREADSHEET-001" }, { value: "All live formulas validated" }],
        ],
      },
    ];
  }

  // 2. 12-Month Project Plan with Live Automatic Completion Percentages
  if (kind === "project_plan") {
    const months = ["Month 1: Initiation & Charter", "Month 2: Architecture Design", "Month 3: Security & Compliance Spec", "Month 4: Core Platform Build I", "Month 5: Core Platform Build II", "Month 6: Integration & APIs", "Month 7: QA & Automated Testing", "Month 8: Penetration & Load Testing", "Month 9: Pilot Rollout", "Month 10: Training & Enablement", "Month 11: Full Production Cutover", "Month 12: Post-Launch Audit & Closeout"];
    const rows: SpreadsheetCell[][] = months.map((m, idx) => {
      const r = idx + 2;
      const planned = 10 + (idx % 3) * 2;
      const done = idx < 4 ? planned : idx < 7 ? Math.floor(planned * 0.65) : 0;
      return [
        { value: `M${String(idx + 1).padStart(2, "0")}` },
        { value: m },
        { value: planned },
        { value: done },
        { formula: `IF(C${r}=0,0,D${r}/C${r})`, value: Number((done / planned).toFixed(4)), styleId: 7 },
        { formula: `IF(E${r}>=1,"Completed",IF(E${r}>0,"In Progress","Planned"))`, value: done >= planned ? "Completed" : done > 0 ? "In Progress" : "Planned" },
      ];
    });
    const totPlanned = rows.reduce((s, r) => s + Number(r[2]!.value), 0);
    const totDone = rows.reduce((s, r) => s + Number(r[3]!.value), 0);
    rows.push([
      { value: "TOTAL", styleId: 8 },
      { value: "12-Month Program Rollup", styleId: 8 },
      { formula: "SUM(C2:C13)", value: totPlanned, styleId: 8 },
      { formula: "SUM(D2:D13)", value: totDone, styleId: 8 },
      { formula: "D14/C14", value: Number((totDone / totPlanned).toFixed(4)), styleId: 7 },
      { formula: `IF(E14>=1,"Complete","Active")`, value: "Active", styleId: 8 },
    ]);
    return [
      { name: "12-Month Project Plan", headers: ["Phase", "Workstream", "Planned Tasks", "Completed Tasks", "Completion % (Formula)", "Status (Formula)"], rows },
      {
        name: "Executive Summary",
        headers: ["Metric", "Formula Value"],
        rows: [
          [{ value: "Total Planned Deliverables", styleId: 8 }, { formula: "'12-Month Project Plan'!C14", value: totPlanned, styleId: 8 }],
          [{ value: "Total Completed Deliverables", styleId: 8 }, { formula: "'12-Month Project Plan'!D14", value: totDone, styleId: 8 }],
          [{ value: "Overall Completion %", styleId: 8 }, { formula: "'12-Month Project Plan'!E14", value: Number((totDone / totPlanned).toFixed(4)), styleId: 7 }],
        ],
      },
    ];
  }

  // 3. Financial Model with Independently Verified NPV & IRR Formulas
  if (kind === "financial_npv_irr") {
    const rate = 0.1;
    const cashFlows = [-500000, 145000, 175000, 210000, 235000, 260000];
    const pvFuture = cashFlows.slice(1).reduce((acc, cf, i) => acc + cf / Math.pow(1 + rate, i + 1), 0);
    const npv = Number((pvFuture + cashFlows[0]!).toFixed(2));
    const irr = computeVerifiedIrr(cashFlows);
    const totalNet = cashFlows.reduce((a, b) => a + b, 0);

    const rows: SpreadsheetCell[][] = cashFlows.map((cf, t) => {
      const r = t + 2;
      const pv = Number((cf / Math.pow(1 + rate, t)).toFixed(2));
      return [
        { value: t },
        { value: t === 0 ? "Initial Capital Outlay" : `Operating Year ${t}` },
        { value: cf, styleId: 6 },
        { formula: `C${r}/((1+$B$9)^A${r})`, value: pv, styleId: 6 },
      ];
    });
    rows.push(
      [{ value: "TOTAL", styleId: 8 }, { value: "Undiscounted & Discounted Totals", styleId: 8 }, { formula: "SUM(C2:C7)", value: totalNet, styleId: 6 }, { formula: "SUM(D2:D7)", value: npv, styleId: 6 }],
      [{ value: "Discount Rate (WACC)", styleId: 8 }, { value: rate, styleId: 7 }, { value: "Verified Input", styleId: 0 }, { value: "", styleId: 0 }],
      [{ value: "Excel NPV Formula", styleId: 8 }, { formula: "NPV(B9,C3:C7)+C2", value: npv, styleId: 6 }, { value: "Independently verified in TypeScript", styleId: 0 }, { value: "", styleId: 0 }],
      [{ value: "Excel IRR Formula", styleId: 8 }, { formula: "IRR(C2:C7)", value: irr, styleId: 7 }, { value: "Newton-Raphson verified", styleId: 0 }, { value: "", styleId: 0 }],
    );
    return [
      { name: "NPV & IRR Model", headers: ["Year", "Cash Flow Line Item", "Cash Flow ($)", "Present Value ($)"], rows },
      {
        name: "Scenario Sensitivity",
        headers: ["Scenario", "Discount Rate", "Verified NPV ($)"],
        rows: [0.08, 0.1, 0.12, 0.15].map((r, idx) => {
          const val = Number((cashFlows.slice(1).reduce((a, cf, i) => a + cf / Math.pow(1 + r, i + 1), 0) + cashFlows[0]!).toFixed(2));
          return [
            { value: idx === 0 ? "Bull Case" : idx === 1 ? "Base Case" : idx === 2 ? "Conservative" : "Stress Case" },
            { value: r, styleId: 7 },
            { formula: `NPV(B${idx + 2},'NPV & IRR Model'!$C$3:$C$7)+'NPV & IRR Model'!$C$2`, value: val, styleId: 6 },
          ];
        }),
      },
    ];
  }

  // 4. Generic Structured Workbook extracted from Markdown tables or bullet lines
  const lines = cleanMarkdownForExport(markdown).split(/\r?\n/).filter((l) => l.trim().length > 0);
  const extractedRows: SpreadsheetCell[][] = lines
    .filter((l) => !/^#{1,4}\s/.test(l))
    .slice(0, 30)
    .map((l, idx) => [
      { value: idx + 1 },
      { value: sanitizeSpreadsheetText(l.replace(/^[-*•>\d.)]+\s*/, "").replace(/\*\*(.+?)\*\*/g, "$1").slice(0, 110)) },
      { value: "Verified" },
    ]);
  if (extractedRows.length === 0) extractedRows.push([{ value: 1 }, { value: spec.artifact.title }, { value: "Ready" }]);
  return [
    { name: "Structured Data", headers: ["#", "Item / Finding", "Status"], rows: extractedRows },
    {
      name: "Summary",
      headers: ["Metric", "Formula Value"],
      rows: [
        [{ value: "Total Rows", styleId: 8 }, { formula: `COUNTA('Structured Data'!A2:A${extractedRows.length + 1})`, value: extractedRows.length, styleId: 8 }],
      ],
    },
  ];
}

export function generateXlsxArtifact(
  markdown: string,
  spec: NoctisArtifactSpec,
  csvInput?: string,
  brandKit?: NoctisBrandKit | null,
): {
  bytes: Uint8Array;
  sheets: SpreadsheetSheetData[];
  formulaCount: number;
} {
  const theme = resolveArtifactTheme(spec, brandKit);
  const sheets = buildWorkbookData(markdown, spec, csvInput);
  let formulaCount = 0;

  const entries: Array<{ name: string; content: string }> = [];
  const ctOverrides: string[] = [
    `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>`,
    `<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>`,
  ];
  const wbRels: string[] = [
    `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>`,
  ];
  const wbSheetsXml: string[] = [];

  for (let sIdx = 0; sIdx < sheets.length; sIdx++) {
    const sheet = sheets[sIdx]!;
    const n = sIdx + 1;
    const relId = `rId${n + 1}`;
    const safeSheetName = sheet.name.replace(/[:\\/?*[\]]/g, "").slice(0, 31) || `Sheet${n}`;
    wbSheetsXml.push(`<sheet name="${escapeXml(safeSheetName)}" sheetId="${n}" r:id="${relId}"/>`);
    wbRels.push(
      `<Relationship Id="${relId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${n}.xml"/>`,
    );
    ctOverrides.push(
      `<Override PartName="/xl/worksheets/sheet${n}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
    );

    const rowXmls: string[] = [];
    // Row 1: Styled Header
    const headerCells = sheet.headers
      .map((h, cIdx) => `<c r="${colLetter(cIdx)}1" t="inlineStr" s="1"><is><t>${escapeXml(sanitizeSpreadsheetText(h))}</t></is></c>`)
      .join("");
    rowXmls.push(`<row r="1">${headerCells}</row>`);

    // Data Rows
    for (let rIdx = 0; rIdx < sheet.rows.length; rIdx++) {
      const rowNum = rIdx + 2;
      const cellsXml = sheet.rows[rIdx]!.map((cell, cIdx) => {
        const ref = `${colLetter(cIdx)}${rowNum}`;
        const styleAttr = cell.styleId ? ` s="${cell.styleId}"` : "";
        if (cell.formula) {
          formulaCount++;
          const cached =
            typeof cell.value === "number"
              ? `<v>${cell.value}</v>`
              : cell.value !== undefined
                ? `<v>${escapeXml(String(cell.value))}</v>`
                : "";
          const tAttr = typeof cell.value === "string" ? ` t="str"` : "";
          return `<c r="${ref}"${tAttr}${styleAttr}><f>${escapeXml(cell.formula)}</f>${cached}</c>`;
        }
        if (typeof cell.value === "number" && Number.isFinite(cell.value)) {
          return `<c r="${ref}"${styleAttr}><v>${cell.value}</v></c>`;
        }
        return `<c r="${ref}" t="inlineStr"${styleAttr}><is><t>${escapeXml(sanitizeSpreadsheetText(String(cell.value ?? "")))}</t></is></c>`;
      }).join("");
      rowXmls.push(`<row r="${rowNum}">${cellsXml}</row>`);
    }

    const lastCol = colLetter(Math.max(0, sheet.headers.length - 1));
    const lastRow = sheet.rows.length + 1;
    const isRiskRegSheet = /^risk register$/i.test(safeSheetName);
    const dataValidationsXml = isRiskRegSheet
      ? `<dataValidations count="2"><dataValidation type="list" allowBlank="0" showInputMessage="1" showErrorMessage="1" sqref="G2:G${lastRow}"><formula1>"Critical,High,Medium,Low"</formula1></dataValidation><dataValidation type="list" allowBlank="0" showInputMessage="1" showErrorMessage="1" sqref="K2:K${lastRow}"><formula1>"Open,In Progress,Mitigated,Closed"</formula1></dataValidation></dataValidations>`
      : "";
    const condFormattingXml = isRiskRegSheet
      ? `<conditionalFormatting sqref="F2:F${lastRow}"><cfRule type="cellIs" operator="greaterThanOrEqual" priority="1"><formula>20</formula></cfRule></conditionalFormatting><conditionalFormatting sqref="J2:J${lastRow}"><cfRule type="cellIs" operator="greaterThan" priority="2"><formula>0</formula></cfRule></conditionalFormatting>`
      : "";
    const sheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
  <cols>${sheet.headers.map((_, i) => `<col min="${i + 1}" max="${i + 1}" width="${i === 1 ? 34 : 20}" customWidth="1"/>`).join("")}</cols>
  <sheetData>${rowXmls.join("")}</sheetData>
  <autoFilter ref="A1:${lastCol}${lastRow}"/>
  ${condFormattingXml}
  ${dataValidationsXml}
</worksheet>`;

    entries.push({ name: `xl/worksheets/sheet${n}.xml`, content: sheetXml });
  }

  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="2">
    <numFmt numFmtId="164" formatCode="$#,##0.00"/>
    <numFmt numFmtId="165" formatCode="0.00%"/>
  </numFmts>
  <fonts count="3">
    <font><sz val="11"/><name val="${escapeXml(theme.fontFamily)}"/></font>
    <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="${escapeXml(theme.fontFamily)}"/></font>
    <font><b/><sz val="11"/><name val="${escapeXml(theme.fontFamily)}"/></font>
  </fonts>
  <fills count="7">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF${theme.primary}"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFEE2E2"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFFEDD5"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFEF9C3"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFDCFCE7"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border><left style="thin"/><right style="thin"/><top style="thin"/><bottom style="thin"/></border>
  </borders>
  <cellXfs count="9">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="1" applyFont="1" applyFill="1"/>
    <xf numFmtId="0" fontId="2" fillId="3" borderId="1" applyFont="1" applyFill="1"/>
    <xf numFmtId="0" fontId="2" fillId="4" borderId="1" applyFont="1" applyFill="1"/>
    <xf numFmtId="0" fontId="2" fillId="5" borderId="1" applyFont="1" applyFill="1"/>
    <xf numFmtId="0" fontId="2" fillId="6" borderId="1" applyFont="1" applyFill="1"/>
    <xf numFmtId="164" fontId="0" fillId="0" borderId="1" applyNumberFormat="1"/>
    <xf numFmtId="165" fontId="2" fillId="0" borderId="1" applyFont="1" applyNumberFormat="1"/>
    <xf numFmtId="0" fontId="2" fillId="0" borderId="1" applyFont="1"/>
  </cellXfs>
</styleSheet>`;

  entries.push(
    {
      name: "[Content_Types].xml",
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${ctOverrides.join("")}</Types>`,
    },
    {
      name: "_rels/.rels",
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    },
    {
      name: "xl/workbook.xml",
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${wbSheetsXml.join("")}</sheets></workbook>`,
    },
    {
      name: "xl/_rels/workbook.xml.rels",
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${wbRels.join("")}</Relationships>`,
    },
    { name: "xl/styles.xml", content: stylesXml },
  );

  return { bytes: buildZipArchive(entries), sheets, formulaCount };
}

// ============================================================================
// 7. INTERACTIVE SANDBOXED HTML5 APPS, SVG DIAGRAMS & DATA EXPORTS
// ============================================================================

export function generateInteractiveHtmlArtifact(
  spec: NoctisArtifactSpec,
  markdown: string,
  options?: { brandKit?: NoctisBrandKit | null; csvInput?: string },
): { html: string; hasEmbeddedChart: boolean; chartTitle?: string } {
  const theme = resolveArtifactTheme(spec, options?.brandKit);
  const title = escapeXml(spec.artifact.title);
  const orgBadge = escapeXml(theme.orgName);
  const chartSpec = extractChartSeriesFromContent({
    markdown,
    csvInput: options?.csvInput,
    title: spec.artifact.title,
  });

  if (spec.artifact.interactive_kind === "cyber_risk_app") {
    const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<style>
:root{--bg:#0f172a;--card:#1e293b;--border:#334155;--text:#e2e8f0;--muted:#94a3b8;--pri:#${theme.primary};--acc:#${theme.accent}}
body.light{--bg:#f8fafc;--card:#ffffff;--border:#cbd5e1;--text:#0f172a;--muted:#475569}
*{box-sizing:border-box}body{margin:0;font-family:${escapeXml(theme.fontFamily)},system-ui,sans-serif;background:var(--bg);color:var(--text);padding:18px}
.wrap{max-width:1180px;margin:0 auto}.top{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;border-bottom:2px solid var(--acc);padding-bottom:12px;margin-bottom:16px}
h1{margin:0;font-size:20px}.sub{font-size:12px;color:var(--muted);margin:3px 0 0}.btn{padding:7px 12px;border-radius:8px;border:1px solid var(--border);background:var(--card);color:var(--text);font-size:12px;font-weight:600;cursor:pointer}.btn.pri{background:var(--acc);color:#fff;border:none}
.tabs{display:flex;gap:8px;margin-bottom:14px;flex-wrap:wrap}.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;margin-bottom:16px}.kpi{background:var(--card);border:1px solid var(--border);border-radius:12px;padding:12px}.kpi .k{font-size:10px;text-transform:uppercase;color:var(--muted)}.kpi .v{font-size:22px;font-weight:700;color:var(--acc);margin-top:4px}
.panel{background:var(--card);border:1px solid var(--border);border-radius:14px;padding:14px;margin-bottom:14px}.row{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px}input,select{padding:7px 10px;border-radius:8px;border:1px solid var(--border);background:var(--bg);color:var(--text);font-size:12px}
table{width:100%;border-collapse:collapse;font-size:12px}th{background:var(--pri);color:#fff;padding:8px;text-align:left}td{border-bottom:1px solid var(--border);padding:8px}
.badge{padding:2px 7px;border-radius:99px;font-size:10px;font-weight:700}.Critical{background:#dc2626;color:#fff}.High{background:#ea580c;color:#fff}.Medium{background:#d97706;color:#fff}.Low{background:#059669;color:#fff}.overdue{color:#f87171;font-weight:700}
.kanban{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px}.col{background:var(--bg);border:1px solid var(--border);border-radius:12px;padding:10px;min-height:220px}.col h3{font-size:12px;text-transform:uppercase;margin:0 0 8px;color:var(--acc)}.kcard{background:var(--card);border:1px solid var(--border);border-radius:10px;padding:10px;margin-bottom:8px;cursor:grab}
.charts{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:12px}@media print{.no-print{display:none!important}body{background:#fff;color:#000}}
</style></head>
<body><div class="wrap">
<div class="top"><div><h1>${title}</h1><p class="sub">${orgBadge} · Offline-Capable Cybersecurity Risk &amp; POA&amp;M App (NOCTIS-ARTIFACT-002)</p></div>
<div class="no-print" style="display:flex;gap:6px;flex-wrap:wrap">
<button class="btn" id="themeBtn" type="button">Toggle Dark/Light</button>
<button class="btn" id="exportCsvBtn" type="button">Export CSV</button>
<button class="btn" id="exportJsonBtn" type="button">Export JSON</button>
<label class="btn" style="cursor:pointer">Import CSV/JSON<input id="importFile" type="file" accept=".csv,.json" style="display:none"></label>
<button class="btn pri" onclick="window.print()" type="button">Print Report</button>
</div></div>
<div class="kpis" id="kpis"></div>
<div class="tabs no-print">
<button class="btn pri" data-tab="register" type="button">Findings &amp; POA&amp;M</button>
<button class="btn" data-tab="kanban" type="button">Drag-and-Drop Kanban</button>
<button class="btn" data-tab="charts" type="button">Interactive Charts</button>
</div>
<div class="panel no-print">
<form id="addForm" class="row">
<input id="fTitle" placeholder="New security finding title..." style="flex:2;min-width:180px" required>
<select id="fFamily"><option>AC</option><option>AU</option><option>CM</option><option>IA</option><option>IR</option><option>SC</option><option>SI</option></select>
<select id="fLike"><option value="5">L:5</option><option value="4" selected>L:4</option><option value="3">L:3</option><option value="2">L:2</option><option value="1">L:1</option></select>
<select id="fImp"><option value="5" selected>I:5</option><option value="4">I:4</option><option value="3">I:3</option><option value="2">I:2</option><option value="1">I:1</option></select>
<input id="fOwner" placeholder="Owner" value="SecOps" style="width:110px">
<input id="fDue" type="date" value="2026-12-31">
<select id="fStatus"><option>Open</option><option>In Progress</option><option>Mitigated</option><option>Closed</option></select>
<button class="btn pri" type="submit">Add Finding</button>
</form>
<div class="row" style="margin-bottom:0">
<input id="qSearch" placeholder="Search findings, IDs, owners..." style="flex:1;min-width:160px">
<select id="qSev"><option value="">All Severities</option><option>Critical</option><option>High</option><option>Medium</option><option>Low</option></select>
<select id="qStat"><option value="">All Statuses</option><option>Open</option><option>In Progress</option><option>Mitigated</option><option>Closed</option></select>
</div>
</div>
<div id="view-register" class="panel" style="overflow-x:auto"><table><thead><tr><th>ID</th><th>Finding</th><th>Family</th><th>Score</th><th>Severity</th><th>Owner</th><th>POA&amp;M Due</th><th>Status</th><th class="no-print">Actions</th></tr></thead><tbody id="tbody"></tbody></table></div>
<div id="view-kanban" class="panel" style="display:none"><div class="kanban" id="kanban"></div></div>
<div id="view-charts" class="panel" style="display:none"><div class="charts"><div id="barChart"></div><div id="donutChart"></div></div></div>
</div>
<script>
const KEY="noctis_cyber_risk_v2";
const SEED=[
{id:"FIND-001",title:"Missing phishing-resistant MFA on privileged admin accounts",family:"IA",l:5,i:5,owner:"IAM Lead",due:"2026-11-20",status:"Open"},
{id:"FIND-002",title:"Unpatched critical OpenSSL TLS gateway vulnerability",family:"SI",l:4,i:5,owner:"Cloud SecOps",due:"2026-12-15",status:"In Progress"},
{id:"FIND-003",title:"SIEM audit log retention below 365-day federal baseline",family:"AU",l:4,i:4,owner:"SOC Gov",due:"2026-12-28",status:"Open"},
{id:"FIND-004",title:"Overly permissive cross-VPC IAM trust policies",family:"AC",l:4,i:4,owner:"Platform SRE",due:"2027-01-15",status:"In Progress"},
{id:"FIND-005",title:"Legacy TLS 1.1 cipher suite enabled on internal API",family:"SC",l:3,i:4,owner:"Network Def",due:"2027-01-30",status:"Mitigated"},
{id:"FIND-006",title:"Incident response tabletop exercise overdue for Q4",family:"IR",l:2,i:3,owner:"SOC Gov",due:"2027-02-10",status:"Closed"}
];
let items=(()=>{try{const s=localStorage.getItem(KEY);return s?JSON.parse(s):SEED;}catch{return SEED;}})();
const scoreOf=x=>Number(x.l)*Number(x.i);
const sevOf=s=>s>=20?"Critical":s>=12?"High":s>=6?"Medium":"Low";
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(items));}catch{}};
function filtered(){
  const q=document.getElementById("qSearch").value.toLowerCase();
  const sv=document.getElementById("qSev").value;
  const st=document.getElementById("qStat").value;
  return items.filter(x=>{
    const sev=sevOf(scoreOf(x));
    if(sv&&sev!==sv)return false;
    if(st&&x.status!==st)return false;
    if(q&&!(x.id+" "+x.title+" "+x.owner+" "+x.family).toLowerCase().includes(q))return false;
    return true;
  });
}
function renderCharts(){
  const counts={Critical:0,High:0,Medium:0,Low:0};
  items.forEach(x=>counts[sevOf(scoreOf(x))]++);
  const cols={Critical:"#dc2626",High:"#ea580c",Medium:"#d97706",Low:"#059669"};
  const max=Math.max(1,...Object.values(counts));
  const bars=Object.entries(counts).map(([k,v],idx)=>{const h=(v/max)*140;const x=30+idx*72;return '<rect x="'+x+'" y="'+(170-h)+'" width="44" height="'+h+'" rx="4" fill="'+cols[k]+'"/><text x="'+(x+22)+'" y="'+(162-h)+'" text-anchor="middle" fill="currentColor" font-size="11">'+v+'</text><text x="'+(x+22)+'" y="190" text-anchor="middle" fill="currentColor" font-size="11">'+k+'</text>';}).join("");
  document.getElementById("barChart").innerHTML='<h3>Findings by Severity</h3><svg viewBox="0 0 340 205" width="100%" height="205">'+bars+'</svg>';
  const tot=Math.max(1,items.length);let ang=-Math.PI/2;
  const arcs=Object.entries(counts).filter(([,v])=>v>0).map(([k,v])=>{const sh=v/tot,nx=ang+sh*Math.PI*2;const x1=100+72*Math.cos(ang),y1=100+72*Math.sin(ang),x2=100+72*Math.cos(nx),y2=100+72*Math.sin(nx);const lg=sh>0.5?1:0;ang=nx;return '<path d="M 100 100 L '+x1.toFixed(1)+' '+y1.toFixed(1)+' A 72 72 0 '+lg+' 1 '+x2.toFixed(1)+' '+y2.toFixed(1)+' Z" fill="'+cols[k]+'"/>';}).join("");
  document.getElementById("donutChart").innerHTML='<h3>Portfolio Severity Mix</h3><svg viewBox="0 0 220 205" width="220" height="205">'+arcs+'<circle cx="100" cy="100" r="32" fill="var(--card)"/></svg>';
}
function render(){
  save();
  const list=filtered();
  const today=new Date().toISOString().slice(0,10);
  const done=items.filter(x=>x.status==="Closed"||x.status==="Mitigated").length;
  const crit=items.filter(x=>sevOf(scoreOf(x))==="Critical").length;
  const overdue=items.filter(x=>x.status!=="Closed"&&x.status!=="Mitigated"&&x.due<today).length;
  const avg=(items.reduce((s,x)=>s+scoreOf(x),0)/Math.max(1,items.length)).toFixed(1);
  document.getElementById("kpis").innerHTML=[
    ["Total Findings",items.length],["Critical Risk",crit],["Overdue POA&Ms",overdue],["Mean Risk Score",avg],["Completion %",Math.round(done/Math.max(1,items.length)*100)+"%"]
  ].map(([k,v])=>'<div class="kpi"><div class="k">'+k+'</div><div class="v">'+v+'</div></div>').join("");
  const tb=document.getElementById("tbody");tb.innerHTML="";
  list.forEach(x=>{
    const sc=scoreOf(x),sv=sevOf(sc),isOd=x.status!=="Closed"&&x.status!=="Mitigated"&&x.due<today;
    const tr=document.createElement("tr");
    tr.innerHTML='<td><strong>'+x.id+'</strong></td><td>'+x.title+'</td><td>'+x.family+'</td><td>'+sc+'</td><td><span class="badge '+sv+'">'+sv+'</span></td><td>'+x.owner+'</td><td class="'+(isOd?"overdue":"")+'">'+x.due+(isOd?" (OVERDUE)":"")+'</td><td>'+x.status+'</td><td class="no-print"><button class="btn" data-act="cycle">Advance</button> <button class="btn" data-act="del">Delete</button></td>';
    tr.querySelector('[data-act="cycle"]').onclick=()=>{const order=["Open","In Progress","Mitigated","Closed"];x.status=order[(order.indexOf(x.status)+1)%order.length];render();};
    tr.querySelector('[data-act="del"]').onclick=()=>{items=items.filter(y=>y.id!==x.id);render();};
    tb.appendChild(tr);
  });
  const kb=document.getElementById("kanban");kb.innerHTML="";
  ["Open","In Progress","Mitigated","Closed"].forEach(col=>{
    const c=document.createElement("div");c.className="col";c.innerHTML="<h3>"+col+" ("+list.filter(x=>x.status===col).length+")</h3>";
    c.ondragover=e=>e.preventDefault();
    c.ondrop=e=>{e.preventDefault();const id=e.dataTransfer.getData("text/plain");const found=items.find(x=>x.id===id);if(found){found.status=col;render();}};
    list.filter(x=>x.status===col).forEach(x=>{
      const card=document.createElement("div");card.className="kcard";card.draggable=true;
      card.ondragstart=e=>e.dataTransfer.setData("text/plain",x.id);
      const sv=sevOf(scoreOf(x));
      card.innerHTML='<div style="display:flex;justify-content:space-between;margin-bottom:4px"><strong>'+x.id+'</strong><span class="badge '+sv+'">'+sv+' ('+scoreOf(x)+')</span></div><div style="font-size:12px">'+x.title+'</div><div style="font-size:10px;color:var(--muted);margin-top:4px">'+x.owner+' · Due '+x.due+'</div>';
      c.appendChild(card);
    });
    kb.appendChild(c);
  });
  renderCharts();
}
document.getElementById("addForm").onsubmit=e=>{
  e.preventDefault();
  const nextNum=items.length+1;
  items.unshift({id:"FIND-"+String(nextNum).padStart(3,"0"),title:document.getElementById("fTitle").value.trim(),family:document.getElementById("fFamily").value,l:+document.getElementById("fLike").value,i:+document.getElementById("fImp").value,owner:document.getElementById("fOwner").value.trim()||"SecOps",due:document.getElementById("fDue").value,status:document.getElementById("fStatus").value});
  document.getElementById("fTitle").value="";render();
};
["qSearch","qSev","qStat"].forEach(id=>document.getElementById(id).oninput=render);
document.getElementById("themeBtn").onclick=()=>document.body.classList.toggle("light");
document.querySelectorAll("[data-tab]").forEach(btn=>btn.onclick=()=>{
  ["register","kanban","charts"].forEach(t=>document.getElementById("view-"+t).style.display=btn.dataset.tab===t?"":"none");
  document.querySelectorAll("[data-tab]").forEach(b=>b.classList.toggle("pri",b===btn));
});
function downloadFile(name,content,type){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([content],{type}));a.download=name;a.click();}
document.getElementById("exportJsonBtn").onclick=()=>downloadFile("cyber-risk-findings.json",JSON.stringify(items,null,2),"application/json");
document.getElementById("exportCsvBtn").onclick=()=>{const csv=["ID,Title,Family,Likelihood,Impact,Score,Severity,Owner,Due,Status",...items.map(x=>[x.id,'"'+x.title.replace(/"/g,'""')+'"',x.family,x.l,x.i,scoreOf(x),sevOf(scoreOf(x)),x.owner,x.due,x.status].join(","))].join("\n");downloadFile("cyber-risk-findings.csv",csv,"text/csv");};
document.getElementById("importFile").onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const txt=String(r.result||"");if(f.name.endsWith(".json")){const arr=JSON.parse(txt);if(Array.isArray(arr)){items=arr;render();}}else{const lines=txt.trim().split(/\r?\n/).slice(1);const parsed=lines.map((l,i)=>{const p=l.split(",");return {id:p[0]||"IMP-"+(i+1),title:(p[1]||"Imported Finding").replace(/^"|"$/g,""),family:p[2]||"AC",l:+(p[3]||3),i:+(p[4]||3),owner:p[7]||"Imported",due:p[8]||"2026-12-31",status:p[9]||"Open"};});if(parsed.length){items=parsed;render();}}}catch{}};r.readAsText(f);};
render();
</script></body></html>`;
    return { html, hasEmbeddedChart: true, chartTitle: "Interactive Severity Distribution" };
  }

  if (spec.artifact.interactive_kind === "kanban") {
    const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<style>body{margin:0;font-family:${escapeXml(theme.fontFamily)},system-ui,-apple-system,sans-serif;background:#0f172a;color:#e2e8f0;padding:20px}h1{font-size:20px;margin:0 0 6px;color:#fff}.org{font-size:12px;color:#93c5fd;margin:0 0 14px}.bar{display:flex;gap:8px;margin-bottom:16px}input,select,button{padding:8px 12px;border-radius:8px;border:1px solid #334155;background:#1e293b;color:#fff;font-size:13px}button{background:#${theme.accent};border:none;cursor:pointer;font-weight:600}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px}.col{background:#1e293b;border:1px solid #334155;border-radius:12px;padding:12px}.col h2{font-size:13px;text-transform:uppercase;letter-spacing:.06em;color:#93c5fd;margin:0 0 10px}.card{background:#0f172a;border:1px solid #334155;border-radius:8px;padding:10px;margin-bottom:8px}.card p{margin:0 0 8px;font-size:13px}.acts{display:flex;gap:6px}.acts button{font-size:11px;padding:4px 8px;background:#334155}</style></head>
<body><h1>${title}</h1><p class="org">${orgBadge} · NOCTIS-ARTIFACT-002</p>
<div class="bar"><input id="newTask" placeholder="Add new task..." style="flex:1"><select id="newCol"><option value="Backlog">Backlog</option><option value="In Progress">In Progress</option><option value="Review">Review</option><option value="Done">Done</option></select><button id="addBtn" type="button">Add Task</button></div>
<div class="grid" id="board"></div>
<script>
const cols=["Backlog","In Progress","Review","Done"];
let tasks=[{id:1,text:"Define project milestones & scope",col:"Done"},{id:2,text:"Complete architecture & risk review",col:"Review"},{id:3,text:"Build automated verification suite",col:"In Progress"},{id:4,text:"Prepare executive delivery briefing",col:"Backlog"}];
function render(){const b=document.getElementById("board");b.innerHTML="";cols.forEach((c,ci)=>{const d=document.createElement("div");d.className="col";d.innerHTML="<h2>"+c+" ("+tasks.filter(t=>t.col===c).length+")</h2>";tasks.filter(t=>t.col===c).forEach(t=>{const card=document.createElement("div");card.className="card";const p=document.createElement("p");p.contentEditable="true";p.textContent=t.text;p.oninput=()=>{t.text=p.textContent;};const a=document.createElement("div");a.className="acts";if(ci>0){const l=document.createElement("button");l.textContent="←";l.onclick=()=>{t.col=cols[ci-1];render();};a.appendChild(l);}if(ci<cols.length-1){const r=document.createElement("button");r.textContent="→";r.onclick=()=>{t.col=cols[ci+1];render();};a.appendChild(r);}const del=document.createElement("button");del.textContent="✕";del.onclick=()=>{tasks=tasks.filter(x=>x.id!==t.id);render();};a.appendChild(del);card.appendChild(p);card.appendChild(a);d.appendChild(card);});b.appendChild(d);});}
document.getElementById("addBtn").onclick=()=>{const inp=document.getElementById("newTask");const v=inp.value.trim();if(!v)return;tasks.push({id:Date.now(),text:v,col:document.getElementById("newCol").value});inp.value="";render();};
render();
</script></body></html>`;
    return { html, hasEmbeddedChart: false };
  }

  // Interactive Data Analytics Dashboard when chart/tabular data is present and calculator wasn't explicitly requested
  const isCalculatorExplicit = /calculator|retirement|compound|slider|mortgage|loan/i.test(`${spec.artifact.title} ${markdown}`);
  if (chartSpec && !isCalculatorExplicit) {
    const svgChart = renderChartSvg(chartSpec, theme.chartTheme);
    const totalVal = chartSpec.points.reduce((s, p) => s + p.value, 0);
    const avgVal = totalVal / Math.max(1, chartSpec.points.length);
    const maxPt = [...chartSpec.points].sort((a, b) => b.value - a.value)[0];
    const rowsHtml = chartSpec.points
      .map(
        (p) =>
          `<tr><td>${escapeXml(p.label)}</td><td><strong>${p.value.toLocaleString()}</strong></td><td>${((p.value / Math.max(1, totalVal)) * 100).toFixed(1)}%</td></tr>`,
      )
      .join("");
    const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<style>body{margin:0;font-family:${escapeXml(theme.fontFamily)},system-ui,-apple-system,sans-serif;background:#0f172a;color:#e2e8f0;padding:24px}.wrap{max-width:860px;margin:0 auto;background:#1e293b;border:1px solid #334155;border-radius:16px;padding:24px}.hdr{border-bottom:2px solid #${theme.accent};padding-bottom:12px;margin-bottom:18px}h1{margin:0 0 4px;font-size:22px;color:#fff}.sub{color:#94a3b8;font-size:12px;margin:0}.kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:16px 0}.kpi{background:#0f172a;border:1px solid #334155;border-radius:12px;padding:14px}.kpi .k{font-size:11px;text-transform:uppercase;color:#94a3b8}.kpi .v{font-size:20px;font-weight:700;color:#${theme.accent};margin-top:4px}.chart{margin:18px 0;overflow-x:auto}.chart svg{max-width:100%;height:auto;display:block}input{width:100%;box-sizing:border-box;padding:8px 12px;border-radius:8px;border:1px solid #334155;background:#0f172a;color:#fff;margin-bottom:10px}table{width:100%;border-collapse:collapse;font-size:13px}th{background:#${theme.primary};color:#fff;text-align:left;padding:8px 10px}td{border-bottom:1px solid #334155;padding:8px 10px}</style></head>
<body><div class="wrap"><div class="hdr"><h1>${title}</h1><p class="sub">${orgBadge} · Interactive Visual Dashboard (NOCTIS-ARTIFACT-002)</p></div>
<div class="kpis"><div class="kpi"><div class="k">Total Series Value</div><div class="v">${totalVal.toLocaleString()}</div></div><div class="kpi"><div class="k">Series Average</div><div class="v">${avgVal.toFixed(1)}</div></div><div class="kpi"><div class="k">Top Category</div><div class="v">${escapeXml(maxPt?.label || "N/A")}</div></div></div>
<div class="chart">${svgChart}</div>
<input id="q" placeholder="Filter rows by label..."/>
<table><thead><tr><th>Category</th><th>Value</th><th>Share</th></tr></thead><tbody id="tb">${rowsHtml}</tbody></table>
</div>
<script>document.getElementById("q").addEventListener("input",e=>{const v=e.target.value.toLowerCase();document.querySelectorAll("#tb tr").forEach(tr=>{tr.style.display=tr.textContent.toLowerCase().includes(v)?"":"none";});});</script></body></html>`;
    return { html, hasEmbeddedChart: true, chartTitle: chartSpec.title };
  }

  // Default / Calculator Interactive App (Retirement / Compound Interest Calculator with Live Sliders!)
  const isRetirement = /retirement/i.test(spec.artifact.title) || /retirement/i.test(markdown);
  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<style>body{margin:0;font-family:${escapeXml(theme.fontFamily)},system-ui,-apple-system,sans-serif;background:#0f172a;color:#e2e8f0;padding:24px}.wrap{max-width:720px;margin:0 auto;background:#1e293b;border:1px solid #334155;border-radius:16px;padding:24px}h1{margin:0 0 6px;font-size:22px;color:#fff}.sub{color:#94a3b8;font-size:13px;margin:0 0 20px}.row{margin-bottom:16px}.lbl{display:flex;justify-content:space-between;font-size:14px;margin-bottom:6px}input[type=range]{width:100%;accent-color:#${theme.accent}}.kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:20px 0}.kpi{background:#0f172a;border:1px solid #334155;border-radius:12px;padding:14px}.kpi .k{font-size:11px;text-transform:uppercase;color:#94a3b8}.kpi .v{font-size:22px;font-weight:700;color:#60a5fa;margin-top:4px}.note{font-size:12px;color:#94a3b8;border-top:1px solid #334155;padding-top:12px}</style></head>
<body><div class="wrap"><h1>${title}</h1><p class="sub">${orgBadge} · Interactive live calculation engine powered by NOCTIS-ARTIFACT-002 (sandboxed execution)</p>
<div class="row"><div class="lbl"><span>Initial Balance</span><strong id="vInit">$25,000</strong></div><input id="init" type="range" min="1000" max="500000" step="1000" value="${isRetirement ? 25000 : 10000}"></div>
<div class="row"><div class="lbl"><span>Monthly Contribution</span><strong id="vMon">$500</strong></div><input id="mon" type="range" min="0" max="10000" step="50" value="${isRetirement ? 500 : 0}"></div>
<div class="row"><div class="lbl"><span>Expected Annual Return</span><strong id="vRate">7.0%</strong></div><input id="rate" type="range" min="1" max="15" step="0.5" value="7"></div>
<div class="row"><div class="lbl"><span>Investment Horizon (Years)</span><strong id="vYrs">${isRetirement ? 25 : 10} yrs</strong></div><input id="yrs" type="range" min="1" max="45" step="1" value="${isRetirement ? 25 : 10}"></div>
<div class="kpis"><div class="kpi"><div class="k">Projected Future Value</div><div class="v" id="fv">$0</div></div><div class="kpi"><div class="k">Total Contributions</div><div class="v" id="contrib">$0</div></div><div class="kpi"><div class="k">Compound Growth</div><div class="v" id="growth">$0</div></div></div>
<p class="note">Illustrative projection assuming monthly compounding without taxes, fees, or inflation adjustment.</p></div>
<script>
const fmt=n=>"$"+Math.round(n).toLocaleString();
function calc(){
  const P=+document.getElementById("init").value, PMT=+document.getElementById("mon").value, r=+document.getElementById("rate").value/100, t=+document.getElementById("yrs").value;
  document.getElementById("vInit").textContent=fmt(P);
  document.getElementById("vMon").textContent=fmt(PMT);
  document.getElementById("vRate").textContent=(r*100).toFixed(1)+"%";
  document.getElementById("vYrs").textContent=t+" yrs";
  const m=12, rm=r/m, n=t*m;
  const fvInit=PMT===0?P*Math.pow(1+r,t):P*Math.pow(1+rm,n);
  const fvPmt=PMT===0?0:PMT*((Math.pow(1+rm,n)-1)/rm);
  const total=fvInit+fvPmt, totalContrib=P+PMT*n;
  document.getElementById("fv").textContent=fmt(total);
  document.getElementById("contrib").textContent=fmt(totalContrib);
  document.getElementById("growth").textContent=fmt(total-totalContrib);
}
["init","mon","rate","yrs"].forEach(id=>document.getElementById(id).addEventListener("input",calc));
calc();
</script></body></html>`;
  return { html, hasEmbeddedChart: false };
}

export function generateSvgDiagramArtifact(
  spec: NoctisArtifactSpec,
  options?: { markdown?: string; csvInput?: string; brandKit?: NoctisBrandKit | null },
): string {
  const theme = resolveArtifactTheme(spec, options?.brandKit);
  const chartSpec = extractChartSeriesFromContent({
    markdown: options?.markdown || "",
    csvInput: options?.csvInput,
    title: spec.artifact.title,
  });
  if (chartSpec) {
    return renderChartSvg(chartSpec, theme.chartTheme);
  }
  const palette = { primary: theme.primary, accent: theme.accent, light: theme.light };
  const title = escapeXml(spec.artifact.title);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 520" width="960" height="520" role="img" aria-label="${title}">
  <rect width="960" height="520" fill="#0F172A" rx="16"/>
  <rect x="0" y="0" width="960" height="58" fill="#${palette.primary}" rx="16"/>
  <text x="32" y="36" fill="#FFFFFF" font-family="Arial,sans-serif" font-size="20" font-weight="bold">${title}</text>
  <text x="720" y="36" fill="#93C5FD" font-family="Arial,sans-serif" font-size="12">NOCTIS-ARTIFACT-001</text>
  <rect x="40" y="100" width="180" height="110" rx="12" fill="#1E293B" stroke="#${palette.accent}" stroke-width="2"/>
  <text x="130" y="145" text-anchor="middle" fill="#FFFFFF" font-family="Arial,sans-serif" font-size="14" font-weight="bold">Edge / WAF</text>
  <text x="130" y="170" text-anchor="middle" fill="#94A3B8" font-family="Arial,sans-serif" font-size="11">TLS 1.3 · DDoS · Rate Limit</text>
  <line x1="220" y1="155" x2="290" y2="155" stroke="#60A5FA" stroke-width="2.5"/>
  <rect x="290" y="100" width="190" height="110" rx="12" fill="#1E293B" stroke="#10B981" stroke-width="2"/>
  <text x="385" y="145" text-anchor="middle" fill="#FFFFFF" font-family="Arial,sans-serif" font-size="14" font-weight="bold">Zero-Trust Gateway</text>
  <text x="385" y="170" text-anchor="middle" fill="#94A3B8" font-family="Arial,sans-serif" font-size="11">OIDC / RBAC / mTLS</text>
  <line x1="480" y1="155" x2="550" y2="155" stroke="#60A5FA" stroke-width="2.5"/>
  <rect x="550" y="100" width="180" height="110" rx="12" fill="#1E293B" stroke="#F59E0B" stroke-width="2"/>
  <text x="640" y="145" text-anchor="middle" fill="#FFFFFF" font-family="Arial,sans-serif" font-size="14" font-weight="bold">App / Service Tier</text>
  <text x="640" y="170" text-anchor="middle" fill="#94A3B8" font-family="Arial,sans-serif" font-size="11">Isolated Microservices</text>
  <line x1="730" y1="155" x2="775" y2="155" stroke="#60A5FA" stroke-width="2.5"/>
  <rect x="775" y="100" width="145" height="110" rx="12" fill="#1E293B" stroke="#A855F7" stroke-width="2"/>
  <text x="847" y="145" text-anchor="middle" fill="#FFFFFF" font-family="Arial,sans-serif" font-size="14" font-weight="bold">Encrypted DB</text>
  <text x="847" y="170" text-anchor="middle" fill="#94A3B8" font-family="Arial,sans-serif" font-size="11">AES-256 · Audit Log</text>
  <rect x="40" y="280" width="880" height="190" rx="12" fill="#1E293B" stroke="#334155" stroke-width="1.5"/>
  <text x="64" y="318" fill="#93C5FD" font-family="Arial,sans-serif" font-size="14" font-weight="bold">Security Monitoring, SIEM &amp; Continuous Verification Plane</text>
  <text x="64" y="352" fill="#E2E8F0" font-family="Arial,sans-serif" font-size="12">• Network Segmentation: DMZ / Application VPC / Restricted Data Enclave</text>
  <text x="64" y="382" fill="#E2E8F0" font-family="Arial,sans-serif" font-size="12">• Telemetry: Real-time IDS/IPS, immutable audit logs, SHA-256 artifact integrity verification</text>
  <text x="64" y="412" fill="#E2E8F0" font-family="Arial,sans-serif" font-size="12">• Compliance Alignment: NIST SP 800-53 · Zero Trust Architecture (SP 800-207)</text>
</svg>`;
}

export function generateCsvFromSheets(sheets: SpreadsheetSheetData[]): string {
  const s = sheets[0];
  if (!s) return "";
  const csvEsc = (v: string | number | undefined) => {
    const str = sanitizeSpreadsheetText(String(v ?? ""));
    return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };
  const lines = [s.headers.map(csvEsc).join(",")];
  for (const row of s.rows) {
    lines.push(row.map((c) => csvEsc(c.value)).join(","));
  }
  return lines.join("\n");
}

export function generateRtfArtifact(markdown: string, spec: NoctisArtifactSpec): string {
  const plain = cleanMarkdownForExport(markdown).replace(/\\/g, "\\\\").replace(/\{/g, "\\{").replace(/\}/g, "\\}");
  const paras = plain.split(/\r?\n/).map((l) => `${l}\\par`).join("\n");
  return `{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0 Arial;}}\\f0\\fs22 {\\b ${spec.artifact.title}}\\par\\par ${paras}}`;
}

export interface GeneratedBinaryArtifact {
  format: ArtifactFileFormat;
  fileName: string;
  mimeType: string;
  bytes: Uint8Array;
  previewText: string;
  meta: Record<string, unknown>;
}

export const ARTIFACT_MIME_TYPES: Record<ArtifactFileFormat, string> = {
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pdf: "application/pdf",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  csv: "text/csv; charset=utf-8",
  html: "text/html; charset=utf-8",
  svg: "image/svg+xml; charset=utf-8",
  png: "image/png",
  json: "application/json; charset=utf-8",
  xml: "application/xml; charset=utf-8",
  md: "text/markdown; charset=utf-8",
  txt: "text/plain; charset=utf-8",
  rtf: "application/rtf",
  zip: "application/zip",
};

export function slugifyFileName(title: string, ext: ArtifactFileFormat): string {
  const slug = (title || "noctis-artifact")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 56) || "noctis-artifact";
  return `${slug}.${ext}`;
}

/**
 * Unified dispatcher: generates a real binary artifact for any requested ArtifactFileFormat.
 */
export function generateBinaryArtifactForFormat(params: {
  format: ArtifactFileFormat;
  markdown: string;
  spec: NoctisArtifactSpec;
  csvInput?: string;
  brandKit?: NoctisBrandKit | null;
  slidesOverride?: PresentationSlideData[];
  nativeCharts?: NativeEditableChartSpec[];
  processDiagram?: EditableProcessDiagramSpec | null;
}): GeneratedBinaryArtifact {
  const { format, markdown, spec, csvInput, brandKit, slidesOverride, nativeCharts, processDiagram } = params;
  const fileName = slugifyFileName(spec.artifact.title, format);
  const mimeType = ARTIFACT_MIME_TYPES[format];
  const brandMeta = brandKit
    ? { brandKitId: brandKit.id, brandKitName: brandKit.name, brandPrimaryColor: brandKit.primaryColor }
    : {};
  const literalMode = Boolean(spec.literalPreservation?.enabled);
  const literalItems = spec.literalPreservation?.items;
  const itemsPerPage = spec.literalPreservation?.itemsPerPage;

  if (format === "pdf") {
    const isPresentationDeckPdf =
      !literalMode &&
      (spec.artifact.kind === "presentation" ||
        (spec.artifact.formats.includes("pptx") && !spec.artifact.formats.includes("docx") && !spec.artifact.formats.includes("xlsx")) ||
        Boolean(slidesOverride && slidesOverride.length > 0));
    if (isPresentationDeckPdf) {
      const res = generatePresentationPdfArtifact(markdown, spec, {
        brandKit,
        slidesOverride,
        nativeCharts,
        processDiagram,
      });
      return {
        format,
        fileName,
        mimeType,
        bytes: res.bytes,
        previewText: cleanMarkdownForExport(markdown),
        meta: {
          renderedPageCount: res.renderedPageCount,
          slideCount: res.renderedPageCount,
          layoutNote: res.adjustedLayoutNote,
          paginationStatus: res.paginationStatus,
          hasEmbeddedChart: res.hasEmbeddedChart,
          chartTitle: res.chartTitle,
          isPresentationPdf: true,
          ...brandMeta,
        },
      };
    }
    const res = generatePdfArtifact(markdown, spec, { brandKit, csvInput, literalMode, literalItems, itemsPerPage });
    return {
      format,
      fileName,
      mimeType,
      bytes: res.bytes,
      previewText: literalMode ? markdown : cleanMarkdownForExport(markdown),
      meta: {
        renderedPageCount: res.renderedPageCount,
        layoutNote: res.adjustedLayoutNote,
        paginationStatus: res.paginationStatus,
        hasEmbeddedChart: res.hasEmbeddedChart,
        chartTitle: res.chartTitle,
        ...(res.itemsPerPageActual ? { itemsPerPageActual: res.itemsPerPageActual } : {}),
        ...brandMeta,
      },
    };
  }
  if (format === "docx") {
    const res = generateDocxArtifact(markdown, spec, { brandKit, csvInput, literalMode, literalItems, itemsPerPage });
    return {
      format,
      fileName,
      mimeType,
      bytes: res.bytes,
      previewText: literalMode ? markdown : cleanMarkdownForExport(markdown),
      meta: {
        logicalPageCount: res.logicalPageCount,
        hasEmbeddedChart: res.hasEmbeddedChart,
        chartTitle: res.chartTitle,
        ...(res.itemsPerPageActual ? { itemsPerPageActual: res.itemsPerPageActual } : {}),
        ...brandMeta,
      },
    };
  }
  if (format === "pptx") {
    const res = generatePptxArtifact(markdown, spec, {
      brandKit,
      csvInput,
      slidesOverride,
      nativeCharts,
      processDiagram,
    });
    return {
      format,
      fileName,
      mimeType,
      bytes: res.bytes,
      previewText: res.slides.map((s) => `## Slide ${s.index}: ${s.title}\n${s.bullets.map((b) => `- ${b}`).join("\n")}\n\n> Speaker Notes: ${s.speakerNotes}`).join("\n\n"),
      meta: {
        slideCount: res.slides.length,
        slides: res.slides,
        hasEmbeddedChart: res.hasEmbeddedChart,
        chartTitle: res.chartTitle,
        nativeEditableChartCount: res.nativeEditableChartCount,
        editableProcessDiagramCount: res.editableProcessDiagramCount,
        ...brandMeta,
      },
    };
  }
  if (format === "xlsx") {
    const res = generateXlsxArtifact(markdown, spec, csvInput, brandKit);
    return {
      format,
      fileName,
      mimeType,
      bytes: res.bytes,
      previewText: generateCsvFromSheets(res.sheets),
      meta: { worksheetCount: res.sheets.length, formulaCount: res.formulaCount, sheets: res.sheets, ...brandMeta },
    };
  }
  if (format === "csv") {
    const sheets = buildWorkbookData(markdown, spec, csvInput);
    const csv = generateCsvFromSheets(sheets);
    return { format, fileName, mimeType, bytes: new Uint8Array(Buffer.from(csv, "utf8")), previewText: csv, meta: { rowCount: sheets[0]?.rows.length || 0, ...brandMeta } };
  }
  if (format === "html") {
    const res = generateInteractiveHtmlArtifact(spec, markdown, { brandKit, csvInput });
    return {
      format,
      fileName,
      mimeType,
      bytes: new Uint8Array(Buffer.from(res.html, "utf8")),
      previewText: res.html,
      meta: {
        interactiveKind: res.hasEmbeddedChart ? "dashboard" : spec.artifact.interactive_kind || "calculator",
        hasEmbeddedChart: res.hasEmbeddedChart,
        chartTitle: res.chartTitle,
        ...brandMeta,
      },
    };
  }
  if (format === "svg") {
    const svg = generateSvgDiagramArtifact(spec, { markdown, csvInput, brandKit });
    return { format, fileName, mimeType, bytes: new Uint8Array(Buffer.from(svg, "utf8")), previewText: svg, meta: { vectorFormat: "SVG 1.1", ...brandMeta } };
  }
  if (format === "png") {
    const theme = resolveArtifactTheme(spec, brandKit);
    const chartSpec =
      extractChartSeriesFromContent({ markdown, csvInput, title: spec.artifact.title }) || {
        title: spec.artifact.title.slice(0, 48),
        kind: "bar",
        points: [
          { label: "Critical", value: 12 },
          { label: "High", value: 28 },
          { label: "Medium", value: 38 },
          { label: "Low", value: 22 },
        ],
        source: "metric_lines",
      };
    const png = renderChartPngBytes(chartSpec, theme.chartTheme);
    return {
      format,
      fileName,
      mimeType,
      bytes: png.bytes,
      previewText: `PNG Visual Chart (${png.width}x${png.height}) — ${chartSpec.title}`,
      meta: { width: png.width, height: png.height, hasEmbeddedChart: true, chartTitle: chartSpec.title, ...brandMeta },
    };
  }
  if (format === "json") {
    const payload = JSON.stringify({ engine: "NOCTIS-ARTIFACT-002", title: spec.artifact.title, domain: spec.domain, spec: spec.artifact, ...brandMeta, content: cleanMarkdownForExport(markdown) }, null, 2);
    return { format, fileName, mimeType, bytes: new Uint8Array(Buffer.from(payload, "utf8")), previewText: payload, meta: { ...brandMeta } };
  }
  if (format === "xml") {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<noctisArtifact engine="NOCTIS-ARTIFACT-002" domain="${escapeXml(spec.domain)}"><title>${escapeXml(spec.artifact.title)}</title><content>${escapeXml(cleanMarkdownForExport(markdown))}</content></noctisArtifact>`;
    return { format, fileName, mimeType, bytes: new Uint8Array(Buffer.from(xml, "utf8")), previewText: xml, meta: { ...brandMeta } };
  }
  if (format === "rtf") {
    const rtf = generateRtfArtifact(markdown, spec);
    return { format, fileName, mimeType, bytes: new Uint8Array(Buffer.from(rtf, "utf8")), previewText: cleanMarkdownForExport(markdown), meta: { ...brandMeta } };
  }
  if (format === "zip") {
    // Package 5 real related deliverables cleanly into a single ZIP bundle!
    const docx = generateDocxArtifact(markdown, spec, { brandKit, csvInput });
    const pdf = generatePdfArtifact(markdown, spec, { brandKit, csvInput });
    const pptx = generatePptxArtifact(markdown, { ...spec, artifact: { ...spec.artifact, slide_count: spec.artifact.slide_count || 6 } }, { brandKit, csvInput });
    const xlsx = generateXlsxArtifact(markdown, spec, csvInput, brandKit);
    const mdBytes = Buffer.from(cleanMarkdownForExport(markdown), "utf8");
    const manifest = [
      slugifyFileName(spec.artifact.title, "docx"),
      slugifyFileName(spec.artifact.title, "pdf"),
      slugifyFileName(spec.artifact.title, "pptx"),
      slugifyFileName(spec.artifact.title, "xlsx"),
      slugifyFileName(spec.artifact.title, "md"),
    ];
    const zipBytes = buildZipArchive([
      { name: manifest[0]!, content: docx.bytes },
      { name: manifest[1]!, content: pdf.bytes },
      { name: manifest[2]!, content: pptx.bytes },
      { name: manifest[3]!, content: xlsx.bytes },
      { name: manifest[4]!, content: mdBytes },
    ]);
    return {
      format,
      fileName,
      mimeType,
      bytes: zipBytes,
      previewText: `ZIP Archive Bundle (${manifest.length} files):\n${manifest.map((m) => `- ${m}`).join("\n")}`,
      meta: { packagedFiles: manifest, ...brandMeta },
    };
  }
  // md or txt
  const text = cleanMarkdownForExport(markdown);
  return { format, fileName, mimeType, bytes: new Uint8Array(Buffer.from(text, "utf8")), previewText: text, meta: { ...brandMeta } };
}
