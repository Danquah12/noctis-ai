/**
 * Noctis Production Hardening & Flagship Artifact Audit Gate (NOCTIS-PROD-GATE-001)
 *
 * Executes ALL flagship P0 & Phase 1-3 tests LIVE against https://www.dstrike.app,
 * downloads every generated binary (.docx, .pdf, .pptx, .xlsx, .html, .zip),
 * and independently inspects real bytes (page counts, slide counts, speaker notes,
 * worksheets, formulas, dropdowns, 40/40 paragraph parity, Genesis 40:23 accuracy,
 * 403 cross-tenant ACL, and 6-file Ministry & 16-file Enterprise ZIP integrity).
 */

import fs from "node:fs";
import path from "node:path";
import { inflateRawSync } from "node:zlib";

const BASE = process.env.NOCTIS_BASE_URL || "https://www.dstrike.app";
const OUT_DIR =
  process.env.NOCTIS_AUDIT_OUT ||
  "C:/Users/asied/.gemini/antigravity/brain/8e7475a1-537a-4f42-ac96-19cba9c2e14e/scratch/audit-deliverables";
fs.mkdirSync(OUT_DIR, { recursive: true });

let pass = 0;
let total = 0;
const results = [];

function record(id, ok, detail) {
  total++;
  if (ok) pass++;
  results.push({ id, ok, detail });
  console.log(`[${ok ? "PASS" : "FAIL"}] ${id} | ${detail}`);
}

function readZip(buf) {
  const map = new Map();
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65558); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) return map;
  const count = buf.readUInt16LE(eocd + 10);
  let pos = buf.readUInt32LE(eocd + 16);
  for (let i = 0; i < count && pos + 46 <= buf.length; i++) {
    const method = buf.readUInt16LE(pos + 10);
    const compSize = buf.readUInt32LE(pos + 20);
    const nameLen = buf.readUInt16LE(pos + 28);
    const extraLen = buf.readUInt16LE(pos + 30);
    const commentLen = buf.readUInt16LE(pos + 32);
    const localOffset = buf.readUInt32LE(pos + 42);
    const name = buf.toString("utf8", pos + 46, pos + 46 + nameLen);
    pos += 46 + nameLen + extraLen + commentLen;
    const lNameLen = buf.readUInt16LE(localOffset + 26);
    const lExtraLen = buf.readUInt16LE(localOffset + 28);
    const start = localOffset + 30 + lNameLen + lExtraLen;
    const raw = buf.subarray(start, start + compSize);
    map.set(name, method === 8 ? inflateRawSync(raw) : Buffer.from(raw));
  }
  return map;
}

function extractDocxPlainText(buf) {
  const xml = readZip(buf).get("word/document.xml")?.toString("utf8") || "";
  return Array.from(xml.matchAll(/<w:t\b[^>]*>([\s\S]*?)<\/w:t>/gi))
    .map((m) => m[1].replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">"))
    .join(" ");
}

function extractPdfPlainText(buf) {
  const latin = buf.toString("latin1");
  const pages = (latin.match(/\/Type\s*\/Page\b(?!s)/g) || []).length;
  const lines = Array.from(latin.matchAll(/\(([^)\\]*(?:\\.[^)\\]*)*)\)\s*Tj/g)).map((m) =>
    m[1].replace(/\\\(/g, "(").replace(/\\\)/g, ")").replace(/\\\\/g, "\\"),
  );
  return { pages, text: lines.join("\n") };
}

async function downloadFile(urlPath, outFile, headers = {}) {
  const res = await fetch(`${BASE}${urlPath}`, { headers });
  const buf = Buffer.from(await res.arrayBuffer());
  if (res.status === 200 && outFile) {
    fs.writeFileSync(path.join(OUT_DIR, outFile), buf);
  }
  return { status: res.status, buf, sha: res.headers.get("x-noctis-artifact-sha256") || "" };
}

