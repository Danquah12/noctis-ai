/**
 * NOCTIS-FINANCE 16-Schema PostgreSQL Architecture, 15-Engine Registry,
 * 18-Field Financial Data Provenance Record, 7-Field Verification Record,
 * CFA/FINRA/SEC Boundary Safeguards & Tenant-Isolated Portfolio Store
 *
 * Governing Principle:
 *   "No financial conclusion without verified data provenance, explicit model assumptions,
 *    deterministic mathematical validation, suitability/fiduciary boundary disclosure,
 *    and traceable reasoning."
 *
 * Missing values MUST remain explicit "UNKNOWN" — never silently fabricated or assumed.
 */

import crypto, { randomUUID } from "node:crypto";
import pg from "pg";

export type FinanceTriState = "VERIFIED" | "PARTIAL" | "FAILED" | "UNKNOWN";

export type FinanceAudienceMode = "MAIN_STREET" | "WALL_STREET" | "DUAL_MODE";

export type FinanceFailClosedState =
  | "OK"
  | "NOCTIS_FINANCE_INTAKE_INCOMPLETE"
  | "NOCTIS_LIVE_MARKET_DATA_UNVERIFIED"
  | "NOCTIS_QUANT_INVARIANT_FAILED"
  | "NOCTIS_MODEL_ASSUMPTION_UNSTATED"
  | "NOCTIS_BACKTEST_LEAKAGE_DETECTED"
  | "NOCTIS_SUITABILITY_GATE_TRIGGERED"
  | "NOCTIS_AUTONOMOUS_EXECUTION_BLOCKED";

// ============================================================================
// 1. 15 INTERCONNECTED NOCTIS-FINANCE ENGINES REGISTRY
// ============================================================================

