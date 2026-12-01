/**
 * ============================================================================
 * NOCTIS SOVEREIGN LLM ROUTER & PROVIDER TELEMETRY (NOCTIS-SOVEREIGN-INFERENCE-001)
 * ============================================================================
 * Routes LLM inference requests transparently:
 *  1. Primary Sovereign Tier (when `NOCTIS_SOVEREIGN_LLM_URL` is configured):
 *     Calls Noctis's self-hosted GPU OpenAI-compatible LoRA/vLLM server
 *     (`scripts/serve-noctis-lora-server.py` or vLLM/TGI on cloud GPU) with
 *     zero external commercial LLM API dependency.
 *  2. Commercial Hybrid Fallback (default on Vercel when no GPU host URL is set):
 *     Calls OpenAI API transparently and reports exact provider attribution.
 */

import { OPENAI_KEY } from "./openai-key.server.ts";

export interface NoctisLlmCallResult {
  content: string;
  provider: "SOVEREIGN_SELF_HOSTED_GPU" | "OPENAI_COMMERCIAL_API";
  model: string;
  endpoint: string;
  latencyMs: number;
}

export function getSovereignLlmConfig(): {
  sovereignConfigured: boolean;
  sovereignUrl: string;
  sovereignModel: string;
  commercialFallbackConfigured: boolean;
  commercialModel: string;
} {
  const sovereignUrl = (process.env.NOCTIS_SOVEREIGN_LLM_URL || "").trim().replace(/\/+$/, "");
  const sovereignModel =
    (process.env.NOCTIS_SOVEREIGN_MODEL || "").trim() || "noctis-qwen2.5-0.5b-lora-sft-dpo";
  const commercialKey = (process.env.OPENAI_API_KEY || OPENAI_KEY || "").trim();
  const commercialModel = (process.env.NOCTIS_COMMERCIAL_MODEL || "").trim() || "gpt-4o-mini";
  return {
    sovereignConfigured: Boolean(sovereignUrl && /^https?:\/\//i.test(sovereignUrl)),
    sovereignUrl,
    sovereignModel,
    commercialFallbackConfigured: Boolean(commercialKey),
    commercialModel,
  };
}

export async function callNoctisActiveLlm(
  systemPrompt: string,
  userPrompt: string,
  opts: { temperature?: number; maxTokens?: number; timeoutMs?: number; modelOverride?: string } = {},
): Promise<NoctisLlmCallResult | null> {
  const cfg = getSovereignLlmConfig();
  const temperature = opts.temperature ?? 0.15;
  const maxTokens = opts.maxTokens ?? 900;
  const timeoutMs = opts.timeoutMs ?? 15_000;

  // 1. Sovereign Self-Hosted GPU LoRA / vLLM Endpoint (Zero External Commercial API)
  if (cfg.sovereignConfigured) {
    const t0 = performance.now();
    const url = cfg.sovereignUrl.endsWith("/v1/chat/completions")
      ? cfg.sovereignUrl
      : `${cfg.sovereignUrl}/v1/chat/completions`;
    const headers: Record<string, string> = { "content-type": "application/json" };
    const sovKey = (process.env.NOCTIS_SOVEREIGN_LLM_KEY || "").trim();
    if (sovKey) headers.authorization = `Bearer ${sovKey}`;
    try {
      const res = await fetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify({
          model: cfg.sovereignModel,
          temperature,
          max_tokens: maxTokens,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
        }),
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const content = data.choices?.[0]?.message?.content?.trim();
        if (content) {
          return {
            content,
            provider: "SOVEREIGN_SELF_HOSTED_GPU",
            model: cfg.sovereignModel,
            endpoint: url,
            latencyMs: Math.round((performance.now() - t0) * 100) / 100,
          };
        }
      }
    } catch {
      /* fall through to commercial fallback if sovereign GPU host is unreachable */
    }
  }

  // 2. Commercial API Fallback (Explicitly Disclosed)
  const apiKey = (process.env.OPENAI_API_KEY || OPENAI_KEY || "").trim();
  if (!apiKey) return null;
  const t0 = performance.now();
  const model = opts.modelOverride || cfg.commercialModel;
  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature,
        max_tokens: maxTokens,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    const content = data.choices?.[0]?.message?.content?.trim();
    if (!content) return null;
    return {
      content,
      provider: "OPENAI_COMMERCIAL_API",
      model,
      endpoint: "https://api.openai.com/v1/chat/completions",
      latencyMs: Math.round((performance.now() - t0) * 100) / 100,
    };
  } catch {
    return null;
  }
}

export async function getNoctisSovereignStatus(): Promise<Record<string, unknown>> {
  const cfg = getSovereignLlmConfig();
  let sovereignHealth: Record<string, unknown> | null = null;

  if (cfg.sovereignConfigured) {
    try {
      const healthUrl = cfg.sovereignUrl.replace(/\/v1\/chat\/completions$/, "") + "/health";
      const res = await fetch(healthUrl, { signal: AbortSignal.timeout(3000) });
      if (res.ok) {
        sovereignHealth = (await res.json()) as Record<string, unknown>;
      }
    } catch {
      sovereignHealth = { status: "unreachable" };
    }
  }

  return {
    engineId: "NOCTIS-SOVEREIGN-INFERENCE-001",
    timestamp: new Date().toISOString(),
    activeInferenceMode: cfg.sovereignConfigured
      ? "SOVEREIGN_SELF_HOSTED_GPU_PRIMARY"
      : "HYBRID_DETERMINISTIC_PLUS_COMMERCIAL_LLM_FALLBACK",
    sovereignEndpointConfigured: cfg.sovereignConfigured,
    sovereignModel: cfg.sovereignModel,
    sovereignHealth,
    commercialFallbackConfigured: cfg.commercialFallbackConfigured,
    commercialModel: cfg.commercialModel,
    trainedLoraAdapterRecord: {
      baseModel: "Qwen/Qwen2.5-0.5B-Instruct",
      loraRank: 16,
      trainableParameters: 2_162_688,
      gpuTrainedOn: "NVIDIA GeForce RTX 2060 (CUDA 12.6)",
      cumulativeRealGradientUpdates: 186,
      heldOutSftLossDelta: -0.0461,
      heldOutDpoPreferenceAccuracyPct: 100.0,
      heldOutDpoMarginDelta: 1.8552,
      adapterArtifactSha256: "6810b8585ebbff9a5234d34b702b432ff72cba2a7b8477ea9a6893dbe3d50ba3",
      serverScript: "scripts/serve-noctis-lora-server.py",
      activationEnvVar: "NOCTIS_SOVEREIGN_LLM_URL",
    },
    liveWebSearchProviders: {
      zeroKeyAlwaysActive: [
        "wikipedia-api",
        "crossref-doi",
        "arxiv-api",
        "pubmed-ncbi",
        "ddg-html",
        "hn-algolia",
        "cisa-kev",
        "first-epss",
        "nvd-circl",
        "us-dot-nhtsa-recalls",
      ],
      optionalCommercialKeysConfigured: {
        TAVILY_API_KEY: Boolean((process.env.TAVILY_API_KEY || "").trim()),
        BRAVE_SEARCH_API_KEY: Boolean((process.env.BRAVE_SEARCH_API_KEY || "").trim()),
        EXA_API_KEY: Boolean((process.env.EXA_API_KEY || "").trim()),
        SERPER_API_KEY: Boolean((process.env.SERPER_API_KEY || "").trim()),
      },
    },
  };
}
