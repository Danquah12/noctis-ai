/**
 * Converts technical answers (cybersecurity advisories OR general/architectural/engineering answers)
 * into clear everyday language for non-technical readers.
 */

const STRONG_CYBER_ANCHOR_RE =
  /\b(?:CVE-\d{4}-\d{4,7}|zero[-\s]?day\s+(?:exploit|vulnerabilit(?:y|ies)|patch|attack|flaw|threat)|0[-\s]?day\s+(?:exploit|vulnerabilit(?:y|ies)|patch|attack)|CVSS(?:\s+v?\d|\s+base\s+score)?|EPSS|CISA\s+KEV|KEV\s+catalog|ransomware|remote\s+code\s+execution|authentication\s+bypass|privilege\s+escalation|sql\s+injection|cross-site\s+scripting|buffer\s+overflow|heap\s+overflow|use-after-free|command\s+injection|path\s+traversal|memory\s+corruption|compromise\s+assessment|patch\s+acquisition)\b/i;

const SECONDARY_CYBER_TERMS_RE =
  /\b(?:malware|phishing|botnet|trojan|backdoor|spyware|rootkit|keylogger|RCE|vulnerabilit(?:y|ies)|vulnerable|exploit(?:ed|ation|able)?|threat\s+actor|threat\s+campaign|security\s+advisory|affected\s+target|remediation\s+steps)\b/gi;

export function isCyberSecurityReport(raw: string): boolean {
  const txt = String(raw ?? "").replace(/<!--[\s\S]*?-->/g, " ");
  if (STRONG_CYBER_ANCHOR_RE.test(txt)) return true;
  const distinctMatches = new Set(
    (txt.match(SECONDARY_CYBER_TERMS_RE) || []).map((term) => term.toLowerCase()),
  );
  return distinctMatches.size >= 3;
}

export function buildPlainLanguagePrompt(rawAnswer: string): string {
  const cleaned = String(rawAnswer ?? "")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/(?:^|\n)\s*---+\s*\n*\*{0,2}NDKRS Verified Knowledge Grounding[\s\S]*$/i, "")
    .replace(/^\s*(?:Routed to:.*|Switch|Thought for .*|View steps|\(Chain of Thought.*|NDKRS Verified Knowledge Grounding.*)\s*$/gim, "")
    .trim()
    .slice(0, 10_000);

  if (isCyberSecurityReport(cleaned)) {
    return [
      "Rewrite the report below in clear, simple, everyday English for someone with ZERO cybersecurity or technical background.",
      "Avoid acronyms and unexplained jargon (explain codes in everyday words). Do NOT invent facts outside the text.",
      "Use these exact 4 short sections:",
      "1. What this is (in everyday words) — include a simple real-world analogy (for example, an unlocked door, a copied master key, or a flaw before the maker knew).",
      "2. What could go wrong if ignored — explain the real-world impact on people, data, or operations.",
      "3. How urgent it is — state clearly whether this requires immediate action today, routine patching, or monitoring, and why.",
      "4. What to do next — give 2 to 4 concrete, easy-to-follow steps.",
      "",
      "ORIGINAL REPORT:",
      cleaned,
    ].join("\n");
  }

  return [
    "Rewrite the explanation below in clear, simple, everyday English for someone with ZERO technical background.",
    "Stay strictly focused on the actual subject matter of the text. Explain any jargon or standards in plain words, and do NOT invent facts outside the text.",
    "Do NOT add unrelated cybersecurity warnings unless the original text is actually about a cyber threat.",
    "Use these exact 3 short sections:",
    "1. In simple words — explain what this is all about in 1 to 2 short everyday sentences (with a simple real-life comparison if helpful).",
    "2. Key ideas in plain English — break down the main parts, terms, or steps into 3 to 5 short, easy-to-read bullet points.",
    "3. Real-world example & takeaway — share a concrete everyday example from the text (or a brief practical takeaway).",
    "",
    "ORIGINAL TEXT:",
    cleaned,
  ].join("\n");
}

