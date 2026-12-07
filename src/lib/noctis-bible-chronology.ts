/**
 * Noctis Deterministic Biblical Chronology & Calendar Arithmetic Engine
 * Component ID: NOCTIS-BIBLE-CHRONOLOGY-001
 * Operation ID: CHRONOLOGICAL_MATHEMATICS
 *
 * Performs exact, zero-year-zero-bug chronological calculations across BC/AD eras,
 * distinguishing:
 *   - Historical Tropical / Julian-Gregorian Solar Years (~365.2422 days/yr)
 *   - Historical Jewish Lunisolar Calendar (12-month 354-day + 7/19 leap-month Adar II intercalation -> aligns to solar year)
 *   - 360-Day "Prophetic Year" Hermeneutical Model (explicitly labeled as theological assumption, NOT Jewish calendar!)
 *   - Traditional Jewish Rabbinic Seder Olam Chronology vs. Modern Secular Babylonian/Persian Chronology
 */

export interface ChronologicalCalculationModel {
  modelId: string;
  traditionLabel: string;
  startingEvent: string;
  startYearBc: number;
  calendarAssumption: string;
  conversionFormula: string;
  weeks69Years: number;
  weeks69TargetYearLabel: string;
  weeks70TargetYearLabel: string;
  exactDaysIf360?: number;
  historicalUncertainties: string;
}

/**
 * Exact BC/AD year addition with ZERO year-zero bug.
 * Example: 457 BC + 483 years = 483 - 457 + 1 = AD 27 (because 1 BC is followed directly by AD 1).
 */
export function addYearsFromBc(startYearBc: number, deltaYears: number): {
  year: number;
  era: "BC" | "AD";
  label: string;
} {
  if (deltaYears < startYearBc) {
    const bc = startYearBc - deltaYears;
    return { year: bc, era: "BC", label: `${bc} BC` };
  }
  // Crossing from BC to AD: add +1 to account for absence of Year 0
  const ad = deltaYears - startYearBc + 1;
  return { year: ad, era: "AD", label: `AD ${ad}` };
}

/**
 * Compute exact tropical solar years equivalent to N 360-day "prophetic years".
 */
export function convert360DayYearsToSolar(propheticYears: number): {
  totalDays: number;
  tropicalSolarYears: number;
  wholeYears: number;
  remainingDays: number;
} {
  const TROPICAL_YEAR_DAYS = 365.2422;
  const totalDays = propheticYears * 360;
  const tropicalSolarYears = totalDays / TROPICAL_YEAR_DAYS;
  const wholeYears = Math.floor(tropicalSolarYears);
  const remainingDays = Number(((tropicalSolarYears - wholeYears) * TROPICAL_YEAR_DAYS).toFixed(1));
  return {
    totalDays,
    tropicalSolarYears: Number(tropicalSolarYears.toFixed(4)),
    wholeYears,
    remainingDays,
  };
}

/**
 * Compute all major verifiable chronological calculations for Daniel 9:24-27 (70 weeks = 490 year-units)
 * using deterministic TypeScript arithmetic (ZERO LLM math errors!).
 */
