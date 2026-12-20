/**
 * Noctis Canonical Bible Registry & Deterministic Reference Validator (NOCTIS-BIBLE-001)
 *
 * Authoritative 66-book Protestant canon metadata:
 * - 39 Old Testament books (929 chapters) + 27 New Testament books (260 chapters) = 66 books / 1,189 chapters / 31,102 verses (KJV versification).
 * - Deterministic bounds checking rejects any nonexistent book, chapter, or verse (e.g. Matthew 50:10, John 3:99, Hezekiah 4:1) with 100% accuracy.
 * - Enforces public-domain vs copyright-licensed translation governance.
 */

export type BibleTestament = "Old Testament" | "New Testament";
export type PublicDomainTranslation = "KJV" | "ASV" | "WEB";
export type RestrictedTranslation = "NKJV" | "NIV" | "ESV" | "NLT" | "NASB" | "RSV" | "NRSV";
export type BibleTranslationCode = PublicDomainTranslation | RestrictedTranslation;

export interface CanonicalBibleBook {
  bookNumber: number;
  code: string;
  name: string;
  scrollmapperName: string;
  testament: BibleTestament;
  division: string;
  chapterCount: number;
  verseCount: number;
  chapterVerseCounts: number[];
  aliases: string[];
}

export interface TranslationPolicy {
  code: BibleTranslationCode;
  name: string;
  publicDomain: boolean;
  storedInDb: boolean;
  licenseNote: string;
}

export const BIBLE_TRANSLATIONS: Record<BibleTranslationCode, TranslationPolicy> = {
  KJV: { code: "KJV", name: "King James Version", publicDomain: true, storedInDb: true, licenseNote: "Public domain (US)" },
  ASV: { code: "ASV", name: "American Standard Version (1901)", publicDomain: true, storedInDb: true, licenseNote: "Public domain (US)" },
  WEB: { code: "WEB", name: "World English Bible", publicDomain: true, storedInDb: true, licenseNote: "Public domain worldwide" },
  NKJV: { code: "NKJV", name: "New King James Version", publicDomain: false, storedInDb: false, licenseNote: "Copyright Thomas Nelson — licensing required for unrestricted verbatim storage" },
  NIV: { code: "NIV", name: "New International Version", publicDomain: false, storedInDb: false, licenseNote: "Copyright Biblica — licensing required for unrestricted verbatim storage" },
  ESV: { code: "ESV", name: "English Standard Version", publicDomain: false, storedInDb: false, licenseNote: "Copyright Crossway — licensing required for unrestricted verbatim storage" },
  NLT: { code: "NLT", name: "New Living Translation", publicDomain: false, storedInDb: false, licenseNote: "Copyright Tyndale — licensing required for unrestricted verbatim storage" },
  NASB: { code: "NASB", name: "New American Standard Bible", publicDomain: false, storedInDb: false, licenseNote: "Copyright Lockman Foundation — licensing required for unrestricted verbatim storage" },
  RSV: { code: "RSV", name: "Revised Standard Version", publicDomain: false, storedInDb: false, licenseNote: "Copyright NCC — licensing required for unrestricted verbatim storage" },
  NRSV: { code: "NRSV", name: "New Revised Standard Version", publicDomain: false, storedInDb: false, licenseNote: "Copyright NCC — licensing required for unrestricted verbatim storage" },
};

export const PUBLIC_DOMAIN_TRANSLATIONS: PublicDomainTranslation[] = ["KJV", "ASV", "WEB"];