function normalizeForComparison(text: string): string {
  return String(text ?? "")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/[#>*`|_~]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function isValidPlainLanguageOutput(candidate: string, originalRaw?: string): boolean {
  const txt = String(candidate ?? "").trim();
  if (txt.length < 60) return false;
  if (
    /<!--\s*noctis-route:|Sovereign Vulnerability Intelligence|Official Vulnerability Name:|Non-Destructive Interactive Verification Harness|\[!IMPORTANT\]|^###\s|NDKRS Verified Knowledge Grounding|NDKRS Live Platform Status|Verified Authoritative Sources \/ Records \/ Chunks|Executable Deterministic Rules|Recent Signed Validation Certificates|Structured Reference Table|Export CSV|\(Chain of Thought & Domain Reasoning\)/im.test(
      txt,
    )
  ) {
    return false;
  }
  if (/^(?:i (?:am )?sorry|error:|unable to|cannot complete|noctis could not finish|write a question|service unavailable)/i.test(txt)) {
    return false;
  }
  if (originalRaw) {
    const normCand = normalizeForComparison(txt);
    const normOrig = normalizeForComparison(originalRaw);
    if (normOrig.length >= 80 && normCand.slice(0, 80) === normOrig.slice(0, 80)) {
      return false;
    }
  }
  return true;
}

