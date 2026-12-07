export type MusicAdvertBrand = "vibeloop" | "bazaar";
export type MusicAdvertSlot = "midroll" | "endroll";

export type MusicAdvertSpot = {
  id: string;
  brand: MusicAdvertBrand;
  brandName: string;
  badge: string;
  productTitle: string;
  priceLabel: string;
  promoCode: string;
  headline: string;
  tagline: string;
  highlights: [string, string, string];
  voiceover: string;
  audioUrl: string;
  humanVoice: string;
  coverUrl: string;
  videoUrl: string;
  ctaLabel: string;
  href: string;
  gradient: string;
  accentHex: string;
  durationSec: number;
  skipAfterSec: number;
};

export const VIBELOOP_ADVERTS: MusicAdvertSpot[] = [
  {
    id: "ad-vibeloop-speaker",
    brand: "vibeloop",
    brandName: "VibeLoop",
    badge: "VibeLoop Market · Save $30",
    productTitle: "Skullcandy Session 900 Wireless Speaker",
    priceLabel: "$119.99",
    promoCode: "WELCOME10",
    headline: "Skullcandy Session 900 Speaker · $119.99",
    tagline:
      "Concert-grade portable wireless sound for rooftops, studios, and late-night sessions — live on VibeLoop Market with 10% off using code WELCOME10.",
    highlights: ["Save $30 Off MSRP", "Code WELCOME10 (10% Off)", "Apple Pay & Card"],
    voiceover:
      "Love great sound? Check out the Skullcandy Session 900 portable wireless speaker — just one hundred nineteen ninety-nine right now on VibeLoop Market. Use code WELCOME10 for ten percent off.",
    audioUrl: "/audio/adverts/ad-vibeloop-speaker.mp3",
    humanVoice: "Ava (Human Studio)",
    coverUrl:
      "https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-bazaar-v2/bzr_048_st_skullcandy_8368230989881.jpg",
    videoUrl:
      "https://cspmd4jqkr2nwhth.public.blob.vercel-storage.com/bazaar-catalog-music/bzr_048_st_skullcandy_8368230989881.mp4",
    ctaLabel: "Quick Buy on VibeLoop",
    href: "https://noctis.social/v/vid-omni-w3-04?utm_source=noctis&utm_campaign=noctis_music_ad",
    gradient: "from-violet-800/95 via-fuchsia-800/90 to-indigo-950/95",
    accentHex: "#c084fc",
    durationSec: 13,
    skipAfterSec: 4,
  },
  {
    id: "ad-vibeloop-charger",
    brand: "vibeloop",
    brandName: "VibeLoop",
    badge: "VibeLoop Market · Creator Desk Favorite",
    productTitle: "Sharge 100W 6-in-1 Charging Station",
    priceLabel: "$49.90",
    promoCode: "WELCOME10",
    headline: "Sharge 100W 6-in-1 Charging Station · $49.90",
    tagline:
      "Power your laptop, phone, tablet, and studio gear from one sleek 100W desk hub on VibeLoop Market. Use code WELCOME10 for 10% off.",
    highlights: ["100W 6-in-1 Desk Hub", "Code WELCOME10 (10% Off)", "Fast Worldwide Checkout"],
    voiceover:
      "Power your laptop, phone, and studio gear from one sleek hub with the Sharge 100-watt 6-in-1 charging station — only forty-nine ninety on VibeLoop Market. Tap to shop with code WELCOME10.",
    audioUrl: "/audio/adverts/ad-vibeloop-charger.mp3",
    humanVoice: "Emma (Human Studio)",
    coverUrl:
      "https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-bazaar-v2/bzr_003_st_sharge_8673405829371.jpg",
    videoUrl:
      "https://cspmd4jqkr2nwhth.public.blob.vercel-storage.com/bazaar-catalog-music/bzr_003_st_sharge_8673405829371.mp4",
    ctaLabel: "Quick Buy on VibeLoop",
    href: "https://noctis.social/v/vid-omni-prod-01?utm_source=noctis&utm_campaign=noctis_music_ad",
    gradient: "from-indigo-800/95 via-purple-800/90 to-slate-950/95",
    accentHex: "#a78bfa",
    durationSec: 13,
    skipAfterSec: 4,
  },
  {
    id: "ad-vibeloop-headset",
    brand: "vibeloop",
    brandName: "VibeLoop",
    badge: "VibeLoop Market · Studio Audio Drop",
    productTitle: "Skullcandy SLYR Pro Wireless Headset",
    priceLabel: "$124.99",
    promoCode: "WELCOME10",
    headline: "Skullcandy SLYR Pro Wireless Headset · $124.99",
    tagline:
      "Ultra-clear wireless studio & gaming audio with multi-platform pro sound tuning — watch & shop on VibeLoop Market with code WELCOME10.",
    highlights: ["Pro Studio Tuning", "Free Shipping Over $50", "Code WELCOME10"],
    voiceover:
      "Upgrade your listening with the Skullcandy SLYR Pro wireless studio headset — crystal-clear pro sound for one hundred twenty-four ninety-nine on VibeLoop Market, with ten percent off using WELCOME10.",
    audioUrl: "/audio/adverts/ad-vibeloop-headset.mp3",
    humanVoice: "Sonia (Human Studio)",
    coverUrl:
      "https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-bazaar-v2/bzr_005_st_skullcandy_7390752505913.jpg",
    videoUrl:
      "https://cspmd4jqkr2nwhth.public.blob.vercel-storage.com/bazaar-catalog-music/bzr_005_st_skullcandy_7390752505913.mp4",
    ctaLabel: "Shop on VibeLoop",
    href: "https://noctis.social/v/vid-kling-prod-01?utm_source=noctis&utm_campaign=noctis_music_ad",
    gradient: "from-fuchsia-800/95 via-violet-800/90 to-slate-950/95",
    accentHex: "#e879f9",
    durationSec: 13,
    skipAfterSec: 4,
  },
];