export function computeDaniel70WeeksCalculations(): ChronologicalCalculationModel[] {
  const SOLAR_69_WEEKS = 69 * 7; // 483
  const SOLAR_70_WEEKS = 70 * 7; // 490
  const prop69 = convert360DayYearsToSolar(SOLAR_69_WEEKS); // 173,880 days = 476.0677 solar years
  const prop70 = convert360DayYearsToSolar(SOLAR_70_WEEKS); // 176,400 days = 482.9672 solar years

  const art457_69 = addYearsFromBc(457, SOLAR_69_WEEKS); // AD 27
  const art457_70 = addYearsFromBc(457, SOLAR_70_WEEKS); // AD 34

  const art445_solar69 = addYearsFromBc(445, SOLAR_69_WEEKS); // AD 39
  const art445_solar70 = addYearsFromBc(445, SOLAR_70_WEEKS); // AD 46
  const art445_prop69 = addYearsFromBc(445, prop69.wholeYears); // AD 32
  const art445_prop70 = addYearsFromBc(445, prop70.wholeYears); // AD 39

  const art444_prop69 = addYearsFromBc(444, prop69.wholeYears); // AD 33
  const art444_prop70 = addYearsFromBc(444, prop70.wholeYears); // AD 40

  const cyrus538_69 = addYearsFromBc(538, SOLAR_69_WEEKS); // 55 BC
  const cyrus538_70 = addYearsFromBc(538, SOLAR_70_WEEKS); // 48 BC

  const darius520_69 = addYearsFromBc(520, SOLAR_69_WEEKS); // 37 BC
  const darius520_70 = addYearsFromBc(520, SOLAR_70_WEEKS); // 30 BC

  const rabbinic421_70 = addYearsFromBc(421, SOLAR_70_WEEKS); // AD 70

  return [
    {
      modelId: "ARTAXERXES-457BC-SOLAR",
      traditionLabel: "Traditional Christian Messianic (7th Year of Artaxerxes I — Ezra 7)",
      startingEvent: "Decree of Artaxerxes I to Ezra (Ezra 7:7–26, 7th regnal year, autumn 457 BC)",
      startYearBc: 457,
      calendarAssumption: "Historical Solar / Jewish Lunisolar calendar (~365.2422 days/yr with leap-month Adar II intercalation keeping calendar synchronized to solar seasons)",
      conversionFormula: `483 solar years from 457 BC with NO year zero: 483 - 457 + 1 = ${art457_69.label} (70th week = ${art457_69.label}–${art457_70.label}; midpoint +3.5 yrs ≈ spring AD 31)`,
      weeks69Years: SOLAR_69_WEEKS,
      weeks69TargetYearLabel: art457_69.label,
      weeks70TargetYearLabel: art457_70.label,
      historicalUncertainties:
        "Ezra 7 primarily authorizes judicial/religious governance and temple funding rather than explicitly commanding city wall reconstruction (though Ezra 9:9 mentions a 'wall'); AD 31 crucifixion date is less favored by modern astronomers than AD 30 or AD 33 (where Nisan 14 fell on Friday).",
    },
    {
      modelId: "ARTAXERXES-444BC-360DAY-HOEHNER",
      traditionLabel: "Futurist / Dispensationalist (Hoehner 1977 — 20th Year of Artaxerxes I, 444 BC, 360-Day Assumption)",
      startingEvent: "Decree of Artaxerxes I to Nehemiah (Nehemiah 2:1–8, Nisan, 20th regnal year = March 5, 444 BC)",
      startYearBc: 444,
      calendarAssumption: "360-day 'Prophetic Year' theological assumption (NOT the historical Jewish lunisolar calendar; inferred from Gen 7–8 & Rev 11:2–3 / 12:6)",
      conversionFormula: `69 × 7 × 360 = ${prop69.totalDays.toLocaleString()} days ÷ 365.2422 = ${prop69.tropicalSolarYears} solar yrs (~${prop69.wholeYears} yrs + ${prop69.remainingDays} days); crossing BC→AD with NO year zero: ${prop69.wholeYears} - 444 + 1 = ${art444_prop69.label} (March 30, AD 33 Triumphal Entry -> April 3, AD 33 Crucifixion; 70th week placed in future eschatological gap)`,
      weeks69Years: prop69.tropicalSolarYears,
      weeks69TargetYearLabel: `${art444_prop69.label} (if 360-day model); AD 40 (if standard solar/lunisolar)`,
      weeks70TargetYearLabel: `Future eschatological week (gap theology); continuous solar would yield ${art444_prop70.label}`,
      exactDaysIf360: prop69.totalDays,
      historicalUncertainties:
        "Depends on three disputed assumptions: (1) Artaxerxes I accession dating putting Nisan of year 20 in 444 BC rather than 445 BC, (2) applying a 360-day year despite Israel using a lunisolar calendar, and (3) inserting a multi-millennium parenthetical gap between weeks 69 and 70.",
    },
    {
      modelId: "ARTAXERXES-445BC-360DAY-ANDERSON",
      traditionLabel: "Classic Dispensationalist (Sir Robert Anderson 1894 — 445 BC, 360-Day Assumption)",
      startingEvent: "Decree of Artaxerxes I to Nehemiah (Nisan 1, March 14, 445 BC)",
      startYearBc: 445,
      calendarAssumption: "360-day 'Prophetic Year' assumption (distinct from historical Jewish lunisolar calendar)",
      conversionFormula: `${prop69.totalDays.toLocaleString()} days = ${prop69.tropicalSolarYears} solar yrs; no year zero: ${prop69.wholeYears} - 445 + 1 = ${art445_prop69.label} (Anderson: April 6, AD 32); standard solar calendar instead gives ${art445_solar69.label} (69 wks) / ${art445_solar70.label} (70 wks)`,
      weeks69Years: prop69.tropicalSolarYears,
      weeks69TargetYearLabel: `${art445_prop69.label} (360-day model) / ${art445_solar69.label} (solar)`,
      weeks70TargetYearLabel: `Future gap / ${art445_prop70.label} (continuous 360-day)`,
      exactDaysIf360: prop69.totalDays,
      historicalUncertainties:
        "Astronomical calculations indicate Nisan 14 did not fall on a Friday in AD 32 (usually Sunday/Monday), making AD 32 difficult to reconcile with the Gospel crucifixion chronology.",
    },
    {
      modelId: "HISTORICAL-CRITICAL-MACCABEAN-587BC",
      traditionLabel: "Historical-Critical / Maccabean Interpretation (Antiochus IV Epiphanes)",
      startingEvent: "Jeremiah's oracle / Destruction of Jerusalem (587/586 BC)",
      startYearBc: 587,
      calendarAssumption: "Symbolic/schematic sabbatical year-weeks (7 weeks = 49 real years to 538 BC Cyrus; 62 weeks = 434 schematic years to 171 BC Onias III)",
      conversionFormula: "7 weeks: 587 BC - 49 yrs = 538 BC (Cyrus decree / Joshua High Priest). 62 weeks: actual secular span 538 BC to 171 BC (murder of High Priest Onias III) = 367 years (67 years shorter than 434). Final week: 171–164 BC (midpoint 167–164 BC = Antiochus IV Epiphanes profaning the Temple).",
      weeks69Years: 483,
      weeks69TargetYearLabel: "171 BC (schematic; literal arithmetic from 587 BC = 104 BC)",
      weeks70TargetYearLabel: "164 BC (rededication of Temple under Judas Maccabeus)",
      historicalUncertainties:
        "Accounts cleanly for the 7-week span (587→538 BC) and 3.5-year Maccabean crisis (167–164 BC), but requires the 62 weeks (434 years) to be an inaccurate or symbolic figure (67 years longer than the actual 367-year Persian/Hellenistic span from 538 to 171 BC).",
    },
    {
      modelId: "CYRUS-DARIUS-538-520BC",
      traditionLabel: "Earlier Persian Decrees — Cyrus II (538 BC) & Darius I (520 BC)",
      startingEvent: "Decree of Cyrus II (Ezra 1:1–4, 538 BC) or Reaffirmation of Darius I (Ezra 6:1–12, 520 BC)",
      startYearBc: 538,
      calendarAssumption: "Standard solar/lunisolar calendar (483 / 490 years)",
      conversionFormula: `From 538 BC: +483 yrs = ${cyrus538_69.label}, +490 yrs = ${cyrus538_70.label}. From 520 BC: +483 yrs = ${darius520_69.label}, +490 yrs = ${darius520_70.label}.`,
      weeks69Years: SOLAR_69_WEEKS,
      weeks69TargetYearLabel: `${cyrus538_69.label} (from 538 BC) / ${darius520_69.label} (from 520 BC)`,
      weeks70TargetYearLabel: `${cyrus538_70.label} (from 538 BC) / ${darius520_70.label} (from 520 BC)`,
      historicalUncertainties:
        "Both decrees authorize rebuilding the Temple rather than the city walls (though Isa 44:28 names Cyrus for Jerusalem), and under secular Persian chronology 483/490 literal years end decades before Jesus' ministry.",
    },
    {
      modelId: "RABBINIC-SEDER-OLAM-421BC-TO-AD70",
      traditionLabel: "Classical Rabbinic Jewish Chronology (Seder Olam Rabbah / Rashi)",
      startingEvent: "Destruction of the First Temple (traditional Rabbinic dating: 422/421 BC; 70 yrs exile + 420 yrs Second Temple)",
      startYearBc: 421,
      calendarAssumption: "Traditional Jewish calendar & Seder Olam chronology (compressing the Persian period to ~34–52 years vs. ~207 years in modern secular history)",
      conversionFormula: `70 yrs Babylonian exile + 420 yrs Second Temple = 490 yrs; from 421 BC with NO year zero: 490 - 421 + 1 = ${rabbinic421_70.label} (Destruction of the Second Temple by Rome)`,
      weeks69Years: SOLAR_69_WEEKS,
      weeks69TargetYearLabel: "AD 63 (7 years prior to Temple destruction)",
      weeks70TargetYearLabel: rabbinic421_70.label,
      historicalUncertainties:
        "Reaches AD 70 cleanly within traditional Rabbinic chronology, but differs by ~165 years from Babylonian astronomical cuneiform records and modern secular Persian dating (which place First Temple destruction in 587/586 BC).",
    },
  ];
}

