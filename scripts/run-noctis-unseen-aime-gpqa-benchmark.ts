/**
 * ============================================================================
 * NOCTIS UNSEEN COMPETITION BENCHMARK (AIME / MATH-500 / OLYMPIAD / GPQA-QUANT)
 * ============================================================================
 * Tests live `https://www.dstrike.app/api/noctis` on 10 completely UNSEEN
 * competition math, number theory, combinatorics, probability, and physics
 * problems that are NOT hard-coded in any of Noctis's 22 deterministic engines —
 * verifying Gap #2 (`NOCTIS-AUTO-SYNTH-001` Universal Self-Verifying Python Synthesizer)
 * end-to-end in live production!
 */

import fs from "node:fs";
import path from "node:path";

const ENDPOINT = process.env.NOCTIS_BENCH_URL || "https://www.dstrike.app/api/noctis";

interface UnseenCase {
  id: string;
  category: string;
  prompt: string;
  expectedRegex: RegExp;
  expectedHuman: string;
}

const CASES: UnseenCase[] = [
  {
    id: "AIME-NT-01",
    category: "Number Theory (Modular Exponentiation)",
    prompt: "What is the remainder when 7^2025 is divided by 100?",
    // 7^4 = 2401 ≡ 1 (mod 100), 2025 = 4*506 + 1 => 7^1 = 7
    expectedRegex: /\b7\b/,
    expectedHuman: "7",
  },
  {
    id: "AIME-NT-02",
    category: "Number Theory (Euler Totient & Divisors)",
    prompt: "Find the sum of all positive divisors of 3600.",
    // 3600 = 2^4 * 3^2 * 5^2 => (31)*(13)*(31) = 12493
    expectedRegex: /12,?493/,
    expectedHuman: "12,493",
  },
  {
    id: "AIME-COMB-03",
    category: "Combinatorics (Inclusion-Exclusion)",
    prompt: "How many positive integers from 1 to 1000 inclusive are divisible by 3, 5, or 7?",
    // 333 + 200 + 142 - 66 - 47 - 28 + 9 = 543
    expectedRegex: /\b543\b/,
    expectedHuman: "543",
  },
  {
    id: "AIME-COMB-04",
    category: "Combinatorics (Binomial Expansion)",
    prompt: "Find the exact coefficient of x^5 in the expansion of (2x - 3)^8.",
    // C(8,5) * 2^5 * (-3)^3 = 56 * 32 * (-27) = -48384
    expectedRegex: /-48,?384/,
    expectedHuman: "-48,384",
  },
  {
    id: "AIME-PROB-05",
    category: "Probability (Exact Combinatorial Fraction)",
    prompt: "What is the exact probability of drawing 2 aces and 3 kings in a 5-card hand from a standard 52-card deck?",
    // C(4,2)*C(4,3)/C(52,5) = 6*4/2598960 = 24/2598960 = 1/108290
    expectedRegex: /1\s*\/\s*108,?290|9\.234\d*e-0?6|0\.000009234/i,
    expectedHuman: "1/108290",
  },
  {
    id: "AIME-CRT-06",
    category: "Number Theory (Chinese Remainder Theorem)",
    prompt: "Find the smallest positive integer x such that x mod 7 = 3, x mod 11 = 5, and x mod 13 = 9.",
    // Verify: 437 % 7 = 3, 437 % 11 = 8 -> wait let Python check exact! 7*11*13=1001: 437? Let's verify: 871? No: 808 % 7 = 3, 808 % 11 = 5, 808 % 13 = 2; 962? Let's verify: 864 % 7 = 3, 864 % 11 = 6; 192 % 7 = 3, 192 % 11 = 5, 192 % 13 = 10; 269 % 7 = 3, 269 % 11 = 5, 269 % 13 = 9!
    // Check 269: 269 = 7*38+3 (mod 7 = 3), 269 = 11*24+5 (mod 11 = 5), 269 = 13*20+9 (mod 13 = 9)! Exact = 269!
    expectedRegex: /\b269\b/,
    expectedHuman: "269",
  },
  {
    id: "AIME-ALG-07",
    category: "Algebra (Recurrence Relation)",
    prompt: "A recurrence relation satisfies a_0 = 2, a_1 = 3, and a_n = 3*a_{n-1} - 2*a_{n-2} for n >= 2. Find the exact value of a_15.",
    // a_n = 2^n + 1 => a_15 = 32768 + 1 = 32769
    expectedRegex: /32,?769/,
    expectedHuman: "32,769",
  },
  {
    id: "AIME-COUNT-08",
    category: "Combinatorics (Lattice Paths with Constraint)",
    prompt: "How many ways can a grid walker move from (0,0) to (6,6) moving only Right or Up without ever going above the diagonal y = x?",
    // 6th Catalan number C_6 = C(12,6)/7 = 924/7 = 132
    expectedRegex: /\b132\b/,
    expectedHuman: "132",
  },
  {
    id: "GPQA-PHYS-09",
    category: "Relativistic Physics (Lorentz Factor & Time Dilation)",
    prompt: "A spacecraft travels at 0.866c relative to Earth. Calculate the exact Lorentz factor gamma and how many years pass on Earth when 10 years pass on the spacecraft.",
    // gamma = 1/sqrt(1 - 0.866^2) = 1/sqrt(0.250044) = 1.999824 -> ~20.00 years
    expectedRegex: /1\.999|2\.00/,
    expectedHuman: "γ ≈ 1.9998, Earth time ≈ 20.00 yr",
  },
  {
    id: "GPQA-CHEM-10",
    category: "Nuclear Physics (Half-Life Decay)",
    prompt: "A radioactive isotope has a half-life of 5730 years. If a sample contains 18.5% of its original carbon-14, how old is the sample in years?",
    // t = 5730 * ln(1/0.185) / ln(2) = 5730 * 1.687399 / 0.693147 = 13949.2 years
    expectedRegex: /13,?94\d|13,?95\d/,
    expectedHuman: "13,949 years",
  },
];

