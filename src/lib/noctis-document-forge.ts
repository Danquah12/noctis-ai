/**
 * ============================================================================
 * NOCTIS BINARY DOCUMENT FORGE (NOCTIS-DOC-FORGE-001)
 * ============================================================================
 * Pure TypeScript / Node.js binary generator for spec-compliant:
 *  1. Word (.docx)       — ECMA-376 OpenXML WordprocessingML ZIP container
 *  2. Excel (.xlsx)      — ECMA-376 OpenXML SpreadsheetML ZIP container
 *  3. PowerPoint (.pptx) — ECMA-376 OpenXML PresentationML ZIP container
 *  4. PDF (.pdf)         — ISO 32000-1 / PDF 1.4 binary with exact byte-offset xref
 *
 * Uses node:zlib (deflateRawSync + crc32) to build standard PKZIP archives
 * with zero external npm binary dependencies required.
 */

import { deflateRawSync, deflateSync, crc32 } from "node:zlib";

export interface ZipEntryInput {
  path: string;
  content: string | Buffer;
}

function escapeXml(raw: string): string {
  return String(raw ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Builds a standard PKZIP (DEFLATE method 8) binary buffer from file entries.
 */
export function buildPkZipBuffer(entries: ZipEntryInput[]): Buffer {
  const localChunks: Buffer[] = [];
  const centralChunks: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.path.replace(/^\/+/, ""), "utf8");
    const rawBuf = typeof entry.content === "string" ? Buffer.from(entry.content, "utf8") : entry.content;
    const compressedBuf = deflateRawSync(rawBuf);
    const entryCrc = crc32(rawBuf) >>> 0;

    // Local File Header (30 bytes + filename)
    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0); // PK\x03\x04
    localHeader.writeUInt16LE(20, 4); // Version needed (2.0)
    localHeader.writeUInt16LE(0, 6); // General purpose bit flag
    localHeader.writeUInt16LE(8, 8); // Compression method: 8 (DEFLATE)
    localHeader.writeUInt16LE(0, 10); // Last mod time
    localHeader.writeUInt16LE(0x5821, 12); // Last mod date
    localHeader.writeUInt32LE(entryCrc, 14); // CRC-32
    localHeader.writeUInt32LE(compressedBuf.length, 18); // Compressed size
    localHeader.writeUInt32LE(rawBuf.length, 22); // Uncompressed size
    localHeader.writeUInt16LE(nameBuf.length, 26); // File name length
    localHeader.writeUInt16LE(0, 28); // Extra field length

    localChunks.push(localHeader, nameBuf, compressedBuf);

    // Central Directory Header (46 bytes + filename)
    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0); // PK\x01\x02
    centralHeader.writeUInt16LE(20, 4); // Version made by
    centralHeader.writeUInt16LE(20, 6); // Version needed
    centralHeader.writeUInt16LE(0, 8); // Flags
    centralHeader.writeUInt16LE(8, 10); // Compression method: 8 (DEFLATE)
    centralHeader.writeUInt16LE(0, 12); // Mod time
    centralHeader.writeUInt16LE(0x5821, 14); // Mod date
    centralHeader.writeUInt32LE(entryCrc, 16); // CRC-32
    centralHeader.writeUInt32LE(compressedBuf.length, 20); // Compressed size
    centralHeader.writeUInt32LE(rawBuf.length, 24); // Uncompressed size
    centralHeader.writeUInt16LE(nameBuf.length, 28); // File name length
    centralHeader.writeUInt16LE(0, 30); // Extra field length
    centralHeader.writeUInt16LE(0, 32); // Comment length
    centralHeader.writeUInt16LE(0, 34); // Disk number start
    centralHeader.writeUInt16LE(0, 36); // Internal file attributes
    centralHeader.writeUInt32LE(0, 38); // External file attributes
    centralHeader.writeUInt32LE(offset, 42); // Relative offset of local header

    centralChunks.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compressedBuf.length;
  }

  const centralDirBuf = Buffer.concat(centralChunks);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0); // PK\x05\x06
  eocd.writeUInt16LE(0, 4); // Number of this disk
  eocd.writeUInt16LE(0, 6); // Disk where central directory starts
  eocd.writeUInt16LE(entries.length, 8); // Number of central directory records on this disk
  eocd.writeUInt16LE(entries.length, 10); // Total number of central directory records
  eocd.writeUInt32LE(centralDirBuf.length, 12); // Size of central directory
  eocd.writeUInt32LE(offset, 16); // Offset of start of central directory
  eocd.writeUInt16LE(0, 20); // Comment length

  return Buffer.concat([...localChunks, centralDirBuf, eocd]);
}

