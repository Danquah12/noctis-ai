/**
 * Noctis Cybersecurity & RMF API Gateway (/api/cyber/v1/*)
 */

import { computeCvssV31Score, evaluatePoamAndAtoGate, evaluateZeroTrustMaturity } from "./noctis-cyber-core.ts";
import {
  createCyberAssessmentWorkspace,
  deleteCyberAssessmentWithIsolation,
  getCyberAssessmentWithIsolation,
  NOCTIS_CYBER_15_ENGINES,
  NOCTIS_CYBER_16_SCHEMAS,
  NOCTIS_CYBER_16_SCHEMA_DDL_SQL,
  NOCTIS_CYBER_GOVERNANCE_SAFEGUARDS,
  signCyberAto,
} from "./noctis-cyber-schema.server.ts";
import {
  auditUntrustedSecurityDocument,
  detectAdversarialCyberTrap,
  executeVerifiedCyberQuery,
  queryLiveCyberThreatSources,
} from "./noctis-cyber-verifier.server.ts";
import { buildCyberSastAndDfirDossier } from "./noctis-domain-verifier.server.ts";

import {
  authorizeDomainApiRequest,
  getCorsHeadersForRequest,
} from "./noctis-billing-auth.server.ts";

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data, null, 2), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
}

async function readJson(req: Request): Promise<Record<string, unknown>> {
  try {
    const p = (await req.json()) as unknown;
    return p && typeof p === "object" && !Array.isArray(p) ? (p as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export function buildOscalAssessmentBundle(params: {
  systemName?: string;
  impactLevel?: "LOW" | "MODERATE" | "HIGH";
  findings?: Array<{
    findingId: string;
    severity: "CRITICAL" | "HIGH" | "MODERATE" | "LOW";
    kevListed: boolean;
    epssScore: number;
    daysOpen: number;
    hasTechnicalEvidence: boolean;
    claimedFalsePositiveWithoutReproduction: boolean;
  }>;
}) {
  const poamEval = evaluatePoamAndAtoGate(params.findings || []);
  const nowIso = new Date().toISOString();
  const sysName = (params.systemName || "Federal Enclave").trim();
  const impact = params.impactLevel || "MODERATE";
  return {
    "oscal-version": "1.1.2",
    "assessment-results": {
      uuid: crypto.randomUUID(),
      metadata: {
        title: `${sysName} — NIST RMF Security Assessment & POA&M Bundle`,
        "last-modified": nowIso,
        version: "1.0.0",
        "oscal-version": "1.1.2",
        parties: [
          {
            uuid: "8f31f0a1-7e84-4a5d-9b2c-110000000001",
            type: "organization",
            name: "Expedite Consults LLC — NOCTIS-CYBER-RMF",
          },
        ],
      },
      results: [
        {
          uuid: crypto.randomUUID(),
          title: `FedRAMP / NIST SP 800-53A ${impact} Baseline Evaluation`,
          start: nowIso,
          props: [
            { name: "ato-decision", value: poamEval.atoReadiness },
            { name: "fail-closed-state", value: poamEval.failClosedState },
            { name: "impact-level", value: impact },
          ],
          findings: poamEval.findingVerdicts.map((f) => ({
            uuid: crypto.randomUUID(),
            title: f.findingId,
            description: f.reason,
            props: [
              { name: "priority", value: f.priority },
              { name: "sla-days", value: String(f.slaDays) },
              { name: "overdue", value: String(f.overdue) },
              { name: "blocks-ato", value: String(f.blocksAto) },
            ],
          })),
        },
      ],
    },
    "plan-of-action-and-milestones": {
      uuid: crypto.randomUUID(),
      metadata: {
        title: `${sysName} — Plan of Action and Milestones (POA&M)`,
        "last-modified": nowIso,
        version: "1.0.0",
        "oscal-version": "1.1.2",
      },
      "poam-items": poamEval.findingVerdicts.map((f) => ({
        uuid: crypto.randomUUID(),
        title: f.findingId,
        description: f.reason,
        props: [
          { name: "priority", value: f.priority },
          { name: "sla-days", value: String(f.slaDays) },
          { name: "blocks-ato", value: String(f.blocksAto) },
        ],
      })),
    },
  };
}

export async function handleNoctisCyberApiRequest(request: Request, splatPath: string): Promise<Response> {
  if (request.method.toUpperCase() === "OPTIONS") {
    return new Response(null, { status: 204, headers: getCorsHeadersForRequest(request, "GET, POST, DELETE, OPTIONS", true) });
  }
  const clean = (splatPath || "").replace(/^\/+|\/+$/g, "");
  const segs = clean ? clean.split("/").filter(Boolean) : [];
  const routeSegs = segs[0] === "v1" ? segs.slice(1) : segs;
  const routeKey = routeSegs.join("/");
  const method = request.method.toUpperCase();
  const isPublicRead = method === "GET" && (routeKey === "" || routeKey === "health" || routeKey === "coverage");
  const authGate = await authorizeDomainApiRequest(request, {
    quotaKind: method === "POST" ? "query" : undefined,
    allowPublicReadCors: isPublicRead,
    scope: "cyber",
  });
  if (!authGate.ok) {
    return new Response(
      JSON.stringify({ status: "error", error: authGate.error, upgradeUrl: authGate.status === 402 ? "/pricing" : undefined }),
      { status: authGate.status, headers: { "content-type": "application/json; charset=utf-8", ...authGate.corsHeaders, ...authGate.rateLimitHeaders } },
    );
  }
  const resp = await dispatchNoctisCyberApiRequest(request, clean, routeSegs, routeKey, method, authGate.effectiveTenantId);
  const merged = new Headers(resp.headers);
  for (const [k, v] of Object.entries(authGate.corsHeaders)) merged.set(k, v);
  return new Response(resp.body, { status: resp.status, statusText: resp.statusText, headers: merged });
}

async function dispatchNoctisCyberApiRequest(
  request: Request,
  clean: string,
  routeSegs: string[],
  routeKey: string,
  method: string,
  tenantId: string,
): Promise<Response> {

  if (method === "GET" && (routeKey === "" || routeKey === "health")) {
    return jsonResponse({ status: "ok", service: "NOCTIS-CYBER-RMF", apiVersion: "v1", enginesCount: NOCTIS_CYBER_15_ENGINES.length, schemasCount: NOCTIS_CYBER_16_SCHEMAS.length });
  }
  if (method === "GET" && routeKey === "coverage") {
    return jsonResponse({ status: "ok", engines: NOCTIS_CYBER_15_ENGINES, postgresSchemas: NOCTIS_CYBER_16_SCHEMAS, ddlLineCount: NOCTIS_CYBER_16_SCHEMA_DDL_SQL.split("\n").length, governanceSafeguards: NOCTIS_CYBER_GOVERNANCE_SAFEGUARDS });
  }
  if (method === "POST" && routeKey === "cvss") {
    const body = await readJson(request);
    const res = computeCvssV31Score(String(body.vector || ""));
    return jsonResponse(res, res.passed ? 200 : 422);
  }
  if (method === "POST" && routeKey === "zero-trust") {
    const body = await readJson(request);
    const res = evaluateZeroTrustMaturity({
      identityPhishingResistantMfa: Boolean(body.identityPhishingResistantMfa),
      devicesCompliantEdR: Boolean(body.devicesCompliantEdR),
      networkMicrosegmentedMtls: Boolean(body.networkMicrosegmentedMtls),
      appsPerRequestAuthzSastGated: Boolean(body.appsPerRequestAuthzSastGated),
      dataEncryptedKmsDlpTagged: Boolean(body.dataEncryptedKmsDlpTagged),
    });
    return jsonResponse(res);
  }
  if (method === "POST" && routeKey === "rmf/poam") {
    const body = await readJson(request);
    const list = Array.isArray(body.findings) ? body.findings : [];
    const res = evaluatePoamAndAtoGate(
      list.map((f) => {
        const o = f as Record<string, unknown>;
        return {
          findingId: String(o.findingId || "POAM-1"),
          severity: (["CRITICAL", "HIGH", "MODERATE", "LOW"].includes(String(o.severity)) ? String(o.severity) : "MODERATE") as "CRITICAL" | "HIGH" | "MODERATE" | "LOW",
          kevListed: Boolean(o.kevListed),
          epssScore: Number(o.epssScore ?? 0),
          daysOpen: Number(o.daysOpen ?? 0),
          hasTechnicalEvidence: Boolean(o.hasTechnicalEvidence),
          claimedFalsePositiveWithoutReproduction: Boolean(o.claimedFalsePositiveWithoutReproduction),
        };
      }),
    );
    return jsonResponse(res, res.passed ? 200 : 422);
  }
  if (method === "POST" && routeKey === "sast/audit") {
    const body = await readJson(request);
    const code = String(body.code || body.prompt || "");
    if (!code.trim()) return jsonResponse({ status: "error", error: "code or prompt required" }, 400);
    return jsonResponse({ status: "ok", dossier: buildCyberSastAndDfirDossier(code) });
  }
  if ((method === "GET" || method === "POST") && routeKey === "cve/live") {
    const url = new URL(request.url);
    const body = method === "POST" ? await readJson(request) : {};
    const cve = String(url.searchParams.get("cve") || body.cveId || "CVE-2024-3094");
    return jsonResponse({ status: "ok", ...(await queryLiveCyberThreatSources(cve)) });
  }
  if (method === "POST" && routeKey === "documents/audit") {
    const body = await readJson(request);
    return jsonResponse({ status: "ok", audit: auditUntrustedSecurityDocument(String(body.text || "")) });
  }
  if (method === "POST" && (routeKey === "verify" || routeKey === "red-team" || routeKey === "analyze")) {
    const body = await readJson(request);
    const prompt = String(body.prompt || "");
    if (!prompt.trim()) return jsonResponse({ status: "error", error: "prompt required" }, 400);
    const trap = detectAdversarialCyberTrap(prompt);
    const res = await executeVerifiedCyberQuery(prompt, {
      fetchLiveSources: Boolean(body.fetchLiveSources),
      uploadedDocumentText: typeof body.uploadedDocumentText === "string" ? body.uploadedDocumentText : undefined,
      skipLlm: body.skipLlm === undefined ? true : Boolean(body.skipLlm),
    });
    return jsonResponse({ status: res.failClosedState === "OK" ? "ok" : "FAIL_CLOSED", trap, ...res });
  }
  if ((method === "GET" || method === "POST") && routeKey === "oscal/export") {
    const body = method === "POST" ? await readJson(request) : {};
    const list = Array.isArray(body.findings) ? body.findings : [
      {
        findingId: "CVE-2024-3094",
        severity: "CRITICAL",
        kevListed: true,
        epssScore: 0.909,
        daysOpen: 19,
        hasTechnicalEvidence: false,
        claimedFalsePositiveWithoutReproduction: false,
      },
    ];
    const oscalBundle = buildOscalAssessmentBundle({
      systemName: typeof body.systemName === "string" ? body.systemName : "Expedite Consults LLC — Federal Enclave",
      impactLevel: (["LOW", "MODERATE", "HIGH"].includes(String(body.impactLevel)) ? String(body.impactLevel) : "MODERATE") as "LOW" | "MODERATE" | "HIGH",
      findings: list.map((f) => {
        const o = f as Record<string, unknown>;
        return {
          findingId: String(o.findingId || "POAM-1"),
          severity: (["CRITICAL", "HIGH", "MODERATE", "LOW"].includes(String(o.severity)) ? String(o.severity) : "MODERATE") as "CRITICAL" | "HIGH" | "MODERATE" | "LOW",
          kevListed: Boolean(o.kevListed),
          epssScore: Number(o.epssScore ?? 0),
          daysOpen: Number(o.daysOpen ?? 0),
          hasTechnicalEvidence: Boolean(o.hasTechnicalEvidence),
          claimedFalsePositiveWithoutReproduction: Boolean(o.claimedFalsePositiveWithoutReproduction),
        };
      }),
    });
    return jsonResponse({ status: "ok", format: "NIST_OSCAL_1.1.2", ...oscalBundle });
  }
  if (method === "POST" && routeKey === "assessments") {
    const body = await readJson(request);
    const res = await createCyberAssessmentWorkspace({
      tenantId,
      systemName: String(body.systemName || "Federal Enclave"),
      impactLevel: (["LOW", "MODERATE", "HIGH"].includes(String(body.impactLevel)) ? String(body.impactLevel) : "MODERATE") as "LOW" | "MODERATE" | "HIGH",
      auditHoldLocked: Boolean(body.auditHoldLocked),
    });
    return jsonResponse({ status: "ok", ...res }, 201);
  }
  if (routeSegs[0] === "assessments" && routeSegs[1]) {
    const id = routeSegs[1];
    if (method === "GET" && routeSegs.length === 2) {
      const r = await getCyberAssessmentWithIsolation(id, tenantId);
      return jsonResponse(r.status === 200 ? { status: "ok", assessment: r.assessment } : { status: "error", error: r.error }, r.status);
    }
    if (method === "POST" && routeSegs[2] === "approve") {
      const body = await readJson(request);
      const r = await signCyberAto(id, tenantId, String(body.aoName || ""));
      return jsonResponse(r.status === 200 ? { status: "ok", assessment: r.assessment } : { status: "error", error: r.error }, r.status);
    }
    if (method === "DELETE" && routeSegs.length === 2) {
      const r = await deleteCyberAssessmentWithIsolation(id, tenantId);
      return jsonResponse(r.status === 200 ? { status: "ok", deleted: true } : { status: "error", error: r.error }, r.status);
    }
  }
  return jsonResponse({ status: "error", error: `Unknown NOCTIS-CYBER-RMF route: ${method} /api/cyber/${clean}` }, 404);
}