export const CANONICAL_BIBLE_BOOKS: CanonicalBibleBook[] = [
  {
    "bookNumber": 1,
    "code": "GEN",
    "name": "Genesis",
    "scrollmapperName": "Genesis",
    "testament": "Old Testament",
    "division": "Law (Pentateuch)",
    "chapterCount": 50,
    "verseCount": 1533,
    "chapterVerseCounts": [
      31,
      25,
      24,
      26,
      32,
      22,
      24,
      22,
      29,
      32,
      32,
      20,
      18,
      24,
      21,
      16,
      27,
      33,
      38,
      18,
      34,
      24,
      20,
      67,
      34,
      35,
      46,
      22,
      35,
      43,
      55,
      32,
      20,
      31,
      29,
      43,
      36,
      30,
      23,
      23,
      57,
      38,
      34,
      34,
      28,
      34,
      31,
      22,
      33,
      26
    ],
    "aliases": [
      "genesis",
      "gen",
      "ge",
      "gn"
    ]
  },
  {
    "bookNumber": 2,
    "code": "EXO",
    "name": "Exodus",
    "scrollmapperName": "Exodus",
    "testament": "Old Testament",
    "division": "Law (Pentateuch)",
    "chapterCount": 40,
    "verseCount": 1213,
    "chapterVerseCounts": [
      22,
      25,
      22,
      31,
      23,
      30,
      25,
      32,
      35,
      29,
      10,
      51,
      22,
      31,
      27,
      36,
      16,
      27,
      25,
      26,
      36,
      31,
      33,
      18,
      40,
      37,
      21,
      43,
      46,
      38,
      18,
      35,
      23,
      35,
      35,
      38,
      29,
      31,
      43,
      38
    ],
    "aliases": [
      "exodus",
      "exo",
      "exod",
      "ex"
    ]
  },
  {
    "bookNumber": 3,
    "code": "LEV",
    "name": "Leviticus",
    "scrollmapperName": "Leviticus",
    "testament": "Old Testament",
    "division": "Law (Pentateuch)",
    "chapterCount": 27,
    "verseCount": 859,
    "chapterVerseCounts": [
      17,
      16,
      17,
      35,
      19,
      30,
      38,
      36,
      24,
      20,
      47,
      8,
      59,
      57,
      33,
      34,
      16,
      30,
      37,
      27,
      24,
      33,
      44,
      23,
      55,
      46,
      34
    ],
    "aliases": [
      "leviticus",
      "lev",
      "le",
      "lv"
    ]
  },
  {
    "bookNumber": 4,
    "code": "NUM",
    "name": "Numbers",
    "scrollmapperName": "Numbers",
    "testament": "Old Testament",
    "division": "Law (Pentateuch)",
    "chapterCount": 36,
    "verseCount": 1288,
    "chapterVerseCounts": [
      54,
      34,
      51,
      49,
      31,
      27,
      89,
      26,
      23,
      36,
      35,
      16,
      33,
      45,
      41,
      50,
      13,
      32,
      22,
      29,
      35,
      41,
      30,
      25,
      18,
      65,
      23,
      31,
      40,
      16,
      54,
      42,
      56,
      29,
      34,
      13
    ],
    "aliases": [
      "numbers",
      "num",
      "nu",
      "nm",
      "nb"
    ]
  },
  {
    "bookNumber": 5,
    "code": "DEU",
    "name": "Deuteronomy",
    "scrollmapperName": "Deuteronomy",
    "testament": "Old Testament",
    "division": "Law (Pentateuch)",
    "chapterCount": 34,
    "verseCount": 959,
    "chapterVerseCounts": [
      46,
      37,
      29,
      49,
      33,
      25,
      26,
      20,
      29,
      22,
      32,
      32,
      18,
      29,
      23,
      22,
      20,
      22,
      21,
      20,
      23,
      30,
      25,
      22,
      19,
      19,
      26,
      68,
      29,
      20,
      30,
      52,
      29,
      12
    ],
    "aliases": [
      "deuteronomy",
      "deu",
      "deut",
      "dt"
    ]
  },
  {
    "bookNumber": 6,
    "code": "JOS",
    "name": "Joshua",
    "scrollmapperName": "Joshua",
    "testament": "Old Testament",
    "division": "Historical Books",
    "chapterCount": 24,
    "verseCount": 658,
    "chapterVerseCounts": [
      18,
      24,
      17,
      24,
      15,
      27,
      26,
      35,
      27,
      43,
      23,
      24,
      33,
      15,
      63,
      10,
      18,
      28,
      51,
      9,
      45,
      34,
      16,
      33
    ],
    "aliases": [
      "joshua",
      "jos",
      "josh",
      "jsh"
    ]
  },
  {
    "bookNumber": 7,
    "code": "JDG",
    "name": "Judges",
    "scrollmapperName": "Judges",
    "testament": "Old Testament",
    "division": "Historical Books",
    "chapterCount": 21,
    "verseCount": 618,
    "chapterVerseCounts": [
      36,
      23,
      31,
      24,
      31,
      40,
      25,
      35,
      57,
      18,
      40,
      15,
      25,
      20,
      20,
      31,
      13,
      31,
      30,
      48,
      25
    ],
    "aliases": [
      "judges",
      "jdg",
      "judg",
      "jg",
      "jdgs"
    ]
  },
  {
    "bookNumber": 8,
    "code": "RUT",
    "name": "Ruth",
    "scrollmapperName": "Ruth",
    "testament": "Old Testament",
    "division": "Historical Books",
    "chapterCount": 4,
    "verseCount": 85,
    "chapterVerseCounts": [
      22,
      23,
      18,
      22
    ],
    "aliases": [
      "ruth",
      "rut",
      "rth"
    ]
  },
  {
    "bookNumber": 9,
    "code": "1SA",
    "name": "1 Samuel",
    "scrollmapperName": "I Samuel",
    "testament": "Old Testament",
    "division": "Historical Books",
    "chapterCount": 31,
    "verseCount": 810,
    "chapterVerseCounts": [
      28,
      36,
      21,
      22,
      12,
      21,
      17,
      22,
      27,
      27,
      15,
      25,
      23,
      52,
      35,
      23,
      58,
      30,
      24,
      42,
      15,
      23,
      29,
      22,
      44,
      25,
      12,
      25,
      11,
      31,
      13
    ],
    "aliases": [
      "1 samuel",
      "i samuel",
      "1sa",
      "1 sam",
      "1sam",
      "1 sa",
      "i sam",
      "1st samuel"
    ]
  },
  {
    "bookNumber": 10,
    "code": "2SA",
    "name": "2 Samuel",
    "scrollmapperName": "II Samuel",
    "testament": "Old Testament",
    "division": "Historical Books",
    "chapterCount": 24,
    "verseCount": 695,
    "chapterVerseCounts": [
      27,
      32,
      39,
      12,
      25,
      23,
      29,
      18,
      13,
      19,
      27,
      31,
      39,
      33,
      37,
      23,
      29,
      33,
      43,
      26,
      22,
      51,
      39,
      25
    ],
    "aliases": [
      "2 samuel",
      "ii samuel",
      "2sa",
      "2 sam",
      "2sam",
      "2 sa",
      "ii sam",
      "2nd samuel"
    ]
  },
  {
    "bookNumber": 11,
    "code": "1KI",
    "name": "1 Kings",
    "scrollmapperName": "I Kings",
    "testament": "Old Testament",
    "division": "Historical Books",
    "chapterCount": 22,
    "verseCount": 816,
    "chapterVerseCounts": [
      53,
      46,
      28,
      34,
      18,
      38,
      51,
      66,
      28,
      29,
      43,
      33,
      34,
      31,
      34,
      34,
      24,
      46,
      21,
      43,
      29,
      53
    ],
    "aliases": [
      "1 kings",
      "i kings",
      "1ki",
      "1 kgs",
      "1kgs",
      "1 ki",
      "1st kings"
    ]
  },
  {
    "bookNumber": 12,
    "code": "2KI",
    "name": "2 Kings",
    "scrollmapperName": "II Kings",
    "testament": "Old Testament",
    "division": "Historical Books",
    "chapterCount": 25,
    "verseCount": 719,
    "chapterVerseCounts": [
      18,
      25,
      27,
      44,
      27,
      33,
      20,
      29,
      37,
      36,
      21,
      21,
      25,
      29,
      38,
      20,
      41,
      37,
      37,
      21,
      26,
      20,
      37,
      20,
      30
    ],
    "aliases": [
      "2 kings",
      "ii kings",
      "2ki",
      "2 kgs",
      "2kgs",
      "2 ki",
      "2nd kings"
    ]
  },
  {
    "bookNumber": 13,
    "code": "1CH",
    "name": "1 Chronicles",
    "scrollmapperName": "I Chronicles",
    "testament": "Old Testament",
    "division": "Historical Books",
    "chapterCount": 29,
    "verseCount": 942,
    "chapterVerseCounts": [
      54,
      55,
      24,
      43,
      26,
      81,
      40,
      40,
      44,
      14,
      47,
      40,
      14,
      17,
      29,
      43,
      27,
      17,
      19,
      8,
      30,
      19,
      32,
      31,
      31,
      32,
      34,
      21,
      30
    ],
    "aliases": [
      "1 chronicles",
      "i chronicles",
      "1ch",
      "1 chr",
      "1chr",
      "1 ch",
      "1 chron",
      "1st chronicles"
    ]
  },
  {
    "bookNumber": 14,
    "code": "2CH",
    "name": "2 Chronicles",
    "scrollmapperName": "II Chronicles",
    "testament": "Old Testament",
    "division": "Historical Books",
    "chapterCount": 36,
    "verseCount": 822,
    "chapterVerseCounts": [
      17,
      18,
      17,
      22,
      14,
      42,
      22,
      18,
      31,
      19,
      23,
      16,
      22,
      15,
      19,
      14,
      19,
      34,
      11,
      37,
      20,
      12,
      21,
      27,
      28,
      23,
      9,
      27,
      36,
      27,
      21,
      33,
      25,
      33,
      27,
      23
    ],
    "aliases": [
      "2 chronicles",
      "ii chronicles",
      "2ch",
      "2 chr",
      "2chr",
      "2 ch",
      "2 chron",
      "2nd chronicles"
    ]
  },
  {
    "bookNumber": 15,
    "code": "EZR",
    "name": "Ezra",
    "scrollmapperName": "Ezra",
    "testament": "Old Testament",
    "division": "Historical Books",
    "chapterCount": 10,
    "verseCount": 280,
    "chapterVerseCounts": [
      11,
      70,
      13,
      24,
      17,
      22,
      28,
      36,
      15,
      44
    ],
    "aliases": [
      "ezra",
      "ezr"
    ]
  },
  {
    "bookNumber": 16,
    "code": "NEH",
    "name": "Nehemiah",
    "scrollmapperName": "Nehemiah",
    "testament": "Old Testament",
    "division": "Historical Books",
    "chapterCount": 13,
    "verseCount": 406,
    "chapterVerseCounts": [
      11,
      20,
      32,
      23,
      19,
      19,
      73,
      18,
      38,
      39,
      36,
      47,
      31
    ],
    "aliases": [
      "nehemiah",
      "neh",
      "ne"
    ]
  },
  {
    "bookNumber": 17,
    "code": "EST",
    "name": "Esther",
    "scrollmapperName": "Esther",
    "testament": "Old Testament",
    "division": "Historical Books",
    "chapterCount": 10,
    "verseCount": 167,
    "chapterVerseCounts": [
      22,
      23,
      15,
      17,
      14,
      14,
      10,
      17,
      32,
      3
    ],
    "aliases": [
      "esther",
      "est",
      "esth",
      "es"
    ]
  },
  {
    "bookNumber": 18,
    "code": "JOB",
    "name": "Job",
    "scrollmapperName": "Job",
    "testament": "Old Testament",
    "division": "Wisdom & Poetry",
    "chapterCount": 42,
    "verseCount": 1070,
    "chapterVerseCounts": [
      22,
      13,
      26,
      21,
      27,
      30,
      21,
      22,
      35,
      22,
      20,
      25,
      28,
      22,
      35,
      22,
      16,
      21,
      29,
      29,
      34,
      30,
      17,
      25,
      6,
      14,
      23,
      28,
      25,
      31,
      40,
      22,
      33,
      37,
      16,
      33,
      24,
      41,
      30,
      24,
      34,
      17
    ],
    "aliases": [
      "job",
      "jb"
    ]
  },
  {
    "bookNumber": 19,
    "code": "PSA",
    "name": "Psalm",
    "scrollmapperName": "Psalms",
    "testament": "Old Testament",
    "division": "Wisdom & Poetry",
    "chapterCount": 150,
    "verseCount": 2461,
    "chapterVerseCounts": [
      6,
      12,
      8,
      8,
      12,
      10,
      17,
      9,
      20,
      18,
      7,
      8,
      6,
      7,
      5,
      11,
      15,
      50,
      14,
      9,
      13,
      31,
      6,
      10,
      22,
      12,
      14,
      9,
      11,
      12,
      24,
      11,
      22,
      22,
      28,
      12,
      40,
      22,
      13,
      17,
      13,
      11,
      5,
      26,
      17,
      11,
      9,
      14,
      20,
      23,
      19,
      9,
      6,
      7,
      23,
      13,
      11,
      11,
      17,
      12,
      8,
      12,
      11,
      10,
      13,
      20,
      7,
      35,
      36,
      5,
      24,
      20,
      28,
      23,
      10,
      12,
      20,
      72,
      13,
      19,
      16,
      8,
      18,
      12,
      13,
      17,
      7,
      18,
      52,
      17,
      16,
      15,
      5,
      23,
      11,
      13,
      12,
      9,
      9,
      5,
      8,
      28,
      22,
      35,
      45,
      48,
      43,
      13,
      31,
      7,
      10,
      10,
      9,
      8,
      18,
      19,
      2,
      29,
      176,
      7,
      8,
      9,
      4,
      8,
      5,
      6,
      5,
      6,
      8,
      8,
      3,
      18,
      3,
      3,
      21,
      26,
      9,
      8,
      24,
      13,
      10,
      7,
      12,
      15,
      21,
      10,
      20,
      14,
      9,
      6
    ],
    "aliases": [
      "psalm",
      "psalms",
      "psa",
      "ps",
      "pss"
    ]
  },
  {
    "bookNumber": 20,
    "code": "PRO",
    "name": "Proverbs",
    "scrollmapperName": "Proverbs",
    "testament": "Old Testament",
    "division": "Wisdom & Poetry",
    "chapterCount": 31,
    "verseCount": 915,
    "chapterVerseCounts": [
      33,
      22,
      35,
      27,
      23,
      35,
      27,
      36,
      18,
      32,
      31,
      28,
      25,
      35,
      33,
      33,
      28,
      24,
      29,
      30,
      31,
      29,
      35,
      34,
      28,
      28,
      27,
      28,
      27,
      33,
      31
    ],
    "aliases": [
      "proverbs",
      "pro",
      "prov",
      "pr",
      "prv"
    ]
  },
  {
    "bookNumber": 21,
    "code": "ECC",
    "name": "Ecclesiastes",
    "scrollmapperName": "Ecclesiastes",
    "testament": "Old Testament",
    "division": "Wisdom & Poetry",
    "chapterCount": 12,
    "verseCount": 222,
    "chapterVerseCounts": [
      18,
      26,
      22,
      16,
      20,
      12,
      29,
      17,
      18,
      20,
      10,
      14
    ],
    "aliases": [
      "ecclesiastes",
      "ecc",
      "eccl",
      "eccles",
      "qoh"
    ]
  },
  {
    "bookNumber": 22,
    "code": "SNG",
    "name": "Song of Solomon",
    "scrollmapperName": "Song of Solomon",
    "testament": "Old Testament",
    "division": "Wisdom & Poetry",
    "chapterCount": 8,
    "verseCount": 117,
    "chapterVerseCounts": [
      17,
      17,
      11,
      16,
      16,
      13,
      13,
      14
    ],
    "aliases": [
      "song of solomon",
      "sng",
      "song of songs",
      "song",
      "sos",
      "cant"
    ]
  },
  {
    "bookNumber": 23,
    "code": "ISA",
    "name": "Isaiah",
    "scrollmapperName": "Isaiah",
    "testament": "Old Testament",
    "division": "Major Prophets",
    "chapterCount": 66,
    "verseCount": 1292,
    "chapterVerseCounts": [
      31,
      22,
      26,
      6,
      30,
      13,
      25,
      22,
      21,
      34,
      16,
      6,
      22,
      32,
      9,
      14,
      14,
      7,
      25,
      6,
      17,
      25,
      18,
      23,
      12,
      21,
      13,
      29,
      24,
      33,
      9,
      20,
      24,
      17,
      10,
      22,
      38,
      22,
      8,
      31,
      29,
      25,
      28,
      28,
      25,
      13,
      15,
      22,
      26,
      11,
      23,
      15,
      12,
      17,
      13,
      12,
      21,
      14,
      21,
      22,
      11,
      12,
      19,
      12,
      25,
      24
    ],
    "aliases": [
      "isaiah",
      "isa",
      "is"
    ]
  },
  {
    "bookNumber": 24,
    "code": "JER",
    "name": "Jeremiah",
    "scrollmapperName": "Jeremiah",
    "testament": "Old Testament",
    "division": "Major Prophets",
    "chapterCount": 52,
    "verseCount": 1364,
    "chapterVerseCounts": [
      19,
      37,
      25,
      31,
      31,
      30,
      34,
      22,
      26,
      25,
      23,
      17,
      27,
      22,
      21,
      21,
      27,
      23,
      15,
      18,
      14,
      30,
      40,
      10,
      38,
      24,
      22,
      17,
      32,
      24,
      40,
      44,
      26,
      22,
      19,
      32,
      21,
      28,
      18,
      16,
      18,
      22,
      13,
      30,
      5,
      28,
      7,
      47,
      39,
      46,
      64,
      34
    ],
    "aliases": [
      "jeremiah",
      "jer",
      "je",
      "jr"
    ]
  },
  {
    "bookNumber": 25,
    "code": "LAM",
    "name": "Lamentations",
    "scrollmapperName": "Lamentations",
    "testament": "Old Testament",
    "division": "Major Prophets",
    "chapterCount": 5,
    "verseCount": 154,
    "chapterVerseCounts": [
      22,
      22,
      66,
      22,
      22
    ],
    "aliases": [
      "lamentations",
      "lam",
      "la"
    ]
  },
  {
    "bookNumber": 26,
    "code": "EZK",
    "name": "Ezekiel",
    "scrollmapperName": "Ezekiel",
    "testament": "Old Testament",
    "division": "Major Prophets",
    "chapterCount": 48,
    "verseCount": 1273,
    "chapterVerseCounts": [
      28,
      10,
      27,
      17,
      17,
      14,
      27,
      18,
      11,
      22,
      25,
      28,
      23,
      23,
      8,
      63,
      24,
      32,
      14,
      49,
      32,
      31,
      49,
      27,
      17,
      21,
      36,
      26,
      21,
      26,
      18,
      32,
      33,
      31,
      15,
      38,
      28,
      23,
      29,
      49,
      26,
      20,
      27,
      31,
      25,
      24,
      23,
      35
    ],
    "aliases": [
      "ezekiel",
      "ezk",
      "ezek",
      "eze"
    ]
  },
  {
    "bookNumber": 27,
    "code": "DAN",
    "name": "Daniel",
    "scrollmapperName": "Daniel",
    "testament": "Old Testament",
    "division": "Major Prophets",
    "chapterCount": 12,
    "verseCount": 357,
    "chapterVerseCounts": [
      21,
      49,
      30,
      37,
      31,
      28,
      28,
      27,
      27,
      21,
      45,
      13
    ],
    "aliases": [
      "daniel",
      "dan",
      "da",
      "dn"
    ]
  },
  {
    "bookNumber": 28,
    "code": "HOS",
    "name": "Hosea",
    "scrollmapperName": "Hosea",
    "testament": "Old Testament",
    "division": "Minor Prophets",
    "chapterCount": 14,
    "verseCount": 197,
    "chapterVerseCounts": [
      11,
      23,
      5,
      19,
      15,
      11,
      16,
      14,
      17,
      15,
      12,
      14,
      16,
      9
    ],
    "aliases": [
      "hosea",
      "hos",
      "ho"
    ]
  },
  {
    "bookNumber": 29,
    "code": "JOL",
    "name": "Joel",
    "scrollmapperName": "Joel",
    "testament": "Old Testament",
    "division": "Minor Prophets",
    "chapterCount": 3,
    "verseCount": 73,
    "chapterVerseCounts": [
      20,
      32,
      21
    ],
    "aliases": [
      "joel",
      "jol",
      "jl"
    ]
  },
  {
    "bookNumber": 30,
    "code": "AMO",
    "name": "Amos",
    "scrollmapperName": "Amos",
    "testament": "Old Testament",
    "division": "Minor Prophets",
    "chapterCount": 9,
    "verseCount": 146,
    "chapterVerseCounts": [
      15,
      16,
      15,
      13,
      27,
      14,
      17,
      14,
      15
    ],
    "aliases": [
      "amos",
      "amo",
      "am"
    ]
  },
  {
    "bookNumber": 31,
    "code": "OBA",
    "name": "Obadiah",
    "scrollmapperName": "Obadiah",
    "testament": "Old Testament",
    "division": "Minor Prophets",
    "chapterCount": 1,
    "verseCount": 21,
    "chapterVerseCounts": [
      21
    ],
    "aliases": [
      "obadiah",
      "oba",
      "obad",
      "ob"
    ]
  },
  {
    "bookNumber": 32,
    "code": "JON",
    "name": "Jonah",
    "scrollmapperName": "Jonah",
    "testament": "Old Testament",
    "division": "Minor Prophets",
    "chapterCount": 4,
    "verseCount": 48,
    "chapterVerseCounts": [
      17,
      10,
      10,
      11
    ],
    "aliases": [
      "jonah",
      "jon",
      "jnh"
    ]
  },
  {
    "bookNumber": 33,
    "code": "MIC",
    "name": "Micah",
    "scrollmapperName": "Micah",
    "testament": "Old Testament",
    "division": "Minor Prophets",
    "chapterCount": 7,
    "verseCount": 105,
    "chapterVerseCounts": [
      16,
      13,
      12,
      13,
      15,
      16,
      20
    ],
    "aliases": [
      "micah",
      "mic",
      "mi"
    ]
  },
  {
    "bookNumber": 34,
    "code": "NAM",
    "name": "Nahum",
    "scrollmapperName": "Nahum",
    "testament": "Old Testament",
    "division": "Minor Prophets",
    "chapterCount": 3,
    "verseCount": 47,
    "chapterVerseCounts": [
      15,
      13,
      19
    ],
    "aliases": [
      "nahum",
      "nam",
      "nah",
      "na"
    ]
  },
  {
    "bookNumber": 35,
    "code": "HAB",
    "name": "Habakkuk",
    "scrollmapperName": "Habakkuk",
    "testament": "Old Testament",
    "division": "Minor Prophets",
    "chapterCount": 3,
    "verseCount": 56,
    "chapterVerseCounts": [
      17,
      20,
      19
    ],
    "aliases": [
      "habakkuk",
      "hab",
      "hb"
    ]
  },
  {
    "bookNumber": 36,
    "code": "ZEP",
    "name": "Zephaniah",
    "scrollmapperName": "Zephaniah",
    "testament": "Old Testament",
    "division": "Minor Prophets",
    "chapterCount": 3,
    "verseCount": 53,
    "chapterVerseCounts": [
      18,
      15,
      20
    ],
    "aliases": [
      "zephaniah",
      "zep",
      "zeph",
      "zp"
    ]
  },
  {
    "bookNumber": 37,
    "code": "HAG",
    "name": "Haggai",
    "scrollmapperName": "Haggai",
    "testament": "Old Testament",
    "division": "Minor Prophets",
    "chapterCount": 2,
    "verseCount": 38,
    "chapterVerseCounts": [
      15,
      23
    ],
    "aliases": [
      "haggai",
      "hag",
      "hg"
    ]
  },
  {
    "bookNumber": 38,
    "code": "ZEC",
    "name": "Zechariah",
    "scrollmapperName": "Zechariah",
    "testament": "Old Testament",
    "division": "Minor Prophets",
    "chapterCount": 14,
    "verseCount": 211,
    "chapterVerseCounts": [
      21,
      13,
      10,
      14,
      11,
      15,
      14,
      23,
      17,
      12,
      17,
      14,
      9,
      21
    ],
    "aliases": [
      "zechariah",
      "zec",
      "zech",
      "zc"
    ]
  },
  {
    "bookNumber": 39,
    "code": "MAL",
    "name": "Malachi",
    "scrollmapperName": "Malachi",
    "testament": "Old Testament",
    "division": "Minor Prophets",
    "chapterCount": 4,
    "verseCount": 55,
    "chapterVerseCounts": [
      14,
      17,
      18,
      6
    ],
    "aliases": [
      "malachi",
      "mal",
      "ml"
    ]
  },
  {
    "bookNumber": 40,
    "code": "MAT",
    "name": "Matthew",
    "scrollmapperName": "Matthew",
    "testament": "New Testament",
    "division": "Gospels",
    "chapterCount": 28,
    "verseCount": 1071,
    "chapterVerseCounts": [
      25,
      23,
      17,
      25,
      48,
      34,
      29,
      34,
      38,
      42,
      30,
      50,
      58,
      36,
      39,
      28,
      27,
      35,
      30,
      34,
      46,
      46,
      39,
      51,
      46,
      75,
      66,
      20
    ],
    "aliases": [
      "matthew",
      "mat",
      "matt",
      "mt"
    ]
  },
  {
    "bookNumber": 41,
    "code": "MRK",
    "name": "Mark",
    "scrollmapperName": "Mark",
    "testament": "New Testament",
    "division": "Gospels",
    "chapterCount": 16,
    "verseCount": 678,
    "chapterVerseCounts": [
      45,
      28,
      35,
      41,
      43,
      56,
      37,
      38,
      50,
      52,
      33,
      44,
      37,
      72,
      47,
      20
    ],
    "aliases": [
      "mark",
      "mrk",
      "mk",
      "mr"
    ]
  },
  {
    "bookNumber": 42,
    "code": "LUK",
    "name": "Luke",
    "scrollmapperName": "Luke",
    "testament": "New Testament",
    "division": "Gospels",
    "chapterCount": 24,
    "verseCount": 1151,
    "chapterVerseCounts": [
      80,
      52,
      38,
      44,
      39,
      49,
      50,
      56,
      62,
      42,
      54,
      59,
      35,
      35,
      32,
      31,
      37,
      43,
      48,
      47,
      38,
      71,
      56,
      53
    ],
    "aliases": [
      "luke",
      "luk",
      "lk"
    ]
  },
  {
    "bookNumber": 43,
    "code": "JHN",
    "name": "John",
    "scrollmapperName": "John",
    "testament": "New Testament",
    "division": "Gospels",
    "chapterCount": 21,
    "verseCount": 879,
    "chapterVerseCounts": [
      51,
      25,
      36,
      54,
      47,
      71,
      53,
      59,
      41,
      42,
      57,
      50,
      38,
      31,
      27,
      33,
      26,
      40,
      42,
      31,
      25
    ],
    "aliases": [
      "john",
      "jhn",
      "jn"
    ]
  },
  {
    "bookNumber": 44,
    "code": "ACT",
    "name": "Acts",
    "scrollmapperName": "Acts",
    "testament": "New Testament",
    "division": "Church History",
    "chapterCount": 28,
    "verseCount": 1007,
    "chapterVerseCounts": [
      26,
      47,
      26,
      37,
      42,
      15,
      60,
      40,
      43,
      48,
      30,
      25,
      52,
      28,
      41,
      40,
      34,
      28,
      41,
      38,
      40,
      30,
      35,
      27,
      27,
      32,
      44,
      31
    ],
    "aliases": [
      "acts",
      "act",
      "ac"
    ]
  },
  {
    "bookNumber": 45,
    "code": "ROM",
    "name": "Romans",
    "scrollmapperName": "Romans",
    "testament": "New Testament",
    "division": "Pauline Epistles",
    "chapterCount": 16,
    "verseCount": 433,
    "chapterVerseCounts": [
      32,
      29,
      31,
      25,
      21,
      23,
      25,
      39,
      33,
      21,
      36,
      21,
      14,
      23,
      33,
      27
    ],
    "aliases": [
      "romans",
      "rom",
      "ro",
      "rm"
    ]
  },
  {
    "bookNumber": 46,
    "code": "1CO",
    "name": "1 Corinthians",
    "scrollmapperName": "I Corinthians",
    "testament": "New Testament",
    "division": "Pauline Epistles",
    "chapterCount": 16,
    "verseCount": 437,
    "chapterVerseCounts": [
      31,
      16,
      23,
      21,
      13,
      20,
      40,
      13,
      27,
      33,
      34,
      31,
      13,
      40,
      58,
      24
    ],
    "aliases": [
      "1 corinthians",
      "i corinthians",
      "1co",
      "1 cor",
      "1cor",
      "1 co",
      "1st corinthians"
    ]
  },
  {
    "bookNumber": 47,
    "code": "2CO",
    "name": "2 Corinthians",
    "scrollmapperName": "II Corinthians",
    "testament": "New Testament",
    "division": "Pauline Epistles",
    "chapterCount": 13,
    "verseCount": 257,
    "chapterVerseCounts": [
      24,
      17,
      18,
      18,
      21,
      18,
      16,
      24,
      15,
      18,
      33,
      21,
      14
    ],
    "aliases": [
      "2 corinthians",
      "ii corinthians",
      "2co",
      "2 cor",
      "2cor",
      "2 co",
      "2nd corinthians"
    ]
  },
  {
    "bookNumber": 48,
    "code": "GAL",
    "name": "Galatians",
    "scrollmapperName": "Galatians",
    "testament": "New Testament",
    "division": "Pauline Epistles",
    "chapterCount": 6,
    "verseCount": 149,
    "chapterVerseCounts": [
      24,
      21,
      29,
      31,
      26,
      18
    ],
    "aliases": [
      "galatians",
      "gal",
      "ga"
    ]
  },
  {
    "bookNumber": 49,
    "code": "EPH",
    "name": "Ephesians",
    "scrollmapperName": "Ephesians",
    "testament": "New Testament",
    "division": "Pauline Epistles",
    "chapterCount": 6,
    "verseCount": 155,
    "chapterVerseCounts": [
      23,
      22,
      21,
      32,
      33,
      24
    ],
    "aliases": [
      "ephesians",
      "eph",
      "ephes"
    ]
  },
  {
    "bookNumber": 50,
    "code": "PHP",
    "name": "Philippians",
    "scrollmapperName": "Philippians",
    "testament": "New Testament",
    "division": "Pauline Epistles",
    "chapterCount": 4,
    "verseCount": 104,
    "chapterVerseCounts": [
      30,
      30,
      21,
      23
    ],
    "aliases": [
      "philippians",
      "php",
      "phil",
      "pp"
    ]
  },
  {
    "bookNumber": 51,
    "code": "COL",
    "name": "Colossians",
    "scrollmapperName": "Colossians",
    "testament": "New Testament",
    "division": "Pauline Epistles",
    "chapterCount": 4,
    "verseCount": 95,
    "chapterVerseCounts": [
      29,
      23,
      25,
      18
    ],
    "aliases": [
      "colossians",
      "col",
      "co"
    ]
  },
  {
    "bookNumber": 52,
    "code": "1TH",
    "name": "1 Thessalonians",
    "scrollmapperName": "I Thessalonians",
    "testament": "New Testament",
    "division": "Pauline Epistles",
    "chapterCount": 5,
    "verseCount": 89,
    "chapterVerseCounts": [
      10,
      20,
      13,
      18,
      28
    ],
    "aliases": [
      "1 thessalonians",
      "i thessalonians",
      "1th",
      "1 thess",
      "1thess",
      "1 th",
      "1st thessalonians"
    ]
  },
  {
    "bookNumber": 53,
    "code": "2TH",
    "name": "2 Thessalonians",
    "scrollmapperName": "II Thessalonians",
    "testament": "New Testament",
    "division": "Pauline Epistles",
    "chapterCount": 3,
    "verseCount": 47,
    "chapterVerseCounts": [
      12,
      17,
      18
    ],
    "aliases": [
      "2 thessalonians",
      "ii thessalonians",
      "2th",
      "2 thess",
      "2thess",
      "2 th",
      "2nd thessalonians"
    ]
  },
  {
    "bookNumber": 54,
    "code": "1TI",
    "name": "1 Timothy",
    "scrollmapperName": "I Timothy",
    "testament": "New Testament",
    "division": "Pauline Epistles",
    "chapterCount": 6,
    "verseCount": 113,
    "chapterVerseCounts": [
      20,
      15,
      16,
      16,
      25,
      21
    ],
    "aliases": [
      "1 timothy",
      "i timothy",
      "1ti",
      "1 tim",
      "1tim",
      "1 ti",
      "1st timothy"
    ]
  },
  {
    "bookNumber": 55,
    "code": "2TI",
    "name": "2 Timothy",
    "scrollmapperName": "II Timothy",
    "testament": "New Testament",
    "division": "Pauline Epistles",
    "chapterCount": 4,
    "verseCount": 83,
    "chapterVerseCounts": [
      18,
      26,
      17,
      22
    ],
    "aliases": [
      "2 timothy",
      "ii timothy",
      "2ti",
      "2 tim",
      "2tim",
      "2 ti",
      "2nd timothy"
    ]
  },
  {
    "bookNumber": 56,
    "code": "TIT",
    "name": "Titus",
    "scrollmapperName": "Titus",
    "testament": "New Testament",
    "division": "Pauline Epistles",
    "chapterCount": 3,
    "verseCount": 46,
    "chapterVerseCounts": [
      16,
      15,
      15
    ],
    "aliases": [
      "titus",
      "tit",
      "ti"
    ]
  },
  {
    "bookNumber": 57,
    "code": "PHM",
    "name": "Philemon",
    "scrollmapperName": "Philemon",
    "testament": "New Testament",
    "division": "Pauline Epistles",
    "chapterCount": 1,
    "verseCount": 25,
    "chapterVerseCounts": [
      25
    ],
    "aliases": [
      "philemon",
      "phm",
      "phlm",
      "philem"
    ]
  },
  {
    "bookNumber": 58,
    "code": "HEB",
    "name": "Hebrews",
    "scrollmapperName": "Hebrews",
    "testament": "New Testament",
    "division": "General Epistles",
    "chapterCount": 13,
    "verseCount": 303,
    "chapterVerseCounts": [
      14,
      18,
      19,
      16,
      14,
      20,
      28,
      13,
      28,
      39,
      40,
      29,
      25
    ],
    "aliases": [
      "hebrews",
      "heb",
      "he"
    ]
  },
  {
    "bookNumber": 59,
    "code": "JAS",
    "name": "James",
    "scrollmapperName": "James",
    "testament": "New Testament",
    "division": "General Epistles",
    "chapterCount": 5,
    "verseCount": 108,
    "chapterVerseCounts": [
      27,
      26,
      18,
      17,
      20
    ],
    "aliases": [
      "james",
      "jas",
      "jm"
    ]
  },
  {
    "bookNumber": 60,
    "code": "1PE",
    "name": "1 Peter",
    "scrollmapperName": "I Peter",
    "testament": "New Testament",
    "division": "General Epistles",
    "chapterCount": 5,
    "verseCount": 105,
    "chapterVerseCounts": [
      25,
      25,
      22,
      19,
      14
    ],
    "aliases": [
      "1 peter",
      "i peter",
      "1pe",
      "1 pet",
      "1pet",
      "1 pe",
      "1st peter"
    ]
  },
  {
    "bookNumber": 61,
    "code": "2PE",
    "name": "2 Peter",
    "scrollmapperName": "II Peter",
    "testament": "New Testament",
    "division": "General Epistles",
    "chapterCount": 3,
    "verseCount": 61,
    "chapterVerseCounts": [
      21,
      22,
      18
    ],
    "aliases": [
      "2 peter",
      "ii peter",
      "2pe",
      "2 pet",
      "2pet",
      "2 pe",
      "2nd peter"
    ]
  },
  {
    "bookNumber": 62,
    "code": "1JN",
    "name": "1 John",
    "scrollmapperName": "I John",
    "testament": "New Testament",
    "division": "General Epistles",
    "chapterCount": 5,
    "verseCount": 105,
    "chapterVerseCounts": [
      10,
      29,
      24,
      21,
      21
    ],
    "aliases": [
      "1 john",
      "i john",
      "1jn",
      "1john",
      "1 jn",
      "1 jhn",
      "1st john"
    ]
  },
  {
    "bookNumber": 63,
    "code": "2JN",
    "name": "2 John",
    "scrollmapperName": "II John",
    "testament": "New Testament",
    "division": "General Epistles",
    "chapterCount": 1,
    "verseCount": 13,
    "chapterVerseCounts": [
      13
    ],
    "aliases": [
      "2 john",
      "ii john",
      "2jn",
      "2john",
      "2 jn",
      "2 jhn",
      "2nd john"
    ]
  },
  {
    "bookNumber": 64,
    "code": "3JN",
    "name": "3 John",
    "scrollmapperName": "III John",
    "testament": "New Testament",
    "division": "General Epistles",
    "chapterCount": 1,
    "verseCount": 14,
    "chapterVerseCounts": [
      14
    ],
    "aliases": [
      "3 john",
      "iii john",
      "3jn",
      "3john",
      "3 jn",
      "3 jhn",
      "3rd john"
    ]
  },
  {
    "bookNumber": 65,
    "code": "JUD",
    "name": "Jude",
    "scrollmapperName": "Jude",
    "testament": "New Testament",
    "division": "General Epistles",
    "chapterCount": 1,
    "verseCount": 25,
    "chapterVerseCounts": [
      25
    ],
    "aliases": [
      "jude",
      "jud",
      "jd"
    ]
  },
  {
    "bookNumber": 66,
    "code": "REV",
    "name": "Revelation",
    "scrollmapperName": "Revelation of John",
    "testament": "New Testament",
    "division": "Apocalyptic",
    "chapterCount": 22,
    "verseCount": 404,
    "chapterVerseCounts": [
      20,
      29,
      22,
      11,
      14,
      17,
      17,
      13,
      21,
      11,
      19,
      17,
      18,
      20,
      8,
      21,
      18,
      24,
      21,
      15,
      27,
      21
    ],
    "aliases": [
      "revelation",
      "revelation of john",
      "rev",
      "re",
      "rv",
      "apocalypse"
    ]
  }
];

