/**
 * Noctis Persistent Custom Brand Kits Engine (NOCTIS-ARTIFACT-BRAND-002)
 *
 * PostgreSQL-backed (with seamless in-memory fallback) Brand Kit storage per tenant/user:
 *   - Organization name, tagline, footer text, logo text badge & optional uploaded PNG logo
 *   - Custom hex palette (primary, accent, surface, text) & typography preset
 *   - Automatically applied across PDF, DOCX, PPTX, XLSX, HTML5 & SVG artifact generators
 *   - Supports both REST CRUD (/api/artifacts/brand-kits) and natural-language chat creation
 */

import { randomUUID } from "node:crypto";
import pg from "pg";

export interface NoctisBrandKit {
  id: string;
  tenantId: string;
  name: string;
  organizationName: string;
  tagline: string;
  primaryColor: string; // #RRGGBB
  accentColor: string; // #RRGGBB
  surfaceColor: string; // #RRGGBB
  textColor: string; // #RRGGBB
  fontFamily: string;
  logoText: string;
  logoBase64Png: string | null;
  footerText: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UpsertBrandKitInput {
  id?: string;
  tenantId?: string;
  name: string;
  organizationName?: string;
  tagline?: string;
  primaryColor?: string;
  accentColor?: string;
  surfaceColor?: string;
  textColor?: string;
  fontFamily?: string;
  logoText?: string;
  logoBase64Png?: string | null;
  footerText?: string;
  isDefault?: boolean;
}

const MAX_LOGO_BYTES = 512 * 1024; // 512 KB PNG safety cap
const memBrandKits = new Map<string, NoctisBrandKit>();

let pgPool: pg.Pool | null = null;
let brandTableReady = false;

function resolveBrandDbUrl(): string {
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
  const url = resolveBrandDbUrl();
  if (!url) return null;
  if (!pgPool) {
    pgPool = new pg.Pool({
      connectionString: url,
      max: 2,
      idleTimeoutMillis: 4_000,
      connectionTimeoutMillis: 2_500,
      query_timeout: 3_500,
      allowExitOnIdle: true,
      ssl: /localhost|127\.0\.0\.1/.test(url) ? undefined : { rejectUnauthorized: false },
    });
  }
  return pgPool;
}

async function ensureBrandKitTable(): Promise<boolean> {
  if (brandTableReady) return true;
  const pool = getPool();
  if (!pool) return false;
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS noctis_brand_kits (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL DEFAULT 'default',
        name TEXT NOT NULL,
        organization_name TEXT NOT NULL,
        tagline TEXT NOT NULL DEFAULT '',
        primary_color TEXT NOT NULL DEFAULT '#1E3A8A',
        accent_color TEXT NOT NULL DEFAULT '#2563EB',
        surface_color TEXT NOT NULL DEFAULT '#F8FAFC',
        text_color TEXT NOT NULL DEFAULT '#0F172A',
        font_family TEXT NOT NULL DEFAULT 'Calibri',
        logo_text TEXT NOT NULL DEFAULT '',
        logo_base64_png TEXT,
        footer_text TEXT NOT NULL DEFAULT '',
        is_default BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_noctis_brand_kits_tenant ON noctis_brand_kits (tenant_id, is_default, updated_at DESC);
    `);
    brandTableReady = true;
    return true;
  } catch {
    return false;
  }
}

export function normalizeHexColor(input: string | undefined, fallback: string): string {
  const clean = String(input || "").trim().replace(/^#/, "").toUpperCase();
  if (/^[0-9A-F]{6}$/.test(clean)) return `#${clean}`;
  if (/^[0-9A-F]{3}$/.test(clean)) {
    return `#${clean[0]}${clean[0]}${clean[1]}${clean[1]}${clean[2]}${clean[2]}`;
  }
  return fallback;
}

function validatePngBase64(input: string | null | undefined): string | null {
  if (!input || typeof input !== "string") return null;
  const clean = input.replace(/^data:image\/png;base64,/i, "").trim();
  if (!clean) return null;
  try {
    const buf = Buffer.from(clean, "base64");
    if (buf.length < 24 || buf.length > MAX_LOGO_BYTES) return null;
    // Verify PNG magic signature 89 50 4E 47 0D 0A 1A 0A
    if (
      buf[0] !== 0x89 ||
      buf[1] !== 0x50 ||
      buf[2] !== 0x4e ||
      buf[3] !== 0x47 ||
      buf[4] !== 0x0d ||
      buf[5] !== 0x0a ||
      buf[6] !== 0x1a ||
      buf[7] !== 0x0a
    ) {
      return null;
    }
    return clean;
  } catch {
    return null;
  }
}

function mapRowToBrandKit(row: Record<string, unknown>): NoctisBrandKit {
  return {
    id: String(row.id),
    tenantId: String(row.tenant_id || "default"),
    name: String(row.name),
    organizationName: String(row.organization_name),
    tagline: String(row.tagline || ""),
    primaryColor: String(row.primary_color || "#1E3A8A"),
    accentColor: String(row.accent_color || "#2563EB"),
    surfaceColor: String(row.surface_color || "#F8FAFC"),
    textColor: String(row.text_color || "#0F172A"),
    fontFamily: String(row.font_family || "Calibri"),
    logoText: String(row.logo_text || row.organization_name || ""),
    logoBase64Png: row.logo_base64_png ? String(row.logo_base64_png) : null,
    footerText: String(row.footer_text || ""),
    isDefault: Boolean(row.is_default),
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at || new Date().toISOString()),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at || new Date().toISOString()),
  };
}

