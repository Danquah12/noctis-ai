/**
 * Noctis Deterministic Biblical Knowledge Database Ingestion Pipeline (NOCTIS-BIBLE-001)
 *
 * Populates authoritative PostgreSQL tables in Supabase (SB_POSTGRES_URL):
 *   1. bible_books            — 66 canonical books (39 OT + 27 NT, 1,189 chapters, 31,102 verses)
 *   2. bible_verses           — ~93,300 immutable public-domain verses (KJV + ASV + WEB) + GIN FTS
 *   3. bible_cross_references — High-signal OpenBible / Treasury of Scripture Knowledge cross-refs
 *   4. bible_strongs          — Complete Strong's Hebrew (H1-H8674) & Greek (G1-G5624) Lexicons
 *   5. bible_graph_edges      — Biblical Knowledge Graph (all 10 relationship types)
 *
 * Usage:
 *   node --experimental-strip-types scripts/ingest-noctis-bible-db.ts
 */

import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import pg from "pg";
import {
  CANONICAL_BIBLE_BOOKS,
  getBookByCode,
  makeVerseId,
  resolveCanonicalBook,
  type PublicDomainTranslation,
} from "../src/lib/noctis-bible-canon.ts";

function loadDatabaseUrl(): string {
  const envFiles = [".env.bible-ingest", ".env.local", ".env"];
  for (const file of envFiles) {
    const p = path.resolve(process.cwd(), file);
    if (!fs.existsSync(p)) continue;
    for (const line of fs.readFileSync(p, "utf8").split(/\r?\n/)) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (m && !process.env[m[1]!]) {
        process.env[m[1]!] = m[2]!.trim().replace(/^"|"$/g, "");
      }
    }
  }
  const rawUrl =
    process.env.SB_POSTGRES_URL_NON_POOLING ||
    process.env.SB_POSTGRES_URL ||
    process.env.DATABASE_URL ||
    "";
  if (!rawUrl) throw new Error("Missing SB_POSTGRES_URL / DATABASE_URL");
  // Strip sslmode param so pg uses ssl: { rejectUnauthorized: false } cleanly with Supabase TLS
  const parsed = new URL(rawUrl);
  parsed.searchParams.delete("sslmode");
  return parsed.toString();
}

const BOOK_AUTHORS: Record<string, string> = {
  GEN: "Moses", EXO: "Moses", LEV: "Moses", NUM: "Moses", DEU: "Moses",
  JOS: "Joshua", JDG: "Samuel (trad.)", RUT: "Samuel (trad.)",
  "1SA": "Samuel / Nathan / Gad", "2SA": "Nathan / Gad",
  "1KI": "Jeremiah (trad.)", "2KI": "Jeremiah (trad.)",
  "1CH": "Ezra (trad.)", "2CH": "Ezra (trad.)", EZR: "Ezra", NEH: "Nehemiah",
  EST: "Mordecai (trad.)", JOB: "Unknown (Patriarchal era)", PSA: "David / Asaph / Sons of Korah / Moses / Solomon",
  PRO: "Solomon / Agur / Lemuel", ECC: "Solomon (Qoheleth)", SNG: "Solomon",
  ISA: "Isaiah", JER: "Jeremiah", LAM: "Jeremiah", EZK: "Ezekiel", DAN: "Daniel",
  HOS: "Hosea", JOL: "Joel", AMO: "Amos", OBA: "Obadiah", JON: "Jonah",
  MIC: "Micah", NAM: "Nahum", HAB: "Habakkuk", ZEP: "Zephaniah", HAG: "Haggai", ZEC: "Zechariah", MAL: "Malachi",
  MAT: "Matthew", MRK: "John Mark", LUK: "Luke", JHN: "John", ACT: "Luke",
  ROM: "Paul", "1CO": "Paul", "2CO": "Paul", GAL: "Paul", EPH: "Paul", PHP: "Paul", COL: "Paul",
  "1TH": "Paul", "2TH": "Paul", "1TI": "Paul", "2TI": "Paul", TIT: "Paul", PHM: "Paul",
  HEB: "Unknown (Apostolic circle)", JAS: "James", "1PE": "Peter", "2PE": "Peter",
  "1JN": "John", "2JN": "John", "3JN": "John", JUD: "Jude", REV: "John",
};