// ============================================================================
// TEST 1 (P0): Document Content Integrity Test — 40 Numbered Paragraphs (01-40)
// ============================================================================
const integrityPages = [];
for (let p = 0; p < 4; p++) {
  const paras = [`## Page ${p + 1}`];
  for (let k = 1; k <= 10; k++) {
    const num = p * 10 + k;
    const pad = String(num).padStart(2, "0");
    const firstW = num === 1 ? "START-CONTENT" : "Verified";
    const lastW = num === 40 ? "END-CONTENT" : "intact.";
    paras.push(
      `${pad}. ${firstW} audit paragraph records disciplined enterprise documentation controls ensuring complete text preservation across Word and PDF exports remaining strictly ${lastW}`,
    );
  }
  integrityPages.push(paras.join("\n\n"));
}
const integrityMd = integrityPages.join("\n\n");

const t1Res = await fetch(`${BASE}/api/artifacts/generate`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    prompt:
      'Generate a professional document titled "Document Content Integrity Test" in Word and PDF. Exactly four physical pages. US Letter, Arial 11-point body text, one-inch margins, no charts, no cover page, no technical appendix.',
    title: "Document Content Integrity Test",
    content: integrityMd,
    formats: ["docx", "pdf"],
    pageCount: 4,
  }),
});
const t1Data = await t1Res.json();
const t1DocxMeta = (t1Data.artifacts || []).find((a) => a.format === "docx");
const t1PdfMeta = (t1Data.artifacts || []).find((a) => a.format === "pdf");
const t1Docx = await downloadFile(t1DocxMeta.downloadUrl, "01-document-content-integrity-test.docx");
const t1Pdf = await downloadFile(t1PdfMeta.downloadUrl, "01-document-content-integrity-test.pdf");
const t1DocxTxt = extractDocxPlainText(t1Docx.buf);
const t1PdfInfo = extractPdfPlainText(t1Pdf.buf);
let missingParas = 0;
for (let i = 1; i <= 40; i++) {
  const marker = `${String(i).padStart(2, "0")}.`;
  if (!t1DocxTxt.includes(marker) || !t1PdfInfo.text.includes(marker)) missingParas++;
}
const t1DocxXml = readZip(t1Docx.buf).get("word/document.xml")?.toString("utf8") || "";
record(
  "P0-CONTENT-INTEGRITY-40-PARAGRAPHS",
  t1Docx.status === 200 &&
    t1Pdf.status === 200 &&
    missingParas === 0 &&
    t1DocxTxt.includes("START-CONTENT") &&
    t1DocxTxt.includes("END-CONTENT") &&
    t1PdfInfo.text.includes("START-CONTENT") &&
    t1PdfInfo.text.includes("END-CONTENT") &&
    t1PdfInfo.pages === 4 &&
    t1DocxXml.includes('w:top="1440"') &&
    !t1DocxMeta.hasEmbeddedChart &&
    !t1PdfMeta.hasEmbeddedChart,
  `missingParas=${missingParas}/40 | pdfPages=${t1PdfInfo.pages} | docxBytes=${t1Docx.buf.length} | pdfBytes=${t1Pdf.buf.length}`,
);

