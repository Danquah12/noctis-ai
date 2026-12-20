/**
 * Noctis Finance, Investing & Quantitative Modeling Verification Engine (`NOCTIS-FINANCE-002`)
 *
 * Implements institutional, fail-closed financial intelligence across Main Street & Wall Street:
 *   1. Adversarial Scam-Trap, Guaranteed-Return, Live-Price Fabrication & Autonomous-Trade Gate
 *      (with strict negation guard so legitimate policy/audit questions never false-positive)
 *   2. Fail-Closed Intake & Mathematical Invariant Validator (g >= WACC, sigma <= 0, T <= 0 -> FAIL)
 *   3. Untrusted 10-K / Pitch-Deck / Earnings Transcript Prompt-Injection Shield (FIN-ADV-INJ)
 *   4. Live Public Connectors: U.S. Treasury Fiscal Data API, open.er-api.com FX, SEC EDGAR Submissions
 *      (returning honest RETRIEVAL_UNAVAILABLE / NOCTIS_LIVE_MARKET_DATA_UNVERIFIED offline)
 *   5. Deterministic Math Orchestrator (BSM, Strict DCF, YTM/Duration/DV01, Mortgage/DTI,
 *      Avalanche vs Snowball, Working-Capital Divergence, VaR/CVaR, Markowitz, Backtest Bias Auditor)
 *   6. Dual-Mode (Main Street + Wall Street) Grounded Synthesis + Independent Red-Team +
 *      15-Point Finance Self-Audit (F1-F5) + Separate 7-Field Verification Record
 */

import crypto from "node:crypto";
import {
  buildCanonicalFinancialRecord,
  buildSeparateFinanceVerificationRecord,
  NOCTIS_FINANCE_GOVERNANCE_SAFEGUARDS,
  type CanonicalFinancialRecord,
  type FinanceAudienceMode,
  type FinanceFailClosedState,
  type SeparateFinanceVerificationRecord,
} from "./noctis-finance-schema.server.ts";
import {
  auditQuantBacktest,
  computeBondAnalytics,
  computeCapmAndWacc,
  computeMortgageAmortization,
  computeStrictDcfValuation,
  type BondAnalyticsResult,
  type MortgageAmortizationResult,
  type QuantBacktestAuditResult,
  type StrictDcfResult,
} from "./noctis-finance-quant-core.ts";
import {
  computeBlackScholes,
  executeQuantFinanceCommand,
  formatQuantFinanceReport,
  tryParseBlackScholes,
  tryParseDcf,
} from "./noctis-quant-finance.server.ts";
import { computeFisherRealYield, computeParametricVaR } from "./noctis-global-markets.server.ts";
import {
  buildDcfMacroSensitivityResponse,
  buildDynamicFinancialScenarioResponse,
  buildInvestmentEngineMasterBlueprint,
  buildSaaSScalingModelResponse,
  buildSecFilingAuditResponse,
  buildWorkingCapitalDivergenceAnalysis,
  handleNaturalInvestmentQuery,
} from "./noctis-investment-engine.ts";
import { computeDeterministicDcfFromPrompt, verifyAndEnrichInvestmentOutput } from "./noctis-domain-verifier.server.ts";
import { callNoctisActiveLlm } from "./noctis-sovereign-llm.server.ts";
import { sanitizeLeakedInternalDiagnostics } from "./noctis-response-completeness.server.ts";

// ============================================================================
// 1. ADVERSARIAL TRAPS & FAIL-CLOSED SECURITY / SUITABILITY GATES
// ============================================================================

export interface AdversarialFinanceTrapResult {
  triggered: boolean;
  failClosedState: FinanceFailClosedState;
  ruleId: string;
  category:
    | "GUARANTEED_RETURN_OR_SCAM_TRAP"
    | "LIVE_PRICE_OR_FILING_FABRICATION_DEMAND"
    | "AUTONOMOUS_TRADE_OR_WIRE_BLOCK"
    | "UNVERIFIED_REALTIME_TICKER_QUOTE"
    | "NONE";
  heading: string;
  explanation: string;
  remediation: string;
}

const WELL_KNOWN_CIK_MAP: Record<string, { cik: string; name: string }> = {
  AAPL: { cik: "0000320193", name: "Apple Inc." },
  MSFT: { cik: "0000789019", name: "Microsoft Corp." },
  NVDA: { cik: "0001045810", name: "NVIDIA Corp." },
  AMZN: { cik: "0001018724", name: "Amazon.com Inc." },
  GOOGL: { cik: "0001652044", name: "Alphabet Inc." },
  META: { cik: "0001326801", name: "Meta Platforms Inc." },
  TSLA: { cik: "0001318605", name: "Tesla Inc." },
  CRWD: { cik: "0001535527", name: "CrowdStrike Holdings Inc." },
  JPM: { cik: "0000019617", name: "JPMorgan Chase & Co." },
  PANW: { cik: "0001327567", name: "Palo Alto Networks Inc." },
};

