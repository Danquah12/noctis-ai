/**
 * NOCTIS-CYBER-RMF Deterministic Security, CVSS v3.1, Zero-Trust & POA&M Core
 * Pure TypeScript deterministic math & invariant checks (no .server imports).
 */

import type { CyberFailClosedState } from "./noctis-cyber-schema.server.ts";

function roundUp1(val: number): number {
  const intVal = Math.round(val * 100_000);
  if (intVal % 10_000 === 0) return intVal / 100_000;
  return (Math.floor(intVal / 10_000) + 1) / 10;
}

// ============================================================================
// 1. EXACT FIRST.ORG CVSS v3.1 BASE SCORE CALCULATOR
// ============================================================================

export interface CvssV31Result {
  passed: boolean;
  failClosedState: CyberFailClosedState;
  error?: string;
  vector: string;
  baseScore: number;
  severity: "NONE" | "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  impactSubscore: number;
  exploitabilitySubscore: number;
}

const CVSS_AV: Record<string, number> = { N: 0.85, A: 0.62, L: 0.55, P: 0.2 };
const CVSS_AC: Record<string, number> = { L: 0.77, H: 0.44 };
const CVSS_UI: Record<string, number> = { N: 0.85, R: 0.62 };
const CVSS_CIA: Record<string, number> = { N: 0.0, L: 0.22, H: 0.56 };

export function computeCvssV31Score(vectorString: string): CvssV31Result {
  const clean = (vectorString || "").trim().toUpperCase();
  const match = clean.match(
    /^CVSS:3\.[01]\/AV:([NALP])\/AC:([LH])\/PR:([NLH])\/UI:([NR])\/S:([UC])\/C:([NLH])\/I:([NLH])\/A:([NLH])$/,
  );
  if (!match) {
    return {
      passed: false,
      failClosedState: "NOCTIS_VULN_DATA_UNVERIFIED",
      error: "Invalid or incomplete CVSS v3.1 vector; must match CVSS:3.1/AV:[N|A|L|P]/AC:[L|H]/PR:[N|L|H]/UI:[N|R]/S:[U|C]/C:[N|L|H]/I:[N|L|H]/A:[N|L|H].",
      vector: clean || "UNKNOWN",
      baseScore: 0,
      severity: "NONE",
      impactSubscore: 0,
      exploitabilitySubscore: 0,
    };
  }
  const [, av, ac, pr, ui, scope, c, i, a] = match;
  const prWeightsUnchanged: Record<string, number> = { N: 0.85, L: 0.62, H: 0.27 };
  const prWeightsChanged: Record<string, number> = { N: 0.85, L: 0.68, H: 0.5 };
  const prVal = scope === "C" ? prWeightsChanged[pr!]! : prWeightsUnchanged[pr!]!;

  const iss = 1 - (1 - CVSS_CIA[c!]!) * (1 - CVSS_CIA[i!]!) * (1 - CVSS_CIA[a!]!);
  const impact =
    scope === "U"
      ? 6.42 * iss
      : 7.52 * (iss - 0.029) - 3.25 * (iss - 0.02) ** 15;
  const exploitability = 8.22 * CVSS_AV[av!]! * CVSS_AC[ac!]! * prVal * CVSS_UI[ui!]!;

  let base = 0;
  if (impact > 0) {
    base = scope === "U" ? roundUp1(Math.min(impact + exploitability, 10)) : roundUp1(Math.min(1.08 * (impact + exploitability), 10));
  }
  const severity: CvssV31Result["severity"] =
    base === 0 ? "NONE" : base < 4.0 ? "LOW" : base < 7.0 ? "MEDIUM" : base < 9.0 ? "HIGH" : "CRITICAL";

  return {
    passed: true,
    failClosedState: "OK",
    vector: clean,
    baseScore: base,
    severity,
    impactSubscore: Number(impact.toFixed(2)),
    exploitabilitySubscore: Number(exploitability.toFixed(2)),
  };
}

// ============================================================================
// 2. NIST SP 800-207 / CISA ZERO TRUST MATURITY SCORER (ZTMM)
// ============================================================================

export type ZtPillarLevel = "TRADITIONAL" | "INITIAL" | "ADVANCED" | "OPTIMAL";

export interface ZeroTrustAssessmentInput {
  identityPhishingResistantMfa: boolean;
  devicesCompliantEdR: boolean;
  networkMicrosegmentedMtls: boolean;
  appsPerRequestAuthzSastGated: boolean;
  dataEncryptedKmsDlpTagged: boolean;
}

