import { ExternalLink, ShoppingBag, Sparkles, Tag } from "lucide-react";
import { FEATURED_ECOSYSTEM_PRODUCTS, type MusicAdvertSpot } from "@/lib/noctis-music-adverts";
import { cn } from "@/lib/utils";

export function EcosystemShowcaseStrip({
  compact = false,
  title = "Featured on VibeLoop Market & Bazaar",
  subtitle = "Use code WELCOME10 for 10% off · Free shipping over $50 · Protected Stripe & Apple Pay checkout",
  limit = 6,
  className,
}: {
  compact?: boolean;
  title?: string;
  subtitle?: string;
  limit?: number;
  className?: string;
}) {
  const items: MusicAdvertSpot[] = FEATURED_ECOSYSTEM_PRODUCTS.slice(0, limit);

  return (
    <section
      aria-label="VibeLoop and Bazaar Featured Products"
      className={cn(
        "w-full rounded-2xl border border-white/10 bg-[#121622]/90 p-4 shadow-sm",
        className,
      )}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#e4b86a]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#e4b86a]">
              <Tag className="size-3" />
              Sponsored Ecosystem
            </span>
            <h2 className="text-sm font-semibold text-zinc-100">{title}</h2>
          </div>
          <p className="mt-0.5 text-xs text-zinc-400">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href="https://noctis.social?utm_source=noctis&utm_campaign=noctis_showcase"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-full bg-violet-500/15 px-3 py-1 text-[11px] font-semibold text-violet-200 ring-1 ring-violet-400/30 hover:bg-violet-500/25 transition"
          >
            <Sparkles className="size-3" />
            VibeLoop
          </a>
          <a
            href="https://bazaar-standalone.vercel.app?utm_source=noctis&utm_campaign=noctis_showcase"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-3 py-1 text-[11px] font-semibold text-amber-200 ring-1 ring-amber-400/30 hover:bg-amber-500/25 transition"
          >
            <ShoppingBag className="size-3" />
            Bazaar
          </a>
        </div>
      </div>

      <div
        className={cn(
          "grid gap-3",
          compact ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
        )}
      >
        {items.map((item) => (
          <a
            key={item.id}
            href={item.href}
            target="_blank"
            rel="noreferrer"
            className="group flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#1a2030] transition hover:border-[#e4b86a]/55 hover:bg-[#20273a]"
          >
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-black/50">
              <img
                src={item.coverUrl}
                alt={item.productTitle}
                loading="lazy"
                className="size-full object-cover transition duration-300 group-hover:scale-105"
              />
              <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-1 bg-gradient-to-b from-black/75 to-transparent p-2">
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                    item.brand === "vibeloop"
                      ? "bg-violet-600/90 text-white"
                      : "bg-amber-500/95 text-[#0b1220]",
                  )}
                >
                  {item.brand === "vibeloop" ? (
                    <Sparkles className="size-2.5" />
                  ) : (
                    <ShoppingBag className="size-2.5" />
                  )}
                  {item.brandName}
                </span>
                <span className="rounded-full bg-black/75 px-2 py-0.5 text-xs font-bold text-[#e4b86a] ring-1 ring-white/15">
                  {item.priceLabel}
                </span>
              </div>
              <div className="absolute bottom-2 left-2 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 ring-1 ring-emerald-400/30">
                Code {item.promoCode} · 10% Off
              </div>
            </div>
            <div className="flex flex-1 flex-col justify-between gap-2 p-3">
              <div>
                <p className="line-clamp-1 text-xs font-semibold text-zinc-100 group-hover:text-[#e4b86a] transition">
                  {item.productTitle}
                </p>
                <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-zinc-400">
                  {item.tagline}
                </p>
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="text-[10px] font-medium text-zinc-400">{item.highlights[0]}</span>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#e4b86a]">
                  {item.ctaLabel}
                  <ExternalLink className="size-3" />
                </span>
              </div>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}