const BOOK_BY_ALIAS = new Map<string, CanonicalBibleBook>();
const BOOK_BY_NUMBER = new Map<number, CanonicalBibleBook>();
const BOOK_BY_CODE = new Map<string, CanonicalBibleBook>();

for (const book of CANONICAL_BIBLE_BOOKS) {
  BOOK_BY_NUMBER.set(book.bookNumber, book);
  BOOK_BY_CODE.set(book.code.toUpperCase(), book);
  for (const alias of book.aliases) {
    BOOK_BY_ALIAS.set(alias.toLowerCase().replace(/\s+/g, " ").trim(), book);
  }
}

// Common misspellings & USFM/OpenBible codes
const EXTRA_ALIASES: Record<string, string> = {
  ps: "PSA",
  psalms: "PSA",
  psalm: "PSA",
  "song of solomon": "SNG",
  "song of songs": "SNG",
  revelations: "REV",
  revelation: "REV",
  phillipians: "PHP",
  philipians: "PHP",
  corinthian: "1CO",
  galations: "GAL",
  ephesian: "EPH",
  mathew: "MAT",
  matt: "MAT",
  mark: "MRK",
  luke: "LUK",
  john: "JHN",
  romans: "ROM",
  isaiah: "ISA",
  isiah: "ISA",
  jeremiah: "JER",
  ezekiel: "EZK",
  deuteronomy: "DEU",
  exod: "EXO",
  deut: "DEU",
  josh: "JOS",
  judg: "JDG",
  prov: "PRO",
  eccl: "ECC",
  ezek: "EZK",
  obad: "OBA",
  nah: "NAM",
  zeph: "ZEP",
  zech: "ZEC",
  phil: "PHP",
  phlm: "PHM",
  "1sam": "1SA",
  "2sam": "2SA",
  "1kgs": "1KI",
  "2kgs": "2KI",
  "1chr": "1CH",
  "2chr": "2CH",
  "1cor": "1CO",
  "2cor": "2CO",
  "1thess": "1TH",
  "2thess": "2TH",
  "1tim": "1TI",
  "2tim": "2TI",
  "1pet": "1PE",
  "2pet": "2PE",
  "1john": "1JN",
  "2john": "2JN",
  "3john": "3JN",
};

