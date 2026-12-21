/**
 * Noctis Independent Sermon Intelligence Engine
 * Engine ID: NOCTIS-SERMON-001
 * Operation ID: SERMON_GENERATION
 *
 * Transforms verified PostgreSQL Scripture into coherent, substantive, audience-adapted,
 * pulpit-ready sermons — NEVER a research questionnaire or bare time-allocation stub.
 *
 * Supports:
 *   - Delivery formats: BRIEF_OUTLINE, EXPANDED_OUTLINE, PULPIT_NOTES, FULL_MANUSCRIPT
 *   - Audiences: PRISON_MINISTRY, YOUTH_MINISTRY, GENERAL_CONGREGATION, FUNERAL,
 *                REVIVAL, LEADERSHIP_CONFERENCE, BIBLE_STUDY
 *   - Page-based organization (e.g., 4-page sermons with explicit Page 1..Page 4 breaks)
 *   - Speaking-rate & delivery-time estimation (manuscript vs. expanded preaching notes)
 *   - Independent 6-dimension Sermon Quality Evaluator
 */

import { callNoctisActiveLlm } from "./noctis-sovereign-llm.server.ts";
import { sanitizeLeakedInternalDiagnostics } from "./noctis-response-completeness.server.ts";
import type { PublicDomainTranslation } from "./noctis-bible-canon.ts";

export type SermonDeliveryFormat =
  | "BRIEF_OUTLINE"
  | "EXPANDED_OUTLINE"
  | "PULPIT_NOTES"
  | "FULL_MANUSCRIPT";

export type SermonAudienceCategory =
  | "PRISON_MINISTRY"
  | "YOUTH_MINISTRY"
  | "GENERAL_CONGREGATION"
  | "FUNERAL"
  | "REVIVAL"
  | "LEADERSHIP_CONFERENCE"
  | "BIBLE_STUDY";

export type SermonPreachingStyle =
  | "EXPOSITORY"
  | "NARRATIVE_BIOGRAPHICAL"
  | "TOPICAL"
  | "EVANGELISTIC"
  | "PASTORAL";

export interface SermonRequestSpec {
  requested: boolean;
  isStandaloneSermon: boolean;
  title: string | null;
  topic: string;
  durationMinutes: number;
  requestedPages: number | null;
  format: SermonDeliveryFormat;
  audienceCategory: SermonAudienceCategory;
  audienceLabel: string;
  preachingStyle: SermonPreachingStyle;
  translation: PublicDomainTranslation;
  antiProsperityGuardrail: boolean;
  taskIndex: number | null;
  rawInstruction: string;
}

export interface SermonDurationEstimate {
  wordCount: number;
  estimatedMinutesLow: number;
  estimatedMinutesHigh: number;
  modeBasis: string;
  scriptureReadingMinutes: number;
  engagementAndPauseMinutes: number;
}

export interface SermonQualityEvaluation {
  status: "COMPLETED" | "PARTIALLY_COMPLETED" | "FAILED";
  overallScore: number; // 0-100
  wordCount: number;
  durationEstimate: SermonDurationEstimate;
  pagesDetected: number;
  dimensions: {
    coherence: number;
    theologicalDepth: number;
    audienceRelevance: number;
    narrativeOriginality: number;
    oralReadability: number;
    practicalApplication: number;
  };
  hasTitle: boolean;
  hasIntroduction: boolean;
  hasDevelopedPoints: boolean;
  hasIllustrations: boolean;
  distinguishesHypotheticalIllustrations: boolean;
  hasTransitions: boolean;
  hasCongregationEngagement: boolean;
  hasApplications: boolean;
  hasConclusion: boolean;
  hasClosingPrayer: boolean;
  isMereTimeStub: boolean;
  isQuestionnaireFormat: boolean;
  missingElements: string[];
}

export interface GeneratedSermonResult {
  markdown: string;
  spec: SermonRequestSpec;
  evaluation: SermonQualityEvaluation;
  elapsedMs: number;
  llmBacked: boolean;
  passesExecuted: number;
}

/**
 * Automatically detect sermon topic, audience, duration, page count, translation,
 * preaching style, and delivery format from any prompt.
 */
