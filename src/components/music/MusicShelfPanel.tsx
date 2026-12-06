import { useMemo, useState } from "react";
import { ExternalLink, Music2, Play, Search, Sparkles, X } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { MUSIC_POSTS } from "@/lib/music-feed";
import { hymnSeedPosts, hymnOfPost } from "@/lib/hymn-desk";
import { isMusicPost } from "@/lib/music-asset";
import type { FeedPost } from "@/lib/feed-data";
import { cn } from "@/lib/utils";

type ShelfLane = "all" | "christian" | "afrobeat" | "jazz" | "soul" | "classical" | "world" | "focus";

function trackLanes(post: FeedPost): ShelfLane[] {
  const tags = post.hashtags.join(" ").toLowerCase();
  const matched: ShelfLane[] = [];
  if (/#gospel|#hymn|#worship|#choir|#christian/.test(tags) || post.id.startsWith("mu-hymn-") || post.id.startsWith("hymn-")) matched.push("christian");
  if (/#afrobeat|#highlife|#hiplife|#ghana|#africa/.test(tags) && !/#gospel|#hymn|#worship/.test(tags)) matched.push("afrobeat");
  if (/#jazz|#blues/.test(tags)) matched.push("jazz");
  if (/#soul/.test(tags)) matched.push("soul");
  if (/#classical|#piano/.test(tags)) matched.push("classical");
  if (/#reggae|#latin|#world|#india|#folk/.test(tags)) matched.push("world");
  if (/#focus|#lofi/.test(tags)) matched.push("focus");
  return matched;
}

function trackTitle(post: FeedPost) {
  return hymnOfPost(post)?.title || post.musicTitle || post.author.name;
}

const LANE_TABS: { id: ShelfLane; label: string }[] = [
  { id: "all", label: "All Music" },
  { id: "christian", label: "Christian & Gospel" },
  { id: "afrobeat", label: "Afrobeat & Highlife" },
  { id: "jazz", label: "Jazz & Blues" },
  { id: "soul", label: "Soul & R&B" },
  { id: "classical", label: "Classical & Piano" },
  { id: "world", label: "World & Reggae" },
  { id: "focus", label: "Study & Focus" },
];

export function MusicShelfPanel({ onAskSong }: { onAskSong: (prompt: string) => void }) {
  const [lane, setLane] = useState<ShelfLane>("all");
  const [query, setQuery] = useState("");
  const [playing, setPlaying] = useState<FeedPost | null>(null);

  const catalog = useMemo(() => {
    const merged = [...MUSIC_POSTS, ...hymnSeedPosts()].filter((p) => p.youtubeId && isMusicPost(p));
    const seen = new Set<string>();
    return merged.filter((p) => {
      const key = p.youtubeId || p.id;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalog.filter((p) => {
      if (lane !== "all" && !trackLanes(p).includes(lane)) return false;
      if (!q) return true;
      const hay = `${trackTitle(p)} ${p.caption} ${p.author.name} ${p.hashtags.join(" ")}`.toLowerCase();
      return hay.includes(q);
    });
  }, [catalog, lane, query]);

  return (
    <div className="w-full space-y-4">
      {/* Header Controls */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${catalog.length} songs, hymns, artists, or genres…`}
            className="min-h-10 w-full rounded-full border border-white/15 bg-[#232323] pl-10 pr-4 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-[#e4b86a]"
          />
        </div>
        <Link
          to="/music"
          className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-white/10 px-4 text-xs font-semibold text-zinc-100 hover:bg-white/15"
        >
          <Music2 className="size-3.5 text-[#e4b86a]" />
          Full Music Hall
          <ExternalLink className="size-3" />
        </Link>
      </div>

      {/* Genre Pills */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        {LANE_TABS.map((t) => {
          const count =
            t.id === "all"
              ? catalog.length
              : catalog.filter((p) => trackLanes(p).includes(t.id)).length;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setLane(t.id)}
              className={cn(
                "shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition",
                lane === t.id
                  ? "bg-[#e4b86a] text-[#0b1220]"
                  : "bg-[#262626] text-zinc-300 ring-1 ring-white/10 hover:bg-white/10",
              )}
            >
              {t.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Inline Player */}
      {playing && playing.youtubeId ? (
        <section className="overflow-hidden rounded-2xl border border-[#e4b86a]/40 bg-[#1a1d24]">
          <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-2.5">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#e4b86a]">Now Playing</p>
              <p className="truncate text-sm font-semibold text-zinc-100">{trackTitle(playing)}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onAskSong(
                    `Tell me the history, musical structure, themes, and cultural significance of "${trackTitle(playing)}".`,
                  )
                }
                className="inline-flex items-center gap-1 rounded-full bg-[#e4b86a] px-3 py-1 text-xs font-semibold text-[#0b1220]"
              >
                <Sparkles className="size-3" />
                Ask Noctis
              </button>
              <button
                type="button"
                onClick={() => setPlaying(null)}
                aria-label="Close player"
                className="grid size-8 place-items-center rounded-full bg-white/10 text-zinc-200 hover:bg-white/20"
              >
                <X className="size-4" />
              </button>
            </div>
          </div>
          <div className="aspect-video w-full bg-black">
            <iframe
              key={playing.youtubeId}
              src={`https://www.youtube-nocookie.com/embed/${playing.youtubeId}?autoplay=1&rel=0`}
              title={trackTitle(playing)}
              className="size-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
          <p className="px-4 py-2.5 text-xs text-zinc-300">{playing.caption}</p>
        </section>
      ) : null}

      {/* Track Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-[#232323] p-6 text-center text-sm text-zinc-400 ring-1 ring-white/10">
          No songs matched &ldquo;{query}&rdquo;. Clear the search or switch genres.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((post) => {
            const active = playing?.id === post.id;
            return (
              <article
                key={post.id}
                className={cn(
                  "flex flex-col overflow-hidden rounded-2xl bg-[#232323] ring-1 transition",
                  active ? "ring-[#e4b86a]" : "ring-white/10 hover:ring-white/25",
                )}
              >
                <button
                  type="button"
                  onClick={() => setPlaying(post)}
                  className="group relative aspect-video w-full overflow-hidden bg-black text-left"
                >
                  {post.posterUrl ? (
                    <img
                      src={post.posterUrl}
                      alt={trackTitle(post)}
                      loading="lazy"
                      className="size-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  ) : null}
                  <div className="absolute inset-0 flex items-center justify-center bg-black/30 transition group-hover:bg-black/45">
                    <span className="grid size-11 place-items-center rounded-full bg-[#e4b86a] text-[#0b1220] shadow-lg transition group-hover:scale-105">
                      <Play className="size-5 fill-current ml-0.5" />
                    </span>
                  </div>
                </button>
                <div className="flex flex-1 flex-col p-3">
                  <h3 className="line-clamp-1 text-sm font-semibold text-zinc-100">{trackTitle(post)}</h3>
                  <p className="mt-1 flex-1 line-clamp-2 text-xs leading-relaxed text-zinc-400">{post.caption}</p>
                  <div className="mt-2.5 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPlaying(post)}
                      className="inline-flex min-h-8 flex-1 items-center justify-center gap-1 rounded-lg bg-[#e4b86a] px-2.5 text-xs font-semibold text-[#0b1220] hover:bg-[#f0c97e]"
                    >
                      <Play className="size-3 fill-current" />
                      {active ? "Playing" : "Play"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onAskSong(
                          `Explain the story, musical craft, and cultural meaning of "${trackTitle(post)}".`,
                        )
                      }
                      className="inline-flex min-h-8 items-center justify-center gap-1 rounded-lg bg-white/10 px-2.5 text-xs font-semibold text-zinc-100 hover:bg-white/15"
                    >
                      <Sparkles className="size-3 text-[#e4b86a]" />
                      Ask
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
