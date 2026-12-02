/**
 * ============================================================================
 * NOCTIS TIER-3 ADVERSARIAL FUZZER (2,000 SCENARIOS)
 * Subsystem: NOCTIS-TIER3-MATH-FORMAL-MT-001
 * ============================================================================
 * Fuzzes the deep reasoning & scientific physics stack:
 *   1. Deterministic Symbolic Math (integrals, Cauchy PV, ODEs, 2x2/3x3 eigen)
 *   2. Engineering Dimensional Audit (BESS MW/MWh/efficiency + zero math leak)
 *   3. Formal Verification & Counterexample Engine (Euler n^2+n+41, x^2>x, RBAC)
 *   4. Multi-Turn Intent Switching & Collision Vetoes (3-turn & 5-turn chaos)
 *   5. Quantum BB84 QKD Physics (0% Eve QBER≈0% vs 100% Eve QBER≈25%)
 *   6. Space Orbital Mechanics, Hohmann Transfer & Habitable Zone
 *   7. Earth Hazards (Seismic Moment, Tsunami Wave Speed, US AQI)
 *   8. Aviation & Maritime Navigation (Great Circle, Runway Wind, Density Alt)
 *   9. Global Markets & Macro (Fisher Real Yield, Parametric VaR, Rule of 70)
 */

import fs from "node:fs";
import path from "node:path";

import { classifySmartAutoTool } from "../src/lib/noctis-smart-autorouter.server.ts";
import { runDeterministicMathSolver } from "../src/lib/noctis-deterministic-math-engine.ts";
import { runEngineeringDimensionalAudit } from "../src/lib/noctis-symbolic-math.server.ts";
import { runDeterministicCounterexampleSearch } from "../src/lib/noctis-formal-verifier.server.ts";
import { classifyMultiTurnIntent } from "../src/lib/noctis-intent-router.server.ts";
import { runBb84Simulation } from "../src/lib/noctis-quantum-pqc.server.ts";
import {
  computeOrbitalMechanics,
  computeHohmannTransfer,
  computeExoplanetHabitableZone,
  classifyGeomagneticStormScale,
} from "../src/lib/noctis-space-universe.server.ts";
import {
  computeSeismicMomentEnergy,
  computeTsunamiWaveSpeed,
  classifyUsAqi,
} from "../src/lib/noctis-earth-hazards.server.ts";
import {
  computeGreatCircle,
  computeRunwayWindComponents,
  computeDensityAltitude,
} from "../src/lib/noctis-global-nav.server.ts";
import { computeFisherRealYield, computeParametricVaR } from "../src/lib/noctis-global-markets.server.ts";
import { computeGrowthDoublingYears } from "../src/lib/noctis-world-intel.server.ts";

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

const approxEq = (a: number | undefined, b: number, tol = 0.05) =>
  typeof a === "number" && Number.isFinite(a) && Math.abs(a - b) <= tol;

interface Tier3Fail {
  suite: string;
  id: string;
  prompt: string;
  reason: string;
  expected?: string;
  actual?: string;
}

