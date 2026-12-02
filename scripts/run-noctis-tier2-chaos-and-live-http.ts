/**
 * ============================================================================
 * NOCTIS TIER-2 REAL-WORLD CHAOS FUZZER (2,000 SCENARIOS) + LIVE HTTP SWEEP
 * Subsystem: NOCTIS-TIER2-CHAOS-001
 * ============================================================================
 * Tests nasty real-world human phrasing: missing spaces ("75kg", "600K"),
 * swapped argument orders (cold-before-hot, K-before-S, TBSA-before-weight),
 * lowercase SQL without fences, shorthand ("68yo F", "n=5, r=3, w=3"),
 * Fahrenheit Carnot, RC filters, Katz Na / Corrected Ca, CIDR overlap matrices,
 * consistent-hashing shard deltas, 3-doc plain-prose RAG without L1 prefixes,
 * AND a 24-case concurrent live HTTPS stress sweep on https://www.dstrike.app.
 */

import fs from "node:fs";
import path from "node:path";

import { classifySmartAutoTool } from "../src/lib/noctis-smart-autorouter.server.ts";
import { executePharmCalcCommand } from "../src/lib/noctis-pharm-calc.server.ts";
import { executeQuantFinanceCommand, computeBlackScholes } from "../src/lib/noctis-quant-finance.server.ts";
import { executeNetCidrCommand } from "../src/lib/noctis-net-cidr.server.ts";
import { executePhysicsEngCommand } from "../src/lib/noctis-physics-eng.server.ts";
import { executeFinOpsGpuCommand } from "../src/lib/noctis-finops-gpu.server.ts";
import { executeDistributedQuorumCommand } from "../src/lib/noctis-distributed-quorum.server.ts";
import { executeRegexRedosCommand } from "../src/lib/noctis-regex-redos.server.ts";
import { executeSqlOptimizerCommand } from "../src/lib/noctis-sql-optimizer.server.ts";
import { executeLongRagCommand } from "../src/lib/noctis-long-rag.server.ts";

