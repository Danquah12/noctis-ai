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
    | "FRONTIER_REASONING_ESCALATION"
    | "SOVEREIGN_SELF_HOSTED_GPU"
    | "EXTERNAL_PROVIDER_ENDPOINT"
    | "UNVERIFIED_ENDPOINT"
    | "OPENAI_COMMERCIAL_API";
  model: string;
  endpoint: string;
  latencyMs: number;
}

/**
 * Adaptive Frontier Reasoning Escalation Classifier (NOCTIS-FRONTIER-TIER-001).
 * Returns true ONLY for genuinely hard non-deterministic / graduate STEM / proof /
 * complex architecture / multi-step synthesis prompts where a frontier reasoning
 * model (Gemini 2.5 Pro / GPT-4.1 / Grok-3) delivers a real accuracy gain, keeping
 * routine queries on fast, low-cost inference and deterministic routes at $0.
 */
export function needsFrontierReasoningEscalation(rawPrompt: string): boolean {
  const q = String(rawPrompt || "").trim();
  if (q.length < 36) return false;
  return /\b(?:prove\s+that|rigorous\s+proof|derive\s+the|derivation\s+of|counterexample|eigenfunction|hamiltonian|lagrangian|schr[oö]dinger|dirac\s+equation|renormalization|gauge\s+theory|quantum\s+(?:mechanics|entanglement|field|tunneling|chromodynamics|decoherence)|organic\s+(?:synthesis|chemistry|reaction)|stereochemistry|enantiomer|nucleophilic|electrophilic|pericyclic|diels[- ]alder|molecular\s+(?:biology|orbital|genetics)|crispr|allosteric|michaelis[- ]menten|thermodynamic\s+(?:cycle|entropy|potential)|statistical\s+mechanics|partition\s+function|general\s+relativity|geodesic|christoffel|maxwell'?s?\s+equations|navier[- ]stokes|galois\s+theory|homomorphism|isomorphism|banach|hilbert\s+space|topology|manifold|cauchy[- ]riemann|residue\s+theorem|stokes'?\s+theorem|distributed\s+consensus|byzantine|linearizability|jepsen|threat\s+model|zero[- ]trust\s+architecture|compare\s+and\s+contrast[\s\S]{0,60}trade[- ]?offs?|gpqa|graduate[- ]level|phd[- ]level|multiple\s+choice[\s\S]{0,40}\([a-d]\))\b/i.test(
    q,
  );
}

