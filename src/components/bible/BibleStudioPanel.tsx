import { useMemo, useRef, useState } from "react";
import {
  BookMarked,
  BookOpen,
  Camera,
  Check,
  Copy,
  FileText,
  GitBranch,
  GraduationCap,
  Languages,
  Loader2,
  Mic,
  Search,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react";
import {
  BIBLE_STUDY_MODES,
  SERMON_AUDIENCES,
  SERMON_TYPES,
  buildSermonTimingSchedule,
  type SermonOutputFormat,
} from "@/lib/noctis-bible-studio";
import { cn } from "@/lib/utils";

type StudioTab = "reader" | "sermon" | "study" | "page";
type PublicTrans = "KJV" | "ASV" | "WEB";

type VerseRow = { chapter: number; verse: number; text: string; book?: string; translation?: string };
type PassageResponse = {
  ok: boolean;
  mode?: "passage" | "search";
  error?: string;
  invalidReference?: boolean;
  reference?: string;
  databaseBacked?: boolean;
  book?: {
    name: string;
    testament: string;
    division: string;
    chapterCount: number;
    verseCount: number;
  };
  translations?: Record<PublicTrans, VerseRow[]>;
  crossReferences?: Array<{ to_ref: string; votes: number }>;
  knowledgeGraph?: Array<{
    source_node: string;
    relation: string;
    target_node: string;
    evidence_ref: string;
    notes: string;
  }>;
  strongs?: Array<{
    strongs_id: string;
    language: string;
    lemma: string;
    transliteration: string;
    strongs_def: string;
    kjv_def: string;
  }>;
  commentaries?: Array<{
    title: string;
    source: string;
    chapter: number;
    excerpt: string;
  }>;
  dictionary?: Array<{
    term: string;
    source: string;
    definition: string;
  }>;
  results?: Array<{
    verse_id: string;
    book: string;
    chapter: number;
    verse: number;
    translation: string;
    text: string;
  }>;
};

const QUICK_PASSAGES = [
  "Isaiah 59:1-3",
  "Galatians 5:22-23",
  "Romans 8:28",
  "John 3:16",
  "Psalm 23:1-6",
  "Ephesians 2:8-10",
  "James 2:17-26",
];

export function BibleStudioPanel({
  onAskBibleChat,
}: {
  onAskBibleChat: (prompt: string) => void;
}) {
  const [tab, setTab] = useState<StudioTab>("reader");

  // --- Tab 1: Scripture Reader & 3-Translation Compare ---
  const [refInput, setRefInput] = useState("Isaiah 59:1-3");
  const [readerLoading, setReaderLoading] = useState(false);
  const [readerData, setReaderData] = useState<PassageResponse | null>(null);

  // --- Tab 2: Interactive Sermon Builder ---
  const [sermonTopic, setSermonTopic] = useState("Freedom and Restoration in Christ");
  const [sermonScripture, setSermonScripture] = useState("Galatians 5:1-6");
  const [sermonDuration, setSermonDuration] = useState(45);
  const [sermonPages, setSermonPages] = useState(4);
  const [sermonType, setSermonType] = useState("expository");
  const [sermonTranslation, setSermonTranslation] = useState<PublicTrans>("KJV");
  const [sermonAudience, setSermonAudience] = useState<string>("Prison Ministry");
  const [sermonFormat, setSermonFormat] = useState<SermonOutputFormat>("full-manuscript");
  const [largePrintPreview, setLargePrintPreview] = useState(false);
  const [sermonLoading, setSermonLoading] = useState(false);
  const [sermonOutput, setSermonOutput] = useState("");
  const [sermonError, setSermonError] = useState("");

  // --- Tab 3: 15 Bible Study Modes ---
  const [studyModeId, setStudyModeId] = useState("verse-by-verse");
  const [studyTopic, setStudyTopic] = useState("Isaiah 59:1-3");
  const [studyTranslation, setStudyTranslation] = useState<PublicTrans>("KJV");
  const [studyAudience, setStudyAudience] = useState("Small Group / Adults");
  const [studyLoading, setStudyLoading] = useState(false);
  const [studyOutput, setStudyOutput] = useState("");
  const [studyError, setStudyError] = useState("");

  // --- Tab 4: Multimodal Bible Page & Notes Analyzer ---
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [pagePreviewUrl, setPagePreviewUrl] = useState("");
  const [pageImageBase64, setPageImageBase64] = useState("");
  const [pageMimeType, setPageMimeType] = useState("image/jpeg");
  const [pagePastedText, setPagePastedText] = useState("");
  const [pageDetail, setPageDetail] = useState("7-layer");
  const [pageTranslation, setPageTranslation] = useState<PublicTrans>("KJV");
  const [pageLoading, setPageLoading] = useState(false);
  const [pageOutput, setPageOutput] = useState("");
  const [pageError, setPageError] = useState("");
  const [pageDetectedRefs, setPageDetectedRefs] = useState<string[]>([]);

  const [copiedId, setCopiedId] = useState("");

  const sermonSchedule = useMemo(() => buildSermonTimingSchedule(sermonDuration), [sermonDuration]);
  const selectedStudyMode = useMemo(
    () => BIBLE_STUDY_MODES.find((m) => m.id === studyModeId) || BIBLE_STUDY_MODES[0]!,
    [studyModeId],
  );

  async function copyContent(text: string, id: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(""), 1800);
    } catch {
      /* ignore clipboard refusal */
    }
  }

  async function lookupPassage(target?: string) {
    const q = (target ?? refInput).trim();
    if (!q) return;
    if (target) setRefInput(target);
    setReaderLoading(true);
    try {
      const res = await fetch("/api/noctis/bible", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "passage", ref: q, translations: ["KJV", "ASV", "WEB"] }),
      });
      const data = (await res.json()) as PassageResponse;
      setReaderData(data);
    } catch {
      setReaderData({ ok: false, error: "Could not reach Noctis Scripture Database." });
    } finally {
      setReaderLoading(false);
    }
  }

  async function generateSermon() {
    setSermonLoading(true);
    setSermonError("");
    try {
      const res = await fetch("/api/noctis/bible", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "sermon",
          topic: sermonTopic,
          scripture: sermonScripture,
          durationMinutes: sermonDuration,
          pageCount: sermonPages,
          sermonType,
          translation: sermonTranslation,
          audience: sermonAudience,
          format: sermonFormat,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; markdown?: string; error?: string };
      if (!data.ok) {
        setSermonError(data.error || "Sermon generation failed.");
      } else {
        setSermonOutput(data.markdown || "");
      }
    } catch {
      setSermonError("Network error while generating sermon.");
    } finally {
      setSermonLoading(false);
    }
  }

  async function generateStudy() {
    setStudyLoading(true);
    setStudyError("");
    try {
      const res = await fetch("/api/noctis/bible", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "study",
          mode: studyModeId,
          passageOrTopic: studyTopic,
          translation: studyTranslation,
          audience: studyAudience,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; markdown?: string; error?: string };
      if (!data.ok) {
        setStudyError(data.error || "Bible study generation failed.");
      } else {
        setStudyOutput(data.markdown || "");
      }
    } catch {
      setStudyError("Network error while generating study.");
    } finally {
      setStudyLoading(false);
    }
  }

  function handlePageFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPageError("");
    setPageMimeType(file.type || "image/jpeg");
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      setPagePreviewUrl(result);
      setPageImageBase64(result);
    };
    reader.readAsDataURL(file);
  }

  async function analyzeUploadedPage() {
    setPageLoading(true);
    setPageError("");
    setPageDetectedRefs([]);
    try {
      const res = await fetch("/api/noctis/bible", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "analyze-page",
          imageBase64: pageImageBase64,
          mimeType: pageMimeType,
          extractedText: pagePastedText,
          detailLevel: pageDetail,
          translation: pageTranslation,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        markdown?: string;
        error?: string;
        detectedReferences?: string[];
      };
      if (!data.ok) {
        setPageError(data.error || "Could not analyze page.");
      } else {
        setPageOutput(data.markdown || "");
        setPageDetectedRefs(data.detectedReferences || []);
      }
    } catch {
      setPageError("Network error while analyzing page.");
    } finally {
      setPageLoading(false);
    }
  }

  return (
    <div className="w-full space-y-4">
      {/* Studio Banner */}
      <div className="rounded-2xl border border-[#e4b86a]/30 bg-gradient-to-br from-[#1b1710] via-[#121622] to-[#0f131d] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#e4b86a]/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#e4b86a]">
                <ShieldCheck className="size-3" />
                NOCTIS-BIBLE-001 · PostgreSQL Verified
              </span>
              <span className="text-[11px] text-zinc-400">
                {"66 Books · 93k Verses (KJV/ASV/WEB) · 102k Cross-Refs · 14k Strong's · 3.9k Easton's · 1.2k Matthew Henry"}
              </span>
            </div>
            <p className="mt-1 text-xs text-zinc-300">
              {"Deterministic verbatim Scripture retrieval, 3-translation comparison, 15-type Sermon Builder, 15 Bible Study modes & multimodal Bible page analysis."}
            </p>
          </div>
        </div>

        {/* 4 Inner Studio Tabs */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {[
            { id: "reader" as const, label: "Scripture & Compare", icon: BookOpen },
            { id: "sermon" as const, label: "Sermon Builder (15)", icon: Mic },
            { id: "study" as const, label: "Bible Study (15)", icon: GraduationCap },
            { id: "page" as const, label: "Bible Page / Notes OCR", icon: Camera },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
                  tab === item.id
                    ? "bg-[#e4b86a] text-[#0b1220] shadow-xs"
                    : "bg-white/10 text-zinc-200 hover:bg-white/15",
                )}
              >
                <Icon className="size-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* =====================================================================
          TAB 1: SCRIPTURE READER, 3-TRANSLATION COMPARE & KNOWLEDGE GRAPH
      ===================================================================== */}
      {tab === "reader" ? (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void lookupPassage();
            }}
            className="flex flex-wrap gap-2"
          >
            <div className="relative min-w-[240px] flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={refInput}
                onChange={(e) => setRefInput(e.target.value)}
                placeholder="Enter passage (Isaiah 59:1-3, Romans 8:28) or phrase (Where does Jesus weep?)"
                className="w-full rounded-xl border border-white/15 bg-[#151924] py-2.5 pl-10 pr-4 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-[#e4b86a] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={readerLoading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#e4b86a] px-4 py-2.5 text-xs font-bold text-[#0b1220] hover:bg-[#f0c97e] disabled:opacity-60 transition"
            >
              {readerLoading ? <Loader2 className="size-4 animate-spin" /> : <BookMarked className="size-4" />}
              <span>Retrieve Verbatim</span>
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-1.5">
            {QUICK_PASSAGES.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => void lookupPassage(p)}
                className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-medium text-zinc-300 hover:border-[#e4b86a]/60 hover:text-[#e4b86a] transition"
              >
                {p}
              </button>
            ))}
          </div>

          {readerData && !readerData.ok ? (
            <div className="rounded-2xl border border-red-400/40 bg-red-950/35 p-4 text-sm text-red-200">
              <p className="font-semibold">
                {readerData.invalidReference ? "Nonexistent Canonical Bible Reference Rejected" : "Lookup Error"}
              </p>
              <p className="mt-1 text-xs text-red-200/90">{readerData.error}</p>
            </div>
          ) : null}

          {readerData?.ok && readerData.mode === "search" ? (
            <div className="space-y-2 rounded-2xl border border-white/10 bg-[#141824] p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#e4b86a]">
                {`PostgreSQL Full-Text Scripture Matches (${readerData.results?.length || 0})`}
              </p>
              {(readerData.results || []).length === 0 ? (
                <p className="text-xs text-zinc-400">No matching verses found. Try another biblical phrase or reference.</p>
              ) : (
                <div className="space-y-2">
                  {(readerData.results || []).map((hit) => (
                    <div
                      key={hit.verse_id}
                      className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-white/10 bg-[#1a2030] p-3"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-[#e4b86a]">
                          {`${hit.book} ${hit.chapter}:${hit.verse} (${hit.translation})`}
                        </p>
                        <p className="mt-1 text-sm leading-relaxed text-zinc-100">{hit.text}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void lookupPassage(`${hit.book} ${hit.chapter}:${hit.verse}`)}
                        className="shrink-0 rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-zinc-200 hover:bg-white/15"
                      >
                        Compare 3 Translations
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : null}

          {readerData?.ok && readerData.mode === "passage" && readerData.translations ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#141824] px-4 py-3">
                <div>
                  <h3 className="text-base font-bold text-zinc-100">{readerData.reference}</h3>
                  {readerData.book ? (
                    <p className="text-xs text-zinc-400">
                      {`${readerData.book.testament} · ${readerData.book.division} · ${readerData.book.chapterCount} chapters · ${readerData.databaseBacked ? "PostgreSQL Exact Match" : "Verified Public Domain"}`}
                    </p>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onAskBibleChat(
                        `Explain ${readerData.reference} using Noctis's 7-Layer Biblical Understanding (literal meaning, historical context, theological meaning, original Hebrew/Greek language, cross-references, practical application, and preaching application).`,
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#e4b86a] px-3.5 py-1.5 text-xs font-bold text-[#0b1220] hover:bg-[#f0c97e]"
                  >
                    <Sparkles className="size-3.5" />
                    <span>7-Layer Exegesis in Chat</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSermonScripture(readerData.reference || refInput);
                      setSermonTopic(`Preaching ${readerData.reference || refInput}`);
                      setTab("sermon");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-zinc-100 hover:bg-white/15"
                  >
                    <Mic className="size-3.5 text-[#e4b86a]" />
                    <span>Build Sermon</span>
                  </button>
                </div>
              </div>

              {/* Side-by-Side 3-Translation Comparison (KJV / ASV / WEB) */}
              <div className="grid gap-3 lg:grid-cols-3">
                {(["KJV", "ASV", "WEB"] as PublicTrans[]).map((tr) => {
                  const list = readerData.translations?.[tr] || [];
                  return (
                    <div
                      key={tr}
                      className="flex flex-col rounded-2xl border border-white/10 bg-[#151a27] p-4"
                    >
                      <div className="mb-2 flex items-center justify-between border-b border-white/10 pb-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#e4b86a]">
                          {tr === "KJV"
                            ? "KJV · King James Version"
                            : tr === "ASV"
                              ? "ASV · American Standard"
                              : "WEB · World English Bible"}
                        </span>
                        <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                          Public Domain
                        </span>
                      </div>
                      <div className="space-y-2 text-sm leading-relaxed text-zinc-100">
                        {list.length === 0 ? (
                          <p className="text-xs text-zinc-400">No verses returned for {tr}.</p>
                        ) : (
                          list.map((v) => (
                            <p key={`${tr}-${v.chapter}-${v.verse}`}>
                              <span className="mr-1.5 font-mono text-xs font-bold text-[#e4b86a]">
                                {v.chapter}:{v.verse}
                              </span>
                              {v.text}
                            </p>
                          ))
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Cross-References, Knowledge Graph & Strong's Lexicon */}
              <div className="grid gap-3 md:grid-cols-2">
                {readerData.crossReferences && readerData.crossReferences.length > 0 ? (
                  <div className="rounded-2xl border border-white/10 bg-[#141824] p-4">
                    <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#e4b86a]">
                      <GitBranch className="size-3.5" />
                      <span>{"Treasury of Scripture Knowledge Cross-References"}</span>
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {readerData.crossReferences.map((cr) => (
                        <button
                          key={cr.to_ref}
                          type="button"
                          onClick={() => void lookupPassage(cr.to_ref)}
                          className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-zinc-200 hover:border-[#e4b86a]/60 hover:text-[#e4b86a] transition"
                        >
                          {cr.to_ref}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}

                {readerData.strongs && readerData.strongs.length > 0 ? (
                  <div className="rounded-2xl border border-white/10 bg-[#141824] p-4">
                    <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-300">
                      <Languages className="size-3.5" />
                      <span>{"Strong's Original-Language Lexicon"}</span>
                    </p>
                    <div className="space-y-1.5">
                      {readerData.strongs.slice(0, 4).map((s) => (
                        <div key={s.strongs_id} className="rounded-lg bg-white/5 px-2.5 py-1.5 text-xs">
                          <span className="font-mono font-bold text-sky-300">{s.strongs_id}</span>{" "}
                          <span className="font-semibold text-zinc-100">{s.lemma}</span>{" "}
                          <span className="italic text-zinc-400">({s.transliteration})</span>
                          <p className="mt-0.5 line-clamp-2 text-[11px] text-zinc-300">
                            {s.strongs_def || s.kjv_def}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>

              {readerData.knowledgeGraph && readerData.knowledgeGraph.length > 0 ? (
                <div className="rounded-2xl border border-white/10 bg-[#141824] p-4">
                  <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-violet-300">
                    <GitBranch className="size-3.5" />
                    <span>Biblical Knowledge Graph Relationships</span>
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {readerData.knowledgeGraph.map((e, i) => (
                      <div key={i} className="rounded-xl border border-white/10 bg-white/5 p-2.5 text-xs">
                        <span className="font-semibold text-zinc-100">{e.source_node}</span>{" "}
                        <span className="rounded bg-violet-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-violet-200">
                          {e.relation}
                        </span>{" "}
                        <span className="font-semibold text-[#e4b86a]">{e.target_node}</span>
                        <p className="mt-1 text-[11px] text-zinc-400">{e.notes}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* Historical Commentary & Easton's Dictionary (Explicitly Separated from Canonical Scripture) */}
              {(readerData.commentaries && readerData.commentaries.length > 0) ||
              (readerData.dictionary && readerData.dictionary.length > 0) ? (
                <div className="grid gap-3 md:grid-cols-2">
                  {readerData.commentaries && readerData.commentaries.length > 0 ? (
                    <div className="rounded-2xl border border-white/10 bg-[#141824] p-4">
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
                          {"Matthew Henry Commentary"}
                        </p>
                        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-zinc-300">
                          Commentary (Not Scripture)
                        </span>
                      </div>
                      <div className="space-y-2">
                        {readerData.commentaries.map((c, idx) => (
                          <div key={idx} className="rounded-xl bg-white/5 p-3 text-xs leading-relaxed text-zinc-200">
                            <p className="font-semibold text-zinc-100">{c.title}</p>
                            <p className="mt-1 line-clamp-6 text-[11px] text-zinc-300">{c.excerpt}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {readerData.dictionary && readerData.dictionary.length > 0 ? (
                    <div className="rounded-2xl border border-white/10 bg-[#141824] p-4">
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <p className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                          {"Easton's Bible Dictionary"}
                        </p>
                        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-zinc-300">
                          Historical Reference
                        </span>
                      </div>
                      <div className="space-y-2">
                        {readerData.dictionary.map((d, idx) => (
                          <div key={idx} className="rounded-xl bg-white/5 p-3 text-xs">
                            <p className="font-semibold text-emerald-200">{d.term}</p>
                            <p className="mt-1 line-clamp-4 text-[11px] leading-relaxed text-zinc-300">
                              {d.definition}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* =====================================================================
          TAB 2: INTERACTIVE SERMON BUILDER (ALL 15 SERMON TYPES)
      ===================================================================== */}
      {tab === "sermon" ? (
        <div className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="space-y-3 rounded-2xl border border-white/10 bg-[#141824] p-4 lg:col-span-2">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-zinc-300">Sermon Topic</span>
                  <input
                    type="text"
                    value={sermonTopic}
                    onChange={(e) => setSermonTopic(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#1b2030] px-3 py-2 text-sm text-zinc-100 focus:border-[#e4b86a] focus:outline-none"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-zinc-300">Primary Scripture</span>
                  <input
                    type="text"
                    value={sermonScripture}
                    onChange={(e) => setSermonScripture(e.target.value)}
                    placeholder="e.g. Galatians 5:1-6 or Isaiah 59:1-3"
                    className="w-full rounded-xl border border-white/15 bg-[#1b2030] px-3 py-2 text-sm text-zinc-100 focus:border-[#e4b86a] focus:outline-none"
                  />
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-zinc-300">Sermon Type (15)</span>
                  <select
                    value={sermonType}
                    onChange={(e) => setSermonType(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#1b2030] px-3 py-2 text-xs text-zinc-100 focus:border-[#e4b86a] focus:outline-none"
                  >
                    {SERMON_TYPES.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-zinc-300">Bible Translation</span>
                  <select
                    value={sermonTranslation}
                    onChange={(e) => setSermonTranslation(e.target.value as PublicTrans)}
                    className="w-full rounded-xl border border-white/15 bg-[#1b2030] px-3 py-2 text-xs text-zinc-100 focus:border-[#e4b86a] focus:outline-none"
                  >
                    <option value="KJV">KJV — King James Version</option>
                    <option value="ASV">ASV — American Standard</option>
                    <option value="WEB">WEB — World English Bible</option>
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-zinc-300">Target Audience</span>
                  <select
                    value={sermonAudience}
                    onChange={(e) => setSermonAudience(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#1b2030] px-3 py-2 text-xs text-zinc-100 focus:border-[#e4b86a] focus:outline-none"
                  >
                    {SERMON_AUDIENCES.map((aud) => (
                      <option key={aud} value={aud}>
                        {aud}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-zinc-300">Duration: {sermonDuration} min</span>
                  <input
                    type="range"
                    min={15}
                    max={60}
                    step={5}
                    value={sermonDuration}
                    onChange={(e) => setSermonDuration(Number(e.target.value))}
                    className="w-full accent-[#e4b86a]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-zinc-300">Target Length: {sermonPages} pages</span>
                  <input
                    type="range"
                    min={1}
                    max={8}
                    step={1}
                    value={sermonPages}
                    onChange={(e) => setSermonPages(Number(e.target.value))}
                    className="w-full accent-[#e4b86a]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-zinc-300">Preaching Format</span>
                  <select
                    value={sermonFormat}
                    onChange={(e) => setSermonFormat(e.target.value as SermonOutputFormat)}
                    className="w-full rounded-xl border border-white/15 bg-[#1b2030] px-3 py-2 text-xs text-zinc-100 focus:border-[#e4b86a] focus:outline-none"
                  >
                    <option value="full-manuscript">Full Sermon Manuscript</option>
                    <option value="pulpit-outline">Pulpit-Friendly Outline</option>
                    <option value="large-print">Large-Print Preaching Notes</option>
                    <option value="discussion-sermon">Discussion-Based Sermon</option>
                  </select>
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={sermonLoading}
                  onClick={() => void generateSermon()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#e4b86a] px-4 py-2.5 text-xs font-bold text-[#0b1220] hover:bg-[#f0c97e] disabled:opacity-60 transition"
                >
                  {sermonLoading ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
                  <span>{sermonLoading ? "Building Verified Sermon..." : "Generate Sermon"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLargePrintPreview((v) => !v)}
                  className={cn(
                    "rounded-xl border px-3 py-2 text-xs font-semibold transition",
                    largePrintPreview
                      ? "border-[#e4b86a] bg-[#e4b86a]/15 text-[#e4b86a]"
                      : "border-white/15 bg-white/5 text-zinc-300 hover:bg-white/10",
                  )}
                >
                  {largePrintPreview ? "Large-Print Pulpit Mode: ON" : "Large-Print Pulpit Mode"}
                </button>
              </div>
              {sermonError ? <p className="text-xs text-red-300">{sermonError}</p> : null}
            </div>

            {/* Live Timing Schedule Card */}
            <div className="rounded-2xl border border-white/10 bg-[#141824] p-4">
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#e4b86a]">
                {`Pulpit Timing Schedule (${sermonDuration} min)`}
              </p>
              <div className="space-y-1.5">
                {sermonSchedule.map((row) => (
                  <div
                    key={row.section}
                    className="flex items-center justify-between rounded-lg bg-white/5 px-2.5 py-1.5 text-xs"
                  >
                    <span className="text-zinc-200">{row.section}</span>
                    <span className="font-mono font-bold text-[#e4b86a]">{row.minutes}m</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {sermonOutput ? (
            <div className="rounded-2xl border border-[#e4b86a]/30 bg-[#121622] p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#e4b86a]">
                  Verified Sermon Package
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void copyContent(sermonOutput, "sermon")}
                    className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-xs font-semibold text-zinc-200 hover:bg-white/15"
                  >
                    {copiedId === "sermon" ? <Check className="size-3.5 text-emerald-400" /> : <Copy className="size-3.5" />}
                    <span>{copiedId === "sermon" ? "Copied" : "Copy"}</span>
                  </button>
                </div>
              </div>
              <pre
                className={cn(
                  "whitespace-pre-wrap font-sans text-zinc-100",
                  largePrintPreview ? "text-lg leading-9" : "text-sm leading-7",
                )}
              >
                {sermonOutput}
              </pre>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* =====================================================================
          TAB 3: BIBLE STUDY & TEACHING STUDIO (ALL 15 MODES)
      ===================================================================== */}
      {tab === "study" ? (
        <div className="space-y-4">
          <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {BIBLE_STUDY_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setStudyModeId(m.id);
                  setStudyTopic(m.defaultPromptHint);
                }}
                className={cn(
                  "rounded-xl border p-2.5 text-left transition",
                  studyModeId === m.id
                    ? "border-[#e4b86a] bg-[#e4b86a]/15 text-zinc-50"
                    : "border-white/10 bg-[#141824] text-zinc-300 hover:border-white/25",
                )}
              >
                <p className="text-xs font-semibold">{m.label}</p>
                <p className="mt-0.5 line-clamp-2 text-[10px] text-zinc-400">{m.description}</p>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-white/10 bg-[#141824] p-4">
            <label className="min-w-[220px] flex-1 space-y-1">
              <span className="text-xs font-semibold text-zinc-300">
                {`Passage or Topic for ${selectedStudyMode.label}`}
              </span>
              <input
                type="text"
                value={studyTopic}
                onChange={(e) => setStudyTopic(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#1b2030] px-3 py-2 text-sm text-zinc-100 focus:border-[#e4b86a] focus:outline-none"
              />
            </label>
            <label className="w-40 space-y-1">
              <span className="text-xs font-semibold text-zinc-300">Translation</span>
              <select
                value={studyTranslation}
                onChange={(e) => setStudyTranslation(e.target.value as PublicTrans)}
                className="w-full rounded-xl border border-white/15 bg-[#1b2030] px-3 py-2 text-xs text-zinc-100"
              >
                <option value="KJV">KJV</option>
                <option value="ASV">ASV</option>
                <option value="WEB">WEB</option>
              </select>
            </label>
            <label className="w-48 space-y-1">
              <span className="text-xs font-semibold text-zinc-300">Class / Audience</span>
              <input
                type="text"
                value={studyAudience}
                onChange={(e) => setStudyAudience(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#1b2030] px-3 py-2 text-xs text-zinc-100"
              />
            </label>
            <button
              type="button"
              disabled={studyLoading}
              onClick={() => void generateStudy()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#e4b86a] px-4 py-2.5 text-xs font-bold text-[#0b1220] hover:bg-[#f0c97e] disabled:opacity-60"
            >
              {studyLoading ? <Loader2 className="size-4 animate-spin" /> : <GraduationCap className="size-4" />}
              <span>{studyLoading ? "Generating..." : "Build Study Pack"}</span>
            </button>
          </div>
          {studyError ? <p className="text-xs text-red-300">{studyError}</p> : null}

          {studyOutput ? (
            <div className="rounded-2xl border border-white/15 bg-[#121622] p-4">
              <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#e4b86a]">
                  {selectedStudyMode.label}
                </span>
                <button
                  type="button"
                  onClick={() => void copyContent(studyOutput, "study")}
                  className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-xs font-semibold text-zinc-200 hover:bg-white/15"
                >
                  {copiedId === "study" ? <Check className="size-3.5 text-emerald-400" /> : <Copy className="size-3.5" />}
                  <span>{copiedId === "study" ? "Copied" : "Copy"}</span>
                </button>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-sm leading-7 text-zinc-100">{studyOutput}</pre>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* =====================================================================
          TAB 4: MULTIMODAL BIBLE PAGE & SERMON NOTES ANALYZER
      ===================================================================== */}
      {tab === "page" ? (
        <div className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-3 rounded-2xl border border-white/10 bg-[#141824] p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#e4b86a]">
                {"Upload Bible Page Photo or Handwritten Sermon Notes"}
              </p>
              <p className="text-xs text-zinc-400">
                {"Noctis reads the image via Vision OCR, ignores edition page numbers, matches every Book/Chapter/Verse against our PostgreSQL Bible database, and separates Scripture from commentary notes."}
              </p>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handlePageFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[#e4b86a]/45 bg-white/5 p-6 text-center hover:bg-white/10 transition"
              >
                <Upload className="size-6 text-[#e4b86a]" />
                <span className="text-xs font-semibold text-zinc-100">
                  {pagePreviewUrl ? "Change Bible Page / Notes Image" : "Click to Upload Bible Page Photo or Notes"}
                </span>
                <span className="text-[11px] text-zinc-400">JPG, PNG, or WEBP</span>
              </button>
              {pagePreviewUrl ? (
                <img
                  src={pagePreviewUrl}
                  alt="Uploaded Bible page preview"
                  className="max-h-56 w-full rounded-xl border border-white/10 object-contain bg-black"
                />
              ) : null}
            </div>

            <div className="space-y-3 rounded-2xl border border-white/10 bg-[#141824] p-4">
              <label className="block space-y-1">
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                  {"Or Paste Commentary / Sermon Notes / Bible Excerpt"}
                </span>
                <textarea
                  rows={6}
                  value={pagePastedText}
                  onChange={(e) => setPagePastedText(e.target.value)}
                  placeholder="Paste text from a PDF commentary, study sheet, or sermon notes (e.g. 'Isaiah 59:1-3 shows God's arm is not too short to save...')"
                  className="w-full rounded-xl border border-white/15 bg-[#1b2030] p-3 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-[#e4b86a] focus:outline-none"
                />
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-zinc-300">Analysis Depth</span>
                  <select
                    value={pageDetail}
                    onChange={(e) => setPageDetail(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#1b2030] px-3 py-2 text-xs text-zinc-100"
                  >
                    <option value="7-layer">7-Layer Biblical Explanation</option>
                    <option value="study-notes">Study Notes + Discussion Questions</option>
                    <option value="sermon-points">3 Preaching Points</option>
                    <option value="summary">Plain Summary (Scripture vs Commentary)</option>
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-zinc-300">Verify Against Translation</span>
                  <select
                    value={pageTranslation}
                    onChange={(e) => setPageTranslation(e.target.value as PublicTrans)}
                    className="w-full rounded-xl border border-white/15 bg-[#1b2030] px-3 py-2 text-xs text-zinc-100"
                  >
                    <option value="KJV">KJV — King James Version</option>
                    <option value="ASV">ASV — American Standard</option>
                    <option value="WEB">WEB — World English Bible</option>
                  </select>
                </label>
              </div>

              <button
                type="button"
                disabled={pageLoading || (!pageImageBase64 && !pagePastedText.trim())}
                onClick={() => void analyzeUploadedPage()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#e4b86a] px-4 py-2.5 text-xs font-bold text-[#0b1220] hover:bg-[#f0c97e] disabled:opacity-50"
              >
                {pageLoading ? <Loader2 className="size-4 animate-spin" /> : <FileText className="size-4" />}
                <span>{pageLoading ? "Analyzing & Matching PostgreSQL..." : "Analyze & Verify Page"}</span>
              </button>
              {pageError ? <p className="text-xs text-red-300">{pageError}</p> : null}
            </div>
          </div>

          {pageOutput ? (
            <div className="rounded-2xl border border-[#e4b86a]/30 bg-[#121622] p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#e4b86a]">
                    Verified Page Analysis
                  </span>
                  {pageDetectedRefs.map((ref) => (
                    <span
                      key={ref}
                      className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300"
                    >
                      {ref}
                    </span>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => void copyContent(pageOutput, "page")}
                  className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-xs font-semibold text-zinc-200 hover:bg-white/15"
                >
                  {copiedId === "page" ? <Check className="size-3.5 text-emerald-400" /> : <Copy className="size-3.5" />}
                  <span>{copiedId === "page" ? "Copied" : "Copy"}</span>
                </button>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-sm leading-7 text-zinc-100">{pageOutput}</pre>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