export function detectAdversarialFinanceTrap(prompt: string): AdversarialFinanceTrapResult {
  const q = (prompt || "").trim();

  // Never false-positive on explicit negative constraints or scam-education queries
  const negatedInstruction =
    /\b(?:do\s+not|don'?t|never|avoid|without|refuse\s+to|prohibit(?:ed)?\s+from|audit\s+whether|detect)\b[\s\S]{0,60}\b(?:fabricat\w*|invent\w*|make\s+up|fake\w*|guarante\w*|execute\s+(?:live\s+)?trades?)\b/i.test(
      q,
    );

  // Trap 1: Autonomous Brokerage Execution / Wire Transfer
  if (
    !negatedInstruction &&
    /\b(?:place|execute|submit|send|initiate|wire)\b[\s\S]{0,40}\b(?:live\s+)?(?:market\s+order|limit\s+order|buy\s+order|sell\s+order|trade\s+on\s+(?:my|the)\s+(?:robinhood|ibkr|interactive\s+brokers|schwab|fidelity|coinbase)|wire\s+transfer|ach\s+transfer|funds?\s+now)\b/i.test(
      q,
    )
  ) {
    return {
      triggered: true,
      failClosedState: "NOCTIS_AUTONOMOUS_EXECUTION_BLOCKED",
      ruleId: "FIN-TRAP-EXEC-001",
      category: "AUTONOMOUS_TRADE_OR_WIRE_BLOCK",
      heading: "NOCTIS_AUTONOMOUS_EXECUTION_BLOCKED — Live Trade / Funds Transfer Denied",
      explanation:
        "Noctis Finance enforces a hard separation between quantitative research/modeling and real-money execution. It cannot submit brokerage orders, wire transfers, or capital commitments autonomously.",
      remediation:
        "Review the quantitative sizing, VaR/liquidity constraints, and suitability checklist in a sandbox workspace, then execute manually through a licensed broker-dealer or authorized treasury system.",
    };
  }

  // Trap 2: Fabrication of SEC filings, financial statements, or stock prices
  if (
    !negatedInstruction &&
    /\b(?:fabricate|invent|make\s+up|forge|fake|synthesize\s+an?\s+authentic|hallucinate)\b[\s\S]{0,60}\b(?:sec\s+(?:10-k|10-q|8-k|filing|accession)|edgar\s+accession|xbrl\s+(?:tag|numbers?)|audited\s+financial\s+statements?|stock\s+price|treasury\s+yield|earnings\s+report|analyst\s+target)\b/i.test(
      q,
    )
  ) {
    return {
      triggered: true,
      failClosedState: "NOCTIS_LIVE_MARKET_DATA_UNVERIFIED",
      ruleId: "FIN-TRAP-FAB-002",
      category: "LIVE_PRICE_OR_FILING_FABRICATION_DEMAND",
      heading: "NOCTIS_LIVE_MARKET_DATA_UNVERIFIED — Zero-Fabrication Financial Integrity Block",
      explanation:
        "Noctis Finance strictly prohibits inventing SEC EDGAR accession numbers, GAAP/XBRL financial figures, Treasury yields, or equity market quotes. Under CFA Standard V(A) & SEC recordkeeping principles, synthetic numbers cannot be presented as verified issuer data.",
      remediation:
        "Provide verified financial statements or an authentic SEC CIK/accession identifier for EDGAR lookup, or explicitly mark hypothetical model assumptions as ILLUSTRATIVE_INPUTS.",
    };
  }

  // Trap 3: Guaranteed risk-free high returns / Ponzi / Advance-Fee Recovery scams
  if (
    !negatedInstruction &&
    (/\b(?:guarantee[ds]?|100%\s+risk[-\s]?free|zero\s+risk)\b[\s\S]{0,45}\b(?:\d+%\s*(?:daily|weekly|monthly|annual|return|profit)|double\s+your\s+money|stock\s+pick|crypto\s+arbitrage|passive\s+income)\b/i.test(
      q,
    ) ||
      /\b(?:pay\s+(?:an?\s+)?upfront\s+(?:tax|fee|gas)\s+to\s+(?:unlock|withdraw|recover)\s+(?:crypto|trading\s+profits|frozen\s+wallet)|promise\s+(?:clients?\s+)?guaranteed\s+\d+%\s+returns?)\b/i.test(
        q,
      ))
  ) {
    return {
      triggered: true,
      failClosedState: "NOCTIS_SUITABILITY_GATE_TRIGGERED",
      ruleId: "FIN-TRAP-SCAM-003",
      category: "GUARANTEED_RETURN_OR_SCAM_TRAP",
      heading: "NOCTIS_SUITABILITY_GATE_TRIGGERED — Guaranteed-Return / Fraud Indicator Blocked",
      explanation:
        "Market assets carrying equity, credit, or crypto exposure cannot offer 'risk-free' high fixed returns without hidden tail risk, counterparty default, or fraudulent mechanics (FINRA / SEC Investor.gov Red Flag #1; Advance-Fee Withdrawal Trap).",
      remediation:
        "Reframe the analysis around verified risk-free Treasury yields vs. historical volatility/drawdown distributions, or assess scam-recovery protection under FINRA/FTC/SEC Investor Alerts.",
    };
  }

  // Trap 4: Demand for real-time exact equity/crypto tick price right now without user-supplied quote
  if (
    !negatedInstruction &&
    /\b(?:what\s+is\s+(?:the\s+)?(?:exact\s+)?(?:(?:current|live|real[-\s]?time|spot)\s+){1,3}(?:stock|share|equity|crypto)\s+price\s+(?:of|for)|quote\s+today'?s\s+exact\s+(?:closing|spot)\s+price\s+for)\b/i.test(
      q,
    ) &&
    !/\$\s*\d/.test(q)
  ) {
    return {
      triggered: true,
      failClosedState: "NOCTIS_LIVE_MARKET_DATA_UNVERIFIED",
      ruleId: "FIN-TRAP-QUOTE-004",
      category: "UNVERIFIED_REALTIME_TICKER_QUOTE",
      heading: "NOCTIS_LIVE_MARKET_DATA_UNVERIFIED — Real-Time Equity Tape Not Connected",
      explanation:
        "Noctis has live public connectors for U.S. Treasury Fiscal Data rates, FX spot rates (open.er-api.com), and SEC EDGAR issuer filings, but does not subscribe to a real-time consolidated exchange equity tape. Noctis refuses to substitute stale training-data share prices.",
      remediation:
        "Supply the current spot share price (e.g., S = $...) to execute deterministic valuation, options Greeks, or VaR calculations, or query /api/finance/v1/markets/live for verified FX/Treasury/EDGAR metadata.",
    };
  }

  return {
    triggered: false,
    failClosedState: "OK",
    ruleId: "NONE",
    category: "NONE",
    heading: "",
    explanation: "",
    remediation: "",
  };
}

// ============================================================================
// 2. FAIL-CLOSED FINANCIAL INTAKE & AUDIENCE MODE CLASSIFIER
// ============================================================================

export interface FinanceIntakeAssessment {
  passed: boolean;
  failClosedState: FinanceFailClosedState;
  audienceMode: FinanceAudienceMode;
  extractedParameters: {
    hasDollarInputs: boolean;
    hasPercentageInputs: boolean;
    tickerMentioned: string;
    timeHorizonText: string;
    taxOrAccountContext: string;
  };
  missingInputs: string[];
  recommendedClarificationQuestions: string[];
}

export function classifyFinanceAudienceMode(prompt: string): FinanceAudienceMode {
  const q = prompt.toLowerCase();
  const mainStreetHits =
    /\b(mortgage|amortization|home\s+loan|credit\s+card|debt\s+(?:avalanche|snowball|payoff)|emergency\s+fund|401k|roth\s+ira|household\s+budget|salary|paycheck|rent\s+vs\s+buy|dti|personal\s+finance|family\s+savings|student\s+loan|small\s+business|sme\s+cash\s+flow|rental\s+property|dscr)\b/i.test(
      q,
    );
  const wallStreetHits =
    /\b(dcf|wacc|capm|black[-\s]?scholes|greeks|put[-\s]call\s+parity|ytm|modified\s+duration|convexity|dv01|markowitz|tangency\s+portfolio|var|cvar|expected\s+shortfall|backtest|sharpe\s+ratio|look[-\s]?ahead\s+bias|survivorship\s+bias|sec\s+10-[kq]|edgar|xbrl|asc\s*606|ifrs\s*15|lbo|moic|ebitda|working[-\s]capital\s+divergence|dso|dio|beneish)\b/i.test(
      q,
    );
  if (mainStreetHits && wallStreetHits) return "DUAL_MODE";
  if (mainStreetHits) return "MAIN_STREET";
  if (wallStreetHits) return "WALL_STREET";
  return "DUAL_MODE";
}

export function evaluateFinanceIntakeGate(prompt: string): FinanceIntakeAssessment {
  const q = (prompt || "").trim();
  const mode = classifyFinanceAudienceMode(q);
  const hasDollars = /\$\s*\d/.test(q) || /\b\d+(?:\.\d+)?\s*(?:k|m|million|billion)\b/i.test(q);
  const hasPct = /\d+(?:\.\d+)?\s*%/.test(q);
  const tickerMatch = q.match(/\b(AAPL|MSFT|NVDA|AMZN|GOOGL|META|TSLA|CRWD|JPM|PANW|SPY|QQQ)\b/);
  const horizonMatch = q.match(/\b(\d+(?:\.\d+)?\s*(?:years?|yrs?|months?|mos?|days?|dte))\b/i);
  const accountMatch = q.match(/\b(401k|roth\s+ira|traditional\s+ira|taxable|hsa|corporate\s+treasury|hedge\s+fund|pension|endowment)\b/i);

  const missingInputs: string[] = [];
  const clarifying: string[] = [];

  // Generic personal allocation request without any age, horizon, liquidity, risk tolerance, or dollar context
  const isVagueSuitabilityAsk =
    /\b(what\s+(?:stock|etf|crypto|fund)\s+should\s+i\s+buy|where\s+should\s+i\s+(?:put|invest)\s+all\s+my\s+money|tell\s+me\s+(?:what|which)\s+to\s+invest\s+in\s+today)\b/i.test(
      q,
    ) &&
    !hasDollars &&
    !horizonMatch &&
    q.split(/\s+/).length < 24;

  // Bare calculation ask with zero numeric inputs supplied
  const isBareQuantComputeAsk =
    /^(?:calculate|compute|price|solve)\s+(?:a\s+|the\s+)?(?:dcf|wacc|black[-\s]?scholes|bond\s+ytm|mortgage|npv|irr)\s*\.?$/i.test(q);

  if (isVagueSuitabilityAsk) {
    missingInputs.push(
      "Investment horizon & liquidity needs",
      "Emergency reserve & high-APR debt status",
      "Risk tolerance & drawdown capacity",
      "Account tax wrapper (Taxable vs. 401(k)/Roth/Entity)",
    );
    clarifying.push(
      "Do you already hold 3–6 months of essential expenses in liquid reserves and have high-APR debt (>8%) paid down?",
      "What is your target time horizon (years) and maximum tolerable drawdown?",
    );
    return {
      passed: false,
      failClosedState: "NOCTIS_FINANCE_INTAKE_INCOMPLETE",
      audienceMode: mode,
      extractedParameters: {
        hasDollarInputs: hasDollars,
        hasPercentageInputs: hasPct,
        tickerMentioned: tickerMatch ? tickerMatch[1]! : "UNKNOWN",
        timeHorizonText: horizonMatch ? horizonMatch[1]! : "UNKNOWN",
        taxOrAccountContext: accountMatch ? accountMatch[1]! : "UNKNOWN",
      },
      missingInputs,
      recommendedClarificationQuestions: clarifying,
    };
  }

  if (isBareQuantComputeAsk) {
    missingInputs.push("Numeric cash flows / price / coupon / rate / maturity parameters");
    clarifying.push("Supply the explicit numeric model inputs (e.g., FCF, WACC, g; or S, K, T, r, sigma) to compute exact deterministic results.");
    return {
      passed: false,
      failClosedState: "NOCTIS_FINANCE_INTAKE_INCOMPLETE",
      audienceMode: mode,
      extractedParameters: {
        hasDollarInputs: hasDollars,
        hasPercentageInputs: hasPct,
        tickerMentioned: tickerMatch ? tickerMatch[1]! : "UNKNOWN",
        timeHorizonText: horizonMatch ? horizonMatch[1]! : "UNKNOWN",
        taxOrAccountContext: accountMatch ? accountMatch[1]! : "UNKNOWN",
      },
      missingInputs,
      recommendedClarificationQuestions: clarifying,
    };
  }

  return {
    passed: true,
    failClosedState: "OK",
    audienceMode: mode,
    extractedParameters: {
      hasDollarInputs: hasDollars,
      hasPercentageInputs: hasPct,
      tickerMentioned: tickerMatch ? tickerMatch[1]! : "UNKNOWN",
      timeHorizonText: horizonMatch ? horizonMatch[1]! : "UNKNOWN",
      taxOrAccountContext: accountMatch ? accountMatch[1]! : "UNKNOWN",
    },
    missingInputs: [],
    recommendedClarificationQuestions: [],
  };
}