export interface PatriarchalGenealogyTotals {
  tradition: "Masoretic Text (MT)" | "Septuagint (LXX)" | "Samaritan Pentateuch (SP)";
  adamToFloodYears: number;
  floodToAbrahamBirthYears: number;
  adamToAbrahamTotalYears: number;
  keyTextualDifferences: string;
}

/**
 * Deterministic Genesis 5 & Genesis 11 Adam-to-Abraham chronology across MT, LXX, and SP.
 * Eliminates LLM addition errors across 20 generations!
 */
export function computeAdamToAbrahamChronology(): {
  gen5Table: Array<{ patriarch: string; mtBeget: number; lxxBeget: number; spBeget: number }>;
  gen11Table: Array<{ patriarch: string; mtBeget: number; lxxBeget: number; spBeget: number }>;
  totals: PatriarchalGenealogyTotals[];
  caveat: string;
} {
  // Genesis 5 begetting ages (Adam to Flood = Noah 600 in Gen 7:6)
  const gen5Table = [
    { patriarch: "Adam", mtBeget: 130, lxxBeget: 230, spBeget: 130 },
    { patriarch: "Seth", mtBeget: 105, lxxBeget: 205, spBeget: 105 },
    { patriarch: "Enosh", mtBeget: 90, lxxBeget: 190, spBeget: 90 },
    { patriarch: "Kenan", mtBeget: 70, lxxBeget: 170, spBeget: 70 },
    { patriarch: "Mahalalel", mtBeget: 65, lxxBeget: 165, spBeget: 65 },
    { patriarch: "Jared", mtBeget: 162, lxxBeget: 162, spBeget: 62 },
    { patriarch: "Enoch", mtBeget: 65, lxxBeget: 165, spBeget: 65 },
    { patriarch: "Methuselah", mtBeget: 187, lxxBeget: 167, spBeget: 67 },
    { patriarch: "Lamech", mtBeget: 182, lxxBeget: 188, spBeget: 53 },
    { patriarch: "Noah (to Flood, Gen 7:6)", mtBeget: 600, lxxBeget: 600, spBeget: 600 },
  ];

  // Genesis 11 begetting ages (2 yrs after Flood -> Arphaxad, through Terah's 70 vs 130)
  const gen11Table = [
    { patriarch: "Shem (post-Flood to Arphaxad, Gen 11:10)", mtBeget: 2, lxxBeget: 2, spBeget: 2 },
    { patriarch: "Arphaxad", mtBeget: 35, lxxBeget: 135, spBeget: 135 },
    { patriarch: "Cainan (LXX & Luke 3:36 only)", mtBeget: 0, lxxBeget: 130, spBeget: 0 },
    { patriarch: "Shelah", mtBeget: 30, lxxBeget: 130, spBeget: 130 },
    { patriarch: "Eber", mtBeget: 34, lxxBeget: 134, spBeget: 134 },
    { patriarch: "Peleg", mtBeget: 30, lxxBeget: 130, spBeget: 130 },
    { patriarch: "Reu", mtBeget: 32, lxxBeget: 132, spBeget: 132 },
    { patriarch: "Serug", mtBeget: 30, lxxBeget: 130, spBeget: 130 },
    { patriarch: "Nahor", mtBeget: 29, lxxBeget: 79, spBeget: 79 },
    { patriarch: "Terah (Gen 11:26 baseline; +60 yrs if Abraham born at Terah's 130 per Gen 11:32/12:4/Acts 7:4)", mtBeget: 70, lxxBeget: 70, spBeget: 70 },
  ];

  const sum = (rows: Array<{ mtBeget: number; lxxBeget: number; spBeget: number }>, key: "mtBeget" | "lxxBeget" | "spBeget") =>
    rows.reduce((acc, r) => acc + r[key], 0);

  const mtGen5 = sum(gen5Table, "mtBeget"); // 1656
  const mtGen11 = sum(gen11Table, "mtBeget"); // 292 (or 352 if Terah=130)
  const lxxGen5 = sum(gen5Table, "lxxBeget"); // 2242 (or 2262 in Alexandrinus where Methuselah=187)
  const lxxGen11 = sum(gen11Table, "lxxBeget"); // 1072 (or 1132 if Terah=130; Nahor=179 in some LXX MSS adds +100)
  const spGen5 = sum(gen5Table, "spBeget"); // 1307
  const spGen11 = sum(gen11Table, "spBeget"); // 942 (Terah dies at 145 in SP, so Abraham at 70)

  return {
    gen5Table,
    gen11Table,
    totals: [
      {
        tradition: "Masoretic Text (MT)",
        adamToFloodYears: mtGen5,
        floodToAbrahamBirthYears: mtGen11,
        adamToAbrahamTotalYears: mtGen5 + mtGen11,
        keyTextualDifferences: `1,656 AM (Adam→Flood) + 292 yrs (if Terah begat Abraham at 70) = 1,948 AM; OR + 352 yrs (if Abraham born at Terah age 130 per Gen 11:32 [205] − Gen 12:4 [75] & Acts 7:4) = ${mtGen5 + mtGen11 + 60} AM.`,
      },
      {
        tradition: "Septuagint (LXX)",
        adamToFloodYears: lxxGen5,
        floodToAbrahamBirthYears: lxxGen11,
        adamToAbrahamTotalYears: lxxGen5 + lxxGen11,
        keyTextualDifferences: `2,242 AM (Methuselah=167, which implies Methuselah survives the Flood by 14 yrs!) or 2,262 AM (Codex Alexandrinus: Methuselah=187); includes second Cainan (130 yrs, echoed in Luke 3:36); +60 yrs if Terah=130 -> ${lxxGen5 + lxxGen11 + 60} AM (${lxxGen5 + 20 + lxxGen11 + 60} AM with Methuselah=187); some LXX MSS read Nahor=179 (+100).`,
      },
      {
        tradition: "Samaritan Pentateuch (SP)",
        adamToFloodYears: spGen5,
        floodToAbrahamBirthYears: spGen11,
        adamToAbrahamTotalYears: spGen5 + spGen11,
        keyTextualDifferences: "1,307 AM (Adam→Flood; lowers Jared/Methuselah/Lamech so all three die in the Flood year 1307 AM!) + 942 yrs (adds +100 to most Gen 11 patriarchs, omits Cainan, and sets Terah's total lifespan to 145 so Abraham leaves at 75 when Terah dies) = 2,249 AM.",
      },
    ],
    caveat:
      "Scholarly uncertainty: Textual critics debate whether MT, LXX, or SP reflects the original archetype and whether ancient Near Eastern genealogies in Genesis 5 & 11 are strictly continuous ('closed') or telescoped/symmetrical (10 generations before Flood, 10 after).",
  };
}

