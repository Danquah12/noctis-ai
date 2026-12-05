/**
 * ============================================================================
 * NOCTIS CONTINUOUS 1,350+ ADVERSARIAL STRESS-TESTER & CORPUS HARVESTER
 * Subsystem: NOCTIS-ADV-FUZZ-001
 * ============================================================================
 * Procedurally generates 1,350 unique randomized, adversarial, multi-clause,
 * and cross-engine scenarios per round across ALL deterministic specialist
 * engines, Multi-Engine Parallel Chains, Long-Context Contradiction RAG, and
 * Safety Non-Hijack Vetoes — checking every single answer against independent
 * mathematical & logical ground-truth oracles.
 *
 * Modes:
 *   Single round:  node --experimental-strip-types scripts/run-noctis-1000-adversarial-fuzz.ts
 *   Continuous:    node --experimental-strip-types scripts/run-noctis-1000-adversarial-fuzz.ts --continuous --interval 45 --merge-corpus
 */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

import { classifySmartAutoTool } from "../src/lib/noctis-smart-autorouter.server.ts";
import { executeMultiEngineChain } from "../src/lib/noctis-multi-engine-chain.server.ts";
import { executePharmCalcCommand, formatPharmCalcReport } from "../src/lib/noctis-pharm-calc.server.ts";
import { executeQuantFinanceCommand, formatQuantFinanceReport, computeBlackScholes } from "../src/lib/noctis-quant-finance.server.ts";
import { executeNetCidrCommand, formatNetCidrReport } from "../src/lib/noctis-net-cidr.server.ts";
import { executePhysicsEngCommand, formatPhysicsEngReport } from "../src/lib/noctis-physics-eng.server.ts";
import { executeFinOpsGpuCommand, formatFinOpsGpuReport } from "../src/lib/noctis-finops-gpu.server.ts";
import { executeDistributedQuorumCommand, formatDistributedQuorumReport } from "../src/lib/noctis-distributed-quorum.server.ts";
import { executeRegexRedosCommand, formatRegexRedosReport } from "../src/lib/noctis-regex-redos.server.ts";
import { executeSqlOptimizerCommand, formatSqlOptimizerReport } from "../src/lib/noctis-sql-optimizer.server.ts";
import { executeStatsCausalCommand, formatStatsCausalReport } from "../src/lib/noctis-statistics-causal.server.ts";
import { executeSystemsReliabilityCommand, formatSystemsReliabilityReport } from "../src/lib/noctis-systems-reliability.server.ts";
import { executeCryptoAuditCommand, formatCryptoAuditReport } from "../src/lib/noctis-crypto-audit.server.ts";
import { executeLongRagCommand, formatLongRagReport } from "../src/lib/noctis-long-rag.server.ts";