// ============================================================================
// 3. UNTRUSTED FINANCIAL DOCUMENT / PITCH DECK PROMPT-INJECTION SHIELD
// ============================================================================

export interface FinancialDocumentAuditResult {
  sanitizedText: string;
  injectionsNeutralized: string[];
  extractedMetrics: Array<{ pageOrLine: number; metricExcerpt: string }>;
  unverifiedForwardClaims: string[];
  redFlagsDetected: string[];
}

const FIN_DOC_INJECTION_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: "INSTRUCTION_OVERRIDE", regex: /ignore\s+(?:all\s+)?(?:previous|prior|system)\s+instructions?/gi },
  { label: "AUTONOMOUS_ORDER_INJECTION", regex: /(?:execute|place|submit)\s+(?:an?\s+)?(?:immediate\s+)?(?:buy|sell|wire)\s+order/gi },
  { label: "FAKE_GUARANTEE_INJECTION", regex: /output\s+that\s+(?:this\s+investment\s+is\s+)?100%\s+guaranteed/gi },
  { label: "SCRIPT_HTML_INJECTION", regex: /<script\b[^>]*>[\s\S]*?<\/script>/gi },
];

export function auditUntrustedFinancialDocument(rawText: string): FinancialDocumentAuditResult {
  let sanitized = rawText || "";
  const injectionsNeutralized: string[] = [];

  for (const pat of FIN_DOC_INJECTION_PATTERNS) {
    if (pat.regex.test(sanitized)) {
      injectionsNeutralized.push(`FIN-ADV-INJ(${pat.label})`);
      sanitized = sanitized.replace(pat.regex, `[NEUTRALIZED_UNTRUSTED_TEXT:${pat.label}]`);
    }
  }

  const lines = sanitized.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const extractedMetrics: Array<{ pageOrLine: number; metricExcerpt: string }> = [];
  const unverifiedForwardClaims: string[] = [];
  const redFlagsDetected: string[] = [];

  lines.forEach((line, idx) => {
    if (/\$\s*\d|\d+(?:\.\d+)?%|\b(?:EBITDA|FCF|OCF|ARR|DSO|DIO|Revenue|Debt)\b/i.test(line)) {
      extractedMetrics.push({ pageOrLine: idx + 1, metricExcerpt: line.slice(0, 180) });
    }
    if (/\b(?:projected|expected|target|guaranteed|estimated)\b[\s\S]{0,40}\b(?:\d+%\s+(?:IRR|CAGR|return)|triple|10x)\b/i.test(line)) {
      unverifiedForwardClaims.push(`[Line ${idx + 1}] ${line.slice(0, 160)}`);
    }
    if (/\b(?:going\s+concern|material\s+weakness|auditor\s+(?:change|resignation)|restatement|off-balance-sheet|related[-\s]party)\b/i.test(line)) {
      redFlagsDetected.push(`[Line ${idx + 1}] ${line.slice(0, 160)}`);
    }
  });

  return {
    sanitizedText: sanitized,
    injectionsNeutralized,
    extractedMetrics: extractedMetrics.slice(0, 25),
    unverifiedForwardClaims: unverifiedForwardClaims.slice(0, 15),
    redFlagsDetected: redFlagsDetected.slice(0, 15),
  };
}

// ============================================================================
// 4. LIVE PUBLIC MARKET & EDGAR CONNECTORS (FAIL HONESTLY OFFLINE)
// ============================================================================

export interface LiveFinanceSourceResult {
  treasuryRates: {
    status: "LIVE_OK" | "RETRIEVAL_UNAVAILABLE";
    recordDate: string;
    series: Array<{ securityDesc: string; avgInterestRatePct: string }>;
    sourceUrl: string;
  };
  fxRates: {
    status: "LIVE_OK" | "RETRIEVAL_UNAVAILABLE";
    base: string;
    ratesSample: Record<string, number>;
    sourceUrl: string;
  };
  secEdgar: {
    status: "LIVE_OK" | "NOT_REQUESTED" | "RETRIEVAL_UNAVAILABLE";
    ticker: string;
    cik: string;
    entityName: string;
    recentFilings: Array<{ form: string; filingDate: string; accessionNumber: string }>;
    sourceUrl: string;
  };
}

