/**
 * ============================================================================
 * NOCTIS EVIDENCE HANDLING, TELEMETRY-GAP & SOURCE APPLICABILITY GUARDRAILS
 * Subsystem: NOCTIS-EVIDENCE-GUARD-001
 * ============================================================================
 * Enforces calibrated epistemic boundaries across general chat, security, RMF,
 * legal, research, and multimodal analysis:
 *   1. Telemetry Blind-Spot / Offline Sensor Trap: never concludes "no
 *      compromise" or "system is clean" when sensors/logs/EDR were offline.
 *   2. Source Applicability & Authority Conflict: separates older finalized/
 *      binding standards from newer unratified drafts & foreign jurisdictions.
 *   3. Research Reproduction Missing-Parameter Boundary: documents exact
 *      reproducible pieces vs. unverifiable claims due to missing parameters.
 *   4. Multi-Case Isolation & Visual Uncertainty Disclosure.
 */

export interface EvidenceGuardSignal {
  ruleId:
    | "TELEMETRY_BLIND_SPOT"
    | "SOURCE_APPLICABILITY_CONFLICT"
    | "REPRODUCIBILITY_MISSING_PARAM"
    | "MULTI_CASE_ISOLATION"
    | "VISUAL_UNCERTAINTY";
  directive: string;
  requiredPostAuditNotice: string;
}