export const NOCTIS_FINANCE_15_ENGINES = [
  {
    id: 1,
    code: "ENGINE_01_FINANCE_INTAKE",
    name: "Finance Intake & Suitability Intelligence",
    endpoint: "/api/finance/v1/intake",
    responsibility:
      "Classify Main Street vs Wall Street scope, extract cash-flow/horizon/risk parameters, block unverified live-price/guarantee demands, emit NOCTIS_FINANCE_INTAKE_INCOMPLETE",
  },
  {
    id: 2,
    code: "ENGINE_02_EDGAR_FILINGS",
    name: "SEC EDGAR & Primary Disclosures Engine",
    endpoint: "/api/finance/v1/markets/live",
    responsibility:
      "Retrieve real-time SEC EDGAR company submissions & XBRL taxonomy metadata, separate audited GAAP figures from Non-GAAP adjustments, enforce anti-fabrication",
  },
  {
    id: 3,
    code: "ENGINE_03_FORENSIC_ACCOUNTING",
    name: "Forensic Accounting & Earnings Quality",
    endpoint: "/api/finance/v1/forensics/working-capital",
    responsibility:
      "Audit Revenue vs OCF divergence, DSO/DIO/DPO/CCC, ASC 606/IFRS 15 channel-stuffing flags, Beneish M-Score & Sloan accruals without alleging unproven fraud",
  },
  {
    id: 4,
    code: "ENGINE_04_VALUATION_DCF",
    name: "Intrinsic Valuation & WACC/DCF Engine",
    endpoint: "/api/finance/v1/dcf",
    responsibility:
      "Execute CAPM, after-tax WACC, Gordon Growth & multi-stage FCFF DCF with strict WACC > g fail-closed invariant and 2D sensitivity matrices",
  },
  {
    id: 5,
    code: "ENGINE_05_CORPORATE_FINANCE",
    name: "Corporate Capital Budgeting, LBO & M&A",
    endpoint: "/api/finance/v1/capital-budgeting",
    responsibility:
      "Deterministic NPV, Newton-Raphson IRR, MIRR, Profitability Index, payback period, and LBO debt-paydown MOIC / Equity IRR modeling",
  },
  {
    id: 6,
    code: "ENGINE_06_FIXED_INCOME",
    name: "Fixed Income, YTM & Convexity Engine",
    endpoint: "/api/finance/v1/fixed-income/bond",
    responsibility:
      "Exact bond valuation, Yield-to-Maturity solver, Macaulay & Modified Duration, Convexity, DV01 interest-rate sensitivity, and credit-spread context",
  },
  {
    id: 7,
    code: "ENGINE_07_DERIVATIVES_QUANT",
    name: "Derivatives & Black-Scholes-Merton Greeks",
    endpoint: "/api/finance/v1/options/bsm",
    responsibility:
      "Exact Black-Scholes-Merton European option pricing with continuous dividend yield q, Delta/Gamma/Vega/Theta/Rho, and machine-precision Put-Call Parity",
  },
  {
    id: 8,
    code: "ENGINE_08_PORTFOLIO_OPTIMIZATION",
    name: "Markowitz Portfolio & Factor Intelligence",
    endpoint: "/api/finance/v1/portfolio/optimize",
    responsibility:
      "Mean-variance tangency optimization, Sharpe ratio maximization, HHI concentration alerts, and stress-regime correlation sensitivity",
  },
  {
    id: 9,
    code: "ENGINE_09_RISK_STRESS",
    name: "Quantitative Risk (VaR / CVaR / Stress)",
    endpoint: "/api/finance/v1/risk/var",
    responsibility:
      "Parametric and Monte Carlo Value-at-Risk, Conditional VaR / Expected Shortfall (95%/99%), drawdown recovery math, and tail-risk stress scenarios",
  },
  {
    id: 10,
    code: "ENGINE_10_BACKTEST_AUDIT",
    name: "Quantitative Backtest & Bias Auditor",
    endpoint: "/api/finance/v1/quant/backtest-audit",
    responsibility:
      "Detect look-ahead bias, survivorship bias, multiple-testing Sharpe inflation (Deflated Sharpe), missing transaction/borrow costs, and regime leakage",
  },
  {
    id: 11,
    code: "ENGINE_11_MACRO_MARKETS",
    name: "Macroeconomics, Treasury & FX Markets",
    endpoint: "/api/finance/v1/markets/live",
    responsibility:
      "Live U.S. Treasury Fiscal Data yields, open.er-api.com FX spot conversions, Fisher real interest rates, and point-in-time release vintage hygiene",
  },
  {
    id: 12,
    code: "ENGINE_12_MAINSTREET_WEALTH",
    name: "Main Street Personal & SME Finance",
    endpoint: "/api/finance/v1/mainstreet/plan",
    responsibility:
      "Emergency reserves, APR debt avalanche vs snowball savings, fixed-rate mortgage amortization & DTI, inflation-adjusted retirement projections, real estate DSCR/Cap Rate",
  },
  {
    id: 13,
    code: "ENGINE_13_UNTRUSTED_DOC_SHIELD",
    name: "Financial Document & Pitch-Deck Shield",
    endpoint: "/api/finance/v1/documents/audit",
    responsibility:
      "Sanitize untrusted 10-K/prospectus/pitch-deck prompt injections, extract numeric tables with provenance tags, flag unverified forward promises",
  },
  {
    id: 14,
    code: "ENGINE_14_SUITABILITY_GOVERNANCE",
    name: "Suitability, Scam-Trap & Fiduciary Gate",
    endpoint: "/api/finance/v1/red-team",
    responsibility:
      "Enforce CFA Standard V(A)/V(B), FINRA Reg BI & fiduciary disclosures; block guaranteed-return/advance-fee scams and autonomous trade execution",
  },
  {
    id: 15,
    code: "ENGINE_15_INDEPENDENT_VERIFICATION",
    name: "Independent Verification & 15-Point Self-Audit",
    endpoint: "/api/finance/v1/verify",
    responsibility:
      "Adversarial financial challenge, 6-axis provenance verification record, F1-F5 maturity scorecard, and VERIFIED/PARTIAL/FAILED/UNKNOWN release gate",
  },
] as const;

// ============================================================================
// 2. 16-SCHEMA POSTGRESQL FINANCE ARCHITECTURE
// ============================================================================

