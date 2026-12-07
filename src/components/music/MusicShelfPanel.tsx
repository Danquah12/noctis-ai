import { useMemo, useState } from "react";
import {
  Maximize2,
  Minimize2,
  Music2,
  Play,
  Search,
  Shuffle,
  SkipBack,
  SkipForward,
  Sparkles,
  Volume2,
  X,
} from "lucide-react";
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

export function trackTitle(post: FeedPost) {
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

/**
 * Persistent in-Noctis Music Dock.
 * Stays mounted at the NoctisDesk root so music keeps playing continuously
 * across Chat, Books, Forge, and all Consoles without ever exiting Noctis.
 * The YouTube iframe uses strict sandbox permissions (no allow-popups, no allow-top-navigation)
 * so clicks inside the player cannot open external YouTube tabs or navigate away.
 */
export function NoctisMusicDock({
  track,
  queue,
  minimized,
  onToggleMinimized,
  onSelectTrack,
  onOpenMusicShelf,
  onAskSong,
  onClose,
}: {
  track: FeedPost | null;
  queue: FeedPost[];
  minimized: boolean;
  onToggleMinimized: () => void;
  onSelectTrack: (next: FeedPost) => void;
  onOpenMusicShelf: () => void;
  onAskSong: (prompt: string) => void;
  onClose: () => void;
}) {
  if (!track || !track.youtubeId) return null;

  const idx = queue.findIndex((p) => p.id === track.id);
  const canStep = queue.length > 1;

  function step(delta: number) {
    if (!queue.length) return;
    const nextIdx = idx < 0 ? 0 : (idx + delta + queue.length) % queue.length;
    const next = queue[nextIdx];
    if (next) onSelectTrack(next);
  }

  function shufflePick() {
    if (queue.length <= 1) return;
    const others = queue.filter((p) => p.id !== track!.id);
    const pick = others[Math.floor(Math.random() * others.length)];
    if (pick) onSelectTrack(pick);
  }

  const embedUrl = `https://www.youtube-nocookie.com/embed/${track.youtubeId}?autoplay=1&rel=0&modestbranding=1&playsinline=1&iv_load_policy=3`;

  return (
    <aside
      aria-label="Noctis In-App Music Player"
      className={cn(
        "fixed bottom-4 right-4 z-50 overflow-hidden rounded-2xl border border-[#e4b86a]/45 bg-[#11151d]/95 text-zinc-100 shadow-[0_18px_50px_rgba(0,0,0,0.65)] backdrop-blur-xl transition-all duration-200",
        minimized ? "w-[min(92vw,340px)]" : "w-[min(94vw,430px)]",
      )}
    >
      {/* Top Bar */}
      <div className="flex items-center gap-2 border-b border-white/10 px-3 py-2">
        <button
          type="button"
          onClick={onOpenMusicShelf}
          title="Open Music Hall inside Noctis"
          className="grid size-7 shrink-0 place-items-center rounded-full bg-[#e4b86a]/20 text-[#e4b86a] hover:bg-[#e4b86a]/30"
        >
          <Volume2 className="size-3.5 animate-pulse" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#e4b86a]">
            Playing inside Noctis
          </p>
          <p className="truncate text-xs font-semibold text-zinc-100">{trackTitle(track)}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {canStep ? (
            <>
              <button
                type="button"
                onClick={() => step(-1)}
                aria-label="Previous track"
                title="Previous track"
                className="grid size-7 place-items-center rounded-lg text-zinc-300 hover:bg-white/10 hover:text-white"
              >
                <SkipBack className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={() => step(1)}
                aria-label="Next track"
                title="Next track"
                className="grid size-7 place-items-center rounded-lg text-zinc-300 hover:bg-white/10 hover:text-white"
              >
                <SkipForward className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={shufflePick}
                aria-label="Shuffle next track"
                title="Shuffle next track"
                className="grid size-7 place-items-center rounded-lg text-zinc-300 hover:bg-white/10 hover:text-white"
              >
                <Shuffle className="size-3.5" />
              </button>
            </>
          ) : null}
          <button
            type="button"
            onClick={onToggleMinimized}
            aria-label={minimized ? "Expand player" : "Minimize player"}
            title={minimized ? "Expand player" : "Minimize player (keeps playing)"}
            className="grid size-7 place-items-center rounded-lg text-zinc-300 hover:bg-white/10 hover:text-white"
          >
            {minimized ? <Maximize2 className="size-3.5" /> : <Minimize2 className="size-3.5" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Stop music"
            title="Stop music"
            className="grid size-7 place-items-center rounded-lg text-zinc-400 hover:bg-red-500/20 hover:text-red-300"
          >
            <X className="size-3.5" />
          </button>
        </div>
      </div>

      {/* Persistent Sandbox-Locked Embedded Player (never unmounts on minimize or tab change) */}
      <div className={cn("flex items-center gap-2.5 bg-black/90", minimized ? "p-2" : "block")}>
        <div
          className={cn(
            "relative overflow-hidden bg-black transition-all duration-200",
            minimized ? "h-[60px] w-[106px] shrink-0 rounded-lg" : "aspect-video w-full",
          )}
        >
          <iframe
            key={track.youtubeId}
            src={embedUrl}
            title={trackTitle(track)}
            className="size-full border-0"
            sandbox="allow-scripts allow-same-origin allow-presentation"
            allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
          />
        </div>
        {minimized ? (
          <div className="min-w-0 flex-1 space-y-1.5 pr-1">
            <p className="line-clamp-2 text-[11px] leading-snug text-zinc-300">{track.caption}</p>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onOpenMusicShelf}
                className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-semibold text-zinc-100 hover:bg-white/15"
              >
                <Music2 className="size-3 text-[#e4b86a]" />
                Music
              </button>
              <button
                type="button"
                onClick={() =>
                  onAskSong(
                    `Tell me the history, musical structure, themes, and cultural significance of "${trackTitle(track)}".`,
                  )
                }
                className="inline-flex items-center gap-1 rounded-full bg-[#e4b86a] px-2.5 py-1 text-[10px] font-semibold text-[#0b1220]"
              >
                <Sparkles className="size-3" />
                Ask Noctis
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {/* Footer Info & Actions (expanded mode) */}
      {!minimized ? (
        <div className="flex items-center justify-between gap-2 px-3 py-2.5">
          <p className="line-clamp-2 flex-1 text-[11px] leading-snug text-zinc-300">{track.caption}</p>
          <button
            type="button"
            onClick={() =>
              onAskSong(
                `Tell me the history, musical structure, themes, and cultural significance of "${trackTitle(track)}".`,
              )
            }
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#e4b86a] px-3 py-1.5 text-[11px] font-semibold text-[#0b1220] hover:bg-[#f0c97e]"
          >
            <Sparkles className="size-3" />
            Ask Noctis
          </button>
        </div>
      ) : null}
    </aside>
  );
}

export function MusicShelfPanel({
  playingTrack,
  onPlayTrack,
  onAskSong,
}: {
  playingTrack: FeedPost | null;
  onPlayTrack: (track: FeedPost, queue: FeedPost[]) => void;
  onAskSong: (prompt: string) => void;
}) {
  const [lane, setLane] = useState<ShelfLane>("all");
  const [query, setQuery] = useState("");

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

  function playRandom() {
    if (!filtered.length) return;
    const pick = filtered[Math.floor(Math.random() * filtered.length)];
    if (pick) onPlayTrack(pick, filtered);
  }

  return (
    <div className="w-full space-y-4">
      {/* Header Controls — 100% Inside Noctis (no external navigation) */}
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
        <button
          type="button"
          onClick={playRandom}
          disabled={!filtered.length}
          className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-[#e4b86a] px-4 text-xs font-semibold text-[#0b1220] hover:bg-[#f0c97e] disabled:opacity-50"
        >
          <Shuffle className="size-3.5" />
          Shuffle Play
        </button>
        <span className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-white/10 px-3.5 text-xs font-semibold text-zinc-200">
          <Music2 className="size-3.5 text-[#e4b86a]" />
          In-Noctis Player
        </span>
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

      {/* Track Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-[#232323] p-6 text-center text-sm text-zinc-400 ring-1 ring-white/10">
          No songs matched &ldquo;{query}&rdquo;. Clear the search or switch genres.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((post) => {
            const active = playingTrack?.id === post.id;
            return (
              <article
                key={post.id}
                className={cn(
                  "flex flex-col overflow-hidden rounded-2xl bg-[#232323] ring-1 transition",
                  active ? "ring-[#e4b86a] shadow-[0_0_24px_rgba(228,184,106,0.2)]" : "ring-white/10 hover:ring-white/25",
                )}
              >
                <button
                  type="button"
                  onClick={() => onPlayTrack(post, filtered)}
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
                      {active ? <Volume2 className="size-5 animate-pulse" /> : <Play className="size-5 fill-current ml-0.5" />}
                    </span>
                  </div>
                  {active ? (
                    <span className="absolute left-2.5 top-2.5 rounded-full bg-[#e4b86a] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#0b1220]">
                      Now Playing
                    </span>
                  ) : null}
                </button>
                <div className="flex flex-1 flex-col p-3">
                  <h3 className="line-clamp-1 text-sm font-semibold text-zinc-100">{trackTitle(post)}</h3>
                  <p className="mt-1 flex-1 line-clamp-2 text-xs leading-relaxed text-zinc-400">{post.caption}</p>
                  <div className="mt-2.5 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onPlayTrack(post, filtered)}
                      className="inline-flex min-h-8 flex-1 items-center justify-center gap-1 rounded-lg bg-[#e4b86a] px-2.5 text-xs font-semibold text-[#0b1220] hover:bg-[#f0c97e]"
                    >
                      {active ? <Volume2 className="size-3 animate-pulse" /> : <Play className="size-3 fill-current" />}
                      {active ? "Playing in Noctis" : "Play"}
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
