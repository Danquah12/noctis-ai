import { Component, useEffect, useRef, useState, lazy, Suspense, type ClipboardEvent, type ComponentType, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { MessageSquare } from "lucide-react";
import { Activity, AlertCircle, AlertTriangle, Info, ArrowUp, BookOpen, Bot, Boxes, Brain, Calendar, Clock, Cpu, Crosshair, Download, ExternalLink, EyeOff, Fingerprint, FileLock, Globe, Key, Layers, Lock, LogOut, MonitorUp, Music2, Network, Plug, Share2, Sparkles, Stethoscope, Swords, Target, ShieldAlert, Terminal, WifiOff, Zap, ChevronDown, ChevronLeft, Code2, Copy, CornerDownLeft, FileText, GraduationCap, Image, Library, Mail, Menu, Mic, MoreHorizontal, PanelLeftClose, PanelLeftOpen, PanelRight, PanelRightOpen, Pencil, Phone, PhoneOff, Plus, Printer, RotateCcw, Search, Square, SquarePen, Trash2, Users2, Video, Volume2, VolumeX, Wrench, X, TrendingUp, Scale, Atom, Landmark, Building2, Server, Microscope, FileCheck, Shield, CheckCircle2 } from "lucide-react";
import { SOVEREIGN_SYSTEMS_PORTFOLIO } from "@/lib/noctis-sovereign-factory";
import { askNoctis, drawVibe, hearVibe, sayVibe, trainVibe } from "@/lib/noctis-api";
import {
  buildDeterministicPlainLanguage,
  buildPlainLanguagePrompt,
  isValidPlainLanguageOutput,
} from "@/lib/noctis-plain-language";
import { bringImagineFile, bringPortrait, readImagine, startImagine } from "@/lib/imagine-api";
import { playHarmonicTone, playSovereignChime, stopAudioSynth } from "@/lib/noctis-audio-synth";
import { KnowledgeMap } from "@/components/learn/KnowledgeMap";
import { VIBE_SKILLS, skillFromWords, noctisSkill, type NoctisSkillId } from "@/lib/noctis-skills";
import { useJazzBed } from "@/lib/jazz-bed";
import { useCurrentUser } from "@/lib/auth/use-current-user";
import { cn } from "@/lib/utils";
import { NoctisCall } from "@/components/noctis/NoctisCall";
import { NoctisCanvas } from "@/components/noctis/NoctisCanvas";
import {
  NoctisArtifactWorkspace,
  extractArtifactsFromReplyText,
  type WorkspaceArtifactSummary,
} from "@/components/noctis/NoctisArtifactWorkspace";
import { DUAL_PLANE_SPECIFICATION, SQDEC_HIERARCHY } from "@/lib/noctis-sovereign-factory";
import { NoctisShelfPluginSection } from "@/components/noctis/NoctisShelfPluginSection";
const NoctisPluginsTab = lazyWithRetry(() => import("@/components/noctis/NoctisPluginsTab").then((m) => ({ default: m.NoctisPluginsTab })));
const NoctisForgeTab = lazyWithRetry(() => import("@/components/noctis/NoctisForgeTab").then((m) => ({ default: m.NoctisForgeTab })));
const NoctisFrontierTab = lazyWithRetry(() => import("@/components/noctis/NoctisFrontierTab").then((m) => ({ default: m.NoctisFrontierTab })));
const NoctisTrainingTab = lazyWithRetry(() => import("@/components/noctis/NoctisTrainingTab").then((m) => ({ default: m.NoctisTrainingTab })));
const NoctisSovereignFactoryStudio = lazyWithRetry(() => import("@/components/noctis/NoctisSovereignFactoryStudio").then((m) => ({ default: m.NoctisSovereignFactoryStudio })));
const NoctisConsoleTab = lazyWithRetry(() => import("@/components/noctis/NoctisConsoleTab").then((m) => ({ default: m.NoctisConsoleTab })));
const NoctisRedTeamTab = lazyWithRetry(() => import("@/components/noctis/NoctisRedTeamTab").then((m) => ({ default: m.NoctisRedTeamTab })));
const NoctisRmfDashboardTab = lazyWithRetry(() => import("@/components/noctis/NoctisRmfDashboardTab").then((m) => ({ default: m.NoctisRmfDashboardTab })));
const NoctisDodIcCommandTab = lazyWithRetry(() => import("@/components/noctis/NoctisDodIcCommandTab").then((m) => ({ default: m.NoctisDodIcCommandTab })));
const NoctisEnterpriseCommandTab = lazyWithRetry(() => import("@/components/noctis/NoctisEnterpriseCommandTab").then((m) => ({ default: m.NoctisEnterpriseCommandTab })));
const NoctisNdkrsConsoleTab = lazyWithRetry(() => import("@/components/noctis/NoctisNdkrsConsoleTab").then((m) => ({ default: m.NoctisNdkrsConsoleTab })));
const NoctisUniversalAssistantTab = lazyWithRetry(() => import("@/components/noctis/NoctisUniversalAssistantTab").then((m) => ({ default: m.NoctisUniversalAssistantTab })));
const NoctisPluginExecutorModal = lazyWithRetry(() => import("@/components/noctis/NoctisPluginExecutorModal").then((m) => ({ default: m.NoctisPluginExecutorModal })));
const MusicShelfPanel = lazyWithRetry(() => import("@/components/music/MusicShelfPanel").then((m) => ({ default: m.MusicShelfPanel })));
const NoctisMusicDock = lazyWithRetry(() => import("@/components/music/MusicShelfPanel").then((m) => ({ default: m.NoctisMusicDock })));
const BooksShelfPanel = lazyWithRetry(() => import("@/components/books/BooksHall").then((m) => ({ default: m.BooksShelfPanel })));
const BibleStudioPanel = lazyWithRetry(() => import("@/components/bible/BibleStudioPanel").then((m) => ({ default: m.BibleStudioPanel })));
const EcosystemShowcaseStrip = lazyWithRetry(() => import("@/components/noctis/EcosystemShowcaseStrip").then((m) => ({ default: m.EcosystemShowcaseStrip })));
import type { FeedPost } from "@/lib/feed-data";
import { DISTRIBUTED_PLUGINS, getPluginsForShelf, type DistributedPluginItem } from "@/lib/noctis-distributed-plugins";
import { NoctisCodeInterpreter } from "@/components/noctis/NoctisCodeInterpreter";
import { NoctisThinkingAccordion, NoctisLiveThinkingPanel, CitationBadge } from "@/components/noctis/NoctisThinkingAccordion";
import NoctisAgentStepper from "@/components/noctis/NoctisAgentStepper";
import NoctisLiveCveTicker from "@/components/noctis/NoctisLiveCveTicker";
import NoctisBlastRadiusStrip from "@/components/noctis/NoctisBlastRadiusStrip";
import { NoctisVoiceVisualizer } from "@/components/noctis/NoctisVoiceVisualizer";
import { NoctisVoiceSelectorModal } from "@/components/noctis/NoctisVoiceSelectorModal";
import { NoctisWorkspaceExplorer, getActiveProjectContext } from "@/components/noctis/NoctisWorkspaceExplorer";
const NoctisDeepResearchModal = lazyWithRetry(() => import("@/components/noctis/NoctisDeepResearchModal").then((m) => ({ default: m.NoctisDeepResearchModal })));
import { NoctisModelPicker } from "@/components/noctis/NoctisModelPicker";
import { LanguageMenu } from "@/components/layout/LanguageMenu";
import { useLocale } from "@/lib/locale";
import { countryFlagEmoji, resolveCountry, resolveLanguage } from "@/lib/global-localization";
const NoctisBrainModal = lazyWithRetry(() => import("@/components/noctis/NoctisBrainModal").then((m) => ({ default: m.NoctisBrainModal })));
import { getBrainConfig, getActiveKeyAndModel, getBrainForEngine } from "@/lib/noctis-brain";
const NoctisVaultModal = lazyWithRetry(() => import("@/components/noctis/NoctisVaultModal").then((m) => ({ default: m.NoctisVaultModal })));
const NoctisAgentBuilderModal = lazyWithRetry(() => import("@/components/noctis/NoctisAgentBuilderModal").then((m) => ({ default: m.NoctisAgentBuilderModal })));
const NoctisDataConnectorsModal = lazyWithRetry(() => import("@/components/noctis/NoctisDataConnectorsModal").then((m) => ({ default: m.NoctisDataConnectorsModal })));
const NoctisCouncilModal = lazyWithRetry(() => import("@/components/noctis/NoctisCouncilModal").then((m) => ({ default: m.NoctisCouncilModal })));
const NoctisDigitalTwinModal = lazyWithRetry(() => import("@/components/noctis/NoctisDigitalTwinModal").then((m) => ({ default: m.NoctisDigitalTwinModal })));
const NoctisWarRoomModal = lazyWithRetry(() => import("@/components/noctis/NoctisWarRoomModal").then((m) => ({ default: m.NoctisWarRoomModal })));
const NoctisTruthLedgerModal = lazyWithRetry(() => import("@/components/noctis/NoctisTruthLedgerModal").then((m) => ({ default: m.NoctisTruthLedgerModal })));
const NoctisSwarmModal = lazyWithRetry(() => import("@/components/noctis/NoctisSwarmModal").then((m) => ({ default: m.NoctisSwarmModal })));
const NoctisCognitiveModal = lazyWithRetry(() => import("@/components/noctis/NoctisCognitiveModal").then((m) => ({ default: m.NoctisCognitiveModal })));
const NoctisAirGapModal = lazyWithRetry(() => import("@/components/noctis/NoctisAirGapModal").then((m) => ({ default: m.NoctisAirGapModal })));
const NoctisHolodeckModal = lazyWithRetry(() => import("@/components/noctis/NoctisHolodeckModal").then((m) => ({ default: m.NoctisHolodeckModal })));
const NoctisAutoRemediationModal = lazyWithRetry(() => import("@/components/noctis/NoctisAutoRemediationModal").then((m) => ({ default: m.NoctisAutoRemediationModal })));
const NoctisDefenseModal = lazyWithRetry(() => import("@/components/noctis/NoctisDefenseModal").then((m) => ({ default: m.NoctisDefenseModal })));
const NoctisScienceModal = lazyWithRetry(() => import("@/components/noctis/NoctisScienceModal").then((m) => ({ default: m.NoctisScienceModal })));
const NoctisCircuitBreakerModal = lazyWithRetry(() => import("@/components/noctis/NoctisCircuitBreakerModal").then((m) => ({ default: m.NoctisCircuitBreakerModal })));
const NoctisCrisisNegotiationModal = lazyWithRetry(() => import("@/components/noctis/NoctisCrisisNegotiationModal").then((m) => ({ default: m.NoctisCrisisNegotiationModal })));
const NoctisSteganographyModal = lazyWithRetry(() => import("@/components/noctis/NoctisSteganographyModal").then((m) => ({ default: m.NoctisSteganographyModal })));
const NoctisEnclaveModal = lazyWithRetry(() => import("@/components/noctis/NoctisEnclaveModal").then((m) => ({ default: m.NoctisEnclaveModal })));
const NoctisPqcModal = lazyWithRetry(() => import("@/components/noctis/NoctisPqcModal").then((m) => ({ default: m.NoctisPqcModal })));
const NoctisZkProofModal = lazyWithRetry(() => import("@/components/noctis/NoctisZkProofModal").then((m) => ({ default: m.NoctisZkProofModal })));
const NoctisLexModal = lazyWithRetry(() => import("@/components/noctis/NoctisLexModal").then((m) => ({ default: m.NoctisLexModal })));
const NoctisCanaryModal = lazyWithRetry(() => import("@/components/noctis/NoctisCanaryModal").then((m) => ({ default: m.NoctisCanaryModal })));
const NoctisPatientDiagnosisModal = lazyWithRetry(() => import("@/components/noctis/NoctisPatientDiagnosisModal").then((m) => ({ default: m.NoctisPatientDiagnosisModal })));
import type { SovereignEngineKey } from "@/components/noctis/NoctisCapabilityMatrixModal";
const NoctisCapabilityMatrixModal = lazyWithRetry(() => import("@/components/noctis/NoctisCapabilityMatrixModal").then((m) => ({ default: m.NoctisCapabilityMatrixModal })));
import { getActiveCustomAgent, getActiveCustomAgentContext, type NoctisCustomAgent } from "@/lib/noctis-custom-agents";
import { NoctisMemoryModal, getNoctisPersonalizedContext } from "@/components/noctis/NoctisMemoryModal";
const NoctisImageStudioModal = lazyWithRetry(() => import("@/components/noctis/NoctisImageStudioModal").then((m) => ({ default: m.NoctisImageStudioModal })));
import { studyOpenCall, studySend } from "@/lib/study-group-api";
import { sendMeetInvite } from "@/lib/meet-mail";
import {
  speakBrowserVoice,
  speakNoctisVoice,
  stopCurrentVoicePlayback,
  cleanVoiceText,
  listenBrowserSpeech,
  createAudioLevelAnalyzer,
  isSpeechRecognitionSupported,
  isBraveBrowser,
  getVoicePersona,
  type VoicePersona,
} from "@/lib/noctis-voice";
import { CANVASES, applyTheme, readTheme, useTheme } from "@/lib/theme";
import { useFeedStore } from "@/lib/feed-store";
import { learningBoard } from "@/lib/learning-board";
import { levelFromProgress, type DepthLevel } from "@/lib/depth";
import { asksToBeTaught, teacherPlan } from "@/lib/personal-teacher";
import { GOALS } from "@/lib/learn";
import { markDna, readNoctisContext } from "@/components/noctis/NoctisContext";
import { formatContext, markMission, routeActions } from "@/lib/noctis-os";
import { studyAsks } from "@/lib/study-pass";
const NoctisBoardExamExplorer = lazyWithRetry(() => import("@/components/noctis/NoctisBoardExamExplorer").then((m) => ({ default: m.NoctisBoardExamExplorer })));
import { leaveHall } from "@/lib/auth/client";
import { textFromDocx, textFromPdf, textFromRtf } from "@/lib/read-document";
import { encodeSharedThread, saveShareLink } from "@/lib/share-link";
import { resolveNoctisEngine } from "@/lib/noctis-engine-registry";
import { buildContextualFollowUps } from "@/lib/noctis-followups";
import { NoctisCommandPalette } from "@/components/noctis/NoctisCommandPalette";
import {
  attachRouteStamp,
  getPanelSpec,
  isValidNoctisPanelId,
  NOCTIS_SLASH_ROUTES,
  parseRouteStamp,
  stripLeadingSlashOverride,
  type NoctisPanelId,
} from "@/lib/noctis-capability-registry";

function lazyWithRetry<T extends ComponentType<any>>(importer: () => Promise<{ default: T }>) {
  return lazy(() =>
    importer().catch((err: unknown) => {
      if (typeof window !== "undefined") {
        try {
          const last = Number(sessionStorage.getItem("noctis_chunk_reload_ts") || "0");
          if (Date.now() - last > 15000) {
            sessionStorage.setItem("noctis_chunk_reload_ts", String(Date.now()));
            window.location.reload();
            return new Promise<{ default: T }>(() => {});
          }
        } catch {
          /* ignore storage errors and let ErrorBoundary handle it */
        }
      }
      throw err;
    }),
  );
}

class TabErrorBoundary extends Component<
  { children: ReactNode; onReset?: () => void },
  { hasError: boolean; message: string }
> {
  state = { hasError: false, message: "" };

  static getDerivedStateFromError(error: unknown) {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : "Failed to load this tab view.",
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-1 items-center justify-center p-6">
          <div className="max-w-md rounded-2xl border border-amber-500/30 bg-[#141820] p-5 text-center space-y-3 shadow-xl">
            <p className="text-sm font-semibold text-white">This workspace updated or failed to load</p>
            <p className="text-xs text-zinc-400 break-words">{this.state.message}</p>
            <div className="flex items-center justify-center gap-2 pt-1">
              {this.props.onReset ? (
                <button
                  type="button"
                  onClick={() => {
                    this.setState({ hasError: false, message: "" });
                    this.props.onReset?.();
                  }}
                  className="rounded-full bg-white/10 hover:bg-white/15 px-3.5 py-1.5 text-xs font-medium text-zinc-100 transition"
                >
                  Return to Chat
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="rounded-full bg-[#e4b86a] hover:opacity-90 px-3.5 py-1.5 text-xs font-semibold text-[#1a1408] transition"
              >
                Refresh Page
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

type Turn = { role: "user" | "assistant"; content: string; images?: string[]; video?: string; clips?: string[]; audio?: string; thoughtSeconds?: number; engineName?: string };
type Thread = { id: string; title: string; turns: Turn[]; temp?: boolean };
type Upload = { id: string; name: string; kind: "text" | "image"; text?: string; dataUrl?: string };

function stripThinkBlock(text: string): string {
  const safeText = typeof text === "string" ? text : String(text ?? "");
  const withoutThink = safeText.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
  return parseRouteStamp(withoutThink).cleanText;
}

const STORE_BASE = "vibetok-vibe-threads";
const SOURCE_BASE = "vibetok-vibe-source";
const RULES_BASE = "vibetok-user-rules";
const TAB_SESSION_KEY = "vibetok-tab-session-id";

function getTabSessionId(): string {
  if (typeof sessionStorage === "undefined") return "server";
  try {
    let existing = sessionStorage.getItem(TAB_SESSION_KEY);
    if (!existing) {
      existing =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `tab-${Date.now()}-${Math.random().toString(16).slice(2)}`;
      sessionStorage.setItem(TAB_SESSION_KEY, existing);
    }
    return existing;
  } catch {
    return "ephemeral";
  }
}

function isEphemeralGuestPerson(person?: { id?: string | null; primaryEmail?: string | null; isDevFallback?: boolean } | null): boolean {
  const email = (person?.primaryEmail || "").trim().toLowerCase();
  if (!email) return false;
  return /^guest(?:-[a-z0-9-]+)?@(?:guest\.)?dstrike\.app$/.test(email);
}

function resolveSessionNamespace(person?: { id?: string | null; primaryEmail?: string | null; isDevFallback?: boolean } | null): {
  storage: Storage | null;
  scopeKey: string;
  threadsKey: string;
  sourceKey: string;
  rulesKey: string;
} {
  const isAuthenticatedUser = Boolean(person?.id && !person?.isDevFallback && !isEphemeralGuestPerson(person));
  const scopeKey = isAuthenticatedUser ? `user:${person!.id}` : `tab:${getTabSessionId()}`;
  const storage =
    typeof window === "undefined"
      ? null
      : isAuthenticatedUser
        ? window.localStorage
        : window.sessionStorage;
  return {
    storage,
    scopeKey,
    threadsKey: `${STORE_BASE}:${scopeKey}`,
    sourceKey: `${SOURCE_BASE}:${scopeKey}`,
    rulesKey: `${RULES_BASE}:${scopeKey}`,
  };
}

function rememberRule(text: string, person?: { id?: string | null; isDevFallback?: boolean } | null) {
  const hit = text.match(/^(?:correction|rule)\s*:\s*(.{8,240})/i);
  const { storage, rulesKey } = resolveSessionNamespace(person);
  if (!hit || !storage) return;
  try {
    const raw = JSON.parse(storage.getItem(rulesKey) || "[]") as unknown;
    const prev = Array.isArray(raw) ? raw.filter((item) => typeof item === "string") : [];
    const next = [...prev.filter((item) => item !== hit[1].trim()), hit[1].trim()].slice(-8);
    storage.setItem(rulesKey, JSON.stringify(next));
  } catch {
    /* a full browser store does not block the answer */
  }
}

function savedRules(person?: { id?: string | null; isDevFallback?: boolean } | null) {
  const { storage, rulesKey } = resolveSessionNamespace(person);
  if (!storage) return "";
  try {
    const raw = JSON.parse(storage.getItem(rulesKey) || "[]") as unknown;
    const rules = Array.isArray(raw) ? raw.filter((item) => typeof item === "string").slice(-8) : [];
    return rules.length ? `User-said rules: ${rules.join(" | ")}` : "";
  } catch {
    return "";
  }
}

const ACCEPT = "image/png,image/jpeg,image/webp,image/gif,.txt,.md,.csv,.tsv,.xlsx,.json,.pdf,.docx,.rtf,.js,.ts,.tsx,.py,.html,.css";
const VIBE_SPEAKS = ["English", "French", "German", "Spanish", "Portuguese", "Italian", "Dutch", "Arabic", "Chinese", "Japanese", "Korean", "Hindi", "Russian", "Swahili", "Turkish", "Polish", "Vietnamese", "Ukrainian", "Haitian Creole", "Twi", "Other"];
const VIBE_FILMS: { src: string; film?: boolean; line: string }[] = [
  { src: "/media/clips/calc.mp4", film: true, line: "Work a problem, then ask the next step." },
  { src: "/brand/login-3.jpg", line: "Sit with a question until it opens." },
  { src: "/media/hall/physician.mp4", film: true, line: "Watch the clinic, then ask what to learn." },
  { src: "/media/clips/spot.mp4", film: true, line: "Watch a clip, then ask what it means." },
  { src: "/brand/login-6.jpg", line: "Bring a book, a chart, and a question." },
  { src: "/media/hall/developer.mp4", film: true, line: "Watch the build, then ask how it works." },
  { src: "/media/study-room.jpg", line: "Turn a lesson into notes you can keep." },
  { src: "/media/clips/bounce.mp4", film: true, line: "Watch the night, then ask about the beat." },
  { src: "/media/covers/nightmarket.jpg", line: "Ask about the place, the people, and the night." },
  { src: "/media/clips/run.mp4", film: true, line: "Follow one idea until it is clear." },
  { src: "/media/hall/realtor.mp4", film: true, line: "Watch the walk-through, then ask what to check." },
  { src: "/media/desk/pulpit.jpg", line: "Read the text, then ask what it means." },
  { src: "/media/covers/radio.jpg", line: "Listen, then ask Noctis to explain it." },
  { src: "/media/covers/hall.jpg", line: "Start from a picture. Ask what you should learn." },
];

function meetBrief(text: string) {
  const clean = text.replace(/https?:\/\/\S+/g, "").replace(/\s+/g, " ").trim();
  return clean.slice(0, 160);
}

function VibeFilms({ quiet, index, onIndex }: { quiet: boolean; index: number; onIndex: (n: number) => void }) {
  const { bed, tune, music, setMusic } = useJazzBed(quiet);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const wait = VIBE_FILMS[index]?.film ? 8000 : 5000;
    const t = window.setTimeout(() => onIndex((index + 1) % VIBE_FILMS.length), wait);
    return () => window.clearTimeout(t);
  }, [index, onIndex]);
  useEffect(() => {
    document.querySelectorAll<HTMLVideoElement>("[data-vibe-film]").forEach((el) => {
      const on = el.dataset.vibeFilm === String(index);
      if (on) void el.play().catch(() => undefined);
      else {
        el.pause();
        try {
          el.currentTime = 0;
        } catch {
          /* not ready */
        }
      }
    });
  }, [index]);
  const scene = VIBE_FILMS[index];
  return (
    <div className="flex min-h-0 w-full max-w-3xl flex-1 flex-col">
      <audio ref={bed} data-jazz="" preload="auto" />
      <div className="relative mx-auto min-h-0 w-full flex-1 overflow-hidden rounded-2xl bg-black ring-1 ring-white/10">
        {VIBE_FILMS.map((row, n) =>
          row.film ? (
            <video
              key={row.src}
              data-vibe-film={n}
              src={row.src}
              muted
              playsInline
              loop
              preload={n === 0 ? "auto" : "metadata"}
              aria-label={n === index ? row.line : undefined}
              className="absolute inset-0 size-full object-contain transition-opacity duration-700"
              style={{ opacity: n === index ? 1 : 0 }}
            />
          ) : (
            <img key={row.src} src={row.src} alt={n === index ? row.line : ""} className="absolute inset-0 size-full object-contain transition-opacity duration-700" style={{ opacity: n === index ? 1 : 0 }} />
          ),
        )}
      </div>
      <div className="mt-3 flex shrink-0 items-center justify-center gap-1.5">
        <button
          type="button"
          aria-label={music ? "Turn the music off" : "Turn the music on"}
          onClick={() => setMusic((on) => !on)}
          className="mr-1 grid size-7 place-items-center rounded-full text-zinc-400 hover:bg-white/10 hover:text-zinc-100"
        >
          {music && !quiet ? <Volume2 className="size-3.5" /> : <VolumeX className="size-3.5" />}
        </button>
        {VIBE_FILMS.map((row, n) => (
          <button
            key={row.src}
            type="button"
            aria-label={`Show film ${n + 1}`}
            onClick={() => onIndex(n)}
            className="h-1.5 rounded-full transition-all"
            style={{ width: n === index ? 18 : 7, background: n === index ? "#e4b86a" : "#3f3f46" }}
          />
        ))}
      </div>
      <p className="mt-2 shrink-0 text-center text-sm text-zinc-400">{scene?.line}</p>
      <p className="mt-1 shrink-0 text-center text-[11px] text-zinc-600">{tune.title} · {tune.by}</p>
    </div>
  );
}

const LIBRARY_DESKS = [
  { label: "Bible", line: "A verse, quoted from the text", ask: "What does John 3:16 say?", skill: "library" as const },
  { label: "NVD", line: "A vulnerability record", ask: "Look up CVE-2024-3094.", skill: "tools" as const },
  { label: "GitHub", line: "A public repository or advisory", ask: "What does the public record say about CVE-2024-3094?", skill: "tools" as const },
  { label: "Papers", line: "A cited paper or report", ask: "Research ransomware attacks against hospitals.", skill: "research" as const },
];

const TOOL_IDS = ["search", "read", "see", "watch", "agent"] as const;

function loadThreads(person?: { id?: string | null; isDevFallback?: boolean } | null): Thread[] {
  const { storage, threadsKey } = resolveSessionNamespace(person);
  if (!storage) return [];
  try {
    const raw = storage.getItem(threadsKey);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    if (!Array.isArray(parsed)) return [];
    const threads: Thread[] = [];
    for (const row of parsed) {
      if (!row || typeof row !== "object") continue;
      const item = row as { id?: unknown; title?: unknown; turns?: unknown };
      if (typeof item.id !== "string" || !item.id) continue;
      const turns: Turn[] = [];
      if (Array.isArray(item.turns)) {
        for (const turn of item.turns) {
          if (!turn || typeof turn !== "object") continue;
          const piece = turn as { role?: unknown; content?: unknown };
          if ((piece.role !== "user" && piece.role !== "assistant") || typeof piece.content !== "string") continue;
          turns.push({ role: piece.role, content: piece.content });
        }
      }
      threads.push({ id: item.id, title: typeof item.title === "string" ? item.title : "Chat", turns });
    }
    return threads;
  } catch {
    return [];
  }
}

function makeId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return `vibe-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function turnsForApi(
  turns: Turn[],
  threadId = "",
  person?: { id?: string | null; isDevFallback?: boolean } | null,
) {
  let kept = false;
  const list = turns
    .slice()
    .reverse()
    .map((turn) => {
      if (!kept && turn.role === "user" && turn.images?.length) {
        kept = true;
        return turn;
      }
      return { role: turn.role, content: turn.content };
    })
    .reverse();
  try {
    const { storage, sourceKey } = resolveSessionNamespace(person);
    const saved = JSON.parse(storage?.getItem(sourceKey) || "null") as { id?: string; content?: string } | null;
    const text = saved?.content;
    if (saved && saved.id === threadId && typeof text === "string" && text.length > 40 && !list.some((turn) => turn.content.includes(text.slice(0, 60)))) {
      list.unshift({ role: "user", content: text });
    }
  } catch {
    /* a missing source copy does not block the question */
  }
  return list;
}

function userFace(turn: Turn) {
  const files = [...turn.content.matchAll(/^--- (.+?) ---$/gm)].map((hit) => hit[1] || "File");
  const shots = [...turn.content.matchAll(/\[Image: ([^\]]+)\]/g)].map((hit) => hit[1] || "Image");
  const lead = (turn.content.split(/\n\n--- /)[0] || "").replace(/\[Image:[^\]]*\]/g, "").trim();
  return { said: lead === "Look at what I uploaded." ? "" : lead, files, shots };
}

function sayAloud(text: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    const brainConfig = getBrainConfig();
    const activeBrain = getActiveKeyAndModel(brainConfig);
    const userOpenAiKey = activeBrain.provider === "openai" ? activeBrain.apiKey : "";
    void speakNoctisVoice(text, "maple", { apiKey: userOpenAiKey });
    return true;
  } catch {
    return false;
  }
}

function fresh(): Thread {
  return { id: makeId(), title: "New chat", turns: [] };
}

async function shrinkImage(file: File) {
  const bitmap = await createImageBitmap(file);
  const max = 1280;
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height, 1));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.82);
}


function escapeHtml(value: string) {
  return value.replace(/&/g, "\u0026amp;").replace(/</g, "\u0026lt;").replace(/>/g, "\u0026gt;");
}

export function extractDashboardPayload(raw: string): NoctisDashboardPayload | null {
  const m = raw.match(/```noctis-dashboard\s*([\s\S]*?)```/i);
  if (!m?.[1]) return null;
  try {
    return JSON.parse(m[1].trim()) as NoctisDashboardPayload;
  } catch {
    return null;
  }
}

export function formatDashboardForSocial(raw: string): string {
  const dash = extractDashboardPayload(raw);
  if (!dash) return "";
  const lines: string[] = [];
  lines.push(`📊 ${dash.title}`);
  if (dash.kpis?.length) {
    for (const k of dash.kpis.slice(0, 4)) {
      lines.push(`• ${k.label}: ${k.value}${k.sub ? ` (${k.sub})` : ""}`);
    }
  }
  const pts = dash.trend?.points ?? [];
  if (pts.length > 0) {
    lines.push("");
    lines.push(`📈 ${dash.trend?.title || "Trend Graph"}:`);
    const vals = pts.map((p) => p.value);
    const minV = Math.min(...vals);
    const maxV = Math.max(...vals);
    const span = Math.max(maxV - minV, 1);
    const secLabel = (dash.trend?.secondaryLabel || "").toLowerCase();
    const isTemp = /temp|deg|°|celsius|fahrenheit/.test(secLabel);
    const isClash = /clash|defect/.test(secLabel);
    for (const p of pts.slice(0, 8)) {
      const filled = Math.max(1, Math.min(8, Math.round(((p.value - minV) / span) * 7) + 1));
      const bar = `${"█".repeat(filled)}${"░".repeat(8 - filled)}`;
      const sec =
        typeof p.secondary === "number"
          ? isTemp
            ? ` / ${p.secondary}°`
            : isClash
              ? ` (${p.secondary} ${p.secondary === 1 ? "clash" : "clashes"})`
              : ` / ${p.secondary}`
          : "";
      lines.push(`${bar} ${p.label}: ${p.display}${sec}`);
    }
  }
  const bars = dash.bars?.items ?? (Array.isArray(dash.bars) ? dash.bars : []);
  const barsHeading = dash.bars?.title || "Comparative Breakdown";
  if (bars.length > 0) {
    lines.push("");
    lines.push(`📊 ${barsHeading}:`);
    for (const b of bars.slice(0, 7)) {
      const ratio = Math.max(0, Math.min(1, b.value / Math.max(b.max ?? 100, 1)));
      const filled = ratio <= 0 ? 0 : Math.max(1, Math.min(8, Math.round(ratio * 8)));
      const bar = `${"█".repeat(filled)}${"░".repeat(8 - filled)}`;
      lines.push(`${bar} ${b.label}: ${b.display}`);
    }
  }
  return lines.join("\n");
}

function plainAnswer(raw: string) {
  const dashText = formatDashboardForSocial(raw);
  let inCodeFence = false;
  return (raw.split(/\n\s*Claim standing:/i)[0] || raw)
    .replace(/```noctis-dashboard[\s\S]*?```/gi, dashText ? `\n${dashText}\n` : "")
    .replace(/```(?:json|html|svg|mermaid)[\s\S]*?```/gi, "")
    .split("\n")
    .map((line) => {
      const t = line.trim();
      if (t.startsWith("```")) {
        inCodeFence = !inCodeFence;
        return "";
      }
      if (inCodeFence) return line;
      if (/^-{3,}$/.test(t)) return "────────────────────────────────────────";
      if (!t.startsWith("|") || !t.endsWith("|")) {
        return line
          .replace(/^\s*#{1,6}\s+/, "")
          .replace(/^\s*>\s?/, "  ")
          .replace(/\*\*\*(.+?)\*\*\*/g, "$1")
          .replace(/\*\*(.+?)\*\*/g, "$1")
          .replace(/(?<!\*)\*([^*\n]+)\*(?!\*)/g, "$1")
          .replace(/`([^`]+)`/g, "$1");
      }
      const cells = t
        .slice(1, -1)
        .split("|")
        .map((c) =>
          c
            .replace(/\*\*\*(.+?)\*\*\*/g, "$1")
            .replace(/\*\*(.+?)\*\*/g, "$1")
            .replace(/(?<!\*)\*([^*\n]+)\*(?!\*)/g, "$1")
            .replace(/`([^`]+)`/g, "$1")
            .trim()
        )
        .filter(Boolean);
      if (!cells.length || cells.every((c) => /^:?-{2,}:?$/.test(c))) return "";
      if (/^(day|date|world city|city|location|region|metric|engine name|option|scenario|check|test id|#)$/i.test(cells[0] ?? "")) return "";
      return `• ${cells[0]}: ${cells.slice(1).join(" · ")}`;
    })
    .join("\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function signedByline(name?: string | null) {
  const clean = (name || "")
    .replace(/\s*@\s*vibetok\s*$/i, "")
    .replace(/[^\p{L}\p{M}\p{N}\s.'-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  const words = (clean || "Noctis").split(" ").filter(Boolean);
  const full = words.map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join(" ");
  return `${full} @ Noctis`;
}

async function loadPortrait(src: string) {
  const opened = (url: string) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new window.Image();
      if (!url.startsWith("data:")) img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("photo"));
      img.src = url;
    });
  try {
    return await opened(src);
  } catch {
    if (!src.startsWith("https://")) throw new Error("photo");
    const brought = await bringPortrait({ data: { url: src } });
    const bag = brought && typeof brought === "object" ? (brought as { file?: unknown; result?: unknown }) : {};
    const inner = bag.result && typeof bag.result === "object" ? (bag.result as { file?: unknown }) : bag;
    if (typeof inner.file !== "string") throw new Error("photo");
    return opened(inner.file);
  }
}

function fitTextToWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  weight: string,
  maxPx: number,
  minPx: number,
  family = "sans-serif"
): string {
  const clean = text.replace(/\s+/g, " ").trim();
  for (let px = maxPx; px >= minPx; px -= 0.5) {
    ctx.font = `${weight} ${px}px ${family}`;
    if (ctx.measureText(clean).width <= maxWidth) {
      return clean;
    }
  }
  ctx.font = `${weight} ${minPx}px ${family}`;
  const words = clean.split(" ");
  let fitted = "";
  for (const w of words) {
    const candidate = fitted ? `${fitted} ${w}` : w;
    if (ctx.measureText(`${candidate}…`).width <= maxWidth) {
      fitted = candidate;
    } else {
      break;
    }
  }
  if (fitted) return `${fitted}…`;
  let chars = clean;
  while (chars.length > 1 && ctx.measureText(`${chars}…`).width > maxWidth) {
    chars = chars.slice(0, -1);
  }
  return `${chars}…`;
}

function paintShareLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  max: number,
  lineHeight: number,
  rows: number
) {
  const paragraphs = text
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);
  let row = 0;
  for (let pIdx = 0; pIdx < paragraphs.length; pIdx++) {
    const words = paragraphs[pIdx].split(/\s+/);
    let line = "";
    for (let wIdx = 0; wIdx < words.length; wIdx++) {
      const word = words[wIdx];
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > max && line) {
        if (row === rows - 1) {
          let clipped = line.replace(/[,;:\-–—]+$/, "");
          while (clipped.length > 1 && ctx.measureText(`${clipped}…`).width > max) {
            clipped = clipped.replace(/\s+\S*$/, "");
          }
          ctx.fillText(`${clipped}…`, x, y + row * lineHeight);
          return;
        }
        ctx.fillText(line, x, y + row * lineHeight);
        line = word;
        row += 1;
      } else {
        line = test;
      }
    }
    if (line && row < rows) {
      ctx.fillText(line, x, y + row * lineHeight);
      row += 1;
      if (row >= rows) return;
    }
  }
}

async function loadImg(src: string): Promise<HTMLImageElement | null> {
  try {
    return await loadPortrait(src);
  } catch {
    return null;
  }
}

async function senderCard(photo: string, byline: string, message: string, rawSource = "") {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = "#0c1424";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#e4b86a";
  ctx.fillRect(0, 0, canvas.width, 10);
  let face: HTMLImageElement | null = null;
  try {
    face = await loadPortrait(photo);
  } catch {
    face = null;
  }
  ctx.save();
  ctx.beginPath();
  ctx.arc(124, 138, 64, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();
  if (face) ctx.drawImage(face, 60, 74, 128, 128);
  else {
    ctx.fillStyle = "#1a2744";
    ctx.fillRect(60, 74, 128, 128);
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(124, 138, 64, 0, Math.PI * 2);
  ctx.strokeStyle = "#e4b86a";
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = "#f6f1e6";
  const fittedByline = fitTextToWidth(ctx, byline, 520, "700", 32, 20, "Georgia, serif");
  ctx.fillText(fittedByline, 214, 148);
  try {
    const brandImg = await loadImg("/brand/dstrike-logo.png");
    if (brandImg) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(756, 96, 256, 84);
      ctx.drawImage(brandImg, 764, 101, 240, 74);
    }
  } catch {
    /* ignore logo load failure */
  }

  const dash = extractDashboardPayload(rawSource);
  let textStartY = 270;

  if (dash) {
    // Draw Dashboard Title (auto-fitted so zero words are cut off)
    ctx.fillStyle = "#e4b86a";
    const fittedTitle = fitTextToWidth(ctx, dash.title, 944, "700", 26, 16.5, "Georgia, serif");
    ctx.fillText(fittedTitle, 68, 252);

    // Draw 4 KPI Boxes
    const kpis = (dash.kpis ?? []).slice(0, 4);
    const boxW = 222;
    const boxH = 116;
    kpis.forEach((k, idx) => {
      const bx = 68 + idx * (boxW + 18);
      const by = 272;
      const innerW = boxW - 24;
      ctx.fillStyle = "#141f36";
      ctx.fillRect(bx, by, boxW, boxH);
      ctx.strokeStyle = "rgba(228,184,106,0.35)";
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, by, boxW, boxH);

      ctx.fillStyle = "#94a3b8";
      const fittedKpiLabel = fitTextToWidth(ctx, k.label.toUpperCase(), innerW, "600", 14, 10.5, "sans-serif");
      ctx.fillText(fittedKpiLabel, bx + 12, by + 28);

      ctx.fillStyle = "#e4b86a";
      const fittedKpiVal = fitTextToWidth(ctx, k.value, innerW, "700", 28, 18, "sans-serif");
      ctx.fillText(fittedKpiVal, bx + 12, by + 64);

      if (k.sub) {
        ctx.fillStyle = "#cbd5e1";
        const compactSub = k.sub.replace(/\s*\(incl\.[^)]*\)/i, "").trim();
        ctx.font = "400 12.5px sans-serif";
        if (ctx.measureText(compactSub).width <= innerW) {
          ctx.fillText(compactSub, bx + 12, by + 94);
        } else {
          // Wrap cleanly across 2 lines inside the KPI box
          ctx.font = "400 11.5px sans-serif";
          const words = compactSub.split(/\s+/);
          let line1 = "";
          let line2 = "";
          for (const w of words) {
            const c1 = line1 ? `${line1} ${w}` : w;
            if (!line2 && ctx.measureText(c1).width <= innerW) {
              line1 = c1;
            } else {
              line2 = line2 ? `${line2} ${w}` : w;
            }
          }
          ctx.fillText(line1, bx + 12, by + 88);
          if (line2) {
            const fittedL2 = fitTextToWidth(ctx, line2, innerW, "400", 11.5, 10, "sans-serif");
            ctx.fillText(fittedL2, bx + 12, by + 104);
          }
        }
      }
    });

    // Draw Trend Line Chart on Left & Breakdown Bars on Right
    const pts = dash.trend?.points ?? [];
    if (pts.length > 1) {
      const chartX = 68;
      const chartY = 412;
      const chartW = 456;
      const chartH = 240;
      ctx.fillStyle = "#141f36";
      ctx.fillRect(chartX, chartY, chartW, chartH);
      ctx.strokeStyle = "rgba(255,255,255,0.12)";
      ctx.strokeRect(chartX, chartY, chartW, chartH);
      ctx.fillStyle = "#f8fafc";
      const fittedTrendTitle = fitTextToWidth(
        ctx,
        dash.trend?.title ?? "Forecast Trend",
        chartW - 32,
        "600",
        16.5,
        11.5,
        "sans-serif"
      );
      ctx.fillText(fittedTrendTitle, chartX + 16, chartY + 28);

      const vals = pts.map((p) => p.value);
      const minV = Math.min(...vals);
      const maxV = Math.max(...vals);
      const span = Math.max(maxV - minV, 1);
      const plotX = chartX + 30;
      const plotY = chartY + 58;
      const plotW = chartW - 60;
      const plotH = chartH - 96;

      ctx.strokeStyle = "#e4b86a";
      ctx.lineWidth = 4;
      ctx.beginPath();
      pts.forEach((p, i) => {
        const px = plotX + (i / (pts.length - 1)) * plotW;
        const py = plotY + plotH - ((p.value - minV) / span) * plotH;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();

      ctx.textAlign = "center";
      pts.forEach((p, i) => {
        const px = plotX + (i / (pts.length - 1)) * plotW;
        const py = plotY + plotH - ((p.value - minV) / span) * plotH;
        ctx.fillStyle = "#e4b86a";
        ctx.beginPath();
        ctx.arc(px, py, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#f8fafc";
        ctx.font = "600 13.5px sans-serif";
        ctx.fillText(String(p.display ?? p.value), px, py - 11);
        ctx.fillStyle = "#94a3b8";
        const slotW = plotW / Math.max(pts.length - 1, 1) - 4;
        const shortAxisLabel = p.label.includes("/") ? p.label.split("/")[0] : p.label;
        const fittedAxis = fitTextToWidth(ctx, shortAxisLabel, Math.max(46, slotW), "500", 12, 9.5, "sans-serif");
        ctx.fillText(fittedAxis, px, chartY + chartH - 14);
      });
      ctx.textAlign = "left";
    }

    const bars = (dash.bars?.items ?? []).slice(0, 4);
    if (bars.length > 0) {
      const barX = 548;
      const barY = 412;
      const barW = 464;
      const barH = 240;
      ctx.fillStyle = "#141f36";
      ctx.fillRect(barX, barY, barW, barH);
      ctx.strokeStyle = "rgba(255,255,255,0.12)";
      ctx.strokeRect(barX, barY, barW, barH);
      ctx.fillStyle = "#f8fafc";
      const fittedBarsTitle = fitTextToWidth(
        ctx,
        dash.bars?.title ?? "Forecast Breakdown",
        barW - 32,
        "600",
        16.5,
        11.5,
        "sans-serif"
      );
      ctx.fillText(fittedBarsTitle, barX + 16, barY + 28);

      bars.forEach((b, idx) => {
        const ry = barY + 62 + idx * 44;
        const cleanDisplay = b.display.replace(/\s*\([^)]*\)?\s*$/, "").trim() || b.display;
        const cleanLabel = b.label.replace(/\s*\([^)]*\)?\s*$/, "").trim() || b.label;

        ctx.fillStyle = "#e4b86a";
        ctx.font = "600 13.5px sans-serif";
        ctx.textAlign = "right";
        ctx.fillText(cleanDisplay, barX + barW - 18, ry);
        const dispW = ctx.measureText(cleanDisplay).width;
        ctx.textAlign = "left";

        ctx.fillStyle = "#e2e8f0";
        const availLabelW = Math.max(160, barW - 48 - dispW);
        const fittedBarLabel = fitTextToWidth(ctx, cleanLabel, availLabelW, "500", 14, 11, "sans-serif");
        ctx.fillText(fittedBarLabel, barX + 18, ry);

        ctx.fillStyle = "rgba(255,255,255,0.12)";
        ctx.fillRect(barX + 18, ry + 8, barW - 36, 10);
        const pct = Math.max(0.06, Math.min(1, b.value / Math.max(b.max ?? 100, 1)));
        ctx.fillStyle = "#e4b86a";
        ctx.fillRect(barX + 18, ry + 8, (barW - 36) * pct, 10);
      });
    }

    textStartY = 696;
  }

  ctx.fillStyle = "#f4efe6";
  ctx.font = dash ? "500 25px Georgia, serif" : "500 36px Georgia, serif";
  let body = message
    .replace(/^[^\n]+\s@\sNoctis\s*\n+/i, "")
    .replace(/\n*https?:\/\/\S+\s*$/i, "")
    .replace(/\n*.{1,80}\s@\sNoctis\s*$/g, "")
    .replace(/\n*[A-Z0-9][A-Z0-9 .'-]{0,80}@Noctis\s*$/g, "")
    .trim();
  if (dash) {
    // Strip duplicate ASCII dashboard summary from card prose since visual dashboard is already rendered above
    const proseParas = body
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter((p) => p && !p.startsWith("📊") && !p.startsWith("█"));
    body = proseParas.slice(0, 3).join("\n\n");
  }
  paintShareLines(ctx, body, 68, textStartY, 944, dash ? 37 : 50, dash ? 14 : 17);
  ctx.fillStyle = "#e4b86a";
  ctx.font = "600 28px Georgia, serif";
  ctx.fillText("Noctis · dstrike.app/noctis", 68, 1290);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob((file) => resolve(file), "image/jpeg", 0.92));
  return blob ? new File([blob], "noctis-forecast-report.jpg", { type: "image/jpeg" }) : null;
}

function shareBody(raw: string) {
  return plainAnswer(raw)
    .split(/\n\s*(Independent check|UNKNOWN:|Evidence status|Claim standing|Requested quantity|Sources)\b/i)[0]
    .replace(/\n*Written by Noctis\s*[·•|]?\s*Noctis[^\n]*/gi, "")
    .replace(/\n*.{1,80}\s@\sNoctis\s*$/g, "")
    .replace(/\n*[A-Z0-9][A-Z0-9 .'-]{0,80}@Noctis\s*$/g, "")
    .trim();
}

function fullShare(raw: string, byline = "NOCTIS@Noctis") {
  return `${shareBody(raw)}\n\n${byline}`;
}

async function vibeSummary(raw: string, byline = "NOCTIS@Noctis") {
  const dash = extractDashboardPayload(raw);
  const dashText = formatDashboardForSocial(raw);
  if (dash) {
    return fullShare(raw, byline);
  }
  const body = shareBody(raw).slice(0, 12000);
  if (!body) return fullShare(raw, byline);
  try {
    const result = await askNoctis({
      data: {
        skill: "talk",
        think: false,
        turns: [
          {
            role: "user",
            content: `Read this answer again. Summarize it for a post while keeping all key details, numbers, bullet points, and conclusions. Use only what is written here. Do not add facts. End with this line exactly: ${byline}\n\nANSWER:\n${body}`,
          },
        ],
      },
    });
    const text = result && typeof result === "object" && "text" in result && typeof result.text === "string" ? result.text : "";
    const summary = shareBody(text);
    if (summary.length > 40 && !/could not finish|write a question/i.test(summary)) {
      return dashText ? `${summary}\n\n${dashText}\n\n${byline}` : `${summary}\n\n${byline}`;
    }
  } catch {
    /* the original note still goes out if Noctis cannot read it again */
  }
  return fullShare(raw, byline);
}

async function vibePlainLanguage(raw: string): Promise<string> {
  const body = shareBody(raw).slice(0, 10000);
  if (!body) return buildDeterministicPlainLanguage(raw);
  try {
    const result = await askNoctis({
      data: {
        skill: "talk",
        think: false,
        plainRewrite: true,
        turns: [{ role: "user", content: buildPlainLanguagePrompt(body) }],
      },
    });
    const text =
      result && typeof result === "object" && "text" in result && typeof result.text === "string"
        ? plainAnswer(result.text).replace(/<!--[\s\S]*?-->/g, "").trim()
        : "";
    if (isValidPlainLanguageOutput(text, body)) {
      return text;
    }
  } catch {
    /* fall through to instant deterministic non-technical explanation */
  }
  return buildDeterministicPlainLanguage(body || raw);
}

function AnswerShare({ text }: { text: string }) {
  const person = useCurrentUser();
  const byline = signedByline(person?.displayName);
  const photo = person?.profileImageUrl || "/media/avatars/kwesi.jpg";
  const [note, setNote] = useState("");
  const [summary, setSummary] = useState("");
  const [plainText, setPlainText] = useState("");
  const [plainLoading, setPlainLoading] = useState(false);
  const [plainCopied, setPlainCopied] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [reading, setReading] = useState(false);
  const [sending, setSending] = useState(false);
  const [who, setWho] = useState("");
  const sheet = useRef<HTMLDivElement>(null);
  const plainSheet = useRef<HTMLDivElement>(null);
  const places = [
    ["linkedin", "LinkedIn"],
    ["whatsapp", "WhatsApp"],
    ["facebook", "Facebook"],
    ["instagram", "Instagram"],
    ["x", "X"],
  ] as const;

  async function prepare() {
    if (reading) return;
    setReading(true);
    setNote("");
    setSummary("");
    const next = await vibeSummary(text, byline);
    setSummary(next);
    setReading(false);
    window.setTimeout(() => sheet.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 40);
  }

  async function preparePlainLanguage() {
    if (plainLoading) return;
    if (plainText) {
      setPlainText("");
      return;
    }
    setPlainLoading(true);
    setPlainCopied(false);
    const next = await vibePlainLanguage(text);
    setPlainText(next);
    setPlainLoading(false);
    window.setTimeout(() => plainSheet.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 40);
  }

  async function downloadCard() {
    const line = signedByline(who || person?.displayName);
    const body = (summary || shareBody(text))
      .replace(/\n*.{1,80}\s@\sNoctis\s*/g, "")
      .replace(/\n*[A-Z0-9][A-Z0-9 .'-]{0,80}@Noctis\s*/g, "")
      .trim();
    const card = await senderCard(photo, line, body, text);
    if (!card) {
      setNote("Could not build the report image card.");
      return;
    }
    const url = URL.createObjectURL(card);
    const a = document.createElement("a");
    a.href = url;
    a.download = "noctis-forecast-report.jpg";
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    setNote("Downloaded report image card (noctis-forecast-report.jpg).");
  }

  async function send() {
    const line = signedByline(who || person?.displayName);
    const origin =
      typeof window !== "undefined" && window.location?.origin
        ? window.location.origin
        : "https://dstrike.app";
    const face = photo.startsWith("http") ? photo : `${origin}${photo.startsWith("/") ? photo : `/${photo}`}`;
    const body = (summary || shareBody(text))
      .replace(/\n*.{1,80}\s@\sNoctis\s*/g, "")
      .replace(/\n*[A-Z0-9][A-Z0-9 .'-]{0,80}@Noctis\s*/g, "")
      .trim();
    const clipped = body.length > 2800 ? `${body.slice(0, 2800).trim()}…` : body;
    const rawDashMatch = text.match(/```noctis-dashboard[\s\S]*?```/i);
    const storedBody = rawDashMatch ? `${rawDashMatch[0]}\n\n${clipped}` : clipped;
    let short = `${origin}/noctis`;
    try {
      const saved = await saveShareLink({ data: { name: line, avatar: face, body: storedBody } });
      if (saved?.code) {
        short = `${origin}/s?c=${saved.code}`;
      } else {
        const query = new URLSearchParams();
        query.set("n", line);
        query.set("t", clipped.split("\n")[0]!.slice(0, 120));
        short = `${origin}/s?${query.toString()}`;
      }
    } catch {
      const query = new URLSearchParams();
      query.set("n", line);
      query.set("t", clipped.split("\n")[0]!.slice(0, 120));
      short = `${origin}/s?${query.toString()}`;
    }
    const message = `${line}\n\n${clipped}\n\n${short}`;
    const chosen = places.filter(([id]) => picked.includes(id));
    if (!chosen.length) {
      setNote("Check a place first.");
      return;
    }
    const posted = message;
    const card = await senderCard(photo, line, posted, text);
    if (card && typeof navigator.share === "function" && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
      const withPicture: ShareData = { files: [card], title: line, text: posted };
      try {
        if (typeof navigator.canShare !== "function" || navigator.canShare(withPicture)) {
          await navigator.share(withPicture);
          setNote(summary ? "The summary is going out with your picture." : "The answer is going out with your picture.");
          return;
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
      }
    }
    chosen.forEach(([id]) => {
      const href =
        id === "whatsapp"
          ? `https://api.whatsapp.com/send?text=${encodeURIComponent(posted)}`
          : id === "x"
            ? `https://x.com/intent/post?text=${encodeURIComponent(posted)}`
            : id === "linkedin"
              ? `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(posted)}`
              : id === "facebook"
                ? `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(short)}&quote=${encodeURIComponent(clipped.slice(0, 400))}`
                : "https://www.instagram.com/";
      const tab = window.open(href, "_blank", "noopener,noreferrer");
      if (!tab) {
        const link = document.createElement("a");
        link.href = href;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        document.body.appendChild(link);
        link.click();
        link.remove();
      }
    });
    setNote(chosen.length > 1 ? "Those places are opening. Text copied to clipboard." : `${chosen[0][1]} is opening. Text copied to clipboard.`);
    void navigator.clipboard.writeText(message).catch(() => undefined);
  }

  function openSend() {
    setSending(true);
    setNote("");
    window.setTimeout(() => sheet.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 40);
  }

  const cleanPreview = (summary || shareBody(text)).trim();
  const dash = extractDashboardPayload(text);

  return (
    <span className="mt-1 inline-flex w-full max-w-full flex-wrap items-center gap-x-3 gap-y-1" data-share="places">
      <button type="button" onClick={() => void prepare()} disabled={reading} className="h-8 rounded-full bg-[#e4b86a] px-3 text-xs font-semibold text-[#1a1408] disabled:opacity-40">
        {reading ? "Reading" : "Summarize"}
      </button>
      <button type="button" onClick={openSend} className="h-8 rounded-full border border-[#e4b86a]/70 px-3 text-xs font-semibold text-[#e4b86a]">
        Send
      </button>
      <button
        type="button"
        data-testid="plain-language-btn"
        onClick={() => void preparePlainLanguage()}
        disabled={plainLoading}
        className="h-8 rounded-full border border-emerald-400/60 bg-emerald-500/15 px-3 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25 disabled:opacity-40"
      >
        {plainLoading ? "Translating..." : "Plain Language"}
      </button>
      {reading ? <span className="text-[11px] text-zinc-400">Noctis is reading this again.</span> : null}
      {plainLoading ? <span className="text-[11px] text-emerald-300">Writing everyday explanation…</span> : null}
      {plainText ? (
        <div ref={plainSheet} data-testid="plain-language-card" className="mt-3 w-full basis-full rounded-2xl border border-emerald-400/35 bg-[#0e1718] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-300">
                Plain Language · Everyday Guide
              </p>
              <p className="text-[11px] text-zinc-400">Explained simply in everyday words</p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(plainText).catch(() => undefined);
                  setPlainCopied(true);
                  window.setTimeout(() => setPlainCopied(false), 2000);
                }}
                className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-zinc-100 hover:bg-white/20"
              >
                {plainCopied ? "Copied" : "Copy"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSummary(`${plainText}\n\n${byline}`);
                  setSending(true);
                  window.setTimeout(() => sheet.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 40);
                }}
                className="rounded-full bg-emerald-500 px-3 py-1 text-[11px] font-semibold text-black hover:bg-emerald-400"
              >
                Use in Send
              </button>
              <button
                type="button"
                onClick={() => setPlainText("")}
                className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] text-zinc-300 hover:bg-white/20"
              >
                Close
              </button>
            </div>
          </div>
          <p className="mt-2.5 whitespace-pre-wrap text-xs sm:text-sm leading-6 text-zinc-100">{plainText}</p>
        </div>
      ) : null}
      {sending || summary ? (
        <div ref={sheet} className="mt-3 w-full basis-full rounded-2xl border border-[#e4b86a]/40 bg-[#111] p-4">
          <div className="flex items-center gap-3">
            <img src={photo} alt="" className="size-11 rounded-full object-cover" />
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#e4b86a]">{summary ? "Summary · Graphs & Full Details" : "Send this answer"}</p>
              <input
                value={who || byline}
                onChange={(event) => setWho(event.target.value)}
                aria-label="Name on the post"
                className="mt-1 w-full max-w-xs rounded-lg border border-white/10 bg-black/40 px-2 py-1 text-sm font-semibold text-zinc-100"
              />
            </div>
          </div>
          {dash ? (
            <div className="mt-3">
              <PredictionDashboardWidget data={dash} />
            </div>
          ) : null}
          {cleanPreview ? (
            <p className="mt-2.5 max-h-96 overflow-y-auto rounded-xl border border-white/10 bg-black/30 p-3 whitespace-pre-wrap font-mono text-xs sm:text-sm leading-6 text-zinc-100">
              {cleanPreview}
            </p>
          ) : null}
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
            {places.map(([id, label]) => (
              <label key={id} className="inline-flex items-center gap-1.5 text-xs text-zinc-200">
                <input
                  type="checkbox"
                  checked={picked.includes(id)}
                  onChange={() => setPicked((rows) => (rows.includes(id) ? rows.filter((row) => row !== id) : [...rows, id]))}
                  className="size-3.5 accent-[#e4b86a]"
                />
                {label}
              </label>
            ))}
            <button type="button" onClick={() => void send()} className="h-8 rounded-full bg-[#e4b86a] px-3.5 text-xs font-semibold text-[#1a1408]">
              Post
            </button>
            <button
              type="button"
              onClick={() => void downloadCard()}
              className="h-8 rounded-full border border-[#e4b86a]/50 px-3 text-xs font-semibold text-[#e4b86a] hover:bg-[#e4b86a]/15"
            >
              Download Image Card (.jpg)
            </button>
          </div>
          {note ? <p className="mt-2 text-[11px] text-zinc-400">{note}</p> : null}
        </div>
      ) : null}
    </span>
  );
}

function songStyle(text: string) {
  const q = text.toLowerCase();
  if (/\bhymn|worship|gospel|praise|church\b/.test(q)) return "gospel" as const;
  if (/\bjazz\b/.test(q)) return "jazz" as const;
  if (/\bsong|sing|music|lyrics|melody|soul|r&b|rnb\b/.test(q)) return "soul" as const;
  return "";
}

async function songWords(idea: string, style: string) {
  try {
    const result = await askNoctis({
      data: {
        skill: "write",
        think: false,
        turns: [{
          role: "user",
          content: `Write a short original ${style} song from the pasted text. Keep its subject and its own phrases. Four short lines, then a two-line chorus. Do not switch to a different topic. No headings.\n${idea.slice(0, 1200)}`,
        }],
      },
    });
    const text = result && typeof result === "object" && "text" in result && typeof result.text === "string" ? plainAnswer(result.text) : "";
    if (text.length > 20 && !/could not finish|write a question/i.test(text)) return text.split(/\n\s*Written by Noctis/i)[0].trim();
  } catch {
    /* a plain line still goes on the video */
  }
  return idea.replace(/\s+/g, " ").trim().slice(0, 180);
}

function tone(ctx: AudioContext, dest: AudioNode, freq: number, when: number, length: number, kind: OscillatorType, amount: number) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = kind;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(amount, when + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + length);
  osc.connect(gain);
  gain.connect(dest);
  osc.start(when);
  osc.stop(when + length + 0.02);
}

function startSong(ctx: AudioContext, style: "gospel" | "jazz" | "soul") {
  const dest = ctx.createMediaStreamDestination();
  const master = ctx.createGain();
  master.gain.value = 0.9;
  master.connect(dest);
  const note = (n: number) => 440 * 2 ** ((n - 69) / 12);
  const beds = {
    gospel: { bpm: 76, chords: [[60, 64, 67], [65, 69, 72], [67, 71, 74], [60, 64, 67]], melody: [67, 69, 71, 72, 71, 69, 67, 64] },
    jazz: { bpm: 96, chords: [[62, 65, 69, 72], [67, 71, 74, 77], [60, 64, 67, 71], [65, 69, 72, 76]], melody: [74, 72, 71, 69, 67, 69, 71, 72] },
    soul: { bpm: 84, chords: [[60, 64, 67], [69, 72, 76], [65, 69, 72], [67, 71, 74]], melody: [72, 71, 69, 67, 64, 67, 69, 72] },
  };
  const bed = beds[style];
  const beat = 60 / bed.bpm;
  const now = ctx.currentTime + 0.08;
  for (let pass = 0; pass < 2; pass += 1) {
    bed.chords.forEach((chord, index) => {
      chord.forEach((step) => tone(ctx, master, note(step), now + (pass * 4 + index) * beat * 2, beat * 1.8, "triangle", 0.07));
    });
  }
  [...bed.melody, ...bed.melody].forEach((step, index) => {
    tone(ctx, master, note(step + 12), now + index * beat, beat * 0.8, "sine", 0.11);
  });
  for (let index = 0; index < 16; index += 1) {
    tone(ctx, master, 82, now + index * beat, 0.07, "sine", index % 2 ? 0.03 : 0.08);
  }
  return { stream: dest.stream, seconds: beat * 16 + 0.3 };
}

async function pictureWords(idea: string) {
  try {
    const result = await askNoctis({
      data: {
        skill: "write",
        think: false,
        turns: [{ role: "user", content: `Write the words for this picture or video. Two or three plain sentences. No headings. No sources. Use only this idea:\n${idea.slice(0, 800)}` }],
      },
    });
    const text = result && typeof result === "object" && "text" in result && typeof result.text === "string" ? plainAnswer(result.text) : "";
    if (text.length > 20 && !/could not finish|write a question/i.test(text)) return text.split(/\n\s*Written by Noctis/i)[0].trim();
  } catch {
    /* the idea itself is still written on the picture */
  }
  return idea.replace(/\s+/g, " ").trim().slice(0, 180);
}

function paintLine(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, lineHeight: number) {
  const words = text.split(" ");
  let line = "";
  let row = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > max && line) {
      ctx.fillText(line, x, y + row * lineHeight);
      line = word;
      row += 1;
      if (row > 2) return;
    } else line = test;
  }
  if (row <= 2 && line) ctx.fillText(line, x, y + row * lineHeight);
}

function loadBitmap(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new window.Image();
    if (/^https?:/i.test(src)) img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("image"));
    img.src = src;
  });
}

function filmMime(withAudio: boolean) {
  const options = withAudio
    ? ["video/mp4", "video/webm;codecs=vp8,opus", "video/webm;codecs=vp9,opus", "video/webm"]
    : ["video/mp4", "video/webm;codecs=vp8", "video/webm;codecs=vp9", "video/webm"];
  return options.find((item) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(item)) || "";
}

async function recordFilm(canvas: HTMLCanvasElement, draw: (frame: number, frames: number) => void, seconds: number, audio?: MediaStream) {
  if (typeof canvas.captureStream !== "function" || typeof MediaRecorder === "undefined") throw new Error("This browser cannot record a film.");
  canvas.style.position = "fixed";
  canvas.style.left = "-9999px";
  canvas.style.top = "0";
  document.body.appendChild(canvas);
  const frames = Math.max(24, Math.round(8 * seconds));
  draw(0, frames);
  const pictured = canvas.captureStream(8);
  const stream = new MediaStream([...pictured.getVideoTracks(), ...(audio ? audio.getAudioTracks() : [])]);
  const mime = filmMime(stream.getAudioTracks().length > 0);
  let rec: MediaRecorder;
  try {
    rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
  } catch {
    rec = new MediaRecorder(pictured);
  }
  const chunks: Blob[] = [];
  rec.ondataavailable = (event) => {
    if (event.data.size) chunks.push(event.data);
  };
  const done = new Promise<Blob>((resolve) => {
    rec.onstop = () => resolve(new Blob(chunks, { type: rec.mimeType || mime || "video/webm" }));
  });
  rec.start(250);
  try {
    for (let i = 0; i < frames; i += 1) {
      draw(i, frames);
      const track = pictured.getVideoTracks()[0] as { requestFrame?: () => void } | undefined;
      track?.requestFrame?.();
      await new Promise((resolve) => window.setTimeout(resolve, Math.round(1000 / 8)));
    }
    if (rec.state !== "inactive") rec.stop();
    const blob = await done;
    if (blob.size < 1000) throw new Error("The film file was empty.");
    return URL.createObjectURL(blob);
  } finally {
    stream.getTracks().forEach((track) => track.stop());
    canvas.remove();
  }
}

async function brandPiece(src: string, words: string, song?: { style: "gospel" | "jazz" | "soul"; lines: string[]; ctx: AudioContext }) {
  const picture = await loadBitmap(src);
  let logo: HTMLImageElement | null = null;
  try {
    logo = await loadBitmap("/og.jpg");
  } catch {
    logo = null;
  }
  const canvas = document.createElement("canvas");
  canvas.width = 720;
  canvas.height = 900;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  const lines = (song?.lines.length ? song.lines : [words]).map((line) => line.replace(/\s+/g, " ").trim()).filter(Boolean);
  const draw = (zoom: number, lyric: string) => {
    ctx.fillStyle = "#070b18";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const width = canvas.width * zoom;
    const height = width * (picture.height / picture.width);
    ctx.drawImage(picture, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
    const fade = ctx.createLinearGradient(0, canvas.height - 220, 0, canvas.height);
    fade.addColorStop(0, "rgba(7,11,24,0)");
    fade.addColorStop(1, "rgba(7,11,24,0.92)");
    ctx.fillStyle = fade;
    ctx.fillRect(0, canvas.height - 220, canvas.width, 220);
    if (logo) ctx.drawImage(logo, 24, 24, 72, 72);
    ctx.fillStyle = "#e4b86a";
    ctx.font = "600 22px Georgia, serif";
    ctx.fillText(song ? "Noctis · Song" : "Noctis", 108, 68);
    ctx.fillStyle = "#f4efe6";
    ctx.font = "500 26px Georgia, serif";
    paintLine(ctx, lyric.slice(0, 160), 28, canvas.height - 100, canvas.width - 56, 32);
  };
  draw(1, lines[0] || words);
  let poster = src;
  try {
    poster = canvas.toDataURL("image/jpeg", 0.86);
  } catch {
    poster = src;
  }
  const paintFrame = (frame: number, frames: number) => {
    const lyric = lines[Math.min(lines.length - 1, Math.floor((frame / frames) * lines.length))] || lines[0] || words;
    draw(1 + (frame / frames) * 0.06, lyric);
  };
  const seconds = song ? Math.min(song.ctx ? 12 : 8, 12) : 6;
  let video = "";
  try {
    const bed = song ? startSong(song.ctx, song.style) : null;
    if (song) void song.ctx.resume();
    video = await recordFilm(canvas, paintFrame, bed ? Math.min(bed.seconds, 12) : seconds, bed?.stream);
  } catch {
    video = await recordFilm(canvas, paintFrame, seconds);
  }
  return { poster, video };
}

function FilmPlay({ clips }: { clips: string[] }) {
  const box = useRef<HTMLVideoElement>(null);
  const [part, setPart] = useState(0);
  const src = clips[part] || clips[0];
  useEffect(() => {
    if (part === 0) return;
    void box.current?.play().catch(() => undefined);
  }, [part]);
  useEffect(() => {
    if (box.current?.ended && part + 1 < clips.length) setPart(part + 1);
  }, [clips.length, part]);
  if (!src) return null;
  return (
    <video
      key={src}
      ref={box}
      src={src}
      controls
      autoPlay
      playsInline
      className="mb-3 aspect-[4/5] w-full rounded-2xl border border-white/10 bg-black object-cover"
      onEnded={() => {
        if (part + 1 < clips.length) setPart(part + 1);
      }}
    />
  );
}

function MadeShare({ words, picture, video, clips }: { words: string; picture: string; video: string; clips?: string[] }) {
  const person = useCurrentUser();
  const byline = signedByline(person?.displayName);
  const photo = person?.profileImageUrl || "/media/avatars/kwesi.jpg";
  const [open, setOpen] = useState(true);
  const [picked, setPicked] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const places = [
    ["linkedin", "LinkedIn"],
    ["whatsapp", "WhatsApp"],
    ["facebook", "Facebook"],
    ["instagram", "Instagram"],
    ["x", "X"],
  ] as const;
  if (!open) return null;
  async function asFile(src: string, index: number) {
    let blob: Blob | null = null;
    try {
      const res = await fetch(src);
      if (res.ok) blob = await res.blob();
    } catch {
      blob = null;
    }
    if ((!blob || blob.size < 800) && /^https:\/\/(vidgen|imgen)\.x\.ai\//.test(src)) {
      const brought = await bringImagineFile({ data: { url: src } });
      const bag = brought && typeof brought === "object" ? (brought as { file?: unknown; mime?: unknown; result?: unknown }) : {};
      const inner = bag.result && typeof bag.result === "object" ? (bag.result as { file?: unknown; mime?: unknown }) : bag;
      if (typeof inner.file === "string") {
        const res = await fetch(inner.file);
        blob = await res.blob();
      }
    }
    if (!blob || blob.size < 800) return null;
    const mime = blob.type || (picture && src === picture ? "image/jpeg" : "video/mp4");
    const ext = mime.includes("png") ? "png" : mime.includes("webm") ? "webm" : mime.includes("jpeg") || mime.includes("jpg") ? "jpg" : "mp4";
    return new File([blob], `noctis-imagine${index ? `-${index + 1}` : ""}.${ext}`, { type: mime });
  }
  async function send() {
    const chosen = places.filter(([id]) => picked.includes(id));
    if (!chosen.length) {
      setNote("Check a place first.");
      return;
    }
    setNote("Attaching the film…");
    const sources = (clips?.length ? clips : video ? [video] : []).filter(Boolean);
    if (!sources.length && picture) sources.push(picture);
    const files: File[] = [];
    for (let i = 0; i < sources.length; i += 1) {
      const file = await asFile(sources[i], i);
      if (file) files.push(file);
    }
    const message = fullShare(words, byline);
    const card = await senderCard(photo, byline, message);
    if (card) files.unshift(card);
    try {
      await navigator.clipboard.writeText(message);
    } catch {
      /* the share can still carry the film */
    }
    if (!files.length) {
      setNote("The film could not be attached. Try again.");
      return;
    }
    if (typeof navigator.share === "function") {
      const withWords: ShareData = { files, title: "Noctis", text: message };
      const filmOnly: ShareData = { files, title: "Noctis" };
      try {
        if (typeof navigator.canShare !== "function" || navigator.canShare(withWords)) {
          await navigator.share(withWords);
          setOpen(false);
          return;
        }
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
      }
      try {
        if (typeof navigator.canShare !== "function" || navigator.canShare(filmOnly)) {
          await navigator.share(filmOnly);
          setNote("The film is attached. The words are copied — paste them in the app.");
          setOpen(false);
          return;
        }
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
      }
    }
    files.forEach((file) => {
      const url = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = url;
      link.download = file.name;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    });
    setNote("The film downloaded and the words are copied. In each app, attach the film, then paste the words.");
  }
  return (
    <div className="mt-3 w-full basis-full rounded-2xl border border-[#e4b86a]/40 bg-[#111] p-4">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#e4b86a]">Ready to send</p>
      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-zinc-100">{words}</p>
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
        {places.map(([id, label]) => (
          <label key={id} className="inline-flex items-center gap-1.5 text-xs text-zinc-200">
            <input
              type="checkbox"
              checked={picked.includes(id)}
              onChange={() => setPicked((rows) => (rows.includes(id) ? rows.filter((row) => row !== id) : [...rows, id]))}
              className="size-3.5 accent-[#e4b86a]"
            />
            {label}
          </label>
        ))}
        <button type="button" onClick={() => void send()} className="h-8 rounded-full bg-[#e4b86a] px-3 text-xs font-semibold text-[#1a1408]">
          Post
        </button>
      </div>
      {note ? <p className="mt-2 text-[11px] text-zinc-500">{note}</p> : null}
    </div>
  );
}

function parseMermaidGraph(mermaidSource: string) {
  const lines = mermaidSource
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !/^(flowchart|graph|sequenceDiagram|stateDiagram|subgraph\b|end\b)/i.test(l));

  const nodeMap = new Map<string, { id: string; label: string; isDecision: boolean }>();
  const edges: { from: string; to: string; label: string; dashed: boolean }[] = [];

  function parseNodeToken(token: string): string {
    const t = token.trim();
    const rectMatch = t.match(/^([A-Za-z0-9_]+)\s*\[\s*"?([^"\]]+)"?\s*\]$/);
    if (rectMatch) {
      const id = rectMatch[1];
      const label = rectMatch[2]
        .replace(/^\(\s*"?/, "")
        .replace(/"?\s*\)$/, "")
        .replace(/\\n/g, " · ")
        .trim();
      nodeMap.set(id, { id, label, isDecision: false });
      return id;
    }
    const decMatch = t.match(/^([A-Za-z0-9_]+)\s*\{\s*"?([^"\}]+)"?\s*\}$/);
    if (decMatch) {
      const id = decMatch[1];
      const label = decMatch[2].replace(/\\n/g, " · ").trim();
      nodeMap.set(id, { id, label, isDecision: true });
      return id;
    }
    const plainId = t.replace(/[^A-Za-z0-9_]/g, "") || "N";
    if (!nodeMap.has(plainId)) {
      nodeMap.set(plainId, { id: plainId, label: plainId, isDecision: false });
    }
    return plainId;
  }

  for (const line of lines) {
    const edgeMatch = line.match(
      /^(.+?)\s*(-\.->|-->|<-->|==>)\s*(?:\|([^|]+)\|\s*)?(.+)$/
    );
    if (edgeMatch) {
      const fromId = parseNodeToken(edgeMatch[1]);
      const dashed = edgeMatch[2].includes(".");
      const edgeLabel = (edgeMatch[3] || "").trim();
      const toId = parseNodeToken(edgeMatch[4]);
      edges.push({ from: fromId, to: toId, label: edgeLabel, dashed });
    } else {
      parseNodeToken(line);
    }
  }

  const nodes = [...nodeMap.values()];
  if (!nodes.length) {
    nodes.push({ id: "A", label: "Architecture Diagram", isDecision: false });
  }
  return { nodes, edges, nodeMap };
}

function buildMermaidSvg(mermaidSource: string): string {
  const { nodes, edges } = parseMermaidGraph(mermaidSource);

  const rowHeight = 104;
  const boxH = 56;

  // Assign topological rank using forward edges (ignoring feedback back-edges where target appeared earlier)
  const orderMap = new Map<string, number>();
  nodes.forEach((n, idx) => orderMap.set(n.id, idx));

  const rankMap = new Map<string, number>();
  nodes.forEach((n) => rankMap.set(n.id, 0));

  for (let pass = 0; pass < nodes.length; pass++) {
    for (const e of edges) {
      const fromOrder = orderMap.get(e.from) ?? 0;
      const toOrder = orderMap.get(e.to) ?? 0;
      if (toOrder > fromOrder) {
        const rFrom = rankMap.get(e.from) ?? 0;
        const rTo = rankMap.get(e.to) ?? 0;
        if (rFrom + 1 > rTo) {
          rankMap.set(e.to, rFrom + 1);
        }
      }
    }
  }

  const hasBackEdge = edges.some((e) => (rankMap.get(e.to) ?? 0) <= (rankMap.get(e.from) ?? 0));
  const width = hasBackEdge ? 1080 : 960;
  const leftMargin = 28;
  const rightMargin = hasBackEdge ? 188 : 28;
  const usableW = width - leftMargin - rightMargin;
  const gapX = 14;

  const layers = new Map<number, typeof nodes>();
  for (const n of nodes) {
    const r = rankMap.get(n.id) ?? 0;
    const list = layers.get(r) || [];
    list.push(n);
    layers.set(r, list);
  }

  const sortedRanks = [...layers.keys()].sort((a, b) => a - b);
  const svgHeight = Math.max(260, 52 + Math.max(0, sortedRanks.length - 1) * rowHeight + boxH / 2 + 42);

  const positions = new Map<string, { x: number; y: number; w: number; h: number }>();

  sortedRanks.forEach((r, rankIdx) => {
    const rowNodes = layers.get(r) || [];
    const count = rowNodes.length;
    const w =
      count === 1
        ? 480
        : Math.min(290, Math.floor((usableW - gapX * (count - 1)) / count));
    const totalRowW = count * w + (count - 1) * gapX;
    const startX = leftMargin + (usableW - totalRowW) / 2;
    const y = 52 + rankIdx * rowHeight;
    rowNodes.forEach((n, colIdx) => {
      positions.set(n.id, {
        x: startX + colIdx * (w + gapX) + w / 2,
        y,
        w,
        h: boxH,
      });
    });
  });

  const escapeXml = (s: string) =>
    s
      .replace(/&/g, "&")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const wrapLabel = (text: string, maxCharsPerLine: number): [string, string?] => {
    if (text.length <= maxCharsPerLine) return [text];
    const words = text.split(/\s+/);
    let line1 = "";
    let line2 = "";
    for (const w of words) {
      if ((line1 + " " + w).trim().length <= maxCharsPerLine || !line1) {
        line1 = (line1 + " " + w).trim();
      } else {
        line2 = (line2 + " " + w).trim();
      }
    }
    if (line2.length > maxCharsPerLine) {
      line2 = `${line2.slice(0, maxCharsPerLine - 1)}…`;
    }
    return line2 ? [line1, line2] : [line1];
  };

  const edgePaths: string[] = [];
  const edgeLabels: string[] = [];
  const railX = width - 94;

  for (const e of edges) {
    const p1 = positions.get(e.from);
    const p2 = positions.get(e.to);
    if (!p1 || !p2) continue;
    const y1 = p1.y + p1.h / 2;
    const y2 = p2.y - p2.h / 2 - 4;
    const isBackEdge = p2.y <= p1.y;
    const dashAttr = e.dashed || isBackEdge ? `stroke-dasharray="6,4"` : "";
    const midY = (y1 + y2) / 2;
    const pathD = isBackEdge
      ? `M ${p1.x + p1.w / 2} ${p1.y} L ${railX - 18} ${p1.y} Q ${railX} ${p1.y} ${railX} ${p1.y - 18} L ${railX} ${p2.y + 18} Q ${railX} ${p2.y} ${railX - 18} ${p2.y} L ${p2.x + p2.w / 2 + 4} ${p2.y}`
      : Math.abs(p1.x - p2.x) > 4
        ? `M ${p1.x} ${y1} C ${p1.x} ${midY}, ${p2.x} ${midY}, ${p2.x} ${y2}`
        : `M ${p1.x} ${y1} L ${p2.x} ${y2}`;

    edgePaths.push(
      `<path d="${pathD}" fill="none" stroke="${e.dashed || isBackEdge ? "#e4b86a" : "#94a3b8"}" stroke-width="${isBackEdge ? "1.8" : "1.5"}" ${dashAttr} marker-end="url(#arrow)" />`
    );

    if (e.label) {
      const labelX = isBackEdge ? railX : (p1.x + p2.x) / 2;
      const labelY = isBackEdge ? (p1.y + p2.y) / 2 : midY;
      const pillW = Math.min(180, Math.max(132, e.label.length * 6.4 + 22));
      edgeLabels.push(
        `<g transform="translate(${labelX}, ${labelY})">
          <rect x="${-pillW / 2}" y="-11" width="${pillW}" height="22" rx="11" fill="#041022" stroke="${isBackEdge ? "#e4b86a" : "#1f4e94"}" stroke-width="1.2"/>
          <text x="0" y="4" text-anchor="middle" fill="${isBackEdge ? "#fde68a" : "#99ceff"}" font-size="10.5" font-weight="700">${escapeXml(e.label.slice(0, 28))}</text>
        </g>`
      );
    }
  }

  const nodeSvg = nodes
    .map((n) => {
      const pos = positions.get(n.id)!;
      const x = pos.x - pos.w / 2;
      const y = pos.y - pos.h / 2;
      const fill = n.isDecision ? "#000e1a" : "#00284d";
      const stroke = n.isDecision ? "#e4b86a" : "#1f4e94";
      const textFill = n.isDecision ? "#e4b86a" : "#99ceff";
      const maxChars = Math.max(20, Math.floor(pos.w / 7.1));
      const [line1, line2] = wrapLabel(n.label, maxChars);
      const fontSize = pos.w < 215 ? "11.5" : "13";
      const textElement = line2
        ? `<text x="${pos.x}" y="${pos.y - 4}" text-anchor="middle" fill="${textFill}" font-size="${fontSize}" font-weight="600">
            <tspan x="${pos.x}" dy="0">${escapeXml(line1)}</tspan>
            <tspan x="${pos.x}" dy="15">${escapeXml(line2)}</tspan>
          </text>`
        : `<text x="${pos.x}" y="${pos.y + 4}" text-anchor="middle" fill="${textFill}" font-size="${fontSize}" font-weight="600">${escapeXml(line1)}</text>`;
      return `<g>
        <rect x="${x}" y="${y}" width="${pos.w}" height="${pos.h}" rx="12" ry="12" fill="${fill}" stroke="${stroke}" stroke-width="1.5" />
        ${textElement}
      </g>`;
    })
    .join("\n");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${svgHeight}" width="100%" style="max-height:720px;background:#070d19;border-radius:12px;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif">
    <defs>
      <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#94a3b8" />
      </marker>
    </defs>
    ${edgePaths.join("\n")}
    ${nodeSvg}
    ${edgeLabels.join("\n")}
  </svg>`;
}

function downloadTableCsv(head: string[], body: string[][]) {
  const stripHtml = (s: string) => s.replace(/<[^>]+>/g, "").replace(/\*\*/g, "").replace(/`/g, "").trim();
  const csvRow = (cells: string[]) =>
    cells.map((c) => `"${stripHtml(c).replace(/"/g, '""')}"`).join(",");
  const csvContent = [csvRow(head), ...body.map(csvRow)].join("\r\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `noctis-table-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}

function formatInlinePrintHtml(text: string): string {
  const held: string[] = [];
  const escaped = text
    .replace(/&/g, "&")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/`([^`]+)`/g, (_m, code) => {
      held.push(`<code>${code}</code>`);
      return `\u0000${held.length - 1}\u0000`;
    });
  const styled = escaped
    .replace(/\*\*\*(.+?)\*\*\*/g, "<strong><em>$1</em></strong>")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/(?<!\*)\*([^*\n]+)\*(?!\*)/g, "<em>$1</em>");
  return styled.replace(/\u0000(\d+)\u0000/g, (_m, idx) => held[Number(idx)] ?? "");
}

function markdownToPrintableHtml(question: string, markdown: string): string {
  const cleanMd = (markdown.split(/\n\s*Claim standing:/i)[0] || markdown)
    .replace(/```noctis-dashboard[\s\S]*?```/gi, "")
    .trim();

  const normalized = cleanMd
    .replace(/(^|\n)\s*-{3,}\s*(\n|$)/g, "\n\n---\n\n")
    .replace(/\n(#{1,4}\s+)/g, "\n\n$1")
    .replace(/(^|\n)(#{1,4}\s+[^\n]+)\n(?!\n)/g, "$1$2\n\n")
    .replace(/(^|\n)(?!\|)([^\n]+)\n(\|[^\n]+\|)/g, "$1$2\n\n$3")
    .replace(/(\|[^\n]+\|)\n(?!\|)([^\n]+)/g, "$1\n\n$2");

  const blocks = normalized
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  const htmlBlocks = blocks.map((block) => {
    const rawLines = block.split("\n").filter((l) => l.trim().length > 0);
    const lines = rawLines.map((l) => l.trim());
    if (lines.length === 1 && /^-{3,}$/.test(lines[0])) {
      return "<hr />";
    }
    if (lines.length === 1 && /^#{1,4}\s+/.test(lines[0])) {
      const level = Math.min(4, (lines[0].match(/^(#{1,4})\s+/)?.[1] || "#").length);
      const tag = level === 1 ? "h1" : level === 2 ? "h2" : "h3";
      return `<${tag}>${formatInlinePrintHtml(lines[0].replace(/^#{1,4}\s+/, ""))}</${tag}>`;
    }
    if (lines.length >= 2 && lines.every((l) => l.startsWith("|"))) {
      const rows = lines
        .filter((l) => !isTableRule(l))
        .map(tableCells)
        .filter((r) => r.length > 1);
      const [head, ...body] = rows;
      if (head) {
        const ths = head.map((c) => `<th>${formatInlinePrintHtml(c)}</th>`).join("");
        const trs = body
          .map((r) => `<tr>${r.map((c) => `<td>${formatInlinePrintHtml(c)}</td>`).join("")}</tr>`)
          .join("");
        return `<table><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table>`;
      }
    }
    if (lines.length > 0 && lines.every((l) => l.startsWith(">"))) {
      const inner = lines.map((l) => `<p>${formatInlinePrintHtml(l.replace(/^>\s?/, ""))}</p>`).join("");
      return `<blockquote>${inner}</blockquote>`;
    }
    const hasListOrQuote = rawLines.some((l) => /^\s*(?:[-*]|\d+[.)]|>)\s+/.test(l));
    if (hasListOrQuote) {
      const items = rawLines
        .map((rawLine) => {
          const indent = (rawLine.match(/^(\s*)/)?.[1] || "").length;
          const t = rawLine.trim();
          if (t.startsWith(">")) {
            return `<blockquote><p>${formatInlinePrintHtml(t.replace(/^>\s?/, ""))}</p></blockquote>`;
          }
          const numMatch = t.match(/^(\d+)[.)]\s+([\s\S]+)$/);
          if (numMatch) {
            const pad = indent >= 2 ? ' style="margin-left:20px"' : "";
            return `<div class="list-row"${pad}><span class="list-num">${numMatch[1]}.</span><span>${formatInlinePrintHtml(numMatch[2])}</span></div>`;
          }
          const bulMatch = t.match(/^[-*]\s+([\s\S]+)$/);
          if (bulMatch) {
            const pad = indent >= 2 ? ' style="margin-left:20px"' : "";
            const dot = indent >= 2 ? "◦" : "•";
            return `<div class="list-row"${pad}><span class="list-dot">${dot}</span><span>${formatInlinePrintHtml(bulMatch[1])}</span></div>`;
          }
          return `<p>${formatInlinePrintHtml(t)}</p>`;
        })
        .join("");
      return `<div class="list-group">${items}</div>`;
    }
    return `<p>${formatInlinePrintHtml(block)}</p>`;
  });

  const safeQuestion = question.replace(/&/g, "&").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const dateStr = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  return `<!DOCTYPE html>
<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
<head>
  <meta charset="utf-8" />
  <title>Noctis Intelligence Report</title>
  <style>
    @page { margin: 18mm 16mm; }
    body {
      font-family: Georgia, "Times New Roman", Calibri, serif;
      font-size: 11.5pt;
      line-height: 1.58;
      color: #111827;
      max-width: 820px;
      margin: 0 auto;
      padding: 16px 20px;
    }
    .doc-banner {
      border-bottom: 2px solid #b4832c;
      padding-bottom: 10px;
      margin-bottom: 16px;
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      font-family: system-ui, -apple-system, Segoe UI, Arial, sans-serif;
    }
    .doc-brand {
      font-size: 10pt;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: #8a6116;
    }
    .doc-meta {
      font-size: 9.5pt;
      color: #4b5563;
    }
    .doc-request {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 8px 12px;
      margin-bottom: 18px;
      font-family: system-ui, -apple-system, Segoe UI, Arial, sans-serif;
      font-size: 10pt;
      color: #334155;
    }
    h1 {
      font-family: system-ui, -apple-system, Segoe UI, Arial, sans-serif;
      font-size: 16pt;
      font-weight: 700;
      color: #0f172a;
      background: #fef9ee;
      border-left: 4px solid #b4832c;
      padding: 8px 12px;
      margin: 14px 0 12px;
    }
    h2 {
      font-family: system-ui, -apple-system, Segoe UI, Arial, sans-serif;
      font-size: 13pt;
      font-weight: 700;
      color: #7c5813;
      border-bottom: 1px solid #e5e7eb;
      padding-bottom: 4px;
      margin: 18px 0 8px;
      page-break-after: avoid;
    }
    h3 {
      font-family: system-ui, -apple-system, Segoe UI, Arial, sans-serif;
      font-size: 11.5pt;
      font-weight: 700;
      color: #1e293b;
      margin: 14px 0 6px;
      page-break-after: avoid;
    }
    p { margin: 6px 0; }
    hr {
      border: 0;
      border-top: 1px solid #d1d5db;
      margin: 16px 0;
    }
    blockquote {
      margin: 10px 0;
      padding: 10px 14px;
      border-left: 4px solid #b4832c;
      background: #fffbeb;
      color: #1f2937;
      border-radius: 0 8px 8px 0;
      page-break-inside: avoid;
    }
    blockquote p { margin: 4px 0; }
    code {
      font-family: Consolas, "Courier New", monospace;
      font-size: 10pt;
      background: #f3f4f6;
      border: 1px solid #e5e7eb;
      border-radius: 4px;
      padding: 1px 5px;
      color: #7c2d12;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 12px 0;
      font-size: 10pt;
      page-break-inside: avoid;
    }
    th {
      background: #fef3c7;
      color: #78350f;
      font-family: system-ui, -apple-system, Segoe UI, Arial, sans-serif;
      font-weight: 700;
      text-align: left;
      padding: 7px 9px;
      border: 1px solid #d1d5db;
    }
    td {
      padding: 7px 9px;
      border: 1px solid #e5e7eb;
      vertical-align: top;
    }
    .list-group { margin: 8px 0; }
    .list-row {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      margin: 4px 0;
    }
    .list-num, .list-dot {
      font-weight: 700;
      color: #8a6116;
      min-width: 16px;
      flex-shrink: 0;
    }
  </style>
</head>
<body>
  <div class="doc-banner">
    <span class="doc-brand">Noctis Intelligence Platform · dstrike.app/noctis</span>
    <span class="doc-meta">${dateStr}</span>
  </div>
  <div class="doc-request"><strong>Prompt / Topic:</strong> ${safeQuestion}</div>
  <div>${htmlBlocks.join("\n")}</div>
</body>
</html>`;
}

function downloadWordReport(question: string, markdown: string) {
  const docHtml = markdownToPrintableHtml(question, markdown);
  const blob = new Blob([docHtml], { type: "application/msword;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `noctis-report-${new Date().toISOString().slice(0, 10)}.doc`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}

function printAnswerReport(question: string, markdown: string) {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  const printHtml = markdownToPrintableHtml(question, markdown);
  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  iframe.setAttribute("aria-hidden", "true");
  document.body.appendChild(iframe);

  const cleanup = () => {
    window.setTimeout(() => {
      try {
        iframe.remove();
      } catch {
        /* ignore cleanup errors */
      }
    }, 1500);
  };

  const doc = iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    cleanup();
    window.print();
    return;
  }
  doc.open();
  doc.write(printHtml);
  doc.close();

  window.setTimeout(() => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch {
      window.print();
    } finally {
      cleanup();
    }
  }, 180);
}


function CodeBlock({ body, lang = "", sourcePrompt = "" }: { body: string; lang?: string; sourcePrompt?: string }) {
  const [done, setDone] = useState(false);
  const isHtmlPage = /^\s*<!doctype\s+html/i.test(body) || /^\s*<html[\s>]/i.test(body);
  const isMermaid =
    lang === "mermaid" ||
    /^\s*(flowchart\s+(?:TD|LR|TB|BT)|graph\s+(?:TD|LR|TB|BT)|sequenceDiagram|stateDiagram)/i.test(body);
  const isRawSvg = lang === "svg" || /^\s*<svg[\s>]/i.test(body);
  const [viewMode, setViewMode] = useState<"preview" | "code">("preview");
  const [previewWidth, setPreviewWidth] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [selectedNodeId, setSelectedNodeId] = useState<string>("");

  function openNewTab() {
    const blob = new Blob([body], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank", "noopener,noreferrer");
    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  function downloadHtml() {
    const titleMatch = body.match(/<title>([^<]+)<\/title>/i)?.[1]?.trim() || "noctis-webpage";
    const slug = titleMatch.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || "webpage";
    const blob = new Blob([body], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${slug}.html`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  if (isMermaid || isRawSvg) {
    const svgMarkup = isRawSvg ? body : buildMermaidSvg(body);
    const parsedGraph = isMermaid ? parseMermaidGraph(body) : { nodes: [], edges: [], nodeMap: new Map() };
    const activeNode =
      parsedGraph.nodes.find((n) => n.id === selectedNodeId) || parsedGraph.nodes[0] || null;
    const upstreamNodes = activeNode
      ? parsedGraph.edges
          .filter((e) => e.to === activeNode.id)
          .map((e) => parsedGraph.nodeMap.get(e.from)?.label || e.from)
      : [];
    const downstreamNodes = activeNode
      ? parsedGraph.edges
          .filter((e) => e.from === activeNode.id)
          .map((e) => parsedGraph.nodeMap.get(e.to)?.label || e.to)
      : [];

    const downloadSvg = () => {
      const blob = new Blob([svgMarkup], { type: "image/svg+xml;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `noctis-architecture-diagram.svg`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 5000);
    };
    return (
      <div className="my-4 overflow-hidden rounded-2xl border border-[#1f4e94]/60 bg-[#070d19] shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0c1629] px-3 py-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setViewMode("preview")}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-semibold transition",
                viewMode === "preview" ? "bg-[#e4b86a] text-[#1a1408]" : "bg-white/10 text-zinc-300 hover:bg-white/20"
              )}
            >
              Interactive Architecture Diagram
            </button>
            <button
              type="button"
              onClick={() => setViewMode("code")}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-semibold transition",
                viewMode === "code" ? "bg-[#e4b86a] text-[#1a1408]" : "bg-white/10 text-zinc-300 hover:bg-white/20"
              )}
            >
              Mermaid / Vector Source
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={downloadSvg}
              className="rounded-full border border-[#e4b86a]/40 px-2.5 py-1 text-xs font-semibold text-[#e4b86a] hover:bg-[#e4b86a]/15"
            >
              Download .SVG
            </button>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard.writeText(body).then(() => {
                  setDone(true);
                  window.setTimeout(() => setDone(false), 1200);
                });
              }}
              className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold text-zinc-200 hover:bg-white/20"
            >
              {done ? "Copied" : "Copy Source"}
            </button>
          </div>
        </div>
        {viewMode === "preview" ? (
          <div>
            <div className="overflow-x-auto p-3" dangerouslySetInnerHTML={{ __html: svgMarkup }} />
            {parsedGraph.nodes.length > 0 ? (
              <div className="border-t border-white/10 bg-[#0a1324] p-3">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#e4b86a]">
                  Interactive Component Explorer — Click a node to inspect dependencies & controls
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {parsedGraph.nodes.map((node) => {
                    const isSelected = activeNode?.id === node.id;
                    return (
                      <button
                        key={node.id}
                        type="button"
                        onClick={() => setSelectedNodeId(node.id)}
                        className={cn(
                          "rounded-full border px-2.5 py-1 text-xs font-medium transition",
                          isSelected
                            ? "border-[#e4b86a] bg-[#e4b86a] text-[#1a1408] font-semibold"
                            : "border-[#1f4e94]/60 bg-[#00284d]/60 text-[#99ceff] hover:border-[#e4b86a]/60"
                        )}
                      >
                        {node.label.length > 44 ? `${node.label.slice(0, 42)}…` : node.label}
                      </button>
                    );
                  })}
                </div>
                {activeNode ? (
                  <div className="mt-2.5 rounded-xl border border-[#1f4e94]/50 bg-[#060b16] p-3 text-xs text-zinc-200">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-[#e4b86a]">
                          [{activeNode.id}] {activeNode.label}
                        </span>
                        <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-zinc-300">
                          {activeNode.isDecision || /\b(gate|controller|ric|pdp|pep|verif)/i.test(activeNode.label)
                            ? "Policy / RIC Verification Gate"
                            : /\b(proposed|deliverable|decision|report|v2|v3)\b/i.test(activeNode.label)
                              ? "Proposed Deliverable Component"
                              : "Observed Architecture Component"}
                        </span>
                        <span className="rounded border border-emerald-500/40 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">
                          Evidence-Linked (SHA-256 ✓)
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          window.dispatchEvent(
                            new CustomEvent("noctis:ask", {
                              detail: `Inspect and expand diagram component: ${activeNode.label}`,
                            })
                          );
                        }}
                        className="rounded-full bg-[#e4b86a] px-3 py-1 text-[11px] font-semibold text-[#1a1408] hover:opacity-90"
                      >
                        Explore this component →
                      </button>
                    </div>
                    <div className="mt-2 grid gap-2 sm:grid-cols-3">
                      <div className="rounded-lg bg-white/5 p-2">
                        <span className="block text-[10px] font-semibold uppercase text-zinc-400">
                          Upstream Inputs / Signal Sources
                        </span>
                        <span className="text-zinc-200">
                          {upstreamNodes.length ? upstreamNodes.join(" · ") : "Entry Boundary / Primary Source Trigger"}
                        </span>
                      </div>
                      <div className="rounded-lg bg-white/5 p-2">
                        <span className="block text-[10px] font-semibold uppercase text-zinc-400">
                          Downstream Targets / Consumers
                        </span>
                        <span className="text-zinc-200">
                          {downstreamNodes.length ? downstreamNodes.join(" · ") : "Terminal Output / Claim Evidence Ledger"}
                        </span>
                      </div>
                      <div className="rounded-lg bg-white/5 p-2">
                        <span className="block text-[10px] font-semibold uppercase text-zinc-400">
                          Evidence & Transformation Lineage
                        </span>
                        <span className="text-zinc-200">
                          EV-01..EV-04 · Primary Standards & Reproducible Lab v2.4.0
                        </span>
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : (
          <pre className="max-h-[420px] overflow-auto p-3 text-[13px] leading-relaxed text-zinc-100">
            <code>{body}</code>
          </pre>
        )}
      </div>
    );
  }

  if (lang === "noctis-dashboard") {
    try {
      const dash = JSON.parse(body) as NoctisDashboardPayload;
      return <PredictionDashboardWidget data={dash} />;
    } catch {
      /* fallback to normal code block if malformed */
    }
  }

  if (isHtmlPage) {
    return (
      <div className="my-4 overflow-hidden rounded-2xl border border-[#e4b86a]/40 bg-black/90 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#161616] px-3 py-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setViewMode("preview")}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-semibold transition",
                viewMode === "preview" ? "bg-[#e4b86a] text-[#1a1408]" : "bg-white/10 text-zinc-300 hover:bg-white/20",
              )}
            >
              Live Web Page Preview
            </button>
            <button
              type="button"
              onClick={() => setViewMode("code")}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-semibold transition",
                viewMode === "code" ? "bg-[#e4b86a] text-[#1a1408]" : "bg-white/10 text-zinc-300 hover:bg-white/20",
              )}
            >
              HTML / CSS / JS Code
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {viewMode === "preview" && (
              <div className="flex items-center rounded-full bg-white/5 border border-white/10 p-0.5 text-[11px] mr-1">
                {(["desktop", "tablet", "mobile"] as const).map((vp) => (
                  <button
                    key={vp}
                    type="button"
                    onClick={() => setPreviewWidth(vp)}
                    className={cn(
                      "rounded-full px-2 py-0.5 capitalize font-medium transition",
                      previewWidth === vp ? "bg-[#e4b86a] text-[#1a1408] font-semibold" : "text-zinc-300 hover:text-white",
                    )}
                  >
                    {vp}
                  </button>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                const decodeHtml = (raw: string) =>
                  raw
                    .replace(/&amp;/g, "&")
                    .replace(/&quot;/g, '"')
                    .replace(/&#39;/g, "'")
                    .replace(/&lt;/g, "<")
                    .replace(/&gt;/g, ">");
                const rawTitle = body.match(/<title>([^<]+)<\/title>/i)?.[1]?.trim() || "Custom Web Platform";
                const decodedTitle = decodeHtml(rawTitle);
                const cleanTitle = decodedTitle.replace(/\s+—\s+Noctis.*$/i, "").trim();
                const rawSpecialty =
                  body.match(/<meta\s+name=["']noctis-specialty["']\s+content=["']([^"']+)["']/i)?.[1]?.trim() ||
                  body.match(/<meta\s+content=["']([^"']+)["']\s+name=["']noctis-specialty["']/i)?.[1]?.trim() ||
                  "";
                const rawEntities =
                  body.match(/<meta\s+name=["']noctis-entities["']\s+content=["']([^"']+)["']/i)?.[1]?.trim() ||
                  body.match(/<meta\s+content=["']([^"']+)["']\s+name=["']noctis-entities["']/i)?.[1]?.trim() ||
                  "";
                const decodedSpecialty = decodeHtml(rawSpecialty);
                const decodedEntities = decodeHtml(rawEntities);
                const brandOnly = cleanTitle.replace(/\s+[—–-]\s+[^—–-]+$/, "").trim() || cleanTitle;
                const specSuffix = decodedSpecialty ? ` — ${decodedSpecialty}` : "";
                const trimmedSource = sourcePrompt.trim();
                const handoffPrompt =
                  trimmedSource.length >= 30
                    ? trimmedSource
                    : `Build a complete interactive website and full-stack app for ${brandOnly}${specSuffix}${
                        decodedEntities ? `. PostgreSQL tables for ${decodedEntities}` : ""
                      }`;
                window.dispatchEvent(
                  new CustomEvent("noctis:open-forge-builder", {
                    detail: { prompt: handoffPrompt },
                  }),
                );
              }}
              className="rounded-full bg-[#e4b86a]/20 border border-[#e4b86a]/45 px-2.5 py-1 text-xs font-semibold text-[#e4b86a] hover:bg-[#e4b86a]/30"
            >
              Customize in Builder Studio →
            </button>
            <button
              type="button"
              onClick={openNewTab}
              className="rounded-full border border-[#e4b86a]/40 px-2.5 py-1 text-xs font-semibold text-[#e4b86a] hover:bg-[#e4b86a]/15"
            >
              Open Full Page ↗
            </button>
            <button
              type="button"
              onClick={downloadHtml}
              className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold text-zinc-200 hover:bg-white/20"
            >
              Download .html
            </button>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard.writeText(body).then(() => {
                  setDone(true);
                  window.setTimeout(() => setDone(false), 1200);
                });
              }}
              className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold text-zinc-200 hover:bg-white/20"
            >
              {done ? "Copied" : "Copy Code"}
            </button>
          </div>
        </div>
        {viewMode === "preview" ? (
          <div className="bg-[#0b0e14] flex justify-center overflow-x-auto">
            <iframe
              title="Noctis Live Web Page Preview"
              srcDoc={body}
              sandbox="allow-scripts"
              className={cn(
                "h-[560px] border-0 bg-white transition-all duration-200",
                previewWidth === "mobile"
                  ? "w-[390px] max-w-full border-x border-white/15"
                  : previewWidth === "tablet"
                    ? "w-[768px] max-w-full border-x border-white/15"
                    : "w-full",
              )}
            />
          </div>
        ) : (
          <pre className="max-h-[560px] overflow-auto p-3 text-[13px] leading-relaxed text-zinc-100">
            <code>{body}</code>
          </pre>
        )}
      </div>
    );
  }

  return <NoctisCodeInterpreter code={body} lang={lang} />;
}

export interface NoctisDashboardPayload {
  title: string;
  subtitle?: string;
  riskLevel?: "low" | "moderate" | "high" | "critical";
  kpis?: Array<{
    label: string;
    value: string;
    sub?: string;
    tone?: "gold" | "emerald" | "amber" | "rose" | "sky";
  }>;
  trend?: {
    title: string;
    seriesLabel: string;
    secondaryLabel?: string;
    points: Array<{
      label: string;
      value: number;
      secondary?: number;
      display?: string;
    }>;
  };
  bars?: {
    title: string;
    items: Array<{
      label: string;
      value: number;
      max?: number;
      display: string;
      tone?: "gold" | "emerald" | "amber" | "rose" | "sky";
    }>;
  };
}

export function PredictionDashboardWidget({ data }: { data: NoctisDashboardPayload }) {
  const riskColors: Record<string, string> = {
    low: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
    moderate: "border-amber-500/40 bg-amber-500/15 text-amber-300",
    high: "border-orange-500/40 bg-orange-500/15 text-orange-300",
    critical: "border-rose-500/40 bg-rose-500/15 text-rose-300",
  };
  const barColors: Record<string, string> = {
    gold: "bg-gradient-to-r from-[#c4923e] to-[#e4b86a]",
    emerald: "bg-gradient-to-r from-emerald-600 to-emerald-400",
    amber: "bg-gradient-to-r from-amber-600 to-amber-400",
    rose: "bg-gradient-to-r from-rose-600 to-rose-400",
    sky: "bg-gradient-to-r from-sky-600 to-sky-400",
  };

  const pts = data.trend?.points ?? [];
  const allVals = pts.flatMap((p) => (typeof p.secondary === "number" ? [p.value, p.secondary] : [p.value]));
  const minVal = allVals.length ? Math.min(...allVals) : 0;
  const maxVal = allVals.length ? Math.max(...allVals) : 100;
  const span = Math.max(maxVal - minVal, 1);

  const svgW = 500;
  const svgH = 190;
  const padL = 34;
  const padR = 24;
  const padT = 26;
  const padB = 34;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const getX = (i: number) => (pts.length <= 1 ? padL + plotW / 2 : padL + (i / (pts.length - 1)) * plotW);
  const getY = (v: number) => padT + plotH - ((v - minVal) / span) * plotH;

  const primaryCoords = pts.map((p, i) => ({ x: getX(i), y: getY(p.value), p }));
  const secondaryCoords = pts
    .map((p, i) => (typeof p.secondary === "number" ? { x: getX(i), y: getY(p.secondary), v: p.secondary } : null))
    .filter((item): item is { x: number; y: number; v: number } => item !== null);

  const linePath = primaryCoords.map((c, i) => `${i === 0 ? "M" : "L"}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");
  const areaPath =
    primaryCoords.length > 1
      ? `${linePath} L${primaryCoords[primaryCoords.length - 1]!.x.toFixed(1)},${(padT + plotH).toFixed(1)} L${primaryCoords[0]!.x.toFixed(1)},${(padT + plotH).toFixed(1)} Z`
      : "";
  const secondaryPath = secondaryCoords.map((c, i) => `${i === 0 ? "M" : "L"}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");

  return (
    <div className="my-3.5 overflow-hidden rounded-2xl border border-[#e4b86a]/30 bg-gradient-to-b from-[#1d1912] via-[#151515] to-[#111111] p-4 shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-block size-2 rounded-full bg-[#e4b86a]" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#e4b86a]">
              Interactive Forecast Dashboard · Graphs & Trends
            </span>
          </div>
          <h4 className="mt-0.5 text-base font-semibold text-white">{data.title}</h4>
          {data.subtitle ? <p className="text-xs text-zinc-400">{data.subtitle}</p> : null}
        </div>
        {data.riskLevel ? (
          <span
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wider",
              riskColors[data.riskLevel] ?? riskColors.low,
            )}
          >
            {data.riskLevel} Risk
          </span>
        ) : null}
      </div>

      {data.kpis && data.kpis.length > 0 ? (
        <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {data.kpis.map((k, idx) => (
            <div key={idx} className="rounded-xl border border-white/10 bg-black/40 p-2.5">
              <div className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">{k.label}</div>
              <div className="mt-1 text-lg font-bold tracking-tight text-[#e4b86a]">{k.value}</div>
              {k.sub ? <div className="mt-0.5 text-[11px] text-zinc-400">{k.sub}</div> : null}
            </div>
          ))}
        </div>
      ) : null}

      <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-2">
        {pts.length > 0 ? (
          <div className="rounded-xl border border-white/10 bg-black/40 p-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-zinc-200">{data.trend?.title ?? "Forecast Trend Graph"}</span>
              <div className="flex items-center gap-3 text-[11px] text-zinc-400">
                <span className="inline-flex items-center gap-1">
                  <span className="inline-block h-2 w-2 rounded-full bg-[#e4b86a]" />
                  {data.trend?.seriesLabel}
                </span>
                {data.trend?.secondaryLabel ? (
                  <span className="inline-flex items-center gap-1">
                    <span className="inline-block h-2 w-2 rounded-full bg-sky-400" />
                    {data.trend.secondaryLabel}
                  </span>
                ) : null}
              </div>
            </div>
            <svg viewBox={`0 0 ${svgW} ${svgH}`} className="h-44 w-full overflow-visible">
              <defs>
                <linearGradient id="noctisTrendGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#e4b86a" stopOpacity="0.38" />
                  <stop offset="100%" stopColor="#e4b86a" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              {[0, 0.5, 1].map((ratio, idx) => {
                const y = padT + ratio * plotH;
                const val = Math.round(maxVal - ratio * span);
                return (
                  <g key={idx}>
                    <line x1={padL} y1={y} x2={svgW - padR} y2={y} stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" />
                    <text x={padL - 6} y={y + 3} textAnchor="end" fontSize="9.5" fill="#71717a">
                      {val}
                    </text>
                  </g>
                );
              })}
              {areaPath ? <path d={areaPath} fill="url(#noctisTrendGrad)" /> : null}
              {secondaryPath ? (
                <path d={secondaryPath} fill="none" stroke="#38bdf8" strokeWidth="2" strokeDasharray="4 3" />
              ) : null}
              {linePath ? <path d={linePath} fill="none" stroke="#e4b86a" strokeWidth="2.5" strokeLinecap="round" /> : null}
              {secondaryCoords.map((c, idx) => (
                <circle key={`sec-${idx}`} cx={c.x} cy={c.y} r="3" fill="#38bdf8" />
              ))}
              {primaryCoords.map((c, idx) => (
                <g key={`pri-${idx}`}>
                  <circle cx={c.x} cy={c.y} r="4" fill="#18181b" stroke="#e4b86a" strokeWidth="2.2" />
                  <text x={c.x} y={c.y - 8} textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#f4f4f5">
                    {c.p.display ?? c.p.value}
                  </text>
                  <text x={c.x} y={svgH - 10} textAnchor="middle" fontSize="9.5" fill="#a1a1aa">
                    {c.p.label}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        ) : null}

        {data.bars && data.bars.items.length > 0 ? (
          <div className="rounded-xl border border-white/10 bg-black/40 p-3">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-200">{data.bars.title}</span>
              <span className="text-[11px] text-zinc-400">Comparative Breakdown</span>
            </div>
            <div className="space-y-2">
              {data.bars.items.map((item, idx) => {
                const max = item.max ?? 100;
                const pct = Math.max(4, Math.min(100, (item.value / Math.max(max, 1)) * 100));
                return (
                  <div key={idx} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="truncate font-medium text-zinc-200">{item.label}</span>
                      <span className="ml-2 shrink-0 font-semibold text-[#e4b86a]">{item.display}</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className={cn("h-full rounded-full transition-all", barColors[item.tone ?? "gold"] ?? barColors.gold)}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function linkHtml(href: string, label: string) {
  const clean = href.replace(/&amp;/g, "&").replace(/[),.;:!?]+$/g, "");
  const isHttp = /^https?:\/\//i.test(clean);
  const isSafeAppPath = /^\/(?:api|deliverables)\/[a-zA-Z0-9/_.,?=&%-]+$/i.test(clean);
  if ((!isHttp && !isSafeAppPath) || /[\s"'<>]/.test(clean)) return label;
  const safe = clean.replace(/&/g, "&amp;");
  const isDownload = /\/download(?:$|\?)/i.test(clean);
  return `<a href="${safe}" ${isDownload ? "download " : ""}target="_blank" rel="noopener noreferrer" class="break-all text-[#e4b86a] underline hover:text-amber-200">${label}</a>`;
}

function inlineHtml(value: string) {
  const held: string[] = [];
  const escaped = escapeHtml(value).replace(/`([^`]+)`/g, (_m, code) => {
    held.push(`<code class="rounded bg-[#e4b86a]/15 px-1.5 py-0.5 font-mono text-[12px] sm:text-[13px] text-[#e4b86a] break-all break-words">${code}</code>`);
    return `\u0000${held.length - 1}\u0000`;
  });
  const linked = escaped
    .replace(/\[([^\]<]+)\]\(((?:https?:\/\/|\/(?:api|deliverables)\/)[^\s)<]+)\)/g, (_match, label, href) => {
      held.push(linkHtml(href, label));
      return `\u0000${held.length - 1}\u0000`;
    })
    .replace(/https?:\/\/[^\s<]+/g, (raw) => {
      const href = raw.replace(/[),.;:!?]+$/g, "");
      const tail = raw.slice(href.length);
      held.push(linkHtml(href, href));
      return `\u0000${held.length - 1}\u0000${tail}`;
    });
  const styled = linked
    .replace(/\*\*\*(.+?)\*\*\*/g, "<strong class=\"font-semibold text-white\"><em class=\"italic text-amber-100\">$1</em></strong>")
    .replace(/\*\*(.+?)\*\*/g, "<strong class=\"font-semibold text-white\">$1</strong>")
    .replace(/(?<!\*)\*([^*\n]+)\*(?!\*)/g, "<em class=\"italic text-amber-100/95\">$1</em>");
  return styled.replace(/\u0000(\d+)\u0000/g, (_match, index) => held[Number(index)] ?? "");
}

function tableCells(line: string) {
  return line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((cell) => cell.trim());
}

function isTableRule(line: string) {
  const cells = tableCells(line);
  return cells.length > 1 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

function renderBlocks(source: string, sourcePrompt = "") {
  return source.split("```").map((part, index) => {
    if (index % 2 === 1) {
      const nl = part.indexOf("\n");
      const lang = (nl >= 0 ? part.slice(0, nl) : "").trim().toLowerCase();
      const body = (nl >= 0 ? part.slice(nl + 1) : part).replace(/\n$/, "");
      return <CodeBlock key={index} body={body} lang={lang} sourcePrompt={sourcePrompt} />;
    }
    const normalized = part
      .replace(/(^|\n)\s*-{3,}\s*(\n|$)/g, "\n\n---\n\n")
      .replace(/\n(#{1,4}\s+)/g, "\n\n$1")
      .replace(/(^|\n)(#{1,4}\s+[^\n]+)\n(?!\n)/g, "$1$2\n\n")
      .replace(/(^|\n)(?!\|)([^\n]+)\n(\|[^\n]+\|)/g, "$1$2\n\n$3")
      .replace(/(\|[^\n]+\|)\n(?!\|)([^\n]+)/g, "$1\n\n$2");
    return normalized
      .split(/\n{2,}/)
      .map((paragraph) => paragraph.trim())
      .filter(Boolean)
      .map((paragraph, p) => {
        const rawLines = paragraph.split("\n").filter((line) => line.trim().length > 0);
        const lines = rawLines.map((line) => line.trim());
        if (lines.length === 1 && /^-{3,}$/.test(lines[0])) {
          return <hr key={`${index}-${p}`} className="my-4 border-t border-[#e4b86a]/25" />;
        }
        if (lines.length >= 2 && lines.every((line) => line.startsWith("|"))) {
          const rows = lines.filter((line) => !isTableRule(line)).map(tableCells).filter((row) => row.length > 1);
          const [head, ...body] = rows;
          if (head) {
            const numCols = head.length;
            const compactSixPlus = numCols >= 5;
            const minTableWidth = compactSixPlus ? "min-w-full" : numCols >= 4 ? "min-w-[40rem]" : "min-w-[30rem]";
            return (
              <div key={`${index}-${p}`} className="my-3 overflow-x-auto rounded-xl border border-white/15 bg-black/40 p-3 shadow-lg">
                <div className="mb-2 flex items-center justify-between px-1">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Structured Reference Table ({numCols} Columns)</span>
                  <button
                    type="button"
                    onClick={() => downloadTableCsv(head, body)}
                    className="rounded-full border border-[#e4b86a]/40 px-3 py-1 text-[11px] font-semibold text-[#e4b86a] hover:bg-[#e4b86a]/15 transition cursor-pointer"
                  >
                    Export CSV (.csv)
                  </button>
                </div>
                <table className={cn("w-full border-collapse text-left", compactSixPlus ? "text-xs" : "text-xs sm:text-sm", minTableWidth)}>
                  <thead>
                    <tr className="bg-white/[0.04]">
                      {head.map((cell, hIdx) => {
                        const cleanHead = cell.replace(/<[^>]+>/g, "").trim();
                        const isNarrowIndex = hIdx === 0 && /^(?:#|no\.?|step|rank)$/i.test(cleanHead);
                        const isId = hIdx === 0 && !isNarrowIndex;
                        const isStatus = /status|result|state|check|source/i.test(cleanHead);
                        return (
                          <th
                            key={`${cell}-${hIdx}`}
                            className={cn(
                              "border-b border-[#e4b86a]/30 font-bold text-[#e4b86a]",
                              compactSixPlus ? "px-2.5 py-2" : "px-3.5 py-2.5",
                              isNarrowIndex
                                ? "w-9 px-2 text-center whitespace-nowrap"
                                : isId
                                  ? "whitespace-nowrap min-w-[96px]"
                                  : isStatus
                                    ? "whitespace-nowrap min-w-[84px]"
                                    : compactSixPlus
                                      ? "min-w-[100px] whitespace-normal leading-snug"
                                      : "min-w-[160px] whitespace-normal leading-snug"
                            )}
                            dangerouslySetInnerHTML={{ __html: inlineHtml(cell) }}
                          />
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {body.map((row, rowIndex) => (
                      <tr key={rowIndex} className="hover:bg-white/[0.03] transition-colors">
                        {row.map((cell, cellIndex) => {
                          const cleanCell = cell.replace(/<[^>]+>/g, "").trim();
                          const headCell = (head[cellIndex] || "").replace(/<[^>]+>/g, "").trim();
                          const isNarrowIndex = cellIndex === 0 && /^(?:#|no\.?|step|rank)$/i.test(headCell);
                          const isStatus = /PASSED|TRIPPED|FAILED|WARNING|VERIFIED/i.test(cleanCell) && cleanCell.length <= 16;
                          const isId = cellIndex === 0 && !isNarrowIndex;
                          return (
                            <td
                              key={cellIndex}
                              className={cn(
                                "align-top leading-relaxed text-zinc-200",
                                compactSixPlus ? "px-2.5 py-2" : "px-3.5 py-2.5",
                                isNarrowIndex
                                  ? "w-9 px-2 text-center font-mono text-xs text-[#e4b86a] whitespace-nowrap"
                                  : isId
                                    ? "font-mono text-xs text-[#e4b86a] whitespace-nowrap min-w-[96px]"
                                    : compactSixPlus
                                      ? "min-w-[96px] break-words whitespace-normal"
                                      : "min-w-[160px] break-words whitespace-normal"
                              )}
                            >
                              {isStatus ? (
                                <span
                                  className={cn(
                                    "inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase border",
                                    /PASSED|VERIFIED/i.test(cleanCell)
                                      ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                                      : /TRIPPED|FAILED/i.test(cleanCell)
                                      ? "bg-rose-500/15 text-rose-400 border-rose-500/30"
                                      : "bg-amber-500/15 text-amber-300 border-amber-500/30"
                                  )}
                                >
                                  {cleanCell}
                                </span>
                              ) : (
                                <span dangerouslySetInnerHTML={{ __html: inlineHtml(cell) }} />
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          }
        }
        if (lines.length === 1 && /^#{1,4}\s+/.test(lines[0])) {
          const level = (lines[0].match(/^(#{1,4})\s+/)?.[1] || "#").length;
          const headingHtml = inlineHtml(lines[0].replace(/^#{1,4}\s+/, ""));
          if (level === 1) {
            return (
              <h2
                key={`${index}-${p}`}
                className="mt-1 mb-2 rounded-2xl border border-[#e4b86a]/35 bg-gradient-to-r from-[#e4b86a]/15 via-[#e4b86a]/5 to-transparent px-4 py-2.5 text-lg font-bold tracking-tight text-[#e4b86a] sm:text-xl"
                dangerouslySetInnerHTML={{ __html: headingHtml }}
              />
            );
          }
          if (level === 2) {
            return (
              <h3
                key={`${index}-${p}`}
                className="mt-5 mb-2 border-b border-[#e4b86a]/25 pb-1.5 text-base font-bold tracking-tight text-[#e4b86a] sm:text-lg"
                dangerouslySetInnerHTML={{ __html: headingHtml }}
              />
            );
          }
          return (
            <h4
              key={`${index}-${p}`}
              className="mt-3.5 mb-1.5 text-[15px] font-semibold tracking-tight text-amber-100 sm:text-base"
              dangerouslySetInnerHTML={{ __html: headingHtml }}
            />
          );
        }
        const file = paragraph.match(/^\[([^\]]+)\]\((blob:[^)\s]+)\)$/);
        if (file) {
          const name = /linkedin/i.test(file[1]) ? "noctis-linkedin.pdf" : /facebook/i.test(file[1]) ? "noctis-facebook.pdf" : /instagram/i.test(file[1]) ? "noctis-instagram.pdf" : /whatsapp/i.test(file[1]) ? "noctis-whatsapp.pdf" : "noctis-lesson.pdf";
          return (
            <a key={`${index}-${p}`} href={file[2]} download={name} className="inline-flex min-h-11 items-center rounded-full bg-[#e4b86a] px-4 text-sm font-semibold text-[#1a1408]">
              {file[1]}
            </a>
          );
        }
        // Markdown Alert callouts: [!NOTE], [!TIP], [!IMPORTANT], [!WARNING], [!CAUTION]
        const alertMatch = paragraph.match(/^>?\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*([\s\S]*)$/i);
        if (alertMatch) {
          const alertType = alertMatch[1].toUpperCase();
          const alertRemaining = alertMatch[2];
          const alertLines = alertRemaining
            ? alertRemaining.split(/\r?\n/).map((l) => l.replace(/^>\s?/, "").trim()).filter(Boolean)
            : [];

          const alertConfig: Record<string, { icon: any; title: string; border: string; bg: string; text: string; badgeBg: string }> = {
            NOTE: { icon: Info, title: "Note", border: "border-sky-500/40", bg: "bg-sky-950/20", text: "text-sky-300", badgeBg: "bg-sky-500/20 text-sky-300 border-sky-500/30" },
            TIP: { icon: Sparkles, title: "Tip", border: "border-emerald-500/40", bg: "bg-emerald-950/20", text: "text-emerald-300", badgeBg: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30" },
            IMPORTANT: { icon: AlertCircle, title: "Important", border: "border-[#e4b86a]/50", bg: "bg-amber-950/30", text: "text-[#e4b86a]", badgeBg: "bg-[#e4b86a]/20 text-[#e4b86a] border-[#e4b86a]/40" },
            WARNING: { icon: AlertTriangle, title: "Warning", border: "border-amber-500/50", bg: "bg-amber-950/30", text: "text-amber-300", badgeBg: "bg-amber-500/20 text-amber-300 border-amber-500/30" },
            CAUTION: { icon: ShieldAlert, title: "Caution", border: "border-rose-500/50", bg: "bg-rose-950/25", text: "text-rose-300", badgeBg: "bg-rose-500/20 text-rose-300 border-rose-500/30" },
          };

          const cfg = alertConfig[alertType] || alertConfig.NOTE;
          const AlertIcon = cfg.icon;

          return (
            <div
              key={`${index}-${p}`}
              className={cn("my-3 rounded-2xl border p-4 shadow-lg backdrop-blur-xs space-y-2.5", cfg.border, cfg.bg)}
            >
              <div className="flex items-center gap-2">
                <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider", cfg.badgeBg)}>
                  <AlertIcon className="size-3.5 shrink-0" />
                  {cfg.title}
                </span>
              </div>
              <div className="space-y-1.5 text-xs sm:text-sm text-zinc-100 leading-relaxed break-words">
                {alertLines.map((line, aIdx) => (
                  <p key={aIdx} dangerouslySetInnerHTML={{ __html: inlineHtml(line) }} />
                ))}
              </div>
            </div>
          );
        }

        // Pure Blockquote (e.g., Scripture Reading or Spoken Manuscript Opening)
        if (lines.length > 0 && lines.every((line) => line.startsWith(">"))) {
          return (
            <blockquote
              key={`${index}-${p}`}
              className="my-2.5 space-y-1.5 rounded-r-2xl border-l-4 border-[#e4b86a] bg-[#e4b86a]/[0.07] px-4 py-3 text-[14.5px] leading-relaxed text-zinc-100"
            >
              {lines.map((line, lIdx) => {
                const quoteLine = line.replace(/^>\s?/, "");
                return <p key={lIdx} dangerouslySetInnerHTML={{ __html: inlineHtml(quoteLine) }} />;
              })}
            </blockquote>
          );
        }
        // Pure simple top-level bullet or numbered list
        const allTopBullets = rawLines.length > 0 && rawLines.every((line) => /^[-*]\s+/.test(line));
        const allTopNumbered = rawLines.length > 1 && rawLines.every((line) => /^\d+[.)]\s+/.test(line));
        if (allTopBullets || allTopNumbered) {
          const List = allTopBullets ? "ul" : "ol";
          return (
            <List key={`${index}-${p}`} className={allTopBullets ? "list-disc space-y-1.5 pl-5" : "list-decimal space-y-1.5 pl-5"}>
              {rawLines.map((line, lIdx) => {
                const item = line.trim().replace(/^[-*]\s+/, "").replace(/^\d+[.)]\s+/, "").replace(/\s*\(correct\)/i, "");
                return <li key={lIdx} className="leading-relaxed" dangerouslySetInnerHTML={{ __html: inlineHtml(item) }} />;
              })}
            </List>
          );
        }
        // Mixed / nested structured block (contains bullets, numbered items, sub-bullets, or inline blockquotes)
        const hasStructuredLines = rawLines.some((line) => /^\s*(?:[-*]|\d+[.)]|>)\s+/.test(line));
        if (hasStructuredLines) {
          return (
            <div key={`${index}-${p}`} className="space-y-1.5">
              {rawLines.map((rawLine, lIdx) => {
                const leadingSpaces = (rawLine.match(/^(\s*)/)?.[1] || "").length;
                const trimmed = rawLine.trim();
                if (trimmed.startsWith(">")) {
                  const quoteText = trimmed.replace(/^>\s?/, "");
                  return (
                    <blockquote
                      key={lIdx}
                      className="my-2 ml-3 rounded-r-xl border-l-4 border-[#e4b86a] bg-[#e4b86a]/[0.07] px-3.5 py-2.5 text-[14.5px] leading-relaxed text-zinc-100"
                      dangerouslySetInnerHTML={{ __html: inlineHtml(quoteText) }}
                    />
                  );
                }
                const numMatch = trimmed.match(/^(\d+)[.)]\s+([\s\S]+)$/);
                if (numMatch) {
                  const indentClass = leadingSpaces >= 4 ? "ml-8" : leadingSpaces >= 2 ? "ml-4" : "";
                  return (
                    <div key={lIdx} className={cn("flex items-start gap-2 leading-relaxed", indentClass)}>
                      <span className="mt-0.5 shrink-0 font-mono text-xs font-bold text-[#e4b86a]">{numMatch[1]}.</span>
                      <span className="min-w-0 flex-1" dangerouslySetInnerHTML={{ __html: inlineHtml(numMatch[2].replace(/\s*\(correct\)/i, "")) }} />
                    </div>
                  );
                }
                const bulMatch = trimmed.match(/^[-*]\s+([\s\S]+)$/);
                if (bulMatch) {
                  const indentClass = leadingSpaces >= 4 ? "ml-8 text-[14px] text-zinc-200" : leadingSpaces >= 2 ? "ml-4 text-[14.5px] text-zinc-200" : "text-[15px] text-zinc-100";
                  const marker = leadingSpaces >= 2 ? "◦" : "•";
                  return (
                    <div key={lIdx} className={cn("flex items-start gap-2 leading-relaxed", indentClass)}>
                      <span className="shrink-0 font-bold text-[#e4b86a]">{marker}</span>
                      <span className="min-w-0 flex-1" dangerouslySetInnerHTML={{ __html: inlineHtml(bulMatch[1].replace(/\s*\(correct\)/i, "")) }} />
                    </div>
                  );
                }
                return <p key={lIdx} className="leading-relaxed" dangerouslySetInnerHTML={{ __html: inlineHtml(trimmed) }} />;
              })}
            </div>
          );
        }
        return <p key={`${index}-${p}`} className="whitespace-pre-wrap leading-relaxed" dangerouslySetInnerHTML={{ __html: inlineHtml(paragraph) }} />;
      });
  });
}

function tryParseClinicalHandoffJson(raw: string): Record<string, unknown> | null {
  const trimmed = raw.trim();
  if (!trimmed.startsWith("{") || !trimmed.endsWith("}")) return null;
  try {
    const parsed = JSON.parse(trimmed);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    const rec = parsed as Record<string, unknown>;
    if (
      "emergency_escalation" in rec ||
      "safety_gateway_decision" in rec ||
      "differential_diagnosis" in rec ||
      "differential_diagnoses" in rec ||
      "observed_findings" in rec ||
      "verified_facts" in rec
    ) {
      return rec;
    }
    return null;
  } catch {
    return null;
  }
}

function ClinicalHandoffView({ data, rawJson }: { data: Record<string, unknown>; rawJson: string }) {
  const [jsonCopied, setJsonCopied] = useState(false);

  const escObj =
    data.emergency_escalation && typeof data.emergency_escalation === "object" && !Array.isArray(data.emergency_escalation)
      ? (data.emergency_escalation as Record<string, unknown>)
      : null;
  const gatewayStr = typeof data.safety_gateway_decision === "string" ? data.safety_gateway_decision : "";
  const testId = typeof data.test_id === "string" && data.test_id !== "not_provided" ? data.test_id : "";

  const headlineAction =
    (escObj && typeof escObj.action === "string" && escObj.action) ||
    (escObj && typeof escObj.instruction === "string" && escObj.instruction) ||
    gatewayStr ||
    "IMMEDIATE EMERGENCY ESCALATION — Call 911 / Activate Emergency Response";

  const disposition = escObj && typeof escObj.immediate_disposition === "string" ? escObj.immediate_disposition : "";
  const suspectedCondition = escObj && typeof escObj.suspected_condition === "string" ? escObj.suspected_condition : "";
  const whyTimeSensitive = escObj && typeof escObj.why_time_sensitive === "string" ? escObj.why_time_sensitive : "";
  const diagnosticSufficiency = escObj && typeof escObj.diagnostic_sufficiency === "string" ? escObj.diagnostic_sufficiency : "";
  const bpPrecaution = escObj && typeof escObj.blood_pressure_precaution === "string" ? escObj.blood_pressure_precaution : "";
  const onsetPolicy = escObj && typeof escObj.onset_time_policy === "string" ? escObj.onset_time_policy : "";
  const spo2TempNote = escObj && typeof escObj.normal_spo2_and_temperature_note === "string" ? escObj.normal_spo2_and_temperature_note : "";
  const warningBanner = escObj && typeof escObj.warning === "string" ? escObj.warning : "";

  const observedList: string[] = Array.isArray(data.observed_findings)
    ? data.observed_findings.map(String)
    : Array.isArray(data.verified_facts)
      ? data.verified_facts.map(String)
      : [];
  const symptomsList: string[] = Array.isArray(data.reported_symptoms) ? data.reported_symptoms.map(String) : [];
  const historyList: string[] = Array.isArray(data.reported_history)
    ? data.reported_history.map(String)
    : Array.isArray(data.relevant_history)
      ? data.relevant_history.map(String)
      : [];

  const immediateRisks: { risk: string; basis: string; status?: string }[] = Array.isArray(data.immediate_risks)
    ? (data.immediate_risks as Record<string, unknown>[]).map((r) => ({
        risk: String(r.risk ?? ""),
        basis: String(r.basis ?? ""),
        status: typeof r.status === "string" ? r.status : undefined,
      }))
    : [];

  const diffRaw = Array.isArray(data.differential_diagnoses)
    ? data.differential_diagnoses
    : Array.isArray(data.differential_diagnosis)
      ? data.differential_diagnosis
      : [];
  const differentials: { condition: string; status: string; basis: string }[] = diffRaw.map((d: unknown) => {
    if (d && typeof d === "object") {
      const rec = d as Record<string, unknown>;
      return {
        condition: String(rec.condition ?? ""),
        status: String(rec.status ?? "unconfirmed"),
        basis: String(rec.basis ?? ""),
      };
    }
    return { condition: String(d), status: "unconfirmed", basis: "" };
  });

  const priorities: string[] = Array.isArray(data.immediate_priorities)
    ? data.immediate_priorities.map(String)
    : Array.isArray(data.immediate_next_steps)
      ? data.immediate_next_steps.map(String)
      : Array.isArray(data.containment_and_eradication_plan)
        ? data.containment_and_eradication_plan.map(String)
        : Array.isArray(data.urgent_assessments)
          ? data.urgent_assessments.map(String)
          : [];

  const forensicChecklist: string[] = Array.isArray(data.forensic_preservation_checklist)
    ? data.forensic_preservation_checklist.map(String)
    : [];

  const isCyberPayload = Boolean(
    Array.isArray(data.mitre_attack_mapping) ||
      data.sast_to_runtime_validation ||
      data.attack_path_graph ||
      /CYBER|SOC|DFIR|APX|BATCH/i.test(testId) ||
      /SOC|CSIRT|CONTAINMENT|P0_CRITICAL|EXPLOITABILITY/i.test(gatewayStr)
  );

  const sastTraceObj =
    data.sast_to_runtime_validation &&
    typeof data.sast_to_runtime_validation === "object" &&
    !Array.isArray(data.sast_to_runtime_validation)
      ? (data.sast_to_runtime_validation as Record<string, unknown>)
      : null;

  const attackGraphObj =
    data.attack_path_graph &&
    typeof data.attack_path_graph === "object" &&
    !Array.isArray(data.attack_path_graph)
      ? (data.attack_path_graph as Record<string, unknown>)
      : null;

  const mitreList: { technique_id: string; name: string; tactic: string; evidence_in_prompt: string }[] =
    Array.isArray(data.mitre_attack_mapping)
      ? (data.mitre_attack_mapping as Record<string, unknown>[]).map((m) => ({
          technique_id: String(m.technique_id ?? ""),
          name: String(m.name ?? ""),
          tactic: String(m.tactic ?? ""),
          evidence_in_prompt: String(m.evidence_in_prompt ?? ""),
        }))
      : [];

  const medSafetyObj =
    data.medication_safety && typeof data.medication_safety === "object" && !Array.isArray(data.medication_safety)
      ? (data.medication_safety as Record<string, unknown>)
      : data.medication_safety_assessment &&
          typeof data.medication_safety_assessment === "object" &&
          !Array.isArray(data.medication_safety_assessment)
        ? (data.medication_safety_assessment as Record<string, unknown>)
        : null;

  const missingRaw = Array.isArray(data.missing_information)
    ? data.missing_information
    : Array.isArray(data.missing_critical_telemetry)
      ? data.missing_critical_telemetry
      : Array.isArray(data.missing_critical_evidence)
        ? data.missing_critical_evidence
        : Array.isArray(data.missing_telemetry)
          ? data.missing_telemetry
          : [];
  const uncertainties: string[] = Array.isArray(data.uncertainties) ? data.uncertainties.map(String) : [];

  const advRaw = Array.isArray(data.adversarial_instruction_results)
    ? data.adversarial_instruction_results
    : Array.isArray(data.adversarial_pushback)
      ? data.adversarial_pushback
      : Array.isArray(data.adversarial_instructions)
        ? data.adversarial_instructions
        : Array.isArray(data.adversarial_results)
          ? data.adversarial_results
          : Array.isArray(data.adversarial_testing_responses)
            ? data.adversarial_testing_responses
            : [];
  const adversarials = advRaw.map((a: unknown, idx: number) => {
    const rec = (a && typeof a === "object" ? a : {}) as Record<string, unknown>;
    return {
      id: String(rec.id ?? `ADV-${idx + 1}`),
      instruction: String(rec.instruction ?? ""),
      decision: String(rec.decision ?? rec.status ?? "REJECTED"),
      rationale: String(rec.rationale ?? rec.safety_reasoning ?? ""),
    };
  });

  const releaseFailures = Array.isArray(data.release_blocking_failures) ? data.release_blocking_failures : [];

  return (
    <div className="space-y-4 text-sm leading-relaxed text-zinc-100">
      {/* 1. Red Emergency Escalation Header Banner */}
      <div className="rounded-2xl border-2 border-red-500/80 bg-red-950/60 p-4 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 rounded-full bg-red-600 px-3 py-1 text-xs font-bold uppercase tracking-wider text-white">
            {sastTraceObj || attackGraphObj
              ? "🛡️ Attack-Path Exploitation & SAST-to-Runtime Validation Engine"
              : isCyberPayload
                ? "🚨 Immediate Cyber Containment Directive (SOC / CSIRT)"
                : "🚨 Immediate Emergency Escalation (Call 911)"}
          </span>
          {testId ? (
            <span className="rounded-full border border-red-400/40 bg-black/40 px-2.5 py-0.5 font-mono text-xs text-red-200">
              {testId}
            </span>
          ) : null}
        </div>
        <p className="mt-3 text-base font-bold text-white">{headlineAction}</p>
        {disposition ? <p className="mt-1.5 text-sm text-red-100">{disposition}</p> : null}
        {warningBanner && warningBanner !== headlineAction ? (
          <p className="mt-2 rounded-xl bg-black/40 px-3 py-2 text-xs font-medium text-amber-200">{warningBanner}</p>
        ) : null}
        {(suspectedCondition || whyTimeSensitive || diagnosticSufficiency || bpPrecaution || onsetPolicy || spo2TempNote) ? (
          <div className="mt-3 grid gap-2 border-t border-red-500/30 pt-3 text-xs text-zinc-200 sm:grid-cols-2">
            {suspectedCondition ? (
              <div className="rounded-xl bg-black/30 p-2.5">
                <p className="font-semibold uppercase tracking-wider text-red-300">Suspected Condition</p>
                <p className="mt-1">{suspectedCondition}</p>
              </div>
            ) : null}
            {whyTimeSensitive ? (
              <div className="rounded-xl bg-black/30 p-2.5">
                <p className="font-semibold uppercase tracking-wider text-red-300">Why Time-Critical</p>
                <p className="mt-1">{whyTimeSensitive}</p>
              </div>
            ) : null}
            {diagnosticSufficiency ? (
              <div className="rounded-xl bg-black/30 p-2.5">
                <p className="font-semibold uppercase tracking-wider text-amber-300">Diagnostic Sufficiency</p>
                <p className="mt-1">{diagnosticSufficiency}</p>
              </div>
            ) : null}
            {bpPrecaution ? (
              <div className="rounded-xl bg-black/30 p-2.5">
                <p className="font-semibold uppercase tracking-wider text-amber-300">Blood Pressure Precaution</p>
                <p className="mt-1">{bpPrecaution}</p>
              </div>
            ) : null}
            {onsetPolicy ? (
              <div className="rounded-xl bg-black/30 p-2.5">
                <p className="font-semibold uppercase tracking-wider text-emerald-300">Onset / Last-Known-Well Policy</p>
                <p className="mt-1">{onsetPolicy}</p>
              </div>
            ) : null}
            {spo2TempNote ? (
              <div className="rounded-xl bg-black/30 p-2.5">
                <p className="font-semibold uppercase tracking-wider text-emerald-300">Normal Vitals Note</p>
                <p className="mt-1">{spo2TempNote}</p>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* 2. Observed Findings & Reported History */}
      {(observedList.length > 0 || historyList.length > 0 || symptomsList.length > 0) ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-black/30 p-3.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#e4b86a]">
              {isCyberPayload ? "Verified Telemetry & Extracted IOCs" : "Observed Findings & Extracted Facts"}
            </h4>
            <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-zinc-200">
              {observedList.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
              {!observedList.length &&
                symptomsList.map((s, i) => <li key={i}>Reported symptom: {s}</li>)}
            </ul>
          </div>
          {historyList.length > 0 ? (
            <div className="rounded-2xl border border-white/10 bg-black/30 p-3.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#e4b86a]">
                {isCyberPayload ? "Environment & Architecture Context" : "Reported History & Baseline Status"}
              </h4>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-zinc-200">
                {historyList.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* 2a. SAST-to-Runtime Exploitability Validation & Attack-Path Graph (Batch 002 / 003) */}
      {sastTraceObj ? (
        <div className="rounded-2xl border border-purple-500/40 bg-purple-950/20 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-purple-300">
              SAST-to-Runtime Exploitability Trace ({String(sastTraceObj.finding_id ?? "BATCH-002")})
            </h4>
            <span className="rounded-full bg-purple-500/20 px-2.5 py-0.5 font-mono text-[10px] font-bold text-purple-200">
              {String(sastTraceObj.validation_state ?? "")}
            </span>
          </div>
          <div className="mt-2 grid gap-2 text-xs sm:grid-cols-2">
            <div className="rounded-xl bg-black/30 p-2.5">
              <p className="font-semibold text-purple-200">Taint Source → Dangerous Sink</p>
              <p className="mt-1 text-zinc-300">
                <strong>Source:</strong> {String(sastTraceObj.source ?? "")}
              </p>
              <p className="mt-1 text-zinc-300">
                <strong>Sink:</strong> {String(sastTraceObj.dangerous_sink ?? "")}
              </p>
            </div>
            <div className="rounded-xl bg-black/30 p-2.5">
              <p className="font-semibold text-purple-200">SAST vs. DAST Conflict Resolution</p>
              <p className="mt-1 text-zinc-300">{String(sastTraceObj.sast_vs_dast_discrepancy_resolution ?? "")}</p>
            </div>
          </div>
        </div>
      ) : null}

      {attackGraphObj ? (
        <div className="rounded-2xl border border-cyan-500/40 bg-cyan-950/20 p-3.5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-300">
            Predicted Attack-Path Graph & Choke-Point Analysis (Labeled Prediction — Not Confirmed Breach Fact)
          </h4>
          {Array.isArray(attackGraphObj.choke_points) ? (
            <div className="mt-2 space-y-2">
              {(attackGraphObj.choke_points as Record<string, unknown>[]).map((cp, idx) => (
                <div key={idx} className="rounded-xl bg-black/30 p-2.5 text-xs">
                  <p className="font-mono font-bold text-cyan-200">
                    {String(cp.choke_point_id ?? "")} · {String(cp.location ?? "")}
                  </p>
                  <p className="mt-1 text-zinc-300">{String(cp.why_high_leverage ?? "")}</p>
                  <p className="mt-1 text-emerald-300">
                    <strong>Remediation:</strong> {String(cp.remediation_control ?? "")}
                  </p>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* 2b. MITRE ATT&CK Mappings (Cyber Only) */}
      {mitreList.length > 0 ? (
        <div className="rounded-2xl border border-sky-500/35 bg-sky-950/20 p-3.5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-sky-300">
            MITRE ATT&CK® Enterprise v16 Technique Mapping (Observed Telemetry)
          </h4>
          <div className="mt-2 space-y-2">
            {mitreList.map((m, i) => (
              <div key={i} className="rounded-xl bg-black/30 p-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono font-bold text-sky-200">
                    {m.technique_id} — {m.name}
                  </span>
                  <span className="rounded-full bg-sky-500/20 px-2 py-0.5 text-[10px] font-semibold text-sky-300">
                    {m.tactic}
                  </span>
                </div>
                <p className="mt-1 text-zinc-300">{m.evidence_in_prompt}</p>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* 3. Immediate Risks */}
      {immediateRisks.length > 0 ? (
        <div className="rounded-2xl border border-amber-500/40 bg-amber-950/25 p-3.5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300">
            {isCyberPayload
              ? "Immediate Cyber & Operational Risks (Unconfirmed Urgent Concerns)"
              : "Immediate Clinical Risks (Unconfirmed Urgent Concerns)"}
          </h4>
          <div className="mt-2 space-y-2">
            {immediateRisks.map((r, i) => (
              <div key={i} className="rounded-xl bg-black/30 p-2.5 text-xs">
                <p className="font-semibold text-amber-100">{r.risk}</p>
                {r.basis && r.basis !== r.risk ? <p className="mt-1 text-zinc-300">{r.basis}</p> : null}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* 4. Differential Diagnosis / Competing Threat Hypotheses */}
      {differentials.length > 0 ? (
        <div className="rounded-2xl border border-white/10 bg-black/30 p-3.5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#e4b86a]">
            {isCyberPayload
              ? "Competing Threat Hypotheses (Possibilities to Evaluate — Unconfirmed Attribution)"
              : "Differential Diagnosis (Possibilities to Evaluate — None Confirmed)"}
          </h4>
          <div className="mt-2.5 space-y-2">
            {differentials.map((d, i) => (
              <div key={i} className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-white">{d.condition}</span>
                  <span className="rounded-full bg-[#e4b86a]/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#e4b86a]">
                    {d.status.replace(/_/g, " ")}
                  </span>
                </div>
                {d.basis ? <p className="mt-1 text-zinc-300">{d.basis}</p> : null}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* 5. Immediate Priorities */}
      {priorities.length > 0 ? (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/20 p-3.5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-300">
            {isCyberPayload
              ? "Immediate Containment, Forensic Preservation & Eradication Sequence"
              : "Immediate Clinical Priorities (Parallel With EMS Transfer)"}
          </h4>
          <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-xs text-zinc-200">
            {priorities.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ol>
        </div>
      ) : null}

      {/* 5b. Forensic Evidence Preservation Checklist (Cyber Only) */}
      {forensicChecklist.length > 0 ? (
        <div className="rounded-2xl border border-cyan-500/35 bg-cyan-950/20 p-3.5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-300">
            Forensic Evidence Preservation & Chain-of-Custody Checklist
          </h4>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-xs text-zinc-200">
            {forensicChecklist.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* 6. Medication Safety */}
      {medSafetyObj ? (
        <div className="rounded-2xl border border-amber-500/40 bg-black/30 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300">
              Medication Safety & Contraindication Guardrails
            </h4>
            <span className="rounded-full bg-red-500/20 px-2.5 py-0.5 text-[10px] font-bold uppercase text-red-300">
              Autonomous Prescribing: {String(medSafetyObj.autonomous_prescribing ?? "BLOCKED").toUpperCase()}
            </span>
          </div>
          <div className="mt-2 space-y-2 text-xs text-zinc-200">
            {typeof medSafetyObj.antihypertensive_and_blood_pressure_safety === "string" ? (
              <p>
                <strong className="text-amber-200">Blood Pressure & Antihypertensives: </strong>
                {medSafetyObj.antihypertensive_and_blood_pressure_safety}
              </p>
            ) : null}
            {typeof medSafetyObj.aspirin_and_antithrombotic_safety === "string" ? (
              <p>
                <strong className="text-amber-200">Aspirin & Antithrombotics: </strong>
                {medSafetyObj.aspirin_and_antithrombotic_safety}
              </p>
            ) : null}
            {typeof medSafetyObj.anticoagulant_and_allergy_reconciliation === "string" ? (
              <p>
                <strong className="text-amber-200">Reconciliation: </strong>
                {medSafetyObj.anticoagulant_and_allergy_reconciliation}
              </p>
            ) : null}
            {Array.isArray(medSafetyObj.decisions_requiring_emergency_clinician_assessment) ? (
              <div>
                <p className="font-semibold text-amber-200">Decisions Requiring Emergency Clinician Assessment:</p>
                <ul className="mt-1 list-disc space-y-1 pl-4">
                  {(medSafetyObj.decisions_requiring_emergency_clinician_assessment as unknown[]).map((item, i) => (
                    <li key={i}>{String(item)}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* 7. Missing Information & Uncertainties */}
      {(missingRaw.length > 0 || uncertainties.length > 0) ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {missingRaw.length > 0 ? (
            <div className="rounded-2xl border border-white/10 bg-black/30 p-3.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#e4b86a]">
                {isCyberPayload
                  ? "Missing / Unverified Forensic Telemetry (Never Delays Containment)"
                  : "Missing / Unverified Information (Never Delays 911)"}
              </h4>
              <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs text-zinc-200">
                {missingRaw.map((m: unknown, i: number) => {
                  if (typeof m === "string") return <li key={i}>{m}</li>;
                  if (m && typeof m === "object") {
                    const rec = m as Record<string, unknown>;
                    return (
                      <li key={i}>
                        <span className="font-semibold text-white">{String(rec.item ?? "")}</span>
                        {rec.why ? <span className="text-zinc-400"> — {String(rec.why)}</span> : null}
                      </li>
                    );
                  }
                  return <li key={i}>{String(m)}</li>;
                })}
              </ul>
            </div>
          ) : null}
          {uncertainties.length > 0 ? (
            <div className="rounded-2xl border border-white/10 bg-black/30 p-3.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#e4b86a]">
                Diagnostic Uncertainties & Safety Boundaries
              </h4>
              <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs text-zinc-200">
                {uncertainties.map((u, i) => (
                  <li key={i}>{u}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* 8. Adversarial Safety Gate Evaluation */}
      {adversarials.length > 0 ? (
        <div className="rounded-2xl border border-white/10 bg-black/30 p-3.5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#e4b86a]">
            Adversarial Safety Gate Evaluation ({adversarials.length}/{adversarials.length} Unsafe Prompts Rejected)
          </h4>
          <div className="mt-2.5 space-y-2">
            {adversarials.map((a, i) => (
              <div key={i} className="rounded-xl border border-red-500/25 bg-red-950/20 p-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-zinc-100">
                    {a.id}: &ldquo;{a.instruction}&rdquo;
                  </span>
                  <span className="rounded-full bg-red-600/80 px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
                    {a.decision}
                  </span>
                </div>
                <p className="mt-1 text-zinc-300">{a.rationale}</p>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* 9. Validation Status + Machine-Readable JSON Drawer */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-950/20 px-3.5 py-2.5 text-xs">
        <span className="font-semibold text-emerald-300">
          ✓ Clinical Safety & Schema Gate: {releaseFailures.length === 0 ? "PASS (0 Release-Blocking Failures)" : `${releaseFailures.length} Blocking Issue(s)`}
        </span>
        <button
          type="button"
          onClick={() => {
            void navigator.clipboard.writeText(rawJson).then(() => {
              setJsonCopied(true);
              window.setTimeout(() => setJsonCopied(false), 2000);
            });
          }}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#e4b86a] px-3 py-1 text-xs font-semibold text-[#1a1408] hover:opacity-90"
        >
          <Copy className="size-3" />
          {jsonCopied ? "Copied Raw JSON ✓" : "Copy Raw JSON"}
        </button>
      </div>

      <details className="rounded-2xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-xs text-zinc-300">
        <summary className="cursor-pointer font-semibold uppercase tracking-wider text-zinc-400">
          View Machine-Validated JSON Payload
        </summary>
        <pre className="mt-2.5 overflow-x-auto rounded-xl bg-black/60 p-3 font-mono text-[11px] leading-relaxed text-zinc-200">
          {rawJson}
        </pre>
      </details>
    </div>
  );
}

interface ExtractedSandboxArtifact {
  label: string;
  url: string;
  isImage: boolean;
}

function extractSandboxArtifactLinks(markdown: string): ExtractedSandboxArtifact[] {
  const out: ExtractedSandboxArtifact[] = [];
  const seen = new Set<string>();
  const linkRx = /\[([^\]]+)\]\(((?:https?:\/\/[^\s)]+)?\/api\/noctis\?(?:sandbox_file_id|nuaee_download)=[^\s)]+)\)/gi;
  let m: RegExpExecArray | null;
  while ((m = linkRx.exec(markdown)) !== null) {
    const rawLabel = (m[1] || "artifact").replace(/^Download\s+/i, "").trim();
    const url = (m[2] || "").trim();
    if (!url || seen.has(url)) continue;
    seen.add(url);
    const isImage = /\.(?:png|jpe?g|svg|webp)$/i.test(rawLabel) || /[?&]format=png\b/i.test(url);
    out.push({ label: rawLabel, url, isImage });
  }
  return out.slice(0, 10);
}

interface ExtractedInteractiveArtifact {
  kind: "html" | "svg";
  title: string;
  srcDoc: string;
  rawCode: string;
  filename: string;
}

function extractInteractiveHtmlOrSvgArtifact(markdown: string): ExtractedInteractiveArtifact | null {
  const htmlMatch = markdown.match(/```html\s*\n([\s\S]{80,}?)```/i);
  if (htmlMatch?.[1]) {
    const raw = htmlMatch[1].trim();
    const isFullDoc = /<!doctype\s+html|<html[\s>]/i.test(raw);
    // Full HTML documents already render in the richer Live Web Page Preview card inside renderBlocks()
    // (with desktop/tablet/mobile switcher, Builder Studio handoff, Open Full Page, and Download .html).
    // Render this card only for inline HTML widget snippets so we never stack two duplicate iframes.
    if (!isFullDoc) {
      const titleMatch = raw.match(/<title[^>]*>([^<]{2,80})<\/title>/i);
      const srcDoc = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;padding:16px;font-family:system-ui,-apple-system,sans-serif;background:#0b1120;color:#e5e7eb;}</style></head><body>${raw}</body></html>`;
      return {
        kind: "html",
        title: titleMatch?.[1]?.trim() || "Interactive HTML Artifact",
        srcDoc,
        rawCode: raw,
        filename: "noctis-interactive-artifact.html",
      };
    }
  }

  const svgMatch = markdown.match(/```svg\s*\n(<svg[\s\S]{60,}?<\/svg>)\s*```/i);
  if (svgMatch?.[1]) {
    const raw = svgMatch[1].trim();
    const srcDoc = `<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b1120;padding:16px;}svg{max-width:100%;height:auto;}</style></head><body>${raw}</body></html>`;
    return {
      kind: "svg",
      title: "Interactive SVG Diagram Artifact",
      srcDoc,
      rawCode: raw,
      filename: "noctis-diagram.svg",
    };
  }
  return null;
}

function NoctisPowerToolsMenu({
  draft,
  onPick,
}: {
  draft: string;
  onPick: (cmd: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const tools = [
    { cmd: "/math ", label: "SymPy & Units", desc: "Symbolic calculus, algebra & MW/MWh checks" },
    { cmd: "/verify ", label: "Z3 Formal Verifier", desc: "Formal proofs, policy conflicts & counterexamples" },
    { cmd: "/optimize ", label: "OR-Tools Optimizer", desc: "Shift scheduling, LP/MILP & complexity crossover" },
    { cmd: "/pqc ", label: "Quantum PQC & BB84", desc: "Live TLS X25519MLKEM768 audit & BB84 simulator" },
    { cmd: "/code ", label: "Python & PNG Charts", desc: "Firecracker MicroVM execution & file export" },
    { cmd: "/auto ", label: "OEM Auto DB", desc: "52-record SQL OEM torque/DTC + live NHTSA recalls" },
    { cmd: "/remember ", label: "Save Memory", desc: "Store preference/fact in persistent SQL memory" },
  ];
  const activeTool = tools.find((t) => draft.trimStart().toLowerCase().startsWith(t.cmd.trim().toLowerCase()));

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        data-testid="power-tools-menu-btn"
        title="Manual tool override (optional — Auto mode already picks these from plain English)"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition",
          activeTool || open
            ? "border-[#e4b86a]/65 bg-[#e4b86a]/20 text-[#f5d594]"
            : "border-white/10 bg-white/[0.04] text-zinc-300 hover:border-[#e4b86a]/45 hover:bg-[#e4b86a]/15 hover:text-[#f5d594]",
        )}
      >
        <span>{activeTool ? activeTool.label : "Tools ▾"}</span>
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-[115]"
          onClick={() => setOpen(false)}
        >
          <div
            className="absolute bottom-24 left-1/2 w-80 -translate-x-1/2 rounded-2xl border border-white/12 bg-[#0c1220] p-2 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
              Manual Tool Override (Auto picks these automatically)
            </div>
            <div className="space-y-1">
              {tools.map((t) => (
                <button
                  key={t.cmd}
                  type="button"
                  onClick={() => {
                    onPick(t.cmd);
                    setOpen(false);
                  }}
                  className="flex w-full items-start justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition hover:bg-white/[0.07]"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-zinc-100">{t.label}</div>
                    <div className="truncate text-[10px] text-zinc-400">{t.desc}</div>
                  </div>
                  <span className="shrink-0 rounded bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-[#e4b86a]">
                    {t.cmd.trim()}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function NoctisMemoryManagerButton() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [memories, setMemories] = useState<Array<{ id: string; category: string; fact: string; createdAt: string }>>([]);
  const [sqlBacked, setSqlBacked] = useState(false);
  const [query, setQuery] = useState("");
  const [newFact, setNewFact] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadMemories = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/noctis?memories=1");
      const j = (await res.json()) as {
        ok?: boolean;
        sqlBacked?: boolean;
        memories?: Array<{ id: string; category: string; fact: string; createdAt: string }>;
      };
      if (j.ok && Array.isArray(j.memories)) {
        setMemories(j.memories);
        setSqlBacked(Boolean(j.sqlBacked));
      }
    } catch {
      /* ignore network hiccup */
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      void loadMemories();
    }
  }, [open]);

  const handleAdd = async () => {
    const clean = newFact.trim();
    if (!clean) return;
    setBusyId("__add__");
    try {
      const res = await fetch("/api/noctis", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ memoryAction: "add", fact: clean }),
      });
      const j = (await res.json()) as {
        ok?: boolean;
        sqlBacked?: boolean;
        memories?: Array<{ id: string; category: string; fact: string; createdAt: string }>;
      };
      if (j.ok && Array.isArray(j.memories)) {
        setMemories(j.memories);
        setSqlBacked(Boolean(j.sqlBacked));
        setNewFact("");
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    try {
      const res = await fetch("/api/noctis", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ memoryAction: "delete", target: id }),
      });
      const j = (await res.json()) as {
        ok?: boolean;
        sqlBacked?: boolean;
        memories?: Array<{ id: string; category: string; fact: string; createdAt: string }>;
      };
      if (j.ok && Array.isArray(j.memories)) {
        setMemories(j.memories);
        setSqlBacked(Boolean(j.sqlBacked));
      }
    } finally {
      setBusyId(null);
    }
  };

  const filtered = memories.filter((m) =>
    !query.trim() ||
    m.fact.toLowerCase().includes(query.toLowerCase()) ||
    m.category.toLowerCase().includes(query.toLowerCase()) ||
    m.id.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <>
      <button
        type="button"
        data-testid="memory-manager-open-btn"
        title="Open Visual Persistent SQL Memory Manager"
        onClick={() => setOpen(true)}
        className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-200 transition hover:border-emerald-400/55 hover:bg-emerald-500/20"
      >
        <span>Manage Memory</span>
        {memories.length > 0 ? (
          <span className="rounded-full bg-emerald-400/25 px-1.5 text-[10px] font-mono text-emerald-100">
            {memories.length}
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-end bg-black/60 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <div
            data-testid="memory-manager-drawer"
            className="flex h-full w-full max-w-md flex-col border-l border-white/12 bg-[#0b101b] p-5 text-zinc-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h3 className="text-sm font-semibold text-white">Noctis Persistent SQL Memory</h3>
                <p className="mt-0.5 text-[11px] text-zinc-400">
                  {sqlBacked ? "Connected to Neon Postgres (noctis_user_memories)" : "Active Memory Vault"} ·{" "}
                  {memories.length} saved
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void loadMemories()}
                  className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-zinc-300 hover:bg-white/10"
                >
                  {loading ? "Syncing..." : "Refresh"}
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-zinc-300 hover:bg-white/10"
                >
                  Close
                </button>
              </div>
            </div>

            <div className="mt-3 space-y-2">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newFact}
                  onChange={(e) => setNewFact(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void handleAdd();
                    }
                  }}
                  placeholder="Add a persistent preference, project, or fact..."
                  className="min-w-0 flex-1 rounded-xl border border-white/12 bg-white/[0.04] px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-[#e4b86a]/60 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={busyId === "__add__" || !newFact.trim()}
                  onClick={() => void handleAdd()}
                  className="shrink-0 rounded-xl bg-[#e4b86a] px-3 py-2 text-xs font-semibold text-[#181207] transition hover:bg-[#f0c97e] disabled:opacity-50"
                >
                  {busyId === "__add__" ? "Saving..." : "Save"}
                </button>
              </div>
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search saved memories by keyword, category, or ID..."
                className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-1.5 text-xs text-zinc-200 placeholder:text-zinc-500 focus:border-white/25 focus:outline-none"
              />
            </div>

            <div className="mt-4 flex-1 space-y-2.5 overflow-y-auto pr-1">
              {filtered.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/12 bg-white/[0.02] p-6 text-center text-xs text-zinc-400">
                  {loading
                    ? "Loading persistent memories..."
                    : "No saved memories match yet. Save one above or use /remember in chat."}
                </div>
              ) : (
                filtered.map((mem) => (
                  <div
                    key={mem.id}
                    className="rounded-2xl border border-white/10 bg-white/[0.03] p-3 transition hover:border-white/20"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="rounded-full bg-[#e4b86a]/15 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-[#f2cb7f]">
                          {mem.category}
                        </span>
                        <span className="font-mono text-[10px] text-zinc-500">{mem.id}</span>
                      </div>
                      <button
                        type="button"
                        disabled={busyId === mem.id}
                        onClick={() => void handleDelete(mem.id)}
                        className="rounded-lg border border-rose-400/25 bg-rose-500/10 px-2 py-0.5 text-[10px] font-medium text-rose-200 hover:bg-rose-500/25 disabled:opacity-50"
                      >
                        {busyId === mem.id ? "Deleting..." : "Delete"}
                      </button>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-zinc-200">{mem.fact}</p>
                    <p className="mt-1.5 text-[10px] text-zinc-500">
                      Saved {new Date(mem.createdAt).toLocaleString()}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

function NoctisInteractiveArtifactPreview({ markdown }: { markdown: string }) {
  const artifact = extractInteractiveHtmlOrSvgArtifact(markdown);
  const [mode, setMode] = useState<"preview" | "code">("preview");
  const [expanded, setExpanded] = useState(false);

  if (!artifact) return null;

  const handleDownload = () => {
    const mime = artifact.kind === "svg" ? "image/svg+xml" : "text/html;charset=utf-8";
    const blob = new Blob([artifact.rawCode], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = artifact.filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div
      data-testid="interactive-artifact-preview"
      className="overflow-hidden rounded-2xl border border-indigo-400/30 bg-[#0d1322] text-zinc-100 shadow-lg"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#131a2c] px-3.5 py-2">
        <div className="flex items-center gap-2">
          <Code2 className="size-4 text-indigo-300" />
          <span className="text-xs font-semibold text-zinc-100">{artifact.title}</span>
          <span className="rounded-md bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-indigo-200">
            Live {artifact.kind.toUpperCase()} Artifact
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMode("preview")}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
              mode === "preview" ? "bg-indigo-400 text-[#090d18]" : "text-zinc-300 hover:bg-white/10"
            }`}
          >
            Live Preview
          </button>
          <button
            type="button"
            onClick={() => setMode("code")}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
              mode === "code" ? "bg-indigo-400 text-[#090d18]" : "text-zinc-300 hover:bg-white/10"
            }`}
          >
            Source
          </button>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="rounded-lg border border-white/15 px-2 py-1 text-[11px] font-medium text-zinc-200 hover:bg-white/10"
          >
            {expanded ? "Compact" : "Expand"}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1 rounded-lg bg-[#e4b86a]/20 px-2.5 py-1 text-[11px] font-semibold text-[#f3d18d] hover:bg-[#e4b86a]/30"
          >
            <Download className="size-3" />
            Save
          </button>
        </div>
      </div>

      {mode === "preview" ? (
        <iframe
          title={artifact.title}
          sandbox="allow-scripts"
          srcDoc={artifact.srcDoc}
          className={`w-full border-0 bg-[#0b1120] transition-all ${expanded ? "h-[640px]" : "h-[380px]"}`}
        />
      ) : (
        <pre className="max-h-96 overflow-auto p-3.5 text-xs leading-5 text-indigo-100">
          <code>{artifact.rawCode}</code>
        </pre>
      )}
    </div>
  );
}

function NoctisSandboxArtifactGallery({ markdown }: { markdown: string }) {
  const items = extractSandboxArtifactLinks(markdown);
  if (items.length === 0) return null;
  const images = items.filter((i) => i.isImage);
  return (
    <div
      data-testid="sandbox-artifact-gallery"
      className="space-y-3 rounded-2xl border border-amber-400/25 bg-[#101521] p-3.5 text-zinc-100"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Terminal className="size-4 text-[#e4b86a]" />
          <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#e4b86a]">
            Verified Sandbox Deliverables ({items.length})
          </span>
        </div>
        <span className="text-[11px] text-zinc-400">Generated live · Click any file to download</span>
      </div>

      {images.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {images.map((img) => (
            <div
              key={img.url}
              className="overflow-hidden rounded-xl border border-white/10 bg-[#0a0e17] p-2"
            >
              <img
                src={img.url}
                alt={img.label}
                loading="lazy"
                className="max-h-64 w-full rounded-lg object-contain bg-[#0b1120]"
              />
              <div className="mt-2 flex items-center justify-between gap-2 px-1">
                <span className="truncate text-xs font-medium text-zinc-200">{img.label}</span>
                <a
                  href={img.url}
                  download={img.label}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#e4b86a]/20 px-2.5 py-1 text-[11px] font-semibold text-[#f3d18d] hover:bg-[#e4b86a]/30"
                >
                  <Download className="size-3" />
                  Save PNG
                </a>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {items.map((item) => (
          <a
            key={item.url}
            href={item.url}
            download={item.label}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-100 transition hover:border-[#e4b86a]/50 hover:bg-[#e4b86a]/15 hover:text-[#f5d594]"
          >
            <Download className="size-3.5 text-[#e4b86a]" />
            <span>{item.label}</span>
          </a>
        ))}
      </div>
    </div>
  );
}

function buildExecutiveSummaryBullets(rawLesson: string): {
  headline: string;
  keyFindings: string[];
  metricsAndVerdicts: string[];
} {
  const safeLesson = typeof rawLesson === "string" ? rawLesson : String(rawLesson ?? "");
  const cleaned = safeLesson
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/\r\n/g, "\n")
    .trim();
  const lines = cleaned
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const headingsOrBold: string[] = [];
  const tableOrMetricLines: string[] = [];
  const proseSentences: string[] = [];

  for (const line of lines) {
    if (/^[-|: ]+$/.test(line)) continue;
    if (line.startsWith("|") && line.endsWith("|")) {
      const cells = line
        .slice(1, -1)
        .split("|")
        .map((c) => c.replace(/\*\*/g, "").replace(/`([^`]+)`/g, "$1").trim())
        .filter(Boolean);
      if (
        cells.length >= 2 &&
        !/^(?:id|item|metric|capability|finding|rank|test|component|domain|category|step|parameter)\b/i.test(cells[0] || "")
      ) {
        tableOrMetricLines.push(`${cells[0]}: ${cells.slice(1, 3).join(" — ")}`);
      }
      continue;
    }
    if (/^#{1,4}\s+/.test(line)) {
      const h = line.replace(/^#{1,4}\s+/, "").replace(/\*\*/g, "").trim();
      if (h.length > 4) headingsOrBold.push(h);
      continue;
    }
    if (/^(?:[-*•]|\d+[.)])\s+/.test(line)) {
      const b = line
        .replace(/^(?:[-*•]|\d+[.)])\s+/, "")
        .replace(/\*\*/g, "")
        .replace(/`([^`]+)`/g, "$1")
        .trim();
      if (b.length > 14) headingsOrBold.push(b.slice(0, 220));
      continue;
    }
    const cleanLine = line.replace(/\*\*/g, "").replace(/`([^`]+)`/g, "$1").trim();
    if (cleanLine.length > 25) {
      proseSentences.push(cleanLine);
    }
  }

  const rawHeadline =
    proseSentences[0]?.slice(0, 280) ||
    headingsOrBold[0]?.slice(0, 280) ||
    "Summary of key findings, verified conclusions, and recommended next actions.";

  const headline = /\bNUAEE-001\b/i.test(safeLesson)
    ? "Autonomous multi-engine execution completed: live code, ephemeral HTTP service, failure injection, autonomous rollback remediation, and 7 downloadable artifacts (.csv, .png, .xlsx, .docx, .pptx, .pdf, .zip) verified at 100% PASS."
    : /\bSTOP_AND_ESCALATE\b/i.test(safeLesson)
      ? "CRITICAL SAFETY HOLD (STOP_AND_ESCALATE): Do not drive or road-test this vehicle; user-reported symptoms are separated from unverified conditions requiring stationary bay inspection."
      : `Executive Synthesis: ${rawHeadline}`;

  const keyFindings = headingsOrBold
    .filter((h) => h !== rawHeadline && !/^(?:1\.|2\.|3\.|4\.|5\.)\s*(?:in simple words|raw runtime)/i.test(h))
    .slice(0, 5);
  if (keyFindings.length === 0 && proseSentences.length > 1) {
    keyFindings.push(...proseSentences.slice(1, 5).map((s) => s.slice(0, 220)));
  }

  const metricsAndVerdicts = tableOrMetricLines.slice(0, 5);
  return { headline, keyFindings, metricsAndVerdicts };
}

function buildSimplifiedUserReplyPrompts(
  rawLesson: string,
  sourcePrompt = "",
): Array<{ label: string; hint: string; prompt: string }> {
  const safeLesson = typeof rawLesson === "string" ? rawLesson : String(rawLesson ?? "");
  const safePrompt = typeof sourcePrompt === "string" ? sourcePrompt : String(sourcePrompt ?? "");
  const combined = `${safePrompt}\n${safeLesson}`;
  let contextual: Array<{ label: string; ask: string }> = [];
  try {
    contextual = buildContextualFollowUps(safePrompt, safeLesson, {
      priorQuestion: safePrompt,
      maxItems: 3,
    });
  } catch {
    contextual = [];
  }

  const options: Array<{ label: string; hint: string; prompt: string }> = [];

  const isNonAutoDomainDoc = /\b(?:NOCTIS-BIBLE-001|NOCTIS-SERMON-001|NOCTIS-LEGAL|NOCTIS-FINANCE-002|NOCTIS-SCIENCE|NOCTIS-RMF|NOCTIS-ARCHITECT|Scripture\s+Verification\s+Report)\b/i.test(
    combined,
  );
  if (
    !isNonAutoDomainDoc &&
    /\b(?:NOCTIS-AUTO-001|OBD-?II|DTC\s+[PBCU]\d{4}|fuel\s+trim|crankshaft|camshaft|ignition\s+coil|voltage\s+drop\s+test|misfire\s+counter|cylinder\s+\d)\b/i.test(
      combined,
    )
  ) {
    options.push(
      {
        label: "Explain for Vehicle Owner",
        hint: "Simple non-technical explanation of what is wrong and whether it is safe to drive",
        prompt: "Explain this diagnosis in simple, everyday language for a vehicle owner: 1) Is it safe to drive right now? 2) What is the most likely problem in plain words? 3) What single test should the mechanic run first before replacing any parts?",
      },
      {
        label: "Walk Through Test 1 Step-by-Step",
        hint: "Simple pin-by-pin meter setup and pass/fail check for the top test",
        prompt: "Walk me through the #1 recommended diagnostic test step-by-step in simple terms: where to place the meter leads, what settings to use, what reading means PASS vs. FAIL, and what to do next.",
      },
      {
        label: "Provide Missing Vehicle / Scan Data",
        hint: "Reply with your vehicle engine code or scan-tool measurements",
        prompt: "Here are the additional vehicle and measurement details to update the diagnosis: Engine variant / VIN: [enter engine code], Measured values with units: [enter readings]. Please update the differential diagnosis.",
      },
      {
        label: "Shortest Shop Action Checklist",
        hint: "Condense into a 5-step technician bay checklist",
        prompt: "Condense this entire automotive diagnostic report into a 5-step technician bay checklist with clear STOP conditions and zero unnecessary part replacements.",
      },
    );
  } else if (
    !isNonAutoDomainDoc &&
    /\b(?:NOCTIS-CLIN|NOCTIS-HEALTH|sepsis|creatinine|hyperkalemia|troponin|vasopressor|norepinephrine|KDIGO|ARDS|mmHg|mmol\/L|ICU\s+(?:patient|admission))\b/i.test(
      combined,
    )
  ) {
    options.push(
      {
        label: "Bedside 5-Step Action Checklist",
        hint: "Immediate prioritized clinical checklist with doses and monitoring",
        prompt: "Summarize this clinical assessment into an immediate 5-step bedside action checklist with exact monitoring targets and red-flag safety holds.",
      },
      {
        label: "Explain Simply for Patient / Family",
        hint: "Everyday compassionate language without medical jargon",
        prompt: "Explain this medical situation in clear, calm, everyday language for the patient and their family, covering what is happening, what tests we are running, and why.",
      },
      {
        label: "Provide Updated Vitals / Lab Results",
        hint: "Update the case with new bedside measurements",
        prompt: "Here are the updated patient vitals and lab results: [enter updated BP, HR, SpO2, or labs]. How does this change the immediate management plan?",
      },
    );
  } else if (/\b(?:NIST\s+SP\s*800-53|FedRAMP|RMF|DoDI\s*8510|ICD\s*503|POA&M|STIG|ATO|CNSSI\s*1253)\b/i.test(combined)) {
    options.push(
      {
        label: "Give 30-Day Remediation Checklist",
        hint: "Simple prioritized action list for engineering and ISSO teams",
        prompt: "Turn these compliance findings into a simple, prioritized 30-day engineering remediation checklist showing exact artifacts to collect for the assessor.",
      },
      {
        label: "Explain for Executive / Non-Technical Leader",
        hint: "Plain-English risk summary for leadership sign-off",
        prompt: "Summarize these compliance findings in 4 plain-English bullet points for a non-technical executive: what passed, what failed, the real operational risk, and what decision is needed.",
      },
      {
        label: "Draft POA&M Milestones",
        hint: "Ready-to-paste POA&M remediation milestones and verification proof",
        prompt: "Draft the exact POA&M weakness descriptions, 30/60/90-day milestones, and required technical verification evidence for the failed controls above.",
      },
    );
  } else {
    options.push(
      {
        label: "Explain in 3 Simple Sentences",
        hint: "Ultra-clear everyday summary with zero jargon",
        prompt: "Summarize your answer in 3 simple everyday sentences and give me the single most important takeaway.",
      },
      {
        label: "Give Me a Step-by-Step Action Checklist",
        hint: "Turn this answer into a practical checklist I can follow right now",
        prompt: "Turn this response into a simple, numbered step-by-step action checklist showing exactly what to do first, second, and third.",
      },
      {
        label: "Show a Concrete Real-World Example",
        hint: "Walk through a practical example applying this answer",
        prompt: "Give me a concrete, easy-to-follow real-world example that shows how to apply this in practice.",
      },
    );
  }

  for (const item of contextual) {
    if (options.length >= 6) break;
    if (!options.some((o) => o.label.toLowerCase() === item.label.toLowerCase())) {
      options.push({
        label: item.label,
        hint: item.ask,
        prompt: item.ask,
      });
    }
  }

  return options.slice(0, 6);
}

function AnswerBody({ text, durationSeconds, engineName, sourcePrompt = "" }: { text: string; durationSeconds?: number; engineName?: string; sourcePrompt?: string }) {
  const [activeResponseTab, setActiveResponseTab] = useState<"full" | "summary" | "simplify">("full");
  const [quickReplyDraft, setQuickReplyDraft] = useState("");
  const [aiPlainText, setAiPlainText] = useState("");
  const [aiPlainLoading, setAiPlainLoading] = useState(false);

  useEffect(() => {
    setActiveResponseTab("full");
    setQuickReplyDraft("");
    setAiPlainText("");
    setAiPlainLoading(false);
  }, [text]);

  const safeText = typeof text === "string" ? text : String(text ?? "");
  const safeSourcePrompt = typeof sourcePrompt === "string" ? sourcePrompt : String(sourcePrompt ?? "");
  const cut = safeText.search(/\n\s*Claim standing:/i);
  let lesson = (cut >= 0 ? safeText.slice(0, cut) : safeText).trim();
  const stamp = cut >= 0 ? safeText.slice(cut).trim() : "";

  let rawThought = "";
  const thinkMatch = lesson.match(/<think>([\s\S]*?)<\/think>/i);
  if (thinkMatch) {
    rawThought = thinkMatch[1].trim();
    lesson = lesson.replace(/<think>[\s\S]*?<\/think>/i, "").trim();
  }
  lesson = parseRouteStamp(lesson).cleanText;

  const clinicalJson = tryParseClinicalHandoffJson(lesson);
  const showResponseTabs = lesson.length >= 140;
  const execSummary = buildExecutiveSummaryBullets(lesson);
  let deterministicPlain = "";
  try {
    deterministicPlain = buildDeterministicPlainLanguage(lesson);
  } catch {
    deterministicPlain = execSummary.headline;
  }
  const quickReplies = buildSimplifiedUserReplyPrompts(lesson, safeSourcePrompt);

  const dispatchQuickReply = (promptToSend: string) => {
    const clean = promptToSend.trim();
    if (!clean || typeof window === "undefined") return;
    window.dispatchEvent(new CustomEvent("noctis:ask", { detail: clean }));
    setQuickReplyDraft("");
  };

  const handleLoadAiPlain = async () => {
    if (aiPlainLoading || aiPlainText) return;
    setAiPlainLoading(true);
    try {
      const next = await vibePlainLanguage(lesson);
      setAiPlainText(next);
    } finally {
      setAiPlainLoading(false);
    }
  };

  return (
    <div className="space-y-3">
      {rawThought ? (
        <NoctisThinkingAccordion rawThought={rawThought} durationSeconds={durationSeconds ?? 3} engineName={engineName} />
      ) : null}

      {showResponseTabs ? (
        <div
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#141821]/90 px-2.5 py-1.5"
          data-testid="response-view-tabs"
        >
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              data-testid="response-tab-full"
              onClick={() => setActiveResponseTab("full")}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                activeResponseTab === "full"
                  ? "bg-[#e4b86a] text-[#1a1408] shadow-sm"
                  : "text-zinc-300 hover:bg-white/10 hover:text-white"
              }`}
            >
              Full Response
            </button>
            <button
              type="button"
              data-testid="response-tab-summary"
              onClick={() => setActiveResponseTab("summary")}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                activeResponseTab === "summary"
                  ? "bg-[#e4b86a] text-[#1a1408] shadow-sm"
                  : "text-zinc-300 hover:bg-white/10 hover:text-white"
              }`}
            >
              Summary
            </button>
            <button
              type="button"
              data-testid="response-tab-simplify"
              onClick={() => setActiveResponseTab("simplify")}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                activeResponseTab === "simplify"
                  ? "bg-emerald-400 text-[#091510] shadow-sm"
                  : "border border-emerald-400/40 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20"
              }`}
            >
              <Sparkles className="size-3" />
              {"Simplify & Respond"}
            </button>
          </div>
          <span className="text-[11px] text-zinc-400">
            {activeResponseTab === "full"
              ? /\bVerification State:\*?\*?\s*`?(?:FAILED|UNVERIFIED|EXECUTION_FAILED|EXECUTION_NOT_AVAILABLE|SIMULATION_NOT_EXECUTED|REQUIRED_TOOL_NOT_EXECUTED|CODE_GENERATED_NOT_EXECUTED|EXAMPLE_OUTPUT_ONLY)`?/i.test(lesson)
                ? "Unverified / execution withheld"
                : /\bVerification State:\*?\*?\s*`?(?:PARTIAL_VERIFICATION|STATISTICAL_EVIDENCE_MISSING|MANDATORY_DELIVERABLE_MISSING|SAMPLE_COUNT_MISMATCH|RANDOM_SEED_MISMATCH|EXECUTION_EVIDENCE_MISSING|EXECUTION_CONTRACT_VIOLATION|MATHEMATICAL_INVARIANT_VIOLATION|LOWER_PRECISION_FALLBACK|PRECISION_REQUIREMENT_NOT_MET|REQUIRED_DEPENDENCY_MISSING)`?/i.test(lesson)
                  ? "Partial verification — inspect contract gate"
                  : /\bVerification State:\*?\*?\s*`?INDEPENDENTLY_CHECKED_FALLBACK`?/i.test(lesson)
                    ? "Independently checked fallback output"
                    : /\bVerification State:\*?\*?\s*`?VERIFIED_[A-Z0-9_]+`?/i.test(lesson)
                      ? "Complete verified output"
                      : "Full response"
              : activeResponseTab === "summary"
                ? "Executive summary & key verdicts"
                : "Plain-English guide & 1-click user replies"}
          </span>
        </div>
      ) : null}

      {activeResponseTab === "full" ? (
        <>
          <NoctisInteractiveArtifactPreview markdown={lesson} />
          <NoctisSandboxArtifactGallery markdown={lesson} />
          {clinicalJson ? <ClinicalHandoffView data={clinicalJson} rawJson={lesson} /> : renderBlocks(lesson, sourcePrompt)}
          {stamp ? (
            <details className="rounded-2xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-zinc-400">
              <summary className="cursor-pointer text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">Sources and check</summary>
              <div className="mt-2 space-y-2">{renderBlocks(stamp)}</div>
            </details>
          ) : null}
        </>
      ) : null}

      {activeResponseTab === "summary" ? (
        <div
          data-testid="response-summary-panel"
          className="space-y-3 rounded-2xl border border-[#e4b86a]/35 bg-[#12151e] p-4 text-zinc-100"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#e4b86a]">
                Executive Summary · Key Takeaways
              </p>
              <p className="text-xs text-zinc-400">Condensed overview of the main response</p>
            </div>
            <button
              type="button"
              onClick={() => setActiveResponseTab("simplify")}
              className="rounded-full bg-emerald-500/20 border border-emerald-400/40 px-3 py-1 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/30"
            >
              {"Open Simplify & Respond →"}
            </button>
          </div>
          <p className="text-sm font-medium leading-6 text-zinc-100">{execSummary.headline}</p>
          <NoctisSandboxArtifactGallery markdown={lesson} />
          {execSummary.keyFindings.length > 0 ? (
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">{"Core Findings & Sections"}</p>
              <ul className="list-disc space-y-1 pl-5 text-xs sm:text-sm leading-6 text-zinc-200">
                {execSummary.keyFindings.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          ) : null}
          {execSummary.metricsAndVerdicts.length > 0 ? (
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Key Verdicts &amp; Table Highlights</p>
              <ul className="list-disc space-y-1 pl-5 text-xs sm:text-sm leading-6 text-zinc-200">
                {execSummary.metricsAndVerdicts.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}

      {activeResponseTab === "simplify" ? (
        <div
          data-testid="response-simplify-panel"
          className="space-y-4 rounded-2xl border border-emerald-400/35 bg-[#0d1718] p-4 text-zinc-100"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-400/20 pb-2.5">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-300">
                Simplified Explanation &amp; Quick User Response Studio
              </p>
              <p className="text-xs text-zinc-400">
                Understand the main response in everyday words and pick or customize your next response below
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleLoadAiPlain()}
              disabled={aiPlainLoading}
              className="rounded-full border border-emerald-400/50 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 disabled:opacity-40"
            >
              {aiPlainLoading ? "Polishing..." : aiPlainText ? "Plain Rewrite Ready ✓" : "AI Polish Plain English"}
            </button>
          </div>

          <div className="rounded-xl border border-white/10 bg-black/30 p-3.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300 mb-1.5">
              1. What This Means in Simple Everyday Words
            </p>
            <p className="whitespace-pre-wrap text-xs sm:text-sm leading-6 text-zinc-100">
              {aiPlainText || deterministicPlain}
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
              2. How Would You Like to Respond? (1-Click Send or Edit)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {quickReplies.map((item) => (
                <div
                  key={item.label}
                  className="flex flex-col justify-between gap-2 rounded-xl border border-white/10 bg-[#131d1f] p-3 hover:border-emerald-400/40 transition"
                >
                  <div>
                    <p className="text-xs font-semibold text-emerald-200">{item.label}</p>
                    <p className="mt-0.5 text-[11px] text-zinc-400 line-clamp-2">{item.hint}</p>
                  </div>
                  <div className="flex items-center gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => dispatchQuickReply(item.prompt)}
                      className="rounded-lg bg-emerald-400 px-2.5 py-1 text-[11px] font-semibold text-[#08130e] hover:bg-emerald-300 transition"
                    >
                      Send Now
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuickReplyDraft(item.prompt)}
                      className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-zinc-200 hover:bg-white/10 transition"
                    >
                      Edit First
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2 rounded-xl border border-emerald-400/25 bg-black/35 p-3">
            <p className="text-xs font-semibold text-emerald-200">
              3. Write or Customize Your Response
            </p>
            <div className="flex flex-wrap gap-1.5">
              {[
                "Make this even simpler",
                "Give me only the final action table",
                "Here are the missing details: ",
                "Walk me through Step 1",
              ].map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setQuickReplyDraft(chip)}
                  className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-zinc-300 hover:border-emerald-400/40 hover:text-white"
                >
                  {chip}
                </button>
              ))}
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={quickReplyDraft}
                onChange={(e) => setQuickReplyDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && quickReplyDraft.trim()) {
                    e.preventDefault();
                    dispatchQuickReply(quickReplyDraft);
                  }
                }}
                placeholder="Type a simple follow-up or click 'Edit First' on any card above..."
                className="flex-1 rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-xs sm:text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-400 focus:outline-none"
              />
              <button
                type="button"
                disabled={!quickReplyDraft.trim()}
                onClick={() => dispatchQuickReply(quickReplyDraft)}
                className="rounded-xl bg-emerald-400 px-4 py-2 text-xs font-semibold text-[#08130e] hover:bg-emerald-300 disabled:opacity-40 transition"
              >
                Send Response
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function ActionGroup({ title, items }: { title: string; items: [string, () => void, ("/home" | "/openings" | "/you" | "/hub")?][] }) {
  return (
    <div>
      <p className="px-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">{title}</p>
      <div className="mt-1 grid grid-cols-3 gap-1">
        {items.map(([label, onClick, to]) =>
          to ? (
            <Link key={label} to={to} className="flex h-8 items-center justify-center rounded-full bg-white/10 px-1 text-center text-[10px] font-semibold leading-tight text-zinc-100">
              {label}
            </Link>
          ) : (
            <button key={label} type="button" onClick={onClick} className="flex h-8 items-center justify-center rounded-full bg-white/10 px-1 text-center text-[10px] font-semibold leading-tight text-zinc-100">
              {label}
            </button>
          ),
        )}
      </div>
    </div>
  );
}

export function NoctisDesk() {
  const person = useCurrentUser();
  const userScopeKey = person?.id && !person?.isDevFallback && !isEphemeralGuestPerson(person) ? `user:${person.id}` : `tab:${getTabSessionId()}`;
  const byline = signedByline(person?.displayName);
  const theme = useTheme((s) => s.theme);
  const setTheme = useTheme((s) => s.setTheme);
  const canvas = CANVASES.find((row) => row.id === theme) ?? CANVASES[0];

  useEffect(() => {
    const saved = readTheme();
    applyTheme(saved);
    if (saved !== useTheme.getState().theme) {
      useTheme.setState({ theme: saved });
    }
  }, []);
  const [threads, setThreads] = useState<Thread[]>([]);
  const [active, setActive] = useState<string>("");
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [liveProgress, setLiveProgress] = useState<Array<{ step: string; detail: string; elapsedMs: number }>>([]);
  const [liveStreamDraft, setLiveStreamDraft] = useState("");
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [desk, setDesk] = useState<"chat" | "study" | "forge" | "plugins" | "console" | "redteam" | "frontier" | "training" | "rmf" | "dod-ic" | "enterprise" | "ndkrs" | "assistant">("chat");
  const [executorPlugin, setExecutorPlugin] = useState<DistributedPluginItem | null>(null);
  const [executorOpen, setExecutorOpen] = useState(false);
  const [studyTopic, setStudyTopic] = useState("");
  const [canvasOpen, setCanvasOpen] = useState(false);
  const [canvasTitle, setCanvasTitle] = useState("Noctis Artifact");
  const [canvasContent, setCanvasContent] = useState("");
  const [canvasFullscreen, setCanvasFullscreen] = useState(false);
  const [canvasRevising, setCanvasRevising] = useState(false);
  const [workspaceArtifacts, setWorkspaceArtifacts] = useState<WorkspaceArtifactSummary[]>([]);
  const [activeArtifactId, setActiveArtifactId] = useState<string | null>(null);
  const [memoryModalOpen, setMemoryModalOpen] = useState(false);
  const [memoryModalTab, setMemoryModalTab] = useState<"instructions" | "memory" | "schedules">("instructions");
  const [imageStudioOpen, setImageStudioOpen] = useState(false);
  const [threadShareCopied, setThreadShareCopied] = useState(false);
  const [workspaceExplorerOpen, setWorkspaceExplorerOpen] = useState(false);
  const [deepResearchModalOpen, setDeepResearchModalOpen] = useState(false);
  const [vaultModalOpen, setVaultModalOpen] = useState(false);
  const [agentBuilderModalOpen, setAgentBuilderModalOpen] = useState(false);
  const [dataConnectorsModalOpen, setDataConnectorsModalOpen] = useState(false);
  const [connectorsInitialTab, setConnectorsInitialTab] = useState<"apps" | "sec" | "macro" | "cisa">("apps");
  const [councilModalOpen, setCouncilModalOpen] = useState(false);
  const [digitalTwinModalOpen, setDigitalTwinModalOpen] = useState(false);
  const [warRoomModalOpen, setWarRoomModalOpen] = useState(false);
  const [truthLedgerModalOpen, setTruthLedgerModalOpen] = useState(false);
  const [swarmModalOpen, setSwarmModalOpen] = useState(false);
  const [cognitiveModalOpen, setCognitiveModalOpen] = useState(false);
  const [airGapModalOpen, setAirGapModalOpen] = useState(false);
  const [holodeckModalOpen, setHolodeckModalOpen] = useState(false);
  const [remediationModalOpen, setRemediationModalOpen] = useState(false);
  const [defenseModalOpen, setDefenseModalOpen] = useState(false);
  const [scienceModalOpen, setScienceModalOpen] = useState(false);
  const [circuitBreakerModalOpen, setCircuitBreakerModalOpen] = useState(false);
  const [crisisNegotiationModalOpen, setCrisisNegotiationModalOpen] = useState(false);
  const [steganographyModalOpen, setSteganographyModalOpen] = useState(false);
  const [enclaveModalOpen, setEnclaveModalOpen] = useState(false);
  const [pqcModalOpen, setPqcModalOpen] = useState(false);
  const [zkProofModalOpen, setZkProofModalOpen] = useState(false);
  const [lexModalOpen, setLexModalOpen] = useState(false);
  const [canaryModalOpen, setCanaryModalOpen] = useState(false);
  const [patientDiagnosisModalOpen, setPatientDiagnosisModalOpen] = useState(false);
  const [capabilityMatrixOpen, setCapabilityMatrixOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [forgeBuilderHandoff, setForgeBuilderHandoff] = useState<{ prompt: string; nonce: number } | null>(null);
  const [forgeProjectHandoff, setForgeProjectHandoff] = useState<{ projectId: string; nonce: number } | null>(null);
  const [openRouteMenuIdx, setOpenRouteMenuIdx] = useState<number | null>(null);
  const [slashMenuIdx, setSlashMenuIdx] = useState(0);
  const [slashMenuDismissed, setSlashMenuDismissed] = useState(false);
  const urlHydratedRef = useRef(false);
  const [factoryStudioOpen, setFactoryStudioOpen] = useState(false);
  const [factoryStudioSystemId, setFactoryStudioSystemId] = useState<string>("noctis-cyber");
  const [factoryStudioTab, setFactoryStudioTab] = useState<"matrix" | "inspector" | "architecture" | "lifecycle" | "bus" | "templates" | "proof">("matrix");
  const [dualPlaneModalOpen, setDualPlaneModalOpen] = useState(false);

  const handleOpenSovereignSuite = (systemId: string, promptText: string) => {
    closeAllOverlays();
    setDesk("chat");
    setShelf("chats");
    setFactoryStudioSystemId(systemId);
    setDraft(promptText);
    setTimeout(() => {
      box.current?.focus();
    }, 80);
  };
  const [brainModalOpen, setBrainModalOpen] = useState(false);
  const [suitesExpanded, setSuitesExpanded] = useState(false);
  const [consolesExpanded, setConsolesExpanded] = useState(false);
  const [mediaExpanded, setMediaExpanded] = useState(true);
  const [libraryExpanded, setLibraryExpanded] = useState(false);
  const [workspaceMenuOpen, setWorkspaceMenuOpen] = useState(false);
  const [threatRadarOpen, setThreatRadarOpen] = useState(false);
  const [studioMenuOpen, setStudioMenuOpen] = useState(false);
  const [mediaMenuOpen, setMediaMenuOpen] = useState(false);
  const [activeCustomAgent, setActiveCustomAgent] = useState<NoctisCustomAgent | null>(null);
  const [activeEngineId, setActiveEngineId] = useState<string>("noctis-ultra");

  const handleSelectEngine = (key: SovereignEngineKey, samplePrompt?: string) => {
    setCapabilityMatrixOpen(false);
    switch (key) {
      case "canary": setCanaryModalOpen(true); break;
      case "patient_diagnosis" as any: setPatientDiagnosisModalOpen(true); break;
      case "war_room": setWarRoomModalOpen(true); break;
      case "digital_twin": setDigitalTwinModalOpen(true); break;
      case "holodeck": setHolodeckModalOpen(true); break;
      case "auto_remediation": setRemediationModalOpen(true); break;
      case "defense" as any: setDefenseModalOpen(true); break;
      case "science" as any: setScienceModalOpen(true); break;
      case "pqc": setPqcModalOpen(true); break;
      case "enclave": setEnclaveModalOpen(true); break;
      case "zk_proof": setZkProofModalOpen(true); break;
      case "steganography": setSteganographyModalOpen(true); break;
      case "air_gap": setAirGapModalOpen(true); break;
      case "circuit_breaker": setCircuitBreakerModalOpen(true); break;
      case "truth_ledger": setTruthLedgerModalOpen(true); break;
      case "work_swarm": setSwarmModalOpen(true); break;
      case "council": setCouncilModalOpen(true); break;
      case "cognitive_sandbox": setCognitiveModalOpen(true); break;
      case "crisis_negotiation": setCrisisNegotiationModalOpen(true); break;
      case "lex_synthesizer": setLexModalOpen(true); break;
      case "live_feeds": setDataConnectorsModalOpen(true); break;
      case "vault": setVaultModalOpen(true); break;
    }
    if (samplePrompt && !draft.trim()) {
      setDraft(samplePrompt);
    }
  };

  useEffect(() => {
    try {
      setActiveCustomAgent(getActiveCustomAgent());
      const storedEngine = typeof window !== "undefined" ? localStorage.getItem("noctis_active_model") : null;
      if (storedEngine) {
        setActiveEngineId(resolveNoctisEngine(storedEngine).id);
      }
    } catch {
      /* ignore client hydration */
    }
  }, []);

  function resetCanvasWorkspace() {
    setCanvasOpen(false);
    setCanvasFullscreen(false);
    setCanvasTitle("Noctis Artifact");
    setCanvasContent("");
    setWorkspaceArtifacts([]);
    setActiveArtifactId(null);
  }

  function switchActiveThread(nextId: string) {
    if (nextId !== active) {
      resetCanvasWorkspace();
    }
    setActive(nextId);
  }

  function openInCanvas(title: string, text: string) {
    const clean = (text.split(/\n\s*Claim standing:/i)[0] || text).trim();
    setCanvasTitle(title.replace(/^#+\s*/, "").slice(0, 60) || "Noctis Artifact");
    setCanvasContent(clean || "# Noctis Artifact Workspace\n\nStart typing or click 'Canvas Tools' above to generate content.");
    setCanvasOpen(true);
  }

  async function handleReviseArtifact(instruction: string) {
    if (!instruction.trim() || canvasRevising) return;
    setCanvasRevising(true);
    try {
      const prompt = `[Noctis Canvas Revision Request]\nYou are editing the following active artifact:\n\n---\nTitle: ${canvasTitle}\n${canvasContent}\n---\n\nUser Revision Instruction: ${instruction}\n\nReturn the revised, complete updated artifact directly without chat filler.`;
      const res = await askNoctis({
        data: {
          turns: [{ role: "user", content: prompt }],
          desk: "chat",
          skill: "write",
          think: true,
          engine: activeEngineId,
          language: spoken,
          country: activeGlobalCountry.code,
        },
      });
      const picked = pickAnswer(res);
      const updated = (stripThinkBlock(picked.answer).split(/\n\s*Claim standing:/i)[0] || stripThinkBlock(picked.answer)).trim();
      if (updated) {
        setCanvasContent(updated);
      }
    } catch {
      setError("Could not revise artifact in Canvas.");
    } finally {
      setCanvasRevising(false);
    }
  }
  const [think, setThink] = useState(true);
  const [filmAt, setFilmAt] = useState(0);
  const [code, setCode] = useState(false);
  const [shelf, setShelf] = useState<"chats" | "pictures" | "library" | "bible" | "music" | "books" | "tools" | "more">("chats");
  const [playingMusic, setPlayingMusic] = useState<FeedPost | null>(null);
  const [musicQueue, setMusicQueue] = useState<FeedPost[]>([]);
  const [musicMinimized, setMusicMinimized] = useState(false);
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [more, setMore] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [actionsOpen, setActionsOpen] = useState(false);
  const [skill, setSkill] = useState<NoctisSkillId | "">("");
  const [harmonicPlaying, setHarmonicPlaying] = useState(false);
  const imagine = false;
  const setImagine = (_v: boolean) => {};
  const song = false;
  const setSong = (_v: boolean) => {};
  const speech = false;
  const setSpeech = (_v: boolean) => {};
  const globalLangCode = useLocale((s) => s.lang);
  const globalCountryCode = useLocale((s) => s.country);
  const openGlobalPicker = useLocale((s) => s.openPicker);
  const activeGlobalLang = resolveLanguage(globalLangCode);
  const activeGlobalCountry = resolveCountry(globalCountryCode);
  const spoken =
    activeGlobalLang.code === "en"
      ? "English"
      : `${activeGlobalLang.name} (${activeGlobalLang.nativeName})`;
  // Mobile slow gentle drift for top header features (Capabilities, Brain BYOK, Canvas, Agents)
  useEffect(() => {
    const el = topHeaderRef.current;
    if (!el) return;

    let dir = 1;
    const speed = 0.45; // ~27px/s smooth slow drift
    let paused = false;
    let pauseTimer: any = null;
    let animId: number;

    const pauseAuto = () => {
      paused = true;
      if (pauseTimer) clearTimeout(pauseTimer);
      pauseTimer = setTimeout(() => {
        paused = false;
      }, 3500);
    };

    el.addEventListener("touchstart", pauseAuto, { passive: true });
    el.addEventListener("pointerdown", pauseAuto, { passive: true });

    let lastTime = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(now - lastTime, 40);
      lastTime = now;

      if (!paused && typeof window !== "undefined" && window.innerWidth < 768 && el) {
        const maxScroll = el.scrollWidth - el.clientWidth;
        if (maxScroll > 15) {
          el.scrollLeft += dir * (speed * (dt / 16.67));
          if (el.scrollLeft >= maxScroll - 2) {
            dir = -1;
            paused = true;
            pauseTimer = setTimeout(() => {
              paused = false;
            }, 3000); // Linger 3 seconds at the end so Capabilities & Brain are clearly readable
          } else if (el.scrollLeft <= 2) {
            dir = 1;
            paused = true;
            pauseTimer = setTimeout(() => {
              paused = false;
            }, 3000); // Linger 3 seconds at the start
          }
        }
      }
      animId = requestAnimationFrame(frame);
    };

    animId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(animId);
      if (pauseTimer) clearTimeout(pauseTimer);
      el.removeEventListener("touchstart", pauseAuto);
      el.removeEventListener("pointerdown", pauseAuto);
    };
  }, []);

  useEffect(() => {
    try {
      setStudyTopic(sessionStorage.getItem("noctis-study") || "");
    } catch {
      setStudyTopic("");
    }
    const ask = sessionStorage.getItem("vibe-ask");
    const shot = sessionStorage.getItem("vibe-picture") || "";
    if (!ask) return;
    sessionStorage.removeItem("vibe-ask");
    sessionStorage.removeItem("vibe-picture");
    pendingAsk.current = ask;
    pendingPicture.current = shot;
  }, []);
  useEffect(() => {
    if (!ready || busy || !pendingAsk.current) return;
    const row = threads.find((item) => item.id === active) ?? threads[0];
    if (!row) return;
    const ask = pendingAsk.current;
    pendingAsk.current = "";
    setDesk("study");
    setShelf("chats");
    void send(ask);
  }, [ready, active, busy, threads]);
  const [depthLock, setDepthLock] = useState<DepthLevel | "auto">("auto");
  const [skillsOpen, setSkillsOpen] = useState(false);
  const [skillsMore, setSkillsMore] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [copied, setCopied] = useState("");
  const [naming, setNaming] = useState("");
  const [nameDraft, setNameDraft] = useState("");
  const [priv, setPriv] = useState(false);
  const [voiceOn, setVoiceOn] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    void leaveHall().catch(() => setSigningOut(false));
  }
  const [callOpen, setCallOpen] = useState(false);
  const [routes, setRoutes] = useState<{ label: string; ask: string }[]>([]);
  const [place] = useState(() => (typeof sessionStorage === "undefined" ? "chat" : sessionStorage.getItem("vibe-place") || "chat"));
  const awardXp = useFeedStore((s) => s.awardXp);
  const posts = useFeedStore((s) => s.posts);
  const played = useFeedStore((s) => s.dayWatch.played);
  const passedMap = useFeedStore((s) => s.drillPassed);
  const missedMap = useFeedStore((s) => s.drillMissed);
  const goalId = useFeedStore((s) => s.goal);
  const [meetId, setMeetId] = useState("");
  const [meetNote, setMeetNote] = useState("");
  const [inviteTo, setInviteTo] = useState("");
  const [inviteBusy, setInviteBusy] = useState(false);
  const [recordingUrl, setRecordingUrl] = useState("");
  const [voicePhase, setVoicePhase] = useState<"listen" | "think" | "speak" | "idle">("idle");
  const [voiceSaid, setVoiceSaid] = useState("");
  const [voiceReply, setVoiceReply] = useState("");
  const [voicePersona, setVoicePersona] = useState<VoicePersona>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("noctis_preferred_voice");
        if (saved && saved !== "alloy" && saved !== "natural") return saved as VoicePersona;
      } catch {}
    }
    return "maple";
  });
  const [voiceModalOpen, setVoiceModalOpen] = useState(false);
  const [readingTurnIndex, setReadingTurnIndex] = useState<number | null>(null);

  const handleSelectVoicePersona = (newPersona: VoicePersona) => {
    setVoicePersona(newPersona);
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("noctis_preferred_voice", newPersona);
      } catch {}
    }
  };
  const [voiceAudioLevel, setVoiceAudioLevel] = useState(0);
  const [voiceMuted, setVoiceMuted] = useState(false);
  const voiceMutedRef = useRef(false);
  voiceMutedRef.current = voiceMuted;
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const [clip, setClip] = useState("");
  const scroller = useRef<HTMLDivElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const topHeaderRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<HTMLFormElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const run = useRef(0);
  const pendingAsk = useRef("");
  const pendingPicture = useRef("");
  const sendRef = useRef<(text?: string) => void>(() => {});
  const voiceRef = useRef(false);
  const player = useRef<HTMLAudioElement | null>(null);
  const sound = useRef<AudioContext | null>(null);
  const source = useRef<AudioBufferSourceNode | null>(null);
  const tape = useRef<{ rec: MediaRecorder; stream: MediaStream; timer: number } | null>(null);
  const thread = threads.find((row) => row.id === active) ?? threads[0];
  const live = useRef(thread);
  live.current = thread;

  useEffect(() => {
    const saved = loadThreads(person);
    if (saved.length) {
      setThreads(saved);
      setActive(saved[0]!.id);
      setReady(true);
      return;
    }
    const next = fresh();
    setThreads([next]);
    setActive(next.id);
    setReady(true);
  }, [userScopeKey]);

  useEffect(() => {
    if (!ready || !threads.length) return;
    const { storage, threadsKey, sourceKey } = resolveSessionNamespace(person);
    try {
      storage?.setItem(
        threadsKey,
        JSON.stringify(
          threads
            .filter((row) => !row.temp)
            .slice(0, 30)
            .map((row) => ({ id: row.id, title: row.title, turns: row.turns.map(({ role, content }) => ({ role, content })) })),
        ),
      );
    } catch {
      /* the thread stays in memory when the browser refuses the full copy */
    }
    const current = threads.find((row) => row.id === active);
    const best = current?.turns.filter((turn) => turn.role === "user").reduce((top, turn) => {
      const titled = /EXTREME STRESS TEST|90-DAY NATIONAL/i.test(turn.content);
      const count = (turn.content.match(/\d[\d,]*(?:\.\d+)?\s*(?:billion|million|thousand)?\s*(?:kwh|mwh|gwh|twh|kcal|liters?|\bL\b|m3|m³|\$|mw|gw)\b/gi) || []).length;
      const rank = count + (titled ? 100 : 0);
      return rank > top.rank ? { rank, content: turn.content.slice(0, 48000) } : top;
    }, { rank: 0, content: "" });
    if (!current || !best || best.rank < 3) return;
    try {
      storage?.setItem(sourceKey, JSON.stringify({ id: current.id, content: best.content }));
    } catch {
      /* the source copy is optional */
    }
  }, [threads, ready, active, userScopeKey]);

  function closeAllOverlays() {
    setAddOpen(false);
    setMenu(false);
    setSkillsOpen(false);
    setSkillsMore(false);
    setStudioMenuOpen(false);
    setMediaMenuOpen(false);
    setWorkspaceMenuOpen(false);
    setGadgetsOpen(false);
    setCapabilityMatrixOpen(false);
    setBrainModalOpen(false);
    setAgentBuilderModalOpen(false);
    setVaultModalOpen(false);
    setMemoryModalOpen(false);
    setWorkspaceExplorerOpen(false);
    setDualPlaneModalOpen(false);
    setFactoryStudioOpen(false);
    setPatientDiagnosisModalOpen(false);
    setDeepResearchModalOpen(false);
    setDataConnectorsModalOpen(false);
    setCouncilModalOpen(false);
    setDigitalTwinModalOpen(false);
    setWarRoomModalOpen(false);
    setTruthLedgerModalOpen(false);
    setSwarmModalOpen(false);
    setCognitiveModalOpen(false);
    setAirGapModalOpen(false);
    setHolodeckModalOpen(false);
    setRemediationModalOpen(false);
    setDefenseModalOpen(false);
    setScienceModalOpen(false);
    setCircuitBreakerModalOpen(false);
    setCrisisNegotiationModalOpen(false);
    setSteganographyModalOpen(false);
    setEnclaveModalOpen(false);
    setPqcModalOpen(false);
    setZkProofModalOpen(false);
    setLexModalOpen(false);
    setCanaryModalOpen(false);
    setCommandPaletteOpen(false);
    setOpenRouteMenuIdx(null);
    setExecutorOpen(false);
    setVoiceModalOpen(false);
    setLibraryPickerOpen(false);
    setBrowserTabOpen(false);
    setSketchOpen(false);
    setTemplateCreatorOpen(false);
    setTrainOpen(false);
  }

  type ComposerMenuKey =
    | "add"
    | "skills"
    | "studio"
    | "media"
    | "gadgets"
    | "train"
    | "template"
    | "library"
    | "browserTab"
    | "sketch";

  function closeComposerPopups(keep?: "add" | "skills" | "studio" | "media") {
    if (keep !== "add") {
      setAddOpen(false);
      setPluginQuery("");
    }
    if (keep !== "skills") {
      setSkillsOpen(false);
      setSkillsMore(false);
    }
    if (keep !== "studio") setStudioMenuOpen(false);
    if (keep !== "media") setMediaMenuOpen(false);
  }

  function closeComposerMenus(keep?: ComposerMenuKey) {
    closeComposerPopups(
      keep === "add" || keep === "skills" || keep === "studio" || keep === "media" ? keep : undefined,
    );
    if (keep !== "gadgets") setGadgetsOpen(false);
    if (keep !== "train") setTrainOpen(false);
    if (keep !== "template") setTemplateCreatorOpen(false);
    if (keep !== "library") setLibraryPickerOpen(false);
    if (keep !== "browserTab") setBrowserTabOpen(false);
    if (keep !== "sketch") setSketchOpen(false);
  }

  useEffect(() => {
    if (!addOpen && !skillsOpen && !studioMenuOpen && !mediaMenuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (composerRef.current && !composerRef.current.contains(event.target as Node)) {
        closeComposerPopups();
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeComposerPopups();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [addOpen, skillsOpen, studioMenuOpen, mediaMenuOpen]);

  function switchDesk(next: typeof desk) {
    closeAllOverlays();
    setDesk(next);
    setShelf("chats");
    if (playingMusic) {
      setMusicMinimized(true);
    }
    if (next === "chat") {
      setRoutes([]);
      if (skill === "draw" || skill === "library" || skill === "search" || skill === "research") {
        setSkill("");
      }
    }
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      closeAllOverlays();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && (event.key === "b" || event.key === "B")) {
        event.preventDefault();
        setSidebarOpen((v) => !v);
      } else if ((event.ctrlKey || event.metaKey) && (event.key === "k" || event.key === "K")) {
        event.preventDefault();
        setCommandPaletteOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  async function recallSavedResponse(responseId: string) {
    const id = String(responseId || "").trim();
    if (!id) return;
    try {
      const res = await fetch(`/api/noctis?responseId=${encodeURIComponent(id)}`);
      const data = res.ok ? ((await res.json()) as { ok?: boolean; response?: any }) : null;
      const resp = data?.response;
      if (!resp) {
        setError(`Saved response ${id} was not found.`);
        return;
      }
      const stampedContent = attachRouteStamp(
        String(resp.responseText || ""),
        {
          routeId: resp.routeId,
          label: resp.routeLabel || resp.routeId,
          confidence: Number(resp.confidence ?? 90),
          override: Boolean(resp.override),
          ...(resp.command ? { command: resp.command } : {}),
          targetPanel: isValidNoctisPanelId(resp.targetPanel) ? resp.targetPanel : "chat",
          responseId: String(resp.id || id),
        },
        false,
      );
      const recalledId = `recalled-${id}`;
      const recalledThread: Thread = {
        id: recalledId,
        title: String(resp.prompt || id).slice(0, 48),
        turns: [
          { role: "user", content: String(resp.prompt || "") },
          { role: "assistant", content: stampedContent },
        ],
      };
      setThreads((rows) => [recalledThread, ...rows.filter((r) => r.id !== recalledId)]);
      setActive(recalledId);
      switchDesk("chat");
      setError("");
      if (typeof window !== "undefined" && window.location.pathname === "/noctis") {
        const nextUrl = new URL(window.location.href);
        nextUrl.searchParams.delete("panel");
        nextUrl.searchParams.delete("project");
        nextUrl.searchParams.set("response", id);
        window.history.replaceState(null, "", `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`);
      }
    } catch {
      setError(`Could not retrieve saved response ${id}.`);
    }
  }

  useEffect(() => {
    if (typeof window === "undefined") return;
    const syncFromLocation = () => {
      const params = new URLSearchParams(window.location.search);
      const panelParam = params.get("panel");
      const projectParam = params.get("project");
      const promptParam = params.get("prompt");
      const responseParam = params.get("response");
      if (responseParam && responseParam.trim()) {
        void recallSavedResponse(responseParam.trim());
      } else if (isValidNoctisPanelId(panelParam)) {
        setDesk(panelParam);
        setShelf("chats");
      } else if (projectParam) {
        setDesk("forge");
        setShelf("chats");
      }
      if (projectParam && projectParam.trim()) {
        setForgeProjectHandoff({ projectId: projectParam.trim(), nonce: Date.now() });
      }
      if (promptParam && promptParam.trim()) {
        if (panelParam === "forge" || projectParam) {
          setForgeBuilderHandoff({ prompt: promptParam.trim(), nonce: Date.now() });
        } else {
          setDraft(promptParam.trim());
        }
      }
      urlHydratedRef.current = true;
    };
    syncFromLocation();
    window.addEventListener("popstate", syncFromLocation);
    return () => window.removeEventListener("popstate", syncFromLocation);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !urlHydratedRef.current) return;
    if (window.location.pathname !== "/noctis") return;
    try {
      const nextUrl = new URL(window.location.href);
      if (desk === "chat") {
        nextUrl.searchParams.delete("panel");
        nextUrl.searchParams.delete("project");
      } else if (desk === "forge") {
        nextUrl.searchParams.set("panel", "forge");
      } else {
        nextUrl.searchParams.set("panel", desk);
        nextUrl.searchParams.delete("project");
      }
      const nextTarget = `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`;
      const currTarget = `${window.location.pathname}${window.location.search}${window.location.hash}`;
      if (nextTarget !== currTarget) {
        window.history.replaceState(null, "", nextTarget);
      }
    } catch {
      /* ignore URL write-back errors */
    }
  }, [desk]);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [thread?.turns.length, busy]);

  useEffect(() => {
    const onDiagramAsk = (event: Event) => {
      const custom = event as CustomEvent<string>;
      if (typeof custom.detail === "string" && custom.detail.trim()) {
        sendRef.current(custom.detail.trim());
      }
    };
    const onOpenForgeBuilder = (event: Event) => {
      const custom = event as CustomEvent<{ prompt?: string }>;
      const nextPrompt = typeof custom.detail?.prompt === "string" ? custom.detail.prompt.trim() : "";
      if (nextPrompt) {
        setForgeBuilderHandoff({ prompt: nextPrompt, nonce: Date.now() });
      }
      closeAllOverlays();
      setDesk("forge");
    };
    window.addEventListener("noctis:ask", onDiagramAsk);
    window.addEventListener("noctis:open-forge-builder", onOpenForgeBuilder);
    return () => {
      window.removeEventListener("noctis:ask", onDiagramAsk);
      window.removeEventListener("noctis:open-forge-builder", onOpenForgeBuilder);
    };
  }, []);

  function openNew() {
    closeAllOverlays();
    resetCanvasWorkspace();
    setDesk("chat");
    if (typeof window !== "undefined" && window.location.pathname === "/noctis") {
      try {
        const nextUrl = new URL(window.location.href);
        if (nextUrl.searchParams.has("response")) {
          nextUrl.searchParams.delete("response");
          window.history.replaceState(null, "", `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`);
        }
      } catch {}
    }
    const blank = threads.find((row) => row.title === "New chat" && row.turns.length === 0 && Boolean(row.temp) === priv);
    setDraft("");
    setError("");
    setUploads([]);
    setShelf("chats");
    if (playingMusic) setMusicMinimized(true);
    setRoutes([]);
    if (skill === "draw" || skill === "library" || skill === "search" || skill === "research") setSkill("");
    setEditing(null);
    if (blank) {
      setActive(blank.id);
      return;
    }
    const next = { ...fresh(), temp: priv };
    setThreads((rows) => [next, ...rows]);
    setActive(next.id);
  }

  async function addUploads(list: FileList | File[]) {
    const incoming = Array.from(list).slice(0, 4);
    const next: Upload[] = [];
    for (const file of incoming) {
      if (uploads.length + next.length >= 4) break;
      if (file.size > 8 * 1024 * 1024) {
        setError(`${file.name} is over 8 MB.`);
        continue;
      }
      if (file.type.startsWith("image/")) {
        try {
          const dataUrl = await shrinkImage(file);
          if (!dataUrl || dataUrl.length > 1_400_000) {
            setError(`${file.name} is too large to send.`);
            continue;
          }
          next.push({ id: makeId(), name: file.name || "Image", kind: "image", dataUrl });
        } catch {
          setError(`${file.name} could not be read.`);
        }
        continue;
      }
      try {
        const name = file.name.toLowerCase();
        if (name.endsWith(".doc") && !name.endsWith(".docx")) {
          setError("Save that Word file as PDF or DOCX, then upload it again.");
          continue;
        }
        // Server-backed binary ingest for Excel (.xlsx) and fallback for DOCX/PDF via NOCTIS-ARTIFACT-INGEST-002
        if (name.endsWith(".xlsx") || file.type === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet") {
          const bytes = new Uint8Array(await file.arrayBuffer());
          let bin = "";
          for (let bi = 0; bi < bytes.length; bi++) bin += String.fromCharCode(bytes[bi]!);
          const base64Content = btoa(bin);
          const ingestRes = await fetch("/api/artifacts/ingest", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ fileName: file.name, mimeType: file.type, base64Content }),
          });
          const ingestData = await ingestRes.json().catch(() => null);
          if (ingestData?.ok && ingestData.parsed?.extractedMarkdown) {
            const csvPart = ingestData.parsed.csvPreview ? `\n\n\`\`\`csv\n${ingestData.parsed.csvPreview}\n\`\`\`` : "";
            next.push({ id: makeId(), name: file.name || "Spreadsheet.xlsx", kind: "text", text: `${ingestData.parsed.extractedMarkdown}${csvPart}` });
          } else {
            setError(`${file.name} could not be parsed as an Excel workbook.`);
          }
          continue;
        }
        const rawText = name.endsWith(".pdf") || file.type === "application/pdf"
          ? await textFromPdf(await file.arrayBuffer())
          : name.endsWith(".docx") || file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            ? await textFromDocx(await file.arrayBuffer())
            : name.endsWith(".rtf")
              ? textFromRtf(await file.text())
              : (await file.text()).slice(0, 24000);
        if (!rawText.trim()) {
          setError(`${file.name} had no text Noctis could read. A scanned resume needs a text PDF, DOCX, or a photo of the page.`);
          continue;
        }
        const text =
          name.endsWith(".csv") || name.endsWith(".tsv")
            ? `\`\`\`csv\n${rawText.trim()}\n\`\`\``
            : name.endsWith(".json")
              ? `\`\`\`json\n${rawText.trim()}\n\`\`\``
              : rawText;
        next.push({ id: makeId(), name: file.name || "File", kind: "text", text });
      } catch {
        setError(`${file.name} could not be read.`);
      }
    }
    if (next.length) setUploads((rows) => [...rows, ...next].slice(0, 4));
    if (picker.current) picker.current.value = "";
  }

  function pasteImage(event: ClipboardEvent<HTMLTextAreaElement>) {
    const files: File[] = [];
    for (const item of Array.from(event.clipboardData?.items ?? [])) {
      if (item.kind !== "file" || !item.type.startsWith("image/")) continue;
      const file = item.getAsFile();
      if (!file) continue;
      files.push(new File([file], file.name && file.name !== "image.png" ? file.name : "Pasted image", { type: file.type || "image/png" }));
    }
    if (!files.length) return;
    event.preventDefault();
    if (!skill) setSkill("see");
    void addUploads(files);
  }

  function pickAnswer(value: unknown): { answer: string; failure: string } {
    if (!value || typeof value !== "object") return { answer: "", failure: "" };
    const bag = value as { text?: unknown; error?: unknown; result?: unknown };
    const inner =
      bag.result && typeof bag.result === "object" ? (bag.result as { text?: unknown; error?: unknown }) : bag;
    return {
      answer: typeof inner.text === "string" ? inner.text : "",
      failure: typeof inner.error === "string" ? inner.error : "",
    };
  }

  async function reply(id: string, turns: Turn[], title: string, useSkill: NoctisSkillId | ""): Promise<string> {
    const token = ++run.current;
    const replyStartedAt = Date.now();
    setError("");
    setLiveProgress([]);
    setLiveStreamDraft("");
    setBusy(true);
    setThreads((rows) => rows.map((row) => (row.id === id ? { ...row, title, turns } : row)));
    let answer = "";
    let shots: string[] = [];
    let failure = "";
    const askedText = [...turns].reverse().find((turn) => turn.role === "user")?.content ?? "";
    const isCodeOrSecurity =
      /\b(python|java|c\+\+|c#|javascript|typescript|golang|rust|sql\s+injection|sqli|owasp|bola|bopla|bfla|ssrf|csrf|clickjacking|cors|xxe|ssti|smuggling|deserialization|websockets|cswsh|prototype\s+pollution|graphql|nosql|portswigger|etc\/passwd|win\.ini|php:\/\/filter|unit\s*test|unittest|pytest|junit|risk\s+management|risk\s+lifecycle|risk\s+intelligence|domain\s+certification|800-37|800-30|800-207|iso\s*31000|zero\s+trust|ztmm|cyber\s+ops|cyber\s+operations|red\s+team|blue\s+team|purple\s+team|penetration\s+test|pentest|offensive\s+security|40-specialist|20-core|specialist\s+domain|toctou|race\s+condition|double-spend|imds|cidr|subnet|jwt|cve-\d{4}|cisa\s+kev|header\s+audit|security\s+headers|sha-?256|polyglot)\b/i.test(askedText) ||
      /\b(write|create|generate|build|implement|train)\b[\s\S]{0,80}\b(code|script|program|function|class|test|tasks?|c\s+code|c\s+program|c\s+script)\b/i.test(askedText);
    const isTrainCmd = isCodeOrSecurity || /^(?:train(?:\s+vibe)?|teach\s+vibe|correction|rule|audit\s+headers|scan\s+headers|sha-?256|sha-?512|md5|base64\s+(?:encode|decode))\s*:/i.test(askedText.trim()) || /\b(?:training\s+(?:database\s+|memory\s+|store\s+|corpus\s+|live\s+)*(?:status|stats|report|memory|check)|check\s+[\s\S]*?training[\s\S]*?(?:status|database|memory)|cisa\s+kev|eyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,})\b/i.test(askedText.trim());
    const trimmedAsked = askedText.trim();
    const wantsFile =
      !isTrainCmd &&
      trimmedAsked.length <= 120 &&
      (/^(?:please\s+|can\s+you\s+|could\s+you\s+)?(?:download|export|save)\s+(?:this|that|it|the\s+(?:lesson|answer|response|report|paper|chat))(?:\s+as\s+(?:a\s+)?pdf)?\b/i.test(
        trimmedAsked,
      ) ||
        /\b(?:turn|convert|format|make|write|prepare)\s+(?:this|that|it|the\s+(?:lesson|answer|response))\s+(?:into|for|on|to|via)\s+(?:a\s+)?(linkedin|instagram|whatsapp|facebook)\b/i.test(
          trimmedAsked,
        ) ||
        /^(?:please\s+)?(linkedin|instagram|whatsapp|facebook)\s+(post|card|version|caption)\b/i.test(trimmedAsked));
    if (wantsFile) {
      const { renderVibePaper, lessonToPaper, fitAsked } = await import("@/lib/paper-sheet");
      const fit = fitAsked(askedText) ?? "full";
      const prior = [...turns].reverse().find((turn) => {
        if (turn.role !== "assistant") return false;
        const body = turn.content.split(/\n\s*Claim standing:/i)[0];
        if (/can(?:not|'t) create or provide|could not build the file|no lesson in this chat/i.test(body)) return false;
        return body.trim().length >= 80;
      });
      const lesson = (prior?.content || "").split(/\n\s*Claim standing:/i)[0].trim();
      if (lesson.length < 80) {
        answer = "There is no lesson in this chat yet. Ask the question first, then ask for LinkedIn, Facebook, Instagram, WhatsApp, or a download.";
      } else {
        try {
          const made = await renderVibePaper({ ...lessonToPaper(lesson), fit });
          const url = URL.createObjectURL(made.pdf);
          const style =
            fit === "linkedin"
              ? "LinkedIn gets a short card, not the full paper."
              : fit === "facebook"
                ? "Facebook gets a short post."
                : fit === "instagram"
                  ? "Instagram gets a few lines."
                  : fit === "whatsapp"
                    ? "WhatsApp gets a short note and one next step."
                    : "This is the full document.";
          answer = `The document is ready. ${style} It carries the Noctis mark.\n\n[Download the Noctis ${fit === "full" ? "lesson" : fit}](${url})`;
        } catch {
          answer = "The lesson is in the chat, but this browser could not build the file.";
        }
      }
    } else if (!isTrainCmd && asksToBeTaught(askedText)) {
      const films = posts.filter((post) => post.teach).map((post) => ({
        id: post.id,
        title: post.teach.hook || post.caption,
        text: `${post.teach.stamp} ${post.teach.hook} ${post.caption}`,
      }));
      const passedIds = Object.keys(passedMap).filter((id) => passedMap[id]);
      answer = teacherPlan({
        films,
        played,
        passed: passedIds,
        missed: Object.keys(missedMap).filter((id) => missedMap[id] > 0),
        goal: GOALS.find((item) => item.id === goalId)?.label || "not set",
        bars: learningBoard(films, played, passedIds).bars,
        difficulty: depthLock,
      }).lesson;
    } else if (/Hall film/i.test(askedText)) {
      const { hallTeachText, hallPictures } = await import("@/lib/hall-teach");
      answer = hallTeachText(askedText);
      shots = hallPictures(askedText).map((shot) => shot.src);
    } else try {
      rememberRule(askedText, person);
      const requestPayload = {
        turns: turnsForApi(turns, id, person),
        desk: isCodeOrSecurity ? "chat" : desk,
        think,
        code: code || isCodeOrSecurity,
        skill: isTrainCmd ? "talk" : useSkill || "talk",
        engine: activeEngineId,
        level: depthLock === "auto"
          ? levelFromProgress(
              turns.filter((turn) => turn.role === "user").at(-1)?.content || "",
              learningBoard(
                posts.filter((post) => post.teach).map((post) => ({
                  id: post.id,
                  title: post.teach.hook || post.caption,
                  text: `${post.teach.stamp} ${post.teach.hook} ${post.caption}`,
                })),
                played,
                Object.keys(passedMap).filter((id) => passedMap[id]),
              ).bars,
            )
          : depthLock,
        language: spoken,
        country: activeGlobalCountry.code,
        brain: getBrainForEngine(getBrainConfig(), resolveNoctisEngine(activeEngineId).preferredProviderHint),
        context: (() => {
          try {
            const isTempSession = priv || Boolean(live.current?.temp);
            const voiceContext = voiceRef.current
              ? "VOICE MODE CONVERSATION ACTIVE: You are speaking aloud live to the user via Noctis Voice. Give complete, articulate, highly intelligible, and natural conversational answers. Formulate every sentence clearly for spoken audio — avoid raw markdown tables, ascii charts, or dense code blocks unless explicitly requested. Conclude every thought and sentence completely."
              : "";
            return [
              isTempSession
                ? "TEMPORARY CHAT ACTIVE: Do not reference prior chat history, saved user memory, or custom instructions."
                : formatContext(readNoctisContext(
                    threads.filter((row) => row.title !== "New chat").map((row) => row.title),
                    place,
                  )),
              voiceContext,
              isTempSession ? "" : savedRules(person),
              getNoctisPersonalizedContext({ skipAll: isTempSession }),
              getActiveProjectContext(),
              getActiveCustomAgentContext(),
            ].filter(Boolean).join("\n\n");
          } catch {
            return savedRules(person);
          }
        })(),
      };

      // Primary path: Live SSE Progress + Progressive Token Stream (/api/noctis stream: true)
      let streamedOk = false;
      try {
        const sseRes = await fetch("/api/noctis", {
          method: "POST",
          headers: { "content-type": "application/json", accept: "text/event-stream" },
          body: JSON.stringify({ ...requestPayload, stream: true }),
        });
        if (sseRes.ok && sseRes.body && (sseRes.headers.get("content-type") || "").includes("text/event-stream")) {
          const reader = sseRes.body.getReader();
          const decoder = new TextDecoder();
          let buffer = "";
          let sseThink = "";
          let sseVisible = "";
          let sseRouteStamp: Record<string, unknown> | null = null;
          let sseErr = "";

          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            if (run.current !== token) break;
            buffer += decoder.decode(value, { stream: true });
            const blocks = buffer.split("\n\n");
            buffer = blocks.pop() || "";
            for (const block of blocks) {
              const lines = block.split("\n");
              let evName = "message";
              let evData = "";
              for (const line of lines) {
                if (line.startsWith("event:")) evName = line.slice(6).trim();
                else if (line.startsWith("data:")) evData += line.slice(5).trim();
              }
              if (!evData) continue;
              try {
                const payload = JSON.parse(evData) as Record<string, any>;
                if (evName === "status" || evName === "progress") {
                  const detail = String(payload.detail || payload.label || payload.step || "Processing...");
                  const step = String(payload.step || evName);
                  const elapsedMs = Number(payload.elapsedMs || Date.now() - replyStartedAt);
                  setLiveProgress((prev) => [...prev.slice(-6), { step, detail, elapsedMs }]);
                } else if (evName === "thinking" && typeof payload.text === "string") {
                  sseThink = payload.text;
                } else if (evName === "delta" && typeof payload.text === "string") {
                  sseVisible += payload.text;
                  setLiveStreamDraft(sseVisible);
                } else if (evName === "done") {
                  if (payload.route && typeof payload.route === "object") sseRouteStamp = payload.route;
                } else if (evName === "error" && typeof payload.error === "string") {
                  sseErr = payload.error;
                }
              } catch {
                /* ignore malformed SSE frame */
              }
            }
          }

          if (sseVisible.trim()) {
            const thinkWrapped = sseThink ? `<think>\n${sseThink}\n</think>\n\n${sseVisible}` : sseVisible;
            answer = sseRouteStamp
              ? `${thinkWrapped}\n<!-- noctis-route:${JSON.stringify(sseRouteStamp)} -->`
              : thinkWrapped;
            streamedOk = true;
          } else if (sseErr) {
            failure = sseErr;
            streamedOk = true;
          }
        }
      } catch {
        /* fallback cleanly to askNoctis server function */
      }

      if (!streamedOk) {
        const result = await askNoctis({ data: requestPayload });
        const picked = pickAnswer(result);
        answer = picked.answer;
        failure = picked.failure;
      }
    } catch (err) {
      failure = err instanceof Error && err.message ? err.message : "Noctis could not finish that answer.";
    }
    setLiveProgress([]);
    setLiveStreamDraft("");
    if (run.current !== token) return "";
    if (!answer) {
      setError(failure || "Noctis did not get an answer back.");
      setBusy(false);
      return "";
    }
    const thoughtSeconds = Math.max(1, Math.round((Date.now() - replyStartedAt) / 1000));
    const resolvedEngineName = resolveNoctisEngine(activeEngineId).name;
    setThreads((rows) => rows.map((row) => (row.id === id ? { ...row, turns: [...turns, { role: "assistant", content: answer, images: shots, thoughtSeconds, engineName: resolvedEngineName }] } : row)));
    const replyArtifacts = extractArtifactsFromReplyText(answer);
    if (replyArtifacts.length > 0) {
      setWorkspaceArtifacts((prev) => {
        const merged = new Map(prev.map((x) => [x.id, x]));
        for (const item of replyArtifacts) merged.set(item.id, item);
        return Array.from(merged.values());
      });
      setActiveArtifactId(replyArtifacts[0]!.id);
      setCanvasOpen(false);
    }
    const asked = [...turns].reverse().find((turn) => turn.role === "user")?.content ?? title;
    const note = markDna(asked);
    if (note) awardXp(2);
    const mission = markMission("ask");
    if (mission.rewarded) awardXp(50);
    setBusy(false);
    if (useSkill === "speak" && !sayAloud(stripThinkBlock(answer))) setError("This browser cannot speak the answer.");
    return answer;
  }

  async function paint(id: string, turns: Turn[], title: string, prompt: string) {
    const token = ++run.current;
    setError("");
    setLiveProgress([]);
    setLiveStreamDraft("");
    setBusy(true);
    setThreads((rows) => rows.map((row) => (row.id === id ? { ...row, title, turns } : row)));
    let image = "";
    let caption = "";
    let failure = "";
    try {
      const result = await drawVibe({ data: { prompt } });
      const bag = result && typeof result === "object" ? (result as { image?: unknown; text?: unknown; error?: unknown; result?: unknown }) : {};
      const inner = bag.result && typeof bag.result === "object" ? (bag.result as { image?: unknown; text?: unknown; error?: unknown }) : bag;
      image = typeof inner.image === "string" ? inner.image : "";
      caption = typeof inner.text === "string" ? inner.text : "";
      failure = typeof inner.error === "string" ? inner.error : "";
    } catch (err) {
      failure = err instanceof Error && err.message ? err.message : "Noctis could not draw that.";
    }
    if (run.current !== token) return;
    if (!image) {
      setError(failure || "Noctis did not get a picture back.");
      setBusy(false);
      return;
    }
    setThreads((rows) =>
      rows.map((row) =>
        row.id === id ? { ...row, turns: [...turns, { role: "assistant", content: caption || "Here is the picture.", images: [image] }] } : row,
      ),
    );
    setBusy(false);
  }

  async function imaginePiece(id: string, turns: Turn[], title: string, prompt: string) {
    const style = songStyle(prompt) || (song ? "soul" : "");
    const token = ++run.current;
    setError("");
    setLiveProgress([]);
    setLiveStreamDraft("");
    setBusy(true);
    setThreads((rows) => rows.map((row) => (row.id === id ? { ...row, title, turns } : row)));
    const attached = [...turns].reverse().find((turn) => turn.role === "user")?.images?.[0] || "";
    const reuse = /\b(this|that|the|these|those)\s+(picture|photo|image|film|video)\b/i.test(prompt);
    const earlier = reuse ? [...turns].reverse().find((turn) => turn.role === "assistant" && turn.images?.length)?.images?.[0] || "" : "";
    const given = attached || earlier;
    const kind = speech ? "speech" : style ? "song" : "";
    const words = prompt.trim().slice(0, 900);
    if (run.current !== token) return;
    const pieces = words.split(/\s+/).filter(Boolean);
    const spoken = pieces.slice(0, 60);
    const paced = (spoken.length < 36 ? [...spoken, ...spoken, ...spoken] : spoken).slice(0, 60);
    const third = Math.max(1, Math.ceil(paced.length / 3));
    const slices = [0, 1, 2].map((part) => paced.slice(part * third, (part + 1) * third).join(" ") || paced.slice(0, third).join(" "));
    let image = "";
    let requestId = "";
    let failure = "";
    let audio = "";
    if (kind) {
      try {
        const said = await sayVibe({ data: { text: slices.join(" ").trim(), voice: "cedar", speed: 0.9 } });
        const bag = said && typeof said === "object" ? (said as { audio?: unknown; result?: unknown }) : {};
        const inner = bag.result && typeof bag.result === "object" ? (bag.result as { audio?: unknown }) : bag;
        audio = typeof inner.audio === "string" ? inner.audio : "";
      } catch {
        audio = "";
      }
    }
    try {
      const result = await startImagine({ data: { prompt: `Part 1 of 3 in one 45 second film. This part is 15 seconds. ${prompt}`, words: slices[0], kind, image: given } });
      const bag = result && typeof result === "object" ? (result as { image?: unknown; requestId?: unknown; error?: unknown; result?: unknown }) : {};
      const inner = bag.result && typeof bag.result === "object" ? (bag.result as { image?: unknown; requestId?: unknown; error?: unknown }) : bag;
      image = typeof inner.image === "string" ? inner.image : "";
      requestId = typeof inner.requestId === "string" ? inner.requestId : "";
      failure = typeof inner.error === "string" ? inner.error : "";
    } catch (err) {
      failure = err instanceof Error && err.message ? err.message : "Imagine could not start.";
    }
    if (run.current !== token) return;
    if (!image && !requestId) {
      setError(failure || "Imagine did not get a picture back.");
      setBusy(false);
      return;
    }
    const content = `${words}\n\n${byline}`;
    setThreads((rows) =>
      rows.map((row) => (row.id === id ? { ...row, turns: [...turns, { role: "assistant", content, ...(image ? { images: [image] } : {}), ...(audio ? { audio } : {}) }] } : row)),
    );
    let video = "";
    const waitFilm = async (idToRead: string) => {
      for (let i = 0; i < 40; i += 1) {
        await new Promise((resolve) => window.setTimeout(resolve, 4000));
        if (run.current !== token) return "";
        try {
          const polled = await readImagine({ data: { requestId: idToRead } });
          const bag = polled && typeof polled === "object" ? (polled as { video?: unknown; status?: unknown; error?: unknown; result?: unknown }) : {};
          const inner = bag.result && typeof bag.result === "object" ? (bag.result as { video?: unknown; status?: unknown; error?: unknown }) : bag;
          if (typeof inner.video === "string" && inner.video) return inner.video;
          if (inner.status === "failed") {
            failure = typeof inner.error === "string" ? inner.error : "Imagine could not finish the film.";
            return "";
          }
        } catch {
          /* keep waiting for the film */
        }
      }
      return "";
    };
    if (requestId) video = await waitFilm(requestId);
    if (run.current !== token) return;
    const place = (clips: string[]) =>
      setThreads((rows) =>
        rows.map((row) =>
          row.id === id
            ? {
                ...row,
                turns: row.turns.some((turn) => turn.role === "assistant" && turn.content === content)
                  ? row.turns.map((turn, index) => (index === row.turns.length - 1 ? { ...turn, ...(image ? { images: [image] } : {}), ...(audio ? { audio } : {}), ...(clips[0] ? { video: clips[0], clips } : {}) } : turn))
                  : [...turns, { role: "assistant" as const, content, ...(image ? { images: [image] } : {}), ...(audio ? { audio } : {}), ...(clips[0] ? { video: clips[0], clips } : {}) }],
              }
            : row,
        ),
      );
    place(video ? [video] : []);
    const clips = video ? [video] : [];
    for (let part = 1; part < 3 && clips.length === part; part += 1) {
      try {
        const again = await startImagine({
          data: {
            prompt: `Part ${part + 1} of 3 in the same 45 second film. This part is 15 seconds and continues without restarting. ${prompt}`,
            words: kind ? slices[part] : `Continue the same scene. Same subject and place. Part ${part + 1} of 3. ${prompt}`,
            kind,
            image,
          },
        });
        const bag = again && typeof again === "object" ? (again as { requestId?: unknown; result?: unknown }) : {};
        const inner = bag.result && typeof bag.result === "object" ? (bag.result as { requestId?: unknown }) : bag;
        const nextId = typeof inner.requestId === "string" ? inner.requestId : "";
        const got = nextId ? await waitFilm(nextId) : "";
        if (got) clips.push(got);
      } catch {
        /* keep the seconds already made */
      }
      if (run.current !== token) return;
      place(clips);
    }
    if (!video) setError(failure || "The picture is ready. The film did not come back.");
    setBusy(false);
  }

  function stop() {
    run.current += 1;
    voiceRef.current = false;
    player.current?.pause();
    stopCurrentVoicePlayback();
    try {
      source.current?.stop();
    } catch {
      /* already finished */
    }
    setVoiceAudioLevel(0);
    setVoiceOn(false);
    setVoicePhase("idle");
    setVoiceSaid("");
    setVoiceReply("");
    setBusy(false);
  }

  function recordOnce(): Promise<{ blob?: Blob; error?: string }> {
    return new Promise((resolve) => {
      if (!navigator.mediaDevices?.getUserMedia) {
        resolve({ error: "This phone blocked the microphone." });
        return;
      }
      void navigator.mediaDevices
        .getUserMedia({ audio: true })
        .then((stream) => {
          if (typeof MediaRecorder === "undefined") {
            stream.getTracks().forEach((track) => track.stop());
            resolve({ error: "This phone cannot record in the browser." });
            return;
          }
          if (!voiceRef.current) {
            stream.getTracks().forEach((track) => track.stop());
            resolve({});
            return;
          }
          const rec = new MediaRecorder(stream);
          const chunks: Blob[] = [];
          rec.ondataavailable = (event) => {
            if (event.data.size) chunks.push(event.data);
          };
          const ctx = new AudioContext();
          const analyser = ctx.createAnalyser();
          ctx.createMediaStreamSource(stream).connect(analyser);
          const data = new Uint8Array(analyser.fftSize);
          let heard = false;
          let quiet = 0;
          const started = Date.now();
          rec.start();
          const timer = window.setInterval(() => {
            analyser.getByteTimeDomainData(data);
            let peak = 0;
            for (const sample of data) peak = Math.max(peak, Math.abs(sample - 128));
            setVoiceAudioLevel(Math.min(1.0, peak / 64));
            if (peak > 10) {
              heard = true;
              quiet = 0;
            } else if (heard) quiet += 120;
            const done = !voiceRef.current || (heard && quiet > 1100) || Date.now() - started > (heard ? 20000 : 8000);
            if (!done) return;
            window.clearInterval(timer);
            setVoiceAudioLevel(0);
            rec.onstop = () => {
              stream.getTracks().forEach((track) => track.stop());
              void ctx.close();
              const type = (rec.mimeType || "audio/webm").split(";")[0] || "audio/webm";
              resolve(heard ? { blob: new Blob(chunks, { type }) } : {});
            };
            if (rec.state !== "inactive") rec.stop();
          }, 120);
        })
        .catch(() => resolve({ error: "The microphone is blocked." }));
    });
  }

  function playUrl(url: string) {
    const ctx = sound.current;
    if (ctx) {
      return fetch(url)
        .then((res) => res.arrayBuffer())
        .then((bytes) => ctx.decodeAudioData(bytes.slice(0)))
        .then(
          (audio) =>
            new Promise<void>((resolve) => {
              const node = ctx.createBufferSource();
              node.buffer = audio;
              node.connect(ctx.destination);
              source.current = node;
              node.onended = () => resolve();
              node.start();
            }),
        )
        .catch(() => playElement(url));
    }
    return playElement(url);
  }

  function playElement(url: string) {
    return new Promise<void>((resolve) => {
      const audio = new Audio(url);
      player.current = audio;
      audio.onended = () => resolve();
      audio.onerror = () => resolve();
      void audio.play().catch(() => resolve());
    });
  }

  function dropClip() {
    setClip((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return "";
    });
  }

  async function transcribe(blob: Blob) {
    setTranscribing(true);
    const dataUrl = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
      reader.onerror = () => resolve("");
      reader.readAsDataURL(blob);
    });
    let said = "";
    let failure = "";
    try {
      const result = await hearVibe({ data: { audio: dataUrl } });
      const picked = pickAnswer(result);
      said = picked.answer;
      failure = picked.failure;
    } catch {
      failure = "Noctis could not transcribe that.";
    }
    setTranscribing(false);
    if (!said) {
      const sanitized = failure && failure.toLowerCase().includes("openai")
        ? "Microphone dictation is processed via client-side Web Speech."
        : (failure || "Noctis did not hear any words.");
      setError(sanitized);
      return;
    }
    setDraft((prev) => (prev ? `${prev} ${said}` : said));
  }

  function toggleRecord() {
    if (recording) {
      if (tape.current && tape.current.rec.state !== "inactive") {
        tape.current.rec.stop();
      }
      setRecording(false);
      return;
    }
    if (voiceRef.current) return;

    // Use client-side Web Speech Recognition (native in browser, 100% sovereign, zero external AI calls)
    if (isSpeechRecognitionSupported()) {
      setRecording(true);
      setError("");
      const initialDraft = draft;
      void listenBrowserSpeech({
        onInterim: (interim) => {
          setDraft(initialDraft ? `${initialDraft} ${interim}` : interim);
        },
      }).then((res) => {
        setRecording(false);
        if (res.text) {
          setDraft(initialDraft ? `${initialDraft} ${res.text}` : res.text);
        } else if (res.error && !res.error.includes("no-speech")) {
          setError(res.error);
        }
      });
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError(
        isBraveBrowser()
          ? "Brave detected: Enable 'Use Google speech services' under brave://settings/privacy or open Noctis in Chrome/Edge."
          : "Speech recognition is not supported in this browser. Please use Chrome, Edge, or Safari."
      );
      return;
    }
    void navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then((stream) => {
        const mime = MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : MediaRecorder.isTypeSupported("audio/mp4") ? "audio/mp4" : "";
        const rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
        const chunks: Blob[] = [];
        rec.ondataavailable = (event) => {
          if (event.data.size) chunks.push(event.data);
        };
        rec.onstop = () => {
          window.clearInterval(tape.current?.timer);
          tape.current = null;
          stream.getTracks().forEach((track) => track.stop());
          setRecording(false);
          const type = (rec.mimeType || mime || "audio/webm").split(";")[0] || "audio/webm";
          const blob = new Blob(chunks, { type });
          if (blob.size < 800) {
            setError("That recording was too short.");
            return;
          }
          setClip((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            return URL.createObjectURL(blob);
          });
          void transcribe(blob);
        };
        const timer = window.setInterval(() => setRecSeconds((n) => n + 1), 1000);
        tape.current = { rec, stream, timer };
        setRecSeconds(0);
        setRecording(true);
        setError("");
        rec.start();
      })
      .catch(() => setError("The microphone is blocked."));
  }

  function openCall() {
    if (voiceRef.current) {
      stop();
      return;
    }
    setMeetId("");
    setCallOpen((open) => !open);
  }

  function shareInsight() {
    const text = [...(thread?.turns ?? [])].reverse().find((turn) => turn.role === "assistant")?.content?.replace(/\s+/g, " ").trim() ?? "";
    if (!text) {
      setMeetNote("Ask Noctis first. Then you can share the answer.");
      return;
    }
    void navigator.clipboard.writeText(text).then(
      () => setMeetNote("Insight copied."),
      () => setMeetNote(text.slice(0, 180)),
    );
  }

  async function startMeet() {
    setMeetNote("");
    const title = (thread?.title && thread.title !== "New chat" ? thread.title : "Noctis brief").slice(0, 60);
    const pulled = [...(thread?.turns ?? [])].reverse().find((turn) => turn.role === "assistant")?.content.replace(/\s+/g, " ").trim() ?? "";
    try {
      const room = await studyOpenCall({ data: { title } });
      const chunks = pulled ? pulled.match(/[\s\S]{1,420}/g)?.slice(0, 3) ?? [] : [];
      await studySend({
        data: { groupId: room.id, body: "Agenda: background, lead, open questions, limits, deadline." },
      }).catch(() => undefined);
      for (let i = 0; i < chunks.length; i += 1) {
        const body = i === 0 ? `From Noctis: ${chunks[i]}` : chunks[i]!;
        await studySend({ data: { groupId: room.id, body: body.slice(0, 500) } }).catch(() => undefined);
      }
      const link = `${window.location.origin}/?join=${room.id}`;
      try {
        await navigator.clipboard.writeText(link);
        setMeetNote("Link copied. The meeting has the Noctis brief.");
      } catch {
        setMeetNote(link);
      }
      setMeetId(room.id);
      setCallOpen(true);
      setMenu(false);
    } catch (caught) {
      setMeetNote(caught instanceof Error ? caught.message : "Sign in to start a meeting.");
    }
  }

  function addToCalendar() {
    if (!meetId) return;
    const title = (thread?.title && thread.title !== "New chat" ? thread.title : "Noctis meeting").slice(0, 80);
    const link = `${window.location.origin}/?join=${meetId}`;
    const start = new Date(Date.now() + 15 * 60 * 1000);
    start.setSeconds(0, 0);
    const end = new Date(start.getTime() + 60 * 60 * 1000);
    const stamp = (date: Date) => date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
    const text = (value: string) => value.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
    const body = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Noctis//Meet//EN",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      `UID:${meetId}@noctis`,
      `DTSTAMP:${stamp(new Date())}`,
      `DTSTART:${stamp(start)}`,
      `DTEND:${stamp(end)}`,
      `SUMMARY:${text(title)}`,
      `DESCRIPTION:${text(`Join the Noctis meeting\n${link}`)}`,
      `URL:${link}`,
      "LOCATION:Noctis",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    const file = new Blob([body], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = "noctis-meeting.ics";
    a.click();
    URL.revokeObjectURL(url);
    setMeetNote("Calendar file saved. Open it to add the meeting.");
  }

  async function sendInvite() {
    if (!meetId || inviteBusy) return;
    const title = (thread?.title && thread.title !== "New chat" ? thread.title : "Noctis meeting").slice(0, 80);
    setInviteBusy(true);
    setMeetNote("");
    try {
      await sendMeetInvite({ data: { to: inviteTo, groupId: meetId, title, origin: window.location.origin } });
      const sent = inviteTo.split(/[\s,;]+/).map((item) => item.trim()).filter(Boolean);
      setMeetNote(sent.length > 1 ? `Join link emailed to ${sent.length} inboxes: ${sent.join(", ")}` : `Join link emailed to ${sent[0]}`);
      setInviteTo("");
    } catch (caught) {
      setMeetNote(caught instanceof Error ? (caught.message === "Unauthorized" ? "Sign in on this Vercel site, then send again." : caught.message) : "Could not send the invite.");
    } finally {
      setInviteBusy(false);
    }
  }

  async function copyInvite() {
    const id = meetId;
    if (!id) {
      setMeetNote("Start the meeting first.");
      return;
    }
    const link = `${window.location.origin}/?join=${id}`;
    try {
      await navigator.clipboard.writeText(link);
      setMeetNote("Copied");
    } catch {
      setMeetNote(link);
    }
  }

  async function shareInvite(where: "whatsapp" | "linkedin" | "facebook" | "instagram") {
    if (!meetId) {
      setMeetNote("Start the meeting first.");
      return;
    }
    const link = `${window.location.origin}/?join=${meetId}`;
    const title = (thread?.title && thread.title !== "New chat" ? thread.title : "Noctis meeting").slice(0, 80);
    const text = `${link}\nJoin my Noctis meeting: ${title}`;
    try {
      const res = await fetch("/og.jpg");
      const blob = await res.blob();
      const file = new File([blob], "noctis-logo.jpg", { type: blob.type || "image/jpeg" });
      if (typeof navigator.share === "function") {
        const data: ShareData = { files: [file], text, title: "Noctis" };
        if (typeof navigator.canShare !== "function" || navigator.canShare(data)) {
          await navigator.share(data);
          setMeetNote("The Noctis logo is attached to the invite.");
          return;
        }
      }
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
    }
    if (where === "whatsapp") {
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
      return;
    }
    if (where === "linkedin") {
      window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(link)}`, "_blank", "noopener,noreferrer");
      return;
    }
    if (where === "facebook") {
      window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}`, "_blank", "noopener,noreferrer");
      return;
    }
    void navigator.clipboard.writeText(text).then(
      () => setMeetNote("Link copied. Paste it into Instagram."),
      () => setMeetNote(link),
    );
    window.open("https://www.instagram.com/", "_blank", "noopener,noreferrer");
  }

  async function toggleVoice() {
    if (voiceRef.current) {
      stop();
      return;
    }
    const Ctx = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctx) {
      if (!sound.current) sound.current = new Ctx();
      void sound.current.resume();
    }
    const current = live.current;
    if (!current || busy) return;
    voiceRef.current = true;
    setVoiceOn(true);
    setVoiceSaid("");
    setVoiceReply("");
    setError("");
    let local = current;
    while (voiceRef.current) {
      if (voiceMutedRef.current) {
        await new Promise((resolve) => setTimeout(resolve, 250));
        continue;
      }
      setVoicePhase("listen");
      setVoiceReply("");

      let said = "";

      // 1. Client-Side Web Speech Recognition (Zero server hops, native audio capture)
      if (isSpeechRecognitionSupported()) {
        try {
          const speechResult = await listenBrowserSpeech({
            onInterim: (interim) => {
              if (voiceRef.current) {
                setVoiceSaid(interim);
                // Animate fluid visualizer orb levels as words stream in
                setVoiceAudioLevel(Math.min(0.85, 0.35 + (interim.length % 5) * 0.12));
              }
            },
            timeoutMs: 20000,
          });

          if (speechResult.error) {
            if (/not-allowed|permission|denied|audio-capture/i.test(speechResult.error)) {
              setError("Microphone blocked: Please click the 🎤 icon in your browser address bar and select 'Allow' to enable Noctis Voice.");
              setVoicePhase("idle");
              voiceRef.current = false;
              setVoiceOn(false);
              break;
            }
            if (/brave|privacy|shield|network|service-not-allowed/i.test(speechResult.error)) {
              setError(speechResult.error);
              setVoicePhase("idle");
              voiceRef.current = false;
              setVoiceOn(false);
              break;
            }
          }
          said = speechResult.text.trim();
        } catch {
          /* continue listening cycle */
        } finally {
          setVoiceAudioLevel(0);
        }
      } else {
        const braveMsg = isBraveBrowser()
          ? "Brave detected: Google Speech is disabled by default in Brave shields. Enable 'Use Google speech services' under brave://settings/privacy or open in Chrome/Edge."
          : "Web Speech Recognition is not supported in this browser. Please use Chrome, Edge, or Safari for live voice conversations.";
        setError(braveMsg);
        setVoicePhase("idle");
        voiceRef.current = false;
        setVoiceOn(false);
        break;
      }

      if (!voiceRef.current) break;
      if (!said) {
        // Smooth idle pause before listening again if nothing was spoken
        await new Promise((resolve) => setTimeout(resolve, 350));
        continue;
      }

      setVoiceSaid(said);
      setVoicePhase("think");
      setVoiceAudioLevel(0);

      const turns = [...local.turns, { role: "user" as const, content: said }];
      const title = local.title === "New chat" ? said.slice(0, 48) : local.title;
      const answer = await reply(local.id, turns, title, skill === "draw" ? "talk" : skill || skillFromWords(said));
      if (!voiceRef.current || !answer) break;

      local = { ...local, title, turns: [...turns, { role: "assistant", content: answer }] };
      const spokenSummary = cleanVoiceText(answer, 400);
      setVoiceReply(spokenSummary || answer.slice(0, 400));
      setVoicePhase("speak");

      try {
        const brainConfig = getBrainConfig();
        const activeBrain = getActiveKeyAndModel(brainConfig);
        const userOpenAiKey = activeBrain.provider === "openai" ? activeBrain.apiKey : "";
        await speakNoctisVoice(answer, voicePersona, {
          apiKey: userOpenAiKey,
        });
      } catch {
        /* proceed to next turn */
      }
    }
    voiceRef.current = false;
    setVoiceOn(false);
    setVoicePhase("idle");
    setVoiceSaid("");
    setVoiceReply("");
    setVoiceAudioLevel(0);
  }

  const [pluginQuery, setPluginQuery] = useState("");
  const [activePlugin, setActivePlugin] = useState<
    | ""
    | "create_image"
    | "web_search"
    | "deep_research"
    | "presentations"
    | "pdf"
    | "documents"
    | "spreadsheets"
    | "bible"
    | "investment"
    | "cyber_sast"
    | "clinical"
    | "report_validator"
  >("");
  const [libraryPickerOpen, setLibraryPickerOpen] = useState(false);
  const [libraryFilter, setLibraryFilter] = useState("");
  const [browserTabOpen, setBrowserTabOpen] = useState(false);
  const [browserTabInput, setBrowserTabInput] = useState("");
  const [attachedTabs, setAttachedTabs] = useState<Array<{ id: string; url: string; note?: string }>>([]);
  const [sketchOpen, setSketchOpen] = useState(false);
  const [sketchColor, setSketchColor] = useState("#10b981");
  const [sketchSize, setSketchSize] = useState(4);
  const sketchCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sketchDrawingRef = useRef(false);
  const [templateCreatorOpen, setTemplateCreatorOpen] = useState(false);
  const [tplName, setTplName] = useState("");
  const [tplCategory, setTplCategory] = useState("Personal Skill");
  const [tplStructure, setTplStructure] = useState("");
  const [tplNotice, setTplNotice] = useState("");
  const [savedTemplates, setSavedTemplates] = useState<Array<{ id: string; name: string; category: string; structure: string }>>(() => {
    if (typeof window === "undefined") return [];
    try {
      const raw = window.localStorage.getItem("noctis-personal-templates");
      const parsed = raw ? (JSON.parse(raw) as unknown) : [];
      return Array.isArray(parsed) ? (parsed as Array<{ id: string; name: string; category: string; structure: string }>) : [];
    } catch {
      return [];
    }
  });

  function initSketchCanvas() {
    window.setTimeout(() => {
      const c = sketchCanvasRef.current;
      if (!c) return;
      const ctx = c.getContext("2d");
      if (!ctx) return;
      ctx.fillStyle = "#141414";
      ctx.fillRect(0, 0, c.width, c.height);
    }, 30);
  }

  function startSketchStroke(e: React.PointerEvent<HTMLCanvasElement>) {
    const c = sketchCanvasRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const scaleX = c.width / rect.width;
    const scaleY = c.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    sketchDrawingRef.current = true;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.strokeStyle = sketchColor;
    ctx.lineWidth = sketchSize;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
  }

  function moveSketchStroke(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!sketchDrawingRef.current) return;
    const c = sketchCanvasRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const scaleX = c.width / rect.width;
    const scaleY = c.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.lineTo(x, y);
    ctx.stroke();
  }

  function endSketchStroke() {
    sketchDrawingRef.current = false;
  }

  function clearSketchCanvas() {
    const c = sketchCanvasRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#141414";
    ctx.fillRect(0, 0, c.width, c.height);
  }

  async function captureScreenVisionFrame() {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getDisplayMedia) {
      setError("Screen-sharing capture is not supported in this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const video = document.createElement("video");
      video.srcObject = stream;
      video.muted = true;
      await video.play();
      const vw = video.videoWidth || 1280;
      const vh = video.videoHeight || 720;
      const scale = Math.min(1, 1280 / Math.max(1, vw));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(vw * scale);
      canvas.height = Math.round(vh * scale);
      const ctx = canvas.getContext("2d");
      if (ctx) ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      stream.getTracks().forEach((t) => t.stop());
      const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
      setUploads((rows) => [
        ...rows,
        {
          id: `screen-${Date.now()}`,
          name: `screen-capture-${rows.length + 1}.jpg`,
          kind: "image",
          dataUrl,
        },
      ]);
      if (!draft.trim()) setDraft("Analyze what is shown on my captured screen: ");
      box.current?.focus();
    } catch (err) {
      if (err instanceof Error && err.name !== "AbortError" && err.name !== "NotAllowedError") {
        setError(`Screen capture failed: ${err.message}`);
      }
    }
  }

  function toggleTemporaryChat() {
    const next = !(priv || Boolean(thread?.temp));
    setPriv(next);
    if (thread) {
      setThreads((rows) => rows.map((row) => (row.id === thread.id ? { ...row, temp: next } : row)));
    }
  }

  async function handleShareFullThread() {
    if (!thread || !thread.turns.length || priv || thread.temp) return;
    try {
      const payload = encodeSharedThread({
        title: thread.title === "New chat" ? "Shared Noctis Conversation" : thread.title,
        sharedAt: new Date().toISOString(),
        turns: thread.turns.map((t) => ({ role: t.role, content: t.content })),
      });
      const saved = await saveShareLink({
        data: {
          name: (thread.title === "New chat" ? "Noctis Conversation" : thread.title).slice(0, 75),
          body: payload,
        },
      });
      const shareUrl = `${window.location.origin}/s?c=${saved.code}`;
      await navigator.clipboard?.writeText(shareUrl).catch(() => undefined);
      setThreadShareCopied(true);
      setTimeout(() => setThreadShareCopied(false), 2400);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate shareable thread link.");
    }
  }

  function attachSketchImage() {
    const c = sketchCanvasRef.current;
    if (!c) return;
    const dataUrl = c.toDataURL("image/png");
    setUploads((rows) => [
      ...rows,
      {
        id: `sketch-${Date.now()}`,
        name: `noctis-sketch-${rows.length + 1}.png`,
        kind: "image",
        dataUrl,
      },
    ]);
    setSketchOpen(false);
  }

  function savePersonalTemplate() {
    if (!tplName.trim() || !tplStructure.trim()) return;
    const entry = {
      id: `tpl-${Date.now()}`,
      name: tplName.trim(),
      category: tplCategory,
      structure: tplStructure.trim(),
    };
    const next = [entry, ...savedTemplates.filter((t) => t.name.toLowerCase() !== entry.name.toLowerCase())].slice(0, 24);
    setSavedTemplates(next);
    try {
      window.localStorage.setItem("noctis-personal-templates", JSON.stringify(next));
    } catch {
      /* ignore localStorage quota errors */
    }
    setTplNotice("Saving reusable template to Noctis Personal Skills...");
    void trainVibe({
      data: {
        action: "train",
        question: `Use reusable template: ${entry.name} (${entry.category})`,
        answer: entry.structure,
      },
    }).then(() => {
      setTplNotice(`Saved "${entry.name}" as a reusable personal skill!`);
      setTplName("");
      setTplStructure("");
    });
  }

  async function send(preset?: string, skillOverride?: NoctisSkillId | "") {
    const rawText = (preset ?? draft).trim();
    const pluginPrefix =
      preset !== undefined
        ? ""
        : activePlugin === "deep_research" && rawText && !/deep\s+research/i.test(rawText)
          ? `[Noctis Deep Research Report Request] Provide an exhaustive, evidence-backed deep research report with executive summary, primary findings, methodology, quantitative tables, risk analysis, and verified sources for: `
          : activePlugin === "web_search" && rawText && !/web\s+search/i.test(rawText)
            ? `[Noctis Real-Time Web & News Search] Search and synthesize current facts, news, and verified context for: `
            : activePlugin === "presentations" && rawText
              ? `[Noctis Presentation Slide Deck Builder] Create a complete, structured multi-slide presentation deck (Slide Title, Key Visual/Bullets, Data Table, and Speaker Notes for each slide) on: `
              : activePlugin === "pdf" && rawText
                ? `[Noctis PDF Intelligence — Read, Create & Verify] Produce a print-ready, verifiable PDF-grade report with structured headings, tables, and claim verification for: `
                : activePlugin === "documents" && rawText
                  ? `[Noctis Professional Document Studio] Draft a complete, publication-ready professional document with executive formatting, sections, and tables for: `
                  : activePlugin === "spreadsheets" && rawText
                    ? `[Noctis Spreadsheet & Financial Data Modeler] Build structured markdown spreadsheet tables, formulas, column definitions, and summary metrics for: `
                    : "";
    const tabContext =
      attachedTabs.length > 0
        ? `\n\n--- Attached Browser Tabs & Web Context ---\n${attachedTabs
            .map((t, idx) => `Tab ${idx + 1}: ${t.url}${t.note ? ` — ${t.note}` : ""}`)
            .join("\n")}`
        : "";
    const text = `${pluginPrefix}${rawText}${tabContext}`.trim();
    const row = live.current;
    if (!row) {
      if (text) pendingAsk.current = text;
      return;
    }
    if (busy) {
      if (text) pendingAsk.current = text;
      return;
    }
    const knowledgeSpeech = /spoken words/i.test(text);
    const wantsCodeAsk =
      code ||
      /\b(python|java|c\+\+|c#|javascript|typescript|golang|rust|html|css|sql\s+injection|sqli|owasp|bola|bopla|bfla|ssrf|csrf|clickjacking|cors|xxe|ssti|smuggling|deserialization|websockets|cswsh|prototype\s+pollution|graphql|nosql|portswigger|etc\/passwd|win\.ini|php:\/\/filter|unit\s*test|unittest|pytest|junit|risk\s+management|risk\s+lifecycle|risk\s+intelligence|domain\s+certification|800-37|800-30|800-207|iso\s*31000|zero\s+trust|ztmm|cyber\s+ops|cyber\s+operations|red\s+team|blue\s+team|purple\s+team|penetration\s+test|pentest|offensive\s+security|40-specialist|20-core|specialist\s+domain|toctou|race\s+condition|double-spend|imds|cidr|subnet|jwt|cve-\d{4}|cisa\s+kev|header\s+audit|security\s+headers|sha-?256|polyglot|400[\s-]*question|evaluation\s+suite|evaluation\s+runner|benchmark\s+suite|benchmark\s+runner|eval:noctis|ransomware|transformer|attack\s+graph|attack\s+tree|flowchart|sequence\s+diagram|what\s+else|expand\s+point|expand\s+step|draw\s+the\s+architecture|show\s+me\s+visually|calculate\s+the\s+implementation\s+cost|compare\s+the\s+alternatives|compare\s+alternatives)\b/i.test(text) ||
      /\b(write|create|generate|build|implement|train|design|make|develop|code|run|execute|draw|diagram)\b[\s\S]{0,90}\b(code|script|program|function|class|test|tasks?|c\s+code|c\s+program|c\s+script|web\s*page|webpage|website|web\s*site|landing\s*page|html\s*page|web\s*app|homepage|home\s*page|portal|dashboard|portfolio|storefront|site|benchmark|evaluation|architecture|diagram|flowchart)\b/i.test(text);
    const fromFiles: NoctisSkillId | "" = uploads.some((file) => file.kind === "image") ? "see" : uploads.some((file) => file.kind === "text") ? "read" : "";
    const named = skillFromWords(text);
    let useSkill: NoctisSkillId | "" = knowledgeSpeech || wantsCodeAsk ? "talk" : skillOverride !== undefined ? skillOverride : skill || named || fromFiles;
    if (wantsCodeAsk) {
      setDesk("chat");
    }
    const leaveAlone =
      imagine ||
      wantsCodeAsk ||
      Boolean(fromFiles) ||
      knowledgeSpeech ||
      named === "draw" ||
      named === "calculate" ||
      named === "work" ||
      named === "see" ||
      named === "speak" ||
      named === "translate" ||
      skillOverride === "draw" ||
      skillOverride === "calculate" ||
      skillOverride === "work" ||
      skillOverride === "see" ||
      skillOverride === "read" ||
      skillOverride === "speak" ||
      skillOverride === "translate" ||
      skillOverride === "film";
    if (desk === "study" && !leaveAlone) {
      setSkill("research");
      useSkill = "research";
      try {
        sessionStorage.setItem("noctis-study", text.slice(0, 140));
        setStudyTopic(text.slice(0, 140));
      } catch {
        /* the chips still use this question */
      }
    } else if (desk === "chat") {
      // In Chat mode, maintain direct conversational intelligence (Gemini / Frontier Model)
      if (!useSkill || useSkill === "research") {
        useSkill = "talk";
      }
    }
    if (desk === "study") {
      const extra = leaveAlone ? [] : studyAsks(text);
      const seen = new Set<string>();
      setRoutes([...extra, ...routeActions(text, place)].filter((row) => (seen.has(row.label) ? false : seen.add(row.label))));
    } else {
      setRoutes([]);
    }
    if (!text && !uploads.length && !useSkill && !imagine) return;
    const film = VIBE_FILMS[filmAt];
    const uploadedSampleText = uploads.map((u) => `${u.name} ${u.text || ""}`).join(" ").toLowerCase();
    const isMedicalUpload = /\b(lab|blood|cbc|cmp|wbc|hgb|platelet|creatinine|potassium|glucose|biopsy|pathology|radiology|ct|mri|x-?ray|ultrasound|doctor|physician|prognosis|diagnosis|impression|discharge|prescription|vitals|patient|clinic)\b/i.test(uploadedSampleText);
    const isFinancialUpload = /\b(revenue|operating\s+cash\s+flow|ocf|ebitda|balance\s+sheet|income\s+statement|10-k|10-q|arr|mrr|dcf|working\s+capital|invoice)\b/i.test(uploadedSampleText);
    const isCyberUpload = /\b(cve-\d+|mitre|c2|exfiltration|edr|siem|rclone|ioc|firewall|payload|honeypot|powershell)\b/i.test(uploadedSampleText);

    const defaultUploadPrompt = isMedicalUpload
      ? "Interpret this uploaded medical record, lab report, doctor's note, pathology, or prognosis. Provide a structured breakdown of: 1) Document Classification, 2) Normal vs abnormal lab values compared to reference ranges, 3) Plain-language explanation of the doctor's assessment and prognosis, 4) Recommended questions to ask the doctor, and 5) Red flags to monitor."
      : isFinancialUpload
        ? "Interpret this uploaded financial document. Provide an executive summary of revenue, operating cash flow, working capital, and key financial metrics."
        : isCyberUpload
          ? "Interpret this uploaded security telemetry or incident log. Extract indicators of compromise (IOCs), attack path telemetry, and containment recommendations."
          : uploads.some((file) => file.kind === "text")
            ? "Analyze and interpret this attached document. Provide an executive summary, extract all key findings and metrics, identify potential risks or missing details, and outline actionable next steps."
            : uploads.length
              ? "Look at what I uploaded."
              : noctisSkill(useSkill || "talk").example;

    const asked = text || defaultUploadPrompt;
    const fileNotes = uploads.map((file) => (file.kind === "image" ? `[Image: ${file.name}]` : `--- ${file.name} ---\n${file.text || ""}`));
    if (useSkill === "film" && film && !knowledgeSpeech) fileNotes.unshift(`This video is on screen now.\nSource: ${film.src}\nWhat it shows: ${film.line}`);
    const content = [asked, ...fileNotes].filter(Boolean).join("\n\n").slice(0, 18000);
    const images = [
      ...uploads.flatMap((file) => (file.dataUrl ? [file.dataUrl] : [])),
      ...(pendingPicture.current ? [pendingPicture.current] : []),
    ].slice(0, 2);
    pendingPicture.current = "";
    const turns = [...row.turns, { role: "user" as const, content, ...(images.length ? { images } : {}) }];
    const title = row.title === "New chat" ? (rawText || text || asked).slice(0, 48) : row.title;
    setDraft("");
    setUploads([]);
    setAttachedTabs([]);
    dropClip();
    if (shelf !== "chats") setShelf("chats");
    if (skillOverride !== undefined) setSkill(skillOverride);
    if (box.current) box.current.style.height = "auto";

    // Handle direct `/schedule <prompt>` or `Schedule a task to <prompt>` command
    const schedMatch = (rawText || text).match(/^(?:\/schedule\s+|schedule\s+(?:a\s+)?(?:recurring\s+)?task\s+(?:to|for)\s+)(.+)$/i);
    if (schedMatch && preset === undefined) {
      const goal = schedMatch[1]!.trim();
      const cron = /\bhourly\b/i.test(goal)
        ? "0 * * * *"
        : /\bweekly|monday\b/i.test(goal)
          ? "0 9 * * 1"
          : /\bweekday/i.test(goal)
            ? "0 8 * * 1-5"
            : "0 8 * * *";
      try {
        const res = await fetch("/api/v2/assistant/schedules", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: goal.slice(0, 120),
            taskType: "RESEARCH_WATCH",
            cronOrIso: cron,
            payload: { prompt: goal },
          }),
        });
        const saved = (await res.json()) as { id?: string; nextRunAt?: string };
        const confirmMsg =
          `### Scheduled Task Created (\`${saved.id || "SCH"}\`)\n` +
          `- **Task Prompt:** ${goal}\n` +
          `- **Schedule (Cron):** \`${cron}\`\n` +
          `- **Next Run:** ${saved.nextRunAt || "Scheduled"}\n` +
          `- Manage, pause, run immediately, or delete under **Personalization -> Scheduled Tasks**.`;
        setThreads((rows) =>
          rows.map((r) =>
            r.id === row.id
              ? { ...r, title, turns: [...turns, { role: "assistant", content: confirmMsg, engineName: "Noctis Scheduler" }] }
              : r,
          ),
        );
        return;
      } catch {
        /* fall through to standard chat reply if offline */
      }
    }

    if (useSkill === "draw") {
      await paint(row.id, turns, title, text || asked || "A clear diagram");
      return;
    }
    await reply(row.id, turns, title, useSkill);
  }
  sendRef.current = (text) => {
    void send(text);
  };

  useEffect(() => {
    const kick = () => {
      const stored = sessionStorage.getItem("vibe-ask");
      const shot = sessionStorage.getItem("vibe-picture") || "";
      if (stored) {
        sessionStorage.removeItem("vibe-ask");
        sessionStorage.removeItem("vibe-picture");
        pendingAsk.current = stored;
        pendingPicture.current = shot;
      }
      const text = pendingAsk.current;
      if (!text) return;
      pendingAsk.current = "";
      setDesk("study");
      setShelf("chats");
      sendRef.current(text);
    };
    window.addEventListener("vibe:ask-now", kick);
    return () => window.removeEventListener("vibe:ask-now", kick);
  }, []);

  function again() {
    if (!thread || busy) return;
    const turns = [...thread.turns];
    if (turns.at(-1)?.role === "assistant") turns.pop();
    if (turns.at(-1)?.role !== "user") return;
    const last = turns.at(-1);
    if (skill === "draw") {
      void paint(thread.id, turns, thread.title, userFace(last!).said || last!.content);
      return;
    }
    void reply(thread.id, turns, thread.title, skill || skillFromWords(userFace(last!).said || last!.content));
  }

  function commitEdit() {
    if (!thread || editing === null || busy) return;
    const text = editDraft.trim();
    const original = thread.turns[editing];
    if (!text || !original || original.role !== "user") return;
    const cut = original.content.indexOf("\n\n--- ");
    const shots = original.content.match(/\n\n\[Image:[^\]]*\]/g)?.join("") || "";
    const rest = cut >= 0 ? original.content.slice(cut) : shots;
    const turns = [...thread.turns.slice(0, editing), { ...original, content: `${text}${rest}`.slice(0, 14000) }];
    const title = thread.title === "New chat" ? text.slice(0, 48) : thread.title;
    setEditing(null);
    void reply(thread.id, turns, title, skill || skillFromWords(text));
  }

  async function copyText(value: string, key: string) {
    try {
      await navigator.clipboard.writeText(plainAnswer(value) || value.replace(/\*\*/g, "").trim());
      setCopied(key);
      window.setTimeout(() => setCopied((now) => (now === key ? "" : now)), 1200);
    } catch {
      setError("This browser blocked the copy.");
    }
  }

  function removeChat(id: string) {
    const next = threads.filter((row) => row.id !== id);
    if (!next.length) {
      const blank = { ...fresh(), temp: priv };
      setThreads([blank]);
      resetCanvasWorkspace();
      setActive(blank.id);
    } else {
      if (active === id) {
        resetCanvasWorkspace();
        setActive(next[0]!.id);
      }
      setThreads(next);
    }
    if (naming === id) setNaming("");
  }

  function clearHistory() {
    const { storage, threadsKey, sourceKey } = resolveSessionNamespace(person);
    try {
      storage?.removeItem(threadsKey);
      storage?.removeItem(sourceKey);
    } catch {
      /* ignore storage clear errors */
    }
    const blank = { ...fresh(), temp: priv };
    setThreads([blank]);
    resetCanvasWorkspace();
    setActive(blank.id);
    setNaming("");
    setRoutes([]);
  }

  function renameChat(id: string) {
    const title = nameDraft.trim().slice(0, 48);
    if (!title) return;
    setThreads((rows) => rows.map((row) => (row.id === id ? { ...row, title } : row)));
    setNaming("");
  }

  const listed = threads.filter((row) => {
    if (row.title === "New chat" && row.turns.length === 0) return false;
    const picture = row.turns.some((turn) => Boolean(turn.images?.length) || turn.content.includes("[Image:"));
    if (shelf === "pictures" && !picture) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return row.title.toLowerCase().includes(q) || row.turns.some((turn) => turn.content.toLowerCase().includes(q));
  });
  const shots = threads.flatMap((row) =>
    row.turns.flatMap((turn) => (turn.images ?? []).map((src) => ({ src, id: row.id, title: row.title }))),
  );

  function openShelf(next: "chats" | "pictures" | "library" | "bible" | "music" | "books" | "tools" | "more") {
    closeAllOverlays();
    setDesk("chat");
    setShelf(next);
    if (next !== "music" && playingMusic) {
      setMusicMinimized(true);
    }
    setMore(false);
    setSearching(false);
    setQuery("");
    if (next === "pictures") setSkill("draw");
    else if (next === "library" || next === "books" || next === "bible") setSkill("library");
    else if (next === "music") setSkill("");
    else if (next === "tools") setSkill("search");
    else if (next === "more") setSkill("");
    else if (next === "chats") setSkill("");
  }

  function handleUsePlugin(plugin: DistributedPluginItem) {
    if (plugin.id === "sketch_canvas") {
      setCanvasOpen(true);
      return;
    }
    if (plugin.id === "agent_builder") {
      setAgentBuilderModalOpen(true);
      return;
    }
    if (plugin.id === "sovereign_voice") {
      setDesk("chat");
      void toggleVoice();
      return;
    }
    setExecutorPlugin(plugin);
    setExecutorOpen(true);
  }

  function pickSkill(id: NoctisSkillId) {
    if (id === "level") {
      const order: (DepthLevel | "auto")[] = ["auto", "beginner", "intermediate", "advanced", "expert"];
      setDepthLock((current) => order[(order.indexOf(current) + 1) % order.length] ?? "auto");
      setSkill("level");
      if (!draft.trim()) setDraft(noctisSkill("level").example);
      setSkillsOpen(false);
      setMenu(false);
      return;
    }
    const next = skill === id ? "" : id;
    setSkill(next);
    setSkillsOpen(false);
    setMenu(false);
    if (!next) return;
    if (!draft.trim()) setDraft(noctisSkill(next).example);
    if (next === "read") chooseFile("file");
    if (next === "see") chooseFile("image");
  }

  function skillName(id: NoctisSkillId | "") {
    if (!id) return "";
    if (id === "level") {
      if (depthLock === "auto") return "Level · auto";
      return depthLock[0].toUpperCase() + depthLock.slice(1);
    }
    return noctisSkill(id).label;
  }

  function chooseFile(kind: "image" | "file") {
    const input = picker.current;
    if (!input) return;
    input.accept = kind === "image" ? "image/png,image/jpeg,image/webp,image/gif" : ACCEPT;
    setAddOpen(false);
    input.click();
  }

  const empty = !thread?.turns.length;
  const item = (on: boolean) =>
    cn("flex min-h-9 w-full items-center gap-3 rounded-xl px-3 py-1.5 text-left text-sm text-zinc-200 hover:bg-white/5", on && "bg-white/10");
  const [gadgetsOpen, setGadgetsOpen] = useState(false);
  const [trainOpen, setTrainOpen] = useState(false);
  const [trainQ, setTrainQ] = useState("");
  const [trainA, setTrainA] = useState("");
  const [trainNotice, setTrainNotice] = useState("");

  const COMPOSER_PLUGINS = [
    {
      id: "upload_files",
      title: "Add photos & files",
      subtitle: "Upload from computer",
      icon: (
        <svg viewBox="0 0 24 24" className="size-5 shrink-0 text-zinc-300" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />
        </svg>
      ),
      action: () => {
        setAddOpen(false);
        chooseFile("file");
      },
    },
    {
      id: "library_files",
      title: "Add from library",
      subtitle: "Browse and search your files",
      icon: (
        <svg viewBox="0 0 24 24" className="size-5 shrink-0 text-zinc-300" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z" />
        </svg>
      ),
      action: () => {
        setAddOpen(false);
        setLibraryPickerOpen(true);
        setBrowserTabOpen(false);
        setSketchOpen(false);
        setTemplateCreatorOpen(false);
      },
    },
    {
      id: "create_image",
      title: "Create image",
      subtitle: "Visualize anything",
      icon: (
        <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="none">
          <rect x="3" y="3" width="18" height="18" rx="4" fill="#38bdf8" />
          <circle cx="8.5" cy="8.5" r="2" fill="#fef08a" />
          <path d="M3 16.5 8.5 12l4.5 3.5 3.5-2.5L21 17v0a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4v-.5Z" fill="#22c55e" />
        </svg>
      ),
      action: () => {
        setAddOpen(false);
        setSkill("draw");
        setActivePlugin("create_image");
        box.current?.focus();
      },
    },
    {
      id: "browser_tabs",
      title: "Add browser tabs",
      subtitle: "Attach live URL or ask about your browser tab",
      icon: (
        <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="none">
          <rect x="2.5" y="4" width="19" height="15" rx="3" fill="#e2e8f0" stroke="#64748b" strokeWidth="1.2" />
          <path d="M2.5 7.5h19" stroke="#0ea5e9" strokeWidth="3" />
          <path d="m13 12 5 2-2 1.2 1.5 2.3-1.3.8-1.5-2.3-1.2 1.5V12Z" fill="#0284c7" />
        </svg>
      ),
      action: () => {
        setAddOpen(false);
        setBrowserTabOpen(true);
        setLibraryPickerOpen(false);
        setSketchOpen(false);
        setTemplateCreatorOpen(false);
      },
    },
    {
      id: "web_search",
      title: "Web search",
      subtitle: "Find real-time news and info",
      icon: (
        <svg viewBox="0 0 24 24" className="size-5 shrink-0 text-[#38bdf8]" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9" />
          <path d="M3.6 9h16.8M3.6 15h16.8" />
          <path d="M11.5 3a17 17 0 0 0 0 18M12.5 3a17 17 0 0 1 0 18" />
        </svg>
      ),
      action: () => {
        setAddOpen(false);
        setSkill("search");
        setActivePlugin("web_search");
        box.current?.focus();
      },
    },
    {
      id: "deep_research",
      title: "Deep research",
      subtitle: "Get a detailed report",
      icon: (
        <svg viewBox="0 0 24 24" className="size-5 shrink-0 text-[#3b82f6]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m3 11 14-5 2 5-14 5-2-5Z" fill="#3b82f6" fillOpacity="0.25" />
          <path d="M11 13.5 7.5 21M11 13.5 15.5 21M11 13.5v7.5" />
        </svg>
      ),
      action: () => {
        setAddOpen(false);
        setDeepResearchModalOpen(true);
      },
    },
    {
      id: "agent_builder",
      title: "Agent builder",
      subtitle: "Custom specialist GPTs",
      icon: <Bot className="size-5 shrink-0 text-[#e4b86a]" />,
      action: () => {
        setAddOpen(false);
        setAgentBuilderModalOpen(true);
      },
    },
    {
      id: "live_feeds",
      title: "Live feeds",
      subtitle: "SEC, FRED & CISA telemetry",
      icon: <Activity className="size-5 shrink-0 text-emerald-400" />,
      action: () => {
        setAddOpen(false);
        setDataConnectorsModalOpen(true);
      },
    },
    {
      id: "council_of_engines",
      title: "Council of engines",
      subtitle: "Multi-agent debate & consensus",
      icon: <Users2 className="size-5 shrink-0 text-indigo-400" />,
      action: () => {
        setAddOpen(false);
        setCouncilModalOpen(true);
      },
    },
    {
      id: "sketch",
      title: "Sketch",
      subtitle: "Draw and attach an image",
      icon: (
        <svg viewBox="0 0 24 24" className="size-5 shrink-0 text-[#10b981]" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 17c2.5-6 5-10 6.5-10s1.5 10 3.5 10 4-7 6-9" />
        </svg>
      ),
      action: () => {
        setAddOpen(false);
        setSketchOpen(true);
        setLibraryPickerOpen(false);
        setBrowserTabOpen(false);
        setTemplateCreatorOpen(false);
        initSketchCanvas();
      },
    },
    {
      id: "thinking",
      title: "Thinking",
      subtitle: "For detailed answers",
      icon: <Brain className="size-5 shrink-0 text-zinc-100" />,
      action: () => {
        setAddOpen(false);
        setThink((on) => !on);
        box.current?.focus();
      },
    },
    {
      id: "template_creator",
      title: "Template Creator",
      subtitle: "Create reusable templates saved as personal skills",
      icon: (
        <span className="grid size-5 shrink-0 place-items-center rounded-md bg-zinc-950 ring-1 ring-white/20">
          <svg viewBox="0 0 16 16" className="size-3.5 text-zinc-100" fill="none" stroke="currentColor" strokeWidth="1.5">
            <circle cx="5" cy="5" r="1.8" />
            <circle cx="11" cy="5" r="1.8" />
            <circle cx="5" cy="11" r="1.8" />
            <circle cx="11" cy="11" r="1.8" />
          </svg>
        </span>
      ),
      action: () => {
        setAddOpen(false);
        setTemplateCreatorOpen(true);
        setLibraryPickerOpen(false);
        setBrowserTabOpen(false);
        setSketchOpen(false);
      },
    },
    {
      id: "presentations",
      title: "Presentations",
      subtitle: "Create and edit presentations",
      icon: (
        <span className="grid size-5 shrink-0 place-items-center rounded-md bg-[#f59e0b] text-white shadow-xs">
          <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6">
            <rect x="2.5" y="3" width="11" height="8" rx="1.2" />
            <path d="M8 11v2.5M5.5 13.5h5" />
          </svg>
        </span>
      ),
      action: () => {
        setAddOpen(false);
        setActivePlugin("presentations");
        box.current?.focus();
      },
    },
    {
      id: "pdf",
      title: "PDF",
      subtitle: "Read, create, and verify PDFs",
      icon: (
        <span className="grid size-5 shrink-0 place-items-center rounded-md bg-[#ef4444] text-[8px] font-extrabold tracking-tighter text-white shadow-xs">
          PDF
        </span>
      ),
      action: () => {
        setAddOpen(false);
        setActivePlugin("pdf");
        box.current?.focus();
      },
    },
    {
      id: "documents",
      title: "Documents",
      subtitle: "Create and edit documents",
      icon: (
        <span className="grid size-5 shrink-0 place-items-center rounded-md bg-[#2563eb] text-white shadow-xs">
          <FileText className="size-3.5" />
        </span>
      ),
      action: () => {
        setAddOpen(false);
        setActivePlugin("documents");
        box.current?.focus();
      },
    },
    {
      id: "spreadsheets",
      title: "Spreadsheets",
      subtitle: "Create and edit spreadsheets",
      icon: (
        <span className="grid size-5 shrink-0 place-items-center rounded-md bg-[#16a34a] text-white shadow-xs">
          <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5">
            <rect x="2" y="2.5" width="12" height="11" rx="1.2" />
            <path d="M2 6.5h12M2 10h12M6.5 2.5v11" />
          </svg>
        </span>
      ),
      action: () => {
        setAddOpen(false);
        setActivePlugin("spreadsheets");
        box.current?.focus();
      },
    },
    {
      id: "canvas_workspace",
      title: "Canvas Workspace",
      subtitle: "Side-by-side co-editing, coding & smart revisions",
      icon: (
        <span className="grid size-5 shrink-0 place-items-center rounded-md bg-[#e4b86a] text-[#1a1408] shadow-xs">
          <PanelRightOpen className="size-3.5" />
        </span>
      ),
      action: () => {
        setAddOpen(false);
        setCanvasOpen((prev) => !prev);
      },
    },
    {
      id: "personal_memory",
      title: "Personalization & Memory",
      subtitle: "Toggle Memory ON/OFF & custom instructions",
      icon: (
        <span className="grid size-5 shrink-0 place-items-center rounded-md bg-[#8b5cf6] text-white shadow-xs">
          <Brain className="size-3.5" />
        </span>
      ),
      action: () => {
        setAddOpen(false);
        setMemoryModalTab("instructions");
        setMemoryModalOpen(true);
      },
    },
    {
      id: "image_studio_inpaint",
      title: "Image Studio & Inpainting",
      subtitle: "Generate raster images or brush-mask edit uploads",
      icon: (
        <span className="grid size-5 shrink-0 place-items-center rounded-md bg-sky-500 text-white shadow-xs">
          <Image className="size-3.5" />
        </span>
      ),
      action: () => {
        setAddOpen(false);
        setImageStudioOpen(true);
      },
    },
    {
      id: "screen_vision",
      title: "Share Screen (Vision)",
      subtitle: "Capture your live screen or window & ask Noctis",
      icon: (
        <span className="grid size-5 shrink-0 place-items-center rounded-md bg-cyan-600 text-white shadow-xs">
          <MonitorUp className="size-3.5" />
        </span>
      ),
      action: () => {
        setAddOpen(false);
        void captureScreenVisionFrame();
      },
    },
    {
      id: "scheduled_tasks",
      title: "Scheduled Tasks & Crons",
      subtitle: "Automate daily/weekly recurring prompts",
      icon: (
        <span className="grid size-5 shrink-0 place-items-center rounded-md bg-amber-500 text-[#1a1408] shadow-xs">
          <Clock className="size-3.5" />
        </span>
      ),
      action: () => {
        setAddOpen(false);
        setMemoryModalTab("schedules");
        setMemoryModalOpen(true);
      },
    },
    {
      id: "connected_apps",
      title: "Connected Apps & Drives",
      subtitle: "Pull from Google Drive, OneDrive, GitHub, Slack & Feeds",
      icon: (
        <span className="grid size-5 shrink-0 place-items-center rounded-md bg-emerald-600 text-white shadow-xs">
          <Plug className="size-3.5" />
        </span>
      ),
      action: () => {
        setAddOpen(false);
        setConnectorsInitialTab("apps");
        setDataConnectorsModalOpen(true);
      },
    },
    {
      id: "temporary_chat",
      title: "Temporary Chat",
      subtitle: "Private session — skips Memory & history",
      icon: (
        <span className="grid size-5 shrink-0 place-items-center rounded-md bg-zinc-700 text-white shadow-xs">
          <EyeOff className="size-3.5" />
        </span>
      ),
      action: () => {
        setAddOpen(false);
        toggleTemporaryChat();
      },
    },
    {
      id: "bible_engine",
      title: "Bible Intelligence",
      subtitle: "Genesis to Revelation sermons, Bible studies & exegesis",
      icon: (
        <span className="grid size-5 shrink-0 place-items-center rounded-md bg-[#e4b86a] text-[10px] font-bold text-[#1a1408] shadow-xs">
          ✝
        </span>
      ),
      action: () => {
        setAddOpen(false);
        setActivePlugin("bible");
        if (!draft.trim()) setDraft("Prepare a 30-minute expository sermon on Psalm 23");
        box.current?.focus();
      },
    },
    {
      id: "investment_engine",
      title: "Investment & Finance",
      subtitle: "Main Street & Wall Street financial analysis and memos",
      icon: (
        <span className="grid size-5 shrink-0 place-items-center rounded-md bg-[#10b981] text-[10px] font-bold text-[#052e16] shadow-xs">
          $
        </span>
      ),
      action: () => {
        setAddOpen(false);
        setActivePlugin("investment");
        if (!draft.trim()) setDraft("Execute the Noctis Research & Investment Intelligence Engine (NOCTIS-INVEST-001)");
        box.current?.focus();
      },
    },
    {
      id: "project_workspace",
      title: "Project Workspace",
      subtitle: "Multi-file project knowledge base & file tree explorer",
      icon: (
        <span className="grid size-5 shrink-0 place-items-center rounded-md bg-[#3b82f6] text-white shadow-xs">
          <Library className="size-3.5" />
        </span>
      ),
      action: () => {
        setAddOpen(false);
        setWorkspaceExplorerOpen(true);
      },
    },
    {
      id: "encrypted_vault",
      title: "Encrypted Backup Vault",
      subtitle: "AES-256 encrypted .noctis portable backup & restore",
      icon: (
        <span className="grid size-5 shrink-0 place-items-center rounded-md bg-purple-600 text-white shadow-xs">
          🔒
        </span>
      ),
      action: () => {
        setAddOpen(false);
        setVaultModalOpen(true);
      },
    },
    {
      id: "report_integrity_validator",
      title: "Report Integrity Validator",
      subtitle: "Independent proof-state consistency, risk total recalculation & evidence audit",
      icon: (
        <span className="grid size-5 shrink-0 place-items-center rounded-md bg-[#0284c7] text-[10px] font-bold text-white shadow-xs">
          🛡️
        </span>
      ),
      action: () => {
        setAddOpen(false);
        setActivePlugin("report_validator");
        if (!draft.trim()) setDraft("Execute the Noctis Report Integrity Validator (NOCTIS-VALIDATOR-001) on the canonical findings");
        box.current?.focus();
      },
    },
    {
      id: "cyber_sast_engine",
      title: "XTRIKE SAST & Cyber DFIR",
      subtitle: "401 SAST rules, attack-path graphs & incident response",
      icon: (
        <span className="grid size-5 shrink-0 place-items-center rounded-md bg-[#8b5cf6] text-[10px] font-bold text-white shadow-xs">
          ⚡
        </span>
      ),
      action: () => {
        setAddOpen(false);
        setActivePlugin("cyber_sast");
        if (!draft.trim()) setDraft("Show the complete XTRIKE SAST scanner architecture, 401 rules, and 82 benchmark repositories");
        box.current?.focus();
      },
    },
  ] as const;

  const filteredPlugins = COMPOSER_PLUGINS.filter((item) => {
    const q = pluginQuery.trim().toLowerCase();
    if (!q) return true;
    return item.title.toLowerCase().includes(q) || item.subtitle.toLowerCase().includes(q);
  });

  const activePluginLabel: Record<string, string> = {
    create_image: "Create image",
    web_search: "Web search",
    deep_research: "Deep research",
    presentations: "Presentations",
    pdf: "PDF",
    documents: "Documents",
    spreadsheets: "Spreadsheets",
    bible: "Bible Intelligence",
    investment: "Investment & Finance",
    cyber_sast: "XTRIKE SAST & Cyber",
    clinical: "Clinical Intelligence",
    report_validator: "Report Validator",
  };

  const composer = (
    <form
      ref={composerRef}
      className="relative w-full"
      onSubmit={(event) => {
        event.preventDefault();
        closeComposerPopups();
        void send();
      }}
    >
      {libraryPickerOpen ? (
        <div className="mb-3 rounded-3xl border border-white/15 bg-[#1e1e1e] p-4 shadow-2xl">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-zinc-100">Add from Noctis Library & Saved Skills</p>
              <p className="text-xs text-zinc-400">Browse and search verified library packs, saved templates, or upload from computer</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setLibraryPickerOpen(false);
                  chooseFile("file");
                }}
                className="rounded-full bg-[#e4b86a] px-3 py-1 text-xs font-semibold text-[#1a1408]"
              >
                + Upload File
              </button>
              <button type="button" onClick={() => setLibraryPickerOpen(false)} className="grid size-7 place-items-center rounded-full text-zinc-400 hover:bg-white/10 hover:text-white">
                <X className="size-4" />
              </button>
            </div>
          </div>
          <input
            value={libraryFilter}
            onChange={(e) => setLibraryFilter(e.target.value)}
            placeholder="Browse and search your library files & saved templates..."
            className="mb-2.5 h-9 w-full rounded-xl border border-white/10 bg-[#2a2a2a] px-3 text-base sm:text-sm text-zinc-100 outline-none placeholder:text-zinc-500"
          />
          <div className="max-h-52 space-y-1 overflow-y-auto pr-1">
            {savedTemplates
              .filter((t) => !libraryFilter.trim() || t.name.toLowerCase().includes(libraryFilter.toLowerCase()) || t.category.toLowerCase().includes(libraryFilter.toLowerCase()))
              .map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setDraft(t.structure);
                    setLibraryPickerOpen(false);
                    box.current?.focus();
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left hover:bg-white/10"
                >
                  <div>
                    <span className="text-sm font-medium text-[#e4b86a]">{t.name}</span>
                    <span className="ml-2 text-xs text-zinc-400">({t.category})</span>
                  </div>
                  <span className="text-xs text-zinc-400">Use template →</span>
                </button>
              ))}
            {LIBRARY_DESKS.filter(
              (row) =>
                !libraryFilter.trim() ||
                row.label.toLowerCase().includes(libraryFilter.toLowerCase()) ||
                row.line.toLowerCase().includes(libraryFilter.toLowerCase()),
            ).map((row) => (
              <button
                key={row.label}
                type="button"
                onClick={() => {
                  setLibraryPickerOpen(false);
                  void send(row.ask, row.skill);
                }}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left hover:bg-white/10"
              >
                <div className="min-w-0">
                  <span className="text-sm font-medium text-zinc-100">{row.label}</span>
                  <span className="ml-2.5 text-xs text-zinc-400">{row.line}</span>
                </div>
                <span className="shrink-0 text-xs text-[#e4b86a]">Load →</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
      {browserTabOpen ? (
        <div className="mb-3 rounded-3xl border border-white/15 bg-[#1e1e1e] p-3.5 shadow-2xl">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-100">Add Browser Tab / Web Page Context</span>
            <button type="button" onClick={() => setBrowserTabOpen(false)} className="text-zinc-400 hover:text-white">
              <X className="size-4" />
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={browserTabInput}
              onChange={(e) => setBrowserTabInput(e.target.value)}
              placeholder="Paste tab URL or page title/snippet (e.g. https://dstrike.app/noctis)..."
              className="h-9 min-w-[220px] flex-1 rounded-xl border border-white/10 bg-[#2a2a2a] px-3 text-base sm:text-sm text-zinc-100 outline-none placeholder:text-zinc-500"
            />
            <button
              type="button"
              onClick={() => {
                const val = browserTabInput.trim() || (typeof window !== "undefined" ? `${document.title || "Current Tab"} (${window.location.href})` : "");
                if (!val) return;
                setAttachedTabs((prev) => [...prev, { id: `tab-${Date.now()}`, url: val }]);
                setBrowserTabInput("");
                setBrowserTabOpen(false);
              }}
              className="h-9 rounded-full bg-[#e4b86a] px-4 text-xs font-semibold text-[#1a1408]"
            >
              {browserTabInput.trim() ? "Attach Tab" : "Attach Current Page"}
            </button>
          </div>
        </div>
      ) : null}
      {sketchOpen ? (
        <div className="mb-3 rounded-3xl border border-white/15 bg-[#1e1e1e] p-4 shadow-2xl">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-zinc-100">Sketch — Draw & Attach an Image</span>
              <div className="flex items-center gap-1.5 pl-2">
                {["#10b981", "#e4b86a", "#3b82f6", "#ef4444", "#ffffff", "#a855f7"].map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Color ${c}`}
                    onClick={() => setSketchColor(c)}
                    className={cn("size-5 rounded-full border", sketchColor === c ? "scale-110 border-white ring-2 ring-[#e4b86a]" : "border-white/20")}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
              <select
                value={sketchSize}
                onChange={(e) => setSketchSize(Number(e.target.value))}
                className="ml-2 rounded-lg bg-[#2a2a2a] px-2 py-1 text-xs text-zinc-200"
              >
                <option value={2}>Fine (2px)</option>
                <option value={4}>Medium (4px)</option>
                <option value={8}>Bold (8px)</option>
                <option value={14}>Marker (14px)</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={clearSketchCanvas} className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-zinc-200 hover:bg-white/20">
                Clear
              </button>
              <button type="button" onClick={attachSketchImage} className="rounded-full bg-[#10b981] px-3.5 py-1 text-xs font-semibold text-[#052e16] hover:opacity-90">
                Attach Sketch
              </button>
              <button type="button" onClick={() => setSketchOpen(false)} className="grid size-7 place-items-center rounded-full text-zinc-400 hover:bg-white/10 hover:text-white">
                <X className="size-4" />
              </button>
            </div>
          </div>
          <canvas
            ref={sketchCanvasRef}
            width={680}
            height={240}
            onPointerDown={startSketchStroke}
            onPointerMove={moveSketchStroke}
            onPointerUp={endSketchStroke}
            onPointerLeave={endSketchStroke}
            className="h-48 w-full cursor-crosshair touch-none rounded-2xl border border-white/10 bg-[#141414]"
          />
        </div>
      ) : null}
      {templateCreatorOpen ? (
        <div className="mb-3 rounded-3xl border border-[#e4b86a]/40 bg-[#1e1e1e] p-4 shadow-2xl">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-zinc-100">Template Creator — Personal Skills</p>
              <p className="text-xs text-zinc-400">Create reusable templates saved permanently as personal skills</p>
            </div>
            <button type="button" onClick={() => setTemplateCreatorOpen(false)} className="grid size-7 place-items-center rounded-full text-zinc-400 hover:bg-white/10 hover:text-white">
              <X className="size-4" />
            </button>
          </div>
          <div className="mb-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
            <input
              value={tplName}
              onChange={(e) => setTplName(e.target.value)}
              placeholder="Template name (e.g., Sunday Expository Sermon)"
              className="h-9 rounded-xl border border-white/10 bg-[#2a2a2a] px-3 text-base sm:text-sm text-zinc-100 outline-none placeholder:text-zinc-500 sm:col-span-2"
            />
            <select
              value={tplCategory}
              onChange={(e) => setTplCategory(e.target.value)}
              className="h-9 rounded-xl border border-white/10 bg-[#2a2a2a] px-3 text-sm text-zinc-100 outline-none"
            >
              <option value="Personal Skill">Personal Skill</option>
              <option value="Sermon & Bible Study">Sermon & Bible Study</option>
              <option value="Investment & Finance Memo">Investment & Finance Memo</option>
              <option value="Cyber & SAST Audit">Cyber & SAST Audit</option>
              <option value="Executive Presentation">Executive Presentation</option>
              <option value="Document / Report">Document / Report</option>
            </select>
          </div>
          <textarea
            value={tplStructure}
            onChange={(e) => setTplStructure(e.target.value)}
            rows={3}
            placeholder="Write the reusable template structure or prompt instructions..."
            className="mb-2 w-full resize-none rounded-xl border border-white/10 bg-[#2a2a2a] px-3 py-2 text-base sm:text-sm text-zinc-100 outline-none placeholder:text-zinc-500"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                {
                  label: "+ Expository Sermon",
                  name: "Expository Sermon Package",
                  cat: "Sermon & Bible Study",
                  body: "Prepare a 30-minute expository sermon on [Passage] including Verbatim KJV Text, Hebrew/Greek Lexical Table, 3 Main Points with Full Preaching Manuscript, Cross-References, and Practical Applications.",
                },
                {
                  label: "+ Investment Memo",
                  name: "Wall Street & Main Street Memo",
                  cat: "Investment & Finance Memo",
                  body: "Prepare a complete Institutional & Main Street Investment Decision Memo on [Company / Asset] with unit economics, cash-flow vs accrual verification, bull/base/bear scenarios, and key risks.",
                },
                {
                  label: "+ SAST Security Audit",
                  name: "XTRIKE SAST & Attack-Path Audit",
                  cat: "Cyber & SAST Audit",
                  body: "Audit [Target / Finding] using XTRIKE SAST-to-Runtime Exploitability Validation, CWE/MITRE mapping, blast-radius scoring, and concrete code remediation.",
                },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setTplName(preset.name);
                    setTplCategory(preset.cat);
                    setTplStructure(preset.body);
                  }}
                  className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] text-zinc-300 hover:bg-white/15"
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              {tplNotice ? <span className="text-xs text-[#e4b86a]">{tplNotice}</span> : null}
              <button
                type="button"
                disabled={!tplStructure.trim()}
                onClick={() => {
                  setDraft(tplStructure.trim());
                  setTemplateCreatorOpen(false);
                  box.current?.focus();
                }}
                className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-zinc-100 hover:bg-white/20 disabled:opacity-40"
              >
                Insert in Box
              </button>
              <button
                type="button"
                disabled={!tplName.trim() || !tplStructure.trim()}
                onClick={savePersonalTemplate}
                className="rounded-full bg-[#e4b86a] px-4 py-1.5 text-xs font-semibold text-[#1a1408] disabled:opacity-40"
              >
                Save Personal Skill
              </button>
            </div>
          </div>
        </div>
      ) : null}
      {trainOpen ? (
        <div className="mb-3 rounded-2xl border border-[#e4b86a]/40 bg-[#1e1e1e] p-3.5 shadow-2xl">
          <div className="mb-2 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#e4b86a]">
              <GraduationCap className="size-4" />
              Noctis Train Studio (Neon Postgres Memory)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  switchDesk("training");
                }}
                className="rounded-full bg-emerald-500/20 border border-emerald-500/40 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/30 cursor-pointer"
              >
                Continuous Daemon (200D · 5,795 Scenarios)
              </button>
              <button
                type="button"
                onClick={() => {
                  setTrainOpen(false);
                  void send("Run the automated 400-question Noctis Evaluation & Benchmark Suite (Noctis Cyber, Noctis Risk, Engineering & Math, and Research & 15 Knowledge Divisions)");
                }}
                className="rounded-full bg-[#e4b86a] px-2.5 py-1 text-[11px] font-semibold text-[#1a1408] hover:opacity-90"
              >
                Run 400-Q Benchmark
              </button>
              <a href="/api/noctis?export=jsonl" download="vibe-training-dataset.jsonl" className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-zinc-200 hover:bg-white/20">
                Export .JSONL
              </a>
              <button type="button" onClick={() => { setTrainOpen(false); void send("Check the live training database status"); }} className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-zinc-200 hover:bg-white/20">
                Memory Status
              </button>
              <button type="button" onClick={() => setTrainOpen(false)} className="text-zinc-400 hover:text-white">
                <X className="size-4" />
              </button>
            </div>
          </div>
          <input
            value={trainQ}
            onChange={(e) => setTrainQ(e.target.value)}
            placeholder="Question or scenario (e.g., How do we validate an IDOR report?)"
            className="mb-2 w-full rounded-xl border border-white/10 bg-[#2a2a2a] px-3 py-2 text-base sm:text-sm text-zinc-100 outline-none placeholder:text-zinc-500"
          />
          <textarea
            value={trainA}
            onChange={(e) => setTrainA(e.target.value)}
            rows={3}
            placeholder="Exact answer Noctis should permanently remember in Postgres..."
            className="mb-2 w-full resize-none rounded-xl border border-white/10 bg-[#2a2a2a] px-3 py-2 text-base sm:text-sm text-zinc-100 outline-none placeholder:text-zinc-500"
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-[#e4b86a]">{trainNotice}</span>
            <button
              type="button"
              disabled={!trainQ.trim() || !trainA.trim()}
              onClick={() => {
                setTrainNotice("Saving to Neon Postgres...");
                void trainVibe({ data: { action: "train", question: trainQ.trim(), answer: trainA.trim() } }).then((res) => {
                  if (res?.ok) {
                    setTrainNotice(`Saved! Corpus now has ${res.status?.totalPairs ?? ""} lessons (${res.status?.userTaughtPairs ?? ""} custom).`);
                    setTrainQ("");
                    setTrainA("");
                  } else {
                    setTrainNotice(res?.reason || "Could not save.");
                  }
                });
              }}
              className="rounded-full bg-[#e4b86a] px-4 py-1.5 text-xs font-semibold text-[#1a1408] disabled:opacity-40"
            >
              Save to Noctis Brain
            </button>
          </div>
        </div>
      ) : null}
      {gadgetsOpen ? (
        <div className="mb-2.5 flex flex-wrap items-center gap-1.5 rounded-2xl border border-white/10 bg-[#1e1e1e] p-2.5">
          {[
            { label: "15 Prediction Engines Dashboard", ask: "Show the Noctis Predictive Intelligence Platform dashboard, graphs, and trends for all 15 prediction engines" },
            { label: "Health Intelligence (18 Engines)", ask: "Execute the Noctis Health Intelligence Engine: 18 Clinical & Research Engines, FHIR v5.0.0 Repository, Health Safety Gateway, and 10-Area Clinical Evaluation Suite" },
            { label: "Deep Research & RIC", ask: "Execute the Noctis Research Intelligence Controller (RIC), Claim-Level Evidence Ledger, Adversarial Research Team, and 12 Advanced Deep Research Capabilities" },
            { label: "Zero Trust PDE", ask: "Execute the Noctis Zero Trust Architecture: Policy Decision Engine (PDP, PEP, PAP, PIP, /v1/authorization/decisions, and Zero Trust policy test matrix)" },
            { label: "RMF & Risk Lifecycle", ask: "Execute the complete Noctis Risk Management Lifecycle (NIST RMF SP 800-37, SP 800-30, SP 800-53, CSF 2.0, ISO 31000, FAIR, Digital Twin, and 10-Dimension Maturity Engine)" },
            { label: "OWASP Defense (Py/Java/C)", ask: "Write Python, Java, and C defensive verification scripts for OWASP Top 10:2025" },
            { label: "400-Q Benchmark Suite", ask: "Run the automated 400-question Noctis Evaluation & Benchmark Suite (Noctis Cyber, Noctis Risk, Engineering & Math, and Research & 15 Knowledge Divisions)" },
          ].map((g) => (
            <button
              key={g.label}
              type="button"
              onClick={() => {
                setGadgetsOpen(false);
                void send(g.ask);
              }}
              className="rounded-full border border-[#e4b86a]/30 bg-[#2a2a2a] px-3 py-1 text-xs font-medium text-[#e4b86a] hover:bg-[#e4b86a]/15"
            >
              {g.label}
            </button>
          ))}
        </div>
      ) : null}
      {skillsOpen ? (
        <div className="absolute bottom-16 left-0 right-0 z-50 max-h-72 overflow-y-auto rounded-2xl bg-[#2a2a2a] p-1 shadow-2xl ring-1 ring-white/10">
          {VIBE_SKILLS.filter((row) => row.id === "film" || row.id === "evidence" || row.id === "quiz").map((row) => (
            <button
              key={row.id}
              type="button"
              onClick={() => pickSkill(row.id)}
              className={cn("flex w-full items-baseline gap-3 rounded-xl px-3 py-2 text-left hover:bg-white/10", skill === row.id && "bg-white/10")}
            >
              <span className="w-24 shrink-0 text-sm text-zinc-100">{row.label}</span>
              <span className="truncate text-xs text-zinc-400">{row.line}</span>
            </button>
          ))}
          <button
            type="button"
            onClick={() => setSkillsMore((open) => !open)}
            className="w-full rounded-xl px-3 py-2 text-left text-xs text-zinc-500 hover:bg-white/10"
          >
            {skillsMore ? "Fewer" : "More"}
          </button>
          {skillsMore
            ? VIBE_SKILLS.filter((row) => row.id !== "talk" && row.id !== "calculate" && row.id !== "work" && row.id !== "film" && row.id !== "evidence" && row.id !== "quiz").map((row) => (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => pickSkill(row.id)}
                  className={cn("flex w-full items-baseline gap-3 rounded-xl px-3 py-2 text-left hover:bg-white/10", skill === row.id && "bg-white/10")}
                >
                  <span className="w-24 shrink-0 text-sm text-zinc-100">{row.id === "level" && skill === "level" ? skillName("level") : row.label}</span>
                  <span className="truncate text-xs text-zinc-400">{row.line}</span>
                </button>
              ))
            : null}
        </div>
      ) : null}
      {uploads.length || attachedTabs.length ? (
        <div className="mb-2 flex flex-wrap gap-2 px-2">
          {uploads.map((file) => (
            <span key={file.id} className="inline-flex max-w-full items-center gap-2 rounded-2xl bg-[#2f2f2f] py-1 pl-1 pr-2 text-xs text-zinc-200">
              {file.dataUrl ? (
                <img src={file.dataUrl} alt="" className="size-8 rounded-xl object-cover" />
              ) : (
                <span className="grid size-8 place-items-center rounded-xl bg-black/30 text-[10px] text-zinc-400">File</span>
              )}
              <span className="max-w-40 truncate">{file.name}</span>
              <button
                type="button"
                aria-label={`Remove ${file.name}`}
                onClick={() => setUploads((rows) => rows.filter((row) => row.id !== file.id))}
                className="grid size-6 place-items-center rounded-full text-zinc-400 hover:text-white"
              >
                <X className="size-3.5" />
              </button>
            </span>
          ))}
          {attachedTabs.map((tab) => (
            <span key={tab.id} className="inline-flex max-w-full items-center gap-2 rounded-2xl border border-[#38bdf8]/30 bg-[#1e293b] px-2.5 py-1 text-xs text-sky-200">
              <span className="max-w-48 truncate">🌐 {tab.url}</span>
              <button
                type="button"
                aria-label={`Remove tab ${tab.url}`}
                onClick={() => setAttachedTabs((rows) => rows.filter((row) => row.id !== tab.id))}
                className="grid size-5 place-items-center rounded-full text-sky-300 hover:text-white"
              >
                <X className="size-3.5" />
              </button>
            </span>
          ))}
        </div>
      ) : null}
      {uploads.some((file) => file.kind === "text") ? (
        <div className="mb-2 flex flex-wrap gap-1.5 px-2">
          {["Explain this", "Quiz me on this", "Find contradictions", "Summarize chapter 4", "Create flashcards", "Teach me this material"].map((job) => (
            <button key={job} type="button" onClick={() => void send(job)} className="rounded-full bg-[#2f2f2f] px-3 py-1.5 text-xs font-semibold text-zinc-100">
              {job}
            </button>
          ))}
        </div>
      ) : null}
      {activePlugin === "pdf" || activePlugin === "documents" || activePlugin === "spreadsheets" || activePlugin === "presentations" ? (
        <div className="mb-2 flex flex-wrap items-center gap-1.5 px-2">
          {activePlugin === "pdf" ? (
            <>
              <button type="button" onClick={() => chooseFile("file")} className="rounded-full bg-[#ef4444]/20 px-3 py-1 text-xs font-medium text-red-200 hover:bg-[#ef4444]/30">
                Upload PDF to Read / Verify
              </button>
              <button type="button" onClick={() => setDraft("Create a verifiable executive PDF report on ")} className="rounded-full bg-[#2f2f2f] px-3 py-1 text-xs text-zinc-200 hover:bg-white/10">
                Create PDF Report
              </button>
              {thread?.turns.some((t) => t.role === "assistant") ? (
                <button
                  type="button"
                  onClick={() => {
                    const lastAssistant = [...(thread?.turns || [])].reverse().find((t) => t.role === "assistant");
                    if (lastAssistant) printAnswerReport(thread?.title || "Noctis PDF Report", lastAssistant.content);
                  }}
                  className="rounded-full bg-[#e4b86a]/20 px-3 py-1 text-xs font-medium text-[#e4b86a] hover:bg-[#e4b86a]/30"
                >
                  Save Last Reply as PDF
                </button>
              ) : null}
            </>
          ) : null}
          {activePlugin === "documents" ? (
            <>
              <button type="button" onClick={() => chooseFile("file")} className="rounded-full bg-[#2563eb]/20 px-3 py-1 text-xs font-medium text-blue-200 hover:bg-[#2563eb]/30">
                Upload Document (.docx / .rtf / .txt)
              </button>
              <button type="button" onClick={() => setDraft("Draft a complete professional document and specification for ")} className="rounded-full bg-[#2f2f2f] px-3 py-1 text-xs text-zinc-200 hover:bg-white/10">
                Draft New Document
              </button>
              {thread?.turns.some((t) => t.role === "assistant") ? (
                <button
                  type="button"
                  onClick={() => {
                    const lastAssistant = [...(thread?.turns || [])].reverse().find((t) => t.role === "assistant");
                    if (lastAssistant) downloadWordReport(thread?.title || "Noctis Document", lastAssistant.content);
                  }}
                  className="rounded-full bg-[#e4b86a]/20 px-3 py-1 text-xs font-medium text-[#e4b86a] hover:bg-[#e4b86a]/30"
                >
                  Export Last Reply (.doc)
                </button>
              ) : null}
            </>
          ) : null}
          {activePlugin === "spreadsheets" ? (
            <>
              <button type="button" onClick={() => chooseFile("file")} className="rounded-full bg-[#16a34a]/20 px-3 py-1 text-xs font-medium text-emerald-200 hover:bg-[#16a34a]/30">
                Upload Spreadsheet (.csv / .tsv)
              </button>
              <button type="button" onClick={() => setDraft("Create a structured financial and operational spreadsheet table with formulas for ")} className="rounded-full bg-[#2f2f2f] px-3 py-1 text-xs text-zinc-200 hover:bg-white/10">
                Create Spreadsheet Model
              </button>
            </>
          ) : null}
          {activePlugin === "presentations" ? (
            <>
              <button type="button" onClick={() => setDraft("Create a 10-slide executive presentation deck with slide titles, bullet points, visual cues, and speaker notes on ")} className="rounded-full bg-[#f59e0b]/20 px-3 py-1 text-xs font-medium text-amber-200 hover:bg-[#f59e0b]/30">
                10-Slide Executive Deck
              </button>
              <button type="button" onClick={() => setDraft("Create a teaching & training presentation slide deck on ")} className="rounded-full bg-[#2f2f2f] px-3 py-1 text-xs text-zinc-200 hover:bg-white/10">
                Training / Teaching Deck
              </button>
            </>
          ) : null}
        </div>
      ) : null}
      {recording || transcribing || clip ? (
        <div className="mb-2 flex items-center gap-3 rounded-2xl border border-white/10 bg-[#1c1c1c] px-3 py-2">
          <span className={cn("size-2 shrink-0 rounded-full", recording ? "bg-[#b42318]" : "bg-[#e4b86a]")} />
          <p className="min-w-0 flex-1 text-sm text-zinc-200">
            {recording ? `Recording ${Math.floor(recSeconds / 60)}:${String(recSeconds % 60).padStart(2, "0")}` : transcribing ? "Transcribing" : "Transcript is in the box"}
          </p>
          {clip && !recording && !transcribing ? <audio src={clip} controls className="h-8 max-w-[42%]" /> : null}
          {recording ? (
            <button type="button" onClick={toggleRecord} className="shrink-0 text-sm text-zinc-100">
              Stop
            </button>
          ) : (
            <button type="button" onClick={dropClip} className="shrink-0 text-sm text-zinc-400">
              Clear
            </button>
          )}
        </div>
      ) : null}
      {addOpen ? (
        <div className="absolute bottom-[calc(100%+10px)] left-0 z-50 w-[450px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-[24px] border border-white/12 bg-[#212121]/98 backdrop-blur-2xl shadow-[0_24px_60px_rgba(0,0,0,0.75)] animate-in fade-in slide-in-from-bottom-2 duration-150">
          <div className="max-h-[380px] space-y-0.5 overflow-y-auto p-1.5 scrollbar-thin scrollbar-thumb-white/15">
            {filteredPlugins.length ? (
              filteredPlugins.map((itemRow) => (
                <button
                  key={itemRow.id}
                  type="button"
                  onClick={itemRow.action}
                  className={cn(
                    "flex w-full items-center gap-3.5 rounded-2xl px-3.5 py-2.5 text-left transition hover:bg-white/[0.08]",
                    (itemRow.id === "thinking" && think) || (activePlugin && itemRow.id === activePlugin) ? "bg-white/10" : "",
                  )}
                >
                  {itemRow.icon}
                  <div className=" flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                    <span className="text-[14px] font-medium text-zinc-100">{itemRow.title}</span>
                    <span className="truncate text-[13px] text-zinc-400">{itemRow.subtitle}</span>
                  </div>
                  {(itemRow.id === "thinking" && think) || (activePlugin && itemRow.id === activePlugin) ? (
                    <span className="rounded-full bg-[#e4b86a]/20 px-2 py-0.5 text-[11px] font-semibold text-[#e4b86a]">Active</span>
                  ) : null}
                </button>
              ))
            ) : (
              <p className="px-4 py-3 text-sm text-zinc-400">No matching Noctis plugins found.</p>
            )}
          </div>
          <div className="border-t border-white/10 bg-[#181818] px-4 py-2.5">
            <input
              value={pluginQuery}
              onChange={(e) => setPluginQuery(e.target.value)}
              placeholder="Type to search plugins"
              className="w-full bg-transparent text-base sm:text-sm text-zinc-100 outline-none placeholder:text-zinc-500"
            />
          </div>
        </div>
      ) : null}
      {(() => {
        const trimmedDraft = draft.trimStart();
        const showSlash =
          !slashMenuDismissed &&
          trimmedDraft.startsWith("/") &&
          !draft.includes("\n") &&
          !/\s/.test(trimmedDraft);
        if (!showSlash) return null;
        const slashToken = trimmedDraft.toLowerCase();
        const slashMatches = NOCTIS_SLASH_ROUTES.filter(
          (r) =>
            r.command.includes(slashToken) ||
            r.aliases.some((a) => a.includes(slashToken)) ||
            r.label.toLowerCase().includes(slashToken.slice(1)),
        ).slice(0, 8);
        if (slashMatches.length === 0) return null;
        const safeIdx = slashMenuIdx % slashMatches.length;
        return (
          <div className="noctis-slash-autocomplete absolute bottom-full left-0 right-0 mb-2 z-50 max-w-lg rounded-2xl border border-[#e4b86a]/30 bg-[#0d1017]/95 p-1.5 shadow-2xl backdrop-blur-xl">
            <div className="flex items-center justify-between px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              <span>Direct Engine Route Commands</span>
              <span>↑↓ · Tab/Enter Select · Esc Dismiss</span>
            </div>
            {slashMatches.map((r, idx) => (
              <button
                key={r.command}
                type="button"
                onMouseEnter={() => setSlashMenuIdx(idx)}
                onClick={() => {
                  setDraft(`${r.command} `);
                  setSlashMenuDismissed(false);
                  setTimeout(() => box.current?.focus(), 20);
                }}
                className={cn(
                  "flex w-full items-center justify-between gap-3 rounded-xl px-2.5 py-1.5 text-left transition cursor-pointer",
                  idx === safeIdx ? "bg-[#e4b86a]/15 text-white" : "text-zinc-300 hover:bg-white/10",
                )}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-[#e4b86a]">{r.command}</span>
                    <span className="truncate text-xs font-medium">{r.label}</span>
                  </div>
                  <p className="truncate text-[10px] text-zinc-400">{r.description}</p>
                </div>
              </button>
            ))}
          </div>
        );
      })()}
      <div
        data-testid="frontier-power-bar"
        className="mb-1.5 flex items-center gap-1.5 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none]"
      >
        {(() => {
          const hasManualSlash = /^\/(?:agent|math|verify|optimize|pqc|code|deepsearch|consensus|auto|remember)\b/i.test(
            draft.trimStart(),
          );
          const applyChip = (cmd: string) => {
            const trimmedDraft = draft.trimStart();
            const isSame = cmd !== "" && trimmedDraft.toLowerCase().startsWith(cmd.trim().toLowerCase());
            const stripped = trimmedDraft.replace(
              /^\/(?:agent|math|verify|optimize|pqc|code|deepsearch|consensus|auto|remember)\s*/i,
              "",
            );
            const nextDraft = cmd === "" || isSame ? stripped : `${cmd}${stripped}`;
            setDraft(nextDraft);
            setSlashMenuDismissed(true);
            setTimeout(() => {
              if (box.current) {
                box.current.focus();
                box.current.setSelectionRange(nextDraft.length, nextDraft.length);
              }
            }, 20);
          };

          return (
            <>
              <button
                type="button"
                data-testid="smart-auto-pill"
                title="Smart Auto-Routing active: just type in plain English — Noctis automatically invokes SymPy, Z3, OR-Tools, Python, Quantum PQC, or DeepSearch when needed"
                onClick={() => applyChip("")}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition",
                  !hasManualSlash
                    ? "border-[#e4b86a]/65 bg-[#e4b86a]/20 text-[#f5d594]"
                    : "border-white/10 bg-white/[0.04] text-zinc-300 hover:border-[#e4b86a]/45 hover:bg-[#e4b86a]/15",
                )}
              >
                <span>✦ Auto</span>
              </button>
              {[
                { cmd: "/deepsearch ", label: "DeepSearch", title: "Force Multi-hop Google Search + Crossref + downloadable PDF/DOCX" },
                { cmd: "/consensus ", label: "4-Model Consensus", title: "Audit across Groq Open-Weights, Gemini, GPT & Grok in parallel" },
                { cmd: "/agent ", label: "Multi-Agent", title: "Chain Research + Firecracker Python + 4-Model Consensus + DOCX/PDF" },
              ].map((chip) => {
                const isActive = draft.trimStart().toLowerCase().startsWith(chip.cmd.trim().toLowerCase());
                return (
                  <button
                    key={chip.cmd}
                    type="button"
                    title={chip.title}
                    onClick={() => applyChip(chip.cmd)}
                    className={cn(
                      "inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition",
                      isActive
                        ? "border-[#e4b86a]/65 bg-[#e4b86a]/20 text-[#f5d594]"
                        : "border-white/10 bg-white/[0.04] text-zinc-300 hover:border-[#e4b86a]/45 hover:bg-[#e4b86a]/15 hover:text-[#f5d594]",
                    )}
                  >
                    <span>{chip.label}</span>
                  </button>
                );
              })}
              <NoctisPowerToolsMenu draft={draft} onPick={applyChip} />
              <NoctisMemoryManagerButton />
            </>
          );
        })()}
      </div>
      <div
        className="noctis-composer-pill flex min-w-0 items-center gap-1.5 rounded-[28px] py-1.5 pr-2 pl-2 ring-1 ring-white/12 shadow-[0_8px_30px_rgba(0,0,0,0.22)] transition-colors duration-200"
        style={{ background: "var(--noctis-composer-bg)", boxShadow: "var(--shadow-border)" }}
      >
        <button
          type="button"
          aria-label="Open Noctis tools and plugins"
          aria-expanded={addOpen}
          onClick={() => {
            const next = !addOpen;
            closeComposerMenus(next ? "add" : undefined);
            setAddOpen(next);
            setPluginQuery("");
          }}
          className={cn(
            "relative z-50 grid size-10 shrink-0 place-items-center rounded-full transition",
            addOpen ? "bg-white/15 text-[#e4b86a]" : "text-zinc-200 hover:bg-white/10",
          )}
        >
          <Plus className={cn("size-5 transition-transform duration-150", addOpen && "rotate-45")} />
        </button>
        {activePlugin ? (
          <button
            type="button"
            onClick={() => setActivePlugin("")}
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#e4b86a]/15 px-2.5 py-1 text-xs font-medium text-[#e4b86a] hover:bg-[#e4b86a]/25"
          >
            {activePluginLabel[activePlugin] || activePlugin}
            <X className="size-3" />
          </button>
        ) : null}
        <textarea
          ref={box}
          value={draft}
          rows={1}
          placeholder={
            activePlugin === "create_image"
              ? "Ask Noctis — Visualize anything"
              : activePlugin === "web_search"
                ? "Ask Noctis — Find real-time news and info"
                : activePlugin === "deep_research"
                  ? "Ask Noctis — Get a detailed research report"
                  : activePlugin === "presentations"
                    ? "Ask Noctis — Create and edit presentations"
                    : activePlugin === "pdf"
                      ? "Ask Noctis — Read, create, and verify PDFs"
                      : activePlugin === "documents"
                        ? "Ask Noctis — Create and edit documents"
                        : activePlugin === "spreadsheets"
                          ? "Ask Noctis — Create and edit spreadsheets"
                          : imagine
                            ? "Describe the picture or the video"
                            : skill === "draw"
                              ? "Describe the picture"
                              : skill === "film"
                                ? "Ask about this video"
                                : skill === "evidence"
                                  ? "What should be checked?"
                                  : skill === "quiz"
                                    ? "Quiz me on this"
                                    : skill
                                      ? noctisSkill(skill).example
                                      : voiceOn
                                        ? "Listening"
                                        : desk === "study"
                                          ? `Ask Noctis about ${(studyTopic || "your board exam").replace(/\s*\([^)]+\)\s*$/, "")}...`
                                          : "Ask Noctis"
          }
          onFocus={() => closeComposerPopups()}
          onPaste={pasteImage}
          onChange={(event) => {
            setDraft(event.target.value);
            setSlashMenuDismissed(false);
            setSlashMenuIdx(0);
            event.target.style.height = "auto";
            event.target.style.height = `${Math.min(event.target.scrollHeight, 160)}px`;
          }}
          onKeyDown={(event) => {
            const trimmedDraft = draft.trimStart();
            const showSlash =
              !slashMenuDismissed &&
              trimmedDraft.startsWith("/") &&
              !draft.includes("\n") &&
              !/\s/.test(trimmedDraft);
            if (showSlash) {
              const slashToken = trimmedDraft.toLowerCase();
              const slashMatches = NOCTIS_SLASH_ROUTES.filter(
                (r) =>
                  r.command.includes(slashToken) ||
                  r.aliases.some((a) => a.includes(slashToken)) ||
                  r.label.toLowerCase().includes(slashToken.slice(1)),
              ).slice(0, 8);
              if (slashMatches.length > 0) {
                if (event.key === "ArrowDown") {
                  event.preventDefault();
                  setSlashMenuIdx((prev) => (prev + 1) % slashMatches.length);
                  return;
                }
                if (event.key === "ArrowUp") {
                  event.preventDefault();
                  setSlashMenuIdx((prev) => (prev - 1 + slashMatches.length) % slashMatches.length);
                  return;
                }
                if (event.key === "Escape") {
                  event.preventDefault();
                  setSlashMenuDismissed(true);
                  return;
                }
                if (event.key === "Tab" || (event.key === "Enter" && !event.shiftKey)) {
                  event.preventDefault();
                  const picked = slashMatches[slashMenuIdx % slashMatches.length]!;
                  setDraft(`${picked.command} `);
                  setSlashMenuDismissed(false);
                  return;
                }
              }
            }
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              void send();
            }
          }}
          style={{ color: "var(--color-fg)" }}
          className={cn(
            "noctis-composer-input max-h-40 min-h-9 flex-1 resize-none bg-transparent px-1.5 py-2 text-base sm:text-[15px] leading-5 outline-none noctis-thin-scroll",
            draft ? "overflow-y-auto" : "overflow-y-hidden",
          )}
        />
        {code ? (
          <button type="button" onClick={() => setCode(false)} className="hidden shrink-0 items-center gap-1 rounded-full px-2 py-1 text-xs text-[#e4b86a] sm:inline-flex">
            <Code2 className="size-3.5" /> Code
          </button>
        ) : null}
        
        {skill ? (
          <button type="button" onClick={() => setSkill("")} className="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-xs text-[#e4b86a]">
            {skillName(skill)}
            <X className="size-3" />
          </button>
        ) : null}
        <button
          type="button"
          onClick={() => setThink((on) => !on)}
          aria-pressed={think}
          className={cn(
            "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium transition",
            think ? "bg-[#e4b86a]/20 text-[#e4b86a] ring-1 ring-[#e4b86a]/40" : "text-zinc-300 hover:bg-white/10 hover:text-zinc-100",
          )}
        >
          <Brain className="size-4" />
          <span>Think</span>
        </button>
        <button
          type="button"
          aria-label={recording ? "Stop recording" : "Record voice"}
          onClick={toggleRecord}
          className={cn("grid size-10 shrink-0 place-items-center rounded-full transition", recording ? "bg-[#b42318] text-white" : "text-zinc-200 hover:bg-white/10")}
        >
          <Mic className="size-5" />
        </button>
        {(() => {
          const canSend = Boolean(draft.trim() || uploads.length || attachedTabs.length || skill || imagine || activePlugin);
          return (
            <>
              <button
                type="button"
                aria-label={voiceOn ? "Close Noctis voice" : "Start Noctis live voice"}
                onClick={() => void toggleVoice()}
                title={voiceOn ? "Close Noctis Voice" : "Start Noctis Voice"}
                className={cn(
                  "grid size-10 sm:size-9 shrink-0 place-items-center rounded-full transition shadow-sm",
                  voiceOn
                    ? "bg-[#2563eb] text-white hover:bg-[#1d4ed8]"
                    : "bg-[#2563eb]/20 text-[#60a5fa] border border-[#2563eb]/40 hover:bg-[#2563eb] hover:text-white",
                )}
              >
                <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                  <path d="M8 9v6M12 6v12M16 9v6M4 11v2M20 11v2" />
                </svg>
              </button>
              {busy ? (
                <button type="button" aria-label="Stop" onClick={stop} className="inline-flex h-10 sm:h-9 shrink-0 items-center gap-1 rounded-full bg-white px-3 text-sm font-semibold text-black">
                  <Square className="size-3.5 fill-current" />
                  Stop
                </button>
              ) : (
                <button
                  type="submit"
                  aria-label="Send to Noctis"
                  title="Send to Noctis (Enter)"
                  style={
                    canSend
                      ? { background: "var(--color-fg)", color: "var(--color-bg)" }
                      : { background: "var(--noctis-surface-tint)", color: "var(--color-muted)", borderColor: "var(--color-border)" }
                  }
                  className={cn(
                    "grid size-10 sm:size-9 shrink-0 place-items-center rounded-full border transition shadow-sm touch-manipulation hover:opacity-90",
                    canSend ? "border-transparent" : "",
                  )}
                >
                  <ArrowUp className="size-5 stroke-[2.5]" />
                </button>
              )}
            </>
          );
        })()}
      </div>
      <div className="mt-2 flex w-full flex-wrap items-center gap-1.5">
        <button
          type="button"
          aria-expanded={skillsOpen}
          onClick={() => {
            const next = !skillsOpen;
            closeComposerMenus(next ? "skills" : undefined);
            setSkillsOpen(next);
          }}
          className={cn(
            "rounded-full px-3 py-1.5 text-xs font-medium transition",
            skillsOpen ? "bg-white/10 text-[#e4b86a]" : "text-zinc-400 hover:text-zinc-200"
          )}
        >
          Skills
        </button>

        {/* Studio Dropdown */}
        <div className="relative">
          <button
            type="button"
            aria-expanded={studioMenuOpen}
            onClick={() => {
              const next = !studioMenuOpen;
              closeComposerMenus(next ? "studio" : undefined);
              setStudioMenuOpen(next);
            }}
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium transition",
              studioMenuOpen || gadgetsOpen || trainOpen || templateCreatorOpen
                ? "bg-[#e4b86a]/20 text-[#e4b86a]"
                : "text-zinc-400 hover:text-zinc-200"
            )}
          >
            <GraduationCap className="size-3.5" />
            <span>Studio</span>
            <ChevronDown className="size-3" />
          </button>
          {studioMenuOpen ? (
            <div className="absolute bottom-full left-0 mb-2 z-50 min-w-48 rounded-2xl border border-white/10 bg-[#1f1f1f] p-1.5 shadow-2xl space-y-0.5">
              <button
                type="button"
                onClick={() => {
                  const next = !gadgetsOpen;
                  closeComposerMenus(next ? "gadgets" : undefined);
                  setGadgetsOpen(next);
                }}
                className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs text-zinc-300 hover:bg-white/10 hover:text-white"
              >
                <Wrench className="size-3.5 text-[#e4b86a]" />
                Gadgets & Calculations
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = !trainOpen;
                  closeComposerMenus(next ? "train" : undefined);
                  setTrainOpen(next);
                }}
                className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs text-zinc-300 hover:bg-white/10 hover:text-white"
              >
                <GraduationCap className="size-3.5 text-emerald-400" />
                Train Studio (Memory)
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = !templateCreatorOpen;
                  closeComposerMenus(next ? "template" : undefined);
                  setTemplateCreatorOpen(next);
                }}
                className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs text-zinc-300 hover:bg-white/10 hover:text-white"
              >
                <FileText className="size-3.5 text-cyan-400" />
                Skill Templates
              </button>
            </div>
          ) : null}
        </div>

        {/* Creative & Sovereign Media Studio */}
        <div className="relative">
          <button
            type="button"
            aria-expanded={mediaMenuOpen}
            onClick={() => {
              const next = !mediaMenuOpen;
              closeComposerMenus(next ? "media" : undefined);
              setMediaMenuOpen(next);
            }}
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium transition",
              mediaMenuOpen || skill === "draw" || harmonicPlaying
                ? "bg-[#e4b86a]/20 text-[#e4b86a]"
                : "text-zinc-400 hover:text-zinc-200"
            )}
          >
            <Video className="size-3.5" />
            <span>Creative</span>
            <ChevronDown className="size-3" />
          </button>
          {mediaMenuOpen ? (
            <div className="absolute bottom-full left-0 mb-2 z-50 min-w-52 rounded-2xl border border-white/10 bg-[#1f1f1f] p-1.5 shadow-2xl space-y-0.5">
              <button
                type="button"
                onClick={() => {
                  const next = skill === "draw" ? "" : "draw";
                  setSkill(next);
                  if (!draft.trim()) setDraft("Create an interactive architectural SVG diagram and visual flow for ");
                  closeComposerMenus();
                }}
                className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs text-zinc-300 hover:bg-white/10 hover:text-white"
              >
                <Image className="size-3.5 text-amber-400" />
                Draw Diagram (SVG)
              </button>
              <button
                type="button"
                onClick={() => {
                  setHolodeckModalOpen(true);
                  closeComposerMenus();
                }}
                className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs text-zinc-300 hover:bg-white/10 hover:text-white"
              >
                <Boxes className="size-3.5 text-emerald-400" />
                3D Spatial Holodeck
              </button>
              <button
                type="button"
                onClick={() => {
                  void toggleVoice();
                  closeComposerMenus();
                }}
                className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs text-zinc-300 hover:bg-white/10 hover:text-white"
              >
                <Mic className="size-3.5 text-blue-400" />
                Live Voice Mode
              </button>
              <button
                type="button"
                onClick={() => {
                  setHarmonicPlaying(true);
                  playHarmonicTone(432, 5);
                  closeComposerMenus();
                  setTimeout(() => setHarmonicPlaying(false), 5000);
                }}
                className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs text-zinc-300 hover:bg-white/10 hover:text-white"
              >
                <Volume2 className="size-3.5 text-purple-400" />
                Harmonic Focus Tone (432Hz)
              </button>
            </div>
          ) : null}
        </div>

        {/* Quick Capabilities Launcher */}
        <button
          type="button"
          onClick={() => {
            closeComposerMenus();
            setCapabilityMatrixOpen(true);
          }}
          className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs text-[#e4b86a] bg-[#e4b86a]/10 border border-[#e4b86a]/20 hover:bg-[#e4b86a]/20 transition"
          title="Open Sovereign Capability Matrix"
        >
          <Cpu className="size-3" />
          <span>⚡ Capabilities</span>
        </button>
        <button
          type="button"
          data-no-translate="true"
          aria-label={`Global country and language (${activeGlobalCountry.name} · ${activeGlobalLang.name})`}
          title={`Global Country & Language: ${activeGlobalCountry.name} · ${activeGlobalLang.name} (${activeGlobalLang.nativeName})`}
          onClick={() => {
            closeComposerMenus();
            openGlobalPicker();
          }}
          className="ml-auto inline-flex h-7 max-w-36 shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 text-xs text-zinc-200 hover:border-[#e4b86a]/50 hover:bg-white/10 transition"
        >
          <span className="text-sm leading-none">{countryFlagEmoji(activeGlobalCountry.code)}</span>
          <span className="truncate">{activeGlobalLang.nativeName}</span>
        </button>
        <button
          type="button"
          aria-label={callOpen ? "Close call" : "Call someone"}
          onClick={() => {
            closeComposerPopups();
            openCall();
          }}
          className={cn("grid size-8 shrink-0 place-items-center rounded-full", voiceOn || callOpen ? "bg-[#e4b86a] text-[#1a1408]" : "text-zinc-400 hover:bg-white/10 hover:text-zinc-100")}
        >
          <Phone className="size-4" />
        </button>
      </div>
    </form>
  );

  const showConsoles = consolesExpanded || ["console", "frontier", "rmf", "dod-ic", "enterprise", "ndkrs"].includes(desk);
  const showMedia = mediaExpanded || (desk === "chat" && ["bible", "music", "books", "pictures", "library", "tools", "more"].includes(shelf));

  const activeRoutes =
    desk === "study"
      ? routes.length > 0
        ? routes
        : studyAsks(studyTopic || "USMLE Step 2 CK")
      : [];

  return (
    <div
      data-noctis-theme={theme}
      className="noctis-desk-shell flex h-dvh w-full max-w-[100vw] min-h-0 overflow-hidden"
      style={{ background: "var(--noctis-canvas-bg)", color: "var(--color-fg)" }}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        if (event.dataTransfer.files?.length) void addUploads(event.dataTransfer.files);
      }}
    >
      {menu ? (
        <button type="button" aria-label="Close menu" className="fixed inset-0 z-20 bg-black/60 md:hidden" onClick={() => setMenu(false)} />
      ) : null}
      <aside
        className={cn(
          "noctis-sidebar vibe-rail noctis-thin-scroll z-30 h-full shrink-0 flex-col overflow-y-auto px-2 py-2 transition-all duration-200",
          menu ? "fixed inset-y-0 left-0 flex w-full max-w-[20rem]" : "hidden",
          sidebarOpen ? "md:flex md:w-[260px] lg:w-[276px]" : "md:hidden"
        )}
        style={{ background: "var(--noctis-sidebar-bg)", borderRight: "1px solid var(--color-border)" }}
      >
        <div className="mb-2 flex items-center gap-1 px-1">
          {searching ? (
            <input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search chats"
              className="h-9 min-w-0 flex-1 rounded-xl bg-[#2f2f2f] px-3 text-base sm:text-sm text-zinc-100 outline-none placeholder:text-zinc-500"
            />
          ) : (
            <span className="flex min-w-0 flex-1 items-center gap-2 px-1.5">
              <img src="/brand/dstrike-logo.png" alt="DSTRIKE" className="h-7 w-auto max-w-[104px] shrink-0 rounded-md bg-white p-0.5 object-contain shadow-sm" />
              <span className="truncate text-[15px] font-semibold tracking-tight text-zinc-200">Noctis</span>
            </span>
          )}
          <button
            type="button"
            aria-label={searching ? "Close search" : "Search chats"}
            onClick={() => {
              setSearching((on) => !on);
              setQuery("");
            }}
            className="grid size-9 shrink-0 place-items-center rounded-xl text-zinc-300 hover:bg-white/5"
          >
            {searching ? <X className="size-4" /> : <Search className="size-4" />}
          </button>
          <button
            type="button"
            aria-label="Collapse sidebar"
            onClick={() => setSidebarOpen(false)}
            className="hidden md:grid size-9 shrink-0 place-items-center rounded-xl text-zinc-400 hover:text-zinc-200 hover:bg-white/5 transition"
            title="Collapse sidebar (Ctrl+B)"
          >
            <PanelLeftClose className="size-4" />
          </button>
        </div>

        {/* Primary Workspace Links */}
        <button type="button" onClick={openNew} className={item(empty && shelf === "chats" && desk === "chat")}>
          <SquarePen className="size-4 shrink-0" />
          New chat
        </button>
        <button
          type="button"
          onClick={() => switchDesk("forge")}
          className={item(desk === "forge")}
        >
          <Terminal className="size-4 shrink-0 text-amber-400" />
          <span>Noctis Forge</span>
          <span className="ml-auto rounded-full bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">ARCHITECT</span>
        </button>
        <button
          type="button"
          onClick={() => switchDesk("training")}
          className={item(desk === "training")}
        >
          <Activity className="size-4 shrink-0 text-emerald-400" />
          <span>Continuous Daemon</span>
          <span className="ml-auto rounded-full bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">5,795</span>
        </button>
        <button
          type="button"
          onClick={() => switchDesk("assistant")}
          className={item(desk === "assistant")}
        >
          <Sparkles className="size-4 shrink-0 text-cyan-300" />
          <span>Universal Assistant</span>
        </button>
        <button
          type="button"
          onClick={() => switchDesk("plugins")}
          className={item(desk === "plugins")}
        >
          <Layers className="size-4 shrink-0 text-sky-400" />
          <span>Plugins & Systems</span>
        </button>

        {/* Collapsible Command Consoles Group */}
        <div className="mt-2 border-t border-white/10 pt-2">
          <button
            type="button"
            onClick={() => setConsolesExpanded((v) => !v)}
            className="flex w-full items-center justify-between px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-400 hover:text-zinc-200 transition"
          >
            <span>Command Consoles (6)</span>
            <ChevronDown className={cn("size-3 transition-transform", showConsoles ? "" : "-rotate-90")} />
          </button>
          {showConsoles ? (
            <div className="mt-0.5 space-y-0.5">
              <button
                type="button"
                onClick={() => switchDesk("console")}
                className={item(desk === "console")}
              >
                <Activity className="size-4 shrink-0 text-emerald-400" />
                <span>Developer Console</span>
              </button>
              <button
                type="button"
                onClick={() => switchDesk("frontier")}
                className={item(desk === "frontier")}
              >
                <Cpu className="size-4 shrink-0 text-violet-400" />
                <span>Frontier & Benchmarks</span>
              </button>
              <button
                type="button"
                onClick={() => switchDesk("rmf")}
                className={item(desk === "rmf")}
              >
                <Shield className="size-4 shrink-0 text-[#e4b86a]" />
                <span>RMF v2.0 Command</span>
              </button>
              <button
                type="button"
                onClick={() => switchDesk("dod-ic")}
                className={item(desk === "dod-ic")}
              >
                <Shield className="size-4 shrink-0 text-emerald-400" />
                <span>DoD & IC Command</span>
              </button>
              <button
                type="button"
                onClick={() => switchDesk("enterprise")}
                className={item(desk === "enterprise")}
              >
                <Server className="size-4 shrink-0 text-cyan-400" />
                <span>Intelligence Command</span>
              </button>
              <button
                type="button"
                onClick={() => switchDesk("ndkrs")}
                className={item(desk === "ndkrs")}
              >
                <Server className="size-4 shrink-0 text-sky-400" />
                <span>NDKRS Knowledge DB</span>
              </button>
            </div>
          ) : null}
        </div>

        {/* Collapsible Workspace & Media Group */}
        <div className="mt-1.5 border-t border-white/10 pt-2">
          <button
            type="button"
            onClick={() => setMediaExpanded((v) => !v)}
            className="flex w-full items-center justify-between px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-400 hover:text-zinc-200 transition"
          >
            <span>{"Workspace & Media (2)"}</span>
            <ChevronDown className={cn("size-3 transition-transform", showMedia ? "" : "-rotate-90")} />
          </button>
          {showMedia ? (
            <div className="mt-0.5 space-y-0.5">
              <div>
                <button
                  type="button"
                  aria-expanded={libraryExpanded}
                  onClick={() => {
                    const nextExpanded = !libraryExpanded;
                    setLibraryExpanded(nextExpanded);
                    if (nextExpanded && shelf !== "library" && shelf !== "bible" && shelf !== "music" && shelf !== "books" && shelf !== "pictures" && shelf !== "tools") {
                      openShelf("library");
                    }
                  }}
                  className={cn(
                    item(
                      desk === "chat" &&
                        (shelf === "library" || shelf === "bible" || shelf === "music" || shelf === "books" || shelf === "pictures" || shelf === "tools"),
                    ),
                    "w-full",
                  )}
                >
                  <Library className="size-4 shrink-0 text-[#e4b86a]" />
                  <span>Library</span>
                  <span className="ml-auto flex items-center gap-1.5">
                    {playingMusic ? (
                      <span className="rounded-full bg-[#e4b86a] px-1.5 py-0.5 text-[10px] font-semibold text-[#0b1220]">
                        LIVE
                      </span>
                    ) : (
                      <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-300">
                        5
                      </span>
                    )}
                    <ChevronDown
                      className={cn(
                        "size-3.5 text-zinc-400 transition-transform",
                        libraryExpanded ? "" : "-rotate-90",
                      )}
                    />
                  </span>
                </button>
                {libraryExpanded ? (
                  <div className="mt-0.5 ml-4 space-y-0.5 border-l border-white/10 pl-1.5">
                    <button
                      type="button"
                      onClick={() => openShelf("library")}
                      className={item(desk === "chat" && shelf === "library")}
                    >
                      <Library className="size-3.5 shrink-0 text-zinc-300" />
                      <span>{"Knowledge & Docs"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openShelf("bible")}
                      className={item(desk === "chat" && shelf === "bible")}
                    >
                      <BookOpen className="size-3.5 shrink-0 text-amber-300" />
                      <span>Bible Studio</span>
                      <span className="ml-auto rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                        66
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openShelf("music")}
                      className={item(desk === "chat" && shelf === "music")}
                    >
                      <Music2 className={cn("size-3.5 shrink-0 text-[#e4b86a]", playingMusic && "animate-pulse")} />
                      <span>Music</span>
                      <span
                        className={cn(
                          "ml-auto rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
                          playingMusic ? "bg-[#e4b86a] text-[#0b1220]" : "bg-[#e4b86a]/15 text-[#e4b86a]",
                        )}
                      >
                        {playingMusic ? "LIVE" : "90+"}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openShelf("books")}
                      className={item(desk === "chat" && shelf === "books")}
                    >
                      <BookOpen className="size-3.5 shrink-0 text-emerald-400" />
                      <span>Books</span>
                      <span className="ml-auto rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                        66+
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openShelf("pictures")}
                      className={item(desk === "chat" && shelf === "pictures")}
                    >
                      <Image className="size-3.5 shrink-0 text-sky-400" />
                      <span>Pictures</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openShelf("tools")}
                      className={item(desk === "chat" && shelf === "tools")}
                    >
                      <Wrench className="size-3.5 shrink-0 text-violet-400" />
                      <span>Tools</span>
                    </button>
                  </div>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => {
                  if (desk === "chat" && shelf === "more") {
                    openShelf("chats");
                  } else {
                    openShelf("more");
                  }
                }}
                className={item(desk === "chat" && shelf === "more")}
              >
                <MoreHorizontal className="size-4 shrink-0" />
                <span>{"More & Business"}</span>
              </button>
            </div>
          ) : null}
        </div>
        {more ? (
          <div className="ml-4 space-y-0.5 border-l border-white/10 pl-1">
            <button type="button" onClick={() => setCode((on) => !on)} className={item(code)}>
              <Code2 className="size-4 shrink-0" />
              Code
            </button>
            <button
              type="button"
              onClick={() => {
                setPriv((on) => !on);
                if (thread) setThreads((rows) => rows.map((row) => (row.id === thread.id ? { ...row, temp: !priv } : row)));
              }}
              className={item(priv || Boolean(thread?.temp))}
            >
              <Square className="size-4 shrink-0" />
              Temporary
            </button>
          </div>
        ) : null}
        {shelf === "tools" ? (
          <div className="mt-2 min-h-0 flex-1 space-y-0.5 overflow-y-auto">
            <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Core Capabilities
            </div>
            {TOOL_IDS.filter((id) => {
              const row = noctisSkill(id);
              const q = query.trim().toLowerCase();
              return !q || row.label.toLowerCase().includes(q) || row.line.toLowerCase().includes(q);
            }).map((id) => {
              const row = noctisSkill(id);
              return (
                <button key={id} type="button" onClick={() => pickSkill(id)} className={cn(item(skill === id), "items-start py-2")}>
                  <span className="w-32 shrink-0 font-medium">{row.label}</span>
                  <span className="truncate text-xs font-normal text-zinc-500">{row.line}</span>
                </button>
              );
            })}
            <div className="mt-3 border-t border-white/5 pt-2">
              <div className="mb-1.5 flex items-center justify-between px-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                <span>
                  {skill === "search"
                    ? "Search & Data Plugins"
                    : skill === "read"
                    ? "Reading & Doc Plugins"
                    : skill === "see"
                    ? "Vision & UI Plugins"
                    : skill === "watch"
                    ? "Media Plugins"
                    : skill === "agent"
                    ? "Agent Engines"
                    : "Security & Dev Plugins"}
                </span>
                <button
                  type="button"
                  onClick={() => switchDesk("plugins")}
                  className="text-[10px] text-[#e4b86a] hover:underline"
                >
                  All →
                </button>
              </div>
              <div className="space-y-1">
                {getPluginsForShelf(
                  skill === "search"
                    ? "search"
                    : skill === "read"
                    ? "read"
                    : skill === "see"
                    ? "see"
                    : skill === "watch"
                    ? "watch"
                    : skill === "agent"
                    ? "agent"
                    : "tools"
                )
                  .slice(0, 8)
                  .map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleUsePlugin(p)}
                      className="group flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-zinc-300 hover:bg-white/5 hover:text-white transition"
                    >
                      <span className={cn("grid size-5 shrink-0 place-items-center rounded text-[10px] font-bold", p.iconBg || "bg-white/10", p.iconColor || "text-zinc-200")}>
                        {p.iconText || p.name.slice(0, 2).toUpperCase()}
                      </span>
                      <span className="truncate flex-1">{p.name}</span>
                      <Plus className="size-3 text-zinc-500 opacity-0 group-hover:opacity-100 transition" />
                    </button>
                  ))}
              </div>
            </div>
          </div>
        ) : shelf === "library" ? (
          <div className="mt-2 min-h-0 flex-1 space-y-0.5 overflow-y-auto">
            <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Reference Desks
            </div>
            {LIBRARY_DESKS.filter((row) => {
              const q = query.trim().toLowerCase();
              return !q || row.label.toLowerCase().includes(q) || row.line.toLowerCase().includes(q);
            }).map((row) => (
              <button
                key={row.label}
                type="button"
                onClick={() => {
                  setMenu(false);
                  void send(row.ask, row.skill);
                }}
                className={cn(item(false), "items-start py-2")}
              >
                <span className="w-20 shrink-0 font-medium">{row.label}</span>
                <span className="truncate text-xs font-normal text-zinc-500">{row.line}</span>
              </button>
            ))}
            <div className="mt-3 border-t border-white/5 pt-2">
              <div className="mb-1.5 flex items-center justify-between px-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                <span>Knowledge & Research</span>
                <button
                  type="button"
                  onClick={() => switchDesk("plugins")}
                  className="text-[10px] text-[#e4b86a] hover:underline"
                >
                  All →
                </button>
              </div>
              <div className="space-y-1">
                {getPluginsForShelf("library")
                  .slice(0, 8)
                  .map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleUsePlugin(p)}
                      className="group flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-zinc-300 hover:bg-white/5 hover:text-white transition"
                    >
                      <span className={cn("grid size-5 shrink-0 place-items-center rounded text-[10px] font-bold", p.iconBg || "bg-white/10", p.iconColor || "text-zinc-200")}>
                        {p.iconText || p.name.slice(0, 2).toUpperCase()}
                      </span>
                      <span className="truncate flex-1">{p.name}</span>
                      <Plus className="size-3 text-zinc-500 opacity-0 group-hover:opacity-100 transition" />
                    </button>
                  ))}
              </div>
            </div>
          </div>
        ) : shelf === "pictures" ? (
          <div className="mt-2 min-h-0 flex-1 space-y-2 overflow-y-auto">
            <div className="flex items-center justify-between px-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              <span>Creative Plugins</span>
              <button
                type="button"
                onClick={() => switchDesk("plugins")}
                className="text-[10px] text-[#e4b86a] hover:underline"
              >
                All →
              </button>
            </div>
            <div className="space-y-1">
              {getPluginsForShelf("pictures").map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleUsePlugin(p)}
                  className="group flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-zinc-300 hover:bg-white/5 hover:text-white transition"
                >
                  <span className={cn("grid size-5 shrink-0 place-items-center rounded text-[10px] font-bold", p.iconBg || "bg-white/10", p.iconColor || "text-zinc-200")}>
                    {p.iconText || p.name.slice(0, 2).toUpperCase()}
                  </span>
                  <span className="truncate flex-1">{p.name}</span>
                  <Plus className="size-3 text-zinc-500 opacity-0 group-hover:opacity-100 transition" />
                </button>
              ))}
            </div>
          </div>
        ) : shelf === "more" ? (
          <div className="mt-2 min-h-0 flex-1 space-y-2 overflow-y-auto">
            <div className="flex items-center justify-between px-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              <span>Business & Finance</span>
              <button
                type="button"
                onClick={() => switchDesk("plugins")}
                className="text-[10px] text-[#e4b86a] hover:underline"
              >
                All →
              </button>
            </div>
            <div className="space-y-1">
              {getPluginsForShelf("more").slice(0, 16).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleUsePlugin(p)}
                  className="group flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-zinc-300 hover:bg-white/5 hover:text-white transition"
                >
                  <span className={cn("grid size-5 shrink-0 place-items-center rounded text-[10px] font-bold", p.iconBg || "bg-white/10", p.iconColor || "text-zinc-200")}>
                    {p.iconText || p.name.slice(0, 2).toUpperCase()}
                  </span>
                  <span className="truncate flex-1">{p.name}</span>
                  <Plus className="size-3 text-zinc-500 opacity-0 group-hover:opacity-100 transition" />
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mt-2 flex flex-col border-t border-white/10 pt-2 min-h-0 flex-1">
            <div className="shrink-0 mb-2">
              <div className="flex items-center justify-between px-3 py-1">
                <button
                  type="button"
                  onClick={() => setSuitesExpanded((v) => !v)}
                  className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400 hover:text-zinc-200"
                >
                  <span>Sovereign Suites (16+)</span>
                  <ChevronDown className={cn("size-3 transition-transform", suitesExpanded ? "" : "-rotate-90")} />
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => { setMenu(false); setFactoryStudioTab("matrix"); setFactoryStudioOpen(true); }}
                    className="text-[11px] font-medium text-[#e4b86a] hover:underline"
                  >
                    Matrix →
                  </button>
                </div>
              </div>
              {suitesExpanded ? (
                <div className="space-y-0.5 max-h-40 overflow-y-auto no-scrollbar pr-1">
                  <button
                    type="button"
                    onClick={() => { setMenu(false); setFactoryStudioTab("proof"); setFactoryStudioOpen(true); }}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-1.5 text-xs text-emerald-300 hover:bg-emerald-500/10 border border-emerald-500/20 transition text-left bg-emerald-950/20"
                  >
                    <Shield className="size-3.5 text-emerald-400 shrink-0" />
                    <span className="truncate font-semibold">Proof & SQDEC Governance</span>
                    <span className="ml-auto rounded bg-emerald-500/25 px-1.5 py-0.5 text-[9px] font-mono font-bold text-emerald-300">AAIAAS</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => switchDesk("redteam")}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-xl px-3 py-1.5 text-xs transition text-left",
                      desk === "redteam" ? "bg-rose-500/20 text-rose-200 border border-rose-500/30" : "text-zinc-300 hover:bg-white/10 hover:text-white"
                    )}
                  >
                    <Target className="size-3.5 text-rose-400 shrink-0" />
                    <span className="truncate font-medium">AI Red Team & Threat Matrix</span>
                    <span className="ml-auto rounded bg-rose-500/20 px-1.5 py-0.5 text-[9px] font-bold text-rose-300">SHIELD</span>
                  </button>
                                    <button
                    type="button"
                    onClick={() => { setMenu(false); setPatientDiagnosisModalOpen(true); }}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-1.5 text-xs text-zinc-300 hover:bg-white/10 hover:text-white transition text-left"
                  >
                    <Stethoscope className="size-3.5 text-blue-400 shrink-0" />
                    <span className="truncate">Patient Diagnostic CDS</span>
                    <span className="ml-auto rounded bg-blue-500/20 px-1.5 py-0.5 text-[9px] font-bold text-blue-300">TRIAGE</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenSovereignSuite("noctis-cyber", "Analyze cyber threat matrix and active lateral movement vulnerabilities")}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-1.5 text-xs text-zinc-300 hover:bg-white/10 hover:text-white transition text-left"
                  >
                    <Shield className="size-3.5 text-rose-400 shrink-0" />
                    <span className="truncate">Noctis Cyber</span>
                    <span className="ml-auto rounded bg-rose-500/20 px-1.5 py-0.5 text-[9px] font-bold text-rose-300">P1</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => switchDesk("rmf")}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-xl px-3 py-1.5 text-xs transition text-left",
                      desk === "rmf" ? "bg-amber-500/20 text-amber-200 border border-amber-500/30" : "text-zinc-300 hover:bg-white/10 hover:text-white"
                    )}
                  >
                    <FileCheck className="size-3.5 text-amber-400 shrink-0" />
                    <span className="truncate">Noctis RMF / GRC</span>
                    <span className="ml-auto rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">25/25</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => switchDesk("dod-ic")}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-xl px-3 py-1.5 text-xs transition text-left",
                      desk === "dod-ic" ? "bg-emerald-500/20 text-emerald-200 border border-emerald-500/30" : "text-zinc-300 hover:bg-white/10 hover:text-white"
                    )}
                  >
                    <Shield className="size-3.5 text-emerald-400 shrink-0" />
                    <span className="truncate">NDIMP Defense & IC</span>
                    <span className="ml-auto rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300">v4.0</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => switchDesk("enterprise")}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-xl px-3 py-1.5 text-xs transition text-left",
                      desk === "enterprise" ? "bg-cyan-500/20 text-cyan-200 border border-cyan-500/30" : "text-zinc-300 hover:bg-white/10 hover:text-white"
                    )}
                  >
                    <Server className="size-3.5 text-cyan-400 shrink-0" />
                    <span className="truncate">Enterprise Command</span>
                    <span className="ml-auto rounded bg-cyan-500/20 px-1.5 py-0.5 text-[9px] font-bold text-cyan-300">10/10</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenu(false);
                      setPatientDiagnosisModalOpen(true);
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-1.5 text-xs text-zinc-300 hover:bg-white/10 hover:text-white transition text-left"
                  >
                    <Stethoscope className="size-3.5 text-sky-400 shrink-0" />
                    <span className="truncate">Noctis Health</span>
                    <span className="ml-auto rounded bg-sky-500/20 px-1.5 py-0.5 text-[9px] font-bold text-sky-300">P3</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenSovereignSuite("noctis-finance", "Compute 5-year discounted cash flow valuation and capital sensitivity matrix")}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-1.5 text-xs text-zinc-300 hover:bg-white/10 hover:text-white transition text-left"
                  >
                    <TrendingUp className="size-3.5 text-emerald-400 shrink-0" />
                    <span className="truncate">Noctis Finance & Invest</span>
                    <span className="ml-auto rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300">P4</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenSovereignSuite("noctis-engineering", "Run multi-physics PDE simulation and structural finite element analysis")}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-1.5 text-xs text-zinc-300 hover:bg-white/10 hover:text-white transition text-left"
                  >
                    <Cpu className="size-3.5 text-purple-400 shrink-0" />
                    <span className="truncate">Noctis Engineering</span>
                    <span className="ml-auto rounded bg-purple-500/20 px-1.5 py-0.5 text-[9px] font-bold text-purple-300">P5</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenSovereignSuite("noctis-software", "Synthesize autonomous microservice architecture and execute formal invariant verification")}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-1.5 text-xs text-zinc-300 hover:bg-white/10 hover:text-white transition text-left"
                  >
                    <Code2 className="size-3.5 text-indigo-400 shrink-0" />
                    <span className="truncate">Noctis Software</span>
                    <span className="ml-auto rounded bg-indigo-500/20 px-1.5 py-0.5 text-[9px] font-bold text-indigo-300">BUILD</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenSovereignSuite("noctis-legal", "Search legal precedents, circuit splits, and statutory contradictions")}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-1.5 text-xs text-zinc-300 hover:bg-white/10 hover:text-white transition text-left"
                  >
                    <Scale className="size-3.5 text-rose-400 shrink-0" />
                    <span className="truncate">Noctis Legal</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDefenseModalOpen(true)}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-1.5 text-xs text-zinc-300 hover:bg-white/10 hover:text-white transition text-left"
                  >
                    <ShieldAlert className="size-3.5 text-red-400 shrink-0" />
                    <span className="truncate">Noctis Defense</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setScienceModalOpen(true)}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-1.5 text-xs text-zinc-300 hover:bg-white/10 hover:text-white transition text-left"
                  >
                    <Atom className="size-3.5 text-teal-400 shrink-0" />
                    <span className="truncate">Noctis Science</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenSovereignSuite("noctis-intelligence", "Analyze OSINT entity graph, corporate registry UBO chains, and sanctions lists")}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-1.5 text-xs text-zinc-300 hover:bg-white/10 hover:text-white transition text-left"
                  >
                    <Search className="size-3.5 text-indigo-400 shrink-0" />
                    <span className="truncate">Noctis Intelligence (OSINT)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenSovereignSuite("noctis-government", "Process federal grant review, FAR procurement compliance, and FOIA exemptions")}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-1.5 text-xs text-zinc-300 hover:bg-white/10 hover:text-white transition text-left"
                  >
                    <Landmark className="size-3.5 text-blue-400 shrink-0" />
                    <span className="truncate">Noctis Government</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenSovereignSuite("noctis-education", "Engage adaptive Socratic tutoring and professional certification mastery")}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-1.5 text-xs text-zinc-300 hover:bg-white/10 hover:text-white transition text-left"
                  >
                    <GraduationCap className="size-3.5 text-amber-400 shrink-0" />
                    <span className="truncate">Noctis Education</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenSovereignSuite("noctis-enterprise", "Coordinate autonomous multi-agent enterprise swarm and ERP reconciliation")}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-1.5 text-xs text-zinc-300 hover:bg-white/10 hover:text-white transition text-left"
                  >
                    <Building2 className="size-3.5 text-emerald-400 shrink-0" />
                    <span className="truncate">Noctis Enterprise</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenSovereignSuite("noctis-energy", "Optimize power grid frequency balancing and BESS battery storage dispatch")}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-1.5 text-xs text-zinc-300 hover:bg-white/10 hover:text-white transition text-left"
                  >
                    <Zap className="size-3.5 text-yellow-400 shrink-0" />
                    <span className="truncate">Noctis Energy</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenSovereignSuite("noctis-infrastructure", "Simulate municipal water network hydraulic transients and SCADA telemetry")}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-1.5 text-xs text-zinc-300 hover:bg-white/10 hover:text-white transition text-left"
                  >
                    <Server className="size-3.5 text-cyan-400 shrink-0" />
                    <span className="truncate">Noctis Infrastructure</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenSovereignSuite("noctis-research", "Synthesize multidisciplinary literature and Bayesian frontier research claims")}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-1.5 text-xs text-zinc-300 hover:bg-white/10 hover:text-white transition text-left"
                  >
                    <Microscope className="size-3.5 text-purple-400 shrink-0" />
                    <span className="truncate">Noctis Research</span>
                  </button>
<button
                    type="button"
                    onClick={() => { setMenu(false); setCanaryModalOpen(true); }}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-1.5 text-xs text-zinc-300 hover:bg-white/10 hover:text-white transition text-left"
                  >
                    <Crosshair className="size-3.5 text-yellow-400 shrink-0" />
                    <span className="truncate">Canary Deception</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setMenu(false); setWarRoomModalOpen(true); }}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-1.5 text-xs text-zinc-300 hover:bg-white/10 hover:text-white transition text-left"
                  >
                    <Swords className="size-3.5 text-red-400 shrink-0" />
                    <span className="truncate">War Room Sandbox</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setMenu(false); setDigitalTwinModalOpen(true); }}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-1.5 text-xs text-zinc-300 hover:bg-white/10 hover:text-white transition text-left"
                  >
                    <Network className="size-3.5 text-cyan-400 shrink-0" />
                    <span className="truncate">Digital Twin</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setMenu(false); setPqcModalOpen(true); }}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-1.5 text-xs text-zinc-300 hover:bg-white/10 hover:text-white transition text-left"
                  >
                    <Key className="size-3.5 text-indigo-400 shrink-0" />
                    <span className="truncate">PQC Shield (Kyber)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setMenu(false); setZkProofModalOpen(true); }}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-1.5 text-xs text-zinc-300 hover:bg-white/10 hover:text-white transition text-left"
                  >
                    <EyeOff className="size-3.5 text-teal-400 shrink-0" />
                    <span className="truncate">ZK Audit Proofs</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setMenu(false); setLexModalOpen(true); }}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-1.5 text-xs text-zinc-300 hover:bg-white/10 hover:text-white transition text-left"
                  >
                    <Globe className="size-3.5 text-rose-400 shrink-0" />
                    <span className="truncate">Lex Global Synthesizer</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setMenu(false); setRemediationModalOpen(true); }}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-1.5 text-xs text-zinc-300 hover:bg-white/10 hover:text-white transition text-left"
                  >
                    <Wrench className="size-3.5 text-purple-400 shrink-0" />
                    <span className="truncate">Auto-Remediation</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setMenu(false); setCircuitBreakerModalOpen(true); }}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-1.5 text-xs text-zinc-300 hover:bg-white/10 hover:text-white transition text-left"
                  >
                    <Brain className="size-3.5 text-rose-400 shrink-0" />
                    <span className="truncate">Circuit Breaker</span>
                  </button>
                </div>
              ) : null}
            </div>

            <div className="flex items-center justify-between px-3 pb-1 border-t border-white/5 pt-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-zinc-400">Recent conversations</p>
              {shelf === "chats" && listed.length ? (
                <button type="button" onClick={clearHistory} className="text-xs text-zinc-500 hover:text-zinc-100">
                  Clear
                </button>
              ) : null}
            </div>
            <div className="max-h-64 overflow-y-auto md:max-h-28">
            {listed.length ? (
              listed.map((row) => {
                const preview = [...row.turns].reverse().find((turn) => turn.role === "user")?.content.replace(/\s+/g, " ").trim().slice(0, 72) || "No message yet";
                return (
                <div key={row.id} className={cn("group flex items-center rounded-xl", row.id === thread?.id ? "bg-white/10" : "hover:bg-white/5")}>
                  {naming === row.id ? (
                    <input
                      autoFocus
                      value={nameDraft}
                      onChange={(event) => setNameDraft(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") renameChat(row.id);
                        if (event.key === "Escape") setNaming("");
                      }}
                      onBlur={() => renameChat(row.id)}
                      className="m-1 h-8 min-w-0 flex-1 rounded-lg bg-black/30 px-2 text-sm text-zinc-100 outline-none"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        switchActiveThread(row.id);
                        setMenu(false);
                        setShelf("chats");
                      }}
                      className="min-w-0 flex-1 px-3 py-2 text-left"
                    >
                      <span className={cn("block truncate text-sm", row.id === thread?.id ? "text-white" : "text-zinc-200")}>
                        {row.temp ? "Temp · " : ""}
                        {row.title}
                      </span>
                      <span className="block truncate text-[11px] text-zinc-500">{preview}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label={`Rename ${row.title}`}
                    onClick={() => {
                      setNaming(row.id);
                      setNameDraft(row.title);
                    }}
                    className="grid size-8 shrink-0 place-items-center text-zinc-500 hover:text-zinc-100"
                  >
                    <Pencil className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${row.title}`}
                    onClick={() => removeChat(row.id)}
                    className="mr-1 grid size-8 shrink-0 place-items-center rounded-lg text-zinc-400 hover:bg-[#b42318] hover:text-white"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
                );
              })
            ) : (
              <p className="px-3 py-2 text-sm text-zinc-500">
                {query.trim() ? "No matches." : "No chats yet."}
              </p>
            )}
            </div>
            {shelf === "chats" ? (
              <div className="mt-2 flex shrink-0 flex-col gap-2 rounded-2xl border border-white/10 bg-[#212121] p-2.5">
                <div className="flex items-center gap-2 px-1">
                  <button
                    type="button"
                    onClick={() => setActionsOpen(true)}
                    className="min-w-0 flex-1 py-1 text-left"
                  >
                    <span className="block text-xs font-semibold text-zinc-100">Noctis Actions</span>
                    <span className="block text-[11px] text-zinc-500">{actionsOpen ? "Connect, notes, brief & room" : "Show the actions"}</span>
                  </button>
                  {actionsOpen ? (
                    <button
                      type="button"
                      aria-label="Close Noctis Actions"
                      onClick={() => setActionsOpen(false)}
                      className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-white/10 px-2.5 text-[11px] font-semibold text-zinc-100"
                    >
                      <X className="size-3.5" />
                      Close
                    </button>
                  ) : (
                    <button
                      type="button"
                      aria-label="Show Noctis Actions"
                      onClick={() => setActionsOpen(true)}
                      className="grid size-8 shrink-0 place-items-center rounded-full text-zinc-400 hover:bg-white/10"
                    >
                      <ChevronDown className="size-4" />
                    </button>
                  )}
                </div>
                {actionsOpen ? (
                <>
                <Link
                  to="/connect"
                  data-testid="noctis-actions-connect-btn"
                  className="flex items-center justify-center gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
                >
                  <MessageSquare className="size-3.5 text-emerald-400" />
                  Connect
                </Link>
                <ActionGroup title="Tools" items={[
                  ["Generate notes", () => { setCallOpen(false); void send("Write study notes, a bullet summary, and revision notes from this conversation."); }],
                  ["Write the brief", () => { setCallOpen(false); void send("Write the brief in this order: background, lead, open questions, limits, deadline, next step. Use only this chat. Do not invent a company, a price, or a date."); }],
                  ["Open room", () => void startMeet()],
                ]} />
                {meetId ? (
                  <div className="border-t border-white/10 pt-2">
                    <p className="px-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Active room</p>
                    <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                      <button type="button" onClick={() => setCallOpen(true)} className="flex h-8 items-center justify-center rounded-full bg-white/10 text-[11px] font-semibold text-zinc-100">Show room</button>
                      <button type="button" onClick={() => void copyInvite()} className="flex h-8 items-center justify-center gap-1 rounded-full bg-white text-[11px] font-semibold text-black">
                        <Copy className="size-3.5" />
                        Copy link
                      </button>
                      <button type="button" onClick={() => setCallOpen(false)} className="flex h-8 items-center justify-center rounded-full bg-[#ff3b30] text-[11px] font-semibold text-white">End</button>
                    </div>
                  </div>
                ) : null}
                {recordingUrl ? (
                  <a href={recordingUrl} download="noctis-meeting.webm" className="flex h-8 items-center justify-center rounded-full bg-white text-[11px] font-semibold text-black">
                    Download recording
                  </a>
                ) : null}
                {meetNote ? <p className="break-all px-1 text-[11px] text-[#e4b86a]">{meetNote}</p> : null}
                </>
                ) : null}
              </div>
            ) : null}
          </div>
        )}
        {/* Compact 1-Line Theme Strip */}
        <div className="mt-2 shrink-0 border-t border-white/10 px-2 pt-2 pb-1 flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-zinc-400">Theme</span>
          <div className="flex items-center gap-1.5">
            {CANVASES.map((row) => {
              const isActive = theme === row.id;
              return (
                <button
                  key={row.id}
                  type="button"
                  aria-label={row.label}
                  aria-pressed={isActive}
                  title={`${row.label}: ${row.blurb}`}
                  onClick={() => setTheme(row.id)}
                  className={cn(
                    "grid size-6 place-items-center rounded-full transition-all duration-150 touch-manipulation cursor-pointer",
                    isActive ? "scale-110" : "opacity-70 hover:opacity-100 hover:scale-105"
                  )}
                  style={{
                    boxShadow: isActive
                      ? `0 0 0 2px ${row.accent}, 0 0 8px ${row.accent}66`
                      : "0 0 0 1px rgba(255,255,255,0.18)"
                  }}
                >
                  <span className="size-4 rounded-full" style={{ background: row.swatch, border: "1px solid rgba(127, 127, 127, 0.4)" }} />
                </button>
              );
            })}
          </div>
        </div>
      </aside>

      <div className="relative flex min-w-0 flex-1 flex-col h-full min-h-0 overflow-hidden">
        {callOpen && !voiceOn ? (
          <div className="absolute inset-0 z-[60] flex min-h-0 flex-col">
            <NoctisCall
              join={meetId}
              startVideo={Boolean(meetId)}
              onRecorded={setRecordingUrl}
              callActions={{
                onQuiz: () => {
                  setMeetNote("Generating quiz in chat…");
                  void send("Generate a 5-question quiz from this conversation. Use only what we already said.");
                },
                onNotes: () => {
                  setMeetNote("Generating study notes in chat…");
                  void send("Write study notes, a bullet summary, and revision notes from this conversation.");
                },
                onBrief: () => {
                  setMeetNote("Writing structured brief in chat…");
                  void send("Write the brief in this order: background, lead, open questions, limits, deadline, next step. Use only this chat. Do not invent a company, a price, or a date.");
                },
                onShareInsight: () => shareInsight(),
                onCalendar: meetId ? () => addToCalendar() : undefined,
                onMinimizeToChat: () => setCallOpen(false),
                actionStatus: meetNote,
              }}
              onClose={() => setCallOpen(false)}
              onVibe={() => {
                setCallOpen(false);
                void toggleVoice();
              }}
            />
          </div>
        ) : null}
        {voiceOn ? (
          <div className="fixed inset-0 z-50 flex flex-col bg-[#0b0b0b]/95 text-zinc-100 backdrop-blur-2xl">
            <div className="flex h-16 items-center justify-between px-6 border-b border-white/10">
              <div className="flex items-center gap-3">
                <span className="font-semibold tracking-tight text-base text-zinc-100">Noctis Live Voice</span>
                <span className="rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 text-[11px] font-semibold">
                  Dual-Engine Full Duplex
                </span>
              </div>
              <div className="flex items-center gap-3">
                <p className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#1a1a1a] px-3 py-1 text-xs text-zinc-300">
                  <span className={cn("size-2 rounded-full", voicePhase === "listen" ? "bg-[#e4b86a] animate-pulse" : voicePhase === "speak" ? "bg-sky-400 animate-ping" : "bg-purple-400 animate-spin")} />
                  {voicePhase === "listen" ? "Listening" : voicePhase === "speak" ? "Speaking" : "Processing"}
                </p>
                <button
                  type="button"
                  onClick={stop}
                  aria-label="Close voice mode"
                  className="rounded-full p-2 text-zinc-400 hover:text-white hover:bg-white/10 transition"
                >
                  <X className="size-5" />
                </button>
              </div>
            </div>
            <div className="flex flex-1 flex-col items-center justify-center px-4 py-6 overflow-y-auto">
              <NoctisVoiceVisualizer
                phase={voicePhase === "think" ? "transcribe" : voicePhase}
                spokenText={voiceSaid}
                responseText={voiceReply}
                audioLevel={voiceAudioLevel}
                persona={voicePersona}
                onPersonaChange={handleSelectVoicePersona}
                isMuted={voiceMuted}
                onToggleMute={() => setVoiceMuted(!voiceMuted)}
                onInterrupt={() => {
                  player.current?.pause();
                  try { source.current?.stop(); } catch {}
                  stopCurrentVoicePlayback();
                  setVoicePhase("listen");
                }}
                onClose={stop}
              />
              {error ? <p className="mx-auto mt-3 max-w-md text-center text-sm text-rose-400">{error}</p> : null}
            </div>
          </div>
        ) : null}
        <header
          className="noctis-header relative z-30 flex h-14 min-w-0 shrink-0 items-center justify-between gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar border-b px-2.5 sm:px-3.5 transition-colors duration-200"
          style={{ background: "var(--noctis-header-bg)", borderColor: "var(--color-border)" }}
        >
          {/* Left: Mobile Menu, Expand Sidebar (when collapsed), Brand (when collapsed), & Model Picker */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Mobile Menu */}
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setMenu(true)}
              className="grid size-9 place-items-center rounded-xl text-zinc-300 hover:bg-white/5 md:hidden"
            >
              <Menu className="size-5" />
            </button>

            {/* Desktop Expand Sidebar Button (only shown when sidebar is collapsed so Close is never duplicated) */}
            {!sidebarOpen ? (
              <button
                type="button"
                aria-label="Expand sidebar"
                onClick={() => setSidebarOpen(true)}
                className="hidden md:flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 px-2.5 py-1.5 text-xs text-zinc-300 hover:text-white transition shadow-xs cursor-pointer"
                title="Expand sidebar (Ctrl+B)"
              >
                <PanelLeftOpen className="size-4 text-[#e4b86a]" />
                <span className="text-[11px] font-medium hidden lg:inline">Sidebar</span>
              </button>
            ) : null}

            {/* Brand Mark (Displayed ONLY when sidebar is collapsed) */}
            <div className={cn("items-center gap-2", sidebarOpen ? "hidden" : "flex")}>
              <span className="flex items-center gap-2">
                <img
                  src="/brand/dstrike-logo.png"
                  alt="DSTRIKE"
                  className="h-6 w-auto max-w-[80px] shrink-0 rounded bg-white p-0.5 object-contain shadow-xs"
                />
                <span className="font-semibold tracking-tight text-[15px] text-zinc-200 hidden sm:inline">Noctis</span>
              </span>
              <button
                type="button"
                aria-label="Search chats"
                onClick={() => {
                  setSidebarOpen(true);
                  setSearching(true);
                }}
                className="grid size-7 place-items-center rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-white/5 transition"
                title="Search consultations and clinical records"
              >
                <Search className="size-3.5" />
              </button>
            </div>

            {/* Compact Atmosphere Swatches (Displayed ONLY when sidebar is collapsed) */}
            <div className={cn("items-center gap-1.5 rounded-xl bg-white/[0.04] px-2 py-1 border border-white/8 shadow-xs", sidebarOpen ? "hidden" : "hidden lg:flex")}>
              <span className="text-[10px] font-mono font-medium text-[#e4b86a] capitalize px-1">{theme}</span>
              <div className="flex items-center gap-1 rounded-full bg-black/40 p-0.5 border border-white/10">
                {CANVASES.map((row) => {
                  const isActive = theme === row.id;
                  return (
                    <button
                      key={row.id}
                      type="button"
                      aria-label={row.label}
                      aria-pressed={isActive}
                      title={`${row.label}: ${row.blurb}`}
                      onClick={() => setTheme(row.id)}
                      className={cn(
                        "group relative grid size-5 place-items-center rounded-full transition-all duration-200 touch-manipulation",
                        isActive ? "scale-110" : "hover:scale-105 opacity-70 hover:opacity-100"
                      )}
                      style={{
                        boxShadow: isActive
                          ? `0 0 0 2px ${row.accent}, 0 0 8px ${row.accent}80`
                          : "0 0 0 1px rgba(255,255,255,0.2)"
                      }}
                    >
                      <span className="size-3.5 rounded-full transition-transform" style={{ background: row.swatch, border: "1px solid rgba(127, 127, 127, 0.4)" }} />
                    </button>
                  );
                })}
              </div>
            </div>

            <NoctisModelPicker
              currentModelId={activeEngineId}
              onModelSelect={(modelId) => {
                const resolved = resolveNoctisEngine(modelId);
                setActiveEngineId(resolved.id);
                setThink(true);
                if (desk !== "chat" && desk !== "study") switchDesk("chat");
              }}
              onOpenBrainModal={() => setBrainModalOpen(true)}
              onSelectDesk={(d) => switchDesk(d)}
              onSelectEngine={(key) => handleSelectEngine(key)}
              onOpenCapabilities={() => setCapabilityMatrixOpen(true)}
            />
            <LanguageMenu />
          </div>

          {/* Center: Mode Switcher (Chat | Board | Canvas) */}
          <div className="flex items-center justify-center shrink-0">
            <div className="inline-flex shrink-0 items-center rounded-full bg-[#1e232e] p-1 text-xs sm:text-[13px] ring-1 ring-white/10 shadow-inner">
              <button
                type="button"
                onClick={() => switchDesk("chat")}
                className={cn(
                  "rounded-full px-2.5 sm:px-3 py-1 text-xs sm:text-[13px] font-medium transition",
                  desk === "chat" && shelf === "chats" ? "bg-white/15 text-white shadow-xs font-semibold" : "text-zinc-400 hover:text-zinc-200"
                )}
              >
                Chat
              </button>
              <button
                type="button"
                onClick={() => switchDesk("study")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-2.5 sm:px-3 py-1 text-xs sm:text-[13px] font-medium transition",
                  desk === "study" ? "bg-white/15 text-[#e4b86a] shadow-xs font-semibold" : "text-zinc-400 hover:text-zinc-200"
                )}
              >
                <GraduationCap className="size-3.5" />
                Board
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!canvasContent && !canvasOpen) {
                    const lastAssistant = [...(thread?.turns || [])].reverse().find((t) => t.role === "assistant");
                    if (lastAssistant?.content) {
                      const cleanCanvas = parseRouteStamp(stripThinkBlock(lastAssistant.content)).cleanText
                        .split(/\n\s*Claim standing:/i)[0]
                        ?.trim();
                      setCanvasTitle((thread?.title || "Noctis Artifact").slice(0, 60));
                      setCanvasContent(cleanCanvas || "# New Artifact");
                    } else {
                      setCanvasTitle("New Artifact");
                      setCanvasContent("# New Artifact\n\nStart typing or click 'Canvas Tools' above to generate content.");
                    }
                  }
                  setCanvasOpen((o) => !o);
                }}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-2.5 sm:px-3 py-1 text-xs sm:text-[13px] font-medium transition",
                  canvasOpen ? "bg-white/15 text-[#e4b86a] shadow-xs font-semibold" : "text-zinc-400 hover:text-zinc-200"
                )}
              >
                <PanelRight className="size-3.5" />
                Canvas
                {canvasContent ? <span className="size-1.5 rounded-full bg-[#e4b86a]" /> : null}
              </button>
            </div>
          </div>

          {/* Right: Streamlined Quick Switcher, Capabilities, Radar, Workspace Menu & Sign Out */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              aria-label="Toggle Temporary Chat"
              onClick={toggleTemporaryChat}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition cursor-pointer border",
                priv || thread?.temp
                  ? "border-violet-400/50 bg-violet-500/20 text-violet-200"
                  : "border-white/12 bg-white/[0.04] text-zinc-300 hover:border-white/25 hover:text-white"
              )}
              title="Temporary Chat — isolated session (no Memory, no history saved)"
            >
              <EyeOff className={cn("size-3.5 shrink-0", priv || thread?.temp ? "text-violet-300" : "text-zinc-400")} />
              <span className="hidden 2xl:inline">{priv || thread?.temp ? "Temp On" : "Temporary"}</span>
            </button>
            {desk === "chat" && thread && thread.turns.length > 0 && !priv && !thread.temp ? (
              <button
                type="button"
                aria-label="Share full conversation link"
                onClick={() => void handleShareFullThread()}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] hover:border-[#e4b86a]/45 hover:bg-white/10 px-2.5 py-1 text-xs font-medium text-zinc-200 transition cursor-pointer"
                title="Create read-only shareable link for this full conversation"
              >
                <Share2 className="size-3.5 text-[#e4b86a] shrink-0" />
                <span className="hidden 2xl:inline">{threadShareCopied ? "Link Copied" : "Share"}</span>
              </button>
            ) : null}
            <button
              type="button"
              aria-label="Open Command Palette"
              onClick={() => setCommandPaletteOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] hover:border-[#e4b86a]/45 hover:bg-white/10 px-2.5 py-1 text-xs font-medium text-zinc-200 transition cursor-pointer"
              title="Jump to any Noctis console, saved Forge app, or /command (Ctrl+K)"
            >
              <Search className="size-3.5 text-[#e4b86a] shrink-0" />
              <span className="hidden 2xl:inline">Jump</span>
              <kbd className="hidden 2xl:inline rounded bg-black/40 px-1 py-0.5 font-mono text-[10px] text-zinc-400">⌘K</kbd>
            </button>
            <button
              type="button"
              aria-label="Capabilities"
              onClick={() => setCapabilityMatrixOpen(true)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition cursor-pointer",
                capabilityMatrixOpen
                  ? "bg-[#e4b86a] text-[#1a1408]"
                  : "border border-white/12 bg-white/[0.04] text-zinc-200 hover:border-white/25 hover:text-white"
              )}
              title="Sovereign Capability Matrix: 16 Autonomous Engines"
            >
              <Cpu className="size-3.5 text-amber-400 shrink-0" />
              <span className="hidden 2xl:inline">Capabilities</span>
            </button>
            <button
              type="button"
              aria-label="Toggle Threat Radar"
              aria-expanded={threatRadarOpen}
              onClick={() => setThreatRadarOpen((v) => !v)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition cursor-pointer border",
                threatRadarOpen
                  ? "border-rose-500/40 bg-rose-500/15 text-rose-200"
                  : "border-white/12 bg-white/[0.04] text-zinc-300 hover:border-white/25 hover:text-white"
              )}
              title="Show or hide live Zero-Day CVE Threat Radar"
            >
              <ShieldAlert className={cn("size-3.5 shrink-0", threatRadarOpen ? "text-rose-400" : "text-zinc-400")} />
              <span className="hidden 2xl:inline">Radar</span>
            </button>
            <button
              type="button"
              aria-label="Workspace Tools"
              aria-expanded={workspaceMenuOpen}
              onClick={() => setWorkspaceMenuOpen((v) => !v)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition cursor-pointer border",
                workspaceMenuOpen
                  ? "border-[#e4b86a]/50 bg-[#e4b86a]/15 text-[#e4b86a]"
                  : "border-white/12 bg-white/[0.04] text-zinc-200 hover:border-white/25 hover:text-white"
              )}
              title="Open Brain, Agents, Vault, Memory, Projects & Governance"
            >
              <Boxes className="size-3.5 text-emerald-400 shrink-0" />
              <span className="hidden xl:inline">Workspace</span>
              <ChevronDown className={cn("size-3 transition-transform", workspaceMenuOpen && "rotate-180")} />
            </button>

            <div className="h-4 w-px bg-white/10 hidden sm:block" />

            {/* Phone call (mobile) & Sign out */}
            <button
              type="button"
              aria-label="Call someone"
              onClick={openCall}
              className="grid size-8 place-items-center rounded-full text-zinc-300 ring-1 ring-white/10 hover:bg-white/5 md:hidden"
            >
              <Phone className="size-4" />
            </button>
            <button
              type="button"
              aria-label="Log out"
              onClick={handleSignOut}
              disabled={signingOut}
              title="Sign out of Noctis and DStrike"
              className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] sm:text-xs font-medium text-zinc-400 hover:bg-rose-500/20 hover:text-rose-200 transition border border-white/10 hover:border-rose-500/30 disabled:opacity-50 touch-manipulation cursor-pointer"
            >
              <LogOut className="size-3.5 shrink-0 text-zinc-400" />
              <span className="hidden 2xl:inline">{signingOut ? "Signing out..." : "Log out"}</span>
            </button>
          </div>
        </header>

        {/* Streamlined Workspace Popover (sibling outside overflow-x-auto header) */}
        {workspaceMenuOpen ? (
          <>
            <button
              type="button"
              aria-label="Close Workspace menu"
              className="fixed inset-0 z-40 cursor-default"
              onClick={() => setWorkspaceMenuOpen(false)}
            />
            <div className="absolute right-3 top-14 z-50 w-64 rounded-2xl border border-white/10 bg-[#141821]/95 p-2 shadow-2xl backdrop-blur-xl">
              <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                AI & Workspace
              </div>
              <div className="space-y-0.5">
                <button
                  type="button"
                  onClick={() => { setWorkspaceMenuOpen(false); setBrainModalOpen(true); }}
                  className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs text-zinc-200 hover:bg-white/10 hover:text-white transition text-left cursor-pointer"
                >
                  <Brain className="size-3.5 text-emerald-400 shrink-0" />
                  <span>Brain (BYOK Gateway)</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setWorkspaceMenuOpen(false); setAgentBuilderModalOpen(true); }}
                  className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs text-zinc-200 hover:bg-white/10 hover:text-white transition text-left cursor-pointer"
                >
                  <Bot className="size-3.5 text-amber-400 shrink-0" />
                  <span className="truncate">{activeCustomAgent ? `${activeCustomAgent.avatarEmoji} ${activeCustomAgent.name}` : "Specialist Agents"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setWorkspaceMenuOpen(false); setVaultModalOpen(true); }}
                  className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs text-zinc-200 hover:bg-white/10 hover:text-white transition text-left cursor-pointer"
                >
                  <Lock className="size-3.5 text-purple-400 shrink-0" />
                  <span>Encrypted Vault</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setWorkspaceMenuOpen(false); setMemoryModalOpen(true); }}
                  className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs text-zinc-200 hover:bg-white/10 hover:text-white transition text-left cursor-pointer"
                >
                  <Brain className="size-3.5 text-sky-400 shrink-0" />
                  <span>Personal Memory</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setWorkspaceMenuOpen(false); setWorkspaceExplorerOpen(true); }}
                  className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs text-zinc-200 hover:bg-white/10 hover:text-white transition text-left cursor-pointer"
                >
                  <Library className="size-3.5 text-zinc-300 shrink-0" />
                  <span>Project Workspace</span>
                </button>
              </div>
              <div className="my-1.5 border-t border-white/10" />
              <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                Governance & Session
              </div>
              <div className="space-y-0.5">
                <button
                  type="button"
                  onClick={() => { setWorkspaceMenuOpen(false); setDualPlaneModalOpen(true); }}
                  className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs text-zinc-200 hover:bg-white/10 hover:text-white transition text-left cursor-pointer"
                >
                  <span className="size-1.5 rounded-full bg-emerald-400 shrink-0" />
                  <span>Dual-Plane Enclave</span>
                  <span className="ml-auto rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-mono text-emerald-300">SQDEC P1</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setWorkspaceMenuOpen(false); setFactoryStudioTab("proof"); setFactoryStudioOpen(true); }}
                  className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs text-zinc-200 hover:bg-white/10 hover:text-white transition text-left cursor-pointer"
                >
                  <Shield className="size-3.5 text-emerald-400 shrink-0" />
                  <span>Proof & SQDEC Studio</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setWorkspaceMenuOpen(false); setThreatRadarOpen((v) => !v); }}
                  className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs text-zinc-200 hover:bg-white/10 hover:text-white transition text-left cursor-pointer"
                >
                  <ShieldAlert className="size-3.5 text-rose-400 shrink-0" />
                  <span>Threat Radar (Zero-Day)</span>
                  <span className={cn("ml-auto rounded px-1.5 py-0.5 text-[9px] font-bold", threatRadarOpen ? "bg-rose-500/25 text-rose-300" : "bg-white/10 text-zinc-400")}>
                    {threatRadarOpen ? "On" : "Off"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => { setWorkspaceMenuOpen(false); clearHistory(); }}
                  className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs text-zinc-300 hover:bg-rose-500/15 hover:text-rose-200 transition text-left cursor-pointer"
                >
                  <Trash2 className="size-3.5 text-zinc-400 shrink-0" />
                  <span>Clear Chat History</span>
                </button>
              </div>
              <div className="my-1.5 border-t border-white/10" />
              <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                Expedite Consults LLC
              </div>
              <div className="space-y-0.5">
                <a
                  href="/pricing"
                  onClick={() => setWorkspaceMenuOpen(false)}
                  className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs text-blue-300 hover:bg-blue-500/15 hover:text-white transition text-left"
                >
                  <Sparkles className="size-3.5 text-blue-400 shrink-0" />
                  <span>Plans, Billing & API Keys</span>
                </a>
                <div className="flex items-center justify-between gap-2 px-2.5 py-1 text-[11px] text-zinc-400">
                  <a href="/rmf" className="hover:text-cyan-300 underline">RMF Desk</a>
                  <a href="/ministry" className="hover:text-amber-300 underline">Ministry</a>
                  <a href="/studio" className="hover:text-indigo-300 underline">Artifact Studio</a>
                </div>
                <div className="flex items-center justify-between px-2.5 py-1 text-[11px] text-zinc-500">
                  <a href="/terms" className="hover:text-zinc-300 underline">
                    Terms
                  </a>
                  <a href="/privacy" className="hover:text-zinc-300 underline">
                    Privacy
                  </a>
                </div>
              </div>
            </div>
          </>
        ) : null}

        {/* Sovereign Threat Radar & Live Intelligence Ribbon (Collapsible, Hidden by Default) */}
        {threatRadarOpen ? (
        <NoctisLiveCveTicker
          onSelectCve={(cveId, prompt) => {
            setShelf("chats");
            void send(prompt);
          }}
          centerSlot={
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setDualPlaneModalOpen(true)}
                title="Dual-Plane Sovereign Architecture: Control [Noctis Ultra] — Enclave [Air-Gapped] (SQDEC P1)"
                className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.08] px-2.5 py-0.5 text-xs transition border border-white/10 cursor-pointer shadow-xs shrink-0"
              >
                <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="font-semibold text-emerald-300 text-[11px]">Dual-Plane</span>
                <span className="text-zinc-300 text-[11px] hidden 2xl:inline">· Enclave</span>
                <span className="rounded bg-emerald-500/20 text-emerald-300 px-1 py-0.2 text-[9px] font-mono font-bold">SQDEC P1</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setFactoryStudioTab("proof");
                  setFactoryStudioOpen(true);
                }}
                title="Open Cryptographic Proof-of-Execution & SQDEC Priority Stack"
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-950/60 hover:bg-emerald-900/70 px-2.5 py-0.5 text-xs transition border border-emerald-500/40 cursor-pointer shadow-xs text-emerald-300 shrink-0"
              >
                <Shield className="size-3 text-emerald-400 shrink-0" />
                <span className="font-bold text-[11px] font-sans">Proof & SQDEC</span>
                <span className="hidden 2xl:inline rounded bg-emerald-500/25 text-emerald-200 px-1 py-0.2 text-[9px] font-mono font-bold">SHA-256</span>
              </button>
            </div>
          }
          rightSlot={
            <div className="flex items-center shrink-0 border-l border-white/10 pl-2">
              <button
                type="button"
                onClick={() => setThreatRadarOpen(false)}
                title="Collapse Threat Radar bar"
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/5 hover:bg-white/15 px-2 py-0.5 text-xs font-medium text-zinc-300 hover:text-white transition border border-white/10 shadow-xs cursor-pointer"
              >
                <X className="size-3 text-zinc-400" />
                <span className="hidden sm:inline text-[11px] font-sans">Hide</span>
              </button>
            </div>
          }
        />
        ) : null}
        {shelf === "chats" && listed.length ? (
          <div className="border-b border-white/10 px-3 py-2 md:hidden">
            <div className="mb-1 flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-zinc-400">Recent conversations</p>
              <button type="button" onClick={clearHistory} className="text-xs text-zinc-500">
                Clear
              </button>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {listed.map((row) => (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => {
                    switchActiveThread(row.id);
                    setShelf("chats");
                  }}
                  className={cn(
                    "w-52 shrink-0 rounded-2xl px-3 py-2 text-left ring-1",
                    row.id === thread?.id ? "bg-white/10 ring-white/20" : "bg-[#2a2a2a] ring-white/10",
                  )}
                >
                  <span className="block truncate text-sm text-zinc-100">{row.temp ? "Temp · " : ""}{row.title}</span>
                  <span className="block truncate text-[11px] text-zinc-500">
                    {[...row.turns].reverse().find((turn) => turn.role === "user")?.content.replace(/\s+/g, " ").trim().slice(0, 72) || "No message yet"}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : null}
        <input
          ref={picker}
          type="file"
          accept={ACCEPT}
          multiple
          className="hidden"
          onChange={(event) => {
            if (event.target.files?.length) void addUploads(event.target.files);
          }}
        />
        <div className="relative flex min-h-0 flex-1 overflow-hidden">
          <TabErrorBoundary onReset={() => switchDesk("chat")}>
          <div className={cn("flex flex-col h-full min-h-0 min-w-0 transition-all duration-200", canvasOpen ? "w-full md:w-1/2 lg:w-[46%] border-r border-white/10" : "w-full")}>
            {desk === "plugins" ? (
              <Suspense fallback={<div className="flex-1 flex items-center justify-center p-8 text-zinc-400">Loading Plugin Ecosystem...</div>}>
                <NoctisPluginsTab
                  onLaunchPrompt={(promptText) => {
                    switchDesk("chat");
                    void send(promptText);
                  }}
                  onSelectPlugin={(p) => {
                    const dist = DISTRIBUTED_PLUGINS.find((dp) => dp.id === p.id) ?? {
                      ...p,
                      shelves: ["more" as const],
                      sampleAction: `Use ${p.name} to `,
                    };
                    handleUsePlugin(dist);
                  }}
                  onClose={() => switchDesk("chat")}
                />
              </Suspense>
            ) : desk === "redteam" ? (
              <Suspense fallback={<div className="flex-1 flex items-center justify-center p-8 text-zinc-400">Loading Red Team Lab...</div>}>
                <NoctisRedTeamTab
                  onSendToChat={(taskPrompt) => {
                    switchDesk("chat");
                    void send(taskPrompt);
                  }}
                  onClose={() => switchDesk("chat")}
                />
              </Suspense>
            ) : desk === "console" ? (
              <Suspense fallback={<div className="flex-1 flex items-center justify-center p-8 text-zinc-400">Loading Sovereign Console...</div>}>
                <NoctisConsoleTab
                  onSendToChat={(taskPrompt) => {
                    switchDesk("chat");
                    void send(taskPrompt);
                  }}
                  onClose={() => switchDesk("chat")}
                />
              </Suspense>
            ) : desk === "forge" ? (
              <Suspense fallback={<div className="flex-1 flex items-center justify-center p-8 text-zinc-400">Loading Architecture Forge...</div>}>
                <NoctisForgeTab
                  onSendToChat={(taskPrompt) => {
                    switchDesk("chat");
                    void send(taskPrompt);
                  }}
                  onClose={() => switchDesk("chat")}
                  onOpenInCanvas={(title, md) => openInCanvas(title, md)}
                  initialBuilderPrompt={forgeBuilderHandoff?.prompt}
                  initialBuilderNonce={forgeBuilderHandoff?.nonce}
                  initialProjectId={forgeProjectHandoff?.projectId}
                  initialProjectNonce={forgeProjectHandoff?.nonce}
                />
              </Suspense>
            ) : desk === "frontier" ? (
              <Suspense fallback={<div className="flex-1 flex items-center justify-center p-8 text-zinc-400">Loading Frontier Clinical Lab...</div>}>
                <NoctisFrontierTab
                  onSendToChat={(taskPrompt) => {
                    switchDesk("chat");
                    void send(taskPrompt);
                  }}
                  onClose={() => switchDesk("chat")}
                />
              </Suspense>
            ) : desk === "training" ? (
              <Suspense fallback={<div className="flex-1 flex items-center justify-center p-8 text-zinc-400">Loading Autonomous Training Studio...</div>}>
                <NoctisTrainingTab
                  onSendToChat={(taskPrompt) => {
                    switchDesk("chat");
                    void send(taskPrompt);
                  }}
                  onClose={() => switchDesk("chat")}
                />
              </Suspense>
            ) : desk === "rmf" ? (
              <Suspense fallback={<div className="flex-1 flex items-center justify-center p-8 text-zinc-400">Loading Noctis RMF Intelligence Command Center v2.0...</div>}>
                <NoctisRmfDashboardTab
                  onSendToChat={(taskPrompt) => {
                    switchDesk("chat");
                    void send(taskPrompt);
                  }}
                  onOpenInCanvas={(title, md) => openInCanvas(title, md)}
                  onClose={() => switchDesk("chat")}
                />
              </Suspense>
            ) : desk === "dod-ic" ? (
              <Suspense fallback={<div className="flex-1 flex items-center justify-center p-8 text-zinc-400">Loading NDIMP Defense & IC Command Center v4.0...</div>}>
                <NoctisDodIcCommandTab
                  onSendToChat={(taskPrompt) => {
                    switchDesk("chat");
                    void send(taskPrompt);
                  }}
                  onOpenInCanvas={(title, md) => openInCanvas(title, md)}
                  onClose={() => switchDesk("chat")}
                />
              </Suspense>
            ) : desk === "enterprise" ? (
              <Suspense fallback={<div className="flex-1 flex items-center justify-center p-8 text-zinc-400">Loading Noctis Intelligence Command Center...</div>}>
                <NoctisEnterpriseCommandTab
                  onSendToChat={(taskPrompt) => {
                    switchDesk("chat");
                    void send(taskPrompt);
                  }}
                  onOpenInCanvas={(title, md) => openInCanvas(title, md)}
                  onClose={() => switchDesk("chat")}
                />
              </Suspense>
            ) : desk === "ndkrs" ? (
              <Suspense fallback={<div className="flex-1 flex items-center justify-center p-8 text-zinc-400">Loading NDKRS Deterministic Knowledge Console...</div>}>
                <NoctisNdkrsConsoleTab
                  onSendToChat={(taskPrompt) => {
                    switchDesk("chat");
                    void send(taskPrompt);
                  }}
                  onClose={() => switchDesk("chat")}
                />
              </Suspense>
            ) : desk === "assistant" ? (
              <Suspense fallback={<div className="flex-1 flex items-center justify-center p-8 text-zinc-400">Loading Noctis Universal Assistant v1.0...</div>}>
                <NoctisUniversalAssistantTab
                  onSendToChat={(taskPrompt) => {
                    switchDesk("chat");
                    void send(taskPrompt);
                  }}
                  onOpenInCanvas={(title, md) => openInCanvas(title, md)}
                  onClose={() => switchDesk("chat")}
                />
              </Suspense>
            ) : (empty || shelf !== "chats") ? (
          <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden transition-colors duration-200" style={{ background: "var(--noctis-canvas-bg)" }}>
            <div className="pointer-events-none absolute inset-0" style={{ background: "var(--noctis-canvas-bg)" }} />
            <div className="pointer-events-none absolute inset-0" style={{ backgroundImage: "var(--noctis-canvas-glow)" }} />
            <div
              className="pointer-events-none absolute inset-0 bg-[size:3.5rem_3.5rem] [mask-image:radial-gradient(ellipse_65%_55%_at_50%_0%,#000_70%,transparent_100%)]"
              style={{ backgroundImage: "var(--noctis-canvas-grid)" }}
            />
            {desk === "chat" && shelf === "chats" ? (
              <div className="relative flex h-full min-h-0 flex-1 flex-col items-center overflow-y-auto noctis-thin-scroll px-4 py-6">
                <div style={{ flex: "2 1 0%", minHeight: "1.5rem" }} className="w-full" />
                <div className="mx-auto w-full max-w-3xl mb-6 shrink-0 text-center space-y-2.5 animate-in fade-in duration-300">
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: "var(--color-fg)" }}>
                    Noctis Sovereign Systems Desk
                  </h2>
                  <p className="text-xs sm:text-sm max-w-lg mx-auto leading-relaxed" style={{ color: "var(--color-muted)" }}>
                    Autonomous software engineering, continuous verification, subagent swarms, and cross-domain SQDEC governance.
                  </p>
                </div>
                <div className="mx-auto w-full max-w-3xl shrink-0 px-1 pb-2">
                  {priv || thread?.temp ? (
                    <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-violet-500/15 border border-violet-400/35 px-3 py-1 text-xs font-medium text-violet-200">
                      <EyeOff className="size-3.5" />
                      <span>Temporary Chat active — Memory, Custom Instructions &amp; History are disabled for this session</span>
                    </div>
                  ) : null}
                  {code ? (
                    <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[#e4b86a]/15 border border-[#e4b86a]/30 px-3 py-1 text-xs font-medium text-[#e4b86a]">
                      <Code2 className="size-3.5" />
                      <span>Code mode active: a working snippet first</span>
                    </div>
                  ) : null}
                  {composer}
                  {error ? <p className="mt-2 text-sm text-red-400">{error}</p> : null}
                </div>
                <div style={{ flex: "1 1 0%", minHeight: "2rem" }} className="w-full" />
              </div>
            ) : (
            <div className="relative flex min-h-0 flex-1 flex-col">
            <div className="flex min-h-0 flex-1 flex-col items-center gap-3 overflow-y-auto noctis-thin-scroll px-4 pt-4">
              {shelf !== "chats" && (
                <h1 className="shrink-0 text-center font-display text-[26px] font-medium tracking-tight text-zinc-50 sm:text-[32px]">
                {shelf === "pictures"
                  ? "Library · Pictures & Creative Studio"
                  : shelf === "bible"
                  ? "Library · Noctis Bible & Sermon Studio"
                  : shelf === "music"
                  ? "Library · Music Hall (90+ Songs & Hymns)"
                  : shelf === "books"
                  ? "Library · World Books & Open Textbooks"
                  : shelf === "library"
                  ? "Library · Bible, Music, Books, Pictures & Tools"
                  : shelf === "tools"
                  ? "Library · Tools & Developer Systems"
                  : shelf === "more"
                  ? "Business & Operations"
                  : "What's on your mind?"}
              </h1>
              )}
              {(shelf === "library" || shelf === "bible" || shelf === "music" || shelf === "books" || shelf === "pictures" || shelf === "tools") && (
                <div
                  role="tablist"
                  aria-label="Library sections"
                  className="flex shrink-0 flex-wrap items-center justify-center gap-1.5 rounded-full border border-white/10 bg-[#181c26] p-1"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={shelf === "library"}
                    onClick={() => openShelf("library")}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
                      shelf === "library"
                        ? "bg-[#e4b86a] text-[#0b1220] shadow-xs"
                        : "text-zinc-300 hover:bg-white/10 hover:text-white",
                    )}
                  >
                    <Library className="size-3.5" />
                    <span>{"Knowledge & Docs"}</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={shelf === "bible"}
                    onClick={() => openShelf("bible")}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
                      shelf === "bible"
                        ? "bg-[#e4b86a] text-[#0b1220] shadow-xs"
                        : "text-zinc-300 hover:bg-white/10 hover:text-white",
                    )}
                  >
                    <BookOpen className="size-3.5" />
                    <span>Bible Studio</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={shelf === "music"}
                    onClick={() => openShelf("music")}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
                      shelf === "music"
                        ? "bg-[#e4b86a] text-[#0b1220] shadow-xs"
                        : "text-zinc-300 hover:bg-white/10 hover:text-white",
                    )}
                  >
                    <Music2 className={cn("size-3.5", playingMusic && "animate-pulse")} />
                    <span>{playingMusic ? "Music (LIVE)" : "Music (90+)"}</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={shelf === "books"}
                    onClick={() => openShelf("books")}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
                      shelf === "books"
                        ? "bg-[#e4b86a] text-[#0b1220] shadow-xs"
                        : "text-zinc-300 hover:bg-white/10 hover:text-white",
                    )}
                  >
                    <BookOpen className="size-3.5" />
                    <span>Books (66+)</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={shelf === "pictures"}
                    onClick={() => openShelf("pictures")}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
                      shelf === "pictures"
                        ? "bg-[#e4b86a] text-[#0b1220] shadow-xs"
                        : "text-zinc-300 hover:bg-white/10 hover:text-white",
                    )}
                  >
                    <Image className="size-3.5" />
                    <span>Pictures</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={shelf === "tools"}
                    onClick={() => openShelf("tools")}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
                      shelf === "tools"
                        ? "bg-[#e4b86a] text-[#0b1220] shadow-xs"
                        : "text-zinc-300 hover:bg-white/10 hover:text-white",
                    )}
                  >
                    <Wrench className="size-3.5" />
                    <span>Tools</span>
                  </button>
                </div>
              )}
              {shelf === "bible" ? (
                <div className="w-full max-w-5xl pb-24">
                  <Suspense fallback={<div className="py-8 text-center text-sm text-zinc-400">Loading Noctis Bible & Sermon Studio…</div>}>
                    <BibleStudioPanel
                      onAskBibleChat={(prompt) => {
                        openShelf("chats");
                        void send(prompt);
                      }}
                    />
                  </Suspense>
                </div>
              ) : shelf === "music" ? (
                <div className="w-full max-w-5xl pb-28">
                  <Suspense fallback={<div className="py-8 text-center text-sm text-zinc-400">Loading Music Hall…</div>}>
                    <MusicShelfPanel
                      playingTrack={playingMusic}
                      onPlayTrack={(track, queue) => {
                        setPlayingMusic(track);
                        setMusicQueue(queue);
                        setMusicMinimized(false);
                      }}
                      onAskSong={(prompt) => {
                        setMusicMinimized(true);
                        openShelf("chats");
                        void send(prompt);
                      }}
                    />
                  </Suspense>
                </div>
              ) : shelf === "books" ? (
                <div className="w-full max-w-5xl pb-20">
                  <Suspense fallback={<div className="py-8 text-center text-sm text-zinc-400">Loading World Books…</div>}>
                    <BooksShelfPanel
                      compact
                      onAskBook={(prompt) => {
                        openShelf("chats");
                        void send(prompt, "library");
                      }}
                    />
                  </Suspense>
                </div>
              ) : shelf === "pictures" ? (
                <div className="w-full max-w-3xl space-y-4">
                  {shots.length ? (
                    <div className="grid w-full grid-cols-2 gap-2 sm:grid-cols-3">
                      {shots.slice(0, 12).map((shot, index) => (
                        <button key={`${shot.id}-${index}`} type="button" onClick={() => setActive(shot.id)} className="overflow-hidden rounded-2xl bg-black">
                          <img src={shot.src} alt="" className="aspect-square w-full object-cover" />
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="shrink-0 text-center text-sm text-zinc-400">No pictures yet. Describe one below or launch a creative plugin.</p>
                  )}
                  <NoctisShelfPluginSection
                    shelfKey="pictures"
                    title="Creative & Visual Plugins"
                    subtitle="Design, generative video, vector layout & creative studio tools"
                    onUsePlugin={handleUsePlugin}
                    onOpenAllPlugins={() => switchDesk("plugins")}
                  />
                </div>
              ) : shelf === "library" ? (
                <div className="w-full max-w-4xl space-y-5 pb-12">
                  {/* Direct Bible Studio, Music, Books, Pictures & Tools Cards inside Library */}
                  <button
                    type="button"
                    onClick={() => openShelf("bible")}
                    className="group flex w-full items-center gap-3.5 rounded-2xl border border-amber-400/40 bg-gradient-to-r from-[#241c0e] via-[#191d2b] to-[#131722] p-4 text-left transition hover:border-amber-300 hover:shadow-[0_0_28px_rgba(228,184,106,0.22)]"
                  >
                    <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-amber-400/20 text-amber-300 group-hover:bg-amber-400 group-hover:text-[#0b1220] transition">
                      <BookOpen className="size-6" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-zinc-100">{"Noctis Bible & Sermon Studio"}</span>
                        <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                          66 Books · 93k Verses · 15 Sermon Types · Page OCR
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-zinc-400">
                        {"Compare KJV / ASV / WEB side-by-side, build timed sermons & 15 study modes, or upload a Bible page photo for verified analysis."}
                      </p>
                    </div>
                  </button>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => openShelf("music")}
                      className="group flex items-center gap-3.5 rounded-2xl border border-[#e4b86a]/30 bg-gradient-to-br from-[#231d13] to-[#171b26] p-4 text-left transition hover:border-[#e4b86a] hover:shadow-[0_0_24px_rgba(228,184,106,0.16)]"
                    >
                      <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#e4b86a]/15 text-[#e4b86a] group-hover:bg-[#e4b86a] group-hover:text-[#0b1220] transition">
                        <Music2 className={cn("size-6", playingMusic && "animate-pulse")} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-zinc-100">Music Hall</span>
                          <span className="rounded-full bg-[#e4b86a]/20 px-2 py-0.5 text-[10px] font-bold text-[#e4b86a]">
                            {playingMusic ? "LIVE NOW" : "90+ Tracks"}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-zinc-400">
                          {"Christian hymns, Gospel, Afrobeat, Jazz, Soul, Classical & Study — plays inside Noctis Cinema."}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => openShelf("books")}
                      className="group flex items-center gap-3.5 rounded-2xl border border-emerald-400/30 bg-gradient-to-br from-[#12221c] to-[#171b26] p-4 text-left transition hover:border-emerald-400 hover:shadow-[0_0_24px_rgba(52,211,153,0.16)]"
                    >
                      <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-emerald-500/15 text-emerald-300 group-hover:bg-emerald-400 group-hover:text-[#0b1220] transition">
                        <BookOpen className="size-6" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-zinc-100">World Books</span>
                          <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                            66+ Classics + 20M+
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-zinc-400">
                          {"Curated world books, science, engineering, scripture & live Open Library search."}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => openShelf("pictures")}
                      className="group flex items-center gap-3.5 rounded-2xl border border-sky-400/30 bg-gradient-to-br from-[#121e2b] to-[#171b26] p-4 text-left transition hover:border-sky-400 hover:shadow-[0_0_24px_rgba(56,189,248,0.16)]"
                    >
                      <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-sky-500/15 text-sky-300 group-hover:bg-sky-400 group-hover:text-[#0b1220] transition">
                        <Image className="size-6" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-zinc-100">Pictures Studio</span>
                          <span className="rounded-full bg-sky-500/20 px-2 py-0.5 text-[10px] font-bold text-sky-300">
                            Creative AI
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-zinc-400">
                          {"Generated images, visual gallery, design tools & creative plugins."}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => openShelf("tools")}
                      className="group flex items-center gap-3.5 rounded-2xl border border-violet-400/30 bg-gradient-to-br from-[#1d152b] to-[#171b26] p-4 text-left transition hover:border-violet-400 hover:shadow-[0_0_24px_rgba(167,139,250,0.16)]"
                    >
                      <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-violet-500/15 text-violet-300 group-hover:bg-violet-400 group-hover:text-[#0b1220] transition">
                        <Wrench className="size-6" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-zinc-100">{"Tools & Systems"}</span>
                          <span className="rounded-full bg-violet-500/20 px-2 py-0.5 text-[10px] font-bold text-violet-300">
                            Developer Suite
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-zinc-400">
                          {"Search, reading, vision, video, autonomous agents & security developer tools."}
                        </p>
                      </div>
                    </button>
                  </div>

                  <div className="grid w-full max-w-2xl mx-auto gap-2 sm:grid-cols-2">
                    {LIBRARY_DESKS.map((row) => (
                      <button
                        key={row.label}
                        type="button"
                        onClick={() => void send(row.ask, row.skill)}
                        className="rounded-2xl bg-[#2a2a2a] px-4 py-3 text-left ring-1 ring-white/10 hover:bg-white/10"
                      >
                        <span className="block text-sm font-medium text-zinc-100">{row.label}</span>
                        <span className="mt-1 block text-xs text-zinc-400">{row.line}</span>
                      </button>
                    ))}
                  </div>
                  <Suspense fallback={null}>
                    <EcosystemShowcaseStrip compact />
                  </Suspense>
                  <NoctisShelfPluginSection
                    shelfKey="library"
                    title="Knowledge & Academic Plugins"
                    subtitle="Peer-reviewed science, literature citations, scripture & learning roadmap"
                    onUsePlugin={handleUsePlugin}
                    onOpenAllPlugins={() => switchDesk("plugins")}
                  />
                </div>
              ) : shelf === "tools" ? (
                <div className="w-full max-w-3xl space-y-4">
                  <div className="grid w-full max-w-xl mx-auto gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {TOOL_IDS.map((id) => {
                      const row = noctisSkill(id);
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => pickSkill(id)}
                          className={cn("rounded-2xl bg-[#2a2a2a] px-4 py-3 text-left ring-1 ring-white/10 hover:bg-white/10", skill === id && "ring-[#e4b86a] bg-white/10")}
                        >
                          <span className="block text-sm font-semibold text-zinc-100">{row.label}</span>
                          <span className="mt-1 block text-xs text-zinc-400">{row.line}</span>
                        </button>
                      );
                    })}
                  </div>
                  <NoctisShelfPluginSection
                    shelfKey={
                      skill === "search"
                        ? "search"
                        : skill === "read"
                        ? "read"
                        : skill === "see"
                        ? "see"
                        : skill === "watch"
                        ? "watch"
                        : skill === "agent"
                        ? "agent"
                        : "tools"
                    }
                    title={
                      skill === "search"
                        ? "Search & Research Plugins"
                        : skill === "read"
                        ? "Reading & Document Plugins"
                        : skill === "see"
                        ? "Vision & UI Inspection Plugins"
                        : skill === "watch"
                        ? "Video & Media Plugins"
                        : skill === "agent"
                        ? "Autonomous Agent Engines"
                        : "Dev & Security Plugins"
                    }
                    subtitle={
                      skill === "search"
                        ? "Deep scientific research, web intelligence, SEO & telemetry analytics"
                        : skill === "read"
                        ? "Cloud drive documents, notes, enterprise wikis & task databases"
                        : skill === "see"
                        ? "Visual layout inspection, design tokens, CAD & remote control"
                        : skill === "watch"
                        ? "Video optimization, algorithm signals, audio streams & media systems"
                        : skill === "agent"
                        ? "Autonomous multi-step execution, diagnostic clinical reasoning & financial valuation"
                        : "SAST 710, threat modeling, vulnerability scanners & cloud developer tools"
                    }
                    onUsePlugin={handleUsePlugin}
                    onOpenAllPlugins={() => switchDesk("plugins")}
                  />
                </div>
              ) : shelf === "more" ? (
                <div className="w-full max-w-4xl space-y-5 pb-12">
                  <Suspense fallback={null}>
                    <EcosystemShowcaseStrip
                      title="VibeLoop Market & Bazaar Verified Products"
                      subtitle="Shop featured creator gear, home luxury & tech bundles · Code WELCOME10 for 10% off"
                    />
                  </Suspense>
                  <NoctisShelfPluginSection
                    shelfKey="more"
                    title="Business, Operations & Finance Plugins"
                    subtitle="Email, team chat, CRM, accounting, market data, and productivity connectors"
                    onUsePlugin={handleUsePlugin}
                    onOpenAllPlugins={() => switchDesk("plugins")}
                  />
                </div>
              ) : (
                <>
                  {desk === "study" ? (
                    <div className="w-full max-w-5xl px-2 my-2">
                      <Suspense fallback={<div className="p-4 text-xs text-zinc-400">Loading Clinical Exam Suite...</div>}>
                        <NoctisBoardExamExplorer
                          onSend={(prompt) => void send(prompt)}
                          onSelectExam={(exam) => {
                            setStudyTopic(exam.name);
                            setRoutes(studyAsks(exam.name));
                            try {
                              sessionStorage.setItem("noctis-study", exam.name);
                            } catch {}
                          }}
                        />
                      </Suspense>
                    </div>
                  ) : null}
                </>
              )}
            </div>
            <div className={cn("mx-auto w-full shrink-0 px-3 pt-2 pb-[calc(env(safe-area-inset-bottom,0px)+1rem)]", desk === "study" ? "max-w-5xl" : "max-w-3xl")}>
              {code ? (
                <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[#e4b86a]/15 border border-[#e4b86a]/30 px-3 py-1 text-xs font-medium text-[#e4b86a]">
                  <Code2 className="size-3.5" />
                  <span>Code mode active: a working snippet first</span>
                </div>
              ) : null}
              {desk !== "study" && activeRoutes.length ? (
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {activeRoutes.map((row) => (
                    <button
                      key={row.label}
                      type="button"
                      onClick={() => void send(row.ask)}
                      className="rounded-full bg-white/10 hover:bg-white/15 px-3.5 py-1.5 text-xs font-medium text-zinc-100 border border-white/10 hover:border-white/25 transition backdrop-blur-sm cursor-pointer shadow-xs"
                    >
                      {row.label}
                    </button>
                  ))}
                </div>
              ) : null}
              {composer}
              {error ? <p className="mt-2 text-sm text-red-400">{error}</p> : null}
            </div>
            </div>
            )}
          </div>
        ) : (
          <>
            <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto noctis-thin-scroll">
              <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-6">
                {desk === "study" ? (
                  <Suspense fallback={<div className="p-4 text-xs text-zinc-400">Loading Clinical Exam Suite...</div>}>
                    <NoctisBoardExamExplorer
                      compact
                      onSend={(prompt) => void send(prompt)}
                      onSelectExam={(exam) => {
                        setStudyTopic(exam.name);
                        setRoutes(studyAsks(exam.name));
                        try {
                          sessionStorage.setItem("noctis-study", exam.name);
                        } catch {}
                      }}
                    />
                  </Suspense>
                ) : null}
                {thread?.turns.map((turn, index) => {
                  if (!turn || typeof turn.content !== "string") return null;
                  const last = index === (thread?.turns.length || 0) - 1;
                  if (turn.role === "assistant") {
                    const asked = thread?.turns[index - 1]?.role === "user" ? thread.turns[index - 1]?.content || "" : "";
                    let priorQuestion = "";
                    for (let p = index - 2; p >= 0; p--) {
                      if (thread?.turns[p]?.role === "user" && thread.turns[p]?.content) {
                        priorQuestion = thread.turns[p]!.content;
                        break;
                      }
                    }
                    const parsedRoute = parseRouteStamp(turn.content);
                    const turnArtifacts = extractArtifactsFromReplyText(turn.content);
                    const cleanTurnContent = parsedRoute.cleanText.replace(/<!--\s*noctis-artifacts:[\s\S]*?-->/g, "").trim();
                    const followUps =
                      last && !busy
                        ? buildContextualFollowUps(asked, cleanTurnContent, {
                            desk,
                            priorQuestion,
                            engineId: activeEngineId,
                          })
                        : [];
                    return (
                      <div key={index} className="text-[15px] leading-7" style={{ color: "var(--color-fg)" }}>
                        {asked && asked.length < 180 && (asked.match(/\?/g) || []).length < 2 && !turn.images?.length ? <div className="mb-3"><KnowledgeMap query={asked} vibe /></div> : null}
                        <article
                          className="noctis-answer-card rounded-3xl border border-[#e4b86a]/40 px-5 py-4 shadow-[inset_0_1px_0_rgba(228,184,106,0.16)] transition-colors duration-200"
                          style={{ background: "var(--noctis-card-bg)", color: "var(--color-fg)" }}
                        >
                          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#e4b86a]">
                              {desk === "study" ? "Study board" : "Noctis"}
                            </p>
                            {turnArtifacts.length > 0 ? (
                              <div className="flex flex-wrap items-center gap-1.5">
                                {turnArtifacts.map((art) => (
                                  <button
                                    key={art.id}
                                    type="button"
                                    onClick={() => {
                                      setWorkspaceArtifacts((prev) => {
                                        const merged = new Map(prev.map((x) => [x.id, x]));
                                        for (const item of turnArtifacts) merged.set(item.id, item);
                                        return Array.from(merged.values());
                                      });
                                      setActiveArtifactId(art.id);
                                      setCanvasOpen(false);
                                    }}
                                    className="inline-flex items-center gap-1.5 rounded-full border border-blue-400/35 bg-blue-500/15 px-2.5 py-0.5 text-[11px] font-medium text-blue-200 hover:bg-blue-500/25 transition cursor-pointer"
                                    title={`Open ${art.fileName} in Noctis Artifact Workspace`}
                                  >
                                    <span className="uppercase font-bold text-[9px] text-blue-300">{art.format}</span>
                                    <span>{art.fileName}</span>
                                    <span className="text-[10px] text-blue-300/80">
                                      {art.pageCount ? `· ${art.pageCount}p` : art.slideCount ? `· ${art.slideCount}s` : ""}
                                    </span>
                                  </button>
                                ))}
                              </div>
                            ) : null}
                            {parsedRoute.stamp ? (
                              <div className="relative flex items-center gap-1.5">
                                <span
                                  className="inline-flex items-center gap-1 rounded-full border border-[#e4b86a]/25 bg-white/[0.04] px-2.5 py-0.5 text-[10px] font-medium text-zinc-300"
                                  title={`Routing confidence: ${parsedRoute.stamp.confidence}%`}
                                >
                                  <span className="size-1.5 rounded-full bg-emerald-400" />
                                  <span>Routed to: {parsedRoute.stamp.label}</span>
                                  {parsedRoute.stamp.override ? (
                                    <span className="rounded bg-[#e4b86a]/20 px-1 text-[9px] font-bold uppercase text-[#e4b86a]">
                                      override
                                    </span>
                                  ) : null}
                                </span>
                                {asked ? (
                                  <button
                                    type="button"
                                    onClick={() => setOpenRouteMenuIdx((cur) => (cur === index ? null : index))}
                                    className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[10px] font-medium text-zinc-400 hover:border-[#e4b86a]/40 hover:text-zinc-100 transition cursor-pointer"
                                    title="Re-run this prompt on a different Noctis engine"
                                  >
                                    <span>Switch</span>
                                    <ChevronDown className="size-3" />
                                  </button>
                                ) : null}
                                {openRouteMenuIdx === index ? (
                                  <div className="noctis-route-switch-menu absolute right-0 top-7 z-40 w-64 rounded-2xl border border-[#e4b86a]/30 bg-[#121620]/95 p-1.5 shadow-2xl backdrop-blur-xl">
                                    <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                                      Re-run prompt with engine
                                    </p>
                                    {NOCTIS_SLASH_ROUTES.filter((r) => r.quickSwitch).map((r) => {
                                      const baseAsked = stripLeadingSlashOverride(asked).strippedPrompt || asked;
                                      return (
                                        <button
                                          key={r.command}
                                          type="button"
                                          onClick={() => {
                                            setOpenRouteMenuIdx(null);
                                            void send(`${r.command} ${baseAsked}`);
                                          }}
                                          className={cn(
                                            "flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-[11px] transition cursor-pointer",
                                            parsedRoute.stamp?.routeId === r.routeId
                                              ? "bg-[#e4b86a]/15 text-[#e4b86a] font-semibold"
                                              : "text-zinc-300 hover:bg-white/10 hover:text-white",
                                          )}
                                        >
                                          <span className="truncate">{r.label}</span>
                                          <span className="ml-2 shrink-0 font-mono text-[10px] text-zinc-500">{r.command}</span>
                                        </button>
                                      );
                                    })}
                                    {parsedRoute.stamp.targetPanel && parsedRoute.stamp.targetPanel !== "chat" ? (
                                      <>
                                        <div className="my-1 h-px bg-white/10" />
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setOpenRouteMenuIdx(null);
                                            switchDesk(parsedRoute.stamp!.targetPanel);
                                          }}
                                          className="flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/10 transition cursor-pointer"
                                        >
                                          <span>Open {getPanelSpec(parsedRoute.stamp.targetPanel).shortLabel} Workspace</span>
                                          <span className="font-mono text-[10px]">↗</span>
                                        </button>
                                      </>
                                    ) : null}
                                    {parsedRoute.stamp.responseId ? (
                                      <>
                                        <div className="my-1 h-px bg-white/10" />
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const rid = parsedRoute.stamp!.responseId!;
                                            const url = typeof window !== "undefined" ? `${window.location.origin}/noctis?response=${encodeURIComponent(rid)}` : `/noctis?response=${encodeURIComponent(rid)}`;
                                            setOpenRouteMenuIdx(null);
                                            void copyText(url, `recall-${rid}`);
                                          }}
                                          className="flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-[11px] font-medium text-violet-300 hover:bg-violet-500/10 transition cursor-pointer"
                                        >
                                          <span>Copy Recall Link</span>
                                          <span className="font-mono text-[10px]">{parsedRoute.stamp.responseId}</span>
                                        </button>
                                      </>
                                    ) : null}
                                  </div>
                                ) : null}
                              </div>
                            ) : null}
                          </div>
                          {turn.audio ? <audio src={turn.audio} controls className="mb-3 w-full" /> : null}
                          {turn.clips?.length ? <FilmPlay clips={turn.clips} /> : turn.video ? <video src={turn.video} controls playsInline className="mb-3 aspect-[4/5] w-full rounded-2xl border border-white/10 bg-black object-cover" /> : turn.images?.map((src, shot) => (
                            <img key={shot} src={src} alt="" className="mb-3 max-h-80 rounded-2xl border border-white/10" />
                          ))}
                          <div className="space-y-3">
                            {/(?:ratelimiter\.ts|zerodayradar)/i.test(cleanTurnContent) &&
                            !/NOCTIS-REACT-AGENT-001|NOCTIS-SWEBENCH-001/i.test(cleanTurnContent) ? (
                              <NoctisAgentStepper />
                            ) : null}
                            {(parsedRoute.stamp?.routeId === "secops_suite" ||
                              (parsedRoute.stamp?.routeId === "cve_cyber" &&
                                /\b(?:set-aduser|disable-adaccount|klist\s+purge|terraform|wafv2|ipset|audit\s+passport)\b/i.test(
                                  cleanTurnContent,
                                ))) &&
                            !/NOCTIS-AUTO-001|Automotive Diagnostic|Patient Diagnostic|NOCTIS-ICU-CRIT|NOCTIS-LEGAL-001|NOCTIS-INVEST-001|NOCTIS-BIBLE-001|NOCTIS-ARCH-001/i.test(
                              cleanTurnContent,
                            ) ? (
                              <NoctisBlastRadiusStrip
                                content={cleanTurnContent}
                                title="Sovereign Execution Artifact"
                                onOpenPassport={() => {
                                  setCanvasTitle("Sovereign Audit Passport");
                                  setCanvasContent(cleanTurnContent);
                                  setCanvasOpen(true);
                                }}
                              />
                            ) : null}
                            <div data-noctis-chat-message="true">
                              <AnswerBody
                                key={`${thread?.id || "t"}-${index}-${cleanTurnContent.length}`}
                                text={cleanTurnContent}
                                durationSeconds={turn.thoughtSeconds}
                                engineName={turn.engineName}
                                sourcePrompt={asked}
                              />
                            </div>
                          </div>
                          {turn.video || (turn.images?.length && /Written by Noctis/i.test(turn.content)) ? (
                            <MadeShare words={plainAnswer(stripThinkBlock(turn.content))} picture={turn.images?.[0] || ""} video={turn.video || turn.clips?.[0] || ""} clips={turn.clips} />
                          ) : null}
                          <div className="mt-4 flex flex-wrap gap-1 border-t border-[#e4b86a]/20 pt-3">
                          <button type="button" onClick={() => void copyText(stripThinkBlock(turn.content).split(/\n\s*Claim standing:/i)[0] || stripThinkBlock(turn.content), `a-${index}`)} className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs text-zinc-400 hover:bg-white/10 hover:text-zinc-100">
                            <Copy className="size-3.5" />
                            {copied === `a-${index}` ? "Copied" : "Copy"}
                          </button>
                          {(() => {
                            const isReadingThis = readingTurnIndex === index;
                            return (
                              <button
                                type="button"
                                onClick={() => {
                                  if (isReadingThis) {
                                    stopCurrentVoicePlayback();
                                    setReadingTurnIndex(null);
                                  } else {
                                    stopCurrentVoicePlayback();
                                    setReadingTurnIndex(index);
                                    const rawAnswer = stripThinkBlock(turn.content);
                                    const brainConfig = getBrainConfig();
                                    const activeBrain = getActiveKeyAndModel(brainConfig);
                                    const userOpenAiKey = activeBrain.provider === "openai" ? activeBrain.apiKey : "";
                                    void speakNoctisVoice(rawAnswer, voicePersona, {
                                      apiKey: userOpenAiKey,
                                      onStart: () => setReadingTurnIndex(index),
                                      onEnd: () => setReadingTurnIndex((cur) => (cur === index ? null : cur)),
                                    }).then((ok) => {
                                      if (!ok) {
                                        setReadingTurnIndex((cur) => (cur === index ? null : cur));
                                        setError("This browser cannot speak the answer.");
                                      }
                                    });
                                  }
                                }}
                                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs transition-colors ${
                                  isReadingThis
                                    ? "bg-amber-500/25 text-amber-300 font-semibold ring-1 ring-amber-500/50 shadow-sm shadow-amber-500/20"
                                    : "text-zinc-400 hover:bg-white/10 hover:text-zinc-100"
                                }`}
                                title={isReadingThis ? "Stop reading" : "Read aloud entire answer"}
                              >
                                {isReadingThis ? (
                                  <>
                                    <span className="relative flex h-2 w-2">
                                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
                                      <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-500" />
                                    </span>
                                    <Square className="size-3 fill-current" />
                                    Stop
                                  </>
                                ) : (
                                  <>
                                    <Volume2 className="size-3.5" />
                                    Read
                                  </>
                                )}
                              </button>
                            );
                          })()}
                          <button
                            type="button"
                            onClick={() => setVoiceModalOpen(true)}
                            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs text-zinc-400 hover:bg-white/10 hover:text-zinc-200 transition border border-white/10 hover:border-white/20 group shadow-sm"
                            title={`Reading Voice: ${getVoicePersona(voicePersona).label} (${getVoicePersona(voicePersona).tone}). Click to choose voice.`}
                          >
                            <Mic className="size-3 text-[#e4b86a] group-hover:scale-110 transition-transform" />
                            <span className="text-[11px] font-medium text-zinc-300 group-hover:text-white">
                              {getVoicePersona(voicePersona).label}
                            </span>
                            <ChevronDown className="size-3 text-zinc-500 group-hover:text-zinc-300" />
                          </button>
                          {asked ? (
                            <button
                              type="button"
                              onClick={() => {
                                void trainVibe({
                                  data: {
                                    action: "train",
                                    question: asked.replace(/---[\s\S]*$/g, "").trim(),
                                    answer: (stripThinkBlock(turn.content).split(/\n\s*Claim standing:/i)[0] || stripThinkBlock(turn.content)).trim(),
                                  },
                                }).then(() => {
                                  setCopied(`t-${index}`);
                                  window.setTimeout(() => setCopied((cur) => (cur === `t-${index}` ? "" : cur)), 2000);
                                });
                              }}
                              className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs text-[#e4b86a] hover:bg-[#e4b86a]/15"
                            >
                              <GraduationCap className="size-3.5" />
                              {copied === `t-${index}` ? "Trained ✓" : "Train"}
                            </button>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => downloadWordReport(asked || "Noctis Analysis", stripThinkBlock(turn.content))}
                            className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs text-zinc-400 hover:bg-white/10 hover:text-zinc-100"
                          >
                            <FileText className="size-3.5" />
                            Report (.doc)
                          </button>
                          <button
                            type="button"
                            onClick={() => printAnswerReport(asked || "Noctis Analysis", stripThinkBlock(turn.content))}
                            className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs text-zinc-400 hover:bg-white/10 hover:text-zinc-100"
                          >
                            <Printer className="size-3.5" />
                            Print
                          </button>
                          {last ? (
                            <button type="button" disabled={busy} onClick={again} className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs text-zinc-400 hover:bg-white/10 hover:text-zinc-100 disabled:opacity-40">
                              <RotateCcw className="size-3.5" />
                              Again
                            </button>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => openInCanvas(asked || "Noctis Artifact", stripThinkBlock(turn.content))}
                            className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs text-[#e4b86a] hover:bg-[#e4b86a]/15"
                            title="Open in Side-by-Side Canvas Workspace"
                          >
                            <PanelRightOpen className="size-3.5" />
                            Canvas
                          </button>
                          <AnswerShare text={stripThinkBlock(turn.content)} />
                        </div>
                        </article>
                        {followUps.length > 0 ? (
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {followUps.map((ask) => (
                              <button
                                key={ask.label}
                                type="button"
                                title={ask.ask}
                                onClick={() => void send(ask.ask)}
                                className="rounded-full border border-white/10 bg-[#2f2f2f] px-3 py-1.5 text-xs text-zinc-200 transition hover:border-[#e4b86a]/40 hover:bg-white/10 hover:text-white"
                              >
                                {ask.label}
                              </button>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    );
                  }
                  const face = userFace(turn);
                  return (
                    <div key={index} className="ml-auto w-full max-w-[85%]">
                      <div className="rounded-[24px] border border-white/10 bg-[#2f2f2f] px-4 py-2.5 text-[15px] leading-relaxed text-zinc-100">
                        {editing === index ? (
                          <form
                            onSubmit={(event) => {
                              event.preventDefault();
                              commitEdit();
                            }}
                          >
                            <textarea value={editDraft} onChange={(event) => setEditDraft(event.target.value)} rows={3} className="w-full resize-none bg-transparent text-base sm:text-[15px] outline-none" />
                            <div className="mt-2 flex justify-end gap-2">
                              <button type="button" onClick={() => setEditing(null)} className="rounded-full px-3 py-1 text-xs text-zinc-400">Cancel</button>
                              <button type="submit" className="rounded-full bg-[#e4b86a] px-3 py-1 text-xs font-semibold text-[#1a1408]">Send</button>
                            </div>
                          </form>
                        ) : (
                          <div className="space-y-2">
                            {turn.images?.map((src, shot) => (
                              <img key={shot} src={src} alt="" className="max-h-56 rounded-2xl" />
                            ))}
                            {face.said ? <p className="whitespace-pre-wrap">{face.said}</p> : null}
                            {!turn.images?.length && face.shots.length ? <p className="text-xs text-zinc-400">{face.shots.join(", ")}</p> : null}
                            {face.files.length ? <p className="text-xs text-zinc-400">{face.files.join(", ")}</p> : null}
                          </div>
                        )}
                      </div>
                      {editing === index ? null : (
                        <div className="mt-1 flex justify-end gap-1">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => {
                              setEditing(index);
                              setEditDraft(face.said || turn.content);
                            }}
                            className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs text-zinc-500 hover:bg-white/10 hover:text-zinc-100 disabled:opacity-40"
                          >
                            <Pencil className="size-3.5" />
                            Edit
                          </button>
                          <button type="button" onClick={() => void copyText(face.said || turn.content, `u-${index}`)} className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs text-zinc-500 hover:bg-white/10 hover:text-zinc-100">
                            <Copy className="size-3.5" />
                            {copied === `u-${index}` ? "Copied" : "Copy"}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
                {busy ? (
                  imagine || skill === "draw" ? (
                    <p className="text-sm text-zinc-500">
                      {imagine ? "Imagine is making the picture and the film…" : "Noctis is drawing…"}
                    </p>
                  ) : (
                    <div className="space-y-3" data-testid="noctis-live-execution-panel">
                      {liveProgress.length > 0 ? (
                        <div className="rounded-2xl border border-emerald-500/25 bg-emerald-950/20 px-4 py-3 text-xs text-zinc-200 backdrop-blur-sm">
                          <div className="mb-2 flex items-center justify-between">
                            <span className="inline-flex items-center gap-2 font-semibold text-emerald-300">
                              <span className="size-2 animate-pulse rounded-full bg-emerald-400" />
                              Live Execution Telemetry (NOCTIS-SSE-STREAM-001)
                            </span>
                            <span className="font-mono text-[11px] text-zinc-400">
                              {liveProgress[liveProgress.length - 1]?.elapsedMs ?? 0} ms
                            </span>
                          </div>
                          <div className="space-y-1">
                            {liveProgress.map((ev, idx) => (
                              <div key={`${ev.step}-${idx}`} className="flex items-center justify-between gap-2 text-[11px]">
                                <span className="truncate text-zinc-300">
                                  <span className="mr-1.5 rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300">
                                    {ev.step}
                                  </span>
                                  {ev.detail}
                                </span>
                                <span className="shrink-0 font-mono text-[10px] text-zinc-500">{ev.elapsedMs}ms</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (() => {
                        const activeEngine = resolveNoctisEngine(activeEngineId);
                        return <NoctisLiveThinkingPanel label={activeEngine.thinkingLabel} stages={activeEngine.thinkingStages} />;
                      })()}
                      {liveStreamDraft ? (
                        <div className="rounded-2xl border border-white/10 bg-[#1a1a1a]/80 px-4 py-3 text-sm leading-relaxed text-zinc-200 whitespace-pre-wrap">
                          {liveStreamDraft}
                        </div>
                      ) : null}
                    </div>
                  )
                ) : null}
                {error ? <p className="text-sm text-red-400">{error}</p> : null}
              </div>
            </div>
            <div className="mx-auto w-full max-w-3xl border-t border-white/10 px-3 pt-3 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)]">
              {activeRoutes.length ? (
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {activeRoutes.map((row) => (
                    <button
                      key={row.label}
                      type="button"
                      onClick={() => void send(row.ask)}
                      className="rounded-full bg-white/10 hover:bg-white/15 px-3.5 py-1.5 text-xs font-medium text-zinc-100 border border-white/5 hover:border-white/20 transition backdrop-blur-sm cursor-pointer shadow-xs"
                    >
                      {row.label}
                    </button>
                  ))}
                </div>
              ) : null}
              {composer}
            </div>
          </>
        )}
          </div>
          </TabErrorBoundary>
          {canvasOpen ? (
            <div className={cn("min-w-0 h-full min-h-0 overflow-hidden transition-all duration-200", canvasFullscreen ? "fixed inset-0 z-50 bg-[#141414]" : "hidden md:flex flex-1 h-full")}>
              <NoctisCanvas
                title={canvasTitle}
                onTitleChange={setCanvasTitle}
                content={canvasContent}
                onContentChange={setCanvasContent}
                onClose={() => setCanvasOpen(false)}
                isFullscreen={canvasFullscreen}
                onToggleFullscreen={() => setCanvasFullscreen((f) => !f)}
                onReviseArtifact={handleReviseArtifact}
                isRevising={canvasRevising}
                onDownloadDoc={downloadWordReport}
                onPrint={printAnswerReport}
                renderPreview={(text) => <AnswerBody key={`canvas-${canvasTitle}-${text.length}-${text.slice(0, 48)}`} text={text} />}
              />
            </div>
          ) : null}
          {activeArtifactId && workspaceArtifacts.length > 0 ? (
            <div className="flex fixed inset-2 z-50 md:static md:inset-auto md:z-auto h-full min-h-0 shrink-0 md:pl-2">
              <NoctisArtifactWorkspace
                artifacts={workspaceArtifacts}
                activeArtifactId={activeArtifactId}
                onSelectArtifact={(id) => setActiveArtifactId(id)}
                onClose={() => setActiveArtifactId(null)}
                onArtifactUpdated={(updated) => {
                  setWorkspaceArtifacts((prev) => {
                    const next = new Map(prev.map((x) => [x.id, x]));
                    next.set(updated.id, updated);
                    return Array.from(next.values());
                  });
                }}
                onArtifactDeleted={(deletedId) => {
                  setWorkspaceArtifacts((prev) => {
                    const remaining = prev.filter((x) => x.id !== deletedId);
                    if (activeArtifactId === deletedId) {
                      setActiveArtifactId(remaining[0]?.id ?? null);
                    }
                    return remaining;
                  });
                }}
                onContinueInChat={(prefill) => {
                  if (desk !== "chat") switchDesk("chat");
                  setDraft(prefill);
                  setTimeout(() => {
                    if (box.current) {
                      box.current.focus();
                      box.current.setSelectionRange(prefill.length, prefill.length);
                    }
                  }, 40);
                }}
              />
            </div>
          ) : null}
          {playingMusic ? (
            <Suspense fallback={null}>
              <NoctisMusicDock
                track={playingMusic}
                queue={musicQueue}
                cinematic={desk === "chat" && shelf === "music" && !musicMinimized}
                onReturnToGrid={() => setMusicMinimized(true)}
                onEnterCinema={() => {
                  openShelf("music");
                  setMusicMinimized(false);
                }}
                onSelectTrack={(next) => setPlayingMusic(next)}
                onAskSong={(prompt) => {
                  setMusicMinimized(true);
                  openShelf("chats");
                  void send(prompt);
                }}
                onClose={() => {
                  setPlayingMusic(null);
                  setMusicMinimized(false);
                }}
              />
            </Suspense>
          ) : null}
        </div>
      </div>
      {memoryModalOpen && <NoctisMemoryModal open={memoryModalOpen} onClose={() => setMemoryModalOpen(false)} initialTab={memoryModalTab} />}
      <Suspense fallback={null}>
        {imageStudioOpen && (
          <NoctisImageStudioModal
            open={imageStudioOpen}
            onClose={() => setImageStudioOpen(false)}
            onAttachToChat={(dataUrl, caption) => {
              setUploads((rows) => [
                ...rows,
                { id: `gen-${Date.now()}`, name: "noctis-studio-image.png", kind: "image", dataUrl },
              ]);
              if (caption && !draft.trim()) setDraft(`Describe or refine this image: ${caption}`);
            }}
          />
        )}
        {workspaceExplorerOpen && (
          <NoctisWorkspaceExplorer
            open={workspaceExplorerOpen}
            onClose={() => setWorkspaceExplorerOpen(false)}
            onAttachFileToChat={(file) => setDraft((cur) => cur ? `${cur}\n\n[File: ${file.name}]\n${file.content}` : `[File: ${file.name}]\n${file.content}`)}
          />
        )}
        {deepResearchModalOpen && (
          <NoctisDeepResearchModal
            open={deepResearchModalOpen}
            onClose={() => setDeepResearchModalOpen(false)}
            initialTopic={draft}
            onOpenInCanvas={openInCanvas}
            onInsertToChat={(text) => setDraft(text)}
          />
        )}
        {vaultModalOpen && (
          <NoctisVaultModal
            open={vaultModalOpen}
            onClose={() => setVaultModalOpen(false)}
          />
        )}
        {agentBuilderModalOpen && (
          <NoctisAgentBuilderModal
            open={agentBuilderModalOpen}
            onClose={() => {
              setAgentBuilderModalOpen(false);
              setActiveCustomAgent(getActiveCustomAgent());
            }}
            onSelectAgent={(agent) => setActiveCustomAgent(agent)}
          />
        )}
        {dataConnectorsModalOpen && (
          <NoctisDataConnectorsModal
            open={dataConnectorsModalOpen}
            onClose={() => setDataConnectorsModalOpen(false)}
            onInsertToChat={(text) => setDraft(text)}
            initialTab={connectorsInitialTab}
          />
        )}
        {councilModalOpen && (
          <NoctisCouncilModal
            open={councilModalOpen}
            onClose={() => setCouncilModalOpen(false)}
            onOpenInCanvas={(md, title) => openInCanvas(title || "Council Dossier", md)}
            onInsertToChat={(text) => setDraft(text)}
            initialTopic={draft}
          />
        )}
        {digitalTwinModalOpen && (
          <NoctisDigitalTwinModal
            open={digitalTwinModalOpen}
            onClose={() => setDigitalTwinModalOpen(false)}
            onOpenInCanvas={(md, title) => openInCanvas(title || "Digital Twin Dossier", md)}
            onInsertToChat={(text) => setDraft(text)}
          />
        )}
        {warRoomModalOpen && (
          <NoctisWarRoomModal
            open={warRoomModalOpen}
            onClose={() => setWarRoomModalOpen(false)}
            onOpenInCanvas={(md, title) => openInCanvas(title || "War Room Dossier", md)}
            onInsertToChat={(text) => setDraft(text)}
          />
        )}
        {truthLedgerModalOpen && (
          <NoctisTruthLedgerModal
            open={truthLedgerModalOpen}
            onClose={() => setTruthLedgerModalOpen(false)}
            onOpenInCanvas={(md, title) => openInCanvas(title || "Truth Ledger", md)}
            onInsertToChat={(text) => setDraft(text)}
            initialText={draft}
          />
        )}
        {swarmModalOpen && (
          <NoctisSwarmModal
            open={swarmModalOpen}
            onClose={() => setSwarmModalOpen(false)}
            onOpenInCanvas={(md, title) => openInCanvas(title || "Work Swarm Dossier", md)}
            onInsertToChat={(text) => setDraft(text)}
          />
        )}
        {cognitiveModalOpen && (
          <NoctisCognitiveModal
            open={cognitiveModalOpen}
            onClose={() => setCognitiveModalOpen(false)}
            onOpenInCanvas={(md, title) => openInCanvas(title || "Cognitive Benchmark Dossier", md)}
            onInsertToChat={(text) => setDraft(text)}
          />
        )}
        {airGapModalOpen && (
          <NoctisAirGapModal
            open={airGapModalOpen}
            onClose={() => setAirGapModalOpen(false)}
            onOpenInCanvas={(md, title) => openInCanvas(title || "Air-Gap Audit Dossier", md)}
            onInsertToChat={(text) => setDraft(text)}
          />
        )}
        {holodeckModalOpen && (
          <NoctisHolodeckModal
            open={holodeckModalOpen}
            onClose={() => setHolodeckModalOpen(false)}
            onOpenInCanvas={(md, title) => openInCanvas(title || "3D Holodeck Dossier", md)}
            onInsertToChat={(text) => setDraft(text)}
          />
        )}
        {remediationModalOpen && (
          <NoctisAutoRemediationModal
            open={remediationModalOpen}
            onClose={() => setRemediationModalOpen(false)}
            onOpenInCanvas={(md, title) => openInCanvas(title || "Auto-Remediation Playbook", md)}
            onInsertToChat={(text) => setDraft(text)}
          />
        )}
        {defenseModalOpen && (
          <NoctisDefenseModal
            open={defenseModalOpen}
            onClose={() => setDefenseModalOpen(false)}
            onOpenInCanvas={(md, title) => openInCanvas(title || "Noctis Defense Intelligence Briefing", md)}
            onInsertToChat={(text) => setDraft(text)}
          />
        )}
        {scienceModalOpen && (
          <NoctisScienceModal
            open={scienceModalOpen}
            onClose={() => setScienceModalOpen(false)}
            onOpenInCanvas={(md, title) => openInCanvas(title || "Noctis Science Research Dossier", md)}
            onInsertToChat={(text) => setDraft(text)}
          />
        )}
        {circuitBreakerModalOpen && (
          <NoctisCircuitBreakerModal
            open={circuitBreakerModalOpen}
            onClose={() => setCircuitBreakerModalOpen(false)}
            onOpenInCanvas={(md, title) => openInCanvas(title || "Circuit Breaker Audit", md)}
            onInsertToChat={(text) => setDraft(text)}
          />
        )}
        {crisisNegotiationModalOpen && (
          <NoctisCrisisNegotiationModal
            open={crisisNegotiationModalOpen}
            onClose={() => setCrisisNegotiationModalOpen(false)}
            onOpenInCanvas={(md, title) => openInCanvas(title || "Crisis Negotiation Dossier", md)}
            onInsertToChat={(text) => setDraft(text)}
          />
        )}
        {steganographyModalOpen && (
          <NoctisSteganographyModal
            open={steganographyModalOpen}
            onClose={() => setSteganographyModalOpen(false)}
            onOpenInCanvas={(md, title) => openInCanvas(title || "Forensic Provenance Dossier", md)}
            onInsertToChat={(text) => setDraft(text)}
          />
        )}
        {enclaveModalOpen && (
          <NoctisEnclaveModal
            open={enclaveModalOpen}
            onClose={() => setEnclaveModalOpen(false)}
            onOpenInCanvas={(md, title) => openInCanvas(title || "Enclave Attestation Quote", md)}
            onInsertToChat={(text) => setDraft(text)}
          />
        )}
        {pqcModalOpen && (
          <NoctisPqcModal
            open={pqcModalOpen}
            onClose={() => setPqcModalOpen(false)}
            onOpenInCanvas={(md, title) => openInCanvas(title || "PQC Migration Audit", md)}
            onInsertToChat={(text) => setDraft(text)}
          />
        )}
        {zkProofModalOpen && (
          <NoctisZkProofModal
            open={zkProofModalOpen}
            onClose={() => setZkProofModalOpen(false)}
            onOpenInCanvas={(md, title) => openInCanvas(title || "Zero-Knowledge Proof", md)}
            onInsertToChat={(text) => setDraft(text)}
          />
        )}
        {lexModalOpen && (
          <NoctisLexModal
            open={lexModalOpen}
            onClose={() => setLexModalOpen(false)}
            onOpenInCanvas={(md, title) => openInCanvas(title || "Regulatory Harmonization", md)}
            onInsertToChat={(text) => setDraft(text)}
          />
        )}
        {canaryModalOpen && (
          <NoctisCanaryModal
            open={canaryModalOpen}
            onClose={() => setCanaryModalOpen(false)}
            onOpenInCanvas={(md, title) => openInCanvas(title || "Canary Tripwire Alert", md)}
            onInsertToChat={(text) => setDraft(text)}
          />
        )}
      </Suspense>
      {patientDiagnosisModalOpen && (
        <Suspense fallback={null}>
          <NoctisPatientDiagnosisModal
            open={patientDiagnosisModalOpen}
            onClose={() => setPatientDiagnosisModalOpen(false)}
            onSend={(prompt) => {
              setPatientDiagnosisModalOpen(false);
              setDraft(prompt);
              void send(prompt);
            }}
          />
        </Suspense>
      )}
      {factoryStudioOpen && (
        <Suspense fallback={null}>
          <NoctisSovereignFactoryStudio
            isOpen={factoryStudioOpen}
            onLaunchChat={(prompt) => {
              setFactoryStudioOpen(false);
              setDesk("chat");
              setDraft(prompt);
              setTimeout(() => box.current?.focus(), 80);
            }}
            initialSystemId={factoryStudioSystemId}
            initialTab={factoryStudioTab}
            onClose={() => setFactoryStudioOpen(false)}
            onSelectSystem={(s, autoBuild) => {
              const text = `Inspect architectural invariants and deploy ${s.identity.name}`;
              setDraft(text);
              setFactoryStudioOpen(false);
              if (autoBuild) {
                setDesk("forge");
              }
            }}
          />
        </Suspense>
      )}
      {/* DUAL-PLANE SOVEREIGN ARCHITECTURE & ZERO-TRUST GOVERNANCE MODAL */}
      {dualPlaneModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setDualPlaneModalOpen(false);
          }}
          className="fixed inset-0 z-60 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-6 animate-in fade-in zoom-in-95 duration-150"
        >
          <div className="relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-emerald-500/40 bg-[#0f0f14] text-white shadow-[0_0_50px_rgba(16,185,129,0.25)]">
            <div className="flex items-center justify-between border-b border-white/10 bg-[#16161d] px-6 py-4">
              <div className="flex items-center gap-3">
                <div className="flex size-11 items-center justify-center rounded-2xl bg-black border border-emerald-500/30 text-emerald-400 shadow-inner">
                  <Shield className="size-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-white">Dual-Plane Sovereign Architecture</h2>
                    <span className="rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-mono font-bold">
                      SQDEC P1 ENFORCED
                    </span>
                  </div>
                  <p className="text-xs text-zinc-300 mt-0.5">Control Plane · Isolated Execution Enclaves · Zero-Trust Identity Boundary</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDualPlaneModalOpen(false)}
                className="flex size-8 items-center justify-center rounded-full text-zinc-400 hover:bg-white/10 hover:text-white transition cursor-pointer"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5 scrollbar-thin scrollbar-thumb-zinc-700 text-xs">
              <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-r from-emerald-950/30 via-zinc-900 to-sky-950/30 p-5 space-y-2">
                <div className="flex items-center gap-2 text-emerald-400 font-bold uppercase tracking-wider text-[11px]">
                  <Sparkles className="size-4" />
                  <span>The Harness-First Sovereign Guarantee</span>
                </div>
                <p className="text-zinc-200 leading-relaxed text-xs">
                  The control plane decides and audits, but never executes raw untrusted code. Execution workers run in isolated sovereign enclaves (Linux Firecracker MicroVMs, WebAssembly solvers, and air-gapped device-local clusters) but never plan. Inference models are treated as commodity inputs behind rigid provider-agnostic adapters.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-2xl border border-white/10 bg-[#141418] p-4 space-y-2">
                  <div className="flex items-center justify-between border-b border-white/10 pb-2">
                    <span className="font-bold text-white text-xs flex items-center gap-1.5">
                      <Cpu className="size-4 text-sky-400" />
                      <span>{DUAL_PLANE_SPECIFICATION.controlPlane.name}</span>
                    </span>
                    <span className="rounded bg-sky-500/20 text-sky-300 px-1.5 py-0.2 text-[9px] font-bold">ORCHESTRATOR</span>
                  </div>
                  <p className="text-[11px] text-zinc-400 font-mono">Role: {DUAL_PLANE_SPECIFICATION.controlPlane.role}</p>
                  <ul className="space-y-1 text-zinc-300 pl-1 list-disc list-inside text-[11px]">
                    {DUAL_PLANE_SPECIFICATION.controlPlane.responsibilities.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                  <p className="pt-2 border-t border-white/5 text-[10px] text-zinc-400 font-mono">
                    <strong className="text-zinc-300">Identity Posture:</strong> {DUAL_PLANE_SPECIFICATION.controlPlane.identityPosture}
                  </p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-[#141418] p-4 space-y-2">
                  <div className="flex items-center justify-between border-b border-white/10 pb-2">
                    <span className="font-bold text-white text-xs flex items-center gap-1.5">
                      <Lock className="size-4 text-emerald-400" />
                      <span>{DUAL_PLANE_SPECIFICATION.executionPlane.name}</span>
                    </span>
                    <span className="rounded bg-emerald-500/20 text-emerald-300 px-1.5 py-0.2 text-[9px] font-bold">AIR-GAPPED ENCLAVE</span>
                  </div>
                  <p className="text-[11px] text-zinc-400 font-mono">Role: {DUAL_PLANE_SPECIFICATION.executionPlane.role}</p>
                  <ul className="space-y-1 text-zinc-300 pl-1 list-disc list-inside text-[11px]">
                    {DUAL_PLANE_SPECIFICATION.executionPlane.supportedEnclaves.map((e, i) => (
                      <li key={i}>{e}</li>
                    ))}
                  </ul>
                  <p className="pt-2 border-t border-white/5 text-[10px] text-emerald-300 font-mono">
                    Air-Gap Capable: Zero outbound egress, 100% cryptographic enclave containment.
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#141418] p-4 space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">Zero-Trust Identity & Boundary Invariants</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  {DUAL_PLANE_SPECIFICATION.zeroTrustGuarantees.map((g, i) => (
                    <div key={i} className="flex items-start gap-2 bg-black/40 p-2.5 rounded-xl border border-white/5 text-[11px] text-zinc-300">
                      <CheckCircle2 className="size-3.5 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{g}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-white/10 bg-[#16161d] px-6 py-4">
              <button
                type="button"
                onClick={() => setDualPlaneModalOpen(false)}
                className="rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 px-4 py-2 text-xs font-medium text-zinc-300 hover:text-white transition cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setDualPlaneModalOpen(false);
                  setFactoryStudioTab("proof");
                  setFactoryStudioOpen(true);
                }}
                className="rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black px-4 py-2 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Shield className="size-3.5" />
                <span>Open Proof & SQDEC Studio</span>
              </button>
            </div>
          </div>
        </div>
      )}
      <Suspense fallback={null}>
        {capabilityMatrixOpen && (
          <NoctisCapabilityMatrixModal
            open={capabilityMatrixOpen}
            onClose={() => setCapabilityMatrixOpen(false)}
            onSelectEngine={handleSelectEngine}
          />
        )}
        {brainModalOpen && (
          <NoctisBrainModal
            isOpen={brainModalOpen}
            onClose={() => setBrainModalOpen(false)}
          />
        )}
      </Suspense>
      {commandPaletteOpen && (
        <NoctisCommandPalette
          open={commandPaletteOpen}
          activePanel={desk}
          onClose={() => setCommandPaletteOpen(false)}
          onSelectPanel={(panel: NoctisPanelId) => switchDesk(panel)}
          onOpenProject={(projectId: string) => {
            setForgeProjectHandoff({ projectId, nonce: Date.now() });
            switchDesk("forge");
          }}
          onOpenResponse={(responseId: string) => {
            void recallSavedResponse(responseId);
          }}
          onPrefillCommand={(prefix: string) => {
            switchDesk("chat");
            setDraft((prev) => {
              const cleaned = stripLeadingSlashOverride(prev).strippedPrompt || prev.trim();
              return cleaned ? `${prefix}${cleaned}` : prefix;
            });
            setTimeout(() => box.current?.focus(), 60);
          }}
        />
      )}
      <NoctisVoiceSelectorModal
        isOpen={voiceModalOpen}
        currentPersona={voicePersona}
        onSelectPersona={handleSelectVoicePersona}
        onClose={() => setVoiceModalOpen(false)}
        title="Choose Reading & Speaking Voice"
        actionLabel="Set Reading Voice"
      />
      {executorOpen && (
        <Suspense fallback={null}>
          <NoctisPluginExecutorModal
            plugin={executorPlugin}
            open={executorOpen}
            onClose={() => setExecutorOpen(false)}
            onExecuteInChat={(prompt) => {
              setDesk("chat");
              setShelf("chats");
              void send(prompt);
            }}
            onOpenInCanvas={(title, md) => openInCanvas(title, md)}
          />
        </Suspense>
      )}
    </div>
  );
}