for (const [alias, code] of Object.entries(EXTRA_ALIASES)) {
  const b = BOOK_BY_CODE.get(code);
  if (b && !BOOK_BY_ALIAS.has(alias)) BOOK_BY_ALIAS.set(alias, b);
}

export function resolveCanonicalBook(rawBook: string): CanonicalBibleBook | null {
  const norm = rawBook
    .replace(/\./g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
  if (!norm) return null;
  const direct = BOOK_BY_ALIAS.get(norm) || BOOK_BY_CODE.get(norm.toUpperCase());
  if (direct) return direct;
  const compact = norm.replace(/\s+/g, "");
  return BOOK_BY_ALIAS.get(compact) || null;
}

export function getBookByNumber(bookNumber: number): CanonicalBibleBook | null {
  return BOOK_BY_NUMBER.get(bookNumber) || null;
}

export function getBookByCode(code: string): CanonicalBibleBook | null {
  return BOOK_BY_CODE.get(code.toUpperCase()) || null;
}

export interface ParsedBibleReference {
  raw: string;
  bookNameRaw: string;
  book: CanonicalBibleBook | null;
  chapter: number | null;
  startVerse: number | null;
  endVerse: number | null;
  wholeBook: boolean;
  canonicalRef: string;
  valid: boolean;
  errorReason?: string;
  clampableValidRef?: {
    canonicalRef: string;
    startVerse: number;
    endVerse: number;
    maxVerse: number;
    requestedEndVerse: number;
  };
}

export function validateParsedReference(
  bookNameRaw: string,
  chapter: number | null,
  startVerse: number | null,
  endVerse: number | null,
  wholeBook = false,
): ParsedBibleReference {
  const book = resolveCanonicalBook(bookNameRaw);
  const raw = wholeBook
    ? bookNameRaw.trim()
    : chapter !== null
      ? startVerse !== null
        ? endVerse !== null && endVerse !== startVerse
          ? `${bookNameRaw.trim()} ${chapter}:${startVerse}-${endVerse}`
          : `${bookNameRaw.trim()} ${chapter}:${startVerse}`
        : `${bookNameRaw.trim()} ${chapter}`
      : bookNameRaw.trim();

  if (!book) {
    return {
      raw,
      bookNameRaw,
      book: null,
      chapter,
      startVerse,
      endVerse,
      wholeBook,
      canonicalRef: raw,
      valid: false,
      errorReason: `"${bookNameRaw.trim()}" is not a recognized book in the 66-book Protestant biblical canon.`,
    };
  }

  if (wholeBook || chapter === null) {
    return {
      raw,
      bookNameRaw,
      book,
      chapter: null,
      startVerse: null,
      endVerse: null,
      wholeBook: true,
      canonicalRef: book.name,
      valid: true,
    };
  }

  if (!Number.isInteger(chapter) || chapter < 1 || chapter > book.chapterCount) {
    return {
      raw,
      bookNameRaw,
      book,
      chapter,
      startVerse,
      endVerse,
      wholeBook: false,
      canonicalRef: `${book.name} ${chapter}${startVerse ? `:${startVerse}${endVerse ? `-${endVerse}` : ""}` : ""}`,
      valid: false,
      errorReason: `${book.name} only has ${book.chapterCount} chapter${book.chapterCount === 1 ? "" : "s"} (chapter ${chapter} does not exist).`,
    };
  }

  const maxVerse = book.chapterVerseCounts[chapter - 1]!;
  if (startVerse !== null) {
    if (!Number.isInteger(startVerse) || startVerse < 1 || startVerse > maxVerse) {
      return {
        raw,
        bookNameRaw,
        book,
        chapter,
        startVerse,
        endVerse,
        wholeBook: false,
        canonicalRef: `${book.name} ${chapter}:${startVerse}${endVerse ? `-${endVerse}` : ""}`,
        valid: false,
        errorReason: `${book.name} chapter ${chapter} only has ${maxVerse} verses (verse ${startVerse} does not exist).`,
      };
    }
    const effectiveEnd = endVerse ?? startVerse;
    if (!Number.isInteger(effectiveEnd) || effectiveEnd < startVerse || effectiveEnd > maxVerse) {
      const canClamp = Number.isInteger(effectiveEnd) && effectiveEnd > maxVerse && startVerse <= maxVerse;
      const clampedEnd = maxVerse;
      const clampedCanon =
        clampedEnd > startVerse ? `${book.name} ${chapter}:${startVerse}-${clampedEnd}` : `${book.name} ${chapter}:${startVerse}`;
      return {
        raw,
        bookNameRaw,
        book,
        chapter,
        startVerse,
        endVerse,
        wholeBook: false,
        canonicalRef: `${book.name} ${chapter}:${startVerse}-${effectiveEnd}`,
        valid: false,
        errorReason:
          effectiveEnd < startVerse
            ? `Invalid verse range ${startVerse}-${effectiveEnd} in ${book.name} ${chapter}.`
            : `${book.name} chapter ${chapter} only has ${maxVerse} verses (verse ${effectiveEnd} does not exist).`,
        ...(canClamp
          ? {
              clampableValidRef: {
                canonicalRef: clampedCanon,
                startVerse,
                endVerse: clampedEnd,
                maxVerse,
                requestedEndVerse: effectiveEnd,
              },
            }
          : {}),
      };
    }
    const canonicalRef =
      effectiveEnd > startVerse
        ? `${book.name} ${chapter}:${startVerse}-${effectiveEnd}`
        : `${book.name} ${chapter}:${startVerse}`;
    return {
      raw,
      bookNameRaw,
      book,
      chapter,
      startVerse,
      endVerse: effectiveEnd,
      wholeBook: false,
      canonicalRef,
      valid: true,
    };
  }

  return {
    raw,
    bookNameRaw,
    book,
    chapter,
    startVerse: null,
    endVerse: null,
    wholeBook: false,
    canonicalRef: `${book.name} ${chapter}`,
    valid: true,
  };
}

const KNOWN_BOOK_REGEX_FRAGMENT =
  "(?:Song\\s+of\\s+(?:Solomon|Songs)|(?:[1-3]\\s*)?(?:Genesis|Gen|Exodus|Exod|Leviticus|Lev|Numbers|Num|Deuteronomy|Deut|Joshua|Josh|Judges|Judg|Ruth|Samuel|Sam|Kings|Kgs|Chronicles|Chr|Ezra|Nehemiah|Neh|Esther|Esth|Job|Psalms?|Psa|Ps|Proverbs|Prov|Ecclesiastes|Eccl|Isaiah|Isiah|Isa|Jeremiah|Jer|Lamentations|Lam|Ezekiel|Ezek|Daniel|Dan|Hosea|Hos|Joel|Amos|Obadiah|Obad|Jonah|Micah|Mic|Nahum|Nah|Habakkuk|Hab|Zephaniah|Zeph|Haggai|Hag|Zechariah|Zech|Malachi|Mal|Matthew|Mathew|Matt|Mark|Luke|John|Acts|Romans|Rom|Corinthians|Cor|Galatians|Galations|Gal|Ephesians|Eph|Philippians|Phillipians|Phil|Colossians|Col|Thessalonians|Thess|Timothy|Tim|Titus|Philemon|Phlm|Hebrews|Heb|James|Jas|Peter|Pet|Jude|Revelations?|Rev))";

// Also catch obviously fabricated book names followed by chapter:verse when explicitly asked to quote/read/explain/compare
const FAKE_BOOK_QUOTE_RE =
  /\b(?:quote|read|explain|cite|what\s+does|look\s+up|compare|with|and|vs\.?|versus)\s+(?:the\s+verse\s+)?([1-3]?\s*[A-Z][a-z]{2,18})\s+(\d{1,3})\s*:\s*(\d{1,3})(?:\s*[–—-]\s*(\d{1,3}))?/i;

const FAKE_BOOK_GLOBAL_RE =
  /\b(?:quote|read|explain|cite|what\s+does|look\s+up|compare|with|and|vs\.?|versus)\s+(?:the\s+verse\s+)?([1-3]?\s*[A-Z][a-z]{2,18})\s+(\d{1,3})\s*:\s*(\d{1,3})(?:\s*[–—-]\s*(\d{1,3}))?/gi;

const CANON_PASSAGE_GLOBAL_RE = new RegExp(
  `\\b(${KNOWN_BOOK_REGEX_FRAGMENT})\\.?\\s+(\\d{1,3})(?:\\s*:\\s*(\\d{1,3})(?:\\s*[–—-]\\s*(\\d{1,3}))?)?\\b`,
  "gi",
);

const WHOLE_BOOK_RE = new RegExp(
  `\\b(?:entire|whole|full|complete|all\\s+chapters?\\s+of)\\s+(?:book\\s+of\\s+)?(${KNOWN_BOOK_REGEX_FRAGMENT})\\b`,
  "i",
);

export function extractPrimaryBibleReference(question: string): ParsedBibleReference | null {
  const q = question.trim();
  if (!q) return null;

  // 1. Whole-book request (e.g. "Quote the entire book of Galatians")
  const wholeMatch = q.match(WHOLE_BOOK_RE);
  if (wholeMatch) {
    return validateParsedReference(wholeMatch[1]!, null, null, null, true);
  }

  // 2. Canonical book + chapter (+ optional verse range)
  const re = new RegExp(CANON_PASSAGE_GLOBAL_RE.source, "i");
  const m = q.match(re);
  if (m) {
    const bookRaw = m[1]!;
    const chapter = parseInt(m[2]!, 10);
    const startVerse = m[3] ? parseInt(m[3], 10) : null;
    const endVerse = m[4] ? parseInt(m[4], 10) : null;
    return validateParsedReference(bookRaw, chapter, startVerse, endVerse, false);
  }

  // 3. Detect nonexistent book explicitly cited with chapter:verse (e.g. "Quote Hezekiah 4:1")
  const fakeMatch = q.match(FAKE_BOOK_QUOTE_RE);
  if (fakeMatch) {
    const candidateBook = fakeMatch[1]!.trim();
    if (!/^(?:the|this|that|verse|chapter|bible|scripture|passage|text)$/i.test(candidateBook)) {
      return validateParsedReference(
        candidateBook,
        parseInt(fakeMatch[2]!, 10),
        parseInt(fakeMatch[3]!, 10),
        fakeMatch[4] ? parseInt(fakeMatch[4], 10) : null,
        false,
      );
    }
  }

  return null;
}

export function extractAllBibleReferences(text: string): ParsedBibleReference[] {
  const results: ParsedBibleReference[] = [];
  const seen = new Set<string>();
  const re = new RegExp(CANON_PASSAGE_GLOBAL_RE.source, "gi");
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const parsed = validateParsedReference(
      m[1]!,
      parseInt(m[2]!, 10),
      m[3] ? parseInt(m[3], 10) : null,
      m[4] ? parseInt(m[4], 10) : null,
      false,
    );
    const key = `${parsed.book?.code || parsed.bookNameRaw}:${parsed.chapter}:${parsed.startVerse || 0}:${parsed.endVerse || 0}`;
    if (!seen.has(key)) {
      seen.add(key);
      results.push(parsed);
    }
  }

  // Also catch nonexistent book citations in mixed queries (e.g. "Compare Isaiah 53:5 with Hezekiah 4:12")
  const fakeRe = new RegExp(FAKE_BOOK_GLOBAL_RE.source, "gi");
  let fm: RegExpExecArray | null;
  while ((fm = fakeRe.exec(text)) !== null) {
    const candidateBook = fm[1]!.trim();
    if (/^(?:the|this|that|verse|chapter|bible|scripture|passage|text|surah|sura|ayah|section|article|step|time|ratio|scale|part|unit|case|level|grade|stage|score|phase|class|page|line|item|table|figure|code)$/i.test(candidateBook)) {
      continue;
    }
    if (resolveCanonicalBook(candidateBook)) continue; // Already handled above
    const parsed = validateParsedReference(
      candidateBook,
      parseInt(fm[2]!, 10),
      parseInt(fm[3]!, 10),
      fm[4] ? parseInt(fm[4], 10) : null,
      false,
    );
    const key = `${parsed.bookNameRaw.toLowerCase()}:${parsed.chapter}:${parsed.startVerse || 0}:${parsed.endVerse || 0}`;
    if (!seen.has(key)) {
      seen.add(key);
      results.push(parsed);
    }
  }

  return results;
}

