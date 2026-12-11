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

import crypto from "node:crypto";
import {
  authorizeDomainApiRequest,
  getCorsHeadersForRequest,
} from "./noctis-billing-auth.server.ts";

function jsonRes(data: unknown, status = 200): Response {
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

export function verifyGitHubWebhookSignature(rawBody: string, sig256Header: string, secret: string): boolean {
  if (!rawBody || !sig256Header || !secret) return false;
  if (!sig256Header.startsWith("sha256=")) return false;
  const expected = `sha256=${crypto.createHmac("sha256", secret).update(rawBody, "utf8").digest("hex")}`;
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(sig256Header.trim(), "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function handleNoctisSweApiRequest(request: Request, splatPath: string): Promise<Response> {
  if (request.method.toUpperCase() === "OPTIONS") {
    return new Response(null, { status: 204, headers: getCorsHeadersForRequest(request, "GET, POST, DELETE, OPTIONS", true) });
  }
  const clean = (splatPath || "").replace(/^\/+|\/+$/g, "");
  const segs = clean ? clean.split("/").filter(Boolean) : [];
  const routeSegs = segs[0] === "v1" ? segs.slice(1) : segs;
  const routeKey = routeSegs.join("/");
  const method = request.method.toUpperCase();

  // Signed GitHub Pull-Request Webhook (HMAC-SHA256 X-Hub-Signature-256)
  if (method === "POST" && routeKey === "github/webhook") {
    const cors = getCorsHeadersForRequest(request, "POST, OPTIONS", false);
    const webhookSecret = (process.env.GITHUB_WEBHOOK_SECRET || "").trim();
    if (!webhookSecret) {
      return new Response(
        JSON.stringify({ ok: false, error: "GITHUB_WEBHOOK_SECRET_NOT_CONFIGURED: Configure GITHUB_WEBHOOK_SECRET in Vercel env vars." }),
        { status: 503, headers: { "content-type": "application/json; charset=utf-8", ...cors } },
      );
    }
    const rawBody = await request.text();
    const sig256 = request.headers.get("x-hub-signature-256") || "";
    if (!verifyGitHubWebhookSignature(rawBody, sig256, webhookSecret)) {
      return new Response(
        JSON.stringify({ ok: false, error: "INVALID_GITHUB_WEBHOOK_SIGNATURE" }),
        { status: 401, headers: { "content-type": "application/json; charset=utf-8", ...cors } },
      );
    }
    let payload: Record<string, unknown> = {};
    try {
      payload = JSON.parse(rawBody) as Record<string, unknown>;
    } catch {
      return new Response(JSON.stringify({ ok: false, error: "INVALID_JSON_PAYLOAD" }), {
        status: 400,
        headers: { "content-type": "application/json; charset=utf-8", ...cors },
      });
    }
    const pr = (payload.pull_request as Record<string, unknown> | undefined) || {};
    const repo = ((payload.repository as Record<string, unknown> | undefined)?.full_name as string | undefined) || "unknown/repo";
    const diffText = String(payload.diff || pr.body || "");
    const codeSnippet = String(payload.code || "");
    const sqlText = String(payload.sql || "");
    const diffAudit = analyzeDiffBlastRadius(diffText);
    const codeAudit = codeSnippet ? auditFullStackSourceCode(codeSnippet) : { passed: true, findings: [], failClosedState: "OK" as const };
    const sqlAudit = sqlText ? auditSqlMigrationSafety(sqlText) : { passed: true, findings: [], failClosedState: "OK" as const };
    const gatePassed = diffAudit.passed && codeAudit.passed && sqlAudit.passed;
    return new Response(
      JSON.stringify({
        ok: true,
        event: request.headers.get("x-github-event") || "pull_request",
        repository: repo,
        prNumber: pr.number ?? null,
        gateConclusion: gatePassed ? "PASS" : "BLOCKED",
        diffAudit,
        codeAudit,
        sqlAudit,
      }),
      { status: gatePassed ? 200 : 422, headers: { "content-type": "application/json; charset=utf-8", ...cors } },
    );
  }

  const isPublicRead = method === "GET" && (routeKey === "" || routeKey === "health" || routeKey === "coverage");
  const authGate = await authorizeDomainApiRequest(request, {
    quotaKind: method === "POST" ? "query" : undefined,
    allowPublicReadCors: isPublicRead,
    scope: "swe",
  });
  if (!authGate.ok) {
    return new Response(
      JSON.stringify({ status: "error", error: authGate.error, upgradeUrl: authGate.status === 402 ? "/pricing" : undefined }),
      { status: authGate.status, headers: { "content-type": "application/json; charset=utf-8", ...authGate.corsHeaders, ...authGate.rateLimitHeaders } },
    );
  }
  const resp = await dispatchNoctisSweApiRequest(request, clean, routeSegs, routeKey, method, authGate.effectiveTenantId);
  const merged = new Headers(resp.headers);
  for (const [k, v] of Object.entries(authGate.corsHeaders)) merged.set(k, v);
  return new Response(resp.body, { status: resp.status, statusText: resp.statusText, headers: merged });
}

async function dispatchNoctisSweApiRequest(
  request: Request,
  clean: string,
  routeSegs: string[],
  routeKey: string,
  method: string,
  tenantId: string,
): Promise<Response> {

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