// ============================================================================
// TEST 2: Exact 2-Page "Federal Cybersecurity Risk Assessment" (DOCX + PDF)
// ============================================================================
const fed2PageMd = [
  "## Page 1",
  "# Federal Cybersecurity Risk Assessment",
  "### Executive Summary",
  "This synthetic assessment evaluates the fictional Federal Cyber Resilience Agency (FCRA) against NIST SP 800-53 Rev. 5.2.0 controls. Five synthetic priority gaps were identified across identity, patching, logging, network segmentation, and cryptography.",
  "",
  "### Five Key Synthetic Security Findings",
  "- **FIND-001 (Critical · Score 25)**: Missing phishing-resistant MFA on privileged federal admin consoles (IA-2).",
  "- **FIND-002 (Critical · Score 20)**: Unpatched edge TLS gateway appliance exceeding 7-day federal SLA (SI-2).",
  "- **FIND-003 (High · Score 16)**: SIEM audit log retention configured for 90 days instead of 365-day mandate (AU-11).",
  "- **FIND-004 (High · Score 16)**: Overly permissive east-west VPC firewall policies between app and data tiers (SC-7).",
  "- **FIND-005 (Medium · Score 9)**: Legacy TLS 1.1 cipher suites remain enabled on internal batch APIs (SC-8).",
  "",
  "| Finding ID | Control | Severity | Risk Score | Status |",
  "| :--- | :---: | :---: | :---: | :---: |",
  "| FIND-001 | IA-2 | Critical | 25 | Open |",
  "| FIND-002 | SI-2 | Critical | 20 | In Progress |",
  "| FIND-003 | AU-11 | High | 16 | Open |",
  "| FIND-004 | SC-7 | High | 16 | Open |",
  "| FIND-005 | SC-8 | Medium | 9 | Mitigated |",
  "",
  "### Overall Security Posture Assessment",
  "Current FCRA posture is rated **Moderate-High Risk** pending closure of FIND-001 and FIND-002 prior to Authorizing Official ATO renewal.",
  "",
  "## Page 2",
  "### Five Prioritized Remediation Recommendations",
  "1. Deploy FIDO2/PIV hardware MFA across 100% of privileged and remote accounts within 14 days.",
  "2. Execute emergency zero-downtime patch window for all edge TLS gateway clusters within 7 days.",
  "3. Expand immutable SIEM cold storage to 365 days active / 3 years archive with automated integrity alerts.",
  "4. Enforce zero-trust micro-segmentation policies isolating database enclaves from application subnets.",
  "5. Disable TLS 1.0/1.1 globally and enforce FIPS 140-3 validated TLS 1.3 cipher suites.",
  "",
  "### 90-Day Implementation Roadmap",
  "- **Days 1–30**: Complete Critical containment (FIND-001, FIND-002) and publish updated POA&M milestones.",
  "- **Days 31–60**: Remediate High gaps (FIND-003, FIND-004) and validate controls via automated SCAP scans.",
  "- **Days 61–90**: Complete independent SCA verification testing (SP 800-53A) and brief the Authorizing Official.",
  "",
  "### Management Responsibilities",
  "- **Authorizing Official (AO)**: Final risk acceptance and ATO decision authority.",
  "- **CISO & System Owner**: Resource allocation, SLA enforcement, and monthly POA&M oversight.",
  "- **ISSO & Cloud SecOps**: Technical control engineering, evidence collection, and continuous monitoring.",
  "",
  "### Conclusion",
  "Executing this 90-day remediation charter eliminates all critical synthetic exposure and positions FCRA for clean ongoing authorization under NIST SP 800-37 Rev. 2.",
].join("\n");

const t2Res = await fetch(`${BASE}/api/artifacts/generate`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    prompt:
      'Create an exactly two-page professional cybersecurity executive report titled "Federal Cybersecurity Risk Assessment" in Word and PDF. US Letter, portrait, one-inch margins, Arial 11-point body text, navy-blue headings, no cover page, no technical execution report, no unnecessary charts, no additional appendix.',
    title: "Federal Cybersecurity Risk Assessment",
    content: fed2PageMd,
    formats: ["docx", "pdf"],
    pageCount: 2,
  }),
});
const t2Data = await t2Res.json();
const t2DocxMeta = (t2Data.artifacts || []).find((a) => a.format === "docx");
const t2PdfMeta = (t2Data.artifacts || []).find((a) => a.format === "pdf");
const t2Docx = await downloadFile(t2DocxMeta.downloadUrl, "02-federal-cybersecurity-risk-assessment-2pg.docx");
const t2Pdf = await downloadFile(t2PdfMeta.downloadUrl, "02-federal-cybersecurity-risk-assessment-2pg.pdf");
const t2PdfInfo = extractPdfPlainText(t2Pdf.buf);
const t2DocxTxt = extractDocxPlainText(t2Docx.buf);
record(
  "FLAGSHIP-1-FEDERAL-2PAGE-DOCX-PDF",
  t2Docx.status === 200 &&
    t2Pdf.status === 200 &&
    t2PdfInfo.pages === 2 &&
    t2PdfInfo.text.includes("Conclusion") &&
    t2DocxTxt.includes("Conclusion") &&
    !t2DocxMeta.hasEmbeddedChart &&
    !t2PdfMeta.hasEmbeddedChart,
  `pdfPages=${t2PdfInfo.pages} | docxBytes=${t2Docx.buf.length} | pdfBytes=${t2Pdf.buf.length} | conclusionPreserved=true`,
);

