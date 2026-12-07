/**
 * Noctis Universal Uploaded File Parsing & Chat Ingest Engine (NOCTIS-ARTIFACT-INGEST-002)
 *
 * Pure-Node, zero-dependency binary & structured parser for user-uploaded files in chat
 * or via POST /api/artifacts/ingest:
 *   - CSV / TSV (RFC-4180 quoted fields, automatic numeric KPI summary & chart-ready CSV)
 *   - Microsoft Excel (.xlsx OOXML — workbook sheets, sharedStrings, inlineStr, numbers & <f> formulas)
 *   - Microsoft Word (.docx OOXML — paragraphs, headings & tables from word/document.xml)
 *   - PDF (.pdf — uncompressed & FlateDecode stream text extraction via Tj/TJ + page count)
 *   - JSON / Markdown / Plain Text
 */

import { createHash } from "node:crypto";
import { inflateRawSync, inflateSync } from "node:zlib";
import { sanitizeSpreadsheetText } from "./noctis-artifact-generators.server.ts";

export type UploadedFileKind = "csv" | "xlsx" | "docx" | "pdf" | "json" | "md" | "txt" | "unknown";

export interface UploadedAttachmentInput {
  fileName: string;
  mimeType?: string;
  base64Content?: string;
  textContent?: string;
}

export interface ParsedUploadedArtifact {
  ok: boolean;
  fileName: string;
  detectedKind: UploadedFileKind;
  sizeBytes: number;
  sha256: string;
  extractedText: string;
  extractedMarkdown: string;
  csvPreview?: string;
  stats: {
    pageCount?: number;
    sheetCount?: number;
    rowCount?: number;
    columnCount?: number;
    formulaCount?: number;
    wordCount: number;
  };
  warnings: string[];
}

const MAX_UPLOAD_BYTES = 12 * 1024 * 1024; // 12 MB safety cap

