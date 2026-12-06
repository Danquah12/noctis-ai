import { useEffect, useMemo, useRef, useState } from "react";
import { ClinicFrame } from "@/components/layout/ClinicFrame";
import { FeedMediaCard } from "@/components/feed/FeedMediaCard";
import { PostActionBar } from "@/components/feed/PostActionBar";
import { ReactBar } from "@/components/feed/ReactMarks";
import { FeedPlaybackSync } from "@/components/feed/FeedPlaybackSync";
import { HydrateMedia } from "@/components/feed/HydrateMedia";
import { hymnOfPost } from "@/lib/hymn-desk";
import { useFeedStore } from "@/lib/feed-store";
import { holdPlay } from "@/lib/playback";
import { leadNew, shuffleWith } from "@/lib/shuffle";
import { setFeedOrder } from "@/lib/feed-virtual";
import { scrollClipToTop } from "@/lib/syndicate";
import { applySong, readSong } from "@/lib/reel-services";
import { knowledgeAsset } from "@/lib/knowledge-asset";
import { KnowledgeActions } from "@/components/learn/KnowledgeActions";
import { askFilm } from "@/components/learn/VideoAskSheet";
import type { FeedPost } from "@/lib/feed-data";

function applySpin<T extends { id: string }>(rows: T[], spin: string[] | null) {
  if (!spin) return rows;
  const byId = new Map(rows.map((row) => [row.id, row]));
  const ranked = spin.map((id) => byId.get(id)).filter((row): row is T => row != null);
  const rest = rows.filter((row) => !spin.includes(row.id));
  return [...ranked, ...rest];
}

function songName(post: FeedPost) {
  return hymnOfPost(post)?.title || post.musicTitle || post.author.name;
}

/** Talks, drills, and sermons are not songs. The music tab only plays songs. */
const NOT_A_SONG = new Set([
  "mu-brain",
  "mu-repeat",
  "mu-talgam",
  "mu-elsistema",
  "mu-listen",
  "mu-emotion",
  "mu-zander",
  "mu-dudamel",
  "mu-hymn-kingdom",
  "mu-hymn-path",
  "mu-bobby",
]);

/** Global music lanes: Christian & Gospel, Afrobeat & Highlife, Jazz & Blues, Soul & R&B, Classical & Piano, World & Reggae, Study & Focus. */
const SONG = /#gospel|#hymn|#worship|#choir|#christian|#jazz|#blues|#soul|#afrobeat|#highlife|#hiplife|#africa|#classical|#piano|#reggae|#latin|#world|#india|#folk|#focus|#lofi/;

type Lane = "all" | "christian" | "afrobeat" | "jazz" | "soul" | "classical" | "world" | "focus";

