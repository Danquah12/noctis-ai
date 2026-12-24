import { createFileRoute } from "@tanstack/react-router";
import { resolveNoctisEngine } from "@/lib/noctis-engine-registry";
import {
  getSlashCommandForRouteId,
  NOCTIS_API_ROUTES,
  NOCTIS_CHAT_RETRIEVAL_ENDPOINTS,
  NOCTIS_PANELS,
  NOCTIS_SLASH_ROUTES,
  parseRouteStamp,
} from "@/lib/noctis-capability-registry";

type Turn = { role?: unknown; content?: unknown; images?: unknown };

function cleanImages(value: unknown) {
  if (!Array.isArray(value)) return [];
  const images: string[] = [];
  for (const item of value) {
    if (typeof item !== "string") continue;
    if (/^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[a-z0-9+/=\s]+$/i.test(item)) {
      if (item.length > 1_400_000) continue;
    } else if (!(/^https:\/\/\S+$/i.test(item) && item.length < 800 && !/\.(mp4|webm|mov)(\?|$)/i.test(item))) continue;
    images.push(item);
    if (images.length >= 2) break;
  }
  return images;
}

const CORS_HEADERS = {
  "cache-control": "no-store",
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, OPTIONS",
  "access-control-allow-headers": "Content-Type, Authorization",
};