function decodeXmlEntities(s: string): string {
  return String(s || "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

/**
 * Pure-Node RFC-1951 ZIP extractor supporting Stored (0) and Deflate (8) entries.
 */
export function extractZipEntries(buf: Buffer): Map<string, Buffer> {
  const entries = new Map<string, Buffer>();
  if (buf.length < 22) return entries;

  // Locate End of Central Directory (EOCD: 0x06054b50) scanning backwards
  let eocdPos = -1;
  const minScan = Math.max(0, buf.length - 65558);
  for (let i = buf.length - 22; i >= minScan; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocdPos = i;
      break;
    }
  }
  if (eocdPos < 0) return entries;

  const entryCount = buf.readUInt16LE(eocdPos + 10);
  const cdOffset = buf.readUInt32LE(eocdPos + 16);
  let pos = cdOffset;

  for (let idx = 0; idx < entryCount && pos + 46 <= buf.length; idx++) {
    if (buf.readUInt32LE(pos) !== 0x02014b50) break;
    const method = buf.readUInt16LE(pos + 10);
    const compSize = buf.readUInt32LE(pos + 20);
    const nameLen = buf.readUInt16LE(pos + 28);
    const extraLen = buf.readUInt16LE(pos + 30);
    const commentLen = buf.readUInt16LE(pos + 32);
    const localOffset = buf.readUInt32LE(pos + 42);
    const name = buf.toString("utf8", pos + 46, pos + 46 + nameLen).replace(/^\/+/, "");
    pos += 46 + nameLen + extraLen + commentLen;

    // Guard path traversal & huge decompression bombs
    if (name.includes("..") || compSize > MAX_UPLOAD_BYTES) continue;
    if (localOffset + 30 > buf.length || buf.readUInt32LE(localOffset) !== 0x04034b50) continue;

    const lNameLen = buf.readUInt16LE(localOffset + 26);
    const lExtraLen = buf.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + lNameLen + lExtraLen;
    const dataEnd = dataStart + compSize;
    if (dataEnd > buf.length) continue;

    const compressed = buf.subarray(dataStart, dataEnd);
    try {
      if (method === 0) {
        entries.set(name, Buffer.from(compressed));
      } else if (method === 8) {
        entries.set(name, inflateRawSync(compressed, { maxOutputLength: MAX_UPLOAD_BYTES }));
      }
    } catch {
      /* skip corrupt member */
    }
  }

  return entries;
}

function parseCsvLine(line: string, delimiter = ","): string[] {
  const cells: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      cells.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  cells.push(cur.trim());
  return cells;
}

function summarizeTabularData(fileName: string, headers: string[], rows: string[][]): {
  markdown: string;
  csvText: string;
  rowCount: number;
  columnCount: number;
} {
  const safeHeaders = headers.map((h) => sanitizeSpreadsheetText(h || "Column"));
  const safeRows = rows.map((r) => r.map((c) => sanitizeSpreadsheetText(c)));
  const previewRows = safeRows.slice(0, 25);

  const numericSummaries: string[] = [];
  for (let c = 0; c < safeHeaders.length; c++) {
    const nums = safeRows
      .map((r) => Number(String(r[c] || "").replace(/[$,%\s]/g, "")))
      .filter((v) => Number.isFinite(v) && String(safeRows[0]?.[c] || "").trim() !== "");
    if (nums.length >= Math.max(2, Math.floor(safeRows.length * 0.5))) {
      const sum = nums.reduce((a, b) => a + b, 0);
      const avg = sum / nums.length;
      const min = Math.min(...nums);
      const max = Math.max(...nums);
      numericSummaries.push(
        `- **${safeHeaders[c]}**: count=${nums.length}, sum=${sum.toFixed(2)}, avg=${avg.toFixed(2)}, min=${min.toFixed(2)}, max=${max.toFixed(2)}`,
      );
    }
  }

  const mdLines = [
    `### Parsed Tabular Dataset: \`${fileName}\``,
    `- **Rows**: ${safeRows.length} · **Columns**: ${safeHeaders.length} (${safeHeaders.join(", ")})`,
    ...(numericSummaries.length > 0 ? ["", "**Deterministic Column Statistics:**", ...numericSummaries] : []),
    "",
    `| ${safeHeaders.join(" | ")} |`,
    `| ${safeHeaders.map(() => "---").join(" | ")} |`,
    ...previewRows.map((r) => `| ${safeHeaders.map((_, i) => String(r[i] ?? "").replace(/\|/g, "/")).join(" | ")} |`),
  ];

  const csvEsc = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const csvLines = [safeHeaders.map(csvEsc).join(","), ...safeRows.slice(0, 200).map((r) => safeHeaders.map((_, i) => csvEsc(String(r[i] ?? ""))).join(","))];

  return {
    markdown: mdLines.join("\n"),
    csvText: csvLines.join("\n"),
    rowCount: safeRows.length,
    columnCount: safeHeaders.length,
  };
}

function parseXlsxBuffer(buf: Buffer, fileName: string): {
  extractedText: string;
  extractedMarkdown: string;
  csvPreview: string;
  sheetCount: number;
  rowCount: number;
  columnCount: number;
  formulaCount: number;
  warnings: string[];
} {
  const zip = extractZipEntries(buf);
  const warnings: string[] = [];

  // 1. Parse sharedStrings if present
  const sharedStrings: string[] = [];
  const ssBuf = zip.get("xl/sharedStrings.xml");
  if (ssBuf) {
    const ssXml = ssBuf.toString("utf8");
    const siMatches = ssXml.matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/gi);
    for (const m of siMatches) {
      const texts = Array.from(m[1]!.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/gi)).map((t) => decodeXmlEntities(t[1]!));
      sharedStrings.push(texts.join(""));
    }
  }

  // 2. Parse workbook sheet names
  const sheetNames: string[] = [];
  const wbBuf = zip.get("xl/workbook.xml");
  if (wbBuf) {
    const wbXml = wbBuf.toString("utf8");
    for (const m of wbXml.matchAll(/<sheet\b[^>]*name="([^"]+)"/gi)) {
      sheetNames.push(decodeXmlEntities(m[1]!));
    }
  }

  // 3. Parse all xl/worksheets/sheet*.xml files in numeric order
  const sheetKeys = Array.from(zip.keys())
    .filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(k))
    .sort((a, b) => {
      const na = Number(a.match(/sheet(\d+)/i)?.[1] || 0);
      const nb = Number(b.match(/sheet(\d+)/i)?.[1] || 0);
      return na - nb;
    });

  if (sheetKeys.length === 0) {
    warnings.push("No xl/worksheets/sheet*.xml parts found in XLSX archive.");
    return {
      extractedText: "",
      extractedMarkdown: `Could not locate worksheets in \`${fileName}\`.`,
      csvPreview: "",
      sheetCount: 0,
      rowCount: 0,
      columnCount: 0,
      formulaCount: 0,
      warnings,
    };
  }

  const mdSections: string[] = [];
  let firstCsv = "";
  let totalRows = 0;
  let maxCols = 0;
  let formulaCount = 0;

  sheetKeys.forEach((key, sIdx) => {
    const xml = zip.get(key)!.toString("utf8");
    const name = sheetNames[sIdx] || `Sheet${sIdx + 1}`;
    const parsedRows: string[][] = [];

    for (const rowMatch of xml.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/gi)) {
      const cells: string[] = [];
      for (const cMatch of rowMatch[1]!.matchAll(/<c\b([^>]*)>([\s\S]*?)<\/c>/gi)) {
        const attrs = cMatch[1] || "";
        const body = cMatch[2] || "";
        const typeMatch = attrs.match(/\bt="([^"]+)"/);
        const cellType = typeMatch?.[1] || "";
        if (/<f\b/i.test(body)) formulaCount++;

        let val = "";
        if (cellType === "inlineStr") {
          val = Array.from(body.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/gi))
            .map((t) => decodeXmlEntities(t[1]!))
            .join("");
        } else if (cellType === "s") {
          const idxStr = body.match(/<v>([\s\S]*?)<\/v>/i)?.[1];
          val = idxStr !== undefined ? sharedStrings[Number(idxStr)] || "" : "";
        } else {
          const vMatch = body.match(/<v>([\s\S]*?)<\/v>/i);
          val = vMatch ? decodeXmlEntities(vMatch[1]!) : "";
        }
        cells.push(val.trim());
      }
      if (cells.some((c) => c.length > 0)) parsedRows.push(cells);
    }

    if (parsedRows.length > 0) {
      const headers = parsedRows[0]!;
      const bodyRows = parsedRows.slice(1);
      totalRows += bodyRows.length;
      maxCols = Math.max(maxCols, headers.length);
      const summary = summarizeTabularData(`${fileName} :: ${name}`, headers, bodyRows);
      mdSections.push(summary.markdown);
      if (!firstCsv) firstCsv = summary.csvText;
    }
  });

  const md = mdSections.join("\n\n");
  return {
    extractedText: md.replace(/[#|`*]/g, " ").replace(/\s+/g, " ").trim(),
    extractedMarkdown: md,
    csvPreview: firstCsv,
    sheetCount: sheetKeys.length,
    rowCount: totalRows,
    columnCount: maxCols,
    formulaCount,
    warnings,
  };
}

function parseDocxBuffer(buf: Buffer, fileName: string): {
  extractedText: string;
  extractedMarkdown: string;
  warnings: string[];
} {
  const zip = extractZipEntries(buf);
  const warnings: string[] = [];
  const docBuf = zip.get("word/document.xml");
  if (!docBuf) {
    warnings.push("Missing word/document.xml inside DOCX archive.");
    return { extractedText: "", extractedMarkdown: `Could not read \`${fileName}\`.`, warnings };
  }

  const xml = docBuf.toString("utf8");
  const blocks: string[] = [];

  // Extract tables cleanly as Markdown and paragraphs cleanly as text lines
  const withoutTables = xml.replace(/<w:tbl\b[\s\S]*?<\/w:tbl>/gi, (tblXml) => {
    const tableRows: string[][] = [];
    for (const tr of tblXml.matchAll(/<w:tr\b[^>]*>([\s\S]*?)<\/w:tr>/gi)) {
      const rowCells: string[] = [];
      for (const tc of tr[1]!.matchAll(/<w:tc\b[^>]*>([\s\S]*?)<\/w:tc>/gi)) {
        const cellText = Array.from(tc[1]!.matchAll(/<w:t\b[^>]*>([\s\S]*?)<\/w:t>/gi))
          .map((t) => decodeXmlEntities(t[1]!))
          .join("")
          .trim();
        rowCells.push(cellText.replace(/\|/g, "/"));
      }
      if (rowCells.length > 0) tableRows.push(rowCells);
    }
    if (tableRows.length >= 1) {
      const header = tableRows[0]!;
      const mdTbl = [
        `| ${header.join(" | ")} |`,
        `| ${header.map(() => "---").join(" | ")} |`,
        ...tableRows.slice(1).map((r) => `| ${header.map((_, i) => r[i] ?? "").join(" | ")} |`),
      ].join("\n");
      return `<w:p><w:r><w:t>${mdTbl.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</w:t></w:r></w:p>`;
    }
    return "";
  });

  for (const pMatch of withoutTables.matchAll(/<w:p\b[^>]*>([\s\S]*?)<\/w:p>/gi)) {
    const pXml = pMatch[1]!;
    const runs = Array.from(pXml.matchAll(/<w:t\b[^>]*>([\s\S]*?)<\/w:t>/gi)).map((t) => decodeXmlEntities(t[1]!));
    const line = runs.join("").trim();
    if (!line) continue;
    const isHeading = /<w:pStyle\b[^>]*Heading|<w:sz\b[^>]*w:val="(?:2[6-9]|3\d|4\d)"/i.test(pXml);
    blocks.push(isHeading && !line.startsWith("|") ? `## ${line}` : line);
  }

  const md = blocks.join("\n\n");
  return {
    extractedText: blocks.join("\n"),
    extractedMarkdown: `### Parsed Word Document: \`${fileName}\`\n\n${md}`,
    warnings,
  };
}

function unescapePdfLiteral(s: string): string {
  return s
    .replace(/\\n/g, "\n")
    .replace(/\\r/g, "\r")
    .replace(/\\t/g, "\t")
    .replace(/\\\(/g, "(")
    .replace(/\\\)/g, ")")
    .replace(/\\\\/g, "\\")
    .replace(/\\([0-7]{1,3})/g, (_, oct) => String.fromCharCode(parseInt(oct, 8)));
}

function extractTextFromPdfStream(streamText: string): string[] {
  const lines: string[] = [];
  // Extract Tj literal strings: (Hello) Tj
  for (const m of streamText.matchAll(/\(([^)\\]*(?:\\.[^)\\]*)*)\)\s*Tj/g)) {
    const decoded = unescapePdfLiteral(m[1]!).trim();
    if (decoded) lines.push(decoded);
  }
  // Extract TJ arrays: [(Hello) -20 (World)] TJ
  for (const m of streamText.matchAll(/\[([\s\S]*?)\]\s*TJ/g)) {
    const segs = Array.from(m[1]!.matchAll(/\(([^)\\]*(?:\\.[^)\\]*)*)\)/g)).map((s) => unescapePdfLiteral(s[1]!));
    const joined = segs.join("").trim();
    if (joined) lines.push(joined);
  }
  return lines;
}