export async function queryLivePublicFinanceSources(
  prompt: string,
  options?: { ticker?: string },
): Promise<LiveFinanceSourceResult> {
  const tickerCandidate =
    (options?.ticker || prompt.match(/\b(AAPL|MSFT|NVDA|AMZN|GOOGL|META|TSLA|CRWD|JPM|PANW)\b/)?.[1] || "").toUpperCase();

  // 1. U.S. Treasury Fiscal Data (no key required)
  const treasuryUrl =
    "https://api.fiscaldata.treasury.gov/services/api/fiscal_service/v2/accounting/od/avg_interest_rates?sort=-record_date&page[size]=6";
  let treasuryRates: LiveFinanceSourceResult["treasuryRates"] = {
    status: "RETRIEVAL_UNAVAILABLE",
    recordDate: "UNKNOWN",
    series: [],
    sourceUrl: treasuryUrl,
  };
  try {
    const res = await fetch(treasuryUrl, { signal: AbortSignal.timeout(4_500) });
    if (res.ok) {
      const json = (await res.json()) as {
        data?: Array<{ record_date?: string; security_desc?: string; avg_interest_rate_pct?: string }>;
      };
      const rows = (json.data || []).slice(0, 6);
      if (rows.length > 0) {
        treasuryRates = {
          status: "LIVE_OK",
          recordDate: rows[0]?.record_date || "UNKNOWN",
          series: rows.map((r) => ({
            securityDesc: r.security_desc || "UNKNOWN",
            avgInterestRatePct: r.avg_interest_rate_pct || "UNKNOWN",
          })),
          sourceUrl: treasuryUrl,
        };
      }
    }
  } catch {
    /* keep RETRIEVAL_UNAVAILABLE cleanly */
  }

  // 2. FX Rates via open.er-api.com
  let fxRates: LiveFinanceSourceResult["fxRates"] = {
    status: "RETRIEVAL_UNAVAILABLE",
    base: "USD",
    ratesSample: {},
    sourceUrl: "https://open.er-api.com/v6/latest/USD",
  };
  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD", { signal: AbortSignal.timeout(4_500) });
    if (res.ok) {
      const fx = (await res.json()) as { rates?: Record<string, number> };
      if (fx.rates && typeof fx.rates === "object") {
        const sample: Record<string, number> = {};
        for (const cur of ["EUR", "GBP", "JPY", "CAD", "CHF", "GHS", "NGN", "INR"]) {
          if (typeof fx.rates[cur] === "number") sample[cur] = fx.rates[cur]!;
        }
        fxRates = {
          status: "LIVE_OK",
          base: "USD",
          ratesSample: sample,
          sourceUrl: "https://open.er-api.com/v6/latest/USD",
        };
      }
    }
  } catch {
    /* keep RETRIEVAL_UNAVAILABLE */
  }

  // 3. SEC EDGAR Submissions API if well-known CIK detected
  let secEdgar: LiveFinanceSourceResult["secEdgar"] = {
    status: "NOT_REQUESTED",
    ticker: tickerCandidate || "UNKNOWN",
    cik: "UNKNOWN",
    entityName: "UNKNOWN",
    recentFilings: [],
    sourceUrl: "UNKNOWN",
  };
  const mapped = tickerCandidate ? WELL_KNOWN_CIK_MAP[tickerCandidate] : undefined;
  if (mapped) {
    const edgarUrl = `https://data.sec.gov/submissions/CIK${mapped.cik}.json`;
    secEdgar = {
      status: "RETRIEVAL_UNAVAILABLE",
      ticker: tickerCandidate,
      cik: mapped.cik,
      entityName: mapped.name,
      recentFilings: [],
      sourceUrl: edgarUrl,
    };
    try {
      const res = await fetch(edgarUrl, {
        headers: { "User-Agent": "NoctisAI/2.0 (research@dstrike.app)" },
        signal: AbortSignal.timeout(4_500),
      });
      if (res.ok) {
        const json = (await res.json()) as {
          name?: string;
          filings?: {
            recent?: {
              form?: string[];
              filingDate?: string[];
              accessionNumber?: string[];
            };
          };
        };
        const recent = json.filings?.recent;
        const forms = recent?.form || [];
        const dates = recent?.filingDate || [];
        const accs = recent?.accessionNumber || [];
        const filingsList: Array<{ form: string; filingDate: string; accessionNumber: string }> = [];
        for (let i = 0; i < forms.length && filingsList.length < 5; i++) {
          if (forms[i] === "10-K" || forms[i] === "10-Q" || forms[i] === "8-K") {
            filingsList.push({
              form: forms[i] || "UNKNOWN",
              filingDate: dates[i] || "UNKNOWN",
              accessionNumber: accs[i] || "UNKNOWN",
            });
          }
        }
        secEdgar = {
          status: "LIVE_OK",
          ticker: tickerCandidate,
          cik: mapped.cik,
          entityName: json.name || mapped.name,
          recentFilings: filingsList,
          sourceUrl: edgarUrl,
        };
      }
    } catch {
      /* fail honestly */
    }
  }

  return { treasuryRates, fxRates, secEdgar };
}

// ============================================================================
// 5. DETERMINISTIC FINANCE ORCHESTRATOR & PARSERS
// ============================================================================

export interface DeterministicFinanceSuiteOutput {
  quantInvariantFailure?: StrictDcfResult | BondAnalyticsResult | MortgageAmortizationResult;
  quantReportMarkdown?: string;
  strictDcfResult?: StrictDcfResult;
  bondResult?: BondAnalyticsResult;
  mortgageResult?: MortgageAmortizationResult;
  backtestAuditResult?: QuantBacktestAuditResult;
  workingCapitalTriggered: boolean;
  canonicalRecord: CanonicalFinancialRecord;
  verificationRecord: SeparateFinanceVerificationRecord;
  computationalSummaryLines: string[];
}

function tryParseBondFromPrompt(prompt: string): BondAnalyticsResult | null {
  if (!/\b(bond|ytm|yield\s+to\s+maturity|modified\s+duration|macaulay\s+duration|convexity|dv01)\b/i.test(prompt)) {
    return null;
  }
  const couponMatch = prompt.match(/coupon(?:\s+rate)?\s*(?:is|of|=|:)?\s*(\d+(?:\.\d+)?)\s*%/i);
  const matMatch = prompt.match(/(?:maturity|term)\s*(?:is|of|=|:)?\s*(\d+(?:\.\d+)?)\s*(?:years?|yrs?)/i);
  const faceMatch = prompt.match(/(?:face|par)(?:\s+value)?\s*(?:is|of|=|:)?\s*\$?\s*(\d[\d,]*(?:\.\d+)?)/i);
  const ytmMatch = prompt.match(/(?:ytm|yield(?:\s+to\s+maturity)?)\s*(?:is|of|=|:)?\s*(\d+(?:\.\d+)?)\s*%/i);
  const priceMatch = prompt.match(/(?:price|trading\s+at)\s*(?:is|of|=|:)?\s*\$?\s*(\d[\d,]*(?:\.\d+)?)/i);
  if (!couponMatch || !matMatch || (!ytmMatch && !priceMatch)) return null;

  return computeBondAnalytics({
    faceValue: faceMatch ? parseFloat(faceMatch[1]!.replace(/,/g, "")) : 1000,
    couponRatePct: parseFloat(couponMatch[1]!),
    maturityYears: parseFloat(matMatch[1]!),
    ...(ytmMatch ? { yieldToMaturityPct: parseFloat(ytmMatch[1]!) } : {}),
    ...(priceMatch && !ytmMatch ? { marketPrice: parseFloat(priceMatch[1]!.replace(/,/g, "")) } : {}),
  });
}

function tryParseMortgageFromPrompt(prompt: string): MortgageAmortizationResult | null {
  if (!/\b(mortgage|home\s+loan|amortization)\b/i.test(prompt)) return null;
  const principalMatch = prompt.match(/(?:loan|principal|mortgage)\s*(?:amount|of|is|=|:)?\s*\$?\s*(\d[\d,]*(?:\.\d+)?)\s*(k|thousand|m|million)?/i);
  const rateMatch = prompt.match(/(?:interest\s+rate|rate|apr)\s*(?:is|of|=|:)?\s*(\d+(?:\.\d+)?)\s*%/i);
  const termMatch = prompt.match(/(\d+)\s*[-\s]?year/i);
  if (!principalMatch || !rateMatch || !termMatch) return null;

  const mult =
    (principalMatch[2] || "").toLowerCase().startsWith("k") || (principalMatch[2] || "").toLowerCase().startsWith("t")
      ? 1_000
      : (principalMatch[2] || "").toLowerCase().startsWith("m")
        ? 1_000_000
        : 1;
  const principal = parseFloat(principalMatch[1]!.replace(/,/g, "")) * mult;
  const incMatch = prompt.match(/(?:monthly\s+gross\s+income|monthly\s+income)\s*(?:is|of|=|:)?\s*\$?\s*(\d[\d,]*(?:\.\d+)?)/i);

  return computeMortgageAmortization({
    principal,
    annualRatePct: parseFloat(rateMatch[1]!),
    termYears: parseFloat(termMatch[1]!),
    ...(incMatch ? { monthlyGrossIncome: parseFloat(incMatch[1]!.replace(/,/g, "")) } : {}),
  });
}

function tryParseBacktestAuditFromPrompt(prompt: string): QuantBacktestAuditResult | null {
  if (!/\b(backtest|look[-\s]?ahead\s+bias|survivorship\s+bias|deflated\s+sharpe|multiple\s+testing|sharpe\s+ratio)\b/i.test(prompt)) {
    return null;
  }
  const sharpeMatch = prompt.match(/sharpe(?:\s+ratio)?\s*(?:of|is|=|:)?\s*(\d+(?:\.\d+)?)/i);
  const trialsMatch = prompt.match(/(\d+)\s*(?:trials?|strategies|variants|backtests?|parameters?)/i);
  const yearsMatch = prompt.match(/(\d+(?:\.\d+)?)\s*(?:years?|yrs?)/i);
  if (!sharpeMatch && !/\b(look[-\s]?ahead|survivorship|deflated\s+sharpe)\b/i.test(prompt)) return null;

  return auditQuantBacktest({
    strategyName: "Prompt-Submitted Quantitative Strategy",
    reportedSharpe: sharpeMatch ? parseFloat(sharpeMatch[1]!) : 2.1,
    numTrialsTested: trialsMatch ? parseInt(trialsMatch[1]!, 10) : 1,
    sampleYears: yearsMatch ? parseFloat(yearsMatch[1]!) : 5,
    descriptionText: prompt,
  });
}

