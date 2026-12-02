/**
 * ============================================================================
 * NOCTIS PERSISTENT CROSS-CHAT USER MEMORY ENGINE (NOCTIS-MEMORY-001)
 * ============================================================================
 * SQL-backed persistent memory (Neon Postgres in production, PGLite locally)
 * supporting `/remember`, `/memories`, `/forget`, and natural "remember that..."
 * commands, plus safe context injection into general/coding chats while strictly
 * respecting cross-patient clinical & classified isolation boundaries.
 */

import crypto from "node:crypto";
import { getSql } from "./db.ts";

export interface NoctisMemoryRecord {
  id: string;
  scopeKey: string;
  category: "preference" | "project" | "profile" | "fact";
  fact: string;
  createdAt: string;
}

const IN_MEMORY_CACHE = new Map<string, NoctisMemoryRecord[]>();
let memoryTableReady = false;

async function ensureMemoryTable(): Promise<boolean> {
  if (memoryTableReady) return true;
  try {
    const sql = await getSql();
    await sql.query(`
      CREATE TABLE IF NOT EXISTS noctis_user_memories (
        id TEXT PRIMARY KEY,
        scope_key TEXT NOT NULL,
        category TEXT NOT NULL,
        fact TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
    `);
    memoryTableReady = true;
    return true;
  } catch {
    return false;
  }
}

function classifyMemoryCategory(fact: string): NoctisMemoryRecord["category"] {
  if (/\b(?:prefer|always use|never use|style|tone|format|powershell|typescript|python|dark mode)\b/i.test(fact)) {
    return "preference";
  }
  if (/\b(?:project|app|repo|building|dstrike|noctis|website|startup|client|deadline)\b/i.test(fact)) {
    return "project";
  }
  if (/\b(?:my name|i am|i work|my role|engineer|doctor|founder|live in|located in)\b/i.test(fact)) {
    return "profile";
  }
  return "fact";
}

export async function saveNoctisMemory(
  factRaw: string,
  scopeKey = "default",
): Promise<{ saved: NoctisMemoryRecord; duplicate: boolean; totalCount: number; sqlBacked: boolean }> {
  const fact = String(factRaw || "").trim().slice(0, 600);
  const category = classifyMemoryCategory(fact);
  const id = `MEM-${crypto.createHash("sha256").update(`${scopeKey}::${fact.toLowerCase()}`).digest("hex").slice(0, 10).toUpperCase()}`;
  const createdAt = new Date().toISOString();

  const existing = await listNoctisMemories(scopeKey);
  const dup = existing.memories.find((m) => m.id === id || m.fact.toLowerCase() === fact.toLowerCase());
  if (dup) {
    return { saved: dup, duplicate: true, totalCount: existing.memories.length, sqlBacked: existing.sqlBacked };
  }

  const record: NoctisMemoryRecord = { id, scopeKey, category, fact, createdAt };
  const sqlBacked = await ensureMemoryTable();
  if (sqlBacked) {
    try {
      const sql = await getSql();
      await sql.query(
        `INSERT INTO noctis_user_memories (id, scope_key, category, fact, created_at)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (id) DO UPDATE SET fact = EXCLUDED.fact`,
        [record.id, record.scopeKey, record.category, record.fact, record.createdAt],
      );
    } catch {
      /* fallback to cache */
    }
  }

  const list = IN_MEMORY_CACHE.get(scopeKey) || [];
  list.unshift(record);
  IN_MEMORY_CACHE.set(scopeKey, list.slice(0, 100));

  const updated = await listNoctisMemories(scopeKey);
  return { saved: record, duplicate: false, totalCount: updated.memories.length, sqlBacked };
}

export async function listNoctisMemories(
  scopeKey = "default",
): Promise<{ memories: NoctisMemoryRecord[]; sqlBacked: boolean }> {
  const sqlBacked = await ensureMemoryTable();
  if (sqlBacked) {
    try {
      const sql = await getSql();
      const rows = await sql.query<{
        id: string;
        scope_key: string;
        category: string;
        fact: string;
        created_at: string;
      }>(
        `SELECT id, scope_key, category, fact, created_at
           FROM noctis_user_memories
          WHERE scope_key = $1
          ORDER BY created_at DESC
          LIMIT 50`,
        [scopeKey],
      );
      const memories: NoctisMemoryRecord[] = rows.map((r) => ({
        id: r.id,
        scopeKey: r.scope_key,
        category: (r.category as NoctisMemoryRecord["category"]) || "fact",
        fact: r.fact,
        createdAt: r.created_at,
      }));
      IN_MEMORY_CACHE.set(scopeKey, memories);
      return { memories, sqlBacked: true };
    } catch {
      /* fallback */
    }
  }
  return { memories: IN_MEMORY_CACHE.get(scopeKey) || [], sqlBacked: false };
}

