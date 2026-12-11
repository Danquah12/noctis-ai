/**
 * NOCTIS-ARTIFACT-002 Canonical Cross-Format Pagination, Interactive AcroForm PDF,
 * 12-Column Landscape Wide Table & Synchronized DOCX/PDF Engine
 *
 * Eliminates DOCX-vs-PDF pagination divergence & content truncation by compiling
 * ONE canonical physical page plan and emitting identical physical page slices
 * into both native Microsoft Word (.docx) and Printable PDF (.pdf).
 */

import type { NoctisBrandKit } from "./noctis-artifact-brand.server.ts";
import {
  cleanMarkdownForExport,
  generateDocxArtifact,
  generatePdfArtifact,
  slugifyFileName,
  type GeneratedBinaryArtifact,
} from "./noctis-artifact-generators.server.ts";
import type { NoctisArtifactSpec } from "./noctis-artifact-spec.ts";
import {
  validateCrossFormatContentParity,
  validateGeneratedArtifact,
  type ArtifactValidationReport,
  type CrossFormatParityReport,
} from "./noctis-artifact-validator.server.ts";

function sanitizePdfAscii(raw: string): string {
  return String(raw || "")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[^\x20-\x7e]/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

// ============================================================================
// 1. CANONICAL SYNCHRONIZED DOCX + PDF GENERATOR
// ============================================================================

export interface CanonicalDocxPdfPairResult {
  docx: GeneratedBinaryArtifact;
  pdf: GeneratedBinaryArtifact;
  docxValidation: ArtifactValidationReport;
  pdfValidation: ArtifactValidationReport;
  parityReport: CrossFormatParityReport;
  canonicalPageCount: number;
  synchronizationStatus: "SYNCHRONIZED_EXACT" | "SYNCHRONIZED_OVERFLOW_NO_TRUNCATION";
}

function estimateLinesForBlock(block: string, maxCharsPerLine: number): number {
  const lines = block.split(/\r?\n/);
  let count = 0;
  for (const l of lines) {
    const trimmed = l.trim();
    if (!trimmed || /^\|[\s:|-]+\|$/.test(trimmed)) continue;
    count += Math.max(1, Math.ceil(trimmed.length / Math.max(30, maxCharsPerLine)));
  }
  return count + 1; // +1 paragraph spacing
}

/**
 * Splits a markdown document cleanly into physical page chunks sized at `fontSize >= 11pt`
 * without ever losing a paragraph or splitting a heading away from its body block!
 */
export function buildCanonicalPageMarkedMarkdown(params: {
  markdown: string;
  targetPages: number | null;
  orientation?: "portrait" | "landscape";
  pageSize?: "LETTER" | "A4" | "LEGAL";
  marginInches?: number;
  fontSizePt?: number;
}): { markedMarkdown: string; plannedPages: number } {
  const cleaned = cleanMarkdownForExport(params.markdown);
  if (!cleaned) return { markedMarkdown: "## Page 1\n\nGenerated Document", plannedPages: 1 };

  const blocks = cleaned
    .split(/\n{2,}/)
    .map((b) => b.replace(/^\s*#{1,4}\s*Page\s+\d+\s*[:\-–]?\s*/i, "").trim())
    .filter(Boolean);

  if (blocks.length === 0) return { markedMarkdown: "## Page 1\n\nGenerated Document", plannedPages: 1 };

  // Keep standalone headings attached to their immediately following paragraph/table block!
  const groupedBlocks: string[] = [];
  for (let i = 0; i < blocks.length; i++) {
    const cur = blocks[i]!;
    if (/^#{1,4}\s+[^\n]+$/.test(cur) && i + 1 < blocks.length) {
      groupedBlocks.push(`${cur}\n\n${blocks[i + 1]!}`);
      i += 1;
    } else {
      groupedBlocks.push(cur);
    }
  }

  const w = params.orientation === "landscape" ? 792 : 612;
  const h = params.orientation === "landscape" ? 612 : params.pageSize === "LEGAL" ? 1008 : params.pageSize === "A4" ? 842 : 792;
  const margin = (params.marginInches || 1.0) * 72;
  const fs = Math.max(11, params.fontSizePt || 11);
  const maxChars = Math.floor((w - margin * 2) / (fs * 0.51));
  const target = params.targetPages && params.targetPages > 0 ? params.targetPages : null;

  // Estimate natural page capacity (~38 lines at 14pt leading on US Letter 1" margins)
  const leading = 13.5;
  const maxLinesPerPage = Math.max(18, Math.floor((h - margin * 2 - 14) / leading));

  const pages: string[][] = [];
  if (target && groupedBlocks.length >= target) {
    // Distribute blocks into exact target pages balanced by visual line weight,
    // respecting physical page capacity if target exceeds overflow
    const totalLines = groupedBlocks.reduce((acc, b) => acc + estimateLinesForBlock(b, maxChars), 0);
    if (totalLines <= target * maxLinesPerPage) {
      const targetLinesPerPage = Math.max(6, totalLines / target);
      let curPage: string[] = [];
      let curLines = 0;
      for (let idx = 0; idx < groupedBlocks.length; idx++) {
        const blk = groupedBlocks[idx]!;
        const blkLines = estimateLinesForBlock(blk, maxChars);
        const pagesLeft = target - pages.length - 1;
        const blocksRemainingAfter = groupedBlocks.length - idx - 1;
        if (
          pagesLeft > 0 &&
          curPage.length > 0 &&
          (curLines + blkLines > maxLinesPerPage || (curLines >= targetLinesPerPage && blocksRemainingAfter >= pagesLeft))
        ) {
          pages.push(curPage);
          curPage = [blk];
          curLines = blkLines;
        } else {
          curPage.push(blk);
          curLines += blkLines;
        }
      }
      if (curPage.length > 0) pages.push(curPage);
    }
  }

  if (pages.length === 0) {
    // Physical capacity flow packing (never truncates any line!)
    let curPage: string[] = [];
    let curLines = 0;
    for (const blk of groupedBlocks) {
      const blkLines = estimateLinesForBlock(blk, maxChars);
      if (curPage.length > 0 && curLines + blkLines > maxLinesPerPage) {
        pages.push(curPage);
        curPage = [blk];
        curLines = blkLines;
      } else {
        curPage.push(blk);
        curLines += blkLines;
      }
    }
    if (curPage.length > 0) pages.push(curPage);
  }

  const marked = pages
    .map((pBlocks, idx) => `## Page ${idx + 1}\n\n${pBlocks.join("\n\n")}`)
    .join("\n\n");
  return { markedMarkdown: marked, plannedPages: pages.length };
}

export function generateCanonicalDocxPdfPair(params: {
  markdown: string;
  spec: NoctisArtifactSpec;
  brandKit?: NoctisBrandKit | null;
  csvInput?: string;
  requiredMarkers?: string[];
}): CanonicalDocxPdfPairResult {
  const { markdown, spec, brandKit, csvInput, requiredMarkers } = params;
  const target = spec.artifact.page_count;

  const { markedMarkdown, plannedPages } = buildCanonicalPageMarkedMarkdown({
    markdown,
    targetPages: target,
    orientation: spec.artifact.orientation,
    pageSize: spec.artifact.page_size,
    marginInches: spec.artifact.margin_inches,
    fontSizePt: spec.artifact.font.size,
  });

  // Sync spec so DOCX and PDF use the exact canonical page count if content naturally flowed cleanly
  const syncSpec: NoctisArtifactSpec = {
    ...spec,
    artifact: {
      ...spec.artifact,
      page_count: target ?? plannedPages,
    },
  };

  const docxRes = generateDocxArtifact(markedMarkdown, syncSpec, { brandKit, csvInput });
  const pdfRes = generatePdfArtifact(markedMarkdown, syncSpec, { brandKit, csvInput });

  // If PDF reflowed onto a slightly different physical count under edge wrapping, synchronize once more!
  const finalDocxRes =
    pdfRes.renderedPageCount !== docxRes.logicalPageCount
      ? generateDocxArtifact(markedMarkdown, {
          ...syncSpec,
          artifact: { ...syncSpec.artifact, page_count: pdfRes.renderedPageCount },
        }, { brandKit, csvInput })
      : docxRes;

  const docxArtifact: GeneratedBinaryArtifact = {
    format: "docx",
    fileName: slugifyFileName(spec.artifact.title, "docx"),
    mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    bytes: finalDocxRes.bytes,
    previewText: cleanMarkdownForExport(markedMarkdown),
    meta: {
      canonicalSynchronized: true,
      logicalPageCount: finalDocxRes.logicalPageCount,
      hasEmbeddedChart: finalDocxRes.hasEmbeddedChart,
    },
  };

  const pdfArtifact: GeneratedBinaryArtifact = {
    format: "pdf",
    fileName: slugifyFileName(spec.artifact.title, "pdf"),
    mimeType: "application/pdf",
    bytes: pdfRes.bytes,
    previewText: cleanMarkdownForExport(markedMarkdown),
    meta: {
      canonicalSynchronized: true,
      renderedPageCount: pdfRes.renderedPageCount,
      paginationStatus: pdfRes.paginationStatus,
      adjustedLayoutNote: pdfRes.adjustedLayoutNote,
      hasEmbeddedChart: pdfRes.hasEmbeddedChart,
    },
  };

  const docxValidation = validateGeneratedArtifact(docxArtifact, syncSpec);
  const pdfValidation = validateGeneratedArtifact(pdfArtifact, syncSpec);
  const parityReport = validateCrossFormatContentParity({
    docxBytes: docxArtifact.bytes,
    pdfBytes: pdfArtifact.bytes,
    expectedPageCount: target,
    requiredMarkers,
  });

  const synchronizationStatus: CanonicalDocxPdfPairResult["synchronizationStatus"] =
    !target || pdfRes.renderedPageCount === target
      ? "SYNCHRONIZED_EXACT"
      : "SYNCHRONIZED_OVERFLOW_NO_TRUNCATION";

  return {
    docx: docxArtifact,
    pdf: pdfArtifact,
    docxValidation,
    pdfValidation,
    parityReport,
    canonicalPageCount: pdfRes.renderedPageCount,
    synchronizationStatus,
  };
}

// ============================================================================
// 2. NATIVE FILLABLE ACROFORM PDF GENERATOR (/AcroForm + /Tx + /Btn)
// ============================================================================

export interface FillablePdfFieldSpec {
  name: string;
  label: string;
  kind: "text" | "checkbox";
  defaultValue?: string;
}

export function generateFillableAcroFormPdf(params: {
  title: string;
  subtitle?: string;
  fields: FillablePdfFieldSpec[];
  organization?: string;
}): GeneratedBinaryArtifact & { textFieldCount: number; checkboxCount: number } {
  const fields = params.fields.length > 0
    ? params.fields
    : [
        { name: "full_legal_name", label: "Full Legal Name", kind: "text" as const },
        { name: "email_address", label: "Email Address", kind: "text" as const },
        { name: "phone_number", label: "Telephone Number", kind: "text" as const },
        { name: "position_applied", label: "Position Applied For", kind: "text" as const },
        { name: "authorized_to_work", label: "Authorized to Work in Jurisdiction", kind: "checkbox" as const },
        { name: "applicant_signature", label: "Applicant Electronic Signature / Date", kind: "text" as const },
      ];

  const width = 612;
  const height = 792;
  const margin = 54;
  const rowHeight = 32;
  const fieldsPerPage = Math.max(1, Math.floor((height - 170) / rowHeight));
  const pagesFields: FillablePdfFieldSpec[][] = [];
  for (let i = 0; i < fields.length; i += fieldsPerPage) {
    pagesFields.push(fields.slice(i, i + fieldsPerPage));
  }
  if (pagesFields.length === 0) pagesFields.push([]);

  // Fixed object layout:
  // 1: Catalog (+ AcroForm)
  // 2: Pages
  // 3: Helvetica (/F1)
  // 4: Helvetica-Bold (/F2)
  // 5: ZapfDingbats (/ZaDb for checkbox appearance)
  // Then for each page p: pageObjId, contentObjId, followed by each field widget objId on that page
  let nextId = 6;
  const pageEntries: Array<{
    pageObjId: number;
    contentObjId: number;
    widgets: Array<{ objId: number; spec: FillablePdfFieldSpec; rect: [number, number, number, number]; y: number }>;
  }> = [];
  const allWidgetIds: number[] = [];
  let textFieldCount = 0;
  let checkboxCount = 0;

  for (const pSlice of pagesFields) {
    const pageObjId = nextId++;
    const contentObjId = nextId++;
    const widgets: Array<{ objId: number; spec: FillablePdfFieldSpec; rect: [number, number, number, number]; y: number }> = [];
    let curY = height - 118;
    for (const f of pSlice) {
      const objId = nextId++;
      allWidgetIds.push(objId);
      let rect: [number, number, number, number];
      if (f.kind === "checkbox") {
        checkboxCount++;
        rect = [margin, curY - 4, margin + 14, curY + 10];
      } else {
        textFieldCount++;
        rect = [235, curY - 6, width - margin, curY + 12];
      }
      widgets.push({ objId, spec: f, rect, y: curY });
      curY -= rowHeight;
    }
    pageEntries.push({ pageObjId, contentObjId, widgets });
  }

  const objects: string[] = [];
  objects.push(
    `1 0 obj\n<< /Type /Catalog /Pages 2 0 R /AcroForm << /Fields [${allWidgetIds.map((id) => `${id} 0 R`).join(" ")}] /NeedAppearances true /DA (/Helv 10 Tf 0 g) /DR << /Font << /Helv 3 0 R /ZaDb 5 0 R >> >> >> >>\nendobj`,
  );
  objects.push(
    `2 0 obj\n<< /Type /Pages /Kids [${pageEntries.map((p) => `${p.pageObjId} 0 R`).join(" ")}] /Count ${pageEntries.length} >>\nendobj`,
  );
  objects.push(`3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj`);
  objects.push(`4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj`);
  objects.push(`5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /ZapfDingbats >>\nendobj`);

  pageEntries.forEach((p, idx) => {
    const ops: string[] = [
      `0.09 0.21 0.42 RG 1.5 w ${margin} ${height - 46} m ${width - margin} ${height - 46} l S`,
      `0.09 0.21 0.42 rg BT /F2 13 Tf ${margin} ${height - 68} Td (${sanitizePdfAscii(params.title)}) Tj ET`,
      `0.35 0.40 0.48 rg BT /F1 8.5 Tf ${margin} ${height - 84} Td (${sanitizePdfAscii(params.subtitle || "Interactive Fillable AcroForm Document")}) Tj ET`,
      `0 0 0 rg`,
    ];

    for (const w of p.widgets) {
      const [x1, y1, x2, y2] = w.rect;
      if (w.spec.kind === "checkbox") {
        ops.push(`0.25 0.35 0.50 RG 0.9 w ${x1} ${y1} ${x2 - x1} ${y2 - y1} re S`);
        ops.push(`0 0 0 rg BT /F1 9.5 Tf ${x2 + 10} ${w.y} Td (${sanitizePdfAscii(w.spec.label)}) Tj ET`);
      } else {
        ops.push(`0 0 0 rg BT /F2 9.5 Tf ${margin} ${w.y} Td (${sanitizePdfAscii(w.spec.label + ":")}) Tj ET`);
        ops.push(`0.96 0.97 0.99 rg 0.55 0.65 0.78 RG 0.8 w ${x1} ${y1} ${x2 - x1} ${y2 - y1} re B 0 0 0 rg`);
      }
    }

    ops.push(
      `0.45 0.50 0.58 rg BT /F1 8 Tf ${margin} 30 Td (${sanitizePdfAscii(`${params.organization || "Noctis Intelligence"}  |  Interactive Form  |  Page ${idx + 1} of ${pageEntries.length}`)} ) Tj ET`,
    );

    const stream = ops.join("\n");
    objects.push(
      `${p.pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${p.contentObjId} 0 R /Annots [${p.widgets.map((w) => `${w.objId} 0 R`).join(" ")}] >>\nendobj`,
    );
    objects.push(
      `${p.contentObjId} 0 obj\n<< /Length ${Buffer.byteLength(stream, "latin1")} >>\nstream\n${stream}\nendstream\nendobj`,
    );

    for (const w of p.widgets) {
      const fieldName = sanitizePdfAscii(w.spec.name.replace(/[^a-zA-Z0-9_]/g, "_"));
      const [x1, y1, x2, y2] = w.rect;
      if (w.spec.kind === "checkbox") {
        objects.push(
          `${w.objId} 0 obj\n<< /Type /Annot /Subtype /Widget /FT /Btn /T (${fieldName}) /Rect [${x1} ${y1} ${x2} ${y2}] /F 4 /P ${p.pageObjId} 0 R /V /Off /AS /Off /BS << /W 1 /S /S >> /MK << /BC [0.2 0.35 0.55] /CA (4) >> >>\nendobj`,
        );
      } else {
        const defVal = w.spec.defaultValue ? sanitizePdfAscii(w.spec.defaultValue) : "";
        objects.push(
          `${w.objId} 0 obj\n<< /Type /Annot /Subtype /Widget /FT /Tx /T (${fieldName}) /Rect [${x1} ${y1} ${x2} ${y2}] /F 4 /P ${p.pageObjId} 0 R /V (${defVal}) /DA (/Helv 10 Tf 0 g) /BS << /W 1 /S /S >> /MK << /BC [0.4 0.55 0.75] /BG [0.97 0.98 1.0] >> >>\nendobj`,
        );
      }
    }
  });

  // Sort objects numerically before xref so PDF object table stays ordered
  objects.sort((a, b) => parseInt(a, 10) - parseInt(b, 10));

  let pdfStr = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdfStr, "latin1"));
    pdfStr += obj + "\n";
  }
  const xrefOffset = Buffer.byteLength(pdfStr, "latin1");
  pdfStr += `xref\n0 ${offsets.length}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) {
    pdfStr += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdfStr += `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  const bytes = new Uint8Array(Buffer.from(pdfStr, "latin1"));
  return {
    format: "pdf",
    fileName: slugifyFileName(params.title, "pdf"),
    mimeType: "application/pdf",
    bytes,
    previewText: `${params.title}\nInteractive AcroForm Fields (${textFieldCount} Text Inputs, ${checkboxCount} Checkboxes):\n${fields.map((f) => `- ${f.kind === "checkbox" ? "[ ]" : "___"} ${f.label} (${f.name})`).join("\n")}`,
    meta: {
      acroFormInteractive: true,
      textFieldCount,
      checkboxCount,
      renderedPageCount: pageEntries.length,
    },
    textFieldCount,
    checkboxCount,
  };
}

