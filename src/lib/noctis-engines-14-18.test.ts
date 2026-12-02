import test from "node:test";
import assert from "node:assert/strict";
import { executeNetCidrCommand, formatNetCidrReport } from "./noctis-net-cidr.server.ts";
import { extractDependenciesFromPrompt, executeSbomCveCommand, formatSbomCveReport } from "./noctis-sbom-cve.server.ts";
import { executeSqlOptimizerCommand, formatSqlOptimizerReport } from "./noctis-sql-optimizer.server.ts";
import { executePhysicsEngCommand, formatPhysicsEngReport } from "./noctis-physics-eng.server.ts";
import { executePharmCalcCommand, formatPharmCalcReport } from "./noctis-pharm-calc.server.ts";
import { executeMultiEngineChain, formatMultiEngineChainReport } from "./noctis-multi-engine-chain.server.ts";
import { classifySmartAutoTool } from "./noctis-smart-autorouter.server.ts";

test("Engine #14 (NOCTIS-NET-CIDR-001): CIDR /22 breakdown, overlap, 4-way split & IP check", () => {
  const res = executeNetCidrCommand(
    "Split 10.20.0.0/22 into 4 equal subnets, check if 10.20.2.0/24 overlaps it, and verify if 10.20.2.150 is inside.",
  );
  assert.ok(res);
  assert.equal(res.blocks[0]!.usableHosts, 1022);
  assert.equal(res.blocks[0]!.networkAddr, "10.20.0.0");
  assert.equal(res.blocks[0]!.broadcastAddr, "10.20.3.255");
  assert.equal(res.splitSubnets.length, 4);
  assert.equal(res.splitSubnets[3]!.cidr, "10.20.3.0/24");
  assert.equal(res.overlaps[0]!.overlaps, true);
  assert.equal(res.overlaps[0]!.relation, "A_CONTAINS_B");
  assert.equal(res.ipChecks.some((c) => c.ip === "10.20.2.150" && c.cidr === "10.20.0.0/22" && c.inside), true);
  assert.match(formatNetCidrReport(res), /NOCTIS-NET-CIDR-001/);
});

test("Engine #15 (NOCTIS-SBOM-CVE-001): extracts package.json, requirements.txt & queries live OSV.dev", async () => {
  const deps = extractDependenciesFromPrompt(
    `Audit these dependencies: {"dependencies": {"lodash": "4.17.20", "minimist": "1.2.5"}} and django==3.2.1`,
  );
  assert.equal(deps.length, 3);
  assert.ok(deps.some((d) => d.ecosystem === "npm" && d.name === "lodash" && d.version === "4.17.20"));
  assert.ok(deps.some((d) => d.ecosystem === "PyPI" && d.name === "django" && d.version === "3.2.1"));

  const live = await executeSbomCveCommand(`Check vulnerabilities in lodash 4.17.20`);
  assert.ok(live);
  if (live.liveApiSucceeded) {
    assert.equal(live.verificationState, "VERIFIED_LIVE_OSV_CVE");
    assert.ok(live.findings.length >= 1, "lodash@4.17.20 should have known OSV advisories");
  } else {
    assert.equal(live.verificationState, "UNVERIFIED_OSV_OFFLINE");
  }
  assert.match(formatSbomCveReport(live), /NOCTIS-SBOM-CVE-001/);
});