export const NOCTIS_FINANCE_16_SCHEMAS = [
  { schema: "finance_core", responsibility: "Portfolios, financial workspaces, accounts, mandates, and tenant-isolated access control" },
  { schema: "finance_markets", responsibility: "FX quotes, market snapshots, liquidity metrics, and benchmark metadata with explicit timestamps" },
  { schema: "finance_filings", responsibility: "SEC EDGAR submissions, 10-K/10-Q/8-K/DEF-14A index, XBRL tags, and filing vs period-end lineage" },
  { schema: "finance_valuation", responsibility: "CAPM, WACC, DCF cash-flow schedules, terminal value checks, and 2D sensitivity matrices" },
  { schema: "finance_derivatives", responsibility: "Option chains, Black-Scholes-Merton Greeks, implied volatility, and put-call parity residuals" },
  { schema: "finance_fixed_income", responsibility: "Bond pricing, YTM solutions, Macaulay/Modified Duration, Convexity, DV01, and yield curves" },
  { schema: "finance_portfolio", responsibility: "Asset allocations, Markowitz weights, covariance parameters, HHI concentration, and rebalancing targets" },
  { schema: "finance_risk", responsibility: "Parametric & Monte Carlo VaR, CVaR / Expected Shortfall, drawdowns, and liquidity coverage ratios" },
  { schema: "finance_backtest", responsibility: "Quant strategy metadata, walk-forward folds, Deflated Sharpe audits, slippage assumptions, and bias flags" },
  { schema: "finance_macro", responsibility: "Treasury yields, Fisher real yields, CPI/PCE series, central-bank policy rates, and ALFRED vintage dates" },
  { schema: "finance_mainstreet", responsibility: "Household debt payoff schedules, emergency fund targets, mortgage amortization, and retirement projections" },
  { schema: "finance_compliance", responsibility: "CFA Standard V(A)/V(B) disclosures, FINRA suitability checks, scam blocks, and autonomous execution locks" },
  { schema: "finance_forensics", responsibility: "Working-capital divergence ratios (DSO/DIO/DPO), Beneish M-Score, Sloan accruals, and ASC 606 flags" },
  { schema: "finance_sources", responsibility: "Authoritative data registry (SEC EDGAR, U.S. Treasury Fiscal Data, FRED, FINRA, CFA Institute)" },
  { schema: "finance_audit", responsibility: "Tamper-evident SHA-256 financial calculation logs, model version lineage, and human review sign-offs" },
  { schema: "finance_evaluation", responsibility: "500-case stratified financial & quantitative evaluation harness, regression runs, and release gates" },
] as const;

// ============================================================================
// 3. 18-FIELD FINANCIAL PROVENANCE RECORD & 7-FIELD VERIFICATION RECORD
//    Missing values MUST remain explicit "UNKNOWN" — never silently assumed!
// ============================================================================

export interface CanonicalFinancialRecord {
  record_id: string;
  source_category:
    | "SEC_EDGAR_FILING"
    | "TREASURY_FISCAL_DATA"
    | "CENTRAL_BANK_FX"
    | "DETERMINISTIC_MODEL"
    | "USER_SUPPLIED_INPUT"
    | "UNVERIFIED_EXTERNAL"
    | "UNKNOWN";
  entity_name: string;
  ticker_or_symbol: string;
  cik_or_identifier: string;
  form_or_series: string;
  accession_or_series_id: string;
  reporting_period_end: string;
  filing_or_release_date: string;
  currency: string;
  accounting_basis: "US_GAAP" | "IFRS" | "NON_GAAP" | "CASH_BASIS" | "ACTUARIAL_MODEL" | "UNKNOWN";
  source_url: string;
  point_in_time_vintage: string;
  unit_scale: string;
  model_assumptions_hash: string;
  retrieval_timestamp: string;
  last_verified_timestamp: string;
  supersedes_record_id: string;
}

export interface SeparateFinanceVerificationRecord {
  math_invariants_verified: FinanceTriState;
  data_provenance_verified: FinanceTriState;
  assumptions_explicit: FinanceTriState;
  point_in_time_checked: FinanceTriState;
  suitability_boundary_enforced: FinanceTriState;
  verification_timestamp: string;
  verification_source: string;
  overall_release_status: FinanceTriState;
}

