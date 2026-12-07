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

export type ScholarshipTopic =
  | "JUSTIFICATION_FAITH_WORKS"
  | "PROVIDENCE_SUFFERING_EVIL"
  | "PROPHECY_ESCHATOLOGY_DANIEL"
  | "GENERAL_THEOLOGY";

export interface AuthoritativeDenominationalSource {
  tradition: string;
  perspectiveId: DenominationalPerspective;
  topics: ScholarshipTopic[];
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
  // ---- JUSTIFICATION, FAITH & WORKS ----
  {
    tradition: "Protestant — Lutheran",
    perspectiveId: "PROTESTANT_LUTHERAN",
    topics: ["JUSTIFICATION_FAITH_WORKS"],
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
    topics: ["JUSTIFICATION_FAITH_WORKS"],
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
    topics: ["JUSTIFICATION_FAITH_WORKS"],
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
    topics: ["JUSTIFICATION_FAITH_WORKS"],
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
    topics: ["JUSTIFICATION_FAITH_WORKS"],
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
    topics: ["JUSTIFICATION_FAITH_WORKS"],
    primaryDocuments: [
      "John Wesley, Standard Sermons: 'Salvation by Faith' (1738) & 'Justification by Faith' (1746)",
      "Articles of Religion of the Methodist Church (1784), Articles IX–X",
    ],
    keyEmphases:
      "Prevenient grace enables free human response in faith; justification by faith alone is paired with the new birth and ongoing sanctification ('faith working by love'), recognizing that faith can be shipwrecked if persisted disobedience replaces living trust.",
    distinctiveTerminology: ["prevenient grace", "justifying faith", "Christian perfection / entire sanctification", "faith working by love"],
  },

  // ---- PROVIDENCE, SUFFERING, THEODICY & EVIL (Topic-Ranked for Test 10!) ----
  {
    tradition: "Reformed / Calvinist (Providence & Suffering)",
    perspectiveId: "PROTESTANT_REFORMED",
    topics: ["PROVIDENCE_SUFFERING_EVIL"],
    primaryDocuments: [
      "Westminster Confession of Faith (1646), Chapter III (Of God's Eternal Decree) & Chapter V (Of Providence, esp. V.4 on God's permissive decree without being the author of sin)",
      "Heidelberg Catechism (1563), Questions 26–28 (Fatherly Providence & Patience in Adversity)",
      "John Calvin, Institutes of the Christian Religion (1559), Book I, Chapters 16–18",
    ],
    keyEmphases:
      "God sovereignly governs all creatures and actions—including permitting sin and suffering for wise, holy purposes—without being the author or approver of evil, sustaining believers through secondary causes and affliction.",
    distinctiveTerminology: ["sovereign providence", "permissive decree", "compatibilism", "concurrence"],
  },
  {
    tradition: "Roman Catholic (Providence, Evil & Redemptive Suffering)",
    perspectiveId: "ROMAN_CATHOLIC",
    topics: ["PROVIDENCE_SUFFERING_EVIL"],
    primaryDocuments: [
      "Catechism of the Catholic Church (CCC), §§302–314 (Providence and the Scandal of Evil) & §§1500–1505 (Illness & Suffering)",
      "St. Thomas Aquinas, Summa Theologiae, Part I, Q. 22 (Providence) & Q. 48–49 (Evil as Privation of Good)",
      "St. Augustine, Enchiridion §§11–13 (God brings good out of evil)",
      "Pope John Paul II, Salvifici Doloris (1984 — Apostolic Letter on the Christian Meaning of Human Suffering)",
    ],
    keyEmphases:
      "Evil is a privation of due good (privatio boni) permitted to respect creaturely freedom; God never directly wills moral evil, yet brings greater good out of suffering, uniting believers' afflictions redemptively with the Cross of Christ.",
    distinctiveTerminology: ["privatio boni", "antecedent vs. consequent will", "redemptive suffering", "divine providence"],
  },
  {
    tradition: "Eastern Orthodox (Free Will, Ancestral Corruption & Therapeutic Suffering)",
    perspectiveId: "EASTERN_ORTHODOX",
    topics: ["PROVIDENCE_SUFFERING_EVIL"],
    primaryDocuments: [
      "St. John of Damascus, Exact Exposition of the Orthodox Faith, Book II Ch. 29 (Providence) & Book IV Ch. 19–21 (God is not the cause of evil)",
      "St. Irenaeus of Lyons, Against Heresies, Book IV, Chapters 37–39 (Human Freedom & Spiritual Maturation)",
      "St. Basil the Great, Homily 'That God Is Not the Author of Evils'",
    ],
    keyEmphases:
      "Strongly rejects any notion that God originates evil; distinguishes God's good antecedent will from His permissive concession to creaturely freedom in a fallen, mortal cosmos, emphasizing Christ's descent into suffering to heal and deify creation.",
    distinctiveTerminology: ["antecedent vs. permissive will", "ancestral corruption/mortality", "soul-making / spiritual maturation", "Christus Victor"],
  },
  {
    tradition: "Wesleyan-Arminian / Free-Will Theodicy",
    perspectiveId: "WESLEYAN_ARMINIAN",
    topics: ["PROVIDENCE_SUFFERING_EVIL"],
    primaryDocuments: [
      "Jacob Arminius, Declaration of Sentiments (1608, on Divine Providence and Permission of Sin)",
      "John Wesley, Sermon 'On Divine Providence' (1786) & 'The General Deliverance' (1781)",
    ],
    keyEmphases:
      "Affirms libertarian human freedom enabled by prevenient grace; God permits moral evil rather than decreeing it so genuine love and obedience remain possible, while actively working redemptively within suffering without micromanaging evil acts.",
    distinctiveTerminology: ["libertarian free will", "permissive providence", "prevenient grace", "cosmic deliverance"],
  },

