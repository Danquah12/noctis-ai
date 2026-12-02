/**
 * ============================================================================
 * NOCTIS AUTONOMOUS MULTI-STEP ReAct AGENT LOOP
 * Subsystem: NOCTIS-REACT-AGENT-001
 * ============================================================================
 * True Think -> Act -> Observe -> Critique -> Refine autonomous agentic loop
 * (up to 5 real tool-execution steps per turn) with Firecracker Python/SymPy/Z3
 * sandbox execution, all deterministic specialist engines, live GitHub repo
 * inspection, live OSV.dev CVE scanning, and live Cloudflare DoH DNS auditing.
 *
 * Activation:
 *   - Explicit `/agent <task>` command
 *   - Plain-English complex multi-step engineering / code-and-verify prompts
 */

import crypto from "node:crypto";
import { callNoctisActiveLlm } from "./noctis-sovereign-llm.server.ts";
import { runAutonomousCodeInterpreterLoop } from "./noctis-code-interpreter.server.ts";
import { executeQuantFinanceCommand, formatQuantFinanceReport } from "./noctis-quant-finance.server.ts";
import { executePharmCalcCommand, formatPharmCalcReport } from "./noctis-pharm-calc.server.ts";
import { executePhysicsEngCommand, formatPhysicsEngReport } from "./noctis-physics-eng.server.ts";
import { executeNetCidrCommand, formatNetCidrReport } from "./noctis-net-cidr.server.ts";
import { executeFinOpsGpuCommand, formatFinOpsGpuReport } from "./noctis-finops-gpu.server.ts";
import { executeDistributedQuorumCommand, formatDistributedQuorumReport } from "./noctis-distributed-quorum.server.ts";
import { executeRegexRedosCommand, formatRegexRedosReport } from "./noctis-regex-redos.server.ts";
import { executeSqlOptimizerCommand, formatSqlOptimizerReport } from "./noctis-sql-optimizer.server.ts";
import { executeCryptoAuditCommand, formatCryptoAuditReport } from "./noctis-crypto-audit.server.ts";
import { executeSystemsReliabilityCommand, formatSystemsReliabilityReport } from "./noctis-systems-reliability.server.ts";
import { executeStatsCausalCommand, formatStatsCausalReport } from "./noctis-statistics-causal.server.ts";
import { executeGitHubPrAgentCommand, formatGitHubPrAgentReport } from "./noctis-github-pr-agent.server.ts";
import { executeDnsEmailSecCommand, formatDnsEmailSecReport } from "./noctis-dns-email-sec.server.ts";
import { executeSbomCveCommand, formatSbomCveReport } from "./noctis-sbom-cve.server.ts";
import { runDeterministicMathSolver } from "./noctis-deterministic-math-engine.ts";

export type ReactToolName =
  | "run_python"
  | "run_specialist"
  | "audit_github"
  | "audit_dns"
  | "audit_sbom"
  | "finish";

export interface ReactStepRecord {
  step: number;
  thought: string;
  action: ReactToolName;
  input: string;
  observation: string;
  status: "VERIFIED_OK" | "TOOL_ERROR_RECOVERABLE" | "FINISHED";
  latencyMs: number;
}

export interface AutonomousReactAgentResult {
  auditId: string;
  timestamp: string;
  task: string;
  steps: ReactStepRecord[];
  finalAnswer: string;
  toolsSucceeded: number;
  verificationState: "VERIFIED_AUTONOMOUS_REACT" | "PARTIAL_REACT_FALLBACK";
  totalDurationMs: number;
}

export function isAutonomousReactCommand(prompt: string): boolean {
  return /^\/agent\s+\S+/i.test(String(prompt || "").trim());
}

export function isPlainEnglishMultiStepAgentTask(prompt: string): boolean {
  const q = String(prompt || "").trim();
  if (q.length < 35 || q.length > 4000) return false;
  return (
    /\b(?:step\s+by\s+step[\s:]+(?:write|build|verify|test|investigate|compare|audit)|autonomously\s+(?:investigate|analyze|verify|solve|audit|benchmark)|write,\s*test,\s*and\s+(?:verify|benchmark)|implement\s+and\s+(?:unit[- ]?test|verify\s+with\s+assert|benchmark\s+in\s+python)|multi[- ]?step\s+(?:engineering\s+)?(?:investigation|audit|verification))\b/i.test(
      q,
    ) ||
    (/\b(?:write\s+a\s+python\s+function|implement\s+a\s+python\s+(?:function|algorithm))\b/i.test(q) &&
      /\b(?:test\s+(?:cases?|with\s+assert|edge\s+cases?)|verify\s+(?:it|programmatically|against))\b/i.test(q))
  );
}

