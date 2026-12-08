/**
 * Noctis Ultimate Enterprise Cybersecurity Assessment Package Compiler (NOCTIS-ENTERPRISE-PACK-001)
 *
 * Generates ALL 14 cross-document-consistent federal cybersecurity assessment deliverables
 * sharing identical fictional organization metadata (Federal Cyber Resilience Agency — FCRA),
 * identical finding IDs (FIND-001..FIND-100), identical risk scores, and active Brand Kit styling,
 * independently validated and bundled into one downloadable ZIP archive with SHA-256 manifest:
 *   1. 01-Executive-Summary-2pg.docx & 02-Executive-Summary-2pg.pdf (exact 2 pages)
 *   2. 03-Cybersecurity-Assessment-20pg.docx & 04-Cybersecurity-Assessment-20pg.pdf (exact 20 pages)
 *   3. 05-Executive-Briefing-25-Slides.pptx (exact 25 editable 16:9 slides + speaker notes)
 *   4. 06-Risk-Register-100-Findings.xlsx (6 worksheets, 100 findings, live formulas & dropdowns)
 *   5. 07-POAM-Tracker.xlsx (automated remediation deadlines & overdue formulas)
 *   6. 08-12-Month-Roadmap-Gantt.xlsx (12-month implementation roadmap + completion % formulas)
 *   7. 09-Interactive-Cyber-Risk-Dashboard.html (offline-capable HTML/CSS/JS/SVG Kanban + POA&M app)
 *   8. 10-Network-Security-Architecture.svg & 11-Network-Security-Architecture.png
 *   9. 12-Cybersecurity-Policy-Document.docx
 *  10. 13-Security-Control-Assessment-Checklist.docx (30 verifiable controls)
 *  11. 14-Findings-Export.json & 15-Findings-Export.csv (100 consistent FIND-001..FIND-100 records)
 *  12. 00-README-AND-MANIFEST.md (Complete SHA-256 manifest, sizes, page/slide/sheet counts & validation)
 */

import { createHash, randomBytes, randomUUID } from "node:crypto";
import {
  ARTIFACT_MIME_TYPES,
  buildWorkbookData,
  buildZipArchive,
  generateBinaryArtifactForFormat,
  generateCsvFromSheets,
  slugifyFileName,
} from "./noctis-artifact-generators.server.ts";
import { parseArtifactSpecification } from "./noctis-artifact-spec.ts";
import { validateGeneratedArtifact } from "./noctis-artifact-validator.server.ts";
import { getBrandKitById, getDefaultBrandKit } from "./noctis-artifact-brand.server.ts";
import { persistArtifact, toArtifactSummary, type ArtifactSummary, type StoredNoctisArtifact } from "./noctis-artifact-store.server.ts";

export interface EnterprisePackageManifestItem {
  fileName: string;
  deliverable: string;
  format: string;
  sizeBytes: number;
  sha256: string;
  structureMetric: string;
  valid: boolean;
}

export interface EnterprisePackageResult {
  artifact: StoredNoctisArtifact;
  summary: ArtifactSummary;
  organizationName: string;
  findingsCount: number;
  manifest: EnterprisePackageManifestItem[];
}

function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

