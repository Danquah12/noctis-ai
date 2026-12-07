import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import {
  COUNTRY_BY_CODE,
  LANGUAGE_BY_CODE,
  RTL_LANG_CODES,
  WORLD_COUNTRIES,
  WORLD_LANGUAGES,
  countryFlagEmoji,
  findLanguageStrict,
  replyNeedsTranslationToTarget,
  resolveCountry,
  resolveLanguage,
  resolveNoctisTargetLanguage,
} from "./global-localization.ts";
import { architectIntelligenceGadget } from "./noctis-architect-engine.ts";
import { classifyNoctisIntent } from "./noctis-intent-router.server.ts";
import { BOOKS_CATALOG, BOOK_CATEGORIES, buildBookStudyPrompt, countBooksByCategory } from "./books-catalog.ts";
import {
  BAZAAR_ADVERTS,
  FEATURED_ECOSYSTEM_PRODUCTS,
  VIBELOOP_ADVERTS,
  evaluateMusicAdTrigger,
  pickAdPairForTrack,
} from "./noctis-music-adverts.ts";
import { extractBiblePassageReference } from "./noctis-bible-live.server.ts";

describe("NOCTIS GLOBAL ALL-COUNTRIES & ALL-LANGUAGES ENGINE", () => {
  it("covers 195+ countries across all 7 regions and 105+ world languages with valid defaults and RTL flags", () => {
    assert.ok(WORLD_COUNTRIES.length >= 195, `Expected >= 195 countries, got ${WORLD_COUNTRIES.length}`);
    assert.ok(WORLD_LANGUAGES.length >= 105, `Expected >= 105 languages, got ${WORLD_LANGUAGES.length}`);

    const regions = new Set(WORLD_COUNTRIES.map((c) => c.region));
    for (const r of ["Africa", "Americas", "Asia", "Europe", "Middle East", "Oceania", "Caribbean"] as const) {
      assert.ok(regions.has(r), `Missing world region: ${r}`);
    }

    for (const c of WORLD_COUNTRIES) {
      assert.match(c.code, /^[A-Z]{2}$/, `Invalid country code: ${c.code}`);
      assert.ok(COUNTRY_BY_CODE[c.code], `Country missing from lookup map: ${c.code}`);
      const defLang = resolveLanguage(c.defaultLang);
      assert.ok(defLang && LANGUAGE_BY_CODE[defLang.code], `Invalid defaultLang ${c.defaultLang} for ${c.code}`);
    }

    assert.equal(countryFlagEmoji("GH"), "🇬🇭");
    assert.equal(countryFlagEmoji("US"), "🇺🇸");
    assert.equal(countryFlagEmoji("JP"), "🇯🇵");
    assert.equal(countryFlagEmoji("FR"), "🇫🇷");
    assert.equal(resolveCountry("gh").name, "Ghana");
    assert.equal(resolveCountry("JP").currency, "JPY");

    for (const rtlCode of ["ar", "he", "ur", "fa"]) {
      assert.ok(RTL_LANG_CODES.has(rtlCode), `Expected ${rtlCode} in RTL_LANG_CODES`);
      assert.equal(resolveLanguage(rtlCode).rtl, true, `Expected ${rtlCode}.rtl === true`);
    }
  });

  it("resolves ISO codes, aliases, English names, and native script names seamlessly across all regions", () => {
    assert.equal(resolveLanguage("tw").code, "ak");
    assert.equal(resolveLanguage("Twi").code, "ak");
    assert.equal(resolveLanguage("Akan").code, "ak");
    assert.equal(resolveLanguage("Gã").code, "gaa");
    assert.equal(resolveLanguage("ga").code, "ga");
    assert.equal(resolveLanguage("Français").code, "fr");
    assert.equal(resolveLanguage("French (Français)").code, "fr");
    assert.equal(resolveLanguage("Español").code, "es");
    assert.equal(resolveLanguage("日本語").code, "ja");
    assert.equal(resolveLanguage("العربية").code, "ar");
    assert.equal(resolveLanguage("Mandarin").code, "zh-CN");
    assert.equal(resolveLanguage("Cantonese").code, "zh-TW");
    assert.equal(resolveLanguage("Kiswahili").code, "sw");
    assert.equal(resolveLanguage("Yoruba").code, "yo");
    assert.equal(resolveLanguage("Tagalog").code, "tl");
    assert.equal(resolveLanguage("Farsi").code, "fa");
    assert.equal(findLanguageStrict("not-a-real-language-xyz"), null);
  });

  it("resolves active target language from global UI selection or explicit prompt directive", () => {
    assert.equal(resolveNoctisTargetLanguage("What is gravity?", "fr").code, "fr");
    assert.equal(resolveNoctisTargetLanguage("What is gravity?", "Twi / Akan (Twi (Akan))").code, "ak");
    assert.equal(resolveNoctisTargetLanguage("What is gravity?", "ja").code, "ja");
    assert.equal(resolveNoctisTargetLanguage("Explain quantum tunneling in Swahili", "en").code, "sw");
    assert.equal(resolveNoctisTargetLanguage("Answer in Yoruba please", "en").code, "yo");
    assert.equal(resolveNoctisTargetLanguage("What is gravity?", "en").code, "en");
  });

  it("detects when deterministic English engine output needs translation and skips already-localized replies", () => {
    const englishDeterministic =
      "## Deterministic Verification Audit\nSIMPSONS_PARADOX_CONFIRMED: The overall survival rate appears higher for Treatment B because the severity strata are confounded. Therefore, the conclusion is reversed within every stratum.";
    assert.equal(replyNeedsTranslationToTarget(englishDeterministic, resolveLanguage("en")), false);
    assert.equal(replyNeedsTranslationToTarget(englishDeterministic, resolveLanguage("fr")), true);
    assert.equal(replyNeedsTranslationToTarget(englishDeterministic, resolveLanguage("es")), true);
    assert.equal(replyNeedsTranslationToTarget(englishDeterministic, resolveLanguage("ar")), true);
    assert.equal(replyNeedsTranslationToTarget(englishDeterministic, resolveLanguage("ja")), true);
    assert.equal(replyNeedsTranslationToTarget(englishDeterministic, resolveLanguage("ak")), true);

    const englishBsmTable =
      "> **✦ Smart Auto-Router (`NOCTIS-SMART-ROUTER-001`):** Automatically selected **Quantitative Finance Engine**.\n**Audit ID:** `FIN-QUANT-123` · **Verification State:** `VERIFIED_QUANT_FINANCE`\n| Instrument | Call | Put |\n| Fair Price | $10.45 | $5.57 |";
    assert.equal(replyNeedsTranslationToTarget(englishBsmTable, resolveLanguage("pt")), true);
    assert.equal(replyNeedsTranslationToTarget(englishBsmTable, resolveLanguage("fr")), true);
    assert.equal(replyNeedsTranslationToTarget(englishBsmTable, resolveLanguage("en")), false);

    const nativeArabic = "الجاذبية هي قوة أساسية تجذب الأجسام ذات الكتلة نحو بعضها البعض في جميع أنحاء الكون وتتحكم في حركة الكواكب.";
    assert.equal(replyNeedsTranslationToTarget(nativeArabic, resolveLanguage("ar")), false);

    const nativeJapanese = "重力は質量を持つすべての物体の間に働く基本的な引力であり、惑星の軌道や潮汐現象を支配しています。";
    assert.equal(replyNeedsTranslationToTarget(nativeJapanese, resolveLanguage("ja")), false);

    const nativeFrench = "La gravité est une force fondamentale qui attire tous les objets possédant une masse les uns vers les autres dans l'univers.";
    assert.equal(replyNeedsTranslationToTarget(nativeFrench, resolveLanguage("fr")), false);
  });

  it("does not hijack non-architectural home/solar/energy questions into the BIM house-design engine while preserving real house designs", () => {
    assert.equal(
      architectIntelligenceGadget(
        "Explain how solar panels generate electricity and give a quick numeric example for a 5 kW home system.",
      ),
      null,
    );
    assert.equal(
      architectIntelligenceGadget("How do you build a home Wi-Fi network with two access points?"),
      null,
    );
    assert.equal(
      architectIntelligenceGadget("Explain how heat pumps generate heat for a home energy system."),
      null,
    );

    const realDesign = architectIntelligenceGadget(
      "Design a 4-bedroom modern house floor plan on a 70x130 ft lot with 3 bathrooms.",
    );
    assert.ok(realDesign && realDesign.length > 500, "Real residential house-design request must still trigger Architectural Intelligence Engine");

    const solarRoute = classifyNoctisIntent(
      "Explain how solar panels generate electricity and give a quick numeric example for a 5 kW home system.",
    );
    assert.notEqual(solarRoute.routeId, "architect", `Solar prompt must not route to architect (got ${solarRoute.routeId})`);

    const realDesignRoute = classifyNoctisIntent(
      "Design a 4-bedroom modern house floor plan on a 70x130 ft lot with 3 bathrooms.",
    );
    assert.equal(realDesignRoute.routeId, "architect");
  });

  it("ships a richly populated, deduplicated global Books catalog across all 9 shelves with valid study prompts", () => {
    assert.ok(BOOKS_CATALOG.length >= 60, `Expected >= 60 curated books, got ${BOOKS_CATALOG.length}`);
    const ids = new Set(BOOKS_CATALOG.map((b) => b.id));
    assert.equal(ids.size, BOOKS_CATALOG.length, "All book IDs must be unique");
    const counts = countBooksByCategory();
    for (const cat of BOOK_CATEGORIES) {
      if (cat.id === "all" || cat.id === "saved") continue;
      assert.ok(counts[cat.id] >= 5, `Expected >= 5 books in category ${cat.id}, got ${counts[cat.id]}`);
    }
    const sample = BOOKS_CATALOG[0]!;
    assert.match(buildBookStudyPrompt(sample, "summary"), new RegExp(sample.title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    assert.match(buildBookStudyPrompt(sample, "quiz"), /5-question/i);
  });

  it("pairs one VibeLoop and one Bazaar advert per track and triggers cleanly at mid-roll (50%) and end-roll", () => {
    const evenPair = pickAdPairForTrack(0);
    assert.equal(evenPair.midRoll.brand, "vibeloop");
    assert.equal(evenPair.endRoll.brand, "bazaar");

    const oddPair = pickAdPairForTrack(1);
    assert.equal(oddPair.midRoll.brand, "bazaar");
    assert.equal(oddPair.endRoll.brand, "vibeloop");

    // Before midpoint: no advert
    assert.equal(
      evaluateMusicAdTrigger({ currentTime: 40, duration: 200, elapsedPlayingSec: 40, playerState: 1, midRollDone: false, endRollDone: false }),
      null,
    );
    // At midpoint (50%): triggers midroll
    assert.equal(
      evaluateMusicAdTrigger({ currentTime: 100, duration: 200, elapsedPlayingSec: 100, playerState: 1, midRollDone: false, endRollDone: false }),
      "midroll",
    );
    // Midroll already done, still mid-song: no advert
    assert.equal(
      evaluateMusicAdTrigger({ currentTime: 150, duration: 200, elapsedPlayingSec: 150, playerState: 1, midRollDone: true, endRollDone: false }),
      null,
    );
    // Closing seconds / ended: triggers endroll
    assert.equal(
      evaluateMusicAdTrigger({ currentTime: 198, duration: 200, elapsedPlayingSec: 198, playerState: 1, midRollDone: true, endRollDone: false }),
      "endroll",
    );
    assert.equal(
      evaluateMusicAdTrigger({ currentTime: 200, duration: 200, elapsedPlayingSec: 200, playerState: 0, midRollDone: true, endRollDone: false }),
      "endroll",
    );
    // Both done: no repeat
    assert.equal(
      evaluateMusicAdTrigger({ currentTime: 200, duration: 200, elapsedPlayingSec: 200, playerState: 0, midRollDone: true, endRollDone: true }),
      null,
    );
  });

  it("bundles real human studio MP3 voiceovers for all VibeLoop & Bazaar product adverts, uses right-side PiP, and nests Music & Books under Library", () => {
    const allSpots = [...VIBELOOP_ADVERTS, ...BAZAAR_ADVERTS];
    assert.ok(allSpots.length >= 6, `Expected >= 6 product advert spots, got ${allSpots.length}`);
    assert.equal(FEATURED_ECOSYSTEM_PRODUCTS.length, 6);

    const repoRoot = path.resolve(import.meta.dirname, "../..");
    for (const spot of allSpots) {
      assert.match(spot.audioUrl, /^\/audio\/adverts\/[a-z0-9-]+\.mp3$/);
      assert.match(spot.priceLabel, /^\$\d+/);
      assert.ok(spot.coverUrl.startsWith("https://"), `Missing coverUrl for ${spot.id}`);
      assert.ok(spot.videoUrl.startsWith("https://"), `Missing videoUrl for ${spot.id}`);
      const diskPath = path.join(repoRoot, "public", spot.audioUrl.replace(/^\//, ""));
      assert.ok(fs.existsSync(diskPath), `Missing pre-rendered human audio file: ${diskPath}`);
      assert.ok(fs.statSync(diskPath).size > 20_000, `Audio file too small: ${diskPath}`);
    }

    const musicPanelSrc = fs.readFileSync(
      path.join(repoRoot, "src/components/music/MusicShelfPanel.tsx"),
      "utf8",
    );
    assert.equal(musicPanelSrc.includes("speechSynthesis"), false, "MusicShelfPanel must never use robotic window.speechSynthesis");
    assert.ok(musicPanelSrc.includes("fixed bottom-4 right-4 z-50"), "Music PiP dock must be positioned on the bottom-right");

    const deskSrc = fs.readFileSync(
      path.join(repoRoot, "src/components/noctis/NoctisDesk.tsx"),
      "utf8",
    );
    assert.ok(deskSrc.includes('Workspace & Media (2)'), "Sidebar should fold Music, Books, Pictures, and Tools under Library");
    assert.ok(deskSrc.includes('aria-expanded={libraryExpanded}'), "Library sidebar row must toggle fold/unfold cleanly");
    assert.ok(deskSrc.includes('aria-label="Library sections"'), "Library view must expose Knowledge, Music, Books, Pictures, and Tools tabs inside Library");
  });

  it("extracts exact Bible verse references (including spaced colons like Isaiah 59: 1-3) and routes all 66 books to live verbatim scripture lookup", () => {
    assert.equal(extractBiblePassageReference("what does Isaiah 59: 1-3 says"), "Isaiah 59:1-3");
    assert.equal(extractBiblePassageReference("Explain 2 Timothy 3 : 16 - 17 in context"), "2 Timothy 3:16-17");
    assert.equal(extractBiblePassageReference("What does Jeremiah 29:11 say?"), "Jeremiah 29:11");
    assert.equal(extractBiblePassageReference("Read Psalm 91:1-4"), "Psalm 91:1-4");
    assert.equal(extractBiblePassageReference("Explain Micah 6:8"), "Micah 6:8");

    assert.equal(classifyNoctisIntent("what does Isaiah 59: 1-3 says").routeId, "bible");
    assert.equal(classifyNoctisIntent("What does Jeremiah 29:11 say?").routeId, "bible");
    assert.equal(classifyNoctisIntent("Explain 2 Timothy 3:16-17").routeId, "bible");
  });
});
