/**
 * ============================================================================
 * NOCTIS ENGINEERING PHYSICS, THERMODYNAMICS, CIRCUITS & ORBITAL ENGINE
 * Subsystem: NOCTIS-PHYSICS-ENG-001 (Engine #17)
 * ============================================================================
 * Zero-dependency, sub-5ms exact deterministic engineering physics solvers:
 *   1. Carnot Thermal Efficiency & Second-Law Feasibility Audit (K / °C / °F)
 *   2. Tsiolkovsky Rocket Equation (Δv, mass ratio, propellant fraction)
 *   3. Circuits: Ohm's Law / Power, RC -3 dB Cutoff, RLC Resonance & Q-Factor
 *   4. Fluid Mechanics: Reynolds Number & Laminar/Transitional/Turbulent Regime
 */

import crypto from "node:crypto";

export type PhysicsEngMode =
  | "CARNOT_THERMODYNAMICS"
  | "ROCKET_TSIOLKOVSKY"
  | "CIRCUIT_RLC"
  | "REYNOLDS_FLUID"
  | "MULTI_PHYSICS";

export interface CarnotResult {
  tHotK: number;
  tColdK: number;
  tHotLabel: string;
  tColdLabel: string;
  etaCarnot: number; // 0..1
  copRefrigerator: number;
  copHeatPump: number;
  claimedEta?: number; // 0..1
  verdict: "THERMODYNAMICALLY_FEASIBLE" | "SECOND_LAW_VIOLATION" | "CARNOT_LIMIT_COMPUTED";
}

export interface RocketResult {
  ispSeconds: number;
  veMs: number;
  m0: number;
  mf: number;
  massRatio: number;
  propellantFraction: number;
  deltaVMs: number;
  deltaVKms: number;
  missionContext: string;
}

export interface CircuitResult {
  resistanceOhm?: number;
  capacitanceF?: number;
  inductanceH?: number;
  voltageV?: number;
  currentA?: number;
  powerW?: number;
  rcTauSec?: number;
  rcCutoffHz?: number;
  rlcResonantHz?: number;
  rlcOmegaRadS?: number;
  rlcZ0Ohm?: number;
  rlcQFactor?: number;
  rlcBandwidthHz?: number;
  rlcDampingRatio?: number;
  rlcDampingRegime?: "UNDERDAMPED" | "CRITICALLY_DAMPED" | "OVERDAMPED";
}

export interface ReynoldsResult {
  densityKgM3?: number;
  velocityMs: number;
  diameterM: number;
  dynamicViscosityPaS?: number;
  kinematicViscosityM2S?: number;
  reynoldsNumber: number;
  regime: "LAMINAR" | "TRANSITIONAL" | "TURBULENT";
}

export interface PhysicsEngResult {
  auditId: string;
  timestamp: string;
  question: string;
  mode: PhysicsEngMode;
  carnot?: CarnotResult;
  rocket?: RocketResult;
  circuit?: CircuitResult;
  reynolds?: ReynoldsResult;
  verificationState: "VERIFIED_PHYSICS_QUANTITATIVE";
  durationMs: number;
}

const G0_STANDARD = 9.80665;

export function isPhysicsEngCommand(prompt: string): boolean {
  return /^\/(?:physics|thermo|circuit|rocket|fluid)\s+\S+/i.test(String(prompt || "").trim());
}

function toKelvin(value: number, unitRaw: string): { k: number; label: string } {
  const u = unitRaw.trim().toLowerCase().replace(/°|deg(?:rees?)?\s*/g, "");
  if (u === "c" || u === "celsius") {
    return { k: value + 273.15, label: `${value} °C (${(value + 273.15).toFixed(2)} K)` };
  }
  if (u === "f" || u === "fahrenheit") {
    const k = ((value - 32) * 5) / 9 + 273.15;
    return { k, label: `${value} °F (${k.toFixed(2)} K)` };
  }
  return { k: value, label: `${value} K` };
}