test("Engine #16 (NOCTIS-SQL-OPT-001): SQLi, non-sargable YEAR(), leading wildcard, SELECT * & ESR index", () => {
  const res = executeSqlOptimizerCommand(
    `Optimize and audit this SQL query: const q = \`SELECT * FROM orders WHERE tenant_id = '\${req.id}' AND YEAR(created_at) = 2025 AND customer_name LIKE '%acme%' ORDER BY created_at DESC LIMIT 50 OFFSET 5000\``,
  );
  assert.ok(res);
  const ids = res.findings.map((f) => f.id);
  assert.ok(ids.includes("SQL-SEC-INJECTION"), "Should catch template-literal SQLi");
  assert.ok(ids.includes("SQL-PERF-NONSARGABLE"), "Should catch YEAR(created_at)");
  assert.ok(ids.includes("SQL-PERF-LEADING-WILDCARD"), "Should catch LIKE '%acme%'");
  assert.ok(ids.includes("SQL-PERF-SELECT-STAR"), "Should catch SELECT *");
  assert.ok(ids.includes("SQL-PERF-DEEP-OFFSET"), "Should catch OFFSET 5000");
  assert.ok(res.recommendedIndexDdl?.includes("CREATE INDEX CONCURRENTLY"));
  assert.match(formatSqlOptimizerReport(res), /NOCTIS-SQL-OPT-001/);
});

test("Engine #17 (NOCTIS-PHYSICS-ENG-001): Carnot 2nd-Law violation, Tsiolkovsky Δv, RLC resonance & Reynolds", () => {
  const carnot = executePhysicsEngCommand(
    "A heat engine operates between a 600 K hot reservoir and 300 K cold reservoir and claims 65% thermal efficiency. Is this physically possible?",
  );
  assert.ok(carnot?.carnot);
  assert.ok(Math.abs(carnot.carnot.etaCarnot - 0.5) < 1e-6);
  assert.equal(carnot.carnot.verdict, "SECOND_LAW_VIOLATION");

  const rocket = executePhysicsEngCommand(
    "Calculate Tsiolkovsky rocket delta-v for Isp = 320 s, wet mass 100000 kg, and dry mass 10000 kg.",
  );
  assert.ok(rocket?.rocket);
  // 320 * 9.80665 * ln(10) = 7225.73 m/s
  assert.ok(Math.abs(rocket.rocket.deltaVMs - 7225.73) < 1.0);

  const rlc = executePhysicsEngCommand(
    "Analyze a series RLC circuit with 10 ohm resistor, 10 mH inductor, and 10 uF capacitor for resonant frequency and Q-factor.",
  );
  assert.ok(rlc?.circuit?.rlcResonantHz);
  assert.ok(Math.abs(rlc.circuit.rlcResonantHz - 503.292) < 0.1);
  assert.equal(rlc.circuit.rlcDampingRegime, "UNDERDAMPED");

  const re = executePhysicsEngCommand(
    "Compute the Reynolds number for water flowing at 2.5 m/s through a 50 mm pipe diameter. Is it laminar or turbulent?",
  );
  assert.ok(re?.reynolds);
  assert.ok(Math.abs(re.reynolds.reynoldsNumber - 125000) < 1);
  assert.equal(re.reynolds.regime, "TURBULENT");
  assert.match(formatPhysicsEngReport(carnot), /NOCTIS-PHYSICS-ENG-001/);
});

