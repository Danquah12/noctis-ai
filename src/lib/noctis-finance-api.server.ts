/**
 * Noctis Finance API Gateway (/api/finance/v1/*)
 * Exposes 22+ versioned REST endpoints across Main Street, Wall Street, Quant Risk & Governance:
 *   GET    /api/finance/v1/health
 *   GET    /api/finance/v1/coverage
 *   POST   /api/finance/v1/intake
 *   POST   /api/finance/v1/dcf
 *   POST   /api/finance/v1/options/bsm
 *   POST   /api/finance/v1/fixed-income/bond
 *   POST   /api/finance/v1/wacc-capm
 *   POST   /api/finance/v1/capital-budgeting
 *   POST   /api/finance/v1/lbo
 *   POST   /api/finance/v1/portfolio/optimize
 *   POST   /api/finance/v1/risk/var
 *   POST   /api/finance/v1/quant/backtest-audit
 *   POST   /api/finance/v1/mainstreet/plan
 *   POST   /api/finance/v1/forensics/working-capital
 *   GET|POST /api/finance/v1/markets/live
 *   POST   /api/finance/v1/documents/audit
 *   POST   /api/finance/v1/verify
 *   POST   /api/finance/v1/red-team
 *   POST   /api/finance/v1/analyze
 *   POST   /api/finance/v1/portfolios
 *   GET    /api/finance/v1/portfolios/:id
 *   POST   /api/finance/v1/portfolios/:id/approve
 *   DELETE /api/finance/v1/portfolios/:id
 */

import { computeFisherRealYield, computeParametricVaR } from "./noctis-global-markets.server.ts";
import { parseWorkingCapitalDivergenceMetrics, buildWorkingCapitalDivergenceAnalysis } from "./noctis-investment-engine.ts";
import { computeBlackScholes } from "./noctis-quant-finance.server.ts";
import { calculateMarkowitzTangencyPortfolio, calculateMonteCarloVaR } from "./noctis-quant-risk.ts";
import {
  auditQuantBacktest,
  compareDebtAvalancheVsSnowball,
  computeBondAnalytics,
  computeCapitalBudgeting,
  computeCapmAndWacc,
  computeLboQuickModel,
  computeMortgageAmortization,
  computeRealEstatePropertyMetrics,
  computeRetirementAndEmergencyPlan,
  computeStrictDcfValuation,
} from "./noctis-finance-quant-core.ts";
import {
  approveFinanceWorkspaceReview,
  buildCanonicalFinancialRecord,
  buildSeparateFinanceVerificationRecord,
  createFinancePortfolioWorkspace,
  deleteFinancePortfolioWithIsolation,
  getFinancePortfolioWithIsolation,
  listRecentFinanceAuditEvents,
  NOCTIS_FINANCE_15_ENGINES,
  NOCTIS_FINANCE_16_SCHEMAS,
  NOCTIS_FINANCE_16_SCHEMA_DDL_SQL,
  NOCTIS_FINANCE_GOVERNANCE_SAFEGUARDS,
} from "./noctis-finance-schema.server.ts";
import {
  auditUntrustedFinancialDocument,
  detectAdversarialFinanceTrap,
  evaluateFinanceIntakeGate,
  executeVerifiedFinanceQuery,
  queryLivePublicFinanceSources,
  runDeterministicFinanceSuite,
  runFinance15PointSelfAudit,
  runIndependentFinanceRedTeam,
} from "./noctis-finance-verifier.server.ts";

import {
  authorizeDomainApiRequest,
  getCorsHeadersForRequest,
} from "./noctis-billing-auth.server.ts";

const CORS_HEADERS: Record<string, string> = {
  "cache-control": "no-store",
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, DELETE, OPTIONS",
  "access-control-allow-headers": "content-type, authorization, x-tenant-id",
};

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      ...CORS_HEADERS,
    },
  });
}