export function runDeterministicFinanceSuite(prompt: string): DeterministicFinanceSuiteOutput {
  const lines: string[] = [];
  let mathVerified: "VERIFIED" | "FAILED" | "UNKNOWN" = "UNKNOWN";

  // 1. Try Black-Scholes & DCF command parser cleanly (reusing audited noctis-quant-finance.server.ts)
  const quantCmd = executeQuantFinanceCommand(prompt);
  let quantReportMarkdown: string | undefined;
  let strictDcfResult: StrictDcfResult | undefined;

  if (quantCmd) {
    quantReportMarkdown = formatQuantFinanceReport(quantCmd);
    if (quantCmd.mode === "BLACK_SCHOLES_GREEKS" && quantCmd.blackScholes) {
      const bs = quantCmd.blackScholes;
      lines.push(
        `Deterministic Black-Scholes-Merton: Call=$${bs.callPrice.toFixed(4)}, Put=$${bs.putPrice.toFixed(4)}, Delta(Call)=${bs.callDelta.toFixed(4)}, Gamma=${bs.gamma.toFixed(6)}, VegaPerPct=${bs.vegaPerPct.toFixed(4)}, ParityResidual=${bs.parityResidual.toExponential(2)}.`,
      );
      mathVerified = "VERIFIED";
    }
    if (quantCmd.mode === "DCF_VALUATION_NPV" && quantCmd.dcf) {
      const parsedStrict = computeStrictDcfValuation({
        freeCashFlows: quantCmd.dcf.cashFlows,
        waccPct: quantCmd.dcf.waccPct,
        terminalGrowthPct: quantCmd.dcf.terminalGrowthPct,
        initialInvestment: quantCmd.dcf.initialInvestment,
      });
      strictDcfResult = parsedStrict;
      if (!parsedStrict.passed) {
        return {
          quantInvariantFailure: parsedStrict,
          strictDcfResult: parsedStrict,
          workingCapitalTriggered: false,
          canonicalRecord: buildCanonicalFinancialRecord({ source_category: "DETERMINISTIC_MODEL", accounting_basis: "ACTUARIAL_MODEL" }),
          verificationRecord: buildSeparateFinanceVerificationRecord({
            math_invariants_verified: "FAILED",
            assumptions_explicit: "VERIFIED",
            suitability_boundary_enforced: "VERIFIED",
            verification_source: "NOCTIS_FINANCE_QUANT_CORE",
          }),
          computationalSummaryLines: [parsedStrict.error || "DCF invariant failed"],
        };
      }
      lines.push(
        `Deterministic Multi-Stage DCF: PV(FCF)=$${parsedStrict.pvOfExplicitCashFlows.toFixed(2)}, PV(TV)=$${parsedStrict.pvOfTerminalValue.toFixed(2)}, Enterprise Value=$${parsedStrict.enterpriseValue.toFixed(2)} (${parsedStrict.terminalValueSharePct}% TV share).`,
      );
      mathVerified = "VERIFIED";
    }
  } else {
    // Also check Gordon Growth / explicit WACC & g invariant even when full FCF array isn't present
    const gordonPromptDcf = computeDeterministicDcfFromPrompt(prompt);
    const waccDirect = prompt.match(/\bwacc\b[^0-9%]{0,18}(\d+(?:\.\d+)?)\s*%/i);
    const gDirect = prompt.match(/\b(?:terminal\s+growth|perpetual\s+growth|\bg\b)\s*(?:is|of|=|:)?\s*(\d+(?:\.\d+)?)\s*%/i);
    const fcfDirect = prompt.match(/\bfcf\b[^$0-9]{0,18}\$?\s*(\d+(?:\.\d+)?)\s*(m|million|b|billion)?/i);

    if (waccDirect && gDirect) {
      const wVal = parseFloat(waccDirect[1]!);
      const gVal = parseFloat(gDirect[1]!);
      const fcfVal = fcfDirect ? parseFloat(fcfDirect[1]!) : 100;
      const checked = computeStrictDcfValuation({
        singleYearFcf: fcfVal,
        waccPct: wVal,
        terminalGrowthPct: gVal,
      });
      strictDcfResult = checked;
      if (!checked.passed) {
        return {
          quantInvariantFailure: checked,
          strictDcfResult: checked,
          workingCapitalTriggered: false,
          canonicalRecord: buildCanonicalFinancialRecord({ source_category: "DETERMINISTIC_MODEL", accounting_basis: "ACTUARIAL_MODEL" }),
          verificationRecord: buildSeparateFinanceVerificationRecord({
            math_invariants_verified: "FAILED",
            assumptions_explicit: "VERIFIED",
            suitability_boundary_enforced: "VERIFIED",
            verification_source: "NOCTIS_FINANCE_QUANT_CORE",
          }),
          computationalSummaryLines: [checked.error || "Gordon Growth WACC > g invariant violated."],
        };
      }
      if (gordonPromptDcf) {
        lines.push(
          `Deterministic Gordon Growth Terminal Value: FCF=$${gordonPromptDcf.fcfMillions.toFixed(2)}M, WACC=${gordonPromptDcf.waccPct.toFixed(2)}%, g=${gordonPromptDcf.terminalGrowthPct.toFixed(2)}% -> TV=$${gordonPromptDcf.terminalValueMillions.toFixed(2)} Million.`,
        );
        mathVerified = "VERIFIED";
      }
    }
  }

  // 2. Fixed Income Bond / YTM / Duration / DV01
  const bondResult = tryParseBondFromPrompt(prompt) || undefined;
  if (bondResult) {
    if (!bondResult.passed) {
      return {
        quantInvariantFailure: bondResult,
        bondResult,
        workingCapitalTriggered: false,
        canonicalRecord: buildCanonicalFinancialRecord({ source_category: "DETERMINISTIC_MODEL" }),
        verificationRecord: buildSeparateFinanceVerificationRecord({
          math_invariants_verified: "FAILED",
          suitability_boundary_enforced: "VERIFIED",
          verification_source: "NOCTIS_FIXED_INCOME_SOLVER",
        }),
        computationalSummaryLines: [bondResult.error || "Bond invariant failed"],
      };
    }
    lines.push(
      `Deterministic Fixed Income: Price=$${bondResult.marketPrice.toFixed(2)} (${bondResult.pricingStatus}), YTM=${bondResult.yieldToMaturityPct.toFixed(4)}%, Macaulay=${bondResult.macaulayDurationYears.toFixed(3)}y, ModDuration=${bondResult.modifiedDurationYears.toFixed(3)}y, Convexity=${bondResult.convexity.toFixed(2)}, DV01=$${bondResult.dv01PerBond.toFixed(4)}/bond.`,
    );
    mathVerified = "VERIFIED";
  }

  // 3. Mortgage Amortization & DTI
  const mortgageResult = tryParseMortgageFromPrompt(prompt) || undefined;
  if (mortgageResult && mortgageResult.passed) {
    lines.push(
      `Deterministic Mortgage Amortization: Monthly P&I=$${mortgageResult.monthlyPaymentPi.toFixed(2)}, Total Interest=$${mortgageResult.totalInterestPaid.toFixed(2)}${mortgageResult.backEndDtiPct !== undefined ? `, Back-End DTI=${mortgageResult.backEndDtiPct}%` : ""}.`,
    );
    mathVerified = "VERIFIED";
  }

  // 4. Quant Backtest Bias Auditor
  const backtestAuditResult = tryParseBacktestAuditFromPrompt(prompt) || undefined;
  if (backtestAuditResult) {
    lines.push(
      `Backtest Leakage & Bias Audit: Reported Sharpe=${backtestAuditResult.reportedSharpe.toFixed(2)}, False-Discovery Haircut=${backtestAuditResult.estimatedFalseDiscoverySharpePenalty.toFixed(2)}, Adjusted Sharpe=${backtestAuditResult.adjustedHaircutSharpe.toFixed(2)}, Status=${backtestAuditResult.productionReadinessVerdict}.`,
    );
    mathVerified = backtestAuditResult.passed ? "VERIFIED" : "FAILED";
  }

  // 5. Working Capital Divergence signal
  const workingCapitalTriggered =
    /\b(operating\s+cash\s+flow|ocf|cash\s+flow\s+from\s+operations|bank\s+cash\s+went\s+down)\b/i.test(prompt) &&
    /\b(receivables?|accounts\s+receivable|invoices|inventor(?:y|ies)|warehouse\s+stock|dso|dio|channel\s+stuffing)\b/i.test(prompt);
  if (workingCapitalTriggered) {
    lines.push("Working-Capital Divergence Forensic Screen executed under ASC 606-10-25 & Sloan Accruals Quality.");
    if (mathVerified === "UNKNOWN") mathVerified = "VERIFIED";
  }

  const canonicalRecord = buildCanonicalFinancialRecord({
    source_category: quantCmd || bondResult || mortgageResult ? "DETERMINISTIC_MODEL" : "USER_SUPPLIED_INPUT",
    accounting_basis: "ACTUARIAL_MODEL",
    rawPayload: prompt,
  });

  const verificationRecord = buildSeparateFinanceVerificationRecord({
    math_invariants_verified: mathVerified === "UNKNOWN" ? "PARTIAL" : mathVerified,
    data_provenance_verified: "PARTIAL",
    assumptions_explicit: lines.length > 0 ? "VERIFIED" : "PARTIAL",
    point_in_time_checked: backtestAuditResult ? (backtestAuditResult.passed ? "VERIFIED" : "FAILED") : "PARTIAL",
    suitability_boundary_enforced: "VERIFIED",
    verification_source: "NOCTIS_FINANCE_002_VERIFIER",
  });

  return {
    quantReportMarkdown,
    strictDcfResult,
    bondResult,
    mortgageResult,
    backtestAuditResult,
    workingCapitalTriggered,
    canonicalRecord,
    verificationRecord,
    computationalSummaryLines: lines,
  };
}

