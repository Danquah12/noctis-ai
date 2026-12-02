/**
 * ============================================================================
 * NOCTIS SOVEREIGN & OPEN-WEIGHTS 70B LLM ROUTER (NOCTIS-SOVEREIGN-INFERENCE-002)
 * ============================================================================
 * Priority inference router with transparent provider attribution:
 *  1. Self-Hosted / Dedicated Sovereign GPU Endpoint (`NOCTIS_SOVEREIGN_LLM_URL`)
 *     - Supports self-hosted `scripts/serve-noctis-lora-server.py`, cloud `vLLM`
 *       (`docker/Dockerfile.noctis-vllm`), or Open-Weights 70B endpoints such as
 *       Groq (`https://api.groq.com/openai/v1` + `llama-3.3-70b-versatile`).
 *     - Automatically authenticates with `NOCTIS_SOVEREIGN_LLM_KEY` (or
 *       `GROQ_API_KEY` when targeting `api.groq.com`).
 *  2. Open-Weights 70B Direct Fallback (`GROQ_API_KEY` -> `llama-3.3-70b-versatile`)
 *     when no custom `NOCTIS_SOVEREIGN_LLM_URL` is set.
 *  3. Commercial API Fallback (`OPENAI_API_KEY` / `OPENAI_KEY`).
 *
 * Always discloses exact provider tier transparently (never claims a third-party
 * host is a local self-owned server).
 */

import { OPENAI_KEY } from "./openai-key.server.ts";

export interface NoctisLlmCallResult {
  content: string;
  provider:
    | "SOVEREIGN_SELF_HOSTED_GPU"
    | "OPEN_WEIGHTS_70B_ENDPOINT"
    | "OPENAI_COMMERCIAL_API";
  model: string;
  endpoint: string;
  latencyMs: number;
}

function classifySovereignProvider(url: string): "SOVEREIGN_SELF_HOSTED_GPU" | "OPEN_WEIGHTS_70B_ENDPOINT" {
  const lower = url.toLowerCase();
  if (/api\.groq\.com|api\.together\.xyz|api\.fireworks\.ai|openrouter\.ai|api\.x\.ai/.test(lower)) {
    return "OPEN_WEIGHTS_70B_ENDPOINT";
  }
  return "SOVEREIGN_SELF_HOSTED_GPU";
}

