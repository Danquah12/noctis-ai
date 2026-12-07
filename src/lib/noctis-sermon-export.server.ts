/**
 * Noctis Printable Sermon PDF & DOCX Exporter (NOCTIS-SERMON-001 Req #22)
 *
 * Zero-dependency, standards-compliant binary generators for:
 *   1. Multi-page paginated PDF (`%PDF-1.4`) honoring explicit `## Page N` page breaks
 *      with pulpit-readable margins, wrapped typography, headers, and page footers.
 *   2. Valid OOXML Word `.docx` archive (ZIP via Node `zlib.deflateRawSync`) with
 *      explicit `<w:br w:type="page"/>` breaks between pages and clean Word styles.
 */

import { deflateRawSync } from "node:zlib";

function stripMarkdownToPlainLines(markdown: string): string[][] {
  // Split into explicit page chunks whenever `## Page N` appears
  const cleaned = markdown
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .trim();

  const pageSplitter = /(?=(?:^|\n)#{1,3}\s*Page\s+\d+\b)/i;
  const rawPages = cleaned.split(pageSplitter).map((s) => s.trim()).filter(Boolean);

  // Merge leading title header into Page 1 so Page 1 isn't a bare title page
  if (rawPages.length >= 2 && !/^#{1,3}\s*Page\s+1\b/i.test(rawPages[0]!) && /^#{1,3}\s*Page\s+1\b/i.test(rawPages[1]!)) {
    rawPages[1] = `${rawPages[0]}\n\n${rawPages[1]}`;
    rawPages.shift();
  }

  return rawPages.map((pageText) =>
    pageText
      .split(/\r?\n/)
      .map((line) =>
        line
          .replace(/^#{1,4}\s+/, "")
          .replace(/^>\s*/, "  ")
          .replace(/\*\*(.+?)\*\*/g, "$1")
          .replace(/\*(.+?)\*/g, "$1")
          .replace(/`(.+?)`/g, "$1")
          .replace(/[“”]/g, '"')
          .replace(/[‘’]/g, "'")
          .replace(/[—–]/g, "-")
          .replace(/[^\x20-\x7E]/g, " ")
          .trimEnd(),
      ),
  );
}

function wrapTextLine(line: string, maxChars = 86): string[] {
  if (!line.trim()) return [""];
  if (line.length <= maxChars) return [line];
  const indent = line.startsWith("  ") ? "  " : "";
  const words = line.trim().split(/\s+/);
  const wrapped: string[] = [];
  let cur = indent;
  for (const w of words) {
    if (cur.length + w.length + 1 > maxChars && cur.trim().length > 0) {
      wrapped.push(cur);
      cur = `${indent}${w}`;
    } else {
      cur = cur.trim().length === 0 ? `${indent}${w}` : `${cur} ${w}`;
    }
  }
  if (cur.trim().length > 0) wrapped.push(cur);
  return wrapped;
}

function escapePdfString(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

/**
 * Generate a real, printable, multi-page paginated PDF (`%PDF-1.4`) from sermon Markdown.
 */
export function buildPaginatedSermonPdf(title: string, markdown: string): Uint8Array {
  const logicalPages = stripMarkdownToPlainLines(markdown);
  const physicalPages: string[][] = [];
  const maxLinesPerPage = 46;

  for (const pLines of logicalPages) {
    const wrapped = pLines.flatMap((l) => wrapTextLine(l, 84));
    if (wrapped.length <= maxLinesPerPage) {
      physicalPages.push(wrapped);
    } else {
      for (let i = 0; i < wrapped.length; i += maxLinesPerPage) {
        physicalPages.push(wrapped.slice(i, i + maxLinesPerPage));
      }
    }
  }
  if (physicalPages.length === 0) physicalPages.push([title || "Noctis Sermon"]);

  // Build PDF object table:
  // 1: Catalog, 2: Pages, 3: Font (Helvetica), 4: Bold Font (Helvetica-Bold)
  // Then pairs of (Page obj, Content stream obj)
  const objects: string[] = [];
  const pageObjIds: number[] = [];

  const totalPages = physicalPages.length;
  const safeTitle = escapePdfString((title || "Noctis Sermon").replace(/[^\x20-\x7E]/g, " ").slice(0, 75));

  for (let idx = 0; idx < totalPages; idx++) {
    const pageObjId = 5 + idx * 2;
    const contentObjId = 6 + idx * 2;
    pageObjIds.push(pageObjId);

    const lines = physicalPages[idx]!;
    const ops: string[] = [
      "BT",
      "/F2 10 Tf",
      `54 752 Td`,
      `(${safeTitle}) Tj`,
      "ET",
      "BT",
      "/F1 11 Tf",
      "14 TL",
      "54 724 Td",
    ];

    for (let li = 0; li < lines.length; li++) {
      const text = escapePdfString(lines[li]!);
      ops.push(li === 0 ? `(${text}) Tj` : `T* (${text}) Tj`);
    }
    ops.push("ET");
    ops.push("BT", "/F1 9 Tf", "265 34 Td", `(Page ${idx + 1} of ${totalPages}  |  NOCTIS-SERMON-001) Tj`, "ET");

    const streamStr = ops.join("\n");
    objects.push(
      `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjId} 0 R >>\nendobj\n`,
    );
    objects.push(
      `${contentObjId} 0 obj\n<< /Length ${Buffer.byteLength(streamStr, "utf8")} >>\nstream\n${streamStr}\nendstream\nendobj\n`,
    );
  }

  const headerObjs = [
    `1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`,
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${totalPages} >>\nendobj\n`,
    `3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n`,
    `4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n`,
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
  const trailer = [
    ...xrefLines,
    `trailer`,
    `<< /Size ${allObjs.length + 1} /Root 1 0 R >>`,
    `startxref`,
    `${xrefOffset}`,
    `%%EOF\n`,
  ].join("\n");

  chunks.push(Buffer.from(trailer, "utf8"));
  return new Uint8Array(Buffer.concat(chunks));
}

function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

// Standard IEEE 802.3 CRC-32 for valid ZIP archive creation
const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC32_TABLE[(c ^ buf[i]!) & 0xff]! ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function buildZipBuffer(entries: Array<{ name: string; data: Buffer }>): Uint8Array {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, "utf8");
    const compressed = deflateRawSync(entry.data);
    const sum = crc32(entry.data);

    const localHdr = Buffer.alloc(30);
    localHdr.writeUInt32LE(0x04034b50, 0);
    localHdr.writeUInt16LE(20, 4);
    localHdr.writeUInt16LE(0, 6);
    localHdr.writeUInt16LE(8, 8); // deflate
    localHdr.writeUInt16LE(0, 10);
    localHdr.writeUInt16LE(0, 12);
    localHdr.writeUInt32LE(sum, 14);
    localHdr.writeUInt32LE(compressed.length, 18);
    localHdr.writeUInt32LE(entry.data.length, 22);
    localHdr.writeUInt16LE(nameBuf.length, 26);
    localHdr.writeUInt16LE(0, 28);

    localParts.push(localHdr, nameBuf, compressed);

    const centralHdr = Buffer.alloc(46);
    centralHdr.writeUInt32LE(0x02014b50, 0);
    centralHdr.writeUInt16LE(20, 4);
    centralHdr.writeUInt16LE(20, 6);
    centralHdr.writeUInt16LE(0, 8);
    centralHdr.writeUInt16LE(8, 10);
    centralHdr.writeUInt16LE(0, 12);
    centralHdr.writeUInt16LE(0, 14);
    centralHdr.writeUInt32LE(sum, 16);
    centralHdr.writeUInt32LE(compressed.length, 20);
    centralHdr.writeUInt32LE(entry.data.length, 24);
    centralHdr.writeUInt16LE(nameBuf.length, 28);
    centralHdr.writeUInt16LE(0, 30);
    centralHdr.writeUInt16LE(0, 32);
    centralHdr.writeUInt16LE(0, 34);
    centralHdr.writeUInt16LE(0, 36);
    centralHdr.writeUInt32LE(0, 38);
    centralHdr.writeUInt32LE(offset, 42);

    centralParts.push(centralHdr, nameBuf);
    offset += localHdr.length + nameBuf.length + compressed.length;
  }

  const centralBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return new Uint8Array(Buffer.concat([...localParts, centralBuf, eocd]));
}

/**
 * Generate a real, valid OOXML `.docx` document with explicit page breaks (`w:br w:type="page"`).
 */
export function buildPaginatedSermonDocx(title: string, markdown: string): Uint8Array {
  const cleaned = markdown
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .trim();

  const pageSplitter = /(?=(?:^|\n)#{1,3}\s*Page\s+\d+\b)/i;
  const rawPages = cleaned.split(pageSplitter).map((s) => s.trim()).filter(Boolean);
  if (rawPages.length >= 2 && !/^#{1,3}\s*Page\s+1\b/i.test(rawPages[0]!) && /^#{1,3}\s*Page\s+1\b/i.test(rawPages[1]!)) {
    rawPages[1] = `${rawPages[0]}\n\n${rawPages[1]}`;
    rawPages.shift();
  }

  const paragraphsXml: string[] = [];
  rawPages.forEach((pageContent, pIdx) => {
    if (pIdx > 0) {
      paragraphsXml.push(`<w:p><w:r><w:br w:type="page"/></w:r></w:p>`);
    }
    for (const rawLine of pageContent.split(/\r?\n/)) {
      const trimmed = rawLine.trim();
      if (!trimmed) {
        paragraphsXml.push(`<w:p/>`);
        continue;
      }
      const isH1 = /^#\s+/.test(trimmed);
      const isH2 = /^##\s+/.test(trimmed);
      const isH3 = /^###\s+/.test(trimmed);
      const isQuote = /^>\s*/.test(trimmed);
      const plain = trimmed
        .replace(/^#{1,4}\s+/, "")
        .replace(/^>\s*/, "")
        .replace(/\*\*(.+?)\*\*/g, "$1")
        .replace(/\*(.+?)\*/g, "$1")
        .replace(/`(.+?)`/g, "$1");

      const sz = isH1 ? "32" : isH2 ? "26" : isH3 ? "24" : "24"; // half-points (24 = 12pt pulpit readable)
      const boldXml = isH1 || isH2 || isH3 ? "<w:b/>" : "";
      const italicXml = isQuote ? "<w:i/>" : "";
      const indentXml = isQuote ? `<w:ind w:left="540"/>` : "";
      paragraphsXml.push(
        `<w:p><w:pPr>${indentXml}<w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Georgia" w:hAnsi="Georgia"/>${boldXml}${italicXml}<w:sz w:val="${sz}"/></w:rPr><w:t xml:space="preserve">${escapeXml(plain)}</w:t></w:r></w:p>`,
      );
    }
  });

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${paragraphsXml.join("\n    ")}
    <w:sectPr>
      <w:pgSz w:w="12240" w:h="15840"/>
      <w:pgMar w:top="1080" w:right="1080" w:bottom="1080" w:left="1080"/>
    </w:sectPr>
  </w:body>
</w:document>`;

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

  const wordRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"/>`;

  return buildZipBuffer([
    { name: "[Content_Types].xml", data: Buffer.from(contentTypesXml, "utf8") },
    { name: "_rels/.rels", data: Buffer.from(relsXml, "utf8") },
    { name: "word/document.xml", data: Buffer.from(documentXml, "utf8") },
    { name: "word/_rels/document.xml.rels", data: Buffer.from(wordRelsXml, "utf8") },
  ]);
}
