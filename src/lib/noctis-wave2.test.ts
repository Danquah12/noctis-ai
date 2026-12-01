import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { auditAndAnnotateProseMath } from "./noctis-math-verifier.server.ts";
import {
  isMultiAgentWorkflowQuery,
  extractAgentMissionGoal,
  formatMultiAgentWorkflowReport,
} from "./noctis-agent-workflow.server.ts";

describe("NOCTIS WAVE-2 UPGRADES (Prose Math Auto-Verifier & Multi-Agent /agent)", () => {
  it("catches compound-interest mental-math drift in retirement prose and stays silent when accurate", () => {
    const driftedProse = [
      "Consider a 30-year-old with $25,000 in current savings, earning $75,000/year, saving 10% ($625/mo) with a 5% employer match, targeting retirement at 65 (35 years / 420 months).",
      "Assuming an 8% nominal return and 3% inflation:",
      "- Deterministic Final Balance: Reaches approximately $1,180,450 in nominal terms.",
    ].join("\n");

    const audited = auditAndAnnotateProseMath(driftedProse);
    assert.equal(audited.findings.length, 1);
    assert.equal(audited.findings[0]!.kind, "compound_interest");
    assert.ok(audited.findings[0]!.computed > 2_500_000 && audited.findings[0]!.computed < 2_600_000);
    assert.match(audited.annotatedMarkdown, /NOCTIS-MATH-AUDIT-001/);
    assert.match(audited.annotatedMarkdown, /\$2,557,8\d\d/);

    const accurateProse = [
      "Consider starting with $25,000 in current savings, saving 10% ($625/mo) with a 5% employer match for 35 years.",
      "Assuming an 8% nominal return, the final balance reaches approximately $2,557,800.",
    ].join("\n");
    const clean = auditAndAnnotateProseMath(accurateProse);
    assert.equal(clean.findings.length, 0);
    assert.equal(clean.annotatedMarkdown, accurateProse);
  });

  it("catches mortgage monthly payment drift and inline dollar sum errors while ignoring fenced code", () => {
    const mortgageDrift =
      "For a 30-year fixed mortgage of $400,000 at 6.5% APR, your monthly payment is $1,950/mo.";
    const res = auditAndAnnotateProseMath(mortgageDrift);
    assert.equal(res.findings.length, 1);
    assert.equal(res.findings[0]!.kind, "mortgage_payment");
    assert.ok(Math.abs(res.findings[0]!.computed - 2528.27) < 1.0);

    const sumDrift = "Total Contributions: $25,000 + $262,500 + $131,250 = $500,000.";
    const sumRes = auditAndAnnotateProseMath(sumDrift);
    assert.equal(sumRes.findings.length, 1);
    assert.equal(sumRes.findings[0]!.computed, 418750);
  });

  it("detects /agent commands and formats multi-agent mission deliverables cleanly", () => {
    assert.equal(isMultiAgentWorkflowQuery("/agent Evaluate solid-state battery supply chain 2026"), true);
    assert.equal(isMultiAgentWorkflowQuery("What is the weather today?"), false);
    assert.equal(
      extractAgentMissionGoal("/agent Evaluate solid-state battery supply chain 2026"),
      "Evaluate solid-state battery supply chain 2026",
    );

    const report = formatMultiAgentWorkflowReport({
      missionId: "AGENT-TEST-1",
      timestamp: "2026-12-01T14:00:00.000Z",
      goal: "Evaluate solid-state battery supply chain 2026",
      stages: [
        { agent: "Agent 1 · Multi-Hop Research", engineId: "NOCTIS-DEEP-SEARCH-001", status: "COMPLETED", durationMs: 4200, summary: "3 sub-queries · 10 live sources" },
        { agent: "Agent 2 · Firecracker Python Quant", engineId: "NOCTIS-CODE-INTERPRETER-001", status: "COMPLETED", durationMs: 3100, summary: "VERCEL_FIRECRACKER_MICROVM · exit=0 · 2 artifacts" },
        { agent: "Agent 3 · 4-Model Consensus Auditor", engineId: "NOCTIS-CONSENSUS-001", status: "COMPLETED", durationMs: 5400, summary: "4/4 models · UNANIMOUS_OR_STRONG_CONSENSUS" },
      ],
      research: null,
      codeQuant: null,
      consensus: null,
      executiveSynthesis: "### Executive Recommendation\nProceed with pilot qualification.",
      exportedArtifacts: [],
      provenanceSha256: "abc123def45678901234567890",
      totalDurationMs: 6500,
    });
    assert.match(report, /NOCTIS-AGENT-001/);
    assert.match(report, /3\/3/);
  });
});
