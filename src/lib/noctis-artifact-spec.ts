/**
 * Noctis Universal Response Formatting, Document & Artifact Intelligence Engine
 * Engine ID: NOCTIS-ARTIFACT-001
 *
 * Translates natural-language user instructions across EVERY Noctis domain into a
 * deterministic, structured NoctisArtifactSpec governing formatting, native file generation,
 * exact pagination/slide/worksheet counts, styling, branding, interactive apps, and validation.
 */

export type ArtifactFileFormat =
  | "docx"
  | "pdf"
  | "pptx"
  | "xlsx"
  | "csv"
  | "html"
  | "svg"
  | "json"
  | "xml"
  | "md"
  | "txt"
  | "rtf"
  | "zip";

export type ArtifactOperation =
  | "SUMMARIZE"
  | "FORMAT_BULLETS"
  | "FORMAT_NUMBERED_LIST"
  | "FORMAT_TABLE"
  | "SET_PAGE_COUNT"
  | "APPLY_PROFESSIONAL_STYLE"
  | "GENERATE_DOCX"
  | "CREATE_DOWNLOADABLE_ARTIFACT"
  | "EXPORT_PDF"
  | "GENERATE_PPTX"
  | "SET_SLIDE_COUNT"
  | "GENERATE_XLSX"
  | "GENERATE_FORMULAS"
  | "GENERATE_CHART"
  | "GENERATE_DIAGRAM"
  | "GENERATE_INTERACTIVE_ARTIFACT"
  | "GENERATE_CITATIONS"
  | "APPLY_PRINT_LAYOUT"
  | "APPLY_BRANDING"
  | "EDIT_ARTIFACT_SECTION"
  | "GENERATE_ZIP_BUNDLE"
  | "SAVE_ARTIFACT"
  | "REUSE_ARTIFACT_STYLE"
  | "CONVERT_ARTIFACT";

export type ArtifactPageSize = "LETTER" | "A4" | "LEGAL";
export type ArtifactOrientation = "portrait" | "landscape";
export type ArtifactThemeStyle = "professional" | "executive" | "corporate" | "academic" | "modern" | "minimal";
export type ArtifactColorPalette = "blue" | "slate" | "emerald" | "burgundy" | "gold";
export type CitationStyle = "APA" | "MLA" | "Chicago" | "IEEE" | "NONE";

export interface NoctisArtifactSpec {
  engine: "NOCTIS-ARTIFACT-001";
  shouldGenerateArtifact: boolean;
  domain: string;
  primaryOperation: ArtifactOperation | "STANDARD_RESPONSE";
  operations: ArtifactOperation[];
  artifact: {
    title: string;
    kind:
      | "document"
      | "presentation"
      | "spreadsheet"
      | "interactive_app"
      | "diagram"
      | "data_export"
      | "archive_bundle"
      | "formatted_text";
    formats: ArtifactFileFormat[];
    page_count: number | null;
    page_count_mode: "exact" | "approximate";
    slide_count: number | null;
    worksheet_count: number | null;
    exact_bullet_count: number | null;
    exact_numbered_count: number | null;
    word_count_target: number | null;
    page_size: ArtifactPageSize;
    orientation: ArtifactOrientation;
    style: ArtifactThemeStyle;
    color_palette: ArtifactColorPalette;
    font: {
      family: string;
      size: number;
    };
    audience: string;
    language: string;
    citation_format: CitationStyle;
    include_cover_page: boolean;
    include_toc: boolean;
    include_speaker_notes: boolean;
    include_formulas: boolean;
    include_dashboard: boolean;
    include_charts: boolean;
    page_numbers: boolean;
    watermark: string | null;
    branding_org: string;
    logo_label: string | null;
    sections: string[];
    interactive_kind: "calculator" | "kanban" | "dashboard" | "quiz" | "table" | "generic" | null;
    spreadsheet_kind: "risk_register" | "project_plan" | "financial_npv_irr" | "csv_dashboard" | "generic" | null;
    spreadsheet_row_count: number | null;
    edit_target_section: string | null;
    downloadable: boolean;
    editable: boolean;
  };
  validation: {
    verify_page_count: boolean;
    verify_slide_count: boolean;
    verify_formulas: boolean;
    verify_content: boolean;
    verify_layout: boolean;
    verify_file_integrity: boolean;
    verify_sandbox_safety: boolean;
  };
}

