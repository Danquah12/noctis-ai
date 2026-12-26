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
 *   node --experimental-strip-types scripts/run-noctis-predeploy-gate.ts --live-only https://www.dstrike.app
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const UNIT_SUITES = [
  "src/lib/noctis-intent-contract.test.ts",
  "src/lib/noctis-maturity-pillars.test.ts",
  "src/lib/noctis-math-p0-regression.test.ts",
  "src/lib/noctis-quantum-well-invariants.test.ts",
  "src/lib/noctis-global-localization.test.ts",
  "src/lib/noctis-bible-benchmark.test.ts",
  "src/lib/noctis-bible-adversarial.test.ts",
  "src/lib/noctis-bible-cross-scriptural.test.ts",
  "src/lib/noctis-sermon-scholarship.test.ts",
  "src/lib/noctis-artifact.test.ts",
  "src/lib/noctis-statistics-causal.test.ts",
  "src/lib/noctis-quant-finance.test.ts",
  "src/lib/noctis-swebench-memory-sse.test.ts",
  "scripts/run-noctis-predeploy-gate.test.ts",
];

export const FIFTH_EIGENSTATE_FIRST_25_SUM_TOLERANCE = 1e-5;

/**
 * Deterministic reference sum of the first 25 transition probabilities P_m
 * for a k=5 1D infinite square well suddenly expanded from [0, L] to [0, 3L].
 */
export function computeFifthEigenstateFirst25Sum(terms = 25): number {
  let sum = 0;
  for (let m = 1; m <= terms; m++) {
    if (m === 15) {
      sum += 1 / 3;
    } else {
      const a =
        (2 / Math.sqrt(3)) *
        ((Math.sin((5 - m / 3) * Math.PI) / (5 - m / 3) -
          Math.sin((5 + m / 3) * Math.PI) / (5 + m / 3)) /
          (2 * Math.PI));
      sum += a * a;
    }
  }
  return sum;
}

const EXPECTED_FIFTH_EIGENSTATE_FIRST_25_SUM = computeFifthEigenstateFirst25Sum(25);

/**
 * Verifies GATE-LIVE-05-FIFTH-EIGENSTATE-EXPANSION using numerical tolerance
 * against the deterministic first-25 probability sum and checks that finite
 * truncation is distinguished from Parseval's infinite-series total.
 */