function parsePdfBuffer(buf: Buffer, fileName: string): {
  extractedText: string;
  extractedMarkdown: string;
  pageCount: number;
  warnings: string[];
} {
  const latin = buf.toString("latin1");
  const warnings: string[] = [];
  const pageMatches = latin.match(/\/Type\s*\/Page\b(?!s)/g) || [];
  const countMatch = latin.match(/\/Type\s*\/Pages[\s\S]{0,180}\/Count\s+(\d+)/);
  const pageCount = Math.max(pageMatches.length, countMatch ? Number(countMatch[1]) : 1);

  const extractedLines: string[] = [];
  const streamRegex = /<<([\s\S]*?)>>\s*stream\r?\n([\s\S]*?)\r?\nendstream/g;
  for (const m of latin.matchAll(streamRegex)) {
    const dict = m[1] || "";
    const rawStreamStr = m[2] || "";
    let decodedStream = rawStreamStr;
    if (/\/Filter\s*\/FlateDecode/i.test(dict)) {
      try {
        const rawBytes = Buffer.from(rawStreamStr, "latin1");
        decodedStream = inflateSync(rawBytes, { maxOutputLength: MAX_UPLOAD_BYTES }).toString("latin1");
      } catch {
        continue;
      }
    }
    const found = extractTextFromPdfStream(decodedStream);
    if (found.length > 0) extractedLines.push(...found);
  }

  if (extractedLines.length === 0) {
    warnings.push("PDF contains scanned images or custom font encodings; limited selectable text extracted.");
  }

  const text = extractedLines.join("\n").slice(0, 40_000);
  return {
    extractedText: text,
    extractedMarkdown: `### Parsed PDF Document: \`${fileName}\` (${pageCount} page(s))\n\n${text || "_No selectable text stream detected in PDF._"}`,
    pageCount,
    warnings,
  };
}

