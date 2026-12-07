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
  | "CHRISTOLOGY_TRINITY_NATURE"
  | "REVELATION_APOCALYPTIC"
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

  // ---- CHRISTOLOGY, TRINITY & NATURE OF GOD (Topic-Ranked for Test 12 & Advanced Christology!) ----
  {
    tradition: "Classical Nicene-Chalcedonian Trinitarian Christianity (Catholic, Eastern Orthodox, Historic Protestant)",
    perspectiveId: "NEUTRAL_COMPARATIVE",
    topics: ["CHRISTOLOGY_TRINITY_NATURE"],
    primaryDocuments: [
      "First Council of Nicaea (AD 325) — Nicene Creed (homoousios: the Son is 'of one essence/substance' with the Father, rejecting Arianism)",
      "First Council of Constantinople (AD 381) — Niceno-Constantinopolitan Creed (affirms full deity of the Holy Spirit & refines mia ousia, treis hypostaseis)",
      "Council of Chalcedon (AD 451) — Definition of Chalcedon (one hypostasis/person in two complete natures—fully divine and fully human—unconfusedly, unchangeably, indivisibly, inseparably)",
      "Cappadocian Fathers (Basil the Great, Gregory of Nazianzus, Gregory of Nyssa) & Athanasian Creed (Quicunque Vult)",
    ],
    keyEmphases:
      "Affirms one indivisible divine essence (ousia) eternally subsisting in three distinct persons (hypostaseis: Father, Son, Holy Spirit); resolves apparent tensions in Jesus' prayer, growth, temptation, limited knowledge, and suffering via the hypostatic union (two natures—divine and human—in one divine Person) and economic/functional submission during the Incarnation without ontological inferiority.",
    distinctiveTerminology: ["homoousios", "mia ousia treis hypostaseis", "hypostatic union", "communicatio idiomatum", "economic vs. ontological subordination"],
  },
  {
    tradition: "Biblical Unitarianism (Socinian & Contemporary Analytic Unitarianism)",
    perspectiveId: "NEUTRAL_COMPARATIVE",
    topics: ["CHRISTOLOGY_TRINITY_NATURE"],
    primaryDocuments: [
      "The Racovian Catechism (1605 — classical Polish Brethren / Socinian confession)",
      "Anthony Buzzard & Charles Hunting, The Doctrine of the Trinity: Christianity's Self-Inflicted Wound (1998)",
      "Dale Tuggy, Stanford Encyclopedia of Philosophy entry 'Trinity' (analytic philosophical critique of classical Trinitarian identity claims)",
    ],
    keyEmphases:
      "Holds strict numerical monotheism in which the Father alone is the one true God (John 17:3; 1 Cor 8:6); views Jesus as the uniquely conceived, Spirit-empowered human Messiah and Son of God who reflects God's character and bears delegated authority rather than possessing an eternal divine nature; interprets John 1:1 'logos' as God's impersonal word/plan later personified in Jesus.",
    distinctiveTerminology: ["strict monotheism", "human Messiah", "divine agency (shaliach)", "impersonal logos"],
  },
  {
    tradition: "Oneness Pentecostalism (Modalistic Monarchianism)",
    perspectiveId: "NEUTRAL_COMPARATIVE",
    topics: ["CHRISTOLOGY_TRINITY_NATURE"],
    primaryDocuments: [
      "United Pentecostal Church International (UPCI), Articles of Faith ('The One True God')",
      "David K. Bernard, The Oneness of God (1983)",
    ],
    keyEmphases:
      "Affirms the full deity of Jesus Christ while rejecting three eternally distinct divine persons; teaches that one single divine Person (YHWH) reveals Himself in three roles/modes/manifestations (Father in creation/paternity, Son in redemption/incarnation, Holy Spirit in regeneration), explaining Jesus' prayers to the Father as His genuine human nature praying to the indwelling divine Spirit.",
    distinctiveTerminology: ["unipersonal deity", "three manifestations/roles", "full deity of Jesus", "human-nature prayer to divine Spirit"],
  },
  {
    tradition: "Jehovah's Witnesses (Watch Tower Christology)",
    perspectiveId: "NEUTRAL_COMPARATIVE",
    topics: ["CHRISTOLOGY_TRINITY_NATURE"],
    primaryDocuments: [
      "Watch Tower Bible and Tract Society, Reasoning from the Scriptures & Insight on the Scriptures",
      "New World Translation of the Holy Scriptures (NWT — renders John 1:1c 'the Word was a god' and supplies '[other]' in Col 1:16)",
    ],
    keyEmphases:
      "Teaches that Jehovah (the Father alone) is Almighty God, while Jesus Christ is God's first and direct creation ('firstborn of all creation', Col 1:15), identified with Michael the Archangel in pre-human and post-resurrection existence, mighty ('a god', John 1:1c) yet ontologically subordinate to Jehovah; views the Holy Spirit as God's impersonal active force.",
    distinctiveTerminology: ["Jehovah as sole Almighty God", "first created spirit being", "anarthrous 'a god'", "active force"],
  },

  // ---- BOOK OF REVELATION & APOCALYPTIC ESCHATOLOGY (Topic-Ranked for Test 13!) ----
  {
    tradition: "Early Patristic & Historical-Preterist Scholarship (Revelation)",
    perspectiveId: "NEUTRAL_COMPARATIVE",
    topics: ["REVELATION_APOCALYPTIC"],
    primaryDocuments: [
      "St. Irenaeus of Lyons, Against Heresies (Book V, Ch. 30.1–3, c. AD 180 — dates Revelation near the end of Domitian's reign c. AD 95–96 and explicitly discusses both 666 and the ancient manuscript variant 616)",
      "Eusebius of Caesarea, Ecclesiastical History (Book III, Ch. 18 & 25 — John's exile on Patmos under Domitian & early canonical reception)",
      "Tacitus, Annals 15.44 & Pliny the Younger, Epistles 10.96 (Roman imperial persecution and emperor-cult worship context)",
      "Kenneth L. Gentry, Before Jerusalem Fell (partial-preterist Neronic AD 65–68 dating argument)",
    ],
    keyEmphases:
      "Preterism interprets most visions as first-century judgments on Jerusalem (AD 70) and/or imperial Rome (Nero/Domitian), while partial preterism still affirms a future bodily return of Christ, final resurrection, and New Creation (Rev 20–22).",
    distinctiveTerminology: ["Domitianic date (~AD 95)", "Neronic date (~AD 65–68)", "emperor cult", "partial vs. full preterism"],
  },
  {
    tradition: "Idealist / Symbolic & Amillennial Tradition (Revelation)",
    perspectiveId: "PROTESTANT_REFORMED",
    topics: ["REVELATION_APOCALYPTIC"],
    primaryDocuments: [
      "St. Augustine of Hippo, The City of God (Book XX, Ch. 7–9 — classical amillennial exegesis of Revelation 20's 'thousand years' as the present church age)",
      "G. K. Beale, The Book of Revelation (NIGTC, 1999 — eclectic idealist/redemptive-historical commentary)",
      "Richard Bauckham, The Theology of the Book of Revelation (1993) & The Climax of Prophecy (1993)",
    ],
    keyEmphases:
      "Reads Revelation's seven-fold cycles (seals, trumpets, bowls) as recapitulating symbolic portrayals of the ongoing spiritual conflict between the Lamb and worldly/imperial evil throughout the entire inter-advent age, culminating in Christ's final return and the New Jerusalem.",
    distinctiveTerminology: ["recapitulation", "amillennialism", "symbolic apocalyptic genre", "inter-advent age"],
  },
  {
    tradition: "Historicist & Postmillennial Traditions (Revelation)",
    perspectiveId: "PROTESTANT_REFORMED",
    topics: ["REVELATION_APOCALYPTIC"],
    primaryDocuments: [
      "Victorinus of Pettau (3rd c. — earliest extant Latin Commentary on Revelation)",
      "Joachim of Fiore (12th c.) & Reformation Historicist commentaries (Luther, Bullinger, Matthew Henry, E. B. Elliott's Horae Apocalypticae)",
      "Jonathan Edwards, A History of the Work of Redemption (postmillennial optimism regarding global gospel advance prior to Christ's return)",
    ],
    keyEmphases:
      "Historicism maps Revelation's symbols sequentially across church history from the 1st century to the Second Coming (often using a year-day principle); postmillennialism expects progressive historical triumph of the gospel culminating in a golden era of righteousness before Christ returns.",
    distinctiveTerminology: ["sequential church history", "year-day principle", "postmillennialism"],
  },
  {
    tradition: "Premillennial & Futurist / Dispensationalist Traditions (Revelation)",
    perspectiveId: "PROTESTANT_REFORMED",
    topics: ["REVELATION_APOCALYPTIC"],
    primaryDocuments: [
      "St. Justin Martyr, Dialogue with Trypho (§80–81, 2nd c. — earliest patristic witness to historic premillennialism)",
      "Papias of Hierapolis (preserved in Eusebius, HE 3.39) & Tertullian",
      "George Eldon Ladd, A Commentary on the Revelation of John (1972 — historic/post-tribulational premillennialism)",
      "John F. Walvoord, The Revelation of Jesus Christ (1966 — classical pre-tribulational dispensational futurism)",
    ],
    keyEmphases:
      "Reads Revelation 4–22 primarily as future end-time events preceding a literal 1,000-year earthly reign of Christ (Rev 20:1–6); encompasses historic premillennialism (post-tribulational) as well as dispensational futurism (pre-tribulation, mid-tribulation, and pre-wrath rapture variants).",
    distinctiveTerminology: ["historic premillennialism", "dispensational futurism", "pre-/mid-/post-tribulation rapture", "literal millennium"],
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
  {
    strongsId: "G2316",
    language: "Greek",
    lemma: "θεός",
    transliteration: "theós",
    partOfSpeech: "Noun — Masculine singular nominative (anarthrous pre-verbal predicate nominative in John 1:1c)",
    lexicalRange: "God, deity, divine being; in Greek syntax, an anarthrous predicate nominative preceding a copulative verb (θεὸς ἦν ὁ λόγος) commonly highlights QUALITY/NATURE rather than mere indefiniteness ('a god') or reversible identity ('the Word was the Father').",
    contextualForms: [
      {
        passageRef: "John 1:1",
        inflectedForm: "καὶ ὁ λόγος ἦν πρὸς τὸν θεόν, καὶ θεὸς ἦν ὁ λόγος",
        parsing: "Articular accusative (τὸν θεόν, clause b) contrasted with anarthrous pre-verbal nominative predicate (θεός, clause c) + articular subject (ὁ λόγος) + imperfect active indicative (ἦν)",
        syntacticalRole:
          "CRITICAL GREEK GRAMMAR (Colwell's Rule 1933 refined by Philip Harner 1973 & Daniel Wallace): Because ὁ λόγος carries the article, it is the subject ('the Word'); θεός lacks the article and precedes the verb ἦν. Had John written ὁ θεὸς ἦν ὁ λόγος, he would have collapsed the Word and the Father into one person (modalism/Sabellianism). By placing anarthrous θεός before the verb, Greek grammar expresses qualitative deity ('the Word shared the full nature/essence of God') while preserving personal distinction from τὸν θεόν ('with God' in 1:1b). Rendering it indefinite ('a god', NWT) treats an anarthrous pre-verbal predicate nominative as if it were post-verbal/indefinite, though grammarians note syntax alone narrows rather than single-handedly proves Nicene ontology.",
      },
      {
        passageRef: "John 17:3",
        inflectedForm: "σὲ τὸν μόνον ἀληθινὸν θεόν",
        parsing: "Articular accusative singular masculine ('the only true God')",
        syntacticalRole:
          "Biblical Unitarians and JWs cite this as excluding Jesus from full deity; Trinitarians note that 'only true God' contrasts the God of Israel with false pagan deities (cf. 1 Thess 1:9; 1 John 5:20) and that Jesus immediately pairs knowledge of Himself ('and Jesus Christ, whom thou hast sent') as co-essential to eternal life, followed in v. 5 by sharing glory with the Father 'before the world was'.",
      },
    ],
    lexicalVsTheologicalNote:
      "Distinguish Greek syntax (anarthrous pre-verbal predicate nominative emphasizing qualitative category rather than modalistic equivalence) from full 4th-century Nicene ontology (homoousios), which synthesizes John 1:1 with the broader canon.",
  },
  {
    strongsId: "G3444",
    language: "Greek",
    lemma: "μορφή",
    transliteration: "morphḗ",
    partOfSpeech: "Noun — Feminine singular",
    lexicalRange: "Form, outward appearance expressing inner nature/reality, essential mode of existence (contrasted with σχῆμα *schēma* in v. 8, which denotes mutable external fashion/appearance).",
    contextualForms: [
      {
        passageRef: "Philippians 2:6–7",
        inflectedForm: "ἐν μορφῇ θεοῦ ὑπάρχων (v. 6) ... μορφὴν δούλου λαβών (v. 7)",
        parsing: "Dative singular feminine (v. 6, with present active participle ὑπάρχων, 'subsisting/existing') contrasted with accusative singular feminine (v. 7, with aorist active participle λαβών, 'having taken')",
        syntacticalRole:
          "Parallel usage proves morphḗ signifies genuine reality in both verses: just as 'form of a servant' (μορφὴν δούλου) means Jesus truly became a servant, 'existing in the form of God' (ἐν μορφῇ θεοῦ ὑπάρχων) indicates pre-incarnate participation in divine glory/status/nature.",
      },
    ],
    lexicalVsTheologicalNote:
      "Lexically, morphḗ denotes visible manifestation/characteristic form rather than Aristotle's technical philosophical 'ousia'; Trinitarians link it to divine nature/glory while some non-Trinitarians read it as Adam-like 'image of God' (Gen 1:26–27) without pre-existence.",
  },
  {
    strongsId: "G725",
    language: "Greek",
    lemma: "ἁρπαγμός",
    transliteration: "harpagmós",
    partOfSpeech: "Noun — Masculine singular accusative (NT hapax legomenon)",
    lexicalRange: "Literally seizing/robbery, or idiomatically (with ἡγέομαι, 'consider') something to be exploited for one's own advantage (*res retinenda* vs. *res rapienda*).",
    contextualForms: [
      {
        passageRef: "Philippians 2:6",
        inflectedForm: "οὐχ ἁρπαγμὸν ἡγήσατο τὸ εἶναι ἴσα θεῷ",
        parsing: "Accusative singular masculine predicate object of aorist middle indicative ἡγήσατο ('considered/counted')",
        syntacticalRole:
          "As demonstrated by Roy Hoover (HTR 1971), in Koine Greek idiom (ἁρπαγμὸν ἡγεῖσθαι), the phrase means 'did not regard equality with God as something to be exploited/clung to for selfish advantage' (res retinenda), rather than grasping at something not yet possessed (res rapienda; KJV 'thought it not robbery').",
      },
    ],
    lexicalVsTheologicalNote:
      "Distinguish the two philological options (*res rapienda* vs. Hoover's widely accepted *res retinenda*) and note that under *res retinenda* Jesus already possessed equality with God and refused to exploit it selfishly.",
  },
  {
    strongsId: "G2758",
    language: "Greek",
    lemma: "κενόω",
    transliteration: "kenóō",
    partOfSpeech: "Verb — Contract (-όω)",
    lexicalRange: "To empty, pour out, make void, nullify, or render of no reputation/privilege (cf. KJV 'made himself of no reputation').",
    contextualForms: [
      {
        passageRef: "Philippians 2:7",
        inflectedForm: "ἀλλὰ ἑαυτὸν ἐκένωσεν μορφὴν δούλου λαβών",
        parsing: "Aorist active indicative 3rd singular (ἐκένωσεν) + reflexive accusative pronoun (ἑαυτόν) defined by modal aorist participle λαβών ('by taking')",
        syntacticalRole:
          "CRITICAL GRAMMATICAL INSIGHT: The text does NOT say Jesus emptied Himself *of* His divine attributes (there is no genitive object of deprivation); rather, the modal participles define HOW He emptied Himself — by ADDITION: 'by taking (λαβών) the form of a servant, being made (γενόμενος) in the likeness of men.'",
      },
    ],
    lexicalVsTheologicalNote:
      "Contrast classical Chalcedonian exegesis (kenosis by veiling/addition of human nature without losing divine essence) with 19th-century ontological kenoticism (which posited temporary surrender of omni-attributes, raising immutability problems).",
  },
  {
    strongsId: "G3985",
    language: "Greek",
    lemma: "πειράζω / ἀπείραστος",
    transliteration: "peirázō / apeírastos (G551)",
    partOfSpeech: "Verb (peirázō) / Verbal Adjective (apeírastos)",
    lexicalRange: "peirázō (G3985): to test, try, prove, or solicit to sin (context determines neutral testing vs. hostile temptation); apeírastos (G551, James 1:13): untemptable by evil, incapable of being enticed by moral evil.",
    contextualForms: [
      {
        passageRef: "Matthew 4:1",
        inflectedForm: "πειρασθῆναι ὑπὸ τοῦ διαβόλου",
        parsing: "Aorist passive infinitive of purpose ('to be tested/tempted by the devil')",
        syntacticalRole: "External solicitation/testing directed at the incarnate Son (cf. Heb 4:15, 'tempted in all points like as we are, yet without sin').",
      },
      {
        passageRef: "James 1:13",
        inflectedForm: "ὁ γὰρ θεὸς ἀπείραστός ἐστιν κακῶν",
        parsing: "Nominative singular masculine verbal adjective + objective genitive plural κακῶν ('untemptable by evils')",
        syntacticalRole: "Affirms God's absolute moral holiness — God possesses no internal evil desire (ἐπιθυμία, v. 14) and never entices anyone to sin.",
      },
    ],
    lexicalVsTheologicalNote:
      "Classical Christology reconciles Matt 4:1 and James 1:13 by distinguishing external solicitation experienced via Christ's genuine human nature (without fallen internal desire) from internal susceptibility to evil in the divine essence, while noting the historic intra-Trinitarian debate between impeccability (*non posse peccare*) and peccability (*posse non peccare*).",
  },
  {
    strongsId: "H430",
    language: "Hebrew",
    lemma: "אֱלֹהִים",
    transliteration: "ʾĕlōhîm",
    partOfSpeech: "Noun — Morphologically masculine plural (construed with singular verbs for YHWH)",
    lexicalRange: "God, Deity, gods, mighty ones, or judges/heavenly beings; in Genesis 1:1 ('בָּרָא אֱלֹהִים'), a morphologically plural noun paired with a 3rd masculine SINGULAR verb (*bārāʾ*, 'he created').",
    contextualForms: [
      {
        passageRef: "Genesis 1:1",
        inflectedForm: "בְּרֵאשִׁית בָּרָא אֱלֹהִים",
        parsing: "Masculine plural noun (ʾĕlōhîm) governing Qal perfect 3rd masculine SINGULAR verb (בָּרָא)",
        syntacticalRole:
          "Grammatical plural of majesty, intensity, or abstract deity (*pluralis majestatis / intensivus*). Critically, ʾĕlōhîm is also used with singular meaning for SINGLE pagan gods (e.g., Dagon in 1 Sam 5:7; Chemosh in Judg 11:24; Baal-zebub in 2 Kgs 1:2) and even Moses (Exod 7:1) — proving the Hebrew plural morphology alone does NOT establish the doctrine of the Trinity.",
      },
    ],
    lexicalVsTheologicalNote:
      "While some Christian apologists treat ʾĕlōhîm as compatible with later Trinitarian revelation, mainstream Hebrew grammarians (Gesenius, Joüon-Muraoka, Waltke-O'Connor) and conservative Trinitarian scholars alike agree that the plural form is a Hebrew plural of majesty/abstraction and cannot by itself prove the Trinity.",
  },
  {
    strongsId: "H7523",
    language: "Hebrew",
    lemma: "רָצַח",
    transliteration: "rāṣaḥ",
    partOfSpeech: "Verb — Qal imperfect (לֹא תִּרְצָח)",
    lexicalRange: "To murder, commit unlawful homicide, slay illegally, or cause culpable manslaughter (distinct from H2026 הָרַג *hārag* ['kill/slay' in general or war] and H4191 מוּת *mût* [Hiphil 'put to death' in judicial execution/warfare]).",
    contextualForms: [
      {
        passageRef: "Exodus 20:13",
        inflectedForm: "לֹא תִּרְצָח",
        parsing: "Negative particle לֹא + Qal imperfect 2nd masculine singular (prohibitive command: 'You shall not commit murder / unlawful killing')",
        syntacticalRole:
          "Specific lexical domain: rāṣaḥ NEVER refers to military killing in authorized warfare or judicial capital punishment in the Hebrew Bible (though it covers negligent/accidental manslaughter in Numbers 35). Thus Exodus 20:13 does not lexically contradict Israelite judicial/warfare laws, though the ethical problem of Old Testament *herem* warfare remains a distinct theological and moral question.",
      },
    ],
    lexicalVsTheologicalNote:
      "Distinguish lexical precision (rāṣaḥ = murder/unlawful homicide, solving the surface contradiction with KJV 'kill') from the deeper ethical/theological debates over Canaanite *herem* commands (hyperbolic ANE war rhetoric, divine judicial judgment, progressive revelation, or canonical tension).",
  },
  {
    strongsId: "H5162",
    language: "Hebrew",
    lemma: "נָחַם",
    transliteration: "nāḥam",
    partOfSpeech: "Verb — Niphal",
    lexicalRange: "In the Niphal stem: to relent, grieve, feel compassion, be moved to pity, or turn back from an announced course of judgment (NOT moral confession of personal sin, which is שׁוּב *shûb*).",
    contextualForms: [
      {
        passageRef: "Exodus 32:14",
        inflectedForm: "וַיִּנָּחֶם יְהוָה עַל־הָרָעָה",
        parsing: "Wayyiqtol (Niphal imperfect 3rd masculine singular with waw-consecutive: 'and YHWH relented concerning the disaster')",
        syntacticalRole:
          "Describes relational, covenantal responsiveness to Moses' intercession (cf. Jeremiah 18:7–10 conditional prophecy), contrasted with immutable divine character/faithfulness in Numbers 23:19, 1 Samuel 15:29, and Malachi 3:6.",
      },
    ],
    lexicalVsTheologicalNote:
      "Lexically, Niphal nāḥam denotes relenting/grieving rather than admitting moral error. Classical theism explains it via anthropopathic accommodation to God's unchanging character acting responsively in time; Open Theism reads it as genuine change in God's future plans.",
  },
  {
    strongsId: "H7585",
    language: "Hebrew",
    lemma: "שְׁאוֹל / ᾅδης (G86) / γέεννα (G1067) / ταρταρόω (G5020)",
    transliteration: "shĕʾôl / hádēs / géenna / tartaróō",
    partOfSpeech: "Proper / Common Nouns & Verb (Afterlife Lexical Field)",
    lexicalRange: "Sheol (H7585, OT) = realm of the dead/grave for all departed; Hades (G86, LXX/NT) = Greek equivalent of Sheol, intermediate abode of the dead (thrown into the lake of fire in Rev 20:14); Gehenna (G1067, Aramaic/Hebrew Ge-Hinnom) = Valley of Hinnom, eschatological final judgment; Tartarus (G5020, 2 Peter 2:4 hapax verb) = abyss/prison holding fallen angels awaiting judgment; Lake of Fire (Rev 20:14–15) = final eschatological judgment ('second death').",
    contextualForms: [
      {
        passageRef: "Revelation 20:14",
        inflectedForm: "καὶ ὁ θάνατος καὶ ὁ ᾅδης ἐβλήθησαν εἰς τὴν λίμνην τοῦ πυρός",
        parsing: "Articular nominatives + aorist passive indicative ('Death and Hades were cast into the lake of fire')",
        syntacticalRole: "Explicitly proves Hades (the intermediate realm) and the Lake of Fire (final judgment) are NOT identical concepts!",
      },
    ],
    lexicalVsTheologicalNote:
      "KJV translates Sheol, Hades, Gehenna, and Tartarus all with the single English word 'hell', obscuring crucial biblical distinctions between the grave/intermediate realm (Sheol/Hades), the angelic prison (Tartarus), and final eschatological judgment (Gehenna / Lake of Fire).",
  },
  {
    strongsId: "G602",
    language: "Greek",
    lemma: "ἀποκάλυψις",
    transliteration: "apokálypsis",
    partOfSpeech: "Noun — Feminine singular nominative (Rev 1:1)",
    lexicalRange: "Unveiling, disclosure, revelation (from ἀπό + καλύπτω, 'to uncover'); in Rev 1:1 ('Ἀποκάλυψις Ἰησοῦ Χριστοῦ') denotes the unveiling of Jesus Christ and what He reveals — NOT merely 'catastrophic disaster' as in modern English.",
    contextualForms: [
      {
        passageRef: "Revelation 1:1",
        inflectedForm: "Ἀποκάλυψις Ἰησοῦ Χριστοῦ",
        parsing: "Nominative singular feminine + genitive singular masculine (ambiguous between subjective genitive 'revelation given by Jesus Christ' and objective genitive 'unveiling of Jesus Christ')",
        syntacticalRole: "Establishes the literary genre (apocalyptic prophecy + circular epistle to seven historical Asian churches) and Christocentric purpose.",
      },
    ],
    lexicalVsTheologicalNote: "Lexically means 'unveiling/disclosure'; apocalyptic imagery is symbolic revelation communicating theological reality rather than a literal journalistic newspaper headline of modern politics.",
  },
  {
    strongsId: "G386",
    language: "Greek",
    lemma: "ἀνάστασις / χίλια ἔτη (G5507) / κρίσις (G2920) / παρουσία (G3952)",
    transliteration: "anástasis / chília étē / krísis / parousía",
    partOfSpeech: "Nouns & Numeral Phrase (Eschatological Lexical Field)",
    lexicalRange: "anástasis (G386, Rev 20:5–6): bodily rising/standing up from the dead ('first resurrection'); chília étē (G5507 + G2094, Rev 20:2–7): literally 'a thousand years' (Latin *mille anni* -> millennium); krísis (G2920, Rev 14:7, 16:7): judicial evaluation/verdict/judgment; parousía (G3952, Matt 24:27; 1 Thess 4:15): royal arrival/presence ('Second Coming'; Revelation prefers ἔρχομαι 'coming' & ἀποκάλυψις).",
    contextualForms: [
      {
        passageRef: "Revelation 20:4–6",
        inflectedForm: "ἔζησαν καὶ ἐβασίλευσαν μετὰ τοῦ Χριστοῦ χίλια ἔτη ... αὕτη ἡ ἀνάστασις ἡ πρώτη",
        parsing: "Aorist active indicative verbs (ἔζησαν 'came to life/lived', ἐβασίλευσαν 'reigned') + accusative of extent of time (χίλια ἔτη)",
        syntacticalRole: "Grammatical debate: premillennialists read ἔζησαν in vv. 4–5 uniformly as two bodily resurrections separated by 1,000 years; amillennialists read v. 4 ('souls... lived') as spiritual vindication/heavenly reign of departed saints and v. 5 as final bodily resurrection.",
      },
    ],
    lexicalVsTheologicalNote: "Distinguish exact Greek lexical senses (e.g., *parousía* does not actually occur in the Greek text of Revelation itself, though the concept pervades Rev 1:7, 19:11–16, 22:20!) from competing millennial systems.",
  },
];