async function readJsonBody(request: Request): Promise<Record<string, unknown>> {
  try {
    const parsed = (await request.json()) as unknown;
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

export async function handleNoctisFinanceApiRequest(request: Request, splatPath: string): Promise<Response> {
  if (request.method.toUpperCase() === "OPTIONS") {
    return new Response(null, { status: 204, headers: getCorsHeadersForRequest(request, "GET, POST, DELETE, OPTIONS", true) });
  }

  const clean = (splatPath || "").replace(/^\/+|\/+$/g, "");
  const segments = clean ? clean.split("/").filter(Boolean) : [];
  const version = segments[0] === "v1" ? "v1" : "v1";
  const routeSegments = segments[0] === "v1" ? segments.slice(1) : segments;
  const routeKey = routeSegments.join("/");
  const method = request.method.toUpperCase();
  const isPublicRead = method === "GET" && (routeKey === "" || routeKey === "health" || routeKey === "coverage");
  const authGate = await authorizeDomainApiRequest(request, {
    quotaKind: method === "POST" ? "query" : undefined,
    allowPublicReadCors: isPublicRead,
    scope: "finance",
  });
  if (!authGate.ok) {
    return new Response(
      JSON.stringify({ status: "error", error: authGate.error, upgradeUrl: authGate.status === 402 ? "/pricing" : undefined }),
      { status: authGate.status, headers: { "content-type": "application/json; charset=utf-8", ...authGate.corsHeaders, ...authGate.rateLimitHeaders } },
    );
  }
  const resp = await dispatchNoctisFinanceApiRequest(request, clean, version, routeSegments, routeKey, method, authGate.effectiveTenantId);
  const merged = new Headers(resp.headers);
  for (const [k, v] of Object.entries(authGate.corsHeaders)) merged.set(k, v);
  return new Response(resp.body, { status: resp.status, statusText: resp.statusText, headers: merged });
}

async function dispatchNoctisFinanceApiRequest(
  request: Request,
  clean: string,
  version: string,
  routeSegments: string[],
  routeKey: string,
  method: string,
  tenantId: string,
): Promise<Response> {

  // --------------------------------------------------------------------------
  // GET /api/finance/v1/health
  // --------------------------------------------------------------------------
  if (method === "GET" && (routeKey === "" || routeKey === "health")) {
    return jsonResponse({
      status: "ok",
      service: "NOCTIS-FINANCE",
      apiVersion: version,
      enginesCount: NOCTIS_FINANCE_15_ENGINES.length,
      schemasCount: NOCTIS_FINANCE_16_SCHEMAS.length,
      failClosedGates: [
        "NOCTIS_FINANCE_INTAKE_INCOMPLETE",
        "NOCTIS_LIVE_MARKET_DATA_UNVERIFIED",
        "NOCTIS_QUANT_INVARIANT_FAILED",
        "NOCTIS_BACKTEST_LEAKAGE_DETECTED",
        "NOCTIS_SUITABILITY_GATE_TRIGGERED",
        "NOCTIS_AUTONOMOUS_EXECUTION_BLOCKED",
      ],
      governanceNotice: NOCTIS_FINANCE_GOVERNANCE_SAFEGUARDS.advisoryBoundaryNotice,
    });
  }

  // --------------------------------------------------------------------------
  // GET /api/finance/v1/coverage
  // --------------------------------------------------------------------------
  if (method === "GET" && routeKey === "coverage") {
    return jsonResponse({
      status: "ok",
      engines: NOCTIS_FINANCE_15_ENGINES,
      postgresSchemas: NOCTIS_FINANCE_16_SCHEMAS,
      ddlLineCount: NOCTIS_FINANCE_16_SCHEMA_DDL_SQL.split("\n").length,
      governanceSafeguards: NOCTIS_FINANCE_GOVERNANCE_SAFEGUARDS,
    });
  }

  // --------------------------------------------------------------------------
  // POST /api/finance/v1/intake
  // --------------------------------------------------------------------------
  if (method === "POST" && routeKey === "intake") {
    const body = await readJsonBody(request);
    const prompt = String(body.prompt || body.question || body.query || "");
    const trap = detectAdversarialFinanceTrap(prompt);
    const intake = evaluateFinanceIntakeGate(prompt);
    return jsonResponse({
      status: trap.triggered || !intake.passed ? "FAIL_CLOSED" : "ok",
      trap,
      intake,
    });
  }

  // --------------------------------------------------------------------------
  // POST /api/finance/v1/dcf
  // --------------------------------------------------------------------------
  if (method === "POST" && routeKey === "dcf") {
    const body = await readJsonBody(request);
    const freeCashFlows = Array.isArray(body.freeCashFlows)
      ? body.freeCashFlows.map((x) => Number(x)).filter(Number.isFinite)
      : undefined;
    const singleYearFcf = typeof body.singleYearFcf === "number" ? body.singleYearFcf : undefined;
    const waccPct = Number(body.waccPct);
    const terminalGrowthPct = Number(body.terminalGrowthPct);
    const result = computeStrictDcfValuation({
      freeCashFlows,
      singleYearFcf,
      waccPct,
      terminalGrowthPct,
      netDebt: typeof body.netDebt === "number" ? body.netDebt : 0,
      dilutedShares: typeof body.dilutedShares === "number" ? body.dilutedShares : undefined,
      initialInvestment: typeof body.initialInvestment === "number" ? body.initialInvestment : undefined,
    });
    return jsonResponse(result, result.passed ? 200 : 422);
  }

  // --------------------------------------------------------------------------
  // POST /api/finance/v1/options/bsm
  // --------------------------------------------------------------------------
  if (method === "POST" && routeKey === "options/bsm") {
    const body = await readJsonBody(request);
    const S = Number(body.spotPrice ?? body.S);
    const K = Number(body.strikePrice ?? body.K);
    const T = Number(body.maturityYears ?? body.T);
    const r = Number(body.riskFreeRateDecimal ?? body.r ?? 0.05);
    const sigma = Number(body.volatilityDecimal ?? body.sigma);
    const q = Number(body.dividendYieldDecimal ?? body.q ?? 0);

    if (![S, K, T, r, sigma, q].every(Number.isFinite) || S <= 0 || K <= 0 || T <= 0 || sigma <= 0) {
      return jsonResponse(
        {
          passed: false,
          failClosedState: "NOCTIS_QUANT_INVARIANT_FAILED",
          error: "Black-Scholes invariants require finite strictly positive S, K, T, and sigma.",
        },
        422,
      );
    }
    const res = computeBlackScholes(S, K, T, r, sigma, q);
    return jsonResponse({ passed: true, failClosedState: "OK", ...res });
  }

  // --------------------------------------------------------------------------
  // POST /api/finance/v1/fixed-income/bond
  // --------------------------------------------------------------------------
  if (method === "POST" && routeKey === "fixed-income/bond") {
    const body = await readJsonBody(request);
    const result = computeBondAnalytics({
      faceValue: typeof body.faceValue === "number" ? body.faceValue : 1000,
      couponRatePct: Number(body.couponRatePct),
      maturityYears: Number(body.maturityYears),
      frequency: ([1, 2, 4, 12].includes(Number(body.frequency)) ? Number(body.frequency) : 2) as 1 | 2 | 4 | 12,
      yieldToMaturityPct: typeof body.yieldToMaturityPct === "number" ? body.yieldToMaturityPct : undefined,
      marketPrice: typeof body.marketPrice === "number" ? body.marketPrice : undefined,
    });
    return jsonResponse(result, result.passed ? 200 : 422);
  }

  // --------------------------------------------------------------------------
  // POST /api/finance/v1/wacc-capm
  // --------------------------------------------------------------------------
  if (method === "POST" && routeKey === "wacc-capm") {
    const body = await readJsonBody(request);
    const result = computeCapmAndWacc({
      riskFreeRatePct: Number(body.riskFreeRatePct),
      beta: Number(body.beta),
      equityRiskPremiumPct: Number(body.equityRiskPremiumPct ?? 5.5),
      sizeOrCountryPremiumPct: typeof body.sizeOrCountryPremiumPct === "number" ? body.sizeOrCountryPremiumPct : 0,
      preTaxCostOfDebtPct: Number(body.preTaxCostOfDebtPct),
      taxRatePct: Number(body.taxRatePct ?? 21),
      equityValue: typeof body.equityValue === "number" ? body.equityValue : undefined,
      debtValue: typeof body.debtValue === "number" ? body.debtValue : undefined,
      equityWeightPct: typeof body.equityWeightPct === "number" ? body.equityWeightPct : undefined,
    });
    return jsonResponse(result, result.passed ? 200 : 422);
  }

  // --------------------------------------------------------------------------
  // POST /api/finance/v1/capital-budgeting
  // --------------------------------------------------------------------------
  if (method === "POST" && routeKey === "capital-budgeting") {
    const body = await readJsonBody(request);
    const cashFlows = Array.isArray(body.cashFlows) ? body.cashFlows.map((x) => Number(x)).filter(Number.isFinite) : [];
    const result = computeCapitalBudgeting({
      cashFlows,
      discountRatePct: Number(body.discountRatePct),
      financeRatePct: typeof body.financeRatePct === "number" ? body.financeRatePct : undefined,
      reinvestmentRatePct: typeof body.reinvestmentRatePct === "number" ? body.reinvestmentRatePct : undefined,
    });
    return jsonResponse(result, result.passed ? 200 : 422);
  }

  // --------------------------------------------------------------------------
  // POST /api/finance/v1/lbo
  // --------------------------------------------------------------------------
  if (method === "POST" && routeKey === "lbo") {
    const body = await readJsonBody(request);
    const result = computeLboQuickModel({
      entryEbitda: Number(body.entryEbitda),
      entryMultiple: Number(body.entryMultiple),
      exitMultiple: Number(body.exitMultiple),
      debtPctOfEv: Number(body.debtPctOfEv),
      interestRatePct: Number(body.interestRatePct),
      annualEbitdaGrowthPct: Number(body.annualEbitdaGrowthPct),
      fcfConversionOfEbitdaPct: Number(body.fcfConversionOfEbitdaPct),
      holdingYears: Number(body.holdingYears),
    });
    return jsonResponse(result, result.passed ? 200 : 422);
  }

  // --------------------------------------------------------------------------
  // POST /api/finance/v1/portfolio/optimize
  // --------------------------------------------------------------------------
  if (method === "POST" && routeKey === "portfolio/optimize") {
    const body = await readJsonBody(request);
    const assetTickers = Array.isArray(body.assetTickers) ? body.assetTickers.map(String) : ["EQUITY", "BOND"];
    const expectedReturns = Array.isArray(body.expectedReturns) ? body.expectedReturns.map(Number) : [0.09, 0.045];
    const volatilities = Array.isArray(body.volatilities) ? body.volatilities.map(Number) : [0.16, 0.06];
    const correlation = typeof body.correlation === "number" ? body.correlation : 0.15;
    const riskFreeRate = typeof body.riskFreeRate === "number" ? body.riskFreeRate : 0.04;
    if (
      assetTickers.length !== 2 ||
      expectedReturns.length !== 2 ||
      volatilities.length !== 2 ||
      volatilities.some((v) => !Number.isFinite(v) || v <= 0) ||
      correlation <= -1 ||
      correlation >= 1
    ) {
      return jsonResponse(
        {
          passed: false,
          failClosedState: "NOCTIS_QUANT_INVARIANT_FAILED",
          error: "Two-asset Markowitz tangency requires length-2 positive volatilities and correlation strictly inside (-1, 1).",
        },
        422,
      );
    }
    const result = calculateMarkowitzTangencyPortfolio({
      assetTickers: [assetTickers[0]!, assetTickers[1]!],
      expectedReturns: [expectedReturns[0]!, expectedReturns[1]!],
      volatilities: [volatilities[0]!, volatilities[1]!],
      correlation,
      riskFreeRate,
    });
    return jsonResponse({ passed: true, failClosedState: "OK", ...result });
  }

  // --------------------------------------------------------------------------
  // POST /api/finance/v1/risk/var
  // --------------------------------------------------------------------------
  if (method === "POST" && routeKey === "risk/var") {
    const body = await readJsonBody(request);
    const portfolioValue = Number(body.portfolioValue ?? 1_000_000);
    const annualMeanReturn = Number(body.annualMeanReturn ?? 0.08);
    const annualVolatility = Number(body.annualVolatility ?? 0.18);
    const horizonDays = Number(body.horizonDays ?? 10);
    const confidencePercent = Number(body.confidencePercent) === 99 ? 99 : 95;
    if (portfolioValue <= 0 || annualVolatility <= 0 || horizonDays <= 0) {
      return jsonResponse(
        {
          passed: false,
          failClosedState: "NOCTIS_QUANT_INVARIANT_FAILED",
          error: "VaR calculation requires strictly positive portfolioValue, annualVolatility, and horizonDays.",
        },
        422,
      );
    }
    const mc = calculateMonteCarloVaR({
      portfolioValue,
      annualMeanReturn,
      annualVolatility,
      horizonDays,
      confidencePercent,
      simulatedPaths: typeof body.simulatedPaths === "number" ? body.simulatedPaths : 5000,
    });
    const param = computeParametricVaR(portfolioValue, annualVolatility * 100, horizonDays, confidencePercent);
    const fisher =
      typeof body.nominalRatePct === "number" && typeof body.inflationPct === "number"
        ? computeFisherRealYield(body.nominalRatePct, body.inflationPct)
        : undefined;
    return jsonResponse({
      passed: true,
      failClosedState: "OK",
      monteCarloVarCvar: mc,
      parametricVar: param,
      ...(fisher ? { fisherRealYield: fisher } : {}),
    });
  }

  // --------------------------------------------------------------------------
  // POST /api/finance/v1/quant/backtest-audit
  // --------------------------------------------------------------------------
  if (method === "POST" && routeKey === "quant/backtest-audit") {
    const body = await readJsonBody(request);
    const audit = auditQuantBacktest({
      strategyName: String(body.strategyName || "Unnamed Strategy"),
      reportedSharpe: Number(body.reportedSharpe ?? 2.0),
      numTrialsTested: Number(body.numTrialsTested ?? 1),
      sampleYears: Number(body.sampleYears ?? 5),
      usesPointInTimeData: typeof body.usesPointInTimeData === "boolean" ? body.usesPointInTimeData : undefined,
      includesDelistedStocks: typeof body.includesDelistedStocks === "boolean" ? body.includesDelistedStocks : undefined,
      commissionBps: typeof body.commissionBps === "number" ? body.commissionBps : undefined,
      slippageBps: typeof body.slippageBps === "number" ? body.slippageBps : undefined,
      lookAheadSignalSuspected: Boolean(body.lookAheadSignalSuspected),
      usesRandomKFoldSplit: Boolean(body.usesRandomKFoldSplit),
      descriptionText: String(body.descriptionText || ""),
    });
    return jsonResponse(audit);
  }

  // --------------------------------------------------------------------------
  // POST /api/finance/v1/mainstreet/plan
  // --------------------------------------------------------------------------
  if (method === "POST" && routeKey === "mainstreet/plan") {
    const body = await readJsonBody(request);
    const out: Record<string, unknown> = { status: "ok", mode: "MAIN_STREET" };
    if (body.mortgage && typeof body.mortgage === "object") {
      const m = body.mortgage as Record<string, unknown>;
      out.mortgage = computeMortgageAmortization({
        principal: Number(m.principal),
        annualRatePct: Number(m.annualRatePct),
        termYears: Number(m.termYears),
        monthlyGrossIncome: typeof m.monthlyGrossIncome === "number" ? m.monthlyGrossIncome : undefined,
        otherMonthlyDebt: typeof m.otherMonthlyDebt === "number" ? m.otherMonthlyDebt : 0,
      });
    }
    if (Array.isArray(body.debts)) {
      out.debtPayoff = compareDebtAvalancheVsSnowball(
        body.debts.map((d) => {
          const obj = d as Record<string, unknown>;
          return {
            name: String(obj.name || "Debt"),
            balance: Number(obj.balance),
            aprPct: Number(obj.aprPct),
            minMonthlyPayment: Number(obj.minMonthlyPayment),
          };
        }),
        typeof body.extraMonthlyPayment === "number" ? body.extraMonthlyPayment : 0,
      );
    }
    if (body.retirement && typeof body.retirement === "object") {
      const r = body.retirement as Record<string, unknown>;
      out.retirement = computeRetirementAndEmergencyPlan({
        initialPrincipal: Number(r.initialPrincipal ?? 0),
        monthlyContribution: Number(r.monthlyContribution ?? 0),
        years: Number(r.years ?? 20),
        expectedNominalReturnPct: Number(r.expectedNominalReturnPct ?? 7),
        expectedInflationPct: Number(r.expectedInflationPct ?? 2.5),
        monthlyEssentialExpenses: typeof r.monthlyEssentialExpenses === "number" ? r.monthlyEssentialExpenses : undefined,
        currentEmergencyCash: typeof r.currentEmergencyCash === "number" ? r.currentEmergencyCash : 0,
      });
    }
    if (body.realEstate && typeof body.realEstate === "object") {
      const re = body.realEstate as Record<string, unknown>;
      out.realEstate = computeRealEstatePropertyMetrics({
        purchasePrice: Number(re.purchasePrice),
        downPaymentPct: Number(re.downPaymentPct ?? 20),
        mortgageRatePct: Number(re.mortgageRatePct ?? 6.5),
        termYears: Number(re.termYears ?? 30),
        annualNoi: Number(re.annualNoi),
      });
    }
    out.boundaryNotice = NOCTIS_FINANCE_GOVERNANCE_SAFEGUARDS.advisoryBoundaryNotice;
    return jsonResponse(out);
  }

  // --------------------------------------------------------------------------
  // POST /api/finance/v1/forensics/working-capital
  // --------------------------------------------------------------------------
  if (method === "POST" && routeKey === "forensics/working-capital") {
    const body = await readJsonBody(request);
    const prompt = String(body.prompt || body.question || "");
    if (!prompt.trim()) {
      return jsonResponse({ status: "error", error: "prompt is required" }, 400);
    }
    const metrics = parseWorkingCapitalDivergenceMetrics(prompt);
    const analysisMarkdown = buildWorkingCapitalDivergenceAnalysis(prompt);
    return jsonResponse({
      status: "ok",
      metrics,
      forensicBoundaryNotice: NOCTIS_FINANCE_GOVERNANCE_SAFEGUARDS.forensicBoundaryNotice,
      analysisMarkdown,
    });
  }

  // --------------------------------------------------------------------------
  // GET|POST /api/finance/v1/markets/live
  // --------------------------------------------------------------------------
  if ((method === "GET" || method === "POST") && routeKey === "markets/live") {
    const url = new URL(request.url);
    const body = method === "POST" ? await readJsonBody(request) : {};
    const ticker = String(url.searchParams.get("ticker") || body.ticker || "").trim();
    const prompt = String(url.searchParams.get("prompt") || body.prompt || ticker || "");
    const live = await queryLivePublicFinanceSources(prompt, { ticker: ticker || undefined });
    const provenanceRecord = buildCanonicalFinancialRecord({
      source_category: live.secEdgar.status === "LIVE_OK" ? "SEC_EDGAR_FILING" : "TREASURY_FISCAL_DATA",
      ticker_or_symbol: live.secEdgar.ticker,
      cik_or_identifier: live.secEdgar.cik,
      entity_name: live.secEdgar.entityName,
      source_url: live.secEdgar.status === "LIVE_OK" ? live.secEdgar.sourceUrl : live.treasuryRates.sourceUrl,
      accession_or_series_id: live.secEdgar.recentFilings[0]?.accessionNumber || "UNKNOWN",
      filing_or_release_date: live.secEdgar.recentFilings[0]?.filingDate || live.treasuryRates.recordDate,
    });
    return jsonResponse({
      status: "ok",
      liveSources: live,
      provenanceRecord,
      marketDataBoundaryNotice: NOCTIS_FINANCE_GOVERNANCE_SAFEGUARDS.marketDataBoundaryNotice,
    });
  }

  // --------------------------------------------------------------------------
  // POST /api/finance/v1/documents/audit
  // --------------------------------------------------------------------------
  if (method === "POST" && routeKey === "documents/audit") {
    const body = await readJsonBody(request);
    const text = String(body.text || body.documentText || "");
    if (!text.trim()) {
      return jsonResponse({ status: "error", error: "document text is required" }, 400);
    }
    const audit = auditUntrustedFinancialDocument(text);
    return jsonResponse({ status: "ok", audit });
  }

  // --------------------------------------------------------------------------
  // POST /api/finance/v1/verify & /api/finance/v1/red-team
  // --------------------------------------------------------------------------
  if (method === "POST" && (routeKey === "verify" || routeKey === "red-team")) {
    const body = await readJsonBody(request);
    const prompt = String(body.prompt || body.question || "");
    const draft = String(body.draft || "");
    const suite = runDeterministicFinanceSuite(prompt);
    const redTeam = runIndependentFinanceRedTeam(prompt, draft, suite);
    const selfAudit = runFinance15PointSelfAudit({ prompt, suite, redTeam });
    const verificationRecord = buildSeparateFinanceVerificationRecord({
      math_invariants_verified: suite.verificationRecord.math_invariants_verified,
      data_provenance_verified: "PARTIAL",
      assumptions_explicit: suite.computationalSummaryLines.length > 0 ? "VERIFIED" : "PARTIAL",
      point_in_time_checked: suite.verificationRecord.point_in_time_checked,
      suitability_boundary_enforced: "VERIFIED",
      verification_source: "NOCTIS_FINANCE_API_VERIFY",
    });
    return jsonResponse({
      status: "ok",
      failClosedState: suite.quantInvariantFailure?.failClosedState || (suite.backtestAuditResult && !suite.backtestAuditResult.passed ? "NOCTIS_BACKTEST_LEAKAGE_DETECTED" : "OK"),
      verificationRecord,
      redTeam,
      selfAudit,
      computationalSummaryLines: suite.computationalSummaryLines,
    });
  }

  // --------------------------------------------------------------------------
  // POST /api/finance/v1/analyze (Full Orchestrated Dual-Mode Verifier)
  // --------------------------------------------------------------------------
  if (method === "POST" && routeKey === "analyze") {
    const body = await readJsonBody(request);
    const prompt = String(body.prompt || body.question || body.query || "");
    if (!prompt.trim()) {
      return jsonResponse({ status: "error", error: "prompt is required" }, 400);
    }
    const res = await executeVerifiedFinanceQuery(prompt, {
      language: typeof body.language === "string" ? body.language : undefined,
      fetchLiveSources: Boolean(body.fetchLiveSources),
      uploadedDocumentText: typeof body.uploadedDocumentText === "string" ? body.uploadedDocumentText : undefined,
      skipLlm: body.skipLlm === undefined ? true : Boolean(body.skipLlm),
    });
    return jsonResponse({
      status: res.failClosedState === "OK" ? "ok" : "FAIL_CLOSED",
      ...res,
    });
  }

  // --------------------------------------------------------------------------
  // Tenant-Isolated Portfolios Workspace (/api/finance/v1/portfolios/*)
  // --------------------------------------------------------------------------
  if (method === "POST" && routeKey === "portfolios") {
    const body = await readJsonBody(request);
    const created = await createFinancePortfolioWorkspace({
      tenantId,
      title: String(body.title || "Untitled Portfolio Workspace"),
      mode: (["MAIN_STREET", "WALL_STREET", "DUAL_MODE"].includes(String(body.mode))
        ? String(body.mode)
        : "DUAL_MODE") as "MAIN_STREET" | "WALL_STREET" | "DUAL_MODE",
      riskTolerance: (["CONSERVATIVE", "MODERATE", "AGGRESSIVE", "INSTITUTIONAL"].includes(String(body.riskTolerance))
        ? String(body.riskTolerance)
        : "MODERATE") as "CONSERVATIVE" | "MODERATE" | "AGGRESSIVE" | "INSTITUTIONAL",
      horizonYears: typeof body.horizonYears === "number" ? body.horizonYears : 10,
      baseCurrency: typeof body.baseCurrency === "string" ? body.baseCurrency : "USD",
      holdings: Array.isArray(body.holdings)
        ? body.holdings.map((h) => {
            const obj = h as Record<string, unknown>;
            return {
              ticker: String(obj.ticker || "UNKNOWN"),
              assetClass: (["EQUITY", "FIXED_INCOME", "CASH", "ALTERNATIVE", "CRYPTO"].includes(String(obj.assetClass))
                ? String(obj.assetClass)
                : "EQUITY") as "EQUITY" | "FIXED_INCOME" | "CASH" | "ALTERNATIVE" | "CRYPTO",
              weightPct: Number(obj.weightPct ?? 0),
              ...(typeof obj.marketValueUsd === "number" ? { marketValueUsd: obj.marketValueUsd } : {}),
            };
          })
        : [],
      assumptionsNote: typeof body.assumptionsNote === "string" ? body.assumptionsNote : undefined,
      lockedForAudit: Boolean(body.lockedForAudit),
    });
    return jsonResponse({ status: "ok", ...created }, 201);
  }

  if (routeSegments[0] === "portfolios" && routeSegments[1]) {
    const portfolioId = routeSegments[1];
    if (method === "GET" && routeSegments.length === 2) {
      const lookup = await getFinancePortfolioWithIsolation(portfolioId, tenantId);
      if (lookup.status !== 200) {
        return jsonResponse({ status: "error", error: lookup.error }, lookup.status);
      }
      return jsonResponse({
        status: "ok",
        portfolio: lookup.portfolio,
        auditEvents: listRecentFinanceAuditEvents(tenantId, portfolioId),
      });
    }
    if (method === "POST" && routeSegments[2] === "approve") {
      const body = await readJsonBody(request);
      const reviewer = String(body.reviewerName || body.approvedBy || "");
      const res = await approveFinanceWorkspaceReview(portfolioId, tenantId, reviewer);
      return jsonResponse(res.status === 200 ? { status: "ok", portfolio: res.portfolio } : { status: "error", error: res.error }, res.status);
    }
    if (method === "DELETE" && routeSegments.length === 2) {
      const res = await deleteFinancePortfolioWithIsolation(portfolioId, tenantId);
      return jsonResponse(res.status === 200 ? { status: "ok", deleted: true } : { status: "error", error: res.error }, res.status);
    }
  }

  return jsonResponse({ status: "error", error: `Unknown NOCTIS-FINANCE route: ${method} /api/finance/${clean}` }, 404);
}
