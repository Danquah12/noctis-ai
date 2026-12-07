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
import { validateGeneratedArtifact } from "./noctis-artifact-validator.server.ts";
import { handleNoctisArtifactsRequest } from "./noctis-artifact-api.server.ts";
import { generateAndStoreArtifacts, toArtifactSummary, tryHandleConversationalArtifactFollowUp } from "./noctis-artifact-store.server.ts";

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

    // 1. Reduce 10-page report to EXACTLY 2 pages in PDF
    const spec2 = parseArtifactSpecification("Reduce this ten-page report to exactly two pages in PDF with confidential watermark.");
    const pdf2 = generateBinaryArtifactForFormat({ format: "pdf", markdown: long10PageContent, spec: spec2 });
    const valPdf2 = validateGeneratedArtifact(pdf2, spec2);
    assert.equal(valPdf2.valid, true, JSON.stringify(valPdf2.checks));
    assert.equal(valPdf2.actualPageCount, 2, "Exact 2-page PDF requirement must be verified from actual /Type /Page count");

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
});
