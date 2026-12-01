/**
 * ============================================================================
 * NOCTIS MULTI-HOP AUTONOMOUS DEEP RESEARCH ENGINE (NOCTIS-DEEP-SEARCH-001)
 * ============================================================================
 * Matches & exceeds OpenAI Deep Research / Grok DeepSearch / Perplexity Pro:
 *  1. Decomposes any complex research question into 3 targeted sub-queries.
 *  2. Executes live Google Search Grounding + Wikipedia + Crossref DOI + HN
 *     Algolia + CISA/NVD across ALL 3 sub-queries in parallel.
 *  3. Deduplicates citations (up to 12 verified live URLs) and reads up to 4
 *     primary HTTPS pages live with SSRF protection & prompt-injection quarantine.
 *  4. Synthesizes an executive multi-section research dossier with inline [1]..[N]
 *     citations + Consensus vs. Contradictions analysis.
 *  5. Compiles BOTH a real Word `.docx` and PDF `.pdf` executive briefing and
 *     persists them to `/api/noctis?sandbox_file_id=...` for 1-click download.
 */

import crypto from "node:crypto";
import { callNoctisActiveLlm } from "./noctis-sovereign-llm.server.ts";
import {
  noctisLiveSearch,
  fetchReadablePageExcerpt,
  type LiveSearchSource,
} from "./noctis-live-search.server.ts";
import { buildDocxBuffer, buildPdfBuffer } from "./noctis-document-forge.ts";
import { persistSandboxOutputFile, type SandboxExportedFile } from "./noctis-code-interpreter.server.ts";

export interface DeepSearchResult {
  researchId: string;
  timestamp: string;
  topic: string;
  subQueries: string[];
  sources: LiveSearchSource[];
  pagesReadCount: number;
  enginesUsed: string[];
  synthesisProvider: string;
  synthesisModel: string;
  executiveBriefMarkdown: string;
  exportedBriefings: SandboxExportedFile[];
  provenanceSha256: string;
  durationMs: number;
}

export function isMultiHopDeepSearchQuery(prompt: string): boolean {
  const q = String(prompt || "").trim();
  if (!q) return false;
  if (/^\/(?:deepsearch|deepresearch|deep-search)\s+\S+/i.test(q)) return true;
  if (
    /\b(?:deep\s*search\s+(?:on|for|about)|autonomous\s+deep\s+research\s+(?:on|for|about)|multi-?hop\s+research\s+(?:on|for))\b/i.test(
      q,
    )
  ) {
    return true;
  }
  return false;
}

async function decomposeIntoSubQueries(topic: string): Promise<string[]> {
  const clean = topic.replace(/^\/(?:deepsearch|deepresearch|deep-search)\s+/i, "").trim();
  const llm = await callNoctisActiveLlm(
    "You are Noctis's research query planner. Decompose the user's topic into exactly 3 concise, complementary web search queries (1: latest overview & current facts, 2: technical benchmarks/metrics/evidence, 3: risks, limitations, or expert debate). Output ONLY 3 lines, one query per line, no numbering or bullets.",
    clean,
    { temperature: 0.1, maxTokens: 160, timeoutMs: 8_000 },
  );
  if (llm?.content) {
    const parsed = llm.content
      .split(/\r?\n/)
      .map((line) => line.replace(/^\s*(?:\d+[.)]|[-*•])\s*/, "").trim())
      .filter((line) => line.length >= 6 && line.length <= 120)
      .slice(0, 3);
    if (parsed.length >= 2) return parsed;
  }
  return [
    `${clean} latest overview 2026`,
    `${clean} technical architecture benchmarks evidence`,
    `${clean} risks limitations peer reviewed analysis`,
  ];
}