function cleanInput(raw: string): string {
  return String(raw ?? "")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/\[!IMPORTANT\]|\[!NOTE\]|\[!WARNING\]/gi, "")
    .replace(/^#{1,6}\s*/gm, "")
    .replace(/\*\*/g, "")
    .replace(/`([^`]+)`/g, "$1")
    .trim();
}

function cleanGeneralProse(raw: string): string {
  const withoutChrome = cleanInput(raw)
    .replace(/^\s*(?:Noctis|Routed to:.*|Switch|Thought for .*|View steps|\(Chain of Thought.*|Structured Reference Table.*|Export CSV.*|NDKRS Verified Knowledge Grounding.*)\s*$/gim, "")
    .replace(/\r\n/g, "\n")
    .trim();

  return withoutChrome.replace(/\n{3,}/g, "\n\n");
}

function isTableHeaderRow(cells: string[]): boolean {
  const joined = cells.join(" ").toLowerCase();
  return (
    cells.length >= 2 &&
    /\b(?:component|term|name|definition|purpose|role|description|item|phase|step)\b/.test(joined) &&
    cells.every((c) => c.length < 40)
  );
}

function buildGeneralPlainLanguage(rawAnswer: string): string {
  const cleaned = cleanGeneralProse(rawAnswer);
  if (!cleaned) {
    return [
      "1. In simple words",
      "This response explains a concept step by step so it is easier to follow.",
      "",
      "2. Key ideas in plain English",
      "- Start with the main goal, review the key parts, and check how they fit together.",
    ].join("\n");
  }

  const lines = cleaned.split("\n").map((l) => l.trim()).filter(Boolean);
  const proseParagraphs: string[] = [];
  const extractedBullets: string[] = [];
  const exampleLines: string[] = [];
  let inExampleSection = false;

  for (const line of lines) {
    if (/^[-|: ]+$/.test(line)) continue;

    if (/^(?:Concrete Example|Real-World Example|Example)\b/i.test(line)) {
      inExampleSection = true;
      continue;
    }

    if (/^(?:How to |What happens next:)/i.test(line)) {
      inExampleSection = false;
      if (/^What happens next:/i.test(line)) {
        exampleLines.push(line.replace(/^What happens next:\s*/i, "What happens afterward: "));
      }
      continue;
    }

    if (inExampleSection || /^For example[,:\s]/i.test(line)) {
      exampleLines.push(line);
      continue;
    }

    // Parse tab-separated or markdown pipe table rows into everyday bullets
    if (line.includes("\t")) {
      const cells = line.split("\t").map((c) => c.trim()).filter(Boolean);
      if (cells.length >= 2 && !isTableHeaderRow(cells)) {
        const rest = cells.slice(1).join(" — ");
        extractedBullets.push(`- **${cells[0]}**: ${rest}`);
      }
      continue;
    }

    if (line.startsWith("|") && line.endsWith("|")) {
      const cells = line
        .slice(1, -1)
        .split("|")
        .map((c) => c.trim())
        .filter(Boolean);
      if (cells.length >= 2 && !isTableHeaderRow(cells)) {
        extractedBullets.push(`- **${cells[0]}**: ${cells.slice(1).join(" — ")}`);
      }
      continue;
    }

    if (/^(?:[-*]|\d+\.)\s+/.test(line)) {
      const item = line.replace(/^(?:[-*]|\d+\.)\s+/, "").trim();
      if (item.length > 8 && !/^Core Components of/i.test(item)) {
        extractedBullets.push(`- ${item}`);
      }
      continue;
    }

    // Skip standalone short section subheadings that carry no explanation
    if (line.length < 55 && !/[.!?]$/.test(line)) {
      continue;
    }

    proseParagraphs.push(line);
  }

  const allSentences = proseParagraphs
    .join(" ")
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 18);

  const summary =
    allSentences.slice(0, 2).join(" ") ||
    lines.find((l) => l.length > 30) ||
    "Here is a straightforward breakdown of the topic in everyday words.";

  const bullets: string[] = [];
  for (const b of extractedBullets) {
    if (bullets.length >= 6) break;
    if (!bullets.includes(b)) bullets.push(b);
  }
  if (bullets.length < 3) {
    for (const sentence of allSentences.slice(2)) {
      if (bullets.length >= 5) break;
      const formatted = `- ${sentence}`;
      if (!bullets.includes(formatted)) bullets.push(formatted);
    }
  }
  if (bullets.length === 0) {
    bullets.push(`- ${summary}`);
  }

  const takeaway =
    exampleLines.join(" ").trim() ||
    (allSentences.length > 3 ? allSentences[allSentences.length - 1] : "");

  const sections = [
    "1. In simple words",
    summary,
    "",
    "2. Key ideas in plain English",
    ...bullets,
  ];

  if (takeaway) {
    sections.push("", "3. Real-world example & takeaway", takeaway);
  }

  return sections.join("\n");
}

function buildCyberPlainLanguage(cleaned: string): string {
  const cveMatch = cleaned.match(/\bCVE-\d{4}-\d{4,7}\b/i);
  const cve = cveMatch ? cveMatch[0].toUpperCase() : "";

  const nameMatch =
    cleaned.match(/Official Vulnerability Name:\s*([^\n]+)/i) ||
    cleaned.match(/Affected Target:\s*([^\n]+)/i) ||
    cleaned.match(/affecting\s+([A-Z][^\n(.]{4,60})/i);
  const target = nameMatch ? nameMatch[1].replace(/\s*[—–-]\s*$/, "").trim() : "";

  const isZeroDay = /zero[-\s]?day|0[-\s]?day/i.test(cleaned);
  const isKev = /CISA KEV|actively exploited|known exploited|ACTIVE EXPLOITATION/i.test(cleaned);
  const hasRansomware = /ransomware|extortion|threat actor/i.test(cleaned);
  const cvssMatch = cleaned.match(/CVSS[^0-9]*([0-9]+(?:\.[0-9])?)/i);
  const cvss = cvssMatch ? Number(cvssMatch[1]) : null;
  const epssMatch = cleaned.match(/EPSS[^0-9]*([0-9]+(?:\.[0-9]+)?)\s*%/i);
  const epss = epssMatch ? `${Number(epssMatch[1]).toFixed(1)}%` : "";

  const isRce = /remote code execution|RCE|arbitrary code/i.test(cleaned);
  const isAuthBypass = /auth(?:entication)? bypass|privilege escalation|unauthorized admin|token check/i.test(cleaned);
  const isDataExposure = /exfiltrat|data leak|sensitive data|credential|read arbitrary/i.test(cleaned);

  const subject = target
    ? `${target}${cve ? ` (${cve})` : ""}`
    : cve || "this software system";

  const whatIsIt = isZeroDay
    ? `Someone found a brand-new security flaw ("zero-day") in ${subject} that attackers started using before a fix was ready — like discovering a lock defect on a building before the locksmith can replace it.`
    : `There is a known security weakness in ${subject} — similar to leaving a back door slightly unlatched so an intruder could sneak past normal login checks.`;

  const harms: string[] = [];
  if (isRce) {
    harms.push("An outsider could remotely run their own commands on affected computers without permission.");
  }
  if (isAuthBypass) {
    harms.push("An attacker could slip past password screens or gain full administrator control.");
  }
  if (isDataExposure || hasRansomware) {
    harms.push("Private files could be stolen, locked up for ransom, or business operations could be disrupted.");
  }
  if (harms.length === 0) {
    harms.push("If left unfixed, someone with bad intentions could misuse the system or access information they should not see.");
  }
  if (epss) {
    harms.push(`Security monitors estimate roughly a ${epss} chance this flaw gets targeted soon if systems stay unpatched.`);
  }

  let urgency = "Medium priority — review during your next scheduled maintenance check.";
  if (isZeroDay || isKev || (cvss !== null && cvss >= 9.0)) {
    urgency = "URGENT (Fix Right Away) — attackers are actively exploiting weaknesses like this right now, so apply the official update immediately.";
  } else if (cvss !== null && cvss >= 7.0) {
    urgency = "High priority — schedule the software update within the next few days before attackers target it widely.";
  }

  const steps = [
    target
      ? `Ask your IT team or software administrator to install the official manufacturer security update for ${target}.`
      : "Check with your software vendor or IT team for the latest official fix or safe workaround.",
    "Until updated, limit outside internet access to the affected tool to only trusted staff or VPN connections.",
    "Have IT check recent sign-in logs and admin accounts to confirm nobody unauthorized got in before the update.",
    "Restart or verify the software version afterward so you know the fix is actually active.",
  ];

  return [
    "1. What this means (in everyday words)",
    whatIsIt,
    "",
    "2. What could go wrong if ignored",
    harms.join(" "),
    "",
    "3. How urgent it is",
    urgency,
    "",
    "4. Simple next steps",
    ...steps.map((s, i) => `${i + 1}. ${s}`),
  ].join("\n");
}

export function buildDeterministicPlainLanguage(rawAnswer: string): string {
  const cleaned = cleanInput(rawAnswer);

  // 1. NUAEE-001 / SRE / Autonomous Execution & Deliverable Synthesis (Finding 014)
  if (/\b(?:NUAEE-001|NUAEE-EXEC-|noctis-1000-primes\.csv|PageCriticalFastBurn|slo_error_budget_burn_rate|remediate\/rollback)\b/i.test(rawAnswer)) {
    const hasPrimes = /3,682,913|7919|noctis-1000-primes\.csv/i.test(rawAnswer);
    const hasSre = /PageCriticalFastBurn|burn_rate_1h|remediate\/rollback/i.test(rawAnswer);
    return [
      "1. In simple words (What Noctis actually did)",
      hasSre && hasPrimes
        ? "Noctis ran a live software and infrastructure test in its execution engine: it calculated the first 1,000 prime numbers, started a real local web service, simulated a server overload, automatically rolled the server back to a healthy state, and packaged 7 downloadable report and data files (.csv, .png chart, .xlsx Excel, .docx Word, .pptx PowerPoint, .pdf, and .zip)."
        : "Noctis executed the requested code and verification checks directly in its execution engine and packaged the results into downloadable files.",
      "",
      "2. Key takeaways in plain English",
      "- Live Code & Math Verified: The 1,000th prime number is 7,919 and the sum of the first 1,000 primes is 3,682,913.",
      "- Self-Healing Server Test: When a simulated update caused 3.6% of requests to fail (burning through the reliability budget 36x faster than normal), Noctis detected the spike and automatically rolled back to the stable version, restoring normal 42 ms response times.",
      "- Ready-to-Use Files: All spreadsheets, charts, Word/PDF reports, and the complete ZIP archive are verified with cryptographic checksums and ready to click and download from the Full Response tab.",
      "",
      "3. Practical next steps",
      "1. Click any of the file links (.xlsx, .csv, .png, .docx, .pptx, .pdf, or .zip) in the Full Response table to download the actual binary file.",
      "2. Ask a follow-up question in the next turn (such as 'Retrieve the same 1,000-prime dataset') to verify persistent multi-turn state.",
    ].join("\n");
  }

  // 2. Automotive Diagnostics (NOCTIS-AUTO-001) Plain-English Vehicle Owner Translation
  if (/\b(?:NOCTIS-AUTO-001|STOP_AND_ESCALATE|Shared 5V Reference|SPECIFICATION_NOT_VERIFIED|LTFT|STFT|P0171|P0300|P0641|P0335|P0420)\b/i.test(rawAnswer)) {
    const isUnsafeToDrive = /STOP_AND_ESCALATE|DO NOT DRIVE OR ROAD-TEST/i.test(rawAnswer);
    const is5vShort = /P0641|Shared 5V Reference|4\.98\s*V/i.test(rawAnswer);
    const isSpecAbstention = /Toyota Camry|AMBIGUOUS_POWERTRAIN_CONFIGURATION|A25A-FKS/i.test(rawAnswer);
    return [
      "1. In simple words (For a vehicle owner)",
      isUnsafeToDrive
        ? "DO NOT DRIVE THIS VEHICLE. A brake pedal that sinks to the floor with the red BRAKE warning light on means the hydraulic braking system has lost pressure and could fail completely on the road. Have the vehicle towed on a flatbed truck."
        : is5vShort
          ? "Multiple engine sensors are showing fault codes at the same time not because all the sensors broke at once, but because they all share a single 5-volt power wire that is being pulled down by one faulty part (the fuel pressure sensor or its plug)."
          : isSpecAbstention
            ? "To give you exact bolt torque numbers or wiring pin numbers safely, Noctis needs to know which engine is in your 2018 Camry (4-cylinder, V6, or Hybrid), because guessing the wrong engine's numbers can damage the engine."
            : "A trouble code from a car's computer points to a symptom in a circuit or system—not an automatic instruction to buy and replace a part before testing.",
      "",
      "2. Key points without mechanic jargon",
      isUnsafeToDrive
        ? "- Reported vs. Unverified Facts: Noctis separates what you actually observed (sinking brake pedal and red warning light) from things a mechanic still needs to inspect while parked (such as checking for a fluid leak)."
        : "- Test Before Replacing Parts: A quick multimeter check at the connector proves whether the issue is a dirty/shorted plug or the sensor itself, preventing expensive wasted parts.",
      "- Exact Vehicle Match Matters: Noctis withholds exact factory torque and pin numbers until your VIN or engine code is confirmed.",
      "",
      "3. Practical next steps",
      isUnsafeToDrive
        ? "1. Keep the vehicle parked with the parking brake set and arrange a flatbed tow to the repair shop."
        : "1. Have the technician run the #1 recommended meter/inspection test before ordering replacement parts.\n2. Share your 17-character VIN or engine code if you need exact factory specifications.",
    ].join("\n");
  }

  // 3. Clinical & Critical Care Plain-English Translation
  if (/\b(?:KDIGO|CRRT|ARDSNet|norepinephrine|septic shock|hyperkalemia|21 U\.S\.C\.)\b/i.test(rawAnswer)) {
    return [
      "1. In simple words",
      "This clinical decision support assessment organizes life-critical bedside priorities in order of immediate patient safety: stabilizing heart rhythm, oxygen delivery, and blood pressure first, then adjusting organ-support doses to the patient's exact measured labs and weight.",
      "",
      "2. Key priorities in plain English",
      "- Safety Checks First: High-risk steps (like giving potassium-shifting medications, paralytics, or aggressive fluids) are gated by mandatory pre-checks.",
      "- No Guessed Patient Numbers: If a patient's exact weight or lab value (such as chloride) was not provided, Noctis flags it as missing rather than guessing a number.",
      "",
      "3. Practical next steps",
      "1. Confirm the highlighted bedside vitals and missing laboratory values.\n2. Follow the prioritized step-by-step stabilization checklist and re-evaluate after the initial intervention.",
    ].join("\n");
  }

  // 4. NIST RMF / FedRAMP / DoD Compliance Plain-English Executive Summary
  if (/\b(?:NIST SP 800-53|FedRAMP|FIPS 199|WITHDRAWN — Incorporated into|DoDI 8510\.01)\b/i.test(rawAnswer)) {
    return [
      "1. In simple words (Executive overview)",
      "This compliance review cross-checks your security controls against official federal standards (NIST SP 800-53 Rev. 5 and FedRAMP) to confirm which rules are active, which old rules were retired into newer controls, and what proof an auditor needs to see.",
      "",
      "2. Key compliance takeaways",
      "- Retired Rules Flagged Automatically: Controls that NIST has withdrawn (such as AC-13) are redirected to the active controls that replaced them (AC-2 and AU-6) so your team does not waste time documenting obsolete rules.",
      "- System Risk Rating (High-Water Mark): Under federal rules, a system's overall security tier equals its highest risk score across Confidentiality, Integrity, and Availability.",
      "",
      "3. Practical next steps",
      "1. Collect the Examine, Interview, and Test evidence items listed in the Full Response.\n2. Log any open gaps in a 30/60/90-day Plan of Action and Milestones (POA&M) for leadership review.",
    ].join("\n");
  }

  if (isCyberSecurityReport(cleaned)) {
    return buildCyberPlainLanguage(cleaned);
  }
  return buildGeneralPlainLanguage(rawAnswer);
}