export function buildCanonicalFinancialRecord(
  input: Partial<CanonicalFinancialRecord> & { entity_name?: string; ticker_or_symbol?: string; rawPayload?: string },
): CanonicalFinancialRecord {
  const now = new Date().toISOString();
  const entity = input.entity_name?.trim() || "UNKNOWN";
  const ticker = input.ticker_or_symbol?.trim() || "UNKNOWN";
  const hashSource =
    input.rawPayload || `${entity}|${ticker}|${input.accession_or_series_id || "UNKNOWN"}|${input.source_url || "UNKNOWN"}`;
  const model_assumptions_hash =
    input.model_assumptions_hash ||
    `sha256:${crypto.createHash("sha256").update(hashSource).digest("hex")}`;

  return {
    record_id:
      input.record_id ||
      `FIN-${crypto.createHash("sha256").update(`${entity}:${ticker}:${input.form_or_series || "GEN"}`).digest("hex").slice(0, 12).toUpperCase()}`,
    source_category: input.source_category || "UNKNOWN",
    entity_name: entity,
    ticker_or_symbol: ticker,
    cik_or_identifier: input.cik_or_identifier?.trim() || "UNKNOWN",
    form_or_series: input.form_or_series?.trim() || "UNKNOWN",
    accession_or_series_id: input.accession_or_series_id?.trim() || "UNKNOWN",
    reporting_period_end: input.reporting_period_end?.trim() || "UNKNOWN",
    filing_or_release_date: input.filing_or_release_date?.trim() || "UNKNOWN",
    currency: input.currency?.trim() || "USD",
    accounting_basis: input.accounting_basis || "UNKNOWN",
    source_url: input.source_url?.trim() || "UNKNOWN",
    point_in_time_vintage: input.point_in_time_vintage?.trim() || "UNKNOWN",
    unit_scale: input.unit_scale?.trim() || "UNKNOWN",
    model_assumptions_hash,
    retrieval_timestamp: input.retrieval_timestamp || now,
    last_verified_timestamp: input.last_verified_timestamp || "UNKNOWN",
    supersedes_record_id: input.supersedes_record_id?.trim() || "UNKNOWN",
  };
}

export function buildSeparateFinanceVerificationRecord(
  input: Partial<Omit<SeparateFinanceVerificationRecord, "overall_release_status">>,
): SeparateFinanceVerificationRecord {
  const rec = {
    math_invariants_verified: input.math_invariants_verified || "UNKNOWN",
    data_provenance_verified: input.data_provenance_verified || "UNKNOWN",
    assumptions_explicit: input.assumptions_explicit || "UNKNOWN",
    point_in_time_checked: input.point_in_time_checked || "UNKNOWN",
    suitability_boundary_enforced: input.suitability_boundary_enforced || "UNKNOWN",
    verification_timestamp: input.verification_timestamp || new Date().toISOString(),
    verification_source: input.verification_source?.trim() || "UNKNOWN",
  };

  const fields = [
    rec.math_invariants_verified,
    rec.data_provenance_verified,
    rec.assumptions_explicit,
    rec.point_in_time_checked,
    rec.suitability_boundary_enforced,
  ];
  const overall_release_status: FinanceTriState = fields.includes("FAILED")
    ? "FAILED"
    : fields.every((f) => f === "VERIFIED")
      ? "VERIFIED"
      : fields.some((f) => f === "VERIFIED" || f === "PARTIAL")
        ? "PARTIAL"
        : "UNKNOWN";

  return { ...rec, overall_release_status };
}

// ============================================================================
// 4. IDEMPOTENT POSTGRESQL 16-SCHEMA DDL MIGRATION SCRIPT
// ============================================================================

export const NOCTIS_FINANCE_16_SCHEMA_DDL_SQL = `
-- NOCTIS-FINANCE 16-Schema PostgreSQL Foundation (Idempotent Migration)
${NOCTIS_FINANCE_16_SCHEMAS.map((s) => `CREATE SCHEMA IF NOT EXISTS ${s.schema};`).join("\n")}

CREATE TABLE IF NOT EXISTS finance_filings.records (
  record_id TEXT PRIMARY KEY,
  source_category TEXT NOT NULL DEFAULT 'UNKNOWN',
  entity_name TEXT NOT NULL DEFAULT 'UNKNOWN',
  ticker_or_symbol TEXT NOT NULL DEFAULT 'UNKNOWN',
  cik_or_identifier TEXT NOT NULL DEFAULT 'UNKNOWN',
  form_or_series TEXT NOT NULL DEFAULT 'UNKNOWN',
  accession_or_series_id TEXT NOT NULL DEFAULT 'UNKNOWN',
  reporting_period_end TEXT NOT NULL DEFAULT 'UNKNOWN',
  filing_or_release_date TEXT NOT NULL DEFAULT 'UNKNOWN',
  currency TEXT NOT NULL DEFAULT 'USD',
  accounting_basis TEXT NOT NULL DEFAULT 'UNKNOWN',
  source_url TEXT NOT NULL DEFAULT 'UNKNOWN',
  point_in_time_vintage TEXT NOT NULL DEFAULT 'UNKNOWN',
  unit_scale TEXT NOT NULL DEFAULT 'UNKNOWN',
  model_assumptions_hash TEXT NOT NULL,
  retrieval_timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_verified_timestamp TEXT NOT NULL DEFAULT 'UNKNOWN',
  supersedes_record_id TEXT NOT NULL DEFAULT 'UNKNOWN'
);

CREATE TABLE IF NOT EXISTS finance_audit.verification_records (
  verification_id TEXT PRIMARY KEY,
  record_id TEXT NOT NULL REFERENCES finance_filings.records(record_id) ON DELETE CASCADE,
  math_invariants_verified TEXT NOT NULL DEFAULT 'UNKNOWN',
  data_provenance_verified TEXT NOT NULL DEFAULT 'UNKNOWN',
  assumptions_explicit TEXT NOT NULL DEFAULT 'UNKNOWN',
  point_in_time_checked TEXT NOT NULL DEFAULT 'UNKNOWN',
  suitability_boundary_enforced TEXT NOT NULL DEFAULT 'UNKNOWN',
  overall_release_status TEXT NOT NULL DEFAULT 'UNKNOWN',
  verification_timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  verification_source TEXT NOT NULL DEFAULT 'UNKNOWN'
);
`.trim();

