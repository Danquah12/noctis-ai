/**
 * Noctis Deterministic PostgreSQL Bible Retrieval, Lexicon & Knowledge Graph Engine (NOCTIS-BIBLE-001)
 *
 * Queries the authoritative Supabase PostgreSQL tables:
 *   - bible_books            (66 books, 1,189 chapters, 31,102 verses)
 *   - bible_verses           (KJV + ASV + WEB immutable public-domain verses + GIN FTS)
 *   - bible_cross_references (OpenBible / Treasury of Scripture Knowledge ranked links)
 *   - bible_strongs          (Strong's Hebrew & Greek Lexicons)
 *   - bible_graph_edges      (10-relation Biblical Knowledge Graph)
 */

import pg from "pg";
import type { PublicDomainTranslation } from "./noctis-bible-canon.ts";

export interface DbBibleVerse {
  verse_id: string;
  testament: string;
  book: string;
  book_code: string;
  book_number: number;
  chapter: number;
  verse: number;
  translation: PublicDomainTranslation;
  text: string;
}

export interface DbCrossReference {
  to_ref: string;
  votes: number;
}

export interface DbStrongsEntry {
  strongs_id: string;
  language: string;
  lemma: string;
  transliteration: string;
  pronunciation: string;
  strongs_def: string;
  kjv_def: string;
}

export interface DbGraphEdge {
  source_node: string;
  source_type: string;
  relation: string;
  target_node: string;
  target_type: string;
  evidence_ref: string;
  notes: string;
}

export interface DbCommentaryEntry {
  commentary_id: string;
  source: string;
  book_code: string;
  book_name: string;
  chapter: number;
  title: string;
  content: string;
}

export interface DbDictionaryEntry {
  entry_id: string;
  source: string;
  term: string;
  definition: string;
}

export interface ScripturePhraseSearchStatus {
  retrievalStatus: "EXACT_MATCH" | "PARTIAL_MATCH" | "NO_MATCH_FOUND" | "RETRIEVAL_UNAVAILABLE";
  dbReachable: boolean;
  searchedPhrase: string;
  exactMatches: DbBibleVerse[];
  relatedMatches: DbBibleVerse[];
}

let cachedPool: pg.Pool | null = null;
let readyPromise: Promise<boolean> | null = null;
let tablesReady = false;