const REACT_SYSTEM_PROMPT = `You are Noctis Autonomous ReAct Agent (NOCTIS-REACT-AGENT-001).
You solve complex engineering, algorithmic, mathematical, and live-infrastructure tasks through an iterative Think -> Act -> Observe -> Critique -> Refine loop.

Available tools (choose ONE per step):
1. "run_python": Execute Python 3 code (with numpy, sympy, scipy, z3 available) in a real Firecracker MicroVM sandbox. Input MUST be a clear task or exact Python code snippet that prints verified results and runs assert tests.
2. "run_specialist": Invoke Noctis's sub-5ms deterministic specialist engines (format input as "<domain>: <prompt>" where domain is one of finance, pharm, physics, net, quorum, finops, regex, sql, crypto, systems, stats, math).
3. "audit_github": Inspect a live GitHub repo for manifests, CVEs, and GitHub Actions security (input: "github.com/owner/repo").
4. "audit_dns": Perform live Cloudflare DoH SPF/DMARC/MX/CAA audit (input: "domain.com").
5. "audit_sbom": Scan pinned npm/PyPI dependencies via live OSV.dev (input: JSON or requirements text).
6. "finish": Conclude ONLY AFTER verifying all calculations/code/assertions with tools. Provide a thorough, crisp, well-structured markdown "finalAnswer" citing exact observed tool outputs.

Respond with STRICT JSON ONLY (no markdown fences):
{
  "thought": "<brief reasoning about what to verify next or what you observed>",
  "action": "run_python" | "run_specialist" | "audit_github" | "audit_dns" | "audit_sbom" | "finish",
  "input": "<tool argument string, empty if action is finish>",
  "finalAnswer": "<full verified markdown answer ONLY when action is finish>"
}`;

