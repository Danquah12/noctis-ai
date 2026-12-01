/**
 * ============================================================================
 * NOCTIS REAL-TIME PROSE MATH AUTO-VERIFIER (NOCTIS-MATH-AUDIT-001)
 * ============================================================================
 * Deterministic zero-latency auditor that scans LLM prose (outside fenced code
 * blocks) for common mental-math drift in:
 *   1. Compound-interest / retirement savings accumulation claims
 *   2. Mortgage / loan monthly amortization payment claims
 *   3. Multi-term inline dollar/numeric sums (`$A + $B + $C = $D`)
 *
 * Only appends a concise correction banner when a stated prose figure deviates
 * beyond strict tolerance — zero noise on accurate responses.
 */

export interface MathAuditFinding {
  kind: "compound_interest" | "mortgage_payment" | "inline_sum";
  claimed: number;
  computed: number;
  relativeErrorPct: number;
  explanation: string;
}

export interface ProseMathAuditResult {
  audited: boolean;
  findings: MathAuditFinding[];
  annotatedMarkdown: string;
}

function parseMoney(raw: string): number {
  const clean = raw.replace(/[$,\s]/g, "").toLowerCase();
  let mult = 1;
  if (clean.endsWith("m")) mult = 1_000_000;
  else if (clean.endsWith("k")) mult = 1_000;
  else if (clean.endsWith("b")) mult = 1_000_000_000;
  const n = parseFloat(clean.replace(/[kmb]$/, ""));
  return Number.isFinite(n) ? n * mult : NaN;
}

function fmtUsd(n: number): string {
  return `$${Math.round(n).toLocaleString("en-US")}`;
}

function stripFencedCode(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, "\n")
    .replace(/```[\s\S]*$/g, "\n");
}

function checkCompoundInterestClaims(prose: string): MathAuditFinding[] {
  const findings: MathAuditFinding[] = [];
  if (!/\b(?:compound|retirement|savings|final\s+balance|future\s+value|portfolio)\b/i.test(prose)) {
    return findings;
  }

  // Extract initial savings / principal
  const initMatch = prose.match(
    /(?:with|initial(?:\s+savings|\s+balance|\s+principal)?|current\s+savings\s+of|starting\s+(?:with|balance\s+of))\s*\$?([\d,]+(?:\.\d+)?[kmb]?)/i,
  );
  // Extract personal monthly contribution
  const monthlyMatch = prose.match(
    /(?:\$|USD\s*)([\d,]+(?:\.\d+)?)\s*(?:\/\s*mo(?:nth)?|per\s+month)/i,
  );
  // Extract optional employer match (e.g. "saving 10% ($625/mo) with a 5% employer match")
  const savePctMatch = prose.match(/saving\s+([\d.]+)%\s*\(\s*\$([\d,]+(?:\.\d+)?)\s*\/\s*mo/i);
  const matchPctMatch = prose.match(/(\d+(?:\.\d+)?)%\s+employer\s+match/i);
  // Extract years
  const yearsMatch = prose.match(/(?:over|for|\()\s*(\d+(?:\.\d+)?)\s+years?\b/i);
  // Extract nominal annual return
  const rateMatch = prose.match(
    /(?:assuming\s+(?:an?\s+)?|at\s+(?:an?\s+)?)(\d+(?:\.\d+)?)%\s*(?:nominal\s+)?(?:annual\s+)?(?:return|apy|interest|growth)/i,
  );
  // Extract optional inflation rate
  const inflMatch = prose.match(/(\d+(?:\.\d+)?)%\s+inflation/i);
  // Extract claimed nominal final balance
  const claimedMatch = prose.match(
    /(?:final\s+balance|reaches?|grows?\s+to|future\s+value)[^$\n]{0,45}?(?:approximately|about|around|~)?\s*\$([\d,]+(?:\.\d+)?[kmb]?)/i,
  );

  if (!yearsMatch || !rateMatch || !claimedMatch) return findings;

  const principal = initMatch ? parseMoney(initMatch[1]!) : 0;
  let monthly = monthlyMatch ? parseMoney(monthlyMatch[1]!) : 0;
  if (savePctMatch && matchPctMatch) {
    const savePct = parseFloat(savePctMatch[1]!);
    const baseMonthly = parseMoney(savePctMatch[2]!);
    const empPct = parseFloat(matchPctMatch[1]!);
    if (savePct > 0 && Number.isFinite(baseMonthly) && Number.isFinite(empPct)) {
      monthly = baseMonthly * (1 + empPct / savePct);
    }
  }

  const years = parseFloat(yearsMatch[1]!);
  const annualRate = parseFloat(rateMatch[1]!) / 100;
  const claimed = parseMoney(claimedMatch[1]!);
  if (!Number.isFinite(years) || years <= 0 || years > 80 || !Number.isFinite(annualRate) || !Number.isFinite(claimed) || claimed <= 0) {
    return findings;
  }
  if (principal <= 0 && monthly <= 0) return findings;

  const months = Math.round(years * 12);
  const rMonth = annualRate / 12;
  const growth = Math.pow(1 + rMonth, months);
  const fvPrincipal = principal * growth;
  const fvContrib = rMonth > 0 ? monthly * ((growth - 1) / rMonth) : monthly * months;
  const exactNominal = fvPrincipal + fvContrib;

  const relErr = Math.abs(exactNominal - claimed) / Math.max(1, exactNominal);
  if (relErr > 0.03) {
    let realNote = "";
    if (inflMatch) {
      const infl = parseFloat(inflMatch[1]!) / 100;
      if (Number.isFinite(infl) && infl > 0) {
        const realExact = exactNominal / Math.pow(1 + infl, years);
        realNote = ` (~${fmtUsd(realExact)} in today's dollars at ${(infl * 100).toFixed(1)}% inflation)`;
      }
    }
    findings.push({
      kind: "compound_interest",
      claimed,
      computed: exactNominal,
      relativeErrorPct: Math.round(relErr * 1000) / 10,
      explanation: `Prose estimated **${fmtUsd(claimed)}**, whereas exact monthly compounding (${fmtUsd(principal)} initial + ${fmtUsd(monthly)}/mo for ${years} yrs at ${(annualRate * 100).toFixed(1)}% nominal) yields **${fmtUsd(exactNominal)}**${realNote}.`,
    });
  }

  return findings;
}