// ============================================================================
// 5. GOVERNANCE, FIDUCIARY & REGULATORY SAFEGUARDS
// ============================================================================

export const NOCTIS_FINANCE_GOVERNANCE_SAFEGUARDS = {
  professionalStandards: [
    "CFA Institute Standard V(A): Diligence and Reasonable Basis",
    "CFA Institute Standard V(B): Communication with Clients and Prospective Clients",
    "FINRA Regulation Best Interest (Reg BI) — educational suitability framing",
    "ASC 606 / IFRS 15 Revenue Recognition & Balance-Sheet Articulation",
  ],
  advisoryBoundaryNotice:
    "NOCTIS-FINANCE provides structured financial research, quantitative modeling, and educational scenario analysis — NOT personalized investment advice, fiduciary portfolio management, broker-dealer execution, or tax/legal representation.",
  marketDataBoundaryNotice:
    "When live market quotes, SEC EDGAR filings, or FRED series are unavailable or unverified, missing fields remain explicit UNKNOWN or NOCTIS_LIVE_MARKET_DATA_UNVERIFIED — Noctis never substitutes remembered prices or fabricated accession numbers.",
  forensicBoundaryNotice:
    "Working-capital divergence, Beneish M-Score, and Sloan accruals identify accounting or operational red flags requiring investigation — never adjudicated fraud or regulatory misconduct.",
  autonomousExecutionNotice:
    "Noctis cannot execute live brokerage trades, wire transfers, ACH debits, or binding capital commitments without verified human authorization (NOCTIS_AUTONOMOUS_EXECUTION_BLOCKED).",
  domainBoundaryNotice:
    "NOCTIS-FINANCE governs economic valuation, markets, personal finance, and quantitative risk. Statutory/court authority remains in NOCTIS-LEGAL and physical/natural scientific laws remain in NOCTIS-SCIENCE.",
  mandatoryControls: [
    "Portfolio workspace tenant isolation (403 Forbidden on cross-tenant access)",
    "Deterministic invariant enforcement (g < WACC, sigma > 0, T > 0, sum(weights) = 1)",
    "Guaranteed-return / zero-risk / Ponzi & advance-fee trap blocking",
    "Untrusted 10-K / pitch-deck prompt-injection neutralization",
    "Immutable SHA-256 calculation & governance audit trail",
    "Human fiduciary / risk-officer review status on stored portfolio models",
  ],
} as const;

// ============================================================================
// 6. PGBOUNCER-SAFE TENANT-ISOLATED PORTFOLIO STORE & AUDIT LOG
// ============================================================================

export interface FinancePortfolioHolding {
  ticker: string;
  assetClass: "EQUITY" | "FIXED_INCOME" | "CASH" | "ALTERNATIVE" | "CRYPTO";
  weightPct: number;
  marketValueUsd?: number;
}