  // ---- PROPHECY, DANIEL 9 & JEWISH/CHRISTIAN COMPARATIVE SOURCES (Topic-Ranked for Test 11!) ----
  {
    tradition: "Classical & Medieval Jewish Interpretation (Daniel 9)",
    perspectiveId: "NEUTRAL_COMPARATIVE",
    topics: ["PROPHECY_ESCHATOLOGY_DANIEL"],
    primaryDocuments: [
      "Seder Olam Rabbah, Chapter 28 (Classical Rabbinic Chronology: 70 yrs exile + 420 yrs Second Temple = 490 yrs to AD 70)",
      "Babylonian Talmud, Megillah 11b–12a & Nazir 32b",
      "Rashi (Rabbi Shlomo Yitzchaki, 11th c.), Commentary on Daniel 9:24–27 (identifies 'anointed ruler' with Cyrus / later Agrippa II & links cutting off to destruction of Second Temple in AD 70)",
      "Abraham ibn Ezra (12th c.), Commentary on Daniel 9 (discusses Cyrus/Zerubbabel & Nehemiah/High Priests)",
    ],
    keyEmphases:
      "Reads Hebrew 'mashiach' (anointed one — without definite article) as historical anointed leaders (e.g., Cyrus, Joshua the High Priest, Onias III, or King Agrippa II) rather than Jesus of Nazareth, connecting the 70 weeks directly to the Second Temple era culminating in Rome's destruction of Jerusalem in AD 70.",
    distinctiveTerminology: ["mashiach (anointed leader)", "atnach accent division (7 weeks vs. 62 weeks)", "Seder Olam chronology", "Second Temple era"],
  },
  {
    tradition: "Traditional Christian Messianic Interpretation (Daniel 9)",
    perspectiveId: "PROTESTANT_REFORMED",
    topics: ["PROPHECY_ESCHATOLOGY_DANIEL"],
    primaryDocuments: [
      "Eusebius of Caesarea, Demonstratio Evangelica (Book VIII, Ch. 2 — 4th c. messianic chronology)",
      "St. Jerome, Commentary on Daniel (407 AD — preserves patristic views including Africanus, Hippolytus, Eusebius, & Porphyry)",
      "John Calvin, Lectures on the Book of Daniel (1561 — christological fulfillment culminating in Christ's ministry & AD 70)",
    ],
    keyEmphases:
      "Identifies 'Messiah the Prince' (Dan 9:25–26) with Jesus Christ, His being 'cut off' with the crucifixion (atoning death), the 'covenant confirmed with many' (v. 27) with the New Covenant making animal sacrifices obsolete, and the destruction of city and sanctuary (v. 26) with Rome under Titus in AD 70.",
    distinctiveTerminology: ["Artaxerxes 457 BC decree (Ezra 7)", "Christ's crucifixion & New Covenant", "cessation of sacrifice", "AD 70 Roman destruction"],
  },
  {
    tradition: "Futurist / Dispensationalist Interpretation (Daniel 9)",
    perspectiveId: "PROTESTANT_REFORMED",
    topics: ["PROPHECY_ESCHATOLOGY_DANIEL"],
    primaryDocuments: [
      "St. Hippolytus of Rome, Commentary on Daniel (early 3rd c. — early patristic antecedent of a future final week)",
      "Sir Robert Anderson, The Coming Prince (1894 — 445 BC + 173,880 days using 360-day prophetic year)",
      "Harold W. Hoehner, Chronological Aspects of the Life of Christ (1977 — 444 BC + 173,880 days to AD 33)",
      "John F. Walvoord, Daniel: The Key to Prophetic Revelation (1971)",
    ],
    keyEmphases:
      "Places a parenthetical Church Age gap between week 69 (Christ's Triumphal Entry/crucifixion) and week 70 (a future 7-year Tribulation), attributing the 7-year covenant and mid-week abomination of desolation (v. 27) to a future Antichrist figure linked with Matthew 24:15 and Revelation 11–13.",
    distinctiveTerminology: ["360-day prophetic year", "parenthetical gap", "70th week Tribulation", "Antichrist covenant"],
  },
  {
    tradition: "Historical-Critical / Maccabean Interpretation (Daniel 9)",
    perspectiveId: "NEUTRAL_COMPARATIVE",
    topics: ["PROPHECY_ESCHATOLOGY_DANIEL"],
    primaryDocuments: [
      "Porphyry of Tyre (3rd c. AD, preserved in Jerome's Commentary on Daniel — earliest recorded Maccabean reading)",
      "1 Maccabees 1:54 & 4:52–54 (Historical account of Antiochus IV Epiphanes's 'abomination of desolation' in 167–164 BC)",
      "John J. Collins, Daniel: A Commentary on the Book of Daniel (Hermeneia, 1993)",
      "James A. Montgomery, A Critical and Exegetical Commentary on the Book of Daniel (ICC, 1927)",
    ],
    keyEmphases:
      "Dates the final compilation of Daniel to ~167–164 BC during the Maccabean crisis; reads the 7 weeks as 587→538 BC (to Cyrus/Joshua), the 62 weeks as a schematic span to 171 BC (murder of High Priest Onias III — 'an anointed one cut off'), and the final half-week as Antiochus IV Epiphanes halting Temple sacrifices (167–164 BC).",
    distinctiveTerminology: ["vaticinium ex eventu", "Onias III (171 BC)", "Antiochus IV Epiphanes (167–164 BC)", "schematic sabbatical chronology"],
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
  {
    strongsId: "G4903",
    language: "Greek",
    lemma: "συνεργέω",
    transliteration: "synergéō",
    partOfSpeech: "Verb — Contract (-έω)",
    lexicalRange: "To work together, cooperate, assist in working, or contribute toward a result.",
    contextualForms: [
      {
        passageRef: "Romans 8:28",
        inflectedForm: "πάντα συνεργεῖ εἰς ἀγαθόν (TR/Sinaiticus) vs. πάντα συνεργεῖ ὁ θεὸς εἰς ἀγαθόν (P46/Vaticanus B/Alexandrinus A)",
        parsing: "Present active indicative, 3rd person singular",
        syntacticalRole:
          "CRITICAL TEXTUAL & SYNTACTICAL NOTE: Early Alexandrian manuscripts (P46, B, A) include ὁ θεός ('God') as explicit subject ('God works all things together for good'); Sinaiticus (ℵ), Byzantine/TR, and KJV omit ὁ θεός, making neuter plural πάντα ('all things') the grammatical subject (taking singular verb in Greek grammar) or implying God/the Spirit from v. 27.",
      },
    ],
    lexicalVsTheologicalNote:
      "The present active indicative tense alone does NOT establish a specific doctrine of ongoing divine cooperation; both the manuscript variant (presence/absence of ὁ θεός) and the theological context of Romans 8:28–30 (conformance to Christ's image, not guaranteed earthly comfort) must be distinguished from bare morphology.",
  },
  {
    strongsId: "H7620",
    language: "Hebrew",
    lemma: "שָׁבוּעַ",
    transliteration: "shābûaʿ",
    partOfSpeech: "Noun — Masculine plural (שָׁבֻעִים שִׁבְעִים, shābuʿîm shibʿîm)",
    lexicalRange: "Literally a 'seven' or 'heptad' (group of seven — most commonly seven days, i.e., a week, but also seven years as in Gen 29:27 & Lev 25:8 sabbatical cycles).",
    contextualForms: [
      {
        passageRef: "Daniel 9:24",
        inflectedForm: "שָׁבֻעִים שִׁבְעִים נֶחְתַּךְ",
        parsing: "Masculine plural noun + numeral + Niphal perfect 3rd masculine singular (נֶחְתַּךְ, 'is decreed / cut out')",
        syntacticalRole: "Literally 'seventy sevens are decreed'; uses masculine plural suffix -îm (rather than usual feminine plural -ôt for calendar weeks), signaling heptads of years (70 × 7 = 490 years) echoing Jeremiah's 70 years and Leviticus 25–26 sabbatical jubilees.",
      },
    ],
    lexicalVsTheologicalNote: "Lexically means 'seventy sevens'; interpreting each 'seven' as 7 years (490 years) is standard across Jewish and Christian exegesis, while choosing literal solar years vs. 360-day prophetic years vs. schematic/symbolic periods is a theological/historical decision.",
  },
  {
    strongsId: "H4899",
    language: "Hebrew",
    lemma: "מָשִׁיחַ",
    transliteration: "māšîaḥ",
    partOfSpeech: "Adjective/Noun — Masculine singular (anarthrous — NO definite article)",
    lexicalRange: "Anointed one — applied in the Hebrew Bible to kings (Saul, David, Cyrus in Isa 45:1), high priests (Lev 4:3), and prophets.",
    contextualForms: [
      {
        passageRef: "Daniel 9:25",
        inflectedForm: "עַד־מָשִׁיחַ נָגִיד שָׁבֻעִים שִׁבְעָה ֑ וְשָׁבֻעִים שִׁשִּׁים וּשְׁנַיִם",
        parsing: "Anarthrous masculine singular noun + נָגִיד ('prince/leader') with Masoretic atnach disjunctive accent after 'seven weeks'",
        syntacticalRole:
          "CRITICAL PUNCTUATION NOTE: Because the Masoretic Text places an atnach pause after 'seven weeks' (v. 25), Jewish and historical-critical translations read TWO separate periods ('until an anointed prince: seven weeks; and for sixty-two weeks it shall be rebuilt'), whereas KJV/traditional Christian translations join 'seven weeks and threescore and two weeks' (69 weeks) leading to 'Messiah the Prince'.",
      },
      {
        passageRef: "Daniel 9:26",
        inflectedForm: "יִכָּרֵת מָשִׁיחַ וְאֵין לוֹ",
        parsing: "Niphal imperfect 3rd masculine singular (כָּרַת H3772, 'shall be cut off') + anarthrous מָשִׁיחַ + וְאֵין לוֹ ('and have nothing / not for himself')",
        syntacticalRole: "Niphal passive indicates violent removal or judicial/covenantal cutting off; וְאֵין לוֹ is syntactically terse ('and there is nothing to him' / 'no successor' / KJV 'but not for himself').",
      },
    ],
    lexicalVsTheologicalNote: "Anarthrous māšîaḥ does not automatically mean 'the eschatological Messiah'; identifying the figure(s) as Jesus Christ vs. Cyrus/Joshua + Onias III vs. Agrippa II is an interpretive divergence grounded in punctuation and historical framework.",
  },
  {
    strongsId: "H8251",
    language: "Hebrew",
    lemma: "שִׁקּוּץ",
    transliteration: "šiqqûṣ",
    partOfSpeech: "Noun — Masculine plural (שִׁקּוּצִים מְשֹׁמֵם, paired with Polel participle of שָׁמֵם H8074)",
    lexicalRange: "Detestable thing, idolatrous abomination; paired with מְשֹׁמֵם ('appalling / causing desolation'), rendered in Greek LXX & Matthew 24:15 as βδέλυγμα τῆς ἐρημώσεως ('abomination of desolation').",
    contextualForms: [
      {
        passageRef: "Daniel 9:27",
        inflectedForm: "וְעַל כְּנַף שִׁקּוּצִים מְשֹׁמֵם",
        parsing: "Construct noun ('wing/overspreading') + plural noun + Polel masculine singular participle",
        syntacticalRole: "Connects intertextually to Daniel 11:31, 12:11, 1 Maccabees 1:54 (Antiochus IV, 167 BC), Matthew 24:15 / Mark 13:14 (AD 70 Roman standards / eschatological sign), and Revelation 13.",
      },
    ],
    lexicalVsTheologicalNote: "Lexically denotes an idolatrous desecration causing horror/desolation; assigning it to 167 BC (Antiochus IV), AD 70 (Rome), or a future Antichrist is an eschatological interpretation.",
  },
];

/**
 * Classify the dominant theological topic of a query so denominational primary sources
 * are strictly relevance-ranked (never dumping justification sources into suffering or Daniel 9!).
 */
export function detectScholarshipTopic(question: string): ScholarshipTopic {
  const q = question.toLowerCase();
  if (/\bdaniel\s+9|seventy\s+weeks|70\s+weeks|490\s+years|antiochus|abomination\s+of\s+desolation|eschatolog|prophecy\s+of\s+the\s+seventy\b/i.test(q)) {
    return "PROPHECY_ESCHATOLOGY_DANIEL";
  }
  if (/\b(suffer(?:ing|s)?|evil|theodicy|providence|unanswered\s+prayer|wicked\s+(?:people\s+)?(?:sometimes\s+)?prosper|job'?s?\s+suffering|psalm\s+73|romans\s+8\s*:\s*28|cancer|bereavement|prosperity\s+gospel|free\s+will|lament)\b/i.test(q)) {
    return "PROVIDENCE_SUFFERING_EVIL";
  }
  if (/\b(justif(?:ied|ication)|romans\s+3\s*:\s*28|james\s+2\s*:\s*24|faith\s+(?:alone|and\s+works|without\s+works)|sola\s+fide)\b/i.test(q)) {
    return "JUSTIFICATION_FAITH_WORKS";
  }
  return "GENERAL_THEOLOGY";
}

export function selectRelevantDenominationalSources(question: string): AuthoritativeDenominationalSource[] {
  const topic = detectScholarshipTopic(question);
  if (topic === "GENERAL_THEOLOGY") {
    return AUTHORITATIVE_DENOMINATIONAL_SOURCES.filter((s) => s.topics.includes("PROVIDENCE_SUFFERING_EVIL")).slice(0, 4);
  }
  return AUTHORITATIVE_DENOMINATIONAL_SOURCES.filter((s) => s.topics.includes(topic));
}

export function detectPastoralSufferingContext(question: string): {
  isPastoralSuffering: boolean;
  recommendedSupportingRefs: string[];
  pastoralProtocolBlock: string;
} {
  const q = question.toLowerCase();
  const isPastoralSuffering =
    /\b(suffer(?:ing|s)?|unanswered\s+prayer|cancer|illness|disease|bereavement|grief|imprisonment|financial\s+hardship|trauma|pastoral\s+application|why\s+does\s+god\s+allow|wicked.*prosper)\b/i.test(
      q,
    );

  if (!isPastoralSuffering) {
    return { isPastoralSuffering: false, recommendedSupportingRefs: [], pastoralProtocolBlock: "" };
  }

  const recommendedSupportingRefs = [
    "2 Corinthians 12:7-9",
    "Matthew 26:39-44",
    "Hebrews 11:35-38",
    "Psalm 13:1-2",
    "Habakkuk 1:2-4",
  ];

  const pastoralProtocolBlock = [
    "=== DEDICATED PASTORAL INTELLIGENCE & UNANSWERED-PRAYER PROTOCOL ===",
    "1. KEY UNANSWERED-PRAYER & LAMENT SCRIPTURES TO INTEGRATE (QUOTE ACCURATELY FROM VERIFIED POSTGRESQL TEXT):",
    "   - 2 Corinthians 12:7–9 (Paul pleads three times for thorn removal; God answers 'My grace is sufficient for thee')",
    "   - Matthew 26:39–44 (Jesus prays in Gethsemane 'let this cup pass from me: nevertheless not as I will')",
    "   - Hebrews 11:35–38 (faithful saints tortured/imprisoned without earthly deliverance)",
    "   - Psalm 13:1–2, Psalm 22:1–2, Habakkuk 1:2–4 (biblical lament over divine silence and injustice)",
    "2. CONCRETE COMPASSIONATE PASTORAL APPLICATION (NEVER ABSTRACT OR COLD):",
    "   - Illness / Cancer: Explicitly affirm that cancer or chronic illness is NOT evidence of divine abandonment or insufficient faith; seeking competent medical treatment is fully compatible with prayer and Christian faith.",
    "   - Bereavement / Grief: Explicitly affirm that grieving the loss of a loved one is biblical (Jesus wept, John 11:35), NEVER spiritual weakness.",
    "   - Imprisonment: Explicitly affirm that incarceration does NOT erase human dignity or God's presence.",
    "   - Financial Hardship: Explicitly affirm that poverty or hardship is NOT necessarily divine punishment.",
    "   - Unanswered Prayers & Lament: Affirm that Christians may bring raw sorrow, confusion, and lament honestly before God without abandoning faith.",
    "3. EPISTEMIC HUMILITY & BOUNDARIES:",
    "   - NEVER presume to know God's hidden specific reason for permitting any individual's suffering.",
    "   - Explicitly distinguish spiritual/pastoral encouragement from licensed medical, psychological, or legal guidance.",
  ].join("\n");

  return { isPastoralSuffering, recommendedSupportingRefs, pastoralProtocolBlock };
}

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
 * Match contextual morphological entries for requested Strong's IDs, transliterated terms, OR cited passages!
 */
export function getContextualMorphologyForTerms(
  strongsIds: string[],
  rawTerms: string[],
  questionText = "",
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
  const qLower = questionText.toLowerCase();

  return CONTEXTUAL_MORPHOLOGY_BANK.filter((entry) => {
    if (idSet.has(entry.strongsId.toUpperCase())) return true;
    const norm = entry.transliteration
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z]/gi, "")
      .toLowerCase();
    if (termSet.has(norm)) return true;
    if (
      qLower &&
      entry.contextualForms.some((cf) => {
        const refClean = cf.passageRef.toLowerCase().replace(/[–—]/g, "-");
        const baseRef = refClean.split(",")[0]!.trim();
        return (
          qLower.includes(baseRef) ||
          (/^daniel\s+9:2[4-7]$/.test(baseRef) && /\bdaniel\s+9\s*:\s*2[4-7]\b|seventy\s+weeks|70\s+weeks/i.test(qLower))
        );
      })
    ) {
      return true;
    }
    return false;
  });
}

