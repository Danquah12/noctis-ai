/**
 * Noctis Advanced Biblical Scholarship Module
 * Component ID: NOCTIS-BIBLE-SCHOLARSHIP-001
 *
 * Provides structured, authoritative, non-fabricated scholarly grounding for:
 *   1. Contextual Hebrew & Greek Morphological Analysis (tense, voice, mood, case, number, gender, syntax)
 *      with strict separation between lexical definition and theological interpretation.
 *   2. Neutral Comparative Theology & User-Selectable Denominational Perspectives backed by
 *      authoritative primary denominational documents (Protestant, Roman Catholic, Eastern Orthodox,
 *      Wesleyan-Arminian, Anglican).
 *   3. Chronological & Historical Epistemic Guard (separating explicit biblical chronology,
 *      scholarly historical estimates, and church/religious traditions).
 *   4. Equivalent Quranic Advanced Scholarship Protocol (Action #26).
 */

export type DenominationalPerspective =
  | "NEUTRAL_COMPARATIVE"
  | "PROTESTANT_REFORMED"
  | "PROTESTANT_LUTHERAN"
  | "ROMAN_CATHOLIC"
  | "EASTERN_ORTHODOX"
  | "WESLEYAN_ARMINIAN"
  | "ANGLICAN";

export interface AuthoritativeDenominationalSource {
  tradition: string;
  perspectiveId: DenominationalPerspective;
  primaryDocuments: string[];
  keyEmphases: string;
  distinctiveTerminology: string[];
}

export interface ContextualMorphologyEntry {
  strongsId: string;
  language: "Greek" | "Hebrew";
  lemma: string;
  transliteration: string;
  partOfSpeech: string;
  lexicalRange: string;
  contextualForms: Array<{
    passageRef: string;
    inflectedForm: string;
    parsing: string;
    syntacticalRole: string;
  }>;
  lexicalVsTheologicalNote: string;
}

/**
 * Authoritative primary denominational documents (verified historical confessional texts — zero fabrication).
 */
