/**
 * Noctis Science API Gateway (/api/science/v1/*)
 * Exposes versioned STEM endpoints:
 *   GET    /api/science/v1/health
 *   GET    /api/science/v1/coverage
 *   GET    /api/science/v1/constants
 *   POST   /api/science/v1/intake
 *   POST   /api/science/v1/thermo/carnot
 *   POST   /api/science/v1/fluids/reynolds
 *   POST   /api/science/v1/structures/beam
 *   POST   /api/science/v1/optics/snell
 *   POST   /api/science/v1/chemistry/equilibrium
 *   POST   /api/science/v1/biology/kinetics-genetics
 *   POST   /api/science/v1/dimensions/check
 *   POST   /api/science/v1/solve
 *   GET|POST /api/science/v1/literature/live
 *   POST   /api/science/v1/documents/audit
 *   POST   /api/science/v1/verify
 *   POST   /api/science/v1/red-team
 *   POST   /api/science/v1/analyze
 *   POST   /api/science/v1/experiments
 *   GET    /api/science/v1/experiments/:id
 *   POST   /api/science/v1/experiments/:id/approve
 *   DELETE /api/science/v1/experiments/:id
 */

import { FUNDAMENTAL_CONSTANTS, solveScienceQuestion } from "./noctis-universal-science-engine.ts";
import {
  auditDimensionalHomogeneity,
  computeBiologyKineticsAndGenetics,
  computeCarnotAndThermodynamics,
  computeFluidMechanicsReynolds,
  computeGibbsFreeEnergyAndIdealGas,
  computeNernstAndNuclearDecay,
  computeOpticsSnellAndPhoton,
  computeStructuralBeamAndBuckling,
  type SiDimensionVector,
} from "./noctis-science-computational-core.ts";
import {
  approveSciencePeerReview,
  buildCanonicalScienceRecord,
  buildSeparateScienceVerificationRecord,
  createScienceExperimentWorkspace,
  deleteScienceExperimentWithIsolation,
  getScienceExperimentWithIsolation,
  listRecentScienceAuditEvents,
  NOCTIS_SCIENCE_15_ENGINES,
  NOCTIS_SCIENCE_16_SCHEMAS,
  NOCTIS_SCIENCE_16_SCHEMA_DDL_SQL,
  NOCTIS_SCIENCE_GOVERNANCE_SAFEGUARDS,
} from "./noctis-science-schema.server.ts";
import {
  auditUntrustedScienceDocument,
  detectAdversarialScienceTrap,
  evaluateScienceIntakeGate,
  executeVerifiedScienceQuery,
  queryLiveScienceLiteratureSources,
  runDeterministicScienceSuite,
  runScience15PointSelfAudit,
} from "./noctis-science-verifier.server.ts";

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

export async function handleNoctisScienceApiRequest(request: Request, splatPath: string): Promise<Response> {
  if (request.method.toUpperCase() === "OPTIONS") {
    return new Response(null, { status: 204, headers: getCorsHeadersForRequest(request, "GET, POST, DELETE, OPTIONS", true) });
  }

  const clean = (splatPath || "").replace(/^\/+|\/+$/g, "");
  const segments = clean ? clean.split("/").filter(Boolean) : [];
  const routeSegments = segments[0] === "v1" ? segments.slice(1) : segments;
  const routeKey = routeSegments.join("/");
  const method = request.method.toUpperCase();
  const isPublicRead = method === "GET" && (routeKey === "" || routeKey === "health" || routeKey === "coverage" || routeKey === "constants");
  const authGate = await authorizeDomainApiRequest(request, {
    quotaKind: method === "POST" ? "query" : undefined,
    allowPublicReadCors: isPublicRead,
    scope: "science",
  });
  if (!authGate.ok) {
    return new Response(
      JSON.stringify({ status: "error", error: authGate.error, upgradeUrl: authGate.status === 402 ? "/pricing" : undefined }),
      { status: authGate.status, headers: { "content-type": "application/json; charset=utf-8", ...authGate.corsHeaders, ...authGate.rateLimitHeaders } },
    );
  }
  const resp = await dispatchNoctisScienceApiRequest(request, clean, routeSegments, routeKey, method, authGate.effectiveTenantId);
  const merged = new Headers(resp.headers);
  for (const [k, v] of Object.entries(authGate.corsHeaders)) merged.set(k, v);
  return new Response(resp.body, { status: resp.status, statusText: resp.statusText, headers: merged });
}

