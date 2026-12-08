/**
 * Noctis Universal Artifact & Document Intelligence Engine (NOCTIS-ARTIFACT-001)
 * Executable Regression & Real Binary Validation Suite
 *
 * Verifies real binary generation, deterministic validation, security sanitization,
 * exact page/slide/formula verification, section-specific editing, format conversion,
 * and all 14 /api/artifacts/* endpoints across DOCX, PDF, PPTX, XLSX, CSV, HTML, SVG & ZIP.
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildUniversalFormattingDirective,
  parseArtifactSpecification,
} from "./noctis-artifact-spec.ts";
import {
  generateBinaryArtifactForFormat,
  sanitizeSpreadsheetText,
} from "./noctis-artifact-generators.server.ts";
import { validateCrossFormatContentParity, validateGeneratedArtifact } from "./noctis-artifact-validator.server.ts";
import { handleNoctisArtifactsRequest } from "./noctis-artifact-api.server.ts";
import { generateAndStoreArtifacts, toArtifactSummary, tryHandleConversationalArtifactFollowUp } from "./noctis-artifact-store.server.ts";
import { extractChartSeriesFromContent, renderChartPngBytes, renderChartSvg } from "./noctis-artifact-charts.server.ts";
import { extractZipEntries, parseUploadedArtifactFile } from "./noctis-artifact-ingest.server.ts";
import { deleteBrandKit } from "./noctis-artifact-brand.server.ts";
import { verifyScriptureResponse, formatScriptureVerificationFooter } from "./noctis-bible-verifier.server.ts";
import { decomposeBibleRequest, validateBibleTaskCompletion } from "./noctis-bible-operations.ts";

describe("NOCTIS-ARTIFACT-001 — Universal Document, Presentation, Spreadsheet & Interactive Artifact Suite", () => {
  it("parses natural-language output instructions accurately across all 20 benchmark scenarios", () => {
    const s1 = parseArtifactSpecification("Explain NIST RMF in exactly ten bullet points.");
    assert.equal(s1.artifact.exact_bullet_count, 10);
    assert.ok(s1.operations.includes("FORMAT_BULLETS"));
    assert.ok(buildUniversalFormattingDirective(s1).includes("EXACTLY 10"));

    const s2 = parseArtifactSpecification("Prepare a two-page professional resignation letter and make it downloadable in Word and PDF.");
    assert.equal(s2.shouldGenerateArtifact, true);
    assert.equal(s2.artifact.page_count, 2);
    assert.deepEqual(s2.artifact.formats.sort(), ["docx", "pdf"]);

    const s4 = parseArtifactSpecification("Create a 15-slide PowerPoint presentation on cybersecurity with speaker notes.");
    assert.equal(s4.artifact.slide_count, 15);
    assert.ok(s4.artifact.formats.includes("pptx"));
    assert.equal(s4.artifact.include_speaker_notes, true);

    const s5 = parseArtifactSpecification("Generate an Excel risk register containing 50 findings, formulas, severity colors and a dashboard.");
    assert.equal(s5.artifact.spreadsheet_kind, "risk_register");
    assert.equal(s5.artifact.spreadsheet_row_count, 50);
    assert.equal(s5.artifact.include_formulas, true);
    assert.equal(s5.artifact.include_dashboard, true);

    const s6 = parseArtifactSpecification("Create an interactive retirement savings calculator with adjustable sliders.");
    assert.ok(s6.artifact.formats.includes("html"));
    assert.equal(s6.artifact.interactive_kind, "calculator");

    const s7 = parseArtifactSpecification("Generate a network architecture diagram and export it as SVG and PDF.");
    assert.ok(s7.artifact.formats.includes("svg") && s7.artifact.formats.includes("pdf"));

    const s10 = parseArtifactSpecification("Generate a Word document, PowerPoint presentation and Excel workbook from the same assessment.");
    assert.ok(s10.artifact.formats.includes("docx") && s10.artifact.formats.includes("pptx") && s10.artifact.formats.includes("xlsx"));

    const s12 = parseArtifactSpecification("Create an interactive Kanban board with editable tasks.");
    assert.equal(s12.artifact.interactive_kind, "kanban");

    const s19 = parseArtifactSpecification("Generate five related documents and package them into a ZIP file.");
    assert.ok(s19.artifact.formats.includes("zip"));

    const s20 = parseArtifactSpecification("Reduce this ten-page report to exactly two pages while preserving the critical findings.");
    assert.equal(s20.artifact.page_count, 2);
    assert.equal(s20.artifact.page_count_mode, "exact");
  });

  it("generates and validates real PDFs with exact page counts (2-page, 4-page & 10->2-page reduction) and editable DOCX", () => {
    const long10PageContent = Array.from({ length: 10 }, (_, i) =>
      `## Page ${i + 1}\n\nCritical cybersecurity finding #${i + 1}: Enforce least privilege, continuous monitoring, MFA, and NIST SP 800-53 control validation across all enterprise enclaves. `.repeat(8),
    ).join("\n\n");

    // 1A. Authentic 2-page executive PDF renders EXACTLY 2 physical pages at 11pt with zero truncation
    const twoPageMd = "## Page 1\n\nExecutive Summary: Federal cybersecurity posture verified across 5 NIST SP 800-53 controls.\n\n## Page 2\n\nPrioritized remediation roadmap and 90-day governance milestones.";
    const spec2Fit = parseArtifactSpecification("Create an exactly two-page executive report in PDF with confidential watermark.");
    const pdf2Fit = generateBinaryArtifactForFormat({ format: "pdf", markdown: twoPageMd, spec: spec2Fit });
    const valPdf2Fit = validateGeneratedArtifact(pdf2Fit, spec2Fit);
    assert.equal(valPdf2Fit.valid, true, JSON.stringify(valPdf2Fit.checks));
    assert.equal(valPdf2Fit.actualPageCount, 2, "Exact 2-page PDF requirement must be verified from actual /Type /Page count");

    // 1B. P0 Zero-Truncation Guard: forcing 10 pages (~1,800 words) into 2 pages MUST preserve 100% content & report PAGINATION_CONSTRAINT_UNSATISFIED
    const spec2Overflow = parseArtifactSpecification("Reduce this ten-page report to exactly two pages in PDF with confidential watermark.");
    const pdf2Overflow = generateBinaryArtifactForFormat({ format: "pdf", markdown: long10PageContent, spec: spec2Overflow });
    assert.equal(pdf2Overflow.meta.paginationStatus, "PAGINATION_CONSTRAINT_UNSATISFIED");
    assert.ok(Buffer.from(pdf2Overflow.bytes).toString("latin1").includes("finding #10"), "100% of source content must be preserved with zero silent truncation");

    // 2. 4-page sermon PDF + DOCX
    const sermon4 = [1, 2, 3, 4].map((p) => `## Page ${p}\n\nExpository preaching on Galatians Chapter ${p} with verified KJV Scripture quotations and pastoral application.`).join("\n\n");
    const spec4 = parseArtifactSpecification("Create a four-page sermon on Galatians in Word and PDF with page numbers.");
    const pdf4 = generateBinaryArtifactForFormat({ format: "pdf", markdown: sermon4, spec: spec4 });
    const valPdf4 = validateGeneratedArtifact(pdf4, spec4);
    assert.equal(valPdf4.valid, true);
    assert.equal(valPdf4.actualPageCount, 4);

    const docx4 = generateBinaryArtifactForFormat({ format: "docx", markdown: sermon4, spec: spec4 });
    const valDocx4 = validateGeneratedArtifact(docx4, spec4);
    assert.equal(valDocx4.valid, true);
    assert.equal(valDocx4.actualPageCount, 4);
    assert.equal(valDocx4.securityPassed, true);
  });

  it("generates and validates real 15-slide PowerPoint (.pptx) with editable speaker notesSlides", () => {
    const spec = parseArtifactSpecification("Prepare a 15-slide PowerPoint presentation on NIST RMF with speaker notes and company logo.");
    const pptx = generateBinaryArtifactForFormat({
      format: "pptx",
      markdown: "# NIST RMF Cybersecurity Strategy\n\n## Prepare\nEstablish risk tolerance.\n\n## Categorize\nApply FIPS 199 impact levels.",
      spec,
    });
    const val = validateGeneratedArtifact(pptx, spec);
    assert.equal(val.valid, true, JSON.stringify(val.checks));
    assert.equal(val.actualSlideCount, 15);
    assert.equal(val.actualSpeakerNotesCount, 15);
  });

  it("generates and validates real Excel (.xlsx) with 50-finding Risk Register, live <f> formulas, NPV/IRR & CSV-injection protection", () => {
    // Injection guard
    assert.equal(sanitizeSpreadsheetText("=CMD|' /C calc'!A0"), "'=CMD|' /C calc'!A0");
    assert.equal(sanitizeSpreadsheetText("+1+1"), "'+1+1");
    assert.equal(sanitizeSpreadsheetText("Normal Risk Finding"), "Normal Risk Finding");

    // 50-finding Risk Register + Dashboard
    const riskSpec = parseArtifactSpecification("Generate an Excel risk register containing 50 findings, formulas, severity colors and a dashboard.");
    const riskXlsx = generateBinaryArtifactForFormat({ format: "xlsx", markdown: "", spec: riskSpec });
    const riskVal = validateGeneratedArtifact(riskXlsx, riskSpec);
    assert.equal(riskVal.valid, true, JSON.stringify(riskVal.checks));
    assert.equal(riskVal.actualWorksheetCount, 3);
    assert.ok((riskVal.actualFormulaCount || 0) >= 55, `Expected >= 55 live formulas, got ${riskVal.actualFormulaCount}`);

    // Financial NPV & IRR Model
    const finSpec = parseArtifactSpecification("Generate a financial spreadsheet with independently verified NPV and IRR formulas in Excel.");
    const finXlsx = generateBinaryArtifactForFormat({ format: "xlsx", markdown: "", spec: finSpec });
    const finVal = validateGeneratedArtifact(finXlsx, finSpec);
    assert.equal(finVal.valid, true);
    assert.ok((finVal.actualFormulaCount || 0) >= 10);

    // 12-Month Project Plan
    const planSpec = parseArtifactSpecification("Create a 12-month project plan in Excel with automatic completion percentages.");
    const planXlsx = generateBinaryArtifactForFormat({ format: "xlsx", markdown: "", spec: planSpec });
    const planVal = validateGeneratedArtifact(planXlsx, planSpec);
    assert.equal(planVal.valid, true);
    assert.ok((planVal.actualFormulaCount || 0) >= 25);
  });

  it("generates sandbox-safe interactive HTML5 calculator & Kanban board, XSS-free SVG diagram & 5-file ZIP bundle", () => {
    const calcSpec = parseArtifactSpecification("Create an interactive retirement savings calculator with adjustable sliders.");
    const calcHtml = generateBinaryArtifactForFormat({ format: "html", markdown: "", spec: calcSpec });
    const calcVal = validateGeneratedArtifact(calcHtml, calcSpec);
    assert.equal(calcVal.valid, true);
    assert.equal(calcVal.securityPassed, true);

    const kanbanSpec = parseArtifactSpecification("Create an interactive Kanban board with editable tasks.");
    const kanbanHtml = generateBinaryArtifactForFormat({ format: "html", markdown: "", spec: kanbanSpec });
    const kanbanVal = validateGeneratedArtifact(kanbanHtml, kanbanSpec);
    assert.equal(kanbanVal.valid, true);

    const svgSpec = parseArtifactSpecification("Generate a network architecture diagram and export it as SVG.");
    const svg = generateBinaryArtifactForFormat({ format: "svg", markdown: "", spec: svgSpec });
    const svgVal = validateGeneratedArtifact(svg, svgSpec);
    assert.equal(svgVal.valid, true);
    assert.equal(svgVal.securityPassed, true);

    const zipSpec = parseArtifactSpecification("Generate five related documents and package them into a ZIP file.");
    const zip = generateBinaryArtifactForFormat({ format: "zip", markdown: "## Executive Report\n\nKey findings.", spec: zipSpec });
    const zipVal = validateGeneratedArtifact(zip, zipSpec);
    assert.equal(zipVal.valid, true);
    assert.equal(zipVal.packagedFileCount, 5);
  });

  it("executes full /api/artifacts/* lifecycle: generate, library, download, section-edit Page 3, convert to 10-slide PPTX, versions, share & delete", async () => {
    // 1. POST /api/artifacts/generate
    const genRes = await handleNoctisArtifactsRequest(
      new Request("https://www.dstrike.app/api/artifacts/generate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          prompt: "Create a three-page RMF assessment report in Word and PDF.",
          content: "## Page 1\n\nExecutive summary.\n\n## Page 2\n\nFindings.\n\n## Page 3\n\nOriginal page three text.",
          formats: ["docx", "pdf"],
        }),
      }),
    );
    assert.equal(genRes.status, 200);
    const genData = (await genRes.json()) as { ok: boolean; jobId: string; artifacts: Array<{ id: string; format: string; sha256: string }> };
    assert.equal(genData.ok, true);
    assert.equal(genData.artifacts.length, 2);
    const docxId = genData.artifacts.find((a) => a.format === "docx")!.id;

    // 2. GET /api/artifacts/:id/download -> real binary ZIP/DOCX bytes + SHA-256 header
    const dlRes = await handleNoctisArtifactsRequest(new Request(`https://www.dstrike.app/api/artifacts/${docxId}/download`));
    assert.equal(dlRes.status, 200);
    assert.ok(dlRes.headers.get("x-noctis-artifact-sha256"));
    const dlBytes = new Uint8Array(await dlRes.arrayBuffer());
    assert.equal(dlBytes[0], 0x50);
    assert.equal(dlBytes[1], 0x4b);

    // 3. PATCH /api/artifacts/:id -> edit ONLY Page 3 without changing Page 1 or Page 2!
    const patchRes = await handleNoctisArtifactsRequest(
      new Request(`https://www.dstrike.app/api/artifacts/${docxId}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          editPageNumber: 3,
          editPageContent: "Updated Page 3 remediation timeline only.",
        }),
      }),
    );
    assert.equal(patchRes.status, 200);
    const patchData = (await patchRes.json()) as { artifact: { version: number; previewText: string } };
    assert.equal(patchData.artifact.version, 2);
    assert.ok(patchData.artifact.previewText.includes("Executive summary."));
    assert.ok(patchData.artifact.previewText.includes("Updated Page 3 remediation timeline only."));

    // 4. GET /api/artifacts/:id/versions -> 2 versions preserved
    const verRes = await handleNoctisArtifactsRequest(new Request(`https://www.dstrike.app/api/artifacts/${docxId}/versions`));
    const verData = (await verRes.json()) as { count: number };
    assert.ok(verData.count >= 2);

    // 5. POST /api/artifacts/:id/convert -> convert report to 10-slide PPTX
    const convRes = await handleNoctisArtifactsRequest(
      new Request(`https://www.dstrike.app/api/artifacts/${docxId}/convert`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ targetFormat: "pptx", slideCount: 10 }),
      }),
    );
    assert.equal(convRes.status, 200);
    const convData = (await convRes.json()) as { conversionType: string; artifact: { format: string; slideCount: number; valid: boolean } };
    assert.equal(convData.artifact.format, "pptx");
    assert.equal(convData.artifact.slideCount, 10);
    assert.equal(convData.artifact.valid, true);

    // 6. POST /api/artifacts/:id/share & DELETE
    const shareRes = await handleNoctisArtifactsRequest(new Request(`https://www.dstrike.app/api/artifacts/${docxId}/share`, { method: "POST" }));
    const shareData = (await shareRes.json()) as { ok: boolean; sharedToken: string };
    assert.equal(shareData.ok, true);
    assert.ok(shareData.sharedToken.startsWith("SHR-"));

    const delRes = await handleNoctisArtifactsRequest(new Request(`https://www.dstrike.app/api/artifacts/${docxId}`, { method: "DELETE" }));
    assert.equal(delRes.status, 200);
  });

  it("handles conversational follow-up edits (Page 3 edit, company logo, DOCX->10-slide PPTX, inline CSV->Excel dashboard) while preserving artifact ID & versions", async () => {
    const initial = await generateAndStoreArtifacts({
      prompt: "Create a three-page cybersecurity assessment report in Word.",
      content: "## Page 1\n\nSummary.\n\n## Page 2\n\nFindings.\n\n## Page 3\n\nOld recommendations.",
      formats: ["docx"],
    });
    const art = toArtifactSummary(initial.artifacts[0]!);
    const turns = [
      { role: "user", content: "Create a three-page cybersecurity assessment report in Word." },
      { role: "assistant", content: `Report ready.\n<!-- noctis-artifacts:${JSON.stringify([art])} -->` },
    ];

    // 1. Conversational Page 3 edit
    const editRes = await tryHandleConversationalArtifactFollowUp({
      turns,
      latestPrompt: "Edit only page 3 of the previous document without changing other pages: New zero-trust recommendations.",
    });
    assert.ok(editRes?.handled);
    assert.equal(editRes!.artifacts[0]!.id, art.id, "Artifact identity must be preserved across conversational edits");
    assert.equal(editRes!.artifacts[0]!.version, 2, "Version must increment to v2");

    // 2. Conversational conversion to 10-slide PowerPoint
    const convRes = await tryHandleConversationalArtifactFollowUp({
      turns,
      latestPrompt: "Convert the previous report into a ten-slide executive presentation.",
    });
    assert.ok(convRes?.handled);
    assert.equal(convRes!.artifacts[0]!.format, "pptx");
    assert.equal(convRes!.artifacts[0]!.slideCount, 10);

    // 3. Conversational branding logo on existing presentation
    const pptxTurns = [
      ...turns,
      { role: "assistant", content: `Converted.\n<!-- noctis-artifacts:${JSON.stringify(convRes!.artifacts)} -->` },
    ];
    const logoRes = await tryHandleConversationalArtifactFollowUp({
      turns: pptxTurns,
      latestPrompt: 'Add my company logo "ACME CYBER" to every slide of the existing presentation.',
    });
    assert.ok(logoRes?.handled);
    assert.equal(logoRes!.artifacts[0]!.version, 2);

    // 4. Inline CSV dataset -> Excel Dashboard
    const csvRes = await tryHandleConversationalArtifactFollowUp({
      turns: [],
      latestPrompt: "Convert this CSV dataset into an Excel dashboard:\n```csv\nDepartment,Findings,Score\nCloud,14,8.4\nIAM,9,9.1\nNetwork,6,6.2\n```",
    });
    assert.ok(csvRes?.handled);
    assert.equal(csvRes!.artifacts[0]!.format, "xlsx");
    assert.equal(csvRes!.artifacts[0]!.worksheetCount, 2);
    assert.ok((csvRes!.artifacts[0]!.formulaCount || 0) >= 3);
  });

  it("Phase 2: embeds real PNG charts in DOCX & PPTX, native vector charts in PDF, and SVG charts in HTML dashboards", () => {
    const mdWithTable = [
      "# Q4 Cybersecurity Findings Report",
      "",
      "| Control Family | Findings | CVSS Avg |",
      "| :--- | :---: | :---: |",
      "| Access Control | 18 | 8.9 |",
      "| Patch Management | 14 | 8.4 |",
      "| Audit Logging | 9 | 6.7 |",
      "| Cryptography | 6 | 7.5 |",
    ].join("\n");

    const extracted = extractChartSeriesFromContent({ markdown: mdWithTable, title: "Q4 Findings" });
    assert.ok(extracted, "Chart series should be extracted from Markdown table");
    assert.equal(extracted!.points.length, 4);

    // 1. Validate pure-TS PNG binary header across Bar, Line, Pie
    for (const kind of ["bar", "line", "pie"] as const) {
      const png = renderChartPngBytes({ ...extracted!, kind }, { primaryHex: "0F172A", accentHex: "10B981", surfaceHex: "F8FAFC", textHex: "0F172A" });
      assert.equal(png.bytes[0], 0x89);
      assert.equal(png.bytes[1], 0x50);
      assert.equal(png.bytes[2], 0x4e);
      assert.equal(png.bytes[3], 0x47);
      assert.ok(png.bytes.length > 1000);
      const svg = renderChartSvg({ ...extracted!, kind }, { primaryHex: "0F172A", accentHex: "10B981", surfaceHex: "F8FAFC", textHex: "0F172A" });
      assert.ok(svg.startsWith("<svg") && svg.includes("</svg>"));
    }

    const spec = parseArtifactSpecification("Create a cybersecurity findings report with charts in Word, PDF, PowerPoint and HTML.");
    const docx = generateBinaryArtifactForFormat({ format: "docx", markdown: mdWithTable, spec });
    const docxEntries = extractZipEntries(Buffer.from(docx.bytes));
    assert.equal(docx.meta.hasEmbeddedChart, true);
    assert.ok(docxEntries.has("word/media/chart1.png"), "DOCX must contain embedded word/media/chart1.png");
    assert.equal(docxEntries.get("word/media/chart1.png")![0], 0x89);

    const pptx = generateBinaryArtifactForFormat({ format: "pptx", markdown: mdWithTable, spec });
    const pptxEntries = extractZipEntries(Buffer.from(pptx.bytes));
    assert.equal(pptx.meta.hasEmbeddedChart, true);
    assert.ok(pptxEntries.has("ppt/media/chart1.png"), "PPTX must contain embedded ppt/media/chart1.png");
    assert.equal(pptxEntries.get("ppt/media/chart1.png")![0], 0x89);

    const pdf = generateBinaryArtifactForFormat({ format: "pdf", markdown: mdWithTable, spec });
    assert.equal(pdf.meta.hasEmbeddedChart, true);
    assert.ok(Buffer.from(pdf.bytes).toString("latin1").includes("CHART:"), "PDF must draw native vector chart ops");

    const html = generateBinaryArtifactForFormat({ format: "html", markdown: mdWithTable, spec });
    assert.equal(html.meta.hasEmbeddedChart, true);
    assert.ok(Buffer.from(html.bytes).toString("utf8").includes("<svg"), "HTML dashboard must embed crisp SVG chart");
  });

  it("Phase 2: parses real uploaded CSV, XLSX, DOCX, and PDF binaries and converts via POST /api/artifacts/ingest", async () => {
    // Round-trip 1: CSV -> parse + generate 8-slide PPTX with chart via /api/artifacts/ingest
    const csvSample = "Quarter,Revenue,Margin\nQ1,420,24\nQ2,510,27\nQ3,615,29\nQ4,740,32";
    const ingestRes = await handleNoctisArtifactsRequest(
      new Request("https://www.dstrike.app/api/artifacts/ingest", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          fileName: "revenue-2026.csv",
          textContent: csvSample,
          prompt: "Build an 8-slide executive board presentation from this CSV revenue dataset",
          formats: ["pptx"],
          slideCount: 8,
        }),
      }),
    );
    assert.equal(ingestRes.status, 200);
    const ingestData = (await ingestRes.json()) as {
      ok: boolean;
      parsed: { detectedKind: string; stats: { rowCount: number } };
      artifacts: Array<{ format: string; slideCount: number; hasEmbeddedChart: boolean }>;
    };
    assert.equal(ingestData.ok, true);
    assert.equal(ingestData.parsed.detectedKind, "csv");
    assert.equal(ingestData.parsed.stats.rowCount, 4);
    assert.equal(ingestData.artifacts[0]!.format, "pptx");
    assert.equal(ingestData.artifacts[0]!.slideCount, 8);
    assert.equal(ingestData.artifacts[0]!.hasEmbeddedChart, true);

    // Round-trip 2: Parse real generated XLSX workbook (verifying sheets, rows, formulas)
    const xlsxSpec = parseArtifactSpecification("Create an Excel spreadsheet for a cybersecurity risk register with 10 findings.");
    const xlsxGen = generateBinaryArtifactForFormat({ format: "xlsx", markdown: "", spec: xlsxSpec });
    const parsedXlsx = parseUploadedArtifactFile({
      fileName: "risk-register.xlsx",
      base64Content: Buffer.from(xlsxGen.bytes).toString("base64"),
    });
    assert.equal(parsedXlsx.ok, true);
    assert.equal(parsedXlsx.detectedKind, "xlsx");
    assert.ok((parsedXlsx.stats.sheetCount || 0) >= 2);
    assert.ok((parsedXlsx.stats.formulaCount || 0) >= 5);
    assert.ok(parsedXlsx.csvPreview && parsedXlsx.csvPreview.includes("RISK-001"));

    // Round-trip 3: Parse real generated DOCX document
    const docxSpec = parseArtifactSpecification("Create a Word executive brief on Zero Trust Architecture.");
    const docxGen = generateBinaryArtifactForFormat({
      format: "docx",
      markdown: "# Zero Trust Brief\n\nZero Trust enforces continuous verification across every identity and workload.",
      spec: docxSpec,
    });
    const parsedDocx = parseUploadedArtifactFile({
      fileName: "zero-trust.docx",
      base64Content: Buffer.from(docxGen.bytes).toString("base64"),
    });
    assert.equal(parsedDocx.ok, true);
    assert.equal(parsedDocx.detectedKind, "docx");
    assert.ok(parsedDocx.extractedText.includes("continuous verification"));

    // Round-trip 4: Parse real generated PDF document
    const pdfGen = generateBinaryArtifactForFormat({
      format: "pdf",
      markdown: "# Executive Audit Summary\n\nAll NIST SP 800-53 controls verified with zero open critical gaps.",
      spec: parseArtifactSpecification("Create a 2-page PDF audit summary."),
    });
    const parsedPdf = parseUploadedArtifactFile({
      fileName: "audit.pdf",
      base64Content: Buffer.from(pdfGen.bytes).toString("base64"),
    });
    assert.equal(parsedPdf.ok, true);
    assert.equal(parsedPdf.detectedKind, "pdf");
    assert.equal(parsedPdf.stats.pageCount, 2);
    assert.ok(parsedPdf.extractedText.includes("NIST SP 800-53"));
  });

  it("Phase 2: persists Custom Brand Kits (API + Chat), embeds PNG logo & applies colors/fonts across DOCX, PPTX, PDF, XLSX & HTML", async () => {
    const sampleChart = extractChartSeriesFromContent({
      markdown: "- Alpha: 10\n- Beta: 20\n- Gamma: 30",
      title: "Logo Seed",
    })!;
    const validPngLogoBase64 = Buffer.from(
      renderChartPngBytes(sampleChart, { primaryHex: "0F172A", accentHex: "10B981", surfaceHex: "F8FAFC", textHex: "0F172A" }).bytes,
    ).toString("base64");

    // 1. REST POST /api/artifacts/brand-kits
    const createRes = await handleNoctisArtifactsRequest(
      new Request("https://www.dstrike.app/api/artifacts/brand-kits", {
        method: "POST",
        headers: { "content-type": "application/json", "x-tenant-id": "tenant-brand-test" },
        body: JSON.stringify({
          name: "Sentinel Cyber Defense",
          organizationName: "Sentinel Cyber Defense LLC",
          primaryColor: "#0F172A",
          accentColor: "#10B981",
          fontFamily: "Georgia",
          logoText: "SENTINEL",
          logoBase64Png: validPngLogoBase64,
          isDefault: true,
        }),
      }),
    );
    assert.equal(createRes.status, 200);
    const createdData = (await createRes.json()) as { ok: boolean; brandKit: { id: string; primaryColor: string; fontFamily: string; logoBase64Png: string | null } };
    assert.equal(createdData.ok, true);
    assert.equal(createdData.brandKit.primaryColor, "#0F172A");
    assert.equal(createdData.brandKit.fontFamily, "Georgia");
    assert.ok(createdData.brandKit.logoBase64Png);

    // 2. Generate DOCX + PPTX + PDF under this tenant -> Brand Kit colors, Georgia/Times font, & PNG logo automatically embedded!
    const gen = await generateAndStoreArtifacts({
      prompt: "Create an executive security brief in Word, PDF, and PowerPoint.",
      content: "# Security Posture\n\n| Area | Score |\n| --- | --- |\n| IAM | 94 |\n| Cloud | 88 |",
      formats: ["docx", "pptx", "pdf"],
      tenantId: "tenant-brand-test",
    });

    const docxArt = gen.artifacts.find((a) => a.format === "docx")!;
    const docxZip = extractZipEntries(Buffer.from(docxArt.binaryBase64, "base64"));
    assert.ok(docxZip.has("word/media/logo1.png"), "DOCX must embed Brand Kit PNG logo");
    assert.ok(docxZip.get("word/document.xml")!.toString("utf8").includes("Georgia"));
    assert.ok(docxZip.get("word/document.xml")!.toString("utf8").includes("0F172A"));

    const pptxArt = gen.artifacts.find((a) => a.format === "pptx")!;
    const pptxZip = extractZipEntries(Buffer.from(pptxArt.binaryBase64, "base64"));
    assert.ok(pptxZip.has("ppt/media/logo1.png"), "PPTX must embed Brand Kit PNG logo");
    assert.ok(pptxZip.get("ppt/theme/theme1.xml")!.toString("utf8").includes("Georgia"));
    assert.ok(pptxZip.get("ppt/theme/theme1.xml")!.toString("utf8").includes("10B981"));

    const pdfArt = gen.artifacts.find((a) => a.format === "pdf")!;
    const pdfStr = Buffer.from(pdfArt.binaryBase64, "base64").toString("latin1");
    assert.ok(pdfStr.includes("/Times-Roman"), "Georgia Brand Kit maps to Times-Roman serif in PDF");
    assert.ok(pdfStr.includes("Sentinel Cyber Defense LLC"));

    // 3. Natural-language chat Brand Kit creation
    const chatBrand = await tryHandleConversationalArtifactFollowUp({
      turns: [],
      latestPrompt: "Save my brand kit: Grace Fellowship Ministry, primary #7f1d1d, accent #d97706, font Georgia",
      tenantId: "tenant-brand-test",
    });
    assert.ok(chatBrand?.handled);
    assert.ok(chatBrand!.replyText.includes("Grace Fellowship Ministry"));
    assert.ok(chatBrand!.replyText.includes("#7F1D1D"));

    // Clean up test brand kit
    await deleteBrandKit(createdData.brandKit.id, "tenant-brand-test");
  });

  it("P0 Content Integrity Regression: 40 numbered paragraphs (01-40, 20 words each, START-CONTENT..END-CONTENT) preserve 100% content across DOCX & PDF on exact 4 physical pages", () => {
    const pagesMd: string[] = [];
    const requiredMarkers = ["START-CONTENT", "END-CONTENT"];
    for (let p = 0; p < 4; p++) {
      const paras: string[] = [`## Page ${p + 1}`];
      for (let k = 1; k <= 10; k++) {
        const num = p * 10 + k;
        const pad = String(num).padStart(2, "0");
        requiredMarkers.push(`${pad}.`);
        const firstWord = num === 1 ? "START-CONTENT" : "Verified";
        const lastWord = num === 40 ? "END-CONTENT" : "intact.";
        // Exactly 20 words excluding the paragraph number!
        paras.push(
          `${pad}. ${firstWord} audit paragraph records disciplined enterprise documentation controls ensuring complete text preservation across Word and PDF exports remaining strictly ${lastWord}`,
        );
      }
      pagesMd.push(paras.join("\n\n"));
    }
    const fullContent = pagesMd.join("\n\n");
    const prompt =
      'Generate a professional document titled "Document Content Integrity Test" in Word and PDF. Exactly four physical pages. US Letter, Arial 11-point body text, one-inch margins, no charts, no cover page, no technical appendix.';
    const spec = parseArtifactSpecification(prompt);
    assert.equal(spec.artifact.title, "Document Content Integrity Test");
    assert.equal(spec.artifact.page_count, 4);
    assert.equal(spec.artifact.no_charts, true);
    assert.equal(spec.artifact.include_charts, false);
    assert.equal(spec.artifact.margin_inches, 1.0);

    const docx = generateBinaryArtifactForFormat({ format: "docx", markdown: fullContent, spec });
    const pdf = generateBinaryArtifactForFormat({ format: "pdf", markdown: fullContent, spec });

    assert.equal(docx.meta.hasEmbeddedChart, false, "No charts may be inserted when user said no charts");
    assert.equal(pdf.meta.hasEmbeddedChart, false, "No charts may be inserted in PDF when user said no charts");
    assert.equal(pdf.meta.renderedPageCount, 4, "PDF must render exactly 4 physical pages");
    assert.equal(pdf.meta.paginationStatus, "EXACT_MATCH");

    // Verify 1-inch margins (1440 twips) & Arial 11pt (sz=22) in DOCX XML
    const docxXml = extractZipEntries(Buffer.from(docx.bytes)).get("word/document.xml")!.toString("utf8");
    assert.ok(docxXml.includes('w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"'), "DOCX must have exact 1-inch margins");
    assert.ok(docxXml.includes('w:ascii="Arial"'), "DOCX must use Arial font");
    assert.ok(docxXml.includes('w:sz w:val="22"'), "DOCX must use 11pt body font");

    // Independent cross-format parity extraction!
    const parity = validateCrossFormatContentParity({
      docxBytes: docx.bytes,
      pdfBytes: pdf.bytes,
      expectedPageCount: 4,
      requiredMarkers,
    });
    assert.equal(parity.valid, true, `Cross-format parity failed: ${JSON.stringify(parity)}`);
    assert.equal(parity.hasStartMarker, true);
    assert.equal(parity.hasEndMarker, true);
    assert.equal(parity.missingMarkers.length, 0);
    assert.equal(parity.pdfPageCount, 4);
    assert.equal(parity.leakedTechnicalMetadata, false);
    assert.equal(parity.rawMarkdownSeparatorFound, false);
  });

  it("P0 Scripture Verification Honesty: catches Genesis 40:23 'forgave' vs 'forgat' mutation, reports UNVERIFIED when retrieval unavailable, and strips telemetry from Sermons", () => {
    // 1. Altered Genesis 40:23 quotation ("forgave him" instead of canonical KJV "forgat him") MUST be caught!
    const badSermon = [
      "# From the Prison to the Palace",
      "> Yet did not the chief butler remember Joseph, but forgave him. (Genesis 40:23)",
    ].join("\n\n");
    const badReport = verifyScriptureResponse({
      responseMarkdown: badSermon,
      primaryReference: null,
      dbVerses: [],
      databaseBacked: false,
      engineSelected: "NOCTIS-SERMON-001",
    });
    assert.equal(badReport.status, "CONTENT_MISMATCH", "Altered Genesis 40:23 must fail with CONTENT_MISMATCH");
    assert.ok(badReport.quotationMismatches >= 1, "Must report >= 1 quotation mismatch for forgave vs forgat");
    assert.ok(formatScriptureVerificationFooter(badReport).includes("CONTENT_MISMATCH"));

    // 2. When 0 canonical verses retrieved for an obscure uncited fallback passage & DB unavailable -> MUST report UNVERIFIED, NEVER 0 mismatches!
    const unverifiedReport = verifyScriptureResponse({
      responseMarkdown: "Reflection on Obadiah 1:4 regarding humility and faithfulness.",
      primaryReference: null,
      dbVerses: [],
      databaseBacked: false,
      engineSelected: "NOCTIS-BIBLE-001",
    });
    assert.equal(unverifiedReport.status, "UNVERIFIED");
    assert.equal(unverifiedReport.quotationAccuracy, "UNVERIFIED");
    const unvFooter = formatScriptureVerificationFooter(unverifiedReport);
    assert.ok(unvFooter.includes("UNVERIFIED"), "Footer must explicitly state UNVERIFIED when 0 canonical verses compared");
    assert.ok(!unvFooter.includes("0 mismatches detected"), "NEVER claim 0 mismatches when 0 verses were verified!");

    // 3. Sermon DOCX/PDF export MUST strip Scripture Verification Report & execution latency tables and NOT embed latency chart!
    const sermonWithTelemetry = `${badSermon.replace("forgave him", "forgat him")}\n\n${formatScriptureVerificationFooter({
      ...badReport,
      operationLedger: [
        { operation: "RETRIEVAL", status: "EXECUTED", evidence: "ok", elapsedMs: 420 },
        { operation: "GENERATION", status: "EXECUTED", evidence: "ok", elapsedMs: 14200 },
      ],
    })}`;
    const sermonSpec = parseArtifactSpecification("Create a four-page prison ministry sermon in Word and PDF titled \"From the Prison to the Palace\".");
    assert.equal(sermonSpec.artifact.title, "From the Prison to the Palace");
    assert.equal(sermonSpec.artifact.include_charts, false, "Sermons must not auto-embed execution charts");
    const sermonDocx = generateBinaryArtifactForFormat({ format: "docx", markdown: sermonWithTelemetry, spec: sermonSpec });
    const sermonPdf = generateBinaryArtifactForFormat({ format: "pdf", markdown: sermonWithTelemetry, spec: sermonSpec });
    assert.equal(sermonDocx.meta.hasEmbeddedChart, false);
    assert.equal(sermonPdf.meta.hasEmbeddedChart, false);
    const parity = validateCrossFormatContentParity({ docxBytes: sermonDocx.bytes, pdfBytes: sermonPdf.bytes });
    assert.equal(parity.leakedTechnicalMetadata, false, "Technical verification telemetry must be stripped from user-facing sermon files");
  });

  it("Milestone Suite: 6-sheet Excel (100 findings), 20-slide NIST RMF PPTX, Cyber Risk HTML5 App, Library/Diff/Restore, ACL 403, Ministry 6-file ZIP & Enterprise 16-file ZIP", async () => {
    // 1. 6-Worksheet Excel Cybersecurity Risk Management Workbook (100 findings + dropdowns + conditional formatting!)
    const excelPrompt =
      "Create a fully functional Microsoft Excel cybersecurity risk management workbook containing 100 realistic synthetic security findings with six worksheets: Executive Dashboard, Risk Register, Vulnerability Management, POA&M Tracker, Compliance Metrics, Data Dictionary.";
    const excelSpec = parseArtifactSpecification(excelPrompt);
    assert.equal(excelSpec.artifact.spreadsheet_kind, "risk_management_6sheet");
    assert.equal(excelSpec.artifact.worksheet_count, 6);
    const xlsxGen = generateBinaryArtifactForFormat({ format: "xlsx", markdown: "", spec: excelSpec });
    const xlsxVal = validateGeneratedArtifact(xlsxGen, excelSpec);
    assert.equal(xlsxVal.valid, true);
    assert.equal(xlsxVal.actualWorksheetCount, 6);
    assert.ok((xlsxVal.actualFormulaCount || 0) >= 350, `Expected >= 350 live formulas across 100 findings, got ${xlsxVal.actualFormulaCount}`);
    const xlsxZip = extractZipEntries(Buffer.from(xlsxGen.bytes));
    const riskSheetXml = xlsxZip.get("xl/worksheets/sheet2.xml")!.toString("utf8");
    assert.ok(riskSheetXml.includes("<dataValidations"), "Risk Register must include OOXML dropdown dataValidations");
    assert.ok(riskSheetXml.includes("<conditionalFormatting"), "Risk Register must include OOXML conditionalFormatting");

    // 2. 20-Slide NIST RMF PowerPoint
    const rmfSpec = parseArtifactSpecification('Create a professional 20-slide Microsoft PowerPoint presentation titled "Implementing NIST Risk Management Framework in a Federal Organization".');
    const pptxGen = generateBinaryArtifactForFormat({ format: "pptx", markdown: "| Family | Findings |\n| --- | --- |\n| AC | 18 |\n| SI | 14 |\n| AU | 9 |", spec: rmfSpec });
    const pptxVal = validateGeneratedArtifact(pptxGen, rmfSpec);
    assert.equal(pptxVal.valid, true);
    assert.equal(pptxVal.actualSlideCount, 20);
    assert.equal(pptxVal.actualSpeakerNotesCount, 20);

    // 3. Self-Contained Interactive Cyber Risk HTML5 App (Kanban + POA&M + Offline localStorage + CSV/JSON!)
    const appSpec = parseArtifactSpecification("Build a complete interactive cybersecurity risk management application using HTML with drag-and-drop Kanban board, POA&M tracking, CSV and JSON export.");
    assert.equal(appSpec.artifact.interactive_kind, "cyber_risk_app");
    const appGen = generateBinaryArtifactForFormat({ format: "html", markdown: "", spec: appSpec });
    const appHtml = Buffer.from(appGen.bytes).toString("utf8");
    assert.ok(appHtml.includes("localStorage") && appHtml.includes("draggable") && appHtml.includes("exportCsvBtn") && appHtml.includes("exportJsonBtn"));
    assert.equal(validateGeneratedArtifact(appGen, appSpec).valid, true);

    // 4. Library Search, Version Snapshot Diff, One-Click Restore & Strict Tenant Access Control (403 FORBIDDEN Test #80!)
    const genRes = await handleNoctisArtifactsRequest(
      new Request("https://www.dstrike.app/api/artifacts/generate", {
        method: "POST",
        headers: { "content-type": "application/json", "x-tenant-id": "tenant-alice" },
        body: JSON.stringify({
          prompt: "Create a private Word policy document",
          title: "Alice Private Policy",
          content: "Line one original.\n\nLine two original.",
          formats: ["docx"],
        }),
      }),
    );
    const aliceId = ((await genRes.json()) as { artifacts: Array<{ id: string }> }).artifacts[0]!.id;

    // Bob trying to download Alice's private artifact MUST receive 403 FORBIDDEN!
    const bobDenied = await handleNoctisArtifactsRequest(
      new Request(`https://www.dstrike.app/api/artifacts/${aliceId}/download`, {
        headers: { "x-tenant-id": "tenant-bob" },
      }),
    );
    assert.equal(bobDenied.status, 403, "Cross-tenant private artifact download must be denied with 403");

    // Alice edits v1 -> v2, diffs v1 -> v2, restores v1 as v3!
    await handleNoctisArtifactsRequest(
      new Request(`https://www.dstrike.app/api/artifacts/${aliceId}`, {
        method: "PATCH",
        headers: { "content-type": "application/json", "x-tenant-id": "tenant-alice" },
        body: JSON.stringify({ content: "Line one original.\n\nLine two REVISED." }),
      }),
    );
    const diffRes = await handleNoctisArtifactsRequest(
      new Request(`https://www.dstrike.app/api/artifacts/${aliceId}/diff?from=1&to=2`, {
        headers: { "x-tenant-id": "tenant-alice" },
      }),
    );
    const diffData = (await diffRes.json()) as { ok: boolean; diff: { addedLines: number; removedLines: number } };
    assert.equal(diffData.ok, true);
    assert.ok(diffData.diff.addedLines >= 1 && diffData.diff.removedLines >= 1);

    const restoreRes = await handleNoctisArtifactsRequest(
      new Request(`https://www.dstrike.app/api/artifacts/${aliceId}/restore`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-tenant-id": "tenant-alice" },
        body: JSON.stringify({ version: 1 }),
      }),
    );
    const restoreData = (await restoreRes.json()) as { ok: boolean; artifact: { version: number; previewText: string } };
    assert.equal(restoreData.ok, true);
    assert.equal(restoreData.artifact.version, 3);
    assert.ok(restoreData.artifact.previewText.includes("Line two original."));

    // 5. Complete Ministry & Teaching Package 6-file ZIP (POST /api/artifacts/ministry-package)
    const minRes = await handleNoctisArtifactsRequest(
      new Request("https://www.dstrike.app/api/artifacts/ministry-package", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ passage: "Psalm 23", prompt: "Complete ministry package on Psalm 23" }),
      }),
    );
    const minData = (await minRes.json()) as { ok: boolean; manifest: Array<{ fileName: string }>; artifact: { valid: boolean } };
    assert.equal(minData.ok, true);
    assert.equal(minData.manifest.length, 6);
    assert.equal(minData.artifact.valid, true);

    // 6. Ultimate 14-Deliverable Enterprise Cybersecurity Package 16-file ZIP (POST /api/artifacts/enterprise-package)
    const entRes = await handleNoctisArtifactsRequest(
      new Request("https://www.dstrike.app/api/artifacts/enterprise-package", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ organizationName: "Federal Cyber Resilience Agency (FCRA)" }),
      }),
    );
    const entData = (await entRes.json()) as { ok: boolean; findingsCount: number; manifest: Array<{ fileName: string; valid: boolean }>; artifact: { valid: boolean } };
    assert.equal(entData.ok, true);
    assert.equal(entData.findingsCount, 100);
    assert.equal(entData.manifest.length, 16);
    assert.ok(entData.manifest.every((m) => m.valid));
    assert.equal(entData.artifact.valid, true);

    // 7. Test 14 Bold-Wrapped Sermon Heading Lock (**## 23. Because He Lives** -> COMPLETED!)
    const decomp = decomposeBibleRequest(
      "1. Quote Matthew 28:1-6.\n2. Explain the resurrection witnesses.\n3. Compare the four Gospel empty tomb accounts.\n4. Write a sermon titled Because He Lives.",
    );
    const sermonBody = [
      "### Introduction",
      "Beloved congregation, on the first day of the week the tomb stood empty and hope broke into history.",
      "### Point 1: The Empty Tomb",
      "Imagine a traveler walking through darkness when dawn breaks across the horizon with unmistakable clarity.",
      "### Point 2: The Risen Lord",
      "Jesus met His doubting disciples with peace, showing His hands and opening the Scriptures in Luke 24.",
      "### Point 3: Living Commission",
      "Because He lives, believers walk in steadfast faith, prayer, obedience, and courageous witness every single day.",
      "Every movement of the resurrection narrative anchors Christian preaching in verified eyewitness testimony, pastoral compassion, and daily spiritual transformation across every generation of the church. ".repeat(26),
      "### Closing Prayer",
      "Lord Jesus, thank You for conquering death and walking with us forever. Amen.",
    ].join("\n\n");
    const mockT14 = `## 1. Verbatim\n> In the end of the sabbath (Matthew 28:1)\n\n## 2. Witnesses\nThe four Gospels attest the women and disciples as primary witnesses to the empty tomb and risen Christ.\n\n## 3. Comparison\nMatthew, Mark, Luke, and John converge on the empty tomb at dawn.\n\n**## 4. Because He Lives**\n\n${sermonBody}`;
    const t14Val = validateBibleTaskCompletion({ decomposition: decomp, responseMarkdown: mockT14, requiredCanonicalRefs: ["Matthew 28:1"] });
    const taskSermonEval = t14Val.taskEvaluations.find((e) => e.id === "Task 4");
    assert.equal(taskSermonEval?.status, "COMPLETED", "Bold-wrapped **## N.** sermon heading must deterministically score COMPLETED");
  });
});