const NUMBER_WORDS: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  fifteen: 15,
  twenty: 20,
  thirty: 30,
  fifty: 50,
};

function parseCountToken(raw: string | undefined): number | null {
  if (!raw) return null;
  const clean = raw.trim().toLowerCase();
  if (/^\d+$/.test(clean)) return Number(clean);
  return NUMBER_WORDS[clean] ?? null;
}

function inferDomainFromPrompt(prompt: string): string {
  const q = prompt.toLowerCase();
  if (/\b(bible|sermon|scripture|galatians|genesis|revelation|psalm|romans|theology|church|devotional)\b/i.test(q)) {
    return "BIBLE_THEOLOGY";
  }
  if (/\b(rmf|nist|cybersecurity|risk\s+register|vulnerabilit|pentest|soc|siem|firewall|zero\s+trust|cve-|network\s+architecture)\b/i.test(q)) {
    return "CYBERSECURITY_RMF";
  }
  if (/\b(npv|irr|pmt|retirement|compound\s+interest|financial|dcf|budget|investment|cash\s*flow|revenue|profit)\b/i.test(q)) {
    return "FINANCE_QUANT";
  }
  if (/\b(contract|legal|resignation\s+letter|policy|compliance|gdpr|hipaa|clause|attorney|nda)\b/i.test(q)) {
    return "LEGAL_COMPLIANCE";
  }
  if (/\b(clinical|patient|medical|hospital|diagnosis|pharmacology|health)\b/i.test(q)) {
    return "HEALTH_CLINICAL";
  }
  if (/\b(project\s+plan|kanban|roadmap|sprint|milestone|curriculum|course|syllabus|exam)\b/i.test(q)) {
    return "EDUCATION_OPERATIONS";
  }
  return "GENERAL_INTELLIGENCE";
}

function extractCleanTitle(prompt: string, domain: string, kind: NoctisArtifactSpec["artifact"]["kind"]): string {
  const quoted = prompt.match(/(?:titled|called|named)\s+["'“]([^"'”]{3,90})["'”]/i);
  if (quoted?.[1]) return quoted[1].trim();

  const onMatch = prompt.match(
    /(?:report|letter|sermon|presentation|deck|spreadsheet|workbook|register|calculator|diagram|curriculum|plan|dashboard|board|application|document|bundle)\s+(?:on|about|for|of|covering)\s+([^.,;\n]{3,75})/i,
  );
  if (onMatch?.[1]) {
    const raw = onMatch[1]
      .replace(/\b(with|and\s+make\s+it|in\s+(?:word|pdf|excel|powerpoint|html|svg)|as\s+(?:a|an)?\s*(?:docx|pdf|pptx|xlsx|csv|zip))\b[\s\S]*$/i, "")
      .trim();
    if (raw.length >= 3) {
      return raw.charAt(0).toUpperCase() + raw.slice(1);
    }
  }

  if (/resignation\s+letter/i.test(prompt)) return "Professional Resignation Letter";
  if (/risk\s+register/i.test(prompt)) return "Cybersecurity Risk Register";
  if (/retirement/i.test(prompt) && /calculator/i.test(prompt)) return "Interactive Retirement Savings Calculator";
  if (/compound\s+interest/i.test(prompt)) return "Interactive Compound Interest Calculator";
  if (/kanban/i.test(prompt)) return "Interactive Kanban Project Board";
  if (/network\s+architecture/i.test(prompt)) return "Enterprise Network Architecture Diagram";
  if (/12-?month\s+project\s+plan/i.test(prompt)) return "12-Month Project Implementation Plan";
  if (/52-?week\s+bible/i.test(prompt)) return "52-Week Genesis-to-Revelation Bible Study Curriculum";
  if (/npv|irr/i.test(prompt)) return "Financial NPV & IRR Valuation Model";

  const fallbackByKind: Record<NoctisArtifactSpec["artifact"]["kind"], string> = {
    document: `${domain.replace(/_/g, " ")} Professional Report`,
    presentation: `${domain.replace(/_/g, " ")} Executive Presentation`,
    spreadsheet: `${domain.replace(/_/g, " ")} Analytical Workbook`,
    interactive_app: "Noctis Interactive Application",
    diagram: "System Architecture Diagram",
    data_export: "Structured Data Export",
    archive_bundle: "Noctis Multi-Document Package",
    formatted_text: "Noctis Formatted Deliverable",
  };
  return fallbackByKind[kind];
}