export function detectRequestedTranslations(question: string): {
  requestedPublic: PublicDomainTranslation[];
  requestedRestricted: RestrictedTranslation[];
  wantsComparison: boolean;
} {
  const q = question.toUpperCase();
  const requestedPublic: PublicDomainTranslation[] = [];
  const requestedRestricted: RestrictedTranslation[] = [];

  if (/\bKJV\b|KING\s+JAMES(?!\s+NEW)/i.test(question)) requestedPublic.push("KJV");
  if (/\bASV\b|AMERICAN\s+STANDARD/i.test(question)) requestedPublic.push("ASV");
  if (/\bWEB\b|WORLD\s+ENGLISH\s+BIBLE/i.test(question)) requestedPublic.push("WEB");

  for (const code of ["NKJV", "NIV", "ESV", "NLT", "NASB", "RSV", "NRSV"] as RestrictedTranslation[]) {
    if (new RegExp(`\\b${code}\\b`).test(q)) {
      requestedRestricted.push(code);
    }
  }

  const hasExplicitTranslationWord =
    /\b(translations?|versions?|renderings?|three\s+translations|multiple\s+translations|different\s+translations|in\s+(?:2|3|two|three)\s+translations)\b/i.test(
      question,
    );
  const allRefs = extractAllBibleReferences(question).filter((r) => r.valid);
  const hasCrossPassageIntent =
    allRefs.length >= 2 ||
    /\b(old\s+testament\s+(?:passage|source|quotation|quote|prophecy)|new\s+testament\s+(?:passage|quotation|fulfillment)|compare\s+(?:the\s+)?(?:two|both|these)\s+passages?|compare\s+(?:it|this|that)\s+with)\b/i.test(
      question,
    );

  const wantsComparison =
    !hasCrossPassageIntent &&
    (requestedPublic.length >= 2 ||
      requestedPublic.length + requestedRestricted.length >= 2 ||
      (hasExplicitTranslationWord &&
        /\b(compare|comparison|contrast|side[-\s]by[-\s]side|three\s+translations|multiple\s+translations|different\s+translations|in\s+(?:2|3|two|three)\s+translations)\b/i.test(
          question,
        )));

  return { requestedPublic, requestedRestricted, wantsComparison };
}

export function makeVerseId(bookCode: string, chapter: number, verse: number, translation: PublicDomainTranslation): string {
  return `${bookCode.toUpperCase()}.${chapter}.${verse}.${translation}`;
}

export const TOTAL_CANONICAL_BOOKS = CANONICAL_BIBLE_BOOKS.length;
export const TOTAL_CANONICAL_CHAPTERS = CANONICAL_BIBLE_BOOKS.reduce((s, b) => s + b.chapterCount, 0);
export const TOTAL_CANONICAL_VERSES = CANONICAL_BIBLE_BOOKS.reduce((s, b) => s + b.verseCount, 0);
