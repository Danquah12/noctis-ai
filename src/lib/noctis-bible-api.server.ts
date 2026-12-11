/**
 * Noctis Biblical & Theological Scholarship API Gateway (/api/bible/v1/*)
 */

import {
  approveBibleStudyReview,
  createBibleStudyWorkspace,
  deleteBibleStudyWithIsolation,
  getBibleStudyWithIsolation,
  NOCTIS_BIBLE_15_ENGINES,
  NOCTIS_BIBLE_16_SCHEMAS,
  NOCTIS_BIBLE_16_SCHEMA_DDL_SQL,
  NOCTIS_BIBLE_GOVERNANCE_SAFEGUARDS,
} from "./noctis-bible-schema.server.ts";
import {
  auditSermonManuscriptIntegrity,
  compareTheologicalTraditions,
  inspectBiblicalLexiconTerms,
  verifyKjvScriptureSpan,
} from "./noctis-bible-scholarship-core.ts";
import { verifyScriptureResponse } from "./noctis-bible-verifier.server.ts";
import { evaluateExegesisCompletion, planQuestionAwareBiblicalEvidence } from "./noctis-bible-exegesis.ts";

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

export async function handleNoctisBibleApiRequest(request: Request, splatPath: string): Promise<Response> {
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
    scope: "bible",
  });
  if (!authGate.ok) {
    return new Response(
      JSON.stringify({ status: "error", error: authGate.error, upgradeUrl: authGate.status === 402 ? "/pricing" : undefined }),
      { status: authGate.status, headers: { "content-type": "application/json; charset=utf-8", ...authGate.corsHeaders, ...authGate.rateLimitHeaders } },
    );
  }
  const resp = await dispatchNoctisBibleApiRequest(request, clean, routeSegs, routeKey, method, authGate.effectiveTenantId);
  const merged = new Headers(resp.headers);
  for (const [k, v] of Object.entries(authGate.corsHeaders)) merged.set(k, v);
  return new Response(resp.body, { status: resp.status, statusText: resp.statusText, headers: merged });
}