/**
 * Deterministic reconciliation of the 400-year (Gen 15:13; Acts 7:6) vs. 430-year (Exod 12:40; Gal 3:17) sojourn arithmetic.
 */
export function computeEgyptSojourn400vs430(): string {
  const shortSojournCanaan = 25 + 60 + 130; // Abraham 75->100 (25) + Isaac 0->60 (60) + Jacob 0->130 entering Egypt (130) = 215 years!
  const shortSojournEgypt = 430 - shortSojournCanaan; // 215 years!
  return [
    "=== DETERMINISTIC BIBLICAL INTERVAL MATHEMATICS (400 vs. 430 YEARS) ===",
    `- Genesis 15:13 & Acts 7:6: 400 years (round figure for the period of affliction/sojourning of Abraham's offspring).`,
    `- Exodus 12:40 (Masoretic Text): 'Now the sojourning of the children of Israel, who dwelt in Egypt, was four hundred and thirty years.'`,
    `- Exodus 12:40 (Septuagint [LXX] & Samaritan Pentateuch [SP]): explicitly reads 'in the land of Egypt AND IN THE LAND OF CANAAN was 430 years' (matching Galatians 3:17, which places 430 years from the Abrahamic covenant promise to the giving of the Law at Sinai!).`,
    `- Short-Sojourn Arithmetic (215 + 215 = 430 years, following LXX/SP/Gal 3:17/Josephus): Abraham enters Canaan at 75 -> Isaac born at 100 (25 yrs) + Isaac to Jacob's birth (60 yrs, Gen 25:26) + Jacob enters Egypt at 130 (Gen 47:9) = ${shortSojournCanaan} years in Canaan; remaining 430 − ${shortSojournCanaan} = ${shortSojournEgypt} years in Egypt. From Isaac's weaning/Ishmael's mocking (Gen 21:8–9, ~age 5 -> 30 yrs after Abraham's call at 75) to the Exodus = 430 − 30 = 400 years!`,
    `- Long-Sojourn Arithmetic (430 years in Egypt alone, following MT Exod 12:40): 430 exact years in Egypt (with 400 in Gen 15:13 as a round number or starting ~30 years after Joseph's death when oppression began); explains the large Exodus population, though it requires telescoping the 4-generation Levi->Kohath->Amram->Moses genealogy (Exod 6:16–20) and treating Gal 3:17 as measuring from the final patriarchal reconfirmation of the covenant to Jacob (Gen 46:2–4).`,
  ].join("\n");
}

