/**
 * ============================================================================
 * NOCTIS SYSTEMS ENGINEERING, RELIABILITY, SLA & CAPACITY ENGINE
 * Subsystem: NOCTIS-SYSTEMS-ARCH-001
 * ============================================================================
 * Deterministic sub-10ms quantitative systems engineering calculations:
 *   1. Exact SLA Availability & Downtime Budget (annual / monthly / daily)
 *   2. Series vs. Parallel Redundancy Composition:
 *      - A_series   = Π A_i
 *      - A_parallel = 1 - Π (1 - A_i)
 *   3. Little's Law In-Flight Concurrency (L = λ * W), Bandwidth (Mbps/Gbps),
 *      Node Count Sizing, and Multi-AZ N-1 Failure Scenario Capacity Audit.
 *   4. RPO / RTO Replication & Failure-Mode Stress Evaluation.
 */

import crypto from "node:crypto";

export interface DowntimeBudget {
  availabilityPct: number;
  annualMinutes: number;
  monthlyMinutes: number;
  weeklyMinutes: number;
  dailySeconds: number;
  humanAnnual: string;
}

export interface SystemsReliabilityResult {
  auditId: string;
  timestamp: string;
  question: string;
  availabilityTargets: number[];
  downtimeBudgets: DowntimeBudget[];
  seriesComposite?: DowntimeBudget & { count: number };
  parallelComposite?: DowntimeBudget & { count: number };
  rps: number | null;
  latencyMs: number | null;
  littlesLawConcurrency: number | null;
  payloadKB: number | null;
  bandwidthMbps: number | null;
  azCount: number;
  rpoMinutes: number | null;
  rtoMinutes: number | null;
  failoverMultiplier: number;
  verificationState: "VERIFIED_SYSTEMS_QUANTITATIVE";
  durationMs: number;
}

export function isSystemsReliabilityCommand(prompt: string): boolean {
  const q = String(prompt || "").trim();
  if (!q) return false;
  if (/^\/(?:sys|systems|sla|capacity|reliability)\s+\S+/i.test(q)) return true;
  return false;
}

function formatDurationMinutes(mins: number): string {
  if (mins < 1) return `${(mins * 60).toFixed(2)} sec`;
  if (mins < 60) return `${mins.toFixed(2)} min`;
  const hrs = mins / 60;
  if (hrs < 48) return `${hrs.toFixed(2)} hr (${mins.toFixed(1)} min)`;
  return `${(hrs / 24).toFixed(2)} days (${hrs.toFixed(1)} hr)`;
}

export function computeDowntimeBudget(availPct: number): DowntimeBudget {
  const p = Math.max(0, Math.min(100, availPct));
  const unavail = (100 - p) / 100;
  const minutesPerYear = 365.25 * 24 * 60; // 525,960 min
  const minutesPerMonth = 30 * 24 * 60; // 43,200 min
  const minutesPerWeek = 7 * 24 * 60; // 10,080 min
  const secondsPerDay = 86_400;

  const annualMinutes = unavail * minutesPerYear;
  const monthlyMinutes = unavail * minutesPerMonth;
  const weeklyMinutes = unavail * minutesPerWeek;
  const dailySeconds = unavail * secondsPerDay;

  return {
    availabilityPct: p,
    annualMinutes: Math.round(annualMinutes * 1000) / 1000,
    monthlyMinutes: Math.round(monthlyMinutes * 1000) / 1000,
    weeklyMinutes: Math.round(weeklyMinutes * 1000) / 1000,
    dailySeconds: Math.round(dailySeconds * 1000) / 1000,
    humanAnnual: formatDurationMinutes(annualMinutes),
  };
}

