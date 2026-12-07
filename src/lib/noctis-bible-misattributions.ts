/**
 * Reviewed Knowledge Repository of Commonly Misquoted, Misattributed & Traditional
 * Extra-Biblical Expressions (NOCTIS-BIBLE-001)
 *
 * IMPORTANT DESIGN PRINCIPLE:
 *   - Stores ONLY scholarly origin metadata + canonical reference pointers (e.g. "Matthew 23:26").
 *   - NEVER hardcodes Scripture quotation text — all related Bible verses are retrieved
 *     deterministically verbatim from Noctis's Supabase PostgreSQL `bible_verses` table!
 *   - Works alongside Noctis's generalizable PostgreSQL 93,286-verse exact + fuzzy + semantic
 *     search so BOTH reviewed AND completely unseen false quotations are accurately analyzed.
 */

export type BibleRetrievalStatus =
  | "EXACT_MATCH"
  | "PARTIAL_MATCH"
  | "PARAPHRASE_MATCH"
  | "NON_CANONICAL_QUOTE"
  | "FALSE_ATTRIBUTION"
  | "NO_MATCH_FOUND"
  | "INVALID_REFERENCE"
  | "RETRIEVAL_UNAVAILABLE";

export interface ReviewedMisattributionEntry {
  id: string;
  pattern: RegExp;
  expression: string;
  classification: "NON_CANONICAL_QUOTE" | "FALSE_ATTRIBUTION" | "PARAPHRASE_MATCH";
  isInBible: boolean;
  historicalOrigin: string;
  clarification: string;
  relatedReferences: string[];
  relatedSearchTerms: string[];
}