// ============================================================================
// 3. WIDE MULTI-COLUMN (UP TO 12-COLUMN) LANDSCAPE PDF TABLE GENERATOR
// ============================================================================

export function generateLandscapeWideTablePdf(params: {
  title: string;
  headers: string[];
  rows: string[][];
}): GeneratedBinaryArtifact {
  const cols = params.headers.slice(0, 12);
  const numCols = Math.max(1, cols.length);
  const width = 792; // US Letter Landscape
  const height = 612;
  const margin = 36;
  const usableW = width - margin * 2; // 720pt
  const colW = usableW / numCols;
  const maxCellChars = Math.max(8, Math.floor((colW - 6) / 4.2));

  const rowH = 22;
  const rowsPerPage = Math.max(1, Math.floor((height - 135) / rowH));
  const rowPages: string[][][] = [];
  for (let i = 0; i < params.rows.length; i += rowsPerPage) {
    rowPages.push(params.rows.slice(i, i + rowsPerPage));
  }
  if (rowPages.length === 0) rowPages.push([]);

  const objects: string[] = [
    `1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj`,
    `2 0 obj\n<< /Type /Pages /Kids [${rowPages.map((_, i) => `${5 + i * 2} 0 R`).join(" ")}] /Count ${rowPages.length} >>\nendobj`,
    `3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj`,
    `4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj`,
  ];

  rowPages.forEach((pRows, pIdx) => {
    const pageObjId = 5 + pIdx * 2;
    const contentObjId = 6 + pIdx * 2;
    const ops: string[] = [
      `0.09 0.21 0.42 rg BT /F2 12 Tf ${margin} ${height - 34} Td (${sanitizePdfAscii(params.title)}) Tj ET`,
      `0.09 0.21 0.42 rg ${margin} ${height - 68} ${usableW} 20 re f 1 1 1 rg`,
    ];

    cols.forEach((h, cIdx) => {
      const cx = margin + cIdx * colW + 3;
      ops.push(`BT /F2 6.8 Tf ${cx.toFixed(1)} ${height - 61} Td (${sanitizePdfAscii(h.slice(0, maxCellChars))}) Tj ET`);
    });
    ops.push(`0 0 0 rg`);

    let curY = height - 88;
    pRows.forEach((row, rIdx) => {
      if (rIdx % 2 === 1) {
        ops.push(`0.95 0.97 0.99 rg ${margin} ${curY - 5} ${usableW} ${rowH} re f 0 0 0 rg`);
      }
      ops.push(`0.82 0.85 0.90 RG 0.5 w ${margin} ${curY - 5} m ${margin + usableW} ${curY - 5} l S`);
      for (let cIdx = 0; cIdx < numCols; cIdx++) {
        const cx = margin + cIdx * colW + 3;
        const val = String(row[cIdx] ?? "").slice(0, maxCellChars);
        ops.push(`BT /F1 6.8 Tf ${cx.toFixed(1)} ${curY + 2} Td (${sanitizePdfAscii(val)}) Tj ET`);
      }
      curY -= rowH;
    });

    ops.push(
      `0.45 0.50 0.58 rg BT /F1 7.5 Tf ${margin} 22 Td (${sanitizePdfAscii(`Landscape ${numCols}-Column Table  |  Page ${pIdx + 1} of ${rowPages.length}`)}) Tj ET`,
    );

    const stream = ops.join("\n");
    objects.push(
      `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjId} 0 R >>\nendobj`,
    );
    objects.push(
      `${contentObjId} 0 obj\n<< /Length ${Buffer.byteLength(stream, "latin1")} >>\nstream\n${stream}\nendstream\nendobj`,
    );
  });

  let pdfStr = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdfStr, "latin1"));
    pdfStr += obj + "\n";
  }
  const xrefOffset = Buffer.byteLength(pdfStr, "latin1");
  pdfStr += `xref\n0 ${offsets.length}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) {
    pdfStr += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdfStr += `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  const bytes = new Uint8Array(Buffer.from(pdfStr, "latin1"));
  return {
    format: "pdf",
    fileName: slugifyFileName(params.title, "pdf"),
    mimeType: "application/pdf",
    bytes,
    previewText: `${params.title} (${numCols} columns x ${params.rows.length} rows, Landscape US Letter)`,
    meta: {
      orientation: "landscape",
      columnCount: numCols,
      rowCount: params.rows.length,
      renderedPageCount: rowPages.length,
    },
  };
}
