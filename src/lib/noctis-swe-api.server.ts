/**
 * Noctis Software Engineering API Gateway (/api/swe/v1/*)
 */

import {
  approveSweReleaseGate,
  createSweRepoWorkspace,
  deleteSweRepoWithIsolation,
  getSweRepoWithIsolation,
  NOCTIS_SWE_15_ENGINES,
  NOCTIS_SWE_16_SCHEMAS,
  NOCTIS_SWE_16_SCHEMA_DDL_SQL,
} from "./noctis-swe-schema.server.ts";
import {
  analyzeDiffBlastRadius,
  auditFullStackSourceCode,
  auditPackageDependencies,
  auditSqlMigrationSafety,
  auditUntrustedRepoDocument,
  executeVerifiedSweQuery,
  queryLiveOsvAndRegistry,
} from "./noctis-swe-verifier.server.ts";

const CORS_HEADERS: Record<string, string> = {
  "cache-control": "no-store",
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, DELETE, OPTIONS",
  "access-control-allow-headers": "content-type, authorization, x-tenant-id",
};

function jsonRes(data: unknown, status = 200): Response {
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

export async function handleNoctisSweApiRequest(request: Request, splatPath: string): Promise<Response> {
  if (request.method.toUpperCase() === "OPTIONS") return new Response(null, { status: 204, headers: CORS_HEADERS });
  const clean = (splatPath || "").replace(/^\/+|\/+$/g, "");
  const segs = clean ? clean.split("/").filter(Boolean) : [];
  const routeSegs = segs[0] === "v1" ? segs.slice(1) : segs;
  const routeKey = routeSegs.join("/");
  const method = request.method.toUpperCase();
  const tenantId = request.headers.get("x-tenant-id")?.trim() || "default";

  if (method === "GET" && (routeKey === "" || routeKey === "health")) {
    return jsonRes({ status: "ok", service: "NOCTIS-SWE", apiVersion: "v1", enginesCount: NOCTIS_SWE_15_ENGINES.length, schemasCount: NOCTIS_SWE_16_SCHEMAS.length });
  }
  if (method === "GET" && routeKey === "coverage") {
    return jsonRes({ status: "ok", engines: NOCTIS_SWE_15_ENGINES, postgresSchemas: NOCTIS_SWE_16_SCHEMAS, ddlLineCount: NOCTIS_SWE_16_SCHEMA_DDL_SQL.split("\n").length });
  }
  if (method === "POST" && routeKey === "audit/code") {
    const body = await readJson(request);
    const res = auditFullStackSourceCode(String(body.code || ""));
    return jsonRes(res, res.passed ? 200 : 422);
  }
  if (method === "POST" && routeKey === "audit/migration") {
    const body = await readJson(request);
    const res = auditSqlMigrationSafety(String(body.sql || ""));
    return jsonRes(res, res.passed ? 200 : 422);
  }
  if (method === "POST" && routeKey === "audit/diff") {
    const body = await readJson(request);
    const res = analyzeDiffBlastRadius(String(body.diff || ""));
    return jsonRes(res, res.passed ? 200 : 422);
  }
  if (method === "POST" && routeKey === "audit/dependencies") {
    const body = await readJson(request);
    const res = auditPackageDependencies({
      dependencies: (body.dependencies as Record<string, string>) || {},
      projectLicense: typeof body.projectLicense === "string" ? body.projectLicense : undefined,
      dependencyLicenses: (body.dependencyLicenses as Record<string, string>) || undefined,
    });
    return jsonRes(res, res.passed ? 200 : 422);
  }
  if ((method === "GET" || method === "POST") && routeKey === "osv/live") {
    const url = new URL(request.url);
    const body = method === "POST" ? await readJson(request) : {};
    const pkg = String(url.searchParams.get("package") || body.packageName || "lodash");
    const eco = (url.searchParams.get("ecosystem") || body.ecosystem) === "PyPI" ? "PyPI" : "npm";
    return jsonRes({ status: "ok", ...(await queryLiveOsvAndRegistry(pkg, eco)) });
  }
  if (method === "POST" && routeKey === "documents/audit") {
    const body = await readJson(request);
    return jsonRes({ status: "ok", audit: auditUntrustedRepoDocument(String(body.text || "")) });
  }
  if (method === "POST" && (routeKey === "verify" || routeKey === "red-team" || routeKey === "analyze")) {
    const body = await readJson(request);
    const res = await executeVerifiedSweQuery(String(body.prompt || body.code || "Verify codebase"), {
      code: typeof body.code === "string" ? body.code : undefined,
      sqlMigration: typeof body.sql === "string" ? body.sql : undefined,
      diffText: typeof body.diff === "string" ? body.diff : undefined,
      skipLlm: body.skipLlm === undefined ? true : Boolean(body.skipLlm),
    });
    return jsonRes({ status: res.failClosedState === "OK" ? "ok" : "FAIL_CLOSED", ...res });
  }
  if (method === "POST" && routeKey === "repos") {
    const body = await readJson(request);
    const res = await createSweRepoWorkspace({
      tenantId,
      repoName: String(body.repoName || "noctis/app"),
      branch: typeof body.branch === "string" ? body.branch : "main",
      releaseFreezeLocked: Boolean(body.releaseFreezeLocked),
    });
    return jsonRes({ status: "ok", ...res }, 201);
  }
  if (routeSegs[0] === "repos" && routeSegs[1]) {
    const id = routeSegs[1];
    if (method === "GET" && routeSegs.length === 2) {
      const r = await getSweRepoWithIsolation(id, tenantId);
      return jsonRes(r.status === 200 ? { status: "ok", workspace: r.workspace } : { status: "error", error: r.error }, r.status);
    }
    if (method === "POST" && routeSegs[2] === "approve") {
      const body = await readJson(request);
      const r = await approveSweReleaseGate(id, tenantId, String(body.reviewerName || ""));
      return jsonRes(r.status === 200 ? { status: "ok", workspace: r.workspace } : { status: "error", error: r.error }, r.status);
    }
    if (method === "DELETE" && routeSegs.length === 2) {
      const r = await deleteSweRepoWithIsolation(id, tenantId);
      return jsonRes(r.status === 200 ? { status: "ok", deleted: true } : { status: "error", error: r.error }, r.status);
    }
  }
  return jsonRes({ status: "error", error: `Unknown NOCTIS-SWE route: ${method} /api/swe/${clean}` }, 404);
}