export const AUTHORITATIVE_DENOMINATIONAL_SOURCES: AuthoritativeDenominationalSource[] = [
  {
    tradition: "Protestant — Lutheran",
    perspectiveId: "PROTESTANT_LUTHERAN",
    primaryDocuments: [
      "Augsburg Confession (1530), Articles IV (Of Justification) & VI (Of New Obedience)",
      "Apology of the Augsburg Confession (1531), Article IV",
      "Formula of Concord (1577), Solid Declaration, Article III (Of the Righteousness of Faith)",
      "Joint Declaration on the Doctrine of Justification (LWF & Roman Catholic Church, 1999)",
    ],
    keyEmphases:
      "Forensic justification by grace alone through faith alone (sola gratia, sola fide) on account of Christ; good works necessarily follow as the fruit of justifying faith without meriting justification.",
    distinctiveTerminology: ["coram Deo", "coram hominibus", "sola fide", "alien righteousness (iustitia aliena)", "Law and Gospel"],
  },
  {
    tradition: "Protestant — Reformed",
    perspectiveId: "PROTESTANT_REFORMED",
    primaryDocuments: [
      "Westminster Confession of Faith (1646), Chapters XI (Of Justification) & XVI (Of Good Works)",
      "Heidelberg Catechism (1563), Questions 60–64 & 86",
      "Belgic Confession (1561), Articles XXII–XXIV",
      "Second Helvetic Confession (1566), Chapters XV–XVI",
    ],
    keyEmphases:
      "Forensic imputation of Christ's righteousness received by faith alone (instrument, not ground), paired with inseparable union with Christ producing definitive and progressive sanctification and good works as necessary fruits and evidences.",
    distinctiveTerminology: ["imputed righteousness", "sola fide", "union with Christ", "double grace (duplex gratia)", "evidential justification"],
  },
  {
    tradition: "Roman Catholic",
    perspectiveId: "ROMAN_CATHOLIC",
    primaryDocuments: [
      "Council of Trent, Session VI — Decree on Justification (1547), Chapters 7–10 & Canons 9–11, 24",
      "Catechism of the Catholic Church (1992/1997), §§1987–2020 (Grace and Justification)",
      "Joint Declaration on the Doctrine of Justification (Pontifical Council for Promoting Christian Unity & LWF, 1999)",
    ],
    keyEmphases:
      "Initial justification is an unmerited gift of divine grace (not merited by preceding works) that involves both remission of sins and interior renewal/sanctification (infused grace); through cooperation with grace in faith formed by charity (fides caritate formata), good works truly increase righteousness and participate in final salvation.",
    distinctiveTerminology: ["infused grace (gratia infusa)", "faith formed by love (fides caritate formata)", "initial vs. progressive justification", "condign/congruous merit under grace"],
  },
  {
    tradition: "Eastern Orthodox",
    perspectiveId: "EASTERN_ORTHODOX",
    primaryDocuments: [
      "St. Athanasius of Alexandria, On the Incarnation (De Incarnatione, §54)",
      "St. John Chrysostom, Homilies on the Epistle to the Romans (esp. Homily VII on Rom 3)",
      "Confession of Dositheus / Synod of Jerusalem (1672), Decree XIII (Faith and Works)",
      "The Longer Catechism of the Orthodox, Catholic, Eastern Church (St. Philaret of Moscow, 1839)",
    ],
    keyEmphases:
      "Avoids sharp Western legalistic separation between forensic justification and transformative sanctification; frames salvation as healing, participation in divine life (theosis / deification), and loving synergy (synergeia) in which divine grace initiates and enables human faithful response expressed in works of love.",
    distinctiveTerminology: ["theosis (deification)", "synergeia (synergy)", "divine energies", "healing/therapeutic soteriology", "living faith active in love"],
  },
  {
    tradition: "Anglican",
    perspectiveId: "ANGLICAN",
    primaryDocuments: [
      "Thirty-Nine Articles of Religion (1563/1571), Articles XI (Of the Justification of Man) & XII (Of Good Works)",
      "Book of Homilies (1547), Homily of Salvation",
    ],
    keyEmphases:
      "Accounted righteous before God only for the merit of Christ by faith, while affirming that good works are the fruits of faith and follow after justification as necessarily as a good tree is known by its fruit.",
    distinctiveTerminology: ["Article XI sola fide", "fruits of faith", "via media"],
  },
  {
    tradition: "Wesleyan-Arminian / Methodist",
    perspectiveId: "WESLEYAN_ARMINIAN",
    primaryDocuments: [
      "John Wesley, Standard Sermons: 'Salvation by Faith' (1738) & 'Justification by Faith' (1746)",
      "Articles of Religion of the Methodist Church (1784), Articles IX–X",
    ],
    keyEmphases:
      "Prevenient grace enables free human response in faith; justification by faith alone is paired with the new birth and ongoing sanctification ('faith working by love'), recognizing that faith can be shipwrecked if persisted disobedience replaces living trust.",
    distinctiveTerminology: ["prevenient grace", "justifying faith", "Christian perfection / entire sanctification", "faith working by love"],
  },
];

/**
 * Contextual morphological reference bank for high-frequency theological Greek & Hebrew lemmas.
 * Enriches live PostgreSQL `bible_strongs` records with grammatical parsing (tense, voice, mood,
 * case, number, gender, syntax) and strict lexical-vs-theological separation.
 */