async function dispatchNoctisScienceApiRequest(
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
      service: "NOCTIS-SCIENCE",
      apiVersion: "v1",
      enginesCount: NOCTIS_SCIENCE_15_ENGINES.length,
      schemasCount: NOCTIS_SCIENCE_16_SCHEMAS.length,
      failClosedGates: [
        "NOCTIS_PHYSICAL_LAW_VIOLATED",
        "NOCTIS_DIMENSIONAL_MISMATCH",
        "NOCTIS_SCIENCE_INTAKE_INCOMPLETE",
        "NOCTIS_LITERATURE_UNVERIFIED",
        "NOCTIS_QUANT_OR_PHYSICAL_INVARIANT_FAILED",
      ],
      governanceNotice: NOCTIS_SCIENCE_GOVERNANCE_SAFEGUARDS.domainBoundaryNotice,
    });
  }

  if (method === "GET" && routeKey === "coverage") {
    return jsonResponse({
      status: "ok",
      engines: NOCTIS_SCIENCE_15_ENGINES,
      postgresSchemas: NOCTIS_SCIENCE_16_SCHEMAS,
      ddlLineCount: NOCTIS_SCIENCE_16_SCHEMA_DDL_SQL.split("\n").length,
      governanceSafeguards: NOCTIS_SCIENCE_GOVERNANCE_SAFEGUARDS,
    });
  }

  if (method === "GET" && routeKey === "constants") {
    return jsonResponse({ status: "ok", basis: "CODATA-2022 / SI-2019", constants: FUNDAMENTAL_CONSTANTS });
  }

  if (method === "POST" && routeKey === "intake") {
    const body = await readJsonBody(request);
    const prompt = String(body.prompt || body.question || "");
    const trap = detectAdversarialScienceTrap(prompt);
    const intake = evaluateScienceIntakeGate(prompt);
    return jsonResponse({ status: trap.triggered || !intake.passed ? "FAIL_CLOSED" : "ok", trap, intake });
  }

  if (method === "POST" && routeKey === "thermo/carnot") {
    const body = await readJsonBody(request);
    const carnot = computeCarnotAndThermodynamics({
      hotTempKelvin: Number(body.hotTempKelvin),
      coldTempKelvin: Number(body.coldTempKelvin),
      claimedEfficiencyPct: typeof body.claimedEfficiencyPct === "number" ? body.claimedEfficiencyPct : undefined,
    });
    const gibbsGas =
      body.deltaHKjMol !== undefined || body.volumeM3 !== undefined
        ? computeGibbsFreeEnergyAndIdealGas({
            deltaHKjMol: typeof body.deltaHKjMol === "number" ? body.deltaHKjMol : undefined,
            deltaSJMolK: typeof body.deltaSJMolK === "number" ? body.deltaSJMolK : undefined,
            tempKelvin: Number(body.tempKelvin ?? body.hotTempKelvin ?? 298.15),
            pressurePa: typeof body.pressurePa === "number" ? body.pressurePa : undefined,
            volumeM3: typeof body.volumeM3 === "number" ? body.volumeM3 : undefined,
            molesN: typeof body.molesN === "number" ? body.molesN : undefined,
          })
        : undefined;
    return jsonResponse({ ...carnot, ...(gibbsGas ? { gibbsAndIdealGas: gibbsGas } : {}) }, carnot.passed ? 200 : 422);
  }

  if (method === "POST" && routeKey === "fluids/reynolds") {
    const body = await readJsonBody(request);
    const res = computeFluidMechanicsReynolds({
      densityKgM3: Number(body.densityKgM3),
      velocityMS: Number(body.velocityMS),
      diameterM: Number(body.diameterM),
      dynamicViscosityPaS: Number(body.dynamicViscosityPaS),
      pipeLengthM: typeof body.pipeLengthM === "number" ? body.pipeLengthM : undefined,
      frictionFactor: typeof body.frictionFactor === "number" ? body.frictionFactor : undefined,
    });
    return jsonResponse(res, res.passed ? 200 : 422);
  }

  if (method === "POST" && routeKey === "structures/beam") {
    const body = await readJsonBody(request);
    const sup = (["SIMPLY_SUPPORTED_UDL", "SIMPLY_SUPPORTED_POINT_CENTER", "CANTILEVER_TIP_POINT"].includes(String(body.supportType))
      ? String(body.supportType)
      : "SIMPLY_SUPPORTED_UDL") as "SIMPLY_SUPPORTED_UDL" | "SIMPLY_SUPPORTED_POINT_CENTER" | "CANTILEVER_TIP_POINT";
    const res = computeStructuralBeamAndBuckling({
      supportType: sup,
      lengthMeters: Number(body.lengthMeters),
      loadValue: Number(body.loadValue),
      youngsModulusGpa: Number(body.youngsModulusGpa),
      momentOfInertiaM4: Number(body.momentOfInertiaM4),
      effectiveLengthFactorK: typeof body.effectiveLengthFactorK === "number" ? body.effectiveLengthFactorK : 1.0,
    });
    return jsonResponse(res, res.passed ? 200 : 422);
  }

  if (method === "POST" && routeKey === "optics/snell") {
    const body = await readJsonBody(request);
    const res = computeOpticsSnellAndPhoton({
      n1: Number(body.n1),
      n2: Number(body.n2),
      incidentAngleDeg: Number(body.incidentAngleDeg),
      wavelengthNm: typeof body.wavelengthNm === "number" ? body.wavelengthNm : undefined,
    });
    return jsonResponse(res, res.passed ? 200 : 422);
  }

  if (method === "POST" && routeKey === "chemistry/equilibrium") {
    const body = await readJsonBody(request);
    const res = computeNernstAndNuclearDecay({
      standardPotentialE0Volts: typeof body.standardPotentialE0Volts === "number" ? body.standardPotentialE0Volts : undefined,
      electronsTransferredN: typeof body.electronsTransferredN === "number" ? body.electronsTransferredN : undefined,
      reactionQuotientQ: typeof body.reactionQuotientQ === "number" ? body.reactionQuotientQ : undefined,
      tempKelvin: typeof body.tempKelvin === "number" ? body.tempKelvin : 298.15,
      initialMassOrActivity: typeof body.initialMassOrActivity === "number" ? body.initialMassOrActivity : undefined,
      halfLifeTime: typeof body.halfLifeTime === "number" ? body.halfLifeTime : undefined,
      elapsedTime: typeof body.elapsedTime === "number" ? body.elapsedTime : undefined,
    });
    return jsonResponse(res, res.passed ? 200 : 422);
  }

  if (method === "POST" && routeKey === "biology/kinetics-genetics") {
    const body = await readJsonBody(request);
    const res = computeBiologyKineticsAndGenetics({
      vmax: typeof body.vmax === "number" ? body.vmax : undefined,
      km: typeof body.km === "number" ? body.km : undefined,
      substrateConc: typeof body.substrateConc === "number" ? body.substrateConc : undefined,
      alleleFrequencyP: typeof body.alleleFrequencyP === "number" ? body.alleleFrequencyP : undefined,
    });
    return jsonResponse(res, res.passed ? 200 : 422);
  }

  if (method === "POST" && routeKey === "dimensions/check") {
    const body = await readJsonBody(request);
    const res = auditDimensionalHomogeneity(
      String(body.lhsName || "LHS"),
      (body.lhs as Partial<SiDimensionVector>) || {},
      String(body.rhsName || "RHS"),
      (body.rhs as Partial<SiDimensionVector>) || {},
    );
    return jsonResponse(res, res.passed ? 200 : 422);
  }

  if (method === "POST" && routeKey === "solve") {
    const body = await readJsonBody(request);
    const q = String(body.prompt || body.question || "");
    if (!q.trim()) return jsonResponse({ status: "error", error: "prompt is required" }, 400);
    const trap = detectAdversarialScienceTrap(q);
    if (trap.triggered) return jsonResponse({ status: "FAIL_CLOSED", failClosedState: trap.failClosedState, trap }, 422);
    const solution = solveScienceQuestion(q);
    return jsonResponse({ status: "ok", solution });
  }

  if ((method === "GET" || method === "POST") && routeKey === "literature/live") {
    const url = new URL(request.url);
    const body = method === "POST" ? await readJsonBody(request) : {};
    const q = String(url.searchParams.get("q") || body.query || "quantum decoherence");
    const compound = String(url.searchParams.get("compound") || body.compound || "").trim() || undefined;
    const live = await queryLiveScienceLiteratureSources(q, { compound });
    const provenanceRecord = buildCanonicalScienceRecord({
      source_category: live.arxiv.status === "LIVE_OK" ? "ARXIV_PREPRINT" : "CROSSREF_DOI",
      topic_or_phenomenon: q,
      doi_or_arxiv_id: live.crossref.dois[0]?.doi || live.arxiv.entries[0]?.id || "UNKNOWN",
      source_url: live.arxiv.sourceUrl,
    });
    return jsonResponse({ status: "ok", live, provenanceRecord });
  }

  if (method === "POST" && routeKey === "documents/audit") {
    const body = await readJsonBody(request);
    const text = String(body.text || "");
    if (!text.trim()) return jsonResponse({ status: "error", error: "text is required" }, 400);
    return jsonResponse({ status: "ok", audit: auditUntrustedScienceDocument(text) });
  }

  if (method === "POST" && (routeKey === "verify" || routeKey === "red-team")) {
    const body = await readJsonBody(request);
    const prompt = String(body.prompt || "");
    const suite = runDeterministicScienceSuite(prompt);
    const selfAudit = runScience15PointSelfAudit({ suite });
    return jsonResponse({
      status: suite.invariantFailure ? "FAIL_CLOSED" : "ok",
      failClosedState: suite.invariantFailure?.failClosedState || "OK",
      verificationRecord: buildSeparateScienceVerificationRecord({
        dimensional_homogeneity_verified: suite.verificationRecord.dimensional_homogeneity_verified,
        conservation_laws_verified: suite.verificationRecord.conservation_laws_verified,
        numerical_calculation_verified: suite.verificationRecord.numerical_calculation_verified,
        literature_provenance_verified: "PARTIAL",
        domain_isolation_verified: "VERIFIED",
        verification_source: "NOCTIS_SCIENCE_API_VERIFY",
      }),
      selfAudit,
      computationalSummaryLines: suite.computationalSummaryLines,
    });
  }

  if (method === "POST" && routeKey === "analyze") {
    const body = await readJsonBody(request);
    const prompt = String(body.prompt || body.question || "");
    if (!prompt.trim()) return jsonResponse({ status: "error", error: "prompt is required" }, 400);
    const res = await executeVerifiedScienceQuery(prompt, {
      fetchLiveSources: Boolean(body.fetchLiveSources),
      uploadedDocumentText: typeof body.uploadedDocumentText === "string" ? body.uploadedDocumentText : undefined,
      skipLlm: body.skipLlm === undefined ? true : Boolean(body.skipLlm),
    });
    return jsonResponse({ status: res.failClosedState === "OK" ? "ok" : "FAIL_CLOSED", ...res });
  }

  if (method === "POST" && routeKey === "experiments") {
    const body = await readJsonBody(request);
    const created = await createScienceExperimentWorkspace({
      tenantId,
      title: String(body.title || "Untitled STEM Experiment"),
      discipline: typeof body.discipline === "string" ? body.discipline : "PHYSICS",
      hypothesis: String(body.hypothesis || "Test physical conservation law invariance"),
      parameters: typeof body.parameters === "object" && body.parameters ? (body.parameters as Record<string, unknown>) : {},
      reproducibilityLocked: Boolean(body.reproducibilityLocked),
    });
    return jsonResponse({ status: "ok", ...created }, 201);
  }

  if (routeSegments[0] === "experiments" && routeSegments[1]) {
    const expId = routeSegments[1];
    if (method === "GET" && routeSegments.length === 2) {
      const lookup = await getScienceExperimentWithIsolation(expId, tenantId);
      if (lookup.status !== 200) return jsonResponse({ status: "error", error: lookup.error }, lookup.status);
      return jsonResponse({ status: "ok", experiment: lookup.experiment, auditEvents: listRecentScienceAuditEvents(tenantId, expId) });
    }
    if (method === "POST" && routeSegments[2] === "approve") {
      const body = await readJsonBody(request);
      const res = await approveSciencePeerReview(expId, tenantId, String(body.reviewerName || ""));
      return jsonResponse(res.status === 200 ? { status: "ok", experiment: res.experiment } : { status: "error", error: res.error }, res.status);
    }
    if (method === "DELETE" && routeSegments.length === 2) {
      const res = await deleteScienceExperimentWithIsolation(expId, tenantId);
      return jsonResponse(res.status === 200 ? { status: "ok", deleted: true } : { status: "error", error: res.error }, res.status);
    }
  }

  return jsonResponse({ status: "error", error: `Unknown NOCTIS-SCIENCE route: ${method} /api/science/${clean}` }, 404);
}
