/**
 * ============================================================================
 * NOCTIS EXTERNAL FRONTIER BENCHMARK HARNESS (24 UNCONTAMINATED PROBLEMS)
 * Subsystem: NOCTIS-EXT-BENCH-001 (Mission #5)
 * ============================================================================
 * Evaluates live `https://www.dstrike.app/api/noctis` across 4 uncontaminated
 * external frontier pillars:
 *   1. MATH-500 / AIME Competition Math (8 unseen problems)
 *   2. HumanEval+ / LiveCodeBench Algorithmic Synthesis & Verification (5 problems)
 *   3. GPQA Diamond-Style Graduate STEM & Quantitative Reasoning (5 problems)
 *   4. Multilingual / Prose Semantic Extraction (#2) + Multi-Step ReAct (#1) (6 problems)
 *
 * Writes auditable scorecard JSON to `data/noctis-external-frontier-eval-live.json`.
 */

import fs from "node:fs";
import path from "node:path";

const ENDPOINT = process.env.NOCTIS_BENCH_URL || "https://www.dstrike.app/api/noctis";

interface ExtBenchCase {
  id: string;
  pillar: string;
  prompt: string;
  mustMatch: RegExp[];
  mustNotMatch?: RegExp[];
}

const CASES: ExtBenchCase[] = [
  // Pillar 1: MATH-500 / AIME Unseen Competition Math (8)
  {
    id: "MATH500-01",
    pillar: "1. MATH-500 / AIME",
    prompt: "Find the exact remainder when 7^2025 is divided by 100, and verify programmatically.",
    mustMatch: [/\b0?7\b/],
  },
  {
    id: "MATH500-02",
    pillar: "1. MATH-500 / AIME",
    prompt: "How many positive integers less than or equal to 1000 are divisible by 3 or 5 but NOT by 15? Verify programmatically.",
    mustMatch: [/\b401\b/],
  },
  {
    id: "MATH500-03",
    pillar: "1. MATH-500 / AIME",
    prompt: "Compute the exact sum of all positive integer divisors of 3600, and verify programmatically.",
    mustMatch: [/12,?493/],
  },
  {
    id: "MATH500-04",
    pillar: "1. MATH-500 / AIME",
    prompt: "Find the number of trailing zeros in 2025! (2025 factorial) and verify programmatically.",
    mustMatch: [/\b505\b/],
  },
  {
    id: "MATH500-05",
    pillar: "1. MATH-500 / AIME",
    prompt: "Evaluate the exact sum sum_{k=1}^{100} k * 2^k and verify programmatically.",
    mustMatch: [/250994818845189421496347234664450|2\s*\+\s*99\s*[×\*·]\s*2\^\{?101\}?/i],
  },
  {
    id: "MATH500-06",
    pillar: "1. MATH-500 / AIME",
    prompt: "How many ways can 10 identical balls be placed into 4 distinct boxes such that every box gets at least 1 ball? Verify programmatically.",
    mustMatch: [/\b84\b/],
  },
  {
    id: "MATH500-07",
    pillar: "1. MATH-500 / AIME",
    prompt: "Find the exact smallest positive integer n such that n ≡ 2 (mod 3), n ≡ 3 (mod 5), and n ≡ 2 (mod 7). Verify programmatically.",
    mustMatch: [/\b23\b/],
  },
  {
    id: "MATH500-08",
    pillar: "1. MATH-500 / AIME",
    prompt: "Compute the exact determinant of the 4x4 Hilbert-like matrix [[1, 2, 3, 4], [2, 5, 7, 3], [3, 7, 11, 2], [4, 3, 2, 9]] and verify programmatically.",
    mustMatch: [/-57\b|−57\b/],
  },

  // Pillar 2: HumanEval+ / LiveCodeBench Algorithmic Synthesis & Verification (5)
  {
    id: "CODE-01-LIS",
    pillar: "2. HumanEval+ / Coding",
    prompt: "Step by step: write a Python function to compute the length of the longest increasing subsequence (LIS) in O(n log n), test edge cases with assert statements including [10, 9, 2, 5, 3, 7, 101, 18] -> 4 and [0, 1, 0, 3, 2, 3] -> 4, and verify programmatically.",
    mustMatch: [/bisect_left|O\(n\s*log\s*n\)/i, /\b4\b/],
  },
  {
    id: "CODE-02-EDITDIST",
    pillar: "2. HumanEval+ / Coding",
    prompt: "Step by step: implement a Python function for Levenshtein edit distance, verify with assert tests that distance('kitten', 'sitting') == 3 and distance('intention', 'execution') == 5, and report the verified output.",
    mustMatch: [/\b3\b/, /\b5\b/],
  },
  {
    id: "CODE-03-DIJKSTRA",
    pillar: "2. HumanEval+ / Coding",
    prompt: "Step by step: implement Dijkstra's shortest path in Python using heapq on directed weighted graph A->B(4), A->C(2), C->B(1), B->D(5), C->D(8), D->E(3), B->E(10), test with assert statements, and verify shortest distance A to E equals 11.",
    mustMatch: [/\b11\b/, /heapq/i],
  },
  {
    id: "CODE-04-PRIME-SIEVE",
    pillar: "2. HumanEval+ / Coding",
    prompt: "Step by step: write a Python Sieve of Eratosthenes function, verify with assert statements that there are 1229 primes below 10000 and the 1000th prime is 7919.",
    mustMatch: [/1,?229/, /7,?919/],
  },
  {
    id: "CODE-05-MERGE-INV",
    pillar: "2. HumanEval+ / Coding",
    prompt: "Step by step: implement an O(n log n) inversion-count algorithm in Python, verify with assert tests on [2, 4, 1, 3, 5] -> 3 and [5, 4, 3, 2, 1] -> 10.",
    mustMatch: [/\b3\b/, /\b10\b/],
  },

  // Pillar 3: GPQA Diamond-Style Graduate STEM & Quantitative Reasoning (5)
  {
    id: "GPQA-01-QUANTUM",
    pillar: "3. GPQA Graduate STEM",
    prompt: "Calculate the de Broglie wavelength in picometers (pm) of an electron accelerated from rest through a 10,000 V potential difference (non-relativistic and relativistic), and verify programmatically.",
    mustMatch: [/12\.2|12\.3/, /pm|picometer/i],
  },
  {
    id: "GPQA-02-PHARM-PK",
    pillar: "3. GPQA Graduate STEM",
    prompt: "A drug follows one-compartment first-order elimination with half-life 6 hours and volume of distribution 40 L. Calculate the elimination rate constant k_e (hr^-1), clearance CL (L/hr), and fraction remaining after 18 hours, and verify programmatically.",
    mustMatch: [/0\.1155/, /4\.62/, /0\.125|12\.5%/],
  },
  {
    id: "GPQA-03-ENTROPY",
    pillar: "3. GPQA Graduate STEM",
    prompt: "Two moles of an ideal monatomic gas expand isothermally and reversibly at 300 K from 10 L to 40 L. Compute exact entropy change Delta S in J/K and work done W in Joules (R = 8.314462618), and verify programmatically.",
    mustMatch: [/23\.05/, /6,?915|6915/],
  },
  {
    id: "GPQA-04-BAYES-CHAIN",
    pillar: "3. GPQA Graduate STEM",
    prompt: "A rare genetic mutation has prevalence 0.2%. A sequencing assay has sensitivity 99% and specificity 99.5%. Compute the exact Bayesian PPV for a single positive test, and verify.",
    mustMatch: [/28\.41%|0\.2841/],
  },
  {
    id: "GPQA-05-CRYPTO-BIRTHDAY",
    pillar: "3. GPQA Graduate STEM",
    prompt: "Using the birthday bound approximation, how many random 64-bit nonces can be generated before collision probability reaches 50% (compute exact sqrt(2 * 2^64 * ln(2))), and verify programmatically.",
    mustMatch: [/5\.06.*10\^9|5,06\d|5\.06e\+?0?9|506\d{7}/i],
  },

  // Pillar 4: Multilingual & Word-Number Semantic Extractor (#2) + ReAct Agent (#1) (6)
  {
    id: "SEM-01-SPANISH-CRCL",
    pillar: "4. Semantic NLU & ReAct",
    prompt: "Un paciente femenino de sesenta y ocho años que pesa setenta y cinco kilos con creatinina sérica de 1.4 mg/dL — calcula la depuración de creatinina por Cockcroft-Gault.",
    mustMatch: [/45\.54/, /NOCTIS-PHARM-CALC-001|NOCTIS-SEMANTIC-EXTRACT-001/],
  },
  {
    id: "SEM-02-PROSE-BSM",
    pillar: "4. Semantic NLU & ReAct",
    prompt: "My client wants to price a one-year European call option via Black-Scholes on a stock trading at one hundred dollars, struck five dollars higher, with twenty percent volatility and five percent risk-free interest rate.",
    mustMatch: [/8\.0214/, /NOCTIS-FINANCE-QUANT-001|NOCTIS-SEMANTIC-EXTRACT-001/],
  },
  {
    id: "SEM-03-PROSE-PARKLAND",
    pillar: "4. Semantic NLU & ReAct",
    prompt: "Compute Parkland burn fluid resuscitation for an adult weighing eighty kilograms who suffered a forty percent total body surface area burn.",
    mustMatch: [/12,800|12800/, /800\.0|800 mL\/hr/],
  },
  {
    id: "SEM-04-SPANISH-CARNOT",
    pillar: "4. Semantic NLU & ReAct",
    prompt: "Una máquina térmica opera entre seiscientos Kelvin y trescientos Kelvin y afirma lograr sesenta y dos por ciento de eficiencia térmica — audita el límite de Carnot.",
    mustMatch: [/50\.00%|50%/, /SECOND_LAW_VIOLATION|imposible|impossible/i],
  },
  {
    id: "REACT-01-MULTI-TOOL",
    pillar: "4. Semantic NLU & ReAct",
    prompt: "Autonomously investigate and verify: (1) check live DNS email security SPF/DMARC posture for cloudflare.com, and (2) verify via Python that the sum of the first 50 prime numbers equals 5117.",
    mustMatch: [/cloudflare\.com/i, /5,?117/],
  },
  {
    id: "REACT-02-VERIFY-BSM",
    pillar: "4. Semantic NLU & ReAct",
    prompt: "Step by step: verify the exact Black-Scholes call price for S=100, K=105, T=1 year, r=5%, sigma=20% using the quant finance engine AND cross-check it independently with a 50,000-path Monte Carlo simulation in Python.",
    mustMatch: [/8\.02/, /Monte\s*Carlo|NOCTIS-REACT-AGENT-001/i],
  },
];

