/**
 * Noctis Legal API Gateway (/api/legal/v1/*)
 * Implements ALL 23 versioned legal endpoints + isolated PostgreSQL matter management:
 *   GET    /api/legal/v1/health
 *   GET    /api/legal/v1/coverage
 *   POST   /api/legal/v1/research
 *   POST   /api/legal/v1/analyze
 *   POST   /api/legal/v1/irac
 *   POST   /api/legal/v1/creac
 *   POST   /api/legal/v1/jurisdiction/resolve
 *   POST   /api/legal/v1/authority/verify
 *   POST   /api/legal/v1/citations/verify
 *   POST   /api/legal/v1/precedent/analyze
 *   POST   /api/legal/v1/evidence/analyze
 *   POST   /api/legal/v1/timeline/reconstruct
 *   POST   /api/legal/v1/documents/analyze
 *   POST   /api/legal/v1/draft
 *   POST   /api/legal/v1/litigation/analyze
 *   POST   /api/legal/v1/motions/analyze
 *   POST   /api/legal/v1/deadlines/calculate
 *   POST   /api/legal/v1/contracts/review
 *   POST   /api/legal/v1/compliance/assess
 *   POST   /api/legal/v1/damages/calculate
 *   POST   /api/legal/v1/temporal/reconstruct
 *   POST   /api/legal/v1/red-team
 *   POST   /api/legal/v1/verify
 *   POST   /api/legal/v1/matters
 *   GET    /api/legal/v1/matters/:id
 *   POST   /api/legal/v1/matters/:id/approve
 *   DELETE /api/legal/v1/matters/:id
 */

import { randomUUID } from "node:crypto";
import {
  computeVerifiedProceduralDeadline,
  resolveFullJurisdiction,
  US_50_STATES_JURISDICTION_DB,
} from "./noctis-legal-jurisdiction.ts";
import {
  GOVERNMENT_LEGAL_FORCE_HIERARCHY,
  LEGAL_KNOWLEDGE_GRAPH_EDGES,
  reconstructLawAtDate,
  TEMPORAL_LEGAL_AUTHORITIES,
  tracePrecedentOverruleImpact,
  verifyCitationAndProposition,
} from "./noctis-legal-knowledge-graph.server.ts";
import {
  approveLegalMatterWorkProduct,
  computeEconomicDamages,
  createLegalMatter,
  deleteLegalMatterWithIsolation,
  evaluateLegalIntakeGate,
  getLegalMatterWithIsolation,
  identifyConstitutionalStandards,
  reconstructEvidenceAndTimeline,
  recordLegalAuditEvent,
  sanitizeUntrustedLegalDocument,
  type LegalDocumentPageInput,
} from "./noctis-legal-operations.server.ts";
import {
  analyzeContractClauses,
  buildDeterministicContractReviewMarkdown,
  classifyLegalJurisdiction,
  executeVerifiedLegalQuery,
  NOCTIS_LEGAL_12_DIVISIONS,
  NOCTIS_LEGAL_40_PRACTICE_AREAS,
  queryLivePrimaryLegalSources,
  runIndependentLegalRedTeam,
  runLegal15PointSelfAudit,
  verifyLegalResponse,
} from "./noctis-legal-verifier.server.ts";
import {
  analyzeLegislationProvision,
  analyzeTreatyObligation,
  buildGlobalLegalMarkdownSection,
  buildMultilingualLegalProvenance,
  buildNoctisGlobalLegalReport,
  compareGlobalLegalSystems,
  GLOBAL_JURISDICTION_REGISTRY,
  INITIAL_15_LEGAL_LANGUAGES,
  INTERNATIONAL_INSTITUTIONS_REGISTRY,
  NOCTIS_20_GLOBAL_LEGAL_DOMAINS,
  NOCTIS_GLOBAL_CAPABILITIES_101_130,
  resolveGlobalConflictOfLaws,
  runStructuredLegalIntake,
  UNIVERSAL_LEGAL_KNOWLEDGE_GRAPH_EDGES,
  WORLD_LEGAL_REGIONS,
} from "./noctis-legal-global.server.ts";
import {
  buildCanonicalLegalAuthorityRecord,
  buildSeparateVerificationRecord,
  NOCTIS_LEGAL_15_ENGINES,
  NOCTIS_LEGAL_16_SCHEMAS,
  NOCTIS_LEGAL_GOVERNANCE_SAFEGUARDS,
} from "./noctis-legal-schema.server.ts";