function parseCarnot(q: string): CarnotResult | undefined {
  if (!/\b(?:carnot|heat\s+engine|thermal\s+efficiency|second\s+law|hot\s+reservoir|cold\s+reservoir|sink\s+temp|source\s+temp)\b/i.test(q)) {
    return undefined;
  }

  const tempRe = /(-?\d+(?:\.\d+)?)\s*(°?\s*[CFK]\b|deg(?:rees?)?\s*[CFK]\b|kelvin\b|celsius\b|fahrenheit\b)/gi;
  const temps: Array<{ k: number; label: string }> = [];
  for (const m of q.matchAll(tempRe)) {
    const val = parseFloat(m[1]!);
    const unit = m[2]!;
    if (!Number.isFinite(val)) continue;
    const conv = toKelvin(val, unit);
    if (conv.k > 0) temps.push(conv);
  }
  if (temps.length < 2) return undefined;

  // Sort so highest temperature is hot reservoir and lowest is cold reservoir
  const sorted = [...temps].sort((a, b) => b.k - a.k);
  const tHot = sorted[0]!;
  const tCold = sorted[sorted.length - 1]!;
  if (tHot.k <= tCold.k || tCold.k <= 0) return undefined;

  const etaCarnot = 1 - tCold.k / tHot.k;
  const copRefrigerator = tCold.k / (tHot.k - tCold.k);
  const copHeatPump = tHot.k / (tHot.k - tCold.k);

  const claimM =
    q.match(/(?:claims?|claimed|achieves?|advertises?|promises?|proposed|rated\s+at|efficiency\s+of)\s+(\d+(?:\.\d+)?)\s*%/i) ||
    q.match(/(\d+(?:\.\d+)?)\s*%\s*(?:thermal\s+)?efficiency/i);
  const claimedEta = claimM?.[1] ? parseFloat(claimM[1]) / 100 : undefined;

  let verdict: CarnotResult["verdict"] = "CARNOT_LIMIT_COMPUTED";
  if (claimedEta !== undefined && Number.isFinite(claimedEta)) {
    verdict = claimedEta > etaCarnot + 1e-9 ? "SECOND_LAW_VIOLATION" : "THERMODYNAMICALLY_FEASIBLE";
  }

  return {
    tHotK: tHot.k,
    tColdK: tCold.k,
    tHotLabel: tHot.label,
    tColdLabel: tCold.label,
    etaCarnot,
    copRefrigerator,
    copHeatPump,
    claimedEta,
    verdict,
  };
}

function parseRocket(q: string): RocketResult | undefined {
  if (!/\b(?:tsiolkovsky|rocket|delta[- ]?v|Δv|specific\s+impulse|\bisp\b|exhaust\s+velocity|wet\s+mass|dry\s+mass|propellant\s+mass)\b/i.test(q)) {
    return undefined;
  }

  const ispM = q.match(/\b(?:isp|specific\s+impulse)\s*(?:=|of|is|:)?\s*(\d+(?:\.\d+)?)\s*(?:s|sec|seconds?)?\b/i);
  const veM = q.match(/\b(?:exhaust\s+velocity|v_?e)\s*(?:=|of|is|:)?\s*(\d+(?:\.\d+)?)\s*(km\/s|m\/s)\b/i);

  let ispSeconds: number | null = null;
  let veMs: number | null = null;
  if (ispM?.[1]) {
    ispSeconds = parseFloat(ispM[1]);
    veMs = ispSeconds * G0_STANDARD;
  } else if (veM?.[1]) {
    const raw = parseFloat(veM[1]);
    veMs = /km\/s/i.test(veM[2] || "") ? raw * 1000 : raw;
    ispSeconds = veMs / G0_STANDARD;
  }
  if (!ispSeconds || !veMs || ispSeconds <= 0) return undefined;

  const parseMassVal = (valStr: string, unitRaw?: string): number => {
    const v = parseFloat(valStr.replace(/,/g, ""));
    const u = (unitRaw || "kg").toLowerCase();
    if (u.startsWith("t") || u === "mt") return v * 1000;
    if (u === "g") return v / 1000;
    return v;
  };

  const m0M = q.match(/\b(?:initial|wet|launch|total|m_?0)\s*(?:mass)?\s*(?:=|of|is|:)?\s*(\d[\d,]*(?:\.\d+)?)\s*(kg|tons?|tonnes?|mt|g)?\b/i);
  const mfM = q.match(/\b(?:final|dry|empty|burnout|m_?f)\s*(?:mass)?\s*(?:=|of|is|:)?\s*(\d[\d,]*(?:\.\d+)?)\s*(kg|tons?|tonnes?|mt|g)?\b/i);
  const ratioM = q.match(/\bmass\s+ratio\s*(?:=|of|is|:)?\s*(\d+(?:\.\d+)?)\b/i);

  let m0 = 0;
  let mf = 0;
  let massRatio = 0;

  if (m0M?.[1] && mfM?.[1]) {
    m0 = parseMassVal(m0M[1], m0M[2]);
    mf = parseMassVal(mfM[1], mfM[2]);
    if (m0 > mf && mf > 0) massRatio = m0 / mf;
  } else if (ratioM?.[1]) {
    massRatio = parseFloat(ratioM[1]);
    mf = 1;
    m0 = massRatio;
  }

  if (massRatio <= 1) return undefined;

  const deltaVMs = veMs * Math.log(massRatio);
  const deltaVKms = deltaVMs / 1000;
  const propellantFraction = 1 - 1 / massRatio;

  let missionContext = "Suborbital / Upper-Stage Orbital Maneuver";
  if (deltaVKms >= 13.0) missionContext = "Sufficient for LEO + Trans-Lunar / Deep-Space Injection (~13+ km/s)";
  else if (deltaVKms >= 9.3) missionContext = "Exceeds Typical Surface-to-LEO Budget (~9.3–10.0 km/s incl. gravity/drag)";
  else if (deltaVKms >= 3.2) missionContext = "Matches LEO-to-GTO / Trans-Lunar Injection Upper-Stage Budget (~3.2–4.1 km/s)";

  return {
    ispSeconds,
    veMs,
    m0,
    mf,
    massRatio,
    propellantFraction,
    deltaVMs,
    deltaVKms,
    missionContext,
  };
}