const CORE_GRAPH_EDGES: Array<[string, string, string, string, string, string, string]> = [
  // PROPHESIES
  ["Isaiah 53:1-12", "passage", "PROPHESIES", "Suffering Servant (Messiah)", "concept", "Isaiah 53:5; 1 Peter 2:24", "Vicarious atonement of the Suffering Servant"],
  ["Isaiah 7:14", "passage", "PROPHESIES", "Immanuel (Virgin Birth)", "concept", "Isaiah 7:14; Matthew 1:22-23", "Sign of Immanuel in Ahaz's crisis and Messianic fulfillment"],
  ["Isaiah 9:6-7", "passage", "PROPHESIES", "Messianic King on David's Throne", "concept", "Isaiah 9:6-7; Luke 1:32-33", "Wonderful Counselor, Mighty God, Prince of Peace"],
  ["Micah 5:2", "passage", "PROPHESIES", "Messiah Born in Bethlehem", "place", "Micah 5:2; Matthew 2:5-6", "Ruler of Israel coming forth from Bethlehem Ephrathah"],
  ["Psalm 22:1-18", "passage", "PROPHESIES", "Crucifixion Suffering", "event", "Psalm 22:1,16,18; Matthew 27:35,46", "Pierced hands and feet, divided garments, cry of dereliction"],
  ["Jeremiah 31:31-34", "passage", "PROPHESIES", "New Covenant", "doctrine", "Jeremiah 31:31-34; Hebrews 8:8-12", "Law written on the heart and full forgiveness of sins"],
  ["Joel 2:28-32", "passage", "PROPHESIES", "Outpouring of the Holy Spirit", "event", "Joel 2:28-32; Acts 2:16-21", "Spirit poured out on all flesh at Pentecost"],
  ["Zechariah 9:9", "passage", "PROPHESIES", "Triumphal Entry into Jerusalem", "event", "Zechariah 9:9; Matthew 21:4-5", "Humble King riding on a donkey"],
  ["Psalm 110:1-4", "passage", "PROPHESIES", "Melchizedek Royal Priesthood", "doctrine", "Psalm 110:4; Hebrews 7:17", "Eternal priest in the order of Melchizedek"],
  ["Daniel 9:24-27", "passage", "PROPHESIES", "Seventy Weeks of Daniel", "concept", "Daniel 9:24-27", "Messianic timeline and end of sin"],
  // INTERPRETED_AS_FULFILLMENT
  ["Matthew 1:22-23", "passage", "INTERPRETED_AS_FULFILLMENT", "Isaiah 7:14", "passage", "Matthew 1:22-23", "Birth of Jesus as Immanuel"],
  ["Matthew 2:5-6", "passage", "INTERPRETED_AS_FULFILLMENT", "Micah 5:2", "passage", "Matthew 2:5-6", "Birth of Messiah in Bethlehem"],
  ["Luke 4:18-21", "passage", "INTERPRETED_AS_FULFILLMENT", "Isaiah 61:1-2", "passage", "Luke 4:18-21", "Jesus inaugurates Jubilee ministry in Nazareth"],
  ["Acts 2:16-21", "passage", "INTERPRETED_AS_FULFILLMENT", "Joel 2:28-32", "passage", "Acts 2:16-21", "Pentecost outpouring of the Holy Spirit"],
  ["1 Corinthians 5:7", "passage", "INTERPRETED_AS_FULFILLMENT", "Exodus 12:1-13", "passage", "1 Corinthians 5:7; Exodus 12", "Christ our Passover Lamb sacrificed for us"],
  ["Hebrews 8:6-13", "passage", "INTERPRETED_AS_FULFILLMENT", "Jeremiah 31:31-34", "passage", "Hebrews 8:6-13", "Jesus as Mediator of the New Covenant"],
  ["1 Peter 2:24-25", "passage", "INTERPRETED_AS_FULFILLMENT", "Isaiah 53:4-6", "passage", "1 Peter 2:24-25", "Christ bore our sins in His body on the tree"],
  ["Revelation 22:1-5", "passage", "INTERPRETED_AS_FULFILLMENT", "Genesis 2:9", "passage", "Revelation 22:1-5; Genesis 2:9", "Restoration of the Tree of Life in New Jerusalem"],
  // REFERENCES
  ["Hebrews 11:1-40", "passage", "REFERENCES", "Old Testament Heroes of Faith", "concept", "Hebrews 11", "Abel, Enoch, Noah, Abraham, Sarah, Moses, Rahab, David"],
  ["Hebrews 7:1-28", "passage", "REFERENCES", "Genesis 14:18-20", "passage", "Hebrews 7:1-3; Genesis 14:18", "Melchizedek King of Salem and Priest of God Most High"],
  ["Romans 3:10-18", "passage", "REFERENCES", "Isaiah 59:7-8", "passage", "Romans 3:15-17; Isaiah 59:7-8", "Paul cites Isaiah 59 on universal human sinfulness"],
  ["Ephesians 6:14-17", "passage", "REFERENCES", "Isaiah 59:17", "passage", "Ephesians 6:14-17; Isaiah 59:17", "Breastplate of righteousness and helmet of salvation from Divine Warrior"],
  ["Romans 11:26-27", "passage", "REFERENCES", "Isaiah 59:20-21", "passage", "Romans 11:26-27; Isaiah 59:20", "The Redeemer will come to Zion"],
  ["John 1:1-14", "passage", "REFERENCES", "Genesis 1:1", "passage", "John 1:1; Genesis 1:1", "The Logos (Word) present in the beginning of creation"],
  // EXPLAINS
  ["Romans 4:1-25", "passage", "EXPLAINS", "Abraham's Faith (Genesis 15:6)", "doctrine", "Romans 4:3; Genesis 15:6", "Justification by faith prior to circumcision"],
  ["Galatians 3:6-29", "passage", "EXPLAINS", "Abrahamic vs Mosaic Covenant", "doctrine", "Galatians 3:16-19", "Law added 430 years later as guardian until Christ"],
  ["Romans 8:1-39", "passage", "EXPLAINS", "Life in the Spirit & Assurance", "doctrine", "Romans 8:1,28,38-39", "No condemnation, adoption, intercession, inseparable love"],
  ["Isaiah 59:1-3", "passage", "EXPLAINS", "Sin Separating Humanity from God", "doctrine", "Isaiah 59:1-3; Psalm 66:18", "God's power to save is undiminished; human iniquity creates the barrier"],
  ["Romans 9:1-33", "passage", "EXPLAINS", "Divine Election & Covenant Mercy", "doctrine", "Romans 9", "God's sovereign faithfulness to His promises"],
  ["1 Corinthians 15:1-58", "passage", "EXPLAINS", "Bodily Resurrection of Christ and Believers", "doctrine", "1 Corinthians 15:3-4,20", "Historical testimony and theological necessity of the resurrection"],
  // SHARES_THEME
  ["James 2:14-26", "passage", "SHARES_THEME", "Ephesians 2:8-10", "passage", "James 2:17,24; Ephesians 2:8-10", "Faith and works: saved by grace through faith unto good works"],
  ["Romans 3:21-28", "passage", "SHARES_THEME", "James 2:14-26", "passage", "Romans 3:28; James 2:24", "Paul addresses root of justification before God; James addresses fruit of living faith"],
  ["Galatians 5:1", "passage", "SHARES_THEME", "John 8:36", "passage", "Galatians 5:1; John 8:36; Romans 8:1-2", "True spiritual liberty in Christ"],
  ["Galatians 5:22-23", "passage", "SHARES_THEME", "1 Corinthians 13:4-7", "passage", "Galatians 5:22-23; 1 Cor 13", "Fruit of the Spirit and Christian love"],
  ["Psalm 23:1-6", "passage", "SHARES_THEME", "John 10:11-18", "passage", "Psalm 23:1; John 10:11", "The Lord as Good Shepherd"],
  ["Isaiah 59:1-2", "passage", "SHARES_THEME", "Psalm 66:18", "passage", "Isaiah 59:1-2; Psalm 66:18; Proverbs 15:29", "Unrepented sin hinders prayer; repentance restores fellowship"],
  ["Matthew 6:14-15", "passage", "SHARES_THEME", "Ephesians 4:32", "passage", "Matthew 6:14-15; Ephesians 4:32; Colossians 3:13", "Forgiveness grounded in God's forgiveness in Christ"],
  // LOCATED_IN
  ["Bethlehem", "place", "LOCATED_IN", "Judea", "place", "Micah 5:2; Matthew 2:1", "City of David and birthplace of Jesus"],
  ["Nazareth", "place", "LOCATED_IN", "Galilee", "place", "Luke 1:26; Luke 4:16", "Boyhood home of Jesus"],
  ["Capernaum", "place", "LOCATED_IN", "Galilee", "place", "Matthew 4:13; Mark 2:1", "Headquarters of Jesus' Galilean ministry"],
  ["Jerusalem", "place", "LOCATED_IN", "Judea", "place", "2 Samuel 5:7; Luke 19:41", "Capital of Davidic kingdom and site of Temple, crucifixion, resurrection, and Pentecost"],
  ["Mount Sinai", "place", "LOCATED_IN", "Sinai Wilderness", "place", "Exodus 19:1-20", "Site of Mosaic Covenant and Ten Commandments"],
  ["Babylon", "place", "LOCATED_IN", "Mesopotamia", "place", "2 Kings 24-25; Daniel 1", "Site of Judah's 70-year exile"],
  // TEACHES
  ["Ephesians 2:8-10", "passage", "TEACHES", "Grace and Salvation", "doctrine", "Ephesians 2:8-10", "Saved by grace through faith, created in Christ for good works"],
  ["John 3:16-17", "passage", "TEACHES", "God's Love and Eternal Life", "doctrine", "John 3:16-17; Romans 5:8", "God gave His only begotten Son to save the world"],
  ["Romans 8:28-30", "passage", "TEACHES", "Justification, Sanctification, and Glorification", "doctrine", "Romans 8:28-30", "Golden chain of redemption"],
  ["2 Timothy 3:16-17", "passage", "TEACHES", "Inspiration and Authority of Scripture", "doctrine", "2 Timothy 3:16-17", "All Scripture is God-breathed (theopneustos)"],
  ["1 John 1:8-9", "passage", "TEACHES", "Confession and Forgiveness of Sin", "doctrine", "1 John 1:8-9", "God is faithful and just to forgive and cleanse"],
  // PARALLEL_PASSAGE
  ["Matthew 5:1-12", "passage", "PARALLEL_PASSAGE", "Luke 6:20-26", "passage", "Matthew 5; Luke 6", "Beatitudes in Sermon on the Mount and Sermon on the Plain"],
  ["Matthew 28:1-10", "passage", "PARALLEL_PASSAGE", "Mark 16:1-8", "passage", "Matthew 28; Mark 16; Luke 24; John 20", "Resurrection accounts across the Four Gospels"],
  ["Luke 24:1-12", "passage", "PARALLEL_PASSAGE", "John 20:1-18", "passage", "Luke 24; John 20", "Empty tomb and resurrection appearances"],
  ["Matthew 1:1-17", "passage", "PARALLEL_PASSAGE", "Luke 3:23-38", "passage", "Matthew 1:1-17; Luke 3:23-38", "Genealogies of Jesus (royal Davidic legal line vs Nathan/biological line)"],
  ["Exodus 20:1-17", "passage", "PARALLEL_PASSAGE", "Deuteronomy 5:6-21", "passage", "Exodus 20; Deuteronomy 5", "The Ten Commandments (Decalogue)"],
  // PRECEDES
  ["Exodus (Deliverance from Egypt)", "event", "PRECEDES", "Wilderness Journey & Sinai Covenant", "event", "Exodus 12-20", "Redemption precedes covenant law"],
  ["Abrahamic Covenant (Genesis 12-17)", "event", "PRECEDES", "Mosaic Covenant (Exodus 19-24)", "event", "Genesis 15; Exodus 19; Galatians 3:17", "Promise precedes Sinai Law by 430 years"],
  ["Babylonian Exile (586 BC)", "event", "PRECEDES", "Post-Exilic Restoration under Cyrus (538 BC)", "event", "2 Chronicles 36; Ezra 1; Isaiah 59", "Historical backdrop of Isaiah 56-66"],
  ["Crucifixion and Resurrection of Jesus", "event", "PRECEDES", "Pentecost and Birth of the Church", "event", "Luke 24; Acts 1-2", "Risen Christ ascends and pours out the Spirit"],
];

