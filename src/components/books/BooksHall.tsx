import { useEffect, useMemo, useState } from "react";
import {
  BookMarked,
  BookOpen,
  CheckCircle2,
  Clock,
  ExternalLink,
  Globe,
  Loader2,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { ClinicFrame } from "@/components/layout/ClinicFrame";
import {
  BOOKS_CATALOG,
  BOOK_CATEGORIES,
  buildBookStudyPrompt,
  countBooksByCategory,
  type BookCategoryId,
  type NoctisBook,
} from "@/lib/books-catalog";
import { openNoctis } from "@/lib/ask-noctis";
import { cn } from "@/lib/utils";

const SAVED_BOOKS_KEY = "noctis-saved-books-v1";
const STATUS_BOOKS_KEY = "noctis-book-status-v1";

type ReadingStatus = "want" | "reading" | "finished";

type OpenLibraryHit = {
  key: string;
  title: string;
  author: string;
  year: string;
  coverUrl?: string;
  readUrl: string;
  subjects: string[];
};

function readSavedIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = JSON.parse(window.localStorage.getItem(SAVED_BOOKS_KEY) || "[]");
    return Array.isArray(raw) ? raw.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

function readStatusMap(): Record<string, ReadingStatus> {
  if (typeof window === "undefined") return {};
  try {
    const raw = JSON.parse(window.localStorage.getItem(STATUS_BOOKS_KEY) || "{}");
    return raw && typeof raw === "object" ? (raw as Record<string, ReadingStatus>) : {};
  } catch {
    return {};
  }
}

export function BooksHall() {
  return (
    <ClinicFrame wide>
      <header className="px-1">
        <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">
          <BookOpen className="size-3.5" />
          Noctis World Library
        </p>
        <h1 className="mt-1 font-display text-2xl font-semibold">Books</h1>
        <p className="mt-1 text-sm text-muted">
          {BOOKS_CATALOG.length} curated classics, African heritage volumes, open university textbooks, and standards — plus live search across 20M+ global books in Open Library.
        </p>
      </header>
      <BooksShelfPanel />
    </ClinicFrame>
  );
}

export function BooksShelfPanel({
  compact = false,
  onAskBook,
}: {
  compact?: boolean;
  onAskBook?: (prompt: string) => void;
}) {
  const [category, setCategory] = useState<BookCategoryId | "all" | "saved">("all");
  const [query, setQuery] = useState("");
  const [savedIds, setSavedIds] = useState<string[]>(() => readSavedIds());
  const [statusMap, setStatusMap] = useState<Record<string, ReadingStatus>>(() => readStatusMap());
  const [activeBook, setActiveBook] = useState<NoctisBook | null>(null);

  // Live Open Library global search state
  const [globalHits, setGlobalHits] = useState<OpenLibraryHit[]>([]);
  const [globalBusy, setGlobalBusy] = useState(false);
  const [globalErr, setGlobalErr] = useState<string | null>(null);
  const [globalSearchedQuery, setGlobalSearchedQuery] = useState("");

  const counts = useMemo(() => countBooksByCategory(), []);

  useEffect(() => {
    try {
      window.localStorage.setItem(SAVED_BOOKS_KEY, JSON.stringify(savedIds));
    } catch {
      /* ignore storage quota */
    }
  }, [savedIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STATUS_BOOKS_KEY, JSON.stringify(statusMap));
    } catch {
      /* ignore storage quota */
    }
  }, [statusMap]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return BOOKS_CATALOG.filter((b) => {
      if (category === "saved" && !savedIds.includes(b.id)) return false;
      if (category !== "all" && category !== "saved" && b.category !== category) return false;
      if (!q) return true;
      const hay = `${b.title} ${b.author} ${b.region} ${b.category} ${b.summary} ${b.sourceLabel}`.toLowerCase();
      return hay.includes(q);
    });
  }, [category, query, savedIds]);

  function toggleSave(id: string) {
    setSavedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev]));
  }

  function setBookStatus(id: string, next: ReadingStatus) {
    setStatusMap((prev) => ({ ...prev, [id]: next }));
  }

  function triggerAsk(prompt: string) {
    setActiveBook(null);
    if (onAskBook) {
      onAskBook(prompt);
    } else {
      openNoctis(prompt);
    }
  }

  async function searchOpenLibrary() {
    const q = query.trim();
    if (!q || globalBusy) return;
    setGlobalBusy(true);
    setGlobalErr(null);
    setGlobalSearchedQuery(q);
    try {
      const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=12&fields=key,title,author_name,first_publish_year,cover_i,subject`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Open Library returned HTTP ${res.status}`);
      const json = (await res.json()) as {
        docs?: Array<{
          key?: string;
          title?: string;
          author_name?: string[];
          first_publish_year?: number;
          cover_i?: number;
          subject?: string[];
        }>;
      };
      const docs = (json.docs ?? [])
        .filter((d) => Boolean(d.key && d.title))
        .map((d) => ({
          key: d.key!,
          title: d.title!,
          author: d.author_name?.[0] || "Unknown Author",
          year: d.first_publish_year ? String(d.first_publish_year) : "Classic",
          coverUrl: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-M.jpg` : undefined,
          readUrl: `https://openlibrary.org${d.key}`,
          subjects: (d.subject ?? []).slice(0, 3),
        }));
      setGlobalHits(docs);
      if (docs.length === 0) setGlobalErr(`No global Open Library results found for "${q}".`);
    } catch {
      setGlobalErr("Could not reach Open Library right now. Browse the curated shelf below or try again.");
    } finally {
      setGlobalBusy(false);
    }
  }

  return (
    <div className={cn("space-y-4", compact ? "w-full" : "px-1 pb-12")}>
      {/* Search + Live Open Library trigger */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-subtle" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && query.trim().length >= 2) {
                void searchOpenLibrary();
              }
            }}
            placeholder={`Search ${BOOKS_CATALOG.length} curated books or press Enter to search 20M+ global books…`}
            className={cn(
              "min-h-10 w-full rounded-full border pl-10 pr-4 text-sm outline-none transition",
              compact
                ? "border-white/15 bg-[#232323] text-zinc-100 placeholder:text-zinc-500 focus:border-[#e4b86a]"
                : "border-border bg-surface text-fg placeholder:text-subtle focus:border-primary",
            )}
          />
        </div>
        <button
          type="button"
          disabled={!query.trim() || globalBusy}
          onClick={() => void searchOpenLibrary()}
          className={cn(
            "inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition disabled:opacity-50",
            compact
              ? "bg-[#e4b86a] text-[#0b1220] hover:bg-[#f0c97e]"
              : "bg-primary text-primary-fg hover:opacity-90",
          )}
        >
          {globalBusy ? <Loader2 className="size-3.5 animate-spin" /> : <Globe className="size-3.5" />}
          <span>Search World Books</span>
        </button>
      </div>

      {/* Category Pills */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        {BOOK_CATEGORIES.map((cat) => {
          const active = category === cat.id;
          const count =
            cat.id === "all"
              ? BOOKS_CATALOG.length
              : cat.id === "saved"
                ? savedIds.length
                : counts[cat.id];
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={cn(
                "shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition",
                active
                  ? compact
                    ? "bg-[#e4b86a] text-[#0b1220]"
                    : "bg-primary text-primary-fg"
                  : compact
                    ? "bg-[#262626] text-zinc-300 ring-1 ring-white/10 hover:bg-white/10"
                    : "bg-surface text-muted shadow-border hover:text-fg",
              )}
            >
              {cat.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Live Open Library Results (when searched) */}
      {globalErr ? (
        <p className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
          {globalErr}
        </p>
      ) : null}

      {globalHits.length > 0 ? (
        <section
          className={cn(
            "rounded-2xl p-4 space-y-3",
            compact ? "bg-[#1e1e1e] ring-1 ring-[#e4b86a]/30" : "bg-surface shadow-border border border-primary/30",
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">
                Open Library World Catalog · &ldquo;{globalSearchedQuery}&rdquo;
              </p>
              <p className={cn("text-xs", compact ? "text-zinc-400" : "text-muted")}>
                {globalHits.length} global editions found — click Study with Noctis in your selected language.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setGlobalHits([]);
                setGlobalSearchedQuery("");
                setGlobalErr(null);
              }}
              className="rounded-full p-1.5 text-muted hover:bg-white/10"
              aria-label="Clear Open Library results"
            >
              <X className="size-4" />
            </button>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {globalHits.map((hit) => (
              <div
                key={hit.key}
                className={cn(
                  "flex gap-3 rounded-xl p-3",
                  compact ? "bg-[#282828] ring-1 ring-white/10" : "bg-elevated",
                )}
              >
                {hit.coverUrl ? (
                  <img
                    src={hit.coverUrl}
                    alt=""
                    loading="lazy"
                    className="h-20 w-14 shrink-0 rounded-lg bg-black/40 object-cover"
                  />
                ) : (
                  <div className="grid h-20 w-14 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-amber-700/70 to-slate-900 text-amber-100">
                    <BookOpen className="size-5" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <h3 className={cn("line-clamp-2 text-sm font-semibold leading-snug", compact ? "text-zinc-100" : "text-fg")}>
                    {hit.title}
                  </h3>
                  <p className={cn("mt-0.5 truncate text-xs", compact ? "text-zinc-400" : "text-muted")}>
                    {hit.author} · {hit.year}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        triggerAsk(
                          buildBookStudyPrompt({ title: hit.title, author: hit.author, year: hit.year }, "summary"),
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-[11px] font-semibold text-primary-fg"
                    >
                      <Sparkles className="size-3" />
                      Study
                    </button>
                    <a
                      href={hit.readUrl}
                      target="_blank"
                      rel="noreferrer"
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold",
                        compact ? "bg-white/10 text-zinc-200 hover:bg-white/15" : "bg-surface text-muted hover:text-fg",
                      )}
                    >
                      Open <ExternalLink className="size-3" />
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* Curated Book Grid */}
      {filtered.length === 0 ? (
        <div
          className={cn(
            "rounded-2xl p-6 text-center text-sm",
            compact ? "bg-[#232323] text-zinc-400 ring-1 ring-white/10" : "bg-surface text-muted shadow-border",
          )}
        >
          {category === "saved"
            ? "Your Saved Shelf is empty. Tap the bookmark icon on any book to save it for later."
            : `No curated books matched "${query}". Click "Search World Books" above to search 20M+ titles in Open Library.`}
        </div>
      ) : (
        <div className={cn("grid gap-3", compact ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3")}>
          {filtered.map((book) => {
            const isSaved = savedIds.includes(book.id);
            const st = statusMap[book.id];
            return (
              <article
                key={book.id}
                className={cn(
                  "flex flex-col overflow-hidden rounded-2xl transition",
                  compact
                    ? "bg-[#232323] ring-1 ring-white/10 hover:ring-[#e4b86a]/50"
                    : "bg-surface shadow-border hover:ring-1 hover:ring-primary/50",
                )}
              >
                {/* Book Spine / Cover Banner */}
                <div className={cn("relative bg-gradient-to-br p-4 text-white", book.accent)}>
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded-full bg-black/35 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-100">
                      {book.access}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleSave(book.id)}
                      aria-label={isSaved ? "Remove from Saved Shelf" : "Save to Shelf"}
                      className={cn(
                        "grid size-8 place-items-center rounded-full transition",
                        isSaved ? "bg-[#e4b86a] text-[#0b1220]" : "bg-black/35 text-white/90 hover:bg-black/55",
                      )}
                    >
                      <BookMarked className="size-4" />
                    </button>
                  </div>
                  <h2 className="mt-3 font-display text-base font-semibold leading-snug line-clamp-2">
                    {book.title}
                  </h2>
                  <p className="mt-1 text-xs text-white/80 truncate">
                    {book.author} · {book.year}
                  </p>
                </div>

                {/* Body */}
                <div className="flex flex-1 flex-col p-4">
                  <div className={cn("flex flex-wrap items-center gap-2 text-[11px]", compact ? "text-zinc-400" : "text-subtle")}>
                    <span>{book.region}</span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="size-3" />
                      {book.readingTime}
                    </span>
                    {st ? (
                      <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
                        <CheckCircle2 className="size-3" />
                        {st === "finished" ? "Finished" : st === "reading" ? "Reading" : "Queued"}
                      </span>
                    ) : null}
                  </div>
                  <p className={cn("mt-2 flex-1 text-xs leading-relaxed line-clamp-3", compact ? "text-zinc-300" : "text-muted")}>
                    {book.summary}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setActiveBook(book)}
                      className={cn(
                        "inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition",
                        compact
                          ? "bg-[#e4b86a] text-[#0b1220] hover:bg-[#f0c97e]"
                          : "bg-primary text-primary-fg hover:opacity-90",
                      )}
                    >
                      <BookOpen className="size-3.5" />
                      Open &amp; Read
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerAsk(buildBookStudyPrompt(book, "summary"))}
                      className={cn(
                        "inline-flex min-h-9 items-center justify-center gap-1 rounded-xl px-3 text-xs font-semibold transition",
                        compact
                          ? "bg-white/10 text-zinc-100 hover:bg-white/15"
                          : "bg-elevated text-fg hover:bg-elevated/80",
                      )}
                    >
                      <Sparkles className="size-3.5 text-[#e4b86a]" />
                      Ask Noctis
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Book Reader & Study Modal */}
      {activeBook ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={activeBook.title}
          onClick={() => setActiveBook(null)}
        >
          <div
            className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/15 bg-[#12161f] text-zinc-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className={cn("bg-gradient-to-br p-6 text-white", activeBook.accent)}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-200">
                    {activeBook.access} · {activeBook.sourceLabel}
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-semibold leading-tight">
                    {activeBook.title}
                  </h2>
                  <p className="mt-1 text-sm text-white/85">
                    {activeBook.author} · {activeBook.year} · {activeBook.region} · {activeBook.pages} pages ({activeBook.readingTime})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveBook(null)}
                  aria-label="Close book reader"
                  className="grid size-9 shrink-0 place-items-center rounded-full bg-black/35 text-white hover:bg-black/55"
                >
                  <X className="size-5" />
                </button>
              </div>
            </div>

            <div className="space-y-5 p-6">
              {/* Reading Status & Save Bar */}
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    ["want", "Want to read"],
                    ["reading", "Reading now"],
                    ["finished", "Finished"],
                  ] as const
                ).map(([st, label]) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setBookStatus(activeBook.id, st)}
                    className={cn(
                      "rounded-full px-3 py-1.5 text-xs font-semibold transition",
                      statusMap[activeBook.id] === st
                        ? "bg-emerald-500 text-slate-950"
                        : "bg-white/10 text-zinc-300 hover:bg-white/15",
                    )}
                  >
                    {label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => toggleSave(activeBook.id)}
                  className={cn(
                    "ml-auto inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold",
                    savedIds.includes(activeBook.id)
                      ? "bg-[#e4b86a] text-[#0b1220]"
                      : "bg-white/10 text-zinc-200 hover:bg-white/15",
                  )}
                >
                  <BookMarked className="size-3.5" />
                  {savedIds.includes(activeBook.id) ? "Saved" : "Save"}
                </button>
              </div>

              {/* Excerpt */}
              <section className="rounded-2xl border border-[#e4b86a]/30 bg-white/[0.04] p-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#e4b86a]">
                  Opening Excerpt / Reader Note
                </p>
                <blockquote className="mt-2 font-serif text-sm italic leading-relaxed text-zinc-100">
                  &ldquo;{activeBook.excerpt}&rdquo;
                </blockquote>
              </section>

              {/* Overview & Takeaways */}
              <section className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Overview</p>
                <p className="text-sm leading-relaxed text-zinc-200">{activeBook.summary}</p>
                <ul className="mt-2 space-y-1.5">
                  {activeBook.keyTakeaways.map((point) => (
                    <li key={point} className="flex items-start gap-2 text-xs leading-relaxed text-zinc-300">
                      <span className="mt-1 size-1.5 shrink-0 rounded-full bg-[#e4b86a]" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </section>

              {/* Chapters */}
              <section>
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Key Chapters &amp; Structure</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {activeBook.chapters.map((ch) => (
                    <span
                      key={ch}
                      className="rounded-xl border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs text-zinc-200"
                    >
                      {ch}
                    </span>
                  ))}
                </div>
              </section>

              {/* Actions: Full Text + Ask Noctis in any language */}
              <div className="flex flex-wrap gap-2 border-t border-white/10 pt-4">
                {activeBook.readUrl ? (
                  <a
                    href={activeBook.readUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#e4b86a] px-4 text-xs font-semibold text-[#0b1220] hover:bg-[#f0c97e]"
                  >
                    <ExternalLink className="size-3.5" />
                    Read Full Edition ({activeBook.sourceLabel})
                  </a>
                ) : null}
                <button
                  type="button"
                  onClick={() => triggerAsk(buildBookStudyPrompt(activeBook, "summary"))}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-white/10 px-4 text-xs font-semibold text-white hover:bg-white/15"
                >
                  <Sparkles className="size-3.5 text-[#e4b86a]" />
                  Summarize with Noctis
                </button>
                <button
                  type="button"
                  onClick={() => triggerAsk(buildBookStudyPrompt(activeBook, "guide"))}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-white/10 px-4 text-xs font-semibold text-white hover:bg-white/15"
                >
                  Chapter Study Guide
                </button>
                <button
                  type="button"
                  onClick={() => triggerAsk(buildBookStudyPrompt(activeBook, "quiz"))}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-white/10 px-4 text-xs font-semibold text-white hover:bg-white/15"
                >
                  5-Question Quiz
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
