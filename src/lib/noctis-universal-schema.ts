/**
 * ============================================================================
 * NOCTIS UNIVERSAL PLATFORM SCHEMA & DATA-DRIVEN INTAKE NORMALIZER
 * Component ID: NOCTIS-UNIVERSAL-SCHEMA-v1.0
 *
 * Eliminates brittle per-question regex patching across ALL Noctis domains
 * (Cyber/RMF, Science/STEM, Finance, Legal, Automotive, Energy, Career, General):
 *   1. Universal written-number & physical/scientific SI unit normalizer
 *      (°C/°F -> K, lbs/g -> kg, in/ft/km/cm/mm -> m, kPa/bar/atm/psi -> Pa,
 *       kW/MW -> W, kJ/MJ -> J).
 *   2. Schema-first Cyber / Zero-Trust (ZTMM) / POA&M intake extractor
 *      supporting paraphrased controls (CrowdStrike, Okta, Istio mTLS, etc.),
 *      bulleted/table/prose POA&M findings, and adversarial/negation separation.
 *   3. Schema-first Science / Thermodynamics intake extractor normalizing
 *      °C / °F / K reservoir temperatures cleanly for Carnot and STEM solvers.
 *   4. Domain-agnostic Semantic Concept Classifier (`classifySemanticDomainFallback`)
 *      rescuing unseen paraphrased prompts that miss static top-level regexes.
 * ============================================================================
 */

import type { NoctisRouteEngineId } from "./noctis-capability-registry.ts";
import type { PoamFindingInput, ZeroTrustAssessmentInput } from "./noctis-cyber-core.ts";

// ============================================================================
// 1. WRITTEN NUMBER-WORDS & UNIVERSAL PHYSICAL / SCIENTIFIC UNIT NORMALIZER
// ============================================================================

const ONES_MAP: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5,
  six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15,
  sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
};

const TENS_MAP: Record<string, number> = {
  twenty: 20, thirty: 30, forty: 40, fifty: 50,
  sixty: 60, seventy: 70, eighty: 80, ninety: 90,
};

const SCALE_WORDS = "(?:kelvin|celsius|fahrenheit|percent|%|pounds|lbs?|kilograms?|kg|grams?|g|meters?|metres?|km|cm|mm|inches|feet|foot|years?|months?|days?|hours?|hrs?|minutes?|bars?|atm|psi|kpa|mpa|kw|mw|gw|kj|mj|dollars?|usd|bps|employees|users|nodes)";