import {
  authorizeDomainApiRequest,
  getCorsHeadersForRequest,
} from "./noctis-billing-auth.server.ts";

const CORS_HEADERS: Record<string, string> = {
  "cache-control": "no-store",
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, PATCH, DELETE, OPTIONS",
  "access-control-allow-headers": "Content-Type, Authorization, X-Tenant-Id, X-Correlation-Id",
};

function legalJson(body: unknown, correlationId: string, status = 200): Response {
  return Response.json(
    { ...(typeof body === "object" && body !== null ? (body as Record<string, unknown>) : { data: body }), correlationId },
    { status, headers: { ...CORS_HEADERS, "x-correlation-id": correlationId } },
  );
}

function parseLegalSegs(pathname: string): string[] {
  const idx = pathname.indexOf("/api/legal");
  const rest = idx >= 0 ? pathname.slice(idx + "/api/legal".length) : pathname;
  const parts = rest.split("/").filter(Boolean).map((s) => decodeURIComponent(s));
  return parts[0] === "v1" ? parts.slice(1) : parts;
}

export async function handleNoctisLegalApiRequest(request: Request): Promise<Response> {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: getCorsHeadersForRequest(request, "GET, POST, PATCH, DELETE, OPTIONS", true) });
  }

  const url = new URL(request.url);
  const segs = parseLegalSegs(url.pathname);
  const correlationId = request.headers.get("x-correlation-id") || `LEG-${randomUUID().slice(0, 10).toUpperCase()}`;
  const actionPath = segs.join("/").toLowerCase();
  const isPublicRead = request.method === "GET" && (actionPath === "health" || actionPath === "" || actionPath === "coverage");

  const authGate = await authorizeDomainApiRequest(request, {
    quotaKind: request.method === "POST" ? "query" : undefined,
    allowPublicReadCors: isPublicRead,
    scope: "legal",
  });
  if (!authGate.ok) {
    return Response.json(
      { ok: false, error: authGate.error, correlationId, upgradeUrl: authGate.status === 402 ? "/pricing" : undefined },
      { status: authGate.status, headers: { ...authGate.corsHeaders, ...authGate.rateLimitHeaders, "x-correlation-id": correlationId } },
    );
  }
  const resp = await dispatchNoctisLegalApiRequest(request, segs, correlationId, actionPath, authGate.effectiveTenantId);
  const merged = new Headers(resp.headers);
  for (const [k, v] of Object.entries(authGate.corsHeaders)) merged.set(k, v);
  return new Response(resp.body, { status: resp.status, statusText: resp.statusText, headers: merged });
}