export async function upsertBrandKit(input: UpsertBrandKitInput): Promise<NoctisBrandKit> {
  const tenantId = (input.tenantId || "default").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 48) || "default";
  const now = new Date().toISOString();
  const existing = input.id ? await getBrandKitById(input.id) : null;
  const id = existing?.id || input.id || `BRK-${randomUUID().slice(0, 10).toUpperCase()}`;
  const name = String(input.name || input.organizationName || "Custom Brand Kit").trim().slice(0, 80);
  const organizationName = String(input.organizationName || name).trim().slice(0, 100);
  const allowedFonts = new Set(["Calibri", "Georgia", "Arial", "Helvetica", "Times New Roman", "Segoe UI"]);
  const rawFont = String(input.fontFamily || existing?.fontFamily || "Calibri").trim();
  const fontFamily = allowedFonts.has(rawFont) ? rawFont : "Calibri";

  const record: NoctisBrandKit = {
    id,
    tenantId,
    name,
    organizationName,
    tagline: String(input.tagline ?? existing?.tagline ?? "").trim().slice(0, 140),
    primaryColor: normalizeHexColor(input.primaryColor, existing?.primaryColor || "#1E3A8A"),
    accentColor: normalizeHexColor(input.accentColor, existing?.accentColor || "#2563EB"),
    surfaceColor: normalizeHexColor(input.surfaceColor, existing?.surfaceColor || "#F8FAFC"),
    textColor: normalizeHexColor(input.textColor, existing?.textColor || "#0F172A"),
    fontFamily,
    logoText: String(input.logoText ?? existing?.logoText ?? organizationName).trim().slice(0, 60),
    logoBase64Png:
      input.logoBase64Png !== undefined
        ? validatePngBase64(input.logoBase64Png)
        : existing?.logoBase64Png || null,
    footerText: String(input.footerText ?? existing?.footerText ?? `${organizationName}  |  Powered by NOCTIS-ARTIFACT-002`).trim().slice(0, 140),
    isDefault: input.isDefault ?? existing?.isDefault ?? true,
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  };

  if (record.isDefault) {
    for (const kit of memBrandKits.values()) {
      if (kit.tenantId === tenantId && kit.id !== record.id) {
        kit.isDefault = false;
      }
    }
  }
  memBrandKits.set(record.id, record);

  if (await ensureBrandKitTable()) {
    try {
      const pool = getPool();
      if (pool) {
        if (record.isDefault) {
          await pool.query(`UPDATE noctis_brand_kits SET is_default = FALSE WHERE tenant_id = $1 AND id <> $2`, [tenantId, record.id]);
        }
        await pool.query(
          `INSERT INTO noctis_brand_kits (
             id, tenant_id, name, organization_name, tagline, primary_color, accent_color, surface_color,
             text_color, font_family, logo_text, logo_base64_png, footer_text, is_default, created_at, updated_at
           ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
           ON CONFLICT (id) DO UPDATE SET
             name = EXCLUDED.name,
             organization_name = EXCLUDED.organization_name,
             tagline = EXCLUDED.tagline,
             primary_color = EXCLUDED.primary_color,
             accent_color = EXCLUDED.accent_color,
             surface_color = EXCLUDED.surface_color,
             text_color = EXCLUDED.text_color,
             font_family = EXCLUDED.font_family,
             logo_text = EXCLUDED.logo_text,
             logo_base64_png = EXCLUDED.logo_base64_png,
             footer_text = EXCLUDED.footer_text,
             is_default = EXCLUDED.is_default,
             updated_at = EXCLUDED.updated_at`,
          [
            record.id,
            record.tenantId,
            record.name,
            record.organizationName,
            record.tagline,
            record.primaryColor,
            record.accentColor,
            record.surfaceColor,
            record.textColor,
            record.fontFamily,
            record.logoText,
            record.logoBase64Png,
            record.footerText,
            record.isDefault,
            record.createdAt,
            record.updatedAt,
          ],
        );
      }
    } catch {
      /* in-memory cache still holds brand kit */
    }
  }

  return record;
}

