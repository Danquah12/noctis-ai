/**
 * ============================================================================
 * NOCTIS ZERO-COMMAND SMART AUTO-ROUTER (NOCTIS-SMART-ROUTER-001)
 * ============================================================================
 * Lets users speak in plain English without memorizing `/math`, `/verify`,
 * `/optimize`, `/code`, `/pqc`, or `/deepsearch`.
 *
 * Strict Safety & Non-Hijack Vetoes run FIRST so interactive HTML/SVG builds,
 * acute clinical encounters, Evidence Guardrails (telemetry blind spots,
 * multi-case isolation, source authority), and RMF/CVE queries are NEVER
 * misrouted.
 */

import { detectEvidenceGuardSignals } from "./noctis-evidence-guard.server.ts";
import { extractTargetHostname } from "./noctis-quantum-pqc.server.ts";
import { detectChainableEngines, type ChainableEngineId } from "./noctis-multi-engine-chain.server.ts";
import { isUnseenQuantitativeProblem } from "./noctis-universal-verifier.server.ts";
import { extractGitHubRepoRef } from "./noctis-github-pr-agent.server.ts";
import { hasMultiDocumentPayload } from "./noctis-long-rag.server.ts";
import { isPlainEnglishMultiStepAgentTask } from "./noctis-autonomous-react-agent.server.ts";
import { isPlainEnglishSweBenchTask } from "./noctis-swebench-agent.server.ts";
import { planOperationalIntent, type ExecutionContract } from "./noctis-intent-contract.server.ts";
import { classifyBiblicalIntent } from "./noctis-bible-intent.ts";

export type SmartAutoToolId =
  | "intent_contract"
  | "swebench"
  | "multichain"
  | "pqc"
  | "verify"
  | "optimize"
  | "math"
  | "stats"
  | "systems"
  | "finance"
  | "crypto"
  | "net"
  | "sbom"
  | "sql"
  | "physics"
  | "pharm"
  | "finops"
  | "quorum"
  | "regex"
  | "dns"
  | "github"
  | "longrag"
  | "code"
  | "react_agent"
  | "autoverify"
  | "deepsearch";

export interface SmartAutoRouteDecision {
  tool: SmartAutoToolId;
  label: string;
  reason: string;
  confidence: number;
  chainedEngines?: ChainableEngineId[];
  executionContract?: ExecutionContract;
}

const CLINICAL_VETO_RE =
  /\b(?:patient|years?-old|\byo\b|\by\/o\b|triage|resuscitation|chest\s+pain|bp\s+\d{2,3}\/\d{2,3}|hr\s+\d{2,3}|spo2|troponin|ecg|ekg|sepsis|stemi|myocardial|diaphoretic|hyperkalemia|hyponatremia|creatinine|egfr|tumor\s+lysis|rasburicase|norepinephrine)\b/i;

const INTERACTIVE_HTML_VETO_RE =
  /\b(?:build|create|make|design|generate|write)\b[\s\S]{0,60}\b(?:self-contained|interactive|responsive)?[\s\S]{0,40}\b(?:html|html5|svg|web\s*page|webpage|website|landing\s+page|dashboard|kanban|widget|workflow\s+editor|browser\s+application|functional\s+local\s+prototype|interactive\s+visualization|stability\s+lab|queue\s+simulator|amortization\s+calculator|retirement\s+planning\s+simulator|color\s+palette\s+generator|solar\s+system)\b/i;

const RMF_CVE_VETO_RE =
  /\b(?:nist\s+sp\s*800-53|800-53|poa&m|poam|fedramp|oscal|ac-2|cve-\d{4}-\d{4,7}|cisa\s+kev|epss|terminated\s+sysadmin|dodi\s*8510|icd\s*503)\b/i;

const AUTOMOTIVE_VETO_RE =
  /\b(?:cylinder\s+head\s+bolt\s+torque|firing\s+order|nhtsa\s+recalls?|obd-?ii|\b[pbu][0-3][0-9a-f]{3}\b|p0aa6|p0300|ltft|stft|ecoboost|tesla\s+model\s+[s3xy]|orange\s+(?:battery\s+)?cable)\b/i;

const PHYSICS_EXPLICIT_VETO_RE =
  /\b(?:butler-volmer|lithium\s+plating|dendrite|tokamak|kruskal-shafranov|troyon|fay-riddell|hypersonic|joukowsky|water\s+hammer|clohessy)\b/i;