async function dispatchNoctisLegalApiRequest(
  request: Request,
  segs: string[],
  correlationId: string,
  actionPath: string,
  effectiveTenantId: string,
): Promise<Response> {
  const tenantId = effectiveTenantId.replace(/[^a-zA-Z0-9_:-]/g, "").slice(0, 64) || "default";

  // 1. GET /api/legal/v1/health
  if (request.method === "GET" && (actionPath === "health" || actionPath === "")) {
    return legalJson(
      {
        ok: true,
        engine: "NOCTIS-LEGAL",
        architectureTier: "GLOBAL_UNIVERSAL_LEGAL_INTELLIGENCE",
        version: "2.1.0",
        enginesCount: NOCTIS_LEGAL_15_ENGINES.length,
        schemasCount: NOCTIS_LEGAL_16_SCHEMAS.length,
        divisions: NOCTIS_LEGAL_12_DIVISIONS.length,
        capabilitiesPlannedAndWired: 130,
        usJurisdictionsCovered: US_50_STATES_JURISDICTION_DB.length,
        globalJurisdictionsCovered: GLOBAL_JURISDICTION_REGISTRY.length,
        worldLegalRegions: WORLD_LEGAL_REGIONS.length,
        internationalInstitutions: INTERNATIONAL_INSTITUTIONS_REGISTRY.length,
        globalLegalDomains: NOCTIS_20_GLOBAL_LEGAL_DOMAINS.length,
        legalLanguagesSupported: INITIAL_15_LEGAL_LANGUAGES.length,
        temporalAuthorities: TEMPORAL_LEGAL_AUTHORITIES.length,
        knowledgeGraphEdges: LEGAL_KNOWLEDGE_GRAPH_EDGES.length + UNIVERSAL_LEGAL_KNOWLEDGE_GRAPH_EDGES.length,
        universalBoundaryNotice: NOCTIS_LEGAL_GOVERNANCE_SAFEGUARDS.domainBoundaryNotice,
        timestamp: new Date().toISOString(),
      },
      correlationId,
    );
  }

  // 2. GET /api/legal/v1/coverage
  if (request.method === "GET" && actionPath === "coverage") {
    return legalJson(
      {
        ok: true,
        engine: "NOCTIS-LEGAL",
        capabilitiesTotal: 130,
        engines15: NOCTIS_LEGAL_15_ENGINES,
        postgresSchemas16: NOCTIS_LEGAL_16_SCHEMAS,
        governanceSafeguards: NOCTIS_LEGAL_GOVERNANCE_SAFEGUARDS,
        divisions: NOCTIS_LEGAL_12_DIVISIONS,
        globalCapabilities101To130: NOCTIS_GLOBAL_CAPABILITIES_101_130,
        practiceAreasCount: NOCTIS_LEGAL_40_PRACTICE_AREAS.length,
        practiceAreas: NOCTIS_LEGAL_40_PRACTICE_AREAS,
        globalDomainsCount: NOCTIS_20_GLOBAL_LEGAL_DOMAINS.length,
        globalDomains: NOCTIS_20_GLOBAL_LEGAL_DOMAINS,
        usJurisdictionsCount: US_50_STATES_JURISDICTION_DB.length,
        worldLegalRegions: WORLD_LEGAL_REGIONS,
        globalJurisdictionsCount: GLOBAL_JURISDICTION_REGISTRY.length,
        internationalInstitutionsCount: INTERNATIONAL_INSTITUTIONS_REGISTRY.length,
        legalLanguages: INITIAL_15_LEGAL_LANGUAGES,
        legalForceHierarchy: GOVERNMENT_LEGAL_FORCE_HIERARCHY,
        liveConnectors: ["FEDERAL_REGISTER_API", "COURTLISTENER_API", "VERIFIED_LOCAL_AUTHORITY_VAULT"],
        unavailablePaidConnectors: ["PACER (requires paid account credentials)", "Westlaw / LexisNexis live Shepardize/KeyCite"],
        universalBoundaryNotice: NOCTIS_LEGAL_GOVERNANCE_SAFEGUARDS.domainBoundaryNotice,
      },
      correlationId,
    );
  }

  // 2b. GET /api/legal/v1/global/institutions & /api/legal/v1/global/jurisdictions
  if (request.method === "GET" && actionPath === "global/institutions") {
    return legalJson(
      {
        ok: true,
        count: INTERNATIONAL_INSTITUTIONS_REGISTRY.length,
        institutions: INTERNATIONAL_INSTITUTIONS_REGISTRY,
      },
      correlationId,
    );
  }

  if (request.method === "GET" && actionPath === "global/jurisdictions") {
    return legalJson(
      {
        ok: true,
        regionsCount: WORLD_LEGAL_REGIONS.length,
        jurisdictionsCount: GLOBAL_JURISDICTION_REGISTRY.length,
        regions: WORLD_LEGAL_REGIONS,
        jurisdictions: GLOBAL_JURISDICTION_REGISTRY,
        universalKnowledgeGraphEdges: UNIVERSAL_LEGAL_KNOWLEDGE_GRAPH_EDGES,
      },
      correlationId,
    );
  }

  // Matters CRUD with strict tenant isolation & human approval gate (LEG-017)
  if (segs[0] === "matters") {
    if (request.method === "POST" && !segs[1]) {
      const body = (await request.json().catch(() => ({}))) as {
        title?: string;
        clientParty?: string;
        adverseParties?: string[];
        jurisdiction?: string;
        privilegeLevel?: "ATTORNEY_CLIENT_PRIVILEGED" | "WORK_PRODUCT" | "CONFIDENTIAL" | "PUBLIC";
        legalHoldActive?: boolean;
        reliedAuthorities?: string[];
      };
      if (!body.title || !body.clientParty) {
        return legalJson({ ok: false, error: "NOCTIS_LEGAL_INTAKE_INCOMPLETE", required: ["title", "clientParty"] }, correlationId, 400);
      }
      const created = await createLegalMatter({
        tenantId,
        title: body.title,
        clientParty: body.clientParty,
        adverseParties: body.adverseParties,
        jurisdiction: body.jurisdiction || "United States Federal",
        privilegeLevel: body.privilegeLevel,
        legalHoldActive: body.legalHoldActive,
        reliedAuthorities: body.reliedAuthorities,
      });
      return legalJson({ ok: true, ...created }, correlationId, 201);
    }
    if (request.method === "GET" && segs[1]) {
      const res = await getLegalMatterWithIsolation(segs[1], tenantId);
      if (res.status === "NOT_FOUND") return legalJson({ ok: false, error: "MATTER_NOT_FOUND" }, correlationId, 404);
      if (res.status === "ACCESS_DENIED") return legalJson({ ok: false, error: "LEGAL_MATTER_ACCESS_DENIED" }, correlationId, 403);
      return legalJson({ ok: true, matter: res.matter }, correlationId);
    }
    if (request.method === "POST" && segs[1] && segs[2] === "approve") {
      const body = (await request.json().catch(() => ({}))) as { approverName?: string; decision?: "APPROVED" | "REJECTED" };
      if (!body.approverName) return legalJson({ ok: false, error: "APPROVER_NAME_REQUIRED" }, correlationId, 400);
      const res = await approveLegalMatterWorkProduct(segs[1], tenantId, body.approverName, body.decision || "APPROVED");
      if (res.status === "NOT_FOUND") return legalJson({ ok: false, error: "MATTER_NOT_FOUND" }, correlationId, 404);
      if (res.status === "ACCESS_DENIED") return legalJson({ ok: false, error: "LEGAL_MATTER_ACCESS_DENIED" }, correlationId, 403);
      return legalJson({ ok: true, matter: res.matter }, correlationId);
    }
    if (request.method === "DELETE" && segs[1]) {
      const res = await deleteLegalMatterWithIsolation(segs[1], tenantId);
      if (res.status === "NOT_FOUND") return legalJson({ ok: false, error: "MATTER_NOT_FOUND" }, correlationId, 404);
      if (res.status === "ACCESS_DENIED") return legalJson({ ok: false, error: "LEGAL_MATTER_ACCESS_DENIED" }, correlationId, 403);
      if (res.status === "LEGAL_HOLD_BLOCKED") return legalJson({ ok: false, error: "DELETE_BLOCKED_ACTIVE_LEGAL_HOLD" }, correlationId, 423);
      return legalJson({ ok: true, deleted: true, matterId: segs[1] }, correlationId);
    }
  }

  if (request.method !== "POST") {
    return legalJson({ ok: false, error: "METHOD_OR_ROUTE_NOT_FOUND" }, correlationId, 404);
  }

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const prompt = String(body.prompt || body.question || body.query || body.text || "").trim();

  // 3. POST /api/legal/v1/jurisdiction/resolve
  if (actionPath === "jurisdiction/resolve") {
    if (!prompt) return legalJson({ ok: false, error: "NOCTIS_LEGAL_INTAKE_INCOMPLETE" }, correlationId, 400);
    const resolution = resolveFullJurisdiction(prompt);
    await recordLegalAuditEvent(tenantId, "JURISDICTION", "JURISDICTION_RESOLVED", `${resolution.status}: ${resolution.primaryJurisdiction}`);
    return legalJson({ ok: true, resolution }, correlationId);
  }

  // 3b. POST /api/legal/v1/global/resolve
  if (actionPath === "global/resolve") {
    if (!prompt && !Array.isArray(body.jurisdictions)) {
      return legalJson({ ok: false, error: "NOCTIS_LEGAL_INTAKE_INCOMPLETE" }, correlationId, 400);
    }
    const explicitIds = Array.isArray(body.jurisdictions) ? body.jurisdictions.map(String) : undefined;
    const globalResolution = resolveGlobalConflictOfLaws(prompt, explicitIds);
    const markdown = buildGlobalLegalMarkdownSection(globalResolution);
    return legalJson({ ok: true, globalResolution, markdown }, correlationId);
  }

  // 3c. POST /api/legal/v1/global/compare
  if (actionPath === "global/compare") {
    const jurisdictions = Array.isArray(body.jurisdictions) ? body.jurisdictions.map(String) : [];
    if (jurisdictions.length < 2) {
      return legalJson(
        { ok: false, error: "NOCTIS_LEGAL_INTAKE_INCOMPLETE", detail: "Provide at least 2 jurisdiction IDs/names in jurisdictions[]" },
        correlationId,
        400,
      );
    }
    const comparison = compareGlobalLegalSystems(jurisdictions, String(body.topic || prompt || "Comparative Legal System Analysis"));
    return legalJson({ ok: true, comparison }, correlationId);
  }

  // 3d. POST /api/legal/v1/global/translate-provenance
  if (actionPath === "global/translate-provenance") {
    const provenance = buildMultilingualLegalProvenance({
      originalLanguage: String(body.originalLanguage || "French"),
      targetLanguage: String(body.targetLanguage || "English"),
      isOfficialTranslation: Boolean(body.isOfficialTranslation),
      isMultilateralTreaty: Boolean(body.isMultilateralTreaty),
    });
    return legalJson({ ok: true, provenance }, correlationId);
  }

  // 3e. POST /api/legal/v1/intake (Engine 1: Structured Global Legal Intake Intelligence)
  if (actionPath === "intake") {
    if (!prompt) return legalJson({ ok: false, error: "NOCTIS_LEGAL_INTAKE_INCOMPLETE" }, correlationId, 400);
    const intake = runStructuredLegalIntake(prompt);
    const gate = evaluateLegalIntakeGate(prompt);
    return legalJson({ ok: true, intake, gate }, correlationId);
  }

  // 3f. POST /api/legal/v1/treaty/analyze (Engine 9: International Law & Treaty Intelligence)
  if (actionPath === "treaty/analyze") {
    const treatyQuery = String(body.treaty || prompt || "").trim();
    const countryQuery = String(body.country || body.jurisdiction || "").trim();
    if (!treatyQuery) return legalJson({ ok: false, error: "NOCTIS_LEGAL_INTAKE_INCOMPLETE" }, correlationId, 400);
    const treatyAnalysis = analyzeTreatyObligation({ treatyQuery, countryQuery });
    return legalJson({ ok: true, treatyAnalysis }, correlationId);
  }

  // 3g. POST /api/legal/v1/legislation/analyze (Engine 8: Legislation & Statutory Interpretation Intelligence)
  if (actionPath === "legislation/analyze") {
    const statuteQuery = String(body.statute || prompt || "").trim();
    if (!statuteQuery) return legalJson({ ok: false, error: "NOCTIS_LEGAL_INTAKE_INCOMPLETE" }, correlationId, 400);
    const legislation = analyzeLegislationProvision({
      statuteQuery,
      jurisdiction: typeof body.jurisdiction === "string" ? body.jurisdiction : undefined,
      eventDateIso: typeof body.eventDate === "string" ? body.eventDate : undefined,
    });
    const authorityRecord = buildCanonicalLegalAuthorityRecord({
      title: legislation.statuteTitle,
      citation: legislation.statuteTitle,
      authority_type: legislation.sourceLevel,
      jurisdiction_id: legislation.jurisdiction,
      legal_status: legislation.legalStatus,
      source_url: legislation.officialRepository,
    });
    const verificationRecord = buildSeparateVerificationRecord({
      citation_verified: legislation.verificationStatus === "VERIFIED" ? "VERIFIED" : legislation.verificationStatus === "PARTIAL" ? "PARTIAL" : "UNKNOWN",
      jurisdiction_verified: legislation.jurisdiction !== "UNKNOWN" ? "VERIFIED" : "UNKNOWN",
      verification_source: legislation.officialRepository,
    });
    return legalJson({ ok: true, legislation, authorityRecord, verificationRecord }, correlationId);
  }

  // 3h. POST /api/legal/v1/comparative-law (Engine 10: Comparative Legal Analysis)
  if (actionPath === "comparative-law") {
    const jurisdictions = Array.isArray(body.jurisdictions) ? body.jurisdictions.map(String) : ["US", "EU"];
    const comparison = compareGlobalLegalSystems(jurisdictions, String(body.topic || prompt || "Comparative Legal Analysis"));
    return legalJson({ ok: true, comparison }, correlationId);
  }

  // 3i. POST /api/legal/v1/conflicts/resolve & /api/legal/v1/global/report (8-Section Global Legal Report)
  if (actionPath === "conflicts/resolve" || actionPath === "global/report") {
    if (!prompt) return legalJson({ ok: false, error: "NOCTIS_LEGAL_INTAKE_INCOMPLETE" }, correlationId, 400);
    const report = buildNoctisGlobalLegalReport(prompt);
    return legalJson({ ok: true, report }, correlationId);
  }

  // 4. POST /api/legal/v1/research
  if (actionPath === "research") {
    if (!prompt) return legalJson({ ok: false, error: "NOCTIS_LEGAL_INTAKE_INCOMPLETE" }, correlationId, 400);
    const research = await queryLivePrimaryLegalSources(prompt);
    const jurisdiction = resolveFullJurisdiction(prompt);
    return legalJson({ ok: true, jurisdiction, research }, correlationId);
  }

  // 5. POST /api/legal/v1/authority/verify & /api/legal/v1/citations/verify
  if (actionPath === "authority/verify" || actionPath === "citations/verify") {
    const citationsInput = Array.isArray(body.citations)
      ? (body.citations as Array<string | { citation: string; proposition?: string }>)
      : [prompt];
    const results = citationsInput
      .filter(Boolean)
      .map((item) =>
        typeof item === "string"
          ? verifyCitationAndProposition(item, typeof body.proposition === "string" ? body.proposition : undefined)
          : verifyCitationAndProposition(item.citation, item.proposition),
      );
    return legalJson({ ok: true, count: results.length, results }, correlationId);
  }

  // 6. POST /api/legal/v1/precedent/analyze
  if (actionPath === "precedent/analyze") {
    const target = String(body.authority || prompt || "Chevron");
    const activeMatters = Array.isArray(body.activeMatters)
      ? (body.activeMatters as Array<{ matterId: string; title: string; reliedAuthorities: string[] }>)
      : [];
    const impact = tracePrecedentOverruleImpact(target, activeMatters);
    return legalJson({ ok: true, impact }, correlationId);
  }

  // 7. POST /api/legal/v1/temporal/reconstruct
  if (actionPath === "temporal/reconstruct") {
    const targetDateIso = String(body.date || body.eventDate || "2024-03-15").trim();
    const topic = String(body.topic || prompt || "").trim();
    const reconstruction = reconstructLawAtDate(targetDateIso, topic);
    return legalJson({ ok: true, reconstruction }, correlationId);
  }

  // 8. POST /api/legal/v1/deadlines/calculate
  if (actionPath === "deadlines/calculate") {
    const ruleType = String(body.ruleType || "UNKNOWN").toUpperCase() as Parameters<typeof computeVerifiedProceduralDeadline>[0]["ruleType"];
    const triggerDateIso = typeof body.triggerDate === "string" ? body.triggerDate : null;
    const jurisdictionConfirmed = body.jurisdictionConfirmed !== false;
    const deadline = computeVerifiedProceduralDeadline({ ruleType, triggerDateIso, jurisdictionConfirmed });
    return legalJson({ ok: true, deadline }, correlationId);
  }

  // 9. POST /api/legal/v1/contracts/review
  if (actionPath === "contracts/review") {
    if (!prompt) return legalJson({ ok: false, error: "NOCTIS_LEGAL_INTAKE_INCOMPLETE" }, correlationId, 400);
    const sanitization = sanitizeUntrustedLegalDocument(prompt);
    const jur = classifyLegalJurisdiction(sanitization.sanitizedText);
    const risks = analyzeContractClauses(sanitization.sanitizedText);
    const markdown =
      risks.length > 0
        ? buildDeterministicContractReviewMarkdown(sanitization.sanitizedText, jur, risks)
        : "No high-severity risk patterns detected in the supplied clause snippet. Perform full agreement review in governing jurisdiction.";
    const verification = verifyLegalResponse({ prompt: sanitization.sanitizedText, responseMarkdown: markdown, contractRisks: risks });
    return legalJson({ ok: true, sanitization, jurisdiction: jur, risks, markdown, verification }, correlationId);
  }

  // 10. POST /api/legal/v1/evidence/analyze | timeline/reconstruct | documents/analyze
  if (actionPath === "evidence/analyze" || actionPath === "timeline/reconstruct" || actionPath === "documents/analyze") {
    const pages: LegalDocumentPageInput[] = Array.isArray(body.pages)
      ? (body.pages as LegalDocumentPageInput[])
      : [{ docName: String(body.docName || "uploaded-document.txt"), pageNumber: Number(body.pageNumber || 1), text: prompt }];
    const reconstruction = reconstructEvidenceAndTimeline(pages);
    return legalJson({ ok: true, reconstruction }, correlationId);
  }

  // 11. POST /api/legal/v1/damages/calculate
  if (actionPath === "damages/calculate") {
    const principalAmount = Number(body.principalAmount || 0);
    const annualInterestRatePct = Number(body.annualInterestRatePct || 6);
    const yearsElapsed = Number(body.yearsElapsed || 1);
    if (!Number.isFinite(principalAmount) || principalAmount <= 0) {
      return legalJson({ ok: false, error: "NOCTIS_FACTS_INSUFFICIENT", detail: "Positive principalAmount required" }, correlationId, 400);
    }
    const damages = computeEconomicDamages({ principalAmount, annualInterestRatePct, yearsElapsed });
    return legalJson({ ok: true, damages }, correlationId);
  }

  // 12. POST /api/legal/v1/red-team & /api/legal/v1/verify
  if (actionPath === "red-team" || actionPath === "verify") {
    const responseMarkdown = String(body.responseMarkdown || body.draft || prompt);
    const detailedJurisdiction = resolveFullJurisdiction(`${prompt}\n${responseMarkdown}`);
    const sixAxis = verifyLegalResponse({ prompt, responseMarkdown });
    const redTeam = runIndependentLegalRedTeam({ prompt, responseMarkdown, detailedJurisdiction, sixAxisReport: sixAxis });
    const selfAudit = runLegal15PointSelfAudit({ prompt, responseMarkdown, detailedJurisdiction, sixAxisReport: sixAxis });
    return legalJson({ ok: true, sixAxis, redTeam, selfAudit }, correlationId);
  }

  // 13. POST /api/legal/v1/analyze | irac | creac | draft | litigation/analyze | motions/analyze | compliance/assess
  if (
    ["analyze", "irac", "creac", "draft", "litigation/analyze", "motions/analyze", "compliance/assess"].includes(actionPath)
  ) {
    if (!prompt) return legalJson({ ok: false, error: "NOCTIS_LEGAL_INTAKE_INCOMPLETE" }, correlationId, 400);
    const intake = evaluateLegalIntakeGate(prompt);
    const constitutionalStandards = identifyConstitutionalStandards(prompt);
    const formatHint =
      actionPath === "irac"
        ? "Format using strict IRAC (Issue, Rule, Application, Conclusion). "
        : actionPath === "creac"
          ? "Format using formal CREAC legal memorandum structure. "
          : "";
    const result = await executeVerifiedLegalQuery(`${formatHint}${prompt}`, {
      asksLex: actionPath === "compliance/assess",
      language: typeof body.language === "string" ? body.language : undefined,
    });
    const detailedJurisdiction = resolveFullJurisdiction(prompt);
    const selfAudit = runLegal15PointSelfAudit({
      prompt,
      responseMarkdown: result.markdown,
      detailedJurisdiction,
      sixAxisReport: result.report,
      explicitFailClosedStates: intake.failClosedStates,
    });
    return legalJson(
      {
        ok: true,
        mode: actionPath,
        failClosedStates: selfAudit.failClosedStates,
        jurisdiction: detailedJurisdiction,
        constitutionalStandards,
        markdown: result.markdown,
        verification: result.report,
        selfAudit,
      },
      correlationId,
    );
  }

  return legalJson({ ok: false, error: "LEGAL_ENDPOINT_NOT_FOUND", path: actionPath }, correlationId, 404);
}
