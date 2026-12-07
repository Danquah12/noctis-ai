import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ExternalLink,
  Maximize2,
  Megaphone,
  Minimize2,
  Music2,
  Play,
  Search,
  ShoppingBag,
  Shuffle,
  SkipBack,
  SkipForward,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { MUSIC_POSTS } from "@/lib/music-feed";
import { hymnSeedPosts, hymnOfPost } from "@/lib/hymn-desk";
import { isMusicPost } from "@/lib/music-asset";
import {
  evaluateMusicAdTrigger,
  pickAdPairForTrack,
  type MusicAdvertSlot,
  type MusicAdvertSpot,
} from "@/lib/noctis-music-adverts";
import { playSovereignChime } from "@/lib/noctis-audio-synth";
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

type ActiveAdvertState = {
  slot: MusicAdvertSlot;
  spot: MusicAdvertSpot;
  remainingSec: number;
  elapsedSec: number;
};

/**
 * Persistent in-Noctis Music Dock with integrated VibeLoop & Bazaar Mid-Roll + End-Roll Adverts.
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
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const trackCountRef = useRef(0);
  const [adSeed, setAdSeed] = useState(0);
  const [activeAd, setActiveAd] = useState<ActiveAdvertState | null>(null);
  const [adVoiceMuted, setAdVoiceMuted] = useState(false);
  const [progress, setProgress] = useState<{ currentTime: number; duration: number }>({
    currentTime: 0,
    duration: 0,
  });

  const playbackRef = useRef({
    currentTime: 0,
    duration: 0,
    elapsedPlayingSec: 0,
    playerState: 1,
    midRollDone: false,
    endRollDone: false,
  });

  const adPair = useMemo(() => pickAdPairForTrack(adSeed), [adSeed]);

  const sendYtCommand = useCallback((func: "pauseVideo" | "playVideo") => {
    try {
      iframeRef.current?.contentWindow?.postMessage(
        JSON.stringify({ event: "command", func, args: [] }),
        "*",
      );
    } catch {
      /* ignore cross-origin postMessage errors */
    }
  }, []);

  const stopVoiceover = useCallback(() => {
    if (typeof window === "undefined") return;
    try {
      window.speechSynthesis?.cancel();
    } catch {
      /* ignore speechSynthesis unavailability */
    }
  }, []);

  const triggerAdvert = useCallback(
    (slot: MusicAdvertSlot, spot: MusicAdvertSpot) => {
      if (slot === "midroll") playbackRef.current.midRollDone = true;
      if (slot === "endroll") playbackRef.current.endRollDone = true;
      sendYtCommand("pauseVideo");
      setActiveAd({
        slot,
        spot,
        remainingSec: spot.durationSec,
        elapsedSec: 0,
      });
      try {
        if (!adVoiceMuted) {
          void playSovereignChime();
          if (typeof window !== "undefined" && "speechSynthesis" in window) {
            window.speechSynthesis.cancel();
            const utt = new SpeechSynthesisUtterance(spot.voiceover);
            utt.rate = 1.02;
            utt.pitch = 1.0;
            utt.volume = 0.85;
            window.speechSynthesis.speak(utt);
          }
        }
      } catch {
        /* graceful silent fallback */
      }
    },
    [adVoiceMuted, sendYtCommand],
  );

  // Reset per-track timers & rotate VibeLoop / Bazaar order on every new track
  useEffect(() => {
    if (!track?.youtubeId) return;
    trackCountRef.current += 1;
    setAdSeed(trackCountRef.current);
    setActiveAd(null);
    stopVoiceover();
    playbackRef.current = {
      currentTime: 0,
      duration: 0,
      elapsedPlayingSec: 0,
      playerState: 1,
      midRollDone: false,
      endRollDone: false,
    };
    setProgress({ currentTime: 0, duration: 0 });
  }, [track?.id, track?.youtubeId, stopVoiceover]);

  // Cleanup voiceover on unmount
  useEffect(() => () => stopVoiceover(), [stopVoiceover]);

  const idx = track ? queue.findIndex((p) => p.id === track.id) : -1;
  const canStep = queue.length > 1;

  const step = useCallback(
    (delta: number) => {
      if (!queue.length) return;
      const nextIdx = idx < 0 ? 0 : (idx + delta + queue.length) % queue.length;
      const next = queue[nextIdx];
      if (next) onSelectTrack(next);
    },
    [idx, onSelectTrack, queue],
  );

  const finishAdvert = useCallback(
    (slot: MusicAdvertSlot) => {
      stopVoiceover();
      setActiveAd(null);
      if (slot === "midroll") {
        sendYtCommand("playVideo");
      } else if (slot === "endroll") {
        if (queue.length > 1) {
          step(1);
        }
      }
    },
    [queue.length, sendYtCommand, step, stopVoiceover],
  );

  // Listen to YouTube IFrame API postMessage infoDelivery events for exact midpoint & end-of-song timing
  useEffect(() => {
    if (!track?.youtubeId) return;
    const onMessage = (event: MessageEvent) => {
      if (typeof event.origin !== "string" || !/youtube(?:-nocookie)?\.com$/i.test(new URL(event.origin).hostname)) {
        return;
      }
      let payload: unknown = event.data;
      if (typeof payload === "string") {
        try {
          payload = JSON.parse(payload);
        } catch {
          return;
        }
      }
      if (!payload || typeof payload !== "object") return;
      const msg = payload as {
        event?: string;
        info?: { currentTime?: number; duration?: number; playerState?: number };
      };
      if (msg.event === "infoDelivery" && msg.info) {
        if (typeof msg.info.currentTime === "number" && Number.isFinite(msg.info.currentTime)) {
          playbackRef.current.currentTime = msg.info.currentTime;
        }
        if (typeof msg.info.duration === "number" && msg.info.duration > 0) {
          playbackRef.current.duration = msg.info.duration;
        }
        if (typeof msg.info.playerState === "number") {
          playbackRef.current.playerState = msg.info.playerState;
        }
        setProgress({
          currentTime: playbackRef.current.currentTime,
          duration: playbackRef.current.duration,
        });
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [track?.youtubeId]);

  // 1-second heartbeat to check mid-roll (50%) and end-roll triggers while song plays
  useEffect(() => {
    if (!track?.youtubeId || activeAd) return;
    const timer = window.setInterval(() => {
      if (playbackRef.current.playerState === 1) {
        playbackRef.current.elapsedPlayingSec += 1;
      }
      const trigger = evaluateMusicAdTrigger(playbackRef.current);
      if (trigger === "midroll") {
        triggerAdvert("midroll", adPair.midRoll);
      } else if (trigger === "endroll") {
        triggerAdvert("endroll", adPair.endRoll);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [track?.youtubeId, activeAd, adPair, triggerAdvert]);

  // Advert countdown ticker (auto-resumes after mid-roll or advances after end-roll)
  useEffect(() => {
    if (!activeAd) return;
    if (activeAd.remainingSec <= 0) {
      finishAdvert(activeAd.slot);
      return;
    }
    const t = window.setTimeout(() => {
      setActiveAd((cur) =>
        cur
          ? {
              ...cur,
              remainingSec: Math.max(0, cur.remainingSec - 1),
              elapsedSec: cur.elapsedSec + 1,
            }
          : null,
      );
    }, 1000);
    return () => window.clearTimeout(t);
  }, [activeAd, finishAdvert]);

  if (!track || !track.youtubeId) return null;

  function shufflePick() {
    if (queue.length <= 1) return;
    const others = queue.filter((p) => p.id !== track!.id);
    const pick = others[Math.floor(Math.random() * others.length)];
    if (pick) onSelectTrack(pick);
  }

  const originParam =
    typeof window !== "undefined" ? `&origin=${encodeURIComponent(window.location.origin)}` : "";
  const embedUrl = `https://www.youtube-nocookie.com/embed/${track.youtubeId}?autoplay=1&rel=0&modestbranding=1&playsinline=1&iv_load_policy=3&enablejsapi=1${originParam}`;

  function handleIframeLoad() {
    try {
      const win = iframeRef.current?.contentWindow;
      if (!win) return;
      win.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), "*");
      win.postMessage(
        JSON.stringify({ event: "command", func: "addEventListener", args: ["onStateChange"] }),
        "*",
      );
    } catch {
      /* ignore handshake failure */
    }
  }

  const canSkipAd = activeAd ? activeAd.elapsedSec >= activeAd.spot.skipAfterSec : false;
  const pct =
    progress.duration > 0 ? Math.min(100, Math.round((progress.currentTime / progress.duration) * 100)) : 0;

  return (
    <aside
      aria-label="Noctis In-App Music Player"
      className={cn(
        "fixed bottom-4 right-4 z-50 overflow-hidden rounded-2xl border bg-[#11151d]/95 text-zinc-100 shadow-[0_18px_50px_rgba(0,0,0,0.65)] backdrop-blur-xl transition-all duration-200",
        activeAd ? "border-amber-400/75" : "border-[#e4b86a]/45",
        minimized ? "w-[min(92vw,356px)]" : "w-[min(94vw,440px)]",
      )}
    >
      {/* Top Bar */}
      <div className="flex items-center gap-2 border-b border-white/10 px-3 py-2">
        <button
          type="button"
          onClick={onOpenMusicShelf}
          title="Open Music Hall inside Noctis"
          className={cn(
            "grid size-7 shrink-0 place-items-center rounded-full",
            activeAd
              ? "bg-amber-400 text-[#0b1220]"
              : "bg-[#e4b86a]/20 text-[#e4b86a] hover:bg-[#e4b86a]/30",
          )}
        >
          {activeAd ? <Megaphone className="size-3.5" /> : <Volume2 className="size-3.5 animate-pulse" />}
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#e4b86a]">
            {activeAd
              ? `${activeAd.slot === "midroll" ? "Mid-Track Sponsor" : "End-Track Sponsor"} · ${activeAd.spot.brandName} (${activeAd.remainingSec}s)`
              : "Playing inside Noctis"}
          </p>
          <p className="truncate text-xs font-semibold text-zinc-100">
            {activeAd ? activeAd.spot.headline : trackTitle(track)}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {!activeAd && canStep ? (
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
          {activeAd ? (
            <button
              type="button"
              onClick={() => {
                setAdVoiceMuted((m) => {
                  const next = !m;
                  if (next) stopVoiceover();
                  return next;
                });
              }}
              aria-label={adVoiceMuted ? "Unmute ad voice" : "Mute ad voice"}
              title={adVoiceMuted ? "Unmute ad voice" : "Mute ad voice"}
              className="grid size-7 place-items-center rounded-lg text-zinc-300 hover:bg-white/10 hover:text-white"
            >
              {adVoiceMuted ? <VolumeX className="size-3.5" /> : <Volume2 className="size-3.5" />}
            </button>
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
            onClick={() => {
              stopVoiceover();
              setActiveAd(null);
              onClose();
            }}
            aria-label="Stop music"
            title="Stop music"
            className="grid size-7 place-items-center rounded-lg text-zinc-400 hover:bg-red-500/20 hover:text-red-300"
          >
            <X className="size-3.5" />
          </button>
        </div>
      </div>

      {/* Persistent Sandbox-Locked Player Stage + In-Player VibeLoop / Bazaar Advert Overlay */}
      <div className={cn("relative bg-black/90", minimized ? "flex items-center gap-2.5 p-2" : "block")}>
        <div
          className={cn(
            "relative overflow-hidden bg-black transition-all duration-200",
            minimized ? "h-[60px] w-[106px] shrink-0 rounded-lg" : "aspect-video w-full",
          )}
        >
          <iframe
            ref={iframeRef}
            key={track.youtubeId}
            src={embedUrl}
            onLoad={handleIframeLoad}
            title={trackTitle(track)}
            className={cn("size-full border-0 transition-opacity", activeAd ? "opacity-15 pointer-events-none" : "opacity-100")}
            sandbox="allow-scripts allow-same-origin allow-presentation"
            allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
          />

          {/* Full Expanded Advert Overlay (inside the player — never exits Noctis) */}
          {activeAd && !minimized ? (
            <div
              className={cn(
                "absolute inset-0 flex flex-col justify-between bg-gradient-to-br p-4 text-white animate-in fade-in duration-300",
                activeAd.spot.gradient,
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-black/40 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-200">
                  {activeAd.spot.brand === "bazaar" ? (
                    <ShoppingBag className="size-3" />
                  ) : (
                    <Sparkles className="size-3" />
                  )}
                  {activeAd.spot.badge}
                </span>
                <span className="rounded-full bg-black/45 px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-white">
                  {activeAd.slot === "midroll" ? "Resumes in" : "Next track in"} {activeAd.remainingSec}s
                </span>
              </div>

              <div className="my-auto space-y-2 py-2">
                <h3 className="font-display text-lg font-bold leading-tight text-white">
                  {activeAd.spot.headline}
                </h3>
                <p className="text-xs leading-relaxed text-white/90">{activeAd.spot.tagline}</p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {activeAd.spot.highlights.map((chip) => (
                    <span
                      key={chip}
                      className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-semibold text-white"
                    >
                      ✦ {chip}
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="h-1 w-full overflow-hidden rounded-full bg-black/35">
                  <div
                    className="h-full rounded-full bg-amber-300 transition-all duration-1000"
                    style={{
                      width: `${Math.min(100, Math.round((activeAd.elapsedSec / activeAd.spot.durationSec) * 100))}%`,
                    }}
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <a
                    href={activeAd.spot.href}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-[#0b1220] shadow hover:bg-amber-100"
                  >
                    {activeAd.spot.ctaLabel}
                    <ExternalLink className="size-3" />
                  </a>
                  <button
                    type="button"
                    disabled={!canSkipAd}
                    onClick={() => finishAdvert(activeAd.slot)}
                    className="inline-flex items-center gap-1 rounded-full bg-black/45 px-3 py-1.5 text-xs font-semibold text-white ring-1 ring-white/25 hover:bg-black/65 disabled:opacity-60"
                  >
                    {canSkipAd
                      ? activeAd.slot === "midroll"
                        ? "Skip & Resume Song →"
                        : "Skip to Next Song →"
                      : `Skip in ${Math.max(1, activeAd.spot.skipAfterSec - activeAd.elapsedSec)}s`}
                  </button>
                </div>
              </div>
            </div>
          ) : null}
        </div>

        {/* Minimized Mode Panel (shows compact VibeLoop / Bazaar ad card when an ad is active!) */}
        {minimized ? (
          activeAd ? (
            <div
              className={cn(
                "min-w-0 flex-1 rounded-xl bg-gradient-to-r p-2 text-white",
                activeAd.spot.gradient,
              )}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-200">
                  {activeAd.spot.brandName} · {activeAd.remainingSec}s
                </span>
                <button
                  type="button"
                  disabled={!canSkipAd}
                  onClick={() => finishAdvert(activeAd.slot)}
                  className="rounded-full bg-black/45 px-2 py-0.5 text-[10px] font-semibold text-white disabled:opacity-50"
                >
                  {canSkipAd ? "Skip →" : `${Math.max(1, activeAd.spot.skipAfterSec - activeAd.elapsedSec)}s`}
                </button>
              </div>
              <p className="mt-0.5 truncate text-[11px] font-semibold">{activeAd.spot.headline}</p>
              <a
                href={activeAd.spot.href}
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-amber-200 underline underline-offset-2"
              >
                {activeAd.spot.ctaLabel}
                <ExternalLink className="size-2.5" />
              </a>
            </div>
          ) : (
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
          )
        ) : null}
      </div>

      {/* Footer Info, Progress & Sponsor Break Indicator (expanded mode) */}
      {!minimized ? (
        <div className="space-y-2 px-3 py-2.5">
          {progress.duration > 0 ? (
            <div className="relative h-1 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-[#e4b86a] transition-all duration-500"
                style={{ width: `${pct}%` }}
              />
              {/* Mid-roll (50%) & End-roll (98%) yellow advert markers on track timeline */}
              <span
                title={`Mid-roll advert: ${adPair.midRoll.brandName}`}
                className="absolute top-0 left-1/2 h-full w-1 -translate-x-1/2 bg-fuchsia-400"
              />
              <span
                title={`End-roll advert: ${adPair.endRoll.brandName}`}
                className="absolute top-0 right-0 h-full w-1 bg-amber-300"
              />
            </div>
          ) : null}
          <div className="flex items-center justify-between gap-2">
            <p className="line-clamp-1 flex-1 text-[11px] text-zinc-400">
              Sponsor breaks:{" "}
              <span className="font-semibold text-zinc-200">{adPair.midRoll.brandName}</span> (mid) ·{" "}
              <span className="font-semibold text-zinc-200">{adPair.endRoll.brandName}</span> (end)
            </p>
            <div className="flex shrink-0 items-center gap-1.5">
              {!activeAd ? (
                <button
                  type="button"
                  onClick={() =>
                    triggerAdvert(
                      playbackRef.current.midRollDone ? "endroll" : "midroll",
                      playbackRef.current.midRollDone ? adPair.endRoll : adPair.midRoll,
                    )
                  }
                  title="Preview VibeLoop / Bazaar sponsor spot now"
                  className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-semibold text-zinc-200 hover:bg-white/15"
                >
                  <Megaphone className="size-3 text-amber-300" />
                  Ad Spot
                </button>
              ) : null}
              <button
                type="button"
                onClick={() =>
                  onAskSong(
                    `Tell me the history, musical structure, themes, and cultural significance of "${trackTitle(track)}".`,
                  )
                }
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#e4b86a] px-3 py-1 text-[11px] font-semibold text-[#0b1220] hover:bg-[#f0c97e]"
              >
                <Sparkles className="size-3" />
                Ask Noctis
              </button>
            </div>
          </div>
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
          {"In-Noctis · VibeLoop & Bazaar Radio"}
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
