/**
 * ============================================================================
 * NOCTIS MULTI-ENGINE CHAINING ORCHESTRATOR
 * Subsystem: NOCTIS-MULTI-CHAIN-001
 * ============================================================================
 * Automatically detects composite prompts that span 2–3 quantitative/audit
 * domains simultaneously (e.g., Systems SLA + Crypto Audit + CIDR Subnetting)
 * and executes all matched specialist engines in parallel, producing a unified
 * executive verification matrix + each engine's full verified dossier.
 */

import crypto from "node:crypto";
import { executeStatsCausalCommand, formatStatsCausalReport } from "./noctis-statistics-causal.server.ts";
import { executeSystemsReliabilityCommand, formatSystemsReliabilityReport } from "./noctis-systems-reliability.server.ts";
import { executeQuantFinanceCommand, formatQuantFinanceReport } from "./noctis-quant-finance.server.ts";
import { executeCryptoAuditCommand, formatCryptoAuditReport } from "./noctis-crypto-audit.server.ts";
import { executeNetCidrCommand, formatNetCidrReport } from "./noctis-net-cidr.server.ts";
import { executeSbomCveCommand, formatSbomCveReport } from "./noctis-sbom-cve.server.ts";
import { executeSqlOptimizerCommand, formatSqlOptimizerReport } from "./noctis-sql-optimizer.server.ts";
import { executePhysicsEngCommand, formatPhysicsEngReport } from "./noctis-physics-eng.server.ts";
import { executePharmCalcCommand, formatPharmCalcReport } from "./noctis-pharm-calc.server.ts";

export type ChainableEngineId =
  | "systems"
  | "crypto"
  | "net"
  | "finance"
  | "stats"
  | "sql"
  | "physics"
  | "pharm"
  | "sbom";

export interface ChainedEngineExecution {
  engineId: ChainableEngineId;
  subsystemId: string;
  label: string;
  auditId: string;
  verificationState: string;
  durationMs: number;
  reportMarkdown: string;
}

export interface MultiEngineChainResult {
  auditId: string;
  timestamp: string;
  question: string;
  engines: ChainedEngineExecution[];
  verificationState: "VERIFIED_MULTI_ENGINE_CHAIN";
  totalDurationMs: number;
}

interface CandidateMatch {
  id: ChainableEngineId;
  label: string;
}

/**
 * Lightweight, high-precision detector returning all independent chainable
 * specialist engines that have concrete domain signals in the same prompt.
 */