export function classifySmartAutoTool(rawPrompt: string): SmartAutoRouteDecision | null {
  const q = String(rawPrompt || "").trim();
  if (!q || q.length < 8) return null;

  // Explicit slash commands are handled directly by their dedicated routers
  if (q.startsWith("/")) return null;

  // Biblical/Theological Intelligence Veto: NEVER let Math/SymPy/Stats/DeepSearch hijack
  // biblical investigations (e.g., Resurrection + Bayesian sensitivity, Revelation + 1,260 math, or adversarial Bible traps!)
  if (classifyBiblicalIntent(q).isBiblical) return null;

  // Strict non-hijack safety vetoes:
  // 1) Exempt pure Bayesian sensitivity/specificity/prevalence math problems from clinical triage veto
  const isPureBayesianProbability =
    /\b(?:sensitivity|true\s+positive\s+rate)\b/i.test(q) &&
    /\b(?:specificity|false\s+positive\s+rate)\b/i.test(q) &&
    /\b(?:prevalence|base\s+rate|prior)\b/i.test(q);
  // 2) Exempt pure deterministic pharmacology/dosing calculators ONLY when NOT an acute ER triage encounter
  const hasAcuteTriageRedFlag =
    /\b(?:triage|chest\s+pain|bp\s+\d{2,3}\/\d{2,3}|hr\s+\d{2,3}|spo2|troponin|ecg|ekg|sepsis|septic\s+shock|stemi|myocardial|diaphoretic|hyperkalemia|tumor\s+lysis|rasburicase|code\s+blue)\b/i.test(
      q,
    );
  const isExplicitPharmFormula =
    !hasAcuteTriageRedFlag &&
    /(?:\b(?:cockcroft[- ]?gault|creatinine\s+clearance|crcl|winter'?s?\s+formula|anion\s+gap|parkland\s+(?:formula|burn|fluid)|corrected\s+(?:sodium|calcium)|katz\s+formula)\b|(?:\b|\d)\s*(?:mcg|μg|ug|mg)\/kg\/(?:min|hr))/i.test(
      q,
    );
  const isIsolatedNonClinicalContext =
    /\b(?:unrelated\s+clinical|preceding\s+unrelated|prevent\s+parameter\s+contamination|separately\s+price)\b/i.test(q) &&
    /\b(?:european\s+(?:call|put)|black[- ]?scholes|option|dcf|npv|monte\s+carlo)\b/i.test(q);
  if (CLINICAL_VETO_RE.test(q) && !isPureBayesianProbability && !isExplicitPharmFormula && !isIsolatedNonClinicalContext) {
    return null;
  }

  // Exempt pasted dependency manifests / SBOM lists from RMF veto unless NIST/FedRAMP compliance is asked
  const hasPastedDependencies =
    /(?:"dependencies"\s*:|"devDependencies"\s*:|\b[a-zA-Z][a-zA-Z0-9._-]{1,35}\s*==\s*\d+\.\d+|\b(?:lodash|express|axios|minimist|django|flask|requests|urllib3|next|react|jsonwebtoken)[@\s]+v?\d+\.\d+\.\d+)/i.test(
      q,
    );
  const hasRmfComplianceTerms = /\b(?:nist\s+sp\s*800-53|800-53|poa&m|poam|fedramp|oscal|ac-2|dodi\s*8510|icd\s*503|terminated\s+sysadmin)\b/i.test(q);
  if (RMF_CVE_VETO_RE.test(q) && !(hasPastedDependencies && !hasRmfComplianceTerms)) return null;
  if (AUTOMOTIVE_VETO_RE.test(q)) return null;
  if (PHYSICS_EXPLICIT_VETO_RE.test(q)) return null;

  // Never override epistemic Evidence Guardrails (telemetry blind-spot, multi-case, source authority, reproducibility, visual uncertainty)
  if (detectEvidenceGuardSignals(q).length > 0) return null;

  // Interactive HTML/SVG app requests stay on the HTML Live Preview path (unless explicitly requesting BB84 QKD)
  const isBb84Request = /\b(?:bb84|qkd\s+(?:simulat\w*|eavesdropper|channel)|qber\s+abort|shor[- ]preskill)\b/i.test(q);
  if (INTERACTIVE_HTML_VETO_RE.test(q) && !isBb84Request) return null;

  // 00. SWE-bench Multi-File Repo Engineering Agent (NOCTIS-SWEBENCH-001):
  // Must run BEFORE Long-RAG so multi-file `--- file.py ---` + `--- test_file.py ---`
  // bug-fix payloads execute real reproduce -> patch -> test -> diff in Firecracker.
  if (isPlainEnglishSweBenchTask(q)) {
    return {
      tool: "swebench",
      label: "SWE-bench Multi-File Repo Agent",
      reason: "Detected multi-file codebase + failing test suite — running reproduce → patch → verify loop in Firecracker",
      confidence: 97,
    };
  }

  // 00B. Operation-Aware Execution & Completeness Engine (NOCTIS-INTENT-PLAN-001):
  // Runs BEFORE subject-matter fast-paths and ReAct so explicit operational directives
  // (seeded Monte Carlo simulations, SciPy ODE/quad/Simpson, bootstrap resamples,
  // randomized property-based tests, SHA-256 array fingerprints) NEVER get hijacked
  // by closed-form subject engines (e.g. Black-Scholes closed-form overriding MC).
  const isExplicitPngCodeChart =
    /\b(?:save\s+(?:a|an|the)?\s*png\s+(?:chart|plot|histogram|graph)|plot\s+(?:a|an|the)?\s*(?:png|histogram|chart|curve)\s+(?:in\s+python|using\s+python))\b/i.test(q) &&
    !/\b(?:seed|tolerance|mpmath|hilbert|sha-?256|fingerprint|wilson)\b/i.test(q);

  if (!isBb84Request && !isExplicitPngCodeChart) {
    const executionContract = planOperationalIntent(q);
    if (executionContract) {
      const seedNote = executionContract.requiredSeeds.length
        ? ` · seeds [${executionContract.requiredSeeds.join(", ")}]`
        : "";
      const sampleNote = executionContract.requiredSampleCount
        ? ` · ${executionContract.requiredSampleCount.toLocaleString("en-US")} samples`
        : "";
      return {
        tool: "intent_contract",
        label: "Operation-Aware Execution & Completeness Engine",
        reason: `Operational intent ${executionContract.primaryOperation} (${executionContract.domain}${seedNote}${sampleNote}) — enforcing real Python execution contract (${executionContract.requiredRuntime})`,
        confidence: 98,
        executionContract,
      };
    }
  }

  // 00C. Multi-Part Adversarial-Variant, Analytical Suffix & Isolated Multi-Task Non-Hijack Guard:
  // Single-formula deterministic calculators (math, stats, finance, pharm, physics, quorum) ONLY solve a single
  // base problem and return early — NEVER let them swallow multi-part prompts requesting an adversarial
  // variant, sensitivity perturbation, counterexample, violated precondition, reproducible verification plan,
  // or multiple isolated tasks (let those flow to frontier reasoning!).
  if (
    /\b(?:construct\s+a\s+distinct\s+adversarial\s+variant|predict\s+the\s+changed\s+outcome\s+before\s+solving|answer\s+(?:two|three|four|\d+)\s+isolated\s+tasks?|three\s+isolated\s+tasks?|isolated\s+contexts?|without\s+(?:using\s+|executing\s+|running\s+|any\s+)?(?:code|python|scripts?)|relative\s+input\s+perturbation|independent\s+counterexample\s+or\s+boundary\s+test|independently\s+derived\s+alternative|test\s+a\s+deliberately\s+violated\s+precondition|reproducible\s+verification\s+plan|use\s+reproducibility\s+seed\s+\d+\s+for\s+any\s+generated\s+fixtures)\b/i.test(
      q,
    )
  ) {
    return null;
  }

  // 0A. Autonomous Multi-Step ReAct Agentic Loop (NOCTIS-REACT-AGENT-001):
  // Runs BEFORE single-engine routes when user explicitly asks for multi-step
  // autonomous investigation, cross-checking with Python/Monte Carlo, or code+assert verification.
  if (!isBb84Request && isPlainEnglishMultiStepAgentTask(q)) {
    return {
      tool: "react_agent",
      label: "Autonomous Multi-Step ReAct Agent",
      reason: "Detected multi-step engineering / code-and-verify workflow — running Think → Act → Observe loop",
      confidence: 96,
    };
  }

  // 0B. Multi-Engine Chaining Orchestrator (NOCTIS-MULTI-CHAIN-001):
  // Fires automatically when a single prompt combines 2-3 independent quantitative/audit domains
  if (!isBb84Request) {
    const chainCandidates = detectChainableEngines(q);
    if (chainCandidates.length >= 2) {
      return {
        tool: "multichain",
        label: `Multi-Engine Chain (${chainCandidates.map((c) => c.label).join(" + ")})`,
        reason: `Detected ${chainCandidates.length} independent quantitative/audit domains in a single prompt — executing in parallel`,
        confidence: 97,
        chainedEngines: chainCandidates.map((c) => c.id),
      };
    }
  }

  // 1. Quantum PQC / Live HTTPS TLS Audit / BB84 QKD Simulator
  if (isBb84Request) {
    return {
      tool: "pqc",
      label: "Quantum PQC & BB84",
      reason: "Detected BB84 QKD / quantum channel simulation intent in plain English",
      confidence: 96,
    };
  }
  const targetHost = extractTargetHostname(q);
  if (
    targetHost &&
    /\b(?:quantum|post[- ]quantum|pqc|ml-kem|x25519mlkem768|cnsa|tls\s+(?:encryption|audit|readiness|handshake|security|1\.3)|ssl\s+audit|quantum[- ]safe|quantum[- ]ready)\b/i.test(
      q,
    )
  ) {
    return {
      tool: "pqc",
      label: "Live PQC TLS Auditor",
      reason: `Detected live TLS / Post-Quantum readiness check for ${targetHost}`,
      confidence: 95,
    };
  }

  // 2. Formal Logic, Proof Verification & Counterexample Search (Z3)
  if (
    /\b(?:use\s+z3|z3\s+smt|formal(?:ly)?\s+(?:prove|verify|disprove)|prove\s+or\s+disprove|find\s+a\s+counterexample|is\s+it\s+(?:mathematically\s+)?true\s+that\s+for\s+all|for\s+all\s+(?:integers?|reals?|natural\s+numbers?|primes?)\s+[a-z]\b[\s\S]{0,60}\b(?:prime|divisible|>=|<=|>|<|irrational|always)|check\s+(?:whether|if)\s+(?:these\s+)?(?:rules?|policies|constraints?|requirements?|firewall\s+rules?|access[- ]control(?:\s+(?:rules?|policies))?)\s+(?:contradict|conflict|are\s+contradictory|are\s+satisfiable|are\s+unsatisfiable|are\s+consistent))\b/i.test(
      q,
    )
  ) {
    return {
      tool: "verify",
      label: "Z3 Formal Verifier",
      reason: "Detected mathematical proof, counterexample, or policy-contradiction check",
      confidence: 94,
    };
  }

  // 3. Constrained Optimization, Scheduling & Complexity Crossover
  const hasSchedulingOpt =
    /\b(?:schedule\s+\d+\s+(?:engineers?|nurses?|staff|workers?|employees?|drivers?|machines?|jobs?)|assign\s+\d+\s+(?:workers?|nurses?|engineers?|trucks?|vehicles?)|minimize\s+(?:total\s+)?(?:cost|overtime|distance|time|latency)\s+(?:subject\s+to|where)|maximize\s+(?:total\s+)?(?:profit|throughput|output|revenue)\s+(?:subject\s+to|where)|linear\s+program(?:ming)?|integer\s+program(?:ming)?|knapsack\s+problem|vehicle\s+routing)\b/i.test(
      q,
    );
  const hasComplexityComparison =
    /2\s*\^\s*\{?\(?0?\.\d+\s*\*?\s*n\)?\}?/i.test(q) &&
    /2\s*\^\s*\{?\d{2,4}\}?\s*\*?\s*n\s*\^\s*\{?\d+\}?/i.test(q);
  if (hasSchedulingOpt || hasComplexityComparison) {
    return {
      tool: "optimize",
      label: "Constrained Optimizer",
      reason: hasComplexityComparison
        ? "Detected concrete vs. asymptotic complexity crossover analysis"
        : "Detected constrained scheduling / LP / MILP optimization problem",
      confidence: 94,
    };
  }

  // 4. Symbolic Mathematics (Deterministic + SymPy) & Engineering Dimensional / Power-Energy Sizing
  const hasSymbolicMath =
    /\b(?:integrate|differentiate|(?:compute|evaluate|find|calculate|show)\s+(?:the\s+)?(?:exact\s+)?(?:derivative|integral|limit|lim(?:\b|_)|eigenvalues?|determinant|inverse\s+matrix|sum(?:\b|_)|series\b)|find\s+(?:the\s+)?(?:exact\s+)?(?:derivative|integral|limit|roots?|eigenvalues?)\s+of|eigenvalues?\s+of\b|solve\s+(?:the\s+)?(?:ode|differential\s+equation|system\s+of\s+equations)|solve\s+[^\n]{0,30}y''|solve\s+[\d\w\s+\-*/^()=]{4,50}\s+(?:for\s+[a-z]\b|symbolically)|simplify\s+the\s+expression|taylor\s+series\s+of|what\s+is\s+(?:the\s+)?(?:limit\s+as|integral\s+of|derivative\s+of|sum\s+of\s+1\/n))\b/i.test(
      q,
    ) ||
    /(?:\\lim\b|\blim_\{?x|\\int\b|∫|\\sum_?\{?n|\bsum_\{?n|∑|\by''\s*[+-])/.test(q);
  const hasPowerSizing =
    /\b(?:size\s+(?:a|the)\s+(?:battery|bess|storage|microgrid|solar)|battery\s+(?:storage\s+)?(?:system|bank)\s+(?:for\s+)?(?:a\s+)?\d+(?:\.\d+)?\s*(?:mw|kw)|load\s+operating\s+for\s+\d+\s*(?:hours?|hrs?))\b/i.test(
      q,
    );
  const isOdeIvpWithPointEval =
    /\by''/.test(q) && /\by'?\s*\(\s*[+-]?\d+(?:\.\d+)?\s*\)\s*=/.test(q) && /\bevaluate\s+y\s*\(/i.test(q);
  if ((hasSymbolicMath && !isOdeIvpWithPointEval) || hasPowerSizing) {
    return {
      tool: "math",
      label: hasPowerSizing ? "SymPy & Dimensional Audit" : "Symbolic & Numeric Math Engine",
      reason: hasPowerSizing
        ? "Detected engineering power vs. energy sizing & dimensional check"
        : "Detected symbolic calculus / ODE / limit / linear algebra / series problem",
      confidence: 94,
    };
  }

  // 4B. Statistical Inference, Bayesian Base-Rate, A/B Hypothesis Testing & Causal / Simpson's Paradox Audit
  const hasAbStats =
    /\b(?:a\/b\s+test|statistically\s+significant|hypothesis\s+test|two[- ]sample\s+(?:z|t)[- ]test|wilson\s+(?:\d{2}%\s+)?(?:confidence\s+)?(?:intervals?|cis?)|p-?value\s+for)\b/i.test(
      q,
    ) && /\d+\s*(?:conversions?|clicks?|successes?|events?|purchases?|recoveries?)?\s*(?:out\s+of|\/)\s*\d+/i.test(q);
  const fractionCount = (q.match(/\b\d+\s*(?:\/|out\s+of)\s*\d+\b/gi) || []).length;
  const hasImplicitStratifiedStudy =
    fractionCount >= 4 &&
    /\b(?:stratified|subgroup|overall|aggregate|pooled|mild|severe|treatment\s+[ab]|confound|mantel[- ]?haenszel|odds\s+ratio)\b/i.test(
      q,
    );
  const hasSimpsonsOrCausal =
    hasImplicitStratifiedStudy ||
    /\b(?:simpson'?s?\s+paradox|mantel[- ]?haenszel|supports?\s+a\s+causal\s+conclusion|correlation\s+(?:proves?|implies?)\s+causation|observational\s+(?:study|dataset)[\s\S]{0,60}\b(?:causal|confound))\b/i.test(
      q,
    );
  if (isPureBayesianProbability || hasAbStats || hasSimpsonsOrCausal) {
    return {
      tool: "stats",
      label: "Statistical & Causal Inference Engine",
      reason: isPureBayesianProbability
        ? "Detected exact Bayesian posterior & base-rate probability calculation"
        : hasAbStats
          ? "Detected two-sample A/B proportion hypothesis test & confidence interval analysis"
          : "Detected Simpson's Paradox / observational causal-inference audit",
      confidence: 95,
    };
  }

  // 4C. Systems Engineering, SLA Availability / Downtime Budget, Little's Law Concurrency & Multi-AZ Failover
  const hasSlaMetrics =
    /\b(?:99\.\d{1,5}%|three\s+nines|four\s+nines|five\s+nines|downtime\s+budget|composite\s+(?:sla|availability)|serial\s+components?|parallel\s+redundant|little'?s?\s+law|\d+(?:,\d{3})*\s*k?\s*(?:rps|qps)|availability\s+zones?|\bazs?\b|\brpo\b|\brto\b)\b/i.test(
      q,
    );
  const hasSystemsDesignIntent =
    /\b(?:sla\b|availability|downtime|concurrency|failover|redundan|capacity|throughput|latency|distributed\s+(?:api|system|architecture)|multi-az)\b/i.test(
      q,
    );
  if (hasSlaMetrics && hasSystemsDesignIntent) {
    return {
      tool: "systems",
      label: "Systems Reliability & SLA Engine",
      reason: "Detected quantitative SLA availability, Little's Law concurrency, or multi-AZ failover sizing",
      confidence: 95,
    };
  }

  // 4D. Quantitative Finance: Black-Scholes Option Pricing + Greeks & DCF / NPV / WACC Valuation
  const hasBlackScholes =
    /\b(?:black[- ]?scholes|option\s+greeks|european\s+(?:call|put)|call\s+and\s+put\s+price)\b/i.test(q) &&
    /(?:\b(?:strike|volatility|vol|sigma|risk[- ]?free|K\s*=|r\s*=)\b|σ\s*=)/i.test(q);
  const hasDcfValuation =
    /\b(?:dcf|discounted\s+cash\s+flow|enterprise\s+value|net\s+present\s+value|\bnpv\b)\b/i.test(q) &&
    /\b(?:cash\s+flows?|fcfs?|wacc|discount\s+rate)\b/i.test(q);
  if (hasBlackScholes || hasDcfValuation) {
    return {
      tool: "finance",
      label: "Quantitative Finance Engine",
      reason: hasBlackScholes
        ? "Detected Black-Scholes European option pricing & Greeks calculation"
        : "Detected Discounted Cash Flow (DCF) / NPV valuation & sensitivity analysis",
      confidence: 95,
    };
  }

  // 4E. Cryptography Implementation, Key-Strength, Password Entropy & Threat-Model Audit
  const hasCryptoFlawOrAudit =
    /\b(?:aes[- ]?(?:128|256)?[- ]?(?:ecb|gcm|cbc)|chacha20|nonce\s+reuse|static\s+(?:iv|nonce)|padding\s+oracle|password\s+entropy|crack\s+time|argon2id?|math\.random[\s\S]{0,40}(?:key|nonce|token|iv)|unsalted\s+(?:sha-?256|md5|sha-?1)|audit\s+(?:this|the)\s+(?:crypto|encryption|cipher|hashing)\s+(?:design|scheme|implementation))\b/i.test(
      q,
    ) && !isBb84Request && !targetHost;
  if (hasCryptoFlawOrAudit) {
    return {
      tool: "crypto",
      label: "Cryptography & Threat-Model Auditor",
      reason: "Detected cryptographic parameter strength, entropy, or implementation-flaw threat audit",
      confidence: 95,
    };
  }

  // 4F. Networking, IPv4 CIDR Subnetting, Overlap & Reachability (Engine #14)
  if (/\b\d{1,3}(?:\.\d{1,3}){3}\/\d{1,2}\b/.test(q)) {
    return {
      tool: "net",
      label: "Networking & IPv4 CIDR Engine",
      reason: "Detected IPv4 CIDR block analysis, subnet splitting, overlap, or IP reachability check",
      confidence: 96,
    };
  }

  // 4G. Live SBOM / Dependency & CVE Vulnerability Auditor via OSV.dev (Engine #15)
  if (hasPastedDependencies) {
    return {
      tool: "sbom",
      label: "Live SBOM & CVE Auditor (OSV.dev)",
      reason: "Detected pinned npm/PyPI dependencies for live OSV.dev CVE & patch audit",
      confidence: 95,
    };
  }

  // 4H. SQL Query Optimizer, Index Advisor & Injection Auditor (Engine #16)
  if (
    /\b(?:SELECT\s+[\s\S]{1,160}\s+FROM\s+\w+|UPDATE\s+\w+\s+SET\b|DELETE\s+FROM\s+\w+)\b/i.test(q) &&
    /\b(?:sql|query|index|optimize|audit|sargable|where|order\s+by|injection|slow|explain|postgres|mysql)\b/i.test(q)
  ) {
    return {
      tool: "sql",
      label: "SQL Optimizer & Injection Auditor",
      reason: "Detected SQL statement for static injection, sargability, and ESR composite-index audit",
      confidence: 95,
    };
  }

  // 4I. Engineering Physics: Carnot Thermodynamics, Tsiolkovsky Rocket Δv, RC/RLC Circuits & Reynolds Flow (Engine #17)
  if (
    /\b(?:carnot|heat\s+engine|thermal\s+efficiency|tsiolkovsky|specific\s+impulse|\bisp\b|exhaust\s+velocity|resonant\s+frequency|cutoff\s+frequency|rlc\s+circuit|rc\s+(?:filter|circuit)|reynolds\s+number|laminar\s+or\s+turbulent)\b/i.test(
      q,
    )
  ) {
    return {
      tool: "physics",
      label: "Engineering Physics & Circuits Engine",
      reason: "Detected Carnot thermodynamics, Tsiolkovsky Δv, RC/RLC circuit, or Reynolds fluid calculation",
      confidence: 95,
    };
  }

  // 4J. Clinical Pharmacology, Renal & Critical-Care Dosing Calculator (Engine #18)
  if (isExplicitPharmFormula) {
    return {
      tool: "pharm",
      label: "Clinical Pharmacology Calculator",
      reason: "Detected deterministic Cockcroft-Gault, Anion Gap/Winter's, Electrolyte, Parkland, or IV Drip formula",
      confidence: 95,
    };
  }

  // 4K. Cloud / GPU VRAM, KV-Cache & LLM FinOps TCO Engine (Engine #19)
  if (
    (/\b\d+(?:\.\d+)?\s*B\b/i.test(q) &&
      /\b(?:vram|gpu\s+memory|kv[- ]?cache|tensor[- ]?parallel|how\s+many\s+(?:h100|a100|l4|4090|gpus?)|fit\s+(?:on|in)\s+(?:an?\s+)?(?:h100|a100|4090|2060|gpu)|fp16|bf16|int4|int8|q4|nf4|qlora)\b/i.test(q)) ||
    (/\b(?:api\s+cost|token\s+cost|monthly\s+(?:llm|api|inference)\s+cost|finops|tco|per\s+(?:1m|million)\s+tokens?)\b/i.test(q) &&
      /\b(?:input|prompt)\s+tokens?\b/i.test(q))
  ) {
    return {
      tool: "finops",
      label: "GPU VRAM & LLM FinOps Engine",
      reason: "Detected deterministic LLM VRAM/KV-cache sizing or monthly API token FinOps TCO calculation",
      confidence: 95,
    };
  }

  // 4L. Distributed Consensus, Raft/Paxos Quorum, BFT & Sharding Engine (Engine #20)
  if (
    /\b(?:quorum|raft|paxos|pbft|bft|byzantine|dynamo|cassandra|split[- ]?brain|consistent\s+hash\w*|reshard\w*)\b/i.test(q) &&
    /\b(?:\d+[-\s]*(?:(?:validator|consensus|raft|paxos|etcd|pbft|bft|broker|cluster)\s+)?(?:nodes?|validators?|replicas?|servers?|shards?|partitions?)|R\s*=\s*\d+|W\s*=\s*\d+|N\s*=\s*\d+)\b/i.test(q)
  ) {
    return {
      tool: "quorum",
      label: "Distributed Consensus & Quorum Engine",
      reason: "Detected Raft/Paxos/BFT fault-tolerance proof, Dynamo R+W>N quorum check, or consistent-hashing analysis",
      confidence: 95,
    };
  }

  // 4M. Regex Static Analyzer, Tester & ReDoS Catastrophic-Backtracking Auditor (Engine #21)
  if (
    /\b(?:redos|regex|regexp|regular\s+expression|catastrophic\s+backtracking)\b/i.test(q) &&
    /(?:\/(?:\\\/|[^/\n])+\/|[`'"]\^?[^`'"\n]{1,140}[+*?][^`'"\n]{0,20}[`'"]|\^[^\s]{2,120}\$)/.test(q)
  ) {
    return {
      tool: "regex",
      label: "Regex & ReDoS Security Auditor",
      reason: "Detected regex pattern for ReDoS exponential-backtracking audit and test-vector verification",
      confidence: 95,
    };
  }

  // 4N. Live DNS, SPF, DMARC, MX & CAA Domain Security Auditor (Engine #22)
  if (
    /\b(?:spf|dmarc|dkim|caa\s+record|mx\s+record|email\s+security|dns\s+(?:security|audit|posture|records?))\b/i.test(q) &&
    /\b[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.(?:com|org|net|io|app|gov|edu|ai|dev|co|uk|de|cloud)\b/i.test(q)
  ) {
    return {
      tool: "dns",
      label: "Live DNS, SPF & DMARC Auditor",
      reason: "Detected live DNS-over-HTTPS SPF/DMARC/CAA/MX domain security posture audit",
      confidence: 95,
    };
  }

  // 4O. Live GitHub Repo Security Auditor & Autonomous PR Agent (Gap #4)
  const ghRef = extractGitHubRepoRef(q);
  if (
    ghRef &&
    /\b(?:audit|scan|inspect|review|check|vulnerabilit|cve|sbom|security|patch|diff|pr\b|pull\s+request|workflow|actions?)\b/i.test(q)
  ) {
    return {
      tool: "github",
      label: "Live GitHub Repo & PR Agent",
      reason: `Detected live GitHub repository audit / patch request for ${ghRef.owner}/${ghRef.repo}`,
      confidence: 96,
    };
  }

  // 4P. Long-Context Multi-Document RAG & Cross-Document Contradiction Engine (Gap #5)
  if (hasMultiDocumentPayload(q)) {
    return {
      tool: "longrag",
      label: "Long-Context Line-Cited RAG Engine",
      reason: "Detected multi-document / long-context payload for BM25 line-cited retrieval & contradiction audit",
      confidence: 95,
    };
  }

  // 5. Executable Python Simulation, Algorithmic Verification, Data Analysis & PNG Charting (Firecracker MicroVM)
  if (
    /\b(?:monte\s+carlo\s+(?:simulation|portfolio)|save\s+(?:a|an|the)?\s*png\s+(?:chart|plot|histogram|graph)|plot\s+(?:a|an|the)?\s*(?:png|histogram|chart|curve)\s+(?:in\s+python|using\s+python)|run\s+(?:a|this)\s+python\s+(?:script|simulation)|write\s+python\s+code\s+and\s+(?:run|execute)\s+it|write\s+and\s+(?:run|execute)\s+(?:a\s+)?python|execute\s+python\s+code\s+to|export\s+(?:a|an)\s+(?:csv|xlsx|excel|png)\s+(?:from\s+python|chart)|solve\s+the\s+damped\s+harmonic\s+oscillator\s+ode\s+numerically\s+in\s+python)\b/i.test(
      q,
    )
  ) {
    return {
      tool: "code",
      label: "Firecracker Python Sandbox",
      reason: "Detected executable Python simulation / chart generation request",
      confidence: 93,
    };
  }

  // 5B. Universal Self-Verifying Python/SymPy Synthesizer (NOCTIS-AUTO-SYNTH-001)
  // Catches unseen AIME / MATH-500 / Olympiad / combinatorics / number-theory / probability / physics problems
  if (isUnseenQuantitativeProblem(q)) {
    return {
      tool: "autoverify",
      label: "Universal Self-Verifying Synthesizer",
      reason: "Detected unseen competition/quantitative problem — synthesizing & executing self-verifying Python solver",
      confidence: 92,
    };
  }

  // 6. Multi-Hop DeepSearch for Current-Year (2025-2027) Breakthroughs, Deployments, or Research Comparisons
  const hasCurrentYearResearch =
    /\b(?:2025|2026|2027|latest|recent)\b/i.test(q) &&
    /\b(?:breakthroughs?|deployments?|adoption|roadmap|benchmarks?|clinical\s+trial\s+outcomes?|compare\s+[\w\s-]{3,40}\b(?:breakthroughs?|advances?|trends?|economics|deployments?)|research\s+(?:the\s+)?latest|regulatory\s+approvals?)\b/i.test(
      q,
    );
  if (hasCurrentYearResearch) {
    return {
      tool: "deepsearch",
      label: "Multi-Hop DeepSearch",
      reason: "Detected current-year live research & comparative briefing request",
      confidence: 90,
    };
  }

  return null;
}
