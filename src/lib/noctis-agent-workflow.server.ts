/**
 * ============================================================================
 * NOCTIS MULTI-AGENT AUTONOMOUS WORKFLOW ORCHESTRATOR (NOCTIS-AGENT-001)
 * ============================================================================
 * Single-command autonomous mission pipeline (`/agent <goal>`):
 *   • Agent 1 — Multi-Hop Live Research (`NOCTIS-DEEP-SEARCH-001`)
 *   • Agent 2 — Firecracker MicroVM Python Quant & PNG Charting (`NOCTIS-CODE-INTERPRETER-001`)
 *   • Agent 3 — 4-Model Frontier Consensus & Disagreement Auditor (`NOCTIS-CONSENSUS-001`)
 *   • Stage 4 — Unified Executive Dossier + Downloadable `.docx` & `.pdf` Package
 *
 * Uses pure relative `.ts` imports so it runs under both Vite SSR and
 * `node --experimental-strip-types --test`.
 */

import crypto from "node:crypto";
import {
  executeMultiHopDeepSearch,
  type DeepSearchResult,
} from "./noctis-deepsearch.server.ts";
import {
  runAutonomousCodeInterpreterLoop,
  persistSandboxOutputFile,
  type CodeInterpreterResult,
  type SandboxExportedFile,
} from "./noctis-code-interpreter.server.ts";
import {
  executeMultiModelConsensus,
  type MultiModelConsensusResult,
} from "./noctis-consensus.server.ts";
import { callNoctisActiveLlm } from "./noctis-sovereign-llm.server.ts";
import { buildDocxBuffer, buildPdfBuffer } from "./noctis-document-forge.ts";

export interface AgentWorkflowStageStatus {
  agent: string;
  engineId: string;
  status: "COMPLETED" | "DEGRADED";
  durationMs: number;
  summary: string;
}

export interface AgentWorkflowResult {
  missionId: string;
  timestamp: string;
  goal: string;
  stages: AgentWorkflowStageStatus[];
  research: DeepSearchResult | null;
  codeQuant: CodeInterpreterResult | null;
  consensus: MultiModelConsensusResult | null;
  executiveSynthesis: string;
  exportedArtifacts: SandboxExportedFile[];
  provenanceSha256: string;
  totalDurationMs: number;
}

export function isMultiAgentWorkflowQuery(prompt: string): boolean {
  const q = String(prompt || "").trim();
  if (!q) return false;
  if (/^\/(?:agent|mission|workflow)\s+\S+/i.test(q)) return true;
  if (
    /\b(?:run\s+(?:the\s+)?multi-?agent\s+(?:workflow|mission|pipeline)\s+(?:on|for)|autonomous\s+multi-?agent\s+(?:report|analysis|mission)\s+(?:on|for))\b/i.test(
      q,
    )
  ) {
    return true;
  }
  return false;
}

export function extractAgentMissionGoal(prompt: string): string {
  return String(prompt || "")
    .replace(/^\/(?:agent|mission|workflow)\s+/i, "")
    .trim();
}