async function dispatchNoctisBibleApiRequest(
  request: Request,
  clean: string,
  routeSegs: string[],
  routeKey: string,
  method: string,
  tenantId: string,
): Promise<Response> {

  if (method === "GET" && (routeKey === "" || routeKey === "health")) {
    return jsonRes({ status: "ok", service: "NOCTIS-BIBLE", apiVersion: "v1", enginesCount: NOCTIS_BIBLE_15_ENGINES.length, schemasCount: NOCTIS_BIBLE_16_SCHEMAS.length });
  }
  if (method === "GET" && routeKey === "coverage") {
    return jsonRes({ status: "ok", engines: NOCTIS_BIBLE_15_ENGINES, postgresSchemas: NOCTIS_BIBLE_16_SCHEMAS, ddlLineCount: NOCTIS_BIBLE_16_SCHEMA_DDL_SQL.split("\n").length, governanceSafeguards: NOCTIS_BIBLE_GOVERNANCE_SAFEGUARDS });
  }
  if (method === "POST" && routeKey === "verify-verse") {
    const body = await readJson(request);
    const res = verifyKjvScriptureSpan(String(body.reference || ""), String(body.quotedText || ""));
    return jsonRes(res, res.status === "NONCANONICAL_REF" || res.status === "CONTENT_MISMATCH" ? 422 : 200);
  }
  if (method === "POST" && routeKey === "lexicon") {
    const body = await readJson(request);
    const terms = Array.isArray(body.strongsIds) ? body.strongsIds.map(String) : ["G4102", "G2041", "G1344"];
    return jsonRes({ status: "ok", entries: inspectBiblicalLexiconTerms(terms) });
  }
  if (method === "POST" && routeKey === "compare-traditions") {
    const body = await readJson(request);
    return jsonRes({ status: "ok", ...compareTheologicalTraditions(String(body.topic || "")) });
  }
  if (method === "POST" && routeKey === "timeline/catena") {
    return jsonRes({
      status: "ok",
      abrahamTimeline: [
        { passage: "Genesis 12:1-4", event: "Abraham responds in obedience to God's call" },
        { passage: "Genesis 15:6", event: "Abraham believed God -> counted as righteousness BEFORE circumcision (Paul's Rom 4 anchor)" },
        { passage: "Genesis 17:10-14", event: "Abraham receives sign of circumcision" },
        { passage: "Genesis 22:1-19", event: "Abraham offers Isaac -> active obedience vindicating prior faith (James 2:21-23 anchor)" },
      ],
      romans3CatenaSources: [
        { romansRef: "Romans 3:10-12", otSource: "Psalm 14:1-3; Psalm 53:1-3" },
        { romansRef: "Romans 3:13", otSource: "Psalm 5:9; Psalm 140:3" },
        { romansRef: "Romans 3:14", otSource: "Psalm 10:7" },
        { romansRef: "Romans 3:15-17", otSource: "Isaiah 59:7-8" },
        { romansRef: "Romans 3:18", otSource: "Psalm 36:1" },
      ],
    });
  }
  if (method === "POST" && routeKey === "sermon/audit") {
    const body = await readJson(request);
    const md = String(body.markdown || "");
    const sermonAudit = auditSermonManuscriptIntegrity(md);
    const scriptureAudit = verifyScriptureResponse({
      responseMarkdown: md,
      primaryReference: null,
      dbVerses: [],
      databaseBacked: false,
      engineSelected: "NOCTIS-SERMON-001",
    });
    return jsonRes({ status: sermonAudit.passed ? "ok" : "FAIL_CLOSED", sermonAudit, scriptureAudit });
  }
  if (method === "POST" && routeKey === "analyze") {
    const body = await readJson(request);
    const prompt = String(body.prompt || "");
    const responseMarkdown = String(body.responseMarkdown || "");
    const plan = planQuestionAwareBiblicalEvidence(prompt);
    const exegesis = evaluateExegesisCompletion({
      question: prompt,
      responseMarkdown: responseMarkdown || prompt,
      plan,
      databaseBacked: false,
      versesRetrievedCount: plan?.primaryVerses?.length || 0,
      individualVersesVerified: 0,
      quotationMismatches: 0,
      anchoredLexiconCount: plan?.anchoredLexicon?.length || 0,
    });
    const traditions = compareTheologicalTraditions(prompt);
    return jsonRes({ status: "ok", plan, exegesis, traditions });
  }
  if (method === "POST" && routeKey === "studies") {
    const body = await readJson(request);
    const res = await createBibleStudyWorkspace({
      tenantId,
      title: String(body.title || "Expository Ministry Study"),
      primaryPassage: String(body.primaryPassage || "Romans 3-4"),
      archiveLocked: Boolean(body.archiveLocked),
    });
    return jsonRes({ status: "ok", ...res }, 201);
  }
  if (routeSegs[0] === "studies" && routeSegs[1]) {
    const id = routeSegs[1];
    if (method === "GET" && routeSegs.length === 2) {
      const r = await getBibleStudyWithIsolation(id, tenantId);
      return jsonRes(r.status === 200 ? { status: "ok", study: r.study } : { status: "error", error: r.error }, r.status);
    }
    if (method === "POST" && routeSegs[2] === "approve") {
      const body = await readJson(request);
      const r = await approveBibleStudyReview(id, tenantId, String(body.reviewerName || ""));
      return jsonRes(r.status === 200 ? { status: "ok", study: r.study } : { status: "error", error: r.error }, r.status);
    }
    if (method === "DELETE" && routeSegs.length === 2) {
      const r = await deleteBibleStudyWithIsolation(id, tenantId);
      return jsonRes(r.status === 200 ? { status: "ok", deleted: true } : { status: "error", error: r.error }, r.status);
    }
  }
  return jsonRes({ status: "error", error: `Unknown NOCTIS-BIBLE route: ${method} /api/bible/${clean}` }, 404);
}