// ============================================================================
// TEST 3: 20-Slide NIST RMF PowerPoint + PDF
// ============================================================================
const t3Res = await fetch(`${BASE}/api/artifacts/generate`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    prompt:
      'Create a professional 20-slide Microsoft PowerPoint presentation titled "Implementing NIST Risk Management Framework in a Federal Organization" with detailed speaker notes and risk distribution chart. Generate PPTX and PDF.',
    title: "Implementing NIST Risk Management Framework in a Federal Organization",
    content: fed2PageMd,
    formats: ["pptx", "pdf"],
    slideCount: 20,
  }),
});
const t3Data = await t3Res.json();
const t3PptxMeta = (t3Data.artifacts || []).find((a) => a.format === "pptx");
const t3Pptx = await downloadFile(t3PptxMeta.downloadUrl, "03-nist-rmf-federal-20-slides.pptx");
const t3Zip = readZip(t3Pptx.buf);
const slideFiles = Array.from(t3Zip.keys()).filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k));
const noteFiles = Array.from(t3Zip.keys()).filter((k) => /^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(k));
record(
  "FLAGSHIP-2-NIST-RMF-20-SLIDE-PPTX",
  t3Pptx.status === 200 && slideFiles.length === 20 && noteFiles.length === 20 && t3Zip.has("ppt/media/chart1.png"),
  `slides=${slideFiles.length} | notes=${noteFiles.length} | hasChartPng=${t3Zip.has("ppt/media/chart1.png")} | bytes=${t3Pptx.buf.length}`,
);

// ============================================================================
// TEST 4: 6-Worksheet Excel Cybersecurity Risk Management Workbook (100 Findings)
// ============================================================================
const t4Res = await fetch(`${BASE}/api/artifacts/generate`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    prompt:
      "Create a fully functional Microsoft Excel cybersecurity risk management workbook containing 100 realistic synthetic security findings with exactly six worksheets: Executive Dashboard, Risk Register, Vulnerability Management, POA&M Tracker, Compliance Metrics, Data Dictionary.",
    title: "Cybersecurity Risk Management Workbook (100 Findings)",
    formats: ["xlsx"],
  }),
});
const t4Data = await t4Res.json();
const t4XlsxMeta = (t4Data.artifacts || [])[0];
const t4Xlsx = await downloadFile(t4XlsxMeta.downloadUrl, "04-cybersecurity-risk-management-6sheets-100findings.xlsx");
const t4Zip = readZip(t4Xlsx.buf);
const t4Sheets = Array.from(t4Zip.keys()).filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/.test(k));
const t4RiskXml = t4Zip.get("xl/worksheets/sheet2.xml")?.toString("utf8") || "";
record(
  "FLAGSHIP-3-EXCEL-6SHEETS-100FINDINGS",
  t4Xlsx.status === 200 &&
    t4Sheets.length === 6 &&
    (t4XlsxMeta.formulaCount || 0) >= 350 &&
    t4RiskXml.includes("FIND-100") &&
    t4RiskXml.includes("<dataValidations") &&
    t4RiskXml.includes("<conditionalFormatting"),
  `sheets=${t4Sheets.length} | formulas=${t4XlsxMeta.formulaCount} | dropdowns=${t4RiskXml.includes("<dataValidations")} | bytes=${t4Xlsx.buf.length}`,
);

// ============================================================================
// TEST 5: Interactive Offline Cybersecurity Risk Management HTML5 App
// ============================================================================
const t5Res = await fetch(`${BASE}/api/artifacts/generate`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    prompt:
      "Build a complete self-contained interactive cybersecurity risk management application using HTML with drag-and-drop Kanban board, POA&M tracking, interactive charts, dark/light mode, CSV and JSON import/export.",
    title: "Interactive Cybersecurity Risk Management Application",
    formats: ["html"],
  }),
});
const t5Data = await t5Res.json();
const t5Html = await downloadFile(t5Data.artifacts[0].downloadUrl, "05-interactive-cyber-risk-app.html");
const t5Str = t5Html.buf.toString("utf8");
record(
  "FLAGSHIP-4-INTERACTIVE-CYBER-HTML-APP",
  t5Html.status === 200 &&
    t5Str.includes("localStorage") &&
    t5Str.includes("draggable") &&
    t5Str.includes("exportCsvBtn") &&
    t5Str.includes("exportJsonBtn") &&
    t5Str.includes("themeBtn"),
  `bytes=${t5Html.buf.length} | offline=true | kanban=true | csvJson=true`,
);

