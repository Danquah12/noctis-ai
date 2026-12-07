export type MusicAdvertBrand = "vibeloop" | "bazaar";
export type MusicAdvertSlot = "midroll" | "endroll";

export type MusicAdvertSpot = {
  id: string;
  brand: MusicAdvertBrand;
  brandName: string;
  badge: string;
  headline: string;
  tagline: string;
  highlights: [string, string, string];
  voiceover: string;
  ctaLabel: string;
  href: string;
  gradient: string;
  accentHex: string;
  durationSec: number;
  skipAfterSec: number;
};

export const VIBELOOP_ADVERTS: MusicAdvertSpot[] = [
  {
    id: "ad-vibeloop-global",
    brand: "vibeloop",
    brandName: "VibeLoop",
    badge: "VibeLoop · Global Social & Live",
    headline: "Watch, Create & Go Live Worldwide",
    tagline: "Short-form Reels, live creator stages, and real-time community across 195+ countries and 106+ languages.",
    highlights: ["Live Reels & Streams", "195+ Countries", "Instant Translation"],
    voiceover: "This music break is brought to you by VibeLoop. Watch, create, and go live worldwide in over one hundred languages at noctis dot social.",
    ctaLabel: "Explore VibeLoop",
    href: "https://noctis.social",
    gradient: "from-violet-700 via-fuchsia-700 to-indigo-950",
    accentHex: "#c084fc",
    durationSec: 10,
    skipAfterSec: 4,
  },
  {
    id: "ad-vibeloop-creators",
    brand: "vibeloop",
    brandName: "VibeLoop",
    badge: "VibeLoop · Creator Network",
    headline: "Your World, Your Language, One Feed",
    tagline: "Discover music clips, culture, live rooms, and creators who inspire you — built for global connection.",
    highlights: ["Creator Stages", "Zero Borders", "Free to Join"],
    voiceover: "Discover creators, live rooms, and stories from every continent on VibeLoop, at noctis dot social.",
    ctaLabel: "Open VibeLoop",
    href: "https://noctis.social",
    gradient: "from-indigo-700 via-purple-700 to-slate-950",
    accentHex: "#a78bfa",
    durationSec: 10,
    skipAfterSec: 4,
  },
];

export const BAZAAR_ADVERTS: MusicAdvertSpot[] = [
  {
    id: "ad-bazaar-market",
    brand: "bazaar",
    brandName: "Bazaar",
    badge: "Bazaar · Verified Marketplace",
    headline: "Shop Local & Global Stores You Can Trust",
    tagline: "Discover verified merchants, local artisans, electronics, fashion, and fast checkout in your local currency.",
    highlights: ["Verified Sellers", "195+ Countries", "Protected Checkout"],
    voiceover: "Now featuring Bazaar, the verified marketplace for local and global shopping. Discover trusted sellers and fast checkout today.",
    ctaLabel: "Shop Bazaar",
    href: "https://bazaar-standalone.vercel.app",
    gradient: "from-amber-600 via-orange-700 to-stone-950",
    accentHex: "#fbbf24",
    durationSec: 10,
    skipAfterSec: 4,
  },
  {
    id: "ad-bazaar-commerce",
    brand: "bazaar",
    brandName: "Bazaar",
    badge: "Bazaar · Global Commerce",
    headline: "Buy & Sell Smarter Everywhere",
    tagline: "Launch your storefront in minutes or shop curated goods from Accra to London, New York, Lagos, and Tokyo.",
    highlights: ["Instant Storefronts", "Local Currencies", "Fast Delivery"],
    voiceover: "Ready to buy or sell smarter? Visit Bazaar for verified storefronts, local currencies, and seamless worldwide commerce.",
    ctaLabel: "Visit Bazaar",
    href: "https://bazaar-standalone.vercel.app",
    gradient: "from-emerald-700 via-teal-700 to-slate-950",
    accentHex: "#34d399",
    durationSec: 10,
    skipAfterSec: 4,
  },
];

/**
 * Guarantees every song plays ONE VibeLoop advert and ONE Bazaar advert:
 * one at the midpoint (mid-roll) and the companion brand at the end (end-roll),
 * alternating order across tracks so both platforms get equal showcase.
 */
export function pickAdPairForTrack(trackSeed: number): {
  midRoll: MusicAdvertSpot;
  endRoll: MusicAdvertSpot;
} {
  const safe = Math.abs(Math.floor(trackSeed));
  const vibeSpot = VIBELOOP_ADVERTS[safe % VIBELOOP_ADVERTS.length]!;
  const bazaarSpot = BAZAAR_ADVERTS[safe % BAZAAR_ADVERTS.length]!;
  if (safe % 2 === 0) {
    return { midRoll: vibeSpot, endRoll: bazaarSpot };
  }
  return { midRoll: bazaarSpot, endRoll: vibeSpot };
}

export type AdTriggerInput = {
  currentTime: number;
  duration: number;
  elapsedPlayingSec: number;
  playerState: number; // YouTube YT.PlayerState: 0=ended, 1=playing, 2=paused
  midRollDone: boolean;
  endRollDone: boolean;
};

/**
 * Pure deterministic trigger evaluator for mid-roll (50% midpoint) and end-roll (song finish).
 */
export function evaluateMusicAdTrigger(input: AdTriggerInput): MusicAdvertSlot | null {
  const { currentTime, duration, elapsedPlayingSec, playerState, midRollDone, endRollDone } = input;

  // 1. End-roll: track finished (YT state 0) or reached closing 2.5s of known duration
  if (!endRollDone) {
    if (playerState === 0) return "endroll";
    if (duration >= 20 && currentTime >= duration - 2.5) return "endroll";
  }

  // 2. Mid-roll: track reached 50% midpoint of known duration (or 75s fallback if duration unavailable)
  if (!midRollDone && playerState === 1) {
    if (duration >= 20 && currentTime >= duration * 0.5 && currentTime < duration - 4) {
      return "midroll";
    }
    if (duration <= 0 && elapsedPlayingSec >= 75) {
      return "midroll";
    }
  }

  return null;
}