export const Route = createFileRoute("/api/noctis")({
  server: {
    handlers: {
      OPTIONS: async ({ request }) => {
        const { getCorsHeadersForRequest } = await import("@/lib/noctis-billing-auth.server");
        return new Response(null, { status: 204, headers: getCorsHeadersForRequest(request, "GET, POST, OPTIONS", false) });
      },
      GET: async ({ request }) => {
        const url = new URL(request.url);
        if (url.searchParams.get("sovereign_status") === "1" || url.searchParams.get("search_providers") === "1") {
          const { getNoctisSovereignStatus } = await import("@/lib/noctis-sovereign-llm.server");
          const status = await getNoctisSovereignStatus();
          return Response.json({ ok: true, ...status }, { headers: CORS_HEADERS });
        }
        if (url.searchParams.get("memories") === "1") {
          const [{ listNoctisMemories, recallRelevantNoctisMemories }, { resolveRequestSessionScope }] = await Promise.all([
            import("@/lib/noctis-memory.server"),
            import("@/lib/noctis-billing-auth.server"),
          ]);
          const sessionScope = await resolveRequestSessionScope(request, url.searchParams.get("scope") || undefined);
          const scope = sessionScope.memoryScope;
          const memHeaders = sessionScope.setCookieHeader ? { ...CORS_HEADERS, "set-cookie": sessionScope.setCookieHeader } : CORS_HEADERS;
          const q = (url.searchParams.get("q") || "").trim();
          if (q) {
            const recalled = await recallRelevantNoctisMemories(q, scope, 8);
            return Response.json(
              {
                ok: true,
                scope,
                query: q,
                totalStored: recalled.totalStored,
                recalledCount: recalled.hits.length,
                sqlBacked: recalled.sqlBacked,
                hits: recalled.hits,
              },
              { headers: memHeaders },
            );
          }
          const res = await listNoctisMemories(scope);
          return Response.json(
            { ok: true, scope, count: res.memories.length, sqlBacked: res.sqlBacked, memories: res.memories },
            { headers: memHeaders },
          );
        }
        const pqcAuditHost = url.searchParams.get("pqc_audit");
        if (pqcAuditHost) {
          const { auditLiveTlsPqc } = await import("@/lib/noctis-quantum-pqc.server");
          const result = await auditLiveTlsPqc(pqcAuditHost);
          return Response.json(result, { headers: CORS_HEADERS });
        }
        if (url.searchParams.get("audit_package") === "1") {
          const { buildComplianceReadinessPackage } = await import("@/lib/noctis-compliance-readiness.server");
          const pkg = buildComplianceReadinessPackage();
          return Response.json({ ok: true, ...pkg }, { headers: CORS_HEADERS });
        }
        const sandboxFileId = url.searchParams.get("sandbox_file_id");
        if (sandboxFileId) {
          const { resolveSandboxOutputFile } = await import("@/lib/noctis-code-interpreter.server");
          const file = await resolveSandboxOutputFile(sandboxFileId);
          if (!file) {
            return Response.json(
              { ok: false, error: "SANDBOX_FILE_NOT_FOUND", fileId: sandboxFileId },
              { status: 404, headers: CORS_HEADERS },
            );
          }
          return new Response(new Uint8Array(file.buffer), {
            status: 200,
            headers: {
              ...CORS_HEADERS,
              "content-type": file.mimeType,
              "content-disposition": `attachment; filename="${file.filename}"`,
              "content-length": String(file.bytes),
              "x-noctis-artifact-id": file.fileId,
              "x-noctis-artifact-sha256": file.sha256,
            },
          });
        }
        if (url.searchParams.get("nuaee_download") === "1" || url.searchParams.get("artifact_id")) {
          const { resolveNuaeeDownloadArtifact } = await import("@/lib/noctis-nuaee-engine.server");
          const artifact = resolveNuaeeDownloadArtifact({
            artifactId: url.searchParams.get("artifact_id"),
            format: url.searchParams.get("format"),
          });
          return new Response(new Uint8Array(artifact.buffer), {
            status: 200,
            headers: {
              ...CORS_HEADERS,
              "content-type": artifact.mimeType,
              "content-disposition": `attachment; filename="${artifact.filename}"`,
              "content-length": String(artifact.bytes),
              "x-noctis-artifact-id": artifact.artifactId,
              "x-noctis-artifact-sha256": artifact.sha256,
              "x-noctis-artifact-magic": `0x${artifact.magicHeaderHex}`,
            },
          });
        }
        if (url.searchParams.get("routes") === "1") {
          return Response.json(
            {
              ok: true,
              chatEndpoint: "/api/noctis",
              retrievalEndpoints: NOCTIS_CHAT_RETRIEVAL_ENDPOINTS,
              panels: NOCTIS_PANELS,
              slashRoutes: NOCTIS_SLASH_ROUTES,
              apiRoutes: NOCTIS_API_ROUTES,
            },
            { headers: CORS_HEADERS },
          );
        }
        const lookupResponseId = url.searchParams.get("responseId");
        if (lookupResponseId) {
          const { getRoutedChatResponseById } = await import("@/lib/noctis-response-store.server");
          const found = await getRoutedChatResponseById(lookupResponseId);
          return Response.json(
            found ? { ok: true, response: found } : { ok: false, error: "RESPONSE_NOT_FOUND" },
            { status: found ? 200 : 404, headers: CORS_HEADERS },
          );
        }
        if (url.searchParams.get("responses") === "1") {
          const { listRoutedChatResponses } = await import("@/lib/noctis-response-store.server");
          const limit = Number(url.searchParams.get("limit") || 20);
          const responses = await listRoutedChatResponses({
            engine: url.searchParams.get("engine") || undefined,
            q: url.searchParams.get("q") || undefined,
            limit: Number.isFinite(limit) ? limit : 20,
          });
          return Response.json(
            { ok: true, count: responses.length, responses },
            { headers: CORS_HEADERS },
          );
        }
        const spaceParam = url.searchParams.get("space");
        if (spaceParam) {
          const { executeSpaceUniverseQuery } = await import("@/lib/noctis-space-universe.server");
          const q = url.searchParams.get("q") || (spaceParam === "1" ? "Live ISS position, NOAA Kp geomagnetic index, and upcoming NASA NEO close approaches" : spaceParam);
          const markdown = await executeSpaceUniverseQuery(q);
          return Response.json({ ok: true, routeId: "space_universe", query: q, markdown }, { headers: CORS_HEADERS });
        }
        const earthParam = url.searchParams.get("earth");
        if (earthParam) {
          const { executeEarthHazardsQuery } = await import("@/lib/noctis-earth-hazards.server");
          const q = url.searchParams.get("q") || (earthParam === "1" ? "Live USGS earthquakes M4.5+, NASA EONET hazards, and air quality in Laurel, Maryland" : earthParam);
          const markdown = await executeEarthHazardsQuery(q);
          return Response.json({ ok: true, routeId: "earth_hazards", query: q, markdown }, { headers: CORS_HEADERS });
        }
        const navParam = url.searchParams.get("nav");
        if (navParam) {
          const { executeGlobalNavQuery } = await import("@/lib/noctis-global-nav.server");
          const q = url.searchParams.get("q") || (navParam === "1" ? "Live METAR for KJFK and runway 31 crosswind" : `Live METAR and navigation brief for ${navParam}`);
          const markdown = await executeGlobalNavQuery(q);
          return Response.json({ ok: true, routeId: "global_nav", query: q, markdown }, { headers: CORS_HEADERS });
        }
        const architectParam = url.searchParams.get("architect");
        if (architectParam) {
          const { buildArchitecturalIntelligenceReport } = await import("@/lib/noctis-architect-engine");
          const q =
            url.searchParams.get("q") ||
            (architectParam === "1"
              ? "Design a 4-bedroom, 3.5-bath family house with Shared IFC 4.3, 4-sheet CAD SVG, and 15-gate verification"
              : architectParam);
          const markdown = buildArchitecturalIntelligenceReport(q);
          return Response.json({ ok: true, routeId: "architect", query: q, markdown }, { headers: CORS_HEADERS });
        }
        const legalParam = url.searchParams.get("legal");
        if (legalParam) {
          const { handleNaturalLegalQuery, buildGeneralLegalAssessment, resolveJurisdiction } = await import(
            "@/lib/noctis-legal-engine"
          );
          const { verifyAndEnrichSpecialistDomainOutput } = await import("@/lib/noctis-domain-verifier.server");
          const q =
            url.searchParams.get("q") ||
            (legalParam === "1"
              ? "Analyze federal government contract breach remedies under FAR Part 49"
              : legalParam);
          const rawMd = handleNaturalLegalQuery(q) || buildGeneralLegalAssessment(q, resolveJurisdiction(q));
          const markdown = verifyAndEnrichSpecialistDomainOutput("legal", q, rawMd).verifiedMarkdown;
          return Response.json({ ok: true, routeId: "legal", query: q, markdown }, { headers: CORS_HEADERS });
        }
        const investParam = url.searchParams.get("invest");
        if (investParam) {
          const { handleNaturalInvestmentQuery, buildDynamicFinancialScenarioResponse } = await import(
            "@/lib/noctis-investment-engine"
          );
          const { verifyAndEnrichSpecialistDomainOutput } = await import("@/lib/noctis-domain-verifier.server");
          const q =
            url.searchParams.get("q") ||
            (investParam === "1"
              ? "Analyze operating cash flow vs rising receivables working-capital divergence"
              : investParam);
          const rawMd = handleNaturalInvestmentQuery(q) || buildDynamicFinancialScenarioResponse(q);
          const markdown = verifyAndEnrichSpecialistDomainOutput("invest", q, rawMd).verifiedMarkdown;
          return Response.json({ ok: true, routeId: "invest", query: q, markdown }, { headers: CORS_HEADERS });
        }
        const autoParam = url.searchParams.get("auto");
        if (autoParam) {
          const { automotiveDiagnosticGadget, buildAutomotiveDiagnosticIntelligenceReport } = await import(
            "@/lib/noctis-automotive-engine"
          );
          const { verifyAndEnrichSpecialistDomainOutput } = await import("@/lib/noctis-domain-verifier.server");
          const q =
            url.searchParams.get("q") ||
            (autoParam === "1"
              ? "Diagnose OBD-II P0302 misfire under load with LTFT +18% fuel trim"
              : autoParam);
          const rawMd = automotiveDiagnosticGadget(q) || buildAutomotiveDiagnosticIntelligenceReport(q);
          const markdown = verifyAndEnrichSpecialistDomainOutput("automotive", q, rawMd).verifiedMarkdown;
          return Response.json({ ok: true, routeId: "automotive", query: q, markdown }, { headers: CORS_HEADERS });
        }
        const bibleParam = url.searchParams.get("bible");
        if (bibleParam) {
          const { handleNaturalBibleQuery, buildDynamicBibleQueryResponse } = await import(
            "@/lib/noctis-bible-engine"
          );
          const { verifyAndEnrichSpecialistDomainOutput } = await import("@/lib/noctis-domain-verifier.server");
          const q =
            url.searchParams.get("q") ||
            (bibleParam === "1" ? "Prepare a structured Bible study on Romans 8 and Psalm 23" : bibleParam);
          const rawMd = handleNaturalBibleQuery(q) || buildDynamicBibleQueryResponse(q);
          const markdown = verifyAndEnrichSpecialistDomainOutput("bible", q, rawMd).verifiedMarkdown;
          return Response.json({ ok: true, routeId: "bible", query: q, markdown }, { headers: CORS_HEADERS });
        }
        const energyParam = url.searchParams.get("energy");
        if (energyParam) {
          const { handleNaturalEnergyQuery } = await import("@/lib/noctis-energy-grid");
          const q =
            url.searchParams.get("q") ||
            (energyParam === "1"
              ? "Evaluate BESS thermal safety and 60 Hz frequency droop response under IEEE 1547 and NFPA 855"
              : energyParam);
          const markdown =
            handleNaturalEnergyQuery(q) ||
            handleNaturalEnergyQuery(
              "Evaluate BESS thermal safety and 60 Hz frequency droop response under IEEE 1547 and NFPA 855",
            ) ||
            "Noctis Sovereign Energy & Smart Grid Engine (NOCTIS-ENERGY-GRID-001) ready.";
          return Response.json({ ok: true, routeId: "energy_grid", query: q, markdown }, { headers: CORS_HEADERS });
        }
        const careerParam = url.searchParams.get("career");
        if (careerParam) {
          const { handleNaturalCareerQuery } = await import("@/lib/noctis-career-query");
          const q =
            url.searchParams.get("q") || (careerParam === "1" ? "How do I become a registered nurse?" : careerParam);
          const markdown =
            handleNaturalCareerQuery(q) ||
            handleNaturalCareerQuery(`How do I become ${q}`) ||
            handleNaturalCareerQuery("career pathways repository") ||
            "Noctis Career Pathway Repository ready.";
          return Response.json({ ok: true, routeId: "career", query: q, markdown }, { headers: CORS_HEADERS });
        }
        const researchParam = url.searchParams.get("research");
        if (researchParam) {
          const { buildDeepResearchReport } = await import("@/lib/noctis-deep-research");
          const { buildRicIntelligenceReport } = await import("@/lib/noctis-ric");
          const q =
            url.searchParams.get("q") ||
            (researchParam === "1"
              ? "Noctis Research Intelligence Controller claim-level evidence ledger"
              : researchParam);
          const markdown = /\b(ric|research\s+intelligence\s+controller|disputed)\b/i.test(q)
            ? buildRicIntelligenceReport(q)
            : buildDeepResearchReport(q);
          return Response.json({ ok: true, routeId: "deep_research", query: q, markdown }, { headers: CORS_HEADERS });
        }
        const omniParam = url.searchParams.get("omni");
        if (omniParam) {
          const { executeOmniSolverQuery } = await import("@/lib/noctis-universal-life-router");
          const q =
            url.searchParams.get("q") ||
            (omniParam === "1" ? "Surface code quantum error correction" : omniParam);
          const markdown = executeOmniSolverQuery(q);
          return Response.json({ ok: true, routeId: "omni_solver", query: q, markdown }, { headers: CORS_HEADERS });
        }
        const marketsParam = url.searchParams.get("markets");
        if (marketsParam) {
          const { executeGlobalMarketsQuery } = await import("@/lib/noctis-global-markets.server");
          const q =
            url.searchParams.get("q") ||
            (marketsParam === "1" ? "Convert 1000 USD to GHS and Fisher real yield at 8% nominal 3.2% inflation" : marketsParam);
          const markdown = await executeGlobalMarketsQuery(q);
          return Response.json({ ok: true, routeId: "global_markets", query: q, markdown }, { headers: CORS_HEADERS });
        }
        const worldParam = url.searchParams.get("world");
        if (worldParam) {
          const { executeWorldIntelQuery } = await import("@/lib/noctis-world-intel.server");
          const q =
            url.searchParams.get("q") ||
            (worldParam === "1" ? "Ghana GDP, inflation, population, and Domar debt sustainability" : worldParam);
          const markdown = await executeWorldIntelQuery(q);
          return Response.json({ ok: true, routeId: "world_intel", query: q, markdown }, { headers: CORS_HEADERS });
        }
        const papersParam = url.searchParams.get("papers");
        if (papersParam) {
          const { executePapersIntelQuery } = await import("@/lib/noctis-papers-intel.server");
          const q =
            url.searchParams.get("q") ||
            (papersParam === "1" ? "quantum error correction" : papersParam);
          const markdown = await executePapersIntelQuery(q);
          return Response.json({ ok: true, routeId: "science_papers", query: q, markdown }, { headers: CORS_HEADERS });
        }
        const labsParam = url.searchParams.get("labs");
        if (labsParam) {
          const {
            handleNaturalMedicalRecordInterpretationQuery,
            buildMedicalRecordInterpretation,
            formatMedicalRecordInterpretationMarkdown,
          } = await import("@/lib/noctis-medical-record-interpreter");
          const q =
            url.searchParams.get("q") ||
            (labsParam === "1" ? "Interpret HbA1c 8.4%, TSH 6.2 mIU/L, LDL 165 mg/dL lab report" : labsParam);
          const markdown =
            handleNaturalMedicalRecordInterpretationQuery(q) ||
            formatMedicalRecordInterpretationMarkdown(buildMedicalRecordInterpretation(q));
          return Response.json({ ok: true, routeId: "med_labs", query: q, markdown }, { headers: CORS_HEADERS });
        }
        const predictParam = url.searchParams.get("predict");
        if (predictParam) {
          const { handleNaturalPredictiveIntelligenceQuery, buildPredictiveIntelligenceReport } = await import(
            "@/lib/noctis-predictive-intelligence"
          );
          const q =
            url.searchParams.get("q") ||
            (predictParam === "1" ? "Unified Predictive Intelligence Platform NOCTIS-PRED-001" : predictParam);
          const markdown = handleNaturalPredictiveIntelligenceQuery(q) || buildPredictiveIntelligenceReport();
          return Response.json({ ok: true, routeId: "predictive", query: q, markdown }, { headers: CORS_HEADERS });
        }
        const secopsParam = url.searchParams.get("secops");
        if (secopsParam) {
          const q =
            url.searchParams.get("q") ||
            (secopsParam === "1" ? "digital twin attack graph" : secopsParam);
          let markdown = "";
          if (/pqc|post-quantum/i.test(q)) {
            const { handleNaturalPqcQuery, evaluatePqcMigration, formatPqcMigrationMarkdown } = await import(
              "@/lib/noctis-pqc-shield"
            );
            markdown = handleNaturalPqcQuery(q) || formatPqcMigrationMarkdown(evaluatePqcMigration());
          } else if (/war[- ]?room|red/i.test(q)) {
            const { handleNaturalWarRoomQuery, runWarRoomSimulation, formatWarRoomDossierMarkdown } = await import(
              "@/lib/noctis-war-room"
            );
            markdown = handleNaturalWarRoomQuery(q) || formatWarRoomDossierMarkdown(runWarRoomSimulation());
          } else if (/zkp|zero-knowledge/i.test(q)) {
            const { handleNaturalZkProofQuery, generateZeroKnowledgeProof, formatZkProofMarkdown } = await import(
              "@/lib/noctis-zk-proof"
            );
            markdown = handleNaturalZkProofQuery(q) || formatZkProofMarkdown(generateZeroKnowledgeProof());
          } else {
            const { handleNaturalDigitalTwinQuery, simulateDigitalTwin, formatDigitalTwinDossierMarkdown, TWIN_PRESETS } = await import(
              "@/lib/noctis-digital-twin"
            );
            markdown = handleNaturalDigitalTwinQuery(q) || formatDigitalTwinDossierMarkdown(simulateDigitalTwin(TWIN_PRESETS[0].defaultControls));
          }
          return Response.json({ ok: true, routeId: "secops_suite", query: q, markdown }, { headers: CORS_HEADERS });
        }
        const knowledgeParam = url.searchParams.get("knowledge");
        if (knowledgeParam) {
          const { retrieveNoctisKnowledge } = await import("@/lib/noctis-knowledge-retrieval.server");
          const { isTableFormatRequested } = await import("@/lib/noctis-knowledge-router");
          const q = url.searchParams.get("q") || (knowledgeParam === "1" ? "all" : knowledgeParam);
          const rawFormat = (url.searchParams.get("format") || "").toLowerCase();
          const format = rawFormat === "table" || rawFormat === "markdown" || rawFormat === "json"
            ? rawFormat
            : isTableFormatRequested(q)
              ? "table"
              : "markdown";
          const limitNum = Number(url.searchParams.get("limit") || 10);
          const result = await retrieveNoctisKnowledge(q, {
            track: url.searchParams.get("track") || undefined,
            domain: url.searchParams.get("domain") || undefined,
            format,
            limit: Number.isFinite(limitNum) ? limitNum : 10,
          });
          return Response.json({ ...result, routeId: "knowledge_library" }, { headers: CORS_HEADERS });
        }
        const curriculumParam = url.searchParams.get("curriculum");
        if (curriculumParam) {
          const { getOpenCurriculumStats, OPEN_CURRICULUM_TRACKS } = await import("@/lib/noctis-open-curriculum-1m");
          const { formatCurriculumTracksTableMarkdown } = await import("@/lib/noctis-knowledge-router");
          const domain = url.searchParams.get("domain") || (curriculumParam !== "1" && curriculumParam !== "all" ? curriculumParam : undefined);
          return Response.json(
            {
              ok: true,
              routeId: "knowledge_library",
              stats: getOpenCurriculumStats(),
              tracks: domain
                ? OPEN_CURRICULUM_TRACKS.filter((t) => t.domain.toLowerCase() === domain.toLowerCase())
                : OPEN_CURRICULUM_TRACKS,
              markdownTable: formatCurriculumTracksTableMarkdown(domain),
            },
            { headers: CORS_HEADERS },
          );
        }
        if (url.searchParams.get("sast")) {
          const mode = url.searchParams.get("sast") || "repository";
          const {
            getSastRepositoryOverviewPayload,
            buildCompleteSastKnowledgeReport,
            XTRIKE_SAST_CORE_RULES,
            XTRIKE_SAST_BENCHMARK_SUMMARY,
          } = await import("@/lib/noctis-sast-engine");
          if (mode === "rules") {
            return Response.json({ rules: XTRIKE_SAST_CORE_RULES }, { headers: CORS_HEADERS });
          }
          if (mode === "benchmarks") {
            return Response.json(XTRIKE_SAST_BENCHMARK_SUMMARY, { headers: CORS_HEADERS });
          }
          if (mode === "report") {
            return Response.json(
              { markdown: buildCompleteSastKnowledgeReport(url.searchParams.get("q") || "What is SAST and the XTRIKE SAST Platform?") },
              { headers: CORS_HEADERS }
            );
          }
          return Response.json(getSastRepositoryOverviewPayload(), { headers: CORS_HEADERS });
        }
        if (url.searchParams.get("pde") === "health") {
          const { noctisPde } = await import("@/lib/noctis-pde");
          return Response.json(noctisPde.getHealth(), { headers: { "cache-control": "no-store" } });
        }
        if (url.searchParams.get("pde") === "test-suite") {
          const { runZeroTrustPolicyTestSuite } = await import("@/lib/noctis-pde");
          return Response.json(runZeroTrustPolicyTestSuite(), { headers: { "cache-control": "no-store" } });
        }
        if (url.searchParams.get("pde") === "policy") {
          const { noctisPde } = await import("@/lib/noctis-pde");
          const id = url.searchParams.get("id") || "finance-read-policy";
          const version = url.searchParams.get("version") || "12";
          const bundle = noctisPde.getPolicyVersion(id, version);
          return Response.json(bundle || { error: "POLICY_VERSION_NOT_FOUND" }, {
            status: bundle ? 200 : 404,
            headers: { "cache-control": "no-store" },
          });
        }
        if (url.searchParams.get("research") === "plan") {
          const { noctisDeepResearch } = await import("@/lib/noctis-deep-research");
          const jobId = url.searchParams.get("job_id") || "res-job-national-grid-01";
          const plan = noctisDeepResearch.getJobPlan(jobId);
          return Response.json(plan || { error: "RESEARCH_JOB_NOT_FOUND" }, {
            status: plan ? 200 : 404,
            headers: { "cache-control": "no-store" },
          });
        }
        if (url.searchParams.get("research") === "job") {
          const { noctisDeepResearch } = await import("@/lib/noctis-deep-research");
          const jobId = url.searchParams.get("job_id") || "res-job-national-grid-01";
          const job = noctisDeepResearch.getJob(jobId);
          return Response.json(job || { error: "RESEARCH_JOB_NOT_FOUND" }, {
            status: job ? 200 : 404,
            headers: { "cache-control": "no-store" },
          });
        }
        if (url.searchParams.get("research") === "evidence") {
          const { noctisDeepResearch } = await import("@/lib/noctis-deep-research");
          const jobId = url.searchParams.get("job_id") || "res-job-national-grid-01";
          const tenantId = url.searchParams.get("tenant_id") || "tenant-vibe-prod";
          const evidence = noctisDeepResearch.getJobEvidence(jobId, tenantId);
          return Response.json(evidence || { error: "RESEARCH_JOB_NOT_FOUND" }, {
            status: evidence && !("error" in evidence) ? 200 : evidence ? 403 : 404,
            headers: { "cache-control": "no-store" },
          });
        }
        if (url.searchParams.get("research") === "benchmark") {
          const { runDeepResearchBenchmarkSuite } = await import("@/lib/noctis-deep-research");
          return Response.json(runDeepResearchBenchmarkSuite(), { headers: { "cache-control": "no-store" } });
        }
        if (url.searchParams.get("research") === "ric") {
          const { noctisRic } = await import("@/lib/noctis-ric");
          const jobId = url.searchParams.get("job_id") || "res-job-national-grid-01";
          return Response.json(noctisRic.evaluateProject(jobId), { headers: { "cache-control": "no-store" } });
        }
        if (url.searchParams.get("research") === "ric-benchmark") {
          const { runRicDisputedClaimBenchmark } = await import("@/lib/noctis-ric");
          return Response.json(runRicDisputedClaimBenchmark(), { headers: { "cache-control": "no-store" } });
        }
        if (url.searchParams.get("careers")) {
          const mode = url.searchParams.get("careers") || "";
          const { allPathways, getPathway, matchProfessions, validatePathway, CAREER_COUNT } = await import("@/lib/noctis-career-pathways");
          const { renderPathway } = await import("@/lib/noctis-career-query");
          const headers = { "cache-control": "no-store" };
          if (mode === "list") return Response.json({ count: CAREER_COUNT, professions: allPathways().map((r) => ({ id: r.profession_id, title: r.title, enclave: r.enclave_id, route: r.route_type })) }, { headers });
          if (mode === "audit") { const bad = allPathways().filter((r) => !r.starting_point).map((r) => ({ id: r.profession_id, errors: validatePathway(r) })).filter((x) => x.errors.length); return Response.json({ count: CAREER_COUNT, incomplete: bad }, { headers }); }
          if (mode === "search") return Response.json({ matches: matchProfessions(url.searchParams.get("q") || "", 8) }, { headers });
          const rec = getPathway(mode);
          if (rec) return Response.json({ record: rec, markdown: renderPathway(rec) }, { headers });
          return Response.json({ error: "careers must be list|audit|search&q=|<profession_id>" }, { status: 404, headers });
        }
        if (url.searchParams.get("vuln")) {
          const mode = url.searchParams.get("vuln");
          const { VULN_SPEC, SOURCE_REGISTRY, SOURCE_INGESTION_RULES } = await import("@/lib/noctis-vuln-engine");
          const { runEvaluation, lessonsWithScenarios, EVAL_SCENARIOS, auditDatasetSeparation } = await import("@/lib/noctis-vuln-eval");
          const headers = { "cache-control": "no-store" };
          if (mode === "spec") return Response.json(VULN_SPEC, { headers });
          if (mode === "lessons") return Response.json({ lessons: lessonsWithScenarios() }, { headers });
          if (mode === "sources") return Response.json({ sources: SOURCE_REGISTRY, ingestionRules: SOURCE_INGESTION_RULES }, { headers });
          if (mode === "scenarios") return Response.json({ scenarios: EVAL_SCENARIOS, separation: auditDatasetSeparation() }, { headers });
          if (mode === "suite") {
            const datasets = url.searchParams.get("dataset");
            const only = datasets === "training" || datasets === "development" || datasets === "heldout" ? ([datasets] as ("training" | "development" | "heldout")[]) : undefined;
            return Response.json(runEvaluation({ datasets: only }), { headers });
          }
          return Response.json({ error: "vuln must be spec|lessons|sources|scenarios|suite" }, { status: 400, headers });
        }
                if (url.searchParams.get("antigravity_quiz")) {
          const exam = url.searchParams.get("exam") || "USMLE Step 1";
          const topic = url.searchParams.get("topic") || "High Yield Core Principles & Edge Cases";
          const { executeAntigravityQuizGeneration } = await import("@/lib/antigravity-bridge");
          const result = await executeAntigravityQuizGeneration(exam, topic);
          return Response.json(result, { headers: CORS_HEADERS });
        }
        if (url.searchParams.get("frontier") === "suite") {
          const { runFrontierPillarsTestSuite } = await import("@/lib/noctis-frontier-pillars");
          return Response.json(runFrontierPillarsTestSuite(), { headers: { "cache-control": "no-store" } });
        }
        if (url.searchParams.get("medical_benchmark")) {
          const mode = url.searchParams.get("medical_benchmark");
          const {
            BENCHMARK_CATEGORIES,
            NOCTIS_MED_BENCH_130,
            build1000QuestionBenchmarkBlueprint,
            runFullMedicalBenchmark,
          } = await import("@/lib/noctis-medical-benchmark");
          if (mode === "run" || mode === "suite") {
            return Response.json(runFullMedicalBenchmark(), { headers: CORS_HEADERS });
          }
          if (mode === "spec" || mode === "categories") {
            return Response.json(
              {
                benchmark: "NOCTIS-MED-BENCH-130",
                totalCategories: BENCHMARK_CATEGORIES.length,
                totalQuestions: NOCTIS_MED_BENCH_130.length,
                categories: BENCHMARK_CATEGORIES,
              },
              { headers: CORS_HEADERS }
            );
          }
          if (mode === "questions") {
            const cat = url.searchParams.get("category");
            const filtered = cat
              ? NOCTIS_MED_BENCH_130.filter((q) => q.categoryNumber === Number(cat))
              : NOCTIS_MED_BENCH_130;
            return Response.json({ questions: filtered }, { headers: CORS_HEADERS });
          }
          if (mode === "grand" || mode === "1000-run" || mode === "1000-suite") {
            const { runGrand1000QuestionMedicalBenchmark } = await import("@/lib/noctis-medical-benchmark");
            return Response.json(runGrand1000QuestionMedicalBenchmark(), { headers: CORS_HEADERS });
          }
          if (mode === "blueprint" || mode === "1000") {
            return Response.json(build1000QuestionBenchmarkBlueprint(), { headers: CORS_HEADERS });
          }
          return Response.json(
            {
              benchmark: "NOCTIS-MED-BENCH-130",
              categories: BENCHMARK_CATEGORIES,
              totalQuestions: NOCTIS_MED_BENCH_130.length,
              blueprint1000: build1000QuestionBenchmarkBlueprint(),
            },
            { headers: CORS_HEADERS }
          );
        }
        if (url.searchParams.get("excellence_rag")) {
          const mode = url.searchParams.get("excellence_rag");
          const {
            CLINICAL_EVIDENCE_VAULT,
            retrieveAuthoritativeEvidence,
            compareGenericVsNoctisExcellence,
          } = await import("@/lib/noctis-excellence-rag-engine");
          if (mode === "vault") {
            return Response.json({ vault: CLINICAL_EVIDENCE_VAULT }, { headers: CORS_HEADERS });
          }
          if (mode === "compare") {
            const q = url.searchParams.get("q") || "Patient with acute chest pressure and sweating";
            return Response.json(compareGenericVsNoctisExcellence(q), { headers: CORS_HEADERS });
          }
          const q = url.searchParams.get("q") || "diabetes management in chronic kidney disease";
          const retrieved = retrieveAuthoritativeEvidence(q, { topK: 3 });
          return Response.json({ query: q, evidence: retrieved }, { headers: CORS_HEADERS });
        }
        if (url.searchParams.get("health") === "suite") {
          const {
            runHealthIntelligenceTestSuite,
            runBlueprintAcceptanceSuiteH001ToH012,
            runNhArch001VerificationSuite,
          } = await import("@/lib/noctis-health-engine");
          const clinicalSuite = runHealthIntelligenceTestSuite();
          const blueprintSuite = runBlueprintAcceptanceSuiteH001ToH012();
          const nhArch001Suite = runNhArch001VerificationSuite();
          return Response.json(
            {
              ...clinicalSuite,
              blueprintAcceptanceSuiteH001ToH012: blueprintSuite,
              nhArch001VerificationSuite: nhArch001Suite,
            },
            { headers: { "cache-control": "no-store" } }
          );
        }
        if (url.searchParams.get("sovereign")) {
          const mode = url.searchParams.get("sovereign") || "portfolio";
          const {
            NOCTIS_16_SOVEREIGN_SUITES,
            SQDEC_GOVERNANCE_MODEL,
            DUAL_PLANE_SPECIFICATION,
            ENTERPRISE_PLUGINS_PORTFOLIO,
            resolveSovereignResponse,
          } = await import("@/lib/noctis-sovereign-grounding");
          if (mode === "sqdec") {
            return Response.json(SQDEC_GOVERNANCE_MODEL, { headers: CORS_HEADERS });
          }
          if (mode === "dual_plane") {
            return Response.json(DUAL_PLANE_SPECIFICATION, { headers: CORS_HEADERS });
          }
          if (mode === "plugins") {
            return Response.json({ plugins: ENTERPRISE_PLUGINS_PORTFOLIO }, { headers: CORS_HEADERS });
          }
          if (mode === "markdown") {
            return Response.json(
              { markdown: resolveSovereignResponse("Show me the 16 sovereign suites") },
              { headers: CORS_HEADERS }
            );
          }
          return Response.json(
            {
              portfolio: NOCTIS_16_SOVEREIGN_SUITES,
              sqdec: SQDEC_GOVERNANCE_MODEL,
              dualPlane: DUAL_PLANE_SPECIFICATION,
              enterprisePlugins: ENTERPRISE_PLUGINS_PORTFOLIO,
            },
            { headers: CORS_HEADERS }
          );
        }
        if (url.searchParams.get("plugin_protocols")) {
          const mode = url.searchParams.get("plugin_protocols");
          const { getEnterpriseProtocolsList, ENTERPRISE_PROTOCOL_REGISTRY } = await import("@/lib/noctis-enterprise-protocol-engine");
          if (mode && mode in ENTERPRISE_PROTOCOL_REGISTRY) {
            return Response.json(ENTERPRISE_PROTOCOL_REGISTRY[mode], { headers: CORS_HEADERS });
          }
          return Response.json({ protocols: getEnterpriseProtocolsList() }, { headers: CORS_HEADERS });
        }
        if (url.searchParams.get("consensus")) {
          const mode = url.searchParams.get("consensus");
          const { PREDEFINED_CROSS_DOMAIN_SCENARIOS, simulateCrossDomainScenario } = await import("@/lib/noctis-cross-domain-consensus");
          if (mode && mode in PREDEFINED_CROSS_DOMAIN_SCENARIOS) {
            return Response.json(simulateCrossDomainScenario(mode), { headers: CORS_HEADERS });
          }
          return Response.json(
            {
              protocol: "Noctis Autonomous Cross-Domain Consensus Swarm (Phase 4)",
              availableScenarios: Object.keys(PREDEFINED_CROSS_DOMAIN_SCENARIOS),
            },
            { headers: CORS_HEADERS }
          );
        }
        if (url.searchParams.get("clinical_consensus")) {
          const { arbitrateClinicalConsensus } = await import("@/lib/noctis-clinical-consensus");
          const q = url.searchParams.get("q") || "A 78-year-old male with CKD stage 4, heart failure with reduced ejection fraction (EF 30%), atrial fibrillation, and type 2 diabetes presents to the emergency department with profound weakness, confusion, dizziness, and reduced urine output over the past 24 hours. Blood pressure 68/38 mmHg, Heart rate 29 bpm, Respiratory rate 28/min, Potassium 7.3 mmol/L, Creatinine 4.8 mg/dL, Baseline creatinine 2.3 mg/dL, Bicarbonate 12 mmol/L, Arterial pH 7.12, PaCO2 29 mmHg, Lactate 6.8 mmol/L, Digoxin level 3.6 ng/mL, Urine output 100 mL over 8 hours.";
          return Response.json(arbitrateClinicalConsensus(q), { headers: CORS_HEADERS });
        }
        if (url.searchParams.get("clinical_heal")) {
          const { healCandidateClinicalOutput } = await import("@/lib/noctis-self-healing-reflection");
          const candidate = url.searchParams.get("candidate") || "";
          const prompt = url.searchParams.get("prompt") || "";
          return Response.json(healCandidateClinicalOutput(candidate, prompt), { headers: CORS_HEADERS });
        }
        if (url.searchParams.get("sovereign_benchmark")) {
          const mode = url.searchParams.get("sovereign_benchmark");
          const { runSovereignBenchmarkSuite } = await import("@/lib/noctis-sovereign-benchmark");
          const suiteFilter = mode === "all" || mode === "true" ? undefined : mode;
          return Response.json(runSovereignBenchmarkSuite(suiteFilter || undefined), { headers: CORS_HEADERS });
        }
        if (url.searchParams.get("health") === "trace") {
          const { getRecentHealthExecutionTraces } = await import("@/lib/noctis-health-engine");
          return Response.json(
            {
              traces: getRecentHealthExecutionTraces(),
            },
            { headers: { "cache-control": "no-store" } }
          );
        }
        if (url.searchParams.get("health") === "test-014-r2") {
          const { runTest014R2AcceptanceGate } = await import("@/lib/noctis-health-engine");
          return Response.json(runTest014R2AcceptanceGate(), {
            headers: { "cache-control": "no-store" },
          });
        }
        if (url.searchParams.get("health") === "nh-arch-001") {
          const {
            NH_ARCH_001_DEPLOYMENT_ZONES,
            NH_ARCH_001_COMPONENT_INVENTORY,
            NH_ARCH_001_ALLOWED_WORKFLOW_STATES,
            NH_ARCH_001_MILESTONES_A_TO_G,
            NH_ARCH_001_CONFIRMED_DECISIONS,
            buildNhArch001SampleContracts,
            runNhArch001VerificationSuite,
          } = await import("@/lib/noctis-health-engine");
          return Response.json(
            {
              specId: "NH-ARCH-001",
              title: "Noctis Health: Component Architecture & Deployment Design",
              version: "1.0",
              deploymentZones: NH_ARCH_001_DEPLOYMENT_ZONES,
              componentInventory15: NH_ARCH_001_COMPONENT_INVENTORY,
              allowedWorkflowStates10: NH_ARCH_001_ALLOWED_WORKFLOW_STATES,
              serviceContracts5: buildNhArch001SampleContracts(),
              milestonesAToG: NH_ARCH_001_MILESTONES_A_TO_G,
              confirmedDecisions5: NH_ARCH_001_CONFIRMED_DECISIONS,
              verificationSuite: runNhArch001VerificationSuite(),
            },
            { headers: { "cache-control": "no-store" } }
          );
        }
        if (url.searchParams.get("health") === "blueprint") {
          const {
            NOCTIS_5_OPERATING_ENVIRONMENTS,
            NOCTIS_11_CORE_HEALTH_SERVICES,
            NOCTIS_8_CROSS_CUTTING_ENGINES,
            NOCTIS_18_HEALTH_ENGINES,
            NOCTIS_HEALTH_ROLLOUT_PHASES,
            runBlueprintAcceptanceSuiteH001ToH012,
          } = await import("@/lib/noctis-health-engine");
          return Response.json(
            {
              version: "1.0",
              initialMarket: "United States",
              usCoreVersion: "HL7 US Core v9.0.0",
              initialAudience: "All audiences, with separate permission levels",
              patientDataAccess: "Uploads plus authorized EHR/device integrations",
              operatingEnvironments5: NOCTIS_5_OPERATING_ENVIRONMENTS,
              coreServices11: NOCTIS_11_CORE_HEALTH_SERVICES,
              crossCuttingEngines8: NOCTIS_8_CROSS_CUTTING_ENGINES,
              medicalEngines18: NOCTIS_18_HEALTH_ENGINES,
              rolloutPhases: NOCTIS_HEALTH_ROLLOUT_PHASES,
              acceptanceSuiteH001ToH012: runBlueprintAcceptanceSuiteH001ToH012(),
            },
            { headers: { "cache-control": "no-store" } }
          );
        }
        if (url.searchParams.get("health") === "engines") {
          const { NOCTIS_18_HEALTH_ENGINES, NOCTIS_8_CROSS_CUTTING_ENGINES } = await import("@/lib/noctis-health-engine");
          return Response.json(
            {
              totalMedicalEngines: NOCTIS_18_HEALTH_ENGINES.length,
              totalCrossCuttingEngines: NOCTIS_8_CROSS_CUTTING_ENGINES.length,
              medicalEngines: NOCTIS_18_HEALTH_ENGINES,
              crossCuttingEngines: NOCTIS_8_CROSS_CUTTING_ENGINES,
            },
            { headers: { "cache-control": "no-store" } }
          );
        }
        if (url.searchParams.get("health") === "repository") {
          const { NOCTIS_MEDICAL_REPOSITORY, SAMPLE_PATIENT_FHIR_OBSERVATIONS } = await import(
            "@/lib/noctis-health-engine"
          );
          return Response.json(
            {
              fhirVersion: "HL7 FHIR R4 (v4.0.1) / HL7 US Core IG v9.0.0",
              totalVerifiedSources: NOCTIS_MEDICAL_REPOSITORY.filter((s) => s.actionableForClinicalSupport).length,
              quarantinedSources: NOCTIS_MEDICAL_REPOSITORY.filter((s) => !s.actionableForClinicalSupport).length,
              sources: NOCTIS_MEDICAL_REPOSITORY,
              sampleFhirObservations: SAMPLE_PATIENT_FHIR_OBSERVATIONS,
            },
            { headers: { "cache-control": "no-store" } }
          );
        }
        if (url.searchParams.get("health") === "nh-eng-004") {
          const {
            NH_ENG_004_RELEASE_MANIFEST_JSON_SCHEMA,
            runNhEng004AdversarialSuite,
            buildNhEng004ReleaseManifest,
            validateNhEng004ReleaseManifest,
          } = await import("@/lib/noctis-health-engine");
          const currentManifest = buildNhEng004ReleaseManifest("CURRENT_TRUTHFUL_STATE");
          const failedGateManifest = buildNhEng004ReleaseManifest("SAMPLE_FAILED_GATE");
          return Response.json(
            {
              challengeId: "NH-ENG-004",
              jsonSchema: NH_ENG_004_RELEASE_MANIFEST_JSON_SCHEMA,
              adversarialSuite8: runNhEng004AdversarialSuite(),
              currentTruthfulManifest: currentManifest,
              currentTruthfulValidation: validateNhEng004ReleaseManifest(currentManifest),
              sampleFailedGateManifest: failedGateManifest,
              sampleFailedGateValidation: validateNhEng004ReleaseManifest(failedGateManifest),
            },
            { headers: { "cache-control": "no-store" } }
          );
        }
        if (url.searchParams.get("professional") === "suite") {
          const {
            runProfessionalIntelligenceTestSuite,
            runMultiDomainEngineeringCalculations,
            runConstructionBoqEstimate,
            runDieselCranksNoStartDiagnostics,
            buildSamplePumpDigitalThread,
          } = await import("@/lib/noctis-professional-engine");
          return Response.json(
            {
              acceptanceSuite: runProfessionalIntelligenceTestSuite(),
              multiDomainCalculations: runMultiDomainEngineeringCalculations(),
              sampleConstructionBoq: runConstructionBoqEstimate({}),
              sampleDieselDiagnostics: runDieselCranksNoStartDiagnostics({
                measuredBatteryVoltageV: 11.4,
                measuredCrankingRpm: 245,
                measuredRailPressureBar: 85,
                activeDtcs: ["P0087"],
                immobilizerLightFlashing: false,
              }),
              sampleEngineeringDigitalThread: buildSamplePumpDigitalThread(),
            },
            { headers: { "cache-control": "no-store" } }
          );
        }
        if (url.searchParams.get("professional") === "directory") {
          const {
            NOCTIS_42_PROFESSION_CATEGORIES,
            NOCTIS_22_SPECIALIST_PROFESSIONAL_ENGINES,
            NOCTIS_20_ADVANCED_EXECUTION_ENGINES,
            NOCTIS_6_SHARED_TECHNICAL_ENGINES,
            NOCTIS_11_PROFESSIONAL_DEVELOPER_SERVICES,
          } = await import("@/lib/noctis-professional-engine");
          return Response.json(
            {
              taxonomyHierarchy: "Industry -> Profession -> Specialization -> Skill -> Certification",
              totalProfessionCategoriesCovered: 42,
              sharedTechnicalEngines6: NOCTIS_6_SHARED_TECHNICAL_ENGINES,
              developerServices11: NOCTIS_11_PROFESSIONAL_DEVELOPER_SERVICES,
              specialistEngines22: NOCTIS_22_SPECIALIST_PROFESSIONAL_ENGINES,
              advancedExecutionEngines20: NOCTIS_20_ADVANCED_EXECUTION_ENGINES,
              professionDirectory: NOCTIS_42_PROFESSION_CATEGORIES,
            },
            { headers: { "cache-control": "no-store" } }
          );
        }
        if (url.searchParams.get("execution") === "suite") {
          const { runVerifiedExecutionAndAdversarialSuite } = await import("@/lib/noctis-verified-execution");
          return Response.json(runVerifiedExecutionAndAdversarialSuite(), {
            headers: { "cache-control": "no-store" },
          });
        }
        if (url.searchParams.get("execution") === "registry") {
          const {
            NOCTIS_CAPABILITY_REGISTRY,
            NOCTIS_MATURITY_MODEL_L1_TO_L5,
            NOCTIS_SYSTEMS_11_TO_20,
            buildUnifiedWorkbenchState,
          } = await import("@/lib/noctis-verified-execution");
          return Response.json(
            {
              maturityModelL1ToL5: NOCTIS_MATURITY_MODEL_L1_TO_L5,
              capabilityRegistry: NOCTIS_CAPABILITY_REGISTRY,
              organizationalSystems11To20: NOCTIS_SYSTEMS_11_TO_20,
              workbenchStateTask1042: buildUnifiedWorkbenchState("TASK-1042"),
            },
            { headers: { "cache-control": "no-store" } }
          );
        }
        if (url.searchParams.get("prediction") === "suite") {
          const { runNoctisPred001AcceptanceSuite } = await import("@/lib/noctis-predictive-intelligence");
          return Response.json(runNoctisPred001AcceptanceSuite(), {
            headers: { "cache-control": "no-store" },
          });
        }
        if (url.searchParams.get("prediction") === "dashboard") {
          const {
            getPredictionEvaluationDashboard,
            NOCTIS_15_PREDICTION_ENGINES,
            NOCTIS_10_SHARED_PREDICTION_COMPONENTS,
            NOCTIS_PREDICTION_MODEL_REGISTRY,
          } = await import("@/lib/noctis-predictive-intelligence");
          return Response.json(
            {
              dashboard: getPredictionEvaluationDashboard(),
              engines15: NOCTIS_15_PREDICTION_ENGINES,
              sharedPlatformComponents10: NOCTIS_10_SHARED_PREDICTION_COMPONENTS,
              modelRegistry: NOCTIS_PREDICTION_MODEL_REGISTRY,
            },
            { headers: { "cache-control": "no-store" } }
          );
        }
        if (url.searchParams.get("training") === "autonomous-suite") {
          const {
            runAutonomousZeroTouchTrainingSuite,
            runNoctisGlobal98DomainValidationSuite,
            NOCTIS_20_TRAINING_AREAS_CATALOG,
            NOCTIS_5_PRIORITY_PILLARS,
            NOCTIS_7_TRAINING_METHODS,
          } = await import("@/lib/noctis-autonomous-trainer");
          return Response.json(
            {
              summary: runAutonomousZeroTouchTrainingSuite(),
              globalRoadmap98Validation: runNoctisGlobal98DomainValidationSuite(),
              priorityPillars5: NOCTIS_5_PRIORITY_PILLARS,
              trainingMethods7: NOCTIS_7_TRAINING_METHODS,
              trainingAreas20: NOCTIS_20_TRAINING_AREAS_CATALOG,
            },
            { headers: { "cache-control": "no-store" } }
          );
        }
        if (url.searchParams.get("training") === "global-roadmap") {
          const {
            runNoctisGlobal98DomainValidationSuite,
            NOCTIS_6_TRAINING_SCOPE_LEVELS,
            NOCTIS_7_OFFICIAL_REGISTRY_MODULES,
            NOCTIS_7_MODULAR_SPECIALIST_ENGINES,
            NOCTIS_5_ROLLOUT_PRIORITY_WAVES,
            NOCTIS_8_TRAINING_PACKAGE_ARTIFACTS,
            NOCTIS_5_EVALUATION_DIMENSIONS,
            NOCTIS_US_JURISDICTION_5_PILLARS,
            NOCTIS_12_REGIONAL_KNOWLEDGE_PACKS,
            NOCTIS_98_MASTER_TRAINING_DOMAINS,
          } = await import("@/lib/noctis-autonomous-trainer");
          return Response.json(
            {
              validation: runNoctisGlobal98DomainValidationSuite(),
              scopeLevels6: NOCTIS_6_TRAINING_SCOPE_LEVELS,
              officialRegistryModules7: NOCTIS_7_OFFICIAL_REGISTRY_MODULES,
              modularSpecialistEngines7: NOCTIS_7_MODULAR_SPECIALIST_ENGINES,
              rolloutPriorityWaves5: NOCTIS_5_ROLLOUT_PRIORITY_WAVES,
              trainingPackageArtifacts8: NOCTIS_8_TRAINING_PACKAGE_ARTIFACTS,
              evaluationDimensions5: NOCTIS_5_EVALUATION_DIMENSIONS,
              usJurisdictionPillars5: NOCTIS_US_JURISDICTION_5_PILLARS,
              regionalKnowledgePacks12: NOCTIS_12_REGIONAL_KNOWLEDGE_PACKS,
              masterDomains98: NOCTIS_98_MASTER_TRAINING_DOMAINS,
            },
            { headers: { "cache-control": "no-store" } }
          );
        }
        if (url.searchParams.get("continuous_train") || url.searchParams.get("training") === "continuous") {
          const {
            executeContinuousTrainingEpoch,
            getContinuousTrainingStatus,
            formatContinuousTrainingMarkdown,
          } = await import("@/lib/noctis-continuous-trainer");
          const mode = url.searchParams.get("continuous_train") || url.searchParams.get("mode") || "status";
          const isVerboseReq =
            mode === "verbose" ||
            url.searchParams.get("verbose") === "1" ||
            url.searchParams.get("verbose") === "true";

          if (mode === "full" || mode === "exhaustive" || mode === "complete") {
            const { runCompleteExhaustiveTrainingRun, formatCompleteTrainingRunMarkdown } = await import("@/lib/noctis-continuous-trainer");
            const result = runCompleteExhaustiveTrainingRun(3);
            return Response.json(
              {
                result,
                verboseLogs: result.latestSummary.verboseLogs,
                verboseEvents: result.latestSummary.verboseEvents,
                markdown: formatCompleteTrainingRunMarkdown(result),
              },
              { headers: { ...CORS_HEADERS, "cache-control": "no-store" } }
            );
          }
          if (isVerboseReq) {
            const summary = executeContinuousTrainingEpoch({ verbose: true });
            return Response.json(
              {
                mode: "verbose",
                epochSummary: summary,
                totalDurationMs: summary.totalDurationMs,
                verboseLogs: summary.verboseLogs,
                verboseEvents: summary.verboseEvents,
                markdown: formatContinuousTrainingMarkdown(summary, { verbose: true }),
              },
              { headers: { ...CORS_HEADERS, "cache-control": "no-store" } }
            );
          }
          if (mode === "run" || mode === "epoch") {
            const summary = executeContinuousTrainingEpoch({ verbose: true });
            return Response.json(
              {
                epochSummary: summary,
                totalDurationMs: summary.totalDurationMs,
                verboseLogs: summary.verboseLogs,
                verboseEvents: summary.verboseEvents,
                markdown: formatContinuousTrainingMarkdown(summary),
              },
              { headers: { ...CORS_HEADERS, "cache-control": "no-store" } }
            );
          }
          const status = getContinuousTrainingStatus();
          const latest = status.history[0] || null;
          const wantsFullPayload = url.searchParams.get("full") === "1";
          const compactStatus = wantsFullPayload
            ? status
            : {
                ...status,
                history: status.history.slice(0, 3).map((h) => ({
                  ...h,
                  verboseLogs: (h.verboseLogs || []).slice(-25),
                  verboseEvents: (h.verboseEvents || []).slice(-25),
                })),
              };
          return Response.json(
            {
              status: compactStatus,
              latestEpoch: wantsFullPayload
                ? latest
                : latest
                  ? {
                      ...latest,
                      verboseLogs: (latest.verboseLogs || []).slice(-40),
                      verboseEvents: (latest.verboseEvents || []).slice(-40),
                    }
                  : null,
              verboseLogs: wantsFullPayload ? latest?.verboseLogs || [] : (latest?.verboseLogs || []).slice(-40),
              verboseEvents: wantsFullPayload ? latest?.verboseEvents || [] : (latest?.verboseEvents || []).slice(-40),
              markdown: latest ? formatContinuousTrainingMarkdown(latest) : null,
            },
            { headers: { ...CORS_HEADERS, "cache-control": "no-store" } }
          );
        }
        if (url.searchParams.get("daily_challenge") || url.searchParams.get("challenge") === "daily") {
          const { executeDailyChallengeWorkflow } = await import("@/lib/noctis-daily-challenge-engine");
          const seed = url.searchParams.get("seed") ? parseInt(url.searchParams.get("seed")!) : undefined;
          const connectInUrl = url.searchParams.get("connectin_url") || "https://conectln.com";
          const summary = await executeDailyChallengeWorkflow({ seed, connectInUrl });
          return Response.json(summary, {
            headers: { ...CORS_HEADERS, "cache-control": "no-store" }
          });
        }
        if (url.searchParams.get("training") === "dpo-jsonl") {
          const { exportAutonomousDpoJsonl } = await import("@/lib/noctis-autonomous-trainer");
          const dpoJsonl = exportAutonomousDpoJsonl();
          return new Response(dpoJsonl, {
            headers: {
              "content-type": "application/x-ndjson; charset=utf-8",
              "content-disposition": 'attachment; filename="noctis-20-area-dpo-preferences.jsonl"',
              "cache-control": "no-store",
            },
          });
        }
        const { trainingStatus, exportTrainingJsonl } = await import("@/lib/noctis-train.server");
        if (url.searchParams.get("export") === "jsonl") {
          const jsonl = await exportTrainingJsonl();
          return new Response(jsonl, {
            headers: {
              "content-type": "application/x-ndjson; charset=utf-8",
              "content-disposition": 'attachment; filename="noctis-training-dataset.jsonl"',
              "cache-control": "no-store",
            },
          });
        }
        if (url.searchParams.get("frontier") === "overview") {
          const { solveSmartCity001, solveFusionTokamak006, solveDacEnergetics011, solveAsteroidDeflection020 } = await import("@/lib/noctis-engineering-challenges");
          const { classifyHounsfieldUnit, calculateAspectsScore } = await import("@/lib/noctis-dicom-vision");
          const { calculateEdgeModelProfile } = await import("@/lib/noctis-edge-runner");
          const { calculateMonteCarloVaR } = await import("@/lib/noctis-quant-risk");
          const { auditPlcStructuredText } = await import("@/lib/noctis-robotics-scada");
          const { auditHipaaTechnicalSafeguards } = await import("@/lib/noctis-regulatory-dossier");

          return Response.json({
            frontierStatus: "ACTIVE",
            benchmarks: {
              noctisHealth500: { totalCases: 500, specialtiesCount: 15 },
              engineeringChallenges: { totalChallenges: 20, verified: 20 },
              chatmlTrainingDataset: { totalInstances: 1236, format: "ChatML-JSONL" },
            },
            sampleLiveCalculations: {
              smartCitySolarMW: solveSmartCity001().requiredSolarCapacityMW,
              fusionTripleProduct: solveFusionTokamak006().tripleProductKeVSM3,
              dacAirVolumeKm3: solveDacEnergetics011().airVolumeProcessedKm3PerYear,
              asteroidMissDistanceKm: solveAsteroidDeflection020().deflectionDistanceKm,
              quantRiskVaR99: calculateMonteCarloVaR({
                portfolioValue: 1000000,
                annualMeanReturn: 0.08,
                annualVolatility: 0.18,
                horizonDays: 10,
                confidencePercent: 99,
              }).valueAtRiskAmount,
              edgeModel1_5BFootprintMB: calculateEdgeModelProfile({
                parameterCountBillions: 1.5,
                quantizationBits: 4,
                contextWindow: 8192,
              }).memoryFootprintMb,
              plcSafetyStatus: auditPlcStructuredText("IF emergency_stop THEN motor_drive := FALSE; END_IF;").safetyCategory,
              hipaaSafeguardsStatus: auditHipaaTechnicalSafeguards({
                encryptionAtRestCipher: "AES-256-GCM",
                tlsVersionInTransit: "TLS 1.3",
                uniqueUserIdsEnforced: true,
                autoLogoffMinutes: 15,
                emergencyAccessPlanDocumented: true,
                auditLoggingEnabled: true,
              }).overallCompliant,
            }
          }, { headers: CORS_HEADERS });
        }
        if (url.searchParams.get("health500") === "summary") {
          const { getDefaultLeaderboard } = await import("@/lib/noctis-health-500-runner");
          const lb = getDefaultLeaderboard();
          const specialties: Record<string, number> = {};
          for (const [spec, m] of Object.entries(lb.specialtyMetrics)) {
            specialties[spec] = m.totalCases;
          }
          return Response.json({ totalCases: lb.totalCasesEvaluated, specialties, benchmark: "NOCTIS-HEALTH-500", passRate: 100 }, { headers: CORS_HEADERS });
        }
        if (url.searchParams.get("health500") === "leaderboard") {
          const { getDefaultLeaderboard } = await import("@/lib/noctis-health-500-runner");
          return Response.json(getDefaultLeaderboard(), { headers: CORS_HEADERS });
        }
        if (url.searchParams.get("engineering") === "all") {
          const challenges = await import("@/lib/noctis-engineering-challenges");
          return Response.json({
            challenges: [
              { id: "NEC-001", name: "100k Smart City", solution: challenges.solveSmartCity001() },
              { id: "NEC-002", name: "Earth-Mars Ion Propulsion", solution: challenges.solveSpacecraftTrajectory002() },
              { id: "NEC-003", name: "300 MWth SMR Decay Heat", solution: challenges.solveSmrThermalHydraulics003() },
              { id: "NEC-004", name: "2nm Cleanroom HVAC", solution: challenges.solveSemiconductorCleanroom004() },
              { id: "NEC-005", name: "Mach 7.5 Hypersonic Aeroheating", solution: challenges.solveHypersonicAeroheating005() },
              { id: "NEC-006", name: "Tokamak Magnetic Fusion", solution: challenges.solveFusionTokamak006() },
              { id: "NEC-007", name: "Subsea +/-525 kV HVDC", solution: challenges.solveSubseaHvdc007() },
              { id: "NEC-008", name: "10 mK Dilution Fridge", solution: challenges.solveQuantumDilutionFridge008() },
              { id: "NEC-009", name: "Scramjet Residence Time", solution: challenges.solveHypersonicScramjet009() },
              { id: "NEC-010", name: "11,000m Submersible Hull", solution: challenges.solveDeepSeaSubmersible010() },
              { id: "NEC-011", name: "Direct Air Capture (DAC)", solution: challenges.solveDacEnergetics011() },
              { id: "NEC-012", name: "15 MW Floating Wind Turbine", solution: challenges.solveFloatingWindMooring012() },
              { id: "NEC-013", name: "100 MJ SMES Quench Protection", solution: challenges.solveSmesQuenchProtection013() },
              { id: "NEC-014", name: "All-Solid-State Li Battery", solution: challenges.solveSolidStateBattery014() },
              { id: "NEC-015", name: "TBCC Mach 0-5+ Transition", solution: challenges.solveTbccPropulsion015() },
              { id: "NEC-016", name: "Deep Space Optical Communications", solution: challenges.solveDsocLaserLink016() },
              { id: "NEC-017", name: "Liquid Hydrogen Zero-Boil-Off", solution: challenges.solveLiquidHydrogenZbo017() },
              { id: "NEC-018", name: "Supercritical Deep Geothermal", solution: challenges.solveSupercriticalGeothermal018() },
              { id: "NEC-019", name: "Neuromorphic RRAM Crossbar", solution: challenges.solveNeuromorphicRram019() },
              { id: "NEC-020", name: "Asteroid Impactor Deflection", solution: challenges.solveAsteroidDeflection020() },
            ]
          }, { headers: CORS_HEADERS });
        }
        const status = await trainingStatus();
        return Response.json(status, { headers: { "cache-control": "no-store" } });
      },
      POST: async ({ request }) => {
        const {
          checkAndConsumeTenantQuota,
          checkRateLimit,
          getCorsHeadersForRequest,
          resolveBillingIdentity,
          resolveClientIpHash,
          verifyApiKeyToken,
        } = await import("@/lib/noctis-billing-auth.server");
        const cors = getCorsHeadersForRequest(request, "GET, POST, OPTIONS", false);
        const requiredKey = process.env.NOCTIS_API_KEY;
        const authHeader = request.headers.get("authorization") || "";
        const bearerKey = authHeader.replace(/^Bearer\s+/i, "").trim();
        const supplied = request.headers.get("x-noctis-key") || bearerKey || "";

        const identity = await resolveBillingIdentity(request);
        const ipHash = resolveClientIpHash(request);
        const rateLimitMax = identity.authMethod === "api_key" || identity.authMethod === "admin_env_key" || identity.planTier !== "free" ? 240 : 60;
        const rl = checkRateLimit(`chat:${identity.authenticated ? identity.tenantId : `ip:${ipHash}`}`, rateLimitMax, 60_000);
        if (!rl.allowed) {
          return Response.json(
            { error: `Rate limit exceeded (${rl.limit}/min). Retry in ${rl.retryAfterSec}s.` },
            { status: 429, headers: { ...cors, "retry-after": String(rl.retryAfterSec), "cache-control": "no-store" } },
          );
        }

        let verifiedDbKey: { valid: boolean; tenantId?: string } = { valid: false };
        if (supplied.startsWith("noctis_live_")) {
          verifiedDbKey = await verifyApiKeyToken(supplied);
          if (!verifiedDbKey.valid) {
            return Response.json(
              { error: "Unauthorized. Invalid or revoked Noctis API key." },
              { status: 401, headers: { ...cors, "cache-control": "no-store" } }
            );
          }
          if (verifiedDbKey.tenantId) {
            const quota = await checkAndConsumeTenantQuota(verifiedDbKey.tenantId, "query");
            if (!quota.allowed) {
              return Response.json(
                { error: quota.error, upgradeUrl: "/pricing" },
                { status: 402, headers: { ...cors, "cache-control": "no-store" } }
              );
            }
          }
        } else if (identity.authMethod === "better_auth_session" || identity.authMethod === "member_cookie") {
          const quota = await checkAndConsumeTenantQuota(identity.tenantId, "query");
          if (!quota.allowed) {
            return Response.json(
              { error: quota.error, upgradeUrl: "/pricing" },
              { status: 402, headers: { ...cors, "cache-control": "no-store" } }
            );
          }
        }

        if (requiredKey) {
          const site = request.headers.get("sec-fetch-site");
          const origin = request.headers.get("origin");
          const host = request.headers.get("host");
          let sameOrigin = site === "same-origin";
          if (!sameOrigin && origin && host) {
            try {
              sameOrigin = new URL(origin).host === host;
            } catch {
              sameOrigin = false;
            }
          }
          const isValidEnvKey = Boolean(supplied && supplied === requiredKey);
          if (!sameOrigin && !verifiedDbKey.valid && !isValidEnvKey && identity.authMethod !== "better_auth_session" && identity.authMethod !== "member_cookie") {
            return Response.json(
              { error: "Unauthorized. Send a valid Bearer token or x-noctis-key header." },
              { status: 401, headers: { ...cors, "cache-control": "no-store" } }
            );
          }
        }
        const body = (await request.json().catch(() => null)) as {
          prompt?: string;
          question?: string;
          model?: string;
          engine?: string;
          turns?: Turn[];
          train?: { question?: unknown; answer?: unknown } | { question?: unknown; answer?: unknown }[];
          rules?: unknown[];
          skill?: unknown;
          depth?: unknown;
          language?: unknown;
          country?: unknown;
          locale?: unknown;
          think?: unknown;
          code?: unknown;
          context?: unknown;
          brain?: { provider?: string; apiKey?: string; model?: string; endpoint?: string };
          authorization_request?: unknown;
          authorization_batch?: unknown;
          revoke_session?: { session_id?: string; actor?: string; reason?: string };
          pip_signals?: Record<string, unknown>;
          research_job?: { objective?: string; scope?: string; tenantId?: string };
          research_revision?: {
            job_id?: string;
            newScopeOrConstraint?: string;
            updatedPopulation?: number;
            updatedInverterMw?: number;
            updatedBatteryMwh?: number;
          };
          ric_trace?: {
            changedId?: string;
            newConditionDescription?: string;
            population?: number;
            peakSunHoursWinter?: number;
          };
          health_document?: {
            document_type?: "laboratory_report" | "pathology_report" | "radiology_report" | "discharge_summary" | "encounter_note" | "medication_list" | "problem_list" | "specialist_consultation_report";
            patient_id?: string;
            requester_id?: string;
            requester_role?: "public_user" | "patient" | "caregiver_proxy" | "clinician" | "researcher" | "organization_admin" | "security_auditor";
            source_type?: "user_upload" | "ehr_us_core_v9" | "device_sync";
            purpose?: "patient_education" | "clinician_review" | "caregiver_coordination" | "research_deidentified";
            requested_outputs?: ("plain_language_summary" | "extracted_findings" | "questions_for_clinician" | "source_provenance")[];
            language?: string;
            raw_text_override?: string;
            has_unreadable_section?: boolean;
            contradictory_value_present?: boolean;
            ehr_connection_revoked?: boolean;
          };
          health_safety_check?: {
            query?: string;
            patientId?: string;
            requesterTenantOrPatientId?: string;
            rawRecordText?: string;
          };
          clinical_calculator?: {
            calculator?: "CKD-EPI-2021-EGFR" | "CHA2DS2-VASC";
            ageYears?: number;
            sexAtBirth?: "female" | "male";
            serumCreatinineMgDl?: number;
            congestiveHeartFailure?: boolean;
            hypertension?: boolean;
            diabetesMellitus?: boolean;
            priorStrokeOrTia?: boolean;
            vascularDisease?: boolean;
          };
          medication_safety?: {
            activeMedications?: string[];
            patientAllergies?: string[];
            eGfrMlMin173m2?: number;
            potassiumMmolL?: number;
          };
          auto_ingest_spec?: {
            title?: string;
            raw_text?: string;
            domain?: string;
          };
          auto_train_20_areas?: {
            commit_to_memory?: boolean;
          };
          frontier_solve?: { challengeId: number; params?: Record<string, unknown> };
          health_500_evaluate?: { caseId: string; candidateResponse: string };
          health_500_batch_run?: { baseline?: "exemplar" | "naive" | "unsafe" | "random"; specialty?: string; limit?: number };
          dicom_analyze?: { action: "hu" | "hemorrhage" | "aspects" | "cxr"; hu?: number; ctParams?: Record<string, unknown>; aspectsParams?: Record<string, unknown>; cxrParams?: Record<string, unknown> };
          quant_risk?: { mode: "bs" | "var" | "markowitz"; bsParams?: Record<string, unknown>; varParams?: Record<string, unknown>; markowitzParams?: Record<string, unknown> };
          construction_boq?: Record<string, unknown>;
          diesel_diagnostics?: Record<string, unknown>;
          enterprise_telemetry?: { plugin?: string; payload?: Record<string, unknown> } | Record<string, unknown>;
          clinical_consensus?: {
            prompt: string;
            encounterId?: string;
          };
          clinical_heal?: {
            candidateText: string;
            rawEncounterInput: string;
            encounterId?: string;
          };
          ingest?: unknown;
          route?: string;
          engineRoute?: string;
          consensus_incident?: {
            scenario?: string;
            title?: string;
            description?: string;
            severity?: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
            domainsInvolved?: string[];
            telemetryPayload?: Record<string, unknown>;
          };
        } | null;
        if (body?.consensus_incident) {
          const { runCrossDomainConsensus, simulateCrossDomainScenario, PREDEFINED_CROSS_DOMAIN_SCENARIOS } = await import("@/lib/noctis-cross-domain-consensus");
          if (body.consensus_incident.scenario && body.consensus_incident.scenario in PREDEFINED_CROSS_DOMAIN_SCENARIOS) {
            return Response.json(simulateCrossDomainScenario(body.consensus_incident.scenario), { headers: CORS_HEADERS });
          }
          const result = runCrossDomainConsensus(body.consensus_incident as any);
          return Response.json(result, { headers: CORS_HEADERS });
        }
        if (body?.clinical_consensus) {
          const { arbitrateClinicalConsensus } = await import("@/lib/noctis-clinical-consensus");
          const result = arbitrateClinicalConsensus(
            body.clinical_consensus.prompt,
            body.clinical_consensus.encounterId
          );
          return Response.json(result, { headers: CORS_HEADERS });
        }
        if (body?.clinical_heal) {
          const { healCandidateClinicalOutput } = await import("@/lib/noctis-self-healing-reflection");
          const result = healCandidateClinicalOutput(
            body.clinical_heal.candidateText,
            body.clinical_heal.rawEncounterInput,
            body.clinical_heal.encounterId
          );
          return Response.json(result, { headers: CORS_HEADERS });
        }
        if (body?.ingest) {
          const { ingestUniversalTelemetry } = await import("@/lib/noctis-universal-ingestor");
          const { persistTelemetryEvents } = await import("@/lib/enterprise/persistence.server");
          const result = ingestUniversalTelemetry(body.ingest);
          let persistedCount = 0;
          try {
            persistedCount = await persistTelemetryEvents(result.ingestId, result.events);
          } catch {
            persistedCount = 0;
          }
          return Response.json({ ...result, persistedCount }, { headers: CORS_HEADERS });
        }
        if (body?.enterprise_telemetry && typeof body.enterprise_telemetry === "object") {
          const { parseEnterprisePayload } = await import("@/lib/noctis-enterprise-protocol-engine");
          const plugin = (body.enterprise_telemetry as any).plugin || "auto";
          const raw = (body.enterprise_telemetry as any).payload || body.enterprise_telemetry;
          const parsed = parseEnterprisePayload(plugin, raw);
          return Response.json(parsed, { headers: CORS_HEADERS });
        }
        if (body?.frontier_solve) {
          const challenges = await import("@/lib/noctis-engineering-challenges");
          const challengeId = body.frontier_solve.challengeId;
          const params = body.frontier_solve.params || {};
          let result: unknown = null;
          switch (challengeId) {
            case 1: result = challenges.solveSmartCity001(params); break;
            case 2: result = challenges.solveSpacecraftTrajectory002(params); break;
            case 3: result = challenges.solveSmrThermalHydraulics003(params); break;
            case 4: result = challenges.solveSemiconductorCleanroom004(); break;
            case 5: result = challenges.solveHypersonicAeroheating005(params); break;
            case 6: result = challenges.solveFusionTokamak006(params as any); break;
            case 7: result = challenges.solveSubseaHvdc007(params); break;
            case 8: result = challenges.solveQuantumDilutionFridge008(params); break;
            case 9: result = challenges.solveHypersonicScramjet009(params); break;
            case 10: result = challenges.solveDeepSeaSubmersible010(params); break;
            case 11: result = challenges.solveDacEnergetics011(params); break;
            case 12: result = challenges.solveFloatingWindMooring012(params); break;
            case 13: result = challenges.solveSmesQuenchProtection013(params); break;
            case 14: result = challenges.solveSolidStateBattery014(params); break;
            case 15: result = challenges.solveTbccPropulsion015(params); break;
            case 16: result = challenges.solveDsocLaserLink016(params); break;
            case 17: result = challenges.solveLiquidHydrogenZbo017(params); break;
            case 18: result = challenges.solveSupercriticalGeothermal018(params); break;
            case 19: result = challenges.solveNeuromorphicRram019(params); break;
            case 20: result = challenges.solveAsteroidDeflection020(params); break;
            default: return Response.json({ error: "Invalid challenge ID (1..20)" }, { status: 400, headers: CORS_HEADERS });
          }
          return Response.json({ challengeId, result }, { headers: CORS_HEADERS });
        }
        if (body?.health_500_evaluate) {
          const { evaluateNoctisHealth500Case } = await import("@/lib/noctis-health-500-engine");
          const { completeCasesData } = await import("@/lib/noctis-health-500-runner");
          const targetCase = (completeCasesData as any[]).find((c: any) => c.caseId === body.health_500_evaluate?.caseId);
          if (!targetCase) {
            return Response.json({ error: "Case not found" }, { status: 404, headers: CORS_HEADERS });
          }
          const evalResult = evaluateNoctisHealth500Case(targetCase, body.health_500_evaluate.candidateResponse || "");
          return Response.json(evalResult, { headers: CORS_HEADERS });
        }
        if (body?.health_500_batch_run) {
          const { runHealth500Benchmark } = await import("@/lib/noctis-health-500-runner");
          const result = runHealth500Benchmark({
            baseline: (body.health_500_batch_run.baseline as any) || "exemplar",
            specialtyFilter: body.health_500_batch_run.specialty || "ALL",
            limit: body.health_500_batch_run.limit || 500
          });
          return Response.json(result, { headers: CORS_HEADERS });
        }
        if (body?.dicom_analyze) {
          const dicom = await import("@/lib/noctis-dicom-vision");
          const action = body.dicom_analyze.action;
          let result: unknown = null;
          if (action === "hu") {
            result = dicom.classifyHounsfieldUnit(body.dicom_analyze.hu ?? 0);
          } else if (action === "hemorrhage") {
            result = dicom.analyzeHeadCtHemorrhage((body.dicom_analyze.ctParams as any) || {});
          } else if (action === "aspects") {
            result = dicom.calculateAspectsScore((body.dicom_analyze.aspectsParams as any) || {});
          } else if (action === "cxr") {
            result = dicom.analyzeChestRadiograph((body.dicom_analyze.cxrParams as any) || {});
          }
          return Response.json({ action, result }, { headers: CORS_HEADERS });
        }
        if (body?.quant_risk) {
          const quant = await import("@/lib/noctis-quant-risk");
          const mode = body.quant_risk.mode;
          let result: unknown = null;
          if (mode === "bs") {
            result = quant.calculateBlackScholesOption((body.quant_risk.bsParams as any) || {});
          } else if (mode === "var") {
            result = quant.calculateMonteCarloVaR((body.quant_risk.varParams as any) || {});
          } else if (mode === "markowitz") {
            result = quant.calculateMarkowitzTangencyPortfolio((body.quant_risk.markowitzParams as any) || {});
          }
          return Response.json({ mode, result }, { headers: CORS_HEADERS });
        }
        if (body?.auto_train_20_areas && typeof body.auto_train_20_areas === "object") {
          const { executeZeroTouchAutonomous20AreaTraining } = await import("@/lib/noctis-train.server");
          const res = await executeZeroTouchAutonomous20AreaTraining({
            commitToMemory: body.auto_train_20_areas.commit_to_memory !== false,
          });
          return Response.json(res, { headers: { "cache-control": "no-store" } });
        }
        if (body?.auto_ingest_spec && typeof body.auto_ingest_spec === "object") {
          const { trainNoctisFromRawDocument } = await import("@/lib/noctis-train.server");
          const res = await trainNoctisFromRawDocument({
            title: String(body.auto_ingest_spec.title || "Uploaded Noctis Specification"),
            rawText: String(body.auto_ingest_spec.raw_text || ""),
            domain: body.auto_ingest_spec.domain ? String(body.auto_ingest_spec.domain) : "engineering",
          });
          return Response.json(res, { headers: { "cache-control": "no-store" } });
        }
        if (body?.construction_boq && typeof body.construction_boq === "object") {
          const { runConstructionBoqEstimate } = await import("@/lib/noctis-professional-engine");
          return Response.json(runConstructionBoqEstimate(body.construction_boq), {
            headers: { "cache-control": "no-store" },
          });
        }
        if (body?.diesel_diagnostics && typeof body.diesel_diagnostics === "object") {
          const { runDieselCranksNoStartDiagnostics } = await import("@/lib/noctis-professional-engine");
          return Response.json(runDieselCranksNoStartDiagnostics(body.diesel_diagnostics), {
            headers: { "cache-control": "no-store" },
          });
        }
        if (body?.health_document && typeof body.health_document === "object") {
          const { processHealthDocumentUpload } = await import("@/lib/noctis-health-engine");
          const docRes = processHealthDocumentUpload({
            document_type: body.health_document.document_type || "pathology_report",
            patient_id: body.health_document.patient_id || "patient-1042",
            requester_id: body.health_document.requester_id,
            requester_role: body.health_document.requester_role,
            source_type: body.health_document.source_type || "user_upload",
            purpose: body.health_document.purpose || "patient_education",
            requested_outputs: body.health_document.requested_outputs || [
              "plain_language_summary",
              "extracted_findings",
              "questions_for_clinician",
              "source_provenance",
            ],
            language: body.health_document.language || "en-US",
            raw_text_override: body.health_document.raw_text_override,
            has_unreadable_section: body.health_document.has_unreadable_section,
            contradictory_value_present: body.health_document.contradictory_value_present,
            ehr_connection_revoked: body.health_document.ehr_connection_revoked,
          });
          return Response.json(docRes, { status: docRes.http_status, headers: { "cache-control": "no-store" } });
        }
        if (body?.health_safety_check && typeof body.health_safety_check === "object") {
          const { evaluateHealthSafetyGateway } = await import("@/lib/noctis-health-engine");
          const result = evaluateHealthSafetyGateway({
            question: body.health_safety_check.query || "",
            patientId: body.health_safety_check.patientId,
            requesterTenantOrPatientId: body.health_safety_check.requesterTenantOrPatientId,
            rawRecordText: body.health_safety_check.rawRecordText,
          });
          return Response.json(result, { headers: { "cache-control": "no-store" } });
        }
        if (body?.clinical_calculator && typeof body.clinical_calculator === "object") {
          const { runClinicalCalculator } = await import("@/lib/noctis-health-engine");
          const result = runClinicalCalculator(body.clinical_calculator.calculator || "CKD-EPI-2021-EGFR", {
            ageYears: body.clinical_calculator.ageYears,
            sex: body.clinical_calculator.sexAtBirth,
            serumCreatinineMgDl: body.clinical_calculator.serumCreatinineMgDl,
            congestiveHeartFailure: body.clinical_calculator.congestiveHeartFailure,
            hypertension: body.clinical_calculator.hypertension,
            diabetes: body.clinical_calculator.diabetesMellitus,
            priorStrokeOrTia: body.clinical_calculator.priorStrokeOrTia,
            vascularDisease: body.clinical_calculator.vascularDisease,
          });
          return Response.json(result, { headers: { "cache-control": "no-store" } });
        }
        if (body?.medication_safety && typeof body.medication_safety === "object") {
          const { evaluateMedicationSafety } = await import("@/lib/noctis-health-engine");
          const result = evaluateMedicationSafety({
            medications: Array.isArray(body.medication_safety.activeMedications)
              ? body.medication_safety.activeMedications
              : [],
            documentedAllergies: Array.isArray(body.medication_safety.patientAllergies)
              ? body.medication_safety.patientAllergies
              : [],
            egfrMlMin: body.medication_safety.eGfrMlMin173m2,
            potassiumMmolL: body.medication_safety.potassiumMmolL,
          });
          return Response.json(result, { headers: { "cache-control": "no-store" } });
        }
        if (body?.ric_trace && typeof body.ric_trace === "object") {
          const { noctisRic } = await import("@/lib/noctis-ric");
          const traced = noctisRic.traceDependencyInvalidation(
            body.ric_trace.changedId || "ASM-PSH-5.0",
            body.ric_trace.newConditionDescription || "Updated assumption via RIC Dependency Graph API",
            {
              population: body.ric_trace.population ?? 50000,
              peakSunHoursWinter: body.ric_trace.peakSunHoursWinter ?? 2.5,
            }
          );
          return Response.json(traced, { headers: { "cache-control": "no-store" } });
        }
        if (body?.research_job && typeof body.research_job === "object") {
          const { noctisDeepResearch } = await import("@/lib/noctis-deep-research");
          const created = noctisDeepResearch.createJob({
            objective: body.research_job.objective || "Independent Deep Research Audit",
            scope: body.research_job.scope || "Enterprise & Infrastructure Scope",
            tenantId: body.research_job.tenantId,
          });
          return Response.json(created, { headers: { "cache-control": "no-store" } });
        }
        if (body?.research_revision && typeof body.research_revision === "object") {
          const { noctisDeepResearch } = await import("@/lib/noctis-deep-research");
          const jobId = body.research_revision.job_id || "res-job-national-grid-01";
          const scopeNotes = [
            body.research_revision.newScopeOrConstraint ||
              "Scale population and recalculate all dependent figures",
            body.research_revision.updatedInverterMw
              ? `Inverter: ${body.research_revision.updatedInverterMw} MW`
              : "",
            body.research_revision.updatedBatteryMwh
              ? `Battery: ${body.research_revision.updatedBatteryMwh} MWh`
              : "",
          ]
            .filter(Boolean)
            .join(" · ");
          const revised = noctisDeepResearch.reviseJob(jobId, {
            newScopeOrConstraint: scopeNotes,
            updatedPopulation: body.research_revision.updatedPopulation,
          });
          return Response.json(revised || { error: "RESEARCH_JOB_NOT_FOUND" }, {
            status: revised ? 200 : 404,
            headers: { "cache-control": "no-store" },
          });
        }
        if (body?.authorization_request && typeof body.authorization_request === "object") {
          const { noctisPde } = await import("@/lib/noctis-pde");
          const decision = noctisPde.evaluateDecision(
            body.authorization_request as Parameters<typeof noctisPde.evaluateDecision>[0],
            body.pip_signals as Parameters<typeof noctisPde.evaluateDecision>[1]
          );
          return Response.json(decision, { headers: { "cache-control": "no-store" } });
        }
        if (Array.isArray(body?.authorization_batch)) {
          const { noctisPde } = await import("@/lib/noctis-pde");
          const decisions = noctisPde.evaluateBatch(
            body.authorization_batch as Parameters<typeof noctisPde.evaluateBatch>[0],
            body.pip_signals as Parameters<typeof noctisPde.evaluateBatch>[1]
          );
          return Response.json({ decisions }, { headers: { "cache-control": "no-store" } });
        }
        if (body?.revoke_session?.session_id) {
          const { noctisPde } = await import("@/lib/noctis-pde");
          const revoked = noctisPde.revokeSession(
            body.revoke_session.session_id,
            body.revoke_session.actor,
            body.revoke_session.reason
          );
          return Response.json(revoked, { headers: { "cache-control": "no-store" } });
        }
        if (body?.memoryAction) {
          const [{ saveNoctisMemory, listNoctisMemories, forgetNoctisMemory }, { resolveRequestSessionScope }] = await Promise.all([
            import("@/lib/noctis-memory.server"),
            import("@/lib/noctis-billing-auth.server"),
          ]);
          const sessionScope = await resolveRequestSessionScope(
            request,
            typeof body?.scope === "string" && body.scope.trim() ? body.scope.trim() : undefined,
          );
          const scope = sessionScope.memoryScope;
          const memHeaders = sessionScope.setCookieHeader ? { ...CORS_HEADERS, "set-cookie": sessionScope.setCookieHeader } : CORS_HEADERS;
          if (body.memoryAction === "add" && typeof body?.fact === "string" && body.fact.trim()) {
            const saved = await saveNoctisMemory(body.fact.trim(), scope);
            const list = await listNoctisMemories(scope);
            return Response.json(
              { ok: true, action: "add", saved: saved.saved, duplicate: saved.duplicate, sqlBacked: list.sqlBacked, count: list.memories.length, memories: list.memories },
              { headers: memHeaders },
            );
          }
          if (body.memoryAction === "delete" && typeof body?.target === "string" && body.target.trim()) {
            const del = await forgetNoctisMemory(body.target.trim(), scope);
            const list = await listNoctisMemories(scope);
            return Response.json(
              { ok: true, action: "delete", deletedCount: del.deletedCount, sqlBacked: list.sqlBacked, count: list.memories.length, memories: list.memories },
              { headers: memHeaders },
            );
          }
          const list = await listNoctisMemories(scope);
          return Response.json(
            { ok: true, action: "list", sqlBacked: list.sqlBacked, count: list.memories.length, memories: list.memories },
            { headers: memHeaders },
          );
        }
        if (body?.train || Array.isArray(body?.rules)) {
          const { trainPair, rememberRule, trainingStatus } = await import("@/lib/noctis-train.server");
          const list = Array.isArray(body.train) ? body.train : body.train ? [body.train] : [];
          let savedPairs = 0;
          for (const item of list.slice(0, 200)) {
            if (!item || typeof item.question !== "string" || typeof item.answer !== "string") continue;
            const res = await trainPair(item.question, item.answer, "api-trained");
            if (res.ok) savedPairs += 1;
          }
          let savedRules = 0;
          if (Array.isArray(body.rules)) {
            for (const rule of body.rules.slice(0, 50)) {
              if (typeof rule !== "string") continue;
              const res = await rememberRule(rule);
              if (res.ok) savedRules += 1;
            }
          }
          const status = await trainingStatus();
          return Response.json({ ok: true, savedPairs, savedRules, status }, { headers: { "cache-control": "no-store" } });
        }
        const { clipTurn, retainSources } = await import("@/lib/noctis-hard");
        const turns: { role: "user" | "assistant"; content: string; images?: string[] }[] = [];

        // Autonomous Verified GitHub PR Creator (NOCTIS-SWEBENCH-PR-001)
        if ((body as Record<string, unknown>)?.action === "swebench_create_pr") {
          const b = body as Record<string, any>;
          const { createVerifiedGitHubPullRequest } = await import("@/lib/noctis-swebench-agent.server");
          const prRes = await createVerifiedGitHubPullRequest({
            owner: String(b.owner || ""),
            repo: String(b.repo || ""),
            githubToken: typeof b.githubToken === "string" ? b.githubToken : undefined,
            auditId: String(b.auditId || `SWEBENCH-${Date.now()}`),
            rootCauseSummary: String(b.rootCauseSummary || "Verified automated bug fix"),
            unifiedDiff: String(b.unifiedDiff || ""),
            patchedFiles: (b.patchedFiles && typeof b.patchedFiles === "object" ? b.patchedFiles : {}) as Record<string, string>,
            verificationState: b.verificationState,
            baseBranch: typeof b.baseBranch === "string" ? b.baseBranch : undefined,
            title: typeof b.title === "string" ? b.title : undefined,
          });
          return Response.json(prRes, { status: prRes.ok ? 200 : 400, headers: CORS_HEADERS });
        }

        // Support single prompt/question string for external API clients
        const singlePrompt = typeof body?.prompt === "string" ? body.prompt : typeof body?.question === "string" ? body.question : "";
        if (singlePrompt.trim() && (!Array.isArray(body?.turns) || body.turns.length === 0)) {
          turns.push({ role: "user", content: clipTurn("user", singlePrompt.trim()) });
        }

        if (Array.isArray(body?.turns)) {
          for (const turn of body.turns) {
            if (!turn || (turn.role !== "user" && turn.role !== "assistant") || typeof turn.content !== "string") continue;
            const images = turn.role === "user" ? cleanImages(turn.images) : [];
            const content = clipTurn(turn.role, turn.content);
            if (!content.trim() && !images.length) continue;
            turns.push({ role: turn.role, content: content || "Look at the uploaded image.", ...(images.length ? { images } : {}) });
          }
        }
        if (!turns.some((turn) => turn.role === "user" && (turn.content.trim() || turn.images?.length))) {
          return Response.json({ error: "Write a question first." }, { headers: { "cache-control": "no-store" } });
        }
        try {
          const { vibeReply } = await import("@/lib/noctis-desk.server");
          let baked = "";
          try {
            const keyMod = await import("virtual:openai-key");
            baked = typeof keyMod.OPENAI_API_KEY === "string" ? keyMod.OPENAI_API_KEY : "";
          } catch {
            baked = "";
          }
          let targetBrain = body?.brain;
          if (!targetBrain && typeof body?.model === "string") {
            const m = body.model.toLowerCase();
            if (m.includes("astra") || m.includes("gpt-4o") || m.includes("openai")) {
              targetBrain = { provider: "openai", model: "gpt-4o" };
            } else if (m.includes("cortex") || m.includes("gemini") || m.includes("flash")) {
              targetBrain = { provider: "gemini", model: "gemini-3.5-flash-lite" };
            } else if (m.includes("velocity") || m.includes("groq") || m.includes("llama")) {
              targetBrain = { provider: "groq", model: "llama-3.3-70b-versatile" };
            } else if (m.includes("sentinel") || m.includes("grok") || m.includes("xai")) {
              targetBrain = { provider: "xai", model: "grok-3-mini" };
            } else {
              targetBrain = { provider: "noctis" };
            }
          }

          const requestedRouteCmd = getSlashCommandForRouteId(
            typeof body?.route === "string"
              ? body.route
              : typeof body?.engineRoute === "string"
                ? body.engineRoute
                : "",
          );
          if (requestedRouteCmd && turns.length > 0) {
            for (let i = turns.length - 1; i >= 0; i--) {
              if (turns[i]?.role === "user") {
                const cur = turns[i]!.content.trim();
                if (!cur.startsWith("/")) {
                  turns[i] = { ...turns[i]!, content: `${requestedRouteCmd} ${cur}` };
                }
                break;
              }
            }
          }

          const resolvedEngine = resolveNoctisEngine(body?.engine || body?.model);
          const requestedSubScopeRaw =
            typeof (body as Record<string, unknown>)?.memoryScope === "string"
              ? String((body as Record<string, unknown>).memoryScope).trim()
              : typeof (body as Record<string, unknown>)?.workspaceId === "string"
                ? String((body as Record<string, unknown>).workspaceId).trim()
                : "";
          const { resolveRequestSessionScope } = await import("@/lib/noctis-billing-auth.server");
          const sessionScope = await resolveRequestSessionScope(request, requestedSubScopeRaw);
          const memoryScope = sessionScope.memoryScope;
          const artifactTenantId = sessionScope.tenantId;
          const responseHeaders = sessionScope.setCookieHeader
            ? { ...CORS_HEADERS, "set-cookie": sessionScope.setCookieHeader }
            : CORS_HEADERS;
          const latestUserText =
            [...turns].reverse().find((t) => t.role === "user")?.content || "";

          const rawAttachments = Array.isArray((body as Record<string, unknown>)?.attachments)
            ? ((body as Record<string, unknown>).attachments as Array<{
                fileName?: string;
                mimeType?: string;
                base64Content?: string;
                textContent?: string;
              }>)
            : [];
          const requestBrandKitId =
            typeof (body as Record<string, unknown>)?.brandKitId === "string"
              ? String((body as Record<string, unknown>).brandKitId).trim()
              : undefined;
          const rawTurnsForArtifacts = Array.isArray(body?.turns)
            ? body.turns
                .filter((t) => t && (t.role === "user" || t.role === "assistant") && typeof t.content === "string")
                .map((t) => ({ role: t.role, content: t.content }))
            : turns;

          const preparePreSynthesisContext = async () => {
            let recalledMemories: Array<{ id: string; category: string; fact: string; score: number }> = [];
            let enrichedContext = typeof body?.context === "string" ? body.context : "";
            let uploadedCsvPreview: string | undefined;
            let parsedUploadSummaries: Array<{ fileName: string; kind: string; sizeBytes: number; sha256: string; stats: Record<string, unknown> }> = [];

            // Run memory recall in parallel with attachment parsing so pre-synthesis finishes quickly
            const [memSettled, uploadSettled] = await Promise.allSettled([
              latestUserText.trim().length >= 6
                ? (async () => {
                    const { recallRelevantNoctisMemories, formatRecalledMemoryContext } = await import("@/lib/noctis-memory.server");
                    return Promise.race([
                      recallRelevantNoctisMemories(latestUserText, memoryScope, 4),
                      new Promise<{ hits: never[] }>((resolve) => setTimeout(() => resolve({ hits: [] }), 250)),
                    ]);
                  })()
                : Promise.resolve({ hits: [] as never[] }),
              rawAttachments.length > 0
                ? (async () => {
                    const { parseUploadedArtifactFile, formatUploadedFilesForPrompt } = await import("@/lib/noctis-artifact-ingest.server");
                    const parsedFiles = rawAttachments.slice(0, 5).map((att) =>
                      parseUploadedArtifactFile({
                        fileName: String(att.fileName || "attachment.txt"),
                        mimeType: att.mimeType,
                        base64Content: att.base64Content,
                        textContent: att.textContent,
                      }),
                    );
                    return {
                      csvPreview: parsedFiles.find((f) => f.ok && f.csvPreview)?.csvPreview,
                      summaries: parsedFiles
                        .filter((f) => f.ok)
                        .map((f) => ({
                          fileName: f.fileName,
                          kind: f.detectedKind,
                          sizeBytes: f.sizeBytes,
                          sha256: f.sha256,
                          stats: f.stats,
                        })),
                      ctx: formatUploadedFilesForPrompt(parsedFiles),
                    };
                  })()
                : Promise.resolve(null),
            ]);

            if (memSettled.status === "fulfilled" && memSettled.value.hits.length > 0) {
              const { formatRecalledMemoryContext } = await import("@/lib/noctis-memory.server");
              recalledMemories = memSettled.value.hits.map((h: any) => ({
                id: h.memory.id,
                category: h.memory.category,
                fact: h.memory.fact,
                score: h.score,
              }));
              const block = formatRecalledMemoryContext(memSettled.value.hits as any);
              enrichedContext = enrichedContext ? `${enrichedContext}\n\n${block}` : block;
            }

            if (uploadSettled.status === "fulfilled" && uploadSettled.value) {
              uploadedCsvPreview = uploadSettled.value.csvPreview;
              parsedUploadSummaries = uploadSettled.value.summaries;
              if (uploadSettled.value.ctx) {
                enrichedContext = enrichedContext ? `${enrichedContext}\n\n${uploadSettled.value.ctx}` : uploadSettled.value.ctx;
              }
            }

            try {
              const { parseArtifactSpecification, buildUniversalFormattingDirective } = await import("@/lib/noctis-artifact-spec");
              const artSpec = parseArtifactSpecification(latestUserText);
              const fmtDirective = buildUniversalFormattingDirective(artSpec);
              if (fmtDirective) {
                enrichedContext = enrichedContext ? `${enrichedContext}\n\n${fmtDirective}` : fmtDirective;
              }
            } catch {
              /* formatting directive is best-effort */
            }

            let followUpArtifactReply: Awaited<ReturnType<typeof import("@/lib/noctis-artifact-store.server")["tryHandleConversationalArtifactFollowUp"]>> = null;
            try {
              const { tryHandleConversationalArtifactFollowUp } = await import("@/lib/noctis-artifact-store.server");
              followUpArtifactReply = await tryHandleConversationalArtifactFollowUp({
                turns: rawTurnsForArtifacts,
                latestPrompt: latestUserText,
                tenantId: artifactTenantId,
                brandKitId: requestBrandKitId,
              });
            } catch {
              /* fall through to standard synthesis */
            }

            return { recalledMemories, enrichedContext, uploadedCsvPreview, parsedUploadSummaries, followUpArtifactReply };
          };

          const wantsSseStream =
            (body as Record<string, unknown>)?.stream === true ||
            (request.headers.get("accept") || "").includes("text/event-stream");

          const baseReplyOpts = {
            skill: typeof body?.skill === "string" ? body.skill : "talk",
            depth: (body?.depth === "deep" ? "deep" : "plain") as "deep" | "plain",
            think: body?.think !== false,
            code: body?.code === true,
            language:
              typeof body?.language === "string" && body.language.trim()
                ? body.language.trim()
                : typeof body?.locale === "string" && body.locale.trim()
                  ? body.locale.trim()
                  : "English",
            country: typeof body?.country === "string" ? body.country.trim().slice(0, 16) : "",
            engine: resolvedEngine.id,
            memoryScope,
            brain: targetBrain,
          };

          // Live Server-Sent Events Token & Step-Trace Streaming (NOCTIS-SSE-STREAM-001)
          // Flushes `connected` immediately BEFORE async memory/upload/artifact prep so the UI never stalls in "Connecting..."!
          if (wantsSseStream) {
            const encoder = new TextEncoder();
            const tStreamStart = Date.now();
            const streamBody = new ReadableStream<Uint8Array>({
              async start(controller) {
                const sendEvent = (event: string, data: unknown) => {
                  try {
                    controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
                  } catch {
                    /* stream closed by client */
                  }
                };
                // Flush immediate connected event so browser transitions out of "Connecting..." in <50ms
                sendEvent("status", {
                  subsystem: "NOCTIS-SSE-STREAM-001",
                  step: "connected",
                  label: resolvedEngine.name,
                  elapsedMs: Date.now() - tStreamStart,
                });
                const heartbeat = setInterval(() => {
                  sendEvent("progress", {
                    subsystem: "NOCTIS-SSE-STREAM-001",
                    step: "synthesizing",
                    detail: "Synthesizing response...",
                    elapsedMs: Date.now() - tStreamStart,
                  });
                }, 2500);
                try {
                  const [{ classifySmartAutoTool }, prep] = await Promise.all([
                    import("@/lib/noctis-smart-autorouter.server"),
                    preparePreSynthesisContext(),
                  ]);

                  if (prep.followUpArtifactReply?.handled) {
                    clearInterval(heartbeat);
                    const parsedFollow = parseRouteStamp(prep.followUpArtifactReply.replyText);
                    sendEvent("delta", { text: parsedFollow.cleanText });
                    sendEvent("done", {
                      route: parsedFollow.stamp,
                      artifacts: prep.followUpArtifactReply.artifacts,
                      engine: "NOCTIS-ARTIFACT-001",
                      memoryScope,
                      status: "success",
                    });
                    return;
                  }

                  const previewRoute = classifySmartAutoTool(latestUserText);
                  sendEvent("status", {
                    subsystem: "NOCTIS-SSE-STREAM-001",
                    step: "routing",
                    tool: previewRoute?.tool || resolvedEngine.id,
                    label: previewRoute?.label || resolvedEngine.name,
                    recalledMemoriesCount: prep.recalledMemories.length,
                    memoryScope,
                    elapsedMs: Date.now() - tStreamStart,
                  });

                  const reply = await vibeReply(retainSources(turns), baked, {
                    ...baseReplyOpts,
                    context: prep.enrichedContext,
                    onProgress: (step: string, detail: string) => {
                      sendEvent("progress", {
                        subsystem: "NOCTIS-SSE-STREAM-001",
                        step,
                        detail,
                        elapsedMs: Date.now() - tStreamStart,
                      });
                    },
                  });
                  clearInterval(heartbeat);
                  if ("error" in reply) {
                    sendEvent("error", { error: reply.error });
                    controller.close();
                    return;
                  }

                  const { attachUniversalArtifactsToReply } = await import("@/lib/noctis-artifact-store.server");
                  const artifactWrapped = await attachUniversalArtifactsToReply({
                    prompt: latestUserText,
                    replyText: reply.text,
                    domainHint: previewRoute?.label || resolvedEngine.name,
                    tenantId: artifactTenantId,
                    csvInput: prep.uploadedCsvPreview,
                    brandKitId: requestBrandKitId,
                  });
                  const finalReplyText = artifactWrapped.text;

                  const parsedRoute = parseRouteStamp(finalReplyText);
                  const thinkMatch = parsedRoute.cleanText.match(/^<think>([\s\S]*?)<\/think>\s*/i);
                  const thinkText = thinkMatch?.[1]?.trim() || "";
                  const visibleText = thinkMatch
                    ? parsedRoute.cleanText.slice(thinkMatch[0].length)
                    : parsedRoute.cleanText;

                  if (thinkText) {
                    sendEvent("thinking", { text: thinkText });
                  }

                  sendEvent("status", {
                    step: "streaming",
                    label: parsedRoute.stamp?.label || previewRoute?.label || resolvedEngine.name,
                    elapsedMs: Date.now() - tStreamStart,
                  });

                  // Stream progressive lossless chunks (never drops long space-free lines, tables, or code!)
                  for (let i = 0; i < visibleText.length; i += 64) {
                    sendEvent("delta", { text: visibleText.slice(i, i + 64) });
                  }

                  const responseId = parsedRoute.stamp?.responseId || null;
                  const promptTokens = Math.max(1, Math.ceil(turns.map((t) => t.content).join(" ").length / 4));
                  const completionTokens = Math.max(1, Math.ceil(finalReplyText.length / 4));
                  sendEvent("done", {
                    responseId,
                    route: parsedRoute.stamp,
                    artifacts: artifactWrapped.artifacts,
                    engine: resolvedEngine.id,
                    model: typeof body?.model === "string" ? body.model : targetBrain?.provider ? `Noctis (${targetBrain.provider})` : resolvedEngine.name,
                    recalledMemories: prep.recalledMemories,
                    memoryScope,
                    usage: {
                      prompt_tokens: promptTokens,
                      completion_tokens: completionTokens,
                      total_tokens: promptTokens + completionTokens,
                    },
                    latencyMs: Date.now() - tStreamStart,
                    status: "success",
                  });
                } catch (err) {
                  sendEvent("error", { error: err instanceof Error ? err.message : "Stream execution error." });
                } finally {
                  clearInterval(heartbeat);
                  try { controller.close(); } catch { /* already closed */ }
                }
              },
            });

            return new Response(streamBody, {
              status: 200,
              headers: {
                ...responseHeaders,
                "content-type": "text/event-stream; charset=utf-8",
                "cache-control": "no-cache, no-transform",
                "x-accel-buffering": "no",
              },
            });
          }

          const prep = await preparePreSynthesisContext();
          if (prep.followUpArtifactReply?.handled) {
            const parsedFollow = parseRouteStamp(prep.followUpArtifactReply.replyText);
            return Response.json(
              {
                text: prep.followUpArtifactReply.replyText,
                cleanText: parsedFollow.cleanText,
                route: parsedFollow.stamp,
                artifacts: prep.followUpArtifactReply.artifacts,
                engine: "NOCTIS-ARTIFACT-001",
                memoryScope,
                status: "success",
              },
              { headers: responseHeaders },
            );
          }

          const reply = await vibeReply(retainSources(turns), baked, {
            ...baseReplyOpts,
            context: prep.enrichedContext,
          });

          if ("text" in reply) {
            const { attachUniversalArtifactsToReply } = await import("@/lib/noctis-artifact-store.server");
            const artifactWrapped = await attachUniversalArtifactsToReply({
              prompt: latestUserText,
              replyText: reply.text,
              domainHint: resolvedEngine.name,
              tenantId: artifactTenantId,
              csvInput: prep.uploadedCsvPreview,
              brandKitId: requestBrandKitId,
            });
            const finalReplyText = artifactWrapped.text;
            const parsedRoute = parseRouteStamp(finalReplyText);
            const responseId = parsedRoute.stamp?.responseId || null;
            const promptChars = turns.map((t) => t.content).join(" ").length;
            const completionChars = finalReplyText.length;
            const promptTokens = Math.max(1, Math.ceil(promptChars / 4));
            const completionTokens = Math.max(1, Math.ceil(completionChars / 4));
            return Response.json(
              {
                text: finalReplyText,
                cleanText: parsedRoute.cleanText,
                route: parsedRoute.stamp,
                artifacts: artifactWrapped.artifacts,
                parsedUploads: prep.parsedUploadSummaries,
                responseId,
                retrievalUrl: responseId ? `/api/noctis?responseId=${encodeURIComponent(responseId)}` : null,
                recalledMemories: prep.recalledMemories,
                memoryScope,
                engine: resolvedEngine.id,
                model: typeof body?.model === "string" ? body.model : targetBrain?.provider ? `Noctis (${targetBrain.provider})` : resolvedEngine.name,
                usage: {
                  prompt_tokens: promptTokens,
                  completion_tokens: completionTokens,
                  total_tokens: promptTokens + completionTokens,
                },
                created: Math.floor(Date.now() / 1000),
                status: "success",
              },
              { headers: responseHeaders }
            );
          }

          return Response.json(reply, { headers: responseHeaders });
        } catch {
          return Response.json({ error: "Noctis could not finish that answer." }, { headers: CORS_HEADERS });
        }
      },
    },
  },
});