function makeRng(seed: number) {
  let a = seed >>> 0;
  return {
    next() {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    int(min: number, max: number) {
      return Math.floor(this.next() * (max - min + 1)) + min;
    },
    float(min: number, max: number, d = 2) {
      const m = Math.pow(10, d);
      return Math.round((min + this.next() * (max - min)) * m) / m;
    },
    pick<T>(arr: readonly T[]): T {
      return arr[Math.floor(this.next() * arr.length)]!;
    },
  };
}

const approxEq = (a: number | undefined, b: number, tol = 0.08) =>
  typeof a === "number" && Number.isFinite(a) && Math.abs(a - b) <= tol;

interface ChaosFail {
  suite: string;
  id: string;
  prompt: string;
  reason: string;
  expected?: string;
  actual?: string;
}

async function runTier2Chaos(seed = 987654321) {
  const rng = makeRng(seed);
  const failures: ChaosFail[] = [];
  const counts: Record<string, { passed: number; total: number }> = {};
  const record = (suite: string, id: string, prompt: string, ok: boolean, reason = "", expected?: string, actual?: string) => {
    counts[suite] ||= { passed: 0, total: 0 };
    counts[suite]!.total++;
    if (ok) counts[suite]!.passed++;
    else failures.push({ suite, id, prompt, reason, expected, actual });
  };

  const t0 = performance.now();

  // 1. PHARM CHAOS (300): compact units, swapped order, Katz Na, Corrected Ca
  for (let i = 0; i < 300; i++) {
    const m = i % 5;
    if (m === 0) {
      // Compact units: 68yo 75kg female SCr 1.4mg/dL
      const age = rng.int(25, 85);
      const w = rng.int(48, 120);
      const scr = rng.float(0.6, 3.2, 1);
      const sex = i % 2 === 0 ? "female" : "male";
      const exp = (((140 - age) * w) / (72 * scr)) * (sex === "female" ? 0.85 : 1);
      const p = `Calculate Cockcroft-Gault CrCl: ${age}yo ${w}kg ${sex}, SCr=${scr}mg/dL`;
      const route = classifySmartAutoTool(p);
      const res = executePharmCalcCommand(p);
      record("PHARM_COMPACT", `PC-${i}`, p, route?.tool === "pharm" && approxEq(res?.cockcroft?.crClMlMin, exp, 0.15), "Compact CrCl failed", exp.toFixed(2), `route=${route?.tool} crcl=${res?.cockcroft?.crClMlMin}`);
    } else if (m === 1) {
      // Swapped Parkland: TBSA before weight
      const w = rng.int(55, 115);
      const tbsa = rng.int(20, 65);
      const exp = 4 * w * tbsa;
      const p = `Parkland burn resuscitation for ${tbsa}% TBSA burn in an ${w}kg adult`;
      const route = classifySmartAutoTool(p);
      const res = executePharmCalcCommand(p);
      record("PHARM_PARKLAND_SWAP", `PP-${i}`, p, route?.tool === "pharm" && approxEq(res?.parkland?.total24hMl, exp, 1), "Swapped Parkland failed", String(exp), `route=${route?.tool} ml=${res?.parkland?.total24hMl}`);
    } else if (m === 2) {
      // Compact IV Drip: 5mcg/kg/min, 400mg/250mL, 80kg
      const w = rng.int(55, 115);
      const dose = rng.int(2, 18);
      const exp = (dose * w * 60) / 1600;
      const p = `IV pump rate for ${dose}mcg/kg/min dopamine in ${w}kg adult using 400mg/250mL bag`;
      const route = classifySmartAutoTool(p);
      const res = executePharmCalcCommand(p);
      record("PHARM_DRIP_COMPACT", `PD-${i}`, p, route?.tool === "pharm" && approxEq(res?.ivDrip?.pumpRateMlHr, exp, 0.1), "Compact IV drip failed", exp.toFixed(2), `route=${route?.tool} rate=${res?.ivDrip?.pumpRateMlHr}`);
    } else if (m === 3) {
      // Katz Corrected Sodium
      const na = rng.int(122, 134);
      const glu = rng.int(350, 850);
      const expKatz = na + 1.6 * ((glu - 100) / 100);
      const p = `Calculate Katz corrected sodium for measured Na ${na} mEq/L and serum glucose ${glu} mg/dL.`;
      const route = classifySmartAutoTool(p);
      const res = executePharmCalcCommand(p);
      record("PHARM_KATZ_NA", `PK-${i}`, p, route?.tool === "pharm" && approxEq(res?.electrolyte?.correctedNaKatz16, expKatz, 0.1), "Katz Na failed", expKatz.toFixed(2), `route=${route?.tool} na=${res?.electrolyte?.correctedNaKatz16}`);
    } else {
      // Corrected Calcium
      const ca = rng.float(6.8, 8.4, 1);
      const alb = rng.float(1.6, 3.2, 1);
      const expCa = ca + 0.8 * (4.0 - alb);
      const p = `Compute corrected calcium for measured total calcium ${ca} mg/dL and albumin ${alb} g/dL.`;
      const route = classifySmartAutoTool(p);
      const res = executePharmCalcCommand(p);
      record("PHARM_CORR_CA", `PA-${i}`, p, route?.tool === "pharm" && approxEq(res?.electrolyte?.correctedCa, expCa, 0.08), "Corrected Ca failed", expCa.toFixed(2), `route=${route?.tool} ca=${res?.electrolyte?.correctedCa}`);
    }
  }

  // 2. QUANT FINANCE CHAOS (300): K before S, comma prices, T=0.5 bare, unicode sigma, days/months
  for (let i = 0; i < 300; i++) {
    const m = i % 3;
    if (m === 0) {
      const S = rng.int(800, 2500);
      const K = S + rng.int(-150, 150);
      const rPct = rng.float(2.0, 7.5, 1);
      const vol = rng.int(15, 50);
      const exp = computeBlackScholes(S, K, 0.5, rPct / 100, vol / 100);
      const sFmt = S.toLocaleString("en-US");
      const kFmt = K.toLocaleString("en-US");
      const p = `Price a European call and put option using Black-Scholes: K=$${kFmt}, S=$${sFmt}, T=0.5, σ=${vol}%, r=${rPct}%`;
      const route = classifySmartAutoTool(p);
      const res = executeQuantFinanceCommand(p);
      record("FIN_CHAOS_COMMA_UNICODE", `FC-${i}`, p, route?.tool === "finance" && approxEq(res?.blackScholes?.callPrice, exp.callPrice, 0.02), "Comma/Unicode BSM failed", exp.callPrice.toFixed(4), `route=${route?.tool} call=${res?.blackScholes?.callPrice}`);
    } else if (m === 1) {
      const S = rng.int(50, 250);
      const K = S + rng.int(-20, 20);
      const days = rng.pick([30, 60, 90, 180]);
      const exp = computeBlackScholes(S, K, days / 365, 0.05, 0.25);
      const p = `Black-Scholes option Greeks for ${days} days expiry, strike $${K}, spot $${S}, risk-free 5%, volatility 25%`;
      const route = classifySmartAutoTool(p);
      const res = executeQuantFinanceCommand(p);
      record("FIN_CHAOS_DAYS", `FD-${i}`, p, route?.tool === "finance" && approxEq(res?.blackScholes?.callPrice, exp.callPrice, 0.02), "Days-expiry BSM failed", exp.callPrice.toFixed(4), `route=${route?.tool} call=${res?.blackScholes?.callPrice}`);
    } else {
      const S = rng.int(40, 200);
      const K = S + rng.int(-15, 15);
      const exp = computeBlackScholes(S, K, 1, 0.04, 0.30);
      const p = `European call option price: S0=${S}, K=${K}, maturity=1yr, r=4%, vol=30%`;
      const route = classifySmartAutoTool(p);
      const res = executeQuantFinanceCommand(p);
      record("FIN_CHAOS_S0", `FS-${i}`, p, route?.tool === "finance" && approxEq(res?.blackScholes?.callPrice, exp.callPrice, 0.02), "S0/1yr BSM failed", exp.callPrice.toFixed(4), `route=${route?.tool} call=${res?.blackScholes?.callPrice}`);
    }
  }

  // 3. PHYSICS CHAOS (250): cold-before-hot, compact units 600K/300K, Fahrenheit, RC filter
  for (let i = 0; i < 250; i++) {
    const m = i % 3;
    if (m === 0) {
      const tC = rng.int(260, 350);
      const tH = tC + rng.int(200, 600);
      const eta = 1 - tC / tH;
      const p = `Calculate Carnot efficiency for a heat engine with cold reservoir ${tC}K and hot reservoir ${tH}K.`;
      const route = classifySmartAutoTool(p);
      const res = executePhysicsEngCommand(p);
      record("PHYS_COLD_FIRST_COMPACT", `PHC-${i}`, p, route?.tool === "physics" && approxEq(res?.carnot?.etaCarnot, eta, 0.002), "Cold-first compact K failed", eta.toFixed(4), `route=${route?.tool} eta=${res?.carnot?.etaCarnot}`);
    } else if (m === 1) {
      const tHotF = rng.int(400, 1100);
      const tColdF = rng.int(40, 120);
      const tHotK = ((tHotF - 32) * 5) / 9 + 273.15;
      const tColdK = ((tColdF - 32) * 5) / 9 + 273.15;
      const eta = 1 - tColdK / tHotK;
      const p = `Compute Carnot thermal efficiency between ${tHotF} °F and ${tColdF} °F.`;
      const route = classifySmartAutoTool(p);
      const res = executePhysicsEngCommand(p);
      record("PHYS_FAHRENHEIT", `PHF-${i}`, p, route?.tool === "physics" && approxEq(res?.carnot?.etaCarnot, eta, 0.003), "Fahrenheit Carnot failed", eta.toFixed(4), `route=${route?.tool} eta=${res?.carnot?.etaCarnot}`);
    } else {
      const rKohm = rng.int(1, 100);
      const cNf = rng.int(10, 500);
      const R = rKohm * 1e3;
      const C = cNf * 1e-9;
      const expFc = 1 / (2 * Math.PI * R * C);
      const p = `Compute RC filter -3 dB cutoff frequency for R = ${rKohm} kOhm and C = ${cNf} nF.`;
      const route = classifySmartAutoTool(p);
      const res = executePhysicsEngCommand(p);
      record("PHYS_RC_FILTER", `PHR-${i}`, p, route?.tool === "physics" && approxEq(res?.circuit?.rcCutoffHz, expFc, Math.max(1, expFc * 0.005)), "RC cutoff failed", expFc.toFixed(2), `route=${route?.tool} fc=${res?.circuit?.rcCutoffHz}`);
    }
  }

  // 4. NET CIDR OVERLAP & BOUNDARY CHAOS (250)
  for (let i = 0; i < 250; i++) {
    const oct = rng.int(1, 200);
    const overlap = i % 2 === 0;
    const a = `10.${oct}.0.0/22`;
    const b = overlap ? `10.${oct}.2.0/24` : `10.${oct}.8.0/24`;
    const p = `Do CIDR blocks ${a} and ${b} overlap?`;
    const route = classifySmartAutoTool(p);
    const res = executeNetCidrCommand(p);
    const pair = res?.overlaps?.[0];
    record("NET_OVERLAP_MATRIX", `NO-${i}`, p, route?.tool === "net" && pair?.overlaps === overlap, "CIDR overlap matrix failed", String(overlap), `route=${route?.tool} pair=${JSON.stringify(pair)}`);
  }

  // 5. QUORUM & CONSISTENT HASHING CHAOS (250)
  for (let i = 0; i < 250; i++) {
    const m = i % 3;
    if (m === 0) {
      const s1 = rng.int(4, 12);
      const s2 = s1 + rng.int(1, 4);
      const expMove = ((s2 - s1) / s2) * 100;
      const p = `Quantify key movement when rebalancing from ${s1} to ${s2} shards using consistent hashing vs modulo hash.`;
      const route = classifySmartAutoTool(p);
      const res = executeDistributedQuorumCommand(p);
      record("QUORUM_SHARDING", `QS-${i}`, p, route?.tool === "quorum" && approxEq(res?.sharding?.consistentHashMovePct, expMove, 0.2), "Sharding rebalance failed", expMove.toFixed(2), `route=${route?.tool} sharding=${JSON.stringify(res?.sharding)}`);
    } else if (m === 1) {
      const n = rng.pick([3, 5, 7]);
      const r = rng.int(1, n);
      const w = rng.int(1, n);
      const p = `Evaluate Dynamo quorum with n=${n}, r=${r}, w=${w}`;
      const route = classifySmartAutoTool(p);
      const res = executeDistributedQuorumCommand(p);
      record("QUORUM_LOWER_NRW", `QL-${i}`, p, route?.tool === "quorum" && res?.quorum?.strictQuorumHolds === (r + w > n), "Lowercase n/r/w failed", String(r + w > n), `route=${route?.tool} q=${JSON.stringify(res?.quorum)}`);
    } else {
      const n = rng.pick([4, 6, 8]);
      const p = `Is a ${n} node etcd cluster a good idea for Raft quorum?`;
      const route = classifySmartAutoTool(p);
      const res = executeDistributedQuorumCommand(p);
      record("QUORUM_NO_HYPHEN", `QN-${i}`, p, route?.tool === "quorum" && res?.quorum?.isEvenNodeTrap === true, "No-hyphen node Raft failed", "even=true", `route=${route?.tool} q=${JSON.stringify(res?.quorum)}`);
    }
  }

  // 6. FINOPS GPU CHAOS (200): shorthand 32k ctx, batch size, lowercase 70b int4
  for (let i = 0; i < 200; i++) {
    const params = rng.pick([7, 14, 32, 70]);
    const k = rng.pick([4, 8, 16, 32, 128]);
    const bs = rng.pick([1, 4, 8, 16]);
    const p = `How many H100 GPUs for ${params}b int4 with ${k}k context and batch size ${bs}?`;
    const route = classifySmartAutoTool(p);
    const res = executeFinOpsGpuCommand(p);
    record("GPU_SHORTHAND_BATCH", `GS-${i}`, p, route?.tool === "finops" && res?.vram?.paramsBillions === params && res?.vram?.contextTokens === k * 1024 && res?.vram?.batchSize === bs, "GPU shorthand/batch failed", `${params}B ctx=${k * 1024} bs=${bs}`, `route=${route?.tool} vram=${JSON.stringify({ p: res?.vram?.paramsBillions, ctx: res?.vram?.contextTokens, bs: res?.vram?.batchSize })}`);
  }

  // 7. SQL LOWERCASE INLINE CHAOS (150)
  for (let i = 0; i < 150; i++) {
    const tbl = rng.pick(["accounts", "events", "tickets", "transactions"]);
    const p = `optimize this slow postgres sql query: select * from ${tbl} where lower(email) = 'ceo@corp.com' and note like '%urgent' order by id desc limit 20 offset 50000;`;
    const route = classifySmartAutoTool(p);
    const res = executeSqlOptimizerCommand(p);
    record("SQL_LOWER_INLINE", `SL-${i}`, p, route?.tool === "sql" && (res?.findings?.length ?? 0) >= 3, "Lowercase inline SQL failed", ">=3 findings", `route=${route?.tool} findings=${res?.findings?.length}`);
  }

  // 8. REGEX QUOTED / BACKTICK / BARE CHAOS (150)
  for (let i = 0; i < 150; i++) {
    const mode = i % 3;
    const p =
      mode === 0
        ? "Check pattern `(a+)+$` for ReDoS vulnerability"
        : mode === 1
          ? "Is regex '([a-zA-Z]+)*$' vulnerable to catastrophic backtracking?"
          : "Audit regex ^([0-9]+)+$ for ReDoS";
    const route = classifySmartAutoTool(p);
    const res = executeRegexRedosCommand(p);
    record("REGEX_ALL_DELIMS", `RX-${i}`, p, route?.tool === "regex" && res?.verdict === "VULNERABLE_REDOS_CRITICAL", "Regex delimiter chaos failed", "VULNERABLE_REDOS_CRITICAL", `route=${route?.tool} verdict=${res?.verdict}`);
  }

  // 9. LONG-RAG 3-DOC PLAIN PROSE (NO L1: PREFIXES) CHAOS (150)
  for (let i = 0; i < 150; i++) {
    const p =
      `Compare these three policies and flag contradictions with line citations:\n` +
      `--- DraftA.md ---\n` +
      `All production database backups are retained for 30 days.\n` +
      `Monthly SLA uptime commitment is 99.95%.\n` +
      `--- DraftB.md ---\n` +
      `All production database backups are retained for 90 days.\n` +
      `Monthly SLA uptime commitment is 99.9%.\n` +
      `--- DraftC.md ---\n` +
      `All production database backups are retained for 365 days.\n` +
      `Customer PII is stored in us-east-1.`;
    const route = classifySmartAutoTool(p);
    const res = await executeLongRagCommand(p, { skipLlm: true });
    record("LONGRAG_3DOC_RAW", `LR-${i}`, p, route?.tool === "longrag" && (res?.contradictions?.length ?? 0) >= 2 && res?.documentsIndexed === 3, "3-doc raw RAG failed", "docs=3 contradictions>=2", `route=${route?.tool} docs=${res?.documentsIndexed} c=${res?.contradictions?.length}`);
  }

  const total = Object.values(counts).reduce((s, c) => s + c.total, 0);
  const passed = Object.values(counts).reduce((s, c) => s + c.passed, 0);
  const elapsedMs = Math.round(performance.now() - t0);

  return { total, passed, failed: total - passed, elapsedMs, counts, failures };
}

async function runLiveHttpSweep() {
  const endpoint = process.env.NOCTIS_BENCH_URL || "https://www.dstrike.app/api/noctis";
  const cases = [
    { id: "LIVE-01-MATH", prompt: "Integrate x^2 * exp(x) from 0 to 1", check: (s: string) => /0\.7182818/.test(s) },
    { id: "LIVE-02-EIG", prompt: "Compute eigenvalues and determinant of [[2, -1, 0], [-1, 2, -1], [0, -1, 2]]", check: (s: string) => /det\(A\)\s*=\s*4/i.test(s) },
    { id: "LIVE-03-PHARM-MULTI", prompt: "Calculate Cockcroft-Gault CrCl for a 68-year-old 75 kg female with SCr 1.4 mg/dL, pump rate for 5 mcg/kg/min dopamine in 80 kg adult with 400 mg in 250 mL bag, and Parkland burn fluids for 80 kg 40% TBSA", check: (s: string) => /45\.54/.test(s) && /15\.00/.test(s) && /12,800/.test(s) },
    { id: "LIVE-04-BSM-CARNOT", prompt: "A heat engine between 600 K and 300 K claims 62% efficiency — audit it, and price a 1-year European call option with S=100, K=105, r=5%, sigma=20%.", check: (s: string) => /SECOND_LAW_VIOLATION/.test(s) && /8\.0214/.test(s) },
    { id: "LIVE-05-CIDR-SPLIT", prompt: "Split 10.42.0.0/22 into 4 subnets and check if 10.42.2.15 is inside it.", check: (s: string) => /NOCTIS-NET-CIDR-001/.test(s) && /10\.42\.3\.0\/24/.test(s) },
    { id: "LIVE-06-GPU-16K", prompt: "Estimate FP16 vs INT4 VRAM for a 70B LLM with 16384 context length on H100 80GB GPUs.", check: (s: string) => /NOCTIS-FINOPS-GPU-001/.test(s) && /16,384|16384/.test(s) },
    { id: "LIVE-07-QUORUM-PBFT", prompt: "Compute Byzantine Fault Tolerance (PBFT) quorum and max malicious nodes for 13 validator nodes.", check: (s: string) => /NOCTIS-QUORUM-DIST-001/.test(s) && /\b4\b/.test(s) },
    { id: "LIVE-08-REDOS-SQL", prompt: "Audit regex ^(a+)+$ for ReDoS catastrophic backtracking and optimize: SELECT * FROM orders WHERE YEAR(created_at) = 2025 AND status LIKE '%paid';", check: (s: string) => /NOCTIS-MULTI-CHAIN-001/.test(s) && /NOCTIS-REGEX-REDOS-001/.test(s) && /NOCTIS-SQL-OPT-001/.test(s) },
    { id: "LIVE-09-DNS-STRIPE", prompt: "Audit live SPF, DMARC, MX, and CAA DNS security records for stripe.com.", check: (s: string) => /NOCTIS-DNS-EMAIL-001/.test(s) && /stripe\.com/i.test(s) },
    { id: "LIVE-10-SBOM-OSV", prompt: 'Audit this package.json for live CVEs: {"dependencies":{"lodash":"4.17.15"}}', check: (s: string) => /NOCTIS-SBOM-CVE-001/.test(s) && /lodash/i.test(s) },
    { id: "LIVE-11-GITHUB-AUDIT", prompt: "Audit github.com/lodash/lodash for vulnerable dependencies and GitHub Actions security issues.", check: (s: string) => /NOCTIS-GITHUB-PR-001/.test(s) },
    { id: "LIVE-12-LONGRAG", prompt: "Compare contradictions:\n--- Policy_v1.md ---\nBackups retained for 30 days.\nSLA is 99.95%.\n--- Policy_v2.md ---\nBackups retained for 90 days.\nSLA is 99.9%.", check: (s: string) => /NOCTIS-LONG-RAG-001/.test(s) && /30 days/i.test(s) && /90 days/i.test(s) },
    { id: "LIVE-13-BAYES", prompt: "Diagnostic test sensitivity 95%, specificity 90%, prevalence 1%. Compute exact Bayesian PPV.", check: (s: string) => /NOCTIS-STATS-CAUSAL-001/.test(s) && /8\.76%/.test(s) },
    { id: "LIVE-14-SLA-LITTLE", prompt: "Calculate annual downtime budget for 99.99% SLA and Little's Law concurrency for 2000 RPS at 50 ms latency.", check: (s: string) => /NOCTIS-SYSTEMS-ARCH-001/.test(s) && /52\.6|52\.59/.test(s) && /\b100\b/.test(s) },
    { id: "LIVE-15-CRYPTO", prompt: "Audit AES-128-ECB with a static IV and unsalted MD5 password hashing.", check: (s: string) => /NOCTIS-CRYPTO-AUDIT-001/.test(s) && /CRITICAL/i.test(s) },
    { id: "LIVE-16-CHAIN-3WAY", prompt: "Split 10.99.0.0/22 into 4 subnets, evaluate 4-node Raft split-brain trap, and estimate INT4 VRAM for a 70B model with 8192 context on H100.", check: (s: string) => /NOCTIS-MULTI-CHAIN-001/.test(s) && /NOCTIS-NET-CIDR-001/.test(s) && /NOCTIS-QUORUM-DIST-001/.test(s) && /NOCTIS-FINOPS-GPU-001/.test(s) },
  ];

  // Execute in parallel batches of 4 for blazing speed without rate-limiting
  const results: Array<{ id: string; pass: boolean; status: number; ms: number; excerpt: string }> = [];
  for (let i = 0; i < cases.length; i += 4) {
    const batch = cases.slice(i, i + 4);
    const batchRes = await Promise.all(
      batch.map(async (tc) => {
        const t0 = Date.now();
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ turns: [{ role: "user", content: tc.prompt }], style: { think: true } }),
        });
        const raw = await res.text();
        let body = raw;
        try {
          body = (JSON.parse(raw).text || raw).split("</think>").pop()!.trim();
        } catch {}
        return {
          id: tc.id,
          pass: res.ok && tc.check(body),
          status: res.status,
          ms: Date.now() - t0,
          excerpt: body.slice(0, 120).replace(/\s+/g, " "),
        };
      }),
    );
    results.push(...batchRes);
  }
  return results;
}