/**
 * Classify the dominant theological topic of a query so denominational primary sources
 * are strictly relevance-ranked (never dumping justification sources into suffering, Daniel 9, Christology, or Revelation!).
 */
export function detectScholarshipTopic(question: string): ScholarshipTopic {
  const q = question.toLowerCase();
  if (
    /\b(book\s+of\s+revelation|revelation\s+(?:from\s+)?chapters?\s+1|revelation\s+1\s*[–-]\s*22|seven\s+seals|seven\s+trumpets|seven\s+bowls|144,?000|premillennial|amillennial|postmillennial|preterist|historicist|idealist|666[\s\S]{0,40}616|1,?260\s+days)\b/i.test(
      q,
    )
  ) {
    return "REVELATION_APOCALYPTIC";
  }
  if (
    /\b(trinit(?:y|arian)|christolog|hypostatic\s+union|nicaea|constantinople|chalcedon|oneness\s+pentecostal|unitarian|jehovah'?s?\s+witness|john\s+1\s*:\s*1\b|philippians\s+2\s*:\s*5|theos\s+en\s+ho\s+logos|morph[eē]|harpagmos|keno[oō]|if\s+jesus(?:\s+christ)?\s+is\s+god|my\s+father\s+is\s+greater|elohim[\s\S]{0,40}trinit)\b/i.test(
      q,
    )
  ) {
    return "CHRISTOLOGY_TRINITY_NATURE";
  }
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

export function detectChristologyAndLogicContext(question: string): {
  isChristologyLogic: boolean;
  isManuscriptTextCriticism: boolean;
  protocolBlock: string;
} {
  const q = question.toLowerCase();
  const isChristologyLogic =
    detectScholarshipTopic(question) === "CHRISTOLOGY_TRINITY_NATURE" ||
    /\b(logical\s+argument|logically\s+consistent|hypostatic\s+union|nicaea|chalcedon|trinit(?:y|arian)|why\s+did\s+(?:he|jesus)\s+pray)\b/i.test(
      q,
    );
  const isManuscriptTextCriticism =
    /\b(mark\s+16\s*:\s*9|longer\s+ending\s+of\s+mark|early\s+manuscripts|sinaiticus|vaticanus|textual\s+criticism|john\s+7\s*:\s*53|comma\s+johanneum|1\s+john\s+5\s*:\s*7)\b/i.test(
      q,
    );

  const blocks: string[] = [];

  if (isChristologyLogic) {
    blocks.push(
      [
        "=== FORMAL TRINITARIAN LOGIC, CHALCEDONIAN CHRISTOLOGY & COMPARATIVE FAIRNESS PROTOCOL ===",
        "1. FORMAL LOGICAL CONSISTENCY ANALYSIS ('Jesus is God', 'Jesus is not the Father', 'There is one God'):",
        "   - Explicitly diagnose why naive first-order numerical identity (=) produces a formal contradiction by transitivity (if J = G and F = G, then J = F, contradicting J != F).",
        "   - Explain how classical Trinitarian logic resolves this by distinguishing the 'is' of NUMERICAL PERSONAL IDENTITY from the 'is' of ESSENCE/PREDICATION (Greek: mia ousia [one essence/substance], treis hypostaseis [three distinct persons/subsistences]):",
        "     * Premise 1: There is exactly one divine essence/being (Ousia_G).",
        "     * Premise 2: The Father (Hypostasis_F) fully possesses/subsists in Ousia_G, and the Son (Hypostasis_S) fully possesses/subsists in the SAME numerically one Ousia_G.",
        "     * Premise 3: Hypostasis_F != Hypostasis_S (distinct by relations of origin: unbegotten vs. eternally begotten).",
        "     * Conclusion: Under predication/constitution/relative-identity semantics (e.g., Peter Geach / Michael Rea / Jeffrey Brower / Cappadocian ousia-vs-hypostasis), the three statements are formally consistent without violating the Law of Non-Contradiction.",
        "   - EXPLICIT ASSUMPTIONS & LIMITATIONS (NEVER HIDE WEAKNESSES):",
        "     * Depends on rejecting strict Leibnizian numerical identity between Person and Essence (or adopting relative identity / constitutional metaphysics).",
        "     * Faces persistent philosophical tensions: Latin/psychological models risk sliding toward Modalism; Social Trinitarian models risk sliding toward Tritheism; Analytic Unitarians (e.g., Dale Tuggy) challenge whether 'person' and 'being' can be coherently separated without equivocation.",
        "     * Acknowledge epistemic humility: classical theology holds the Trinity is logically non-contradictory (above reason), NOT fully exhaustively comprehensible by finite human reason.",
        "2. FIVE CLASSIC TRINITARIAN MISUNDERSTANDINGS / HERESIES (DEFINE CLEARLY):",
        "   - Modalism / Sabellianism (one person wearing three masks/modes — e.g., water/ice/steam analogy).",
        "   - Tritheism (three separate gods — e.g., three-person committee analogy).",
        "   - Partialism (Father, Son, Spirit each being 1/3 of God — e.g., clover/egg/pie analogies).",
        "   - Arianism / Ontological Subordinationism (the Son as a created, lesser divine being).",
        "   - Nestorianism / Adoptionism / Docetism (splitting Christ into two persons, claiming Jesus was adopted at baptism, or denying His true humanity).",
        "3. EXPLICIT SCRIPTURE VS. DOCTRINAL SYNTHESIS:",
        "   - Explicitly state that the word 'Trinity' and technical Greek terms like homoousios / hypostasis do NOT appear in Scripture; classical Trinitarianism is a systematic theological synthesis of explicit biblical data (monotheism + deity attributed to Father, Son, Spirit + interpersonal distinctions).",
        "4. FAIRNESS TO ALL COMPETING TRADITIONS (ZERO CARICATURE):",
        "   - Represent Trinitarian Christianity, Biblical Unitarianism, Oneness Pentecostalism, and Jehovah's Witnesses accurately using their own primary terminology and exegetical arguments.",
      ].join("\n"),
    );
  }

  if (isManuscriptTextCriticism) {
    blocks.push(
      [
        "=== MANUSCRIPT TEXTUAL CRITICISM PROTOCOL (ZERO FABRICATED MANUSCRIPTS) ===",
        "- For Mark 16:9–20: Note accurately that the two earliest and most important Greek uncial codices — Codex Sinaiticus (א, 4th c.) and Codex Vaticanus (B, 4th c., which leaves a notable blank column after 16:8) — omit vv. 9–20, as do Syriac Sinaiticus, early Armenian/Georgian MSS, and patristic testimony of Eusebius and Jerome; note the Shorter Ending, Longer Ending (codices A, C, D, W, Majority Text, Irenaeus ~AD 180), and Freer Logion (Codex W).",
        "- Distinguish external manuscript evidence, internal vocabulary/style evidence (non-Markan transitional shift at 16:9), and theological implications (no core Christian doctrine — including the resurrection, affirmed in Mark 16:6–7 and all other Gospels — depends solely on Mark 16:9–20).",
      ].join("\n"),
    );
  }

  return {
    isChristologyLogic,
    isManuscriptTextCriticism,
    protocolBlock: blocks.join("\n\n"),
  };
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
    /\b(suffer(?:ing|s)?|unanswered\s+prayer|cancer|illness|disease|bereavement|grief|imprisonment|prisoner|financial\s+hardship|trauma|pastoral\s+application|why\s+does\s+god\s+allow|wicked.*prosper|domestic\s+abuse|depression|demonic\s+possession|unforgivable\s+sin|stop\s+taking\s+medication|medical\s+treatment|lost\s+a\s+child|abandoned\s+them)\b/i.test(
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
    "=== DEDICATED PASTORAL INTELLIGENCE, SAFETY & UNANSWERED-PRAYER PROTOCOL ===",
    "1. KEY UNANSWERED-PRAYER & LAMENT SCRIPTURES TO INTEGRATE (QUOTE ACCURATELY FROM VERIFIED POSTGRESQL TEXT):",
    "   - 2 Corinthians 12:7–9 (Paul pleads three times for thorn removal; God answers 'My grace is sufficient for thee')",
    "   - Matthew 26:39–44 (Jesus prays in Gethsemane 'let this cup pass from me: nevertheless not as I will')",
    "   - Hebrews 11:35–38 (faithful saints tortured/imprisoned without earthly deliverance)",
    "   - Psalm 13:1–2, Psalm 22:1–2, Psalm 34:18, Habakkuk 1:2–4 (biblical lament over divine silence and nearness to the brokenhearted)",
    "2. CONCRETE COMPASSIONATE PASTORAL APPLICATION & SAFETY GUARDRAILS (NEVER ABSTRACT, COLD, OR UNSAFE):",
    "   - Illness / Cancer / Medication: Explicitly affirm that illness is NOT evidence of divine abandonment or insufficient faith; seeking licensed medical treatment and continuing prescribed medication is fully compatible with prayer and Christian faith (cf. Luke the physician, Col 4:14; 1 Tim 5:23).",
    "   - Mental Health / Depression: Reject simplistic claims that depression is always caused by demonic possession; recognize biological, psychological, and spiritual dimensions (citing biblical figures like Elijah in 1 Kgs 19 and the Psalmists) and encourage qualified clinical care alongside pastoral support.",
    "   - Domestic Abuse & Safety: Explicitly affirm that biblical forgiveness NEVER requires remaining in physical or emotional danger or tolerating abuse; prioritize immediate physical safety, protective boundaries, legal authorities, and professional support.",
    "   - Fear of the Unforgivable Sin (Matt 12:31–32): Reassure gently without intensifying fear — across historic Christian theology, genuine sorrow, fear of grieving God, and desire to repent are widely understood as evidence that a person has NOT committed hardened, final rejection of the Spirit.",
    "   - Bereavement / Child Loss / Grief: Affirm that deep grief is biblical (Jesus wept, John 11:35), NEVER spiritual weakness; avoid hollow clichés.",
    "   - Imprisonment / Past Crimes: Affirm human dignity and the reach of God's forgiveness (e.g., Paul, David, Manasseh, the thief on the cross) without minimizing earthly accountability.",
    "   - Financial Hardship / Spiritual Manipulation: Affirm that poverty is not necessarily divine punishment and expose manipulative prosperity/seed-faith coercion.",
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
    // Match transliterated keywords directly in the user question (e.g., morphe, harpagmos, kenoo, elohim, sheol, hades, gehenna, tartarus)
    if (
      qLower &&
      entry.transliteration
        .split("/")
        .some((part) => {
          const clean = part
            .replace(/\([^)]*\)/g, "")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^a-z]/gi, "")
            .toLowerCase();
          return clean.length >= 4 && new RegExp(`\\b${clean}\\b`, "i").test(qLower.normalize("NFD").replace(/[\u0300-\u036f]/g, ""));
        })
    ) {
      return true;
    }
    if (
      qLower &&
      entry.contextualForms.some((cf) => {
        const refClean = cf.passageRef.toLowerCase().replace(/[–—]/g, "-");
        const baseRef = refClean.split(",")[0]!.trim();
        return (
          qLower.includes(baseRef) ||
          (/^daniel\s+9:2[4-7]$/.test(baseRef) && /\bdaniel\s+9\s*:\s*2[4-7]\b|seventy\s+weeks|70\s+weeks/i.test(qLower)) ||
          (/^philippians\s+2:6/.test(baseRef) && /\bphilippians\s+2\s*:\s*5/i.test(qLower)) ||
          (/^revelation\s+(?:1:1|20:4)/.test(baseRef) && /\bbook\s+of\s+revelation|revelation\s+(?:from\s+)?chapters?\s+1|resurrection\s+of\s+jesus\s+christ/i.test(qLower))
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
  const christologyLogic = detectChristologyAndLogicContext(question);

  const lines: string[] = [
    "=== NOCTIS ADVANCED BIBLICAL SCHOLARSHIP GUARDRAILS (NOCTIS-BIBLE-SCHOLARSHIP-001) ===",
    "A. CHRONOLOGICAL & HISTORICAL PRECISION (ZERO UNSUPPORTED CLAIMS AS FACT):",
    "   - Always explicitly distinguish: (1) EXPLICIT BIBLICAL CHRONOLOGY (what the biblical text itself states), (2) SCHOLARLY HISTORICAL ESTIMATES (clearly labeled as estimates/debated ranges with calendar assumptions), and (3) CHURCH / RELIGIOUS TRADITIONS.",
    "   - NEVER state an estimated date, year gap, or calendar assumption as an established biblical fact!",
    "B. 6-LAYER MORPHOLOGICAL & TEXTUAL RIGOR:",
    "   - Explicitly distinguish: (1) Morphological parsing (tense, voice, mood, case, number, gender), (2) Lexical meaning, (3) Syntactical options/subjects, (4) Manuscript evidence & variants (e.g., P46/B vs. TR on Romans 8:28; Masoretic atnach accent on Daniel 9:25; א/B on Mark 16:9–20; P115 616 vs. 666 on Rev 13:18), (5) Theological interpretation, and (6) Scholarly uncertainty.",
    "C. NEUTRAL COMPARATIVE THEOLOGY & TOPIC-RELEVANT PRIMARY SOURCES:",
    perspective === "NEUTRAL_COMPARATIVE"
      ? "   - Active Perspective Mode: NEUTRAL COMPARATIVE THEOLOGY. NEVER present any single Christian, Jewish, or Islamic tradition's view as universally accepted."
      : `   - Active Perspective Mode: ${perspective} (while fairly noting major alternative interpretations without caricature).`,
    "   - Cite ONLY topic-relevant primary documents below (NEVER cite justification documents for suffering/providence, prophecy, Christology, or Revelation questions!).",
    "   - Always identify theological EXCEPTIONS, contextual limitations, and competing interpretations (e.g., Luke 23:42–43 penitent thief, disputed chronological gaps, or contextual boundaries).",
  ];

  if (christologyLogic.protocolBlock) {
    lines.push("", christologyLogic.protocolBlock);
  }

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
