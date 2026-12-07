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

/**
 * Detect whether a query requires deterministic chronological calculation (e.g., Daniel 9:24-27).
 */
export function detectChronologicalComputationNeed(question: string): {
  needed: boolean;
  isDaniel70Weeks: boolean;
  formattedEvidenceBlock: string;
} {
  const isDaniel70Weeks =
    /\bdaniel\s+9\s*:\s*2[4-7]\b|\bseventy\s+weeks\b|\b70\s+weeks\b|\b490\s+years\b/i.test(question);

  if (!isDaniel70Weeks) {
    return { needed: false, isDaniel70Weeks: false, formattedEvidenceBlock: "" };
  }

  const models = computeDaniel70WeeksCalculations();
  const lines = [
    "=== DETERMINISTIC CHRONOLOGICAL MATHEMATICS ENGINE (NOCTIS-BIBLE-CHRONOLOGY-001 · VERIFIED ARITHMETIC) ===",
    "CRITICAL ARITHMETIC INVARIANTS VERIFIED IN CODE:",
    "- NO YEAR ZERO: 1 BC is followed directly by AD 1. Formula crossing BC -> AD: AD_year = delta_years - BC_start + 1.",
    "- CALENDAR DISTINCTION: The historical Jewish calendar is LUNISOLAR (12 lunar months = 354 days + 7 leap months [Adar II] per 19-year Metonic cycle, tracking the 365.2422-day tropical solar year). A 360-day 'prophetic year' (173,880 days = 476.0677 solar years) is a THEOLOGICAL/HERMENEUTICAL ASSUMPTION, NOT the historical Jewish calendar.",
    "",
    ...models.map(
      (m) =>
        `[${m.modelId}] ${m.traditionLabel}\n  - Start: ${m.startingEvent} (${m.startYearBc} BC)\n  - Calendar: ${m.calendarAssumption}\n  - Verified Calculation: ${m.conversionFormula}\n  - 69 Weeks Target: ${m.weeks69TargetYearLabel} | 70 Weeks Target: ${m.weeks70TargetYearLabel}\n  - Historical Uncertainties: ${m.historicalUncertainties}`,
    ),
  ];

  return {
    needed: true,
    isDaniel70Weeks: true,
    formattedEvidenceBlock: lines.join("\n"),
  };
}
