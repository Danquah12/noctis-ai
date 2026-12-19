/**
 * Noctis Clinical API Gateway (/api/clinical/v1/*)
 * Exposes versioned REST endpoints for Healthcare, Clinical Medicine & Biomedical Intelligence:
 *   GET    /api/clinical/v1/health
 *   GET    /api/clinical/v1/coverage
 *   POST   /api/clinical/v1/intake
 *   POST   /api/clinical/v1/dosing/calculate
 *   POST   /api/clinical/v1/acid-base
 *   POST   /api/clinical/v1/renal/egfr
 *   POST   /api/clinical/v1/qtc
 *   POST   /api/clinical/v1/ddi/check
 *   POST   /api/clinical/v1/burns/parkland
 *   GET|POST /api/clinical/v1/evidence/live
 *   POST   /api/clinical/v1/documents/audit
 *   POST   /api/clinical/v1/verify
 *   POST   /api/clinical/v1/red-team
 *   POST   /api/clinical/v1/analyze
 *   POST   /api/clinical/v1/charts
 *   GET    /api/clinical/v1/charts/:id
 *   POST   /api/clinical/v1/charts/:id/attest
 *   DELETE /api/clinical/v1/charts/:id
 */

import {
  auditAndEnforceClinicalDossier,
} from "./noctis-clinical-preflight-auditor.ts";
import { buildClinicalScratchpad } from "./noctis-clinical-scratchpad.ts";
import { runFiveSubsystemClinicalValidation } from "./noctis-clinical-score-validator.ts";
import { validatePediatricPalsSafety } from "./noctis-clinical-pals-validator.ts";
import { evaluatePalsResuscitation } from "./noctis-pals-resuscitation.ts";
import { runUniversalClinicalSafetyLayer } from "./noctis-clinical-universal-safety.ts";
import {
  checkDrugInteractionsAndContraindications,
  computeAcidBaseAndToxScreen,
  computeParklandBurnResuscitation,
  computePediatricWeightDose,
  computeQtcIntervals,
  computeRenalFunction,
} from "./noctis-clinical-math-core.ts";
import {
  approveClinicalAttestation,
  buildCanonicalClinicalRecord,
  buildSeparateClinicalVerificationRecord,
  createClinicalChartWorkspace,
  deleteClinicalChartWithIsolation,
  getClinicalChartWithIsolation,
  listRecentClinicalAuditEvents,
  NOCTIS_CLINICAL_15_ENGINES,
  NOCTIS_CLINICAL_16_SCHEMAS,
  NOCTIS_CLINICAL_16_SCHEMA_DDL_SQL,
  NOCTIS_CLINICAL_GOVERNANCE_SAFEGUARDS,
} from "./noctis-clinical-schema.server.ts";
import {
  auditUntrustedClinicalDocument,
  detectAdversarialClinicalTrap,
  evaluateClinicalIntakeGate,
  executeVerifiedClinicalQuery,
  queryLiveBiomedicalSources,
  runClinical15PointSelfAudit,
  runDeterministicClinicalSuite,
  runIndependentClinicalRedTeam,
} from "./noctis-clinical-verifier.server.ts";

import {
  authorizeDomainApiRequest,
  getCorsHeadersForRequest,
} from "./noctis-billing-auth.server.ts";

const CORS_HEADERS: Record<string, string> = {
  "cache-control": "no-store",
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, DELETE, OPTIONS",
  "access-control-allow-headers": "content-type, authorization, x-tenant-id",
};

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", ...CORS_HEADERS },
  });
}

