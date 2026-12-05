import { create } from "zustand";
import { BASE } from "@/lib/locale-base";
import { EXTRA } from "@/lib/locale-extra";
import { PACK } from "@/lib/locale-pack";
import {
  RTL_LANG_CODES,
  WORLD_LANGUAGES,
  resolveCountry,
  resolveLanguage,
} from "@/lib/global-localization";

export const LANGS = WORLD_LANGUAGES.map((l) => ({
  id: l.code,
  name: l.name,
  native: l.nativeName,
  short: l.code.toUpperCase().slice(0, 4),
  dir: (l.rtl || RTL_LANG_CODES.has(l.code) ? "rtl" : "ltr") as "ltr" | "rtl",
}));

export type LangId = string;

const KEY = "noctis-lang";
const COUNTRY_KEY = "noctis-country";
const COOKIE_LANG = "vl_global_lang_v1";
const COOKIE_COUNTRY = "vl_global_country_v1";
const KEEP = new Set(["Noctis", "Noctis AI", "XP", "University of Ghana", "Bazaar", "VibeLoop", "ConnectIn", "DStrike"]);

let active: LangId = "en";
let activeCountryCode = "US";

export function isLang(value: string | null | undefined): value is LangId {
  if (!value || !value.trim()) return false;
  const resolved = resolveLanguage(value);
  return Boolean(resolved && resolved.code);
}

function staticDictKey(code: string): string {
  const lower = code.toLowerCase();
  if (lower === "ak" || lower === "tw") return "tw";
  if (lower === "zh-cn" || lower === "zh-tw" || lower === "zh") return "zh";
  return lower;
}

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const m = document.cookie.match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
  return m ? decodeURIComponent(m[1]!) : null;
}