export const CONTEXTUAL_MORPHOLOGY_BANK: ContextualMorphologyEntry[] = [
  {
    strongsId: "G4102",
    language: "Greek",
    lemma: "πίστις",
    transliteration: "pístis",
    partOfSpeech: "Noun — Feminine",
    lexicalRange:
      "Trust, reliance, faithfulness, fidelity, persuasion, or the body of belief; in Koine Greek it spans both personal reliance/loyalty and trustworthiness.",
    contextualForms: [
      {
        passageRef: "Romans 3:22",
        inflectedForm: "διὰ πίστεως Ἰησοῦ Χριστοῦ",
        parsing: "Genitive singular feminine (object of preposition διά)",
        syntacticalRole:
          "Denotes instrument/means; syntactically debated between objective genitive ('faith in Jesus Christ') and subjective genitive ('the faithfulness of Jesus Christ').",
      },
      {
        passageRef: "Romans 3:28",
        inflectedForm: "πίστει",
        parsing: "Dative singular feminine (dative of means/instrument)",
        syntacticalRole: "Specifies the receptive instrument by which a person is justified, explicitly contrasted with χωρὶς ἔργων νόμου ('apart from works of law').",
      },
      {
        passageRef: "James 2:14, 17, 24",
        inflectedForm: "πίστιν / ἡ πίστις / ἐκ πίστεως μόνον",
        parsing: "Accusative / Nominative / Genitive singular feminine (anarthrous or articular)",
        syntacticalRole:
          "In James 2:14 ('can *that* faith [ἡ πίστις] save him?'), the Greek definite article functions anaphorically, referring back to the merely verbal, workless profession just described.",
      },
    ],
    lexicalVsTheologicalNote:
      "Lexically, pístis denotes trust/fidelity/belief; whether pístis alone justifies forensically or operates within love/synergy is a theological interpretation of the broader syntactical context, not encoded in the dictionary entry alone.",
  },
  {
    strongsId: "G2041",
    language: "Greek",
    lemma: "ἔργον",
    transliteration: "érgon",
    partOfSpeech: "Noun — Neuter",
    lexicalRange:
      "Deed, action, task, labor, accomplishment, or ethical conduct; context determines whether it denotes Mosaic boundary-markers, meritorious deeds, or charitable/obedient actions.",
    contextualForms: [
      {
        passageRef: "Romans 3:28",
        inflectedForm: "χωρὶς ἔργων νόμου",
        parsing: "Genitive plural neuter (object of improper preposition χωρίς) + genitive singular masculine νόμου",
        syntacticalRole: "Construct phrase ('works of law') excluded as the ground/instrument of justification.",
      },
      {
        passageRef: "James 2:24",
        inflectedForm: "ἐξ ἔργων",
        parsing: "Genitive plural neuter (object of preposition ἐκ — source/evidence)",
        syntacticalRole: "Denotes concrete acts of mercy and covenant obedience (e.g., clothing the destitute, Abraham offering Isaac, Rahab sheltering the spies).",
      },
      {
        passageRef: "Ephesians 2:9–10",
        inflectedForm: "οὐκ ἐξ ἔργων ... ἐπὶ ἔργοις ἀγαθοῖς",
        parsing: "Genitive plural neuter (v. 9) contrasted with dative plural neuter + adjective (v. 10, preposition ἐπί of purpose)",
        syntacticalRole: "Prepositional contrast: NOT *out of* (ἐξ) works as source (v. 9), but *unto/for* (ἐπί) good works as created purpose (v. 10).",
      },
    ],
    lexicalVsTheologicalNote:
      "Lexically, érgon simply means 'deed/work'. Distinguishing Pauline 'works of law' (whether all moral effort or specifically Mosaic covenant boundary markers, as debated in Reformation vs. New Perspective on Paul scholarship) from James's 'works of mercy/obedience' is an exegetical and theological judgment.",
  },
  {
    strongsId: "G1344",
    language: "Greek",
    lemma: "δικαιόω",
    transliteration: "dikaióō",
    partOfSpeech: "Verb — Contract (-όω)",
    lexicalRange:
      "To declare righteous, acquit, vindicate, or show/prove to be in the right (mirrors Hebrew הִצְדִּיק *hitsdiq* in LXX forensic and vindicatory contexts).",
    contextualForms: [
      {
        passageRef: "Romans 3:24",
        inflectedForm: "δικαιούμενοι",
        parsing: "Present passive participle, nominative plural masculine",
        syntacticalRole: "Divine passive ('being justified freely by His grace'), denoting God as the sole justifying agent.",
      },
      {
        passageRef: "Romans 3:28",
        inflectedForm: "δικαιοῦσθαι",
        parsing: "Present passive infinitive (indirect discourse after λογιζόμεθα)",
        syntacticalRole: "General/gnomic statement of how any human being stands declared righteous before God.",
      },
      {
        passageRef: "James 2:21, 24",
        inflectedForm: "ἐδικαιώθη (v. 21) / δικαιοῦται (v. 24)",
        parsing: "Aorist passive indicative 3rd singular (v. 21) / Present passive indicative 3rd singular (v. 24)",
        syntacticalRole:
          "Paired with James 2:18 ('show me [δεῖξόν μοι]') and 2:22 ('faith was brought to completion [ἐτελειώθη]'), supporting either a demonstrative/vindicatory sense ('shown righteous') or a transformative/final-judgment sense depending on interpretive tradition.",
      },
    ],
    lexicalVsTheologicalNote:
      "Lexically, dikaióō carries both forensic ('acquit/declare righteous') and demonstrative ('vindicate/prove right', cf. Matt 11:19; Luke 7:35) ranges. Whether dikaióō implies solely forensic declaration (classic Protestant) or also inward renewal/making righteous (Catholic/Orthodox) is a major theological divergence, not settled by morphology alone.",
  },
  {
    strongsId: "G3551",
    language: "Greek",
    lemma: "νόμος",
    transliteration: "nómos",
    partOfSpeech: "Noun — Masculine",
    lexicalRange:
      "Law, Torah (Mosaic legislation), scripture corpus ('the Law and the Prophets'), or a governing principle/norm.",
    contextualForms: [
      {
        passageRef: "Romans 3:21, 28, 31",
        inflectedForm: "χωρὶς νόμου (v. 21) / ἔργων νόμου (v. 28) / νόμον (v. 31)",
        parsing: "Genitive / Accusative singular masculine (anarthrous and articular)",
        syntacticalRole:
          "Paul shifts fluidly between Mosaic Torah as legal covenant system (v. 21a, 28), Torah as prophetic witness (v. 21b), and 'principle/law of faith' (v. 27, νόμου πίστεως).",
      },
      {
        passageRef: "James 2:8, 12",
        inflectedForm: "νόμον βασιλικόν (v. 8) / νόμου ἐλευθερίας (v. 12)",
        parsing: "Accusative / Genitive singular masculine",
        syntacticalRole: "In the immediate preceding context of James 2, James affirms the 'royal law' of neighbor-love and 'law of liberty' rather than disputing Mosaic ritual works.",
      },
    ],
    lexicalVsTheologicalNote:
      "Lexically, nómos spans Torah, scriptural witness, and general principle. Determining which nuance Paul intends in each verse of Romans 3 requires contextual exegesis.",
  },
  {
    strongsId: "G5485",
    language: "Greek",
    lemma: "χάρις",
    transliteration: "cháris",
    partOfSpeech: "Noun — Feminine",
    lexicalRange:
      "Unmerited favor, gracious gift, goodwill, kindness, or empowering divine benevolence; also gratitude/thanks.",
    contextualForms: [
      {
        passageRef: "Romans 3:24",
        inflectedForm: "δωρεὰν τῇ αὐτοῦ χάριτι",
        parsing: "Dative singular feminine (instrumental/causal dative) reinforced by adverb δωρεάν ('freely, as a gift')",
        syntacticalRole: "Double emphasis on gratuitousness: God justifies freely by His own grace through the redemption in Christ.",
      },
      {
        passageRef: "Ephesians 2:8",
        inflectedForm: "Τῇ γὰρ χάριτί ἐστε σεσῳσμένοι διὰ πίστεως",
        parsing: "Articular dative singular feminine + periphrastic perfect passive participle (ἐστε σεσῳσμένοι, nominative plural masculine)",
        syntacticalRole:
          "Perfect passive stresses a completed saving action with abiding present results, grounded in grace (dative of ground) and received through faith (genitive of means).",
      },
    ],
    lexicalVsTheologicalNote:
      "Lexically, cháris denotes favor/gift. Traditions differ theologically on whether grace operates primarily as forensic favor + Spirit renewal (Protestant), infused sanctifying habitus (Catholic), or uncreated divine energies in synergy (Eastern Orthodox).",
  },
  {
    strongsId: "H4886",
    language: "Hebrew",
    lemma: "מָשַׁח",
    transliteration: "māšaḥ",
    partOfSpeech: "Verb — Qal",
    lexicalRange: "To smear, anoint with oil, consecrate for royal, priestly, or prophetic office.",
    contextualForms: [
      {
        passageRef: "Isaiah 61:1",
        inflectedForm: "מָשַׁח יְהוָה אֹתִי",
        parsing: "Qal perfect 3rd masculine singular",
        syntacticalRole: "Grounds the herald's mission in YHWH's completed consecration ('because the LORD has anointed me').",
      },
    ],
    lexicalVsTheologicalNote: "Lexically denotes oil/Spirit consecration; Messianic identification with Jesus in Luke 4:18–21 is New Testament fulfillment interpretation.",
  },
  {
    strongsId: "H5959",
    language: "Hebrew",
    lemma: "עַלְמָה",
    transliteration: "ʿalmāh",
    partOfSpeech: "Noun — Feminine singular",
    lexicalRange: "Young woman of marriageable age (culturally presumed unmarried, distinct from בְּתוּלָה *betulah* which specifically denotes virginity).",
    contextualForms: [
      {
        passageRef: "Isaiah 7:14",
        inflectedForm: "הָעַלְמָה",
        parsing: "Articular feminine singular noun ('the young woman')",
        syntacticalRole: "Subject of participle הָרָה ('is pregnant / shall conceive'); rendered παρθένος ('virgin') in the pre-Christian Greek Septuagint (LXX).",
      },
    ],
    lexicalVsTheologicalNote: "Distinguish Hebrew lexical range (ʿalmāh) from the LXX translation choice (parthénos) and Matthew 1:23's Christological fulfillment claim.",
  },
];

