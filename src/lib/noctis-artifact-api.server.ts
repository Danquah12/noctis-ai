/**
 * Noctis Universal Artifact Intelligence API Handler (NOCTIS-ARTIFACT-001)
 *
 * Implements ALL 14 production endpoints:
 *   POST   /api/artifacts/generate
 *   GET    /api/artifacts/library
 *   GET    /api/artifacts/jobs/:id
 *   GET    /api/artifacts/:id
 *   GET    /api/artifacts/:id/preview
 *   GET    /api/artifacts/:id/download
 *   PATCH  /api/artifacts/:id
 *   POST   /api/artifacts/:id/convert
 *   POST   /api/artifacts/:id/validate
 *   POST   /api/artifacts/:id/regenerate
 *   GET    /api/artifacts/:id/versions
 *   POST   /api/artifacts/:id/share
 *   POST   /api/artifacts/:id/export
 *   DELETE /api/artifacts/:id
 */

import {
  computeArtifactVersionDiff,
  configureArtifactShare,
  convertStoredArtifact,
  deleteStoredArtifact,
  editStoredArtifact,
  generateAndStoreArtifacts,
  getArtifactJobStatus,
  getArtifactVersions,
  getStoredArtifactById,
  listLibraryArtifacts,
  restoreArtifactVersion,
  revokeArtifactShare,
  stripInternalReasoning,
  toArtifactSummary,
} from "./noctis-artifact-store.server.ts";
import { generateAndStoreMinistryPackageZip } from "./noctis-ministry-package.server.ts";
import { generateAndStoreEnterpriseCyberPackage } from "./noctis-enterprise-package.server.ts";
import {
  deleteBrandKit,
  getBrandKitById,
  listBrandKits,
  upsertBrandKit,
  type UpsertBrandKitInput,
} from "./noctis-artifact-brand.server.ts";
import { parseUploadedArtifactFile } from "./noctis-artifact-ingest.server.ts";
import { parseArtifactSpecification, type ArtifactFileFormat } from "./noctis-artifact-spec.ts";
import {
  auditXlsxWorkbookIntegrity,
  validateCrossFormatContentParity,
  validateFillablePdfAcroForm,
  validateGeneratedArtifact,
} from "./noctis-artifact-validator.server.ts";
import {
  generateCanonicalDocxPdfPair,
  generateFillableAcroFormPdf,
  generateLandscapeWideTablePdf,
  type FillablePdfFieldSpec,
} from "./noctis-artifact-canonical.server.ts";

const CORS_HEADERS: Record<string, string> = {
  "cache-control": "no-store",
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, PATCH, DELETE, OPTIONS",
  "access-control-allow-headers": "Content-Type, Authorization, X-Tenant-Id",
};

const ALLOWED_FORMATS = new Set<ArtifactFileFormat>([
  "docx",
  "pdf",
  "pptx",
  "xlsx",
  "csv",
  "html",
  "svg",
  "png",
  "json",
  "xml",
  "md",
  "txt",
  "rtf",
  "zip",
]);

import {
  authorizeDomainApiRequest,
  getCorsHeadersForRequest,
} from "./noctis-billing-auth.server.ts";

function jsonRes(body: unknown, status = 200, extraHeaders: Record<string, string> = {}): Response {
  return Response.json(body, { status, headers: { "cache-control": "no-store", ...extraHeaders } });
}

function parseArtifactPath(pathname: string): string[] {
  const idx = pathname.indexOf("/api/artifacts");
  const rest = idx >= 0 ? pathname.slice(idx + "/api/artifacts".length) : pathname;
  return rest.split("/").filter(Boolean).map((s) => decodeURIComponent(s));
}