export function detectUploadedFileKind(fileName: string, mimeType = "", buf?: Buffer): UploadedFileKind {
  const ext = (fileName.split(".").pop() || "").toLowerCase();
  if (ext === "csv" || ext === "tsv" || mimeType.includes("csv")) return "csv";
  if (ext === "xlsx" || mimeType.includes("spreadsheetml")) return "xlsx";
  if (ext === "docx" || mimeType.includes("wordprocessingml")) return "docx";
  if (ext === "pdf" || mimeType.includes("pdf")) return "pdf";
  if (ext === "json" || mimeType.includes("json")) return "json";
  if (ext === "md" || ext === "markdown") return "md";
  if (ext === "txt" || mimeType.startsWith("text/")) return "txt";

  if (buf && buf.length >= 4) {
    if (buf.subarray(0, 5).toString("ascii") === "%PDF-") return "pdf";
    if (buf[0] === 0x50 && buf[1] === 0x4b) {
      const zip = extractZipEntries(buf);
      if (zip.has("xl/workbook.xml")) return "xlsx";
      if (zip.has("word/document.xml")) return "docx";
    }
  }
  return "unknown";
}

/**
 * Parse any uploaded CSV, XLSX, DOCX, PDF, JSON, MD, or TXT attachment into structured text/markdown + stats.
 */
