/**
 * Noctis Complete Ministry & Teaching Package ZIP Compiler (NOCTIS-MINISTRY-PACK-001)
 *
 * One-click generator producing a validated 6-file ZIP ministry kit grounded in
 * verbatim PostgreSQL KJV Scripture (when available) and styled with the active Brand Kit:
 *   1. 00-PACKAGE-MANIFEST.md            (Complete SHA-256 inventory & ministry usage guide)
 *   2. 01-Pulpit-Sermon-Manuscript.pdf   (Printable 4-page Pulpit PDF with page numbers)
 *   3. 02-Editable-Sermon-Manuscript.docx (Editable Microsoft Word sermon manuscript)
 *   4. 03-Congregation-Slides-12.pptx    (12-slide 16:9 Congregation deck + speaker notes)
 *   5. 04-Small-Group-Study-Guide.docx   (Editable Word Small-Group Study & Discussion Guide)
 *   6. 05-7-Day-Devotional-Guide.pdf     (Printable 7-Day Daily Devotional PDF)
 */

import { createHash, randomBytes, randomUUID } from "node:crypto";
import {
  ARTIFACT_MIME_TYPES,
  buildZipArchive,
  generateDocxArtifact,
  generatePdfArtifact,
  generatePptxArtifact,
  slugifyFileName,
} from "./noctis-artifact-generators.server.ts";
import { parseArtifactSpecification } from "./noctis-artifact-spec.ts";
import { validateGeneratedArtifact } from "./noctis-artifact-validator.server.ts";
import { getBrandKitById, getDefaultBrandKit, type NoctisBrandKit } from "./noctis-artifact-brand.server.ts";
import { persistArtifact, toArtifactSummary, type ArtifactSummary, type StoredNoctisArtifact } from "./noctis-artifact-store.server.ts";
import { extractPrimaryBibleReference } from "./noctis-bible-canon.ts";
import { getVersesFromDb } from "./noctis-bible-db.server.ts";

export interface MinistryPackageManifestEntry {
  fileName: string;
  role: string;
  format: string;
  sizeBytes: number;
  sha256: string;
}

export interface MinistryPackageResult {
  artifact: StoredNoctisArtifact;
  summary: ArtifactSummary;
  passageReference: string;
  databaseScriptureBacked: boolean;
  manifest: MinistryPackageManifestEntry[];
}

