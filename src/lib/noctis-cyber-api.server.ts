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

const CORS_HEADERS: Record<string, string> = {
  "cache-control": "no-store",
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, DELETE, OPTIONS",
  "access-control-allow-headers": "content-type, authorization, x-tenant-id",
};

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data, null, 2), { status, headers: { "content-type": "application/json; charset=utf-8", ...CORS_HEADERS } });
}

async function readJson(req: Request): Promise<Record<string, unknown>> {
  try {
    const p = (await req.json()) as unknown;
    return p && typeof p === "object" && !Array.isArray(p) ? (p as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export async function handleNoctisCyberApiRequest(request: Request, splatPath: string): Promise<Response> {
  if (request.method.toUpperCase() === "OPTIONS") return new Response(null, { status: 204, headers: CORS_HEADERS });
  const clean = (splatPath || "").replace(/^\/+|\/+$/g, "");
  const segs = clean ? clean.split("/").filter(Boolean) : [];
  const routeSegs = segs[0] === "v1" ? segs.slice(1) : segs;
  const routeKey = routeSegs.join("/");
  const method = request.method.toUpperCase();
  const tenantId = request.headers.get("x-tenant-id")?.trim() || "default";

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