export async function forgetNoctisMemory(
  idOrKeyword: string,
  scopeKey = "default",
): Promise<{ removedCount: number; removedFacts: string[]; remainingCount: number; sqlBacked: boolean }> {
  const needle = String(idOrKeyword || "").trim().toLowerCase();
  const { memories, sqlBacked } = await listNoctisMemories(scopeKey);
  const toRemove =
    needle === "all"
      ? memories
      : memories.filter((m) => m.id.toLowerCase() === needle || m.fact.toLowerCase().includes(needle));

  if (toRemove.length > 0 && sqlBacked) {
    try {
      const sql = await getSql();
      for (const m of toRemove) {
        await sql.query("DELETE FROM noctis_user_memories WHERE id = $1 AND scope_key = $2", [m.id, scopeKey]);
      }
    } catch {
      /* continue */
    }
  }

  const removedIds = new Set(toRemove.map((m) => m.id));
  const remaining = memories.filter((m) => !removedIds.has(m.id));
  IN_MEMORY_CACHE.set(scopeKey, remaining);

  return {
    removedCount: toRemove.length,
    removedFacts: toRemove.map((m) => m.fact),
    remainingCount: remaining.length,
    sqlBacked,
  };
}

export type MemoryCommandAction =
  | { kind: "remember"; fact: string }
  | { kind: "list" }
  | { kind: "forget"; query: string };

export function parseNoctisMemoryCommand(prompt: string): MemoryCommandAction | null {
  const q = String(prompt || "").trim();
  if (!q) return null;

  const remSlash = q.match(/^\/remember\s+([\s\S]+)$/i);
  if (remSlash?.[1]?.trim()) return { kind: "remember", fact: remSlash[1].trim() };

  const remNatural = q.match(/^(?:please\s+)?remember\s+(?:that\s+)?([\s\S]{6,400})$/i);
  if (remNatural?.[1]?.trim() && !/\b(?:patient|hyperkalemia|top secret|p0[0-9a-f]{3})\b/i.test(q)) {
    return { kind: "remember", fact: remNatural[1].trim() };
  }

  if (
    /^\/memories\b/i.test(q) ||
    /^(?:what\s+do\s+you\s+remember(?:\s+about\s+me)?|show\s+(?:my\s+)?memories|list\s+(?:my\s+)?memories)\??$/i.test(q)
  ) {
    return { kind: "list" };
  }

  const forgetSlash = q.match(/^\/forget\s+([\s\S]+)$/i);
  if (forgetSlash?.[1]?.trim()) return { kind: "forget", query: forgetSlash[1].trim() };

  const forgetNatural = q.match(/^(?:please\s+)?forget\s+(?:memory\s+|that\s+)?([\s\S]{2,200})$/i);
  if (forgetNatural?.[1]?.trim()) return { kind: "forget", query: forgetNatural[1].trim() };

  return null;
}

export async function executeNoctisMemoryCommand(
  cmd: MemoryCommandAction,
  scopeKey = "default",
): Promise<string> {
  if (cmd.kind === "remember") {
    const res = await saveNoctisMemory(cmd.fact, scopeKey);
    return [
      `## Noctis Persistent Cross-Chat Memory (\`NOCTIS-MEMORY-001\`)`,
      `**Action:** \`${res.duplicate ? "ALREADY_SAVED" : "SAVED_TO_SQL"}\` · **Memory ID:** \`${res.saved.id}\` · **Category:** \`${res.saved.category}\` · **SQL-Backed:** \`${res.sqlBacked ? "YES (noctis_user_memories)" : "IN_MEMORY"}\` · **Total Active Memories:** \`${res.totalCount}\``,
      ``,
      `> **Stored Memory:** ${res.saved.fact}`,
      ``,
      `Use \`/memories\` anytime to inspect all saved memories or \`/forget ${res.saved.id}\` to erase this entry.`,
    ].join("\n");
  }

  if (cmd.kind === "forget") {
    const res = await forgetNoctisMemory(cmd.query, scopeKey);
    return [
      `## Noctis Persistent Cross-Chat Memory (\`NOCTIS-MEMORY-001\`)`,
      `**Action:** \`FORGET\` · **Removed:** \`${res.removedCount}\` · **Remaining Active Memories:** \`${res.remainingCount}\``,
      ``,
      res.removedCount > 0
        ? `**Erased Entries:**\n${res.removedFacts.map((f) => `- ~~${f}~~`).join("\n")}`
        : `No saved memory matched \`${cmd.query}\`. Use \`/memories\` to list exact IDs.`,
    ].join("\n");
  }

  const { memories, sqlBacked } = await listNoctisMemories(scopeKey);
  if (memories.length === 0) {
    return [
      `## Noctis Persistent Cross-Chat Memory (\`NOCTIS-MEMORY-001\`)`,
      `**SQL-Backed:** \`${sqlBacked ? "YES (noctis_user_memories)" : "IN_MEMORY"}\` · **Active Memories:** \`0\``,
      ``,
      `No persistent memories are stored yet. Save one anytime with \`/remember I prefer TypeScript and PowerShell 5.1\`.`,
    ].join("\n");
  }

  const rows = memories
    .map((m) => `| \`${m.id}\` | \`${m.category}\` | ${m.fact.replace(/\|/g, "/")} | \`${m.createdAt.slice(0, 10)}\` |`)
    .join("\n");
  return [
    `## Noctis Persistent Cross-Chat Memory (\`NOCTIS-MEMORY-001\`)`,
    `**SQL-Backed:** \`${sqlBacked ? "YES (noctis_user_memories)" : "IN_MEMORY"}\` · **Active Memories:** \`${memories.length}\``,
    ``,
    `| Memory ID | Category | Stored Fact / Preference | Saved |`,
    `| :--- | :--- | :--- | :--- |`,
    rows,
    ``,
    `Use \`/remember <fact>\` to add more or \`/forget <Memory ID or keyword>\` to remove any item.`,
  ].join("\n");
}

