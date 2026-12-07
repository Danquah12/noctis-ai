/**
 * Noctis Persistent Artifact Storage, Versioning, Section Editing & Conversion Store
 * Engine ID: NOCTIS-ARTIFACT-001
 *
 * Persists real generated binary artifacts, metadata, SHA-256 hashes, validation reports,
 * and version history in PostgreSQL (`noctis_artifacts` & `noctis_artifact_versions`),
 * with a bounded in-memory mirror for sub-millisecond unit testing and serverless continuity.
 */

import { randomBytes, randomUUID } from "node:crypto";
import pg from "pg";
import {
  generateBinaryArtifactForFormat,
  slugifyFileName,
  type GeneratedBinaryArtifact,
} from "./noctis-artifact-generators.server.ts";
import {
  parseArtifactSpecification,
  type ArtifactFileFormat,
  type NoctisArtifactSpec,
} from "./noctis-artifact-spec.ts";
import {
  validateGeneratedArtifact,
  type ArtifactValidationReport,
} from "./noctis-artifact-validator.server.ts";
import {
  getBrandKitById,
  getDefaultBrandKit,
  parseNaturalBrandKitInstruction,
  upsertBrandKit,
  type NoctisBrandKit,
} from "./noctis-artifact-brand.server.ts";

export interface StoredNoctisArtifact {
  id: string;
  jobId: string;
  tenantId: string;
  userId: string;
  title: string;
  domain: string;
  format: ArtifactFileFormat;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  version: number;
  spec: NoctisArtifactSpec;
  sourceContent: string;
  previewText: string;
  meta: Record<string, unknown>;
  validation: ArtifactValidationReport;
  binaryBase64: string;
  sharedToken: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface StoredArtifactVersion {
  artifactId: string;
  version: number;
  format: ArtifactFileFormat;
  fileName: string;
  sizeBytes: number;
  sha256: string;
  changeNote: string;
  createdAt: string;
}

export interface ArtifactSummary {
  id: string;
  jobId: string;
  title: string;
  domain: string;
  format: ArtifactFileFormat;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  version: number;
  valid: boolean;
  pageCount?: number;
  slideCount?: number;
  worksheetCount?: number;
  formulaCount?: number;
  hasEmbeddedChart?: boolean;
  chartTitle?: string;
  brandKitName?: string;
  downloadUrl: string;
  previewUrl: string;
  sharedToken: string | null;
  createdAt: string;
  updatedAt: string;
}

const memArtifacts = new Map<string, StoredNoctisArtifact>();
const memVersions = new Map<string, StoredArtifactVersion[]>();
const memJobs = new Map<string, { jobId: string; status: "COMPLETED" | "FAILED"; artifactIds: string[]; createdAt: string; error?: string }>();
let tablesReady = false;
let artifactPool: pg.Pool | null = null;

function resolveArtifactDbUrl(): string {
  const raw = (
    process.env.SB_POSTGRES_URL ||
    process.env.SB_POSTGRES_URL_NON_POOLING ||
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    ""
  ).trim();
  if (!raw) return "";
  try {
    const parsed = new URL(raw);
    parsed.searchParams.delete("sslmode");
    return parsed.toString();
  } catch {
    return raw;
  }
}

function getPool(): pg.Pool | null {
  if (artifactPool) return artifactPool;
  const conn = resolveArtifactDbUrl();
  if (!conn) return null;
  try {
    artifactPool = new pg.Pool({
      connectionString: conn,
      max: 6,
      idleTimeoutMillis: 25_000,
      connectionTimeoutMillis: 10_000,
      ssl: /localhost|127\.0\.0\.1/.test(conn) ? undefined : { rejectUnauthorized: false },
    });
    return artifactPool;
  } catch {
    return null;
  }
}

async function ensureArtifactTables(): Promise<boolean> {
  if (tablesReady) return true;
  try {
    const pool = getPool();
    if (!pool) return false;
    await pool.query(`
      CREATE TABLE IF NOT EXISTS noctis_artifacts (
        id TEXT PRIMARY KEY,
        job_id TEXT NOT NULL,
        tenant_id TEXT NOT NULL DEFAULT 'default',
        user_id TEXT NOT NULL DEFAULT 'anonymous',
        title TEXT NOT NULL,
        domain TEXT NOT NULL,
        format TEXT NOT NULL,
        file_name TEXT NOT NULL,
        mime_type TEXT NOT NULL,
        size_bytes INTEGER NOT NULL,
        sha256 TEXT NOT NULL,
        version INTEGER NOT NULL DEFAULT 1,
        spec_json JSONB NOT NULL,
        source_content TEXT NOT NULL,
        preview_text TEXT NOT NULL,
        meta_json JSONB NOT NULL DEFAULT '{}'::jsonb,
        validation_json JSONB NOT NULL,
        binary_base64 TEXT NOT NULL,
        shared_token TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS noctis_artifact_versions (
        id SERIAL PRIMARY KEY,
        artifact_id TEXT NOT NULL REFERENCES noctis_artifacts(id) ON DELETE CASCADE,
        version INTEGER NOT NULL,
        format TEXT NOT NULL,
        file_name TEXT NOT NULL,
        size_bytes INTEGER NOT NULL,
        sha256 TEXT NOT NULL,
        change_note TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_noctis_artifacts_tenant_updated ON noctis_artifacts(tenant_id, updated_at DESC);
    `);
    tablesReady = true;
    return true;
  } catch {
    return false;
  }
}

export function toArtifactSummary(a: StoredNoctisArtifact): ArtifactSummary {
  return {
    id: a.id,
    jobId: a.jobId,
    title: a.title,
    domain: a.domain,
    format: a.format,
    fileName: a.fileName,
    mimeType: a.mimeType,
    sizeBytes: a.sizeBytes,
    sha256: a.sha256,
    version: a.version,
    valid: a.validation.valid,
    pageCount: a.validation.actualPageCount,
    slideCount: a.validation.actualSlideCount,
    worksheetCount: a.validation.actualWorksheetCount,
    formulaCount: a.validation.actualFormulaCount,
    downloadUrl: `/api/artifacts/${encodeURIComponent(a.id)}/download`,
    previewUrl: `/api/artifacts/${encodeURIComponent(a.id)}/preview`,
    sharedToken: a.sharedToken,
    hasEmbeddedChart: Boolean(a.meta?.hasEmbeddedChart),
    chartTitle: typeof a.meta?.chartTitle === "string" ? a.meta.chartTitle : undefined,
    brandKitName: typeof a.meta?.brandKitName === "string" ? a.meta.brandKitName : undefined,
    createdAt: a.createdAt,
    updatedAt: a.updatedAt,
  };
}

function mapRowToArtifact(row: Record<string, unknown>): StoredNoctisArtifact {
  return {
    id: String(row.id),
    jobId: String(row.job_id),
    tenantId: String(row.tenant_id || "default"),
    userId: String(row.user_id || "anonymous"),
    title: String(row.title),
    domain: String(row.domain),
    format: String(row.format) as ArtifactFileFormat,
    fileName: String(row.file_name),
    mimeType: String(row.mime_type),
    sizeBytes: Number(row.size_bytes),
    sha256: String(row.sha256),
    version: Number(row.version || 1),
    spec: (typeof row.spec_json === "string" ? JSON.parse(row.spec_json) : row.spec_json) as NoctisArtifactSpec,
    sourceContent: String(row.source_content || ""),
    previewText: String(row.preview_text || ""),
    meta: (typeof row.meta_json === "string" ? JSON.parse(row.meta_json) : row.meta_json || {}) as Record<string, unknown>,
    validation: (typeof row.validation_json === "string" ? JSON.parse(row.validation_json) : row.validation_json) as ArtifactValidationReport,
    binaryBase64: String(row.binary_base64 || ""),
    sharedToken: row.shared_token ? String(row.shared_token) : null,
    createdAt: new Date(String(row.created_at)).toISOString(),
    updatedAt: new Date(String(row.updated_at)).toISOString(),
  };
}

async function persistArtifact(record: StoredNoctisArtifact, changeNote: string): Promise<void> {
  memArtifacts.set(record.id, record);
  const vEntry: StoredArtifactVersion = {
    artifactId: record.id,
    version: record.version,
    format: record.format,
    fileName: record.fileName,
    sizeBytes: record.sizeBytes,
    sha256: record.sha256,
    changeNote,
    createdAt: record.updatedAt,
  };
  const list = memVersions.get(record.id) || [];
  list.unshift(vEntry);
  memVersions.set(record.id, list.slice(0, 25));

  if (await ensureArtifactTables()) {
    try {
      const pool = getPool();
      if (pool) {
        await pool.query(
          `INSERT INTO noctis_artifacts (
            id, job_id, tenant_id, user_id, title, domain, format, file_name, mime_type,
            size_bytes, sha256, version, spec_json, source_content, preview_text,
            meta_json, validation_json, binary_base64, shared_token, created_at, updated_at
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21)
          ON CONFLICT (id) DO UPDATE SET
            title = EXCLUDED.title,
            format = EXCLUDED.format,
            file_name = EXCLUDED.file_name,
            mime_type = EXCLUDED.mime_type,
            size_bytes = EXCLUDED.size_bytes,
            sha256 = EXCLUDED.sha256,
            version = EXCLUDED.version,
            spec_json = EXCLUDED.spec_json,
            source_content = EXCLUDED.source_content,
            preview_text = EXCLUDED.preview_text,
            meta_json = EXCLUDED.meta_json,
            validation_json = EXCLUDED.validation_json,
            binary_base64 = EXCLUDED.binary_base64,
            shared_token = EXCLUDED.shared_token,
            updated_at = EXCLUDED.updated_at`,
          [
            record.id,
            record.jobId,
            record.tenantId,
            record.userId,
            record.title,
            record.domain,
            record.format,
            record.fileName,
            record.mimeType,
            record.sizeBytes,
            record.sha256,
            record.version,
            JSON.stringify(record.spec),
            record.sourceContent,
            record.previewText,
            JSON.stringify(record.meta),
            JSON.stringify(record.validation),
            record.binaryBase64,
            record.sharedToken,
            record.createdAt,
            record.updatedAt,
          ],
        );
        await pool.query(
          `INSERT INTO noctis_artifact_versions (artifact_id, version, format, file_name, size_bytes, sha256, change_note, created_at)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
          [vEntry.artifactId, vEntry.version, vEntry.format, vEntry.fileName, vEntry.sizeBytes, vEntry.sha256, vEntry.changeNote, vEntry.createdAt],
        );
      }
    } catch {
      /* in-memory cache still holds validated artifact */
    }
  }
}

/**
 * Generate, validate, and persistently store one or more artifacts for a prompt/content pair.
 */
export async function generateAndStoreArtifacts(params: {
  prompt: string;
  content: string;
  domain?: string;
  formats?: ArtifactFileFormat[];
  title?: string;
  tenantId?: string;
  userId?: string;
  csvInput?: string;
  brandKitId?: string;
  brandKit?: NoctisBrandKit | null;
  specOverride?: Partial<NoctisArtifactSpec["artifact"]>;
}): Promise<{
  jobId: string;
  spec: NoctisArtifactSpec;
  artifacts: StoredNoctisArtifact[];
}> {
  const tenantId = params.tenantId || "default";
  const activeBrandKit =
    params.brandKit !== undefined
      ? params.brandKit
      : params.brandKitId
        ? await getBrandKitById(params.brandKitId)
        : await getDefaultBrandKit(tenantId);

  const spec = parseArtifactSpecification(params.prompt, params.domain);
  if (params.title) spec.artifact.title = params.title;
  if (params.formats && params.formats.length > 0) {
    spec.artifact.formats = params.formats;
    spec.shouldGenerateArtifact = true;
  }
  if (params.specOverride) {
    Object.assign(spec.artifact, params.specOverride);
  }

  const targetFormats: ArtifactFileFormat[] =
    spec.artifact.formats.length > 0 ? spec.artifact.formats : ["docx", "pdf"];
  const jobId = `ARTJOB-${Date.now().toString(36).toUpperCase()}-${randomBytes(3).toString("hex").toUpperCase()}`;
  const now = new Date().toISOString();
  const created: StoredNoctisArtifact[] = [];

  for (const format of targetFormats) {
    const generated: GeneratedBinaryArtifact = generateBinaryArtifactForFormat({
      format,
      markdown: params.content,
      spec,
      csvInput: params.csvInput,
      brandKit: activeBrandKit,
    });
    const validation = validateGeneratedArtifact(generated, spec);
    const id = `ART-${randomUUID().slice(0, 12).toUpperCase()}`;
    const record: StoredNoctisArtifact = {
      id,
      jobId,
      tenantId: params.tenantId || "default",
      userId: params.userId || "anonymous",
      title: spec.artifact.title,
      domain: spec.domain,
      format,
      fileName: generated.fileName,
      mimeType: generated.mimeType,
      sizeBytes: validation.sizeBytes,
      sha256: validation.sha256,
      version: 1,
      spec,
      sourceContent: params.content,
      previewText: generated.previewText,
      meta: generated.meta,
      validation,
      binaryBase64: Buffer.from(generated.bytes).toString("base64"),
      sharedToken: null,
      createdAt: now,
      updatedAt: now,
    };
    await persistArtifact(record, `Initial validated ${format.toUpperCase()} artifact generated by NOCTIS-ARTIFACT-001`);
    created.push(record);
  }

  memJobs.set(jobId, {
    jobId,
    status: created.every((a) => a.validation.valid) ? "COMPLETED" : "FAILED",
    artifactIds: created.map((a) => a.id),
    createdAt: now,
  });

  return { jobId, spec, artifacts: created };
}

export async function getStoredArtifactById(id: string): Promise<StoredNoctisArtifact | null> {
  const cleanId = String(id || "").trim();
  if (!cleanId || /[\\/]|\.\./.test(cleanId)) return null;
  if (memArtifacts.has(cleanId)) return memArtifacts.get(cleanId)!;

  if (await ensureArtifactTables()) {
    try {
      const pool = getPool();
      if (pool) {
        const res = await pool.query(`SELECT * FROM noctis_artifacts WHERE id = $1 LIMIT 1`, [cleanId]);
        if (res.rows[0]) {
          const mapped = mapRowToArtifact(res.rows[0] as Record<string, unknown>);
          memArtifacts.set(mapped.id, mapped);
          return mapped;
        }
      }
    } catch {
      /* fallback null */
    }
  }
  return null;
}

export async function listLibraryArtifacts(tenantId = "default", limit = 40): Promise<ArtifactSummary[]> {
  if (await ensureArtifactTables()) {
    try {
      const pool = getPool();
      if (pool) {
        const res = await pool.query(
          `SELECT * FROM noctis_artifacts WHERE tenant_id = $1 ORDER BY updated_at DESC LIMIT $2`,
          [tenantId, Math.min(100, Math.max(1, limit))],
        );
        return res.rows.map((r) => toArtifactSummary(mapRowToArtifact(r as Record<string, unknown>)));
      }
    } catch {
      /* fallback memory */
    }
  }
  return Array.from(memArtifacts.values())
    .filter((a) => a.tenantId === tenantId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, limit)
    .map(toArtifactSummary);
}

export async function getArtifactVersions(id: string): Promise<StoredArtifactVersion[]> {
  if (await ensureArtifactTables()) {
    try {
      const pool = getPool();
      if (pool) {
        const res = await pool.query(
          `SELECT artifact_id, version, format, file_name, size_bytes, sha256, change_note, created_at
           FROM noctis_artifact_versions WHERE artifact_id = $1 ORDER BY version DESC`,
          [id],
        );
        if (res.rows.length > 0) {
          return res.rows.map((r: Record<string, unknown>) => ({
            artifactId: String(r.artifact_id),
            version: Number(r.version),
            format: String(r.format) as ArtifactFileFormat,
            fileName: String(r.file_name),
            sizeBytes: Number(r.size_bytes),
            sha256: String(r.sha256),
            changeNote: String(r.change_note),
            createdAt: new Date(String(r.created_at)).toISOString(),
          }));
        }
      }
    } catch {
      /* fallback memory */
    }
  }
  return memVersions.get(id) || [];
}

/**
 * Edit an existing artifact (rename, update full content, edit ONLY a specific Page N / Slide N,
 * or add branding/logo) while preserving artifact ID and incrementing version history!
 */
export async function editStoredArtifact(
  id: string,
  patch: {
    title?: string;
    content?: string;
    editPageNumber?: number;
    editPageContent?: string;
    logoLabel?: string;
    pageCount?: number;
    brandKitId?: string;
    changeNote?: string;
  },
): Promise<StoredNoctisArtifact | null> {
  const existing = await getStoredArtifactById(id);
  if (!existing) return null;

  const activeBrandKit = patch.brandKitId
    ? await getBrandKitById(patch.brandKitId)
    : await getDefaultBrandKit(existing.tenantId);

  let nextContent = patch.content ?? existing.sourceContent;
  const nextSpec: NoctisArtifactSpec = JSON.parse(JSON.stringify(existing.spec));

  if (patch.title) {
    nextSpec.artifact.title = patch.title.trim();
  }
  if (patch.logoLabel) {
    nextSpec.artifact.logo_label = patch.logoLabel.trim();
  }
  if (patch.pageCount && patch.pageCount > 0) {
    nextSpec.artifact.page_count = patch.pageCount;
    nextSpec.artifact.page_count_mode = "exact";
  }

  // Targeted Page-N editing without touching any other page!
  if (patch.editPageNumber && patch.editPageContent !== undefined) {
    const pageNum = patch.editPageNumber;
    const chunks = nextContent.split(/(?=(?:^|\n)#{1,3}\s*Page\s+\d+\b)/i);
    const targetIdx = chunks.findIndex((c) => new RegExp(`^\\s*#{1,3}\\s*Page\\s+${pageNum}\\b`, "i").test(c));
    if (targetIdx >= 0) {
      chunks[targetIdx] = `## Page ${pageNum}\n\n${patch.editPageContent.trim()}`;
      nextContent = chunks.join("\n\n");
    } else {
      nextContent = `${nextContent}\n\n## Page ${pageNum}\n\n${patch.editPageContent.trim()}`;
    }
  }

  const generated = generateBinaryArtifactForFormat({
    format: existing.format,
    markdown: nextContent,
    spec: nextSpec,
    brandKit: activeBrandKit,
  });
  const validation = validateGeneratedArtifact(generated, nextSpec);
  const now = new Date().toISOString();

  const updated: StoredNoctisArtifact = {
    ...existing,
    title: nextSpec.artifact.title,
    fileName: slugifyFileName(nextSpec.artifact.title, existing.format),
    sizeBytes: validation.sizeBytes,
    sha256: validation.sha256,
    version: existing.version + 1,
    spec: nextSpec,
    sourceContent: nextContent,
    previewText: generated.previewText,
    meta: generated.meta,
    validation,
    binaryBase64: Buffer.from(generated.bytes).toString("base64"),
    updatedAt: now,
  };

  await persistArtifact(
    updated,
    patch.changeNote ||
      (patch.editPageNumber
        ? `Edited Page ${patch.editPageNumber} only (other pages preserved)`
        : patch.logoLabel
          ? `Applied branding logo (${patch.logoLabel})`
          : `Updated artifact to version ${updated.version}`),
  );
  return updated;
}

/**
 * Convert an existing stored artifact to another compatible format (DOCX<->PDF, Report->PPTX,
 * CSV<->XLSX, MD->DOCX/PDF, SVG->PDF, etc.), clearly distinguishing lossless vs. restructured conversions!
 */
export async function convertStoredArtifact(
  id: string,
  targetFormat: ArtifactFileFormat,
  opts?: { slideCount?: number; pageCount?: number; brandKitId?: string },
): Promise<{
  converted: StoredNoctisArtifact;
  conversionType: "LOSSLESS_DATA_EXPORT" | "STRUCTURED_DOCUMENT_RENDER" | "CONTENT_RESTRUCTURING";
} | null> {
  const existing = await getStoredArtifactById(id);
  if (!existing) return null;

  const activeBrandKit = opts?.brandKitId
    ? await getBrandKitById(opts.brandKitId)
    : await getDefaultBrandKit(existing.tenantId);

  const nextSpec: NoctisArtifactSpec = JSON.parse(JSON.stringify(existing.spec));
  nextSpec.artifact.formats = [targetFormat];
  if (opts?.slideCount) nextSpec.artifact.slide_count = opts.slideCount;
  if (opts?.pageCount) {
    nextSpec.artifact.page_count = opts.pageCount;
    nextSpec.artifact.page_count_mode = "exact";
  }

  const csvInput = existing.format === "csv" ? existing.sourceContent : undefined;
  const generated = generateBinaryArtifactForFormat({
    format: targetFormat,
    markdown: existing.sourceContent,
    spec: nextSpec,
    csvInput,
    brandKit: activeBrandKit,
  });
  const validation = validateGeneratedArtifact(generated, nextSpec);
  const now = new Date().toISOString();
  const newId = `ART-${randomUUID().slice(0, 12).toUpperCase()}`;

  const converted: StoredNoctisArtifact = {
    id: newId,
    jobId: existing.jobId,
    tenantId: existing.tenantId,
    userId: existing.userId,
    title: existing.title,
    domain: existing.domain,
    format: targetFormat,
    fileName: generated.fileName,
    mimeType: generated.mimeType,
    sizeBytes: validation.sizeBytes,
    sha256: validation.sha256,
    version: 1,
    spec: nextSpec,
    sourceContent: existing.sourceContent,
    previewText: generated.previewText,
    meta: { ...generated.meta, convertedFromArtifactId: existing.id, convertedFromFormat: existing.format },
    validation,
    binaryBase64: Buffer.from(generated.bytes).toString("base64"),
    sharedToken: null,
    createdAt: now,
    updatedAt: now,
  };

  const conversionType: "LOSSLESS_DATA_EXPORT" | "STRUCTURED_DOCUMENT_RENDER" | "CONTENT_RESTRUCTURING" =
    (existing.format === "csv" && targetFormat === "xlsx") || (existing.format === "xlsx" && targetFormat === "csv")
      ? "LOSSLESS_DATA_EXPORT"
      : (existing.format === "docx" && targetFormat === "pdf") || (existing.format === "md" && (targetFormat === "docx" || targetFormat === "pdf"))
        ? "STRUCTURED_DOCUMENT_RENDER"
        : "CONTENT_RESTRUCTURING";

  await persistArtifact(converted, `Converted from ${existing.format.toUpperCase()} (${existing.id}) -> ${targetFormat.toUpperCase()} (${conversionType})`);
  return { converted, conversionType };
}

export async function configureArtifactShare(id: string): Promise<{ artifactId: string; sharedToken: string; shareUrl: string } | null> {
  const existing = await getStoredArtifactById(id);
  if (!existing) return null;
  const token = existing.sharedToken || `SHR-${randomBytes(8).toString("hex").toUpperCase()}`;
  existing.sharedToken = token;
  existing.updatedAt = new Date().toISOString();
  await persistArtifact(existing, "Configured secure share token");
  return {
    artifactId: existing.id,
    sharedToken: token,
    shareUrl: `/api/artifacts/${encodeURIComponent(existing.id)}/download?share=${token}`,
  };
}

export async function deleteStoredArtifact(id: string): Promise<boolean> {
  memArtifacts.delete(id);
  memVersions.delete(id);
  if (await ensureArtifactTables()) {
    try {
      const pool = getPool();
      if (pool) {
        await pool.query(`DELETE FROM noctis_artifacts WHERE id = $1`, [id]);
        return true;
      }
    } catch {
      return true;
    }
  }
  return true;
}

export function getArtifactJobStatus(jobId: string) {
  return memJobs.get(jobId) || null;
}

/**
 * Extract the most recent artifact ID from conversation history (`<!-- noctis-artifacts:[...] -->`
 * or an explicit `ART-XXXXXXXXXXXX` token in the prompt or prior assistant turns).
 */
export function findPriorArtifactIdFromTurns(
  turns: Array<{ role: string; content: string }>,
  latestPrompt: string,
): string | null {
  const explicitInPrompt = latestPrompt.match(/\b(ART-[A-Z0-9-]{8,24})\b/i);
  if (explicitInPrompt?.[1]) return explicitInPrompt[1].toUpperCase();

  for (let i = turns.length - 1; i >= 0; i--) {
    const t = turns[i];
    if (!t || t.role !== "assistant") continue;
    const stampMatch = t.content.match(/<!--\s*noctis-artifacts:(\[[\s\S]*?\])\s*-->/);
    if (stampMatch?.[1]) {
      try {
        const list = JSON.parse(stampMatch[1]) as Array<{ id?: string }>;
        if (Array.isArray(list) && list[0]?.id) return list[0].id;
      } catch {
        /* ignore malformed stamp */
      }
    }
    const idInTurn = t.content.match(/\b(ART-[A-Z0-9-]{8,24})\b/i);
    if (idInTurn?.[1]) return idInTurn[1].toUpperCase();
  }
  return null;
}

function extractInlineCsvFromPrompt(prompt: string): string | null {
  // Match fenced ```csv ... ``` block or >= 3 consecutive comma-separated lines
  const fenced = prompt.match(/```(?:csv)?\s*\n([\s\S]+?)\n```/i);
  if (fenced?.[1] && fenced[1].includes(",")) return fenced[1].trim();
  const lines = prompt.split(/\r?\n/).map((l) => l.trim());
  const csvLines: string[] = [];
  for (const l of lines) {
    if ((l.match(/,/g) || []).length >= 2 && !/^(convert|create|generate|make)\b/i.test(l)) {
      csvLines.push(l);
    } else if (csvLines.length >= 2) {
      break;
    }
  }
  return csvLines.length >= 2 ? csvLines.join("\n") : null;
}

/**
 * Conversational Artifact Follow-Up & Inline CSV-to-Excel Engine (NOCTIS-ARTIFACT-001).
 * Handles natural-language edits, branding updates, page reductions, format conversions on
 * existing conversation artifacts (preserving artifact identity & version history!), plus
 * instant inline CSV-to-Excel Dashboard conversion.
 */
export async function tryHandleConversationalArtifactFollowUp(params: {
  turns: Array<{ role: string; content: string }>;
  latestPrompt: string;
  tenantId?: string;
  brandKitId?: string;
}): Promise<{
  handled: boolean;
  replyText: string;
  artifacts: ArtifactSummary[];
} | null> {
  const q = params.latestPrompt.trim();
  const tenantId = params.tenantId || "default";

  // 0. Natural-language Brand Kit creation/update ("Save my brand kit: Acme Security, primary #0f172a, accent #10b981, font Georgia")
  const brandInstruction = parseNaturalBrandKitInstruction(q);
  if (brandInstruction) {
    const saved = await upsertBrandKit({ ...brandInstruction, tenantId });
    const reply = [
      `# Custom Brand Kit Saved & Set as Default (\`NOCTIS-ARTIFACT-BRAND-002\`)`,
      "",
      `Your persistent Brand Kit **${saved.name}** (\`${saved.id}\`) is now saved and will automatically style all future **Word (.docx)**, **PDF**, **PowerPoint (.pptx)**, **Excel (.xlsx)**, **HTML5**, and **SVG** deliverables.`,
      "",
      `| Setting | Saved Value |`,
      `| :--- | :--- |`,
      `| **Brand Kit ID** | \`${saved.id}\` |`,
      `| **Organization** | ${saved.organizationName} |`,
      `| **Primary Color** | \`${saved.primaryColor}\` |`,
      `| **Accent Color** | \`${saved.accentColor}\` |`,
      `| **Font Family** | ${saved.fontFamily} |`,
      `| **Logo Text Badge** | ${saved.logoText} |`,
      `| **Footer** | ${saved.footerText} |`,
      "",
      `<!-- noctis-route:{"routeId":"general_chat","label":"Artifact · Brand Kit Manager","confidence":99,"override":false,"targetPanel":"chat"} -->`,
    ].join("\n");
    return { handled: true, replyText: reply, artifacts: [] };
  }

  // 1. Inline CSV dataset -> Excel Dashboard conversion
  if (/\bconvert\b[\s\S]{0,40}\bcsv\b[\s\S]{0,40}\b(?:excel|xlsx|dashboard)\b/i.test(q)) {
    const csvBlock = extractInlineCsvFromPrompt(q);
    if (csvBlock) {
      const { artifacts } = await generateAndStoreArtifacts({
        prompt: q,
        content: csvBlock,
        domain: "DATA_ANALYTICS",
        formats: ["xlsx"],
        tenantId,
        csvInput: csvBlock,
        specOverride: { spreadsheet_kind: "csv_dashboard", include_dashboard: true, include_formulas: true },
      });
      const verified = artifacts.filter((a) => a.validation.valid);
      if (verified.length > 0) {
        const summaries = verified.map(toArtifactSummary);
        const s = summaries[0]!;
        const reply = [
          `# CSV Dataset Converted to Verified Excel Dashboard (\`NOCTIS-ARTIFACT-001\`)`,
          "",
          `Your CSV dataset has been parsed, sanitized against formula injection, and compiled into a multi-worksheet Excel workbook (**Data** + **Dashboard** with live \`COUNTA\` / \`SUM\` / \`AVERAGE\` formulas).`,
          "",
          `| File Name | Format | Validated Structure | Size | SHA-256 | Actions |`,
          `| :--- | :---: | :--- | :---: | :---: | :--- |`,
          `| \`${s.fileName}\` | **XLSX** | ${s.worksheetCount} sheet(s) · ${s.formulaCount} live formula(s) | ${(s.sizeBytes / 1024).toFixed(1)} KB | \`${s.sha256.slice(0, 12)}\` | [Download](${s.downloadUrl}) · [Preview](${s.previewUrl}) |`,
          "",
          `<!-- noctis-artifacts:${JSON.stringify(summaries)} -->`,
          `<!-- noctis-route:{"routeId":"general_chat","label":"Artifact · Document Intelligence","confidence":98,"override":false,"targetPanel":"chat"} -->`,
        ].join("\n");
        return { handled: true, replyText: reply, artifacts: summaries };
      }
    }
  }

  // 2. Follow-up operations targeting a previously generated artifact in this conversation
  const isFollowUpCue =
    /\b(?:previous|existing|last|that|this)\s+(?:report|document|presentation|deck|file|artifact|sermon|spreadsheet)\b|\bedit\s+(?:only\s+)?page\s+\d+\b|\badd\s+(?:my\s+)?(?:company\s+)?logo\b|\bapply\s+(?:my\s+|our\s+)?brand\s+kit\b|\bconvert\s+(?:it|the\s+previous|this)\b|\breduce\s+(?:this|the\s+previous)[\s\S]{0,30}to\s+(?:exactly\s+)?\w+\s+pages?\b|\bART-[A-Z0-9-]{8,24}\b/i.test(
      q,
    );
  if (!isFollowUpCue) return null;

  const priorId = findPriorArtifactIdFromTurns(params.turns, q);
  if (!priorId) return null;
  const existing = await getStoredArtifactById(priorId);
  if (!existing) return null;

  // 2A. Format Conversion ("Convert the previous report into a ten-slide executive presentation")
  const convTargetMatch = q.match(
    /\bconvert\b[\s\S]{0,60}\b(?:to|into)\s+(?:a\s+|an\s+)?(?:\w+[-\s]+){0,3}(pdf|docx|word|powerpoint|pptx|presentation|slides?|excel|xlsx|csv|html|zip)\b/i,
  );
  if (convTargetMatch?.[1]) {
    const rawFmt = convTargetMatch[1].toLowerCase();
    const targetFormat: ArtifactFileFormat =
      rawFmt.includes("powerpoint") || rawFmt.includes("pptx") || rawFmt.includes("presentation") || rawFmt.includes("slide")
        ? "pptx"
        : rawFmt.includes("word") || rawFmt === "docx"
          ? "docx"
          : rawFmt.includes("excel") || rawFmt === "xlsx"
            ? "xlsx"
            : (rawFmt as ArtifactFileFormat);
    const parsedSpec = parseArtifactSpecification(q, existing.domain);
    const convRes = await convertStoredArtifact(existing.id, targetFormat, {
      slideCount: parsedSpec.artifact.slide_count || undefined,
      pageCount: parsedSpec.artifact.page_count || undefined,
    });
    if (convRes && convRes.converted.validation.valid) {
      const s = toArtifactSummary(convRes.converted);
      const reply = [
        `# Artifact Converted Successfully (\`NOCTIS-ARTIFACT-001\`)`,
        "",
        `Converted **${existing.fileName}** (\`${existing.id}\`) into **${s.fileName}** (\`${s.id}\`) via \`${convRes.conversionType}\`.`,
        "",
        `| File Name | Format | Validated Structure | Size | SHA-256 | Actions |`,
        `| :--- | :---: | :--- | :---: | :---: | :--- |`,
        `| \`${s.fileName}\` | **${s.format.toUpperCase()}** | ${s.slideCount ? `${s.slideCount} slide(s)` : s.pageCount ? `${s.pageCount} page(s)` : "Verified"} | ${(s.sizeBytes / 1024).toFixed(1)} KB | \`${s.sha256.slice(0, 12)}\` | [Download](${s.downloadUrl}) · [Preview](${s.previewUrl}) |`,
        "",
        `<!-- noctis-artifacts:${JSON.stringify([s])} -->`,
        `<!-- noctis-route:{"routeId":"general_chat","label":"Artifact · Document Intelligence","confidence":98,"override":false,"targetPanel":"chat"} -->`,
      ].join("\n");
      return { handled: true, replyText: reply, artifacts: [s] };
    }
  }

  // 2B. Section-Specific Edit / Branding Logo / Exact Page-Count Reduction (preserves ID & increments version!)
  const pageEditMatch = q.match(/\bedit\s+(?:only\s+)?page\s+(\d+|one|two|three|four|five)\b(?:[:\s,-]+([\s\S]+))?/i);
  const wordToNum: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5 };
  const editPageNum = pageEditMatch?.[1]
    ? (/^\d+$/.test(pageEditMatch[1]) ? Number(pageEditMatch[1]) : wordToNum[pageEditMatch[1].toLowerCase()] || undefined)
    : undefined;
  const logoMatch = q.match(/\badd\s+(?:my\s+)?(?:company\s+)?logo(?:\s+["'“]([^"'”]+)["'”])?/i);
  const applyBrandMatch = /\bapply\s+(?:my\s+|our\s+)?brand\s+kit\b/i.test(q);
  const parsedSpec = parseArtifactSpecification(q, existing.domain);

  if (editPageNum || logoMatch || applyBrandMatch || parsedSpec.artifact.page_count) {
    const updated = await editStoredArtifact(existing.id, {
      ...(editPageNum
        ? {
            editPageNumber: editPageNum,
            editPageContent:
              pageEditMatch?.[2]?.replace(/without\s+changing\s+other\s+pages\.?/i, "").trim() ||
              `Revised Page ${editPageNum} content per user instruction while preserving all other pages verbatim.`,
          }
        : {}),
      ...(logoMatch ? { logoLabel: logoMatch[1]?.trim() || "COMPANY BRAND LOGO" } : {}),
      ...(params.brandKitId ? { brandKitId: params.brandKitId } : {}),
      ...(parsedSpec.artifact.page_count ? { pageCount: parsedSpec.artifact.page_count } : {}),
      changeNote: applyBrandMatch
        ? "Applied custom Brand Kit styling & palette"
        : `Conversational update via chat: ${q.slice(0, 120)}`,
    });
    if (updated && updated.validation.valid) {
      const s = toArtifactSummary(updated);
      const reply = [
        `# Artifact Updated to Version v${updated.version} (\`NOCTIS-ARTIFACT-001\`)`,
        "",
        `Preserved artifact identity \`${updated.id}\` and created verified revision **v${updated.version}** (${editPageNum ? `edited **Page ${editPageNum} only** without altering other pages` : logoMatch ? `applied brand logo badge across slides/headers` : `re-paginated to exact **${s.pageCount} page(s)**`}).`,
        "",
        `| File Name | Version | Format | Validated Structure | Size | SHA-256 | Actions |`,
        `| :--- | :---: | :---: | :--- | :---: | :---: | :--- |`,
        `| \`${s.fileName}\` | **v${s.version}** | **${s.format.toUpperCase()}** | ${s.pageCount ? `${s.pageCount} page(s)` : s.slideCount ? `${s.slideCount} slide(s)` : "Verified"} | ${(s.sizeBytes / 1024).toFixed(1)} KB | \`${s.sha256.slice(0, 12)}\` | [Download](${s.downloadUrl}) · [Preview](${s.previewUrl}) |`,
        "",
        `<!-- noctis-artifacts:${JSON.stringify([s])} -->`,
        `<!-- noctis-route:{"routeId":"general_chat","label":"Artifact · Document Intelligence","confidence":98,"override":false,"targetPanel":"chat"} -->`,
      ].join("\n");
      return { handled: true, replyText: reply, artifacts: [s] };
    }
  }

  return null;
}

/**
 * Universal Post-Synthesis Hook for ALL Noctis Domain Engines (NOCTIS-ARTIFACT-001).
 * Automatically detects downloadable/document/slide/spreadsheet/interactive artifact requests
 * across ANY domain (Bible, Cybersecurity/RMF, Legal, Finance, Health, Science, General),
 * generates & validates the real binary files in PostgreSQL, and attaches verified download links
 * + structured artifact metadata for the desktop Side-by-Side Artifact Workspace.
 */
export async function attachUniversalArtifactsToReply(params: {
  prompt: string;
  replyText: string;
  domainHint?: string;
  tenantId?: string;
  csvInput?: string;
  brandKitId?: string;
}): Promise<{
  text: string;
  artifacts: ArtifactSummary[];
}> {
  const spec = parseArtifactSpecification(params.prompt, params.domainHint);
  if (!spec.shouldGenerateArtifact) {
    return { text: params.replyText, artifacts: [] };
  }

  // Separate trailing route stamp if present so download table renders cleanly above it
  const routeStampRe = /\n?<!--\s*noctis-route:[\s\S]*?-->\s*$/;
  const routeStampMatch = params.replyText.match(routeStampRe);
  const routeStamp = routeStampMatch ? routeStampMatch[0] : "";
  const bodyWithoutStamp = routeStamp ? params.replyText.slice(0, params.replyText.length - routeStamp.length) : params.replyText;

  const { artifacts } = await generateAndStoreArtifacts({
    prompt: params.prompt,
    content: bodyWithoutStamp,
    domain: spec.domain,
    tenantId: params.tenantId || "default",
    csvInput: params.csvInput,
    brandKitId: params.brandKitId,
  });

  // NEVER display a download link unless the corresponding file actually generated AND passed validation!
  const verified = artifacts.filter((a) => a.validation.valid);
  if (verified.length === 0) {
    return { text: params.replyText, artifacts: [] };
  }

  const summaries = verified.map(toArtifactSummary);
  const rows = summaries.map((s) => {
    const metrics = [
      s.pageCount ? `${s.pageCount} page(s)` : "",
      s.slideCount ? `${s.slideCount} slide(s)` : "",
      s.worksheetCount ? `${s.worksheetCount} sheet(s)` : "",
      s.formulaCount ? `${s.formulaCount} live formula(s)` : "",
    ]
      .filter(Boolean)
      .join(" · ") || "Verified";
    const kb = `${(s.sizeBytes / 1024).toFixed(1)} KB`;
    return `| \`${s.fileName}\` | **${s.format.toUpperCase()}** | ${metrics} | ${kb} | \`${s.sha256.slice(0, 12)}\` | [Download](${s.downloadUrl}) · [Preview](${s.previewUrl}) |`;
  });

  const artifactBlock = [
    "",
    "---",
    "### Verified Downloadable Artifacts (`NOCTIS-ARTIFACT-001`)",
    "| File Name | Format | Validated Structure | Size | SHA-256 | Actions |",
    "| :--- | :---: | :--- | :---: | :---: | :--- |",
    ...rows,
    "",
    `<!-- noctis-artifacts:${JSON.stringify(summaries)} -->`,
  ].join("\n");

  return {
    text: `${bodyWithoutStamp}${artifactBlock}${routeStamp}`,
    artifacts: summaries,
  };
}
