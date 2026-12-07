import { createFileRoute } from "@tanstack/react-router";
import {
  BIBLE_TRANSLATIONS,
  PUBLIC_DOMAIN_TRANSLATIONS,
  extractAllBibleReferences,
  extractPrimaryBibleReference,
  type PublicDomainTranslation,
} from "@/lib/noctis-bible-canon";
import {
  getCommentariesFromDb,
  getCrossReferencesFromDb,
  getKnowledgeGraphForPassage,
  getVersesFromDb,
  lookupDictionaryInDb,
  lookupStrongsInDb,
  searchScriptureByPhrase,
  type DbBibleVerse,
} from "@/lib/noctis-bible-db.server";
import { fetchLiveBiblePassage } from "@/lib/noctis-bible-live.server";
import {
  BIBLE_STUDY_MODES,
  SERMON_TYPES,
  buildSermonTimingSchedule,
  type SermonOutputFormat,
} from "@/lib/noctis-bible-studio";
import {
  formatScriptureVerificationFooter,
  verifyScriptureResponse,
} from "@/lib/noctis-bible-verifier.server";
import {
  buildPaginatedSermonDocx,
  buildPaginatedSermonPdf,
} from "@/lib/noctis-sermon-export.server";
import { callNoctisActiveLlm } from "@/lib/noctis-sovereign-llm.server";

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

function normalizeTranslations(raw: unknown): PublicDomainTranslation[] {
  const list = Array.isArray(raw)
    ? raw
    : typeof raw === "string"
      ? raw.split(",")
      : [];
  const valid = list
    .map((x) => String(x).trim().toUpperCase())
    .filter((x): x is PublicDomainTranslation =>
      (PUBLIC_DOMAIN_TRANSLATIONS as string[]).includes(x),
    );
  return valid.length > 0 ? Array.from(new Set(valid)) : ["KJV", "ASV", "WEB"];
}

async function extractBiblePageWithVision(
  imageBase64: string,
  mimeType: string,
): Promise<{ extractedText: string; detectedReferences: string[]; scriptureVsCommentary: string } | null> {
  const geminiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "").trim();
  if (!geminiKey) return null;

  const cleanB64 = imageBase64.replace(/^data:[^;]+;base64,/, "").trim();
  if (!cleanB64) return null;

  const prompt = [
    "You are a multimodal biblical document OCR and citation parser.",
    "Inspect this uploaded Bible page, handwritten sermon note, or theological document carefully.",
    "Ignore edition-specific page numbers; identify passages ONLY by Book, Chapter, and Verse.",
    "Return valid JSON ONLY (no markdown fences) with keys:",
    '- "extractedText": verbatim visible text from the page/notes',
    '- "detectedReferences": array of canonical Bible references seen or quoted (e.g. ["Isaiah 59:1-3", "Romans 8:28"])',
    '- "scriptureVsCommentary": concise breakdown separating (A) Scripture text visible vs (B) margin commentary, study notes, or handwritten preacher notes.',
  ].join("\n");

  for (const model of ["gemini-2.5-flash", "gemini-2.5-pro"]) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          signal: AbortSignal.timeout(25_000),
          body: JSON.stringify({
            contents: [
              {
                role: "user",
                parts: [
                  { text: prompt },
                  { inlineData: { mimeType: mimeType || "image/jpeg", data: cleanB64 } },
                ],
              },
            ],
            generationConfig: { temperature: 0.1, maxOutputTokens: 2048 },
          }),
        },
      );
      if (!res.ok) continue;
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string; thought?: boolean }> } }>;
      };
      const rawText = (data.candidates?.[0]?.content?.parts || [])
        .filter((p) => !p.thought && p.text)
        .map((p) => p.text!)
        .join("")
        .trim();
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]) as {
          extractedText?: string;
          detectedReferences?: string[];
          scriptureVsCommentary?: string;
        };
        return {
          extractedText: String(parsed.extractedText || "").trim(),
          detectedReferences: Array.isArray(parsed.detectedReferences)
            ? parsed.detectedReferences.map((r) => String(r).trim()).filter(Boolean)
            : [],
          scriptureVsCommentary: String(parsed.scriptureVsCommentary || "").trim(),
        };
      }
      if (rawText) {
        return { extractedText: rawText, detectedReferences: [], scriptureVsCommentary: "" };
      }
    } catch {
      /* try next model */
    }
  }
  return null;
}