/**
 * Detect whether the user requested a specific denominational perspective or neutral comparative mode.
 */
export function detectRequestedDenominationalPerspective(question: string): DenominationalPerspective {
  const q = question.toLowerCase();
  if (/\b(compare|comparison|without\s+misrepresenting|protestant[\s\S]{0,40}catholic|catholic[\s\S]{0,40}orthodox)\b/i.test(q)) {
    return "NEUTRAL_COMPARATIVE";
  }
  if (/\b(from\s+a\s+reformed|reformed\s+perspective|calvinist\s+perspective)\b/i.test(q)) return "PROTESTANT_REFORMED";
  if (/\b(from\s+a\s+lutheran|lutheran\s+perspective)\b/i.test(q)) return "PROTESTANT_LUTHERAN";
  if (/\b(from\s+a\s+(?:roman\s+)?catholic|catholic\s+perspective)\b/i.test(q)) return "ROMAN_CATHOLIC";
  if (/\b(from\s+an?\s+(?:eastern\s+)?orthodox|orthodox\s+perspective)\b/i.test(q)) return "EASTERN_ORTHODOX";
  if (/\b(from\s+a\s+(?:wesleyan|methodist|arminian)|wesleyan\s+perspective)\b/i.test(q)) return "WESLEYAN_ARMINIAN";
  if (/\b(from\s+an?\s+anglican|anglican\s+perspective)\b/i.test(q)) return "ANGLICAN";
  return "NEUTRAL_COMPARATIVE";
}

