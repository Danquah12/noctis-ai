/**
 * Noctis Biblical Knowledge Repository RAG Ingestion Pipeline (NOCTIS-BIBLE-001 Phase C)
 *
 * Ingests public-domain biblical scholarship into strictly separated PostgreSQL tables
 * (never modifying immutable canonical `bible_verses`):
 *   1. bible_dictionaries  — Complete Easton's Bible Dictionary (~3,960 entries)
 *   2. bible_commentaries  — Complete Matthew Henry's Concise Commentary (66 books / 1,189 chapters)
 *
 * Usage:
 *   node --experimental-strip-types scripts/ingest-noctis-bible-rag.ts
 */

import fs from "node:fs";
import path from "node:path";
import pg from "pg";
import { resolveCanonicalBook } from "../src/lib/noctis-bible-canon.ts";

function loadDatabaseUrl(): string {
  for (const file of [".env.bible-rag", ".env.local", ".env"]) {
    const p = path.resolve(process.cwd(), file);
    if (!fs.existsSync(p)) continue;
    for (const line of fs.readFileSync(p, "utf8").split(/\r?\n/)) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (m && !process.env[m[1]!]) {
        process.env[m[1]!] = m[2]!.trim().replace(/^"|"$/g, "");
      }
    }
  }
  const raw =
    process.env.SB_POSTGRES_URL_NON_POOLING ||
    process.env.SB_POSTGRES_URL ||
    process.env.DATABASE_URL ||
    "";
  if (!raw) throw new Error("Missing SB_POSTGRES_URL / DATABASE_URL");
  const u = new URL(raw);
  u.searchParams.delete("sslmode");
  return u.toString();
}

function decodeHtmlEntities(s: string): string {
  return s
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&apos;|&#39;/gi, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const cp = parseInt(hex, 16);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : "";
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const cp = parseInt(dec, 10);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : "";
    });
}

function stripXmlToText(xml: string): string {
  return decodeHtmlEntities(
    xml
      .replace(/<note\b[^>]*>[\s\S]*?<\/note>/gi, " ")
      .replace(/<pb\b[^>]*\/?>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .replace(/\s+([.,;:!?])/g, "$1")
      .trim(),
  );
}

function parseEastonsXml(xml: string): Array<{ id: string; term: string; definition: string }> {
  const entries: Array<{ id: string; term: string; definition: string }> = [];
  const seen = new Set<string>();
  const re = /<term\b[^>]*>([\s\S]*?)<\/term>\s*<def\b[^>]*>([\s\S]*?)<\/def>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(xml)) !== null) {
    const term = stripXmlToText(m[1]!);
    const definition = stripXmlToText(m[2]!);
    if (!term || definition.length < 8) continue;
    const key = term.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    entries.push({
      id: `easton:${key.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80)}`,
      term,
      definition: definition.slice(0, 8000),
    });
  }
  return entries;
}

function parseMatthewHenryConciseXml(
  xml: string,
): Array<{ id: string; bookCode: string; bookName: string; chapter: number; title: string; content: string }> {
  const rows: Array<{ id: string; bookCode: string; bookName: string; chapter: number; title: string; content: string }> = [];
  const div1Re = /<div1\b([^>]*)>([\s\S]*?)<\/div1>/gi;
  let m1: RegExpExecArray | null;
  while ((m1 = div1Re.exec(xml)) !== null) {
    const attrs1 = m1[1]!;
    const body1 = m1[2]!;
    const titleMatch = attrs1.match(/title="([^"]+)"/i);
    if (!titleMatch) continue;
    const rawBookTitle = decodeHtmlEntities(titleMatch[1]!).replace(/^The\s+Book\s+of\s+/i, "").trim();
    const book = resolveCanonicalBook(rawBookTitle);
    if (!book) continue;

    // Book introduction (content before first <div2)
    const firstDiv2 = body1.search(/<div2\b/i);
    if (firstDiv2 > 20) {
      const introText = stripXmlToText(body1.slice(0, firstDiv2));
      if (introText.length >= 40) {
        rows.push({
          id: `mhcc:${book.code}:0`,
          bookCode: book.code,
          bookName: book.name,
          chapter: 0,
          title: `${book.name} — Book Overview (Matthew Henry)`,
          content: introText.slice(0, 12000),
        });
      }
    }

    const div2Re = /<div2\b([^>]*)>([\s\S]*?)<\/div2>/gi;
    let m2: RegExpExecArray | null;
    while ((m2 = div2Re.exec(body1)) !== null) {
      const attrs2 = m2[1]!;
      const body2 = m2[2]!;
      const chTitle = attrs2.match(/title="([^"]+)"/i)?.[1] || "";
      const chNumMatch = chTitle.match(/(\d+)/);
      const chapter = chNumMatch ? parseInt(chNumMatch[1]!, 10) : 0;
      if (!chapter || chapter > book.chapterCount) continue;
      const content = stripXmlToText(body2);
      if (content.length < 30) continue;
      rows.push({
        id: `mhcc:${book.code}:${chapter}`,
        bookCode: book.code,
        bookName: book.name,
        chapter,
        title: `${book.name} Chapter ${chapter} (Matthew Henry Concise Commentary)`,
        content: content.slice(0, 14000),
      });
    }
  }
  return rows;
}