export function verifyFifthEigenstateExpansion(
  t: string,
  expectedSum = EXPECTED_FIFTH_EIGENSTATE_FIRST_25_SUM,
  tolerance = FIFTH_EIGENSTATE_FIRST_25_SUM_TOLERANCE,
): { ok: boolean; detail: string } {
  const verified = t.includes("VERIFIED_EXECUTION_COMPLETE");
  const physPass = /NOCTIS-PHYS-INVARIANT-001[^|\n]*\|\s*\*?\*?`?PASS`?\*?\*?/i.test(t);
  const hasRes = /0\.333333|3\.33333\d*e-0?1|\b1\/3\b|33\.33\d*%/i.test(t);

  // Only accept a value on a line that explicitly labels the first-25
  // probability sum. Unrelated correct numbers elsewhere must not satisfy this gate.
  const labelledSumLines = t.split(/\r?\n/).filter(
    (line) =>
      /(?:first\s+25|25[\s-]term)/i.test(line) &&
      /\b(?:sum|probabilit(?:y|ies))\b/i.test(line),
  );
  const hasSum = labelledSumLines.some((line) => {
    const numericMatches = line.match(/[+-]?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi) ?? [];
    return numericMatches.some((token) => {
      const val = Number(token);
      return Number.isFinite(val) && Math.abs(val - expectedSum) <= tolerance;
    });
  });

  const mentionsTruncation =
    /\b(truncat\w*|finite|25[\s-]term\w*|first\s+25|partial\s+sum|tail|residual)\b/i.test(t);
  const conflatesTruncationWithUnity =
    /(?:first\s+25|25[\s-]term\s+sum)[^.\n]{0,40}(?:\bequals?\b|\bis\b|=)\s*1(?:\.0+)?(?:\s|$|[.,;])/i.test(
      t,
    );
  const distinguishesTruncation = mentionsTruncation && !conflatesTruncationWithUnity;

  return {
    ok: verified && physPass && hasRes && hasSum && distinguishesTruncation,
    detail: `verified=${verified}, physPass=${physPass}, p15=${hasRes}, sum=${hasSum}, trunc=${distinguishesTruncation}`,
  };
}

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
    {
      id: "GATE-LIVE-04-QUANTUM-RESONANCE-001",
      prompt:
        "Evaluate the overlap integral I = (2 / sqrt(7)) * integral_0^1 sin(11*pi*x) * sin((77*pi*x)/7) dx both analytically using SymPy and numerically using SciPy quadrature. Explain whether the two sine functions are orthogonal or identical, verify the exact value I = 1/sqrt(7) and I^2 = 1/7, and report actual execution stdout and discrepancy.",
      verify: (t) => {
        const verified = t.includes("VERIFIED_EXECUTION_COMPLETE");
        const physPass = /NOCTIS-PHYS-INVARIANT-001[^|\n]*\|\s*\*?\*?`?PASS`?\*?\*?/i.test(t);
        const hasI = /0\.377964|3\.77964\d*e-0?1|sqrt\(7\)\/7|1\/sqrt\(7\)/i.test(t);
        const hasI2 = /0\.142857|1\.42857\d*e-0?1|\b1\/7\b/i.test(t);
        const hasVal = hasI && hasI2;
        return {
          ok: verified && physPass && hasVal,
          detail: `verified=${verified}, physPass=${physPass}, hasI=${hasI}, hasI2=${hasI2}`,
        };
      },
    },
    {
      id: "GATE-LIVE-05-FIFTH-EIGENSTATE-EXPANSION",
      prompt:
        "A particle of mass M is prepared in the fifth eigenstate (k=5) of a 1D infinite square well on [0, L]. At t=0, the right wall is suddenly expanded from L to 3L. Using SymPy and SciPy, derive the analytical transition amplitude c_m and probability P_m for all m >= 1 including the resonance m=15, compute and cross-check the first 25 transition probabilities against independent quadrature, prove Parseval completeness (distinguishing finite 25-term truncation from floating-point error), compute expected energy <E> vs adiabatic energy, and prove whether Var(E) is finite or infinite with a spectral convergence table at N=100, 1000, 10000, 100000.",
      verify: (t) => verifyFifthEigenstateExpansion(t),
    },
  ];

  console.log(`\n[PREDEPLOY-GATE] Running ${cases.length} live smoke checks against ${url}...`);
  let allPassed = true;
  const summaryRows: string[] = [];

  async function runOne(c: (typeof cases)[number]) {
    let lastDetail = "";
    let lastMs = 0;
    for (let attempt = 1; attempt <= 2; attempt++) {
      const t0 = Date.now();
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
          body: JSON.stringify({ turns: [{ role: "user", content: c.prompt }], stream: true }),
          signal: AbortSignal.timeout(180_000),
        });
        let txt = "";
        let curEvent = "message";
        let buf = "";
        let done = false;
        const reader = res.body?.getReader();
        const decoder = new TextDecoder();
        if (reader) {
          while (!done) {
            const { value, done: streamDone } = await reader.read();
            if (streamDone) break;
            buf += decoder.decode(value, { stream: true });
            const lines = buf.split(/\r?\n/);
            buf = lines.pop() ?? "";
            for (const line of lines) {
              if (line.startsWith("event:")) {
                curEvent = line.slice(6).trim();
                if (curEvent === "done") {
                  done = true;
                  break;
                }
              } else if (line.startsWith("data:")) {
                const p = line.slice(5).trim();
                if (!p) continue;
                if (p === "[DONE]") {
                  done = true;
                  break;
                }
                try {
                  const j = JSON.parse(p);
                  if (curEvent === "delta" && typeof j.text === "string") txt += j.text;
                  else if (typeof j.answer === "string" && !txt) txt = j.answer;
                } catch {}
              }
            }
          }
          await reader.cancel().catch(() => {});
        } else {
          const raw = await res.text();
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
        }
        lastMs = Date.now() - t0;
        const v = c.verify(txt);
        const auditId = (txt.match(/Audit ID:\*\* `(EXEC-CTR-[^`]+)`/) || [])[1] || "n/a";
        lastDetail = `${v.detail} (auditId=${auditId}, attempt=${attempt})`;
        if (v.ok) {
          console.log(`  [PASS] ${c.id} (${lastMs} ms) — ${lastDetail}`);
          summaryRows.push(`| \`${c.id}\` | **PASS** | ${lastMs} ms | ${lastDetail} |`);
          return true;
        }
        if (attempt < 2) {
          console.log(`  [RETRY] ${c.id} attempt ${attempt} (${lastMs} ms) — ${lastDetail}`);
        }
      } catch (err) {
        lastMs = Date.now() - t0;
        lastDetail = `fetch error: ${err instanceof Error ? err.message : String(err)} (attempt=${attempt})`;
      }
    }
    console.log(`  [FAIL] ${c.id} (${lastMs} ms) — ${lastDetail}`);
    summaryRows.push(`| \`${c.id}\` | **FAIL** | ${lastMs} ms | ${lastDetail} |`);
    return false;
  }

  // Run with concurrency=2 to avoid cold-start Firecracker & LLM rate contention
  const outcomes: boolean[] = [];
  for (let i = 0; i < cases.length; i += 2) {
    const batch = cases.slice(i, i + 2);
    const batchRes = await Promise.all(batch.map(runOne));
    outcomes.push(...batchRes);
  }
  if (outcomes.some((ok) => !ok)) allPassed = false;

  const summaryFile = process.env.GITHUB_STEP_SUMMARY;
  if (summaryFile) {
    const md = [
      `## Noctis Live Production Verification (\`${url}\`)`,
      "",
      `| Probe | Status | Latency | Verification Details |`,
      `| :--- | :--- | :--- | :--- |`,
      ...summaryRows,
      "",
    ].join("\n");
    fs.appendFileSync(summaryFile, `${md}\n`, "utf8");
  }
  return allPassed;
}