function cleanText(s: string): string {
  return s.replace(/\r?\n/g, " ").replace(/\s+/g, " ").trim();
}

function parseWebUsfx(xml: string): Array<{ bookNumber: number; code: string; book: string; chapter: number; verse: number; text: string }> {
  const cleaned = xml
    .replace(/<f\b[^>]*>[\s\S]*?<\/f>/g, "")
    .replace(/<x\b[^>]*>[\s\S]*?<\/x>/g, "")
    .replace(/<s\d*\b[^>]*>[\s\S]*?<\/s\d*>/g, "")
    .replace(/<d\b[^>]*>[\s\S]*?<\/d>/g, "")
    .replace(/<h\b[^>]*>[\s\S]*?<\/h>/g, "");

  const rows: Array<{ bookNumber: number; code: string; book: string; chapter: number; verse: number; text: string }> = [];
  const bookRe = /<book\s+id="([A-Z0-9]{3})"[^>]*>([\s\S]*?)<\/book>/g;
  let bm: RegExpExecArray | null;
  while ((bm = bookRe.exec(cleaned)) !== null) {
    const canonBook = getBookByCode(bm[1]!);
    if (!canonBook) continue; // Keep only the 66 Protestant canonical books
    const body = bm[2]!;
    let chapter = 0;
    const tokenRe = /<c\s+id="(\d+)"[^>]*\/>|<v\s+id="(\d+)"[^>]*\/>([\s\S]*?)<ve\s*\/>/g;
    let tm: RegExpExecArray | null;
    while ((tm = tokenRe.exec(body)) !== null) {
      if (tm[1]) {
        chapter = Number(tm[1]);
      } else if (tm[2] && chapter > 0) {
        const verse = Number(tm[2]);
        const text = tm[3]!
          .replace(/<[^>]+>/g, " ")
          .replace(/\s+/g, " ")
          .replace(/\s+([.,;:!?])/g, "$1")
          .trim();
        if (text) {
          rows.push({
            bookNumber: canonBook.bookNumber,
            code: canonBook.code,
            book: canonBook.name,
            chapter,
            verse,
            text,
          });
        }
      }
    }
  }
  return rows;
}