/**
 * 1. Builds a genuine ECMA-376 OpenXML Word (.docx) binary file.
 */
export function buildDocxBuffer(params: {
  title: string;
  subtitle?: string;
  paragraphs: string[];
}): Buffer {
  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`;

  const relsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

  const allLines = [
    params.title,
    ...(params.subtitle ? [params.subtitle] : []),
    ...params.paragraphs,
  ];

  const bodyParagraphsXml = allLines
    .map(
      (p, idx) => `<w:p>
      <w:r>
        ${idx === 0 ? "<w:rPr><w:b/><w:sz w:val=\"32\"/></w:rPr>" : ""}
        <w:t xml:space="preserve">${escapeXml(p)}</w:t>
      </w:r>
    </w:p>`,
    )
    .join("\n    ");

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${bodyParagraphsXml}
    <w:sectPr>
      <w:pgSz w:w="12240" w:h="15840"/>
      <w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/>
    </w:sectPr>
  </w:body>
</w:document>`;

  return buildPkZipBuffer([
    { path: "[Content_Types].xml", content: contentTypesXml },
    { path: "_rels/.rels", content: relsXml },
    { path: "word/document.xml", content: documentXml },
  ]);
}

/**
 * 2. Builds a genuine ECMA-376 OpenXML Excel (.xlsx) binary workbook.
 */
export function buildXlsxBuffer(params: {
  sheetName?: string;
  headers: string[];
  rows: Array<Array<string | number>>;
}): Buffer {
  const sheetName = escapeXml((params.sheetName || "NoctisTelemetry").slice(0, 31));
  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
</Types>`;

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

  const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="${sheetName}" sheetId="1" r:id="rId1"/>
  </sheets>
</workbook>`;

  const workbookRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
</Relationships>`;

  const colLetter = (colIdx: number): string => {
    let n = colIdx;
    let s = "";
    while (n >= 0) {
      s = String.fromCharCode(65 + (n % 26)) + s;
      n = Math.floor(n / 26) - 1;
    }
    return s;
  };

  const allRows: Array<Array<string | number>> = [params.headers, ...params.rows];
  const rowsXml = allRows
    .map((row, rIdx) => {
      const rowNum = rIdx + 1;
      const cellsXml = row
        .map((cell, cIdx) => {
          const ref = `${colLetter(cIdx)}${rowNum}`;
          if (typeof cell === "number" && Number.isFinite(cell)) {
            return `<c r="${ref}" t="n"><v>${cell}</v></c>`;
          }
          return `<c r="${ref}" t="inlineStr"><is><t>${escapeXml(String(cell ?? ""))}</t></is></c>`;
        })
        .join("");
      return `<row r="${rowNum}">${cellsXml}</row>`;
    })
    .join("\n    ");

  const sheet1Xml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetData>
    ${rowsXml}
  </sheetData>
</worksheet>`;

  return buildPkZipBuffer([
    { path: "[Content_Types].xml", content: contentTypesXml },
    { path: "_rels/.rels", content: rootRelsXml },
    { path: "xl/workbook.xml", content: workbookXml },
    { path: "xl/_rels/workbook.xml.rels", content: workbookRelsXml },
    { path: "xl/worksheets/sheet1.xml", content: sheet1Xml },
  ]);
}

/**
 * 3. Builds a genuine ECMA-376 OpenXML PowerPoint (.pptx) binary presentation.
 */
export function buildPptxBuffer(params: {
  slides: Array<{ title: string; bullets: string[] }>;
}): Buffer {
  const slides = params.slides.length > 0 ? params.slides : [{ title: "Noctis Executive Briefing", bullets: ["Verified Execution"] }];

  const slideOverrides = slides
    .map(
      (_, i) =>
        `  <Override PartName="/ppt/slides/slide${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`,
    )
    .join("\n");

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>
${slideOverrides}
</Types>`;

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>
</Relationships>`;

  const sldIdLst = slides
    .map((_, i) => `    <p:sldId id="${256 + i}" r:id="rId${i + 1}"/>`)
    .join("\n");

  const presentationXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:sldIdLst>
${sldIdLst}
  </p:sldIdLst>
  <p:sldSz cx="9144000" cy="6858000" type="screen4x3"/>
  <p:notesSz cx="6858000" cy="9144000"/>
</p:presentation>`;

  const presRels = slides
    .map(
      (_, i) =>
        `  <Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${i + 1}.xml"/>`,
    )
    .join("\n");

  const presentationRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