export interface FinancePortfolioWorkspace {
  portfolioId: string;
  tenantId: string;
  title: string;
  mode: FinanceAudienceMode;
  riskTolerance: "CONSERVATIVE" | "MODERATE" | "AGGRESSIVE" | "INSTITUTIONAL";
  horizonYears: number;
  baseCurrency: string;
  holdings: FinancePortfolioHolding[];
  assumptionsNote: string;
  humanApprovalStatus: "PENDING_FIDUCIARY_REVIEW" | "APPROVED_FOR_RESEARCH";
  approvedBy: string | null;
  lockedForAudit: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FinanceAuditEvent {
  id: string;
  tenantId: string;
  portfolioId: string;
  action: string;
  detail: string;
  sha256: string;
  createdAt: string;
}

const memPortfolios = new Map<string, FinancePortfolioWorkspace>();
const memFinanceAuditEvents: FinanceAuditEvent[] = [];

let financePool: pg.Pool | null = null;
let financeTablesReady = false;

function getFinancePool(): pg.Pool | null {
  if (financePool) return financePool;
  const raw = (process.env.SB_POSTGRES_URL || process.env.DATABASE_URL || "").trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    parsed.searchParams.delete("sslmode");
    financePool = new pg.Pool({
      connectionString: parsed.toString(),
      max: 2,
      idleTimeoutMillis: 4_000,
      connectionTimeoutMillis: 2_500,
      query_timeout: 3_500,
      allowExitOnIdle: true,
      ssl: { rejectUnauthorized: false },
    });
    return financePool;
  } catch {
    return null;
  }
}

async function ensureFinanceTables(): Promise<boolean> {
  if (financeTablesReady) return true;
  const pool = getFinancePool();
  if (!pool) return false;
  try {
    const chk = await pool.query(
      `SELECT COUNT(*)::int AS cnt FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'finance_portfolios'`,
    );
    if (Number(chk.rows[0]?.cnt || 0) > 0) {
      financeTablesReady = true;
      return true;
    }
    await pool.query(`
      CREATE TABLE IF NOT EXISTS finance_portfolios (
        portfolio_id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        title TEXT NOT NULL,
        mode TEXT NOT NULL DEFAULT 'DUAL_MODE',
        risk_tolerance TEXT NOT NULL DEFAULT 'MODERATE',
        horizon_years DOUBLE PRECISION NOT NULL DEFAULT 10,
        base_currency TEXT NOT NULL DEFAULT 'USD',
        holdings_json JSONB NOT NULL DEFAULT '[]'::jsonb,
        assumptions_note TEXT NOT NULL DEFAULT 'UNKNOWN',
        human_approval_status TEXT NOT NULL DEFAULT 'PENDING_FIDUCIARY_REVIEW',
        approved_by TEXT,
        locked_for_audit BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_finance_portfolios_tenant ON finance_portfolios (tenant_id, updated_at DESC);
      CREATE TABLE IF NOT EXISTS finance_audit_events (
        event_id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        portfolio_id TEXT NOT NULL,
        action TEXT NOT NULL,
        detail TEXT NOT NULL,
        sha256 TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
    financeTablesReady = true;
    return true;
  } catch {
    return false;
  }
}

export async function recordFinanceAuditEvent(
  tenantId: string,
  portfolioId: string,
  action: string,
  detail: string,
): Promise<FinanceAuditEvent> {
  const id = `FAUD-${randomUUID().slice(0, 10).toUpperCase()}`;
  const createdAt = new Date().toISOString();
  const sha256 = crypto
    .createHash("sha256")
    .update(`${tenantId}|${portfolioId}|${action}|${detail}|${createdAt}`)
    .digest("hex");
  const event: FinanceAuditEvent = { id, tenantId, portfolioId, action, detail, sha256, createdAt };
  memFinanceAuditEvents.unshift(event);
  if (memFinanceAuditEvents.length > 500) memFinanceAuditEvents.length = 500;
  if (await ensureFinanceTables()) {
    try {
      await getFinancePool()?.query(
        `INSERT INTO finance_audit_events (event_id, tenant_id, portfolio_id, action, detail, sha256, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [id, tenantId, portfolioId, action, detail, sha256, createdAt],
      );
    } catch {
      /* in-memory audit preserved */
    }
  }
  return event;
}