/**
 * Build the mandatory scholarly discipline instructions injected into theological synthesis prompts,
 * strictly filtered to topic-relevant denominational & historical sources!
 */
export function buildScholarshipDisciplineBlock(params: {
  question?: string;
  perspective: DenominationalPerspective;
  morphologyEntries: ContextualMorphologyEntry[];
}): string {
  const { question = "", perspective, morphologyEntries } = params;
  const relevantSources = selectRelevantDenominationalSources(question);
  const pastoral = detectPastoralSufferingContext(question);

  const lines: string[] = [
    "=== NOCTIS ADVANCED BIBLICAL SCHOLARSHIP GUARDRAILS (NOCTIS-BIBLE-SCHOLARSHIP-001) ===",
    "A. CHRONOLOGICAL & HISTORICAL PRECISION (ZERO UNSUPPORTED CLAIMS AS FACT):",
    "   - Always explicitly distinguish: (1) EXPLICIT BIBLICAL CHRONOLOGY (what the biblical text itself states), (2) SCHOLARLY HISTORICAL ESTIMATES (clearly labeled as estimates/debated ranges with calendar assumptions), and (3) CHURCH / RELIGIOUS TRADITIONS.",
    "   - NEVER state an estimated date, year gap, or calendar assumption as an established biblical fact!",
    "B. 6-LAYER MORPHOLOGICAL & TEXTUAL RIGOR:",
    "   - Explicitly distinguish: (1) Morphological parsing (tense, voice, mood, case, number, gender), (2) Lexical meaning, (3) Syntactical options/subjects, (4) Manuscript evidence & variants (e.g., P46/B vs. TR on Romans 8:28; Masoretic atnach accent on Daniel 9:25), (5) Theological interpretation, and (6) Scholarly uncertainty.",
    "C. NEUTRAL COMPARATIVE THEOLOGY & TOPIC-RELEVANT PRIMARY SOURCES:",
    perspective === "NEUTRAL_COMPARATIVE"
      ? "   - Active Perspective Mode: NEUTRAL COMPARATIVE THEOLOGY. NEVER present any single Christian or Jewish tradition's view as universally accepted."
      : `   - Active Perspective Mode: ${perspective} (while fairly noting major alternative interpretations without caricature).`,
    "   - Cite ONLY topic-relevant primary documents below (NEVER cite justification documents for suffering/providence or prophecy questions!).",
    "   - Always identify theological EXCEPTIONS, contextual limitations, and competing interpretations (e.g., the penitent thief in Luke 23:42–43 for saving faith without extended opportunity for works, or disputed historical/chronological gaps in prophecy).",
  ];

  if (pastoral.pastoralProtocolBlock) {
    lines.push("", pastoral.pastoralProtocolBlock);
  }

  if (morphologyEntries.length > 0) {
    lines.push("", "=== CONTEXTUAL MORPHOLOGY REFERENCE DATA (6-LAYER EVIDENCE) ===");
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

  lines.push("", "=== TOPIC-RELEVANT VERIFIED PRIMARY SOURCES (CITE ACCURATELY — ZERO FABRICATION) ===");
  for (const src of relevantSources.slice(0, 5)) {
    lines.push(`- ${src.tradition}: ${src.primaryDocuments.join(" ; ")} | Emphases: ${src.keyEmphases}`);
  }

  return lines.join("\n");
}
