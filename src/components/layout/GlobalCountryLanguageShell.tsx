/* vt-skip */
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Globe, Languages, Loader2, Search, X } from "lucide-react";
import {
  RTL_LANG_CODES,
  WORLD_COUNTRIES,
  WORLD_LANGUAGES,
  countryFlagEmoji,
  resolveCountry,
  resolveLanguage,
  type CountrySpec,
  type LanguageSpec,
  type WorldRegion,
} from "@/lib/global-localization";
import { useLocale } from "@/lib/locale";

const CACHE_PREFIX = "noctis_i18n_cache_v1_";
const REGIONS: Array<"All" | WorldRegion> = [
  "All",
  "Africa",
  "Americas",
  "Asia",
  "Europe",
  "Middle East",
  "Caribbean",
  "Oceania",
];

function loadLangCache(lang: string): Record<string, string> {
  try {
    const raw = localStorage.getItem(`${CACHE_PREFIX}${lang}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function saveLangCache(lang: string, cache: Record<string, string>) {
  try {
    const keys = Object.keys(cache);
    if (keys.length > 2500) {
      const trimmed: Record<string, string> = {};
      for (const k of keys.slice(-2000)) trimmed[k] = cache[k]!;
      localStorage.setItem(`${CACHE_PREFIX}${lang}`, JSON.stringify(trimmed));
      return;
    }
    localStorage.setItem(`${CACHE_PREFIX}${lang}`, JSON.stringify(cache));
  } catch {}
}

function isSkippableElement(el: Element | null): boolean {
  if (!el) return true;
  const tag = el.tagName;
  if (
    tag === "SCRIPT" ||
    tag === "STYLE" ||
    tag === "NOSCRIPT" ||
    tag === "CODE" ||
    tag === "PRE" ||
    tag === "TEXTAREA" ||
    tag === "SVG"
  ) {
    return true;
  }
  if (el.closest('[data-no-translate="true"]')) return true;
  if (el.closest('[data-noctis-chat-message="true"]')) return true;
  if (el.closest('[data-noctis-locale-modal="true"]')) return true;
  return false;
}

function shouldTranslateText(text: string): boolean {
  const s = text.trim();
  if (!s || s.length < 2 || s.length > 360) return false;
  if (!/[A-Za-z]{2,}/.test(s)) return false;
  if (/^@[A-Za-z0-9_.-]+$/.test(s)) return false;
  if (/^https?:\/\//i.test(s)) return false;
  if (/^[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}$/.test(s)) return false;
  if (/^(Noctis|Noctis AI|Noctis Ultra|VibeLoop|Bazaar|ConnectIn|DStrike|XP|USD|EUR|GBP|GHS|NGN|JPY|CAD|AUD|RTL|LTR|API|JSON|SQL|CSS|HTML|SHA-256)$/i.test(s)) {
    return false;
  }
  return true;
}

export function GlobalCountryLanguageShell() {
  const lang = useLocale((s) => s.lang);
  const country = useLocale((s) => s.country);
  const pickerOpen = useLocale((s) => s.pickerOpen);
  const closePicker = useLocale((s) => s.closePicker);
  const setLang = useLocale((s) => s.setLang);
  const setCountry = useLocale((s) => s.setCountry);
  const setCountryAndLang = useLocale((s) => s.setCountryAndLang);

  const [activeTab, setActiveTab] = useState<"countries" | "languages">("countries");
  const [regionFilter, setRegionFilter] = useState<"All" | WorldRegion>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [autoSwitchLang, setAutoSwitchLang] = useState(true);
  const [translating, setTranslating] = useState(false);
  const [toastMsg, setToastMsg] = useState("");

  // React-safe WeakMaps storing pristine original English strings for DOM text nodes & placeholders
  const originalTextMapRef = useRef<WeakMap<Text, string>>(new WeakMap());
  const originalPlaceholderMapRef = useRef<WeakMap<Element, string>>(new WeakMap());
  const lastAppliedTextMapRef = useRef<WeakMap<Text, string>>(new WeakMap());
  const translatedValuesRef = useRef<Set<string>>(new Set());
  const langCachesRef = useRef<Record<string, Record<string, string>>>({});
  const inFlightSetRef = useRef<Set<string>>(new Set());
  const scanTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const activeCountry: CountrySpec = useMemo(() => resolveCountry(country), [country]);
  const activeLang: LanguageSpec = useMemo(() => resolveLanguage(lang), [lang]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(""), 3400);
  }, []);

  // Sync outbound cross-app links (Bazaar, VibeLoop, ConnectIn) with selected Country & Language
  useEffect(() => {
    if (typeof document === "undefined") return;
    document
      .querySelectorAll<HTMLAnchorElement>(
        'a[href*="bazaar-standalone.vercel.app"], a[href*="noctis.social"], a[href*="conectln.com"], a[href*="connectln.app"]',
      )
      .forEach((a) => {
        try {
          const u = new URL(a.href);
          u.searchParams.set("country", activeCountry.code);
          u.searchParams.set("lang", activeLang.code);
          a.href = u.toString();
        } catch {}
      });
  }, [activeCountry.code, activeLang.code]);

  // Apply live DOM translation for any of the 106+ world languages
  const scanAndTranslateDom = useCallback(async () => {
    if (typeof document === "undefined" || !document.body) return;
    const targetLang = activeLang.code;
    const isEnglish = targetLang === "en";

    if (!isEnglish && !langCachesRef.current[targetLang]) {
      langCachesRef.current[targetLang] = loadLangCache(targetLang);
    }
    const cache = langCachesRef.current[targetLang] || {};

    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const textNodes: Text[] = [];
    let current = walker.nextNode();
    while (current) {
      const tNode = current as Text;
      if (!isSkippableElement(tNode.parentElement)) {
        textNodes.push(tNode);
      }
      current = walker.nextNode();
    }

    const missing = new Set<string>();

    for (const node of textNodes) {
      const rawVal = node.nodeValue || "";
      const prevApplied = lastAppliedTextMapRef.current.get(node);
      if (!originalTextMapRef.current.has(node)) {
        if (translatedValuesRef.current.has(rawVal.trim())) continue;
        originalTextMapRef.current.set(node, rawVal);
      } else if (prevApplied !== undefined && rawVal !== prevApplied && !translatedValuesRef.current.has(rawVal.trim())) {
        // React updated this node with fresh English text
        originalTextMapRef.current.set(node, rawVal);
      }

      const orig = originalTextMapRef.current.get(node) || rawVal;
      if (isEnglish) {
        if (node.nodeValue !== orig) {
          node.nodeValue = orig;
          lastAppliedTextMapRef.current.set(node, orig);
        }
        continue;
      }

      const trimmed = orig.trim();
      if (!shouldTranslateText(trimmed)) continue;

      const hit = cache[trimmed];
      if (hit) {
        const leading = orig.match(/^\s*/)?.[0] || "";
        const trailing = orig.match(/\s*$/)?.[0] || "";
        const nextVal = `${leading}${hit}${trailing}`;
        if (node.nodeValue !== nextVal) {
          translatedValuesRef.current.add(hit);
          node.nodeValue = nextVal;
          lastAppliedTextMapRef.current.set(node, nextVal);
        }
      } else if (!inFlightSetRef.current.has(`${targetLang}::${trimmed}`)) {
        missing.add(trimmed);
      }
    }

    // Also translate input/textarea placeholders outside skipped regions
    const inputs = document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input[placeholder], textarea[placeholder]");
    inputs.forEach((el) => {
      if (el.closest('[data-no-translate="true"]') || el.closest('[data-noctis-locale-modal="true"]')) return;
      const ph = el.getAttribute("placeholder") || "";
      if (!originalPlaceholderMapRef.current.has(el)) {
        originalPlaceholderMapRef.current.set(el, ph);
      }
      const orig = originalPlaceholderMapRef.current.get(el) || ph;
      if (isEnglish) {
        if (ph !== orig) el.setAttribute("placeholder", orig);
        return;
      }
      const trimmed = orig.trim();
      if (!shouldTranslateText(trimmed)) return;
      const hit = cache[trimmed];
      if (hit) {
        if (ph !== hit) el.setAttribute("placeholder", hit);
      } else if (!inFlightSetRef.current.has(`${targetLang}::${trimmed}`)) {
        missing.add(trimmed);
      }
    });

    if (isEnglish || missing.size === 0) return;

    const batch = Array.from(missing).slice(0, 60);
    for (const s of batch) inFlightSetRef.current.add(`${targetLang}::${s}`);
    setTranslating(true);
    try {
      const res = await fetch("/api/i18n/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetLang, texts: batch }),
      });
      if (res.ok) {
        const data = (await res.json()) as { ok?: boolean; translations?: Record<string, string> };
        if (data.ok && data.translations) {
          const nextCache = { ...(langCachesRef.current[targetLang] || {}), ...data.translations };
          langCachesRef.current[targetLang] = nextCache;
          saveLangCache(targetLang, nextCache);
          // Re-apply immediately to DOM nodes
          window.setTimeout(() => {
            void scanAndTranslateDom();
          }, 40);
        }
      }
    } catch {
      // Non-fatal; UI stays readable in English
    } finally {
      for (const s of batch) inFlightSetRef.current.delete(`${targetLang}::${s}`);
      setTranslating(false);
    }
  }, [activeLang.code]);

  // Run translation scan whenever active language changes and observe dynamic UI updates
  useEffect(() => {
    void scanAndTranslateDom();
    if (activeLang.code === "en" || typeof MutationObserver === "undefined" || !document.body) return;

    const observer = new MutationObserver(() => {
      if (scanTimerRef.current) window.clearTimeout(scanTimerRef.current);
      scanTimerRef.current = window.setTimeout(() => {
        void scanAndTranslateDom();
      }, 240);
    });
    observer.observe(document.body, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      if (scanTimerRef.current) window.clearTimeout(scanTimerRef.current);
    };
  }, [activeLang.code, scanAndTranslateDom]);

  // Keyboard Escape closes modal
  useEffect(() => {
    if (!pickerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closePicker();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pickerOpen, closePicker]);

  const filteredCountries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return WORLD_COUNTRIES.filter((c) => {
      if (regionFilter !== "All" && c.region !== regionFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.nativeName.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.currency.toLowerCase().includes(q) ||
        c.region.toLowerCase().includes(q)
      );
    });
  }, [regionFilter, searchQuery]);

  const filteredLanguages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return WORLD_LANGUAGES.filter((l) => {
      if (!q) return true;
      return (
        l.name.toLowerCase().includes(q) ||
        l.nativeName.toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q)
      );
    });
  }, [searchQuery]);

  const handlePickCountry = (c: CountrySpec) => {
    setCountry(c.code, autoSwitchLang);
    const chosenLang = autoSwitchLang ? resolveLanguage(c.defaultLang) : activeLang;
    showToast(`${countryFlagEmoji(c.code)} ${c.name} · ${chosenLang.nativeName} — Noctis UI & AI responses updated`);
    closePicker();
  };

  const handlePickLanguage = (l: LanguageSpec) => {
    setLang(l.code);
    showToast(`${countryFlagEmoji(activeCountry.code)} ${l.name} (${l.nativeName}) — Noctis UI & AI responses active`);
    closePicker();
  };

  if (typeof document === "undefined") return null;

  return (
    <>
      {toastMsg ? (
        <div
          data-no-translate="true"
          className="fixed bottom-4 left-1/2 z-[120] -translate-x-1/2 rounded-full border border-[#e4b86a]/40 bg-[#0b1220]/95 px-4 py-2 text-xs font-medium text-[#f6e7c8] shadow-xl backdrop-blur-md"
        >
          {toastMsg}
        </div>
      ) : null}

      {translating ? (
        <div
          data-no-translate="true"
          className="fixed bottom-4 right-4 z-[115] inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#0b1220]/90 px-3 py-1.5 text-[11px] font-medium text-zinc-200 shadow-lg backdrop-blur"
        >
          <Loader2 className="size-3.5 animate-spin text-[#e4b86a]" />
          <span>Translating to {activeLang.nativeName}…</span>
        </div>
      ) : null}

      {pickerOpen
        ? createPortal(
            <div
              data-noctis-locale-modal="true"
              data-no-translate="true"
              className="fixed inset-0 z-[130] flex items-center justify-center bg-black/65 p-3 backdrop-blur-sm sm:p-6"
              onClick={closePicker}
            >
              <div
                className="flex max-h-[min(44rem,calc(100dvh-2rem))] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#0d1424] text-zinc-100 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-3 border-b border-white/10 px-5 py-4">
                  <div>
                    <div className="flex items-center gap-2 text-sm font-bold text-[#f6e7c8]">
                      <Globe className="size-4 text-[#e4b86a]" />
                      <span>Noctis Global Edition — All Countries & Languages</span>
                    </div>
                    <p className="mt-1 text-xs text-zinc-400">
                      Active: <strong className="text-zinc-100">{countryFlagEmoji(activeCountry.code)} {activeCountry.name}</strong> ({activeCountry.currency} {activeCountry.currencySymbol}) ·{" "}
                      <strong className="text-[#e4b86a]">{activeLang.name} ({activeLang.nativeName})</strong>
                      {activeLang.rtl || RTL_LANG_CODES.has(activeLang.code) ? " · RTL" : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Close global country and language picker"
                    onClick={closePicker}
                    className="grid size-8 place-items-center rounded-full text-zinc-400 hover:bg-white/10 hover:text-white"
                  >
                    <X className="size-4" />
                  </button>
                </div>

                {/* Tabs + Search */}
                <div className="space-y-3 border-b border-white/10 px-5 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex rounded-xl bg-white/5 p-1">
                      <button
                        type="button"
                        onClick={() => setActiveTab("countries")}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                          activeTab === "countries"
                            ? "bg-[#e4b86a] text-[#141008]"
                            : "text-zinc-300 hover:text-white"
                        }`}
                      >
                        <Globe className="size-3.5" />
                        <span>Countries ({WORLD_COUNTRIES.length})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab("languages")}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                          activeTab === "languages"
                            ? "bg-[#e4b86a] text-[#141008]"
                            : "text-zinc-300 hover:text-white"
                        }`}
                      >
                        <Languages className="size-3.5" />
                        <span>Languages ({WORLD_LANGUAGES.length})</span>
                      </button>
                    </div>

                    {activeTab === "countries" ? (
                      <label className="inline-flex cursor-pointer items-center gap-2 text-[11px] text-zinc-300">
                        <input
                          type="checkbox"
                          checked={autoSwitchLang}
                          onChange={(e) => setAutoSwitchLang(e.target.checked)}
                          className="size-3.5 accent-[#e4b86a]"
                        />
                        <span>Auto-switch language with country</span>
                      </label>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setCountryAndLang("US", "en");
                          showToast("🇺🇸 Reset to English (United States)");
                          closePicker();
                        }}
                        className="text-[11px] font-medium text-[#e4b86a] hover:underline"
                      >
                        Reset to English (US)
                      </button>
                    )}
                  </div>

                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={
                        activeTab === "countries"
                          ? "Search any country, native name, ISO code, or currency (e.g. Ghana, France, Japan, Brazil)…"
                          : "Search any language (e.g. Twi, French, Spanish, Arabic, Swahili, Yoruba, Japanese, Hindi)…"
                      }
                      className="w-full rounded-xl border border-white/15 bg-white/5 py-2 pl-9 pr-3 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-[#e4b86a]/60 focus:outline-none"
                    />
                  </div>

                  {activeTab === "countries" ? (
                    <div className="flex flex-wrap gap-1.5">
                      {REGIONS.map((reg) => (
                        <button
                          key={reg}
                          type="button"
                          onClick={() => setRegionFilter(reg)}
                          className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                            regionFilter === reg
                              ? "bg-[#e4b86a]/25 text-[#f6e7c8] ring-1 ring-[#e4b86a]/60"
                              : "bg-white/5 text-zinc-400 hover:bg-white/10 hover:text-zinc-200"
                          }`}
                        >
                          {reg}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>

                {/* Scrollable Grid */}
                <div className="flex-1 overflow-y-auto p-4">
                  {activeTab === "countries" ? (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {filteredCountries.map((c) => {
                        const isSelected = c.code === activeCountry.code;
                        const defLang = resolveLanguage(c.defaultLang);
                        return (
                          <button
                            key={c.code}
                            type="button"
                            onClick={() => handlePickCountry(c)}
                            className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition ${
                              isSelected
                                ? "border-[#e4b86a]/70 bg-[#e4b86a]/15 text-white"
                                : "border-white/10 bg-white/[0.03] text-zinc-200 hover:border-white/25 hover:bg-white/[0.07]"
                            }`}
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <span className="text-lg leading-none">{countryFlagEmoji(c.code)}</span>
                              <div className="min-w-0">
                                <div className="truncate text-xs font-semibold">{c.name}</div>
                                <div className="truncate text-[11px] text-zinc-400">
                                  {c.nativeName} · {defLang.nativeName} · {c.currencySymbol}
                                </div>
                              </div>
                            </div>
                            {isSelected ? (
                              <Check className="size-4 shrink-0 text-[#e4b86a]" />
                            ) : (
                              <span className="shrink-0 text-[10px] font-mono text-zinc-500">{c.code}</span>
                            )}
                          </button>
                        );
                      })}
                      {filteredCountries.length === 0 ? (
                        <p className="col-span-full py-8 text-center text-xs text-zinc-400">
                          No countries match &ldquo;{searchQuery}&rdquo;.
                        </p>
                      ) : null}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {filteredLanguages.map((l) => {
                        const isSelected = l.code === activeLang.code;
                        const isRtl = Boolean(l.rtl || RTL_LANG_CODES.has(l.code));
                        return (
                          <button
                            key={l.code}
                            type="button"
                            onClick={() => handlePickLanguage(l)}
                            className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition ${
                              isSelected
                                ? "border-[#e4b86a]/70 bg-[#e4b86a]/15 text-white"
                                : "border-white/10 bg-white/[0.03] text-zinc-200 hover:border-white/25 hover:bg-white/[0.07]"
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="truncate text-xs font-semibold">{l.nativeName}</div>
                              <div className="truncate text-[11px] text-zinc-400">
                                {l.name}
                                {isRtl ? " · RTL" : ""}
                              </div>
                            </div>
                            {isSelected ? (
                              <Check className="size-4 shrink-0 text-[#e4b86a]" />
                            ) : (
                              <span className="shrink-0 rounded bg-white/5 px-1.5 py-0.5 text-[10px] font-mono uppercase text-zinc-400">
                                {l.code}
                              </span>
                            )}
                          </button>
                        );
                      })}
                      {filteredLanguages.length === 0 ? (
                        <p className="col-span-full py-8 text-center text-xs text-zinc-400">
                          No languages match &ldquo;{searchQuery}&rdquo;.
                        </p>
                      ) : null}
                    </div>
                  )}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between border-t border-white/10 bg-black/25 px-5 py-2.5 text-[11px] text-zinc-400">
                  <span>Changes apply globally across the Noctis interface and all AI responses.</span>
                  <span className="font-mono text-zinc-500">
                    {WORLD_COUNTRIES.length} countries · {WORLD_LANGUAGES.length} languages
                  </span>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