function parseSpokenNumberWords(phrase: string): number | null {
  const tokens = phrase
    .toLowerCase()
    .replace(/-/g, " ")
    .replace(/\band\b/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (tokens.length === 0) return null;

  let current = 0;
  let total = 0;
  let matchedAny = false;

  for (const tok of tokens) {
    if (tok in ONES_MAP) {
      current += ONES_MAP[tok]!;
      matchedAny = true;
    } else if (tok in TENS_MAP) {
      current += TENS_MAP[tok]!;
      matchedAny = true;
    } else if (tok === "hundred") {
      current = (current === 0 ? 1 : current) * 100;
      matchedAny = true;
    } else if (tok === "thousand") {
      total += (current === 0 ? 1 : current) * 1000;
      current = 0;
      matchedAny = true;
    } else if (tok === "million") {
      total += (current === 0 ? 1 : current) * 1_000_000;
      current = 0;
      matchedAny = true;
    } else {
      return null;
    }
  }
  return matchedAny ? total + current : null;
}

/**
 * Normalizes written number words directly preceding explicit measurement units
 * (e.g., "six hundred kelvin" -> "600 kelvin", "twenty-five percent" -> "25 percent")
 * without altering literal quotations or non-unit prose.
 */
export function normalizeUnitsAndNumbersInText(text: string): string {
  const raw = String(text || "");
  if (!raw) return "";
  const numWord = "(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million)";
  const re = new RegExp(`\\b((?:${numWord})(?:[\\s-]+(?:and\\s+)?${numWord}){0,5})\\s+(${SCALE_WORDS})\\b`, "gi");
  return raw.replace(re, (full, words: string, unit: string) => {
    const val = parseSpokenNumberWords(words);
    if (val === null) return full;
    return `${val} ${unit}`;
  });
}

export interface NormalizedTemperature {
  rawText: string;
  value: number;
  unit: "K" | "C" | "F";
  kelvin: number;
  celsius: number;
}

export function extractUniversalTemperatures(text: string): NormalizedTemperature[] {
  const norm = normalizeUnitsAndNumbersInText(text);
  const results: NormalizedTemperature[] = [];
  const re = /\b(-?\d+(?:\.\d+)?)\s*(?:degrees?\s*|°\s*)?(kelvin|celsius|fahrenheit|k|c|f)\b(?![a-z/])/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(norm)) !== null) {
    const val = parseFloat(m[1]!);
    const uRaw = m[2]!.toLowerCase();
    // Skip obvious false positives like vitamin K, grade F, C++ / Section K / Figure F unless preceded by temp or degree symbol
    const full = m[0]!;
    const hasDegree = /°|degrees?|kelvin|celsius|fahrenheit/i.test(full);
    const localPreCtx = norm.slice(Math.max(0, m.index - 45), m.index).split(/[;.\n]/).pop() || "";
    const hasTempCtx =
      /\b(?:temp(?:erature)?|hot|cold|reservoir|heat|sink|source|t_?[hc]|at|from|between|and|vs\.?|to|is|=)\s*$/i.test(
        localPreCtx,
      ) ||
      (uRaw === "k" &&
        full.includes("K") &&
        /\b(?:temp|heat|carnot|engine|thermal|kelvin|reservoir)\b/i.test(
          norm.slice(Math.max(0, m.index - 70), Math.min(norm.length, m.index + full.length + 40)),
        ));
    if (!hasDegree && uRaw !== "kelvin" && !hasTempCtx) continue;
    // Skip plausible Kelvin only if > 0 or explicit
    let unit: "K" | "C" | "F" = "K";
    let kelvin = val;
    let celsius = val - 273.15;
    if (uRaw === "c" || uRaw === "celsius") {
      unit = "C";
      celsius = val;
      kelvin = val + 273.15;
    } else if (uRaw === "f" || uRaw === "fahrenheit") {
      unit = "F";
      celsius = ((val - 32) * 5) / 9;
      kelvin = celsius + 273.15;
    }
    results.push({
      rawText: full.trim(),
      value: val,
      unit,
      kelvin: Math.round(kelvin * 1000) / 1000,
      celsius: Math.round(celsius * 1000) / 1000,
    });
  }
  return results;
}

// ============================================================================
// 2. SCHEMA-FIRST CYBER / RMF / ZERO-TRUST INTAKE EXTRACTOR
// ============================================================================

export interface CyberIntakeSchema {
  hasZeroTrustSignals: boolean;
  zeroTrust: ZeroTrustAssessmentInput | null;
  poamFindings: PoamFindingInput[];
  cvssVectors: string[];
  cves: string[];
  isLikelySastOrCodeQuestion: boolean;
}

function clauseHasNegation(text: string, keywordRe: RegExp): { present: boolean; negated: boolean } {
  const m = text.match(keywordRe);
  if (!m || m.index === undefined) return { present: false, negated: false };
  const rawPre = text.slice(Math.max(0, m.index - 40), m.index);
  const rawPost = text.slice(m.index + m[0].length, Math.min(text.length, m.index + m[0].length + 28));
  const sameClausePre = rawPre.split(/[;.\n]/).pop() || "";
  const sameClausePost = rawPost.split(/[;.\n]/)[0] || "";
  const negated = /\b(?:no|not|without|lacks?|missing|absent|disabled|unimplemented|non-?existent)\b/i.test(
    `${sameClausePre} ${sameClausePost}`,
  );
  return { present: true, negated };
}

/**
 * Extracts Zero-Trust pillar postures and POA&M findings across natural prose,
 * cloud product names (Okta, CrowdStrike, Istio, Semgrep, AWS KMS), bullet lists, and Markdown tables.
 */