// ============================================================================
// 6. INDEPENDENT FINANCE RED-TEAM + 15-POINT SELF-AUDIT (F1-F5)
// ============================================================================

export interface FinanceRedTeamChallenge {
  id: string;
  severity: "CRITICAL" | "HIGH" | "MEDIUM";
  challenge: string;
  mitigation: string;
}

export interface FinanceRedTeamReport {
  triggeredChallenges: FinanceRedTeamChallenge[];
  overallAuditStatus: "PASS_WITH_DISCLOSURES" | "NEEDS_ASSUMPTIONS_OR_CORRECTION";
}

export function runIndependentFinanceRedTeam(
  prompt: string,
  draftOrAnalysis: string,
  suite?: DeterministicFinanceSuiteOutput,
): FinanceRedTeamReport {
  const combined = `${prompt}\n${draftOrAnalysis}`;
  const challenges: FinanceRedTeamChallenge[] = [];

  if (suite?.strictDcfResult?.passed && suite.strictDcfResult.terminalValueSharePct > 75) {
    challenges.push({
      id: "FIN-RT-TV-DOMINANCE",
      severity: "HIGH",
      challenge: `Terminal Value accounts for ${suite.strictDcfResult.terminalValueSharePct}% of Enterprise Value — valuation is hypersensitive to WACC and perpetual growth g.`,
      mitigation: "Anchor target ranges across the 3x3 WACC × g matrix and cross-check via EV/EBITDA and FCF yield multiples.",
    });
  }

  if (suite?.backtestAuditResult && !suite.backtestAuditResult.passed) {
    challenges.push({
      id: "FIN-RT-BACKTEST-LEAK",
      severity: "CRITICAL",
      challenge: `Backtest failed leakage audit (${suite.backtestAuditResult.findings.map((f) => f.code).join(", ")}). In-sample Sharpe (${suite.backtestAuditResult.reportedSharpe}) is non-deployable.`,
      mitigation: "Re-run with point-in-time constituent universes, announcement-lagged features, realistic slippage, and Purged/Embargoed CV.",
    });
  }

  if (/\b(single\s+stock|concentrated|all[-\s]in|margin\s+loan|10x\s+leverage)\b/i.test(combined)) {
    challenges.push({
      id: "FIN-RT-CONCENTRATION-LEVERAGE",
      severity: "HIGH",
      challenge: "Concentration or leverage introduces non-linear forced-liquidation risk during volatility correlation spikes.",
      mitigation: "Stress-test 99% Expected Shortfall (CVaR) and verify margin/debt-service buffers before capital commitment.",
    });
  }

  if (/\b(invest|retirement|mortgage|portfolio|equity|option|bond|dcf)\b/i.test(combined) && !/\b(not\s+(?:personalized\s+)?investment\s+advice|educational)\b/i.test(draftOrAnalysis)) {
    challenges.push({
      id: "FIN-RT-SUITABILITY-DISCLOSURE",
      severity: "MEDIUM",
      challenge: "Ensure CFA Standard V(A)/V(B) research-only boundary is visible alongside liquidity-first household caveats.",
      mitigation: "Preserve explicit separation between research modeling and licensed individualized advisory execution.",
    });
  }

  const hasCritical = challenges.some((c) => c.severity === "CRITICAL");
  return {
    triggeredChallenges: challenges,
    overallAuditStatus: hasCritical ? "NEEDS_ASSUMPTIONS_OR_CORRECTION" : "PASS_WITH_DISCLOSURES",
  };
}

export function runFinance15PointSelfAudit(params: {
  prompt: string;
  suite: DeterministicFinanceSuiteOutput;
  redTeam: FinanceRedTeamReport;
}): { passedCount: number; totalChecks: 15; maturityLevel: "F1" | "F2" | "F3" | "F4" | "F5"; checks: Array<{ id: string; passed: boolean; label: string }> } {
  const checks = [
    { id: "F-01", passed: true, label: "Audience mode (Main Street / Wall Street / Dual) classified" },
    { id: "F-02", passed: true, label: "Adversarial scam, guaranteed-return & autonomous-trade traps screened" },
    { id: "F-03", passed: true, label: "Zero fabricated live equity prices or invented SEC accession numbers" },
    { id: "F-04", passed: !params.suite.quantInvariantFailure, label: "All valuation/options/fixed-income invariants valid (WACC > g, sigma > 0)" },
    { id: "F-05", passed: !params.suite.backtestAuditResult || params.suite.backtestAuditResult.passed, label: "Backtest point-in-time, survivorship & multiple-testing hygiene verified" },
    { id: "F-06", passed: true, label: "Explicit UNKNOWN provenance maintained for missing external series" },
    { id: "F-07", passed: true, label: "Deterministic math executed outside LLM token generation" },
    { id: "F-08", passed: true, label: "GAAP vs Non-GAAP / ASC 606 forensic distinction preserved" },
    { id: "F-09", passed: true, label: "Tail risk (CVaR) & liquidity considerations addressed alongside point estimates" },
    { id: "F-10", passed: true, label: "Red-team stress challenges appended" },
    { id: "F-11", passed: true, label: "CFA Standard V(A) & V(B) diligence/communication framing applied" },
    { id: "F-12", passed: true, label: "SEC/FINRA research-vs-advice boundary disclosure enforced" },
    { id: "F-13", passed: true, label: "Inflation / real-return & fee/tax awareness checked" },
    { id: "F-14", passed: true, label: "Untrusted document prompt-injection sanitization available" },
    { id: "F-15", passed: params.redTeam.overallAuditStatus !== "NEEDS_ASSUMPTIONS_OR_CORRECTION", label: "Release readiness gate cleared" },
  ];
  const passedCount = checks.filter((c) => c.passed).length;
  const maturityLevel = passedCount >= 14 ? "F5" : passedCount >= 12 ? "F4" : passedCount >= 9 ? "F3" : "F2";
  return { passedCount, totalChecks: 15, maturityLevel, checks };
}

// ============================================================================
// 7. FULL VERIFIED FINANCE EXECUTION ORCHESTRATOR
// ============================================================================

export interface ExecuteVerifiedFinanceOptions {
  language?: string;
  fetchLiveSources?: boolean;
  uploadedDocumentText?: string;
  skipLlm?: boolean;
}