function parseScrollmapperJson(
  json: { books: Array<{ name: string; chapters: Array<{ chapter: number; verses: Array<{ verse: number; text: string }> }> }> },
): Array<{ bookNumber: number; code: string; book: string; chapter: number; verse: number; text: string }> {
  const rows: Array<{ bookNumber: number; code: string; book: string; chapter: number; verse: number; text: string }> = [];
  for (let i = 0; i < json.books.length; i++) {
    const canonBook = CANONICAL_BIBLE_BOOKS[i];
    if (!canonBook) continue;
    for (const ch of json.books[i]!.chapters) {
      for (const v of ch.verses) {
        const text = cleanText(v.text);
        if (!text) continue;
        rows.push({
          bookNumber: canonBook.bookNumber,
          code: canonBook.code,
          book: canonBook.name,
          chapter: Number(ch.chapter),
          verse: Number(v.verse),
          text,
        });
      }
    }
  }
  return rows;
}

function parseOpenBibleRef(raw: string): { code: string; chapter: number; verse: number; display: string } | null {
  const first = raw.split("-")[0]!.trim();
  const parts = first.split(".");
  if (parts.length < 3) return null;
  const book = resolveCanonicalBook(parts[0]!);
  if (!book) return null;
  const chapter = parseInt(parts[1]!, 10);
  const verse = parseInt(parts[2]!, 10);
  if (!Number.isFinite(chapter) || !Number.isFinite(verse)) return null;
  // Format range if present
  const rangeParts = raw.split("-");
  if (rangeParts.length === 2) {
    const endSegs = rangeParts[1]!.split(".");
    const endBook = resolveCanonicalBook(endSegs[0] || "");
    const endCh = parseInt(endSegs[1] || "", 10);
    const endV = parseInt(endSegs[2] || "", 10);
    if (endBook && endBook.code === book.code && endCh === chapter && Number.isFinite(endV)) {
      return { code: book.code, chapter, verse, display: `${book.name} ${chapter}:${verse}-${endV}` };
    }
  }
  return { code: book.code, chapter, verse, display: `${book.name} ${chapter}:${verse}` };
}