async function batchInsert(
  client: pg.Client,
  table: string,
  columns: string[],
  rows: unknown[][],
  conflictClause: string,
  batchSize = 400,
) {
  for (let i = 0; i < rows.length; i += batchSize) {
    const slice = rows.slice(i, i + batchSize);
    const values: unknown[] = [];
    const placeholders = slice.map((r, rIdx) => {
      const base = rIdx * columns.length;
      r.forEach((v) => values.push(v));
      return `(${columns.map((_, cIdx) => `$${base + cIdx + 1}`).join(",")})`;
    });
    await client.query(
      `INSERT INTO ${table} (${columns.join(",")}) VALUES ${placeholders.join(",")} ${conflictClause}`,
      values,
    );
  }
}

async function main() {
  const client = new pg.Client({ connectionString: loadDatabaseUrl(), ssl: { rejectUnauthorized: false } });
  await client.connect();
  console.log("[NOCTIS-BIBLE-RAG] Connected to Supabase PostgreSQL.");

  await client.query(`
    CREATE TABLE IF NOT EXISTS bible_dictionaries (
      entry_id TEXT PRIMARY KEY,
      source TEXT NOT NULL,
      term TEXT NOT NULL,
      definition TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_bible_dict_term ON bible_dictionaries (lower(term));
    CREATE INDEX IF NOT EXISTS idx_bible_dict_fts
      ON bible_dictionaries USING GIN (to_tsvector('english', term || ' ' || definition));

    CREATE TABLE IF NOT EXISTS bible_commentaries (
      commentary_id TEXT PRIMARY KEY,
      source TEXT NOT NULL,
      book_code TEXT NOT NULL,
      book_name TEXT NOT NULL,
      chapter INTEGER NOT NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_bible_comm_lookup ON bible_commentaries (book_code, chapter);
    CREATE INDEX IF NOT EXISTS idx_bible_comm_fts
      ON bible_commentaries USING GIN (to_tsvector('english', title || ' ' || content));
  `);

  // 1. Easton's Bible Dictionary
  const dictCount = Number((await client.query(`SELECT COUNT(*)::int AS cnt FROM bible_dictionaries`)).rows[0]?.cnt || 0);
  if (dictCount < 3500) {
    const t0 = performance.now();
    const xml = await fetch("https://www.ccel.org/ccel/easton/ebd2.xml").then((r) => r.text());
    const parsed = parseEastonsXml(xml);
    await batchInsert(
      client,
      "bible_dictionaries",
      ["entry_id", "source", "term", "definition"],
      parsed.map((e) => [e.id, "Easton's Bible Dictionary (1897, Public Domain)", e.term, e.definition]),
      "ON CONFLICT (entry_id) DO NOTHING",
      400,
    );
    console.log(`[NOCTIS-BIBLE-RAG] Ingested ${parsed.length} Easton's Bible Dictionary entries in ${Math.round(performance.now() - t0)} ms.`);
  } else {
    console.log(`[NOCTIS-BIBLE-RAG] bible_dictionaries already populated (${dictCount} rows).`);
  }

  // 2. Matthew Henry's Concise Commentary
  const commCount = Number((await client.query(`SELECT COUNT(*)::int AS cnt FROM bible_commentaries`)).rows[0]?.cnt || 0);
  if (commCount < 1100) {
    const t0 = performance.now();
    const xml = await fetch("https://www.ccel.org/ccel/henry/mhcc.xml").then((r) => r.text());
    const parsed = parseMatthewHenryConciseXml(xml);
    await batchInsert(
      client,
      "bible_commentaries",
      ["commentary_id", "source", "book_code", "book_name", "chapter", "title", "content"],
      parsed.map((c) => [
        c.id,
        "Matthew Henry's Concise Commentary (Public Domain)",
        c.bookCode,
        c.bookName,
        c.chapter,
        c.title,
        c.content,
      ]),
      "ON CONFLICT (commentary_id) DO NOTHING",
      150,
    );
    console.log(`[NOCTIS-BIBLE-RAG] Ingested ${parsed.length} Matthew Henry Commentary chapters/intros in ${Math.round(performance.now() - t0)} ms.`);
  } else {
    console.log(`[NOCTIS-BIBLE-RAG] bible_commentaries already populated (${commCount} rows).`);
  }

  const audit = await client.query(`
    SELECT 'bible_dictionaries' AS tbl, COUNT(*)::int AS cnt FROM bible_dictionaries
    UNION ALL SELECT 'bible_commentaries', COUNT(*)::int FROM bible_commentaries
  `);
  console.table(audit.rows);
  await client.end();
}

main().catch((err) => {
  console.error("[NOCTIS-BIBLE-RAG] FAILED:", err);
  process.exit(1);
});
