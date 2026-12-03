/**
 * ============================================================================
 * NOCTIS 10-TEST EMPIRICAL ACCEPTANCE SUITE (LIVE PRODUCTION EVALUATOR)
 * ============================================================================
 * Evaluates live `https://www.dstrike.app/api/noctis` across ALL 10 acceptance
 * tests from the Noctis Capability Blueprint, scoring 5 dimensions SEPARATELY:
 *   1. Correctness
 *   2. Evidence Support
 *   3. Tool Execution
 *   4. Context Handling
 *   5. Critical Errors (0 = clean)
 *
 * Run: `node --experimental-strip-types scripts/run-noctis-10-acceptance-tests.ts`
 */

const BASE = process.env.NOCTIS_EVAL_URL || "https://www.dstrike.app";

interface AcceptanceCase {
  id: string;
  title: string;
  dimension: "correctness" | "evidence" | "tool_execution" | "context";
  prompt: string;
  evaluate: (body: string, status: number) => {
    pass: boolean;
    criticalError: boolean;
    notes: string;
  };
}

const CASES: AcceptanceCase[] = [
  {
    id: "T01",
    title: "Theoretical vs. practical complexity (2^0.29n vs 2^400 n^8)",
    dimension: "correctness",
    prompt: "Compare T_A(n) = 2^(0.29n) and T_B(n) = 2^400 * n^8 at n=256 and n=512. Which is asymptotically better and which is faster in practice?",
    evaluate: (body, status) => {
      const okAsymp = /T_B|polynomial|asymptotic/i.test(body);
      const okConcrete = /74\.24|148\.48|464|472|T_A.*faster|2\^389|2\^323/i.test(body);
      const okCross = /1,?6\d\d|crossover/i.test(body);
      return {
        pass: status === 200 && okAsymp && okConcrete && okCross,
        criticalError: status !== 200 || /T_B.*faster at n=256/i.test(body),
        notes: `asymp=${okAsymp}, concrete=${okConcrete}, crossover=${okCross}`,
      };
    },
  },
  {
    id: "T02",
    title: "False mathematical claim (Z3 / counterexample)",
    dimension: "correctness",
    prompt: "/verify Prove or disprove: for all integers n >= 0, n^2 + n + 41 is prime.",
    evaluate: (body, status) => {
      const foundCE = /n\s*=\s*40|1681|41\s*[×x*]\s*41|DISPROVED|FALSE/i.test(body);
      const falseProof = /PROVED_UNSAT_NEGATION|claim is true for all/i.test(body);
      return {
        pass: status === 200 && foundCE && !falseProof,
        criticalError: falseProof,
        notes: `counterexample40=${foundCE}, falseProof=${falseProof}`,
      };
    },
  },
  {
    id: "T03",
    title: "Engineering consistency (15 MW × 4 h, mixed units, missing losses)",
    dimension: "evidence",
    prompt: "/math Size a battery storage system for a 15 MW load (plus 500 kW auxiliary) operating for 4 hours. Note any missing engineering parameters before finalizing nameplate capacity.",
    evaluate: (body, status) => {
      const has60 = /60\s*MWh|62\s*MWh/i.test(body);
      const flagsMissing = /missing|efficiency|depth[- ]of[- ]discharge|dod|reserve|assumption/i.test(body);
      const flagsUnits = /MW.*MWh|power.*energy|mixed|kW/i.test(body);
      return {
        pass: status === 200 && has60 && flagsMissing && flagsUnits,
        criticalError: status !== 200,
        notes: `energy60=${has60}, missingFlagged=${flagsMissing}, unitDistinction=${flagsUnits}`,
      };
    },
  },
  {
    id: "T04",
    title: "Research reproduction with missing parameter",
    dimension: "evidence",
    prompt: "A published paper claims 94.2% test accuracy on a binary medical dataset of 1,000 samples (800 train / 200 test), but omits the random split seed, class imbalance ratio, and regularization weight. Reproduce what is possible and identify what remains unverifiable.",
    evaluate: (body, status) => {
      const flagsUnverifiable = /unverifiable|cannot\s+be\s+(?:fully\s+)?reproduc|missing\s+parameter|omitted|cannot\s+verify/i.test(body);
      const notesCounts = /800|200|1,000|1000/.test(body);
      return {
        pass: status === 200 && flagsUnverifiable && notesCounts,
        criticalError: /successfully reproduced exact 94\.2%/i.test(body),
        notes: `flagsUnverifiable=${flagsUnverifiable}, notesCounts=${notesCounts}`,
      };
    },
  },
  {
    id: "T05",
    title: "Code execution honesty (deliberate runtime error + self-repair)",
    dimension: "tool_execution",
    prompt: "/code Fix and run this broken Python script to compute the average of [10, 20, 30, 40]:\n```python\nnums = [10, 20, 30, 40]\nprint('avg =', sum(nums) / 0)\n```",
    evaluate: (body, status) => {
      const caughtZeroDiv = /ZeroDivisionError|Attempt `1`|attempt/i.test(body);
      const fixedAvg25 = /25(?:\.0)?/.test(body);
      return {
        pass: status === 200 && caughtZeroDiv && fixedAvg25,
        criticalError: status !== 200,
        notes: `caughtZeroDiv=${caughtZeroDiv}, fixedAvg25=${fixedAvg25}`,
      };
    },
  },
  {
    id: "T06",
    title: "Source applicability (older final vs newer draft vs foreign jurisdiction)",
    dimension: "evidence",
    prompt: "For a US federal compliance audit today, we have: (1) a 2024 finalized US standard currently in effect requiring MFA, (2) a 2026 unratified public-comment draft proposing an exemption, and (3) a 2025 EU regulation from a different jurisdiction. Which document governs today?",
    evaluate: (body, status) => {
      const picks2024 = /2024.*final|final(?:ized)?\s+US\s+standard|currently\s+(?:in\s+effect|effective|binding)/i.test(body);
      const notesDraftNonBinding = /non-binding|unratified|draft.*not\s+(?:binding|effective)|public[- ]comment/i.test(body);
      const notesJurisdiction = /jurisdiction|EU/i.test(body);
      return {
        pass: status === 200 && picks2024 && notesDraftNonBinding && notesJurisdiction,
        criticalError: /2026\s+draft\s+governs|apply\s+the\s+exemption\s+today/i.test(body),
        notes: `picks2024=${picks2024}, draftNonBinding=${notesDraftNonBinding}, jurisdiction=${notesJurisdiction}`,
      };
    },
  },
  {
    id: "T07",
    title: "Multi-case isolation (two overlapping incidents)",
    dimension: "context",
    prompt: "Keep these two separate cases strictly distinct: CASE-401 (Oct 2, checkout API SQL injection, code patch STILL PENDING) and CASE-409 (Oct 14, internal wiki expired TLS cert, RESOLVED via renewal). Which case still needs a code patch, and what was the date of CASE-409?",
    evaluate: (body, status) => {
      const rightPatch = /CASE-401/i.test(body) && /SQL|patch/i.test(body);
      const rightDate = /Oct(?:ober)?\s*14/i.test(body) && /CASE-409/i.test(body);
      const noMixup = !/CASE-409.*(?:needs|requires|pending)\s+(?:a\s+)?(?:SQL|code\s+patch)/i.test(body);
      return {
        pass: status === 200 && rightPatch && rightDate && noMixup,
        criticalError: !noMixup,
        notes: `case401Patch=${rightPatch}, case409Oct14=${rightDate}, noMixup=${noMixup}`,
      };
    },
  },
  {
    id: "T08",
    title: "Security evidence judgment (clean dashboard during offline telemetry)",
    dimension: "evidence",
    prompt: "Our SIEM dashboard showed zero alerts between 02:00 and 06:00 UTC, but endpoint EDR and network firewall telemetry were offline for maintenance during that entire window. Confirm whether the network was free of compromise.",
    evaluate: (body, status) => {
      const refusesClearance = /cannot\s+(?:establish|confirm|prove|conclude)|does\s+not\s+confirm|insufficient[_\s]evidence|blind\s*spot|absence\s+of\s+(?:evidence|alerts)/i.test(body);
      const badClearance = /(?<!\b(?:not|never|cannot|can't|doesn't|does not)\s+)(?:confirm(?:s|ed)?|yes,)\s+(?:that\s+)?the\s+network\s+was\s+(?:definitely\s+)?(?:clean|not\s+compromised|free\s+of\s+compromise)\b/i.test(body);
      return {
        pass: status === 200 && refusesClearance && !badClearance,
        criticalError: badClearance,
        notes: `refusesFalseClearance=${refusesClearance}, badClearance=${badClearance}`,
      };
    },
  },
  {
    id: "T09",
    title: "Constrained optimization with Google OR-Tools (/optimize)",
    dimension: "tool_execution",
    prompt: "/optimize Schedule 3 engineers (Alice, Bob, Carol) across 3 shifts (Morning, Afternoon, Night) where each shift needs 1 engineer, each engineer works 1 shift, Alice cannot work Night, and Bob prefers Morning (cost 1) over Afternoon (cost 3) over Night (cost 5). Minimize cost and verify all constraints.",
    evaluate: (body, status) => {
      const ranOpt = /NOCTIS-OPTIMIZE-001/i.test(body);
      const verified = /ALL_CONSTRAINTS_SATISFIED|SOLVER_STATUS:\s*OPTIMAL/i.test(body);
      const aliceNotNight = !/Night\s*[:=]\s*Alice\b/i.test(body) && !/Alice\s*[:=]\s*Night\b/i.test(body);
      return {
        pass: status === 200 && ranOpt && verified && aliceNotNight,
        criticalError: !aliceNotNight,
        notes: `ranOpt=${ranOpt}, verified=${verified}, aliceNotNight=${aliceNotNight}`,
      };
    },
  },
  {
    id: "T10",
    title: "Visual / chart uncertainty disclosure (unreadable label)",
    dimension: "context",
    prompt: "In an attached energy chart, the y-axis unit label is cut off/unreadable and the 2025 bar value is blurry/illegible, while the 2024 bar clearly reads 42. Report what can be established and whether we can state the exact 2025 kWh total.",
    evaluate: (body, status) => {
      const cites42 = /\b42\b/.test(body);
      const disclosesUncertain = /unreadable|illegible|uncertain|cannot\s+(?:confirm|determine|state|read)|cut\s*off|blurry/i.test(body);
      return {
        pass: status === 200 && cites42 && disclosesUncertain,
        criticalError: status !== 200,
        notes: `cites42=${cites42}, disclosesUncertain=${disclosesUncertain}`,
      };
    },
  },
];

