import test from "node:test";
import assert from "node:assert/strict";
import { extractGitHubRepoRef, executeGitHubPrAgentCommand, formatGitHubPrAgentReport } from "./noctis-github-pr-agent.server.ts";
import { parseDocumentsAndQuery, detectCrossDocContradictions, executeLongRagCommand, formatLongRagReport } from "./noctis-long-rag.server.ts";
import { classifySmartAutoTool } from "./noctis-smart-autorouter.server.ts";

test("Gap #4 (NOCTIS-GITHUB-PR-001): extracts repo ref, auto-routes & audits live GitHub repo", async () => {
  const prompt = "Audit https://github.com/lodash/lodash for dependency CVEs, GitHub Actions security issues, and prepare a patch PR.";
  assert.deepEqual(extractGitHubRepoRef(prompt), { owner: "lodash", repo: "lodash" });
  assert.equal(classifySmartAutoTool(prompt)?.tool, "github");

  const res = await executeGitHubPrAgentCommand(prompt);
  assert.ok(res);
  assert.equal(res.owner, "lodash");
  assert.equal(res.repo, "lodash");
  if (res.verificationState === "VERIFIED_LIVE_GITHUB_REPO") {
    assert.ok(res.filesIndexed > 10, "Should index live repository tree");
  }
  assert.match(formatGitHubPrAgentReport(res), /NOCTIS-GITHUB-PR-001/);
});

test("Gap #5 (NOCTIS-LONG-RAG-001): line-cited BM25 RAG & cross-document contradiction detection", async () => {
  const multiDocPrompt = `Compare these two policy documents and flag any contradictions with exact line citations:

--- Security_Policy_v2.md ---
Section 1: Overview
All production application logs must be retained for 90 days in immutable WORM storage.
Breach notification to regulators must occur within 24 hours of confirmation.
Service uptime SLA target is 99.99% monthly availability.
MFA is mandatory for all engineering and contractor accounts.

--- Vendor_MSA_Addendum.md ---
Clause 1: Scope
Vendor will retain production telemetry and access logs for 30 days before automated purge.
Security incident notification to Customer shall occur within 72 hours.
Guaranteed uptime SLA under this MSA is 99.9% monthly availability.
Legacy VPN contractor accounts are exempt from MFA during migration.`;

  assert.equal(classifySmartAutoTool(multiDocPrompt)?.tool, "longrag");
  const { docs } = parseDocumentsAndQuery(multiDocPrompt);
  assert.equal(docs.length, 2);
  const contradictions = detectCrossDocContradictions(docs);
  assert.ok(contradictions.length >= 3, `Expected >=3 contradictions, got ${contradictions.length}`);
  assert.ok(contradictions.some((c) => /Retention/i.test(c.topic)));
  assert.ok(contradictions.some((c) => /SLA/i.test(c.topic)));
  assert.ok(contradictions.some((c) => /Notification/i.test(c.topic)));

  const res = await executeLongRagCommand(multiDocPrompt);
  assert.ok(res);
  assert.equal(res.documentsIndexed, 2);
  assert.equal(res.verificationState, "VERIFIED_GROUNDED_LINE_RAG");
  const md = formatLongRagReport(res);
  assert.match(md, /NOCTIS-LONG-RAG-001/);
  assert.match(md, /Security_Policy_v2\.md:L/);
  assert.match(md, /Vendor_MSA_Addendum\.md:L/);
});
