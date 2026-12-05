import { createFileRoute } from "@tanstack/react-router";
import { resolveLanguage, type LanguageSpec } from "@/lib/global-localization";
import { callNoctisActiveLlm } from "@/lib/noctis-sovereign-llm.server";

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

const SERVER_I18N_CACHE = new Map<string, string>();
const MAX_CACHE_ENTRIES = 30_000;

function setCache(key: string, val: string) {
  if (SERVER_I18N_CACHE.size >= MAX_CACHE_ENTRIES) {
    const firstKey = SERVER_I18N_CACHE.keys().next().value;
    if (firstKey) SERVER_I18N_CACHE.delete(firstKey);
  }
  SERVER_I18N_CACHE.set(key, val);
}

/**
 * Tier 1: Fast batch translation via Noctis active LLM (translates 40 UI strings in 1 call)
 */
async function translateBatchLlm(texts: string[], langSpec: LanguageSpec): Promise<string[] | null> {
  if (!texts.length) return [];
  try {
    const systemPrompt = [
      `You are an expert UI localization translator. Translate every English UI label in the JSON array into natural, idiomatic ${langSpec.name} (${langSpec.nativeName}, BCP-47: ${langSpec.code}).`,
      `Rules:`,
      `1. Return ONLY a raw JSON array of translated strings in the exact same order and exact same length (${texts.length}). No markdown fences, no commentary.`,
      `2. Keep brand names ("Noctis", "Noctis AI", "Noctis Ultra", "Bazaar", "VibeLoop", "ConnectIn", "DStrike", "XP"), code tokens, URLs, and numeric tokens unchanged.`,
      `3. Keep UI labels concise so buttons, tabs, and headers stay clean.`,
    ].join("\n");
    const res = await callNoctisActiveLlm(systemPrompt, JSON.stringify(texts), {
      temperature: 0.05,
      maxTokens: 2048,
      timeoutMs: 12_000,
      tier: "fast",
    });
    const raw = (res?.content || "").trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
    if (!raw.startsWith("[")) return null;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length === texts.length) {
      return parsed.map((v, i) => (typeof v === "string" && v.trim() ? v.trim() : texts[i]!));
    }
  } catch {
    // Fall through to Tier 2
  }
  return null;
}

/**
 * Tier 2: Google Translate clients5 public fallback (supports 105+ world languages including Twi/Akan, Ewe, Yoruba, Igbo, Swahili)
 */
async function translateSingleClients5(text: string, targetLang: string): Promise<string | null> {
  try {
    const tl = targetLang === "gaa" ? "ak" : targetLang;
    const url = `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=en&tl=${encodeURIComponent(
      tl,
    )}&q=${encodeURIComponent(text)}`;
    const res = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0" },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (Array.isArray(data) && typeof data[0] === "string" && data[0].trim()) {
      return data[0].trim();
    }
    if (Array.isArray(data?.[0]) && typeof data[0][0] === "string" && data[0][0].trim()) {
      return data[0][0].trim();
    }
  } catch {}
  return null;
}

/**
 * Tier 3: MyMemory public translation fallback
 */
async function translateSingleMyMemory(text: string, targetLang: string): Promise<string | null> {
  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
      text,
    )}&langpair=en|${encodeURIComponent(targetLang)}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    const data = await res.json();
    const out = String(data?.responseData?.translatedText || "").trim();
    if (out && !out.toUpperCase().includes("MYMEMORY WARNING")) {
      return out;
    }
  } catch {}
  return null;
}

export const Route = createFileRoute("/api/i18n/translate")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS_HEADERS }),
      POST: async ({ request }) => {
        try {
          const body = (await request.json().catch(() => ({}))) as {
            targetLang?: string;
            texts?: unknown[];
          };
          const langSpec = resolveLanguage(body?.targetLang || "en");
          const targetLang = langSpec.code;
          const rawTexts: string[] = Array.isArray(body?.texts)
            ? body.texts
                .map((t) => String(t ?? "").trim())
                .filter((t) => t.length > 0 && t.length <= 420)
                .slice(0, 80)
            : [];

          if (targetLang === "en" || rawTexts.length === 0) {
            const passthrough: Record<string, string> = {};
            for (const t of rawTexts) passthrough[t] = t;
            return Response.json(
              { ok: true, targetLang, rtl: false, provider: "passthrough", translations: passthrough },
              { headers: CORS_HEADERS },
            );
          }

          const uniqueTexts = Array.from(new Set(rawTexts));
          const translations: Record<string, string> = {};
          const missing: string[] = [];

          for (const t of uniqueTexts) {
            const hit = SERVER_I18N_CACHE.get(`v1::${targetLang}::${t}`);
            if (hit) translations[t] = hit;
            else missing.push(t);
          }

          let provider = "cache";

          if (missing.length > 0) {
            const chunks: string[][] = [];
            for (let i = 0; i < missing.length; i += 40) {
              chunks.push(missing.slice(i, i + 40));
            }

            const llmResults = await Promise.all(chunks.map((ch) => translateBatchLlm(ch, langSpec)));

            for (let ci = 0; ci < chunks.length; ci++) {
              const ch = chunks[ci]!;
              const out = llmResults[ci];
              if (out && out.length === ch.length) {
                provider = "noctis-llm";
                for (let i = 0; i < ch.length; i++) {
                  const src = ch[i]!;
                  const val = out[i] || src;
                  translations[src] = val;
                  if (val !== src) setCache(`v1::${targetLang}::${src}`, val);
                }
              } else {
                const fallbackOut = await Promise.all(
                  ch.map(async (src) => {
                    const c5 = await translateSingleClients5(src, targetLang);
                    if (c5) {
                      provider = "clients5";
                      return c5;
                    }
                    const mm = await translateSingleMyMemory(src, targetLang);
                    if (mm) {
                      provider = "mymemory";
                      return mm;
                    }
                    return src;
                  }),
                );
                for (let i = 0; i < ch.length; i++) {
                  const src = ch[i]!;
                  const val = fallbackOut[i] || src;
                  translations[src] = val;
                  if (val !== src) setCache(`v1::${targetLang}::${src}`, val);
                }
              }
            }
          }

          return Response.json(
            {
              ok: true,
              targetLang,
              langName: langSpec.name,
              nativeName: langSpec.nativeName,
              rtl: Boolean(langSpec.rtl),
              provider,
              translations,
            },
            {
              headers: {
                ...CORS_HEADERS,
                "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
              },
            },
          );
        } catch (err) {
          return Response.json(
            { ok: false, error: err instanceof Error ? err.message : "Translation failed", translations: {} },
            { status: 500, headers: CORS_HEADERS },
          );
        }
      },
    },
  },
});