function parseStrongsJsDict(jsSource: string, varName: string): Record<string, Record<string, string>> {
  const sandbox: Record<string, unknown> = { module: { exports: {} } };
  vm.createContext(sandbox);
  vm.runInContext(`${jsSource}\n;__OUT__ = typeof ${varName} !== 'undefined' ? ${varName} : module.exports;`, sandbox);
  return (sandbox.__OUT__ || {}) as Record<string, Record<string, string>>;
}

async function batchInsert(
  client: pg.Client,
  table: string,
  columns: string[],
  rows: unknown[][],
  conflictClause: string,
  batchSize = 1000,
) {
  for (let start = 0; start < rows.length; start += batchSize) {
    const slice = rows.slice(start, start + batchSize);
    const values: unknown[] = [];
    const placeholders = slice.map((row, rIdx) => {
      const base = rIdx * columns.length;
      row.forEach((v) => values.push(v));
      return `(${columns.map((_, cIdx) => `$${base + cIdx + 1}`).join(",")})`;
    });
    const sql = `INSERT INTO ${table} (${columns.join(",")}) VALUES ${placeholders.join(",")} ${conflictClause}`;
    await client.query(sql, values);
  }
}

async function main() {
  const dbUrl = loadDatabaseUrl();
  const client = new pg.Client({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });
  await client.connect();
  console.log("[NOCTIS-BIBLE-INGEST] Connected to Supabase PostgreSQL.");

  // 1. Create Schema
  await client.query(`
    CREATE TABLE IF NOT EXISTS bible_books (
      book_number INTEGER PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL UNIQUE,
      testament TEXT NOT NULL,
      division TEXT NOT NULL,
      chapter_count INTEGER NOT NULL,
      verse_count INTEGER NOT NULL,
      author_traditional TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS bible_verses (
      verse_id TEXT PRIMARY KEY,
      testament TEXT NOT NULL,
      book TEXT NOT NULL,
      book_code TEXT NOT NULL,
      book_number INTEGER NOT NULL,
      chapter INTEGER NOT NULL,
      verse INTEGER NOT NULL,
      translation TEXT NOT NULL,
      text TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_bible_verses_lookup
      ON bible_verses (book_number, chapter, verse, translation);
    CREATE INDEX IF NOT EXISTS idx_bible_verses_code_lookup
      ON bible_verses (book_code, chapter, verse, translation);
    CREATE INDEX IF NOT EXISTS idx_bible_verses_fts
      ON bible_verses USING GIN (to_tsvector('english', text));

    CREATE TABLE IF NOT EXISTS bible_cross_references (
      id BIGSERIAL PRIMARY KEY,
      from_code TEXT NOT NULL,
      from_chapter INTEGER NOT NULL,
      from_verse INTEGER NOT NULL,
      to_ref TEXT NOT NULL,
      votes INTEGER NOT NULL DEFAULT 0,
      UNIQUE (from_code, from_chapter, from_verse, to_ref)
    );

    CREATE INDEX IF NOT EXISTS idx_bible_xref_from
      ON bible_cross_references (from_code, from_chapter, from_verse, votes DESC);

    CREATE TABLE IF NOT EXISTS bible_strongs (
      strongs_id TEXT PRIMARY KEY,
      language TEXT NOT NULL,
      lemma TEXT NOT NULL DEFAULT '',
      transliteration TEXT NOT NULL DEFAULT '',
      pronunciation TEXT NOT NULL DEFAULT '',
      strongs_def TEXT NOT NULL DEFAULT '',
      kjv_def TEXT NOT NULL DEFAULT ''
    );

    CREATE INDEX IF NOT EXISTS idx_bible_strongs_fts
      ON bible_strongs USING GIN (to_tsvector('english', transliteration || ' ' || strongs_def || ' ' || kjv_def));

    CREATE TABLE IF NOT EXISTS bible_graph_edges (
      id BIGSERIAL PRIMARY KEY,
      source_node TEXT NOT NULL,
      source_type TEXT NOT NULL,
      relation TEXT NOT NULL,
      target_node TEXT NOT NULL,
      target_type TEXT NOT NULL,
      evidence_ref TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      UNIQUE (source_node, relation, target_node)
    );

    CREATE INDEX IF NOT EXISTS idx_bible_graph_source ON bible_graph_edges (lower(source_node));
    CREATE INDEX IF NOT EXISTS idx_bible_graph_target ON bible_graph_edges (lower(target_node));
    CREATE INDEX IF NOT EXISTS idx_bible_graph_relation ON bible_graph_edges (relation);
  `);
  console.log("[NOCTIS-BIBLE-INGEST] Schema & indexes verified.");

  // 2. Seed bible_books (66 books)
  const bookRows = CANONICAL_BIBLE_BOOKS.map((b) => [
    b.bookNumber,
    b.code,
    b.name,
    b.testament,
    b.division,
    b.chapterCount,
    b.verseCount,
    BOOK_AUTHORS[b.code] || "",
  ]);
  await batchInsert(
    client,
    "bible_books",
    ["book_number", "code", "name", "testament", "division", "chapter_count", "verse_count", "author_traditional"],
    bookRows,
    "ON CONFLICT (book_number) DO NOTHING",
  );
  console.log(`[NOCTIS-BIBLE-INGEST] Seeded ${bookRows.length} canonical books.`);

  // 3. Ingest KJV, ASV, WEB into bible_verses
  const existingCounts = await client.query(`SELECT translation, COUNT(*)::int AS cnt FROM bible_verses GROUP BY translation`);
  const countMap = new Map<string, number>(existingCounts.rows.map((r) => [String(r.translation), Number(r.cnt)]));

  const ingestTranslation = async (
    translation: PublicDomainTranslation,
    loader: () => Promise<Array<{ bookNumber: number; code: string; book: string; chapter: number; verse: number; text: string }>>,
  ) => {
    if ((countMap.get(translation) || 0) >= 31000) {
      console.log(`[NOCTIS-BIBLE-INGEST] ${translation} already complete (${countMap.get(translation)} rows).`);
      return;
    }
    const t0 = performance.now();
    const parsed = await loader();
    const verseRows = parsed.map((v) => {
      const testament = v.bookNumber <= 39 ? "Old Testament" : "New Testament";
      return [
        makeVerseId(v.code, v.chapter, v.verse, translation),
        testament,
        v.book,
        v.code,
        v.bookNumber,
        v.chapter,
        v.verse,
        translation,
        v.text,
      ];
    });
    await batchInsert(
      client,
      "bible_verses",
      ["verse_id", "testament", "book", "book_code", "book_number", "chapter", "verse", "translation", "text"],
      verseRows,
      "ON CONFLICT (verse_id) DO NOTHING",
      1500,
    );
    console.log(
      `[NOCTIS-BIBLE-INGEST] Ingested ${verseRows.length} ${translation} verses in ${Math.round(performance.now() - t0)} ms.`,
    );
  };

  await ingestTranslation("KJV", async () => {
    const res = await fetch("https://raw.githubusercontent.com/scrollmapper/bible_databases/master/formats/json/KJV.json");
    return parseScrollmapperJson(await res.json());
  });

  await ingestTranslation("ASV", async () => {
    const res = await fetch("https://raw.githubusercontent.com/scrollmapper/bible_databases/master/formats/json/ASV.json");
    return parseScrollmapperJson(await res.json());
  });

  await ingestTranslation("WEB", async () => {
    const res = await fetch("https://raw.githubusercontent.com/seven1m/open-bibles/master/eng-web.usfx.xml");
    return parseWebUsfx(await res.text());
  });

  // 4. Ingest High-Signal Cross-References (OpenBible / Treasury of Scripture Knowledge, votes >= 5 -> ~60k top scholarly cross-refs)
  const xrefCount = Number((await client.query(`SELECT COUNT(*)::int AS cnt FROM bible_cross_references`)).rows[0]?.cnt || 0);
  if (xrefCount < 50000) {
    const t0 = performance.now();
    const res = await fetch("https://raw.githubusercontent.com/scrollmapper/bible_databases/master/sources/extras/cross_references.txt");
    const lines = (await res.text()).split(/\r?\n/);
    const xrefRows: unknown[][] = [];
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      if (!line) continue;
      const [fromRaw, toRaw, votesRaw] = line.split("\t");
      const votes = parseInt(votesRaw || "0", 10);
      if (votes < 5) continue;
      const from = parseOpenBibleRef(fromRaw || "");
      const to = parseOpenBibleRef(toRaw || "");
      if (!from || !to) continue;
      xrefRows.push([from.code, from.chapter, from.verse, to.display, votes]);
    }
    await batchInsert(
      client,
      "bible_cross_references",
      ["from_code", "from_chapter", "from_verse", "to_ref", "votes"],
      xrefRows,
      "ON CONFLICT (from_code, from_chapter, from_verse, to_ref) DO NOTHING",
      2000,
    );
    console.log(`[NOCTIS-BIBLE-INGEST] Ingested ${xrefRows.length} high-signal cross-references in ${Math.round(performance.now() - t0)} ms.`);
  } else {
    console.log(`[NOCTIS-BIBLE-INGEST] bible_cross_references already populated (${xrefCount} rows).`);
  }

  // 5. Ingest Complete Strong's Hebrew & Greek Lexicons
  const strongsCount = Number((await client.query(`SELECT COUNT(*)::int AS cnt FROM bible_strongs`)).rows[0]?.cnt || 0);
  if (strongsCount < 14000) {
    const t0 = performance.now();
    const [hebJs, grkJs] = await Promise.all([
      fetch("https://raw.githubusercontent.com/openscriptures/strongs/master/hebrew/strongs-hebrew-dictionary.js").then((r) => r.text()),
      fetch("https://raw.githubusercontent.com/openscriptures/strongs/master/greek/strongs-greek-dictionary.js").then((r) => r.text()),
    ]);
    const hebDict = parseStrongsJsDict(hebJs, "strongsHebrewDictionary");
    const grkDict = parseStrongsJsDict(grkJs, "strongsGreekDictionary");
    const strongsRows: unknown[][] = [];
    for (const [id, entry] of Object.entries(hebDict)) {
      strongsRows.push([
        id,
        "Hebrew",
        entry.lemma || "",
        entry.xlit || "",
        entry.pron || "",
        cleanText(entry.strongs_def || ""),
        cleanText(entry.kjv_def || ""),
      ]);
    }
    for (const [id, entry] of Object.entries(grkDict)) {
      strongsRows.push([
        id,
        "Greek",
        entry.lemma || "",
        entry.translit || "",
        entry.pron || "",
        cleanText(entry.strongs_def || ""),
        cleanText(entry.kjv_def || ""),
      ]);
    }
    await batchInsert(
      client,
      "bible_strongs",
      ["strongs_id", "language", "lemma", "transliteration", "pronunciation", "strongs_def", "kjv_def"],
      strongsRows,
      "ON CONFLICT (strongs_id) DO NOTHING",
      1500,
    );
    console.log(`[NOCTIS-BIBLE-INGEST] Ingested ${strongsRows.length} Strong's Hebrew & Greek lexicon entries in ${Math.round(performance.now() - t0)} ms.`);
  } else {
    console.log(`[NOCTIS-BIBLE-INGEST] bible_strongs already populated (${strongsCount} rows).`);
  }

  // 6. Seed Biblical Knowledge Graph (all 66 AUTHORED_BY edges + core doctrinal/prophetic/parallel/geographical edges)
  const graphRows: unknown[][] = [...CORE_GRAPH_EDGES];
  for (const b of CANONICAL_BIBLE_BOOKS) {
    const author = BOOK_AUTHORS[b.code];
    if (author) {
      graphRows.push([b.name, "book", "AUTHORED_BY", author, "person", `${b.name} 1:1`, `${b.testament} · ${b.division}`]);
    }
  }
  await batchInsert(
    client,
    "bible_graph_edges",
    ["source_node", "source_type", "relation", "target_node", "target_type", "evidence_ref", "notes"],
    graphRows,
    "ON CONFLICT (source_node, relation, target_node) DO NOTHING",
    500,
  );
  console.log(`[NOCTIS-BIBLE-INGEST] Seeded ${graphRows.length} Biblical Knowledge Graph edges.`);

  // 7. Final Row-Count Audit
  const summary = await client.query(`
    SELECT 'bible_books' AS tbl, COUNT(*)::int AS cnt FROM bible_books
    UNION ALL SELECT 'bible_verses_KJV', COUNT(*)::int FROM bible_verses WHERE translation='KJV'
    UNION ALL SELECT 'bible_verses_ASV', COUNT(*)::int FROM bible_verses WHERE translation='ASV'
    UNION ALL SELECT 'bible_verses_WEB', COUNT(*)::int FROM bible_verses WHERE translation='WEB'
    UNION ALL SELECT 'bible_cross_references', COUNT(*)::int FROM bible_cross_references
    UNION ALL SELECT 'bible_strongs', COUNT(*)::int FROM bible_strongs
    UNION ALL SELECT 'bible_graph_edges', COUNT(*)::int FROM bible_graph_edges
  `);
  console.table(summary.rows);

  await client.end();
}

main().catch((err) => {
  console.error("[NOCTIS-BIBLE-INGEST] FAILED:", err);
  process.exit(1);
});
