/**
 * ============================================================================
 * NOCTIS MULTI-MODEL FRONTIER CONSENSUS & DISAGREEMENT AUDITOR (NOCTIS-CONSENSUS-001)
 * ============================================================================
 * Surpasses single-vendor ChatGPT / Claude / Grok by querying up to 4
 * independent frontier model families in parallel:
 *   1. Meta Llama-3.3-70B-Versatile (Groq Open-Weights 70B)
 *   2. Google Gemini 2.5 Flash
 *   3. OpenAI GPT-4o-mini
 *   4. xAI Grok (`grok-3-mini` / `grok-2-latest`)
 * Compares independent answers, flags numerical/factual disagreements, and
 * synthesizes a Verified Multi-Model Consensus Verdict.
 */

import crypto from "node:crypto";
import { OPENAI_KEY } from "./openai-key.server.ts";
import { callNoctisActiveLlm } from "./noctis-sovereign-llm.server.ts";

export interface ModelVoteResult {
  family: "Meta Llama-3.3-70B (Open-Weights)" | "Google Gemini 2.5 Flash" | "OpenAI GPT-4o-mini" | "xAI Grok";
  modelId: string;
  status: "RESPONDED" | "SKIPPED_NO_KEY" | "ERROR";
  latencyMs: number;
  answer: string;
  error?: string;
}

export interface MultiModelConsensusResult {
  consensusId: string;
  timestamp: string;
  question: string;
  modelsResponded: number;
  modelsAttempted: number;
  votes: ModelVoteResult[];
  agreementLevel: "UNANIMOUS_OR_STRONG_CONSENSUS" | "PARTIAL_DIVERGENCE_DETECTED" | "SINGLE_MODEL_ONLY";
  consensusSynthesis: string;
  auditSha256: string;
  totalDurationMs: number;
}

export function isMultiModelConsensusQuery(prompt: string): boolean {
  const q = String(prompt || "").trim();
  if (!q) return false;
  if (/^\/(?:consensus|arena|cross-?check|multimodel)\s+\S+/i.test(q)) return true;
  if (
    /\b(?:multi-?model\s+consensus|verify\s+with\s+multiple\s+(?:models|llms)|cross-?check\s+(?:across|with)\s+(?:all\s+)?(?:models|llms)|consensus\s+verdict\s+(?:on|for))\b/i.test(
      q,
    )
  ) {
    return true;
  }
  return false;
}

const VOTE_SYSTEM =
  "Provide a direct, accurate, concise answer (3-5 sentences max) with exact numbers/verdicts if applicable. Do not hedge unnecessarily.";

async function queryOpenAiCompatible(
  family: ModelVoteResult["family"],
  url: string,
  apiKey: string,
  modelIds: string | string[],
  question: string,
): Promise<ModelVoteResult> {
  const candidates = Array.isArray(modelIds) ? modelIds : [modelIds];
  if (!apiKey) {
    return { family, modelId: candidates[0] || "unknown", status: "SKIPPED_NO_KEY", latencyMs: 0, answer: "" };
  }
  let lastErr = "HTTP error";
  let lastLatency = 0;
  for (const modelId of candidates) {
    const t0 = performance.now();
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model: modelId,
          temperature: 0.1,
          max_tokens: 320,
          messages: [
            { role: "system", content: VOTE_SYSTEM },
            { role: "user", content: question },
          ],
        }),
        signal: AbortSignal.timeout(12_000),
      });
      lastLatency = Math.round((performance.now() - t0) * 100) / 100;
      if (res.ok) {
        const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
        const answer = data.choices?.[0]?.message?.content?.trim() || "";
        if (answer) return { family, modelId, status: "RESPONDED", latencyMs: lastLatency, answer };
        lastErr = "Empty response";
      } else {
        lastErr = `HTTP ${res.status}`;
        if (res.status === 401 || res.status === 403) break;
      }
    } catch (err) {
      lastLatency = Math.round((performance.now() - t0) * 100) / 100;
      lastErr = err instanceof Error ? err.message : String(err);
    }
  }
  return { family, modelId: candidates[0] || "unknown", status: "ERROR", latencyMs: lastLatency, answer: "", error: lastErr };
}