function parseReactStepJson(raw: string): { thought: string; action: ReactToolName; input: string; finalAnswer: string } | null {
  const cleaned = String(raw || "")
    .replace(/```json\s*/gi, "")
    .replace(/```/g, "")
    .trim();
  const s = cleaned.indexOf("{");
  const e = cleaned.lastIndexOf("}");
  const valid = new Set<ReactToolName>(["run_python", "run_specialist", "audit_github", "audit_dns", "audit_sbom", "finish"]);

  if (s >= 0 && e > s) {
    try {
      const obj = JSON.parse(cleaned.slice(s, e + 1));
      const action = String(obj?.action || "").toLowerCase() as ReactToolName;
      if (valid.has(action)) {
        return {
          thought: String(obj?.thought || "").trim().slice(0, 320),
          action,
          input: String(obj?.input || "").trim(),
          finalAnswer: String(obj?.finalAnswer || "").trim(),
        };
      }
    } catch {
      // Fall through to resilient extractor for unescaped inner quotes or max-token truncation
    }
  }

  // Resilient fallback if JSON contained an unescaped inner quote (e.g. CAA record `"mailto:..."`) or truncated at closing brace
  const actM = cleaned.match(/"action"\s*:\s*"(run_python|run_specialist|audit_github|audit_dns|audit_sbom|finish)"/i);
  if (!actM?.[1]) return null;
  const action = actM[1].toLowerCase() as ReactToolName;
  const thoughtM = cleaned.match(/"thought"\s*:\s*"([^"]{0,400})"/);
  const inputM = cleaned.match(/"input"\s*:\s*"((?:\\.|[^"\\])*)"/);
  let finalAnswer = "";
  const faIdx = cleaned.search(/"finalAnswer"\s*:\s*"/);
  if (faIdx >= 0) {
    const startVal = cleaned.indexOf('"', cleaned.indexOf(":", faIdx)) + 1;
    let body = cleaned.slice(startVal).replace(/"\s*\}\s*$/, "").replace(/"\s*$/, "");
    body = body.replace(/\\n/g, "\n").replace(/\\t/g, "\t").replace(/\\"/g, '"').replace(/\\\\/g, "\\");
    finalAnswer = body.trim();
  }
  return {
    thought: (thoughtM?.[1] || "").trim().slice(0, 320),
    action,
    input: (inputM?.[1] || "").replace(/\\n/g, "\n").replace(/\\"/g, '"').trim(),
    finalAnswer,
  };
}

async function runSpecialistTool(rawInput: string): Promise<{ ok: boolean; output: string }> {
  const m = rawInput.match(/^(finance|quant(?:_finance)?|bsm|pharm|physics|net|quorum|finops|regex|sql|crypto|systems|stats|math)\s*[:\-]\s*([\s\S]+)$/i);
  const rawDom = m?.[1]?.toLowerCase() || "";
  const domain = rawDom === "quant" || rawDom === "quant_finance" || rawDom === "bsm" ? "finance" : rawDom;
  const q = (m?.[2] || rawInput).trim();

  if (domain === "finance") {
    let finInput = q.replace(/[{}"]/g, " ").replace(/\s+/g, " ").trim();
    if (!/\b(?:black[- ]?scholes|european\s+(?:call|put)|dcf|discounted\s+cash\s+flow)\b/i.test(finInput)) {
      if (/\b(?:S\s*[:=]|K\s*[:=]|spot|strike|sigma|σ|vol)\b/i.test(finInput)) {
        finInput = `Black-Scholes European call and put option: ${finInput}`;
      } else if (/\b(?:cash\s+flows?|wacc|fcf)\b/i.test(finInput)) {
        finInput = `DCF valuation: ${finInput}`;
      }
    }
    const r = executeQuantFinanceCommand(finInput);
    return r ? { ok: true, output: formatQuantFinanceReport(r) } : { ok: false, output: "Quant finance parser needed explicit S, K, T (years), r%, sigma% or DCF cash flows." };
  }
  if (domain === "pharm") {
    const r = executePharmCalcCommand(q);
    return r ? { ok: true, output: formatPharmCalcReport(r) } : { ok: false, output: "Pharm parser needed explicit age/weight/SCr, TBSA, or drip dose/bag." };
  }
  if (domain === "physics") {
    const r = executePhysicsEngCommand(q);
    return r ? { ok: true, output: formatPhysicsEngReport(r) } : { ok: false, output: "Physics parser needed explicit Carnot temps, Rocket Isp/m0/mf, RLC, or Reynolds inputs." };
  }
  if (domain === "net") {
    const r = executeNetCidrCommand(q);
    return r ? { ok: true, output: formatNetCidrReport(r) } : { ok: false, output: "CIDR parser needed explicit IPv4 CIDR notation like 10.0.0.0/22." };
  }
  if (domain === "quorum") {
    const r = executeDistributedQuorumCommand(q);
    return r ? { ok: true, output: formatDistributedQuorumReport(r) } : { ok: false, output: "Quorum parser needed explicit N nodes or N/R/W parameters." };
  }
  if (domain === "finops") {
    const r = executeFinOpsGpuCommand(q);
    return r ? { ok: true, output: formatFinOpsGpuReport(r) } : { ok: false, output: "FinOps parser needed model size (e.g. 70B) + VRAM/quantization or token volume." };
  }
  if (domain === "regex") {
    const r = executeRegexRedosCommand(q);
    return r ? { ok: true, output: formatRegexRedosReport(r) } : { ok: false, output: "Regex parser needed an explicit pattern like /^(a+)+$/." };
  }
  if (domain === "sql") {
    const r = executeSqlOptimizerCommand(q);
    return r ? { ok: true, output: formatSqlOptimizerReport(r) } : { ok: false, output: "SQL parser needed a SQL statement (SELECT/UPDATE/DELETE)." };
  }
  if (domain === "crypto") {
    const r = executeCryptoAuditCommand(q);
    return { ok: true, output: formatCryptoAuditReport(r) };
  }
  if (domain === "systems") {
    const r = executeSystemsReliabilityCommand(q);
    return { ok: true, output: formatSystemsReliabilityReport(r) };
  }
  if (domain === "stats") {
    const r = await executeStatsCausalCommand(q);
    return { ok: true, output: formatStatsCausalReport(r) };
  }
  if (domain === "math") {
    const r = runDeterministicMathSolver(q);
    return r
      ? { ok: true, output: `Exact: ${r.exactAnswerPlain} | Numeric: ${r.numericalAnswer || "N/A"} | Check: ${r.independentNumericCheck?.notes || ""}` }
      : { ok: false, output: "No deterministic math match; use run_python with SymPy instead." };
  }
  return { ok: false, output: "Specify domain prefix (finance:, pharm:, physics:, net:, quorum:, finops:, regex:, sql:, crypto:, systems:, stats:, math:)." };
}

export async function executeAutonomousReactAgent(
  rawPrompt: string,
  options?: { threadSlug?: string; maxSteps?: number; timeBudgetMs?: number },
): Promise<AutonomousReactAgentResult> {
  const tStart = performance.now();
  const timestamp = new Date().toISOString();
  const task = String(rawPrompt || "").replace(/^\/agent\s+/i, "").trim();
  const auditId = `REACT-AGT-${Date.now()}-${crypto.createHash("sha256").update(task).digest("hex").slice(0, 8)}`;
  const maxSteps = Math.min(6, Math.max(2, options?.maxSteps ?? 5));
  const timeBudgetMs = options?.timeBudgetMs ?? 36_000;

  const steps: ReactStepRecord[] = [];
  const seenCalls = new Set<string>();
  let finalAnswer = "";
  let toolsSucceeded = 0;

  for (let stepIdx = 1; stepIdx <= maxSteps; stepIdx++) {
    const elapsed = performance.now() - tStart;
    if (elapsed > timeBudgetMs) break;

    const scratchpad =
      steps.length === 0
        ? "No tool steps executed yet. Decide your first verification tool call."
        : steps
            .map(
              (s) =>
                `Step ${s.step} [${s.action}] (${s.status}):\n- Thought: ${s.thought}\n- Input: ${s.input.slice(0, 260)}\n- Observation: ${s.observation.slice(0, 900)}`,
            )
            .join("\n\n");

    const forceFinish = stepIdx === maxSteps || elapsed > timeBudgetMs * 0.78;
    const userPrompt =
      `Task:\n${task}\n\n` +
      `Execution Scratchpad (${steps.length}/${maxSteps - 1} tool steps used):\n${scratchpad}\n\n` +
      (forceFinish
        ? `You are on the FINAL step. Return action="finish" with a complete, rigorous markdown "finalAnswer" citing all verified observations.`
        : `Choose the next tool action to verify/solve the task, or return action="finish" if every claim is already verified.`);

    const tStep = performance.now();
    const llm = await callNoctisActiveLlm(REACT_SYSTEM_PROMPT, userPrompt, {
      temperature: 0.1,
      maxTokens: 1500,
      timeoutMs: 12_000,
    });

    const parsed = llm?.content ? parseReactStepJson(llm.content) : null;
    if (!parsed) {
      if (llm?.content && llm.content.trim().length > 40) {
        finalAnswer = llm.content.trim();
      }
      break;
    }

    if (parsed.action === "finish") {
      steps.push({
        step: stepIdx,
        thought: parsed.thought || "Synthesizing verified tool outputs into final response.",
        action: "finish",
        input: "synthesize",
        observation: "Final answer generated from verified scratchpad.",
        status: "FINISHED",
        latencyMs: Math.round(performance.now() - tStep),
      });
      finalAnswer = parsed.finalAnswer || parsed.thought;
      break;
    }

    const callKey = `${parsed.action}::${parsed.input.slice(0, 240)}`;
    if (seenCalls.has(callKey)) {
      steps.push({
        step: stepIdx,
        thought: parsed.thought,
        action: parsed.action,
        input: parsed.input,
        observation: "Duplicate tool call skipped — synthesize from prior observations or try a different verification approach.",
        status: "TOOL_ERROR_RECOVERABLE",
        latencyMs: Math.round(performance.now() - tStep),
      });
      continue;
    }
    seenCalls.add(callKey);

    let ok = false;
    let obs = "";

    try {
      if (parsed.action === "run_python") {
        const ci = await runAutonomousCodeInterpreterLoop(parsed.input, {
          threadKey: options?.threadSlug,
          maxAttempts: 2,
        });
        ok = ci.finalExitCode === 0;
        const lastAttempt = ci.attempts[ci.attempts.length - 1];
        obs = [
          `Runtime: ${ci.runtimeTier} | ExitCode: ${ci.finalExitCode} | Attempts: ${ci.attempts.length}`,
          lastAttempt?.stdout ? `STDOUT:\n${lastAttempt.stdout.slice(0, 900)}` : "",
          lastAttempt?.stderr ? `STDERR:\n${lastAttempt.stderr.slice(0, 400)}` : "",
        ]
          .filter(Boolean)
          .join("\n");
      } else if (parsed.action === "run_specialist") {
        const sp = await runSpecialistTool(parsed.input);
        ok = sp.ok;
        obs = sp.output.slice(0, 1200);
      } else if (parsed.action === "audit_github") {
        const gh = await executeGitHubPrAgentCommand(`Audit ${parsed.input}`);
        ok = Boolean(gh);
        obs = gh ? formatGitHubPrAgentReport(gh).slice(0, 1200) : "Could not inspect GitHub repository.";
      } else if (parsed.action === "audit_dns") {
        const dn = await executeDnsEmailSecCommand(`Audit DNS SPF DMARC MX CAA for ${parsed.input}`);
        ok = Boolean(dn);
        obs = dn ? formatDnsEmailSecReport(dn).slice(0, 1200) : "Could not resolve DNS records.";
      } else if (parsed.action === "audit_sbom") {
        const sb = await executeSbomCveCommand(parsed.input);
        ok = Boolean(sb);
        obs = sb ? formatSbomCveReport(sb).slice(0, 1200) : "No pinned packages parsed for OSV.dev.";
      }
    } catch (err) {
      ok = false;
      obs = `Tool error: ${err instanceof Error ? err.message : String(err)}`;
    }

    if (ok) toolsSucceeded++;
    steps.push({
      step: stepIdx,
      thought: parsed.thought,
      action: parsed.action,
      input: parsed.input,
      observation: obs || "(empty observation)",
      status: ok ? "VERIFIED_OK" : "TOOL_ERROR_RECOVERABLE",
      latencyMs: Math.round(performance.now() - tStep),
    });
  }

  // Fallback synthesis if loop hit budget before calling finish
  if (!finalAnswer && steps.length > 0) {
    const synthPrompt =
      `Task:\n${task}\n\nObserved Verified Tool Results:\n` +
      steps.map((s) => `[Step ${s.step} ${s.action} (${s.status})]: ${s.observation.slice(0, 800)}`).join("\n\n") +
      `\n\nWrite a crisp, accurate final answer citing the verified tool outputs above.`;
    const synth = await callNoctisActiveLlm(
      "You are Noctis Autonomous Agent. Synthesize the verified tool observations into a concise, accurate final answer.",
      synthPrompt,
      { temperature: 0.1, maxTokens: 900, timeoutMs: 10_000 },
    );
    finalAnswer = synth?.content?.trim() || steps.map((s) => `**Step ${s.step} (${s.action}):** ${s.observation.slice(0, 350)}`).join("\n\n");
  }

  return {
    auditId,
    timestamp,
    task,
    steps,
    finalAnswer: finalAnswer || "Autonomous agent could not complete synthesis within budget.",
    toolsSucceeded,
    verificationState: toolsSucceeded > 0 ? "VERIFIED_AUTONOMOUS_REACT" : "PARTIAL_REACT_FALLBACK",
    totalDurationMs: Math.round(performance.now() - tStart),
  };
}

export function formatAutonomousReactReport(res: AutonomousReactAgentResult): string {
  const rows = res.steps.map(
    (s) =>
      `| \`${s.step}\` | \`${s.action}\` | ${s.thought.replace(/\|/g, "/").slice(0, 95)} | **\`${s.status}\`** | \`${s.latencyMs} ms\` |`,
  );

  return [
    `## Noctis Autonomous Multi-Step ReAct Agent (\`NOCTIS-REACT-AGENT-001\`)`,
    `**Audit ID:** \`${res.auditId}\` · **Steps Executed:** \`${res.steps.length}\` · **Verified Tool Calls:** \`${res.toolsSucceeded}\` · **State:** **\`${res.verificationState}\`** · **Total Latency:** \`${res.totalDurationMs} ms\``,
    "",
    `### Autonomous Think → Act → Observe Execution Trace`,
    `| Step | Tool Action | Agent Reasoning | Status | Latency |`,
    `| :--- | :--- | :--- | :--- | :--- |`,
    ...rows,
    "",
    `### Verified Final Synthesis`,
    res.finalAnswer,
  ].join("\n");
}