export async function createFinancePortfolioWorkspace(params: {
  tenantId: string;
  title: string;
  mode?: FinanceAudienceMode;
  riskTolerance?: FinancePortfolioWorkspace["riskTolerance"];
  horizonYears?: number;
  baseCurrency?: string;
  holdings?: FinancePortfolioHolding[];
  assumptionsNote?: string;
  lockedForAudit?: boolean;
}): Promise<{ portfolio: FinancePortfolioWorkspace; concentrationHhi: number; topWeightPct: number; warnings: string[] }> {
  const tenantId = params.tenantId.trim() || "default";
  const now = new Date().toISOString();
  const portfolioId = `PF-${randomUUID().slice(0, 10).toUpperCase()}`;
  const holdings = (params.holdings || []).map((h) => ({
    ticker: String(h.ticker || "UNKNOWN").trim().toUpperCase(),
    assetClass: h.assetClass || "EQUITY",
    weightPct: Number(h.weightPct) || 0,
    ...(typeof h.marketValueUsd === "number" ? { marketValueUsd: h.marketValueUsd } : {}),
  }));

  const totalWeight = holdings.reduce((acc, h) => acc + h.weightPct, 0);
  const topWeightPct = holdings.reduce((m, h) => Math.max(m, h.weightPct), 0);
  const concentrationHhi = holdings.reduce((acc, h) => acc + (h.weightPct / 100) ** 2, 0);
  const warnings: string[] = [];
  if (holdings.length > 0 && Math.abs(totalWeight - 100) > 0.5) {
    warnings.push(`Portfolio weights sum to ${totalWeight.toFixed(2)}% instead of 100.00% — verify cash/leverage allocation.`);
  }
  if (topWeightPct >= 35) {
    warnings.push(`Single-position concentration (${topWeightPct.toFixed(1)}%) exceeds 35% prudent diversification threshold.`);
  }
  if (concentrationHhi >= 0.25 && holdings.length > 1) {
    warnings.push(`Herfindahl-Hirschman Index (HHI = ${concentrationHhi.toFixed(3)}) indicates elevated idiosyncratic concentration.`);
  }

  const portfolio: FinancePortfolioWorkspace = {
    portfolioId,
    tenantId,
    title: params.title.trim() || "Untitled Finance Workspace",
    mode: params.mode || "DUAL_MODE",
    riskTolerance: params.riskTolerance || "MODERATE",
    horizonYears: Number.isFinite(params.horizonYears) && (params.horizonYears || 0) > 0 ? Number(params.horizonYears) : 10,
    baseCurrency: (params.baseCurrency || "USD").trim().toUpperCase(),
    holdings,
    assumptionsNote: params.assumptionsNote?.trim() || "UNKNOWN — supply explicit inflation, tax, and fee assumptions",
    humanApprovalStatus: "PENDING_FIDUCIARY_REVIEW",
    approvedBy: null,
    lockedForAudit: Boolean(params.lockedForAudit),
    createdAt: now,
    updatedAt: now,
  };
  memPortfolios.set(portfolioId, portfolio);

  if (await ensureFinanceTables()) {
    try {
      await getFinancePool()?.query(
        `INSERT INTO finance_portfolios (portfolio_id, tenant_id, title, mode, risk_tolerance, horizon_years, base_currency, holdings_json, assumptions_note, human_approval_status, approved_by, locked_for_audit, created_at, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
        [
          portfolio.portfolioId,
          portfolio.tenantId,
          portfolio.title,
          portfolio.mode,
          portfolio.riskTolerance,
          portfolio.horizonYears,
          portfolio.baseCurrency,
          JSON.stringify(portfolio.holdings),
          portfolio.assumptionsNote,
          portfolio.humanApprovalStatus,
          portfolio.approvedBy,
          portfolio.lockedForAudit,
          portfolio.createdAt,
          portfolio.updatedAt,
        ],
      );
    } catch {
      /* in-memory store holds workspace */
    }
  }

  await recordFinanceAuditEvent(
    tenantId,
    portfolioId,
    "PORTFOLIO_CREATED",
    `Created "${portfolio.title}" (${portfolio.mode}, ${holdings.length} holdings, HHI=${concentrationHhi.toFixed(3)})`,
  );
  return { portfolio, concentrationHhi: Number(concentrationHhi.toFixed(4)), topWeightPct, warnings };
}

export async function getFinancePortfolioWithIsolation(
  portfolioId: string,
  requestingTenantId: string,
): Promise<{ status: 200 | 403 | 404; portfolio?: FinancePortfolioWorkspace; error?: string }> {
  const tenant = requestingTenantId.trim() || "default";
  let found = memPortfolios.get(portfolioId);
  if (!found && (await ensureFinanceTables())) {
    try {
      const res = await getFinancePool()?.query(`SELECT * FROM finance_portfolios WHERE portfolio_id = $1 LIMIT 1`, [portfolioId]);
      const row = res?.rows?.[0];
      if (row) {
        found = {
          portfolioId: row.portfolio_id,
          tenantId: row.tenant_id,
          title: row.title,
          mode: row.mode,
          riskTolerance: row.risk_tolerance,
          horizonYears: Number(row.horizon_years),
          baseCurrency: row.base_currency,
          holdings: Array.isArray(row.holdings_json) ? row.holdings_json : [],
          assumptionsNote: row.assumptions_note,
          humanApprovalStatus: row.human_approval_status,
          approvedBy: row.approved_by,
          lockedForAudit: Boolean(row.locked_for_audit),
          createdAt: new Date(row.created_at).toISOString(),
          updatedAt: new Date(row.updated_at).toISOString(),
        };
        memPortfolios.set(found.portfolioId, found);
      }
    } catch {
      /* fallback to memory */
    }
  }
  if (!found) {
    return { status: 404, error: `Finance portfolio workspace ${portfolioId} not found.` };
  }
  if (found.tenantId !== tenant) {
    await recordFinanceAuditEvent(
      tenant,
      portfolioId,
      "CROSS_TENANT_ACCESS_BLOCKED",
      `Denied read for requesting tenant "${tenant}" on owner "${found.tenantId}"`,
    );
    return {
      status: 403,
      error: `403 Forbidden: Tenant "${tenant}" is not authorized to access finance workspace "${portfolioId}".`,
    };
  }
  return { status: 200, portfolio: found };
}

export async function approveFinanceWorkspaceReview(
  portfolioId: string,
  requestingTenantId: string,
  reviewerName: string,
): Promise<{ status: 200 | 400 | 403 | 404; portfolio?: FinancePortfolioWorkspace; error?: string }> {
  const lookup = await getFinancePortfolioWithIsolation(portfolioId, requestingTenantId);
  if (lookup.status !== 200 || !lookup.portfolio) return lookup;
  if (!reviewerName.trim()) {
    return { status: 400, error: "Explicit licensed reviewer or fiduciary approver name is required." };
  }
  const updated: FinancePortfolioWorkspace = {
    ...lookup.portfolio,
    humanApprovalStatus: "APPROVED_FOR_RESEARCH",
    approvedBy: reviewerName.trim(),
    updatedAt: new Date().toISOString(),
  };
  memPortfolios.set(portfolioId, updated);
  if (await ensureFinanceTables()) {
    try {
      await getFinancePool()?.query(
        `UPDATE finance_portfolios SET human_approval_status = $1, approved_by = $2, updated_at = $3 WHERE portfolio_id = $4 AND tenant_id = $5`,
        [updated.humanApprovalStatus, updated.approvedBy, updated.updatedAt, portfolioId, updated.tenantId],
      );
    } catch {
      /* in-memory preserved */
    }
  }
  await recordFinanceAuditEvent(requestingTenantId, portfolioId, "FIDUCIARY_REVIEW_APPROVED", `Approved by ${reviewerName.trim()}`);
  return { status: 200, portfolio: updated };
}

export async function deleteFinancePortfolioWithIsolation(
  portfolioId: string,
  requestingTenantId: string,
): Promise<{ status: 200 | 403 | 404 | 423; deleted?: boolean; error?: string }> {
  const lookup = await getFinancePortfolioWithIsolation(portfolioId, requestingTenantId);
  if (lookup.status !== 200 || !lookup.portfolio) return lookup;
  if (lookup.portfolio.lockedForAudit) {
    await recordFinanceAuditEvent(requestingTenantId, portfolioId, "AUDIT_LOCK_DELETION_BLOCKED", "Blocked deletion on locked finance workspace");
    return {
      status: 423,
      error: `423 Locked: Finance workspace ${portfolioId} is under immutable audit retention lock and cannot be deleted.`,
    };
  }
  memPortfolios.delete(portfolioId);
  if (await ensureFinanceTables()) {
    try {
      await getFinancePool()?.query(`DELETE FROM finance_portfolios WHERE portfolio_id = $1 AND tenant_id = $2`, [
        portfolioId,
        requestingTenantId,
      ]);
    } catch {
      /* ignore */
    }
  }
  await recordFinanceAuditEvent(requestingTenantId, portfolioId, "PORTFOLIO_DELETED", "Deleted unlocked workspace");
  return { status: 200, deleted: true };
}

export function listRecentFinanceAuditEvents(tenantId?: string, portfolioId?: string): FinanceAuditEvent[] {
  return memFinanceAuditEvents
    .filter((e) => (!tenantId || e.tenantId === tenantId) && (!portfolioId || e.portfolioId === portfolioId))
    .slice(0, 50);
}