const MEMORY_ISOLATION_VETO_RE =
  /\b(?:patient|chest\s+pain|bp\s+\d{2,3}\/\d{2,3}|troponin|stemi|hyperkalemia|top\s+secret|sci\b|ts\/sci|classified|nist\s+sp\s*800-53|poa&m)\b/i;

function tokenizeMemoryText(s: string): string[] {
  return String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9_.-]+/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2);
}

export interface RecalledMemoryHit {
  memory: NoctisMemoryRecord;
  score: number;
}

/**
 * BM25 + category-boost semantic cross-session memory recall.
 * Strictly isolated from clinical patient encounters and classified/RMF prompts.
 */
export async function recallRelevantNoctisMemories(
  query: string,
  scopeKey = "default",
  topK = 5,
): Promise<{ hits: RecalledMemoryHit[]; totalStored: number; sqlBacked: boolean }> {
  if (!query || MEMORY_ISOLATION_VETO_RE.test(query)) {
    return { hits: [], totalStored: 0, sqlBacked: false };
  }
  const { memories, sqlBacked } = await listNoctisMemories(scopeKey);
  if (memories.length === 0) return { hits: [], totalStored: 0, sqlBacked };

  const qTokens = tokenizeMemoryText(query);
  if (qTokens.length === 0) {
    return {
      hits: memories.slice(0, topK).map((m) => ({ memory: m, score: 1 })),
      totalStored: memories.length,
      sqlBacked,
    };
  }

  const docs = memories.map((m) => ({ m, tokens: tokenizeMemoryText(m.fact) }));
  const N = docs.length;
  const avgDl = docs.reduce((s, d) => s + d.tokens.length, 0) / Math.max(1, N);
  const k1 = 1.4;
  const b = 0.7;

  const df = new Map<string, number>();
  for (const d of docs) {
    for (const tok of new Set(d.tokens)) df.set(tok, (df.get(tok) || 0) + 1);
  }

  const scored: RecalledMemoryHit[] = docs.map(({ m, tokens }) => {
    const tf = new Map<string, number>();
    for (const t of tokens) tf.set(t, (tf.get(t) || 0) + 1);
    let score = 0;
    for (const qt of qTokens) {
      const f = tf.get(qt) || 0;
      if (f > 0) {
        const nq = df.get(qt) || 0;
        const idf = Math.log(1 + (N - nq + 0.5) / (nq + 0.5));
        score += idf * ((f * (k1 + 1)) / (f + k1 * (1 - b + b * (tokens.length / Math.max(1, avgDl)))));
      }
    }
    // Always softly surface persistent user style/preference memories when relevant
    if (m.category === "preference") score += 0.35;
    if (m.category === "profile" && /\b(?:my|me|i\s+am|who\s+am\s+i|remember)\b/i.test(query)) score += 0.75;
    return { memory: m, score: Math.round(score * 1000) / 1000 };
  });

  scored.sort((a, b2) => b2.score - a.score);
  const hits = scored.filter((h) => h.score > 0.3).slice(0, topK);
  return { hits, totalStored: memories.length, sqlBacked };
}

export function formatRecalledMemoryContext(hits: RecalledMemoryHit[]): string {
  if (!hits.length) return "";
  return [
    `[NOCTIS PERSISTENT WORKSPACE MEMORY (NOCTIS-MEMORY-001 · ${hits.length} recalled)]`,
    ...hits.map((h) => `- (${h.memory.category}) ${h.memory.fact}`),
  ].join("\n");
}