function resolveBibleDbUrl(): string {
  const raw = (
    process.env.SB_POSTGRES_URL ||
    process.env.SB_POSTGRES_URL_NON_POOLING ||
    process.env.DATABASE_URL ||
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

function getBiblePool(): pg.Pool | null {
  if (cachedPool) return cachedPool;
  const url = resolveBibleDbUrl();
  if (!url) return null;
  cachedPool = new pg.Pool({
    connectionString: url,
    max: 2,
    idleTimeoutMillis: 4_000,
    connectionTimeoutMillis: 2_500,
    query_timeout: 4_000,
    allowExitOnIdle: true,
    ssl: { rejectUnauthorized: false },
  });
  return cachedPool;
}

export async function isBibleDbAvailable(): Promise<boolean> {
  if (tablesReady) return true;
  if (readyPromise) return readyPromise;
  const pool = getBiblePool();
  if (!pool) return false;
  readyPromise = (async () => {
    try {
      const res = await pool.query(
        `SELECT COUNT(*)::int AS cnt FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'bible_verses'`,
      );
      tablesReady = Number(res.rows[0]?.cnt || 0) > 0;
      return tablesReady;
    } catch {
      return false;
    } finally {
      if (!tablesReady) readyPromise = null;
    }
  })();
  return readyPromise;
}

export async function getVersesFromDb(
  bookNumber: number,
  chapter: number,
  startVerse: number | null,
  endVerse: number | null,
  translations: PublicDomainTranslation[] = ["KJV", "WEB"],
): Promise<DbBibleVerse[]> {
  if (!(await isBibleDbAvailable())) return [];
  const pool = getBiblePool();
  if (!pool) return [];
  try {
    const params: unknown[] = [bookNumber, chapter, translations];
    let verseClause = "";
    if (startVerse !== null) {
      const effectiveEnd = endVerse ?? startVerse;
      params.push(startVerse, effectiveEnd);
      verseClause = `AND verse >= $4 AND verse <= $5`;
    }
    const res = await pool.query<DbBibleVerse>(
      `SELECT verse_id, testament, book, book_code, book_number, chapter, verse, translation, text
       FROM bible_verses
       WHERE book_number = $1 AND chapter = $2 AND translation = ANY($3::text[])
       ${verseClause}
       ORDER BY translation ASC, chapter ASC, verse ASC`,
      params,
    );
    return res.rows;
  } catch {
    return [];
  }
}

export async function getWholeBookFromDb(
  bookNumber: number,
  translation: PublicDomainTranslation = "KJV",
): Promise<DbBibleVerse[]> {
  if (!(await isBibleDbAvailable())) return [];
  const pool = getBiblePool();
  if (!pool) return [];
  try {
    const res = await pool.query<DbBibleVerse>(
      `SELECT verse_id, testament, book, book_code, book_number, chapter, verse, translation, text
       FROM bible_verses
       WHERE book_number = $1 AND translation = $2
       ORDER BY chapter ASC, verse ASC`,
      [bookNumber, translation],
    );
    return res.rows;
  } catch {
    return [];
  }
}

/**
 * Natural-language & partial-quotation Scripture finder using PostgreSQL GIN full-text search
 * plus direct phrase boost (e.g. "Where does Jesus weep?" -> John 11:35,
 * "Where does it say faith without works is dead?" -> James 2:17, 20, 26).
 */
export async function searchScriptureByPhrase(
  rawQuery: string,
  translation: PublicDomainTranslation = "KJV",
  limit = 8,
): Promise<DbBibleVerse[]> {
  if (!(await isBibleDbAvailable())) return [];
  const pool = getBiblePool();
  if (!pool) return [];

  // Normalize common natural-language question wrappers into clean search terms
  const stripped = rawQuery
    .replace(
      /\b(where\s+(?:in\s+the\s+bible\s+)?(?:does|did|is)\s+(?:it\s+say|the\s+bible\s+say|scripture\s+say)?|what\s+does\s+the\s+bible\s+say\s+about|find\s+(?:the\s+)?(?:verse|scripture|passage)\s+(?:about|where|that\s+says)?|which\s+verse\s+says|quote|verses?\s+(?:on|about)|bible\s+verses?\s+(?:on|about))\b/gi,
      " ",
    )
    .replace(/[?"'.,!;:()]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (stripped.length < 2) return [];

  // Handle well-known morphological/idiomatic phrases seamlessly ("Jesus weep" -> "Jesus wept")
  const normalizedQuery = stripped
    .replace(/\bjesus\s+weep\b/i, "Jesus wept")
    .replace(/\bfaith\s+without\s+works\s+is\s+dead\b/i, "faith without works dead");

  try {
    // 1. Exact phrase / high-rank FTS match on requested translation (and KJV if different)
    const res = await pool.query<DbBibleVerse>(
      `SELECT verse_id, testament, book, book_code, book_number, chapter, verse, translation, text,
              ts_rank_cd(to_tsvector('english', text), websearch_to_tsquery('english', $1)) AS rank
       FROM bible_verses
       WHERE translation = $2
         AND to_tsvector('english', text) @@ websearch_to_tsquery('english', $1)
       ORDER BY
         CASE WHEN lower(text) LIKE '%' || lower($1) || '%' THEN 1 ELSE 0 END DESC,
         rank DESC,
         length(text) ASC
       LIMIT $3`,
      [normalizedQuery, translation, limit],
    );
    if (res.rows.length > 0) return res.rows;

    // 2. Fallback OR-based keyword FTS if all-terms AND query returned 0 rows
    const keywords = normalizedQuery
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !/^(the|and|for|that|with|from|into|have|this|what|does|about|says?)$/i.test(w))
      .slice(0, 6);
    if (keywords.length === 0) return [];
    const orQuery = keywords.join(" OR ");
    const fallback = await pool.query<DbBibleVerse>(
      `SELECT verse_id, testament, book, book_code, book_number, chapter, verse, translation, text,
              ts_rank_cd(to_tsvector('english', text), websearch_to_tsquery('english', $1)) AS rank
       FROM bible_verses
       WHERE translation = $2
         AND to_tsvector('english', text) @@ websearch_to_tsquery('english', $1)
       ORDER BY rank DESC, length(text) ASC
       LIMIT $3`,
      [orQuery, translation, limit],
    );
    return fallback.rows;
  } catch {
    return [];
  }
}

/**
 * Full-status Scripture phrase search across KJV, ASV, and WEB.
 * Explicitly distinguishes a verified negative search (`NO_MATCH_FOUND` with `dbReachable: true`)
 * from database unavailability (`RETRIEVAL_UNAVAILABLE` with `dbReachable: false`).
 */
export async function searchScriptureWithStatus(
  rawPhrase: string,
  translation: PublicDomainTranslation = "KJV",
  limit = 8,
): Promise<ScripturePhraseSearchStatus> {
  const cleanedPhrase = rawPhrase
    .replace(/[?"'“”‘’.,!;:()]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!(await isBibleDbAvailable())) {
    return {
      retrievalStatus: "RETRIEVAL_UNAVAILABLE",
      dbReachable: false,
      searchedPhrase: cleanedPhrase,
      exactMatches: [],
      relatedMatches: [],
    };
  }
  const pool = getBiblePool();
  if (!pool) {
    return {
      retrievalStatus: "RETRIEVAL_UNAVAILABLE",
      dbReachable: false,
      searchedPhrase: cleanedPhrase,
      exactMatches: [],
      relatedMatches: [],
    };
  }

  try {
    // 1. Exact case-insensitive substring check across ALL 3 public-domain translations (93,286 verses)
    const exactRes = cleanedPhrase.length >= 6
      ? await pool.query<DbBibleVerse>(
          `SELECT verse_id, testament, book, book_code, book_number, chapter, verse, translation, text
           FROM bible_verses
           WHERE lower(text) LIKE '%' || lower($1) || '%'
           ORDER BY CASE WHEN translation = $2 THEN 0 ELSE 1 END, book_number ASC, chapter ASC, verse ASC
           LIMIT $3`,
          [cleanedPhrase, translation, limit],
        )
      : { rows: [] as DbBibleVerse[] };

    if (exactRes.rows.length > 0) {
      return {
        retrievalStatus: "EXACT_MATCH",
        dbReachable: true,
        searchedPhrase: cleanedPhrase,
        exactMatches: exactRes.rows,
        relatedMatches: [],
      };
    }

    // 2. Strict all-words FTS check (catches near-exact / morphological matches like "Jesus weep" -> "Jesus wept")
    const normalized = cleanedPhrase
      .replace(/\bjesus\s+weep\b/i, "Jesus wept")
      .replace(/\bfaith\s+without\s+works\s+is\s+dead\b/i, "faith without works dead");

    const allWordsRes = normalized.length >= 3
      ? await pool.query<DbBibleVerse>(
          `SELECT verse_id, testament, book, book_code, book_number, chapter, verse, translation, text
           FROM bible_verses
           WHERE translation = $2
             AND to_tsvector('english', text) @@ websearch_to_tsquery('english', $1)
           ORDER BY ts_rank_cd(to_tsvector('english', text), websearch_to_tsquery('english', $1)) DESC, length(text) ASC
           LIMIT $3`,
          [normalized, translation, limit],
        )
      : { rows: [] as DbBibleVerse[] };

    if (allWordsRes.rows.length > 0) {
      return {
        retrievalStatus: "PARTIAL_MATCH",
        dbReachable: true,
        searchedPhrase: cleanedPhrase,
        exactMatches: [],
        relatedMatches: allWordsRes.rows,
      };
    }

    // 3. Verified negative exact/all-words search: now pull related biblical teachings via concept OR-search
    const stop = /^(the|and|for|that|with|from|into|have|this|what|does|did|about|says?|quote|verse|where|jesus|god|bible|scripture|next|near|there|their|people|person|those|these|your|when|ever|never|will|more|than|with|from)$/i;
    const concepts = cleanedPhrase
      .split(/\s+/)
      .filter((w) => w.length >= 4 && !stop.test(w))
      .slice(0, 6);

    // Expand key conceptual synonyms so related Scripture retrieval stays rich even for non-biblical wording
    const expanded = [...concepts];
    if (concepts.some((c) => /^clean/i.test(c))) expanded.push("cleanse", "pure", "filthiness");
    if (concepts.some((c) => /^godli/i.test(c))) expanded.push("holiness", "godliness");
    if (concepts.some((c) => /^money/i.test(c))) expanded.push("riches", "covetousness");
    if (concepts.some((c) => /^apple/i.test(c))) expanded.push("fruit", "tree");
    if (concepts.some((c) => /^sick/i.test(c))) expanded.push("infirmities", "heal", "affliction");

    const uniqueTerms = Array.from(new Set(expanded)).slice(0, 8);
    let relatedMatches: DbBibleVerse[] = [];
    if (uniqueTerms.length > 0) {
      const relRes = await pool.query<DbBibleVerse>(
        `SELECT verse_id, testament, book, book_code, book_number, chapter, verse, translation, text
         FROM bible_verses
         WHERE translation = $2
           AND to_tsvector('english', text) @@ websearch_to_tsquery('english', $1)
         ORDER BY ts_rank_cd(to_tsvector('english', text), websearch_to_tsquery('english', $1)) DESC, length(text) ASC
         LIMIT $3`,
        [uniqueTerms.join(" OR "), translation, limit],
      );
      relatedMatches = relRes.rows;
    }

    return {
      retrievalStatus: "NO_MATCH_FOUND",
      dbReachable: true,
      searchedPhrase: cleanedPhrase,
      exactMatches: [],
      relatedMatches,
    };
  } catch {
    return {
      retrievalStatus: "RETRIEVAL_UNAVAILABLE",
      dbReachable: false,
      searchedPhrase: cleanedPhrase,
      exactMatches: [],
      relatedMatches: [],
    };
  }
}

export async function getCrossReferencesFromDb(
  bookCode: string,
  chapter: number,
  startVerse: number | null,
  endVerse: number | null,
  limit = 10,
): Promise<DbCrossReference[]> {
  if (!(await isBibleDbAvailable())) return [];
  const pool = getBiblePool();
  if (!pool) return [];
  try {
    const vStart = startVerse ?? 1;
    const vEnd = endVerse ?? (startVerse ?? 6);
    const res = await pool.query<DbCrossReference>(
      `SELECT to_ref, MAX(votes)::int AS votes
       FROM bible_cross_references
       WHERE from_code = $1 AND from_chapter = $2 AND from_verse >= $3 AND from_verse <= $4
       GROUP BY to_ref
       ORDER BY MAX(votes) DESC
       LIMIT $5`,
      [bookCode.toUpperCase(), chapter, vStart, vEnd, limit],
    );
    return res.rows;
  } catch {
    return [];
  }
}

export async function getKnowledgeGraphForPassage(
  canonicalRef: string,
  bookName: string,
  limit = 8,
): Promise<DbGraphEdge[]> {
  if (!(await isBibleDbAvailable())) return [];
  const pool = getBiblePool();
  if (!pool) return [];
  try {
    const chapterPrefix = canonicalRef.split(":")[0] || bookName;
    const requestedVerseMatch = canonicalRef.match(/:(\d+)(?:\s*[-–]\s*(\d+))?/);
    const reqStart = requestedVerseMatch ? Number(requestedVerseMatch[1]) : null;
    const reqEnd = requestedVerseMatch ? Number(requestedVerseMatch[2] || requestedVerseMatch[1]) : null;

    const res = await pool.query<DbGraphEdge>(
      `SELECT source_node, source_type, relation, target_node, target_type, evidence_ref, notes
       FROM bible_graph_edges
       WHERE lower(source_node) LIKE lower($1)
          OR lower(target_node) LIKE lower($1)
          OR lower(evidence_ref) LIKE lower($1)
          OR lower(source_node) = lower($2)
       ORDER BY
         CASE WHEN lower(source_node) LIKE lower($3) OR lower(target_node) LIKE lower($3) THEN 0 ELSE 1 END,
         id ASC
       LIMIT $4`,
      [`%${chapterPrefix}%`, bookName, `%${canonicalRef}%`, limit * 2],
    );

    // Filter out unrelated non-overlapping verse ranges inside the same chapter (e.g., Romans 3:28 MUST NOT match Romans 3:10-18!)
    const filtered = res.rows.filter((edge) => {
      if (reqStart === null) return true;
      const hay = `${edge.source_node} ${edge.target_node} ${edge.evidence_ref}`;
      const sameChapRe = new RegExp(`${chapterPrefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}:(\\d+)(?:\\s*[-–]\\s*(\\d+))?`, "gi");
      const matches = Array.from(hay.matchAll(sameChapRe));
      if (matches.length === 0) return true;
      return matches.some((m) => {
        const s = Number(m[1]);
        const e = Number(m[2] || m[1]);
        return s <= (reqEnd ?? reqStart) && reqStart <= e;
      });
    });

    return filtered.slice(0, limit);
  } catch {
    return [];
  }
}

/**
 * Exact primary-key Strong's ID lookup (`WHERE strongs_id = ANY(...)`) so passage-anchored
 * Hebrew/Greek lexical entries are retrieved verbatim from PostgreSQL without loose English-FTS drift.
 */
export async function lookupStrongsByIds(strongsIds: string[]): Promise<DbStrongsEntry[]> {
  if (!(await isBibleDbAvailable()) || strongsIds.length === 0) return [];
  const pool = getBiblePool();
  if (!pool) return [];
  const cleanIds = Array.from(
    new Set(
      strongsIds
        .map((id) => id.trim().toUpperCase())
        .filter((id) => /^[HG]\d{1,5}$/.test(id)),
    ),
  ).slice(0, 16);
  if (cleanIds.length === 0) return [];
  try {
    const res = await pool.query<DbStrongsEntry>(
      `SELECT strongs_id, language, lemma, transliteration, pronunciation, strongs_def, kjv_def
       FROM bible_strongs
       WHERE strongs_id = ANY($1::text[])`,
      [cleanIds],
    );
    const byId = new Map(res.rows.map((r) => [r.strongs_id.toUpperCase(), r]));
    return cleanIds.map((id) => byId.get(id)).filter((x): x is DbStrongsEntry => Boolean(x));
  } catch {
    return [];
  }
}

export async function lookupStrongsInDb(
  keywords: string[],
  language?: "Hebrew" | "Greek",
  limit = 5,
): Promise<DbStrongsEntry[]> {
  if (!(await isBibleDbAvailable()) || keywords.length === 0) return [];
  const pool = getBiblePool();
  if (!pool) return [];
  try {
    const query = keywords.slice(0, 6).join(" OR ");
    const params: unknown[] = [query, limit];
    let langClause = "";
    if (language) {
      params.push(language);
      langClause = "AND language = $3";
    }
    const res = await pool.query<DbStrongsEntry>(
      `SELECT strongs_id, language, lemma, transliteration, pronunciation, strongs_def, kjv_def
       FROM bible_strongs
       WHERE to_tsvector('english', transliteration || ' ' || strongs_def || ' ' || kjv_def) @@ websearch_to_tsquery('english', $1)
       ${langClause}
       ORDER BY ts_rank_cd(to_tsvector('english', transliteration || ' ' || strongs_def || ' ' || kjv_def), websearch_to_tsquery('english', $1)) DESC
       LIMIT $2`,
      params,
    );
    return res.rows;
  } catch {
    return [];
  }
}

/**
 * Direct transliteration-normalized Strong's lookup (e.g. "Pistis" -> G4102, "Dikaioō" -> G1344,
 * "Ergon" -> G2041, "Nomos" -> G3551, "Charis" -> G5485, "Almah" -> H5959).
 */
export async function lookupStrongsByTransliterations(
  rawTerms: string[],
  language?: "Hebrew" | "Greek",
): Promise<DbStrongsEntry[]> {
  if (!(await isBibleDbAvailable()) || rawTerms.length === 0) return [];
  const pool = getBiblePool();
  if (!pool) return [];

  const normalizedTerms = Array.from(
    new Set(
      rawTerms
        .map((t) =>
          t
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^a-zA-Z]/g, "")
            .toLowerCase()
            .trim(),
        )
        .filter((t) => t.length >= 3),
    ),
  ).slice(0, 10);

  if (normalizedTerms.length === 0) return [];

  const results: DbStrongsEntry[] = [];
  const seen = new Set<string>();
  const accentFrom = "áéíóúàèìòùâêîôûāēīōūăĕĭŏŭäëïöüýÿçñ";
  const accentTo = "aeiouaeiouaeiouaeiouaeiouaeiouyycn";

  for (const term of normalizedTerms) {
    try {
      const params: unknown[] = [term, `${term}%`, accentFrom, accentTo];
      let langClause = "";
      if (language) {
        params.push(language);
        langClause = "AND language = $5";
      }
      const res = await pool.query<DbStrongsEntry>(
        `SELECT strongs_id, language, lemma, transliteration, pronunciation, strongs_def, kjv_def
         FROM bible_strongs
         WHERE (
           regexp_replace(lower(translate(transliteration, $3, $4)), '[^a-z]', '', 'g') = $1
           OR regexp_replace(lower(translate(transliteration, $3, $4)), '[^a-z]', '', 'g') LIKE $2
         )
         ${langClause}
         ORDER BY
           CASE WHEN regexp_replace(lower(translate(transliteration, $3, $4)), '[^a-z]', '', 'g') = $1 THEN 0 ELSE 1 END,
           length(transliteration) ASC,
           strongs_id ASC
         LIMIT 1`,
        params,
      );
      const hit = res.rows[0];
      if (hit && !seen.has(hit.strongs_id)) {
        seen.add(hit.strongs_id);
        results.push(hit);
      }
    } catch {
      // continue to next term
    }
  }
  return results;
}

export async function getCommentariesFromDb(
  bookCode: string,
  chapter: number | null,
  limit = 2,
): Promise<DbCommentaryEntry[]> {
  if (!(await isBibleDbAvailable())) return [];
  const pool = getBiblePool();
  if (!pool) return [];
  try {
    const ch = chapter ?? 0;
    const res = await pool.query<DbCommentaryEntry>(
      `SELECT commentary_id, source, book_code, book_name, chapter, title, content
       FROM bible_commentaries
       WHERE book_code = $1 AND chapter IN ($2, 0)
       ORDER BY CASE WHEN chapter = $2 THEN 0 ELSE 1 END
       LIMIT $3`,
      [bookCode.toUpperCase(), ch, limit],
    );
    return res.rows;
  } catch {
    return [];
  }
}

export async function lookupDictionaryInDb(
  terms: string[],
  limit = 4,
): Promise<DbDictionaryEntry[]> {
  if (!(await isBibleDbAvailable()) || terms.length === 0) return [];
  const pool = getBiblePool();
  if (!pool) return [];
  const cleaned = terms
    .map((t) => t.replace(/[^a-zA-Z0-9\s'-]/g, " ").trim())
    .filter((t) => t.length >= 3)
    .slice(0, 6);
  if (cleaned.length === 0) return [];
  try {
    const lowerExact = cleaned.map((t) => t.toLowerCase());
    const ftsQuery = cleaned.join(" OR ");
    const res = await pool.query<DbDictionaryEntry>(
      `SELECT entry_id, source, term, definition
       FROM bible_dictionaries
       WHERE lower(term) = ANY($1::text[])
          OR to_tsvector('english', term || ' ' || definition) @@ websearch_to_tsquery('english', $2)
       ORDER BY
         CASE WHEN lower(term) = ANY($1::text[]) THEN 0 ELSE 1 END,
         ts_rank_cd(to_tsvector('english', term || ' ' || definition), websearch_to_tsquery('english', $2)) DESC
       LIMIT $3`,
      [lowerExact, ftsQuery, limit],
    );
    return res.rows;
  } catch {
    return [];
  }
}