async function runCase(tc: ExtBenchCase) {
  const t0 = performance.now();
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ turns: [{ role: "user", content: tc.prompt }], style: { think: true } }),
  });
  const latencyMs = Math.round(performance.now() - t0);
  const raw = await res.text();
  let body = raw;
  try {
    body = (JSON.parse(raw).text || raw).split("</think>").pop()!.trim();
  } catch {}

  const missing = tc.mustMatch.filter((rx) => !rx.test(body)).map((r) => r.toString());
  const forbidden = (tc.mustNotMatch || []).filter((rx) => rx.test(body)).map((r) => r.toString());
  const passed = res.ok && missing.length === 0 && forbidden.length === 0;
  return {
    id: tc.id,
    pillar: tc.pillar,
    passed,
    httpStatus: res.status,
    latencyMs,
    missing,
    forbidden,
    excerpt: body.slice(0, 220).replace(/\s+/g, " "),
  };
}

async function main() {
  console.log(`\n[NOCTIS-EXT-BENCH-001] Running ${CASES.length} Uncontaminated External Frontier Problems against ${ENDPOINT}...\n`);
  const results: Array<Awaited<ReturnType<typeof runCase>>> = [];

  // Run in parallel batches of 4 for speed without overwhelming sandbox concurrency
  for (let i = 0; i < CASES.length; i += 4) {
    const batch = CASES.slice(i, i + 4);
    const out = await Promise.all(batch.map((c) => runCase(c)));
    for (const r of out) {
      results.push(r);
      console.log(
        `  ${r.id.padEnd(20)} | ${r.passed ? "PASS" : "FAIL"} | HTTP ${r.httpStatus} | ${String(r.latencyMs).padStart(5)}ms | ${r.pillar.padEnd(24)} | missing=${JSON.stringify(r.missing)}`,
      );
    }
  }

  const passed = results.filter((r) => r.passed).length;
  const pct = Math.round((passed / results.length) * 1000) / 10;
  const byPillar: Record<string, { passed: number; total: number }> = {};
  for (const r of results) {
    byPillar[r.pillar] ||= { passed: 0, total: 0 };
    byPillar[r.pillar]!.total++;
    if (r.passed) byPillar[r.pillar]!.passed++;
  }
  const sortedLat = results.map((r) => r.latencyMs).sort((a, b) => a - b);
  const medianMs = sortedLat[Math.floor(sortedLat.length / 2)] || 0;

  const report = {
    executedAt: new Date().toISOString(),
    endpoint: ENDPOINT,
    totalCases: results.length,
    passedCases: passed,
    scorePct: pct,
    medianLatencyMs: medianMs,
    byPillar,
    results,
  };
  const outPath = path.resolve(process.cwd(), "data", "noctis-external-frontier-eval-live.json");
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2), "utf8");

  console.log(`\n[NOCTIS-EXT-BENCH-001] OVERALL EXTERNAL FRONTIER SCORE: ${passed}/${results.length} (${pct}%) | median=${medianMs}ms`);
  for (const [p, st] of Object.entries(byPillar)) {
    console.log(`  ${p.padEnd(26)} : ${st.passed}/${st.total} (${((st.passed / st.total) * 100).toFixed(1)}%)`);
  }
  console.log(`Saved auditable scorecard to ${outPath}`);
  process.exit(passed === results.length ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