export function detectChainableEngines(rawPrompt: string): CandidateMatch[] {
  const q = String(rawPrompt || "").trim();
  if (!q || q.length < 24) return [];

  const matched: CandidateMatch[] = [];
  const add = (id: ChainableEngineId, label: string) => {
    if (!matched.some((m) => m.id === id)) matched.push({ id, label });
  };

  // 1. Systems Reliability / SLA / Little's Law
  if (
    /\b(?:99\.\d{1,5}%|three\s+nines|four\s+nines|five\s+nines|downtime\s+budget|composite\s+(?:sla|availability)|little'?s?\s+law|\d+(?:,\d{3})*\s*k?\s*(?:rps|qps)|availability\s+zones?|\bazs?\b)\b/i.test(
      q,
    ) &&
    /\b(?:sla\b|availability|downtime|concurrency|failover|redundan|capacity|throughput|latency|multi-az|api\b)\b/i.test(q)
  ) {
    add("systems", "Systems Reliability & SLA Engine");
  }

  // 2. Cryptography Audit / Entropy
  if (
    /\b(?:aes[- ]?(?:128|256)?[- ]?(?:ecb|gcm|cbc)|chacha20|nonce\s+reuse|static\s+(?:iv|nonce)|padding\s+oracle|password\s+entropy|crack\s+time|argon2id?|math\.random[\s\S]{0,40}(?:key|nonce|token|iv)|unsalted\s+(?:sha-?256|md5|sha-?1))\b/i.test(
      q,
    )
  ) {
    add("crypto", "Cryptography & Threat-Model Auditor");
  }

  // 3. IPv4 CIDR / Subnetting
  if (/\b\d{1,3}(?:\.\d{1,3}){3}\/\d{1,2}\b/.test(q)) {
    add("net", "Networking & IPv4 CIDR Engine");
  }

  // 4. Quantitative Finance (Black-Scholes or DCF)
  if (
    (/\b(?:black[- ]?scholes|option\s+greeks|european\s+(?:call|put))\b/i.test(q) &&
      /\b(?:strike|volatility|sigma|risk[- ]?free)\b/i.test(q)) ||
    (/\b(?:dcf|discounted\s+cash\s+flow|enterprise\s+value|net\s+present\s+value|\bnpv\b)\b/i.test(q) &&
      /\b(?:cash\s+flows?|fcfs?|wacc|discount\s+rate)\b/i.test(q))
  ) {
    add("finance", "Quantitative Finance Engine");
  }

  // 5. Statistics & Causal Inference
  if (
    (/\b(?:sensitivity|true\s+positive\s+rate)\b/i.test(q) &&
      /\b(?:specificity|false\s+positive\s+rate)\b/i.test(q) &&
      /\b(?:prevalence|base\s+rate|prior)\b/i.test(q)) ||
    (/\b(?:a\/b\s+test|statistically\s+significant|hypothesis\s+test|wilson\s+(?:interval|ci))\b/i.test(q) &&
      /\d+\s*(?:conversions?|clicks?|successes?|events?)?\s*(?:out\s+of|\/)\s*\d+/i.test(q)) ||
    /\b(?:simpson'?s?\s+paradox)\b/i.test(q)
  ) {
    add("stats", "Statistical & Causal Inference Engine");
  }

  // 6. SQL Query Optimizer & Injection Auditor
  if (
    /\b(?:SELECT\s+[\s\S]{1,120}\s+FROM\s+\w+|UPDATE\s+\w+\s+SET\b|DELETE\s+FROM\s+\w+)\b/i.test(q) &&
    /\b(?:sql|query|index|optimize|audit|sargable|where|order\s+by|injection)\b/i.test(q)
  ) {
    add("sql", "SQL Optimizer & Injection Auditor");
  }

  // 7. Engineering Physics (Carnot, Tsiolkovsky, RLC, Reynolds)
  if (
    /\b(?:carnot|heat\s+engine|tsiolkovsky|specific\s+impulse|\bisp\b|resonant\s+frequency|cutoff\s+frequency|reynolds\s+number|rlc\s+circuit|rc\s+filter)\b/i.test(
      q,
    )
  ) {
    add("physics", "Engineering Physics & Circuits Engine");
  }

  // 8. Clinical Pharmacology & Critical-Care Calculators
  if (
    /\b(?:cockcroft[- ]?gault|creatinine\s+clearance|\bcrcl\b|winter'?s?\s+formula|parkland\s+(?:formula|burn)|corrected\s+(?:sodium|calcium)|mcg\/kg\/min)\b/i.test(
      q,
    )
  ) {
    add("pharm", "Clinical Pharmacology Calculator");
  }

  // 9. Live SBOM / Dependency & CVE Auditor
  if (
    /(?:"dependencies"\s*:|"devDependencies"\s*:|\b[a-zA-Z][a-zA-Z0-9._-]{1,35}\s*==\s*\d+\.\d+|\b(?:lodash|express|axios|minimist|django|flask|requests|urllib3|next|react|jsonwebtoken)[@\s]+v?\d+\.\d+\.\d+)/i.test(
      q,
    )
  ) {
    add("sbom", "Live SBOM & CVE Auditor (OSV.dev)");
  }

  return matched.slice(0, 3);
}

async function runSingleChainEngine(id: ChainableEngineId, prompt: string): Promise<ChainedEngineExecution | null> {
  switch (id) {
    case "systems": {
      const r = executeSystemsReliabilityCommand(prompt);
      if (!r) return null;
      return {
        engineId: id,
        subsystemId: "NOCTIS-SYSTEMS-ARCH-001",
        label: "Systems Reliability & SLA Engine",
        auditId: r.auditId,
        verificationState: r.verificationState,
        durationMs: r.durationMs,
        reportMarkdown: formatSystemsReliabilityReport(r),
      };
    }
    case "crypto": {
      const r = executeCryptoAuditCommand(prompt);
      if (!r) return null;
      return {
        engineId: id,
        subsystemId: "NOCTIS-CRYPTO-AUDIT-001",
        label: "Cryptography & Threat-Model Auditor",
        auditId: r.auditId,
        verificationState: r.verificationState,
        durationMs: r.durationMs,
        reportMarkdown: formatCryptoAuditReport(r),
      };
    }
    case "net": {
      const r = executeNetCidrCommand(prompt);
      if (!r) return null;
      return {
        engineId: id,
        subsystemId: "NOCTIS-NET-CIDR-001",
        label: "Networking & IPv4 CIDR Engine",
        auditId: r.auditId,
        verificationState: r.verificationState,
        durationMs: r.durationMs,
        reportMarkdown: formatNetCidrReport(r),
      };
    }
    case "finance": {
      const r = executeQuantFinanceCommand(prompt);
      if (!r) return null;
      return {
        engineId: id,
        subsystemId: "NOCTIS-FINANCE-QUANT-001",
        label: "Quantitative Finance Engine",
        auditId: r.auditId,
        verificationState: r.verificationState,
        durationMs: r.durationMs,
        reportMarkdown: formatQuantFinanceReport(r),
      };
    }
    case "stats": {
      const r = executeStatsCausalCommand(prompt);
      if (!r) return null;
      return {
        engineId: id,
        subsystemId: "NOCTIS-STATS-CAUSAL-001",
        label: "Statistical & Causal Inference Engine",
        auditId: r.auditId,
        verificationState: r.verificationState,
        durationMs: r.durationMs,
        reportMarkdown: formatStatsCausalReport(r),
      };
    }
    case "sql": {
      const r = executeSqlOptimizerCommand(prompt);
      if (!r) return null;
      return {
        engineId: id,
        subsystemId: "NOCTIS-SQL-OPT-001",
        label: "SQL Optimizer & Injection Auditor",
        auditId: r.auditId,
        verificationState: r.verificationState,
        durationMs: r.durationMs,
        reportMarkdown: formatSqlOptimizerReport(r),
      };
    }
    case "physics": {
      const r = executePhysicsEngCommand(prompt);
      if (!r) return null;
      return {
        engineId: id,
        subsystemId: "NOCTIS-PHYSICS-ENG-001",
        label: "Engineering Physics & Circuits Engine",
        auditId: r.auditId,
        verificationState: r.verificationState,
        durationMs: r.durationMs,
        reportMarkdown: formatPhysicsEngReport(r),
      };
    }
    case "pharm": {
      const r = executePharmCalcCommand(prompt);
      if (!r) return null;
      return {
        engineId: id,
        subsystemId: "NOCTIS-PHARM-CALC-001",
        label: "Clinical Pharmacology Calculator",
        auditId: r.auditId,
        verificationState: r.verificationState,
        durationMs: r.durationMs,
        reportMarkdown: formatPharmCalcReport(r),
      };
    }
    case "sbom": {
      const r = await executeSbomCveCommand(prompt);
      if (!r) return null;
      return {
        engineId: id,
        subsystemId: "NOCTIS-SBOM-CVE-001",
        label: "Live SBOM & CVE Auditor",
        auditId: r.auditId,
        verificationState: r.verificationState,
        durationMs: r.durationMs,
        reportMarkdown: formatSbomCveReport(r),
      };
    }
  }
}

export async function executeMultiEngineChain(
  rawPrompt: string,
  explicitIds?: ChainableEngineId[],
): Promise<MultiEngineChainResult | null> {
  const t0 = performance.now();
  const timestamp = new Date().toISOString();
  const question = String(rawPrompt || "").trim();
  const ids = explicitIds && explicitIds.length >= 2
    ? explicitIds.slice(0, 3)
    : detectChainableEngines(question).map((m) => m.id);

  if (ids.length < 2) return null;

  const settled = await Promise.all(ids.map((id) => runSingleChainEngine(id, question)));
  const engines = settled.filter((e): e is ChainedEngineExecution => e !== null);

  // Require at least 2 engines to actually produce verified results
  if (engines.length < 2) return null;

  const auditId = `MULTI-CHAIN-${Date.now()}-${crypto.createHash("sha256").update(question).digest("hex").slice(0, 8)}`;

  return {
    auditId,
    timestamp,
    question,
    engines,
    verificationState: "VERIFIED_MULTI_ENGINE_CHAIN",
    totalDurationMs: Math.round((performance.now() - t0) * 100) / 100,
  };
}

export function formatMultiEngineChainReport(res: MultiEngineChainResult): string {
  const sections: string[] = [
    `## Noctis Multi-Engine Verification Orchestrator (\`NOCTIS-MULTI-CHAIN-001\`)`,
    `**Chain Audit ID:** \`${res.auditId}\` · **Parallel Engines Executed:** \`${res.engines.length}\` · **Verification State:** \`${res.verificationState}\` · **Total Parallel Latency:** \`${res.totalDurationMs} ms\``,
    "",
    `### Unified Multi-Engine Execution Matrix`,
    `| # | Specialist Engine | Subsystem ID | Audit ID | Verification State | Latency |`,
    `| :--- | :--- | :--- | :--- | :--- | :--- |`,
    ...res.engines.map(
      (e, idx) =>
        `| \`${idx + 1}\` | **${e.label}** | \`${e.subsystemId}\` | \`${e.auditId}\` | **\`${e.verificationState}\`** | \`${e.durationMs} ms\` |`,
    ),
  ];

  for (const e of res.engines) {
    sections.push("", "---", "", e.reportMarkdown);
  }

  return sections.join("\n");
}