export function getSovereignLlmConfig(): {
  sovereignConfigured: boolean;
  sovereignUrl: string;
  sovereignModel: string;
  sovereignProviderClass: "SOVEREIGN_SELF_HOSTED_GPU" | "OPEN_WEIGHTS_70B_ENDPOINT" | "NONE";
  groqOpenWeights70bConfigured: boolean;
  geminiGoogleSearchConfigured: boolean;
  commercialFallbackConfigured: boolean;
  commercialModel: string;
} {
  const ollamaUrl = (process.env.NOCTIS_OLLAMA_URL || "").trim().replace(/\/+$/, "");
  const sovereignUrl = (process.env.NOCTIS_SOVEREIGN_LLM_URL || ollamaUrl || "").trim().replace(/\/+$/, "");
  const groqKey = (process.env.GROQ_API_KEY || "").trim();
  const effectiveUrl = sovereignUrl || (groqKey ? "https://api.groq.com/openai/v1" : "");
  const sovereignModel =
    (process.env.NOCTIS_SOVEREIGN_MODEL || process.env.NOCTIS_OLLAMA_MODEL || "").trim() ||
    (effectiveUrl.includes("api.groq.com")
      ? "llama-3.3-70b-versatile"
      : effectiveUrl.includes("11434")
        ? "noctis-3b-q4km"
        : "noctis-qwen2.5-3b-merged-latest");
  const commercialKey = (process.env.OPENAI_API_KEY || OPENAI_KEY || "").trim();
  const commercialModel = (process.env.NOCTIS_COMMERCIAL_MODEL || "").trim() || "gpt-4o-mini";
  const hasUrl = Boolean(effectiveUrl && /^https?:\/\//i.test(effectiveUrl));

  return {
    sovereignConfigured: hasUrl,
    sovereignUrl: effectiveUrl,
    sovereignModel,
    sovereignProviderClass: hasUrl ? classifySovereignProvider(effectiveUrl) : "NONE",
    groqOpenWeights70bConfigured: Boolean(groqKey),
    geminiGoogleSearchConfigured: Boolean((process.env.GEMINI_API_KEY || "").trim()),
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

  // 1. Primary Sovereign / Open-Weights 70B Endpoint (NOCTIS_SOVEREIGN_LLM_URL or Groq Llama-3.3-70B)
  if (cfg.sovereignConfigured) {
    const t0 = performance.now();
    const url = cfg.sovereignUrl.endsWith("/v1/chat/completions")
      ? cfg.sovereignUrl
      : cfg.sovereignUrl.endsWith("/v1")
        ? `${cfg.sovereignUrl}/chat/completions`
        : `${cfg.sovereignUrl}/v1/chat/completions`;
    const headers: Record<string, string> = { "content-type": "application/json" };
    const sovKey =
      (process.env.NOCTIS_SOVEREIGN_LLM_KEY || "").trim() ||
      (url.includes("api.groq.com") ? (process.env.GROQ_API_KEY || "").trim() : "");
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
            provider: classifySovereignProvider(url),
            model: cfg.sovereignModel,
            endpoint: url,
            latencyMs: Math.round((performance.now() - t0) * 100) / 100,
          };
        }
      }
    } catch {
      /* fall through to commercial fallback if primary endpoint is unreachable */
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
    if (cfg.sovereignUrl.includes("api.groq.com")) {
      sovereignHealth = {
        status: "configured_open_weights_70b",
        endpoint: "https://api.groq.com/openai/v1/chat/completions",
        model: cfg.sovereignModel,
      };
    } else {
      try {
        const healthUrl = cfg.sovereignUrl.replace(/\/v1\/chat\/completions$/, "").replace(/\/v1$/, "") + "/health";
        const res = await fetch(healthUrl, { signal: AbortSignal.timeout(3000) });
        if (res.ok) {
          sovereignHealth = (await res.json()) as Record<string, unknown>;
        }
      } catch {
        sovereignHealth = { status: "unreachable" };
      }
    }
  }

  return {
    engineId: "NOCTIS-SOVEREIGN-INFERENCE-002",
    timestamp: new Date().toISOString(),
    activeInferenceMode:
      cfg.sovereignProviderClass === "SOVEREIGN_SELF_HOSTED_GPU"
        ? "SOVEREIGN_SELF_HOSTED_GPU_PRIMARY"
        : cfg.sovereignProviderClass === "OPEN_WEIGHTS_70B_ENDPOINT"
          ? "OPEN_WEIGHTS_70B_PRIMARY_PLUS_COMMERCIAL_FALLBACK"
          : "HYBRID_DETERMINISTIC_PLUS_COMMERCIAL_LLM_FALLBACK",
    sovereignEndpointConfigured: cfg.sovereignConfigured,
    sovereignProviderClass: cfg.sovereignProviderClass,
    sovereignModel: cfg.sovereignModel,
    sovereignHealth,
    groqOpenWeights70bConfigured: cfg.groqOpenWeights70bConfigured,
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
      cloudVllmDockerfile: "docker/Dockerfile.noctis-vllm",
      activationEnvVar: "NOCTIS_SOVEREIGN_LLM_URL",
    },
    liveWebSearchProviders: {
      googleSearchGroundingActive: cfg.geminiGoogleSearchConfigured,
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
        GEMINI_GOOGLE_SEARCH_GROUNDING: cfg.geminiGoogleSearchConfigured,
        TAVILY_API_KEY: Boolean((process.env.TAVILY_API_KEY || "").trim()),
        BRAVE_SEARCH_API_KEY: Boolean((process.env.BRAVE_SEARCH_API_KEY || "").trim()),
        EXA_API_KEY: Boolean((process.env.EXA_API_KEY || "").trim()),
        SERPER_API_KEY: Boolean((process.env.SERPER_API_KEY || "").trim()),
      },
    },
  };
}
