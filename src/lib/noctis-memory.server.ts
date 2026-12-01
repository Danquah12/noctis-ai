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