function lanesOf(post: FeedPost): Lane[] {
  const tags = post.hashtags.join(" ").toLowerCase();
  const matched: Lane[] = [];
  if (/#gospel|#hymn|#worship|#choir|#christian/.test(tags) || post.id.startsWith("mu-hymn-") || post.id.startsWith("hymn-")) matched.push("christian");
  if (/#afrobeat|#highlife|#hiplife|#ghana|#africa/.test(tags) && !/#gospel|#hymn|#worship/.test(tags)) matched.push("afrobeat");
  if (/#jazz|#blues/.test(tags)) matched.push("jazz");
  if (/#soul/.test(tags)) matched.push("soul");
  if (/#classical|#piano/.test(tags)) matched.push("classical");
  if (/#reggae|#latin|#world|#india|#folk/.test(tags)) matched.push("world");
  if (/#focus|#lofi/.test(tags)) matched.push("focus");
  return matched;
}

function isSong(post: FeedPost) {
  if (NOT_A_SONG.has(post.id)) return false;
  if (!(post.id.startsWith("mu-") || post.id.startsWith("hymn-"))) return false;
  return lanesOf(post).length > 0 && (SONG.test(post.hashtags.join(" ").toLowerCase()) || post.id.startsWith("hymn-") || post.id.startsWith("mu-hymn-"));
}

export function MusicHall() {
  return (
    <ClinicFrame wide>
      <HydrateMedia />
      <FeedPlaybackSync />
      <header className="px-1">
        <h1 className="font-display text-2xl font-semibold">Music</h1>
        <p className="mt-1 text-sm text-muted">Christian &amp; Gospel, Afrobeat &amp; Highlife, Jazz &amp; Blues, Soul &amp; R&amp;B, Classical, World &amp; Reggae, and Study Focus.</p>
      </header>
      <Songs />
    </ClinicFrame>
  );
}

function Songs() {
  const posts = useFeedStore((s) => s.posts);
  const deckSeed = useFeedStore((s) => s.deckSeed);
  const setPlayingId = useFeedStore((s) => s.setPlayingId);
  const playingId = useFeedStore((s) => s.playingId);
  const [lane, setLane] = useState<Lane>("all");
  const [query, setQuery] = useState("");
  const [heard, setHeard] = useState("");
  const [salt, setSalt] = useState(() => (Math.random() * 0x7fffffff) ^ Date.now() ^ deckSeed);
  const [spin, setSpin] = useState<string[] | null>(null);
  const allSongs = useMemo(() => {
    const clips = posts.filter((p) => p.mediaType === "video" && p.mediaUrl && isSong(p));
    const seen = new Set<string>();
    return clips.filter((p) => {
      const key = p.youtubeId || p.id;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [posts]);
  const pool = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = allSongs.filter((p) => {
      if (lane !== "all" && !lanesOf(p).includes(lane)) return false;
      if (!q) return true;
      const hay = `${songName(p)} ${p.caption} ${p.author.name} ${p.hashtags.join(" ")}`.toLowerCase();
      return hay.includes(q);
    });
    return applySpin(leadNew(shuffleWith(filtered, salt ^ 0x51ed)), spin);
  }, [allSongs, salt, spin, lane, query]);
  const armed = useRef("");

  useEffect(() => {
    if (!pool.length) return;
    setFeedOrder(pool.map((p) => p.id));
  }, [pool]);

  useEffect(() => {
    setSpin(null);
    setSalt((Date.now() ^ deckSeed) >>> 0);
    armed.current = "";
  }, [deckSeed]);

  useEffect(() => {
    const onPermute = (ev: Event) => {
      const detail = (ev as CustomEvent<{ fromId: string; next: string }>).detail;
      if (!detail?.next || detail.next === detail.fromId) return;
      setSpin((prev) => {
        const ids = (prev ?? pool.map((post) => post.id)).filter((id) => id !== detail.fromId && id !== detail.next);
        return [detail.next, ...shuffleWith(ids, Date.now() >>> 0), detail.fromId];
      });
      holdPlay(1600);
      setPlayingId(detail.next);
      window.setTimeout(() => scrollClipToTop(detail.next), 80);
    };
    window.addEventListener("clip:permute", onPermute);
    return () => window.removeEventListener("clip:permute", onPermute);
  }, [pool, setPlayingId]);

  useEffect(() => {
    const start = pool[0]?.id;
    if (!start || armed.current === start) return;
    armed.current = start;
    holdPlay(1200);
    setPlayingId(start);
    const pin = () => scrollClipToTop(start);
    pin();
    const t = window.setTimeout(pin, 160);
    return () => window.clearTimeout(t);
  }, [pool[0]?.id, setPlayingId]);

  useEffect(() => {
    const post = pool.find((row) => row.id === playingId);
    if (!post) return;
    applySong(post);
    setHeard(post.id);
  }, [playingId, pool]);

  return (
    <>
      <div className="space-y-2.5 px-1 pb-2">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${allSongs.length} songs, artists, hymns, or genres…`}
            className="min-h-10 flex-1 min-w-[200px] rounded-full border border-border bg-surface px-4 text-sm text-fg placeholder:text-subtle outline-none focus:border-primary"
          />
          <span className="shrink-0 rounded-full bg-surface px-3 py-1.5 text-xs font-semibold text-muted shadow-border">
            {pool.length} {pool.length === 1 ? "track" : "tracks"}
          </span>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          {(
            [
              ["all", `All (${allSongs.length})`],
              ["christian", "Christian & Gospel"],
              ["afrobeat", "Afrobeat & Highlife"],
              ["jazz", "Jazz & Blues"],
              ["soul", "Soul & R&B"],
              ["classical", "Classical & Piano"],
              ["world", "World & Reggae"],
              ["focus", "Study & Focus"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setLane(id);
                armed.current = "";
              }}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition ${lane === id ? "bg-primary text-primary-fg" : "bg-surface text-muted shadow-border hover:text-fg"}`}
            >
              {label}
            </button>
          ))}
        </div>
        {pool.length > 1 ? (
          <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none" aria-label="Quick track jump">
            {pool.slice(0, 18).map((post) => {
              const active = playingId === post.id;
              return (
                <button
                  key={`jump-${post.id}`}
                  type="button"
                  onClick={() => {
                    holdPlay(1200);
                    setPlayingId(post.id);
                    scrollClipToTop(post.id);
                  }}
                  className={`shrink-0 max-w-[210px] truncate rounded-xl px-2.5 py-1 text-[11px] font-medium transition ${
                    active
                      ? "bg-primary/20 text-primary ring-1 ring-primary/50"
                      : "bg-elevated/80 text-muted hover:text-fg"
                  }`}
                >
                  ♫ {songName(post)}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>
      {pool.length === 0 ? (
        <div className="rounded-2xl bg-surface p-6 text-center text-sm text-muted shadow-border">
          No tracks matched &ldquo;{query}&rdquo;. Clear the search or pick another genre lane.
        </div>
      ) : null}
      {pool.map((post) => (
        <article key={post.id} id={`post-${post.id}`} className="clinic-stage">
          <p className="mb-2 px-1 text-sm font-semibold">{songName(post)}</p>
          <FeedMediaCard post={post} listen />
          <div className="relative z-30 bg-bg">
            <ReactBar postId={post.id} />
            <PostActionBar post={post} />
            <SongAnalysis post={post} heard={heard} />
          </div>
        </article>
      ))}
    </>
  );
}

function SongAnalysis({ post, heard }: { post: FeedPost; heard: string }) {
  const song = readSong(post);
  void heard;
  return (
    <section className="mt-3 rounded-3xl border border-[#e4b86a]/40 bg-surface p-4">
      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">Vibe Analysis</p>
      <h2 className="mt-1 text-base font-semibold">{song.title}</h2>
      <button
        type="button"
        className="mt-3 inline-flex min-h-11 items-center rounded-full bg-primary px-4 text-sm font-semibold text-primary-fg"
        onClick={() => askFilm({ postId: post.id, title: song.title, caption: post.caption, youtubeId: post.youtubeId })}
      >
        Ask Noctis about this
      </button>
      <dl className="mt-3 space-y-3 text-sm leading-relaxed">
        <div>
          <dt className="text-[10px] font-semibold uppercase tracking-wider text-subtle">Themes</dt>
          <dd className="mt-0.5">{song.themes}</dd>
        </div>
        <div>
          <dt className="text-[10px] font-semibold uppercase tracking-wider text-subtle">Origins</dt>
          <dd className="mt-0.5">{song.origins}</dd>
        </div>
        <div>
          <dt className="text-[10px] font-semibold uppercase tracking-wider text-subtle">Context</dt>
          <dd className="mt-0.5">{song.context}</dd>
        </div>
        <div>
          <dt className="text-[10px] font-semibold uppercase tracking-wider text-subtle">Cultural significance</dt>
          <dd className="mt-0.5">{song.culture}</dd>
        </div>
        <div>
          <dt className="text-[10px] font-semibold uppercase tracking-wider text-subtle">Why it matters</dt>
          <dd className="mt-0.5">{song.context}</dd>
        </div>
        <div>
          <dt className="text-[10px] font-semibold uppercase tracking-wider text-subtle">Related lessons</dt>
          <dd className="mt-0.5">{song.lessons.length ? song.lessons.join(" · ") : "No lesson card is stored for this recording."}</dd>
        </div>
        <div>
          <dt className="text-[10px] font-semibold uppercase tracking-wider text-subtle">Related paths</dt>
          <dd className="mt-0.5">{song.paths.join(" · ")}</dd>
        </div>
        <div>
          <dt className="text-[10px] font-semibold uppercase tracking-wider text-subtle">Knowledge DNA impact</dt>
          <dd className="mt-0.5">{heard === post.id ? song.dna.map((name) => `${name} +1`).join(" · ") : "Recorded the first time this song plays."}</dd>
        </div>
        <div>
          <dt className="text-[10px] font-semibold uppercase tracking-wider text-subtle">Journey impact</dt>
          <dd className="mt-0.5">Path: Listen. Hours +0.1 the first time this song plays.</dd>
        </div>
      </dl>
      <div className="mt-4">
        <KnowledgeActions
          asset={knowledgeAsset({
            id: post.id,
            title: song.title,
            source: song.origins,
            category: "Music",
            summary: song.themes,
            insight: song.context,
            why: song.context,
          })}
        />
      </div>
    </section>
  );
}