function writeCookie(name: string, value: string) {
  if (typeof document === "undefined") return;
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=31536000; samesite=lax`;
}

const THEME: Record<string, Record<string, string>> = {
  es: {
    "Deep atmospheric slate": "Pizarra profunda",
    "Pure crisp high-contrast light": "Luz nítida de alto contraste",
    "Finnish Arctic marine tone": "Azul ártico",
    "Sustainable cooling deep green": "Verde profundo",
    "Diplomatic warm parchment": "Pergamino cálido",
    "Academic clinics first.": "Primero las clínicas de estudio.",
    "Career skills and labs.": "Habilidades y laboratorios de carrera.",
    "Tutorials and drills.": "Tutoriales y prácticas.",
    "Ideas, then a clinic.": "Ideas, y después una clínica.",
    "News with a teach-back.": "Noticias con una explicación.",
    "Creative with a drill.": "Crear, y luego practicar.",
  },
  fr: {
    "Deep atmospheric slate": "Ardoise profonde",
    "Pure crisp high-contrast light": "Lumière nette",
    "Finnish Arctic marine tone": "Bleu arctique",
    "Sustainable cooling deep green": "Vert profond",
    "Diplomatic warm parchment": "Parchemin chaud",
    "Academic clinics first.": "D’abord les cliniques d’étude.",
    "Career skills and labs.": "Compétences et ateliers de carrière.",
    "Tutorials and drills.": "Tutoriels et exercices.",
    "Ideas, then a clinic.": "Des idées, puis une clinique.",
    "News with a teach-back.": "L’actualité, puis on la redit.",
    "Creative with a drill.": "Créer, puis s’exercer.",
  },
  pt: {
    "Deep atmospheric slate": "Ardósia profunda",
    "Pure crisp high-contrast light": "Luz nítida",
    "Finnish Arctic marine tone": "Azul ártico",
    "Sustainable cooling deep green": "Verde profundo",
    "Diplomatic warm parchment": "Pergaminho quente",
    "Academic clinics first.": "Primeiro as clínicas de estudo.",
    "Career skills and labs.": "Habilidades e laboratórios.",
    "Tutorials and drills.": "Tutoriais e treinos.",
    "Ideas, then a clinic.": "Ideias, depois uma clínica.",
    "News with a teach-back.": "Notícias com uma explicação.",
    "Creative with a drill.": "Criar e depois treinar.",
  },
  de: {
    "Deep atmospheric slate": "Tiefer Schiefer",
    "Pure crisp high-contrast light": "Klares helles Licht",
    "Finnish Arctic marine tone": "Arktisches Blau",
    "Sustainable cooling deep green": "Tiefes Grün",
    "Diplomatic warm parchment": "Warmes Pergament",
    "Academic clinics first.": "Zuerst die Lernkliniken.",
    "Career skills and labs.": "Beruf und Labore.",
    "Tutorials and drills.": "Anleitungen und Übungen.",
    "Ideas, then a clinic.": "Ideen, dann eine Klinik.",
    "News with a teach-back.": "Nachrichten, dann nacherzählt.",
    "Creative with a drill.": "Kreativ, dann üben.",
  },
  ar: {
    "Deep atmospheric slate": "أردواز عميق",
    "Pure crisp high-contrast light": "ضوء واضح",
    "Finnish Arctic marine tone": "أزرق قطبي",
    "Sustainable cooling deep green": "أخضر عميق",
    "Diplomatic warm parchment": "رقّ دافئ",
    "Academic clinics first.": "عيادات الدراسة أولاً.",
    "Career skills and labs.": "مهارات المهنة والمختبرات.",
    "Tutorials and drills.": "شروح وتدريبات.",
    "Ideas, then a clinic.": "أفكار، ثم عيادة.",
    "News with a teach-back.": "أخبار ثم إعادة شرح.",
    "Creative with a drill.": "إبداع ثم تدريب.",
  },
  zh: {
    "Deep atmospheric slate": "深色石板",
    "Pure crisp high-contrast light": "干净的亮色",
    "Finnish Arctic marine tone": "北极蓝",
    "Sustainable cooling deep green": "深绿色",
    "Diplomatic warm parchment": "暖羊皮纸",
    "Academic clinics first.": "先上课。",
    "Career skills and labs.": "职业技能和实验。",
    "Tutorials and drills.": "教程和练习。",
    "Ideas, then a clinic.": "先有想法，再上课。",
    "News with a teach-back.": "新闻，然后讲一遍。",
    "Creative with a drill.": "创作，然后练习。",
  },
  hi: {
    "Deep atmospheric slate": "गहरी स्लेट",
    "Pure crisp high-contrast light": "साफ़ उजली रोशनी",
    "Finnish Arctic marine tone": "आर्कटिक नीला",
    "Sustainable cooling deep green": "गहरा हरा",
    "Diplomatic warm parchment": "गर्म चर्मपत्र",
    "Academic clinics first.": "पहले पढ़ाई की क्लिनिक।",
    "Career skills and labs.": "करियर कौशल और प्रयोग।",
    "Tutorials and drills.": "ट्यूटोरियल और अभ्यास।",
    "Ideas, then a clinic.": "विचार, फिर क्लिनिक।",
    "News with a teach-back.": "समाचार, फिर समझाएँ।",
    "Creative with a drill.": "रचना, फिर अभ्यास।",
  },
  ko: {
    "Deep atmospheric slate": "깊은 슬레이트",
    "Pure crisp high-contrast light": "또렷한 밝은 화면",
    "Finnish Arctic marine tone": "북극 파랑",
    "Sustainable cooling deep green": "깊은 초록",
    "Diplomatic warm parchment": "따뜻한 양피지",
    "Academic clinics first.": "공부 클리닉부터.",
    "Career skills and labs.": "커리어와 실습.",
    "Tutorials and drills.": "튜토리얼과 연습.",
    "Ideas, then a clinic.": "아이디어, 그다음 클리닉.",
    "News with a teach-back.": "뉴스, 그리고 다시 말하기.",
    "Creative with a drill.": "만들고 연습.",
  },
  ja: {
    "Deep atmospheric slate": "深いスレート",
    "Pure crisp high-contrast light": "くっきりした明色",
    "Finnish Arctic marine tone": "北極の青",
    "Sustainable cooling deep green": "深い緑",
    "Diplomatic warm parchment": "暖かい羊皮紙",
    "Academic clinics first.": "まず学習クリニック。",
    "Career skills and labs.": "キャリアと実習。",
    "Tutorials and drills.": "解説と練習。",
    "Ideas, then a clinic.": "アイデア、それからクリニック。",
    "News with a teach-back.": "ニュースを、自分の言葉で。",
    "Creative with a drill.": "作って、それから練習。",
  },
  sw: {
    "Deep atmospheric slate": "Kibao kirefu",
    "Pure crisp high-contrast light": "Mwanga safi",
    "Finnish Arctic marine tone": "Samawati ya aktiki",
    "Sustainable cooling deep green": "Kijani kirefu",
    "Diplomatic warm parchment": "Ngozi ya joto",
    "Academic clinics first.": "Kliniki za kusoma kwanza.",
    "Career skills and labs.": "Ujuzi wa kazi na maabara.",
    "Tutorials and drills.": "Mafunzo na mazoezi.",
    "Ideas, then a clinic.": "Mawazo, kisha kliniki.",
    "News with a teach-back.": "Habari, kisha eleza.",
    "Creative with a drill.": "Tengeneza, kisha fanya mazoezi.",
  },
  tw: {
    "Deep atmospheric slate": "Tuntum a emu dɔ",
    "Pure crisp high-contrast light": "Hann a emu da hɔ",
    "Finnish Arctic marine tone": "Bruu a ɛyɛ nwini",
    "Sustainable cooling deep green": "Ahabammono a emu dɔ",
    "Diplomatic warm parchment": "Krataa a ɛyɛ hye",
    "Academic clinics first.": "Adesua dan kan.",
    "Career skills and labs.": "Adwuma nimdeɛ ne lab.",
    "Tutorials and drills.": "Nkyerɛkyerɛ ne ntetee.",
    "Ideas, then a clinic.": "Adwene, na afei dan.",
    "News with a teach-back.": "Amanneɛ, na san ka.",
    "Creative with a drill.": "Yɛ biribi, na afei tetee.",
  },
};

export function vt(text: string) {
  if (!text || active === "en") return text;
  if (KEEP.has(text)) return text;
  const k = staticDictKey(active);
  return BASE[k]?.[text] || THEME[k]?.[text] || EXTRA[k]?.[text] || PACK[k]?.[text] || text;
}

export function readLang(): LangId {
  if (typeof window !== "undefined") {
    try {
      const qs = new URLSearchParams(window.location.search).get("lang");
      if (qs && qs.trim()) return resolveLanguage(qs).code;
    } catch {}
  }
  if (typeof localStorage !== "undefined") {
    try {
      const raw = localStorage.getItem(KEY) || localStorage.getItem("vibetok-lang");
      if (raw && raw.trim()) return resolveLanguage(raw).code;
    } catch {}
  }
  const cookieVal = readCookie(COOKIE_LANG);
  if (cookieVal && cookieVal.trim()) return resolveLanguage(cookieVal).code;
  return "en";
}

export function readCountry(): string {
  if (typeof window !== "undefined") {
    try {
      const qs = new URLSearchParams(window.location.search).get("country");
      if (qs && qs.trim()) return resolveCountry(qs).code;
    } catch {}
  }
  if (typeof localStorage !== "undefined") {
    try {
      const raw = localStorage.getItem(COUNTRY_KEY);
      if (raw && raw.trim()) return resolveCountry(raw).code;
    } catch {}
  }
  const cookieVal = readCookie(COOKIE_COUNTRY);
  if (cookieVal && cookieVal.trim()) return resolveCountry(cookieVal).code;
  return "US";
}

export function applyLang(lang: LangId, countryCode?: string) {
  const resolvedLang = resolveLanguage(lang);
  const resolvedCountry = resolveCountry(countryCode || activeCountryCode);
  active = resolvedLang.code;
  activeCountryCode = resolvedCountry.code;
  if (typeof document === "undefined") return;
  const isRtl = Boolean(resolvedLang.rtl || RTL_LANG_CODES.has(resolvedLang.code));
  document.documentElement.lang = resolvedLang.code === "zh-CN" ? "zh-Hans" : resolvedLang.code;
  document.documentElement.dir = isRtl ? "rtl" : "ltr";
  document.documentElement.setAttribute("data-noctis-lang", resolvedLang.code);
  document.documentElement.setAttribute("data-noctis-country", resolvedCountry.code);
  document.documentElement.setAttribute("data-vl-lang", resolvedLang.code);
  document.documentElement.setAttribute("data-vl-country", resolvedCountry.code);
  writeCookie(COOKIE_LANG, resolvedLang.code);
  writeCookie(COOKIE_COUNTRY, resolvedCountry.code);
  if (typeof window !== "undefined") {
    const detail = {
      country: resolvedCountry.code,
      countryName: resolvedCountry.name,
      lang: resolvedLang.code,
      langName: resolvedLang.name,
      nativeName: resolvedLang.nativeName,
      currency: resolvedCountry.currency,
      currencySymbol: resolvedCountry.currencySymbol,
      rtl: isRtl,
    };
    window.dispatchEvent(new CustomEvent("noctis:locale-changed", { detail }));
    window.dispatchEvent(new CustomEvent("vl:locale-changed", { detail }));
  }
}

export const useLocale = create<{
  lang: LangId;
  country: string;
  pickerOpen: boolean;
  setLang: (lang: LangId) => void;
  setCountry: (countryCode: string, autoSwitchLang?: boolean) => void;
  setCountryAndLang: (countryCode: string, langCode: LangId) => void;
  openPicker: () => void;
  closePicker: () => void;
}>((set, get) => ({
  lang: "en",
  country: "US",
  pickerOpen: false,
  setLang: (lang) => {
    const resolved = resolveLanguage(lang).code;
    const country = get().country;
    applyLang(resolved, country);
    try {
      localStorage.setItem(KEY, resolved);
      localStorage.setItem("vibetok-lang", resolved);
    } catch {}
    set({ lang: resolved });
  },
  setCountry: (countryCode, autoSwitchLang = true) => {
    const c = resolveCountry(countryCode);
    const nextLang = autoSwitchLang ? resolveLanguage(c.defaultLang).code : get().lang;
    applyLang(nextLang, c.code);
    try {
      localStorage.setItem(COUNTRY_KEY, c.code);
      localStorage.setItem(KEY, nextLang);
      localStorage.setItem("vibetok-lang", nextLang);
    } catch {}
    set({ country: c.code, lang: nextLang });
  },
  setCountryAndLang: (countryCode, langCode) => {
    const c = resolveCountry(countryCode);
    const l = resolveLanguage(langCode);
    applyLang(l.code, c.code);
    try {
      localStorage.setItem(COUNTRY_KEY, c.code);
      localStorage.setItem(KEY, l.code);
      localStorage.setItem("vibetok-lang", l.code);
    } catch {}
    set({ country: c.code, lang: l.code });
  },
  openPicker: () => set({ pickerOpen: true }),
  closePicker: () => set({ pickerOpen: false }),
}));