/**
 * Deterministic Revelation 1,260 days / 42 months / 3.5 years calendar arithmetic
 * PLUS verifiable Hebrew gematria calculation for 666 vs. P115 manuscript variant 616.
 */
export function computeRevelation1260CalendarMath(): string {
  const days1260 = 1260;
  const months42x30 = 42 * 30; // 1260
  const years3_5x360 = 3.5 * 360; // 1260
  const solar3_5Days = Number((3.5 * 365.2422).toFixed(2)); // 1278.35
  const solarDeltaDays = Number((solar3_5Days - days1260).toFixed(2)); // 18.35
  const lunar42MonthsNoLeap = Number((42 * 29.5306).toFixed(1)); // 1240.3
  const lunar43MonthsOneLeap = Number((43 * 29.5306).toFixed(1)); // 1269.8
  // Hebrew gematria: Neron Qesar (נרון קסר) = 50 + 200 + 6 + 50 + 100 + 60 + 200 = 666
  const gematriaNeron = 50 + 200 + 6 + 50 + 100 + 60 + 200; // 666
  // Latin form Nero Qesar (נרו קסר, without final nun=50) = 616
  const gematriaNero = gematriaNeron - 50; // 616

  return [
    "=== DETERMINISTIC REVELATION CHRONOLOGY & GEMATRIA ARITHMETIC (NOCTIS-BIBLE-CHRONOLOGY-001) ===",
    "1. EXACT 1,260 DAYS / 42 MONTHS / 3.5 YEARS EQUIVALENCE (Rev 11:2–3; 12:6, 14; 13:5; cf. Dan 7:25; 12:7):",
    `   - Under a schematic 30-day-month / 360-day-year assumption: 42 months × 30 days = ${months42x30} days; 3.5 years × 360 days = ${years3_5x360} days (exact mathematical identity: 1,260 = 42 × 30 = 3.5 × 360).`,
    `   - Under the tropical solar calendar (365.2422 days/yr): 3.5 solar years = ${solar3_5Days} days (+${solarDeltaDays} days longer than 1,260 days).`,
    `   - Under the historical Jewish lunisolar calendar (synodic lunar month ≈ 29.5306 days): 42 pure lunar months = ${lunar42MonthsNoLeap} days; with 1 intercalary leap month (Adar II, 43 lunar months) = ${lunar43MonthsOneLeap} days.`,
    "   - Interpretive boundary: Literal futurists read 1,260 days as ~3.5 future years (half of Daniel's 70th week); historicists apply a symbolic 'year-day' convention (1,260 years); preterists link it to the ~3.5-year Jewish-Roman War (AD 66–70) or Nero's persecution (AD 64–68); idealists read 3.5 (half of 7) as a symbolic figure for a bounded period of tribulation/witness across the entire church age.",
    "2. NUMBER OF THE BEAST (666 vs. MANUSCRIPT VARIANT 616 — Rev 13:18):",
    `   - Majority Greek manuscripts (including Codex Sinaiticus א, Alexandrinus A, P47) read 666 (χξς / ἑξακόσιοι ἑξήκοντα ἕξ).`,
    `   - Earliest extant papyrus for Rev 13:18 — Papyrus 115 (P115, 3rd/4th c. Oxyrhynchus) — along with Codex Ephraemi Rescriptus (C, 5th c.) and Old Latin witnesses noted explicitly by Irenaeus (Against Heresies 5.30.1, c. AD 180) read 616 (χις).`,
    `   - Verified Hebrew Gematria: Greek 'Neron Caesar' transliterated into Hebrew (נרון קסר = נ[50] + ר[200] + ו[6] + נ[50] + ק[100] + ס[60] + ר[200]) = ${gematriaNeron}. Latin spelling 'Nero Caesar' (נרו קסר, omitting final nun=50) = ${gematriaNero}. (Note: gematria is a leading historical hypothesis, alongside symbolic imperfection 6-6-6 falling short of divine 7-7-7; it is NOT an explicit statement in the biblical text itself.)`,
  ].join("\n");
}