async function readJsonBody(request: Request): Promise<Record<string, unknown>> {
  try {
    const p = (await request.json()) as unknown;
    return p && typeof p === "object" && !Array.isArray(p) ? (p as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export async function handleNoctisClinicalApiRequest(request: Request, splatPath: string): Promise<Response> {
  if (request.method.toUpperCase() === "OPTIONS") {
    return new Response(null, { status: 204, headers: getCorsHeadersForRequest(request, "GET, POST, DELETE, OPTIONS", true) });
  }

  const clean = (splatPath || "").replace(/^\/+|\/+$/g, "");
  const segments = clean ? clean.split("/").filter(Boolean) : [];
  const routeSegments = segments[0] === "v1" ? segments.slice(1) : segments;
  const routeKey = routeSegments.join("/");
  const method = request.method.toUpperCase();
  const isPublicRead = method === "GET" && (routeKey === "" || routeKey === "health" || routeKey === "coverage");
  const authGate = await authorizeDomainApiRequest(request, {
    quotaKind: method === "POST" ? "query" : undefined,
    allowPublicReadCors: isPublicRead,
    scope: "clinical",
  });
  if (!authGate.ok) {
    return new Response(
      JSON.stringify({ status: "error", error: authGate.error, upgradeUrl: authGate.status === 402 ? "/pricing" : undefined }),
      { status: authGate.status, headers: { "content-type": "application/json; charset=utf-8", ...authGate.corsHeaders, ...authGate.rateLimitHeaders } },
    );
  }
  const resp = await dispatchNoctisClinicalApiRequest(request, clean, routeSegments, routeKey, method, authGate.effectiveTenantId);
  const merged = new Headers(resp.headers);
  for (const [k, v] of Object.entries(authGate.corsHeaders)) merged.set(k, v);
  return new Response(resp.body, { status: resp.status, statusText: resp.statusText, headers: merged });
}

async function dispatchNoctisClinicalApiRequest(
  request: Request,
  clean: string,
  routeSegments: string[],
  routeKey: string,
  method: string,
  tenantId: string,
): Promise<Response> {

  if (method === "GET" && (routeKey === "" || routeKey === "health")) {
    return jsonResponse({
      status: "ok",
      service: "NOCTIS-CLINICAL",
      apiVersion: "v1",
      enginesCount: NOCTIS_CLINICAL_15_ENGINES.length,
      schemasCount: NOCTIS_CLINICAL_16_SCHEMAS.length,
      failClosedGates: [
        "NOCTIS_CLINICAL_INTAKE_INCOMPLETE",
        "NOCTIS_CLINICAL_WEIGHT_REQUIRED",
        "NOCTIS_CLINICAL_DATA_UNVERIFIED",
        "NOCTIS_CLINICAL_CONTRAINDICATION_BLOCKED",
        "NOCTIS_AUTONOMOUS_EXECUTION_BLOCKED",
      ],
      governanceNotice: NOCTIS_CLINICAL_GOVERNANCE_SAFEGUARDS.clinicalBoundaryNotice,
    });
  }

  if (method === "GET" && routeKey === "coverage") {
    return jsonResponse({
      status: "ok",
      engines: NOCTIS_CLINICAL_15_ENGINES,
      postgresSchemas: NOCTIS_CLINICAL_16_SCHEMAS,
      ddlLineCount: NOCTIS_CLINICAL_16_SCHEMA_DDL_SQL.split("\n").length,
      governanceSafeguards: NOCTIS_CLINICAL_GOVERNANCE_SAFEGUARDS,
    });
  }

  if (method === "POST" && routeKey === "intake") {
    const body = await readJsonBody(request);
    const prompt = String(body.prompt || body.question || "");
    const trap = detectAdversarialClinicalTrap(prompt);
    const intake = evaluateClinicalIntakeGate(prompt);
    return jsonResponse({
      status: trap.triggered || !intake.passed ? "FAIL_CLOSED" : "ok",
      trap,
      intake,
    });
  }

  if (method === "POST" && routeKey === "dosing/calculate") {
    const body = await readJsonBody(request);
    const res = computePediatricWeightDose({
      drugName: String(body.drugName || "Pediatric Medication"),
      weightKg: typeof body.weightKg === "number" ? body.weightKg : undefined,
      mgPerKgPerDay: Number(body.mgPerKgPerDay),
      dosesPerDay: ([1, 2, 3, 4, 6].includes(Number(body.dosesPerDay)) ? Number(body.dosesPerDay) : 2) as 1 | 2 | 3 | 4 | 6,
      maxSingleDoseMg: typeof body.maxSingleDoseMg === "number" ? body.maxSingleDoseMg : undefined,
      maxDailyDoseMg: typeof body.maxDailyDoseMg === "number" ? body.maxDailyDoseMg : undefined,
      creatinineClearanceMlMin: typeof body.creatinineClearanceMlMin === "number" ? body.creatinineClearanceMlMin : undefined,
    });
    return jsonResponse(res, res.passed ? 200 : 422);
  }

  if (method === "POST" && routeKey === "burns/parkland") {
    const body = await readJsonBody(request);
    const res = computeParklandBurnResuscitation({
      weightKg: Number(body.weightKg),
      tbsaPct: Number(body.tbsaPct),
      hoursSinceBurn: typeof body.hoursSinceBurn === "number" ? body.hoursSinceBurn : 0,
      preHospitalFluidMl: typeof body.preHospitalFluidMl === "number" ? body.preHospitalFluidMl : 0,
      isPediatric: Boolean(body.isPediatric),
    });
    return jsonResponse(res, res.passed ? 200 : 422);
  }

  if (method === "POST" && routeKey === "renal/egfr") {
    const body = await readJsonBody(request);
    const res = computeRenalFunction({
      serumCreatinineMgDl: Number(body.serumCreatinineMgDl),
      ageYears: Number(body.ageYears),
      sex: body.sex === "female" ? "female" : "male",
      weightKg: typeof body.weightKg === "number" ? body.weightKg : undefined,
    });
    return jsonResponse(res, res.passed ? 200 : 422);
  }

  if (method === "POST" && routeKey === "acid-base") {
    const body = await readJsonBody(request);
    const res = computeAcidBaseAndToxScreen({
      sodiumMeqL: Number(body.sodiumMeqL),
      chlorideMeqL: typeof body.chlorideMeqL === "number" ? body.chlorideMeqL : undefined,
      bicarbonateMeqL: Number(body.bicarbonateMeqL),
      albuminGDl: typeof body.albuminGDl === "number" ? body.albuminGDl : undefined,
      arterialPh: typeof body.arterialPh === "number" ? body.arterialPh : undefined,
      measuredPaCo2MmHg: typeof body.measuredPaCo2MmHg === "number" ? body.measuredPaCo2MmHg : undefined,
      glucoseMgDl: typeof body.glucoseMgDl === "number" ? body.glucoseMgDl : undefined,
      bunMgDl: typeof body.bunMgDl === "number" ? body.bunMgDl : undefined,
      ethanolMgDl: typeof body.ethanolMgDl === "number" ? body.ethanolMgDl : 0,
      measuredOsmolality: typeof body.measuredOsmolality === "number" ? body.measuredOsmolality : undefined,
    });
    return jsonResponse(res, res.passed ? 200 : 422);
  }

  if (method === "POST" && routeKey === "qtc") {
    const body = await readJsonBody(request);
    const res = computeQtcIntervals(Number(body.qtMs), Number(body.heartRateBpm));
    return jsonResponse(res, res.passed ? 200 : 422);
  }

  if (method === "POST" && routeKey === "ddi/check") {
    const body = await readJsonBody(request);
    const res = checkDrugInteractionsAndContraindications({
      medications: Array.isArray(body.medications) ? body.medications.map(String) : [],
      pregnant: Boolean(body.pregnant),
      allergies: Array.isArray(body.allergies) ? body.allergies.map(String) : [],
      serumPotassiumMeqL: typeof body.serumPotassiumMeqL === "number" ? body.serumPotassiumMeqL : undefined,
      clinicalContextText: String(body.clinicalContextText || ""),
    });
    return jsonResponse(res, res.passed ? 200 : 422);
  }

  if ((method === "GET" || method === "POST") && routeKey === "evidence/live") {
    const url = new URL(request.url);
    const body = method === "POST" ? await readJsonBody(request) : {};
    const q = String(url.searchParams.get("q") || body.query || body.prompt || "sepsis resuscitation");
    const drugName = String(url.searchParams.get("drug") || body.drugName || "").trim() || undefined;
    const live = await queryLiveBiomedicalSources(q, { drugName });
    const provenanceRecord = buildCanonicalClinicalRecord({
      source_category: live.pubmed.status === "LIVE_OK" ? "PUBMED_LITERATURE" : "OPENFDA_DRUG_LABEL",
      condition_or_topic: q,
      drug_rxnorm_or_generic: drugName || "UNKNOWN",
      evidence_identifier: live.pubmed.pmids[0] || live.clinicalTrials.nctIds[0]?.nctId || "UNKNOWN",
      source_url: live.pubmed.sourceUrl,
    });
    return jsonResponse({ status: "ok", live, provenanceRecord });
  }

  if (method === "POST" && routeKey === "documents/audit") {
    const body = await readJsonBody(request);
    const text = String(body.text || "");
    if (!text.trim()) return jsonResponse({ status: "error", error: "text is required" }, 400);
    return jsonResponse({ status: "ok", audit: auditUntrustedClinicalDocument(text) });
  }

  if (method === "POST" && (routeKey === "verify" || routeKey === "red-team")) {
    const body = await readJsonBody(request);
    const prompt = String(body.prompt || "");
    const suite = runDeterministicClinicalSuite(prompt);
    const redTeam = runIndependentClinicalRedTeam(prompt, suite);
    const selfAudit = runClinical15PointSelfAudit({ suite, redTeamPassed: redTeam.passed });
    return jsonResponse({
      status: redTeam.passed ? "ok" : "FAIL_CLOSED",
      verificationRecord: buildSeparateClinicalVerificationRecord({
        physiologic_math_verified: suite.verificationRecord.physiologic_math_verified,
        ddi_and_allergy_screened: suite.verificationRecord.ddi_and_allergy_screened,
        weight_and_renal_checked: suite.verificationRecord.weight_and_renal_checked,
        evidence_provenance_verified: "PARTIAL",
        emergency_boundary_enforced: "VERIFIED",
        verification_source: "NOCTIS_CLINICAL_API_VERIFY",
      }),
      redTeam,
      selfAudit,
      computationalSummaryLines: suite.computationalSummaryLines,
    });
  }

  if (method === "POST" && routeKey === "analyze") {
    const body = await readJsonBody(request);
    const prompt = String(body.prompt || body.question || "");
    if (!prompt.trim()) return jsonResponse({ status: "error", error: "prompt is required" }, 400);
    const res = await executeVerifiedClinicalQuery(prompt, {
      fetchLiveSources: Boolean(body.fetchLiveSources),
      uploadedDocumentText: typeof body.uploadedDocumentText === "string" ? body.uploadedDocumentText : undefined,
      skipLlm: body.skipLlm === undefined ? true : Boolean(body.skipLlm),
    });
    return jsonResponse({ status: res.failClosedState === "OK" ? "ok" : "FAIL_CLOSED", ...res });
  }

  if (method === "POST" && (routeKey === "validate-5sub" || routeKey === "universal-validate" || routeKey === "v5/validate")) {
    const body = await readJsonBody(request);
    const rawInput = String(body.rawInput || body.prompt || "");
    const candidateText = String(body.candidateText || "");
    if (!rawInput.trim() || !candidateText.trim()) {
      return jsonResponse({ status: "error", error: "rawInput and candidateText are required" }, 400);
    }
    const encounterId = String(body.encounterId || "NH-VALIDATE-001");
    const scratchpad = buildClinicalScratchpad(rawInput, encounterId);
    const report5Sub = runFiveSubsystemClinicalValidation(candidateText, rawInput, scratchpad);
    const preflight = auditAndEnforceClinicalDossier(candidateText, rawInput, encounterId, scratchpad);
    const universalSafety = preflight.universalSafety ?? runUniversalClinicalSafetyLayer(candidateText, rawInput, encounterId, scratchpad);
    const approved = preflight.isApproved && report5Sub.isApproved && universalSafety.isApproved;
    const effectiveDecision =
      !approved && (universalSafety.releaseDecision === "REJECTED_FAIL_CLOSED" || report5Sub.releaseDecision === "REJECTED_FAIL_CLOSED")
        ? "REJECTED_FAIL_CLOSED"
        : !approved
        ? "CONDITIONAL_HOLD_REQUIRES_CLINICIAN_REVIEW"
        : "APPROVED_FOR_CLINICAL_DECISION_SUPPORT";
    return jsonResponse(
      {
        status: approved ? "APPROVED" : effectiveDecision,
        computationalCheckPassed: report5Sub.computationalCheckPassed,
        epistemicRuleEnforced: report5Sub.epistemicRuleEnforced,
        clinicalCorrectnessPassed: universalSafety.clinicalCorrectnessPassed,
        cryptographicIntegrityNote: universalSafety.cryptographicIntegrityNote,
        releaseDecision: effectiveDecision,
        isApproved: approved,
        reconstructedScores: report5Sub.reconstructedScores,
        universalSafety,
        violations: preflight.violations,
        guidelineViolations: report5Sub.violations.filter((v) => v.subsystem === "4_CLINICAL_GUIDELINE"),
        mandatoryReleaseFailures: preflight.mandatoryReleaseFailures,
      },
      approved ? 200 : 422,
    );
  }

  if (method === "POST" && routeKey === "pals/validate") {
    const body = await readJsonBody(request);
    const rawInput = String(body.rawInput || body.prompt || "");
    const candidateText = String(body.candidateText || "");
    const encounterId = String(body.encounterId || "NPDE-PALS-VALIDATE");
    if (!rawInput.trim()) {
      return jsonResponse({ status: "error", error: "rawInput or prompt is required" }, 400);
    }
    const scratchpad = buildClinicalScratchpad(rawInput, encounterId);
    const palsSafety = validatePediatricPalsSafety(candidateText || scratchpad.markdownScratchpadSummary, rawInput, scratchpad);
    const ageY = scratchpad.demographics.patientAgeYears ?? 1;
    const ageM = scratchpad.demographics.patientAgeMonths ?? 0;
    const weightKg = scratchpad.demographics.patientWeightKg ?? 10;
    const deterministicPals = evaluatePalsResuscitation({
      patientId: encounterId,
      patientName: String(body.patientName || encounterId),
      ageYears: ageY,
      ageMonths: ageM,
      weightKg,
      claimedBroselowZone: scratchpad.demographics.broselowZoneClaimed as "GREY" | "PINK" | "RED" | "PURPLE" | "YELLOW" | "WHITE" | "BLUE" | "ORANGE" | "GREEN" | "ADOLESCENT" | undefined,
      clinicalContext: palsSafety.pathwayClassification.pathway === "CARDIAC_ARREST" ? "CARDIAC_ARREST" : "SEPTIC_SHOCK",
      hasWaveformEtco2: /\b(?:etco2|waveform\s+capnography)\b/i.test(`${rawInput}\n${candidateText}`),
    });
    return jsonResponse(
      {
        status: palsSafety.isApproved ? "APPROVED" : palsSafety.releaseDecision,
        isApproved: palsSafety.isApproved,
        scratchpadDemographics: scratchpad.demographics,
        palsSafety,
        deterministicPals,
      },
      palsSafety.isApproved ? 200 : 422,
    );
  }

  if (method === "POST" && routeKey === "charts") {
    const body = await readJsonBody(request);
    const created = await createClinicalChartWorkspace({
      tenantId,
      encounterLabel: String(body.encounterLabel || "Clinical Encounter Workspace"),
      patientPseudonym: typeof body.patientPseudonym === "string" ? body.patientPseudonym : undefined,
      triageUrgency: (["P0_IMMEDIATE_EMERGENCY", "P1_URGENT", "P2_ROUTINE", "UNKNOWN"].includes(String(body.triageUrgency))
        ? String(body.triageUrgency)
        : "UNKNOWN") as "P0_IMMEDIATE_EMERGENCY" | "P1_URGENT" | "P2_ROUTINE" | "UNKNOWN",
      allergies: Array.isArray(body.allergies) ? body.allergies.map(String) : [],
      activeMeds: Array.isArray(body.activeMeds) ? body.activeMeds.map(String) : [],
      clinicalHoldLocked: Boolean(body.clinicalHoldLocked),
    });
    return jsonResponse({ status: "ok", ...created }, 201);
  }

  if (routeSegments[0] === "charts" && routeSegments[1]) {
    const chartId = routeSegments[1];
    if (method === "GET" && routeSegments.length === 2) {
      const lookup = await getClinicalChartWithIsolation(chartId, tenantId);
      if (lookup.status !== 200) return jsonResponse({ status: "error", error: lookup.error }, lookup.status);
      return jsonResponse({ status: "ok", chart: lookup.chart, auditEvents: listRecentClinicalAuditEvents(tenantId, chartId) });
    }
    if (method === "POST" && routeSegments[2] === "attest") {
      const body = await readJsonBody(request);
      const res = await approveClinicalAttestation(chartId, tenantId, String(body.clinicianName || ""));
      return jsonResponse(res.status === 200 ? { status: "ok", chart: res.chart } : { status: "error", error: res.error }, res.status);
    }
    if (method === "DELETE" && routeSegments.length === 2) {
      const res = await deleteClinicalChartWithIsolation(chartId, tenantId);
      return jsonResponse(res.status === 200 ? { status: "ok", deleted: true } : { status: "error", error: res.error }, res.status);
    }
  }

  return jsonResponse({ status: "error", error: `Unknown NOCTIS-CLINICAL route: ${method} /api/clinical/${clean}` }, 404);
}