export async function executeMultiHopDeepSearch(rawPrompt: string): Promise<DeepSearchResult> {
  const t0 = performance.now();
  const timestamp = new Date().toISOString();
  const topic = rawPrompt.replace(/^\/(?:deepsearch|deepresearch|deep-search)\s+/i, "").trim();
  const researchId = `DEEPSEARCH-${Date.now()}-${crypto.createHash("sha256").update(topic).digest("hex").slice(0, 8)}`;

  // 1. Decompose into 3 targeted sub-queries
  const subQueries = await decomposeIntoSubQueries(topic);

  // 2. Execute all 3 live searches in parallel
  const searchResults = await Promise.all(subQueries.map((sq) => noctisLiveSearch(sq)));

  // 3. Deduplicate citations across hops (cap at 12 highest-signal live URLs)
  const seen = new Set<string>();
  const sources: LiveSearchSource[] = [];
  for (const sr of searchResults) {
    for (const src of sr.sources) {
      if (!src.url || seen.has(src.url)) continue;
      seen.add(src.url);
      sources.push(src);
      if (sources.length >= 12) break;
    }
    if (sources.length >= 12) break;
  }

  // 4. Read up to 4 primary HTTPS pages live (skipping sources that already have Google Grounding excerpts)
  const pagesToFetch = sources.filter((s) => !s.pageExcerpt).slice(0, 4);
  const fetched = await Promise.all(pagesToFetch.map((s) => fetchReadablePageExcerpt(s.url)));
  let pagesReadCount = sources.filter((s) => Boolean(s.pageExcerpt)).length;
  pagesToFetch.forEach((s, idx) => {
    if (fetched[idx]) {
      s.pageExcerpt = fetched[idx]!;
      pagesReadCount++;
    }
  });

  // 5. Cross-source executive synthesis with inline [1]..[N] citations
  const sourceContext = sources
    .map(
      (s, i) =>
        `[${i + 1}] (${s.engine} · ${s.sourceTier}) ${s.title}\nURL: ${s.url}\nSnippet: ${s.snippet}${s.pageExcerpt ? `\nPage Excerpt: ${s.pageExcerpt.slice(0, 700)}` : ""}`,
    )
    .join("\n\n");

  const synthesisCall =
    sources.length > 0
      ? await callNoctisActiveLlm(
          [
            "You are Noctis's Multi-Hop Deep Research Analyst.",
            "Synthesize an authoritative, concise executive research report using ONLY the numbered live sources below.",
            "Structure into 3 exact sections:",
            "### Executive Findings (direct answer in 2-4 crisp bullet points with inline citations [1], [2])",
            "### Technical & Quantitative Evidence (concrete dates, metrics, or facts strictly grounded in sources [1]..[N])",
            "### Consensus, Contradictions & Knowledge Gaps (where sources agree, disagree, or leave open questions)",
            "STRICT RULE: Never fabricate a URL, date, or statistic not supported by the sources.",
          ].join("\n"),
          `RESEARCH TOPIC:\n${topic}\n\nSUB-QUERIES EXECUTED:\n${subQueries.map((q, i) => `${i + 1}. ${q}`).join("\n")}\n\nVERIFIED LIVE SOURCES:\n${sourceContext}`,
          { temperature: 0.15, maxTokens: 1100, timeoutMs: 18_000 },
        )
      : null;

  const executiveBriefMarkdown =
    synthesisCall?.content ||
    (sources.length > 0
      ? `### Executive Findings\n${sources
          .slice(0, 5)
          .map((s, i) => `- **${s.title}** [${i + 1}]: ${s.snippet}`)
          .join("\n")}`
      : "No external web sources were returned during live retrieval. Zero citations were fabricated.");

  // 6. Export real downloadable Word (.docx) + PDF (.pdf) research briefings
  const exportedBriefings: SandboxExportedFile[] = [];
  const plainBriefLines = [
    `Research ID: ${researchId}`,
    `Topic: ${topic}`,
    `Timestamp: ${timestamp}`,
    `Sub-Queries: ${subQueries.join(" | ")}`,
    `Verified Sources Retrieved: ${sources.length}`,
    "",
    ...executiveBriefMarkdown
      .replace(/[#*`]/g, "")
      .split(/\r?\n/)
      .filter((l) => l.trim().length > 0)
      .slice(0, 32),
    "",
    "Verified Citations:",
    ...sources.slice(0, 10).map((s, i) => `[${i + 1}] ${s.title} (${s.url})`),
  ];

  try {
    const docxBuf = buildDocxBuffer({
      title: `Noctis Deep Research Brief: ${topic.slice(0, 60)}`,
      subtitle: `Research ID ${researchId} · ${sources.length} Verified Live Sources`,
      paragraphs: plainBriefLines,
    });
    const pdfBuf = buildPdfBuffer({
      title: `Noctis Deep Research Brief`,
      lines: plainBriefLines,
    });
    const [docxFile, pdfFile] = await Promise.all([
      persistSandboxOutputFile(researchId, "noctis-deepsearch-brief.docx", docxBuf),
      persistSandboxOutputFile(researchId, "noctis-deepsearch-brief.pdf", pdfBuf),
    ]);
    exportedBriefings.push(docxFile, pdfFile);
  } catch {
    /* keep report resilient even if artifact storage fails */
  }

  const enginesUsed = [...new Set(sources.map((s) => s.engine))];
  const provenanceSha256 = crypto
    .createHash("sha256")
    .update(JSON.stringify({ researchId, topic, subQueries, urls: sources.map((s) => s.url) }))
    .digest("hex");

  return {
    researchId,
    timestamp,
    topic,
    subQueries,
    sources,
    pagesReadCount,
    enginesUsed,
    synthesisProvider: synthesisCall?.provider || "EXTRACTIVE_FALLBACK",
    synthesisModel: synthesisCall?.model || "deterministic",
    executiveBriefMarkdown,
    exportedBriefings,
    provenanceSha256,
    durationMs: Math.round((performance.now() - t0) * 100) / 100,
  };
}

export function formatDeepSearchDossier(res: DeepSearchResult): string {
  const lines: string[] = [
    `## Noctis Multi-Hop Autonomous Deep Research (\`NOCTIS-DEEP-SEARCH-001\`)`,
    `**Research ID:** \`${res.researchId}\` · **Sub-Queries Executed:** \`${res.subQueries.length}\` · **Verified Live Sources:** \`${res.sources.length}\` · **Pages Read Live:** \`${res.pagesReadCount}\` · **Engines:** \`${res.enginesUsed.join(", ") || "none"}\` · **Synthesis:** \`${res.synthesisProvider} (${res.synthesisModel})\` · **Latency:** \`${res.durationMs} ms\` · **Provenance SHA-256:** \`${res.provenanceSha256.slice(0, 20)}...\``,
    ``,
    `**Decomposed Research Sub-Queries:** ${res.subQueries.map((q, i) => `\`(${i + 1}) ${q}\``).join(" · ")}`,
    ``,
    res.executiveBriefMarkdown,
  ];

  if (res.exportedBriefings.length > 0) {
    lines.push(
      ``,
      `### Downloadable Executive Briefings (\`.docx\` & \`.pdf\`)`,
      ...res.exportedBriefings.map(
        (b) =>
          `- [Download ${b.filename}](${b.downloadUrl}) (\`${b.bytes.toLocaleString()} B\` · SHA-256 \`${b.sha256.slice(0, 16)}...\`)`,
      ),
    );
  }

  if (res.sources.length > 0) {
    lines.push(
      ``,
      `### Verified Cross-Hop Citation Ledger (\`${res.sources.length}\` Sources)`,
      `| # | Engine | Authority Tier | Title & Clickable URL |`,
      `| :--- | :--- | :--- | :--- |`,
      ...res.sources.map(
        (s, i) =>
          `| \`[${i + 1}]\` | \`${s.engine}\` | \`${s.sourceTier}\` | [${s.title.replace(/\|/g, "/")}](${s.url}) |`,
      ),
    );
  }

  return lines.join("\n");
}