export async function handleNoctisArtifactsRequest(request: Request): Promise<Response> {
  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: getCorsHeadersForRequest(request, "GET, POST, PATCH, DELETE, OPTIONS", true),
    });
  }

  const url = new URL(request.url);
  const segs = parseArtifactPath(url.pathname);
  const isArtifactMutation =
    (request.method === "POST" &&
      ["generate", "ingest", "ministry-package", "enterprise-package", "generate-canonical-pair", "generate-fillable-pdf", "generate-landscape-table", ""].includes(segs[0] || "")) ||
    (request.method === "PATCH") ||
    (request.method === "POST" && ["convert", "export", "regenerate", "restore"].includes(segs[1] || ""));
  const isPublicRead = request.method === "GET" && (segs[1] === "download" || segs[1] === "preview" || segs[0] === "jobs");

  const authGate = await authorizeDomainApiRequest(request, {
    quotaKind: isArtifactMutation ? "artifact" : undefined,
    allowPublicReadCors: isPublicRead,
    scope: "artifacts",
  });
  if (!authGate.ok) {
    return jsonRes(
      { ok: false, error: authGate.error, upgradeUrl: authGate.status === 402 ? "/pricing" : undefined },
      authGate.status,
      { ...authGate.corsHeaders, ...authGate.rateLimitHeaders },
    );
  }

  const resp = await dispatchNoctisArtifactsRequest(request, url, segs, authGate.effectiveTenantId, authGate.corsHeaders);
  const merged = new Headers(resp.headers);
  for (const [k, v] of Object.entries(authGate.corsHeaders)) merged.set(k, v);
  if (authGate.setCookieHeader) merged.append("set-cookie", authGate.setCookieHeader);
  return new Response(resp.body, { status: resp.status, statusText: resp.statusText, headers: merged });
}