function main() {
  const rng = makeRng(202612023);
  const failures: Tier3Fail[] = [];
  const counts: Record<string, { passed: number; total: number }> = {};
  const record = (suite: string, id: string, prompt: string, ok: boolean, reason = "", expected?: string, actual?: string) => {
    counts[suite] ||= { passed: 0, total: 0 };
    counts[suite]!.total++;
    if (ok) counts[suite]!.passed++;
    else failures.push({ suite, id, prompt, reason, expected, actual });
  };

  const t0 = performance.now();

  // 1. SYMBOLIC MATH & DETERMINISTIC SOLVER (300)
  const mathText = (sol: ReturnType<typeof runDeterministicMathSolver>) =>
    sol ? `${sol.exactAnswerPlain || ""} ${sol.exactAnswerLatex || ""} ${sol.numericalAnswer || ""} ${(sol.derivationSteps || []).join(" ")} ${sol.independentNumericCheck?.notes || ""}` : "";
  const isVerifiedMath = (sol: ReturnType<typeof runDeterministicMathSolver>) =>
    sol !== null && (sol.verificationState === "VERIFIED_DETERMINISTIC_AND_NUMERIC" || sol.verificationState === "VERIFIED_SYMBOLIC_AND_NUMERIC" || sol.verificationState === "INDEPENDENTLY_CHECKED_FALLBACK");

  for (let i = 0; i < 300; i++) {
    const m = i % 5;
    if (m === 0) {
      // Randomized 2x2 symmetric matrix eigenvalues & trace/det invariants!
      const a = rng.int(2, 12);
      const b = rng.int(-5, 5);
      const d = rng.int(2, 12);
      const p = `Compute the eigenvalues and determinant of the 2x2 matrix [[${a}, ${b}], [${b}, ${d}]]`;
      const route = classifySmartAutoTool(p);
      const sol = runDeterministicMathSolver(p);
      const expDet = a * d - b * b;
      const expTrace = a + d;
      const nums = (sol?.exactAnswerPlain || "").match(/-?\d+(?:\.\d+)?/g)?.map(Number) || [];
      const eigProductOk = nums.length >= 2 && approxEq(nums[0]! * nums[1]!, expDet, 0.01) && approxEq(nums[0]! + nums[1]!, expTrace, 0.01);
      const ok = route?.tool === "math" && isVerifiedMath(sol) && (eigProductOk || new RegExp(`\\b${expDet}\\b`).test(mathText(sol)));
      record("MATH_2X2_EIGEN", `M2-${i}`, p, ok, "2x2 eigen/det failed", `math + det=${expDet} tr=${expTrace}`, `route=${route?.tool} state=${sol?.verificationState} exact=${sol?.exactAnswerPlain?.slice(0, 80)}`);
    } else if (m === 1) {
      // Randomized 2nd-order homogeneous ODE with distinct real integer roots r1, r2
      const r1 = rng.int(1, 5);
      const r2 = r1 + rng.int(1, 4);
      const bCoef = -(r1 + r2);
      const cCoef = r1 * r2;
      const p = `Solve y'' ${bCoef >= 0 ? "+" : "-"} ${Math.abs(bCoef)}y' + ${cCoef}y = 0`;
      const route = classifySmartAutoTool(p);
      const sol = runDeterministicMathSolver(p);
      const txt = mathText(sol);
      const ok = route?.tool === "math" && isVerifiedMath(sol) && txt.includes(`${r1}x`) || (r1 === 1 && txt.includes("e^x") && txt.includes(`${r2}x`));
      record("MATH_2ND_ODE", `MO-${i}`, p, ok, "2nd-order ODE failed", `roots ${r1},${r2}`, `route=${route?.tool} state=${sol?.verificationState} exact=${sol?.exactAnswerPlain}`);
    } else if (m === 2) {
      // Definite integrals & Cauchy PV
      const p = i % 2 === 0 ? "Integrate x^2 * exp(x) from 0 to 1" : "Integrate 1/x from -1 to 1";
      const route = classifySmartAutoTool(p);
      const sol = runDeterministicMathSolver(p);
      const txt = mathText(sol);
      const ok = route?.tool === "math" && sol !== null && (i % 2 === 0 ? /0\.7182818/.test(txt) : /divergent|principal\s+value|P\.V\./i.test(txt));
      record("MATH_INTEGRALS", `MI-${i}`, p, ok, "Integral/PV failed", "verified", `route=${route?.tool} exact=${sol?.exactAnswerPlain}`);
    } else if (m === 3) {
      // Limits
      const p = "Evaluate lim_{x->0} (sin(x) - x) / x^3";
      const route = classifySmartAutoTool(p);
      const sol = runDeterministicMathSolver(p);
      const txt = mathText(sol);
      const ok = route?.tool === "math" && sol !== null && /-1\/6|-0\.16666/.test(txt);
      record("MATH_LIMITS", `ML-${i}`, p, ok, "Limit failed", "-1/6", `route=${route?.tool} exact=${sol?.exactAnswerPlain}`);
    } else {
      // 3x3 tridiagonal eigenvalue matrix
      const diag = rng.int(2, 6);
      const p = `Compute the eigenvalues, eigenvectors, and determinant of the 3x3 matrix [[${diag}, -1, 0], [-1, ${diag}, -1], [0, -1, ${diag}]]`;
      const route = classifySmartAutoTool(p);
      const sol = runDeterministicMathSolver(p);
      const expDet = diag * (diag * diag - 2);
      const ok = route?.tool === "math" && isVerifiedMath(sol) && new RegExp(`\\b${expDet}\\b`).test(mathText(sol));
      record("MATH_3X3_EIGEN", `M3-${i}`, p, ok, "3x3 eigen/det failed", `det=${expDet}`, `route=${route?.tool} state=${sol?.verificationState} exact=${sol?.exactAnswerPlain?.slice(0, 80)}`);
    }
  }

  // 2. ENGINEERING DIMENSIONAL AUDIT + ZERO LEAKAGE ON PURE MATH (200)
  for (let i = 0; i < 200; i++) {
    if (i % 2 === 0) {
      const mw = rng.int(10, 200);
      const hrs = rng.pick([2, 4, 6, 8]);
      const eff = rng.int(80, 95);
      const p = `Size a ${mw} MW battery energy storage system for ${hrs} hours duration with ${eff}% round-trip efficiency.`;
      const aud = runEngineeringDimensionalAudit(p);
      const expIdeal = mw * hrs;
      record("DIM_AUDIT_BESS", `DB-${i}`, p, aud.isEnergyPowerProblem && aud.detectedPowerMW === mw && aud.detectedDurationHours === hrs && approxEq(aud.idealDeliveredMWh ?? undefined, expIdeal, 0.1), "BESS dimensional audit failed", `ideal=${expIdeal}MWh`, JSON.stringify({ is: aud.isEnergyPowerProblem, mw: aud.detectedPowerMW, h: aud.detectedDurationHours, ideal: aud.idealDeliveredMWh }));
    } else {
      const p = `Integrate x^2 * exp(x) from 0 to 1 and find lim_{x->0} (sin(x)-x)/x^3`;
      const aud = runEngineeringDimensionalAudit(p);
      record("DIM_AUDIT_NO_LEAK", `DN-${i}`, p, !aud.isEnergyPowerProblem && aud.findings.length === 0, "Dimensional audit leaked onto pure math", "isEnergyPowerProblem=false", JSON.stringify(aud));
    }
  }

  // 3. FORMAL VERIFICATION & COUNTEREXAMPLES (200)
  for (let i = 0; i < 200; i++) {
    const m = i % 3;
    if (m === 0) {
      const p = "Formally prove or find a counterexample for: n^2 + n + 41 is prime for all non-negative integers n.";
      const route = classifySmartAutoTool(p);
      const hit = runDeterministicCounterexampleSearch(p);
      record("FORMAL_EULER_PRIME", `FE-${i}`, p, route?.tool === "verify" && hit?.status === "COUNTEREXAMPLE_FOUND" && /40/.test(hit.counterexample || ""), "Euler counterexample failed", "verify + n=40", `route=${route?.tool} hit=${JSON.stringify(hit)}`);
    } else if (m === 1) {
      const p = "Prove or disprove with a counterexample: for all real x, x^2 > x.";
      const route = classifySmartAutoTool(p);
      const hit = runDeterministicCounterexampleSearch(p);
      record("FORMAL_REAL_INEQ", `FR-${i}`, p, route?.tool === "verify" && hit?.status === "COUNTEREXAMPLE_FOUND", "x^2>x counterexample failed", "verify + counterexample", `route=${route?.tool} hit=${JSON.stringify(hit)}`);
    } else {
      const p = "Use Z3 SMT to check whether these access-control rules are contradictory: every intern must have read-only access, admins have write access, and Alice is both an intern and an admin.";
      const route = classifySmartAutoTool(p);
      record("FORMAL_Z3_ROUTING", `FZ-${i}`, p, route?.tool === "verify", "Z3 RBAC routing failed", "verify", `route=${route?.tool}`);
    }
  }

  // 4. MULTI-TURN CONVERSATION INTENT & CONTEXT-SWITCH CHAOS (300)
  for (let i = 0; i < 300; i++) {
    const m = i % 4;
    if (m === 0) {
      // Clinical ER follow-up after Finance turn MUST switch cleanly to clinical!
      const turns: Array<{ role: "user" | "assistant"; content: string }> = [
        { role: "user", content: "Price a 1-year European call option with S=100, K=105, r=5%, sigma=20%." },
        { role: "assistant", content: "Call price is $8.0214." },
        { role: "user", content: `A ${rng.int(50, 80)}yo patient presents with chest pain, BP 82/48, troponin elevated, STEMI on ECG — immediate triage?` },
      ];
      const dec = classifyMultiTurnIntent(turns);
      record("MT_FIN_TO_CLINICAL", `MT1-${i}`, turns[2]!.content, dec.routeId === "clinical", "Multi-turn clinical switch failed", "clinical", dec.routeId);
    } else if (m === 1) {
      // Clinical turn followed by NIST SP 800-53 RMF turn MUST switch cleanly to rmf_grc!
      const turns: Array<{ role: "user" | "assistant"; content: string }> = [
        { role: "user", content: "Patient with hyperkalemia K+ 6.8 and peaked T-waves." },
        { role: "assistant", content: "Give IV calcium gluconate immediately." },
        { role: "user", content: "Draft a NIST SP 800-53 AC-2 POA&M remediation package for FedRAMP High." },
      ];
      const dec = classifyMultiTurnIntent(turns);
      record("MT_CLINICAL_TO_RMF", `MT2-${i}`, turns[2]!.content, dec.routeId === "rmf_grc", "Multi-turn RMF switch failed", "rmf_grc", dec.routeId);
    } else if (m === 2) {
      // RMF turn followed by Website Builder turn MUST route to website_builder!
      const turns: Array<{ role: "user" | "assistant"; content: string }> = [
        { role: "user", content: "Review NIST SP 800-53 SC-7 boundary controls." },
        { role: "assistant", content: "SC-7 requires managed interfaces." },
        { role: "user", content: "Build a self-contained interactive HTML5 landing page website for a coffee roastery." },
      ];
      const dec = classifyMultiTurnIntent(turns);
      record("MT_RMF_TO_WEB", `MT3-${i}`, turns[2]!.content, dec.routeId === "website_builder" || dec.routeId === "nasee", "Multi-turn web builder switch failed", "website_builder|nasee", dec.routeId);
    } else {
      // Automotive OBD-II P0AA6 HV isolation fault after general chat MUST route to automotive!
      const turns: Array<{ role: "user" | "assistant"; content: string }> = [
        { role: "user", content: "Hello Noctis, summarize our session." },
        { role: "assistant", content: "Ready to assist." },
        { role: "user", content: "Diagnose OBD-II code P0AA6 high-voltage battery isolation fault on a 2023 Tesla Model 3." },
      ];
      const dec = classifyMultiTurnIntent(turns);
      record("MT_TO_AUTOMOTIVE", `MT4-${i}`, turns[2]!.content, dec.routeId === "automotive", "Multi-turn automotive switch failed", "automotive", dec.routeId);
    }
  }

  // 5. QUANTUM BB84 QKD PHYSICS (100)
  for (let i = 0; i < 100; i++) {
    const noEve = i % 2 === 0;
    const sim = runBb84Simulation(2048, noEve ? 0 : 100);
    const ok = noEve
      ? sim.observedQberPct === 0 && !sim.eavesdropperDetected
      : sim.observedQberPct > 15 && sim.observedQberPct < 35 && sim.eavesdropperDetected;
    record("QUANTUM_BB84", `QB-${i}`, `BB84 eve=${noEve ? 0 : 100}%`, ok, "BB84 QBER physics failed", noEve ? "QBER=0%" : "QBER~25% detected", JSON.stringify({ qber: sim.observedQberPct, eve: sim.eavesdropperDetected }));
  }

  // 6. SPACE ORBITAL & HOHMANN MECHANICS (250)
  for (let i = 0; i < 250; i++) {
    const m = i % 3;
    if (m === 0) {
      const alt = rng.int(200, 35786);
      const rM = (6371 + alt) * 1000;
      const expV = Math.sqrt(3.986004418e14 / rM) / 1000; // km/s
      const res = computeOrbitalMechanics(alt);
      record("SPACE_ORBITAL", `SO-${i}`, `alt=${alt}km`, approxEq(res.circularVelocityKmS, expV, 0.05) && res.escapeVelocityKmS > res.circularVelocityKmS, "Orbital velocity mismatch", expV.toFixed(3), String(res.circularVelocityKmS));
    } else if (m === 1) {
      const a1 = rng.int(200, 600);
      const a2 = a1 + rng.int(500, 35000);
      const res = computeHohmannTransfer(a1, a2);
      record("SPACE_HOHMANN", `SH-${i}`, `${a1}->${a2}km`, res.totalDeltaVKmS > 0 && approxEq(res.totalDeltaVKmS, res.deltaV1KmS + res.deltaV2KmS, 0.01), "Hohmann Δv mismatch", "dv1+dv2=total", JSON.stringify(res));
    } else {
      const L = rng.float(0.1, 10.0, 2);
      const hz = computeExoplanetHabitableZone(L);
      const kp = rng.int(0, 9);
      const storm = classifyGeomagneticStormScale(kp);
      record("SPACE_HZ_KP", `SZ-${i}`, `L=${L}, Kp=${kp}`, hz.conservativeInnerAu < hz.conservativeOuterAu && Boolean(storm.gScale), "HZ/Kp failed", "inner<outer", JSON.stringify({ hz, storm }));
    }
  }

  // 7. EARTH HAZARDS: SEISMIC, TSUNAMI & US AQI (250)
  for (let i = 0; i < 250; i++) {
    const m = i % 3;
    if (m === 0) {
      const mag = rng.float(3.0, 9.2, 1);
      const res = computeSeismicMomentEnergy(mag);
      record("EARTH_SEISMIC", `ES-${i}`, `M=${mag}`, res.radiatedEnergyJoules > 0 && res.tntEquivalentTons > 0, "Seismic energy invalid", ">0", JSON.stringify(res));
    } else if (m === 1) {
      const depth = rng.int(500, 6000);
      const expKmh = Math.sqrt(9.80665 * depth) * 3.6;
      const res = computeTsunamiWaveSpeed(depth, 1000);
      record("EARTH_TSUNAMI", `ET-${i}`, `depth=${depth}m`, approxEq(res.waveSpeedKmH, expKmh, 1.0), "Tsunami wave speed mismatch", expKmh.toFixed(1), String(res.waveSpeedKmH));
    } else {
      const aqi = rng.int(0, 450);
      const cls = classifyUsAqi(aqi);
      const expCat = aqi <= 50 ? "Good" : aqi <= 100 ? "Moderate" : aqi <= 150 ? "Unhealthy for Sensitive Groups" : aqi <= 200 ? "Unhealthy" : aqi <= 300 ? "Very Unhealthy" : "Hazardous";
      record("EARTH_AQI", `EA-${i}`, `AQI=${aqi}`, cls.category === expCat, "AQI band mismatch", expCat, cls.category);
    }
  }

  // 8. AVIATION & MARITIME NAVIGATION (250)
  for (let i = 0; i < 250; i++) {
    const m = i % 3;
    if (m === 0) {
      // JFK to LHR ≈ 5,540 km
      const gc = computeGreatCircle(40.6413, -73.7781, 51.47, -0.4543);
      record("NAV_GREAT_CIRCLE", `NG-${i}`, "JFK->LHR", gc.distanceKm > 5500 && gc.distanceKm < 5590, "Great-circle distance mismatch", "~5540km", String(gc.distanceKm));
    } else if (m === 1) {
      const rwy = rng.int(0, 359);
      const wd = rng.int(0, 359);
      const ws = rng.int(5, 45);
      const rw = computeRunwayWindComponents(wd, ws, rwy);
      const magCheck = Math.hypot(rw.headwindKt, rw.crosswindKt);
      record("NAV_RUNWAY_WIND", `NW-${i}`, `wd=${wd} ws=${ws} rwy=${rwy}`, approxEq(magCheck, ws, 0.2), "Wind vector pythagorean invariant failed", String(ws), magCheck.toFixed(3));
    } else {
      const elev = rng.int(0, 8000);
      const alt = rng.float(29.2, 30.5, 2);
      const temp = rng.int(-10, 42);
      const da = computeDensityAltitude(elev, alt, temp);
      record("NAV_DENSITY_ALT", `ND-${i}`, `elev=${elev} alt=${alt} T=${temp}C`, Number.isFinite(da.densityAltitudeFt) && Number.isFinite(da.pressureAltitudeFt), "Density altitude invalid", "finite", JSON.stringify(da));
    }
  }

  // 9. GLOBAL MARKETS & MACRO (150)
  for (let i = 0; i < 150; i++) {
    const m = i % 3;
    if (m === 0) {
      const nom = rng.float(2.0, 12.0, 2);
      const inf = rng.float(1.0, 8.0, 2);
      const expReal = (((1 + nom / 100) / (1 + inf / 100)) - 1) * 100;
      const res = computeFisherRealYield(nom, inf);
      record("MACRO_FISHER", `MF-${i}`, `nom=${nom}% inf=${inf}%`, approxEq(res.exactRealPct, expReal, 0.03), "Fisher real yield mismatch", expReal.toFixed(3), String(res.exactRealPct));
    } else if (m === 1) {
      const port = rng.pick([100000, 1000000, 5000000]);
      const vol = rng.int(10, 40);
      const days = rng.pick([1, 5, 10]);
      const res = computeParametricVaR(port, vol, days, 99);
      const expVar = port * (vol / 100) * Math.sqrt(days / 252) * 2.326347874;
      record("MACRO_VAR", `MV-${i}`, `port=${port} vol=${vol}% d=${days}`, approxEq(res.varUsd, expVar, port * 0.002), "Parametric VaR mismatch", expVar.toFixed(2), String(res.varUsd));
    } else {
      const g = rng.float(1.5, 15.0, 1);
      const yrs = computeGrowthDoublingYears(g);
      const expYrs = Math.log(2) / Math.log(1 + g / 100);
      record("MACRO_DOUBLING", `MD-${i}`, `g=${g}%`, approxEq(yrs, expYrs, 0.15), "Doubling years mismatch", expYrs.toFixed(2), String(yrs));
    }
  }

  const total = Object.values(counts).reduce((s, c) => s + c.total, 0);
  const passed = Object.values(counts).reduce((s, c) => s + c.passed, 0);
  const failed = total - passed;
  const elapsedMs = Math.round(performance.now() - t0);

  console.log(`\n[NOCTIS-TIER3-FUZZ] ${passed}/${total} (${((passed / total) * 100).toFixed(2)}%) | failed=${failed} | ${elapsedMs}ms`);
  for (const [suite, st] of Object.entries(counts)) {
    console.log(`  ${suite.padEnd(22)} | ${st.passed === st.total ? "PASS" : "FAIL"} | ${String(st.passed).padStart(3)}/${String(st.total).padEnd(3)}`);
  }

  const sampleBySuite: Record<string, Tier3Fail> = {};
  for (const f of failures) {
    if (!sampleBySuite[f.suite]) sampleBySuite[f.suite] = f;
  }
  if (Object.keys(sampleBySuite).length > 0) {
    console.log("\n  --- First Failure Per Failing Suite ---");
    for (const f of Object.values(sampleBySuite)) {
      console.log(`  [${f.suite}] ${f.reason} | exp=${f.expected} | act=${f.actual}`);
      console.log(`     prompt: ${f.prompt.slice(0, 140)}`);
    }
  }

  fs.writeFileSync(
    path.join(process.cwd(), "data", "noctis-tier3-fuzz-report.json"),
    JSON.stringify({ executedAt: new Date().toISOString(), total, passed, failed, elapsedMs, counts, sampleBySuite }, null, 2),
    "utf8",
  );
  process.exit(failed === 0 ? 0 : 1);
}

main();