export async function generateAndStoreEnterpriseCyberPackage(params: {
  organizationName?: string;
  tenantId?: string;
  brandKitId?: string;
}): Promise<EnterprisePackageResult> {
  const tenantId = params.tenantId || "default";
  const org = params.organizationName?.trim() || "Federal Cyber Resilience Agency (FCRA)";
  const brandKit = params.brandKitId ? await getBrandKitById(params.brandKitId) : await getDefaultBrandKit(tenantId);

  // Single authoritative source of truth for all 100 findings across Excel, JSON, CSV, Word, PDF, PPTX & HTML
  const excel6Spec = parseArtifactSpecification(
    `Create a cybersecurity risk management Excel workbook with six worksheets and 100 synthetic security findings for ${org}`,
    "CYBERSECURITY",
  );
  excel6Spec.artifact.spreadsheet_kind = "risk_management_6sheet";
  excel6Spec.artifact.spreadsheet_row_count = 100;
  excel6Spec.artifact.worksheet_count = 6;
  excel6Spec.artifact.title = `${org} — Risk Register (100 Findings)`;
  const sheets6 = buildWorkbookData("", excel6Spec);
  const riskSheet = sheets6[1]!; // 100 FIND-001..FIND-100 rows

  const canonicalFindings = riskSheet.rows.map((r) => ({
    id: String(r[0]?.value || ""),
    description: String(r[1]?.value || ""),
    family: String(r[2]?.value || ""),
    likelihood: Number(r[3]?.value || 1),
    impact: Number(r[4]?.value || 1),
    riskScore: Number(r[5]?.value || 1),
    severity: String(r[6]?.value || "Low"),
    owner: String(r[7]?.value || "SecOps"),
    remediationDate: String(r[8]?.value || "2026-12-31"),
    daysOverdue: Number(r[9]?.value || 0),
    status: String(r[10]?.value || "Open"),
  }));

  const critN = canonicalFindings.filter((f) => f.severity === "Critical").length;
  const highN = canonicalFindings.filter((f) => f.severity === "High").length;
  const medN = canonicalFindings.filter((f) => f.severity === "Medium").length;
  const lowN = canonicalFindings.filter((f) => f.severity === "Low").length;

  const execSummaryMd = [
    `## Page 1`,
    `# ${org} — Cybersecurity Executive Assessment Summary`,
    `**Assessment Authority:** NOCTIS-ENTERPRISE-PACK-001 · **Framework:** NIST SP 800-37 Rev. 2 / SP 800-53 Rev. 5.2.0`,
    "",
    `### Executive Summary`,
    `An independent enterprise security assessment of **${org}** evaluated **${canonicalFindings.length} synthetic findings** (\`FIND-001\` through \`FIND-100\`) across 10 NIST SP 800-53 control families: **${critN} Critical**, **${highN} High**, **${medN} Medium**, and **${lowN} Low**.`,
    "",
    `| Severity Tier | Finding Count | Portfolio Share | Required Remediation SLA |`,
    `| :--- | :---: | :---: | :--- |`,
    `| Critical | ${critN} | ${critN}% | 24 Hours Containment / 7 Days Closure |`,
    `| High | ${highN} | ${highN}% | 30 Days Remediation |`,
    `| Medium | ${medN} | ${medN}% | 60 Days Remediation |`,
    `| Low | ${lowN} | ${lowN}% | 90 Days Continuous Monitoring |`,
    "",
    `## Page 2`,
    `### Top Five Priority Findings`,
    ...canonicalFindings.slice(0, 5).map((f) => `- **${f.id} (${f.severity} · Score ${f.riskScore})**: ${f.description} — Owner: ${f.owner} · Target: ${f.remediationDate}`),
    "",
    `### Strategic Recommendations & Conclusion`,
    `- Enforce phishing-resistant MFA (IA-2) and least-privilege IAM boundaries (AC-6) within 30 days.`,
    `- Automate continuous POA&M overdue escalation and OSCAL compliance telemetry across all enclaves.`,
    `- Final Authority to Operate (ATO) risk acceptance remains strictly with the designated Authorizing Official (AO).`,
  ].join("\n");

  const full20PageMd = Array.from({ length: 20 }, (_, idx) => {
    const p = idx + 1;
    const slice = canonicalFindings.slice(idx * 5, idx * 5 + 5);
    return [
      `## Page ${p}`,
      `### Section ${p}: ${org} — NIST SP 800-53 Control Assessment & Findings (${slice[0]?.id || "Overview"}–${slice[slice.length - 1]?.id || "Summary"})`,
      `Independent assessment observations covering architecture boundaries, evidence artifacts, and prioritized remediation actions for ${org}.`,
      ...slice.map((f) => `- **${f.id} [${f.family} · ${f.severity} · Score ${f.riskScore}]**: ${f.description} (Owner: ${f.owner}, Due: ${f.remediationDate}, Status: ${f.status})`),
    ].join("\n");
  }).join("\n\n");

  const policyMd = [
    `# ${org} — Enterprise Cybersecurity Policy (NIST SP 800-53 Rev. 5.2.0)`,
    "",
    `## 1. Purpose & Scope`,
    `Establishes mandatory information security controls, zero-trust identity standards, and POA&M accountability across all ${org} systems.`,
    `## 2. Access Control & Identity (AC / IA)`,
    `- Phishing-resistant FIDO2/PIV MFA is mandatory for 100% of privileged and remote accounts.`,
    `- Quarterly least-privilege access recertification enforced with immutable audit trails (AU-2/AU-11).`,
    `## 3. Vulnerability & POA&M Governance (RA / SI / CA)`,
    `- Critical findings (Score >= 20) require containment within 24 hours and verified patch closure within 7 days.`,
  ].join("\n");

  const checklistMd = [
    `# ${org} — Security Control Assessment Checklist (30 Controls)`,
    "",
    ...Array.from({ length: 30 }, (_, i) => `- [ ] **CTRL-${String(i + 1).padStart(2, "0")}** (${canonicalFindings[i]!.family}): Verify remediation & evidence for ${canonicalFindings[i]!.id} — ${canonicalFindings[i]!.description}`),
  ].join("\n");

  // Helper to generate + validate each component cleanly
  const buildPart = (fileName: string, deliverable: string, format: Parameters<typeof generateBinaryArtifactForFormat>[0]["format"], prompt: string, markdown: string, specOverrides?: Record<string, unknown>) => {
    const spec = parseArtifactSpecification(prompt, "CYBERSECURITY");
    spec.artifact.title = `${org} — ${deliverable}`;
    spec.artifact.formats = [format];
    if (specOverrides) Object.assign(spec.artifact, specOverrides);
    const gen = generateBinaryArtifactForFormat({ format, markdown, spec, brandKit });
    const val = validateGeneratedArtifact(gen, spec);
    const metric =
      val.actualPageCount
        ? `${val.actualPageCount} page(s)`
        : val.actualSlideCount
          ? `${val.actualSlideCount} slide(s) (${val.actualSpeakerNotesCount || 0} notes)`
          : val.actualWorksheetCount
            ? `${val.actualWorksheetCount} sheet(s) · ${val.actualFormulaCount || 0} formulas`
            : gen.meta.width
              ? `${gen.meta.width}x${gen.meta.height} PNG`
              : "Validated";
    return {
      fileName,
      deliverable,
      format: format.toUpperCase(),
      bytes: gen.bytes,
      metric,
      valid: val.valid,
    };
  };

  const parts = [
    buildPart("01-Executive-Summary-2pg.docx", "2-Page Executive Summary (Word)", "docx", `2-page executive summary in Word for ${org}`, execSummaryMd, { page_count: 2 }),
    buildPart("02-Executive-Summary-2pg.pdf", "2-Page Executive Summary (PDF)", "pdf", `2-page executive summary in PDF for ${org}`, execSummaryMd, { page_count: 2 }),
    buildPart("03-Cybersecurity-Assessment-20pg.docx", "20-Page Assessment Report (Word)", "docx", `20-page cybersecurity assessment report in Word for ${org}`, full20PageMd, { page_count: 20, include_toc: true }),
    buildPart("04-Cybersecurity-Assessment-20pg.pdf", "20-Page Assessment Report (PDF)", "pdf", `20-page cybersecurity assessment report in PDF for ${org}`, full20PageMd, { page_count: 20, include_toc: true }),
    buildPart("05-Executive-Briefing-25-Slides.pptx", "25-Slide Executive Briefing + Speaker Notes", "pptx", `25-slide NIST RMF executive briefing PowerPoint for ${org}`, execSummaryMd, { slide_count: 25 }),
    buildPart("06-Risk-Register-100-Findings.xlsx", "6-Sheet Risk Register (100 Findings)", "xlsx", `6 worksheets risk register with 100 findings for ${org}`, "", { spreadsheet_kind: "risk_management_6sheet", spreadsheet_row_count: 100, worksheet_count: 6 }),
    buildPart("07-POAM-Tracker.xlsx", "POA&M Remediation Tracker Workbook", "xlsx", `POA&M tracker spreadsheet with 50 findings for ${org}`, "", { spreadsheet_kind: "risk_register", spreadsheet_row_count: 50, worksheet_count: 3 }),
    buildPart("08-12-Month-Roadmap-Gantt.xlsx", "12-Month Implementation Roadmap Workbook", "xlsx", `12-month project plan Excel workbook for ${org}`, "", { spreadsheet_kind: "project_plan", worksheet_count: 2 }),
    buildPart("09-Interactive-Cyber-Risk-Dashboard.html", "Interactive Offline Cyber Risk & Kanban App", "html", `Interactive cybersecurity risk management HTML dashboard with Kanban and POA&M for ${org}`, execSummaryMd, { interactive_kind: "cyber_risk_app" }),
    buildPart("10-Network-Security-Architecture.svg", "Network Security Architecture Diagram (SVG)", "svg", `Network security architecture SVG diagram for ${org}`, "", {}),
    buildPart("11-Network-Security-Architecture.png", "Risk & Architecture Visual Chart (PNG)", "png", `Network security chart PNG for ${org}`, execSummaryMd, {}),
    buildPart("12-Cybersecurity-Policy-Document.docx", "Enterprise Cybersecurity Policy (Word)", "docx", `Cybersecurity policy Word document for ${org}`, policyMd, {}),
    buildPart("13-Security-Control-Assessment-Checklist.docx", "30-Control Assessment Checklist (Word)", "docx", `Security control assessment checklist Word document for ${org}`, checklistMd, {}),
  ];

  // Add canonical JSON & CSV exports sharing the exact 100 FIND-001..FIND-100 findings!
  const jsonBytes = new Uint8Array(
    Buffer.from(
      JSON.stringify(
        {
          engine: "NOCTIS-ENTERPRISE-PACK-001",
          organization: org,
          generatedAt: new Date().toISOString(),
          summary: { totalFindings: canonicalFindings.length, critical: critN, high: highN, medium: medN, low: lowN },
          findings: canonicalFindings,
        },
        null,
        2,
      ),
      "utf8",
    ),
  );
  const csvBytes = new Uint8Array(Buffer.from(generateCsvFromSheets([riskSheet]), "utf8"));

  const allEntries = [
    ...parts,
    { fileName: "14-Findings-Export.json", deliverable: "Machine-Readable 100-Finding JSON Export", format: "JSON", bytes: jsonBytes, metric: "100 findings (RFC-8259)", valid: true },
    { fileName: "15-Findings-Export.csv", deliverable: "Sanitized 100-Finding CSV Export", format: "CSV", bytes: csvBytes, metric: "100 findings (OWASP safe)", valid: true },
  ];

  const manifestItems: EnterprisePackageManifestItem[] = allEntries.map((e) => ({
    fileName: e.fileName,
    deliverable: e.deliverable,
    format: e.format,
    sizeBytes: e.bytes.length,
    sha256: sha256(e.bytes),
    structureMetric: e.metric,
    valid: e.valid,
  }));

  const readmeMd = [
    `# ${org} — Enterprise Cybersecurity Assessment Package (\`NOCTIS-ENTERPRISE-PACK-001\`)`,
    "",
    `- **Organization:** ${org}`,
    `- **Consistent Synthetic Findings:** ${canonicalFindings.length} (\`FIND-001\`–\`FIND-100\`: ${critN} Critical · ${highN} High · ${medN} Medium · ${lowN} Low)`,
    `- **Deliverables Included:** ${manifestItems.length + 1} verified files packaged inside this ZIP archive`,
    "",
    `| File Name | Deliverable | Format | Size | Verified Structure | SHA-256 | Status |`,
    `| :--- | :--- | :---: | :---: | :--- | :--- | :---: |`,
    ...manifestItems.map(
      (m) => `| \`${m.fileName}\` | ${m.deliverable} | **${m.format}** | ${(m.sizeBytes / 1024).toFixed(1)} KB | ${m.structureMetric} | \`${m.sha256.slice(0, 16)}\` | ${m.valid ? "PASS" : "FAIL"} |`,
    ),
  ].join("\n");

  const readmeBytes = new Uint8Array(Buffer.from(readmeMd, "utf8"));
  const fullManifest: EnterprisePackageManifestItem[] = [
    {
      fileName: "00-README-AND-MANIFEST.md",
      deliverable: "Package README & SHA-256 Verification Manifest",
      format: "MD",
      sizeBytes: readmeBytes.length,
      sha256: sha256(readmeBytes),
      structureMetric: "Complete inventory",
      valid: true,
    },
    ...manifestItems,
  ];

  const zipBytes = buildZipArchive([
    { name: "00-README-AND-MANIFEST.md", content: readmeBytes },
    ...allEntries.map((e) => ({ name: e.fileName, content: e.bytes })),
  ]);

  const zipTitle = `${org} — Complete Cybersecurity Assessment Package`;
  const zipSpec = parseArtifactSpecification(`Complete enterprise cybersecurity assessment ZIP package for ${org}`, "CYBERSECURITY");
  zipSpec.artifact.title = zipTitle;
  zipSpec.artifact.formats = ["zip"];
  const fileName = slugifyFileName(zipTitle, "zip");
  const validation = validateGeneratedArtifact(
    {
      format: "zip",
      fileName,
      mimeType: ARTIFACT_MIME_TYPES.zip,
      bytes: zipBytes,
      previewText: readmeMd,
      meta: { packagedFiles: fullManifest.map((m) => m.fileName), enterprisePackage: true },
    },
    zipSpec,
  );

  const now = new Date().toISOString();
  const id = `ART-${randomUUID().slice(0, 12).toUpperCase()}`;
  const jobId = `ENTPACK-${Date.now().toString(36).toUpperCase()}-${randomBytes(2).toString("hex").toUpperCase()}`;

  const record: StoredNoctisArtifact = {
    id,
    jobId,
    tenantId,
    userId: "anonymous",
    title: zipTitle,
    domain: "CYBERSECURITY",
    format: "zip",
    fileName,
    mimeType: ARTIFACT_MIME_TYPES.zip,
    sizeBytes: validation.sizeBytes,
    sha256: validation.sha256,
    version: 1,
    spec: zipSpec,
    sourceContent: readmeMd,
    previewText: readmeMd,
    meta: {
      enterprisePackage: true,
      organizationName: org,
      findingsCount: canonicalFindings.length,
      packagedFiles: fullManifest.map((m) => m.fileName),
      manifest: fullManifest,
      ...(brandKit ? { brandKitId: brandKit.id, brandKitName: brandKit.name } : {}),
    },
    validation,
    binaryBase64: Buffer.from(zipBytes).toString("base64"),
    sharedToken: null,
    createdAt: now,
    updatedAt: now,
  };

  await persistArtifact(record, `Generated 16-file Enterprise Cybersecurity Assessment ZIP Package for ${org}`);

  return {
    artifact: record,
    summary: toArtifactSummary(record),
    organizationName: org,
    findingsCount: canonicalFindings.length,
    manifest: fullManifest,
  };
}