function scaleSiUnit(val: number, prefixRaw: string): number {
  const p = prefixRaw.trim();
  switch (p) {
    case "p":
      return val * 1e-12;
    case "n":
      return val * 1e-9;
    case "u":
    case "µ":
    case "μ":
      return val * 1e-6;
    case "m":
      return val * 1e-3;
    case "k":
    case "K":
      return val * 1e3;
    case "M":
      return val * 1e6;
    case "G":
      return val * 1e9;
    default:
      return val;
  }
}

function parseCircuit(q: string): CircuitResult | undefined {
  if (!/\b(?:rlc|rc\s+(?:filter|circuit|cutoff|time\s+constant)|resonant\s+frequency|cutoff\s+frequency|ohm'?s?\s+law|resistor|capacitor|inductor|impedance|q[- ]?factor)\b/i.test(q)) {
    return undefined;
  }

  const rM = q.match(/(\d+(?:\.\d+)?)\s*(k|K|M|m)?\s*(?:Ω|ohms?\b)/i);
  const cM = q.match(/(\d+(?:\.\d+)?)\s*(p|n|u|µ|μ|m)?\s*(?:F\b|farads?\b)/);
  const lM = q.match(/(\d+(?:\.\d+)?)\s*(n|u|µ|μ|m)?\s*(?:H\b|henr(?:y|ies)\b)/);
  const vM = q.match(/(\d+(?:\.\d+)?)\s*(m|k|K)?\s*(?:V\b|volts?\b)/);

  const resistanceOhm = rM?.[1] ? scaleSiUnit(parseFloat(rM[1]), rM[2] || "") : undefined;
  const capacitanceF = cM?.[1] ? scaleSiUnit(parseFloat(cM[1]), cM[2] || "") : undefined;
  const inductanceH = lM?.[1] ? scaleSiUnit(parseFloat(lM[1]), lM[2] || "") : undefined;
  const voltageV = vM?.[1] ? scaleSiUnit(parseFloat(vM[1]), vM[2] || "") : undefined;

  const hasRc = resistanceOhm !== undefined && capacitanceF !== undefined && resistanceOhm > 0 && capacitanceF > 0;
  const hasRlc = inductanceH !== undefined && capacitanceF !== undefined && inductanceH > 0 && capacitanceF > 0;
  const hasOhm = voltageV !== undefined && resistanceOhm !== undefined && resistanceOhm > 0;

  if (!hasRc && !hasRlc && !hasOhm) return undefined;

  const out: CircuitResult = { resistanceOhm, capacitanceF, inductanceH, voltageV };

  if (hasOhm) {
    out.currentA = voltageV! / resistanceOhm!;
    out.powerW = (voltageV! * voltageV!) / resistanceOhm!;
  }
  if (hasRc) {
    out.rcTauSec = resistanceOhm! * capacitanceF!;
    out.rcCutoffHz = 1 / (2 * Math.PI * out.rcTauSec);
  }
  if (hasRlc) {
    const lcSqrt = Math.sqrt(inductanceH! * capacitanceF!);
    out.rlcResonantHz = 1 / (2 * Math.PI * lcSqrt);
    out.rlcOmegaRadS = 1 / lcSqrt;
    out.rlcZ0Ohm = Math.sqrt(inductanceH! / capacitanceF!);
    if (resistanceOhm !== undefined && resistanceOhm > 0) {
      out.rlcQFactor = out.rlcZ0Ohm / resistanceOhm;
      out.rlcBandwidthHz = out.rlcResonantHz / out.rlcQFactor;
      out.rlcDampingRatio = resistanceOhm / (2 * out.rlcZ0Ohm);
      out.rlcDampingRegime =
        Math.abs(out.rlcDampingRatio - 1) < 1e-6
          ? "CRITICALLY_DAMPED"
          : out.rlcDampingRatio < 1
            ? "UNDERDAMPED"
            : "OVERDAMPED";
    }
  }

  return out;
}

function parseReynolds(q: string): ReynoldsResult | undefined {
  if (!/\b(?:reynolds\s+number|laminar\s+or\s+turbulent|flow\s+regime|pipe\s+flow)\b/i.test(q)) {
    return undefined;
  }

  const velM = q.match(/(\d+(?:\.\d+)?)\s*m\/s\b/i);
  const diaM = q.match(/(?:diameter|pipe|d\s*=)\s*(?:of\s+)?(\d+(?:\.\d+)?)\s*(mm|cm|m)\b/i) ||
    q.match(/(\d+(?:\.\d+)?)\s*(mm|cm)\s+(?:diameter|pipe|id)\b/i);
  if (!velM?.[1] || !diaM?.[1]) return undefined;

  const velocityMs = parseFloat(velM[1]);
  const dVal = parseFloat(diaM[1]);
  const dUnit = (diaM[2] || "m").toLowerCase();
  const diameterM = dUnit === "mm" ? dVal / 1000 : dUnit === "cm" ? dVal / 100 : dVal;

  const rhoM = q.match(/(?:density|ρ|rho)\s*(?:=|of|is)?\s*(\d+(?:\.\d+)?)\s*kg\/m\^?3/i) ||
    q.match(/(\d+(?:\.\d+)?)\s*kg\/m(?:\^?3|³)/i);
  const muM = q.match(/(?:viscosity|μ|mu)\s*(?:=|of|is)?\s*(\d+(?:\.\d+)?(?:e[+-]?\d+)?)\s*(mPa[·*]?s|Pa[·*]?s|cP)\b/i) ||
    q.match(/(\d+(?:\.\d+)?(?:e[+-]?\d+)?)\s*(mPa[·*]?s|Pa[·*]?s|cP)\b/i);

  let densityKgM3 = rhoM?.[1] ? parseFloat(rhoM[1]) : undefined;
  let dynamicViscosityPaS: number | undefined;

  if (muM?.[1]) {
    const rawMu = parseFloat(muM[1]);
    const u = (muM[2] || "Pa·s").toLowerCase();
    dynamicViscosityPaS = u.startsWith("mpa") || u === "cp" ? rawMu * 1e-3 : rawMu;
  }

  // Standard water / air property defaults ONLY when explicitly named and viscosity/density omitted
  if (!densityKgM3 && /\bwater\b/i.test(q)) densityKgM3 = 1000;
  if (!dynamicViscosityPaS && /\bwater\b/i.test(q)) dynamicViscosityPaS = 0.001;
  if (!densityKgM3 && /\bair\b/i.test(q)) densityKgM3 = 1.225;
  if (!dynamicViscosityPaS && /\bair\b/i.test(q)) dynamicViscosityPaS = 1.81e-5;

  if (!densityKgM3 || !dynamicViscosityPaS || dynamicViscosityPaS <= 0) return undefined;

  const reynoldsNumber = (densityKgM3 * velocityMs * diameterM) / dynamicViscosityPaS;
  const regime: ReynoldsResult["regime"] =
    reynoldsNumber < 2300 ? "LAMINAR" : reynoldsNumber <= 4000 ? "TRANSITIONAL" : "TURBULENT";

  return {
    densityKgM3,
    velocityMs,
    diameterM,
    dynamicViscosityPaS,
    reynoldsNumber,
    regime,
  };
}

function formatFreq(hz: number): string {
  if (hz >= 1e9) return `${(hz / 1e9).toFixed(4)} GHz`;
  if (hz >= 1e6) return `${(hz / 1e6).toFixed(4)} MHz`;
  if (hz >= 1e3) return `${(hz / 1e3).toFixed(4)} kHz`;
  return `${hz.toFixed(4)} Hz`;
}

export function executePhysicsEngCommand(rawPrompt: string): PhysicsEngResult | null {
  const t0 = performance.now();
  const timestamp = new Date().toISOString();
  const question = String(rawPrompt || "").replace(/^\/(?:physics|thermo|circuit|rocket|fluid)\s+/i, "").trim();
  const auditId = `PHYS-ENG-${Date.now()}-${crypto.createHash("sha256").update(question).digest("hex").slice(0, 8)}`;

  const carnot = parseCarnot(question);
  const rocket = parseRocket(question);
  const circuit = parseCircuit(question);
  const reynolds = parseReynolds(question);

  const count = [carnot, rocket, circuit, reynolds].filter(Boolean).length;
  if (count === 0) return null;

  const mode: PhysicsEngMode =
    count > 1
      ? "MULTI_PHYSICS"
      : carnot
        ? "CARNOT_THERMODYNAMICS"
        : rocket
          ? "ROCKET_TSIOLKOVSKY"
          : circuit
            ? "CIRCUIT_RLC"
            : "REYNOLDS_FLUID";

  return {
    auditId,
    timestamp,
    question,
    mode,
    carnot,
    rocket,
    circuit,
    reynolds,
    verificationState: "VERIFIED_PHYSICS_QUANTITATIVE",
    durationMs: Math.round((performance.now() - t0) * 100) / 100,
  };
}

export function formatPhysicsEngReport(res: PhysicsEngResult): string {
  const sections: string[] = [
    `## Noctis Engineering Physics, Thermodynamics & Circuits Engine (\`NOCTIS-PHYSICS-ENG-001\`)`,
    `**Audit ID:** \`${res.auditId}\` · **Mode:** \`${res.mode}\` · **Verification State:** \`${res.verificationState}\` · **Latency:** \`${res.durationMs} ms\``,
  ];

  if (res.carnot) {
    const c = res.carnot;
    sections.push(
      "",
      `### Carnot Thermodynamic Limit & Second-Law Audit`,
      `| Quantity | Exact Formula | Verified Value |`,
      `| :--- | :--- | :--- |`,
      `| Hot Reservoir (T_h) | Absolute Kelvin Conversion | \`${c.tHotLabel}\` |`,
      `| Cold Reservoir (T_c) | Absolute Kelvin Conversion | \`${c.tColdLabel}\` |`,
      `| **Max Carnot Efficiency (η_Carnot)** | \`1 − (T_c / T_h)\` | **\`${(c.etaCarnot * 100).toFixed(2)}%\`** (\`${c.etaCarnot.toFixed(6)}\`) |`,
      `| Ideal Refrigerator COP | \`T_c / (T_h − T_c)\` | \`${c.copRefrigerator.toFixed(3)}\` |`,
      `| Ideal Heat Pump COP | \`T_h / (T_h − T_c)\` | \`${c.copHeatPump.toFixed(3)}\` |`,
    );
    if (c.claimedEta !== undefined) {
      const deltaPp = (c.claimedEta - c.etaCarnot) * 100;
      sections.push(
        "",
        `> **Second-Law Verdict (\`${c.verdict}\`):** Claimed efficiency \`${(c.claimedEta * 100).toFixed(2)}%\` vs. theoretical Carnot ceiling \`${(c.etaCarnot * 100).toFixed(2)}%\` (${deltaPp > 0 ? `+${deltaPp.toFixed(2)} pp ABOVE physical limit — impossible per the Second Law of Thermodynamics` : `${Math.abs(deltaPp).toFixed(2)} pp below Carnot ceiling (${((c.claimedEta / c.etaCarnot) * 100).toFixed(1)}% of Carnot)`}).`,
      );
    }
  }

  if (res.rocket) {
    const r = res.rocket;
    sections.push(
      "",
      `### Tsiolkovsky Rocket Equation & Orbital Δv Verification`,
      `| Parameter | Formula / Definition | Verified Value |`,
      `| :--- | :--- | :--- |`,
      `| Specific Impulse (I_sp) & Exhaust Velocity (v_e) | \`v_e = I_sp × g_0\` (\`g_0 = 9.80665 m/s²\`) | \`${r.ispSeconds.toFixed(1)} s\` → **\`${r.veMs.toFixed(2)} m/s\`** |`,
      `| Mass Ratio (R = m_0 / m_f) | \`${r.m0.toLocaleString()} / ${r.mf.toLocaleString()}\` | **\`${r.massRatio.toFixed(4)}\`** |`,
      `| Propellant Mass Fraction (ζ) | \`1 − 1/R\` | \`${(r.propellantFraction * 100).toFixed(2)}%\` |`,
      `| **Total Ideal Delta-V (Δv)** | \`v_e × ln(m_0 / m_f)\` | **\`${r.deltaVMs.toFixed(2)} m/s\`** (**\`${r.deltaVKms.toFixed(4)} km/s\`**) |`,
      "",
      `> **Mission Envelope:** ${r.missionContext}.`,
    );
  }

  if (res.circuit) {
    const k = res.circuit;
    const rows: string[] = [];
    if (k.resistanceOhm !== undefined) rows.push(`| Resistance (R) | Input | \`${k.resistanceOhm.toPrecision(4)} Ω\` |`);
    if (k.capacitanceF !== undefined) rows.push(`| Capacitance (C) | Input | \`${k.capacitanceF.toExponential(4)} F\` |`);
    if (k.inductanceH !== undefined) rows.push(`| Inductance (L) | Input | \`${k.inductanceH.toExponential(4)} H\` |`);
    if (k.currentA !== undefined && k.powerW !== undefined) {
      rows.push(`| Ohm's Law Current (I = V/R) | \`${k.voltageV} V / ${k.resistanceOhm} Ω\` | **\`${k.currentA.toPrecision(5)} A\`** (\`${k.powerW.toPrecision(5)} W\`) |`);
    }
    if (k.rcTauSec !== undefined && k.rcCutoffHz !== undefined) {
      rows.push(`| RC Time Constant (τ = R·C) | \`R × C\` | \`${k.rcTauSec.toExponential(4)} s\` |`);
      rows.push(`| **RC −3 dB Cutoff Frequency (f_c)** | \`1 / (2π R C)\` | **\`${formatFreq(k.rcCutoffHz)}\`** |`);
    }
    if (k.rlcResonantHz !== undefined && k.rlcZ0Ohm !== undefined) {
      rows.push(`| **RLC Resonant Frequency (f_0)** | \`1 / (2π √(L C))\` | **\`${formatFreq(k.rlcResonantHz)}\`** (\`ω_0 = ${k.rlcOmegaRadS!.toExponential(4)} rad/s\`) |`);
      rows.push(`| Characteristic Impedance (Z_0) | \`√(L / C)\` | \`${k.rlcZ0Ohm.toFixed(3)} Ω\` |`);
      if (k.rlcQFactor !== undefined && k.rlcBandwidthHz !== undefined && k.rlcDampingRatio !== undefined) {
        rows.push(`| Series Quality Factor (Q) & Bandwidth (Δf) | \`Q = Z_0 / R\` · \`Δf = f_0 / Q\` | **\`Q = ${k.rlcQFactor.toFixed(4)}\`** · \`Δf = ${formatFreq(k.rlcBandwidthHz)}\` |`);
        rows.push(`| Damping Ratio (ζ) & Regime | \`ζ = R / (2 Z_0)\` | \`ζ = ${k.rlcDampingRatio.toFixed(5)}\` → **\`${k.rlcDampingRegime}\`** |`);
      }
    }
    sections.push(
      "",
      `### Deterministic Circuit Analysis (Ohm / RC / RLC)`,
      `| Metric | Formula | Verified Value |`,
      `| :--- | :--- | :--- |`,
      ...rows,
    );
  }

  if (res.reynolds) {
    const f = res.reynolds;
    sections.push(
      "",
      `### Fluid Mechanics — Reynolds Number & Flow Regime`,
      `| Parameter | Value |`,
      `| :--- | :--- |`,
      `| Density (ρ) × Velocity (v) × Diameter (D) | \`${f.densityKgM3} kg/m³ × ${f.velocityMs} m/s × ${f.diameterM} m\` |`,
      `| Dynamic Viscosity (μ) | \`${f.dynamicViscosityPaS?.toExponential(4)} Pa·s\` |`,
      `| **Reynolds Number (Re = ρvD / μ)** | **\`${Math.round(f.reynoldsNumber).toLocaleString()}\`** (\`${f.reynoldsNumber.toExponential(4)}\`) |`,
      `| **Internal Pipe Flow Regime** | **\`${f.regime}\`** (\`< 2,300\` Laminar · \`2,300–4,000\` Transitional · \`> 4,000\` Turbulent) |`,
    );
  }

  return sections.join("\n");
}
