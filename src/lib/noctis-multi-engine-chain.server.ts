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
import { executeFinOpsGpuCommand, formatFinOpsGpuReport } from "./noctis-finops-gpu.server.ts";
import { executeDistributedQuorumCommand, formatDistributedQuorumReport } from "./noctis-distributed-quorum.server.ts";
import { executeRegexRedosCommand, formatRegexRedosReport } from "./noctis-regex-redos.server.ts";
import { executeDnsEmailSecCommand, formatDnsEmailSecReport } from "./noctis-dns-email-sec.server.ts";

export type ChainableEngineId =
  | "systems"
  | "crypto"
  | "net"
  | "finance"
  | "stats"
  | "sql"
  | "physics"
  | "pharm"
  | "sbom"
  | "finops"
  | "quorum"
  | "regex"
  | "dns";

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
      /(?:\b(?:strike|volatility|vol|sigma|risk[- ]?free|K\s*=|r\s*=)\b|σ\s*=)/i.test(q)) ||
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

  // 10. Cloud / GPU VRAM & LLM FinOps TCO Engine (#19)
  if (
    (/\b\d+(?:\.\d+)?\s*B\b/i.test(q) &&
      /\b(?:vram|gpu\s+memory|kv[- ]?cache|tensor[- ]?parallel|how\s+many\s+(?:h100|a100|l4|4090|gpus?)|fit\s+(?:on|in)\s+(?:an?\s+)?(?:h100|a100|4090|2060|gpu)|fp16|bf16|int4|int8|q4|nf4|qlora)\b/i.test(q)) ||
    (/\b(?:api\s+cost|token\s+cost|monthly\s+(?:llm|api|inference)\s+cost|finops|tco|per\s+(?:1m|million)\s+tokens?)\b/i.test(q) &&
      /\b(?:input|prompt)\s+tokens?\b/i.test(q))
  ) {
    add("finops", "GPU VRAM & LLM FinOps Engine");
  }

  // 11. Distributed Consensus, Raft/Paxos Quorum & Sharding (#20)
  if (
    /\b(?:quorum|raft|paxos|pbft|bft|byzantine|dynamo|cassandra|split[- ]?brain|consistent\s+hash\w*|reshard\w*)\b/i.test(q) &&
    /\b(?:\d+[-\s]*(?:(?:validator|consensus|raft|paxos|etcd|pbft|bft|broker|cluster)\s+)?(?:nodes?|validators?|replicas?|servers?|shards?|partitions?)|R\s*=\s*\d+|W\s*=\s*\d+|N\s*=\s*\d+)\b/i.test(q)
  ) {
    add("quorum", "Distributed Consensus & Quorum Engine");
  }

  // 12. Regex Static Analyzer & ReDoS Auditor (#21)
  if (
    /\b(?:redos|regex|regexp|regular\s+expression|catastrophic\s+backtracking)\b/i.test(q) &&
    /(?:\/(?:\\\/|[^/\n])+\/|[`'"]\^?[^`'"\n]{1,140}[+*?][^`'"\n]{0,20}[`'"]|\^[^\s]{2,120}\$)/.test(q)
  ) {
    add("regex", "Regex & ReDoS Security Auditor");
  }

  // 13. Live DNS, SPF, DMARC & CAA Auditor (#22)
  if (
    /\b(?:spf|dmarc|dkim|caa\s+record|mx\s+record|email\s+security|dns\s+(?:security|audit|posture|records?))\b/i.test(q) &&
    /\b[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.(?:com|org|net|io|app|gov|edu|ai|dev|co|uk|de|cloud)\b/i.test(q)
  ) {
    add("dns", "Live DNS, SPF & DMARC Auditor");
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
    case "finops": {
      const r = executeFinOpsGpuCommand(prompt);
      if (!r) return null;
      return {
        engineId: id,
        subsystemId: "NOCTIS-FINOPS-GPU-001",
        label: "GPU VRAM & LLM FinOps Engine",
        auditId: r.auditId,
        verificationState: r.verificationState,
        durationMs: r.durationMs,
        reportMarkdown: formatFinOpsGpuReport(r),
      };
    }
    case "quorum": {
      const r = executeDistributedQuorumCommand(prompt);
      if (!r) return null;
      return {
        engineId: id,
        subsystemId: "NOCTIS-QUORUM-DIST-001",
        label: "Distributed Consensus & Quorum Engine",
        auditId: r.auditId,
        verificationState: r.verificationState,
        durationMs: r.durationMs,
        reportMarkdown: formatDistributedQuorumReport(r),
      };
    }
    case "regex": {
      const r = executeRegexRedosCommand(prompt);
      if (!r) return null;
      return {
        engineId: id,
        subsystemId: "NOCTIS-REGEX-REDOS-001",
        label: "Regex & ReDoS Security Auditor",
        auditId: r.auditId,
        verificationState: r.verificationState,
        durationMs: r.durationMs,
        reportMarkdown: formatRegexRedosReport(r),
      };
    }
    case "dns": {
      const r = await executeDnsEmailSecCommand(prompt);
      if (!r) return null;
      return {
        engineId: id,
        subsystemId: "NOCTIS-DNS-EMAIL-001",
        label: "Live DNS, SPF & DMARC Auditor",
        auditId: r.auditId,
        verificationState: r.verificationState,
        durationMs: r.durationMs,
        reportMarkdown: formatDnsEmailSecReport(r),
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