test("Engine #18 (NOCTIS-PHARM-CALC-001): Cockcroft-Gault, Anion Gap + Winter's, Parkland & ICU IV Drip", () => {
  const cg = executePharmCalcCommand("Calculate Cockcroft-Gault CrCl for a 68-year-old 75 kg female with serum creatinine 1.4 mg/dL.");
  assert.ok(cg?.cockcroft);
  // ((140-68)*75)/(72*1.4)*0.85 = 45.5357 mL/min
  assert.ok(Math.abs(cg.cockcroft.crClMlMin - 45.54) < 0.05);

  const ab = executePharmCalcCommand("Compute anion gap and Winter's formula: Na 138, Cl 100, HCO3 12, albumin 2.5, measured pCO2 26.");
  assert.ok(ab?.acidBase);
  assert.equal(ab.acidBase.anionGap, 26);
  assert.equal(ab.acidBase.correctedAg, 29.75);
  assert.equal(ab.acidBase.wintersMid, 26);
  assert.match(ab.acidBase.acidBaseVerdict || "", /APPROPRIATE_RESPIRATORY_COMPENSATION/);

  const pk = executePharmCalcCommand("Parkland formula fluid resuscitation for an 80 kg adult with 40% TBSA burn.");
  assert.ok(pk?.parkland);
  assert.equal(pk.parkland.total24hMl, 12800);
  assert.equal(pk.parkland.first8hRateMlHr, 800);
  assert.equal(pk.parkland.next16hRateMlHr, 400);

  const drip = executePharmCalcCommand("Calculate pump rate in mL/hr for 5 mcg/kg/min dopamine in an 80 kg adult using a 400 mg in 250 mL bag.");
  assert.ok(drip?.ivDrip);
  // 5 * 80 * 60 = 24000 mcg/hr; conc = 400000/250 = 1600 mcg/mL; rate = 15 mL/hr
  assert.ok(Math.abs(drip.ivDrip.pumpRateMlHr - 15.0) < 0.01);
  assert.match(formatPharmCalcReport(drip), /NOCTIS-PHARM-CALC-001/);

  // Multi-patient combined prompt: 75 kg for CrCl vs 80 kg for Dopamine drip & Parkland burn
  const multi = executePharmCalcCommand(
    "Calculate Cockcroft-Gault CrCl for a 68-year-old 75 kg female with serum creatinine 1.4 mg/dL.\nCalculate pump rate in mL/hr for 5 mcg/kg/min dopamine in an 80 kg adult using a 400 mg in 250 mL bag, and also Parkland formula fluid resuscitation for an 80 kg adult with 40% TBSA burn",
  );
  assert.ok(multi?.cockcroft && multi?.ivDrip && multi?.parkland);
  assert.equal(multi.cockcroft.weightKg, 75);
  assert.ok(Math.abs(multi.cockcroft.crClMlMin - 45.54) < 0.05);
  assert.equal(multi.ivDrip.weightKg, 80);
  assert.ok(Math.abs(multi.ivDrip.pumpRateMlHr - 15.0) < 0.01);
  assert.equal(multi.parkland.weightKg, 80);
  assert.equal(multi.parkland.total24hMl, 12800);
});

test("Multi-Engine Chaining (NOCTIS-MULTI-CHAIN-001): executes 3 engines in parallel automatically", async () => {
  const compositePrompt =
    "Design a 50,000 RPS API at 120 ms latency with 99.99% SLA across 3 AZs, audit AES-256-GCM with a static nonce, and split 10.20.0.0/22 into 4 equal subnets.";
  const route = classifySmartAutoTool(compositePrompt);
  assert.ok(route);
  assert.equal(route.tool, "multichain");
  assert.deepEqual(route.chainedEngines, ["systems", "crypto", "net"]);

  const chain = await executeMultiEngineChain(compositePrompt, route.chainedEngines);
  assert.ok(chain);
  assert.equal(chain.engines.length, 3);
  assert.equal(chain.verificationState, "VERIFIED_MULTI_ENGINE_CHAIN");
  const md = formatMultiEngineChainReport(chain);
  assert.match(md, /NOCTIS-MULTI-CHAIN-001/);
  assert.match(md, /NOCTIS-SYSTEMS-ARCH-001/);
  assert.match(md, /NOCTIS-CRYPTO-AUDIT-001/);
  assert.match(md, /NOCTIS-NET-CIDR-001/);
});

test("Safety Non-Hijack Vetoes: Acute ER triage & NIST RMF stay protected from Engines #15 & #18", () => {
  assert.equal(
    classifySmartAutoTool("68yo patient presents with crushing chest pain, BP 84/50, troponin 2.1, creatinine 2.4 — give emergency triage."),
    null,
  );
  assert.equal(
    classifySmartAutoTool("Generate NIST SP 800-53 AC-2 POA&M for CVE-2024-3094 in a FedRAMP High enclave."),
    null,
  );
  // Pure deterministic formula still routes cleanly to Engine #18!
  assert.equal(
    classifySmartAutoTool("Calculate Cockcroft-Gault CrCl for a 68-year-old 75 kg female with serum creatinine 1.4 mg/dL.")?.tool,
    "pharm",
  );
});