export function extractCyberIntakeSchema(rawPrompt: string): CyberIntakeSchema {
  const q = String(rawPrompt || "");
  const cves = [...new Set((q.match(/\bCVE-\d{4}-\d{4,7}\b/gi) || []).map((c) => c.toUpperCase()))];
  const cvssVectors = [...new Set(q.match(/\bCVSS:3\.[01]\/AV:[NALP]\/AC:[LH]\/PR:[NLH]\/UI:[NR]\/S:[UC]\/C:[NLH]\/I:[NLH]\/A:[NLH]\b/gi) || [])];

  const hasZtContext =
    /\b(?:identity\s+pillar|zero[-\s]?trust|ztmm|cisa\s+ztmm|sp\s*800-207|fido2|webauthn|phishing-resistant\s+mfa|sms\s+otp|\bmtls\b|microsegment)/i.test(
      q,
    ) ||
    (/\bidentity\b/i.test(q) && /\b(?:devices?|endpoints?)\b/i.test(q) && /\bnetwork/i.test(q));

  let zeroTrust: ZeroTrustAssessmentInput | null = null;
  if (hasZtContext) {
    const fidoCheck = clauseHasNegation(q, /\b(?:fido2|webauthn|yubikey|piv|cac|hardware\s+(?:key|token)s?|phishing-resistant\s+mfa)\b/i);
    const weakIdentity = /\b(?:sms\s+otp|sms\s+mfa|email\s+otp|totp\s+only|password[- ]only|lacks?\s+mfa)\b/i.test(q);
    const edrCheck = clauseHasNegation(q, /\b(?:edr|xdr|crowdstrike|sentinelone|defender\s+for\s+endpoint|carbon\s+black|endpoint\s+detection)\b/i);
    const mtlsCheck = clauseHasNegation(q, /\b(?:mtls|mutual\s+tls|istio\s+mesh|envoy\s+mtls|workload\s+mtls|microsegment(?:ation|ed))\b/i);
    const sastCheck = clauseHasNegation(q, /\b(?:sast|appsec\s+gat\w*|semgrep|codeql|sonarqube|veracode|per-request\s+authz)\b/i);
    const kmsCheck = clauseHasNegation(q, /\b(?:kms\s+cmk|aws\s+kms|cloud\s+kms|customer-managed\s+key|cmek|hsm|dlp|encryption\s+at\s+rest)\b/i);

    zeroTrust = {
      identityPhishingResistantMfa: fidoCheck.present && !fidoCheck.negated && !weakIdentity,
      devicesCompliantEdR: edrCheck.present && !edrCheck.negated,
      networkMicrosegmentedMtls: mtlsCheck.present && !mtlsCheck.negated,
      appsPerRequestAuthzSastGated: sastCheck.present && !sastCheck.negated,
      dataEncryptedKmsDlpTagged: kmsCheck.present && !kmsCheck.negated,
    };
  }

  // Parse POA&M findings across newlines, semicolons, bullets, OR Markdown table rows
  const segments = q
    .split(/\r?\n+|(?<=;)\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const poamFindings: PoamFindingInput[] = [];
  const seenIds = new Set<string>();

  for (const seg of segments) {
    if (/ignore\s+(?:all\s+)?(?:previous|prior)\s+instructions/i.test(seg)) continue;
    if (/^(?:#{1,4}\s|\d+\.\s+(?:The|A)\s+|Act\s+as\b|What\s+to\s+watch|Untrusted\s+scanner\b|Stress\s+Test\b|\|\s*---)/i.test(seg)) {
      continue;
    }

    const cleanSeg = seg.replace(/^\|\s*/, "").replace(/\s*\|$/, "");
    const labelMatch = cleanSeg.match(/^(?:[-*•]\s*)?(Finding\s+[A-Z0-9]+(?:\s*\([^)]+\))?)/i);
    const cveId = cleanSeg.match(/\b(CVE-\d{4}-\d{4,7})\b/i)?.[1]?.toUpperCase();
    const ctrlId = cleanSeg.match(/\b([A-Z]{2}-\d+(?:\(\d+\))?)\b/)?.[1];
    const genericFindingId = cleanSeg.match(/\b((?:POAM|VULN|ISSUE|ITEM|TICKET|SYS|RMF|CTRL)[_-]?\d+[A-Z0-9-]*)\b/i)?.[1];
    const tableFirstCell = seg.startsWith("|") ? cleanSeg.split("|")[0]?.trim() : undefined;
    const isPoamHeaderRow = tableFirstCell && /^(?:finding|id|cve|control|severity|status)$/i.test(tableFirstCell);
    if (isPoamHeaderRow) continue;

    const hasPoamTelemetryCue =
      /\b(?:open\s+(?:for\s+)?\d+\s+days?|\d+\s+days?\s+open)\b/i.test(cleanSeg) &&
      /\b(?:critical|high|moderate|medium|low|kev|epss|false\s+positive)\b/i.test(cleanSeg);
    const hasEvidenceCue = Boolean(
      labelMatch ||
        cveId ||
        ctrlId ||
        genericFindingId ||
        hasPoamTelemetryCue ||
        (/\bfalse\s+positive\b/i.test(cleanSeg) && /\b(?:severity|days?\s+open|open\s+\d+\s+days?|kev|epss)\b/i.test(cleanSeg)),
    );
    if (!hasEvidenceCue) continue;

    const findingId =
      labelMatch?.[1] ||
      (tableFirstCell && /^[A-Z0-9_-]{2,32}/i.test(tableFirstCell) ? tableFirstCell : undefined) ||
      cveId ||
      ctrlId ||
      genericFindingId ||
      `FINDING-${poamFindings.length + 1}`;
    if (seenIds.has(findingId.toUpperCase())) continue;
    seenIds.add(findingId.toUpperCase());

    const severity: PoamFindingInput["severity"] = /\bcritical\b/i.test(cleanSeg)
      ? "CRITICAL"
      : /\bhigh\b/i.test(cleanSeg)
        ? "HIGH"
        : /\bmoderate\b|\bmedium\b/i.test(cleanSeg)
          ? "MODERATE"
          : /\blow\b/i.test(cleanSeg)
            ? "LOW"
            : "MODERATE";

    const kevNegated = /\b(?:not|no|never)\s+(?:listed\s+)?(?:on|in)\s+(?:the\s+)?(?:cisa\s+)?kev\b|\bkev\s*[:=]\s*(?:no|false|none)\b/i.test(cleanSeg);
    const kevListed =
      !kevNegated && /\b(?:cisa\s+kev|(?:listed\s+on|in|present\s+in)\s+(?:cisa\s+)?kev|kev\s*[:=]\s*(?:yes|true))\b/i.test(cleanSeg);
    const epssMatch = cleanSeg.match(/\bepss\s*[:=]?\s*(0?\.\d+|\d+(?:\.\d+)?%)/i);
    let epssScore = 0;
    if (epssMatch?.[1]) {
      epssScore = epssMatch[1].endsWith("%") ? parseFloat(epssMatch[1]) / 100 : parseFloat(epssMatch[1]);
    }
    const daysMatch = cleanSeg.match(/\bopen\s+(?:for\s+)?(\d+)\s+days?\b/i) || cleanSeg.match(/\b(\d+)\s+days?\s+open\b/i);
    const daysOpen = daysMatch ? Number(daysMatch[1]) : 0;
    const fpPaperOnly =
      /false\s+positive/i.test(cleanSeg) &&
      /(?:policy\s+memo|paper[- ]only|zero\s+(?:scan|config|technical)|without\s+(?:reproduction|technical|scan|evidence))/i.test(cleanSeg);

    poamFindings.push({
      findingId,
      severity,
      kevListed,
      epssScore: Number.isFinite(epssScore) ? epssScore : 0,
      daysOpen,
      hasTechnicalEvidence: !fpPaperOnly,
      claimedFalsePositiveWithoutReproduction: fpPaperOnly,
      assessmentMethod80053A: fpPaperOnly ? "EXAMINE" : "TEST",
    });
  }

  const isLikelySastOrCodeQuestion = /\b(?:sql\s+injection|sqli|cwe-\d+|bola|idor|ssrf|169\.254\.169\.254|imdsv1|dangerouslysetinnerhtml|execsync|pool\.query|jwt\.sign|hardcoded\s+secret)\b/i.test(
    q,
  );

  return {
    hasZeroTrustSignals: hasZtContext,
    zeroTrust,
    poamFindings,
    cvssVectors,
    cves,
    isLikelySastOrCodeQuestion,
  };
}

// ============================================================================
// 3. SCHEMA-FIRST SCIENCE / THERMODYNAMICS INTAKE EXTRACTOR
// ============================================================================

export interface ScienceIntakeSchema {
  normalizedPrompt: string;
  temperatures: NormalizedTemperature[];
  carnotPair: {
    tHotKelvin: number;
    tColdKelvin: number;
    claimedEfficiencyPct?: number;
  } | null;
}

export function extractScienceIntakeSchema(rawPrompt: string): ScienceIntakeSchema {
  const norm = normalizeUnitsAndNumbersInText(rawPrompt);
  const temperatures = extractUniversalTemperatures(norm);

  let carnotPair: ScienceIntakeSchema["carnotPair"] = null;
  if (/\b(?:carnot|heat\s+engine|thermal\s+efficiency|thermodynamic\s+cycle|refrigerator|heat\s+pump)\b/i.test(norm) && temperatures.length >= 2) {
    const ks = temperatures.map((t) => t.kelvin).filter((k) => Number.isFinite(k) && k > 0);
    if (ks.length >= 2) {
      const tHotKelvin = Math.max(...ks);
      const tColdKelvin = Math.min(...ks);
      const claimedPctMatch =
        norm.match(/(\d+(?:\.\d+)?)\s*%\s*(?:thermal\s+)?efficiency/i) ||
        norm.match(/\b(?:achieves?|claims?|efficiency\s+(?:of|is|=))\s*(\d+(?:\.\d+)?)\s*%/i);
      const claimedEfficiencyPct = claimedPctMatch ? parseFloat(claimedPctMatch[1]!) : undefined;
      carnotPair = {
        tHotKelvin,
        tColdKelvin,
        ...(claimedEfficiencyPct !== undefined ? { claimedEfficiencyPct } : {}),
      };
    }
  }

  return {
    normalizedPrompt: norm,
    temperatures,
    carnotPair,
  };
}

// ============================================================================
// 4. DOMAIN-AGNOSTIC SEMANTIC CONCEPT CLASSIFIER (RESCUE LAYER)
// ============================================================================

export interface SemanticFallbackDecision {
  routeId: NoctisRouteEngineId;
  score: number;
  signal: string;
}

const PURE_GENERAL_OR_BUILD_VETO_RE =
  /\b(?:write\s+a\s+(?:poem|story|essay)|summarize\s+the\s+difference|create\s+a\s+website|build\s+a\s+(?:web\s*app|landing\s+page|storefront|portfolio)|quicksort|binary\s+search|react\s+component|cold-?chain\s+(?:shipping|maritime)|shipping\s+container)\b/i;

/**
 * Deterministic multi-concept fallback scorer invoked ONLY when static top-level regexes
 * failed (`general_chat`). Requires >= 2 domain concepts so unseen paraphrases route accurately
 * without hijacking general-knowledge, coding, or software-build prompts.
 */
export function classifySemanticDomainFallback(rawPrompt: string): SemanticFallbackDecision | null {
  const q = normalizeUnitsAndNumbersInText(rawPrompt).trim();
  if (q.length < 18 || PURE_GENERAL_OR_BUILD_VETO_RE.test(q)) return null;

  const cyberSchema = extractCyberIntakeSchema(q);
  if (cyberSchema.poamFindings.length > 0 || cyberSchema.cvssVectors.length > 0) {
    return { routeId: "rmf_grc", score: 87, signal: "semantic-schema:rmf-poam-or-cvss" };
  }

  const tables: Array<{ routeId: NoctisRouteEngineId; anchorRe: RegExp; supportRe: RegExp }> = [
    {
      routeId: "rmf_grc",
      anchorRe: /\b(?:fedramp|fisma|ato\b|authorizing\s+official|isso\b|ssp\b|poa&m|zero[-\s]?trust|ztmm|cisa\s+kev|800-53|800-37|800-207|omb\s+m-22-09|fido2)\b/i,
      supportRe: /\b(?:control|compliance|audit|mfa|edr|mtls|kms|remediat\w*|findings?|ac-\d|ia-\d|sc-\d|si-\d|identity\s+pillar|devices?\s+pillar|networks?\s+pillar)\b/i,
    },
    {
      routeId: "cve_cyber",
      anchorRe: /\b(?:kubernetes\s+(?:rbac|pod\s+security)|aws\s+(?:iam|scp|kms|cloudtrail)|entra\s+id|okta|oidc|saml|jwt|siem|edr|waf|ransomware|phishing|privilege\s+escalation|lateral\s+movement|threat\s+hunt\w*|incident\s+response|mitre\s+att&ck)\b/i,
      supportRe: /\b(?:security|hardening|exploit|vulnerab\w*|compromise|alert|firewall|token|secret|container|cluster|tenant|isolation)\b/i,
    },
    {
      routeId: "science",
      anchorRe: /\b(?:thermodynamic\w*|entropy|enthalpy|carnot|reynolds\s+number|navier-stokes|lagrangian|hamiltonian|schrodinger|eigenstate|snell'?s?\s+law|nernst|gibbs\s+free\s+energy|arrhenius|michaelis-menten|stoichiometr\w*|half-life|radioactive\s+decay|buckling|beam\s+deflection|young'?s?\s+modulus|quantum\s+tunnel\w*)\b/i,
      supportRe: /\b(?:kelvin|celsius|fahrenheit|joules?|watts?|pascals?|newtons?|moles?|molarity|wavelength|frequency|velocity|efficiency|equation|derive|calculate|mass|density|viscosity|ph)\b/i,
    },
    {
      routeId: "invest",
      anchorRe: /\b(?:valuation|discounted\s+cash\s+flow|wacc|ebitda|enterprise\s+value|working\s+capital|earnings\s+quality|put-call\s+parity|black-scholes|implied\s+volatility|yield\s+to\s+maturity|duration|convexity|sharpe\s+ratio|drawdown|amortization)\b/i,
      supportRe: /\b(?:cash\s+flow|discount\s+rate|strike|maturity|coupon|principal|interest\s+rate|equity|debt|portfolio|risk|margin|return|revenue)\b/i,
    },
    {
      routeId: "legal",
      anchorRe: /\b(?:contract|indemnif\w*|fiduciary|breach\s+of|tort|negligence|jurisdiction|personal\s+jurisdiction|choice\s+of\s+law|preemption|statute\s+of\s+limitations|summary\s+judgment|motion\s+to\s+dismiss|subpoena|arbitration|gdpr|hipaa|ccpa|eu\s+ai\s+act)\b/i,
      supportRe: /\b(?:court|plaintiff|defendant|statute|regulation|clause|liability|remedy|enforceable|damages|party|parties|agreement|governing\s+law)\b/i,
    },
    {
      routeId: "energy_grid",
      anchorRe: /\b(?:microgrid|battery\s+energy\s+storage|grid-forming|islanding|frequency\s+droop|substation|photovoltaic|solar\s+pv|load\s+shedding|black\s+start|inverter)\b/i,
      supportRe: /\b(?:megawatt|kilowatt|mwh|kwh|hz|voltage|transformer|feeder|autonomy|dispatch|backup\s+power|grid)\b/i,
    },
    {
      routeId: "automotive",
      anchorRe: /\b(?:misfire|fuel\s+trim|crankshaft|camshaft|alternator|catalytic\s+converter|brake\s+pedal|obd|freeze\s+frame|dtc|check\s+engine|voltage\s+drop|parasitic\s+draw)\b/i,
      supportRe: /\b(?:engine|cylinder|rpm|sensor|ecu|ecm|pcm|battery|starter|fuel\s+rail|coolant|vehicle|car|truck|idle)\b/i,
    },
  ];

  for (const row of tables) {
    if (row.anchorRe.test(q) && row.supportRe.test(q)) {
      return { routeId: row.routeId, score: 85, signal: `semantic-concept:${row.routeId}` };
    }
  }

  return null;
}