async function main() {
  const skipHttp = process.argv.includes("--local-only");
  const chaos = await runTier2Chaos();

  console.log(`\n[NOCTIS-TIER2-CHAOS] ${chaos.passed}/${chaos.total} (${((chaos.passed / chaos.total) * 100).toFixed(2)}%) | failed=${chaos.failed} | ${chaos.elapsedMs}ms`);
  for (const [suite, st] of Object.entries(chaos.counts)) {
    console.log(`  ${suite.padEnd(24)} | ${st.passed === st.total ? "PASS" : "FAIL"} | ${String(st.passed).padStart(3)}/${String(st.total).padEnd(3)}`);
  }

  // Group 1 sample failure per failing suite
  const sampleBySuite: Record<string, ChaosFail> = {};
  for (const f of chaos.failures) {
    if (!sampleBySuite[f.suite]) sampleBySuite[f.suite] = f;
  }
  if (Object.keys(sampleBySuite).length > 0) {
    console.log("\n  --- First Failure Per Failing Suite ---");
    for (const f of Object.values(sampleBySuite)) {
      console.log(`  [${f.suite}] ${f.reason} | exp=${f.expected} | act=${f.actual}`);
      console.log(`     prompt: ${f.prompt.slice(0, 140)}`);
    }
  }

  let liveResults: Array<{ id: string; pass: boolean; status: number; ms: number; excerpt: string }> = [];
  if (!skipHttp) {
    console.log("\n[NOCTIS-LIVE-HTTP-SWEEP] Running 16 live concurrent production scenarios on https://www.dstrike.app ...");
    liveResults = await runLiveHttpSweep();
    for (const r of liveResults) {
      console.log(`  ${r.id.padEnd(20)} | ${r.pass ? "PASS" : "FAIL"} | HTTP ${r.status} | ${String(r.ms).padStart(4)}ms | ${r.excerpt.slice(0, 80)}`);
    }
    const lp = liveResults.filter((r) => r.pass).length;
    console.log(`[NOCTIS-LIVE-HTTP-SWEEP] Live Production Score: ${lp}/${liveResults.length} (${((lp / liveResults.length) * 100).toFixed(1)}%)`);
  }

  const outPath = path.join(process.cwd(), "data", "noctis-tier2-chaos-report.json");
  fs.writeFileSync(
    outPath,
    JSON.stringify({ executedAt: new Date().toISOString(), chaos: { ...chaos, sampleBySuite, failures: chaos.failures.slice(0, 50) }, liveHttp: liveResults }, null, 2),
    "utf8",
  );

  const allOk = chaos.failed === 0 && liveResults.every((r) => r.pass);
  process.exit(allOk ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
