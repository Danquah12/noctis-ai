/**
 * Noctis Final Response Completeness & Anti-Leakage Validator (NOCTIS-COMPLETENESS-001)
 *
 * Applies across ALL Noctis domain engines (Bible, Quran, General Reasoning, Science, Legal, etc.)
 * to guarantee that internal drafting notes, raw Grok/auditor diagnostics, or incomplete stubs
 * ("Not in the record. Draft mentions ... absent from notes.") NEVER leak to end users as a final answer.
 */

export interface ResponseCompletenessCheck {
  complete: boolean;
  leakedInternalDiagnostic: boolean;
  reason?: string;
}

const INTERNAL_LEAK_PATTERNS: RegExp[] = [
  /^\s*Not in the record\.\s*(?:Draft mentions|The notes do not support|No source was opened)/i,
  /\bDraft mentions\b[^.\n]{0,120}\babsent from notes\b/i,
  /\bThe notes do not support that draft\b/i,
  /^\s*Verdict:\s*Not supported\b/im,
];

export function checkResponseCompleteness(responseText: string): ResponseCompletenessCheck {
  const clean = responseText.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
  if (clean.length < 15) {
    return { complete: false, leakedInternalDiagnostic: false, reason: "Response body is empty or truncated." };
  }
  for (const re of INTERNAL_LEAK_PATTERNS) {
    if (re.test(clean)) {
      return {
        complete: false,
        leakedInternalDiagnostic: true,
        reason: "Internal verification/drafting diagnostic leaked into user-facing response.",
      };
    }
  }
  return { complete: true, leakedInternalDiagnostic: false };
}

/**
 * Strips any accidental internal diagnostic line before delivery while preserving the genuine answer.
 */
export function sanitizeLeakedInternalDiagnostics(responseText: string, fallbackText?: string): string {
  const check = checkResponseCompleteness(responseText);
  if (check.complete) return responseText;
  if (check.leakedInternalDiagnostic && fallbackText && fallbackText.trim().length >= 20) {
    return fallbackText.trim();
  }
  return responseText
    .replace(/^Not in the record\.\s*[^\n]*\n*/gim, "")
    .replace(/Draft mentions[^.\n]*absent from notes\.?/gi, "")
    .trim();
}