${presRels}
</Relationships>`;

  const entries: ZipEntryInput[] = [
    { path: "[Content_Types].xml", content: contentTypesXml },
    { path: "_rels/.rels", content: rootRelsXml },
    { path: "ppt/presentation.xml", content: presentationXml },
    { path: "ppt/_rels/presentation.xml.rels", content: presentationRelsXml },
  ];

  slides.forEach((s, i) => {
    const paragraphs = [s.title, ...s.bullets.map((b) => `• ${b}`)]
      .map(
        (line) => `<a:p><a:r><a:t>${escapeXml(line)}</a:t></a:r></a:p>`,
      )
      .join("\n            ");

    const slideXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:spTree>
      <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
      <p:grpSpPr/>
      <p:sp>
        <p:nvSpPr><p:cNvPr id="2" name="Title 1"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>
        <p:spPr/>
        <p:txBody>
          <a:bodyPr/>
          <a:lstStyle/>
          ${paragraphs}
        </p:txBody>
      </p:sp>
    </p:spTree>
  </p:cSld>
</p:sld>`;

    entries.push({ path: `ppt/slides/slide${i + 1}.xml`, content: slideXml });
  });

  return buildPkZipBuffer(entries);
}

/**
 * 4. Builds a genuine ISO 32000-1 / PDF 1.4 binary document with exact byte-offset xref table.
 */
export function buildPdfBuffer(params: {
  title: string;
  lines: string[];
}): Buffer {
  const escapePdfText = (s: string) =>
    String(s ?? "")
      .replace(/[^\x20-\x7E]/g, " ")
      .replace(/\\/g, "\\\\")
      .replace(/\(/g, "\\(")
      .replace(/\)/g, "\\)");

  const allLines = [params.title, "", ...params.lines].slice(0, 48);
  const streamLines: string[] = [
    "BT",
    "/F1 14 Tf",
    "50 750 Td",
    `(${escapePdfText(allLines[0] || "Noctis Report")}) Tj`,
    "/F1 10 Tf",
    "0 -22 Td",
  ];

  for (let i = 1; i < allLines.length; i++) {
    streamLines.push(`(${escapePdfText(allLines[i] || "")}) Tj`);
    streamLines.push("0 -14 Td");
  }
  streamLines.push("ET");
  const contentStream = streamLines.join("\n");
  const streamByteLen = Buffer.byteLength(contentStream, "utf8");

  const objects: string[] = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n",
    `4 0 obj\n<< /Length ${streamByteLen} >>\nstream\n${contentStream}\nendstream\nendobj\n`,
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
  ];

  const header = "%PDF-1.4\n";
  let currentOffset = Buffer.byteLength(header, "utf8");
  const offsets: number[] = [0]; // Object 0

  for (const obj of objects) {
    offsets.push(currentOffset);
    currentOffset += Buffer.byteLength(obj, "utf8");
  }

  const xrefOffset = currentOffset;
  const xrefLines = [
    "xref",
    `0 ${objects.length + 1}`,
    "0000000000 65535 f ",
    ...offsets.slice(1).map((off) => `${String(off).padStart(10, "0")} 00000 n `),
  ];
  const xrefBlock = `${xrefLines.join("\n")}\n`;
  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(header + objects.join("") + xrefBlock + trailer, "utf8");
}

/**
 * 5. Builds an RFC 4180 CSV Buffer from headers and rows.
 */