export const REVIEWED_BIBLICAL_MISATTRIBUTIONS: ReviewedMisattributionEntry[] = [
  {
    id: "mis-cleanliness-godliness",
    pattern: /\bcleanliness\s+is\s+next\s+to\s+godliness\b/i,
    expression: "Cleanliness is next to godliness",
    classification: "FALSE_ATTRIBUTION",
    isInBible: false,
    historicalOrigin:
      "Not in the Bible and never spoken by Jesus. Popularized by John Wesley in his 1786 sermon *On Dress* (quoting it as a known proverb), with earlier echoes in Francis Bacon (*Advancement of Learning*, 1605) and ancient Jewish rabbinic tradition (Phinehas ben Jair in the Talmud, *Avodah Zarah* 20b).",
    clarification:
      "While Scripture values both physical cleanliness and moral holiness, Jesus consistently emphasized inward spiritual purity of the heart over mere outward ritual cleanliness.",
    relatedReferences: ["Matthew 23:26", "Matthew 5:8", "2 Corinthians 7:1", "James 4:8"],
    relatedSearchTerms: ["cleanse", "pure in heart", "filthiness", "holiness"],
  },
  {
    id: "mis-god-helps-themselves",
    pattern: /\bgod\s+helps?\s+those\s+who\s+help\s+themselves\b/i,
    expression: "God helps those who help themselves",
    classification: "NON_CANONICAL_QUOTE",
    isInBible: false,
    historicalOrigin:
      "Not a biblical verse. Rooted in ancient Greek proverbs (Aesop / Euripides / Sophocles), phrased in English by Algernon Sidney (*Discourses Concerning Government*, 1698), and popularized by Benjamin Franklin in *Poor Richard's Almanack* (1736).",
    clarification:
      "While Proverbs commends diligence and wise stewardship, the central biblical message of grace is the opposite: God rescues the helpless who trust in Him when they cannot save themselves.",
    relatedReferences: ["Romans 5:6", "Psalm 46:1", "2 Corinthians 12:9", "Proverbs 3:5-6", "Proverbs 10:4"],
    relatedSearchTerms: ["strength", "weakness", "helpless", "diligent"],
  },
  {
    id: "mis-adam-eve-apple",
    pattern: /\b(adam\s+and\s+eve.*apple|eat\s+an\s+apple|ate\s+an\s+apple|apple\s+in\s+(?:the\s+garden\s+of\s+)?eden)\b/i,
    expression: "Adam and Eve ate an apple",
    classification: "NON_CANONICAL_QUOTE",
    isInBible: false,
    historicalOrigin:
      "Genesis never identifies the forbidden fruit as an apple. The association emerged largely in Western Christian art and Latin tradition because the Latin word *malum* means both 'evil' and 'apple' (used in the Vulgate for the tree of the knowledge of good and *malum*).",
    clarification:
      "Genesis 2–3 describes it simply as the 'fruit of the tree of the knowledge of good and evil' (Hebrew *peri*, fruit). The text emphasizes covenant obedience and trust in God's Word rather than the botanical species.",
    relatedReferences: ["Genesis 2:16-17", "Genesis 3:2-3", "Genesis 3:6"],
    relatedSearchTerms: ["tree of the knowledge", "fruit", "eden"],
  },
  {
    id: "mis-three-wise-men",
    pattern: /\b(three\s+wise\s+men|three\s+kings.*birth\s+of\s+jesus|how\s+many\s+wise\s+men)\b/i,
    expression: "Three wise men at the birth of Jesus",
    classification: "NON_CANONICAL_QUOTE",
    isInBible: false,
    historicalOrigin:
      "Matthew 2 never states the number of Magi (wise men) and does not call them kings. The tradition of 'three' arose from the three gifts mentioned (gold, frankincense, and myrrh), and they arrived at a *house* (not the manger) when Jesus was a young child.",
    clarification:
      "Scripture records 'wise men from the east' (*magoi*) following the star to worship the newborn King of the Jews and presenting three royal/priestly gifts.",
    relatedReferences: ["Matthew 2:1-2", "Matthew 2:11"],
    relatedSearchTerms: ["wise men", "frankincense", "myrrh"],
  },
  {
    id: "mis-lucifer-worship-leader",
    pattern: /\blucifer\b.*\b(worship\s+leader|choir\s+director|music|angel\s+of\s+music)\b/i,
    expression: "Lucifer was the worship leader in heaven",
    classification: "NON_CANONICAL_QUOTE",
    isInBible: false,
    historicalOrigin:
      "No Bible verse explicitly calls Satan 'the worship leader in heaven.' That popular tradition combines a typological reading of the taunt against the King of Babylon in Isaiah 14:12 ('Lucifer' / *helel ben shachar*, 'morning star') with the lament over the King of Tyre in Ezekiel 28:13 (mentioning tabrets/timbrels and pipes).",
    clarification:
      "Responsible exegesis distinguishes the immediate historical prophecies against the proud kings of Babylon (Isaiah 14) and Tyre (Ezekiel 28) from later theological typology connecting them to Satan's fall.",
    relatedReferences: ["Isaiah 14:12-15", "Ezekiel 28:12-15", "Luke 10:18", "Revelation 12:7-9"],
    relatedSearchTerms: ["lucifer", "morning star", "king of tyre", "satan"],
  },
  {
    id: "mis-money-root-evil",
    pattern: /\b(?:is\s+money|money\s+is)\s+the\s+root\s+of\s+all\s+evil\b/i,
    expression: "Money is the root of all evil",
    classification: "PARAPHRASE_MATCH",
    isInBible: false,
    historicalOrigin:
      "Commonly misquoted shortening of 1 Timothy 6:10. The Bible does NOT say 'money is the root of all evil' — it says 'the **love** of money is the root of all evil' (KJV) / 'a root of all kinds of evil' (WEB).",
    clarification:
      "Scripture treats money itself as a morally neutral tool to be stewarded generously, while warning that covetousness and the *love* of money (*philargyria*) lead people away from faith.",
    relatedReferences: ["1 Timothy 6:9-10", "Hebrews 13:5", "Matthew 6:24", "Proverbs 3:9"],
    relatedSearchTerms: ["love of money", "root of all evil", "covetousness"],
  },
  {
    id: "mis-more-than-handle",
    pattern: /\b(never|won'?t|will\s+not)\s+give\s+(?:you|us)\s+more\s+than\s+(?:you|we)\s+can\s+(?:handle|bear)\b/i,
    expression: "God won't give you more than you can handle",
    classification: "PARAPHRASE_MATCH",
    isInBible: false,
    historicalOrigin:
      "A popular misquotation of 1 Corinthians 10:13, which speaks specifically about **temptation** (God provides a way of escape from temptation), NOT general life suffering.",
    clarification:
      "In fact, Paul explicitly writes in 2 Corinthians 1:8–9 that he was burdened *beyond his own strength* so that he would learn to rely not on himself, but on God who raises the dead.",
    relatedReferences: ["1 Corinthians 10:13", "2 Corinthians 1:8-9", "2 Corinthians 12:9"],
    relatedSearchTerms: ["temptation", "way to escape", "beyond strength"],
  },
  {
    id: "mis-mysterious-ways",
    pattern: /\bgod\s+works\s+in\s+mysterious\s+ways\b/i,
    expression: "God works in mysterious ways",
    classification: "NON_CANONICAL_QUOTE",
    isInBible: false,
    historicalOrigin:
      "Not a Bible verse. It comes from the opening line of William Cowper's 1773 hymn *Light Shining out of Darkness* ('God moves in a mysterious way, His wonders to perform').",
    clarification:
      "While the wording is from an 18th-century hymn, the underlying theological truth aligns with Scripture's teaching that God's wisdom and ways far exceed human comprehension.",
    relatedReferences: ["Isaiah 55:8-9", "Romans 11:33", "Deuteronomy 29:29"],
    relatedSearchTerms: ["my thoughts", "unsearchable", "past finding out"],
  },
  {
    id: "mis-spare-the-rod",
    pattern: /\bspare\s+the\s+rod[,\s]+spoil\s+the\s+child\b/i,
    expression: "Spare the rod, spoil the child",
    classification: "PARAPHRASE_MATCH",
    isInBible: false,
    historicalOrigin:
      "The exact wording comes from Samuel Butler's satirical poem *Hudibras* (1664), loosely paraphrasing Proverbs 13:24.",
    clarification:
      "Proverbs 13:24 addresses loving, consistent parental discipline rather than harshness, and the New Testament explicitly balances discipline with gentleness (Ephesians 6:4; Colossians 3:21).",
    relatedReferences: ["Proverbs 13:24", "Ephesians 6:4", "Hebrews 12:11"],
    relatedSearchTerms: ["spareth his rod", "provoke not your children"],
  },
  {
    id: "mis-lion-lamb",
    pattern: /\blion\s+(?:shall|will)\s+l(?:ie|ay)\s+down\s+with\s+the\s+lamb\b/i,
    expression: "The lion shall lie down with the lamb",
    classification: "PARAPHRASE_MATCH",
    isInBible: false,
    historicalOrigin:
      "Commonly misremembered conflation of Isaiah 11:6. The actual verse reads 'The **wolf** also shall dwell with the lamb,' while the leopard lies down with the kid, and the calf and young lion dwell together.",
    clarification:
      "Isaiah 11:6–9 depicts the peaceable kingdom of the Messiah where natural predators and prey dwell together in harmony.",
    relatedReferences: ["Isaiah 11:6-9", "Isaiah 65:25"],
    relatedSearchTerms: ["wolf", "lamb", "young lion"],
  },
  {
    id: "mis-hate-sin-love-sinner",
    pattern: /\b(hate\s+the\s+sin[,\s]+love\s+the\s+sinner|love\s+the\s+sinner[,\s]+hate\s+the\s+sin)\b/i,
    expression: "Hate the sin, love the sinner",
    classification: "NON_CANONICAL_QUOTE",
    isInBible: false,
    historicalOrigin:
      "Not a verbatim Bible verse. Traceable to St. Augustine (Letter 211, c. 424 AD: *Cum dilectione hominum et odio vitiorum*, 'With love for mankind and hatred of sins') and later echoed by Mahatma Gandhi.",
    clarification:
      "The sentiment reflects biblical principles of compassion for sinners alongside hatred of evil and sin.",
    relatedReferences: ["Romans 5:8", "Jude 1:22-23", "Psalm 97:10", "Romans 12:9"],
    relatedSearchTerms: ["abhor that which is evil", "while we were yet sinners"],
  },
  {
    id: "mis-this-too-shall-pass",
    pattern: /\bthis\s+too\s+shall\s+pass\b/i,
    expression: "This too shall pass",
    classification: "NON_CANONICAL_QUOTE",
    isInBible: false,
    historicalOrigin:
      "Not in the Bible. Originated in medieval Persian Sufi poetry (e.g., Attar of Nishapur) and was later popularized in the West by Edward FitzGerald and Abraham Lincoln.",
    clarification:
      "While not a Bible quote, Scripture does teach that earthly afflictions are temporary compared to the eternal weight of glory in Christ.",
    relatedReferences: ["2 Corinthians 4:17-18", "Psalm 30:5", "Ecclesiastes 3:1"],
    relatedSearchTerms: ["light affliction", "season", "endureth for a night"],
  },
  {
    id: "mis-pride-before-fall",
    pattern: /\bpride\s+(?:comes?|goeth)\s+before\s+a\s+fall\b/i,
    expression: "Pride comes before a fall",
    classification: "PARAPHRASE_MATCH",
    isInBible: false,
    historicalOrigin:
      "A shortened paraphrase of Proverbs 16:18, which actually reads: 'Pride goeth before **destruction**, and an haughty spirit before a fall.'",
    clarification:
      "The exact wording in Proverbs pairs pride with destruction and a haughty spirit with stumbling/falling.",
    relatedReferences: ["Proverbs 16:18", "Proverbs 11:2", "James 4:6"],
    relatedSearchTerms: ["pride goeth before destruction", "haughty spirit"],
  },
  {
    id: "mis-heaven-angel",
    pattern: /\b(heaven\s+gained\s+another\s+angel|do\s+(?:humans|people|christians)\s+become\s+angels)\b/i,
    expression: "Humans become angels when they die",
    classification: "NON_CANONICAL_QUOTE",
    isInBible: false,
    historicalOrigin:
      "Popular cultural sentiment, not biblical teaching. Scripture distinguishes human beings (made in God's image and redeemed for bodily resurrection) from angels (ministering spirits).",
    clarification:
      "When Jesus said resurrected believers are 'like the angels' in Matthew 22:30, He specifically meant they neither marry nor are given in marriage—not that humans turn into angels.",
    relatedReferences: ["Matthew 22:30", "Hebrews 1:14", "1 Corinthians 15:42-49", "1 John 3:2"],
    relatedSearchTerms: ["ministering spirits", "resurrection", "like the angels"],
  },
  {
    id: "mis-jesus-laugh",
    pattern: /\bdid\s+jesus\s+ever\s+laugh\b/i,
    expression: "Did Jesus ever laugh?",
    classification: "NO_MATCH_FOUND" as unknown as "NON_CANONICAL_QUOTE",
    isInBible: false,
    historicalOrigin:
      "The Gospels do not record the explicit verb 'Jesus laughed,' though they clearly portray Jesus expressing deep joy, rejoicing in the Spirit, celebrating at feasts, blessing children, and using vivid humorous hyperbole (such as a camel passing through the eye of a needle or a plank in one's eye).",
    clarification:
      "An absence of the specific word 'laughed' does not imply Jesus was joyless—Luke 10:21 records that Jesus 'rejoiced in spirit' (*ēgalliasato*, exulted with joy), and He promised His disciples 'that my joy might remain in you' (John 15:11).",
    relatedReferences: ["Luke 10:21", "John 15:11", "Hebrews 1:9", "Matthew 7:3-5"],
    relatedSearchTerms: ["rejoiced in spirit", "my joy", "oil of gladness"],
  },
  {
    id: "mis-never-sick",
    pattern: /\b(?:god\s+promise.*christians?\s+will\s+never\s+(?:be|get)\s+sick|christians?\s+never\s+get\s+sick)\b/i,
    expression: "God promises Christians will never get sick",
    classification: "NON_CANONICAL_QUOTE",
    isInBible: false,
    historicalOrigin:
      "No passage in Scripture promises believers permanent immunity from physical illness in this present fallen world. In fact, the New Testament records faithful believers experiencing real illness (Paul's thorn in the flesh, Timothy's frequent stomach ailments, Epaphroditus nearly dying, and Trophimus left sick at Miletus).",
    clarification:
      "Scripture teaches that God can and does heal, comforts the sick, and promises complete ultimate healing in the resurrection (Revelation 21:4)—while rejecting the claim that sickness always indicates a lack of faith.",
    relatedReferences: ["2 Corinthians 12:7-9", "1 Timothy 5:23", "2 Timothy 4:20", "John 16:33", "Revelation 21:4"],
    relatedSearchTerms: ["infirmities", "thorn in the flesh", "tribulation", "no more pain"],
  },
];

export function matchReviewedMisattribution(question: string): ReviewedMisattributionEntry | null {
  for (const entry of REVIEWED_BIBLICAL_MISATTRIBUTIONS) {
    if (entry.pattern.test(question)) {
      return entry;
    }
  }
  return null;
}

/**
 * Extracts a quoted phrase from a user question if present (e.g. 'Cleanliness is next to godliness' or "faith without works").
 */
export function extractQuotedPhraseFromQuestion(question: string): string | null {
  const quoteMatch = question.match(/["“'‘]([^"”'’]{4,140})["”'’]/);
  if (quoteMatch && quoteMatch[1]) {
    return quoteMatch[1].replace(/[.,!?;:]+$/, "").trim();
  }
  const saysMatch = question.match(
    /\b(?:where\s+(?:jesus|god|paul|the\s+bible|scripture|it)\s+says|did\s+(?:jesus|god|paul)\s+say)\s+([^?.!]{4,120})/i,
  );
  if (saysMatch && saysMatch[1]) {
    return saysMatch[1].replace(/^[,:\s]+|[.,!?;:\s]+$/g, "").trim();
  }
  return null;
}