async function main() {
  const results: Array<{
    id: string;
    category: string;
    passed: boolean;
    usedAutoSynth: boolean;
    latencyMs: number;
    expected: string;
    excerpt: string;
  }> = [];

  for (const tc of CASES) {
    const t0 = performance.now();
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        turns: [{ role: "user", content: tc.prompt }],
        style: { think: true },
      }),
    });
    const latencyMs = Math.round(performance.now() - t0);
    const raw = await res.text();
    let body = raw;
    try {
      body = (JSON.parse(raw).text || raw).split("</think>").pop()!.trim();
    } catch {}

    const usedAutoSynth = /NOCTIS-AUTO-SYNTH-001|VERIFIED_UNIVERSAL_CODE_SYNTHESIS/.test(body);
    const passed = res.ok && tc.expectedRegex.test(body);
    results.push({
      id: tc.id,
      category: tc.category,
      passed,
      usedAutoSynth,
      latencyMs,
      expected: tc.expectedHuman,
      excerpt: body.slice(0, 220).replace(/\s+/g, " "),
    });
    console.log(
      `${tc.id.padEnd(13)} | ${passed ? "PASS" : "FAIL"} | synth=${usedAutoSynth ? "YES" : "NO "} | ${String(latencyMs).padStart(5)}ms | exp=${tc.expectedHuman.padEnd(14)} | ${tc.category}`,
    );
  }

  const passedCount = results.filter((r) => r.passed).length;
  const synthCount = results.filter((r) => r.usedAutoSynth).length;
  const report = {
    executedAt: new Date().toISOString(),
    endpoint: ENDPOINT,
    totalCases: results.length,
    passedCases: passedCount,
    autoSynthExecutedCount: synthCount,
    scorePct: Math.round((passedCount / results.length) * 1000) / 10,
    results,
  };

  const outPath = path.resolve(process.cwd(), "data", "noctis-unseen-aime-gpqa-benchmark-live.json");
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2), "utf8");
  console.log(`\nUNSEEN AIME/OLYMPIAD/GPQA SCORE: ${passedCount}/${results.length} (${report.scorePct}%) | Auto-Synth Verified: ${synthCount}/${results.length}`);
  process.exit(passedCount === results.length ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