async function dispatchNoctisArtifactsRequest(
  request: Request,
  url: URL,
  segs: string[],
  effectiveTenantId: string,
  CORS_HEADERS: Record<string, string>,
): Promise<Response> {
  const tenantId = effectiveTenantId.replace(/[^a-zA-Z0-9_:-]/g, "").slice(0, 64) || "default";

  // 1. POST /api/artifacts/generate
  if (request.method === "POST" && (segs[0] === "generate" || segs.length === 0)) {
    const body = (await request.json().catch(() => ({}))) as {
      prompt?: string;
      content?: string;
      domain?: string;
      formats?: string[];
      title?: string;
      csvInput?: string;
      pageCount?: number;
      slideCount?: number;
      logoLabel?: string;
      watermark?: string;
      brandKitId?: string;
    };
    const prompt = String(body.prompt || body.title || "Generate professional document").trim();
    const content = String(body.content || body.prompt || "Noctis Generated Deliverable").trim();
    const reqFormats = Array.isArray(body.formats)
      ? (body.formats.map((f) => f.toLowerCase()).filter((f): f is ArtifactFileFormat => ALLOWED_FORMATS.has(f as ArtifactFileFormat)))
      : undefined;

    const result = await generateAndStoreArtifacts({
      prompt,
      content,
      domain: body.domain,
      formats: reqFormats,
      title: body.title,
      tenantId,
      csvInput: body.csvInput,
      brandKitId: body.brandKitId,
      specOverride: {
        ...(body.pageCount ? { page_count: body.pageCount, page_count_mode: "exact" } : {}),
        ...(body.slideCount ? { slide_count: body.slideCount } : {}),
        ...(body.logoLabel ? { logo_label: body.logoLabel } : {}),
        ...(body.watermark ? { watermark: body.watermark } : {}),
      },
    });

    return jsonRes({
      ok: true,
      engine: "NOCTIS-ARTIFACT-001",
      jobId: result.jobId,
      spec: result.spec,
      artifacts: result.artifacts.map((a) => ({
        ...toArtifactSummary(a),
        validation: a.validation,
      })),
    });
  }

  // 2. GET /api/artifacts/library (with search, domain & format filters)
  if (request.method === "GET" && (segs[0] === "library" || segs.length === 0)) {
    const limit = Number(url.searchParams.get("limit") || 50);
    const items = await listLibraryArtifacts(tenantId, limit, {
      q: url.searchParams.get("q") || undefined,
      domain: url.searchParams.get("domain") || undefined,
      format: url.searchParams.get("format") || undefined,
    });
    return jsonRes({
      ok: true,
      engine: "NOCTIS-ARTIFACT-LIBRARY-002",
      tenantId,
      count: items.length,
      artifacts: items,
    });
  }

  // 3. GET /api/artifacts/jobs/:id
  if (request.method === "GET" && segs[0] === "jobs" && segs[1]) {
    const job = getArtifactJobStatus(segs[1]);
    if (!job) return jsonRes({ ok: false, error: "JOB_NOT_FOUND" }, 404);
    return jsonRes({ ok: true, job });
  }

  // 3B. Brand Kits CRUD (/api/artifacts/brand-kits)
  if (segs[0] === "brand-kits") {
    if (request.method === "GET" && !segs[1]) {
      const kits = await listBrandKits(tenantId);
      return jsonRes({ ok: true, engine: "NOCTIS-ARTIFACT-BRAND-002", tenantId, count: kits.length, brandKits: kits });
    }
    if (request.method === "GET" && segs[1]) {
      const kit = await getBrandKitById(segs[1]);
      if (!kit) return jsonRes({ ok: false, error: "BRAND_KIT_NOT_FOUND" }, 404);
      return jsonRes({ ok: true, brandKit: kit });
    }
    if (request.method === "POST") {
      const body = (await request.json().catch(() => ({}))) as UpsertBrandKitInput;
      if (!body.name && !body.organizationName) {
        return jsonRes({ ok: false, error: "BRAND_KIT_NAME_REQUIRED" }, 400);
      }
      const saved = await upsertBrandKit({ ...body, tenantId });
      return jsonRes({ ok: true, engine: "NOCTIS-ARTIFACT-BRAND-002", brandKit: saved });
    }
    if (request.method === "DELETE" && segs[1]) {
      const deleted = await deleteBrandKit(segs[1], tenantId);
      return jsonRes({ ok: true, deleted, id: segs[1] });
    }
  }

  // 3C. POST /api/artifacts/ingest (Parse uploaded CSV/XLSX/DOCX/PDF & optionally generate deliverables!)
  if (request.method === "POST" && segs[0] === "ingest") {
    const body = (await request.json().catch(() => ({}))) as {
      fileName?: string;
      mimeType?: string;
      base64Content?: string;
      textContent?: string;
      prompt?: string;
      formats?: string[];
      title?: string;
      slideCount?: number;
      pageCount?: number;
      brandKitId?: string;
    };
    if (!body.fileName && !body.base64Content && !body.textContent) {
      return jsonRes({ ok: false, error: "UPLOAD_FILE_REQUIRED" }, 400);
    }
    const parsed = parseUploadedArtifactFile({
      fileName: body.fileName || "uploaded-file.txt",
      mimeType: body.mimeType,
      base64Content: body.base64Content,
      textContent: body.textContent,
    });
    if (!parsed.ok) {
      return jsonRes({ ok: false, error: "FILE_PARSE_FAILED", parsed }, 422);
    }

    const reqFormats = Array.isArray(body.formats)
      ? body.formats.map((f) => f.toLowerCase()).filter((f): f is ArtifactFileFormat => ALLOWED_FORMATS.has(f as ArtifactFileFormat))
      : [];

    let generatedArtifacts: Array<Record<string, unknown>> = [];
    if (reqFormats.length > 0 || body.prompt) {
      const genRes = await generateAndStoreArtifacts({
        prompt: body.prompt || `Create executive deliverable from ${parsed.fileName}`,
        content: parsed.extractedMarkdown,
        formats: reqFormats.length > 0 ? reqFormats : undefined,
        title: body.title || parsed.fileName.replace(/\.[^.]+$/, ""),
        tenantId,
        csvInput: parsed.csvPreview,
        brandKitId: body.brandKitId,
        specOverride: {
          ...(body.pageCount ? { page_count: body.pageCount, page_count_mode: "exact" } : {}),
          ...(body.slideCount ? { slide_count: body.slideCount } : {}),
        },
      });
      generatedArtifacts = genRes.artifacts.map((a) => ({
        ...toArtifactSummary(a),
        validation: a.validation,
      }));
    }

    return jsonRes({
      ok: true,
      engine: "NOCTIS-ARTIFACT-INGEST-002",
      parsed,
      artifacts: generatedArtifacts,
    });
  }

  // 3D. POST /api/artifacts/ministry-package (Complete 6-file Ministry & Teaching Package ZIP)
  if (request.method === "POST" && segs[0] === "ministry-package") {
    const body = (await request.json().catch(() => ({}))) as {
      prompt?: string;
      passage?: string;
      title?: string;
      sermonMarkdown?: string;
      brandKitId?: string;
    };
    const res = await generateAndStoreMinistryPackageZip({
      prompt: body.prompt || body.passage || "Complete Ministry Package on Psalm 23",
      passage: body.passage,
      title: body.title,
      sermonMarkdown: body.sermonMarkdown,
      tenantId,
      brandKitId: body.brandKitId,
    });
    return jsonRes({
      ok: true,
      engine: "NOCTIS-MINISTRY-PACK-001",
      passageReference: res.passageReference,
      databaseScriptureBacked: res.databaseScriptureBacked,
      manifest: res.manifest,
      artifact: { ...res.summary, validation: res.artifact.validation },
    });
  }

  // 3E. POST /api/artifacts/enterprise-package (Complete 14-deliverable Enterprise Cybersecurity ZIP)
  if (request.method === "POST" && segs[0] === "enterprise-package") {
    const body = (await request.json().catch(() => ({}))) as {
      organizationName?: string;
      brandKitId?: string;
    };
    const res = await generateAndStoreEnterpriseCyberPackage({
      organizationName: body.organizationName,
      tenantId,
      brandKitId: body.brandKitId,
    });
    return jsonRes({
      ok: true,
      engine: "NOCTIS-ENTERPRISE-PACK-001",
      organizationName: res.organizationName,
      findingsCount: res.findingsCount,
      manifest: res.manifest,
      artifact: { ...res.summary, validation: res.artifact.validation },
    });
  }

  // 3F. POST /api/artifacts/generate-canonical-pair (Synchronized DOCX + PDF + Parity Report)
  if (request.method === "POST" && segs[0] === "generate-canonical-pair") {
    const body = (await request.json().catch(() => ({}))) as {
      title?: string;
      markdown?: string;
      prompt?: string;
      pageCount?: number;
      orientation?: "portrait" | "landscape";
      requiredMarkers?: string[];
      brandKitId?: string;
    };
    const md = String(body.markdown || body.prompt || "").trim();
    if (!md) return jsonRes({ ok: false, error: "markdown or prompt is required" }, 400);
    const spec = parseArtifactSpecification(body.prompt || `Create ${body.pageCount ? `${body.pageCount}-page ` : ""}${body.title || "executive report"} in Word and PDF`);
    if (body.title) spec.artifact.title = body.title.trim();
    if (typeof body.pageCount === "number" && body.pageCount > 0) {
      spec.artifact.page_count = body.pageCount;
      spec.artifact.page_count_mode = "exact";
    }
    if (body.orientation === "landscape") spec.artifact.orientation = "landscape";
    const kit = body.brandKitId ? await getBrandKitById(body.brandKitId) : null;
    const pair = generateCanonicalDocxPdfPair({
      markdown: md,
      spec,
      brandKit: kit,
      requiredMarkers: Array.isArray(body.requiredMarkers) ? body.requiredMarkers.map(String) : undefined,
    });
    return jsonRes({
      ok: true,
      engine: "NOCTIS-ARTIFACT-CANONICAL-002",
      canonicalPageCount: pair.canonicalPageCount,
      synchronizationStatus: pair.synchronizationStatus,
      parityReport: pair.parityReport,
      docx: {
        fileName: pair.docx.fileName,
        sizeBytes: pair.docx.bytes.length,
        validation: pair.docxValidation,
        base64Content: Buffer.from(pair.docx.bytes).toString("base64"),
      },
      pdf: {
        fileName: pair.pdf.fileName,
        sizeBytes: pair.pdf.bytes.length,
        validation: pair.pdfValidation,
        base64Content: Buffer.from(pair.pdf.bytes).toString("base64"),
      },
    });
  }

  // 3G. POST /api/artifacts/generate-fillable-pdf (Interactive AcroForm PDF)
  if (request.method === "POST" && segs[0] === "generate-fillable-pdf") {
    const body = (await request.json().catch(() => ({}))) as {
      title?: string;
      subtitle?: string;
      organization?: string;
      fields?: FillablePdfFieldSpec[];
    };
    const art = generateFillableAcroFormPdf({
      title: String(body.title || "Employment Application Form"),
      subtitle: typeof body.subtitle === "string" ? body.subtitle : undefined,
      organization: typeof body.organization === "string" ? body.organization : undefined,
      fields: Array.isArray(body.fields) ? body.fields : [],
    });
    const acroValidation = validateFillablePdfAcroForm(art.bytes);
    return jsonRes({
      ok: true,
      engine: "NOCTIS-ARTIFACT-ACROFORM-002",
      fileName: art.fileName,
      sizeBytes: art.bytes.length,
      acroValidation,
      base64Content: Buffer.from(art.bytes).toString("base64"),
    });
  }

  // 3H. POST /api/artifacts/generate-landscape-table (12-column Wide Landscape PDF)
  if (request.method === "POST" && segs[0] === "generate-landscape-table") {
    const body = (await request.json().catch(() => ({}))) as {
      title?: string;
      headers?: string[];
      rows?: string[][];
    };
    const headers = Array.isArray(body.headers) ? body.headers.map(String) : [];
    const rows = Array.isArray(body.rows) ? body.rows.map((r) => (Array.isArray(r) ? r.map(String) : [])) : [];
    if (headers.length === 0) return jsonRes({ ok: false, error: "headers array required" }, 400);
    const art = generateLandscapeWideTablePdf({
      title: String(body.title || "12-Column Enterprise Vulnerability Matrix"),
      headers,
      rows,
    });
    return jsonRes({
      ok: true,
      engine: "NOCTIS-ARTIFACT-LANDSCAPE-002",
      fileName: art.fileName,
      sizeBytes: art.bytes.length,
      meta: art.meta,
      base64Content: Buffer.from(art.bytes).toString("base64"),
    });
  }

  // 3I. POST /api/artifacts/verify-parity (Cross-format DOCX/PDF, XLSX formulas, or AcroForm inspection)
  if (request.method === "POST" && segs[0] === "verify-parity") {
    const body = (await request.json().catch(() => ({}))) as {
      docxBase64?: string;
      pdfBase64?: string;
      xlsxBase64?: string;
      fillablePdfBase64?: string;
      expectedPageCount?: number;
      requiredMarkers?: string[];
    };
    const report: Record<string, unknown> = { ok: true, engine: "NOCTIS-ARTIFACT-VERIFIER-002" };
    if (body.docxBase64 && body.pdfBase64) {
      report.crossFormatParity = validateCrossFormatContentParity({
        docxBytes: new Uint8Array(Buffer.from(body.docxBase64, "base64")),
        pdfBytes: new Uint8Array(Buffer.from(body.pdfBase64, "base64")),
        expectedPageCount: typeof body.expectedPageCount === "number" ? body.expectedPageCount : null,
        requiredMarkers: Array.isArray(body.requiredMarkers) ? body.requiredMarkers.map(String) : undefined,
      });
    }
    if (body.xlsxBase64) {
      report.xlsxAudit = auditXlsxWorkbookIntegrity(new Uint8Array(Buffer.from(body.xlsxBase64, "base64")));
    }
    if (body.fillablePdfBase64) {
      report.acroFormAudit = validateFillablePdfAcroForm(new Uint8Array(Buffer.from(body.fillablePdfBase64, "base64")));
    }
    return jsonRes(report);
  }

  const artifactId = segs[0];
  const subAction = segs[1] || "";
  if (!artifactId) return jsonRes({ ok: false, error: "ARTIFACT_ID_REQUIRED" }, 400);

  // Strict Tenant Isolation & Access Control Gate (Adversarial Security Test #80)
  const shareParam = url.searchParams.get("share") || "";
  const strictProd = process.env.VERCEL === "1" || process.env.NODE_ENV === "production" || process.env.NOCTIS_STRICT_AUTH === "1";
  const isAccessAuthorized = (art: { tenantId: string; sharedToken: string | null }, allowShareToken = false): boolean => {
    if (art.tenantId === tenantId) return true;
    if (!strictProd && (!art.tenantId || art.tenantId === "default")) return true;
    if (allowShareToken && shareParam && art.sharedToken && shareParam === art.sharedToken) return true;
    return false;
  };

  // 4. GET /api/artifacts/:id
  if (request.method === "GET" && !subAction) {
    const art = await getStoredArtifactById(artifactId);
    if (!art) return jsonRes({ ok: false, error: "ARTIFACT_NOT_FOUND" }, 404);
    if (!isAccessAuthorized(art, true)) return jsonRes({ ok: false, error: "ARTIFACT_ACCESS_DENIED" }, 403);
    const keepRaw = Boolean(art.spec?.literalPreservation?.enabled);
    return jsonRes({
      ok: true,
      artifact: {
        ...toArtifactSummary(art),
        spec: art.spec,
        meta: art.meta,
        validation: art.validation,
        sourceContent: keepRaw ? art.sourceContent : stripInternalReasoning(art.sourceContent),
        previewText: keepRaw ? art.previewText : stripInternalReasoning(art.previewText),
      },
    });
  }

  // 5. GET /api/artifacts/:id/preview
  if (request.method === "GET" && subAction === "preview") {
    const art = await getStoredArtifactById(artifactId);
    if (!art) return jsonRes({ ok: false, error: "ARTIFACT_NOT_FOUND" }, 404);
    if (!isAccessAuthorized(art, true)) return jsonRes({ ok: false, error: "ARTIFACT_ACCESS_DENIED" }, 403);
    if (url.searchParams.get("raw") === "1" && (art.format === "html" || art.format === "svg")) {
      return new Response(Buffer.from(art.binaryBase64, "base64"), {
        status: 200,
        headers: {
          ...CORS_HEADERS,
          "content-type": art.mimeType,
          "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:",
          "x-content-type-options": "nosniff",
        },
      });
    }
    if (url.searchParams.get("raw") === "1" && art.format === "pdf") {
      return new Response(Buffer.from(art.binaryBase64, "base64"), {
        status: 200,
        headers: {
          ...CORS_HEADERS,
          "content-type": "application/pdf",
          "content-disposition": `inline; filename="${art.fileName.replace(/["\r\n]/g, "")}"`,
          "cache-control": "no-store",
          "x-content-type-options": "nosniff",
        },
      });
    }
    const keepRaw = Boolean(art.spec?.literalPreservation?.enabled);
    return jsonRes({
      ok: true,
      artifact: toArtifactSummary(art),
      previewText: keepRaw ? art.previewText : stripInternalReasoning(art.previewText),
      sourceContent: keepRaw ? art.sourceContent : stripInternalReasoning(art.sourceContent),
      meta: art.meta,
      validation: art.validation,
    });
  }

  // 6. GET /api/artifacts/:id/download
  if (request.method === "GET" && subAction === "download") {
    const art = await getStoredArtifactById(artifactId);
    if (!art) return jsonRes({ ok: false, error: "ARTIFACT_NOT_FOUND" }, 404);
    if (!isAccessAuthorized(art, true)) return jsonRes({ ok: false, error: "ARTIFACT_ACCESS_DENIED" }, 403);
    if (!art.validation.valid || !art.binaryBase64) {
      return jsonRes({ ok: false, error: "ARTIFACT_VALIDATION_FAILED", validation: art.validation }, 422);
    }
    const bytes = Buffer.from(art.binaryBase64, "base64");
    return new Response(bytes, {
      status: 200,
      headers: {
        ...CORS_HEADERS,
        "content-type": art.mimeType,
        "content-disposition": `attachment; filename="${art.fileName.replace(/"/g, "")}"`,
        "content-length": String(bytes.length),
        "x-content-type-options": "nosniff",
        "x-noctis-artifact-id": art.id,
        "x-noctis-artifact-sha256": art.sha256,
        "x-noctis-artifact-version": String(art.version),
      },
    });
  }

  // 7. PATCH /api/artifacts/:id (edit content, rename, section/page edit, branding)
  if (request.method === "PATCH" && !subAction) {
    const existing = await getStoredArtifactById(artifactId);
    if (!existing) return jsonRes({ ok: false, error: "ARTIFACT_NOT_FOUND" }, 404);
    if (!isAccessAuthorized(existing)) return jsonRes({ ok: false, error: "ARTIFACT_ACCESS_DENIED" }, 403);
    const body = (await request.json().catch(() => ({}))) as {
      title?: string;
      content?: string;
      editPageNumber?: number;
      editPageContent?: string;
      logoLabel?: string;
      pageCount?: number;
      brandKitId?: string;
      changeNote?: string;
    };
    const updated = await editStoredArtifact(artifactId, body);
    if (!updated) return jsonRes({ ok: false, error: "ARTIFACT_NOT_FOUND" }, 404);
    const keepRaw = Boolean(updated.spec?.literalPreservation?.enabled);
    return jsonRes({
      ok: true,
      artifact: {
        ...toArtifactSummary(updated),
        validation: updated.validation,
        previewText: keepRaw ? updated.previewText : stripInternalReasoning(updated.previewText),
        sourceContent: keepRaw ? updated.sourceContent : stripInternalReasoning(updated.sourceContent),
        meta: updated.meta,
      },
    });
  }

  // 8. POST /api/artifacts/:id/convert & POST /api/artifacts/:id/export
  if (request.method === "POST" && (subAction === "convert" || subAction === "export")) {
    const existing = await getStoredArtifactById(artifactId);
    if (!existing) return jsonRes({ ok: false, error: "ARTIFACT_NOT_FOUND" }, 404);
    if (!isAccessAuthorized(existing)) return jsonRes({ ok: false, error: "ARTIFACT_ACCESS_DENIED" }, 403);
    const body = (await request.json().catch(() => ({}))) as {
      targetFormat?: string;
      format?: string;
      slideCount?: number;
      pageCount?: number;
      brandKitId?: string;
    };
    const fmt = String(body.targetFormat || body.format || "pdf").toLowerCase() as ArtifactFileFormat;
    if (!ALLOWED_FORMATS.has(fmt)) {
      return jsonRes({ ok: false, error: "UNSUPPORTED_FORMAT", allowed: Array.from(ALLOWED_FORMATS) }, 400);
    }
    const converted = await convertStoredArtifact(artifactId, fmt, {
      slideCount: body.slideCount,
      pageCount: body.pageCount,
      brandKitId: body.brandKitId,
    });
    if (!converted) return jsonRes({ ok: false, error: "ARTIFACT_NOT_FOUND" }, 404);
    return jsonRes({
      ok: true,
      conversionType: converted.conversionType,
      artifact: {
        ...toArtifactSummary(converted.converted),
        validation: converted.converted.validation,
      },
    });
  }

  // 9. POST /api/artifacts/:id/validate
  if (request.method === "POST" && subAction === "validate") {
    const art = await getStoredArtifactById(artifactId);
    if (!art) return jsonRes({ ok: false, error: "ARTIFACT_NOT_FOUND" }, 404);
    const bytes = new Uint8Array(Buffer.from(art.binaryBase64, "base64"));
    const report = validateGeneratedArtifact(
      { format: art.format, fileName: art.fileName, mimeType: art.mimeType, bytes, previewText: art.previewText, meta: art.meta },
      art.spec,
    );
    return jsonRes({ ok: true, artifactId: art.id, validation: report });
  }

  // 10. POST /api/artifacts/:id/regenerate
  if (request.method === "POST" && subAction === "regenerate") {
    const body = (await request.json().catch(() => ({}))) as { content?: string; pageCount?: number; changeNote?: string };
    const updated = await editStoredArtifact(artifactId, {
      content: body.content,
      pageCount: body.pageCount,
      changeNote: body.changeNote || "Regenerated artifact binary and re-validated integrity",
    });
    if (!updated) return jsonRes({ ok: false, error: "ARTIFACT_NOT_FOUND" }, 404);
    return jsonRes({ ok: true, artifact: { ...toArtifactSummary(updated), validation: updated.validation } });
  }

  // 11. GET /api/artifacts/:id/versions
  if (request.method === "GET" && subAction === "versions") {
    const art = await getStoredArtifactById(artifactId);
    if (art && !isAccessAuthorized(art)) return jsonRes({ ok: false, error: "ARTIFACT_ACCESS_DENIED" }, 403);
    const versions = await getArtifactVersions(artifactId);
    return jsonRes({ ok: true, artifactId, count: versions.length, versions });
  }

  // 11B. GET /api/artifacts/:id/diff?from=1&to=2
  if (request.method === "GET" && subAction === "diff") {
    const art = await getStoredArtifactById(artifactId);
    if (!art) return jsonRes({ ok: false, error: "ARTIFACT_NOT_FOUND" }, 404);
    if (!isAccessAuthorized(art)) return jsonRes({ ok: false, error: "ARTIFACT_ACCESS_DENIED" }, 403);
    const fromV = url.searchParams.get("from") ? Number(url.searchParams.get("from")) : undefined;
    const toV = url.searchParams.get("to") ? Number(url.searchParams.get("to")) : undefined;
    const diff = await computeArtifactVersionDiff(artifactId, fromV, toV);
    if (!diff) return jsonRes({ ok: false, error: "VERSION_DIFF_UNAVAILABLE" }, 404);
    return jsonRes({ ok: true, diff });
  }

  // 11C. POST /api/artifacts/:id/restore
  if (request.method === "POST" && subAction === "restore") {
    const art = await getStoredArtifactById(artifactId);
    if (!art) return jsonRes({ ok: false, error: "ARTIFACT_NOT_FOUND" }, 404);
    if (!isAccessAuthorized(art)) return jsonRes({ ok: false, error: "ARTIFACT_ACCESS_DENIED" }, 403);
    const body = (await request.json().catch(() => ({}))) as { version?: number };
    const targetV = Number(body.version || Math.max(1, art.version - 1));
    const restored = await restoreArtifactVersion(artifactId, targetV);
    if (!restored) return jsonRes({ ok: false, error: "VERSION_SNAPSHOT_NOT_FOUND" }, 404);
    const keepRaw = Boolean(restored.spec?.literalPreservation?.enabled);
    return jsonRes({
      ok: true,
      restoredFromVersion: targetV,
      artifact: {
        ...toArtifactSummary(restored),
        validation: restored.validation,
        previewText: keepRaw ? restored.previewText : stripInternalReasoning(restored.previewText),
        sourceContent: keepRaw ? restored.sourceContent : stripInternalReasoning(restored.sourceContent),
        meta: restored.meta,
      },
    });
  }

  // 12. POST / DELETE /api/artifacts/:id/share
  if (request.method === "POST" && subAction === "share") {
    const art = await getStoredArtifactById(artifactId);
    if (!art) return jsonRes({ ok: false, error: "ARTIFACT_NOT_FOUND" }, 404);
    if (!isAccessAuthorized(art)) return jsonRes({ ok: false, error: "ARTIFACT_ACCESS_DENIED" }, 403);
    const shared = await configureArtifactShare(artifactId);
    if (!shared) return jsonRes({ ok: false, error: "ARTIFACT_NOT_FOUND" }, 404);
    return jsonRes({ ok: true, ...shared });
  }
  if (request.method === "DELETE" && subAction === "share") {
    const art = await getStoredArtifactById(artifactId);
    if (!art) return jsonRes({ ok: false, error: "ARTIFACT_NOT_FOUND" }, 404);
    if (!isAccessAuthorized(art)) return jsonRes({ ok: false, error: "ARTIFACT_ACCESS_DENIED" }, 403);
    const revoked = await revokeArtifactShare(artifactId);
    return jsonRes({ ok: true, revoked, artifactId });
  }

  // 13. DELETE /api/artifacts/:id
  if (request.method === "DELETE" && !subAction) {
    const art = await getStoredArtifactById(artifactId);
    if (art && !isAccessAuthorized(art)) return jsonRes({ ok: false, error: "ARTIFACT_ACCESS_DENIED" }, 403);
    await deleteStoredArtifact(artifactId);
    return jsonRes({ ok: true, deleted: true, artifactId });
  }

  return jsonRes({ ok: false, error: "ROUTE_NOT_FOUND" }, 404);
}