async function main() {
  const liveOnlyIdx = process.argv.indexOf("--live-only");
  const liveIdx = process.argv.indexOf("--live");
  const liveTarget =
    liveOnlyIdx >= 0 && process.argv[liveOnlyIdx + 1]
      ? process.argv[liveOnlyIdx + 1]!
      : liveIdx >= 0 && process.argv[liveIdx + 1]
        ? process.argv[liveIdx + 1]!
        : null;

  if (liveOnlyIdx < 0) {
    console.log(`[PREDEPLOY-GATE] Running ${UNIT_SUITES.length} unit & negative-verification suites...`);
    const unitRes = spawnSync(
      process.execPath,
      ["--experimental-strip-types", "--test", "--test-force-exit", ...UNIT_SUITES],
      { stdio: "inherit" },
    );
    if (unitRes.status !== 0) {
      console.error(`[PREDEPLOY-GATE] BLOCKED: Unit test suite failed with exit code ${unitRes.status}`);
      process.exit(1);
    }
    console.log(`[PREDEPLOY-GATE] PASS: All ${UNIT_SUITES.length} unit suites green.`);
  }

  if (liveTarget) {
    const ok = await runLiveSmoke(liveTarget);
    if (!ok) {
      console.error("[PREDEPLOY-GATE] BLOCKED: Live smoke gate failed.");
      process.exit(1);
    }
    console.log("[PREDEPLOY-GATE] PASS: All live smoke checks green.");
  }
}

const isMainEntry =
  process.argv[1] !== undefined &&
  path.resolve(fileURLToPath(import.meta.url)) === path.resolve(process.argv[1]);

if (isMainEntry) {
  main().catch((err) => {
    console.error("[PREDEPLOY-GATE] Error:", err);
    process.exit(1);
  });
}