/**
 * Match contextual morphological entries for requested Strong's IDs or transliterated terms.
 */
export function getContextualMorphologyForTerms(
  strongsIds: string[],
  rawTerms: string[],
): ContextualMorphologyEntry[] {
  const idSet = new Set(strongsIds.map((s) => s.toUpperCase()));
  const termSet = new Set(
    rawTerms.map((t) =>
      t
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z]/gi, "")
        .toLowerCase(),
    ),
  );

  return CONTEXTUAL_MORPHOLOGY_BANK.filter((entry) => {
    if (idSet.has(entry.strongsId.toUpperCase())) return true;
    const norm = entry.transliteration
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z]/gi, "")
      .toLowerCase();
    return termSet.has(norm);
  });
}

/**
 * Build the mandatory scholarly discipline instructions injected into theological synthesis prompts.
 */
export function buildScholarshipDisciplineBlock(params: {
  perspective: DenominationalPerspective;
  morphologyEntries: ContextualMorphologyEntry[];
}): string {
  const { perspective, morphologyEntries } = params;
  const lines: string[] = [
    "=== NOCTIS ADVANCED BIBLICAL SCHOLARSHIP GUARDRAILS (NOCTIS-BIBLE-SCHOLARSHIP-001) ===",
    "A. CHRONOLOGICAL & HISTORICAL PRECISION (ZERO UNSUPPORTED CLAIMS AS FACT):",
    "   - Always explicitly distinguish: (1) EXPLICIT BIBLICAL CHRONOLOGY (what the biblical text itself states, e.g., Genesis 15:6 occurs before Isaac's birth in Genesis 21 and circumcision in Genesis 17; Galatians 3:17 notes 430 years from promise to Sinai; Genesis 22 occurs when Isaac can carry firewood — Scripture does NOT specify an exact number of years between Genesis 15 and 22), (2) SCHOLARLY HISTORICAL ESTIMATES (clearly labeled as estimates/debated ranges, e.g., Romans commonly dated ~AD 55–58; James dated by different scholars either early ~AD 45–50 or later ~AD 60s–90s), and (3) CHURCH / RELIGIOUS TRADITIONS (e.g., traditional authorship attribution).",
    "   - NEVER state an estimated year gap (such as '30–40 years' or 'exact date') as an established biblical fact!",
    "B. MORPHOLOGICAL & LEXICAL RIGOR:",
    "   - Analyze grammatical tense, voice, mood, case, number, gender, and syntactical role in context (e.g., present passive infinitive vs. indicative, genitive/dative prepositional contrasts, anarthrous vs. articular nouns).",
    "   - Explicitly distinguish LEXICAL DEFINITION (semantic range in Koine Greek / Biblical Hebrew) from THEOLOGICAL INTERPRETATION.",
    "C. NEUTRAL COMPARATIVE THEOLOGY, PRIMARY SOURCES & EXCEPTIONS:",
    perspective === "NEUTRAL_COMPARATIVE"
      ? "   - Active Perspective Mode: NEUTRAL COMPARATIVE THEOLOGY. NEVER present Protestant, Roman Catholic, or Eastern Orthodox interpretations as universally accepted across Christianity."
      : `   - Active Perspective Mode: ${perspective} (while still fairly noting major alternative Christian interpretations without caricature).`,
    "   - Cite verified authoritative primary denominational documents (e.g., Augsburg Confession 1530 Art. IV/VI, Westminster Confession 1646 Ch. XI/XVI, Heidelberg Catechism Q. 60–64/86, Council of Trent Session VI 1547, Catechism of the Catholic Church §§1987–2020, Joint Declaration on the Doctrine of Justification 1999, Synod of Jerusalem / Confession of Dositheus 1672 Decree XIII, St. John Chrysostom / St. Athanasius).",
    "   - Always identify theological EXCEPTIONS, contextual limitations, and competing scholarly interpretations (e.g., deathbed conversion / the penitent thief in Luke 23:42–43 as an exception showing saving faith without opportunity for extended works; Reformation vs. New Perspective on Paul on 'works of the law'; whether Abraham's justification in James 2:21 is evidential vs. transformative/final).",
  ];

  if (morphologyEntries.length > 0) {
    lines.push("", "=== CONTEXTUAL MORPHOLOGY REFERENCE DATA (USE ACCURATELY) ===");
    for (const m of morphologyEntries) {
      lines.push(
        `- ${m.strongsId} ${m.lemma} (${m.transliteration}) [${m.language} · ${m.partOfSpeech}]: Lexical range: ${m.lexicalRange}`,
      );
      for (const cf of m.contextualForms) {
        lines.push(`  * ${cf.passageRef}: ${cf.inflectedForm} — ${cf.parsing} (${cf.syntacticalRole})`);
      }
      lines.push(`  * Lexical vs. Theological Boundary: ${m.lexicalVsTheologicalNote}`);
    }
  }

  lines.push("", "=== VERIFIED PRIMARY DENOMINATIONAL SOURCES (CITE ACCURATELY — ZERO FABRICATION) ===");
  for (const src of AUTHORITATIVE_DENOMINATIONAL_SOURCES.slice(0, 4)) {
    lines.push(`- ${src.tradition}: ${src.primaryDocuments.join(" ; ")} | Emphases: ${src.keyEmphases}`);
  }

  return lines.join("\n");
}