export function buildCsvBuffer(params: {
  headers: string[];
  rows: Array<Array<string | number>>;
}): Buffer {
  const esc = (v: string | number): string => {
    const s = String(v ?? "");
    if (/[",\r\n]/.test(s)) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const lines = [
    params.headers.map(esc).join(","),
    ...params.rows.map((r) => r.map(esc).join(",")),
  ];
  return Buffer.from(`${lines.join("\n")}\n`, "utf8");
}

function makePngChunk(type: string, data: Buffer): Buffer {
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcVal = crc32(crcInput) >>> 0;
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crcVal, 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

/**
 * 6. Builds a genuine ISO/IEC 15948 PNG (24-bit Truecolor RGB) data chart image.
 *    Renders dark background (#0d1117), chart frame, gridlines, bar fill (#10b98122),
 *    and line/point plot (#e4b86a & #10b981).
 */
export function buildPngChartBuffer(params: {
  values: number[];
  width?: number;
  height?: number;
}): Buffer {
  const width = Math.max(160, Math.min(1200, params.width ?? 640));
  const height = Math.max(120, Math.min(800, params.height ?? 360));
  const vals = params.values.length > 0 ? params.values : [2, 3, 5, 7, 11, 13, 17, 19, 23, 29];

  const rowStride = width * 3 + 1;
  const raw = Buffer.alloc(rowStride * height);

  // Fill background #0d1117 (13, 17, 23)
  for (let y = 0; y < height; y++) {
    const rowStart = y * rowStride;
    raw[rowStart] = 0; // Filter type 0 (None)
    for (let x = 0; x < width; x++) {
      const p = rowStart + 1 + x * 3;
      raw[p] = 13;
      raw[p + 1] = 17;
      raw[p + 2] = 23;
    }
  }

  const setPixel = (x: number, y: number, r: number, g: number, b: number) => {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= width || iy < 0 || iy >= height) return;
    const p = iy * rowStride + 1 + ix * 3;
    raw[p] = r;
    raw[p + 1] = g;
    raw[p + 2] = b;
  };

  const padL = 48;
  const padR = 28;
  const padT = 32;
  const padB = 40;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  // Draw horizontal gridlines (#262f40)
  for (let g = 0; g <= 4; g++) {
    const gy = padT + Math.round((plotH * g) / 4);
    for (let x = padL; x <= width - padR; x++) {
      setPixel(x, gy, 38, 47, 64);
    }
  }

  // Draw vertical and horizontal axes (#6e7a91)
  for (let y = padT; y <= height - padB; y++) {
    setPixel(padL, y, 110, 122, 145);
    setPixel(padL + 1, y, 110, 122, 145);
  }
  for (let x = padL; x <= width - padR; x++) {
    setPixel(x, height - padB, 110, 122, 145);
    setPixel(x, height - padB - 1, 110, 122, 145);
  }

  const minV = Math.min(...vals, 0);
  const maxV = Math.max(...vals, minV + 1);
  const sampleCount = Math.min(vals.length, plotW);

  let prevX = -1;
  let prevY = -1;

  for (let i = 0; i < sampleCount; i++) {
    const valIdx = Math.min(vals.length - 1, Math.floor((i * vals.length) / sampleCount));
    const v = vals[valIdx]!;
    const norm = (v - minV) / (maxV - minV || 1);
    const px = padL + Math.round((i * (plotW - 1)) / Math.max(1, sampleCount - 1));
    const py = height - padB - Math.round(norm * (plotH - 4));

    // Vertical emerald gradient bar under curve
    for (let by = py; by < height - padB - 1; by++) {
      setPixel(px, by, 16, 85, 65);
    }

    // Connect line from (prevX, prevY) to (px, py) in gold (#e4b86a -> 228, 184, 106)
    if (prevX >= 0) {
      const steps = Math.max(Math.abs(px - prevX), Math.abs(py - prevY), 1);
      for (let s = 0; s <= steps; s++) {
        const lx = prevX + ((px - prevX) * s) / steps;
        const ly = prevY + ((py - prevY) * s) / steps;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            setPixel(lx + dx, ly + dy, 228, 184, 106);
          }
        }
      }
    }
    prevX = px;
    prevY = py;
  }

  const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // 8-bit depth
  ihdr[9] = 2; // Truecolor RGB
  ihdr[10] = 0; // Deflate compression
  ihdr[11] = 0; // Adaptive filtering
  ihdr[12] = 0; // No interlace

  const idatData = deflateSync(raw);
  const iendData = Buffer.alloc(0);

  return Buffer.concat([
    pngSignature,
    makePngChunk("IHDR", ihdr),
    makePngChunk("IDAT", idatData),
    makePngChunk("IEND", iendData),
  ]);
}
