/**
 * ============================================================================
 * NOCTIS VISION-TO-ENGINE MULTIMODAL BRIDGE
 * Subsystem: NOCTIS-VISION-BRIDGE-001 (Gap #3 — Screenshots/Photos -> 22 Engines)
 * ============================================================================
 * When a user uploads an image (equation, SQL query, package.json, CIDR diagram,
 * circuit/Carnot values, Black-Scholes table, or Cockcroft-Gault/lab panel),
 * extracts the exact structured problem text via Vision OCR and pipes it straight
 * into Noctis's 22 deterministic/live specialist engines & Multi-Engine Chaining!
 */

import { OPENAI_KEY } from "./openai-key.server.ts";
import { classifySmartAutoTool, type SmartAutoRouteDecision } from "./noctis-smart-autorouter.server.ts";

export interface VisionBridgeExtraction {
  extractedPrompt: string;
  detectedContentType: string;
  matchedRoute: SmartAutoRouteDecision | null;
  latencyMs: number;
}

export async function extractStructuredTaskFromImages(
  userText: string,
  images: string[],
  apiKeyOverride = "",
): Promise<VisionBridgeExtraction | null> {
  if (!images || images.length === 0) return null;
  const apiKey = (apiKeyOverride || process.env.OPENAI_API_KEY || OPENAI_KEY || "").trim();
  if (!apiKey) return null;

  const t0 = performance.now();
  const model = (process.env.NOCTIS_VISION_MODEL || "").trim() || "gpt-4o-mini";

  const contentParts: Array<Record<string, unknown>> = [
    {
      type: "text",
      text: `User request: "${userText || "Analyze and solve what is shown in this image."}"\n\nExtract ALL quantitative data, equations, CIDR blocks, SQL queries, package dependencies, regex patterns, circuit values, temperatures, financial parameters, or clinical lab values visible in the image(s) verbatim into a single clean plain-English problem statement that preserves the user's question. Return ONLY valid JSON: {"content_type": "math|sql|cidr|sbom|physics|pharm|finance|crypto|regex|general", "extracted_prompt": "..."}`,
    },
    ...images.slice(0, 3).map((url) => ({
      type: "image_url",
      image_url: { url, detail: "high" },
    })),
  ];

  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.0,
        max_tokens: 600,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              "You are a precision technical OCR and structured-problem extractor. Transcribe numbers, symbols, code, SQL, CIDR blocks, and formulas with 100% verbatim fidelity. Never solve or guess missing values.",
          },
          { role: "user", content: contentParts },
        ],
      }),
      signal: AbortSignal.timeout(15_000),
    });

    if (!res.ok) return null;
    const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    const raw = data.choices?.[0]?.message?.content?.trim();
    if (!raw) return null;

    const parsed = JSON.parse(raw) as { content_type?: string; extracted_prompt?: string };
    const extractedPrompt = String(parsed.extracted_prompt || "").trim();
    if (!extractedPrompt || extractedPrompt.length < 10) return null;

    const combined = userText.trim() ? `${userText.trim()}\n\n[Extracted from attached image]: ${extractedPrompt}` : extractedPrompt;
    const matchedRoute = classifySmartAutoTool(combined);

    return {
      extractedPrompt: combined,
      detectedContentType: String(parsed.content_type || "general"),
      matchedRoute,
      latencyMs: Math.round((performance.now() - t0) * 100) / 100,
    };
  } catch {
    return null;
  }
}
