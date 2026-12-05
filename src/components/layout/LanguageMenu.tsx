/* vt-skip */
import { Check, Globe } from "lucide-react";
import {
  WORLD_COUNTRIES,
  WORLD_LANGUAGES,
  countryFlagEmoji,
  resolveCountry,
  resolveLanguage,
} from "@/lib/global-localization";
import { vt, useLocale } from "@/lib/locale";
import { cn } from "@/lib/utils";

const FEATURED_LANG_CODES = ["en", "es", "fr", "pt", "de", "ar", "zh-CN", "hi", "ja", "ko", "sw", "ak"];

export function LanguageChoices({ onPick, tone = "theme" }: { onPick?: () => void; tone?: "theme" | "cream" }) {
  const lang = useLocale((s) => s.lang);
  const country = useLocale((s) => s.country);
  const setLang = useLocale((s) => s.setLang);
  const openPicker = useLocale((s) => s.openPicker);
  const activeCountry = resolveCountry(country);
  const activeLang = resolveLanguage(lang);
  const cream = tone === "cream";

  const featured = FEATURED_LANG_CODES.map((c) => resolveLanguage(c));

  return (
    <div data-no-translate="true">
      <p className={cn("text-[11px] font-semibold uppercase tracking-wider", cream ? "text-[#8a6428]" : "text-muted")}>
        {vt("Language")} · {countryFlagEmoji(activeCountry.code)} {activeCountry.name}
      </p>
      <p className={cn("mt-1 text-sm", cream ? "text-[#5c564c]" : "text-muted")}>
        {vt("The whole app uses this language.")}
      </p>
      <div className="mt-2 grid grid-cols-2 gap-1.5" role="listbox" aria-label={vt("Language")}>
        {featured.map((row) => {
          const on = activeLang.code === row.code;
          return (
            <button
              key={row.code}
              type="button"
              role="option"
              aria-selected={on}
              onClick={() => {
                setLang(row.code);
                onPick?.();
              }}
              className={cn(
                "flex min-h-10 items-center justify-between gap-2 rounded-xl px-3 text-left",
                cream
                  ? on
                    ? "bg-[#0b1220] text-[#f6e7c8]"
                    : "border border-[#e4ddd2] bg-[#faf8f4] text-[#12151c]"
                  : on
                    ? "bg-primary text-primary-fg"
                    : "bg-elevated text-fg",
              )}
            >
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{row.nativeName}</span>
              </span>
              {on ? (
                <Check className="size-4 shrink-0" />
              ) : (
                <span className="text-[11px] font-semibold uppercase opacity-70">{row.code}</span>
              )}
            </button>
          );
        })}
      </div>
      <button
        type="button"
        onClick={() => {
          onPick?.();
          openPicker();
        }}
        className={cn(
          "mt-2.5 flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold transition",
          cream
            ? "border-[#c7a05a]/50 bg-[#f6e7c8]/40 text-[#0b1220] hover:bg-[#f6e7c8]/70"
            : "border-[#e4b86a]/35 bg-[#e4b86a]/10 text-[#f6e7c8] hover:bg-[#e4b86a]/20",
        )}
      >
        <Globe className="size-3.5 shrink-0" />
        <span>
          All {WORLD_COUNTRIES.length} Countries &amp; {WORLD_LANGUAGES.length} Languages →
        </span>
      </button>
    </div>
  );
}

export function LanguageMenu({ tone = "theme" }: { tone?: "theme" | "cream" }) {
  const lang = useLocale((s) => s.lang);
  const country = useLocale((s) => s.country);
  const openPicker = useLocale((s) => s.openPicker);
  const activeCountry = resolveCountry(country);
  const activeLang = resolveLanguage(lang);
  const flag = countryFlagEmoji(activeCountry.code);
  const cream = tone === "cream";

  return (
    <button
      type="button"
      data-no-translate="true"
      aria-label={`Global country and language (${activeCountry.name} · ${activeLang.name})`}
      onClick={openPicker}
      className={
        cream
          ? "flex min-h-11 w-full items-center justify-between gap-2 rounded-xl border border-[#e4ddd2] bg-[#faf8f4] px-3 text-sm font-semibold text-[#12151c]"
          : "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-elevated px-2.5 text-xs font-semibold text-fg hover:bg-white/15 transition"
      }
    >
      <span className="text-sm leading-none">{flag}</span>
      <span className={cream ? "min-w-0 flex-1 truncate text-left" : "max-w-24 truncate"}>
        {cream ? `${activeCountry.name} · ${activeLang.nativeName}` : activeLang.nativeName}
      </span>
      <Globe className="size-3.5 shrink-0 opacity-75" />
    </button>
  );
}