export const BAZAAR_ADVERTS: MusicAdvertSpot[] = [
  {
    id: "ad-bazaar-silk",
    brand: "bazaar",
    brandName: "Bazaar",
    badge: "Bazaar · 30% Below Retail",
    productTitle: "Brooklinen 100% Mulberry Silk Pillowcase",
    priceLabel: "$41.40",
    promoCode: "WELCOME10",
    headline: "Brooklinen Mulberry Silk Pillowcase · $41.40",
    tagline:
      "100% pure Mulberry silk pillowcase for smoother hair and glowing skin — 30% below retail on Bazaar Verified Marketplace with code WELCOME10.",
    highlights: ["30% Below Retail", "Protected Checkout", "Code WELCOME10"],
    voiceover:
      "Quick spotlight from Bazaar — upgrade your sleep with the Brooklinen 100 percent Mulberry silk pillowcase, thirty percent below retail at just forty-one forty. Use code WELCOME10 at checkout.",
    audioUrl: "/audio/adverts/ad-bazaar-silk.mp3",
    humanVoice: "Andrew (Human Studio)",
    coverUrl:
      "https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-bazaar-v2/bzr_016_st_brooklinen_6787804987482.jpg",
    videoUrl:
      "https://cspmd4jqkr2nwhth.public.blob.vercel-storage.com/bazaar-catalog-music/bzr_016_st_brooklinen_6787804987482.mp4",
    ctaLabel: "Shop on Bazaar",
    href: "https://bazaar-standalone.vercel.app/p/st_brooklinen_6787804987482?utm_source=noctis&utm_campaign=noctis_music_ad",
    gradient: "from-amber-700/95 via-orange-800/90 to-stone-950/95",
    accentHex: "#fbbf24",
    durationSec: 13,
    skipAfterSec: 4,
  },
  {
    id: "ad-bazaar-bundle",
    brand: "bazaar",
    brandName: "Bazaar",
    badge: "Bazaar · Pro Creator Bundle",
    productTitle: "Glorious Wireless Headset + GMMK 3 PRO Keyboard",
    priceLabel: "$259.99",
    promoCode: "WELCOME10",
    headline: "Glorious Headset + GMMK 3 PRO Bundle · $259.99",
    tagline:
      "Complete pro desk upgrade: InfinitePlay Wireless Headset plus GMMK 3 PRO 75% mechanical keyboard on Bazaar with protected checkout.",
    highlights: ["Pro Creator Bundle", "Free Shipping Included", "Code WELCOME10"],
    voiceover:
      "Level up your desk with the Glorious wireless headset and GMMK 3 Pro mechanical keyboard bundle — now on Bazaar with protected checkout and ten percent off using code WELCOME10.",
    audioUrl: "/audio/adverts/ad-bazaar-bundle.mp3",
    humanVoice: "Brian (Human Studio)",
    coverUrl:
      "https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-bazaar-v2/bzr_036_st_glorious_10341347819695.jpg",
    videoUrl:
      "https://cspmd4jqkr2nwhth.public.blob.vercel-storage.com/bazaar-catalog-music/bzr_036_st_glorious_10341347819695.mp4",
    ctaLabel: "Buy Bundle on Bazaar",
    href: "https://bazaar-standalone.vercel.app/p/st_glorious_10341347819695?utm_source=noctis&utm_campaign=noctis_music_ad",
    gradient: "from-emerald-800/95 via-teal-800/90 to-slate-950/95",
    accentHex: "#34d399",
    durationSec: 13,
    skipAfterSec: 4,
  },
  {
    id: "ad-bazaar-bottle",
    brand: "bazaar",
    brandName: "Bazaar",
    badge: "Bazaar · US Price Matched",
    productTitle: "Frank Green 595ml Ceramic Bottle",
    priceLabel: "$42.95",
    promoCode: "WELCOME10",
    headline: "Frank Green 595ml Ceramic Bottle · $42.95",
    tagline:
      "Ceramic-lined thermal hydration that keeps every sip pure, crisp, and spill-proof — verified on Bazaar with code WELCOME10.",
    highlights: ["Ceramic-Lined Thermal", "Verified Sellers", "Code WELCOME10"],
    voiceover:
      "Stay refreshed all day with the Frank Green ceramic-lined thermal bottle — forty-two ninety-five on Bazaar, with free shipping over fifty dollars and ten percent off using code WELCOME10.",
    audioUrl: "/audio/adverts/ad-bazaar-bottle.mp3",
    humanVoice: "Ryan (Human Studio)",
    coverUrl:
      "https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-bazaar-v2/bzr_019_st_frankgreen_8148514046011.jpg",
    videoUrl:
      "https://cspmd4jqkr2nwhth.public.blob.vercel-storage.com/bazaar-catalog-music/bzr_019_st_frankgreen_8148514046011.mp4",
    ctaLabel: "Shop on Bazaar",
    href: "https://bazaar-standalone.vercel.app/p/st_frankgreen_8148514046011?utm_source=noctis&utm_campaign=noctis_music_ad",
    gradient: "from-amber-800/95 via-emerald-800/90 to-slate-950/95",
    accentHex: "#f59e0b",
    durationSec: 13,
    skipAfterSec: 4,
  },
];

export const FEATURED_ECOSYSTEM_PRODUCTS: MusicAdvertSpot[] = [
  VIBELOOP_ADVERTS[0]!,
  BAZAAR_ADVERTS[0]!,
  VIBELOOP_ADVERTS[1]!,
  BAZAAR_ADVERTS[1]!,
  VIBELOOP_ADVERTS[2]!,
  BAZAAR_ADVERTS[2]!,
];

/**
 * Guarantees every song plays ONE VibeLoop product advert and ONE Bazaar product advert:
 * one at the midpoint (mid-roll) and the companion brand at the end (end-roll),
 * rotating through real products across tracks so both platforms get equal showcase.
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
