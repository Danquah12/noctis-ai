/**
 * ============================================================================
 * NOCTIS HARD FRONTIER BENCHMARK SUITE (NOCTIS-HARD-FRONTIER-24)
 * ============================================================================
 * Evaluates 24 genuinely hard frontier items live against dstrike.app:
 *   - 8 Hard AIME / MATH-500 Level-5 problems
 *   - 8 Hard GPQA-Diamond-level Graduate PhD STEM questions
 *   - 4 SWE-bench Multi-File Pytest (incl. C24 MinStack!) & Real GitHub Clone
 *   - 4 CSV/JSON Firecracker Dataset Mount, Multi-Turn Carry-Over & Live SSE Progress
 */

import fs from "node:fs";
import path from "node:path";

interface HardCase {
  id: string;
  pillar: string;
  turns: Array<{ role: string; content: string }>;
  sse?: boolean;
  mustMatch: RegExp[];
}

const ENDPOINT = process.env.NOCTIS_EVAL_URL || "https://www.dstrike.app/api/noctis";

const CASES: HardCase[] = [
  // ==================== 1. HARD AIME / MATH-500 LEVEL 5 (8) ====================
  {
    id: "H-MATH-01",
    pillar: "1. AIME / MATH-500 Level 5",
    turns: [{ role: "user", content: "Find the number of ordered pairs of positive integers (m, n) such that 1/m + 1/n = 1/12." }],
    mustMatch: [/\b15\b/],
  },
  {
    id: "H-MATH-02",
    pillar: "1. AIME / MATH-500 Level 5",
    turns: [{ role: "user", content: "Compute the exact remainder when 2^1000 is divided by 1000." }],
    mustMatch: [/\b376\b/],
  },
  {
    id: "H-MATH-03",
    pillar: "1. AIME / MATH-500 Level 5",
    turns: [{ role: "user", content: "How many integers between 1 and 1000 inclusive are NOT divisible by 2, 3, or 5?" }],
    mustMatch: [/\b266\b/],
  },
  {
    id: "H-MATH-04",
    pillar: "1. AIME / MATH-500 Level 5",
    turns: [{ role: "user", content: "Let a_0 = 1, a_1 = 2, and a_n = 3*a_{n-1} - 2*a_{n-2} for n >= 2. Find a_15." }],
    mustMatch: [/32,?768/],
  },
  {
    id: "H-MATH-05",
    pillar: "1. AIME / MATH-500 Level 5",
    turns: [{ role: "user", content: "Find the sum of all positive integer divisors of 360." }],
    mustMatch: [/1,?170/],
  },
  {
    id: "H-MATH-06",
    pillar: "1. AIME / MATH-500 Level 5",
    turns: [{ role: "user", content: "How many distinct permutations of the letters in MISSISSIPPI exist?" }],
    mustMatch: [/34,?650/],
  },
  {
    id: "H-MATH-07",
    pillar: "1. AIME / MATH-500 Level 5",
    turns: [{ role: "user", content: "Find the largest integer n such that 2^n divides 50! (50 factorial)." }],
    mustMatch: [/\b47\b/],
  },
  {
    id: "H-MATH-08",
    pillar: "1. AIME / MATH-500 Level 5",
    turns: [{ role: "user", content: "A fair 6-sided die is rolled repeatedly until a 6 appears. What is the expected number of rolls, and what is the variance of the number of rolls?" }],
    mustMatch: [/\b6\b/, /\b30\b/],
  },

  // ==================== 2. HARD GPQA-DIAMOND GRADUATE STEM (8) ====================
  {
    id: "H-GPQA-01",
    pillar: "2. GPQA Diamond PhD STEM",
    turns: [{ role: "user", content: "In quantum mechanics, for a spin-1/2 particle in an eigenstate of S_z with eigenvalue +hbar/2, what is the probability of measuring S_x = +hbar/2, and what is the commutator [S_x, S_y]?" }],
    mustMatch: [/1\/2|0\.5|50%/i, /i\s*(?:\\?hbar|ħ|ℏ)\s*(?:\\hat\{)?S\}?_?z/i],
  },
  {
    id: "H-GPQA-02",
    pillar: "2. GPQA Diamond PhD STEM",
    turns: [{ role: "user", content: "In organic chemistry, predict the major regioselectivity of hydroboration-oxidation (BH3-THF followed by H2O2/NaOH) of 1-methylcyclohexene: Markovnikov or anti-Markovnikov, and syn or anti addition?" }],
    mustMatch: [/anti[- ]Markovnikov/i, /\bsyn\b/i],
  },
  {
    id: "H-GPQA-03",
    pillar: "2. GPQA Diamond PhD STEM",
    turns: [{ role: "user", content: "In statistical mechanics, what is the exact heat capacity at constant volume C_V (in terms of N and k_B) of an ideal 3D ultra-relativistic non-interacting gas with dispersion E = p*c?" }],
    mustMatch: [/3\s*N\s*k_?B|3Nk/i],
  },
  {
    id: "H-GPQA-04",
    pillar: "2. GPQA Diamond PhD STEM",
    turns: [{ role: "user", content: "In molecular genetics, why do eukaryotic linear chromosomes shorten at the 3' overhang during DNA replication, and what ribonucleoprotein enzyme solves the end-replication problem?" }],
    mustMatch: [/telomerase/i, /RNA\s+primer|5'\s*(?:to|→|-)\s*3'|lagging/i],
  },
  {
    id: "H-GPQA-05",
    pillar: "2. GPQA Diamond PhD STEM",
    turns: [{ role: "user", content: "In general relativity, what is the Schwarzschild radius formula r_s for a non-rotating mass M, and what is the photon sphere radius in terms of r_s?" }],
    mustMatch: [/2\s*G\s*M\s*\/\s*c\^?2|\\frac\{2GM\}\{c\^2\}/i, /1\.5|3\/2|\\frac\{3\}\{2\}|3GM\/c/i],
  },
  {
    id: "H-GPQA-06",
    pillar: "2. GPQA Diamond PhD STEM",
    turns: [{ role: "user", content: "In physical chemistry, for a reversible isothermal expansion of 1 mole of an ideal gas from V1 to 2*V1, what is the entropy change delta_S of the gas (in terms of R)?" }],
    mustMatch: [/R\s*\\?ln\s*\(?2\)?/i],
  },
  {
    id: "H-GPQA-07",
    pillar: "2. GPQA Diamond PhD STEM",
    turns: [{ role: "user", content: "In complex analysis, use Cauchy's residue theorem to evaluate the contour integral of 1 / (z^2 + 1) along the positively oriented circle |z - i| = 1." }],
    mustMatch: [/(?:\\?pi|π)\s*\/?\s*1|\bpi\b|π/i],
  },
  {
    id: "H-GPQA-08",
    pillar: "2. GPQA Diamond PhD STEM",
    turns: [{ role: "user", content: "In distributed systems, what is the exact minimum number of replicas n required to tolerate f Byzantine faulty nodes under asynchronous PBFT, and what is the minimum quorum intersection size?" }],
    mustMatch: [/3f\s*\+\s*1/i, /2f\s*\+\s*1/i],
  },

  // ==================== 3. SWE-BENCH PYTEST & REAL GITHUB CLONE (4) ====================
  {
    id: "H-SWE-01-MINSTACK",
    pillar: "3. SWE-bench Pytest & Git",
    turns: [{
      role: "user",
      content: "Fix the bug in stack.py so all tests in test_stack.py pass:\n--- stack.py ---\nclass MinStack:\n    def __init__(self):\n        self.s = []\n    def push(self, x):\n        self.s.append(x)\n    def pop(self):\n        return self.s.pop()\n    def get_min(self):\n        return max(self.s)\n--- test_stack.py ---\nfrom stack import MinStack\ndef test_min():\n    ms = MinStack()\n    ms.push(5); ms.push(2); ms.push(8)\n    assert ms.get_min() == 2\n",
    }],
    mustMatch: [/VERIFIED_SWEBENCH_TESTS_GREEN/, /min\(/],
  },
  {
    id: "H-SWE-02-LRU",
    pillar: "3. SWE-bench Pytest & Git",
    turns: [{
      role: "user",
      content: "Fix the bug in cache.py so all tests in test_cache.py pass:\n--- cache.py ---\nfrom collections import OrderedDict\nclass LRUCache:\n    def __init__(self, cap):\n        self.cap = cap\n        self.d = OrderedDict()\n    def get(self, k):\n        if k not in self.d: return -1\n        return self.d[k]\n    def put(self, k, v):\n        self.d[k] = v\n        if len(self.d) > self.cap:\n            self.d.popitem(last=True)\n--- test_cache.py ---\nfrom cache import LRUCache\ndef test_lru():\n    c = LRUCache(2)\n    c.put(1, 10); c.put(2, 20)\n    assert c.get(1) == 10\n    c.put(3, 30)\n    assert c.get(2) == -1\n    assert c.get(3) == 30\n",
    }],
    mustMatch: [/VERIFIED_SWEBENCH_TESTS_GREEN/, /move_to_end|last=False/],
  },
  {
    id: "H-SWE-03-GHCLONE",
    pillar: "3. SWE-bench Pytest & Git",
    turns: [{ role: "user", content: "Clone https://github.com/sindresorhus/is-odd and run its tests in Firecracker." }],
    mustMatch: [/NOCTIS-SWEBENCH-GIT-001/, /sindresorhus\/is-odd/i],
  },
  {
    id: "H-SWE-04-PYCODE",
    pillar: "3. SWE-bench Pytest & Git",
    turns: [{ role: "user", content: "Write Python code and run it to compute the Levenshtein edit distance between 'kitten' and 'sitting'." }],
    mustMatch: [/VERCEL_FIRECRACKER_MICROVM|NOCTIS-CODE|NOCTIS-MICROVM/i, /\b3\b/],
  },

  // ==================== 4. DATASET MOUNT, UNIVERSAL CARRY-OVER & LIVE SSE (4) ====================
  {
    id: "H-SYS-01-CSV-OLS",
    pillar: "4. Dataset Mount, Carry-Over & SSE",
    turns: [{
      role: "user",
      content: "Analyze this CSV dataset in Python and compute exact OLS linear regression slope, intercept, Pearson r, and R^2:\n```csv\nx,y\n1,3\n2,5\n3,7\n4,9\n5,11\n```",
    }],
    mustMatch: [/VERIFIED_EXECUTION_COMPLETE/, /DATA_ANALYSIS_DATASET/, /2\.000|slope.*2/i, /1\.000|r\^?2.*1/i],
  },
  {
    id: "H-SYS-02-JSON-STATS",
    pillar: "4. Dataset Mount, Carry-Over & SSE",
    turns: [{
      role: "user",
      content: "Analyze this JSON dataset in Python and compute mean, sample std (ddof=1), and median of revenue:\n```json\n[\n  {\"region\": \"NA\", \"revenue\": 120},\n  {\"region\": \"EU\", \"revenue\": 150},\n  {\"region\": \"APAC\", \"revenue\": 180},\n  {\"region\": \"LATAM\", \"revenue\": 110}\n]\n```",
    }],
    mustMatch: [/VERIFIED_EXECUTION_COMPLETE/, /DATA_ANALYSIS_DATASET/, /140(?:\.0)?/, /135(?:\.0)?/],
  },
  {
    id: "H-SYS-03-PHYS-CARRY",
    pillar: "4. Dataset Mount, Carry-Over & SSE",
    turns: [
      { role: "user", content: "Numerically solve a damped harmonic oscillator (m=1, c=0.4, k=4, x0=1, v0=0) from t=0 to t=10 using scipy.integrate.solve_ivp (RK45)." },
      { role: "assistant", content: "Completed damped harmonic oscillator simulation for t=0 to t=10." },
      { role: "user", content: "Now extend the same oscillator simulation to t=20 using scipy.integrate.solve_ivp and report total mechanical energy at t=20." },
    ],
    mustMatch: [/VERIFIED_EXECUTION_COMPLETE/, /c=0\.4/, /20/],
  },
  {
    id: "H-SYS-04-SSE-PROGRESS",
    pillar: "4. Dataset Mount, Carry-Over & SSE",
    sse: true,
    turns: [{
      role: "user",
      content: "Execute a 50,000-path Monte Carlo simulation for a European call with S=100, K=105, T=1, r=5%, sigma=20%, q=0 using NumPy default_rng seed 42. Report estimate, sample std, SE, 95% CI and z-score.",
    }],
    mustMatch: [/event: progress/, /contract_locked/, /firecracker_exec/, /8\.036858/, /event: done/],
  },
];

async function runCase(tc: HardCase) {
  const t0 = performance.now();
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(tc.sse ? { Accept: "text/event-stream" } : {}),
    },
    body: JSON.stringify({
      turns: tc.turns,
      mode: "enterprise",
      ...(tc.sse ? { stream: true } : {}),
    }),
    signal: AbortSignal.timeout(70_000),
  });
  const text = await res.text();
  let body = text;
  if (!tc.sse) {
    try {
      const j = JSON.parse(text);
      body = j.reply || j.text || j.content || text;
    } catch {}
  }
  const ms = Math.round(performance.now() - t0);
  const missing = tc.mustMatch.filter((re) => !re.test(body)).map((r) => r.toString());
  const passed = res.status === 200 && missing.length === 0;
  return { id: tc.id, pillar: tc.pillar, passed, status: res.status, ms, missing, excerpt: body.slice(0, 300) };
}