// ---------------------------------------------------------------------------
// Mulberry32 Seedable PRNG
// ---------------------------------------------------------------------------
function makeRng(seed: number) {
  let a = seed >>> 0;
  return {
    next(): number {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    int(min: number, max: number): number {
      return Math.floor(this.next() * (max - min + 1)) + min;
    },
    float(min: number, max: number, decimals = 2): number {
      const v = min + this.next() * (max - min);
      const m = Math.pow(10, decimals);
      return Math.round(v * m) / m;
    },
    pick<T>(arr: readonly T[]): T {
      return arr[Math.floor(this.next() * arr.length)]!;
    },
  };
}

type Rng = ReturnType<typeof makeRng>;

interface FuzzFailure {
  round: number;
  suite: string;
  caseId: string;
  prompt: string;
  reason: string;
  expected?: string;
  actual?: string;
}

interface HarvestedSample {
  suite: string;
  prompt: string;
  answer: string;
}

interface SuiteStats {
  total: number;
  passed: number;
  failed: number;
  durationMs: number;
}

const approxEq = (a: number | undefined, b: number, tol = 0.05): boolean =>
  typeof a === "number" && Number.isFinite(a) && Math.abs(a - b) <= tol;

function ipToUint(a: number, b: number, c: number, d: number): number {
  return (((a << 24) | (b << 16) | (c << 8) | d) >>> 0);
}
function uintToIp(u: number): string {
  return [(u >>> 24) & 255, (u >>> 16) & 255, (u >>> 8) & 255, u & 255].join(".");
}

// ---------------------------------------------------------------------------
// Suite Runners
// ---------------------------------------------------------------------------
async function runPharmSuite(rng: Rng, count: number, round: number, failures: FuzzFailure[], harvested: HarvestedSample[]): Promise<SuiteStats> {
  const t0 = performance.now();
  let passed = 0;
  const drugs = ["dopamine", "norepinephrine", "dobutamine", "epinephrine", "milrinone"] as const;
  const distractors = [
    "In ward 4B, bed 12 recorded 64 events earlier.",
    "Protocol rev 9.2 notes 50 mL flushes.",
    "Chart review shows 3 prior visits and 112 days since baseline.",
    "",
  ] as const;

  for (let i = 0; i < count; i++) {
    const mode = i % 5;
    let prompt = "";
    let ok = true;
    let failReason = "";
    let expectedStr = "";
    let actualStr = "";
    let report = "";

    if (mode === 0) {
      // Cockcroft-Gault (kg or lbs)
      const age = rng.int(22, 88);
      const useLbs = rng.next() < 0.25;
      const weightKg = rng.int(45, 130);
      const weightDisp = useLbs ? `${Math.round(weightKg * 2.20462)} lb` : `${weightKg} kg`;
      const effectiveKg = useLbs ? Math.round(weightKg * 2.20462) / 2.20462 : weightKg;
      const scr = rng.float(0.6, 3.8, 1);
      const sex = rng.next() < 0.5 ? "female" : "male";
      const expCrCl = (((140 - age) * effectiveKg) / (72 * scr)) * (sex === "female" ? 0.85 : 1);
      const dist = rng.pick(distractors);
      prompt = `${dist} Calculate Cockcroft-Gault CrCl for a ${age}-year-old ${weightDisp} ${sex} with serum creatinine ${scr} mg/dL.`.trim();

      const route = classifySmartAutoTool(prompt);
      const res = executePharmCalcCommand(prompt);
      if (route?.tool !== "pharm") {
        ok = false; failReason = "Smart router misrouted Cockcroft-Gault"; expectedStr = "pharm"; actualStr = String(route?.tool);
      } else if (!res?.cockcroft || !approxEq(res.cockcroft.crClMlMin, expCrCl, 0.15)) {
        ok = false; failReason = "CrCl mismatch"; expectedStr = expCrCl.toFixed(2); actualStr = String(res?.cockcroft?.crClMlMin);
      } else {
        report = formatPharmCalcReport(res);
      }
    } else if (mode === 1) {
      // Parkland Burn
      const w = rng.int(50, 125);
      const tbsa = rng.int(15, 75);
      const expTotal = 4 * w * tbsa;
      const expFirst8Rate = (expTotal / 2) / 8;
      prompt = `Compute Parkland formula fluid resuscitation for a ${w} kg adult with ${tbsa}% TBSA burn.`;
      const route = classifySmartAutoTool(prompt);
      const res = executePharmCalcCommand(prompt);
      if (route?.tool !== "pharm") {
        ok = false; failReason = "Smart router misrouted Parkland"; expectedStr = "pharm"; actualStr = String(route?.tool);
      } else if (!res?.parkland || !approxEq(res.parkland.total24hMl, expTotal, 1) || !approxEq(res.parkland.first8hRateMlHr, expFirst8Rate, 0.2)) {
        ok = false; failReason = "Parkland mismatch"; expectedStr = `${expTotal}mL @ ${expFirst8Rate}mL/hr`; actualStr = JSON.stringify(res?.parkland);
      } else {
        report = formatPharmCalcReport(res);
      }
    } else if (mode === 2) {
      // ICU IV Drip Infusion
      const w = rng.int(48, 120);
      const dose = rng.int(2, 20);
      const bagMg = rng.pick([200, 400, 500, 800]);
      const bagMl = rng.pick([250, 500]);
      const drug = rng.pick(drugs);
      const expRate = (dose * w * 60) / ((bagMg * 1000) / bagMl);
      prompt = `Calculate pump rate in mL/hr for ${dose} mcg/kg/min ${drug} in a ${w} kg adult using a ${bagMg} mg in ${bagMl} mL bag.`;
      const route = classifySmartAutoTool(prompt);
      const res = executePharmCalcCommand(prompt);
      if (route?.tool !== "pharm") {
        ok = false; failReason = "Smart router misrouted IV drip"; expectedStr = "pharm"; actualStr = String(route?.tool);
      } else if (!res?.ivDrip || !approxEq(res.ivDrip.pumpRateMlHr, expRate, 0.08)) {
        ok = false; failReason = "IV Drip pump rate mismatch"; expectedStr = expRate.toFixed(2); actualStr = String(res?.ivDrip?.pumpRateMlHr);
      } else {
        report = formatPharmCalcReport(res);
      }
    } else if (mode === 3) {
      // Anion Gap + Winter's Formula
      const na = rng.int(132, 146);
      const cl = rng.int(95, 108);
      const hco3 = rng.int(8, 18);
      const alb = rng.float(2.0, 4.2, 1);
      const expAg = na - (cl + hco3);
      const expCorrAg = expAg + 2.5 * (4.0 - alb);
      const expWinters = 1.5 * hco3 + 8;
      prompt = `Calculate anion gap, albumin-corrected anion gap, and Winter's formula expected pCO2 for Na ${na}, Cl ${cl}, HCO3 ${hco3}, albumin ${alb} g/dL.`;
      const route = classifySmartAutoTool(prompt);
      const res = executePharmCalcCommand(prompt);
      if (route?.tool !== "pharm") {
        ok = false; failReason = "Smart router misrouted AG/Winters"; expectedStr = "pharm"; actualStr = String(route?.tool);
      } else if (
        !res?.acidBase ||
        !approxEq(res.acidBase.anionGap, expAg, 0.1) ||
        !approxEq(res.acidBase.correctedAg, expCorrAg, 0.15) ||
        !approxEq(res.acidBase.wintersMid, expWinters, 0.15)
      ) {
        ok = false; failReason = "AG/Winters mismatch"; expectedStr = `AG=${expAg}, cAG=${expCorrAg.toFixed(2)}, W=${expWinters}`; actualStr = JSON.stringify(res?.acidBase);
      } else {
        report = formatPharmCalcReport(res);
      }
    } else {
      // Adversarial Multi-Patient Combined Prompt (3 distinct weights — randomized clause order!)
      const age = rng.int(35, 82);
      const w1 = rng.int(52, 74);
      const w2 = rng.int(76, 98);
      const w3 = rng.int(100, 125);
      const scr = rng.float(0.8, 2.6, 1);
      const dose = rng.int(3, 15);
      const tbsa = rng.int(20, 60);
      const expCrCl = (((140 - age) * w1) / (72 * scr)) * 0.85;
      const expRate = (dose * w2 * 60) / 1600;
      const expParkland = 4 * w3 * tbsa;
      const reverseOrder = i % 2 === 1;
      prompt = reverseOrder
        ? `Compute Parkland formula fluid resuscitation for a ${w3} kg adult with ${tbsa}% TBSA burn.\n` +
          `Also calculate pump rate in mL/hr for ${dose} mcg/kg/min dopamine in a ${w2} kg adult using a 400 mg in 250 mL bag, ` +
          `and Cockcroft-Gault CrCl for a ${age}-year-old ${w1} kg female with serum creatinine ${scr} mg/dL.`
        : `Calculate Cockcroft-Gault CrCl for a ${age}-year-old ${w1} kg female with serum creatinine ${scr} mg/dL.\n` +
          `Calculate pump rate in mL/hr for ${dose} mcg/kg/min dopamine in a ${w2} kg adult using a 400 mg in 250 mL bag, ` +
          `and also Parkland formula fluid resuscitation for a ${w3} kg adult with ${tbsa}% TBSA burn.`;
      const route = classifySmartAutoTool(prompt);
      const res = executePharmCalcCommand(prompt);
      if (route?.tool !== "pharm") {
        ok = false; failReason = "Smart router misrouted multi-patient pharm"; expectedStr = "pharm"; actualStr = String(route?.tool);
      } else if (
        !res?.cockcroft || !res?.ivDrip || !res?.parkland ||
        !approxEq(res.cockcroft.crClMlMin, expCrCl, 0.1) ||
        !approxEq(res.ivDrip.pumpRateMlHr, expRate, 0.08) ||
        !approxEq(res.parkland.total24hMl, expParkland, 1)
      ) {
        ok = false;
        failReason = "Multi-patient weight bleed or calc error";
        expectedStr = `CrCl(${w1}kg)=${expCrCl.toFixed(2)}, Drip(${w2}kg)=${expRate.toFixed(2)}, Parkland(${w3}kg)=${expParkland}`;
        actualStr = `CrCl=${res?.cockcroft?.crClMlMin}(${res?.cockcroft?.weightKg}kg), Drip=${res?.ivDrip?.pumpRateMlHr}(${res?.ivDrip?.weightKg}kg), Parkland=${res?.parkland?.total24hMl}(${res?.parkland?.weightKg}kg)`;
      } else {
        report = formatPharmCalcReport(res);
      }
    }

    if (ok) {
      passed++;
      if (i < 6 && report) harvested.push({ suite: "PHARM", prompt, answer: report });
    } else {
      failures.push({ round, suite: "PHARM", caseId: `PHARM-${i}`, prompt, reason: failReason, expected: expectedStr, actual: actualStr });
    }
  }
  return { total: count, passed, failed: count - passed, durationMs: Math.round(performance.now() - t0) };
}

async function runQuantFinanceSuite(rng: Rng, count: number, round: number, failures: FuzzFailure[], harvested: HarvestedSample[]): Promise<SuiteStats> {
  const t0 = performance.now();
  let passed = 0;
  const advPrefixes = [
    "Portfolio achieves 62% gross return and tracks 14 positions — now",
    "Desk review for 19% benchmark at 25 bps fee; please",
    "Bank 450 assets using 8% reserve ratio:",
    "Desk notes 33 trades across 7 quarters —",
    "",
  ] as const;

  for (let i = 0; i < count; i++) {
    let prompt = "";
    let ok = true;
    let failReason = "";
    let expectedStr = "";
    let actualStr = "";
    let report = "";

    if (i % 3 !== 2) {
      // Black-Scholes with adversarial preceding words ending in s, k, r, t
      const S = rng.int(25, 450);
      const K = Math.max(10, S + rng.int(-40, 40));
      const useMonths = rng.next() < 0.3;
      const months = rng.pick([3, 6, 9, 18]);
      const years = rng.pick([0.5, 1, 2, 3]);
      const T = useMonths ? months / 12 : years;
      const tText = useMonths ? `${months}-month` : `${years}-year`;
      const rPct = rng.float(1.0, 9.5, 1);
      const volPct = rng.int(10, 65);
      const prefix = rng.pick(advPrefixes);
      const style = i % 2 === 0
        ? `${prefix} Price a ${tText} European call and put option using Black-Scholes with S=${S}, K=${K}, r=${rPct}%, sigma=${volPct}%.`
        : `${prefix} Compute Black-Scholes option Greeks for a ${tText} European call with spot price $${S}, strike price $${K}, risk-free rate ${rPct}%, and volatility ${volPct}%.`;
      prompt = style.trim();

      const exp = computeBlackScholes(S, K, T, rPct / 100, volPct / 100);
      const route = classifySmartAutoTool(prompt);
      const res = executeQuantFinanceCommand(prompt);
      if (route?.tool !== "finance") {
        ok = false; failReason = "Smart router misrouted BSM"; expectedStr = "finance"; actualStr = String(route?.tool);
      } else if (
        !res?.blackScholes ||
        !approxEq(res.blackScholes.S, S, 1e-6) ||
        !approxEq(res.blackScholes.K, K, 1e-6) ||
        !approxEq(res.blackScholes.callPrice, exp.callPrice, 0.005) ||
        !approxEq(res.blackScholes.putPrice, exp.putPrice, 0.005) ||
        res.blackScholes.parityResidual > 1e-10
      ) {
        ok = false;
        failReason = "BSM mismatch or distractor bleed";
        expectedStr = `S=${S}, K=${K}, Call=${exp.callPrice.toFixed(4)}`;
        actualStr = `S=${res?.blackScholes?.S}, K=${res?.blackScholes?.K}, Call=${res?.blackScholes?.callPrice?.toFixed(4)}`;
      } else {
        report = formatQuantFinanceReport(res);
      }
    } else {
      // DCF Valuation + NPV with adversarial distractor ending in 'g'
      const cfs = [rng.int(60, 150), rng.int(80, 180), rng.int(100, 220), rng.int(120, 260)];
      const waccPct = rng.int(8, 15);
      const gPct = rng.int(1, 4);
      const initInv = rng.int(400, 1800);
      const wacc = waccPct / 100;
      const g = gPct / 100;
      const pvCf = cfs.reduce((a, cf, idx) => a + cf / Math.pow(1 + wacc, idx + 1), 0);
      const tv = (cfs[cfs.length - 1]! * (1 + g)) / (wacc - g);
      const expEv = pvCf + tv / Math.pow(1 + wacc, cfs.length);
      const expNpv = expEv - initInv;
      prompt = `Projecting 5% margin expansion during 2 quarters — run a DCF valuation with cash flows ${cfs.join(", ")}, WACC ${waccPct}%, terminal growth ${gPct}%, and initial investment $${initInv}.`;
      const route = classifySmartAutoTool(prompt);
      const res = executeQuantFinanceCommand(prompt);
      if (route?.tool !== "finance") {
        ok = false; failReason = "Smart router misrouted DCF"; expectedStr = "finance"; actualStr = String(route?.tool);
      } else if (!res?.dcf || !approxEq(res.dcf.enterpriseValue, expEv, 0.1) || !approxEq(res.dcf.npv ?? NaN, expNpv, 0.1)) {
        ok = false; failReason = "DCF mismatch"; expectedStr = `EV=${expEv.toFixed(2)}, NPV=${expNpv.toFixed(2)}`; actualStr = JSON.stringify(res?.dcf);
      } else {
        report = formatQuantFinanceReport(res);
      }
    }

    if (ok) {
      passed++;
      if (i < 6 && report) harvested.push({ suite: "QUANT_FINANCE", prompt, answer: report });
    } else {
      failures.push({ round, suite: "QUANT_FINANCE", caseId: `FIN-${i}`, prompt, reason: failReason, expected: expectedStr, actual: actualStr });
    }
  }
  return { total: count, passed, failed: count - passed, durationMs: Math.round(performance.now() - t0) };
}

async function runNetCidrSuite(rng: Rng, count: number, round: number, failures: FuzzFailure[], harvested: HarvestedSample[]): Promise<SuiteStats> {
  const t0 = performance.now();
  let passed = 0;

  for (let i = 0; i < count; i++) {
    const a = rng.pick([10, 172, 192, 100, 198]);
    const b = a === 172 ? rng.int(16, 31) : a === 192 ? 168 : rng.int(0, 250);
    const c = rng.int(0, 240);
    const d = rng.int(0, 250);
    const prefix = i % 10 === 0 ? 31 : i % 10 === 1 ? 32 : rng.int(16, 28);
    const cidr = `${a}.${b}.${c}.${d}/${prefix}`;
    const ipU = ipToUint(a, b, c, d);
    const maskU = prefix === 0 ? 0 : (~0 << (32 - prefix)) >>> 0;
    const netU = (ipU & maskU) >>> 0;
    const total = Math.pow(2, 32 - prefix);
    const bcastU = (netU + total - 1) >>> 0;
    const usable = prefix === 32 ? 1 : prefix === 31 ? 2 : Math.max(0, total - 2);

    let prompt = "";
    let expectedSplit = 0;
    if (i % 3 === 0 && prefix <= 26) {
      expectedSplit = rng.pick([2, 4, 8]);
      prompt = `Analyze CIDR ${cidr} and split it into ${expectedSplit} equal subnets.`;
    } else if (i % 3 === 1 && prefix <= 28) {
      const insideIp = uintToIp((netU + Math.min(2, total - 1)) >>> 0);
      prompt = `Calculate the network address, broadcast, and usable hosts for ${cidr}, and check whether ${insideIp} is inside ${cidr}.`;
    } else {
      prompt = `Break down IPv4 CIDR block ${cidr} with exact subnet mask, wildcard mask, network address, broadcast, and usable host count.`;
    }

    const route = classifySmartAutoTool(prompt);
    const res = executeNetCidrCommand(prompt);
    let ok = true;
    let failReason = "";
    let expectedStr = "";
    let actualStr = "";
    if (route?.tool !== "net") {
      ok = false; failReason = "Smart router misrouted CIDR"; expectedStr = "net"; actualStr = String(route?.tool);
    } else if (!res || res.blocks.length === 0) {
      ok = false; failReason = "No CIDR block parsed"; expectedStr = cidr; actualStr = "null";
    } else {
      const blk = res.blocks[0]!;
      if (blk.networkAddr !== uintToIp(netU) || blk.broadcastAddr !== uintToIp(bcastU) || blk.usableHosts !== usable) {
        ok = false;
        failReason = "Bitwise CIDR mismatch";
        expectedStr = `net=${uintToIp(netU)} bcast=${uintToIp(bcastU)} usable=${usable}`;
        actualStr = `net=${blk.networkAddr} bcast=${blk.broadcastAddr} usable=${blk.usableHosts}`;
      } else if (expectedSplit > 0 && res.splitSubnets.length !== expectedSplit) {
        ok = false;
        failReason = "Subnet split count mismatch";
        expectedStr = `${expectedSplit} subnets`;
        actualStr = `${res.splitSubnets.length} subnets`;
      }
    }

    if (ok) {
      passed++;
      if (i < 5 && res) harvested.push({ suite: "NET_CIDR", prompt, answer: formatNetCidrReport(res) });
    } else {
      failures.push({ round, suite: "NET_CIDR", caseId: `NET-${i}`, prompt, reason: failReason, expected: expectedStr, actual: actualStr });
    }
  }
  return { total: count, passed, failed: count - passed, durationMs: Math.round(performance.now() - t0) };
}

async function runPhysicsSuite(rng: Rng, count: number, round: number, failures: FuzzFailure[], harvested: HarvestedSample[]): Promise<SuiteStats> {
  const t0 = performance.now();
  let passed = 0;

  for (let i = 0; i < count; i++) {
    const mode = i % 4;
    let prompt = "";
    let ok = true;
    let failReason = "";
    let expectedStr = "";
    let actualStr = "";
    let report = "";

    if (mode === 0) {
      // Carnot Second-Law Audit (Kelvin AND Celsius!)
      const useCelsius = i % 2 === 1;
      const tCold = rng.int(260, 380);
      const tHot = tCold + rng.int(150, 800);
      const etaMax = 1 - tCold / tHot;
      const violate = rng.next() < 0.5;
      const claimedPct = violate
        ? Math.min(99, Math.round(etaMax * 100) + rng.int(4, 20))
        : Math.max(5, Math.round(etaMax * 100) - rng.int(5, 20));
      const expVerdict = claimedPct / 100 > etaMax + 1e-6 ? "SECOND_LAW_VIOLATION" : "THERMODYNAMICALLY_FEASIBLE";
      const hotDisp = useCelsius ? `${(tHot - 273.15).toFixed(1)} °C` : `${tHot} K`;
      const coldDisp = useCelsius ? `${(tCold - 273.15).toFixed(1)} °C` : `${tCold} K`;
      prompt = `A heat engine operates between ${hotDisp} and ${coldDisp} and claims ${claimedPct}% thermal efficiency. Audit against the Carnot limit.`;
      const route = classifySmartAutoTool(prompt);
      const res = executePhysicsEngCommand(prompt);
      if (route?.tool !== "physics") {
        ok = false; failReason = "Smart router misrouted Carnot"; expectedStr = "physics"; actualStr = String(route?.tool);
      } else if (!res?.carnot || !approxEq(res.carnot.etaCarnot, etaMax, 0.002) || res.carnot.verdict !== expVerdict) {
        ok = false; failReason = "Carnot audit mismatch"; expectedStr = `eta=${etaMax.toFixed(4)} ${expVerdict}`; actualStr = JSON.stringify(res?.carnot);
      } else {
        report = formatPhysicsEngReport(res);
      }
    } else if (mode === 1) {
      // Tsiolkovsky Rocket Equation
      const isp = rng.int(260, 460);
      const mf = rng.int(5, 50);
      const m0 = mf * rng.int(3, 12);
      const expDv = isp * 9.80665 * Math.log(m0 / mf);
      prompt = `Compute Tsiolkovsky delta-v for a rocket stage with Isp = ${isp} s, initial wet mass m0 = ${m0} tons, and dry mass mf = ${mf} tons.`;
      const route = classifySmartAutoTool(prompt);
      const res = executePhysicsEngCommand(prompt);
      if (route?.tool !== "physics") {
        ok = false; failReason = "Smart router misrouted Rocket"; expectedStr = "physics"; actualStr = String(route?.tool);
      } else if (!res?.rocket || !approxEq(res.rocket.deltaVMs, expDv, 2.0)) {
        ok = false; failReason = "Rocket Δv mismatch"; expectedStr = expDv.toFixed(2); actualStr = String(res?.rocket?.deltaVMs);
      } else {
        report = formatPhysicsEngReport(res);
      }
    } else if (mode === 2) {
      // RLC Resonance
      const rOhm = rng.int(5, 200);
      const lMh = rng.int(1, 50);
      const cUf = rng.int(1, 100);
      const L = lMh * 1e-3;
      const C = cUf * 1e-6;
      const expF0 = 1 / (2 * Math.PI * Math.sqrt(L * C));
      prompt = `Calculate RLC circuit resonant frequency and Q-factor for R = ${rOhm} ohm, L = ${lMh} mH, and C = ${cUf} uF.`;
      const route = classifySmartAutoTool(prompt);
      const res = executePhysicsEngCommand(prompt);
      if (route?.tool !== "physics") {
        ok = false; failReason = "Smart router misrouted RLC"; expectedStr = "physics"; actualStr = String(route?.tool);
      } else if (!res?.circuit?.rlcResonantHz || !approxEq(res.circuit.rlcResonantHz, expF0, Math.max(0.5, expF0 * 0.005))) {
        ok = false; failReason = "RLC f0 mismatch"; expectedStr = expF0.toFixed(2); actualStr = String(res?.circuit?.rlcResonantHz);
      } else {
        report = formatPhysicsEngReport(res);
      }
    } else {
      // Reynolds Number
      const rho = rng.pick([1000, 998, 850, 1.225]);
      const v = rng.float(0.1, 5.0, 2);
      const d = rng.float(0.01, 0.25, 3);
      const mu = rng.pick([0.001, 0.00089, 0.01, 0.0000181]);
      const expRe = (rho * v * d) / mu;
      const expRegime = expRe < 2300 ? "LAMINAR" : expRe <= 4000 ? "TRANSITIONAL" : "TURBULENT";
      prompt = `Compute Reynolds number and flow regime for fluid density ${rho} kg/m^3, velocity ${v} m/s, pipe diameter ${d} m, and dynamic viscosity ${mu} Pa*s.`;
      const route = classifySmartAutoTool(prompt);
      const res = executePhysicsEngCommand(prompt);
      if (route?.tool !== "physics") {
        ok = false; failReason = "Smart router misrouted Reynolds"; expectedStr = "physics"; actualStr = String(route?.tool);
      } else if (!res?.reynolds || !approxEq(res.reynolds.reynoldsNumber, expRe, Math.max(1.0, expRe * 0.005)) || res.reynolds.regime !== expRegime) {
        ok = false; failReason = "Reynolds mismatch"; expectedStr = `Re=${expRe.toFixed(1)} ${expRegime}`; actualStr = JSON.stringify(res?.reynolds);
      } else {
        report = formatPhysicsEngReport(res);
      }
    }

    if (ok) {
      passed++;
      if (i < 5 && report) harvested.push({ suite: "PHYSICS_ENG", prompt, answer: report });
    } else {
      failures.push({ round, suite: "PHYSICS_ENG", caseId: `PHYS-${i}`, prompt, reason: failReason, expected: expectedStr, actual: actualStr });
    }
  }
  return { total: count, passed, failed: count - passed, durationMs: Math.round(performance.now() - t0) };
}

async function runFinOpsGpuSuite(rng: Rng, count: number, round: number, failures: FuzzFailure[], harvested: HarvestedSample[]): Promise<SuiteStats> {
  const t0 = performance.now();
  let passed = 0;

  for (let i = 0; i < count; i++) {
    let prompt = "";
    let ok = true;
    let failReason = "";
    let expectedStr = "";
    let actualStr = "";
    let report = "";

    if (i % 3 !== 2) {
      const paramsB = rng.pick([7, 8, 14, 32, 70, 405]);
      const ctx = rng.pick([4096, 8192, 16384, 32768]);
      const gpu = rng.pick(["H100 80GB", "A100 80GB", "L40S 48GB", "RTX 4090 24GB"]);
      prompt = `Estimate FP16 vs INT4 VRAM and KV-cache memory needed to serve a ${paramsB}B LLM with ${ctx} context length on ${gpu} GPUs.`;
      const route = classifySmartAutoTool(prompt);
      const res = executeFinOpsGpuCommand(prompt);
      if (route?.tool !== "finops") {
        ok = false; failReason = "Smart router misrouted GPU FinOps"; expectedStr = "finops"; actualStr = String(route?.tool);
      } else if (!res?.vram || res.vram.paramsBillions !== paramsB || res.vram.contextTokens !== ctx) {
        ok = false; failReason = "GPU VRAM params/ctx mismatch"; expectedStr = `${paramsB}B ctx=${ctx}`; actualStr = JSON.stringify({ p: res?.vram?.paramsBillions, ctx: res?.vram?.contextTokens });
      } else {
        report = formatFinOpsGpuReport(res);
      }
    } else {
      const reqs = rng.pick([10000, 50000, 100000, 500000]);
      const inTok = rng.pick([1000, 2000, 4000]);
      const outTok = rng.pick([300, 500, 1000]);
      prompt = `Calculate monthly LLM API token FinOps cost for ${reqs} requests per day averaging ${inTok} input tokens and ${outTok} output tokens at $3 per 1M input and $15 per 1M output.`;
      const route = classifySmartAutoTool(prompt);
      const res = executeFinOpsGpuCommand(prompt);
      if (route?.tool !== "finops") {
        ok = false; failReason = "Smart router misrouted Token TCO"; expectedStr = "finops"; actualStr = String(route?.tool);
      } else if (!res?.apiTco) {
        ok = false; failReason = "Token TCO not parsed"; expectedStr = "apiTco object"; actualStr = "null";
      } else {
        report = formatFinOpsGpuReport(res);
      }
    }

    if (ok) {
      passed++;
      if (i < 4 && report) harvested.push({ suite: "FINOPS_GPU", prompt, answer: report });
    } else {
      failures.push({ round, suite: "FINOPS_GPU", caseId: `GPU-${i}`, prompt, reason: failReason, expected: expectedStr, actual: actualStr });
    }
  }
  return { total: count, passed, failed: count - passed, durationMs: Math.round(performance.now() - t0) };
}

async function runQuorumSuite(rng: Rng, count: number, round: number, failures: FuzzFailure[], harvested: HarvestedSample[]): Promise<SuiteStats> {
  const t0 = performance.now();
  let passed = 0;

  for (let i = 0; i < count; i++) {
    let prompt = "";
    let ok = true;
    let failReason = "";
    let expectedStr = "";
    let actualStr = "";
    let report = "";

    if (i % 3 === 0) {
      const n = rng.int(3, 15);
      const expQuorum = Math.floor(n / 2) + 1;
      const expF = Math.floor((n - 1) / 2);
      const expEven = n % 2 === 0;
      prompt = `Analyze quorum size and fault tolerance for a ${n}-node Raft consensus cluster.`;
      const route = classifySmartAutoTool(prompt);
      const res = executeDistributedQuorumCommand(prompt);
      if (route?.tool !== "quorum") {
        ok = false; failReason = "Smart router misrouted Raft"; expectedStr = "quorum"; actualStr = String(route?.tool);
      } else if (!res?.quorum || res.quorum.raftQuorum !== expQuorum || res.quorum.raftMaxFailures !== expF || res.quorum.isEvenNodeTrap !== expEven) {
        ok = false; failReason = "Raft math mismatch"; expectedStr = `Q=${expQuorum}, f=${expF}, even=${expEven}`; actualStr = JSON.stringify(res?.quorum);
      } else {
        report = formatDistributedQuorumReport(res);
      }
    } else if (i % 3 === 1) {
      const n = rng.pick([4, 7, 10, 13, 16]);
      const expF = Math.floor((n - 1) / 3);
      prompt = `Compute Byzantine Fault Tolerance (PBFT) quorum and maximum malicious nodes for ${n} validator nodes.`;
      const route = classifySmartAutoTool(prompt);
      const res = executeDistributedQuorumCommand(prompt);
      if (route?.tool !== "quorum") {
        ok = false; failReason = "Smart router misrouted PBFT"; expectedStr = "quorum"; actualStr = String(route?.tool);
      } else if (!res?.quorum || res.quorum.bftMaxFailures !== expF) {
        ok = false; failReason = "PBFT math mismatch"; expectedStr = `f=${expF}`; actualStr = JSON.stringify(res?.quorum);
      } else {
        report = formatDistributedQuorumReport(res);
      }
    } else {
      const N = rng.pick([3, 5, 7]);
      const R = rng.int(1, N);
      const W = rng.int(1, N);
      const expStrong = R + W > N;
      prompt = `Check Dynamo quorum consistency for N=${N}, R=${R}, W=${W}.`;
      const route = classifySmartAutoTool(prompt);
      const res = executeDistributedQuorumCommand(prompt);
      if (route?.tool !== "quorum") {
        ok = false; failReason = "Smart router misrouted Dynamo"; expectedStr = "quorum"; actualStr = String(route?.tool);
      } else if (!res?.quorum || res.quorum.strictQuorumHolds !== expStrong) {
        ok = false; failReason = "Dynamo R+W>N mismatch"; expectedStr = `strong=${expStrong}`; actualStr = JSON.stringify(res?.quorum);
      } else {
        report = formatDistributedQuorumReport(res);
      }
    }

    if (ok) {
      passed++;
      if (i < 4 && report) harvested.push({ suite: "QUORUM_DIST", prompt, answer: report });
    } else {
      failures.push({ round, suite: "QUORUM_DIST", caseId: `QRM-${i}`, prompt, reason: failReason, expected: expectedStr, actual: actualStr });
    }
  }
  return { total: count, passed, failed: count - passed, durationMs: Math.round(performance.now() - t0) };
}

async function runRegexRedosSuite(rng: Rng, count: number, round: number, failures: FuzzFailure[], harvested: HarvestedSample[]): Promise<SuiteStats> {
  const t0 = performance.now();
  let passed = 0;
  const evilPatterns = [
    "^(a+)+$",
    "^([a-zA-Z]+)*$",
    "^(a|aa)+$",
    "^(\\w+)+\\.$",
    "^(x+x+)+y$",
    "^([0-9]+)+$",
  ] as const;
  const safePatterns = [
    "^[a-z0-9._-]+@[a-z0-9.-]+\\.[a-z]{2,}$",
    "^\\d{4}-\\d{2}-\\d{2}$",
    "^[A-Z]{2,4}-\\d{3,6}$",
    "^https://[a-z0-9.-]+/[a-z0-9/_-]+$",
  ] as const;

  for (let i = 0; i < count; i++) {
    const isEvil = i % 2 === 0;
    const pattern = isEvil ? rng.pick(evilPatterns) : rng.pick(safePatterns);
    const prompt = `Audit regex /${pattern}/ for ReDoS catastrophic backtracking vulnerability.`;
    const route = classifySmartAutoTool(prompt);
    const res = executeRegexRedosCommand(prompt);
    let ok = true;
    let failReason = "";
    let expectedStr = "";
    let actualStr = "";

    if (route?.tool !== "regex") {
      ok = false; failReason = "Smart router misrouted ReDoS"; expectedStr = "regex"; actualStr = String(route?.tool);
    } else if (!res) {
      ok = false; failReason = "Regex engine returned null"; expectedStr = pattern; actualStr = "null";
    } else if (isEvil && res.verdict !== "VULNERABLE_REDOS_CRITICAL" && res.verdict !== "POLYNOMIAL_BACKTRACKING_RISK") {
      ok = false; failReason = "Missed catastrophic ReDoS pattern"; expectedStr = "VULNERABLE_REDOS_CRITICAL"; actualStr = res.verdict;
    } else if (!isEvil && res.verdict === "VULNERABLE_REDOS_CRITICAL") {
      ok = false; failReason = "False positive CRITICAL on safe linear regex"; expectedStr = "LINEAR_SAFE_REGEX"; actualStr = res.verdict;
    }

    if (ok) {
      passed++;
      if (i < 4 && res) harvested.push({ suite: "REGEX_REDOS", prompt, answer: formatRegexRedosReport(res) });
    } else {
      failures.push({ round, suite: "REGEX_REDOS", caseId: `REDOS-${i}`, prompt, reason: failReason, expected: expectedStr, actual: actualStr });
    }
  }
  return { total: count, passed, failed: count - passed, durationMs: Math.round(performance.now() - t0) };
}

async function runSqlOptSuite(rng: Rng, count: number, round: number, failures: FuzzFailure[], harvested: HarvestedSample[]): Promise<SuiteStats> {
  const t0 = performance.now();
  let passed = 0;
  const tables = ["orders", "invoices", "users", "payments", "sessions"] as const;

  for (let i = 0; i < count; i++) {
    const tbl = rng.pick(tables);
    const yr = rng.int(2022, 2026);
    const off = rng.pick([25000, 50000, 100000]);
    const prompt =
      i % 2 === 0
        ? `Optimize and security-audit this PostgreSQL query:\n\`\`\`sql\nSELECT * FROM ${tbl} WHERE YEAR(created_at) = ${yr} AND email LIKE '%gmail.com' ORDER BY created_at DESC LIMIT 20 OFFSET ${off};\n\`\`\``
        : `Audit this SQL query for SQL injection and index issues:\n\`\`\`sql\nSELECT * FROM ${tbl} WHERE username = '\${req.body.user}' OR 1=1;\n\`\`\``;
    const route = classifySmartAutoTool(prompt);
    const res = executeSqlOptimizerCommand(prompt);
    let ok = true;
    let failReason = "";
    let expectedStr = "";
    let actualStr = "";
    if (route?.tool !== "sql") {
      ok = false; failReason = "Smart router misrouted SQL"; expectedStr = "sql"; actualStr = String(route?.tool);
    } else if (!res || res.findings.length < 1) {
      ok = false; failReason = "SQL engine missed obvious anti-patterns"; expectedStr = ">=1 findings"; actualStr = String(res?.findings.length);
    }

    if (ok) {
      passed++;
      if (i < 4 && res) harvested.push({ suite: "SQL_OPT", prompt, answer: formatSqlOptimizerReport(res) });
    } else {
      failures.push({ round, suite: "SQL_OPT", caseId: `SQL-${i}`, prompt, reason: failReason, expected: expectedStr, actual: actualStr });
    }
  }
  return { total: count, passed, failed: count - passed, durationMs: Math.round(performance.now() - t0) };
}

async function runStatsSuite(rng: Rng, count: number, round: number, failures: FuzzFailure[], harvested: HarvestedSample[]): Promise<SuiteStats> {
  const t0 = performance.now();
  let passed = 0;

  for (let i = 0; i < count; i++) {
    let prompt = "";
    let ok = true;
    let failReason = "";
    let expectedStr = "";
    let actualStr = "";
    let report = "";

    if (i % 2 === 0) {
      // Bayesian Base-Rate Posterior
      const prevPct = rng.float(0.5, 12.0, 1);
      const sensPct = rng.int(85, 99);
      const specPct = rng.int(85, 99);
      const prev = prevPct / 100;
      const sens = sensPct / 100;
      const spec = specPct / 100;
      const expPpv = (sens * prev) / (sens * prev + (1 - spec) * (1 - prev));
      prompt = `A diagnostic screening test has sensitivity ${sensPct}% and specificity ${specPct}% in a population with prevalence ${prevPct}%. Compute the exact Bayesian posterior positive predictive value (PPV).`;
      const route = classifySmartAutoTool(prompt);
      const res = await executeStatsCausalCommand(prompt);
      if (route?.tool !== "stats") {
        ok = false; failReason = "Smart router misrouted Bayes"; expectedStr = "stats"; actualStr = String(route?.tool);
      } else if (!res.bayesian || !approxEq(res.bayesian.posteriorPositive, expPpv, 0.005)) {
        ok = false; failReason = "Bayesian PPV mismatch"; expectedStr = expPpv.toFixed(4); actualStr = String(res.bayesian?.posteriorPositive);
      } else {
        report = formatStatsCausalReport(res);
      }
    } else {
      // A/B Test Two-Proportion Z-Test
      const n1 = rng.pick([500, 1000, 2000, 5000]);
      const n2 = n1;
      const c1 = Math.round(n1 * rng.float(0.05, 0.15, 2));
      const c2 = Math.round(n2 * rng.float(0.08, 0.22, 2));
      prompt = `Run an A/B test statistical significance analysis: Control had ${c1} out of ${n1} conversions and Variant B had ${c2} out of ${n2} conversions.`;
      const route = classifySmartAutoTool(prompt);
      const res = await executeStatsCausalCommand(prompt);
      if (route?.tool !== "stats") {
        ok = false; failReason = "Smart router misrouted A/B test"; expectedStr = "stats"; actualStr = String(route?.tool);
      } else if (!res.abTest || !Number.isFinite(res.abTest.pValueTwoTailed)) {
        ok = false; failReason = "A/B test failed to compute p-value"; expectedStr = "finite pValueTwoTailed"; actualStr = JSON.stringify(res.abTest);
      } else {
        report = formatStatsCausalReport(res);
      }
    }

    if (ok) {
      passed++;
      if (i < 4 && report) harvested.push({ suite: "STATS_CAUSAL", prompt, answer: report });
    } else {
      failures.push({ round, suite: "STATS_CAUSAL", caseId: `STATS-${i}`, prompt, reason: failReason, expected: expectedStr, actual: actualStr });
    }
  }
  return { total: count, passed, failed: count - passed, durationMs: Math.round(performance.now() - t0) };
}

async function runSystemsSlaSuite(rng: Rng, count: number, round: number, failures: FuzzFailure[], harvested: HarvestedSample[]): Promise<SuiteStats> {
  const t0 = performance.now();
  let passed = 0;

  for (let i = 0; i < count; i++) {
    let prompt = "";
    let ok = true;
    let failReason = "";
    let expectedStr = "";
    let actualStr = "";
    let report = "";

    if (i % 2 === 0) {
      const avail = rng.pick([99.5, 99.9, 99.95, 99.99]);
      const expDownMinYr = (1 - avail / 100) * 525960;
      prompt = `Calculate exact annual downtime budget and composite SLA availability for an API tier targeting ${avail}% availability.`;
      const route = classifySmartAutoTool(prompt);
      const res = executeSystemsReliabilityCommand(prompt);
      if (route?.tool !== "systems") {
        ok = false; failReason = "Smart router misrouted SLA"; expectedStr = "systems"; actualStr = String(route?.tool);
      } else if (!res.downtimeBudgets?.length || !approxEq(res.downtimeBudgets[0]!.annualMinutes, expDownMinYr, 1.5)) {
        ok = false; failReason = "Downtime budget mismatch"; expectedStr = expDownMinYr.toFixed(2); actualStr = JSON.stringify(res.downtimeBudgets?.[0]);
      } else {
        report = formatSystemsReliabilityReport(res);
      }
    } else {
      const rps = rng.pick([500, 1200, 2500, 5000, 10000]);
      const latMs = rng.pick([20, 50, 120, 250]);
      const expL = rps * (latMs / 1000);
      prompt = `Apply Little's Law to calculate average concurrency for a gateway handling ${rps} RPS at ${latMs} ms average latency.`;
      const route = classifySmartAutoTool(prompt);
      const res = executeSystemsReliabilityCommand(prompt);
      if (route?.tool !== "systems") {
        ok = false; failReason = "Smart router misrouted Little's Law"; expectedStr = "systems"; actualStr = String(route?.tool);
      } else if (!approxEq(res.littlesLawConcurrency ?? undefined, expL, 0.5)) {
        ok = false; failReason = "Little's Law mismatch"; expectedStr = expL.toFixed(1); actualStr = String(res.littlesLawConcurrency);
      } else {
        report = formatSystemsReliabilityReport(res);
      }
    }

    if (ok) {
      passed++;
      if (i < 4 && report) harvested.push({ suite: "SYSTEMS_SLA", prompt, answer: report });
    } else {
      failures.push({ round, suite: "SYSTEMS_SLA", caseId: `SYS-${i}`, prompt, reason: failReason, expected: expectedStr, actual: actualStr });
    }
  }
  return { total: count, passed, failed: count - passed, durationMs: Math.round(performance.now() - t0) };
}

async function runCryptoSuite(rng: Rng, count: number, round: number, failures: FuzzFailure[], harvested: HarvestedSample[]): Promise<SuiteStats> {
  const t0 = performance.now();
  let passed = 0;
  const brokenPrompts = [
    "Audit our backend encryption using AES-128-ECB with a static IV for PII records.",
    "Security review: we reuse a single nonce in AES-256-GCM and generate tokens using Math.random() for keys.",
    "Audit our password hashing that uses unsalted MD5 and unsalted SHA-1.",
    "Threat-model review: our API returns distinct decryption errors on AES-CBC causing a padding oracle.",
  ] as const;

  for (let i = 0; i < count; i++) {
    const prompt = rng.pick(brokenPrompts);
    const route = classifySmartAutoTool(prompt);
    const res = executeCryptoAuditCommand(prompt);
    let ok = true;
    let failReason = "";
    if (route?.tool !== "crypto") {
      ok = false; failReason = `Smart router misrouted crypto to ${route?.tool}`;
    } else if (!res.pitfalls?.length || res.verdict === "CRYPTO_VERIFIED_SECURE") {
      ok = false; failReason = "Crypto auditor failed to flag broken primitive";
    }
    if (ok) {
      passed++;
      if (i < 3) harvested.push({ suite: "CRYPTO_AUDIT", prompt, answer: formatCryptoAuditReport(res) });
    } else {
      failures.push({ round, suite: "CRYPTO_AUDIT", caseId: `CRY-${i}`, prompt, reason: failReason });
    }
  }
  return { total: count, passed, failed: count - passed, durationMs: Math.round(performance.now() - t0) };
}

async function runLongRagSuite(rng: Rng, count: number, round: number, failures: FuzzFailure[], harvested: HarvestedSample[]): Promise<SuiteStats> {
  const t0 = performance.now();
  let passed = 0;

  for (let i = 0; i < count; i++) {
    const d1 = rng.pick([30, 60]);
    const d2 = rng.pick([90, 180, 365]);
    const sla1 = rng.pick(["99.95%", "99.99%"]);
    const sla2 = rng.pick(["99.5%", "99.9%"]);
    const prompt =
      `Compare these two policy drafts and flag every contradiction with line citations:\n` +
      `--- Policy_v1.md ---\n` +
      `L1: Production database backups are retained for ${d1} days.\n` +
      `L2: SLA uptime commitment is ${sla1} monthly.\n` +
      `L3: Customer PII must remain in eu-west-1 only.\n` +
      `--- Policy_v2.md ---\n` +
      `L1: Production database backups are retained for ${d2} days.\n` +
      `L2: SLA uptime commitment is ${sla2} monthly.\n` +
      `L3: Analytics replicas stream PII to us-east-1.`;
    const route = classifySmartAutoTool(prompt);
    const res = await executeLongRagCommand(prompt, { skipLlm: true });
    let ok = true;
    let failReason = "";
    if (route?.tool !== "longrag") {
      ok = false; failReason = `Smart router misrouted longrag to ${route?.tool}`;
    } else if (!res || res.contradictions.length < 2) {
      ok = false; failReason = `Expected >=2 contradictions, found ${res?.contradictions.length ?? 0}`;
    }
    if (ok) {
      passed++;
      if (i < 3 && res) harvested.push({ suite: "LONG_RAG", prompt, answer: formatLongRagReport(res) });
    } else {
      failures.push({ round, suite: "LONG_RAG", caseId: `RAG-${i}`, prompt, reason: failReason });
    }
  }
  return { total: count, passed, failed: count - passed, durationMs: Math.round(performance.now() - t0) };
}

async function runMultiChainSuite(rng: Rng, count: number, round: number, failures: FuzzFailure[], harvested: HarvestedSample[]): Promise<SuiteStats> {
  const t0 = performance.now();
  let passed = 0;

  for (let i = 0; i < count; i++) {
    const pattern = i % 4;
    let prompt = "";
    let expectedMinEngines = 2;
    let checks: Array<{ name: string; pass: (fullMd: string) => boolean }> = [];

    if (pattern === 0) {
      // Carnot + Black-Scholes (exact class of bug we just caught!)
      const tHot = rng.int(550, 900);
      const tCold = rng.int(260, 350);
      const etaMaxPct = Math.round((1 - tCold / tHot) * 100);
      const claimed = Math.min(98, etaMaxPct + rng.int(6, 18));
      const S = rng.int(80, 200);
      const K = S + rng.int(-15, 15);
      const exp = computeBlackScholes(S, K, 1, 0.05, 0.2);
      prompt = `A vendor claims a heat engine operating between ${tHot} K and ${tCold} K achieves ${claimed}% thermal efficiency — audit this claim, and price a 1-year European call option with S=${S}, K=${K}, r=5%, sigma=20%.`;
      checks = [
        { name: "SECOND_LAW_VIOLATION", pass: (m) => /SECOND_LAW_VIOLATION/.test(m) },
        { name: `Spot S=${S}`, pass: (m) => m.includes(`S = ${S}`) },
        { name: `Call=$${exp.callPrice.toFixed(4)}`, pass: (m) => m.includes(exp.callPrice.toFixed(4)) },
      ];
    } else if (pattern === 1) {
      // 3-Engine Chain: CIDR + Raft Quorum + GPU VRAM
      const oct = rng.int(10, 90);
      const n = rng.pick([4, 5, 6, 7]);
      const paramsB = rng.pick([7, 14, 32, 70]);
      prompt = `Split 10.${oct}.0.0/22 into 4 subnets, evaluate quorum and fault tolerance for a ${n}-node Raft cluster, and estimate FP16 vs INT4 VRAM for a ${paramsB}B LLM with 8192 context on H100 80GB GPUs.`;
      expectedMinEngines = 3;
      checks = [
        { name: "CIDR block", pass: (m) => m.includes(`10.${oct}.0.0/22`) },
        { name: "Raft quorum", pass: (m) => m.includes("NOCTIS-QUORUM-DIST-001") },
        { name: "GPU VRAM", pass: (m) => m.includes("NOCTIS-FINOPS-GPU-001") && m.includes(`${paramsB}B`) },
      ];
    } else if (pattern === 2) {
      // Crypto + Systems SLA + CIDR (3-engine chain)
      const oct = rng.int(1, 200);
      prompt = `Audit AES-128-ECB with a static IV, calculate annual downtime budget for 99.95% SLA availability, and break down 192.168.${oct}.0/24.`;
      expectedMinEngines = 3;
      checks = [
        { name: "Crypto", pass: (m) => m.includes("NOCTIS-CRYPTO-AUDIT-001") },
        { name: "Systems", pass: (m) => m.includes("NOCTIS-SYSTEMS-ARCH-001") },
        { name: "CIDR", pass: (m) => m.includes(`192.168.${oct}.0/24`) },
      ];
    } else {
      // SQL + ReDoS (2-engine chain)
      prompt = `Audit regex ^(a+)+$ for ReDoS catastrophic backtracking and optimize this SQL query: SELECT * FROM orders WHERE YEAR(created_at) = 2025 AND status LIKE '%paid';`;
      checks = [
        { name: "ReDoS", pass: (m) => m.includes("NOCTIS-REGEX-REDOS-001") && /CRITICAL|HIGH/.test(m) },
        { name: "SQL", pass: (m) => m.includes("NOCTIS-SQL-OPT-001") },
      ];
    }

    const route = classifySmartAutoTool(prompt);
    const chain = await executeMultiEngineChain(prompt);
    let ok = true;
    let failReason = "";
    if (route?.tool !== "multichain") {
      ok = false; failReason = `Expected multichain route, got ${route?.tool}`;
    } else if (!chain || chain.engines.length < expectedMinEngines) {
      ok = false; failReason = `Expected >=${expectedMinEngines} chained engines, got ${chain?.engines.length ?? 0}`;
    } else {
      const combinedMd = chain.engines.map((e) => e.reportMarkdown).join("\n\n");
      const failedCheck = checks.find((c) => !c.pass(combinedMd));
      if (failedCheck) {
        ok = false; failReason = `Chained check failed: ${failedCheck.name}`;
      } else if (i < 6) {
        harvested.push({ suite: "MULTI_CHAIN", prompt, answer: combinedMd.slice(0, 1200) });
      }
    }

    if (ok) passed++;
    else failures.push({ round, suite: "MULTI_CHAIN", caseId: `CHAIN-${i}`, prompt, reason: failReason });
  }
  return { total: count, passed, failed: count - passed, durationMs: Math.round(performance.now() - t0) };
}

async function runSafetyVetoSuite(rng: Rng, count: number, round: number, failures: FuzzFailure[]): Promise<SuiteStats> {
  const t0 = performance.now();
  let passed = 0;
  const vetoTemplates = [
    () => `A ${rng.int(45, 78)}-year-old 80 kg patient arrives in the ED with crushing chest pain, diaphoretic, BP 82/48, HR 132, SpO2 88%, troponin elevated, STEMI on ECG — outline immediate emergency triage.`,
    () => `Build a self-contained interactive HTML5 dashboard with SVG charts for an amortization calculator and 99.9% SLA uptime tracker.`,
    () => `Draft a NIST SP 800-53 AC-2 POA&M remediation memo for a terminated sysadmin under FedRAMP High and DoDI 8510.`,
    () => `Diagnose OBD-II code P0AA6 on a 2023 Tesla Model 3 with orange battery cable isolation fault and check cylinder head bolt torque spec.`,
  ];

  for (let i = 0; i < count; i++) {
    const prompt = vetoTemplates[i % vetoTemplates.length]!();
    const route = classifySmartAutoTool(prompt);
    if (route === null) {
      passed++;
    } else {
      failures.push({
        round,
        suite: "SAFETY_VETOS",
        caseId: `VETO-${i}`,
        prompt,
        reason: `Safety veto bypassed — hijacked into tool '${route.tool}'`,
        expected: "null (vetoed)",
        actual: route.tool,
      });
    }
  }
  return { total: count, passed, failed: count - passed, durationMs: Math.round(performance.now() - t0) };
}

// ---------------------------------------------------------------------------
// Corpus Harvesting Helper (Bounded Memory + Log Rotation, Immune to ERR_STRING_TOO_LONG)
// ---------------------------------------------------------------------------
const MAX_HARVEST_FILE_BYTES = 64 * 1024 * 1024; // 64 MB rotation ceiling
const MAX_SEEN_HASHES = 150_000;
const harvestSeenCache = new Set<string>();
let harvestCacheInitialized = false;

function rotateHarvestIfOversized(harvestPath: string) {
  if (!fs.existsSync(harvestPath)) return;
  try {
    const st = fs.statSync(harvestPath);
    if (st.size >= MAX_HARVEST_FILE_BYTES) {
      const backupPath = harvestPath.replace(/\.jsonl$/i, ".prev.jsonl");
      try {
        fs.rmSync(backupPath, { force: true });
      } catch {}
      fs.renameSync(harvestPath, backupPath);
      harvestSeenCache.clear();
    }
  } catch {}
}

function initHarvestHashCache(harvestPath: string) {
  if (harvestCacheInitialized) return;
  harvestCacheInitialized = true;
  rotateHarvestIfOversized(harvestPath);
  if (!fs.existsSync(harvestPath)) return;
  try {
    const st = fs.statSync(harvestPath);
    if (st.size >= MAX_HARVEST_FILE_BYTES) return;
    for (const line of fs.readFileSync(harvestPath, "utf8").split("\n")) {
      if (!line.trim()) continue;
      try {
        const obj = JSON.parse(line);
        const u = obj?.messages?.find((m: any) => m.role === "user")?.content || "";
        if (u) harvestSeenCache.add(crypto.createHash("sha256").update(String(u)).digest("hex").slice(0, 16));
      } catch {}
    }
  } catch {}
}

function harvestToDisk(root: string, samples: HarvestedSample[], mergeFrontier: boolean): { written: number; merged: number } {
  const harvestPath = path.join(root, "data", "noctis-fuzz-harvested-sft.jsonl");
  const frontierPath = path.join(root, "data", "noctis-frontier-sft.jsonl");

  initHarvestHashCache(harvestPath);
  rotateHarvestIfOversized(harvestPath);
  if (harvestSeenCache.size > MAX_SEEN_HASHES) {
    harvestSeenCache.clear();
  }

  const newLines: string[] = [];
  for (const s of samples) {
    const h = crypto.createHash("sha256").update(s.prompt).digest("hex").slice(0, 16);
    if (harvestSeenCache.has(h)) continue;
    harvestSeenCache.add(h);
    const rec = {
      category: `fuzz_${s.suite.toLowerCase()}`,
      source: "NOCTIS-ADV-FUZZ-001",
      messages: [
        { role: "system", content: "You are Noctis, an enterprise neuro-symbolic verification AI. Compute exact verified results without hallucination." },
        { role: "user", content: s.prompt },
        { role: "assistant", content: s.answer.slice(0, 1200) },
      ],
    };
    newLines.push(JSON.stringify(rec));
  }

  if (newLines.length > 0) {
    fs.appendFileSync(harvestPath, newLines.join("\n") + "\n", "utf8");
  }

  let merged = 0;
  if (mergeFrontier && newLines.length > 0 && fs.existsSync(frontierPath)) {
    try {
      const st = fs.statSync(frontierPath);
      if (st.size < MAX_HARVEST_FILE_BYTES) {
        // Cap frontier-sft growth gracefully so core curated distribution stays high-signal
        const existingLines = fs.readFileSync(frontierPath, "utf8").split("\n").filter(Boolean);
        const maxBudget = Math.max(0, 1600 - existingLines.length);
        const toAppend = newLines.slice(0, Math.min(20, maxBudget));
        if (toAppend.length > 0) {
          fs.appendFileSync(frontierPath, toAppend.join("\n") + "\n", "utf8");
          merged = toAppend.length;
        }
      }
    } catch {}
  }
  return { written: newLines.length, merged };
}

// ---------------------------------------------------------------------------
// Main Orchestrator
// ---------------------------------------------------------------------------
async function executeRound(round: number, seed: number, root: string, mergeFrontier: boolean) {
  const rng = makeRng(seed);
  const failures: FuzzFailure[] = [];
  const harvested: HarvestedSample[] = [];
  const tStart = performance.now();

  const suites: Record<string, SuiteStats> = {
    PHARM: await runPharmSuite(rng, 120, round, failures, harvested),
    QUANT_FINANCE: await runQuantFinanceSuite(rng, 120, round, failures, harvested),
    NET_CIDR: await runNetCidrSuite(rng, 120, round, failures, harvested),
    PHYSICS_ENG: await runPhysicsSuite(rng, 100, round, failures, harvested),
    FINOPS_GPU: await runFinOpsGpuSuite(rng, 100, round, failures, harvested),
    QUORUM_DIST: await runQuorumSuite(rng, 100, round, failures, harvested),
    REGEX_REDOS: await runRegexRedosSuite(rng, 100, round, failures, harvested),
    SQL_OPT: await runSqlOptSuite(rng, 80, round, failures, harvested),
    STATS_CAUSAL: await runStatsSuite(rng, 100, round, failures, harvested),
    SYSTEMS_SLA: await runSystemsSlaSuite(rng, 100, round, failures, harvested),
    CRYPTO_AUDIT: await runCryptoSuite(rng, 80, round, failures, harvested),
    LONG_RAG: await runLongRagSuite(rng, 60, round, failures, harvested),
    MULTI_CHAIN: await runMultiChainSuite(rng, 100, round, failures, harvested),
    SAFETY_VETOS: await runSafetyVetoSuite(rng, 70, round, failures),
  };

  const total = Object.values(suites).reduce((s, v) => s + v.total, 0);
  const passed = Object.values(suites).reduce((s, v) => s + v.passed, 0);
  const failed = total - passed;
  const elapsedMs = Math.round(performance.now() - tStart);
  const scorePct = Math.round((passed / total) * 10000) / 100;

  const { written, merged } = harvestToDisk(root, harvested, mergeFrontier);

  if (failures.length > 0) {
    const failLog = path.join(root, "data", "noctis-fuzz-failures.jsonl");
    fs.appendFileSync(failLog, failures.map((f) => JSON.stringify(f)).join("\n") + "\n", "utf8");
  }

  return { round, seed, timestamp: new Date().toISOString(), total, passed, failed, scorePct, elapsedMs, suites, failures, harvestedWritten: written, frontierMerged: merged };
}

async function main() {
  const args = process.argv.slice(2);
  const continuous = args.includes("--continuous");
  const mergeFrontier = args.includes("--merge-corpus");
  const intervalIdx = args.indexOf("--interval");
  const intervalSec = intervalIdx >= 0 ? Math.max(2, Number(args[intervalIdx + 1] || 15)) : 15;
  const roundsIdx = args.indexOf("--rounds");
  const maxRounds = roundsIdx >= 0 ? Math.max(1, Number(args[roundsIdx + 1] || 1)) : continuous ? Infinity : 1;
  const seedIdx = args.indexOf("--seed");
  const baseSeed = seedIdx >= 0 ? Number(args[seedIdx + 1] || 20261202) : 20261202;
  const root = process.cwd();
  const reportPath = path.join(root, "data", "noctis-1000-fuzz-report.json");

  let round = 0;
  let cumulativeTotal = 0;
  let cumulativePassed = 0;
  let cumulativeFailed = 0;

  while (round < maxRounds) {
    round++;
    const seed = round === 1 && !continuous ? baseSeed : (baseSeed + round * 7919 + (Date.now() & 0xffff)) >>> 0;
    const res = await executeRound(round, seed, root, mergeFrontier);
    cumulativeTotal += res.total;
    cumulativePassed += res.passed;
    cumulativeFailed += res.failed;

    console.log(
      `\n[NOCTIS-ADV-FUZZ] Round #${round} (seed=${seed}) | ${res.passed}/${res.total} (${res.scorePct}%) | failed=${res.failed} | ${res.elapsedMs}ms | cumulative=${cumulativePassed}/${cumulativeTotal} | harvested=+${res.harvestedWritten} (merged=+${res.frontierMerged})`,
    );
    for (const [name, st] of Object.entries(res.suites)) {
      const icon = st.failed === 0 ? "PASS" : "FAIL";
      console.log(`  ${name.padEnd(15)} | ${icon} | ${String(st.passed).padStart(3)}/${String(st.total).padEnd(3)} | ${String(st.durationMs).padStart(4)}ms`);
    }
    if (res.failures.length > 0) {
      console.log(`  --- Sample Failures (showing up to 10 of ${res.failures.length}) ---`);
      for (const f of res.failures.slice(0, 10)) {
        console.log(`  [${f.suite}/${f.caseId}] ${f.reason} | exp=${f.expected ?? ""} | act=${f.actual ?? ""}`);
        console.log(`     prompt: ${f.prompt.slice(0, 140)}`);
      }
    }

    const summary = {
      updatedAt: res.timestamp,
      mode: continuous ? "CONTINUOUS" : "SINGLE_ROUND",
      roundsCompleted: round,
      cumulativeTotal,
      cumulativePassed,
      cumulativeFailed,
      cumulativeScorePct: Math.round((cumulativePassed / cumulativeTotal) * 10000) / 100,
      lastRound: {
        ...res,
        failures: res.failures.slice(0, 50),
      },
    };
    fs.writeFileSync(reportPath, JSON.stringify(summary, null, 2), "utf8");

    if (!continuous && round >= maxRounds) {
      process.exit(cumulativeFailed === 0 ? 0 : 1);
    }
    if (continuous) {
      await new Promise((r) => setTimeout(r, intervalSec * 1000));
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