function sha256Hex(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function buildSermonManuscriptMarkdown(title: string, passageRef: string, verbatimVerses: string[], customMarkdown?: string): string {
  if (customMarkdown && customMarkdown.trim().length >= 350) {
    return customMarkdown.trim();
  }
  const quoteLines =
    verbatimVerses.length > 0
      ? verbatimVerses.map((v) => `> ${v}`).join("\n")
      : `> ${passageRef} — Anchor Scripture passage read aloud with the congregation.`;

  return [
    `## Page 1`,
    `# ${title}`,
    `**Primary Scripture:** ${passageRef} (KJV) · **Ministry Kit:** NOCTIS-MINISTRY-PACK-001`,
    "",
    `### Opening Prayer`,
    `Heavenly Father, illuminate Your Word by Your Spirit today. Open our ears to hear, our hearts to receive, and our hands to walk in faithful obedience. Amen.`,
    "",
    `### Verbatim Anchor Scripture (${passageRef})`,
    quoteLines,
    "",
    `### Introduction & Central Theme`,
    `Every believer walks through seasons where clarity, courage, and peace are tested. In ${passageRef}, Scripture anchors our hope not in shifting circumstances, but in the unchanging character and presence of God.`,
    "",
    `## Page 2`,
    `### Point 1 — Seeing God's Faithfulness in the Text`,
    `- Observe the opening movement of ${passageRef}: God initiates grace before human effort begins.`,
    `- Historical and literary context reveals a covenant community learning to trust God's provision under pressure.`,
    `- Pastoral encouragement: bring honest questions and real burdens directly into God's presence.`,
    "",
    `### Point 2 — Walking Through Trials Without Losing Hope`,
    `- Scripture never denies the reality of valleys, opposition, or sorrow; instead, it promises God's nearness in the midst of them.`,
    `- Cross-Scriptural harmony confirms that God's Word sustains the weary (Romans 8:28-39; 2 Corinthians 12:9; Hebrews 13:5).`,
    `- Reflection question for the congregation: What burden are you carrying alone that God invites you to surrender today?`,
    "",
    `## Page 3`,
    `### Point 3 — Living Out the Message This Week`,
    `- Faithful hearing always overflows into tangible love, integrity, forgiveness, and witness.`,
    `- Practice daily Scripture meditation, intentional prayer, and compassionate service within your family and neighborhood.`,
    `- Encourage one another in small-group fellowship throughout the coming week.`,
    "",
    `## Page 4`,
    `### Conclusion, Invitation & Closing Benediction`,
    `Because God's Word stands firm, we leave today not in anxiety, but in quiet confidence and joyful obedience.`,
    "",
    `### Closing Prayer`,
    `Lord, seal the truth of ${passageRef} upon our hearts. Strengthen every household represented here, renew the weary, and send us out as faithful witnesses of Your grace. In Jesus' name, Amen.`,
  ].join("\n");
}

function buildCongregationSlidesMarkdown(title: string, passageRef: string, verbatimVerses: string[]): string {
  const v1 = verbatimVerses[0] || `${passageRef} — Verified Scripture Reading`;
  const v2 = verbatimVerses[1] || verbatimVerses[0] || "Trust in the faithfulness and presence of God.";
  const v3 = verbatimVerses[Math.min(2, Math.max(0, verbatimVerses.length - 1))] || "Walk in daily obedience and peace.";
  return [
    `## Slide 1: ${title}`,
    `- Primary Passage: ${passageRef} (KJV)`,
    `- Complete Ministry & Teaching Series`,
    `- Welcome to Worship & the Word`,
    `Speaker Notes: Welcome the congregation warmly, announce the message title and passage (${passageRef}), and open with a brief prayer.`,
    "",
    `## Slide 2: Opening Scripture Reading (${passageRef})`,
    `- ${v1.slice(0, 130)}`,
    `- Read responsively with the congregation`,
    `Speaker Notes: Read the anchor passage slowly and clearly so the congregation hears the weight of every phrase.`,
    "",
    `## Slide 3: Why This Passage Matters Today`,
    `- Real-world pressures test where our confidence truly rests`,
    `- Scripture speaks directly into fear, weariness, and uncertainty`,
    `- God's promises remain anchored across every generation`,
    `Speaker Notes: Connect the ancient biblical setting to modern daily life in 2–3 minutes.`,
    "",
    `## Slide 4: Historical & Literary Context`,
    `- Canonical placement and original audience of ${passageRef}`,
    `- Key covenant themes woven throughout the chapter`,
    `- How this passage fits into the larger redemptive story`,
    `Speaker Notes: Give concise background without turning the pulpit into a dry lecture.`,
    "",
    `## Slide 5: Point 1 — God's Faithful Presence`,
    `- ${v2.slice(0, 130)}`,
    `- God leads, provides, and restores His people`,
    `- Security flows from who God is, not what we control`,
    `Speaker Notes: Unpack Point 1 with one relatable everyday illustration.`,
    "",
    `## Slide 6: Reflection Pause #1`,
    `- Where do you need to experience God's restoring presence this week?`,
    `- Take 15 quiet seconds to bring that area before the Lord`,
    `Speaker Notes: Pause intentionally for quiet reflection before moving to Point 2.`,
    "",
    `## Slide 7: Point 2 — Courage in the Valley`,
    `- Trials are real, yet believers never walk alone`,
    `- God's presence transforms fear into steadiness`,
    `- Cross-references: Isaiah 41:10 · Romans 8:38-39 · Hebrews 13:5`,
    `Speaker Notes: Speak with pastoral warmth to anyone walking through grief, health challenges, or uncertainty.`,
    "",
    `## Slide 8: Point 3 — Renewed Purpose & Witness`,
    `- ${v3.slice(0, 130)}`,
    `- Overflowing grace empowers generous service`,
    `- Living visibly as peacemakers at home and work`,
    `Speaker Notes: Move from comfort to mission — show how grace turns outward.`,
    "",
    `## Slide 9: Three Practical Steps for Monday Morning`,
    `- 1. Read ${passageRef} aloud once each morning this week`,
    `- 2. Pray by name for one person facing a heavy season`,
    `- 3. Take one concrete step of obedience or reconciliation`,
    `Speaker Notes: Keep application concrete, memorable, and achievable.`,
    "",
    `## Slide 10: Small-Group Preview`,
    `- Continue the conversation in this week's Small-Group Study Guide`,
    `- Use the 7-Day Devotional Guide for daily household reflection`,
    `Speaker Notes: Invite attendees to join a small group and pick up the devotional guide.`,
    "",
    `## Slide 11: Response & Prayer Invitation`,
    `- Come forward or pray quietly where you are seated`,
    `- Prayer team available immediately after the closing song`,
    `Speaker Notes: Offer a gentle, non-manipulative pastoral invitation to respond in prayer.`,
    "",
    `## Slide 12: Closing Benediction`,
    `- May the Lord bless you and keep you as you walk in ${passageRef}`,
    `- Go in peace to love and serve the Lord`,
    `Speaker Notes: Pronounce the closing benediction and dismiss with warmth.`,
  ].join("\n");
}

function buildSmallGroupGuideMarkdown(title: string, passageRef: string, verbatimVerses: string[]): string {
  const quoteLines =
    verbatimVerses.length > 0
      ? verbatimVerses.map((v) => `> ${v}`).join("\n")
      : `> Read ${passageRef} aloud together as a group before beginning discussion.`;
  return [
    `# Small-Group Bible Study Guide — ${title}`,
    `**Primary Scripture:** ${passageRef} (KJV) · **Suggested Duration:** 60–75 minutes`,
    "",
    `## 1. Welcome & Icebreaker (10 minutes)`,
    `- Share one high point and one challenge from your week.`,
    `- When life feels uncertain, what habit or truth helps re-center your perspective?`,
    "",
    `## 2. Scripture Reading (${passageRef} — KJV)`,
    quoteLines,
    "",
    `## 3. Observation & Understanding Questions (20 minutes)`,
    `1. Which single word, image, or promise in ${passageRef} stands out most clearly to you today, and why?`,
    `2. What does this passage explicitly teach about God's character and faithfulness?`,
    `3. What human struggles, needs, or responsibilities appear in the text?`,
    "",
    `## 4. Deeper Theological & Life Discussion (20 minutes)`,
    `4. How does ${passageRef} challenge common cultural assumptions about security, control, or success?`,
    `5. Read Romans 8:38-39 and John 10:11 alongside ${passageRef}. How do these passages reinforce one another?`,
    `6. What would change in your daily schedule, speech, or relationships if you lived this truth out consistently this week?`,
    "",
    `## 5. Action Step & Group Prayer (15 minutes)`,
    `- Choose one specific, practical action step to practice before the group meets next week.`,
    `- Pair up or pray together as a full circle, lifting up each member's personal request by name.`,
  ].join("\n");
}

function buildSevenDayDevotionalMarkdown(title: string, passageRef: string, verbatimVerses: string[]): string {
  const dayThemes = [
    { day: 1, heading: "Listening to God's Voice", focus: "Begin the week by reading the passage slowly and thanking God for His faithful presence." },
    { day: 2, heading: "Resting in God's Provision", focus: "Release one anxiety into prayer today and record three specific ways God has provided for you." },
    { day: 3, heading: "Renewal for a Weary Soul", focus: "Take ten unhurried minutes in quiet reflection, asking God to restore your strength and clarity." },
    { day: 4, heading: "Walking Steadily Through Valleys", focus: "Remember that God's nearness does not depend on easy circumstances; pray for courage in hard places." },
    { day: 5, heading: "Grace in the Presence of Opposition", focus: "Respond to one difficult person or tense situation today with patience, wisdom, and peace." },
    { day: 6, heading: "Gratitude & Overflowing Generosity", focus: "Encourage someone in your church, workplace, or family with a note, call, or act of practical kindness." },
    { day: 7, heading: "Worship & Eternal Confidence", focus: "Prepare your heart for corporate worship by reviewing what God taught you through the week." },
  ];

  const blocks = [
    `# 7-Day Daily Devotional Guide — ${title}`,
    `**Anchor Passage:** ${passageRef} (KJV) · **NOCTIS-MINISTRY-PACK-001**`,
    "",
  ];
  dayThemes.forEach((d, idx) => {
    const verse = verbatimVerses.length > 0 ? verbatimVerses[idx % verbatimVerses.length]! : `${passageRef} — Meditate on today's anchor Scripture.`;
    blocks.push(
      `## Day ${d.day}: ${d.heading}`,
      `> ${verse}`,
      `**Reflection:** ${d.focus}`,
      `**Prayer:** Lord, anchor my heart in Your Word today and help me walk in faithful obedience. Amen.`,
      "",
    );
  });
  return blocks.join("\n");
}

/**
 * Compile, validate, and persist a Complete Ministry & Teaching Package ZIP bundle (6 real files).
 */
export async function generateAndStoreMinistryPackageZip(params: {
  prompt: string;
  passage?: string;
  title?: string;
  sermonMarkdown?: string;
  tenantId?: string;
  brandKitId?: string;
}): Promise<MinistryPackageResult> {
  const tenantId = params.tenantId || "default";
  const activeBrandKit: NoctisBrandKit | null = params.brandKitId
    ? await getBrandKitById(params.brandKitId)
    : await getDefaultBrandKit(tenantId);

  // 1. Resolve canonical passage and retrieve verbatim KJV verses from PostgreSQL when available
  const parsedRef = extractPrimaryBibleReference(params.passage || params.prompt);
  const passageReference = parsedRef?.valid && parsedRef.canonicalRef ? parsedRef.canonicalRef : params.passage || "Psalm 23";
  let verbatimVerses: string[] = [];
  let databaseScriptureBacked = false;

  if (parsedRef?.valid && parsedRef.book && parsedRef.chapter !== null) {
    try {
      const dbVerses = await getVersesFromDb(
        parsedRef.book.bookNumber,
        parsedRef.chapter,
        parsedRef.startVerse,
        parsedRef.endVerse,
        ["KJV"],
      );
      if (dbVerses.length > 0) {
        databaseScriptureBacked = true;
        verbatimVerses = dbVerses.slice(0, 12).map((v) => `${v.book} ${v.chapter}:${v.verse} — "${v.text}"`);
      }
    } catch {
      /* offline / unit-test fallback */
    }
  }

  const baseTitle =
    params.title?.trim() ||
    `Complete Ministry & Teaching Package — ${passageReference}`;

  // 2. Build all 5 ministry deliverables with Brand Kit styling
  const sermonMd = buildSermonManuscriptMarkdown(baseTitle, passageReference, verbatimVerses, params.sermonMarkdown);
  const slidesMd = buildCongregationSlidesMarkdown(baseTitle, passageReference, verbatimVerses);
  const studyMd = buildSmallGroupGuideMarkdown(baseTitle, passageReference, verbatimVerses);
  const devoMd = buildSevenDayDevotionalMarkdown(baseTitle, passageReference, verbatimVerses);

  const pulpitSpec = parseArtifactSpecification(`4-page printable pulpit sermon PDF on ${passageReference}`, "BIBLE");
  pulpitSpec.artifact.title = `${baseTitle} — Pulpit Manuscript`;
  pulpitSpec.artifact.page_count = 4;
  pulpitSpec.artifact.page_count_mode = "exact";

  const wordSpec = parseArtifactSpecification(`Editable Word sermon manuscript on ${passageReference}`, "BIBLE");
  wordSpec.artifact.title = `${baseTitle} — Sermon Manuscript`;

  const slidesSpec = parseArtifactSpecification(`12-slide congregation PowerPoint presentation on ${passageReference}`, "BIBLE");
  slidesSpec.artifact.title = `${baseTitle} — Congregation Slides`;
  slidesSpec.artifact.slide_count = 12;

  const studySpec = parseArtifactSpecification(`Small-group Bible study guide in Word on ${passageReference}`, "BIBLE");
  studySpec.artifact.title = `${baseTitle} — Small-Group Study Guide`;

  const devoSpec = parseArtifactSpecification(`7-day daily devotional guide PDF on ${passageReference}`, "BIBLE");
  devoSpec.artifact.title = `${baseTitle} — 7-Day Devotional Guide`;
  devoSpec.artifact.page_count = 3;
  devoSpec.artifact.page_count_mode = "exact";

  const pulpitPdf = generatePdfArtifact(sermonMd, pulpitSpec, { brandKit: activeBrandKit });
  const sermonDocx = generateDocxArtifact(sermonMd, wordSpec, { brandKit: activeBrandKit });
  const slidesPptx = generatePptxArtifact(slidesMd, slidesSpec, { brandKit: activeBrandKit });
  const studyDocx = generateDocxArtifact(studyMd, studySpec, { brandKit: activeBrandKit });
  const devoPdf = generatePdfArtifact(devoMd, devoSpec, { brandKit: activeBrandKit });

  const componentFiles: Array<{ fileName: string; role: string; format: string; bytes: Uint8Array }> = [
    { fileName: "01-Pulpit-Sermon-Manuscript.pdf", role: "4-Page Printable Pulpit Sermon Manuscript", format: "PDF", bytes: pulpitPdf.bytes },
    { fileName: "02-Editable-Sermon-Manuscript.docx", role: "Editable Microsoft Word Sermon Manuscript", format: "DOCX", bytes: sermonDocx.bytes },
    { fileName: "03-Congregation-Slides-12.pptx", role: "12-Slide 16:9 Congregation Presentation + Speaker Notes", format: "PPTX", bytes: slidesPptx.bytes },
    { fileName: "04-Small-Group-Study-Guide.docx", role: "Editable Word Small-Group Study & Discussion Guide", format: "DOCX", bytes: studyDocx.bytes },
    { fileName: "05-7-Day-Devotional-Guide.pdf", role: "Printable 7-Day Daily Devotional Guide", format: "PDF", bytes: devoPdf.bytes },
  ];

  const manifestEntries: MinistryPackageManifestEntry[] = componentFiles.map((f) => ({
    fileName: f.fileName,
    role: f.role,
    format: f.format,
    sizeBytes: f.bytes.length,
    sha256: sha256Hex(f.bytes),
  }));

  const manifestMd = [
    `# ${baseTitle} — Verified Package Manifest (\`NOCTIS-MINISTRY-PACK-001\`)`,
    "",
    `- **Primary Scripture:** ${passageReference} (KJV)`,
    `- **PostgreSQL Verbatim Scripture Grounding:** ${databaseScriptureBacked ? `VERIFIED (${verbatimVerses.length} verbatim KJV verses embedded)` : "Prompt/Manuscript grounded"}`,
    `- **Brand Kit Applied:** ${activeBrandKit ? `${activeBrandKit.name} (${activeBrandKit.primaryColor} / ${activeBrandKit.fontFamily})` : "Default Noctis Ministry Theme"}`,
    "",
    `| File | Deliverable Role | Format | Size | SHA-256 |`,
    `| :--- | :--- | :---: | :---: | :--- |`,
    ...manifestEntries.map((m) => `| \`${m.fileName}\` | ${m.role} | **${m.format}** | ${(m.sizeBytes / 1024).toFixed(1)} KB | \`${m.sha256.slice(0, 16)}\` |`),
  ].join("\n");

  const manifestBytes = new Uint8Array(Buffer.from(manifestMd, "utf8"));
  const allManifest: MinistryPackageManifestEntry[] = [
    {
      fileName: "00-PACKAGE-MANIFEST.md",
      role: "Package Inventory & SHA-256 Verification Manifest",
      format: "MD",
      sizeBytes: manifestBytes.length,
      sha256: sha256Hex(manifestBytes),
    },
    ...manifestEntries,
  ];

  const zipBytes = buildZipArchive([
    { name: "00-PACKAGE-MANIFEST.md", content: manifestBytes },
    ...componentFiles.map((f) => ({ name: f.fileName, content: f.bytes })),
  ]);

  const zipSpec = parseArtifactSpecification(`Complete ministry package ZIP bundle on ${passageReference}`, "BIBLE");
  zipSpec.artifact.title = baseTitle;
  zipSpec.artifact.formats = ["zip"];
  const fileName = slugifyFileName(baseTitle, "zip");

  const validation = validateGeneratedArtifact(
    {
      format: "zip",
      fileName,
      mimeType: ARTIFACT_MIME_TYPES.zip,
      bytes: zipBytes,
      previewText: manifestMd,
      meta: { packagedFiles: allManifest.map((m) => m.fileName), ministryPackage: true },
    },
    zipSpec,
  );

  const now = new Date().toISOString();
  const id = `ART-${randomUUID().slice(0, 12).toUpperCase()}`;
  const jobId = `MINPACK-${Date.now().toString(36).toUpperCase()}-${randomBytes(2).toString("hex").toUpperCase()}`;

  const record: StoredNoctisArtifact = {
    id,
    jobId,
    tenantId,
    userId: "anonymous",
    title: baseTitle,
    domain: "BIBLE",
    format: "zip",
    fileName,
    mimeType: ARTIFACT_MIME_TYPES.zip,
    sizeBytes: validation.sizeBytes,
    sha256: validation.sha256,
    version: 1,
    spec: zipSpec,
    sourceContent: sermonMd,
    previewText: manifestMd,
    meta: {
      ministryPackage: true,
      passageReference,
      databaseScriptureBacked,
      packagedFiles: allManifest.map((m) => m.fileName),
      manifest: allManifest,
      ...(activeBrandKit ? { brandKitId: activeBrandKit.id, brandKitName: activeBrandKit.name } : {}),
    },
    validation,
    binaryBase64: Buffer.from(zipBytes).toString("base64"),
    sharedToken: null,
    createdAt: now,
    updatedAt: now,
  };

  await persistArtifact(record, `Generated Complete Ministry & Teaching Package ZIP (6 files) on ${passageReference}`);

  return {
    artifact: record,
    summary: toArtifactSummary(record),
    passageReference,
    databaseScriptureBacked,
    manifest: allManifest,
  };
}