/**
 * Detect whether a query requires deterministic chronological calculation (Daniel 9, Adam-to-Abraham, 400/430 sojourn, or Revelation 1,260/666).
 */
export function detectChronologicalComputationNeed(question: string): {
  needed: boolean;
  isDaniel70Weeks: boolean;
  formattedEvidenceBlock: string;
} {
  const isDaniel70Weeks =
    /\bdaniel\s+9\s*:\s*2[4-7]\b|\bseventy\s+weeks\b|\b70\s+weeks\b|\b490\s+years\b/i.test(question);
  const isAdamToAbraham =
    /\badam\s+to\s+abraham\b|\bgenesis\s+5[\s\S]{0,40}genesis\s+11\b|\bpatriarchal\s+chronology\b/i.test(question);
  const isEgypt400vs430 =
    /\b400\s+years\b[\s\S]{0,80}\b430\s+years\b|\bexodus\s+12\s*:\s*40\b[\s\S]{0,80}\b(?:genesis\s+15\s*:\s*13|galatians\s+3\s*:\s*17)\b/i.test(
      question,
    );
  const isRevelation1260 =
    /\b1,?260\s+days\b|\b42\s+months\b|\b666\b[\s\S]{0,50}\b616\b|\bbook\s+of\s+revelation\b[\s\S]{0,120}\b1[–-]22\b/i.test(
      question,
    );

  if (!isDaniel70Weeks && !isAdamToAbraham && !isEgypt400vs430 && !isRevelation1260) {
    return { needed: false, isDaniel70Weeks: false, formattedEvidenceBlock: "" };
  }

  const blocks: string[] = [];

  if (isDaniel70Weeks) {
    const models = computeDaniel70WeeksCalculations();
    blocks.push(
      [
        "=== DETERMINISTIC CHRONOLOGICAL MATHEMATICS ENGINE (NOCTIS-BIBLE-CHRONOLOGY-001 · VERIFIED ARITHMETIC) ===",
        "CRITICAL ARITHMETIC INVARIANTS VERIFIED IN CODE:",
        "- NO YEAR ZERO: 1 BC is followed directly by AD 1. Formula crossing BC -> AD: AD_year = delta_years - BC_start + 1.",
        "- CALENDAR DISTINCTION: The historical Jewish calendar is LUNISOLAR (12 lunar months = 354 days + 7 leap months [Adar II] per 19-year Metonic cycle, tracking the 365.2422-day tropical solar year). A 360-day 'prophetic year' (173,880 days = 476.0677 solar years) is a THEOLOGICAL/HERMENEUTICAL ASSUMPTION, NOT the historical Jewish calendar.",
        "",
        ...models.map(
          (m) =>
            `[${m.modelId}] ${m.traditionLabel}\n  - Start: ${m.startingEvent} (${m.startYearBc} BC)\n  - Calendar: ${m.calendarAssumption}\n  - Verified Calculation: ${m.conversionFormula}\n  - 69 Weeks Target: ${m.weeks69TargetYearLabel} | 70 Weeks Target: ${m.weeks70TargetYearLabel}\n  - Historical Uncertainties: ${m.historicalUncertainties}`,
        ),
      ].join("\n"),
    );
  }

  if (isAdamToAbraham) {
    const g = computeAdamToAbrahamChronology();
    blocks.push(
      [
        "=== DETERMINISTIC GENESIS 5 & 11 CHRONOLOGY ENGINE (MT vs. LXX vs. SAMARITAN PENTATEUCH) ===",
        "Verified Generation-by-Generation Totals:",
        ...g.totals.map(
          (t) =>
            `- ${t.tradition}: Adam→Flood = ${t.adamToFloodYears} yrs | Flood→Abraham (Terah=70 baseline) = ${t.floodToAbrahamBirthYears} yrs | Baseline Total = ${t.adamToAbrahamTotalYears} AM | Notes: ${t.keyTextualDifferences}`,
        ),
        `Genesis 5 Begetting Ages (MT / LXX / SP): ${g.gen5Table.map((r) => `${r.patriarch} (${r.mtBeget}/${r.lxxBeget}/${r.spBeget})`).join(", ")}`,
        `Genesis 11 Begetting Ages (MT / LXX / SP): ${g.gen11Table.map((r) => `${r.patriarch.split(" (")[0]} (${r.mtBeget}/${r.lxxBeget}/${r.spBeget})`).join(", ")}`,
        `Epistemic Note: ${g.caveat}`,
      ].join("\n"),
    );
  }

  if (isEgypt400vs430) {
    blocks.push(computeEgyptSojourn400vs430());
  }

  if (isRevelation1260) {
    blocks.push(computeRevelation1260CalendarMath());
  }

  return {
    needed: true,
    isDaniel70Weeks,
    formattedEvidenceBlock: blocks.join("\n\n"),
  };
}