function checkMortgagePaymentClaims(prose: string): MathAuditFinding[] {
  const findings: MathAuditFinding[] = [];
  if (!/\b(?:mortgage|amortization|monthly\s+payment)\b/i.test(prose)) return findings;

  const loanMatch = prose.match(
    /(?:loan|mortgage|principal)(?:\s+amount|\s+of|\s+balance)?\s*(?:of\s+)?\$([\d,]+(?:\.\d+)?[kmb]?)/i,
  );
  const aprMatch = prose.match(/(\d+(?:\.\d+)?)%\s*(?:apr|interest|fixed)/i);
  const termMatch = prose.match(/(\d{1,2})[- ]year\s+(?:fixed|mortgage|term|loan)/i);
  const pmtMatch = prose.match(
    /monthly\s+(?:principal\s+and\s+interest\s+)?payment[^$\n]{0,30}\$([\d,]+(?:\.\d+)?)/i,
  );

  if (!loanMatch || !aprMatch || !termMatch || !pmtMatch) return findings;

  const P = parseMoney(loanMatch[1]!);
  const apr = parseFloat(aprMatch[1]!) / 100;
  const yrs = parseInt(termMatch[1]!, 10);
  const claimed = parseMoney(pmtMatch[1]!);
  if (!Number.isFinite(P) || P <= 0 || !Number.isFinite(apr) || apr <= 0 || yrs <= 0 || !Number.isFinite(claimed) || claimed <= 0) {
    return findings;
  }

  const n = yrs * 12;
  const r = apr / 12;
  const exactPmt = (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  const relErr = Math.abs(exactPmt - claimed) / Math.max(1, exactPmt);

  if (relErr > 0.025) {
    findings.push({
      kind: "mortgage_payment",
      claimed,
      computed: exactPmt,
      relativeErrorPct: Math.round(relErr * 1000) / 10,
      explanation: `Prose stated **$${claimed.toFixed(2)}/mo**, whereas exact amortization (${fmtUsd(P)}, ${(apr * 100).toFixed(2)}% APR, ${yrs} yrs) is **$${exactPmt.toFixed(2)}/mo**.`,
    });
  }

  return findings;
}

function checkInlineDollarSums(prose: string): MathAuditFinding[] {
  const findings: MathAuditFinding[] = [];
  const rx = /\$([\d,]+(?:\.\d+)?)(?:\s*\([^)\n]{1,32}\))?\s*\+\s*\$([\d,]+(?:\.\d+)?)(?:\s*\([^)\n]{1,32}\))?(?:\s*\+\s*\$([\d,]+(?:\.\d+)?)(?:\s*\([^)\n]{1,32}\))?)?\s*=\s*\$([\d,]+(?:\.\d+)?)/g;
  let m: RegExpExecArray | null;
  while ((m = rx.exec(prose)) !== null) {
    const a = parseMoney(m[1]!);
    const b = parseMoney(m[2]!);
    const c = m[3] ? parseMoney(m[3]) : 0;
    const claimed = parseMoney(m[4]!);
    if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(c) || !Number.isFinite(claimed)) continue;
    const exact = a + b + c;
    const relErr = Math.abs(exact - claimed) / Math.max(1, exact);
    if (relErr > 0.01) {
      findings.push({
        kind: "inline_sum",
        claimed,
        computed: exact,
        relativeErrorPct: Math.round(relErr * 1000) / 10,
        explanation: `Inline sum claimed **${fmtUsd(claimed)}**, whereas exact sum is **${fmtUsd(exact)}**.`,
      });
    }
  }
  return findings;
}

export function auditAndAnnotateProseMath(markdown: string): ProseMathAuditResult {
  const prose = stripFencedCode(String(markdown || ""));
  if (prose.length < 40) {
    return { audited: true, findings: [], annotatedMarkdown: markdown };
  }

  const findings: MathAuditFinding[] = [
    ...checkCompoundInterestClaims(prose),
    ...checkMortgagePaymentClaims(prose),
    ...checkInlineDollarSums(prose),
  ];

  if (findings.length === 0) {
    return { audited: true, findings: [], annotatedMarkdown: markdown };
  }

  const auditBlock = [
    "",
    "---",
    `> **Noctis Deterministic Math Auto-Audit (\`NOCTIS-MATH-AUDIT-001\`):** Corrected ${findings.length} narrative estimation drift${findings.length > 1 ? "s" : ""}:`,
    ...findings.map((f) => `> - ${f.explanation} *(drift: ${f.relativeErrorPct}%)*`),
  ].join("\n");

  return {
    audited: true,
    findings,
    annotatedMarkdown: `${markdown.trimEnd()}\n${auditBlock}`,
  };
}