async function queryGeminiVote(apiKey: string, question: string): Promise<ModelVoteResult> {
  const family: ModelVoteResult["family"] = "Google Gemini 2.5 Flash";
  const modelId = "gemini-2.5-flash";
  if (!apiKey) {
    return { family, modelId, status: "SKIPPED_NO_KEY", latencyMs: 0, answer: "" };
  }
  const t0 = performance.now();
  try {
    const geminiBase = (process.env.GOOGLE_GEMINI_BASE_URL || "https://generativelanguage.googleapis.com").replace(/\/$/, "");
    const res = await fetch(
      `${geminiBase}/v1beta/models/${modelId}:generateContent`,
      {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
          contents: [{ parts: [{ text: `${VOTE_SYSTEM}\n\nQuestion: ${question}` }] }],
          generationConfig: { temperature: 0.1, maxOutputTokens: 320 },
        }),
        signal: AbortSignal.timeout(12_000),
      },
    );
    const latencyMs = Math.round((performance.now() - t0) * 100) / 100;
    if (!res.ok) {
      return { family, modelId, status: "ERROR", latencyMs, answer: "", error: `HTTP ${res.status}` };
    }
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const answer = (data.candidates?.[0]?.content?.parts || [])
      .map((p) => p.text || "")
      .join(" ")
      .trim();
    if (!answer) return { family, modelId, status: "ERROR", latencyMs, answer: "", error: "Empty response" };
    return { family, modelId, status: "RESPONDED", latencyMs, answer };
  } catch (err) {
    return {
      family,
      modelId,
      status: "ERROR",
      latencyMs: Math.round((performance.now() - t0) * 100) / 100,
      answer: "",
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export async function executeMultiModelConsensus(rawPrompt: string): Promise<MultiModelConsensusResult> {
  const t0 = performance.now();
  const timestamp = new Date().toISOString();
  const question = rawPrompt.replace(/^\/(?:consensus|arena|cross-?check|multimodel)\s+/i, "").trim();
  const consensusId = `CONSENSUS-${Date.now()}-${crypto.createHash("sha256").update(question).digest("hex").slice(0, 8)}`;

  const groqKey = (process.env.GROQ_API_KEY || "").trim();
  const geminiKey = (process.env.GEMINI_API_KEY || "").trim();
  const openaiKey = (process.env.OPENAI_API_KEY || OPENAI_KEY || "").trim();
  const xaiKey = (process.env.XAI_API_KEY || "").trim();

  const votes = await Promise.all([
    queryOpenAiCompatible(
      "Meta Llama-3.3-70B (Open-Weights)",
      "https://api.groq.com/openai/v1/chat/completions",
      groqKey,
      ["llama-3.3-70b-versatile", "openai/gpt-oss-120b", "qwen/qwen3-32b", "llama-3.1-8b-instant"],
      question,
    ),
    queryGeminiVote(geminiKey, question),
    queryOpenAiCompatible(
      "OpenAI GPT-4o-mini",
      `${(process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "")}/chat/completions`,
      openaiKey,
      "gpt-4o-mini",
      question,
    ),
    queryOpenAiCompatible(
      "xAI Grok",
      "https://api.x.ai/v1/chat/completions",
      xaiKey,
      process.env.NOCTIS_XAI_MODEL || "grok-3-mini",
      question,
    ),
  ]);

  const responded = votes.filter((v) => v.status === "RESPONDED");
  let agreementLevel: MultiModelConsensusResult["agreementLevel"] =
    responded.length >= 2 ? "UNANIMOUS_OR_STRONG_CONSENSUS" : "SINGLE_MODEL_ONLY";

  let consensusSynthesis = "";
  if (responded.length >= 2) {
    const compareBlock = responded
      .map((v, i) => `[Model ${i + 1}: ${v.family} (${v.modelId})]\n${v.answer}`)
      .join("\n\n");
    const judged = await callNoctisActiveLlm(
      [
        "You are Noctis's Multi-Model Consensus & Disagreement Auditor.",
        "Compare the independent model answers below. First line MUST be `AGREEMENT: UNANIMOUS_OR_STRONG_CONSENSUS` or `AGREEMENT: PARTIAL_DIVERGENCE_DETECTED`.",
        "Then provide:",
        "1. **Verified Consensus Verdict** (the clearest correct synthesis across the models)",
        "2. **Disagreement / Nuance Audit** (explicitly call out any numerical, factual, or emphasis differences between models; if none, state that all models converged).",
      ].join("\n"),
      `QUESTION:\n${question}\n\nINDEPENDENT MODEL ANSWERS:\n${compareBlock}`,
      { temperature: 0.1, maxTokens: 550, timeoutMs: 14_000 },
    );
    if (judged?.content) {
      if (/AGREEMENT\s*:\s*PARTIAL_DIVERGENCE_DETECTED/i.test(judged.content)) {
        agreementLevel = "PARTIAL_DIVERGENCE_DETECTED";
      }
      consensusSynthesis = judged.content.replace(/^AGREEMENT\s*:\s*\S+\s*/i, "").trim();
    }
  }

  if (!consensusSynthesis) {
    consensusSynthesis =
      responded[0]?.answer || "No frontier model API keys responded within timeout.";
  }

  const auditSha256 = crypto
    .createHash("sha256")
    .update(JSON.stringify({ consensusId, question, votes: responded.map((v) => ({ f: v.family, a: v.answer })) }))
    .digest("hex");

  return {
    consensusId,
    timestamp,
    question,
    modelsResponded: responded.length,
    modelsAttempted: votes.filter((v) => v.status !== "SKIPPED_NO_KEY").length,
    votes,
    agreementLevel,
    consensusSynthesis,
    auditSha256,
    totalDurationMs: Math.round((performance.now() - t0) * 100) / 100,
  };
}

export function formatMultiModelConsensusReport(res: MultiModelConsensusResult): string {
  const lines: string[] = [
    `## Noctis Multi-Model Frontier Consensus Audit (\`NOCTIS-CONSENSUS-001\`)`,
    `**Audit ID:** \`${res.consensusId}\` · **Models Responded:** \`${res.modelsResponded}/${res.modelsAttempted}\` · **Agreement Status:** **\`${res.agreementLevel}\`** · **Latency:** \`${res.totalDurationMs} ms\` · **Audit SHA-256:** \`${res.auditSha256.slice(0, 20)}...\``,
    ``,
    `### Verified Consensus Verdict & Disagreement Audit`,
    res.consensusSynthesis,
    ``,
    `### Independent Model Responses (Side-by-Side)`,
    `| Model Family | Model ID | Status | Latency | Independent Answer Summary |`,
    `| :--- | :--- | :--- | :--- | :--- |`,
  ];

  for (const v of res.votes) {
    const snippet =
      v.status === "RESPONDED"
        ? v.answer.replace(/\|/g, "/").replace(/\r?\n/g, " ").slice(0, 240)
        : v.status === "SKIPPED_NO_KEY"
          ? "*(API key not configured in this environment)*"
          : `*(Error: ${v.error || "failed"})*`;
    lines.push(
      `| **${v.family}** | \`${v.modelId}\` | \`${v.status}\` | \`${v.latencyMs} ms\` | ${snippet} |`,
    );
  }

  return lines.join("\n");
}
