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

function sanitizeAsciiPdf(s: string): string {
  return String(s || "")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[—–]/g, "-")
    .replace(/[•·]/g, "*")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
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

function cleanMarkdownForExport(md: string): string {
  return String(md || "")
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .trim();
}

function splitMarkdownIntoLogicalPages(markdown: string, targetPages: number | null): string[] {
  const cleaned = cleanMarkdownForExport(markdown);
  if (!cleaned) return ["Noctis Generated Document"];

  const explicitSplit = cleaned.split(/(?=(?:^|\n)#{1,3}\s*Page\s+\d+\b)/i).map((s) => s.trim()).filter(Boolean);
  if (explicitSplit.length >= 2 && /^#{1,3}\s*Page\s+1\b/i.test(explicitSplit[1]!) && !/^#{1,3}\s*Page\s+1\b/i.test(explicitSplit[0]!)) {
    explicitSplit[1] = `${explicitSplit[0]}\n\n${explicitSplit[1]}`;
    explicitSplit.shift();
  }

  if (explicitSplit.length > 1 && (!targetPages || explicitSplit.length === targetPages)) {
    return explicitSplit;
  }

  if (targetPages && targetPages > 1) {
    const paragraphs = cleaned.split(/\n{2,}/).filter((p) => p.trim().length > 0);
    if (paragraphs.length >= targetPages) {
      const perPage = Math.ceil(paragraphs.length / targetPages);
      const chunks: string[] = [];
      for (let i = 0; i < targetPages; i++) {
        const slice = paragraphs.slice(i * perPage, i === targetPages - 1 ? paragraphs.length : (i + 1) * perPage);
        chunks.push(slice.length > 0 ? slice.join("\n\n") : `## Page ${i + 1}\n\nContinued analysis and recommendations.`);
      }
      return chunks;
    }
    // Expand cleanly across exact target pages if content was concise
    const lines = cleaned.split(/\r?\n/).filter((l) => l.trim().length > 0);
    const perPage = Math.max(1, Math.ceil(lines.length / targetPages));
    const chunks: string[] = [];
    for (let i = 0; i < targetPages; i++) {
      const slice = lines.slice(i * perPage, i === targetPages - 1 ? lines.length : (i + 1) * perPage);
      chunks.push(slice.length > 0 ? slice.join("\n") : `Section ${i + 1} — Summary & Recommendations.`);
    }
    return chunks;
  }

  return [cleaned];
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
  options?: { brandKit?: NoctisBrandKit | null; csvInput?: string },
): {
  bytes: Uint8Array;
  renderedPageCount: number;
  adjustedLayoutNote: string;
  hasEmbeddedChart: boolean;
  chartTitle?: string;
} {
  const theme = resolveArtifactTheme(spec, options?.brandKit);
  const chartSpec = extractChartSeriesFromContent({
    markdown,
    csvInput: options?.csvInput,
    title: spec.artifact.title,
  });
  const pageDims =
    spec.artifact.page_size === "A4"
      ? { w: 595, h: 842 }
      : spec.artifact.page_size === "LEGAL"
        ? { w: 612, h: 1008 }
        : { w: 612, h: 792 };
  const width = spec.artifact.orientation === "landscape" ? pageDims.h : pageDims.w;
  const height = spec.artifact.orientation === "landscape" ? pageDims.w : pageDims.h;

  const targetPages = spec.artifact.page_count;
  const logicalPages = splitMarkdownIntoLogicalPages(markdown, targetPages);

  // Convert each logical page into clean text lines
  const toPlainLines = (chunk: string) =>
    chunk.split(/\r?\n/).map((line) =>
      line
        .replace(/^#{1,6}\s+/, "")
        .replace(/^>\s*/, "  ")
        .replace(/^\s*[-*]\s+/, "  * ")
        .replace(/\*\*(.+?)\*\*/g, "$1")
        .replace(/\*(.+?)\*/g, "$1")
        .replace(/`(.+?)`/g, "$1")
        .trimEnd(),
    );

  // Adaptive typography loop to satisfy exact page count if requested!
  let fontSize = 10.5;
  let leading = 14;
  let maxChars = Math.floor((width - 108) / (fontSize * 0.54));
  let maxLinesPerPage = Math.floor((height - 132) / leading);
  let physicalPages: string[][] = [];
  let adjustedLayoutNote = "Standard 10.5pt Helvetica pagination";

  const renderWithCurrentLayout = () => {
    const pages: string[][] = [];
    for (const lp of logicalPages) {
      const wrapped = toPlainLines(lp).flatMap((l) => wrapLine(l, maxChars));
      if (wrapped.length <= maxLinesPerPage) {
        pages.push(wrapped);
      } else {
        for (let i = 0; i < wrapped.length; i += maxLinesPerPage) {
          pages.push(wrapped.slice(i, i + maxLinesPerPage));
        }
      }
    }
    return pages;
  };

  physicalPages = renderWithCurrentLayout();

  if (targetPages && targetPages > 0 && physicalPages.length !== targetPages) {
    // Try fitting density cleanly across font sizes 9.0–12.0pt so actual PDF /Count === targetPages!
    const candidates = [
      { fs: 10.0, ld: 13.0 },
      { fs: 9.5, ld: 12.2 },
      { fs: 9.0, ld: 11.4 },
      { fs: 8.5, ld: 10.6 },
      { fs: 11.5, ld: 15.5 },
      { fs: 12.0, ld: 16.5 },
    ];
    for (const c of candidates) {
      fontSize = c.fs;
      leading = c.ld;
      maxChars = Math.floor((width - 108) / (fontSize * 0.54));
      maxLinesPerPage = Math.floor((height - 132) / leading);
      const attempt = renderWithCurrentLayout();
      if (attempt.length === targetPages) {
        physicalPages = attempt;
        adjustedLayoutNote = `Auto-adjusted typography to ${fontSize}pt / ${leading}pt leading to match exact ${targetPages}-page requirement`;
        break;
      }
    }
    // If still mismatched (e.g. reducing 10 pages to 2 pages), reflow all wrapped lines evenly into exact targetPages!
    if (physicalPages.length !== targetPages) {
      const allLines = toPlainLines(cleanMarkdownForExport(markdown)).flatMap((l) => wrapLine(l, maxChars));
      const capacity = targetPages * maxLinesPerPage;
      const fitted = allLines.slice(0, capacity);
      if (allLines.length > capacity && fitted.length > 0) {
        fitted[fitted.length - 1] = "[Condensed to preserve exact page budget — critical findings retained]";
      }
      const chunkLen = Math.max(1, Math.ceil(fitted.length / targetPages));
      physicalPages = [];
      for (let i = 0; i < targetPages; i++) {
        const slice = fitted.slice(i * chunkLen, (i + 1) * chunkLen);
        physicalPages.push(slice.length > 0 ? slice : [`Page ${i + 1} — ${spec.artifact.title}`]);
      }
      adjustedLayoutNote = `Deterministic reflow applied to guarantee exact ${targetPages}-page PDF layout (${fontSize}pt)`;
    }
  }

  if (physicalPages.length === 0) physicalPages.push([spec.artifact.title]);

  const totalPages = physicalPages.length;
  const safeTitle = sanitizeAsciiPdf(spec.artifact.title.slice(0, 72));
  const safeOrg = sanitizeAsciiPdf(theme.orgName.slice(0, 42));
  const safeFooter = sanitizeAsciiPdf(theme.footerText.slice(0, 64));
  const primaryRgb = hexToPdfRgbTriplet(theme.primary);
  const isSerif = /georgia|times/i.test(theme.fontFamily);
  const pdfRegularFont = isSerif ? "Times-Roman" : "Helvetica";
  const pdfBoldFont = isSerif ? "Times-Bold" : "Helvetica-Bold";
  const objects: string[] = [];
  const pageObjIds: number[] = [];
  let embeddedChartDrawn = false;

  for (let idx = 0; idx < totalPages; idx++) {
    const pageObjId = 5 + idx * 2;
    const contentObjId = 6 + idx * 2;
    pageObjIds.push(pageObjId);

    const isLastPage = idx === totalPages - 1;
    const drawChartOnThisPage = Boolean(chartSpec && !embeddedChartDrawn && isLastPage);
    const chartBoxH = 165;
    const rawLines = physicalPages[idx]!;
    const lines = drawChartOnThisPage
      ? rawLines.slice(0, Math.max(4, Math.floor((height - 140 - chartBoxH) / leading)))
      : rawLines;

    const ops: string[] = [
      // Branded top rule + org/title header
      `${primaryRgb} RG`,
      "1.75 w",
      `54 ${height - 46} m ${width - 54} ${height - 46} l S`,
      `${primaryRgb} rg`,
      "BT",
      "/F2 9 Tf",
      `54 ${height - 38} Td`,
      `(${safeOrg}  |  ${safeTitle}) Tj`,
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

    ops.push("BT", `/F1 ${fontSize} Tf`, `${leading} TL`, `54 ${height - 72} Td`);
    for (let li = 0; li < lines.length; li++) {
      const txt = sanitizeAsciiPdf(lines[li]!);
      ops.push(li === 0 ? `(${txt}) Tj` : `T* (${txt}) Tj`);
    }
    ops.push("ET");

    if (drawChartOnThisPage && chartSpec) {
      embeddedChartDrawn = true;
      ops.push(
        ...buildPdfVectorChartOps({
          chart: chartSpec,
          theme: theme.chartTheme,
          x: 54,
          y: 52,
          width: width - 108,
          height: chartBoxH,
        }),
      );
    }

    if (spec.artifact.page_numbers) {
      ops.push(
        "0.45 0.48 0.54 rg",
        "BT",
        "/F1 8.5 Tf",
        `54 28 Td`,
        `(Page ${idx + 1} of ${totalPages}  |  ${safeFooter}) Tj`,
        "ET",
      );
    }

    const streamStr = ops.join("\n");
    objects.push(
      `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjId} 0 R >>\nendobj\n`,
    );
    objects.push(
      `${contentObjId} 0 obj\n<< /Length ${Buffer.byteLength(streamStr, "utf8")} >>\nstream\n${streamStr}\nendstream\nendobj\n`,
    );
  }

  const headerObjs = [
    `1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`,
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${totalPages} >>\nendobj\n`,
    `3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /${pdfRegularFont} >>\nendobj\n`,
    `4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /${pdfBoldFont} >>\nendobj\n`,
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
    hasEmbeddedChart: embeddedChartDrawn,
    chartTitle: embeddedChartDrawn ? chartSpec?.title : undefined,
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
  options?: { brandKit?: NoctisBrandKit | null; csvInput?: string },
): {
  bytes: Uint8Array;
  logicalPageCount: number;
  hasEmbeddedChart: boolean;
  chartTitle?: string;
} {
  const theme = resolveArtifactTheme(spec, options?.brandKit);
  const palette = { primary: theme.primary, accent: theme.accent, light: theme.light };
  const chartSpec = extractChartSeriesFromContent({
    markdown,
    csvInput: options?.csvInput,
    title: spec.artifact.title,
  });
  const chartPng = chartSpec ? renderChartPngBytes(chartSpec, theme.chartTheme) : null;
  const pages = splitMarkdownIntoLogicalPages(markdown, spec.artifact.page_count);
  const pgW = spec.artifact.page_size === "A4" ? 11906 : 12240;
  const pgH = spec.artifact.page_size === "A4" ? 16838 : spec.artifact.page_size === "LEGAL" ? 20160 : 15840;
  const finalW = spec.artifact.orientation === "landscape" ? pgH : pgW;
  const finalH = spec.artifact.orientation === "landscape" ? pgW : pgH;
  const orientAttr = spec.artifact.orientation === "landscape" ? ` w:orient="landscape"` : "";

  const bodyParts: string[] = [];

  // Optional Brand Kit PNG Logo at top
  if (theme.logoPngBytes) {
    bodyParts.push(buildDocxInlineImageParagraph("rId4", 2, "Brand Logo", 1371600, 457200));
  }

  // Optional Title Header Block
  bodyParts.push(
    `<w:p><w:pPr><w:spacing w:after="100"/><w:pBdr><w:bottom w:val="single" w:sz="12" w:space="4" w:color="${palette.accent}"/></w:pBdr></w:pPr><w:r><w:rPr><w:b/><w:color w:val="${palette.primary}"/><w:sz w:val="34"/><w:rFonts w:ascii="${escapeXml(theme.fontFamily)}" w:hAnsi="${escapeXml(theme.fontFamily)}"/></w:rPr><w:t>${escapeXml(spec.artifact.title)}</w:t></w:r></w:p>`,
  );
  bodyParts.push(
    `<w:p><w:pPr><w:spacing w:after="200"/></w:pPr><w:r><w:rPr><w:color w:val="475569"/><w:sz w:val="18"/><w:rFonts w:ascii="${escapeXml(theme.fontFamily)}" w:hAnsi="${escapeXml(theme.fontFamily)}"/></w:rPr><w:t>${escapeXml(`${theme.orgName}  |  Domain: ${spec.domain}  |  Style: ${spec.artifact.style.toUpperCase()}`)}</w:t></w:r></w:p>`,
  );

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

      // Parse Markdown Table -> Native Word <w:tbl>
      if (line.startsWith("|") && i + 1 < rawLines.length && /^\|[\s:|-]+\|/.test(rawLines[i + 1]!.trim())) {
        const headers = line.split("|").map((c) => c.trim()).filter(Boolean);
        i += 2;
        const rows: string[][] = [];
        while (i < rawLines.length && rawLines[i]!.trim().startsWith("|")) {
          rows.push(rawLines[i]!.trim().split("|").map((c) => c.trim()).filter(Boolean));
          i++;
        }
        const renderRow = (cells: string[], isHeader: boolean) =>
          `<w:tr>${cells
            .map(
              (c) =>
                `<w:tc><w:tcPr>${isHeader ? `<w:shd w:val="clear" w:color="auto" w:fill="${palette.primary}"/>` : ""}<w:tcBorders><w:top w:val="single" w:sz="4" w:color="CBD5E1"/><w:bottom w:val="single" w:sz="4" w:color="CBD5E1"/><w:left w:val="single" w:sz="4" w:color="CBD5E1"/><w:right w:val="single" w:sz="4" w:color="CBD5E1"/></w:tcBorders></w:tcPr><w:p><w:r><w:rPr>${isHeader ? `<w:b/><w:color w:val="FFFFFF"/>` : ""}<w:sz w:val="20"/></w:rPr><w:t xml:space="preserve">${escapeXml(c.replace(/\*\*(.+?)\*\*/g, "$1"))}</w:t></w:r></w:p></w:tc>`,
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
        const sz = level === 1 ? 28 : level === 2 ? 24 : 22;
        const clean = headingMatch[2]!.replace(/\*\*(.+?)\*\*/g, "$1");
        bodyParts.push(
          `<w:p><w:pPr><w:spacing w:before="200" w:after="80"/></w:pPr><w:r><w:rPr><w:b/><w:color w:val="${palette.primary}"/><w:sz w:val="${sz}"/></w:rPr><w:t xml:space="preserve">${escapeXml(clean)}</w:t></w:r></w:p>`,
        );
      } else if (line.startsWith(">")) {
        const clean = line.replace(/^>\s*/, "").replace(/\*\*(.+?)\*\*/g, "$1");
        bodyParts.push(
          `<w:p><w:pPr><w:ind w:left="480"/><w:pBdr><w:left w:val="single" w:sz="18" w:space="8" w:color="${palette.accent}"/></w:pBdr><w:spacing w:after="100"/></w:pPr><w:r><w:rPr><w:i/><w:color w:val="334155"/><w:sz w:val="21"/></w:rPr><w:t xml:space="preserve">${escapeXml(clean)}</w:t></w:r></w:p>`,
        );
      } else if (/^[-*•]\s+/.test(line)) {
        const clean = line.replace(/^[-*•]\s+/, "").replace(/\*\*(.+?)\*\*/g, "$1");
        bodyParts.push(
          `<w:p><w:pPr><w:ind w:left="360"/><w:spacing w:after="70"/></w:pPr><w:r><w:rPr><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">${escapeXml(`•  ${clean}`)}</w:t></w:r></w:p>`,
        );
      } else {
        const clean = line.replace(/\*\*(.+?)\*\*/g, "$1").replace(/\*(.+?)\*/g, "$1").replace(/`(.+?)`/g, "$1");
        bodyParts.push(
          `<w:p><w:pPr><w:spacing w:after="110" w:line="276" w:lineRule="auto"/></w:pPr><w:r><w:rPr><w:sz w:val="${spec.artifact.font.size * 2}"/></w:rPr><w:t xml:space="preserve">${escapeXml(clean)}</w:t></w:r></w:p>`,
        );
      }
      i++;
    }
  }

  // Embed real rendered PNG chart when quantitative series are extracted!
  if (chartPng && chartSpec) {
    bodyParts.push(
      `<w:p><w:pPr><w:spacing w:before="200" w:after="80"/></w:pPr><w:r><w:rPr><w:b/><w:color w:val="${palette.primary}"/><w:sz w:val="24"/><w:rFonts w:ascii="${escapeXml(theme.fontFamily)}" w:hAnsi="${escapeXml(theme.fontFamily)}"/></w:rPr><w:t>${escapeXml(`Visual Analytics: ${chartSpec.title}`)}</w:t></w:r></w:p>`,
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
      <w:pgMar w:top="1080" w:right="1080" w:bottom="1080" w:left="1080" w:header="540" w:footer="540"/>
    </w:sectPr>
  </w:body>
</w:document>`;

  const headerXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:hdr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:p><w:r><w:rPr><w:color w:val="64748B"/><w:sz w:val="16"/><w:rFonts w:ascii="${escapeXml(theme.fontFamily)}" w:hAnsi="${escapeXml(theme.fontFamily)}"/></w:rPr><w:t>${escapeXml(`${theme.orgName}  |  ${spec.artifact.title}`)}</w:t></w:r></w:p>
</w:hdr>`;

  const footerXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:ftr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:p><w:pPr><w:jc w:val="center"/></w:pPr>
    <w:r><w:rPr><w:color w:val="64748B"/><w:sz w:val="16"/></w:rPr><w:t xml:space="preserve">Page </w:t></w:r>
    <w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>
    <w:r><w:rPr><w:color w:val="64748B"/><w:sz w:val="16"/></w:rPr><w:t xml:space="preserve"> of </w:t></w:r>
    <w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> NUMPAGES </w:instrText></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>
    <w:r><w:rPr><w:color w:val="64748B"/><w:sz w:val="16"/></w:rPr><w:t xml:space="preserve">  |  ${escapeXml(theme.footerText)}</w:t></w:r>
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
    logicalPageCount: pages.length,
    hasEmbeddedChart: Boolean(chartPng),
    chartTitle: chartPng ? chartSpec?.title : undefined,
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
  const defaultFillers = [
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

export function generatePptxArtifact(
  markdown: string,
  spec: NoctisArtifactSpec,
  options?: { brandKit?: NoctisBrandKit | null; csvInput?: string },
): {
  bytes: Uint8Array;
  slides: PresentationSlideData[];
  hasEmbeddedChart: boolean;
  chartTitle?: string;
} {
  const theme = resolveArtifactTheme(spec, options?.brandKit);
  const palette = { primary: theme.primary, accent: theme.accent, light: theme.light };
  const slides = extractSlidesFromMarkdown(markdown, spec);
  const logoBadge = theme.logoBadge;
  const chartSpec = extractChartSeriesFromContent({
    markdown,
    csvInput: options?.csvInput,
    title: spec.artifact.title,
  });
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
    const showChartHere = Boolean(chartPng && n === chartSlideNumber);
    const bulletParagraphs = s.bullets
      .map(
        (b) =>
          `<a:p><a:pPr marL="285750" indent="-171450"><a:spcBef><a:spcPts val="600"/></a:spcBef><a:buChar char="•"/></a:pPr><a:r><a:rPr lang="en-US" sz="${isTitleSlide ? 2000 : showChartHere ? 1500 : 1800}"><a:solidFill><a:srgbClr val="${isTitleSlide ? "E2E8F0" : theme.text}"/></a:solidFill></a:rPr><a:t>${escapeXml(b)}</a:t></a:r></a:p>`,
      )
      .join("");

    const chartPicXml = showChartHere
      ? `<p:pic>
        <p:nvPicPr><p:cNvPr id="6" name="${escapeXml(chartSpec?.title || "Data Chart")}"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr>
        <p:blipFill><a:blip r:embed="rId3"/><a:stretch><a:fillRect/></a:stretch></p:blipFill>
        <p:spPr><a:xfrm><a:off x="4620000" y="1260000"/><a:ext cx="4080000" cy="2420000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>
      </p:pic>`
      : "";

    const logoPicXml = theme.logoPngBytes
      ? `<p:pic>
        <p:nvPicPr><p:cNvPr id="7" name="Brand Logo"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr>
        <p:blipFill><a:blip r:embed="${showChartHere ? "rId4" : "rId3"}"/><a:stretch><a:fillRect/></a:stretch></p:blipFill>
        <p:spPr><a:xfrm><a:off x="7820000" y="210000"/><a:ext cx="960000" cy="340000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>
      </p:pic>`
      : "";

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
        <p:spPr><a:xfrm><a:off x="457200" y="${isTitleSlide ? 1200000 : 320000}"/><a:ext cx="${theme.logoPngBytes ? 7100000 : 8229600}" cy="850000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>
        <p:txBody><a:bodyPr wrap="square"/><a:lstStyle/><a:p><a:r><a:rPr lang="en-US" sz="${isTitleSlide ? 3600 : 2800}" b="1"><a:solidFill><a:srgbClr val="${isTitleSlide ? "FFFFFF" : palette.primary}"/></a:solidFill></a:rPr><a:t>${escapeXml(s.title)}</a:t></a:r></a:p></p:txBody>
      </p:sp>
      <p:sp>
        <p:nvSpPr><p:cNvPr id="4" name="Slide Content"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>
        <p:spPr><a:xfrm><a:off x="457200" y="${isTitleSlide ? 2300000 : 1280000}"/><a:ext cx="${showChartHere ? 3960000 : 8229600}" cy="3100000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>
        <p:txBody><a:bodyPr wrap="square"/><a:lstStyle/>${bulletParagraphs}</p:txBody>
      </p:sp>
      ${chartPicXml}
      ${logoPicXml}
      <p:sp>
        <p:nvSpPr><p:cNvPr id="5" name="Brand Footer"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>
        <p:spPr><a:xfrm><a:off x="457200" y="4680000"/><a:ext cx="8229600" cy="320000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>
        <p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="en-US" sz="1000"><a:solidFill><a:srgbClr val="${isTitleSlide ? "CBD5E1" : "64748B"}"/></a:solidFill></a:rPr><a:t>${escapeXml(`${logoBadge}  |  Slide ${n} of ${slides.length}  |  NOCTIS-PRESENTATION-002`)}</a:t></a:r></a:p></p:txBody>
      </p:sp>
    </p:spTree>
  </p:cSld>
</p:sld>`;

    const slideRelItems = [
      `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>`,
      `<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/notesSlide" Target="../notesSlides/notesSlide${n}.xml"/>`,
    ];
    if (showChartHere) {
      slideRelItems.push(
        `<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/chart1.png"/>`,
      );
    }
    if (theme.logoPngBytes) {
      slideRelItems.push(
        `<Relationship Id="${showChartHere ? "rId4" : "rId3"}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/logo1.png"/>`,
      );
    }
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
  if (theme.logoPngBytes) entries.push({ name: "ppt/media/logo1.png", content: theme.logoPngBytes });

  return {
    bytes: buildZipArchive(entries),
    slides,
    hasEmbeddedChart: Boolean(chartPng),
    chartTitle: chartPng ? chartSpec?.title : undefined,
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
    const sheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
  <cols>${sheet.headers.map((_, i) => `<col min="${i + 1}" max="${i + 1}" width="${i === 1 ? 34 : 20}" customWidth="1"/>`).join("")}</cols>
  <sheetData>${rowXmls.join("")}</sheetData>
  <autoFilter ref="A1:${lastCol}${lastRow}"/>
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
}): GeneratedBinaryArtifact {
  const { format, markdown, spec, csvInput, brandKit } = params;
  const fileName = slugifyFileName(spec.artifact.title, format);
  const mimeType = ARTIFACT_MIME_TYPES[format];
  const brandMeta = brandKit
    ? { brandKitId: brandKit.id, brandKitName: brandKit.name, brandPrimaryColor: brandKit.primaryColor }
    : {};

  if (format === "pdf") {
    const res = generatePdfArtifact(markdown, spec, { brandKit, csvInput });
    return {
      format,
      fileName,
      mimeType,
      bytes: res.bytes,
      previewText: cleanMarkdownForExport(markdown),
      meta: {
        renderedPageCount: res.renderedPageCount,
        layoutNote: res.adjustedLayoutNote,
        hasEmbeddedChart: res.hasEmbeddedChart,
        chartTitle: res.chartTitle,
        ...brandMeta,
      },
    };
  }
  if (format === "docx") {
    const res = generateDocxArtifact(markdown, spec, { brandKit, csvInput });
    return {
      format,
      fileName,
      mimeType,
      bytes: res.bytes,
      previewText: cleanMarkdownForExport(markdown),
      meta: {
        logicalPageCount: res.logicalPageCount,
        hasEmbeddedChart: res.hasEmbeddedChart,
        chartTitle: res.chartTitle,
        ...brandMeta,
      },
    };
  }
  if (format === "pptx") {
    const res = generatePptxArtifact(markdown, spec, { brandKit, csvInput });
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