async function handleAction(body: Record<string, unknown>) {
  const action = String(body.action || "passage").toLowerCase();

  // 1. DETERMINISTIC PASSAGE LOOKUP (3-Translation Compare + TSK Cross-Refs + Knowledge Graph + Strong's)
  if (action === "passage") {
    const rawRef = String(body.ref || "").trim();
    if (!rawRef) return json({ ok: false, error: "Please enter a Bible passage (e.g. Isaiah 59:1-3 or Romans 8:28)." }, 400);
    const translations = normalizeTranslations(body.translations);
    const parsed = extractPrimaryBibleReference(rawRef);

    if (!parsed) {
      // Fall back seamlessly to PostgreSQL full-text phrase search!
      const hits = await searchScriptureByPhrase(rawRef, translations[0] || "KJV", 10);
      return json({
        ok: true,
        mode: "search",
        query: rawRef,
        translation: translations[0] || "KJV",
        results: hits,
      });
    }

    if (!parsed.valid || !parsed.book) {
      return json(
        {
          ok: false,
          invalidReference: true,
          reference: parsed.raw,
          error: parsed.errorReason || "Nonexistent canonical Bible reference.",
          bookScope: parsed.book
            ? {
                name: parsed.book.name,
                chapters: parsed.book.chapterCount,
                verses: parsed.book.verseCount,
              }
            : null,
        },
        400,
      );
    }

    const [fetched, crossRefs, graphEdges] = await Promise.all([
      fetchLiveBiblePassage(parsed, translations),
      parsed.chapter !== null
        ? getCrossReferencesFromDb(parsed.book.code, parsed.chapter, parsed.startVerse, parsed.endVerse, 12)
        : Promise.resolve([]),
      getKnowledgeGraphForPassage(parsed.canonicalRef, parsed.book.name, 8),
    ]);

    const strongsLang: "Hebrew" | "Greek" = parsed.book.testament === "Old Testament" ? "Hebrew" : "Greek";
    const words = (fetched?.kjvText || fetched?.webText || "")
      .toLowerCase()
      .replace(/[^a-z\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 5 && !/^(which|their|there|where|shall|would|could|should|about|against|before|after|these|those|because|therefore|behold|neither|cannot|between)$/.test(w));
    const [strongs, commentaries, dictionary] = await Promise.all([
      lookupStrongsInDb(Array.from(new Set(words)).slice(0, 5), strongsLang, 5),
      getCommentariesFromDb(parsed.book.code, parsed.chapter, 2),
      lookupDictionaryInDb([parsed.book.name, ...Array.from(new Set(words)).slice(0, 3)], 4),
    ]);

    return json({
      ok: true,
      mode: "passage",
      reference: parsed.canonicalRef,
      book: {
        bookNumber: parsed.book.bookNumber,
        code: parsed.book.code,
        name: parsed.book.name,
        testament: parsed.book.testament,
        division: parsed.book.division,
        chapterCount: parsed.book.chapterCount,
        verseCount: parsed.book.verseCount,
      },
      databaseBacked: fetched?.databaseBacked ?? false,
      translations: {
        KJV: fetched?.kjvVerses || [],
        ASV: fetched?.asvVerses || [],
        WEB: fetched?.webVerses || [],
      },
      crossReferences: crossRefs,
      knowledgeGraph: graphEdges,
      strongs,
      commentaries: commentaries.map((c) => ({
        title: c.title,
        source: c.source,
        chapter: c.chapter,
        excerpt: c.content.slice(0, 1400),
      })),
      dictionary: dictionary.map((d) => ({
        term: d.term,
        source: d.source,
        definition: d.definition.slice(0, 600),
      })),
    });
  }

  // 2. POSTGRESQL FULL-TEXT PHRASE & TOPICAL SEARCH
  if (action === "search") {
    const q = String(body.q || "").trim();
    const translation = normalizeTranslations(body.translation)[0] || "KJV";
    if (q.length < 2) return json({ ok: false, error: "Enter at least 2 characters to search Scripture." }, 400);
    const results = await searchScriptureByPhrase(q, translation, 12);
    return json({ ok: true, mode: "search", query: q, translation, results });
  }

  // 3. INTERACTIVE SERMON BUILDER (15 SERMON TYPES + EXACT TIMING + VERBATIM DB SCRIPTURE)
  if (action === "sermon") {
    const topic = String(body.topic || "Living in the Freedom and Grace of Christ").trim();
    const primaryScripture = String(body.scripture || "Galatians 5:1-6").trim();
    const durationMinutes = Math.max(15, Math.min(90, Number(body.durationMinutes || 45)));
    const pageCount = Math.max(1, Math.min(10, Number(body.pageCount || 4)));
    const sermonTypeId = String(body.sermonType || "expository");
    const sermonType = SERMON_TYPES.find((s) => s.id === sermonTypeId) || SERMON_TYPES[0]!;
    const translation = normalizeTranslations(body.translation)[0] || "KJV";
    const audience = String(body.audience || "General Sunday Congregation").trim();
    const format = (String(body.format || "full-manuscript") as SermonOutputFormat);

    const parsedRef = extractPrimaryBibleReference(primaryScripture);
    if (parsedRef && !parsedRef.valid) {
      return json(
        {
          ok: false,
          invalidReference: true,
          error: parsedRef.errorReason || `Invalid Scripture reference: ${primaryScripture}`,
        },
        400,
      );
    }

    const schedule = buildSermonTimingSchedule(durationMinutes);
    const [fetched, crossRefs, graphEdges] = parsedRef && parsedRef.valid && parsedRef.book
      ? await Promise.all([
          fetchLiveBiblePassage(parsedRef, [translation]),
          parsedRef.chapter !== null
            ? getCrossReferencesFromDb(parsedRef.book.code, parsedRef.chapter, parsedRef.startVerse, parsedRef.endVerse, 8)
            : Promise.resolve([]),
          getKnowledgeGraphForPassage(parsedRef.canonicalRef, parsedRef.book.name, 6),
        ])
      : [null, [], []];

    const dbVerses: DbBibleVerse[] = fetched?.dbVerses || [];
    const verbatimText =
      dbVerses.length > 0
        ? dbVerses.map((v) => `> **${v.chapter}:${v.verse}** ${v.text}`).join("\n")
        : "";

    const formatInstruction =
      format === "pulpit-outline"
        ? "Format as clean, scannable PULPIT-FRIENDLY PREACHING NOTES with bold headings, short bullet transitions, and clear callouts."
        : format === "large-print"
          ? "Format as LARGE-PRINT PULPIT READING NOTES with short sentences, spacious paragraphs, clear breathing cues, and bold Scripture anchors."
          : format === "discussion-sermon"
            ? "Format as an INTERACTIVE DISCUSSION-BASED SERMON integrating congregation/group reflection prompts after each main point."
            : `Format as a complete, rich FULL SERMON MANUSCRIPT sized for roughly ${pageCount} printed pages (~${pageCount * 450} words).`;

    const systemPrompt = [
      "You are Noctis Intelligent Sermon Preparation Engine (NOCTIS-BIBLE-001).",
      "CRITICAL RULES:",
      "1. Quote the Primary Scripture verbatim from the verified PostgreSQL database text provided below — NEVER alter or fabricate verses.",
      "2. Strictly separate (a) what the text explicitly states in its historical/literary context from (b) pastoral illustrations and contemporary application.",
      "3. Follow the exact timing schedule provided so the message fits the preacher's requested duration cleanly.",
      "4. Tailor illustrations, tone, and applications authentically to the specified target audience.",
      `5. ${formatInstruction}`,
    ].join("\n");

    const userPrompt = [
      `Sermon Topic: ${topic}`,
      `Primary Scripture: ${parsedRef?.canonicalRef || primaryScripture} (${translation} — ${BIBLE_TRANSLATIONS[translation].name})`,
      `Sermon Type: ${sermonType.label} — ${sermonType.description}`,
      `Target Audience: ${audience}`,
      `Total Duration: ${durationMinutes} minutes · Target Length: ~${pageCount} pages`,
      "",
      verbatimText ? `Verified Authoritative Scripture Text (${translation}):\n${verbatimText}` : "",
      crossRefs.length > 0 ? `\nVerified Supporting Cross-References (TSK): ${crossRefs.map((c) => c.to_ref).join(", ")}` : "",
      graphEdges.length > 0 ? `\nKnowledge Graph Context:\n${graphEdges.map((e) => `- ${e.source_node} [${e.relation}] ${e.target_node}: ${e.notes}`).join("\n")}` : "",
      "",
      "Required Timing Schedule (sum = " + durationMinutes + " min):",
      ...schedule.map((s) => `- **${s.section}** (${s.minutes} min): ${s.purpose}`),
    ]
      .filter(Boolean)
      .join("\n");

    const llm = await callNoctisActiveLlm(systemPrompt, userPrompt, {
      tier: "reasoning",
      temperature: 0.3,
      maxTokens: 3200,
      timeoutMs: 28_000,
    });

    const coreMarkdown =
      llm?.content && llm.content.trim().length > 120
        ? llm.content.trim()
        : [
            `# ${topic}`,
            `**Sermon Type:** ${sermonType.label} · **Audience:** ${audience} · **Duration:** ${durationMinutes} min (~${pageCount} pages) · **Translation:** ${translation}`,
            "",
            `## Primary Scripture — ${parsedRef?.canonicalRef || primaryScripture} (${translation})`,
            verbatimText || `*(Read ${primaryScripture} aloud from your preferred Bible.)*`,
            "",
            `## Sermon Timing Schedule (${durationMinutes} Minutes)`,
            ...schedule.map((s) => `- **${s.section} (${s.minutes} min):** ${s.purpose}`),
            crossRefs.length > 0 ? `\n## Supporting Cross-References\n${crossRefs.map((c) => `- \`${c.to_ref}\``).join("\n")}` : "",
          ]
            .filter(Boolean)
            .join("\n");

    const report = verifyScriptureResponse({
      responseMarkdown: coreMarkdown,
      primaryReference: parsedRef,
      dbVerses,
      crossRefsCount: crossRefs.length + graphEdges.length,
      databaseBacked: fetched?.databaseBacked ?? false,
    });

    return json({
      ok: true,
      mode: "sermon",
      schedule,
      verification: report,
      markdown: `${coreMarkdown}${formatScriptureVerificationFooter(report)}`,
    });
  }

  // 4. BIBLE STUDY & DISCUSSION ENGINE (ALL 15 MODES)
  if (action === "study") {
    const modeId = String(body.mode || "verse-by-verse");
    const studyMode = BIBLE_STUDY_MODES.find((m) => m.id === modeId) || BIBLE_STUDY_MODES[0]!;
    const passageOrTopic = String(body.passageOrTopic || studyMode.defaultPromptHint).trim();
    const translation = normalizeTranslations(body.translation)[0] || "KJV";
    const audience = String(body.audience || "Adults / Small Group").trim();

    const parsedRef = extractPrimaryBibleReference(passageOrTopic);
    if (parsedRef && !parsedRef.valid) {
      return json({ ok: false, invalidReference: true, error: parsedRef.errorReason }, 400);
    }

    let dbVerses: DbBibleVerse[] = [];
    let databaseBacked = false;
    let crossRefs: Array<{ to_ref: string; votes: number }> = [];

    if (parsedRef && parsedRef.valid && parsedRef.book) {
      const fetched = await fetchLiveBiblePassage(parsedRef, [translation]);
      dbVerses = fetched?.dbVerses || [];
      databaseBacked = fetched?.databaseBacked ?? false;
      if (parsedRef.chapter !== null) {
        crossRefs = await getCrossReferencesFromDb(parsedRef.book.code, parsedRef.chapter, parsedRef.startVerse, parsedRef.endVerse, 8);
      }
    } else {
      dbVerses = await searchScriptureByPhrase(passageOrTopic, translation, 6);
      databaseBacked = dbVerses.length > 0;
    }

    const verbatimBlock =
      dbVerses.length > 0
        ? dbVerses.map((v) => `> **${v.book} ${v.chapter}:${v.verse} (${v.translation})** ${v.text}`).join("\n")
        : "";

    const systemPrompt = [
      "You are Noctis Bible Study & Teaching Engine (NOCTIS-BIBLE-001).",
      `Build a complete, ready-to-use **${studyMode.label}** (${studyMode.description}) tailored for: ${audience}.`,
      "1. Quote ONLY exact verified Scripture from the database passages provided below — never fabricate verses.",
      "2. Separate explicit textual observation, historical/original-language context, theological interpretation, and practical application.",
      "3. For quizzes include verified answers + Scripture proofs; for flashcards include reference + recall cue; for reading plans include a clean markdown table; for discussions include leader keys.",
    ].join("\n");

    const userPrompt = [
      `Study Mode: ${studyMode.label}`,
      `Passage / Topic: ${passageOrTopic}`,
      `Translation: ${translation}`,
      verbatimBlock ? `\nVerified PostgreSQL Scripture Passages:\n${verbatimBlock}` : "",
      crossRefs.length > 0 ? `\nVerified Cross-References (TSK): ${crossRefs.map((c) => c.to_ref).join(", ")}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    const llm = await callNoctisActiveLlm(systemPrompt, userPrompt, {
      tier: "reasoning",
      temperature: 0.25,
      maxTokens: 2800,
      timeoutMs: 26_000,
    });

    const coreMarkdown =
      llm?.content && llm.content.trim().length > 100
        ? llm.content.trim()
        : `# ${studyMode.label}: ${passageOrTopic}\n\n${verbatimBlock || "*(Enter a canonical passage to load verbatim text.)*"}`;

    const report = verifyScriptureResponse({
      responseMarkdown: coreMarkdown,
      primaryReference: parsedRef,
      dbVerses,
      crossRefsCount: crossRefs.length,
      databaseBacked,
    });

    return json({
      ok: true,
      mode: "study",
      studyMode: studyMode.label,
      verification: report,
      markdown: `${coreMarkdown}${formatScriptureVerificationFooter(report)}`,
    });
  }

  // 5. MULTIMODAL BIBLE PAGE & SERMON NOTES ANALYZER (Photo OCR / Pasted PDF -> PostgreSQL Match)
  if (action === "analyze-page") {
    const imageBase64 = typeof body.imageBase64 === "string" ? body.imageBase64 : "";
    const mimeType = typeof body.mimeType === "string" ? body.mimeType : "image/jpeg";
    const pastedText = typeof body.extractedText === "string" ? body.extractedText.trim() : "";
    const detailLevel = String(body.detailLevel || "7-layer");
    const translation = normalizeTranslations(body.translation)[0] || "KJV";

    if (!imageBase64 && !pastedText) {
      return json(
        { ok: false, error: "Upload a Bible page photo / sermon notes image or paste text to analyze." },
        400,
      );
    }

    let extractedText = pastedText;
    let visionRefs: string[] = [];
    let scriptureVsCommentary = "";

    if (imageBase64) {
      const vision = await extractBiblePageWithVision(imageBase64, mimeType);
      if (vision) {
        extractedText = [vision.extractedText, pastedText].filter(Boolean).join("\n\n");
        visionRefs = vision.detectedReferences;
        scriptureVsCommentary = vision.scriptureVsCommentary;
      } else if (!pastedText) {
        return json(
          { ok: false, error: "Could not read text from the uploaded image. Try a clearer photo or paste the visible text." },
          422,
        );
      }
    }

    // Extract & validate every canonical Bible reference from OCR / document text (ignoring edition page numbers!)
    const allRefs = extractAllBibleReferences(`${visionRefs.join("; ")}\n${extractedText}`);
    const validRefs = allRefs.filter((r) => r.valid && r.book && r.chapter !== null).slice(0, 6);
    const invalidRefs = allRefs.filter((r) => !r.valid);

    const matchedDbVerses: DbBibleVerse[] = [];
    for (const ref of validRefs) {
      if (!ref.book || ref.chapter === null) continue;
      const rows = await getVersesFromDb(
        ref.book.bookNumber,
        ref.chapter,
        ref.startVerse,
        ref.endVerse ?? (ref.startVerse ? ref.startVerse : 6),
        [translation],
      );
      matchedDbVerses.push(...rows.slice(0, 8));
    }

    // If no explicit reference label was printed on the page, run phrase matching against PostgreSQL!
    if (matchedDbVerses.length === 0 && extractedText.length >= 12) {
      const snippet = extractedText.slice(0, 180);
      const phraseHits = await searchScriptureByPhrase(snippet, translation, 5);
      matchedDbVerses.push(...phraseHits);
    }

    const matchedBlock =
      matchedDbVerses.length > 0
        ? matchedDbVerses
            .slice(0, 16)
            .map((v) => `> **${v.book} ${v.chapter}:${v.verse} (${v.translation})** ${v.text}`)
            .join("\n")
        : "";

    const detailPrompt =
      detailLevel === "sermon-points"
        ? "Generate 3 ready-to-preach sermon points, historical context, and pastoral applications from the identified Scripture."
        : detailLevel === "study-notes"
          ? "Generate structured study notes, key terms, cross-references, and 5 group discussion questions."
          : detailLevel === "summary"
            ? "Provide a clear, plain-English summary separating the exact Scripture text from any margin/commentary notes."
            : "Provide Noctis's complete 7-Layer Biblical Explanation (Literal, Historical, Theological, Original Language, Cross-References, Practical, Preaching).";

    const systemPrompt = [
      "You are Noctis Multimodal Biblical Page & Document Analyzer (NOCTIS-BIBLE-001).",
      "1. Never assume pagination matches across Bible editions — anchor everything by Book, Chapter, and Verse.",
      "2. Explicitly separate (A) Verified Canonical Scripture matched in Noctis's PostgreSQL database vs (B) Commentary, study notes, or handwritten preacher annotations from the uploaded page.",
      `3. ${detailPrompt}`,
      "4. Never fabricate Bible citations or alter canonical quotations.",
    ].join("\n");

    const userPrompt = [
      "Extracted Page / Document Text:",
      extractedText.slice(0, 4000),
      scriptureVsCommentary ? `\nVisual Separation Note: ${scriptureVsCommentary}` : "",
      matchedBlock ? `\nAuthoritative PostgreSQL Scripture Matches (${translation}):\n${matchedBlock}` : "",
      invalidRefs.length > 0
        ? `\nFlagged Invalid/Nonexistent References Found on Page: ${invalidRefs.map((r) => `${r.raw} (${r.errorReason})`).join("; ")}`
        : "",
    ]
      .filter(Boolean)
      .join("\n");

    const llm = await callNoctisActiveLlm(systemPrompt, userPrompt, {
      tier: "reasoning",
      temperature: 0.2,
      maxTokens: 2400,
      timeoutMs: 26_000,
    });

    const coreMarkdown =
      llm?.content && llm.content.trim().length > 80
        ? llm.content.trim()
        : [
            `# Bible Page & Document Analysis (\`NOCTIS-BIBLE-001\`)`,
            matchedBlock ? `\n## Verified Scripture Matched in PostgreSQL (${translation})\n${matchedBlock}` : "",
            extractedText ? `\n## Extracted Text\n${extractedText.slice(0, 1500)}` : "",
          ]
            .filter(Boolean)
            .join("\n");

    const report = verifyScriptureResponse({
      responseMarkdown: coreMarkdown,
      dbVerses: matchedDbVerses,
      databaseBacked: matchedDbVerses.length > 0,
    });

    return json({
      ok: true,
      mode: "analyze-page",
      extractedText: extractedText.slice(0, 3000),
      detectedReferences: validRefs.map((r) => r.canonicalRef),
      invalidReferences: invalidRefs.map((r) => ({ raw: r.raw, reason: r.errorReason })),
      matchedVerses: matchedDbVerses.slice(0, 16),
      verification: report,
      markdown: `${coreMarkdown}${formatScriptureVerificationFooter(report)}`,
    });
  }

  // -------------------------------------------------------------------------
  // ACTION: export_pdf / export_docx — Printable Paginated Sermon Exports
  // -------------------------------------------------------------------------
  if (action === "export_pdf" || action === "export_docx") {
    const title = String(body.title || "Noctis Sermon").trim();
    const markdown = String(body.markdown || body.content || "").trim();
    if (!markdown) {
      return json({ ok: false, error: "Provide sermon markdown content to export." }, 400);
    }
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || "noctis-sermon";
    if (action === "export_pdf") {
      const bytes = buildPaginatedSermonPdf(title, markdown);
      return new Response(Buffer.from(bytes), {
        status: 200,
        headers: {
          "content-type": "application/pdf",
          "content-disposition": `attachment; filename="${slug}.pdf"`,
          "cache-control": "no-store",
        },
      });
    }
    const bytes = buildPaginatedSermonDocx(title, markdown);
    return new Response(Buffer.from(bytes), {
      status: 200,
      headers: {
        "content-type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "content-disposition": `attachment; filename="${slug}.docx"`,
        "cache-control": "no-store",
      },
    });
  }

  return json({ ok: false, error: `Unknown Bible Studio action: ${action}` }, 400);
}

export const Route = createFileRoute("/api/noctis/bible")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const body: Record<string, unknown> = {
          action: url.searchParams.get("action") || "passage",
          ref: url.searchParams.get("ref") || "",
          q: url.searchParams.get("q") || "",
          translations: url.searchParams.get("translations") || url.searchParams.get("translation") || "KJV,ASV,WEB",
        };
        return handleAction(body);
      },
      POST: async ({ request }) => {
        try {
          const body = (await request.json()) as Record<string, unknown>;
          return handleAction(body);
        } catch {
          return json({ ok: false, error: "Invalid JSON payload." }, 400);
        }
      },
    },
  },
});
