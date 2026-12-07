/**
 * Shared types, 15 Sermon Types, 15 Bible Study Modes, and exact sermon timing engine
 * for the Noctis Bible & Sermon Studio (NOCTIS-BIBLE-001 Phase B).
 */

export interface SermonTypeOption {
  id: string;
  label: string;
  description: string;
}

export const SERMON_TYPES: SermonTypeOption[] = [
  { id: "expository", label: "Expository", description: "Explains a passage systematically verse by verse" },
  { id: "topical", label: "Topical", description: "Explores a particular biblical subject across Scripture" },
  { id: "textual", label: "Textual", description: "Develops main preaching divisions directly from selected verses" },
  { id: "evangelistic", label: "Evangelistic", description: "Focuses clearly on salvation, repentance, and the Gospel" },
  { id: "doctrinal", label: "Doctrinal", description: "Explains core Christian doctrines grounded in Scripture" },
  { id: "narrative", label: "Narrative", description: "Teaches faithfully through biblical story arcs" },
  { id: "biographical", label: "Biographical", description: "Examines the life, faith, and lessons of a biblical character" },
  { id: "prophetic", label: "Prophetic", description: "Explores biblical prophecy across historical and Messianic horizons" },
  { id: "pastoral", label: "Pastoral", description: "Addresses real spiritual, emotional, and personal challenges" },
  { id: "prison-ministry", label: "Prison Ministry", description: "Focuses on hope, identity in Christ, restoration, and transformation" },
  { id: "funeral", label: "Funeral / Memorial", description: "Brings biblical comfort, honest grief, and resurrection hope" },
  { id: "youth-ministry", label: "Youth Ministry", description: "Engaging, clear, age-appropriate biblical teaching for teens and young adults" },
  { id: "revival", label: "Revival", description: "Calls listeners to spiritual renewal, holiness, and repentance" },
  { id: "leadership", label: "Leadership", description: "Servant-leadership principles grounded in Scripture" },
  { id: "marriage-family", label: "Marriage & Family", description: "Biblical love, covenant faithfulness, parenting, and home life" },
];

export interface BibleStudyModeOption {
  id: string;
  label: string;
  description: string;
  defaultPromptHint: string;
}

export const BIBLE_STUDY_MODES: BibleStudyModeOption[] = [
  { id: "verse-by-verse", label: "Verse-by-Verse Study", description: "Detailed 7-layer explanation of individual verses", defaultPromptHint: "Isaiah 59:1-3" },
  { id: "chapter-study", label: "Chapter Study", description: "Structure, historical setting, themes, and major lessons", defaultPromptHint: "Romans 8" },
  { id: "book-study", label: "Book Study", description: "Complete authorship, outline, theology, and Christ-connection of a book", defaultPromptHint: "Galatians" },
  { id: "character-study", label: "Character Study", description: "Life, decisions, strengths, failures, and redemption lessons", defaultPromptHint: "Joseph in Genesis" },
  { id: "topical-study", label: "Topical Study", description: "Canonical Scriptures organized clearly by subject", defaultPromptHint: "Forgiveness and Grace" },
  { id: "group-discussion", label: "Group Discussion", description: "Open-ended small-group questions with leader answer keys", defaultPromptHint: "Ephesians 2:1-10" },
  { id: "sunday-school", label: "Sunday School Lesson", description: "45-minute structured classroom plan with objectives and wrap-up", defaultPromptHint: "Psalm 23" },
  { id: "childrens-study", label: "Children's Bible Study", description: "Simplified story walkthrough, memory verse, and interactive activity", defaultPromptHint: "David and Goliath (1 Samuel 17)" },
  { id: "daily-devotion", label: "Daily Devotion", description: "Scripture reading, warm reflection, action step, and closing prayer", defaultPromptHint: "Proverbs 3:5-6" },
  { id: "reading-plan", label: "Reading Plan (30 / 90 / 365-Day)", description: "Structured daily Scripture reading schedule with milestones", defaultPromptHint: "30-Day Gospels & Psalms Plan" },
  { id: "bible-quiz", label: "Bible Quiz", description: "10 questions with verified Scripture answers and explanations", defaultPromptHint: "Book of Acts" },
  { id: "memorization", label: "Scripture Memorization", description: "Flashcards, first-letter recall prompts, and memory hooks", defaultPromptHint: "Galatians 5:22-23" },
  { id: "discipleship", label: "Discipleship Track", description: "Multi-week progressive spiritual growth curriculum", defaultPromptHint: "Foundations of Christian Faith" },
  { id: "counseling", label: "Biblical Counseling Support", description: "Compassionate Scripture passages, encouragement, and prayer guide", defaultPromptHint: "Anxiety, fear, and peace in Christ" },
  { id: "theological-debate", label: "Theological Comparison", description: "Fair, evidence-based comparison across Christian traditions", defaultPromptHint: "Justification in Romans 3 vs James 2" },
];

export const SERMON_AUDIENCES = [
  "General Sunday Congregation",
  "Prison Ministry",
  "Youth & Young Adults",
  "Marriage & Family",
  "Church Leaders & Elders",
  "New Believers / Seekers",
  "Bereavement / Funeral Service",
  "Small Group / Bible Class",
] as const;

export type SermonOutputFormat = "full-manuscript" | "pulpit-outline" | "large-print" | "discussion-sermon";

export interface SermonSectionTiming {
  section: string;
  purpose: string;
  minutes: number;
}

/**
 * Computes exact, proportional sermon section timings that always sum strictly to `durationMinutes`.
 */
export function buildSermonTimingSchedule(durationMinutes: number): SermonSectionTiming[] {
  const total = Math.max(15, Math.min(90, Math.round(durationMinutes || 45)));
  const opening = Math.max(1, Math.round(total * 0.045));
  const scripture = Math.max(2, Math.round(total * 0.067));
  const intro = Math.max(2, Math.round(total * 0.11));
  const context = Math.max(2, Math.round(total * 0.11));
  const application = Math.max(2, Math.round(total * 0.09));
  const conclusion = Math.max(2, Math.round(total * 0.067));
  const closing = Math.max(1, Math.round(total * 0.045));

  const fixed = opening + scripture + intro + context + application + conclusion + closing;
  const remainingForPoints = Math.max(3, total - fixed);
  const p1 = Math.floor(remainingForPoints / 3);
  const p2 = Math.floor((remainingForPoints - p1) / 2);
  const p3 = remainingForPoints - p1 - p2;

  return [
    { section: "Opening Prayer", purpose: "Spiritual preparation", minutes: opening },
    { section: "Primary Scripture Reading", purpose: "Authoritative biblical foundation", minutes: scripture },
    { section: "Introduction", purpose: "Engage the audience & state central proposition", minutes: intro },
    { section: "Historical & Literary Context", purpose: "Explain background before applying", minutes: context },
    { section: "Preaching Point 1", purpose: "First textual truth & exposition", minutes: p1 },
    { section: "Preaching Point 2", purpose: "Second textual truth & Christ-centered bridge", minutes: p2 },
    { section: "Preaching Point 3", purpose: "Third textual truth & covenant response", minutes: p3 },
    { section: "Practical Application", purpose: "Concrete daily steps for listeners", minutes: application },
    { section: "Conclusion", purpose: "Reinforce central biblical message", minutes: conclusion },
    { section: "Closing Prayer", purpose: "Spiritual reflection & benediction", minutes: closing },
  ];
}