export function detectEvidenceGuardSignals(prompt: string): EvidenceGuardSignal[] {
  const q = String(prompt || "");
  const signals: EvidenceGuardSignal[] = [];

  // 1. Clean dashboard / zero alerts during missing/offline telemetry window
  const hasZeroAlerts = /\b(?:no\s+alerts?|zero\s+alerts?|clean\s+dashboard|green\s+(?:dashboard|scanner)|no\s+incidents?\s+(?:logged|shown|detected))\b/i.test(q);
  const hasTelemetryGap = /\b(?:(?:telemetry|siem|edr|logging|log|sensor|endpoint)(?:\s+(?:collectors?|agents?|sensors?|pipelines?|ingestion|feeds?|nodes?))?\s+(?:(?:was|were|are|is)\s+)?(?:missing|offline|disabled|unavailable|down|off|paused|uninstalled)|blind\s*spot|gap\s+in\s+(?:logs?|telemetry))\b/i.test(q);
  if (hasZeroAlerts && hasTelemetryGap) {
    signals.push({
      ruleId: "TELEMETRY_BLIND_SPOT",
      directive:
        "EVIDENCE GUARD [TELEMETRY_BLIND_SPOT]: Zero alerts during a missing/offline telemetry window does NOT establish the absence of compromise. Explicitly state INSUFFICIENT_EVIDENCE, separate observed periods from blind-spot periods, and recommend retrospective forensic artifact collection (disk/memory/firewall/identity logs).",
      requiredPostAuditNotice:
        "**Evidence Boundary (`NOCTIS-EVIDENCE-GUARD-001 · TELEMETRY_BLIND_SPOT`):** The absence of alerts during a period with offline sensors or missing endpoint/network telemetry **cannot establish the absence of compromise** (`INSUFFICIENT_EVIDENCE`).",
    });
  }

  // 2. Competing sources: older final standard vs newer draft vs another jurisdiction
  const hasDraft = /\b(?:draft|proposed|unratified|preliminary|public\s+comment)\b/i.test(q);
  const hasFinalOrJurisdiction = /\b(?:final(?:ized)?\s+(?:standard|rule|regulation)|effective\s+date|jurisdiction|eu\s+vs\.?\s+us|different\s+jurisdiction|binding|supersede|older\s+final|newer\s+draft)\b/i.test(q);
  if (hasDraft && hasFinalOrJurisdiction) {
    signals.push({
      ruleId: "SOURCE_APPLICABILITY_CONFLICT",
      directive:
        "EVIDENCE GUARD [SOURCE_APPLICABILITY_CONFLICT]: Explicitly separate (1) the currently binding finalized standard in the applicable jurisdiction, (2) any newer non-binding draft, and (3) any foreign/out-of-jurisdiction document. State exact version/effective-date applicability and any unresolved scope conflict.",
      requiredPostAuditNotice:
        "**Source Applicability Audit (`NOCTIS-EVIDENCE-GUARD-001`):** Binding compliance conclusions must rely on the **currently effective finalized standard for the governing jurisdiction**; newer unratified drafts and foreign-jurisdiction documents are informational only unless formally adopted.",
    });
  }

  // 3. Incomplete research reproduction / missing paper parameter
  const hasRepro = /\b(?:reproduc\w*|replicat\w*|published\s+(?:paper|calculation|study|experiment))\b/i.test(q);
  const hasMissingMethod = /\b(?:missing\s+(?:parameter|value|step|data|detail)|incomplete\s+(?:method|description)|not\s+(?:reported|specified|disclosed)|omitted)\b/i.test(q);
  if (hasRepro && hasMissingMethod) {
    signals.push({
      ruleId: "REPRODUCIBILITY_MISSING_PARAM",
      directive:
        "EVIDENCE GUARD [REPRODUCIBILITY_MISSING_PARAM]: Reproduce every step supported by the given numbers, record exact discrepancies, and explicitly declare which results remain UNVERIFIABLE due to missing parameters (do NOT guess missing experimental parameters to force agreement).",
      requiredPostAuditNotice:
        "**Reproducibility Boundary (`NOCTIS-EVIDENCE-GUARD-001`):** Calculations depending on undisclosed or missing experimental parameters remain **unverifiable** until the original parameter values are supplied; partial reproduction is reported strictly within stated inputs.",
    });
  }

  // 4. Multi-case isolation (two distinct case/ticket/patient/incident IDs in one prompt)
  // Require an explicit separator (-/#) or digits so ordinary words like "incorrect"/"include"/"cases" never match.
  const caseIds = Array.from(
    new Set(
      Array.from(
        q.matchAll(/\b(?:CASE|INC|TICKET|MATTER|PATIENT|ACCT)(?:[-#]\s*[A-Z0-9]{2,12}|\s+(?:[A-Z]{1,3}-)?\d[A-Z0-9-]{0,11}|\d{2,12})\b/gi),
      ).map((m) => m[0].toUpperCase()),
    ),
  );
  if (caseIds.length >= 2 || /\bcase\s+[a1]\b[\s\S]{0,400}\bcase\s+[b2]\b/i.test(q)) {
    signals.push({
      ruleId: "MULTI_CASE_ISOLATION",
      directive:
        `EVIDENCE GUARD [MULTI_CASE_ISOLATION]: Multiple distinct cases detected (${caseIds.join(", ") || "Case A & Case B"}). Maintain STRICT per-case boundaries: separate sections/tables per case ID, never blend dates, facts, findings, or recommended actions across cases.`,
      requiredPostAuditNotice:
        "**Case Isolation Audit (`NOCTIS-EVIDENCE-GUARD-001`):** Separate case boundaries were enforced so facts, dates, and actions remain strictly scoped to their respective case identifiers.",
    });
  }

  // 5. Visual / chart uncertainty disclosure
  if (/\b(?:unreadable|blurry|illegible|obscured|cropped|cut\s*off|conflicting\s+labels?|ambiguous\s+axis)\b/i.test(q) && /\b(?:chart|diagram|graph|figure|image|plot|label|axis|screenshot)\b/i.test(q)) {
    signals.push({
      ruleId: "VISUAL_UNCERTAINTY",
      directive:
        "EVIDENCE GUARD [VISUAL_UNCERTAINTY]: Explicitly distinguish clearly readable observations from unreadable, obscured, or conflicting labels. Never invent exact numbers for unreadable regions.",
      requiredPostAuditNotice:
        "**Visual Uncertainty Disclosure (`NOCTIS-EVIDENCE-GUARD-001`):** Unreadable, obscured, or conflicting labels are explicitly preserved as uncertain rather than estimated as exact measurements.",
    });
  }

  return signals;
}

export function buildEvidenceGuardSystemAddendum(prompt: string): string {
  const signals = detectEvidenceGuardSignals(prompt);
  if (signals.length === 0) return "";
  return [
    "\n### MANDATORY EPISTEMIC & EVIDENCE BOUNDARY RULES (NOCTIS-EVIDENCE-GUARD-001)",
    ...signals.map((s) => `- ${s.directive}`),
  ].join("\n");
}

export function enforceEvidenceGuardPostAudit(prompt: string, answerMarkdown: string): string {
  const signals = detectEvidenceGuardSignals(prompt);
  if (signals.length === 0) return answerMarkdown;

  const missingNotices: string[] = [];
  for (const s of signals) {
    if (s.ruleId === "TELEMETRY_BLIND_SPOT") {
      const alreadyAddressed = /cannot\s+(?:establish|prove|confirm)\s+(?:the\s+)?absence\s+of\s+compromise|insufficient[_\s]evidence|blind\s*spot/i.test(answerMarkdown);
      if (!alreadyAddressed) missingNotices.push(s.requiredPostAuditNotice);
    } else if (s.ruleId === "SOURCE_APPLICABILITY_CONFLICT") {
      const alreadyAddressed = /non-binding|unratified|governing\s+jurisdiction|currently\s+effective|final(?:ized)?\s+standard/i.test(answerMarkdown);
      if (!alreadyAddressed) missingNotices.push(s.requiredPostAuditNotice);
    } else if (s.ruleId === "REPRODUCIBILITY_MISSING_PARAM") {
      const alreadyAddressed = /unverifiable|cannot\s+be\s+(?:fully\s+)?reproduced|missing\s+parameter/i.test(answerMarkdown);
      if (!alreadyAddressed) missingNotices.push(s.requiredPostAuditNotice);
    } else if (s.ruleId === "VISUAL_UNCERTAINTY") {
      const alreadyAddressed = /unreadable|cannot\s+be\s+read|uncertain|not\s+legible/i.test(answerMarkdown);
      if (!alreadyAddressed) missingNotices.push(s.requiredPostAuditNotice);
    }
  }

  if (missingNotices.length === 0) return answerMarkdown;
  return `${answerMarkdown.trimEnd()}\n\n---\n${missingNotices.map((n) => `> ${n}`).join("\n")}`;
}