export async function getBrandKitById(id: string): Promise<NoctisBrandKit | null> {
  const clean = String(id || "").trim();
  if (!clean) return null;
  if (memBrandKits.has(clean)) return memBrandKits.get(clean)!;
  if (await ensureBrandKitTable()) {
    try {
      const pool = getPool();
      if (pool) {
        const res = await pool.query(`SELECT * FROM noctis_brand_kits WHERE id = $1 LIMIT 1`, [clean]);
        if (res.rows[0]) {
          const kit = mapRowToBrandKit(res.rows[0] as Record<string, unknown>);
          memBrandKits.set(kit.id, kit);
          return kit;
        }
      }
    } catch {
      /* ignore */
    }
  }
  return null;
}

export async function listBrandKits(tenantId = "default"): Promise<NoctisBrandKit[]> {
  if (await ensureBrandKitTable()) {
    try {
      const pool = getPool();
      if (pool) {
        const res = await pool.query(
          `SELECT * FROM noctis_brand_kits WHERE tenant_id = $1 ORDER BY is_default DESC, updated_at DESC LIMIT 30`,
          [tenantId],
        );
        const mapped = res.rows.map((r) => mapRowToBrandKit(r as Record<string, unknown>));
        for (const k of mapped) memBrandKits.set(k.id, k);
        return mapped;
      }
    } catch {
      /* fallback memory */
    }
  }
  return Array.from(memBrandKits.values())
    .filter((k) => k.tenantId === tenantId)
    .sort((a, b) => Number(b.isDefault) - Number(a.isDefault) || b.updatedAt.localeCompare(a.updatedAt));
}

export async function getDefaultBrandKit(tenantId = "default"): Promise<NoctisBrandKit | null> {
  const kits = await listBrandKits(tenantId);
  return kits.find((k) => k.isDefault) || kits[0] || null;
}

export async function deleteBrandKit(id: string, tenantId = "default"): Promise<boolean> {
  const existed = memBrandKits.delete(id);
  if (await ensureBrandKitTable()) {
    try {
      const pool = getPool();
      if (pool) {
        const res = await pool.query(`DELETE FROM noctis_brand_kits WHERE id = $1 AND tenant_id = $2`, [id, tenantId]);
        return (res.rowCount || 0) > 0 || existed;
      }
    } catch {
      /* ignore */
    }
  }
  return existed;
}

/**
 * Parse natural-language chat commands like:
 *   "Save my brand kit: Acme Cybersecurity, primary #0f172a, accent #10b981, font Georgia, tagline Zero-Trust Defense"
 */
export function parseNaturalBrandKitInstruction(prompt: string): UpsertBrandKitInput | null {
  const q = String(prompt || "").trim();
  if (!/\b(?:save|create|set|update)\s+(?:my\s+|our\s+)?brand\s+kit\b/i.test(q)) return null;

  const primary = q.match(/\bprimary(?:\s+color)?\s*[:=]?\s*(#[0-9a-f]{3,6})\b/i)?.[1];
  const accent = q.match(/\baccent(?:\s+color)?\s*[:=]?\s*(#[0-9a-f]{3,6})\b/i)?.[1];
  const surface = q.match(/\bsurface(?:\s+color)?\s*[:=]?\s*(#[0-9a-f]{3,6})\b/i)?.[1];
  const font = q.match(/\bfont(?:\s+family)?\s*[:=]?\s*(Calibri|Georgia|Arial|Helvetica|Times New Roman|Segoe UI)\b/i)?.[1];
  const tagline = q.match(/\btagline\s*[:=]?\s*["'“]?([^"',;\n”]+)["'”]?/i)?.[1]?.trim();
  const logoText = q.match(/\blogo(?:\s+text)?\s*[:=]?\s*["'“]?([^"',;\n”]+)["'”]?/i)?.[1]?.trim();
  const footerText = q.match(/\bfooter\s*[:=]?\s*["'“]?([^"',;\n”]+)["'”]?/i)?.[1]?.trim();

  const nameMatch =
    q.match(/\bbrand\s+kit\s*[:\-–]\s*["'“]?([^"',;\n”]+?)["'”]?(?=,|\bprimary\b|\baccent\b|\bfont\b|\btagline\b|$)/i) ||
    q.match(/\bbrand\s+kit\s+(?:for|named)\s+["'“]?([^"',;\n”]+?)["'”]?(?=,|\bprimary\b|\baccent\b|\bfont\b|\btagline\b|$)/i);
  const name = nameMatch?.[1]?.trim() || "Custom Brand Kit";

  return {
    name,
    organizationName: name,
    primaryColor: primary,
    accentColor: accent,
    surfaceColor: surface,
    fontFamily: font,
    tagline,
    logoText: logoText || name,
    footerText,
    isDefault: true,
  };
}