export async function executeMultiAgentWorkflow(
  rawPrompt: string,
  options: { threadKey?: string } = {},
): Promise<AgentWorkflowResult> {
  const t0 = performance.now();
  const timestamp = new Date().toISOString();
  const goal = extractAgentMissionGoal(rawPrompt);
  const missionId = `AGENT-${Date.now()}-${crypto.createHash("sha256").update(goal).digest("hex").slice(0, 8)}`;

  const quantPrompt = [
    `/code Build a concise quantitative Python analysis & visualization supporting this mission: "${goal}".`,
    "Compute concrete benchmark/scenario metrics (e.g., 5-year projection, cost/performance comparison, or sensitivity table) using Python standard library only,",
    "print a clean JSON summary to stdout, save a CSV table (`mission_metrics.csv`), and generate a real PNG chart (`mission_chart.png`) in `os.environ['NOCTIS_OUT_DIR']` using `import noctis_plot`.",
  ].join(" ");

  const consensusPrompt = `Provide a concise, evidence-grounded executive verdict and key risks/trade-offs for this mission (max 140 words): ${goal}`;

  // Execute all 3 specialist agents in parallel for maximum throughput
  const [researchRes, codeRes, consensusRes] = await Promise.all([
    executeMultiHopDeepSearch(`/deepsearch ${goal}`).catch(() => null),
    runAutonomousCodeInterpreterLoop(quantPrompt, {
      threadKey: options.threadKey ? `agent-${options.threadKey}` : undefined,
      maxAttempts: 2,
    }).catch(() => null),
    executeMultiModelConsensus(`/consensus ${consensusPrompt}`).catch(() => null),
  ]);

  const stages: AgentWorkflowStageStatus[] = [
    {
      agent: "Agent 1 · Multi-Hop Research",
      engineId: "NOCTIS-DEEP-SEARCH-001",
      status: researchRes && researchRes.sources.length > 0 ? "COMPLETED" : "DEGRADED",
      durationMs: researchRes?.durationMs ?? 0,
      summary: researchRes
        ? `${researchRes.subQueries.length} sub-queries · ${researchRes.sources.length} live sources · ${researchRes.pagesReadCount} pages read`
        : "Research stage unavailable",
    },
    {
      agent: "Agent 2 · Firecracker Python Quant",
      engineId: "NOCTIS-CODE-INTERPRETER-001",
      status: codeRes && codeRes.finalExitCode === 0 ? "COMPLETED" : "DEGRADED",
      durationMs: codeRes?.totalDurationMs ?? 0,
      summary: codeRes
        ? `${codeRes.runtimeTier} · exit=${codeRes.finalExitCode} · ${codeRes.exportedFiles.length} artifact(s)`
        : "Code sandbox stage unavailable",
    },
    {
      agent: "Agent 3 · 4-Model Consensus Auditor",
      engineId: "NOCTIS-CONSENSUS-001",
      status: consensusRes && consensusRes.modelsResponded >= 2 ? "COMPLETED" : "DEGRADED",
      durationMs: consensusRes?.totalDurationMs ?? 0,
      summary: consensusRes
        ? `${consensusRes.modelsResponded}/${consensusRes.modelsAttempted} models · ${consensusRes.agreementLevel}`
        : "Consensus stage unavailable",
    },
  ];

  // Stage 4: Executive Synthesis combining Research + Quantitative Python + 4-Model Consensus
  const synthesisInput = [
    `MISSION GOAL: ${goal}`,
    researchRes
      ? `\n--- AGENT 1 (LIVE RESEARCH) ---\n${researchRes.executiveBriefMarkdown.slice(0, 2200)}`
      : "",
    codeRes
      ? `\n--- AGENT 2 (FIRECRACKER PYTHON QUANT OUTPUT) ---\n${(codeRes.finalStdout || "(no stdout)").slice(0, 1200)}`
      : "",
    consensusRes
      ? `\n--- AGENT 3 (4-MODEL CONSENSUS VERDICT · ${consensusRes.modelsResponded}/${consensusRes.modelsAttempted}) ---\n${String(consensusRes.consensusSynthesis || "").slice(0, 1400)}`
      : "",
  ].join("\n");

  const synthLlm = await callNoctisActiveLlm(
    "You are Noctis's Chief Mission Synthesizer. Combine Agent 1 (Live Research), Agent 2 (Quantitative Python Sandbox), and Agent 3 (4-Model Frontier Consensus) into a sharp, board-ready executive synthesis with 3 sections: `### Executive Recommendation`, `### Cross-Agent Verification (Research × Quant × Consensus)`, and `### Actionable 30-60-90 Day Execution Plan`. Preserve exact numbers from Agent 2 and never fabricate statistics.",
    synthesisInput,
    { temperature: 0.15, maxTokens: 900, timeoutMs: 14_000 },
  );

  const executiveSynthesis =
    synthLlm?.content?.trim() ||
    [
      `### Executive Recommendation`,
      `Completed 3-agent autonomous mission analysis for **${goal}**.`,
      consensusRes?.consensusSynthesis || "",
      String(researchRes?.executiveBriefMarkdown || "").slice(0, 800),
    ]
      .filter(Boolean)
      .join("\n\n");

  // Collect sandbox artifacts (PNG charts + CSVs from Agent 2) + forge unified Mission DOCX & PDF
  const exportedArtifacts: SandboxExportedFile[] = [];
  if (codeRes?.exportedFiles?.length) {
    exportedArtifacts.push(...codeRes.exportedFiles);
  }

  const slug = goal
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 36) || "mission";

  const plainLines = [
    `Mission ID: ${missionId}`,
    `Generated: ${timestamp}`,
    `Goal: ${goal}`,
    `Agents Executed: ${stages.map((s) => `${s.agent} (${s.status})`).join(" | ")}`,
    "",
    ...executiveSynthesis
      .replace(/[#*`]/g, "")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean),
    "",
    "Verified Live Sources:",
    ...(researchRes?.sources || []).map((s, i) => `[${i + 1}] ${s.title} — ${s.url}`),
  ];

  try {
    const [docxBuf, pdfBuf] = await Promise.all([
      Promise.resolve(
        buildDocxBuffer({
          title: `Noctis Multi-Agent Mission Brief: ${goal.slice(0, 72)}`,
          subtitle: `Mission ID: ${missionId} | ${stages.filter((s) => s.status === "COMPLETED").length}/3 Agents Completed`,
          paragraphs: plainLines.slice(0, 80),
        }),
      ),
      Promise.resolve(
        buildPdfBuffer({
          title: `Noctis Multi-Agent Mission Brief: ${goal.slice(0, 64)}`,
          lines: plainLines.slice(0, 90),
        }),
      ),
    ]);

    const [savedDocx, savedPdf] = await Promise.all([
      persistSandboxOutputFile(missionId, `noctis-agent-${slug}.docx`, docxBuf),
      persistSandboxOutputFile(missionId, `noctis-agent-${slug}.pdf`, pdfBuf),
    ]);
    exportedArtifacts.push(savedDocx, savedPdf);
  } catch {
    /* non-fatal if document forge fails */
  }

  const provenanceSha256 = crypto
    .createHash("sha256")
    .update(JSON.stringify({ missionId, goal, stages, artifacts: exportedArtifacts.map((f) => f.sha256) }))
    .digest("hex");

  return {
    missionId,
    timestamp,
    goal,
    stages,
    research: researchRes,
    codeQuant: codeRes,
    consensus: consensusRes,
    executiveSynthesis,
    exportedArtifacts,
    provenanceSha256,
    totalDurationMs: Math.round((performance.now() - t0) * 100) / 100,
  };
}

export function formatMultiAgentWorkflowReport(res: AgentWorkflowResult): string {
  const completedCount = res.stages.filter((s) => s.status === "COMPLETED").length;

  const stageRows = res.stages
    .map(
      (s) =>
        `| **${s.agent}** | \`${s.engineId}\` | \`${s.status}\` | \`${s.durationMs.toFixed(0)} ms\` | ${s.summary} |`,
    )
    .join("\n");

  const artifactSection =
    res.exportedArtifacts.length > 0
      ? [
          `### Mission Deliverables & Sandbox Artifacts (\`${res.exportedArtifacts.length}\` Verified Files)`,
          `| Deliverable | MIME Type | Size | Download |`,
          `| :--- | :--- | :--- | :--- |`,
          ...res.exportedArtifacts.map(
            (f) =>
              `| \`${f.filename}\` | \`${f.mimeType}\` | \`${f.bytes.toLocaleString()} B\` | [Download ${f.filename}](${f.downloadUrl}) |`,
          ),
        ].join("\n")
      : "";

  const quantSection =
    res.codeQuant?.finalStdout
      ? [
          `### Agent 2 · Firecracker Quantitative Execution Output`,
          "```text",
          res.codeQuant.finalStdout.slice(0, 1400),
          "```",
        ].join("\n")
      : "";

  const consensusSection =
    res.consensus
      ? [
          `### Agent 3 · 4-Model Frontier Consensus Audit (\`${res.consensus.modelsResponded}/${res.consensus.modelsAttempted}\` · \`${res.consensus.agreementLevel}\`)`,
          `| Model Family | Model ID | Status | Latency |`,
          `| :--- | :--- | :--- | :--- |`,
          ...(res.consensus.votes || []).map(
            (e) => `| **${e.family}** | \`${e.modelId}\` | \`${e.status}\` | \`${e.latencyMs.toFixed(0)} ms\` |`,
          ),
        ].join("\n")
      : "";

  const sourcesSection =
    res.research?.sources?.length
      ? [
          `### Agent 1 · Verified Live Sources (\`${res.research.sources.length}\`)`,
          ...res.research.sources
            .slice(0, 8)
            .map((s, i) => `${i + 1}. [${s.title}](${s.url}) — *${s.engine}*`),
        ].join("\n")
      : "";

  return [
    `## Noctis Multi-Agent Autonomous Mission Report (\`NOCTIS-AGENT-001\`)`,
    `**Mission ID:** \`${res.missionId}\` · **Stages Completed:** \`${completedCount}/3\` · **Total Wall-Clock Latency:** \`${res.totalDurationMs} ms\` · **Provenance SHA-256:** \`${res.provenanceSha256.slice(0, 20)}...\``,
    "",
    `### Autonomous Agent Pipeline Trace`,
    `| Agent Specialist | Engine ID | Status | Latency | Execution Summary |`,
    `| :--- | :--- | :--- | :--- | :--- |`,
    stageRows,
    "",
    res.executiveSynthesis,
    "",
    artifactSection,
    "",
    quantSection,
    "",
    consensusSection,
    "",
    sourcesSection,
  ]
    .filter((block) => block !== undefined)
    .join("\n");
}
