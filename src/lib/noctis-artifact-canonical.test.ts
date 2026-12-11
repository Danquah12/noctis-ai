import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { parseArtifactSpecification } from "./noctis-artifact-spec.ts";
import { generateBinaryArtifactForFormat } from "./noctis-artifact-generators.server.ts";
import {
  generateCanonicalDocxPdfPair,
  generateFillableAcroFormPdf,
  generateLandscapeWideTablePdf,
} from "./noctis-artifact-canonical.server.ts";
import {
  auditXlsxWorkbookIntegrity,
  validateFillablePdfAcroForm,
} from "./noctis-artifact-validator.server.ts";
import { handleNoctisArtifactsRequest } from "./noctis-artifact-api.server.ts";

describe("NOCTIS-ARTIFACT-002 — Canonical Cross-Format Parity, AcroForm, Landscape Wide Tables & Deep XLSX Audit", () => {
  it("Synchronizes exact 2-page & 4-page DOCX + PDF outputs without raw markdown rules, telemetry leaks, or truncation", () => {
    const cyberReport = [
      "# Federal Cybersecurity Executive Assessment Report",
      "START-CONTENT",
      "## Executive Summary",
      "Overall federal security posture requires remediation across identity federation, encryption key rotation, endpoint telemetry, least-privilege IAM, and continuous POA&M governance.",
      "## Five Major Security Findings",
      "1. **Finding 1 — MFA Gap:** Privileged contractors lack phishing-resistant FIDO2 authentication.",
      "2. **Finding 2 — Unencrypted Snapshots:** Legacy RDS snapshots lack KMS customer-managed key encryption.",
      "3. **Finding 3 — Excessive IAM Wildcards:** Production CI/CD roles allow kms:* and s3:* across accounts.",
      "4. **Finding 4 — Stale Vulnerability Remediation:** High CVEs exceed 30-day POA&M SLA.",
      "5. **Finding 5 — SIEM Log Gaps:** DNS egress telemetry missing on secondary VPC subnets.",
      "## Risk Assessment Matrix",
      "| Control | Severity | Status | Owner |",
      "| --- | --- | --- | --- |",
      "| IA-2(6) Phishing-Resistant MFA | Critical | Open | CISO |",
      "| SC-28 Encryption at Rest | High | In Progress | Cloud Ops |",
      "## Recommendations and Conclusion",
      "Complete hardware MFA rollout within 30 days, scope IAM roles by least privilege, and automate continuous POA&M closure checks. END-CONTENT",
    ].join("\n\n");

    const spec2 = parseArtifactSpecification("Prepare an exactly two-page professional cybersecurity executive assessment report in Word and PDF.");
    const pair = generateCanonicalDocxPdfPair({
      markdown: cyberReport,
      spec: spec2,
      requiredMarkers: ["START-CONTENT", "END-CONTENT", "Finding 1", "Finding 5"],
    });

    assert.equal(pair.canonicalPageCount, 2);
    assert.equal(pair.synchronizationStatus, "SYNCHRONIZED_EXACT");
    assert.equal(pair.docxValidation.actualPageCount, 2);
    assert.equal(pair.pdfValidation.actualPageCount, 2);
    assert.equal(pair.parityReport.valid, true, JSON.stringify(pair.parityReport));
    assert.equal(pair.parityReport.leakedTechnicalMetadata, false);
    assert.equal(pair.parityReport.rawMarkdownSeparatorFound, false);
    assert.ok(pair.parityReport.wordOverlapRatio >= 0.92);
  });

  it("Generates genuine interactive Fillable PDF AcroForm (/AcroForm + /FT /Tx + /FT /Btn checkboxes)", async () => {
    const apiRes = await handleNoctisArtifactsRequest(
      new Request("http://localhost/api/artifacts/generate-fillable-pdf", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: "Enterprise Employment Application Form",
          organization: "Noctis Federal Advisory",
          fields: [
            { name: "full_name", label: "Applicant Full Legal Name", kind: "text" },
            { name: "email", label: "Primary Email Address", kind: "text" },
            { name: "phone", label: "Phone Number", kind: "text" },
            { name: "position", label: "Position Applied For", kind: "text" },
            { name: "work_auth", label: "Authorized to work in the United States", kind: "checkbox" },
            { name: "certify_truth", label: "I certify all statements are true and accurate", kind: "checkbox" },
          ],
        }),
      }),
    );
    assert.equal(apiRes.status, 200);
    const json = (await apiRes.json()) as {
      ok: boolean;
      acroValidation: { valid: boolean; acroFormPresent: boolean; textFieldCount: number; checkboxCount: number };
      base64Content: string;
    };
    assert.equal(json.ok, true);
    assert.equal(json.acroValidation.valid, true);
    assert.equal(json.acroValidation.acroFormPresent, true);
    assert.equal(json.acroValidation.textFieldCount, 4);
    assert.equal(json.acroValidation.checkboxCount, 2);

    const directCheck = validateFillablePdfAcroForm(new Uint8Array(Buffer.from(json.base64Content, "base64")));
    assert.equal(directCheck.fieldNames.includes("full_name"), true);
    assert.equal(directCheck.fieldNames.includes("certify_truth"), true);
  });

  it("Generates wide 12-column Landscape PDF vulnerability table without clipping or overlap", async () => {
    const headers = [
      "Finding ID", "CVE ID", "Severity", "CVSS", "Asset", "Component",
      "Control", "Status", "Owner", "Detected", "Due Date", "Remediation"
    ];
    const rows = Array.from({ length: 18 }, (_, i) => [
      `VULN-${String(i + 1).padStart(3, "0")}`,
      `CVE-2025-${1000 + i}`,
      i < 4 ? "Critical" : "High",
      i < 4 ? "9.8" : "7.5",
      `web-prod-${i + 1}`,
      "OpenSSL/TLS",
      "SC-8/SI-2",
      "Open",
      "SecOps",
      "2026-01-10",
      "2026-02-10",
      "Patch & Reboot",
    ]);

    const apiRes = await handleNoctisArtifactsRequest(
      new Request("http://localhost/api/artifacts/generate-landscape-table", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: "12-Column Enterprise Vulnerability Matrix", headers, rows }),
      }),
    );
    assert.equal(apiRes.status, 200);
    const json = (await apiRes.json()) as { ok: boolean; meta: { columnCount: number; rowCount: number; orientation: string } };
    assert.equal(json.ok, true);
    assert.equal(json.meta.columnCount, 12);
    assert.equal(json.meta.rowCount, 18);
    assert.equal(json.meta.orientation, "landscape");

    const directPdf = generateLandscapeWideTablePdf({ title: "Matrix", headers, rows });
    assert.ok(Buffer.from(directPdf.bytes).toString("latin1").includes("MediaBox [0 0 792 612]"));
  });

  it("Executes deep XLSX workbook formula & cross-sheet integrity audit alongside API /verify-parity", async () => {
    const specXlsx = parseArtifactSpecification(
      "Create a fully functional Microsoft Excel cybersecurity risk management workbook containing 100 realistic synthetic security findings with six worksheets: Executive Dashboard, Risk Register, Vulnerability Management, POA&M Tracker, Compliance Metrics, Data Dictionary.",
    );
    const xlsx = generateBinaryArtifactForFormat({
      format: "xlsx",
      markdown: "100 findings cybersecurity risk register workbook",
      spec: specXlsx,
    });
    const deepAudit = auditXlsxWorkbookIntegrity(xlsx.bytes);
    assert.equal(deepAudit.valid, true, JSON.stringify(deepAudit));
    assert.equal(deepAudit.worksheetCount, 6);
    assert.ok(deepAudit.totalFormulaCount >= 200);
    assert.equal(deepAudit.formulaErrorsFound.length, 0);
    assert.equal(deepAudit.brokenSheetRefs.length, 0);
    assert.ok(deepAudit.frozenHeaderSheetCount >= 1);

    const specPair = parseArtifactSpecification("Create an exactly two-page executive memo in Word and PDF.");
    const pair = generateCanonicalDocxPdfPair({
      markdown: "## Summary\n\nAll security controls audited cleanly. START-CONTENT END-CONTENT",
      spec: specPair,
      requiredMarkers: ["START-CONTENT", "END-CONTENT"],
    });
    const fillable = generateFillableAcroFormPdf({
      title: "Checklist",
      fields: [{ name: "mfa_enabled", label: "MFA Enabled", kind: "checkbox" }],
    });

    const verifyApi = await handleNoctisArtifactsRequest(
      new Request("http://localhost/api/artifacts/verify-parity", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          docxBase64: Buffer.from(pair.docx.bytes).toString("base64"),
          pdfBase64: Buffer.from(pair.pdf.bytes).toString("base64"),
          xlsxBase64: Buffer.from(xlsx.bytes).toString("base64"),
          fillablePdfBase64: Buffer.from(fillable.bytes).toString("base64"),
          expectedPageCount: 2,
          requiredMarkers: ["START-CONTENT", "END-CONTENT"],
        }),
      }),
    );
    assert.equal(verifyApi.status, 200);
    const vJson = (await verifyApi.json()) as {
      crossFormatParity: { valid: boolean };
      xlsxAudit: { valid: boolean };
      acroFormAudit: { valid: boolean };
    };
    assert.equal(vJson.crossFormatParity.valid, true);
    assert.equal(vJson.xlsxAudit.valid, true);
    assert.equal(vJson.acroFormAudit.valid, true);
  });

  it("Streams inline application/pdf on GET /api/artifacts/:id/preview?raw=1 and preserves multi-version SHA diff metadata", async () => {
    const genRes = await handleNoctisArtifactsRequest(
      new Request("http://localhost/api/artifacts/generate", {
        method: "POST",
        headers: { "content-type": "application/json", "x-tenant-id": "studio-tester" },
        body: JSON.stringify({
          prompt: "Create a two-page executive brief in PDF.",
          title: "PDF Studio Preview Test",
          content: "## Executive Brief\n\nInitial studio paragraph one.",
          formats: ["pdf"],
        }),
      }),
    );
    assert.equal(genRes.status, 200);
    const genJson = (await genRes.json()) as { ok: boolean; artifacts: Array<{ id: string }> };
    const pdfId = genJson.artifacts[0]!.id;

    const deniedPreviewRes = await handleNoctisArtifactsRequest(
      new Request(`http://localhost/api/artifacts/${pdfId}/preview?raw=1`),
    );
    assert.equal(deniedPreviewRes.status, 403);

    const rawPreviewRes = await handleNoctisArtifactsRequest(
      new Request(`http://localhost/api/artifacts/${pdfId}/preview?raw=1`, {
        headers: { "x-tenant-id": "studio-tester" },
      }),
    );
    assert.equal(rawPreviewRes.status, 200);
    assert.equal(rawPreviewRes.headers.get("content-type"), "application/pdf");
    assert.match(rawPreviewRes.headers.get("content-disposition") || "", /^inline;/i);
    const rawBuf = Buffer.from(await rawPreviewRes.arrayBuffer());
    assert.ok(rawBuf.subarray(0, 5).toString("latin1").startsWith("%PDF-"));

    const patchRes = await handleNoctisArtifactsRequest(
      new Request(`http://localhost/api/artifacts/${pdfId}`, {
        method: "PATCH",
        headers: { "content-type": "application/json", "x-tenant-id": "studio-tester" },
        body: JSON.stringify({
          content: "## Executive Brief\n\nInitial studio paragraph one.\n\nUpdated paragraph two with verified telemetry.",
          changeNote: "Studio revision v2",
        }),
      }),
    );
    assert.equal(patchRes.status, 200);

    const diffRes = await handleNoctisArtifactsRequest(
      new Request(`http://localhost/api/artifacts/${pdfId}/diff?from=1&to=2`, {
        headers: { "x-tenant-id": "studio-tester" },
      }),
    );
    assert.equal(diffRes.status, 200);
    const diffJson = (await diffRes.json()) as {
      ok: boolean;
      diff: { fromVersion: number; toVersion: number; fromSha256: string; toSha256: string; addedLines: number };
    };
    assert.equal(diffJson.ok, true);
    assert.equal(diffJson.diff.fromVersion, 1);
    assert.equal(diffJson.diff.toVersion, 2);
    assert.ok(diffJson.diff.fromSha256 && diffJson.diff.toSha256);
    assert.notEqual(diffJson.diff.fromSha256, diffJson.diff.toSha256);
    assert.ok(diffJson.diff.addedLines >= 1);
  });
});