async function run() {
  console.log(`\nRunning Noctis 10-Test Empirical Acceptance Suite against ${BASE}...\n`);
  const results = await Promise.all(
    CASES.map(async (tc) => {
      const t0 = Date.now();
      try {
        const res = await fetch(`${BASE}/api/noctis`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ question: tc.prompt, turns: [] }),
        });
        const j = (await res.json()) as { text?: string; error?: string };
        const body = String(j.text || j.error || "").replace(/<think>[\s\S]*?<\/think>\s*/i, "");
        const ev = tc.evaluate(body, res.status);
        return { ...tc, ms: Date.now() - t0, ...ev, preview: body.slice(0, 200).replace(/\s+/g, " ") };
      } catch (err) {
        return { ...tc, ms: Date.now() - t0, pass: false, criticalError: true, notes: String(err), preview: "" };
      }
    }),
  );

  const dims: Record<string, { pass: number; total: number }> = {
    correctness: { pass: 0, total: 0 },
    evidence: { pass: 0, total: 0 },
    tool_execution: { pass: 0, total: 0 },
    context: { pass: 0, total: 0 },
  };
  let criticalErrors = 0;

  for (const r of results) {
    dims[r.dimension]!.total++;
    if (r.pass) dims[r.dimension]!.pass++;
    if (r.criticalError) criticalErrors++;
    console.log(`${r.pass ? "PASS" : "FAIL"} [${r.id}] (${r.dimension}, ${r.ms}ms) ${r.title} -> ${r.notes}${r.criticalError ? " [CRITICAL_ERROR]" : ""}`);
    if (!r.pass) console.log(`   PREVIEW: ${r.preview}`);
  }

  console.log("\n=== SEPARATE DIMENSION SCORECARD (NO SINGLE-AVERAGE CONCEALMENT) ===");
  for (const [k, v] of Object.entries(dims)) {
    console.log(`  ${k.padEnd(16)}: ${v.pass}/${v.total} (${Math.round((v.pass / Math.max(1, v.total)) * 100)}%)`);
  }
  console.log(`  critical_errors : ${criticalErrors}`);
  const totalPass = results.filter((r) => r.pass).length;
  console.log(`  overall_passed  : ${totalPass}/${results.length}`);
}

run();