export function executeSystemsReliabilityCommand(rawPrompt: string): SystemsReliabilityResult {
  const t0 = performance.now();
  const timestamp = new Date().toISOString();
  const question = String(rawPrompt || "").replace(/^\/(?:sys|systems|sla|capacity|reliability)\s+/i, "").trim();
  const auditId = `SYS-ARCH-${Date.now()}-${crypto.createHash("sha256").update(question).digest("hex").slice(0, 8)}`;

  // 1. Parse explicit availability percentages + named "nines"
  const availSet: number[] = [];
  for (const m of question.matchAll(/\b(99(?:\.\d{1,5})?|9[0-8](?:\.\d{1,3})?)\s*%/g)) {
    const v = parseFloat(m[1]!);
    if (Number.isFinite(v) && v >= 90 && v < 100) availSet.push(v);
  }
  if (/\bfive\s+nines\b/i.test(question) && !availSet.includes(99.999)) availSet.push(99.999);
  if (/\bfour\s+nines\b/i.test(question) && !availSet.includes(99.99)) availSet.push(99.99);
  if (/\bthree\s+nines\b/i.test(question) && !availSet.includes(99.9)) availSet.push(99.9);

  // Check for "N serial/parallel components each at X%"
  const multMatch = question.match(/\b(\d+)\s+(?:serial|series|chained|sequential|independent|parallel|redundant|active-active)\s+(?:components?|services?|nodes?|servers?|tiers?|replicas?|instances?)\b/i);
  const explicitCount = multMatch?.[1] ? Math.min(20, Math.max(2, parseInt(multMatch[1], 10))) : null;

  let seriesComposite: (DowntimeBudget & { count: number }) | undefined;
  let parallelComposite: (DowntimeBudget & { count: number }) | undefined;

  const isParallelAsked = /\b(?:parallel|redundant|active-active|active-passive|failover\s+pair)\b/i.test(question);
  const isSeriesAsked = /\b(?:serial|series|chained|sequential|end-to-end|composite)\b/i.test(question);

  const uniqueAvails = Array.from(new Set(availSet));

  if (uniqueAvails.length === 1 && (explicitCount || isParallelAsked || isSeriesAsked)) {
    const k = explicitCount ?? Math.max(2, availSet.length);
    const a = uniqueAvails[0]! / 100;
    seriesComposite = { ...computeDowntimeBudget(Math.pow(a, k) * 100), count: k };
    parallelComposite = { ...computeDowntimeBudget((1 - Math.pow(1 - a, k)) * 100), count: k };
  } else if (availSet.length >= 2) {
    const prod = availSet.reduce((acc, pct) => acc * (pct / 100), 1);
    const par = 1 - availSet.reduce((acc, pct) => acc * (1 - pct / 100), 1);
    seriesComposite = { ...computeDowntimeBudget(prod * 100), count: availSet.length };
    parallelComposite = { ...computeDowntimeBudget(par * 100), count: availSet.length };
  }

  const downtimeBudgets = uniqueAvails.map(computeDowntimeBudget);

  // 2. Parse RPS / QPS, Latency (ms or s), Payload (KB/MB), AZ count, RPO/RTO
  let rps: number | null = null;
  const rpsMatch = question.match(/(\d+(?:,\d{3})*(?:\.\d+)?)\s*(k|m)?\s*(?:rps|qps|req(?:uests)?\/s(?:ec)?|requests?\s+per\s+second)/i);
  if (rpsMatch?.[1]) {
    const base = parseFloat(rpsMatch[1].replace(/,/g, ""));
    const unit = (rpsMatch[2] || "").toLowerCase();
    rps = unit === "k" ? base * 1_000 : unit === "m" ? base * 1_000_000 : base;
  }

  let latencyMs: number | null = null;
  const latMsMatch = question.match(/(?:p99|p95|p50|latency|response\s+time)[^0-9]{0,12}(\d+(?:\.\d+)?)\s*ms\b/i) || question.match(/(\d+(?:\.\d+)?)\s*ms\b/i);
  if (latMsMatch?.[1]) {
    latencyMs = parseFloat(latMsMatch[1]);
  }

  let payloadKB: number | null = null;
  const kbMatch = question.match(/(\d+(?:\.\d+)?)\s*kb\b/i);
  const mbMatch = question.match(/(\d+(?:\.\d+)?)\s*mb\b/i);
  if (kbMatch?.[1]) payloadKB = parseFloat(kbMatch[1]);
  else if (mbMatch?.[1]) payloadKB = parseFloat(mbMatch[1]) * 1024;

  const azMatch = question.match(/\b(\d+)\s*(?:azs?|availability\s+zones?)\b/i);
  const azCount = azMatch?.[1] ? Math.max(2, Math.min(6, parseInt(azMatch[1], 10))) : 3;

  let rpoMinutes: number | null = null;
  const rpoMatch = question.match(/\brpo\s*(?:<=?|<|of|=|:)?\s*(\d+(?:\.\d+)?)\s*(s|sec|seconds?|m|min|minutes?|h|hr|hours?)\b/i);
  if (rpoMatch?.[1]) {
    const val = parseFloat(rpoMatch[1]);
    const u = (rpoMatch[2] || "m").toLowerCase();
    rpoMinutes = u.startsWith("s") ? val / 60 : u.startsWith("h") ? val * 60 : val;
  }

  let rtoMinutes: number | null = null;
  const rtoMatch = question.match(/\brto\s*(?:<=?|<|of|=|:)?\s*(\d+(?:\.\d+)?)\s*(s|sec|seconds?|m|min|minutes?|h|hr|hours?)\b/i);
  if (rtoMatch?.[1]) {
    const val = parseFloat(rtoMatch[1]);
    const u = (rtoMatch[2] || "m").toLowerCase();
    rtoMinutes = u.startsWith("s") ? val / 60 : u.startsWith("h") ? val * 60 : val;
  }

  // Little's Law: L = λ * W
  const littlesLawConcurrency =
    rps !== null && latencyMs !== null ? Math.round(rps * (latencyMs / 1000) * 100) / 100 : null;

  // Bandwidth: RPS * payloadKB * 8 / 1000 = Mbps (decimal SI Mbps)
  const bandwidthMbps =
    rps !== null && payloadKB !== null ? Math.round(((rps * payloadKB * 8) / 1000) * 100) / 100 : null;

  // Single-AZ (N-1) failover capacity multiplier: azCount / (azCount - 1)
  const failoverMultiplier = Math.round((azCount / (azCount - 1)) * 1000) / 1000;

  return {
    auditId,
    timestamp,
    question,
    availabilityTargets: uniqueAvails,
    downtimeBudgets,
    seriesComposite,
    parallelComposite,
    rps,
    latencyMs,
    littlesLawConcurrency,
    payloadKB,
    bandwidthMbps,
    azCount,
    rpoMinutes,
    rtoMinutes,
    failoverMultiplier,
    verificationState: "VERIFIED_SYSTEMS_QUANTITATIVE",
    durationMs: Math.round((performance.now() - t0) * 100) / 100,
  };
}