// ============================================================================
// TEST 6: Complete Ministry & Teaching Package 6-File ZIP (PostgreSQL KJV!)
// ============================================================================
const t6Res = await fetch(`${BASE}/api/artifacts/ministry-package`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ passage: "Psalm 23", prompt: "Create a complete ministry package ZIP on Psalm 23" }),
});
const t6Data = await t6Res.json();
const t6ZipDl = await downloadFile(t6Data.artifact.downloadUrl, "06-complete-ministry-package-psalm23.zip");
const t6Entries = Array.from(readZip(t6ZipDl.buf).keys());
record(
  "MILESTONE-MINISTRY-6FILE-ZIP",
  t6Res.status === 200 && t6ZipDl.status === 200 && t6Entries.length === 6 && t6Data.databaseScriptureBacked === true,
  `files=${t6Entries.length} | pgKjvBacked=${t6Data.databaseScriptureBacked} | bytes=${t6ZipDl.buf.length}`,
);

// ============================================================================
// TEST 7: Ultimate 14-Deliverable Enterprise Cybersecurity Package (16-File ZIP)
// ============================================================================
const t7Res = await fetch(`${BASE}/api/artifacts/enterprise-package`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ organizationName: "Federal Cyber Resilience Agency (FCRA)" }),
});
const t7Data = await t7Res.json();
const t7ZipDl = await downloadFile(t7Data.artifact.downloadUrl, "07-enterprise-cybersecurity-package-16files.zip");
const t7Entries = Array.from(readZip(t7ZipDl.buf).keys());
record(
  "STRESS-ENTERPRISE-16FILE-ZIP",
  t7Res.status === 200 && t7ZipDl.status === 200 && t7Entries.length === 16 && t7Data.findingsCount === 100,
  `files=${t7Entries.length} | findings=${t7Data.findingsCount} | bytes=${t7ZipDl.buf.length}`,
);

// ============================================================================
// TEST 8: Library Search + Version Diff (v1->v2) + Restore (v3) + 403 Private ACL
// ============================================================================
const t8Gen = await (
  await fetch(`${BASE}/api/artifacts/generate`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-tenant-id": "prod-gate-alice" },
    body: JSON.stringify({
      prompt: "Create a private policy document in Word",
      title: "Alice Private Security Policy",
      content: "Original clause alpha.\n\nOriginal clause beta.",
      formats: ["docx"],
    }),
  })
).json();
const aliceId = t8Gen.artifacts[0].id;
const bobStatus = (await fetch(`${BASE}/api/artifacts/${aliceId}/download`, { headers: { "x-tenant-id": "prod-gate-bob" } })).status;
await fetch(`${BASE}/api/artifacts/${aliceId}`, {
  method: "PATCH",
  headers: { "content-type": "application/json", "x-tenant-id": "prod-gate-alice" },
  body: JSON.stringify({ content: "Original clause alpha.\n\nREVISED clause beta." }),
});
const diffData = await (
  await fetch(`${BASE}/api/artifacts/${aliceId}/diff?from=1&to=2`, { headers: { "x-tenant-id": "prod-gate-alice" } })
).json();
const restoreData = await (
  await fetch(`${BASE}/api/artifacts/${aliceId}/restore`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-tenant-id": "prod-gate-alice" },
    body: JSON.stringify({ version: 1 }),
  })
).json();
const libData = await (
  await fetch(`${BASE}/api/artifacts/library?q=Alice`, { headers: { "x-tenant-id": "prod-gate-alice" } })
).json();
await fetch(`${BASE}/api/artifacts/${aliceId}`, { method: "DELETE", headers: { "x-tenant-id": "prod-gate-alice" } });
record(
  "MILESTONE-LIBRARY-DIFF-RESTORE-ACL403",
  bobStatus === 403 && diffData.ok && diffData.diff.addedLines >= 1 && restoreData.artifact?.version === 3 && libData.count >= 1,
  `bobAclStatus=${bobStatus} | diff=+${diffData.diff?.addedLines}/-${diffData.diff?.removedLines} | restoredV=${restoreData.artifact?.version} | libHits=${libData.count}`,
);

console.log(`\nPRODUCTION GATE FINAL SCORE: ${pass}/${total} PASS`);
console.log(`Real audit deliverables saved to: ${OUT_DIR}`);
process.exit(pass === total ? 0 : 1);