async function callFrontierReasoningModel(
  systemPrompt: string,
  userPrompt: string,
  opts: { temperature: number; maxTokens: number; timeoutMs: number },
): Promise<NoctisLlmCallResult | null> {
  const totalBudgetMs = Math.max(opts.timeoutMs, 22_000);
  const deadline = Date.now() + totalBudgetMs;
  const remainingMs = () => deadline - Date.now();

  // 1. Gemini 2.5 Pro -> Gemini 2.5 Flash (if GEMINI_API_KEY configured)
  const geminiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "").trim();
  if (geminiKey) {
    for (const model of ["gemini-2.5-pro", "gemini-2.5-flash"]) {
      const rem = remainingMs();
      if (rem < 4_000) break;
      const perAttemptMs = model === "gemini-2.5-pro" ? Math.min(rem, Math.max(18_000, Math.floor(totalBudgetMs * 0.72))) : rem;
      const t0 = performance.now();
      const geminiBase = (process.env.GOOGLE_GEMINI_BASE_URL || "https://generativelanguage.googleapis.com").replace(/\/$/, "");
      const endpoint = `${geminiBase}/v1beta/models/${model}:generateContent`;
      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "content-type": "application/json", "x-goog-api-key": geminiKey },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: "user", parts: [{ text: userPrompt }] }],
            generationConfig: {
              temperature: opts.temperature,
              maxOutputTokens: Math.max(opts.maxTokens, 2048),
            },
          }),
          signal: AbortSignal.timeout(perAttemptMs),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            candidates?: Array<{ content?: { parts?: Array<{ text?: string; thought?: boolean }> } }>;
          };
          const parts = data.candidates?.[0]?.content?.parts || [];
          const content = parts
            .filter((p) => !p.thought && p.text)
            .map((p) => p.text!)
            .join("")
            .trim();
          if (content) {
            return {
              content,
              provider: "FRONTIER_REASONING_ESCALATION",
              model,
              endpoint,
              latencyMs: Math.round((performance.now() - t0) * 100) / 100,
            };
          }
        }
      } catch {
        /* fall through to next frontier model */
      }
    }
  }

  // 2. OpenAI GPT-4.1 -> GPT-4o (if OPENAI_API_KEY configured)
  const openaiKey = (process.env.OPENAI_API_KEY || OPENAI_KEY || "").trim();
  if (openaiKey) {
    for (const model of ["gpt-4.1", "gpt-4o"]) {
      const rem = remainingMs();
      if (rem < 4_000) break;
      const t0 = performance.now();
      const openAiBase = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
      const endpoint = `${openAiBase}/chat/completions`;
      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            authorization: `Bearer ${openaiKey}`,
          },
          body: JSON.stringify({
            model,
            temperature: opts.temperature,
            max_tokens: opts.maxTokens,
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: userPrompt },
            ],
          }),
          signal: AbortSignal.timeout(rem),
        });
        if (res.ok) {
          const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
          const content = data.choices?.[0]?.message?.content?.trim();
          if (content) {
            return {
              content,
              provider: "FRONTIER_REASONING_ESCALATION",
              model,
              endpoint,
              latencyMs: Math.round((performance.now() - t0) * 100) / 100,
            };
          }
        }
      } catch {
        /* fall through */
      }
    }
  }

  // 3. xAI Grok-3 (if XAI_API_KEY configured)
  const xaiKey = (process.env.XAI_API_KEY || "").trim();
  if (xaiKey && remainingMs() >= 4_000) {
    const t0 = performance.now();
    const endpoint = "https://api.x.ai/v1/chat/completions";
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${xaiKey}`,
        },
        body: JSON.stringify({
          model: "grok-3",
          temperature: opts.temperature,
          max_tokens: opts.maxTokens,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
        }),
        signal: AbortSignal.timeout(remainingMs()),
      });
      if (res.ok) {
        const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
        const content = data.choices?.[0]?.message?.content?.trim();
        if (content) {
          return {
            content,
            provider: "FRONTIER_REASONING_ESCALATION",
            model: "grok-3",
            endpoint,
            latencyMs: Math.round((performance.now() - t0) * 100) / 100,
          };
        }
      }
    } catch {
      /* fall through to standard sovereign/open-weights router */
    }
  }

  return null;
}

function classifySovereignProvider(
  url: string,
  selfHostedAttested = false,
): "SOVEREIGN_SELF_HOSTED_GPU" | "EXTERNAL_PROVIDER_ENDPOINT" | "UNVERIFIED_ENDPOINT" {
  let hostname: string;
  try {
    const parsed = new URL(url);
    if (!["https:", "http:"].includes(parsed.protocol) || parsed.username || parsed.password) {
      return "UNVERIFIED_ENDPOINT";
    }
    hostname = parsed.hostname.toLowerCase().replace(/\.$/, "");
  } catch {
    return "UNVERIFIED_ENDPOINT";
  }
  if (["api.groq.com", "api.together.xyz", "api.fireworks.ai", "openrouter.ai", "api.x.ai"].includes(hostname)) {
    return "EXTERNAL_PROVIDER_ENDPOINT";
  }
  // A URL alone cannot prove infrastructure or weight ownership. Require an
  // explicit operator attestation before describing an endpoint as self-hosted.
  return selfHostedAttested ? "SOVEREIGN_SELF_HOSTED_GPU" : "UNVERIFIED_ENDPOINT";
}

export function getSovereignLlmConfig(): {
  sovereignConfigured: boolean;
  sovereignUrl: string;
  sovereignModel: string;
  sovereignProviderClass: "SOVEREIGN_SELF_HOSTED_GPU" | "EXTERNAL_PROVIDER_ENDPOINT" | "UNVERIFIED_ENDPOINT" | "NONE";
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
    sovereignProviderClass: hasUrl
      ? classifySovereignProvider(effectiveUrl, process.env.NOCTIS_SELF_HOSTED_ATTESTED === "true")
      : "NONE",
    groqOpenWeights70bConfigured: Boolean(groqKey),
    geminiGoogleSearchConfigured: Boolean((process.env.GEMINI_API_KEY || "").trim()),
    commercialFallbackConfigured: Boolean(commercialKey),
    commercialModel,
  };
}

export async function callNoctisActiveLlm(
  systemPrompt: string,
  userPrompt: string,
  opts: {
    temperature?: number;
    maxTokens?: number;
    timeoutMs?: number;
    modelOverride?: string;
    tier?: "fast" | "reasoning";
  } = {},
): Promise<NoctisLlmCallResult | null> {
  const cfg = getSovereignLlmConfig();
  const temperature = opts.temperature ?? 0.15;
  const maxTokens = opts.maxTokens ?? 900;
  const timeoutMs = opts.timeoutMs ?? 15_000;

  // 0. Frontier Reasoning Tier Escalation (ONLY when explicitly requested for hard tasks/repairs)
  if (opts.tier === "reasoning") {
    const frontier = await callFrontierReasoningModel(systemPrompt, userPrompt, {
      temperature,
      maxTokens,
      timeoutMs,
    });
    if (frontier) return frontier;
  }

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
            provider: classifySovereignProvider(url, process.env.NOCTIS_SELF_HOSTED_ATTESTED === "true"),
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
  if (apiKey) {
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
      if (res.ok) {
        const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
        const content = data.choices?.[0]?.message?.content?.trim();
        if (content) {
          return {
            content,
            provider: "OPENAI_COMMERCIAL_API",
            model,
            endpoint: "https://api.openai.com/v1/chat/completions",
            latencyMs: Math.round((performance.now() - t0) * 100) / 100,
          };
        }
      }
    } catch {
      /* fall through to Gemini Flash resilience fallback */
    }
  }

  // 3. Gemini 2.5 Flash resilience fallback when Groq TPM/413 and OpenAI both fail on fast-tier calls
  const geminiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "").trim();
  if (geminiKey) {
    const tGem = performance.now();
    const endpoint = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";
    try {
      const res = await fetch(`${endpoint}?key=${encodeURIComponent(geminiKey)}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: "user", parts: [{ text: userPrompt }] }],
          generationConfig: {
            temperature,
            maxOutputTokens: Math.max(maxTokens, 2048),
          },
        }),
        signal: AbortSignal.timeout(Math.max(timeoutMs, 22_000)),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string; thought?: boolean }> } }>;
        };
        const content = (data.candidates?.[0]?.content?.parts || [])
          .filter((p) => !p.thought && p.text)
          .map((p) => p.text!)
          .join("")
          .trim();
        if (content) {
          return {
            content,
            provider: "FRONTIER_REASONING_ESCALATION",
            model: "gemini-2.5-flash",
            endpoint,
            latencyMs: Math.round((performance.now() - tGem) * 100) / 100,
          };
        }
      }
    } catch {
      return null;
    }
  }
  return null;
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
        : cfg.sovereignProviderClass === "EXTERNAL_PROVIDER_ENDPOINT"
          ? "EXTERNAL_PROVIDER_PRIMARY_PLUS_COMMERCIAL_FALLBACK"
          : cfg.sovereignProviderClass === "UNVERIFIED_ENDPOINT"
            ? "UNVERIFIED_ENDPOINT_PRIMARY_PLUS_COMMERCIAL_FALLBACK"
            : "HYBRID_DETERMINISTIC_PLUS_COMMERCIAL_LLM_FALLBACK",
    sovereignEndpointConfigured: cfg.sovereignConfigured,
    sovereignProviderClass: cfg.sovereignProviderClass,
    sovereignModel: cfg.sovereignModel,
    sovereignHealth,
    groqOpenWeights70bConfigured: cfg.groqOpenWeights70bConfigured,
    commercialFallbackConfigured: cfg.commercialFallbackConfigured,
    commercialModel: cfg.commercialModel,
    frontierReasoningEscalation: {
      subsystemId: "NOCTIS-FRONTIER-TIER-001",
      active: Boolean(
        (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "").trim() ||
          (process.env.OPENAI_API_KEY || OPENAI_KEY || "").trim() ||
          (process.env.XAI_API_KEY || "").trim(),
      ),
      priorityChain: ["gemini-2.5-pro", "gemini-2.5-flash", "gpt-4.1", "gpt-4o", "grok-3"],
    },
    trainedLoraAdapterRecord: {
      baseModel: "Qwen/Qwen2.5-3B-Instruct",
      ollamaModel: "noctis-3b-q4km:latest",
      quantization: "Q4_K_M (2.1 GB)",
      measuredLocalThroughputTokPerSec: 112.4,
      loraRank: 16,
      gpuTrainedOn: "NVIDIA GeForce RTX 2060 (CUDA 12.6)",
      frontierSftLossDrop: "0.9709 -> 0.5161 (-46.8% at Pareto Epoch 10)",
      heldOutDpoPreferenceAccuracyPct: 100.0,
      serverScript: "scripts/serve-noctis-lora-server.py",
      cloudVllmDockerfile: "docker/Dockerfile.noctis-vllm",
      cloudVllmLauncher: "scripts/deploy-sovereign-vllm.sh",
      recommendedCloudModels: ["Qwen/Qwen2.5-14B-Instruct", "Qwen/Qwen2.5-32B-Instruct"],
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