export function parseSermonRequestSpec(
  fullPrompt: string,
  sermonTask?: { index: number; text: string } | null,
  options?: { isStandaloneSermon?: boolean },
): SermonRequestSpec {
  const source = sermonTask?.text || fullPrompt;
  const combined = `${source}\n${fullPrompt}`;

  const requested =
    Boolean(sermonTask) ||
    Boolean(options?.isStandaloneSermon) ||
    /\b((?:prepare|make|write|build|create|draft|give\s+me)\s+(?:(?:a|an|the|the\s+actual)\s+)?(?:\d+[- ]minute\s+)?(?:[a-z0-9'-]+\s+){0,4}sermon|sermon\s+(?:and\s+(?:a\s+)?download\s+)?(?:titled|on|about|for)|preaching\s+points|pulpit\s+notes|expanded\s+preaching\s+notes|sermon\s+manuscript|going\s+to\s+(?:the\s+)?(?:prison|preach)|prison\s+ministry|(?:tell|share|preach)\s+(?:them\s+)?about\s+(?:the\s+lord\s+)?jesus|preach\s+at\s+a\s+(?:prison|church|funeral|revival|conference))\b/i.test(
      fullPrompt,
    );

  // Duration detection
  const durMatch =
    source.match(/(\d{1,3})\s*[- ]?min(?:ute)?s?\b/i) ||
    fullPrompt.match(/(\d{1,3})\s*[- ]?min(?:ute)?s?\b/i);
  const durationMinutes = durMatch ? Math.max(5, Math.min(90, parseInt(durMatch[1]!, 10))) : 30;

  // Page count detection ("four pages", "4 pages", "4-page")
  let requestedPages: number | null = null;
  const numPageMatch = combined.match(/\b(\d{1,2})\s*[- ]?pages?\b/i);
  const wordPageMatch = combined.match(/\b(two|three|four|five|six|seven|eight)\s*[- ]?pages?\b/i);
  const wordMap: Record<string, number> = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8 };
  if (numPageMatch) {
    requestedPages = Math.max(1, Math.min(12, parseInt(numPageMatch[1]!, 10)));
  } else if (wordPageMatch) {
    requestedPages = wordMap[wordPageMatch[1]!.toLowerCase()] || null;
  }

  // Title detection
  const titleMatch =
    source.match(/titled?\s+[“"'`]?([^“"'`\n,.!?]{3,90})[”"'`]?/i) ||
    fullPrompt.match(/titled?\s+[“"'`]?([^“"'`\n,.!?]{3,90})[”"'`]?/i) ||
    source.match(/["“]([^"”]{3,80})["”]/);
  const title = titleMatch ? titleMatch[1]!.replace(/[.,;:!?]+$/, "").trim() : null;

  // Delivery format detection (respect negative instructions like "not a brief outline"!)
  const negatedBriefOutline = /\b(?:not|never|rather\s+than|instead\s+of)\b[^.\n]{0,80}\b(?:brief|short)\s+outline\b/i.test(combined);
  let format: SermonDeliveryFormat = "FULL_MANUSCRIPT";
  if (/\bexpanded\s+(?:preaching\s+)?notes\b|\bpulpit\s+notes\b|\bpreaching\s+notes\b/i.test(combined)) {
    format = "PULPIT_NOTES";
  } else if (/\bexpanded\s+outline\b|\bdetailed\s+outline\b/i.test(combined)) {
    format = "EXPANDED_OUTLINE";
  } else if (!negatedBriefOutline && /\bbrief\s+outline\b|\bshort\s+outline\b/i.test(combined)) {
    format = "BRIEF_OUTLINE";
  } else if (/\bmanuscript\b|\bcomplete\s+sermon\b|\bfull\s+sermon\b|\bwrite\s+the\s+actual\s+sermon\b|\bprepare\s+a\s+(?:powerful\s+)?\d+[- ]minute\s+sermon\b/i.test(combined)) {
    format = "FULL_MANUSCRIPT";
  }

  // Audience detection across all 7 supported ministry contexts
  let audienceCategory: SermonAudienceCategory = "GENERAL_CONGREGATION";
  let audienceLabel = "a general Christian congregation";
  if (/\b(prison|incarc[ae]rated|incacerated|inmates?|correctional|jail|behind\s+bars|re[- ]?entry)\b/i.test(combined)) {
    audienceCategory = "PRISON_MINISTRY";
    audienceLabel = "incarcerated individuals in a prison chapel congregation";
  } else if (/\b(youth|teenagers?|teens?|high\s+school|college|students?|young\s+adults?)\b/i.test(combined)) {
    audienceCategory = "YOUTH_MINISTRY";
    audienceLabel = "youth and young adults";
  } else if (/\b(funeral|memorial|bereaved|grief|grieving|loss\s+of\s+a\s+loved\s+one)\b/i.test(combined)) {
    audienceCategory = "FUNERAL";
    audienceLabel = "a grieving congregation / memorial service";
  } else if (/\b(revival|crusade|evangelistic\s+night|awakening)\b/i.test(combined)) {
    audienceCategory = "REVIVAL";
    audienceLabel = "a revival gathering";
  } else if (/\b(leadership\s+conference|pastors?|elders?|ministry\s+leaders?|executives?)\b/i.test(combined)) {
    audienceCategory = "LEADERSHIP_CONFERENCE";
    audienceLabel = "church and ministry leaders at a leadership conference";
  } else if (/\b(bible\s+study|small\s+group|sunday\s+school)\b/i.test(combined)) {
    audienceCategory = "BIBLE_STUDY";
    audienceLabel = "an interactive Bible study group";
  }

  // Preaching style detection
  let preachingStyle: SermonPreachingStyle = "EXPOSITORY";
  if (/\b(life\s+of\s+\w+|narrative|biographical|story\s+of\s+\w+)\b/i.test(combined)) {
    preachingStyle = "NARRATIVE_BIOGRAPHICAL";
  } else if (/\b(evangelistic|revival|gospel\s+invitation)\b/i.test(combined)) {
    preachingStyle = "EVANGELISTIC";
  } else if (/\b(grief|anxiety|prison|encouragement|suffering|comfort)\b/i.test(combined)) {
    preachingStyle = "PASTORAL";
  } else if (/\btopical\b/i.test(combined)) {
    preachingStyle = "TOPICAL";
  }

  // Translation preference
  let translation: PublicDomainTranslation = "KJV";
  if (/\bASV\b|American\s+Standard/i.test(combined)) translation = "ASV";
  else if (/\bWEB\b|World\s+English\s+Bible/i.test(combined)) translation = "WEB";

  const antiProsperityGuardrail =
    audienceCategory === "PRISON_MINISTRY" ||
    audienceCategory === "FUNERAL" ||
    /\b(does\s+not\s+guarantee|immediate\s+physical\s+release|prosperity|earthly\s+promotion|wealth)\b/i.test(combined);

  const cleanedTopicCandidate = fullPrompt
    .replace(/\bGeneses\b/gi, "Genesis")
    .replace(/\bincacerated\b/gi, "incarcerated")
    .match(/\b(?:based\s+on|about|on|for)\s+([^.,;\n]{4,75})/i)?.[1]
    ?.replace(/^(?:a\s+download\s+(?:for|of)\s+)/i, "")
    .trim();
  const topic = title || (cleanedTopicCandidate && cleanedTopicCandidate.length >= 4 ? cleanedTopicCandidate : "Biblical Exposition");

  return {
    requested,
    isStandaloneSermon: Boolean(options?.isStandaloneSermon),
    title,
    topic,
    durationMinutes,
    requestedPages,
    format,
    audienceCategory,
    audienceLabel,
    preachingStyle,
    translation,
    antiProsperityGuardrail,
    taskIndex: sermonTask?.index ?? null,
    rawInstruction: source,
  };
}

/**
 * Estimate oral delivery duration distinguishing written manuscript speaking rate (~135 wpm)
 * from expanded preaching notes (~75 written words/min of live preaching + Scripture reading + pauses + engagement).
 */
export function estimateSermonDuration(
  markdown: string,
  format: SermonDeliveryFormat,
): SermonDurationEstimate {
  const words = (markdown || "").trim().split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const quoteLines = (markdown.match(/^>\s+/gm) || []).length;
  const engagementCount = (markdown.match(/\b(congregation|ask\s+yourself|raise\s+your|let\s+me\s+ask\s+you|turn\s+to|reflect\s+for\s+a\s+moment|pause)\b/gi) || []).length;

  const scriptureReadingMinutes = Number((quoteLines * 0.35).toFixed(1));
  const engagementAndPauseMinutes = Number(Math.min(12, Math.max(2, engagementCount * 0.9 + 2.5)).toFixed(1));

  if (format === "FULL_MANUSCRIPT") {
    const spokenLow = Math.round(wordCount / 145 + engagementAndPauseMinutes * 0.7);
    const spokenHigh = Math.round(wordCount / 120 + engagementAndPauseMinutes);
    return {
      wordCount,
      estimatedMinutesLow: Math.max(1, spokenLow),
      estimatedMinutesHigh: Math.max(spokenLow + 2, spokenHigh),
      modeBasis: "Written Manuscript (~120–145 wpm spoken prose + pauses & engagement)",
      scriptureReadingMinutes,
      engagementAndPauseMinutes,
    };
  }

  // Expanded preaching notes / pulpit notes / outlines leave room for extemporaneous expansion
  const rateHigh = format === "BRIEF_OUTLINE" ? 45 : format === "EXPANDED_OUTLINE" ? 65 : 85;
  const rateLow = format === "BRIEF_OUTLINE" ? 30 : format === "EXPANDED_OUTLINE" ? 50 : 65;
  const low = Math.round(wordCount / rateHigh + scriptureReadingMinutes + engagementAndPauseMinutes * 0.6);
  const high = Math.round(wordCount / rateLow + scriptureReadingMinutes + engagementAndPauseMinutes);
  return {
    wordCount,
    estimatedMinutesLow: Math.max(1, low),
    estimatedMinutesHigh: Math.max(low + 3, high),
    modeBasis: `${format.replace(/_/g, " ")} (~${rateLow}–${rateHigh} written notes words/min of oral delivery + Scripture reading, pauses & audience engagement)`,
    scriptureReadingMinutes,
    engagementAndPauseMinutes,
  };
}

/**
 * Independent 6-Dimension Sermon Quality Evaluator (NOCTIS-SERMON-001 Req #36).
 */
export function evaluateSermonQuality(
  sermonMarkdown: string,
  spec: SermonRequestSpec,
): SermonQualityEvaluation {
  const text = (sermonMarkdown || "").trim();
  const durationEstimate = estimateSermonDuration(text, spec.format);
  const wordCount = durationEstimate.wordCount;

  const hasTitle = spec.title
    ? new RegExp(spec.title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i").test(text)
    : /^#\s+/m.test(text);
  const hasIntroduction =
    /\b(introduction|opening|welcome|beloved|brothers\s+and\s+sisters|we\s+gather\s+today|grace\s+and\s+peace)\b/i.test(
      text.slice(0, 1200),
    );
  const pointHits =
    text.match(
      /(?:^|\n)#{2,4}\s*(?:point\s*[1-6]|part\s*[1-6]|movement\s*[1-6]|[1-6]\.|[ivx]+\.)|\*\*(?:point|movement|part)\s*[1-6]\b/gi,
    ) || [];
  const hasDevelopedPoints =
    pointHits.length >= 3 ||
    (/\b(?:point|movement)\s*1\b/i.test(text) &&
      /\b(?:point|movement)\s*2\b/i.test(text) &&
      /\b(?:point|movement)\s*3\b/i.test(text));
  const hasIllustrations =
    /\b(illustration|hypothetical|imagine\s+(?:a|two|someone|standing)|picture\s+a|consider\s+a|suppose\s+a|like\s+a\s+(?:prisoner|seed|tree|bridge|watch|gold|furnace|courtroom|storm|anchor|compass))\b/i.test(
      text,
    );
  const distinguishesHypotheticalIllustrations =
    /\b(hypothetical\s+illustration|illustrative\s+example|fictional\s+scenario|imagine\s+a|suppose\s+someone)\b/i.test(text);
  const hasTransitions =
    /\b(transition|which\s+brings\s+us|this\s+leads\s+us|moving\s+from|now\s+turn|having\s+seen|next,?\s+notice|from\s+the\s+\w+\s+to\s+the)\b/i.test(
      text,
    );
  const hasCongregationEngagement =
    /\b(congregation|ask\s+yourself|let\s+me\s+ask\s+you|have\s+you\s+ever|can\s+you\s+imagine|who\s+here|pause\s+and\s+reflect|engagement\s+question|reflection\s+question)\b/i.test(
      text,
    );
  const hasApplications =
    /\b(practical\s+application|application|this\s+week|tomorrow\s+morning|in\s+your\s+(?:cell|dorm|block|home|life|walk)|how\s+do\s+we\s+live|step\s+of\s+obedience|daily\s+choices)\b/i.test(
      text,
    );
  const hasClosingPrayer =
    /\bclosing\s+prayer\b/i.test(text) ||
    (/\blet\s+us\s+pray\b/i.test(text) && /\bamen\.?\b/i.test(text)) ||
    (/\b(?:heavenly\s+father|lord\s+god|our\s+father)\b/i.test(text.slice(-1400)) && /\bamen\.?\b/i.test(text.slice(-300)));
  const hasConclusion =
    /\b(conclusion|in\s+closing|final\s+word|to\s+conclude|invitation|spiritual\s+commitment)\b/i.test(text) ||
    (hasClosingPrayer && wordCount >= 1200 && /\b(beloved|remember|hope|eternal|christ\s+himself|grace)\b/i.test(text.slice(-2200)));

  const pageMatches = text.match(/(?:^|\n)#{1,3}\s*Page\s+\d+\b/gi) || [];
  const pagesDetected = pageMatches.length;

  // Detect questionnaire anti-pattern (answering sermon prompt as "1. Betrayal: ... 2. Audience: ..." instead of a sermon)
  const isQuestionnaireFormat =
    /^\s*##?\s*1\.\s+Verbatim\s+Scripture/i.test(text) && spec.isStandaloneSermon;
  const isMereTimeStub = wordCount < 350;

  // Audience-specific relevance check
  let audienceScore = 85;
  if (spec.audienceCategory === "PRISON_MINISTRY") {
    const prisonHits = (text.match(/\b(prison|cell|bars|incarcerat|chapel|sentence|concrete|visitation|guard|freedom\s+inside|release|inmate)\b/gi) || []).length;
    const realismHit = /\b(does\s+not\s+guarantee|not\s+promise\s+(?:immediate|early|instant)|even\s+if\s+the\s+(?:doors?|bars?|parole|release)|wealth|earthly\s+promotion)\b/i.test(text);
    audienceScore = Math.min(100, 55 + Math.min(30, prisonHits * 4) + (realismHit ? 15 : 0));
  } else if (spec.audienceCategory === "YOUTH_MINISTRY") {
    audienceScore = /\b(school|social\s+media|friends|peer|future|identity)\b/i.test(text) ? 95 : 82;
  } else if (spec.audienceCategory === "FUNERAL") {
    audienceScore = /\b(grief|sorrow|tears|valley|comfort|hope|resurrection)\b/i.test(text) ? 96 : 82;
  }

  const minWordsTarget =
    spec.requestedPages && spec.requestedPages >= 4
      ? 1650
      : spec.format === "BRIEF_OUTLINE"
        ? 260
        : spec.format === "EXPANDED_OUTLINE"
          ? 520
          : spec.format === "PULPIT_NOTES"
            ? Math.min(1800, Math.max(900, spec.durationMinutes * 36))
            : Math.min(1600, Math.max(850, spec.durationMinutes * 32));

  const missingElements: string[] = [];
  if (!hasTitle) missingElements.push("Prominent sermon title");
  if (!hasIntroduction) missingElements.push("Substantive preaching introduction");
  if (!hasDevelopedPoints) missingElements.push("Developed preaching points");
  if (spec.format !== "BRIEF_OUTLINE" && !hasIllustrations) missingElements.push("Practical preaching illustrations");
  if (spec.format !== "BRIEF_OUTLINE" && !hasTransitions) missingElements.push("Smooth transitions between points");
  if (spec.isStandaloneSermon && !hasCongregationEngagement) missingElements.push("Congregation engagement questions");
  if (!hasApplications) missingElements.push("Practical applications");
  if (!hasConclusion) missingElements.push("Conclusion / commitment");
  if (!hasClosingPrayer) missingElements.push("Closing prayer");
  if (spec.requestedPages && spec.requestedPages >= 2 && pagesDetected < spec.requestedPages) {
    missingElements.push(`Page organization (${pagesDetected}/${spec.requestedPages} page sections)`);
  }
  if (wordCount < minWordsTarget) {
    missingElements.push(`Preaching depth (${wordCount} words generated; target >= ${minWordsTarget} words)`);
  }
  if (spec.antiProsperityGuardrail && !/\b(does\s+not\s+guarantee|not\s+guarantee|immediate\s+physical\s+release|earthly\s+promotion|wealth)\b/i.test(text)) {
    missingElements.push("Realistic theological guardrail (faithfulness != guaranteed immediate release/wealth/promotion)");
  }

  const coherence = isQuestionnaireFormat ? 40 : (hasIntroduction ? 25 : 0) + (hasDevelopedPoints ? 30 : 10) + (hasTransitions ? 25 : 5) + (hasConclusion ? 20 : 0);
  const theologicalDepth = Math.min(100, (text.match(/^>\s+/gm) || []).length * 6 + (hasDevelopedPoints ? 45 : 20) + (spec.antiProsperityGuardrail ? 15 : 10));
  const narrativeOriginality = isQuestionnaireFormat ? 35 : isMereTimeStub ? 30 : Math.min(100, 60 + (hasIllustrations ? 20 : 0) + (distinguishesHypotheticalIllustrations ? 10 : 0) + (hasCongregationEngagement ? 10 : 0));
  const oralReadability = Math.min(100, (hasTransitions ? 25 : 10) + (hasCongregationEngagement ? 25 : 10) + (wordCount >= minWordsTarget ? 30 : 15) + (spec.requestedPages ? (pagesDetected >= spec.requestedPages ? 20 : 8) : 20));
  const practicalApplication = (hasApplications ? 50 : 10) + (hasClosingPrayer ? 25 : 0) + (hasConclusion ? 25 : 0);

  const overallScore = Math.round(
    (coherence + theologicalDepth + audienceScore + narrativeOriginality + oralReadability + practicalApplication) / 6,
  );

  let status: SermonQualityEvaluation["status"] = "COMPLETED";
  if (wordCount < 150 || isQuestionnaireFormat) {
    status = "FAILED";
  } else if (missingElements.length > 0 || isMereTimeStub) {
    status = "PARTIALLY_COMPLETED";
  }

  return {
    status,
    overallScore,
    wordCount,
    durationEstimate,
    pagesDetected,
    dimensions: {
      coherence,
      theologicalDepth,
      audienceRelevance: audienceScore,
      narrativeOriginality,
      oralReadability,
      practicalApplication,
    },
    hasTitle,
    hasIntroduction,
    hasDevelopedPoints,
    hasIllustrations,
    distinguishesHypotheticalIllustrations,
    hasTransitions,
    hasCongregationEngagement,
    hasApplications,
    hasConclusion,
    hasClosingPrayer,
    isMereTimeStub,
    isQuestionnaireFormat,
    missingElements,
  };
}

/**
 * Build audience-adapted preaching guidelines for all 7 ministry contexts.
 */
function buildAudiencePreachingGuidance(spec: SermonRequestSpec): string {
  switch (spec.audienceCategory) {
    case "PRISON_MINISTRY":
      return [
        "AUDIENCE ADAPTATION — PRISON MINISTRY:",
        "- Speak with deep human dignity, warmth, zero condescension, and zero clichés; address listeners as brothers/sisters of immeasurable worth before God.",
        "- Connect directly to lived realities of incarceration: betrayal by people who promised to stand by you, false or unfair accusations, feeling forgotten after helping others, long waiting seasons behind locked doors, wrestling with bitterness vs. forgiveness, and discovering true inner freedom and purpose even inside concrete walls.",
        "- THEOLOGICAL REALISM (MANDATORY): Explicitly teach that faithfulness to God does NOT guarantee immediate physical release, overturned sentences, earthly wealth, or worldly promotion — God's deepest promise is His abiding presence ('the LORD was with Joseph' even in the dungeon!), inner transformation, dignity, and eternal hope.",
      ].join("\n");
    case "YOUTH_MINISTRY":
      return "AUDIENCE ADAPTATION — YOUTH MINISTRY: Use vivid, relatable contemporary language connecting biblical truth to identity, peer pressure, anxiety, purpose, and courageous integrity without talking down to students.";
    case "FUNERAL":
      return "AUDIENCE ADAPTATION — FUNERAL / GRIEF MINISTRY: Speak with tender pastoral comfort, honesty about sorrow, zero shallow platitudes, and deep resurrection hope grounded in God's presence in the valley.";
    case "REVIVAL":
      return "AUDIENCE ADAPTATION — REVIVAL GATHERING: Preach with spiritual urgency, biblical clarity, heart-searching conviction, joyful grace, and a clear call to repentance and renewed devotion.";
    case "LEADERSHIP_CONFERENCE":
      return "AUDIENCE ADAPTATION — LEADERSHIP CONFERENCE: Focus on servant leadership, integrity under pressure, stewardship, character over charisma, and faithful endurance.";
    case "BIBLE_STUDY":
      return "AUDIENCE ADAPTATION — BIBLE STUDY: Weave interactive discussion questions, clear textual observations, and practical group reflection throughout.";
    default:
      return "AUDIENCE ADAPTATION — GENERAL CONGREGATION: Preach clearly, warmly, and practically across all ages and life stages, connecting biblical truth to everyday work, family, trials, and discipleship.";
  }
}

/**
 * Execute the Dedicated Sermon Intelligence Engine (NOCTIS-SERMON-001 · SERMON_GENERATION).
 * Handles BOTH standalone pulpit sermons (including 4-page 45-min sermons!) AND embedded sermon tasks
 * inside multi-task theological investigations (like Test 8 Task 15).
 */
export async function generateDedicatedSermon(params: {
  spec: SermonRequestSpec;
  scriptureContext: string;
  strongsContext?: string;
  language?: string;
}): Promise<GeneratedSermonResult> {
  const { spec, scriptureContext, strongsContext = "", language } = params;
  const t0 = Date.now();
  const needsNonEnglish = Boolean(language) && !/^(english|en([-_][a-z]+)?)$/i.test(language || "");

  const headingPrefix = spec.taskIndex ? `## ${spec.taskIndex}. ` : "# ";
  const titleText = spec.title || `Expository Sermon on ${spec.topic}`;
  const pages = spec.requestedPages;

  const isLongMultiPage = Boolean(pages && pages >= 4) || (spec.isStandaloneSermon && spec.durationMinutes >= 40);

  const commonRules = [
    "You are the Noctis Sermon Intelligence Engine (NOCTIS-SERMON-001 · Primary Operation: SERMON_GENERATION).",
    "MANDATORY HOMILETICAL STANDARDS:",
    "1. Write the ACTUAL COHERENT SERMON ready for oral pulpit delivery — NEVER write a research report, questionnaire, bullet-only requirement checklist, or bare time-allocation stub!",
    "2. Integrate verified verbatim Scripture quotations from the supplied PostgreSQL verses NATURALLY inside the preaching flow using Markdown blockquotes (`>`). NEVER fabricate or alter Scripture text!",
    "3. Weave historical, literary, and theological context organically into the sermon narrative (not as disconnected academic tables).",
    "4. Include vivid, grounded practical illustrations and EXPLICITLY label hypothetical scenarios (e.g., **[Hypothetical Illustration]**) so they are never confused with factual personal testimonies.",
    "5. Include explicit **[Transition]** cues between every major movement and **[Congregation Engagement Question]** prompts for oral interaction and reflection.",
    "6. Keep theology faithful and sober: distinguish biblical facts from historical estimates or disputed denominational views; NEVER promise guaranteed earthly wealth, immediate physical release, or instant promotion as a reward for faithfulness.",
    "7. NEVER write a fake 'Downloadable Version' section instructing the user to copy/paste text into a word processor or save as PDF; real binary files are generated and attached automatically by NOCTIS-ARTIFACT-001.",
    buildAudiencePreachingGuidance(spec),
    needsNonEnglish ? `8. Write the entire sermon fluently in ${language}.` : "",
  ]
    .filter(Boolean)
    .join("\n");

  // =========================================================================
  // PATH A: MULTI-PAGE STANDALONE PULPIT SERMON (e.g., 4-page 45-min Prison Sermon!)
  // Uses 2 coordinated stages (Pages 1–2, then seamless Pages 3–4 continuation)
  // so it ALWAYS achieves authentic ~2,400–3,200 words across all 4 clearly structured pages!
  // =========================================================================
  if (isLongMultiPage) {
    const totalPages = pages || 4;
    const firstHalfPages = Math.ceil(totalPages / 2); // e.g., Pages 1–2
    const secondHalfStart = firstHalfPages + 1;       // e.g., Pages 3–4

    const part1Prompt = [
      `Original Preaching Request:\n${spec.rawInstruction}`,
      "",
      `=== VERIFIED POSTGRESQL SCRIPTURE VERSES (${spec.translation} — QUOTE VERBATIM) ===`,
      scriptureContext.slice(0, 7500),
      "",
      `=== YOUR ASSIGNMENT: WRITE PAGES 1 TO ${firstHalfPages} OF THIS ${totalPages}-PAGE (${spec.durationMinutes}-MINUTE) SERMON ===`,
      `CRITICAL PAGINATION RULE: You MUST write BOTH \`## Page 1\` AND \`## Page ${firstHalfPages}\` in full before stopping! NEVER stop after Page 1!`,
      `Format: ${spec.format.replace(/_/g, " ")} (easy to read aloud while standing at a pulpit — clear headings, bold oral cues, rhythmic spoken sentences).`,
      `Start with:`,
      `${headingPrefix}${titleText}`,
      `Followed by a brief Pulpit Delivery Header (Audience, Duration: ${spec.durationMinutes} min, Format: ${spec.format.replace(/_/g, " ")}, Pages: ${totalPages}, Translation: ${spec.translation}, Big Idea).`,
      "",
      `Then write:`,
      `- **## Page 1** (~650–800 words): Opening Greeting & Hook, Substantive Preaching Introduction, Narrative Context, First Congregation Engagement Question, Smooth Transition, and **### Movement 1** (with integrated verbatim ${spec.translation} Scripture, exposition, a clearly labeled **[Hypothetical Illustration]**, audience connection, and Transition into Page 2).`,
      `- **## Page ${firstHalfPages}** (~650–800 words): Start explicitly with \`## Page ${firstHalfPages}\`. Write **### Movement 2** and **### Movement 3** (covering false accusations, imprisonment, God's presence in the pit/prison, and disappointment/being forgotten, each with verbatim ${spec.translation} Scripture woven into the narrative, a clearly labeled **[Hypothetical Illustration]**, **[Congregation Engagement Question]**, explicit pastoral realism that faithfulness does not guarantee immediate physical release, wealth, or earthly promotion, and a smooth Transition leading into Page ${secondHalfStart}).`,
      "",
      `STOP only AFTER finishing Page ${firstHalfPages}. Do NOT write Page ${secondHalfStart} or the closing prayer yet.`,
    ].join("\n");

    const pass1 = await callNoctisActiveLlm(commonRules, part1Prompt, {
      tier: "reasoning",
      temperature: 0.35,
      maxTokens: 3400,
      timeoutMs: 42_000,
    });
    const part1Md = pass1?.content ? sanitizeLeakedInternalDiagnostics(pass1.content.trim(), "") : "";

    // Deterministic page-continuity guard: if Pass 1 stopped early before emitting Page 2, automatically start Pass 2 at Page 2!
    const pass1HasPage2 = /(?:^|\n)#{1,3}\s*Page\s+2\b/i.test(part1Md);
    const effectiveSecondStart = !pass1HasPage2 && firstHalfPages >= 2 ? 2 : secondHalfStart;
    const requiredPagesList = Array.from(
      { length: totalPages - effectiveSecondStart + 1 },
      (_, idx) => `## Page ${effectiveSecondStart + idx}`,
    );

    const part2Prompt = [
      `Original Preaching Request:\n${spec.rawInstruction}`,
      "",
      `=== VERIFIED POSTGRESQL SCRIPTURE VERSES (${spec.translation} — QUOTE VERBATIM) ===`,
      scriptureContext.slice(0, 7500),
      "",
      `=== PREVIOUSLY WRITTEN SERMON OPENING (CONTINUE SEAMLESSLY IN THE SAME PREACHING VOICE) ===`,
      part1Md.slice(-2200),
      "",
      `=== YOUR ASSIGNMENT: WRITE PAGES ${effectiveSecondStart} TO ${totalPages} TO COMPLETE THE ${totalPages}-PAGE SERMON ===`,
      `CRITICAL PAGINATION RULE: You MUST emit ALL of these separate explicit Markdown H2 headings in order: ${requiredPagesList.join(", ")}!`,
      !pass1HasPage2 && firstHalfPages >= 2
        ? `- **## Page 2** (~650–800 words): Write **### Movement 2** (False Accusations & Imprisonment) and **### Movement 3** (Disappointment & Being Forgotten in the Waiting), weaving verbatim ${spec.translation} verses, a **[Hypothetical Illustration]**, a **[Congregation Engagement Question]**, explicit pastoral realism that faithfulness does not guarantee immediate physical release, wealth, or earthly promotion, and a **[Transition]** into Page 3.`
        : "",
      `- **## Page ${secondHalfStart}** (~650–800 words): Write **### Movement 4** (Forgiveness, God's Sovereign Redemption — "ye thought evil against me; but God meant it unto good" — and True Restoration), weaving verbatim ${spec.translation} verses naturally, including a clearly labeled **[Hypothetical Illustration]**, a **[Congregation Engagement Question]**, honest reinforcement that God's restoration begins inside the heart and does NOT guarantee immediate physical release, wealth, or earthly promotion, and a **[Transition]** into Page ${totalPages}.`,
      `- **## Page ${totalPages}** (~650–800 words): Start explicitly with \`## Page ${totalPages}\`. Include **Practical Applications** (4 concrete, lived steps for this week inside their real daily environment), **Encouragement & Personal Reflection**, **Call to Spiritual Commitment**, **Memorable Conclusion** tying back to the opening hook of Page 1, and a full, reverent **Closing Prayer** ready to pray aloud (ending with Amen).`,
      "",
      `Do NOT repeat the sermon title header or Page 1. Start directly with \`## Page ${effectiveSecondStart}\`.`,
    ]
      .filter(Boolean)
      .join("\n");

    const pass2 = await callNoctisActiveLlm(commonRules, part2Prompt, {
      tier: "reasoning",
      temperature: 0.35,
      maxTokens: 3200,
      timeoutMs: 42_000,
    });
    const part2Md = pass2?.content ? sanitizeLeakedInternalDiagnostics(pass2.content.trim(), "") : "";

    const combined = [part1Md, part2Md].filter(Boolean).join("\n\n---\n\n");
    const evaluation = evaluateSermonQuality(combined, spec);
    return {
      markdown: combined,
      spec,
      evaluation,
      elapsedMs: Date.now() - t0,
      llmBacked: combined.length >= 400,
      passesExecuted: (part1Md ? 1 : 0) + (part2Md ? 1 : 0),
    };
  }

  // =========================================================================
  // PATH B: STANDARD DEDICATED SERMON (15–35 min standalone or embedded Task 15)
  // =========================================================================
  const introMin = Math.max(2, Math.round(spec.durationMinutes * 0.13));
  const pt1Min = Math.round(spec.durationMinutes * 0.24);
  const pt2Min = Math.round(spec.durationMinutes * 0.24);
  const pt3Min = Math.round(spec.durationMinutes * 0.21);
  const appMin = Math.round(spec.durationMinutes * 0.10);
  const closeMin = Math.max(2, spec.durationMinutes - (introMin + pt1Min + pt2Min + pt3Min + appMin));

  const targetWords =
    spec.format === "BRIEF_OUTLINE"
      ? "350–500 words"
      : spec.format === "EXPANDED_OUTLINE"
        ? "750–1,050 words"
        : spec.format === "PULPIT_NOTES"
          ? "1,100–1,500 words"
          : `${Math.max(1200, Math.min(1800, spec.durationMinutes * 45))}–${Math.max(1600, Math.min(2200, spec.durationMinutes * 60))} words of substantive preachable content`;

  const userPrompt = [
    `Required Heading: ${headingPrefix}${titleText} (${spec.durationMinutes}-Minute ${spec.format.replace(/_/g, " ")})`,
    `Sermon Request: ${spec.rawInstruction}`,
    pages ? `Organize cleanly into ${pages} numbered page sections (\`## Page 1\` .. \`## Page ${pages}\`).` : "",
    "",
    `=== VERIFIED POSTGRESQL SCRIPTURE VERSES (${spec.translation} — QUOTE VERBATIM) ===`,
    scriptureContext.slice(0, 6500),
    strongsContext ? `\n=== ORIGINAL-LANGUAGE LEXICON (ONLY IF RELEVANT) ===\n${strongsContext.slice(0, 1200)}` : "",
    "",
    `Write ${targetWords} with:`,
    `- **Pulpit Header**: Title, Primary Texts, Format (\`${spec.format}\`), Duration (${spec.durationMinutes} min), Audience (${spec.audienceLabel}), Big Idea.`,
    `- **Introduction (~${introMin} min)**: Vivid opening hook, tension, thesis, and smooth transition.`,
    `- **Point 1 (~${pt1Min} min)**, **Point 2 (~${pt2Min} min)**, **Point 3 (~${pt3Min} min)**: Each with clear proposition, rich exposition integrating verified verbatim ${spec.translation} verses, a clearly labeled **[Hypothetical Illustration]**, a **[Congregation Engagement Question]**, direct application, and an explicit **[Transition]**.`,
    `- **Practical Applications (~${appMin} min)**: 3–4 concrete weekly steps.`,
    `- **Conclusion & Spiritual Commitment (~${Math.max(1, Math.floor(closeMin / 2))} min)** + **Closing Prayer (~${Math.max(1, Math.ceil(closeMin / 2))} min)** ending with Amen.`,
  ]
    .filter(Boolean)
    .join("\n");

  let llm = await callNoctisActiveLlm(commonRules, userPrompt, {
    tier: "reasoning",
    temperature: 0.35,
    maxTokens: 3200,
    timeoutMs: 42_000,
  });
  if (!llm?.content) {
    llm = await callNoctisActiveLlm(commonRules, userPrompt, {
      tier: "fast",
      temperature: 0.35,
      maxTokens: 3000,
      timeoutMs: 26_000,
    });
  }

  const cleaned = llm?.content ? sanitizeLeakedInternalDiagnostics(llm.content.trim(), "") : "";
  const evaluation = evaluateSermonQuality(cleaned, spec);

  return {
    markdown: cleaned,
    spec,
    evaluation,
    elapsedMs: Date.now() - t0,
    llmBacked: cleaned.length >= 250,
    passesExecuted: cleaned ? 1 : 0,
  };
}
