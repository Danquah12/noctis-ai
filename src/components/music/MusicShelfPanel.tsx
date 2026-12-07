import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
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
import { EcosystemShowcaseStrip } from "@/components/noctis/EcosystemShowcaseStrip";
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
 * Persistent In-Noctis Cinematic Music Stage & Mini-Dock.
 *
 * - When `cinematic` is true (active track played on the Music tab and not minimized),
 *   ALL other music cards vanish behind a full-bleed Cinematic Theater View inside the
 *   Noctis workspace, complete with blurred album backdrop, widescreen sandboxed player,
 *   VibeLoop & Bazaar mid-roll (50%) and end-roll adverts, and Up Next strip.
 * - When `cinematic` is false (user clicks "All Songs", "Minimize", or switches to Chat,
 *   Books, Forge, Tools, etc.), the EXACT SAME iframe smoothly transitions into a compact
 *   bottom-right Mini-Player Dock so audio never stops, reloads, or exits Noctis.
 */
export function NoctisMusicDock({
  track,
  queue,
  cinematic,
  onReturnToGrid,
  onEnterCinema,
  onSelectTrack,
  onAskSong,
  onClose,
}: {
  track: FeedPost | null;
  queue: FeedPost[];
  cinematic: boolean;
  onReturnToGrid: () => void;
  onEnterCinema: () => void;
  onSelectTrack: (next: FeedPost) => void;
  onAskSong: (prompt: string) => void;
  onClose: () => void;
}) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const adAudioRef = useRef<HTMLAudioElement | null>(null);
  const adAudioUrlRef = useRef<string | null>(null);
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
    if (adAudioRef.current) {
      try {
        adAudioRef.current.pause();
        adAudioRef.current.currentTime = 0;
        adAudioRef.current.src = "";
      } catch {
        /* ignore audio cleanup errors */
      }
      adAudioRef.current = null;
    }
    if (adAudioUrlRef.current) {
      try {
        URL.revokeObjectURL(adAudioUrlRef.current);
      } catch {
        /* ignore revoke errors */
      }
      adAudioUrlRef.current = null;
    }
  }, []);

  const playHumanAdvertVoice = useCallback(
    async (spot: MusicAdvertSpot) => {
      stopVoiceover();
      if (typeof window === "undefined") return;
      try {
        const audio = new Audio(spot.audioUrl);
        audio.preload = "auto";
        audio.volume = 0.94;
        adAudioRef.current = audio;
        await audio.play();
        return;
      } catch {
        /* fallback to live server human neural TTS endpoint (never robotic browser speech) */
      }
      try {
        const res = await fetch("/api/v2/assistant/voice/speak", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: spot.voiceover,
            personaId: spot.brand === "bazaar" ? "onyx" : "nova",
            languageCode: "en-US",
            binary: true,
          }),
        });
        const ct = res.headers.get("content-type") || "";
        if (!res.ok || !ct.includes("audio/")) return;
        const blob = await res.blob();
        if (!blob.size) return;
        const url = URL.createObjectURL(blob);
        adAudioUrlRef.current = url;
        const audio = new Audio(url);
        audio.volume = 0.94;
        adAudioRef.current = audio;
        await audio.play();
      } catch {
        /* stay silent rather than ever falling back to robotic AI voice */
      }
    },
    [stopVoiceover],
  );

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
      if (!adVoiceMuted) {
        void playSovereignChime();
        void playHumanAdvertVoice(spot);
      }
    },
    [adVoiceMuted, playHumanAdvertVoice, sendYtCommand],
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
      if (typeof event.origin !== "string") return;
      try {
        if (!/youtube(?:-nocookie)?\.com$/i.test(new URL(event.origin).hostname)) return;
      } catch {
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

  // Upcoming 5 tracks for subtle cinema quick-switch strip
  const upNext =
    queue.length > 1
      ? Array.from({ length: Math.min(5, queue.length - 1) }, (_, offset) => {
          const i = ((idx < 0 ? 0 : idx) + 1 + offset) % queue.length;
          return queue[i]!;
        })
      : [];

  return (
    <aside
      aria-label={cinematic ? "Noctis Cinematic Music Stage" : "Noctis Picture-in-Picture Music Player"}
      className={cn(
        "text-zinc-100 transition-all duration-300",
        cinematic
          ? "absolute inset-0 z-40 flex flex-col overflow-y-auto noctis-thin-scroll bg-[#070a11]"
          : cn(
              "fixed bottom-4 right-4 z-50 w-[min(88vw,320px)] overflow-hidden rounded-2xl border bg-[#0d111a]/95 shadow-[0_20px_60px_rgba(0,0,0,0.75)] backdrop-blur-xl",
              activeAd ? "border-amber-400/80" : "border-[#e4b86a]/55",
            ),
      )}
    >
      {/* Ambient Blurred Album Glow Backdrop (Cinematic mode only) */}
      {cinematic && track.posterUrl ? (
        <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden opacity-25">
          <img
            src={track.posterUrl}
            alt=""
            className="size-full scale-125 object-cover blur-3xl"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#070a11]/70 via-[#070a11]/85 to-[#070a11]" />
        </div>
      ) : null}

      {/* Top Bar */}
      <div
        className={cn(
          "flex items-center gap-2 border-b border-white/10",
          cinematic ? "mx-auto w-full max-w-5xl px-4 py-3 sm:px-6" : "px-3 py-2",
        )}
      >
        {cinematic ? (
          <button
            type="button"
            onClick={onReturnToGrid}
            className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full bg-white/10 px-3.5 text-xs font-semibold text-zinc-100 hover:bg-white/15 transition"
          >
            <ArrowLeft className="size-3.5" />
            <span>All Songs</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onEnterCinema}
            title="Expand to Cinematic Stage inside Noctis"
            className={cn(
              "grid size-7 shrink-0 place-items-center rounded-full",
              activeAd
                ? "bg-amber-400 text-[#0b1220]"
                : "bg-[#e4b86a]/20 text-[#e4b86a] hover:bg-[#e4b86a]/30",
            )}
          >
            {activeAd ? <Megaphone className="size-3.5" /> : <Volume2 className="size-3.5 animate-pulse" />}
          </button>
        )}

        <div className={cn("min-w-0 flex-1", cinematic && "text-center")}>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#e4b86a]">
            {activeAd
              ? `${activeAd.slot === "midroll" ? "Mid-Track Sponsor" : "End-Track Sponsor"} · ${activeAd.spot.brandName} (${activeAd.remainingSec}s)`
              : cinematic
                ? "Noctis Cinema · Playing Inside Noctis"
                : "Playing inside Noctis"}
          </p>
          <p className={cn("truncate font-semibold text-zinc-100", cinematic ? "text-sm sm:text-base" : "text-xs")}>
            {activeAd ? activeAd.spot.headline : trackTitle(track)}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {!cinematic && !activeAd && canStep ? (
            <>
              <button
                type="button"
                onClick={() => step(-1)}
                aria-label="Previous track"
                className="grid size-7 place-items-center rounded-lg text-zinc-300 hover:bg-white/10 hover:text-white"
              >
                <SkipBack className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={() => step(1)}
                aria-label="Next track"
                className="grid size-7 place-items-center rounded-lg text-zinc-300 hover:bg-white/10 hover:text-white"
              >
                <SkipForward className="size-3.5" />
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
              className="grid size-8 place-items-center rounded-full bg-white/10 text-zinc-200 hover:bg-white/15"
            >
              {adVoiceMuted ? <VolumeX className="size-3.5" /> : <Volume2 className="size-3.5" />}
            </button>
          ) : null}
          <button
            type="button"
            onClick={cinematic ? onReturnToGrid : onEnterCinema}
            aria-label={cinematic ? "Minimize to mini-player" : "Open Cinematic View"}
            title={cinematic ? "Minimize to corner dock (keeps playing)" : "Expand to Cinematic Stage"}
            className="grid size-8 place-items-center rounded-full bg-white/10 text-zinc-200 hover:bg-white/15"
          >
            {cinematic ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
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
            className="grid size-8 place-items-center rounded-full bg-white/10 text-zinc-300 hover:bg-red-500/25 hover:text-red-200"
          >
            <X className="size-4" />
          </button>
        </div>
      </div>

      {/* Main Player Container — Single persistent iframe never unmounts when switching Cinema <-> Bottom-Left PiP */}
      <div
        className={cn(
          cinematic
            ? "mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center gap-5 px-4 py-5 sm:px-6"
            : "flex flex-col bg-black",
        )}
      >
        {/* Widescreen Cinematic Stage OR Full-Width 16:9 Picture-in-Picture Video-in-Video Frame */}
        <div
          className={cn(
            "relative aspect-video w-full overflow-hidden bg-black transition-all duration-300",
            cinematic
              ? "rounded-3xl border border-white/15 shadow-[0_24px_80px_rgba(0,0,0,0.8)]"
              : "w-full",
          )}
        >
          <iframe
            ref={iframeRef}
            key={track.youtubeId}
            src={embedUrl}
            onLoad={handleIframeLoad}
            title={trackTitle(track)}
            className={cn(
              "size-full border-0 transition-opacity duration-300",
              activeAd ? "opacity-10 pointer-events-none" : "opacity-100",
            )}
            sandbox="allow-scripts allow-same-origin allow-presentation"
            allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
          />

          {/* Full-Bleed VibeLoop / Bazaar Product Sponsor Advert Overlay (renders in BOTH Cinema and Bottom-Right PiP!) */}
          {activeAd ? (
            <div
              className={cn(
                "absolute inset-0 flex flex-col justify-between overflow-hidden bg-gradient-to-br text-white animate-in fade-in duration-300",
                cinematic ? "p-6 sm:p-9" : "p-3",
                activeAd.spot.gradient,
              )}
            >
              {/* Background real product commercial video (muted so studio human voiceover shines cleanly) */}
              {activeAd.spot.videoUrl ? (
                <video
                  key={activeAd.spot.id}
                  src={activeAd.spot.videoUrl}
                  poster={activeAd.spot.coverUrl}
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="pointer-events-none absolute inset-0 size-full object-cover opacity-35"
                />
              ) : null}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/55 to-black/70" />

              <div className="relative z-10 flex flex-wrap items-center justify-between gap-1.5">
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full bg-black/60 font-bold uppercase tracking-wider text-amber-200 ring-1 ring-white/20 backdrop-blur-sm",
                    cinematic ? "px-3.5 py-1.5 text-xs" : "px-2 py-0.5 text-[9px]",
                  )}
                >
                  {activeAd.spot.brand === "bazaar" ? (
                    <ShoppingBag className={cinematic ? "size-3.5" : "size-2.5"} />
                  ) : (
                    <Sparkles className={cinematic ? "size-3.5" : "size-2.5"} />
                  )}
                  {cinematic ? activeAd.spot.badge : `${activeAd.spot.brandName} · ${activeAd.spot.priceLabel}`}
                </span>
                <span
                  className={cn(
                    "rounded-full bg-black/65 font-mono font-semibold tabular-nums text-white ring-1 ring-white/20 backdrop-blur-sm",
                    cinematic ? "px-3.5 py-1 text-xs" : "px-2 py-0.5 text-[10px]",
                  )}
                >
                  {cinematic
                    ? `${activeAd.slot === "midroll" ? "Song resumes in" : "Next track in"} ${activeAd.remainingSec}s`
                    : `${activeAd.remainingSec}s`}
                </span>
              </div>

              <div
                className={cn(
                  "relative z-10 my-auto flex items-center gap-4",
                  cinematic ? "py-3" : "py-1",
                )}
              >
                {activeAd.spot.coverUrl ? (
                  <img
                    src={activeAd.spot.coverUrl}
                    alt={activeAd.spot.productTitle}
                    className={cn(
                      "shrink-0 rounded-2xl border border-white/25 object-cover shadow-2xl",
                      cinematic ? "hidden size-32 sm:block md:size-40" : "size-12 rounded-xl",
                    )}
                  />
                ) : null}
                <div className={cn("min-w-0 flex-1", cinematic ? "space-y-2.5" : "space-y-0.5")}>
                  {cinematic ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-[0.2em] text-amber-200">
                        {activeAd.slot === "midroll" ? "Mid-Track Product Spotlight" : "Featured Product Partner"}
                      </span>
                      <span className="rounded-full bg-emerald-500/25 px-2.5 py-0.5 text-[11px] font-bold text-emerald-200 ring-1 ring-emerald-400/40">
                        {activeAd.spot.priceLabel} · Code {activeAd.spot.promoCode}
                      </span>
                    </div>
                  ) : null}
                  <h2
                    className={cn(
                      "font-display font-bold leading-tight text-white drop-shadow",
                      cinematic ? "text-xl sm:text-3xl" : "text-xs line-clamp-2",
                    )}
                  >
                    {activeAd.spot.productTitle}
                  </h2>
                  <p
                    className={cn(
                      "leading-relaxed text-white/90",
                      cinematic ? "text-sm sm:text-base line-clamp-2" : "text-[10px] line-clamp-1",
                    )}
                  >
                    {activeAd.spot.tagline}
                  </p>
                  {cinematic ? (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {activeAd.spot.highlights.map((chip) => (
                        <span
                          key={chip}
                          className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm"
                        >
                          ✦ {chip}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>

              <div className={cn("relative z-10", cinematic ? "space-y-3" : "space-y-1.5")}>
                <div className={cn("w-full overflow-hidden rounded-full bg-black/50", cinematic ? "h-1.5" : "h-1")}>
                  <div
                    className="h-full rounded-full bg-amber-300 transition-all duration-1000"
                    style={{
                      width: `${Math.min(100, Math.round((activeAd.elapsedSec / activeAd.spot.durationSec) * 100))}%`,
                    }}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <a
                    href={activeAd.spot.href}
                    target="_blank"
                    rel="noreferrer"
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full bg-white font-bold text-[#0b1220] shadow-lg hover:bg-amber-100 transition",
                      cinematic ? "min-h-10 px-5 text-xs sm:text-sm" : "px-2.5 py-1 text-[10px]",
                    )}
                  >
                    {activeAd.spot.ctaLabel} · {activeAd.spot.priceLabel}
                    <ExternalLink className={cinematic ? "size-3.5" : "size-2.5"} />
                  </a>
                  <button
                    type="button"
                    disabled={!canSkipAd}
                    onClick={() => finishAdvert(activeAd.slot)}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full bg-black/60 font-semibold text-white ring-1 ring-white/30 hover:bg-black/80 disabled:opacity-60 transition",
                      cinematic ? "min-h-10 px-4 text-xs sm:text-sm" : "px-2.5 py-1 text-[10px]",
                    )}
                  >
                    {canSkipAd
                      ? cinematic
                        ? activeAd.slot === "midroll"
                          ? "Skip & Resume Song →"
                          : "Skip to Next Song →"
                        : "Skip →"
                      : `Skip in ${Math.max(1, activeAd.spot.skipAfterSec - activeAd.elapsedSec)}s`}
                  </button>
                </div>
              </div>
            </div>
          ) : null}
        </div>

        {/* Bottom-Left Picture-in-Picture Compact Action Bar */}
        {!cinematic ? (
          <div className="flex items-center justify-between gap-1.5 border-t border-white/10 bg-[#0d111a] px-2.5 py-2">
            <span className="truncate text-[10px] font-medium text-zinc-400">
              PiP · {adPair.midRoll.brandName} / {adPair.endRoll.brandName}
            </span>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={onEnterCinema}
                className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-semibold text-zinc-100 hover:bg-white/15"
              >
                <Maximize2 className="size-2.5 text-[#e4b86a]" />
                Cinema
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
                <Sparkles className="size-2.5" />
                Ask
              </button>
            </div>
          </div>
        ) : null}

        {/* Cinematic Stage Controls, Sponsor Timeline & Up Next Strip */}
        {cinematic ? (
          <div className="space-y-4">
            {/* Timeline with Mid-Roll (50%) & End-Roll Advert Markers */}
            <div className="space-y-1.5">
              <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-[#e4b86a] transition-all duration-500"
                  style={{ width: `${pct}%` }}
                />
                <span
                  title={`Mid-track advert: ${adPair.midRoll.brandName}`}
                  className="absolute top-0 left-1/2 h-full w-1.5 -translate-x-1/2 rounded-full bg-fuchsia-400"
                />
                <span
                  title={`End-track advert: ${adPair.endRoll.brandName}`}
                  className="absolute top-0 right-0 h-full w-1.5 rounded-full bg-amber-300"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-400">
                <span className="truncate">{track.caption}</span>
                <span className="shrink-0 text-zinc-300">
                  Breaks: <strong className="text-fuchsia-300">{adPair.midRoll.brandName}</strong> (50%) ·{" "}
                  <strong className="text-amber-300">{adPair.endRoll.brandName}</strong> (end)
                </span>
              </div>
            </div>

            {/* Transport & Actions Row */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {canStep ? (
                  <>
                    <button
                      type="button"
                      onClick={() => step(-1)}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-white/10 px-4 text-xs font-semibold text-zinc-100 hover:bg-white/15 transition"
                    >
                      <SkipBack className="size-3.5" />
                      Prev
                    </button>
                    <button
                      type="button"
                      onClick={() => step(1)}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-white/10 px-4 text-xs font-semibold text-zinc-100 hover:bg-white/15 transition"
                    >
                      Next
                      <SkipForward className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={shufflePick}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-white/10 px-4 text-xs font-semibold text-zinc-100 hover:bg-white/15 transition"
                    >
                      <Shuffle className="size-3.5" />
                      Shuffle
                    </button>
                  </>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!activeAd ? (
                  <>
                    <button
                      type="button"
                      onClick={() => triggerAdvert("midroll", adPair.midRoll)}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-fuchsia-500/20 px-3.5 text-xs font-semibold text-fuchsia-200 ring-1 ring-fuchsia-400/35 hover:bg-fuchsia-500/30 transition"
                    >
                      <Megaphone className="size-3.5" />
                      Mid Ad ({adPair.midRoll.brandName})
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerAdvert("endroll", adPair.endRoll)}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-amber-500/20 px-3.5 text-xs font-semibold text-amber-200 ring-1 ring-amber-400/35 hover:bg-amber-500/30 transition"
                    >
                      <Megaphone className="size-3.5" />
                      End Ad ({adPair.endRoll.brandName})
                    </button>
                  </>
                ) : null}
                <button
                  type="button"
                  onClick={() =>
                    onAskSong(
                      `Tell me the history, musical structure, themes, and cultural significance of "${trackTitle(track)}".`,
                    )
                  }
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[#e4b86a] px-4 text-xs font-bold text-[#0b1220] hover:bg-[#f0c97e] transition"
                >
                  <Sparkles className="size-3.5" />
                  Ask Noctis
                </button>
              </div>
            </div>

            {/* Subtle Up Next Strip (no crowded card grid) */}
            {upNext.length > 0 ? (
              <div className="flex items-center gap-2 overflow-x-auto border-t border-white/10 pt-3 pb-1 scrollbar-none">
                <span className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
                  Up Next
                </span>
                {upNext.map((nextTrack) => (
                  <button
                    key={nextTrack.id}
                    type="button"
                    onClick={() => onSelectTrack(nextTrack)}
                    className="inline-flex max-w-[220px] shrink-0 items-center gap-1.5 truncate rounded-full bg-white/[0.06] px-3 py-1.5 text-xs font-medium text-zinc-300 ring-1 ring-white/10 hover:bg-white/15 hover:text-white transition"
                  >
                    <Play className="size-3 shrink-0 text-[#e4b86a]" />
                    <span className="truncate">{trackTitle(nextTrack)}</span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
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
          {"In-Noctis Cinema · VibeLoop & Bazaar"}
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
                      {active ? "Open Cinema" : "Play"}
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

      <EcosystemShowcaseStrip
        compact
        title="Shop Featured VibeLoop Market & Bazaar Drops"
        subtitle="Real creator gear & verified marketplace deals · Use code WELCOME10 for 10% off"
        className="mt-4"
      />
    </div>
  );
}
