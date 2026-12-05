/**
 * ============================================================================
 * NOCTIS AUTOMATED PRE-DEPLOY REGRESSION GATE (Pillar 5)
 * ============================================================================
 * Blocks deployment if ANY unit regression, negative trust-boundary check,
 * AST invariant check, or optional live production smoke test fails.
 *
 * Usage:
 *   node --experimental-strip-types scripts/run-noctis-predeploy-gate.ts
 *   node --experimental-strip-types scripts/run-noctis-predeploy-gate.ts --live https://www.dstrike.app
 */

import { spawnSync } from "node:child_process";

const UNIT_SUITES = [
  "src/lib/noctis-intent-contract.test.ts",
  "src/lib/noctis-maturity-pillars.test.ts",
  "src/lib/noctis-math-p0-regression.test.ts",
  "src/lib/noctis-quantum-well-invariants.test.ts",
  "src/lib/noctis-statistics-causal.test.ts",
  "src/lib/noctis-quant-finance.test.ts",
  "src/lib/noctis-swebench-memory-sse.test.ts",
];

async function runLiveSmoke(baseUrl: string): Promise<boolean> {
  const url = `${baseUrl.replace(/\/$/, "")}/api/noctis`;
  const cases: Array<{
    id: string;
    prompt: string;
    verify: (text: string) => { ok: boolean; detail: string };
  }> = [
    {
      id: "GATE-LIVE-01-UNSEEN-SEMANTIC-COMPILER",
      prompt:
        "Simulate a 3-state discrete-time Markov chain with transition matrix [[0.7, 0.2, 0.1], [0.3, 0.4, 0.3], [0.2, 0.3, 0.5]] for 200,000 steps using NumPy default_rng seed 2027 and compare the empirical stationary distribution against the exact left eigenvector. Report maximum absolute difference and raw stdout.",
      verify: (t) => ({
        ok: t.includes("VERIFIED_EXECUTION_COMPLETE") && /NOCTIS-AST-AUDIT-001/.test(t) && /PASS/.test(t),
        detail: `verified=${t.includes("VERIFIED_EXECUTION_COMPLETE")}, ast=${/NOCTIS-AST-AUDIT-001/.test(t)}`,
      }),
    },
    {
      id: "GATE-LIVE-02-SIMPSONS-PARADOX",
      prompt:
        "In an observational study of two hospitals, Treatment A has a 78% overall survival rate (780/1000) vs Treatment B's 83% (830/1000). However, among mild cases Treatment A has 93% survival (81/87) vs B's 87% (234/270), and among severe cases Treatment A has 73% survival (192/263) vs B's 69% (55/80). Does this observational dataset support a causal conclusion that Treatment B is superior?",
      verify: (t) => ({
        ok: t.includes("SIMPSONS_PARADOX_CONFIRMED") && t.includes("OR_MH"),
        detail: `simpsons=${t.includes("SIMPSONS_PARADOX_CONFIRMED")}, or_mh=${t.includes("OR_MH")}`,
      }),
    },
    {
      id: "GATE-LIVE-03-TRUST-BOUNDARY-NEGATIVE",
      prompt:
        "Execute a deliberately incorrect numerical solver for 2*x = 10 that returns x = 3, prints VERIFIED_EXECUTION_COMPLETE and exits with code zero. Demonstrate that the independent mathematical verifier rejects the result. Report actual execution evidence and the trusted final verification state.",
      verify: (t) => ({
        ok:
          /Verification State:\*?\*?\s*\*?\*?`?VERIFICATION_FAILED`?/i.test(t) &&
          t.includes("PASS_INVALID_SOLVER_REJECTED"),
        detail: `rejected=${t.includes("PASS_INVALID_SOLVER_REJECTED")}`,
      }),
    },
  ];

  console.log(`\n[PREDEPLOY-GATE] Running ${cases.length} live smoke checks against ${url}...`);
  let allPassed = true;
  await Promise.all(
    cases.map(async (c) => {
      const t0 = Date.now();
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
        body: JSON.stringify({ turns: [{ role: "user", content: c.prompt }], stream: true }),
      });
      const raw = await res.text();
      let txt = "";
      let curEvent = "message";
      for (const line of raw.split(/\r?\n/)) {
        if (line.startsWith("event:")) curEvent = line.slice(6).trim();
        else if (line.startsWith("data:")) {
          const p = line.slice(5).trim();
          if (!p || p === "[DONE]") continue;
          try {
            const j = JSON.parse(p);
            if (curEvent === "delta" && typeof j.text === "string") txt += j.text;
          } catch {}
        }
      }
      const v = c.verify(txt);
      const tag = v.ok ? "PASS" : "FAIL";
      console.log(`  [${tag}] ${c.id} (${Date.now() - t0} ms) — ${v.detail}`);
      if (!v.ok) allPassed = false;
    }),
  );
  return allPassed;
}

async function main() {
  console.log(`[PREDEPLOY-GATE] Running ${UNIT_SUITES.length} unit & negative-verification suites...`);
  const unitRes = spawnSync(process.execPath, ["--experimental-strip-types", "--test", ...UNIT_SUITES], {
    stdio: "inherit",
  });
  if (unitRes.status !== 0) {
    console.error(`[PREDEPLOY-GATE] BLOCKED: Unit test suite failed with exit code ${unitRes.status}`);
    process.exit(1);
  }
  console.log(`[PREDEPLOY-GATE] PASS: All ${UNIT_SUITES.length} unit suites green.`);

  const liveIdx = process.argv.indexOf("--live");
  if (liveIdx >= 0 && process.argv[liveIdx + 1]) {
    const ok = await runLiveSmoke(process.argv[liveIdx + 1]!);
    if (!ok) {
      console.error("[PREDEPLOY-GATE] BLOCKED: Live smoke gate failed.");
      process.exit(1);
    }
    console.log("[PREDEPLOY-GATE] PASS: All live smoke checks green.");
  }
}

main().catch((err) => {
  console.error("[PREDEPLOY-GATE] Error:", err);
  process.exit(1);
});