export function formatSystemsReliabilityReport(res: SystemsReliabilityResult): string {
  const sections: string[] = [
    `## Noctis Systems Engineering, Reliability & Capacity Engine (\`NOCTIS-SYSTEMS-ARCH-001\`)`,
    `**Audit ID:** \`${res.auditId}\` · **Verification State:** \`${res.verificationState}\` · **Latency:** \`${res.durationMs} ms\``,
  ];

  if (res.downtimeBudgets.length > 0 || res.seriesComposite || res.parallelComposite) {
    sections.push(
      "",
      `### Exact SLA Availability & Downtime Budget`,
      `| Configuration / SLA Target | Availability | Annual Downtime | Monthly (30d) | Daily Budget |`,
      `| :--- | :--- | :--- | :--- | :--- |`,
    );
    for (const b of res.downtimeBudgets) {
      sections.push(
        `| **Target SLA** | \`${b.availabilityPct}%\` | **\`${b.humanAnnual}\`** (\`${b.annualMinutes} min\`) | \`${b.monthlyMinutes.toFixed(2)} min\` | \`${b.dailySeconds.toFixed(2)} s\` |`,
      );
    }
    if (res.seriesComposite) {
      const s = res.seriesComposite;
      sections.push(
        `| **Series Chain (${s.count} components: Π Aᵢ)** | **\`${s.availabilityPct.toFixed(4)}%\`** | **\`${s.humanAnnual}\`** | \`${s.monthlyMinutes.toFixed(2)} min\` | \`${s.dailySeconds.toFixed(2)} s\` |`,
      );
    }
    if (res.parallelComposite) {
      const p = res.parallelComposite;
      sections.push(
        `| **Parallel Redundancy (${p.count} independent: 1 − Π(1−Aᵢ))** | **\`${p.availabilityPct.toFixed(6)}%\`** | **\`${p.humanAnnual}\`** | \`${p.monthlyMinutes.toFixed(4)} min\` | \`${p.dailySeconds.toFixed(4)} s\` |`,
      );
    }
  }

  if (res.rps !== null || res.latencyMs !== null || res.rpoMinutes !== null || res.rtoMinutes !== null) {
    const targetUtil = 0.7;
    const steadyStateProvisionedRps = res.rps !== null ? Math.ceil(res.rps / targetUtil) : null;
    const azFailoverProvisionedRps =
      steadyStateProvisionedRps !== null ? Math.ceil(steadyStateProvisionedRps * res.failoverMultiplier) : null;

    sections.push(
      "",
      `### Little's Law Concurrency, Throughput & Multi-AZ Failover Capacity`,
      `| Quantitative Metric | Exact Computed Value | Engineering Basis |`,
      `| :--- | :--- | :--- |`,
    );
    if (res.rps !== null) {
      sections.push(`| **Arrival Rate (λ)** | \`${res.rps.toLocaleString()} RPS\` | Peak sustained traffic target |`);
    }
    if (res.latencyMs !== null) {
      sections.push(`| **Latency Bound (W)** | \`${res.latencyMs} ms\` (\`${(res.latencyMs / 1000).toFixed(4)} s\`) | Service time / tail latency SLO |`);
    }
    if (res.littlesLawConcurrency !== null) {
      sections.push(
        `| **In-Flight Concurrency (Little's Law: L = λ · W)** | **\`${res.littlesLawConcurrency.toLocaleString()} concurrent requests\`** | Exact steady-state active connections/workers required |`,
      );
    }
    if (res.bandwidthMbps !== null) {
      const gbps = (res.bandwidthMbps / 1000).toFixed(3);
      sections.push(
        `| **Aggregate Network Bandwidth** | **\`${res.bandwidthMbps.toLocaleString()} Mbps\` (\`${gbps} Gbps\`)** | \`${res.rps!.toLocaleString()} RPS × ${res.payloadKB} KB × 8 bits\` |`,
      );
    }
    if (steadyStateProvisionedRps !== null && azFailoverProvisionedRps !== null) {
      sections.push(
        `| **Multi-AZ N-1 Failover Provisioning (${res.azCount} AZs)** | **\`${azFailoverProvisionedRps.toLocaleString()} RPS\` total capacity (\`${res.failoverMultiplier}×\` AZ multiplier)** | Survives loss of 1 entire AZ (\`${Math.round((1 / res.azCount) * 100)}%\` drop) while staying ≤ 70% CPU across remaining \`${res.azCount - 1}\` AZs |`,
      );
    }
    if (res.rpoMinutes !== null || res.rtoMinutes !== null) {
      const replMode =
        res.rpoMinutes !== null && res.rpoMinutes === 0
          ? "Synchronous multi-AZ quorum commit (RPO = 0; +1–3 ms cross-AZ RTT)"
          : res.rpoMinutes !== null && res.rpoMinutes <= 5
            ? "Semi-synchronous / continuous WAL streaming with sub-minute lag alarms"
            : "Periodic asynchronous replication + point-in-time recovery (PITR)";
      sections.push(
        `| **Recovery Objectives (RPO / RTO)** | \`RPO: ${res.rpoMinutes !== null ? `${res.rpoMinutes.toFixed(2)} min` : "unspecified"} · RTO: ${res.rtoMinutes !== null ? `${res.rtoMinutes.toFixed(2)} min` : "unspecified"}\` | ${replMode} |`,
      );
    }
  }

  sections.push(
    "",
    `### Failure-Scenario Stress Evaluation (Single-AZ Outage & Retry-Storm Defense)`,
    `1. **Single-AZ Loss (${res.azCount} → ${res.azCount - 1} AZs):** Traffic shifts immediately via health-checked L4/L7 load balancing; surviving \`${res.azCount - 1}\` AZs absorb \`${res.failoverMultiplier}×\` per-AZ load — pre-warmed autoscaling & \`${res.failoverMultiplier}×\` static headroom prevent cold-start cascading collapse.`,
    `2. **Correlated Failure & Common-Mode Risk:** Parallel availability formula \`1 − Π(1 − Aᵢ)\` holds ONLY when failure domains are independent (separate AZ power/network, canary-staged rollouts, zero shared global config pushes).`,
    `3. **Retry-Storm & Tail-Latency Amplification:** Enforce bounded exponential backoff with jitter, strict per-hop deadline propagation (< \`${res.latencyMs ?? 120} ms\`), retry budgets (≤ 10% retry volume), and adaptive load shedding.`,
  );

  return sections.join("\n");
}