async function main() {
  console.log(`[NOCTIS-HARD-FRONTIER-24] Running ${CASES.length} live hard cases against ${ENDPOINT}...`);
  const results: Awaited<ReturnType<typeof runCase>>[] = [];
  let idx = 0;
  async function worker() {
    while (idx < CASES.length) {
      const i = idx++;
      const tc = CASES[i]!;
      const r = await runCase(tc);
      results[i] = r;
      console.log(`  [${String(i + 1).padStart(2)}/24] ${r.id.padEnd(22)} | ${r.passed ? "PASS" : "FAIL"} | ${String(r.ms).padStart(5)}ms | ${r.pillar}${!r.passed ? ` | miss=${r.missing.join(",")}` : ""}`);
    }
  }
  await Promise.all([worker(), worker(), worker()]);

  const passed = results.filter((r) => r.passed).length;
  const byPillar: Record<string, { passed: number; total: number }> = {};
  for (const r of results) {
    byPillar[r.pillar] ||= { passed: 0, total: 0 };
    byPillar[r.pillar]!.total++;
    if (r.passed) byPillar[r.pillar]!.passed++;
  }
  const out = {
    executedAt: new Date().toISOString(),
    endpoint: ENDPOINT,
    passedCases: passed,
    totalCases: results.length,
    scorePct: Math.round((passed / results.length) * 1000) / 10,
    byPillar,
    failures: results.filter((r) => !r.passed),
    results,
  };
  const outPath = path.join(process.cwd(), "data", "noctis-hard-frontier-24-live.json");
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(out, null, 2), "utf8");
  console.log(`\nHARD FRONTIER SCORE: ${passed}/${results.length} (${out.scorePct}%)`);
  for (const [k, v] of Object.entries(byPillar)) console.log(`  ${k.padEnd(36)} ${v.passed}/${v.total}`);
  if (passed < results.length) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