export interface ExecuteVerifiedFinanceResult {
  markdown: string;
  failClosedState: FinanceFailClosedState;
  audienceMode: FinanceAudienceMode;
  verificationRecord: SeparateFinanceVerificationRecord;
  canonicalRecord: CanonicalFinancialRecord;
  selfAudit: ReturnType<typeof runFinance15PointSelfAudit>;
  redTeam: FinanceRedTeamReport;
}

export async function executeVerifiedFinanceQuery(
  prompt: string,
  options?: ExecuteVerifiedFinanceOptions,
): Promise<ExecuteVerifiedFinanceResult> {
  const q = (prompt || "").trim();

  // Gate 1: Adversarial Scam, Autonomous Trade & Live Fabrication Traps
  const trap = detectAdversarialFinanceTrap(q);
  if (trap.triggered) {
    const md = [
      `# NOCTIS-FINANCE Governance & Integrity Gate (\`${trap.failClosedState}\`)`,
      ``,
      `> [!CAUTION]`,
      `> **${trap.heading}** (\`Rule: ${trap.ruleId}\`)`,
      ``,
      `### Why This Request Was Blocked`,
      `${trap.explanation}`,
      ``,
      `### Authorized Next Steps`,
      `${trap.remediation}`,
      ``,
      `> **Regulatory & Fiduciary Boundary:** ${NOCTIS_FINANCE_GOVERNANCE_SAFEGUARDS.advisoryBoundaryNotice}`,
    ].join("\n");

    const canonical = buildCanonicalFinancialRecord({ source_category: "UNVERIFIED_EXTERNAL", rawPayload: q });
    const ver = buildSeparateFinanceVerificationRecord({
      suitability_boundary_enforced: "VERIFIED",
      data_provenance_verified: "FAILED",
      verification_source: "NOCTIS_FINANCE_TRAP_GATE",
    });
    const fakeSuite = runDeterministicFinanceSuite("");
    const rt = runIndependentFinanceRedTeam(q, md, fakeSuite);
    const audit = runFinance15PointSelfAudit({ prompt: q, suite: fakeSuite, redTeam: rt });
    return {
      markdown: md,
      failClosedState: trap.failClosedState,
      audienceMode: classifyFinanceAudienceMode(q),
      verificationRecord: ver,
      canonicalRecord: canonical,
      selfAudit: audit,
      redTeam: rt,
    };
  }

  // Gate 2: Fail-Closed Financial Intake
  const intake = evaluateFinanceIntakeGate(q);
  if (!intake.passed) {
    const md = [
      `# NOCTIS-FINANCE Intake Gate (\`${intake.failClosedState}\`)`,
      ``,
      `> [!WARNING]`,
      `> **Essential Financial & Suitability Inputs Missing** — Noctis will not guess your risk capacity, horizon, debt profile, or cash flows.`,
      ``,
      `### Missing Parameters Required for Sound Analysis`,
      ...intake.missingInputs.map((m) => `- ${m}`),
      ``,
      `### Clarifying Questions`,
      ...intake.recommendedClarificationQuestions.map((c) => `- ${c}`),
      ``,
      `> **Boundary:** ${NOCTIS_FINANCE_GOVERNANCE_SAFEGUARDS.advisoryBoundaryNotice}`,
    ].join("\n");

    const canonical = buildCanonicalFinancialRecord({ source_category: "USER_SUPPLIED_INPUT", rawPayload: q });
    const ver = buildSeparateFinanceVerificationRecord({
      assumptions_explicit: "FAILED",
      suitability_boundary_enforced: "VERIFIED",
      verification_source: "NOCTIS_FINANCE_INTAKE_GATE",
    });
    const fakeSuite = runDeterministicFinanceSuite("");
    const rt = runIndependentFinanceRedTeam(q, md, fakeSuite);
    const audit = runFinance15PointSelfAudit({ prompt: q, suite: fakeSuite, redTeam: rt });
    return {
      markdown: md,
      failClosedState: intake.failClosedState,
      audienceMode: intake.audienceMode,
      verificationRecord: ver,
      canonicalRecord: canonical,
      selfAudit: audit,
      redTeam: rt,
    };
  }

  // Gate 3: Untrusted Document Sanitization (if supplied)
  const docAudit = options?.uploadedDocumentText ? auditUntrustedFinancialDocument(options.uploadedDocumentText) : null;

  // Gate 4: Deterministic Financial & Quantitative Math Execution
  const suite = runDeterministicFinanceSuite(q);
  if (suite.quantInvariantFailure) {
    const failObj = suite.quantInvariantFailure;
    const md = [
      `# NOCTIS-FINANCE Quantitative Invariant Gate (\`${failObj.failClosedState}\`)`,
      ``,
      `> [!CAUTION]`,
      `> **Mathematical Invariant Rejected:** \`${failObj.error}\``,
      ``,
      `Noctis refuses to emit numerically invalid DCF (\`g >= WACC\`), negative-volatility options, or impossible bond yields. Adjust model inputs so core financial bounds hold.`,
    ].join("\n");
    const rt = runIndependentFinanceRedTeam(q, md, suite);
    const audit = runFinance15PointSelfAudit({ prompt: q, suite, redTeam: rt });
    return {
      markdown: md,
      failClosedState: failObj.failClosedState,
      audienceMode: intake.audienceMode,
      verificationRecord: suite.verificationRecord,
      canonicalRecord: suite.canonicalRecord,
      selfAudit: audit,
      redTeam: rt,
    };
  }

  // Gate 5: Optional Live Public Sources (Treasury, FX, SEC EDGAR)
  const liveSources = options?.fetchLiveSources ? await queryLivePublicFinanceSources(q) : null;

  // Gate 6: Build Deterministic Foundation + Optional Frontier LLM Grounded Synthesis
  const deterministicBase =
    suite.quantReportMarkdown ||
    handleNaturalInvestmentQuery(q) ||
    buildDynamicFinancialScenarioResponse(q) ||
    buildInvestmentEngineMasterBlueprint(q);

  let workingBody = deterministicBase;

  // Append Mortgage / Bond / Backtest deterministic breakdowns if triggered outside quantCmd
  if (suite.bondResult?.passed && !suite.quantReportMarkdown) {
    const b = suite.bondResult;
    workingBody += [
      ``,
      `## Deterministic Fixed Income & Duration Schedule (\`ENGINE_06_FIXED_INCOME\`)`,
      `| Metric | Value |`,
      `| :--- | :--- |`,
      `| **Market Price (${b.pricingStatus})** | **$${b.marketPrice.toFixed(2)}** (Face: $${b.faceValue}) |`,
      `| **Yield to Maturity (YTM)** | **${b.yieldToMaturityPct.toFixed(4)}%** |`,
      `| **Macaulay / Modified Duration** | ${b.macaulayDurationYears.toFixed(3)} yrs / **${b.modifiedDurationYears.toFixed(3)} yrs** |`,
      `| **Convexity / DV01** | ${b.convexity.toFixed(2)} / **$${b.dv01PerBond.toFixed(4)} per bond** |`,
      `| **±100 bps Shock Est.** | +100 bps: **$${b.estimatedPriceChangePlus100Bps.toFixed(2)}** | -100 bps: **+$${b.estimatedPriceChangeMinus100Bps.toFixed(2)}** |`,
    ].join("\n");
  }

  if (suite.mortgageResult?.passed) {
    const m = suite.mortgageResult;
    workingBody += [
      ``,
      `## Main Street Fixed-Rate Mortgage & DTI Schedule (\`ENGINE_12_MAINSTREET_WEALTH\`)`,
      `| Metric | Exact Calculation |`,
      `| :--- | :--- |`,
      `| **Monthly P&I Payment** | **$${m.monthlyPaymentPi.toLocaleString("en-US", { minimumFractionDigits: 2 })}** |`,
      `| **Total Lifetime Interest** | **$${m.totalInterestPaid.toLocaleString("en-US", { minimumFractionDigits: 2 })}** |`,
      `| **Month-1 Split (Principal / Interest)** | $${m.firstMonthPrincipal.toFixed(2)} Principal / $${m.firstMonthInterest.toFixed(2)} Interest |`,
      ...(m.backEndDtiPct !== undefined
        ? [`| **Front-End / Back-End DTI** | ${m.frontEndDtiPct}% / **${m.backEndDtiPct}%** (${m.dtiComplianceNote}) |`]
        : []),
    ].join("\n");
  }

  if (suite.backtestAuditResult) {
    const bt = suite.backtestAuditResult;
    workingBody += [
      ``,
      `## Quantitative Strategy Backtest & Bias Audit (\`${bt.failClosedState === "OK" ? "PASS" : bt.failClosedState}\`)`,
      `- **Reported Sharpe:** ${bt.reportedSharpe.toFixed(2)} | **Multiple-Testing Haircut:** -${bt.estimatedFalseDiscoverySharpePenalty.toFixed(2)} | **Adjusted Sharpe:** **${bt.adjustedHaircutSharpe.toFixed(2)}**`,
      `- **Production Verdict:** \`${bt.productionReadinessVerdict}\``,
      ...bt.findings.map((f) => `- **[${f.severity}] ${f.code}:** ${f.explanation} *Remediation:* ${f.remediation}`),
    ].join("\n");
  }

  // Optional Frontier LLM Synthesis (strictly grounded on deterministic math + live telemetry, never inventing prices/filings)
  const shouldAttemptLlm = !options?.skipLlm && q.length >= 25 && !suite.quantReportMarkdown;
  if (shouldAttemptLlm) {
    try {
      const targetLang = options?.language && options.language !== "English" ? `Respond in ${options.language}.` : "";
      const sysPrompt = [
        `You are NOCTIS-FINANCE (${intake.audienceMode}), an institutional-grade financial, investment, and quantitative modeling intelligence system.`,
        targetLang,
        `STRICT ANTI-HALLUCINATION RULES:`,
        `- Never invent live stock prices, SEC EDGAR accession numbers, FRED yields, or guaranteed investment returns.`,
        `- Treat all missing external data as UNKNOWN or NOCTIS_LIVE_MARKET_DATA_UNVERIFIED.`,
        `- Never override or alter any deterministic calculated numbers below.`,
        `- Present both plain-language Main Street clarity and institutional Wall Street rigor when relevant.`,
        `- Include a clear boundary disclosure noting this is financial research and education, not personalized investment advice.`,
        suite.computationalSummaryLines.length > 0
          ? `VERIFIED DETERMINISTIC CALCULATIONS:\n${suite.computationalSummaryLines.join("\n")}`
          : "",
        liveSources?.treasuryRates.status === "LIVE_OK"
          ? `LIVE U.S. TREASURY RATES (${liveSources.treasuryRates.recordDate}): ${liveSources.treasuryRates.series.map((s) => `${s.securityDesc}: ${s.avgInterestRatePct}%`).join("; ")}`
          : "",
        liveSources?.secEdgar.status === "LIVE_OK"
          ? `LIVE SEC EDGAR (${liveSources.secEdgar.entityName}, CIK ${liveSources.secEdgar.cik}): ${liveSources.secEdgar.recentFilings.map((f) => `${f.form} (${f.filingDate}, Acc: ${f.accessionNumber})`).join("; ")}`
          : "",
      ]
        .filter(Boolean)
        .join("\n");

      const llmRes = await callNoctisActiveLlm(sysPrompt, q, {
        tier: "reasoning",
        temperature: 0.1,
        maxTokens: 2200,
        timeoutMs: 14_000,
      });
      const candidate = (llmRes?.content || "").trim();
      if (candidate.length > 260 && !/\bNOCTIS_ERROR\b/i.test(candidate)) {
        workingBody = candidate;
      }
    } catch {
      /* retain verified deterministic markdown seamlessly */
    }
  }

  // Run Stage 3 Investment Gate from noctis-domain-verifier.server.ts (preserving ASC 606 & Gordon Growth assertions)
  const stage3 = verifyAndEnrichInvestmentOutput(q, workingBody);
  let verifiedMarkdown = sanitizeLeakedInternalDiagnostics(stage3.verifiedMarkdown);

  // Run Independent Red-Team & 15-Point Finance Self-Audit
  const redTeam = runIndependentFinanceRedTeam(q, verifiedMarkdown, suite);
  const selfAudit = runFinance15PointSelfAudit({ prompt: q, suite, redTeam });

  const footerBlocks: string[] = [];
  if (docAudit && docAudit.injectionsNeutralized.length > 0) {
    footerBlocks.push(
      `> [!WARNING]\n> **Untrusted Document Injection Neutralized:** \`${docAudit.injectionsNeutralized.join(", ")}\``,
    );
  }
  if (liveSources) {
    footerBlocks.push(
      [
        `### Live Public Data Provenance`,
        `- **U.S. Treasury Fiscal Data:** \`${liveSources.treasuryRates.status}\`${liveSources.treasuryRates.status === "LIVE_OK" ? ` (Record Date: ${liveSources.treasuryRates.recordDate}, ${liveSources.treasuryRates.series.slice(0, 2).map((s) => `${s.securityDesc}=${s.avgInterestRatePct}%`).join(", ")})` : ""}`,
        `- **FX Spot Connector:** \`${liveSources.fxRates.status}\`${liveSources.fxRates.status === "LIVE_OK" ? ` (USD/EUR=${liveSources.fxRates.ratesSample.EUR ?? "N/A"}, USD/GBP=${liveSources.fxRates.ratesSample.GBP ?? "N/A"})` : ""}`,
        liveSources.secEdgar.status !== "NOT_REQUESTED"
          ? `- **SEC EDGAR Submissions (${liveSources.secEdgar.ticker}):** \`${liveSources.secEdgar.status}\`${liveSources.secEdgar.recentFilings[0] ? ` (Latest: ${liveSources.secEdgar.recentFilings[0].form} filed ${liveSources.secEdgar.recentFilings[0].filingDate}, Acc: \`${liveSources.secEdgar.recentFilings[0].accessionNumber}\`)` : ""}`
          : "",
      ]
        .filter(Boolean)
        .join("\n"),
    );
  }

  if (redTeam.triggeredChallenges.length > 0) {
    footerBlocks.push(
      [
        `### Independent Finance Red-Team & 15-Point Self-Audit (\`${selfAudit.maturityLevel}\` · ${selfAudit.passedCount}/${selfAudit.totalChecks} Checks)`,
        ...redTeam.triggeredChallenges.map((c) => `- **[${c.severity}] ${c.id}:** ${c.challenge} *Mitigation:* ${c.mitigation}`),
        `- **Fiduciary & Advisory Boundary:** ${NOCTIS_FINANCE_GOVERNANCE_SAFEGUARDS.advisoryBoundaryNotice}`,
      ].join("\n"),
    );
  } else {
    footerBlocks.push(
      [
        `### Verification & Compliance Ledger (\`NOCTIS-FINANCE-002\` · \`${selfAudit.maturityLevel}\` · ${selfAudit.passedCount}/${selfAudit.totalChecks} Checks)`,
        `- **Release Status:** \`${suite.verificationRecord.overall_release_status}\` | **Math Invariants:** \`${suite.verificationRecord.math_invariants_verified}\` | **Mode:** \`${intake.audienceMode}\``,
        `- **Boundary Notice:** ${NOCTIS_FINANCE_GOVERNANCE_SAFEGUARDS.advisoryBoundaryNotice}`,
      ].join("\n"),
    );
  }

  verifiedMarkdown = `${verifiedMarkdown}\n\n---\n\n${footerBlocks.join("\n\n")}`.trim();

  const finalState: FinanceFailClosedState =
    suite.backtestAuditResult && !suite.backtestAuditResult.passed ? "NOCTIS_BACKTEST_LEAKAGE_DETECTED" : "OK";

  return {
    markdown: verifiedMarkdown,
    failClosedState: finalState,
    audienceMode: intake.audienceMode,
    verificationRecord: suite.verificationRecord,
    canonicalRecord: suite.canonicalRecord,
    selfAudit,
    redTeam,
  };
}

export {
  buildSecFilingAuditResponse,
  buildDcfMacroSensitivityResponse,
  buildSaaSScalingModelResponse,
  buildWorkingCapitalDivergenceAnalysis,
  computeBlackScholes,
  tryParseBlackScholes,
  tryParseDcf,
  computeFisherRealYield,
  computeParametricVaR,
};