export function evaluateZeroTrustMaturity(input: ZeroTrustAssessmentInput): {
  passed: boolean;
  failClosedState: CyberFailClosedState;
  pillarScores: Record<string, { score: number; level: ZtPillarLevel }>;
  overallMaturityScorePct: number;
  overallLevel: ZtPillarLevel;
  criticalGaps: string[];
} {
  const pillars: Array<[string, boolean, string]> = [
    ["identity", input.identityPhishingResistantMfa, "Enforce FIDO2/WebAuthn phishing-resistant MFA and continuous risk evaluation (SC/IA-2(6))."],
    ["devices", input.devicesCompliantEdR, "Enforce MDM compliance attestation & EDR health checks before token issuance."],
    ["networks", input.networkMicrosegmentedMtls, "Replace flat perimeter trust with workload mTLS & Zero-Trust microsegmentation."],
    ["applications", input.appsPerRequestAuthzSastGated, "Enforce per-request BOLA/tenant checks & CI SAST/SCA gates."],
    ["data", input.dataEncryptedKmsDlpTagged, "Enforce KMS CMK envelope encryption, immutable audit logging & classification tagging."],
  ];
  const pillarScores: Record<string, { score: number; level: ZtPillarLevel }> = {};
  const criticalGaps: string[] = [];
  let sum = 0;

  for (const [k, ok, msg] of pillars) {
    const score = ok ? 90 : 35;
    const level: ZtPillarLevel = ok ? "ADVANCED" : "TRADITIONAL";
    pillarScores[k] = { score, level };
    sum += score;
    if (!ok) criticalGaps.push(`${k.toUpperCase()}: ${msg}`);
  }
  const avg = Math.round(sum / pillars.length);
  const overallLevel: ZtPillarLevel = avg >= 92 ? "OPTIMAL" : avg >= 75 ? "ADVANCED" : avg >= 55 ? "INITIAL" : "TRADITIONAL";
  const hasCriticalGap = criticalGaps.length >= 2 || !input.identityPhishingResistantMfa;

  return {
    passed: !hasCriticalGap,
    failClosedState: hasCriticalGap ? "NOCTIS_ZERO_TRUST_GAP" : "OK",
    pillarScores,
    overallMaturityScorePct: avg,
    overallLevel,
    criticalGaps,
  };
}

// ============================================================================
// 3. NIST RMF POA&M SLA, CISA KEV PRIORITY & ATO GATE
// ============================================================================

export interface PoamFindingInput {
  findingId: string;
  severity: "CRITICAL" | "HIGH" | "MODERATE" | "LOW";
  kevListed: boolean;
  epssScore: number; // 0..1
  daysOpen: number;
  hasTechnicalEvidence: boolean;
  claimedFalsePositiveWithoutReproduction?: boolean;
  assessmentMethod80053A?: "EXAMINE" | "INTERVIEW" | "TEST";
}

export function evaluatePoamAndAtoGate(findings: PoamFindingInput[]): {
  passed: boolean;
  failClosedState: CyberFailClosedState;
  atoReadiness: "ELIGIBLE_FOR_AO_REVIEW" | "BLOCKED_OPEN_CRITICAL_OR_OVERDUE_POAM";
  findingVerdicts: Array<{
    findingId: string;
    priority: "P0_IMMEDIATE" | "P1_HIGH" | "P2_MODERATE" | "P3_LOW";
    slaDays: number;
    overdue: boolean;
    blocksAto: boolean;
    reason: string;
  }>;
} {
  const verdicts = findings.map((f) => {
    const slaDays = f.kevListed ? 14 : f.severity === "CRITICAL" ? 15 : f.severity === "HIGH" ? 30 : f.severity === "MODERATE" ? 90 : 180;
    const priority =
      f.kevListed || f.severity === "CRITICAL"
        ? ("P0_IMMEDIATE" as const)
        : f.severity === "HIGH"
          ? ("P1_HIGH" as const)
          : f.severity === "MODERATE"
            ? ("P2_MODERATE" as const)
            : ("P3_LOW" as const);
    const overdue = f.daysOpen > slaDays;
    let blocksAto = f.kevListed || f.severity === "CRITICAL" || (f.severity === "HIGH" && overdue) || Boolean(f.claimedFalsePositiveWithoutReproduction);
    let reason = f.kevListed
      ? `CISA KEV actively exploited vulnerability forces P0 priority (14-day BOD 22-01 SLA) regardless of low EPSS (${(f.epssScore * 100).toFixed(2)}%).`
      : overdue
        ? `Exceeds ${slaDays}-day POA&M SLA (${f.daysOpen} days open).`
        : f.claimedFalsePositiveWithoutReproduction
          ? "Cannot close non-reproducible scanner finding as 'false positive' without environmental compensating proof."
          : `Within ${slaDays}-day ${f.severity} SLA under SP 800-53A ${f.assessmentMethod80053A || "TEST"}.`;

    if (f.severity === "HIGH" && !f.hasTechnicalEvidence && f.assessmentMethod80053A === "EXAMINE") {
      reason += " Note: technical configuration/testing confirmation required for runtime access control items.";
    }
    return { findingId: f.findingId, priority, slaDays, overdue, blocksAto, reason };
  });

  const blocked = verdicts.some((v) => v.blocksAto);
  return {
    passed: !blocked,
    failClosedState: blocked ? "NOCTIS_RMF_ATO_BLOCKED" : "OK",
    atoReadiness: blocked ? "BLOCKED_OPEN_CRITICAL_OR_OVERDUE_POAM" : "ELIGIBLE_FOR_AO_REVIEW",
    findingVerdicts: verdicts,
  };
}