export function parseUploadedArtifactFile(input: UploadedAttachmentInput): ParsedUploadedArtifact {
  const fileName = String(input.fileName || "uploaded-file.txt").replace(/[\\/]/g, "_").slice(0, 120);
  const rawBase64 = typeof input.base64Content === "string" ? input.base64Content.replace(/^data:[^;]+;base64,/, "") : "";
  const buf = rawBase64
    ? Buffer.from(rawBase64, "base64")
    : Buffer.from(String(input.textContent || ""), "utf8");

  if (buf.length > MAX_UPLOAD_BYTES) {
    return {
      ok: false,
      fileName,
      detectedKind: "unknown",
      sizeBytes: buf.length,
      sha256: createHash("sha256").update(buf).digest("hex"),
      extractedText: "",
      extractedMarkdown: "",
      stats: { wordCount: 0 },
      warnings: [`File exceeds maximum safe upload size of ${MAX_UPLOAD_BYTES / (1024 * 1024)} MB.`],
    };
  }

  const sha256 = createHash("sha256").update(buf).digest("hex");
  const kind = detectUploadedFileKind(fileName, input.mimeType || "", buf);

  if (kind === "csv") {
    const rawText = buf.toString("utf8").trim();
    const delimiter = fileName.toLowerCase().endsWith(".tsv") || (!rawText.includes(",") && rawText.includes("\t")) ? "\t" : ",";
    const lines = rawText.split(/\r?\n/).filter((l) => l.trim().length > 0);
    const headers = lines[0] ? parseCsvLine(lines[0], delimiter) : [];
    const rows = lines.slice(1).map((l) => parseCsvLine(l, delimiter));
    const sum = summarizeTabularData(fileName, headers, rows);
    return {
      ok: true,
      fileName,
      detectedKind: "csv",
      sizeBytes: buf.length,
      sha256,
      extractedText: rawText.slice(0, 30_000),
      extractedMarkdown: sum.markdown,
      csvPreview: sum.csvText,
      stats: { rowCount: sum.rowCount, columnCount: sum.columnCount, wordCount: rawText.split(/\s+/).filter(Boolean).length },
      warnings: [],
    };
  }

  if (kind === "xlsx") {
    const res = parseXlsxBuffer(buf, fileName);
    return {
      ok: res.sheetCount > 0,
      fileName,
      detectedKind: "xlsx",
      sizeBytes: buf.length,
      sha256,
      extractedText: res.extractedText,
      extractedMarkdown: res.extractedMarkdown,
      csvPreview: res.csvPreview,
      stats: {
        sheetCount: res.sheetCount,
        rowCount: res.rowCount,
        columnCount: res.columnCount,
        formulaCount: res.formulaCount,
        wordCount: res.extractedText.split(/\s+/).filter(Boolean).length,
      },
      warnings: res.warnings,
    };
  }

  if (kind === "docx") {
    const res = parseDocxBuffer(buf, fileName);
    return {
      ok: res.extractedText.length > 0,
      fileName,
      detectedKind: "docx",
      sizeBytes: buf.length,
      sha256,
      extractedText: res.extractedText,
      extractedMarkdown: res.extractedMarkdown,
      stats: { wordCount: res.extractedText.split(/\s+/).filter(Boolean).length },
      warnings: res.warnings,
    };
  }

  if (kind === "pdf") {
    const res = parsePdfBuffer(buf, fileName);
    return {
      ok: res.pageCount > 0,
      fileName,
      detectedKind: "pdf",
      sizeBytes: buf.length,
      sha256,
      extractedText: res.extractedText,
      extractedMarkdown: res.extractedMarkdown,
      stats: { pageCount: res.pageCount, wordCount: res.extractedText.split(/\s+/).filter(Boolean).length },
      warnings: res.warnings,
    };
  }

  // JSON / Markdown / TXT fallback
  const text = buf.toString("utf8").slice(0, 36_000);
  return {
    ok: text.trim().length > 0,
    fileName,
    detectedKind: kind === "unknown" ? "txt" : kind,
    sizeBytes: buf.length,
    sha256,
    extractedText: text,
    extractedMarkdown: `### Uploaded File: \`${fileName}\`\n\n${text}`,
    stats: { wordCount: text.split(/\s+/).filter(Boolean).length },
    warnings: [],
  };
}

/**
 * Format parsed uploaded attachments into a high-signal context block for Noctis chat reasoning.
 */
export function formatUploadedFilesForPrompt(files: ParsedUploadedArtifact[]): string {
  const valid = files.filter((f) => f.ok && f.extractedMarkdown.trim().length > 0);
  if (valid.length === 0) return "";
  return [
    "=== USER UPLOADED FILES (PARSED DETERMINISTICALLY BY NOCTIS-ARTIFACT-INGEST-002) ===",
    "Ground your analysis, executive summaries, slide decks, reports, and calculations directly in the verified file contents below:",
    ...valid.map((f, idx) =>
      [
        `--- Attachment ${idx + 1}: ${f.fileName} (${f.detectedKind.toUpperCase()} · ${(f.sizeBytes / 1024).toFixed(1)} KB · SHA-256 ${f.sha256.slice(0, 12)}) ---`,
        f.extractedMarkdown.slice(0, 10_000),
      ].join("\n"),
    ),
  ].join("\n\n");
}