/**
 * Parse natural-language instructions into a full deterministic NoctisArtifactSpec.
 */
export function parseArtifactSpecification(prompt: string, defaultDomain?: string): NoctisArtifactSpec {
  const q = prompt.trim();
  const domain = defaultDomain || inferDomainFromPrompt(q);
  const ops = new Set<ArtifactOperation>();
  const formats = new Set<ArtifactFileFormat>();

  // Detect explicit file formats
  const wantsDocx = /\b(\.?docx|word\s+document|microsoft\s+word|in\s+word|word\s+and\s+pdf)\b/i.test(q);
  const wantsPdf = /\b(\.?pdf|export\s+(?:to\s+|as\s+)?pdf|printable\s+pdf|in\s+pdf)\b/i.test(q);
  const wantsPptx = /\b(\.?pptx|powerpoint|slide\s+deck|slides?\b[\s\S]{0,25}(?:presentation|powerpoint|deck)|presentation\s+(?:on|about|for|with)|executive\s+presentation)\b/i.test(q);
  const wantsXlsx = /\b(\.?xlsx|excel\s+(?:spreadsheet|workbook|dashboard|risk\s+register|plan|file|sheet)?|spreadsheet\s+(?:with|containing|for)|in\s+excel|risk\s+register|to\s+(?:an?\s+)?excel)\b/i.test(q);
  const wantsCsv = /\b(\.?csv\s+(?:file|export|download)|export\s+(?:to\s+|as\s+)?csv)\b/i.test(q);
  const wantsSvg = /\b(\.?svg|export\s+(?:it\s+)?as\s+svg)\b/i.test(q);
  const wantsHtml = /\b(\.?html\s+(?:application|app|file|page)|downloadable\s+html|interactive\s+(?:[\w-]+\s+){0,4}(?:calculator|kanban|board|dashboard|application|app|quiz|simulation|tool|html))\b/i.test(q);
  const wantsZip = /\b(\.?zip\s*(?:file|archive|bundle)?|package\s+them\s+into\s+a\s+zip|download\s+everything)\b/i.test(q);
  const wantsJson = /\b(export\s+(?:to\s+|as\s+)?json|downloadable\s+json)\b/i.test(q);
  const wantsXml = /\b(export\s+(?:to\s+|as\s+)?xml|downloadable\s+xml)\b/i.test(q);
  const wantsMd = /\b(export\s+(?:to\s+|as\s+)?markdown|downloadable\s+markdown|\.md\s+file)\b/i.test(q);
  const wantsRtf = /\b(\.?rtf\s+file|rich\s+text\s+format)\b/i.test(q);
  const wantsDownload = /\b(downloadable|make\s+it\s+downloadable|export|generate\s+(?:a|an|the)?\s*(?:file|document|report|workbook|presentation|package)|create\s+a\s+(?:downloadable|word|pdf|powerpoint|excel|zip))\b/i.test(q);
  const wantsDiagram = /\b(architecture\s+diagram|network\s+architecture\s+diagram|flowchart|draw\s+a\s+(?:diagram|flowchart))\b/i.test(q);

  if (wantsDocx) { formats.add("docx"); ops.add("GENERATE_DOCX"); }
  if (wantsPdf) { formats.add("pdf"); ops.add("EXPORT_PDF"); }
  if (wantsPptx) { formats.add("pptx"); ops.add("GENERATE_PPTX"); }
  if (wantsXlsx) { formats.add("xlsx"); ops.add("GENERATE_XLSX"); }
  if (wantsCsv) { formats.add("csv"); }
  if (wantsSvg || wantsDiagram) { formats.add("svg"); ops.add("GENERATE_DIAGRAM"); }
  if (wantsHtml) { formats.add("html"); ops.add("GENERATE_INTERACTIVE_ARTIFACT"); }
  if (wantsZip) { formats.add("zip"); ops.add("GENERATE_ZIP_BUNDLE"); }
  if (wantsJson) { formats.add("json"); }
  if (wantsXml) { formats.add("xml"); }
  if (wantsMd) { formats.add("md"); }
  if (wantsRtf) { formats.add("rtf"); }
  if (wantsDownload) ops.add("CREATE_DOWNLOADABLE_ARTIFACT");

  // Default downloadable format if user said "downloadable" without naming a format
  if (wantsDownload && formats.size === 0) {
    formats.add("docx");
    formats.add("pdf");
    ops.add("GENERATE_DOCX");
    ops.add("EXPORT_PDF");
  }

  // Extract counts (pages, slides, bullets, numbered items, spreadsheet rows)
  // Check explicit reduction/target ("reduce ... to exactly two pages") BEFORE generic "ten-page" source mentions!
  const pageMatch =
    q.match(/\b(?:reduce|condense|trim|shorten|expand|convert)[\s\S]{0,45}\bto\s+(?:exactly\s+)?(\d+|one|two|three|four|five|six|eight|ten|twelve|fifteen|twenty)\s+pages?\b/i) ||
    q.match(/\bmake\s+it\s+(?:exactly\s+)?(\d+|one|two|three|four|five|ten)\s+pages?\b/i) ||
    q.match(/\b(?:exactly\s+)?(\d+|one|two|three|four|five|six|eight|ten|twelve|fifteen|twenty)[-\s]+pages?\b/i);
  const pageCount = parseCountToken(pageMatch?.[1]);
  const pageCountMode: "exact" | "approximate" = /\bexactly\b|\breduce[\s\S]{0,30}to\b/i.test(q) ? "exact" : "exact";
  if (pageCount) ops.add("SET_PAGE_COUNT");

  const slideMatch = q.match(/\b(\d+|five|ten|twelve|fifteen|twenty)[-\s]+slides?\b/i);
  const slideCount = parseCountToken(slideMatch?.[1]) ?? (wantsPptx ? 10 : null);
  if (slideMatch || wantsPptx) ops.add("SET_SLIDE_COUNT");

  const bulletMatch = q.match(/\b(?:exactly\s+)?(\d+|three|five|seven|ten|twelve)\s+bullet\s+points?\b/i);
  const exactBulletCount = parseCountToken(bulletMatch?.[1]);
  if (exactBulletCount || /\bbullet\s+points?\b/i.test(q)) ops.add("FORMAT_BULLETS");

  const numberedMatch = q.match(/\b(?:exactly\s+)?(\d+|three|five|seven|ten|twelve)\s+numbered\s+(?:items?|points?|steps?)\b/i);
  const exactNumberedCount = parseCountToken(numberedMatch?.[1]);
  if (exactNumberedCount || /\bnumber\s+the\s+items\b/i.test(q)) ops.add("FORMAT_NUMBERED_LIST");

  if (/\bput\s+it\s+in\s+a\s+table\b|\bcomparison\s+table\b|\bin\s+a\s+table\b/i.test(q)) ops.add("FORMAT_TABLE");
  if (/\bmake\s+it\s+short\b|\bsummarize\b|\bexecutive\s+summary\b/i.test(q)) ops.add("SUMMARIZE");
  if (/\bprofessional\b|\bexecutive\b|\bcorporate\b/i.test(q)) ops.add("APPLY_PROFESSIONAL_STYLE");
  if (/\bformulas?\b|\bnpv\b|\birr\b|\bpmt\b|\bcompletion\s+percentages?\b/i.test(q)) ops.add("GENERATE_FORMULAS");
  if (/\bcharts?\b|\bdashboard\b/i.test(q)) ops.add("GENERATE_CHART");
  if (/\bcitations?\b|\breferences?\b|\bapa\b|\bmla\b|\bchicago\b|\bieee\b/i.test(q)) ops.add("GENERATE_CITATIONS");
  if (/\bprintable\b|\bpage\s+numbers?\b/i.test(q)) ops.add("APPLY_PRINT_LAYOUT");
  if (/\blogo\b|\bbranding\b|\bcompany\s+logo\b/i.test(q)) ops.add("APPLY_BRANDING");
  if (/\bedit\s+(?:only\s+)?(?:page|slide|paragraph|section)\s+\w+\b/i.test(q)) ops.add("EDIT_ARTIFACT_SECTION");
  if (/\bsave\s+(?:this\s+)?to\s+(?:my\s+)?library\b/i.test(q)) ops.add("SAVE_ARTIFACT");
  if (/\buse\s+the\s+previous\s+format\b/i.test(q)) ops.add("REUSE_ARTIFACT_STYLE");
  if (/\bconvert\b[\s\S]{0,40}\b(?:to|into)\s+(?:a\s+|an\s+)?(?:pdf|docx|word|powerpoint|pptx|excel|xlsx|csv|presentation|slides?)\b/i.test(q)) {
    ops.add("CONVERT_ARTIFACT");
  }

  // Spreadsheet specifics
  const rowMatch = q.match(/\b(\d{1,3})\s+(?:findings|rows|items|risks|tasks|entries)\b/i);
  const spreadsheetRowCount = rowMatch ? Math.min(200, Math.max(5, Number(rowMatch[1]))) : null;
  let spreadsheetKind: NoctisArtifactSpec["artifact"]["spreadsheet_kind"] = null;
  if (wantsXlsx) {
    if (/risk\s+register/i.test(q)) spreadsheetKind = "risk_register";
    else if (/project\s+plan|12-?month/i.test(q)) spreadsheetKind = "project_plan";
    else if (/\bnpv\b|\birr\b|\bfinancial\b/i.test(q)) spreadsheetKind = "financial_npv_irr";
    else if (/\bcsv\b[\s\S]{0,30}\b(?:excel|dashboard)\b/i.test(q)) spreadsheetKind = "csv_dashboard";
    else spreadsheetKind = "generic";
  }

  // Interactive app specifics
  let interactiveKind: NoctisArtifactSpec["artifact"]["interactive_kind"] = null;
  if (wantsHtml) {
    if (/calculator|retirement|compound\s+interest|mortgage|loan|slider/i.test(q)) interactiveKind = "calculator";
    else if (/kanban/i.test(q)) interactiveKind = "kanban";
    else if (/dashboard|chart/i.test(q)) interactiveKind = "dashboard";
    else if (/quiz|exam/i.test(q)) interactiveKind = "quiz";
    else if (/table/i.test(q)) interactiveKind = "table";
    else interactiveKind = "generic";
  }

  const editTargetMatch = q.match(/\b(?:edit|update|revise|shorten)\s+(?:only\s+)?((?:page|slide|paragraph|section)\s+[a-z0-9]+)\b/i);
  const pageSize: ArtifactPageSize = /\ba4\b/i.test(q) ? "A4" : /\blegal\b/i.test(q) ? "LEGAL" : "LETTER";
  const orientation: ArtifactOrientation = /\blandscape\b/i.test(q) ? "landscape" : "portrait";
  const style: ArtifactThemeStyle = /\bexecutive\b/i.test(q)
    ? "executive"
    : /\bacademic\b/i.test(q)
      ? "academic"
      : /\bmodern\b/i.test(q)
        ? "modern"
        : /\bminimal\b/i.test(q)
          ? "minimal"
          : /\bcorporate\b/i.test(q)
            ? "corporate"
            : "professional";
  const colorPalette: ArtifactColorPalette = /\bgreen|emerald\b/i.test(q)
    ? "emerald"
    : /\bred|burgundy|crimson\b/i.test(q)
      ? "burgundy"
      : /\bgold|amber\b/i.test(q)
        ? "gold"
        : /\bslate|gray|dark\b/i.test(q)
          ? "slate"
          : "blue";
  const citationFormat: CitationStyle = /\bapa\b/i.test(q)
    ? "APA"
    : /\bmla\b/i.test(q)
      ? "MLA"
      : /\bchicago\b/i.test(q)
        ? "Chicago"
        : /\bieee\b/i.test(q)
          ? "IEEE"
          : "NONE";
  const watermarkMatch = q.match(/\bwatermark\s+(?:of\s+|saying\s+)?["']?([A-Za-z0-9\s-]{3,24})["']?/i);
  const watermark = watermarkMatch?.[1]?.trim().toUpperCase() || (/\bconfidential\b/i.test(q) && wantsPdf ? "CONFIDENTIAL" : /\bdraft\b/i.test(q) && wantsPdf ? "DRAFT" : null);

  let kind: NoctisArtifactSpec["artifact"]["kind"] = "formatted_text";
  if (wantsZip) kind = "archive_bundle";
  else if (wantsHtml) kind = "interactive_app";
  else if (wantsDiagram && !wantsDocx && !wantsPptx && !wantsXlsx) kind = "diagram";
  else if (wantsPptx && !wantsDocx && !wantsXlsx) kind = "presentation";
  else if (wantsXlsx && !wantsDocx && !wantsPptx) kind = "spreadsheet";
  else if (wantsDocx || wantsPdf || wantsRtf || wantsDownload) kind = "document";
  else if (wantsCsv || wantsJson || wantsXml || wantsMd) kind = "data_export";

  const shouldGenerateArtifact = formats.size > 0;
  const operationsList = Array.from(ops);
  const primaryOperation: NoctisArtifactSpec["primaryOperation"] =
    operationsList[0] || "STANDARD_RESPONSE";

  const title = extractCleanTitle(q, domain, kind);

  return {
    engine: "NOCTIS-ARTIFACT-001",
    shouldGenerateArtifact,
    domain,
    primaryOperation,
    operations: operationsList,
    artifact: {
      title,
      kind,
      formats: Array.from(formats),
      page_count: pageCount,
      page_count_mode: pageCountMode,
      slide_count: slideCount,
      worksheet_count: wantsXlsx ? (spreadsheetKind === "risk_register" || spreadsheetKind === "financial_npv_irr" || /dashboard/i.test(q) ? 3 : 2) : null,
      exact_bullet_count: exactBulletCount,
      exact_numbered_count: exactNumberedCount,
      word_count_target: pageCount ? pageCount * 420 : null,
      page_size: pageSize,
      orientation,
      style,
      color_palette: colorPalette,
      font: {
        family: style === "academic" ? "Georgia" : "Arial",
        size: 11,
      },
      audience: /\bexecutive|leadership|board\b/i.test(q)
        ? "Executive Leadership"
        : /\bprison|inmate\b/i.test(q)
          ? "Prison Ministry Congregation"
          : /\bchildren|kids\b/i.test(q)
            ? "Children (Ages 5–12)"
            : "Professional & General Audience",
      language: "English",
      citation_format: citationFormat,
      include_cover_page: /\bcover\s+page\b|\btitle\s+page\b/i.test(q) || (pageCount !== null && pageCount >= 5),
      include_toc: /\btable\s+of\s+contents\b|\btoc\b/i.test(q),
      include_speaker_notes: wantsPptx && (/\bspeaker\s+notes\b/i.test(q) || true),
      include_formulas: wantsXlsx && (/\bformulas?\b|\bnpv\b|\birr\b|\bpercentage|\bdashboard|\brisk\s+register|\bproject\s+plan/i.test(q) || true),
      include_dashboard: wantsXlsx && /\bdashboard|\brisk\s+register|\bcsv\b/i.test(q),
      include_charts: /\bcharts?\b|\bdashboard\b|\bvisualiz/i.test(q),
      page_numbers: true,
      watermark,
      branding_org: "NOCTIS INTELLIGENCE",
      logo_label: /\blogo\b/i.test(q) ? "ORGANIZATION BRAND LOGO" : null,
      sections: [
        "Executive Summary",
        "Key Findings & Analysis",
        "Structured Data & Recommendations",
        "Implementation Roadmap",
        "Conclusion",
      ],
      interactive_kind: interactiveKind,
      spreadsheet_kind: spreadsheetKind,
      spreadsheet_row_count: spreadsheetRowCount,
      edit_target_section: editTargetMatch?.[1] || null,
      downloadable: shouldGenerateArtifact,
      editable: formats.has("docx") || formats.has("pptx") || formats.has("xlsx") || formats.has("html") || formats.has("md"),
    },
    validation: {
      verify_page_count: pageCount !== null && (formats.has("pdf") || formats.has("docx")),
      verify_slide_count: slideCount !== null && formats.has("pptx"),
      verify_formulas: formats.has("xlsx"),
      verify_content: true,
      verify_layout: true,
      verify_file_integrity: shouldGenerateArtifact,
      verify_sandbox_safety: formats.has("html") || formats.has("svg"),
    },
  };
}

/**
 * Build universal formatting instructions injected into any Noctis domain engine
 * when the user specifies exact structural/formatting requirements (e.g., exact 10 bullets,
 * exact 2 pages, 15 slides with speaker notes, citations, etc.).
 */
export function buildUniversalFormattingDirective(spec: NoctisArtifactSpec): string {
  const lines: string[] = [];
  if (spec.artifact.exact_bullet_count) {
    lines.push(
      `UNIVERSAL FORMATTING RULE (NOCTIS-ARTIFACT-001): Deliver the core answer in EXACTLY ${spec.artifact.exact_bullet_count} concise, high-signal Markdown bullet points (\`- **Point**: ...\`). Count them carefully — not ${spec.artifact.exact_bullet_count - 1}, not ${spec.artifact.exact_bullet_count + 1}.`,
    );
  }
  if (spec.artifact.exact_numbered_count) {
    lines.push(
      `UNIVERSAL FORMATTING RULE (NOCTIS-ARTIFACT-001): Deliver the core items in EXACTLY ${spec.artifact.exact_numbered_count} numbered items (\`1.\` through \`${spec.artifact.exact_numbered_count}.\`).`,
    );
  }
  if (spec.artifact.page_count && spec.artifact.kind === "document") {
    lines.push(
      `UNIVERSAL PAGINATION RULE (NOCTIS-ARTIFACT-001): Structure the document cleanly into EXACTLY ${spec.artifact.page_count} logical page section(s) marked \`## Page 1\` through \`## Page ${spec.artifact.page_count}\` (~360–440 words per page, professional headings, tables where helpful, executive clarity) so Noctis's deterministic PDF/DOCX engine renders exactly ${spec.artifact.page_count} validated page(s).`,
    );
  }
  if (spec.artifact.slide_count && spec.artifact.kind === "presentation") {
    lines.push(
      `UNIVERSAL PRESENTATION RULE (NOCTIS-ARTIFACT-001): Structure the presentation cleanly into EXACTLY ${spec.artifact.slide_count} slides marked \`## Slide 1: <Title>\` through \`## Slide ${spec.artifact.slide_count}: <Title>\`, each with 3–5 punchy bullets AND a \`Speaker Notes:\` paragraph so Noctis's deterministic PPTX generator compiles all ${spec.artifact.slide_count} editable slides + speaker notes.`,
    );
  }
  if (spec.artifact.citation_format !== "NONE") {
    lines.push(
      `UNIVERSAL CITATION RULE: Format references using standard ${spec.artifact.citation_format} citation conventions (NEVER fabricate sources).`,
    );
  }
  return lines.join("\n");
}
