import test from "node:test";
import assert from "node:assert/strict";
import { executeFinOpsGpuCommand, formatFinOpsGpuReport } from "./noctis-finops-gpu.server.ts";
import { executeDistributedQuorumCommand, formatDistributedQuorumReport } from "./noctis-distributed-quorum.server.ts";
import { executeRegexRedosCommand, formatRegexRedosReport } from "./noctis-regex-redos.server.ts";
import { executeDnsEmailSecCommand, formatDnsEmailSecReport } from "./noctis-dns-email-sec.server.ts";
import { executeMultiEngineChain } from "./noctis-multi-engine-chain.server.ts";
import { classifySmartAutoTool } from "./noctis-smart-autorouter.server.ts";

test("Engine #19 (NOCTIS-FINOPS-GPU-001): 70B FP16/INT4 VRAM, KV-cache & monthly API token TCO", () => {
  const vram = executeFinOpsGpuCommand("How many H100 GPUs and how much VRAM do I need to run a 70B LLM in FP16 with 32k context and batch size 4?");
  assert.ok(vram?.vram);
  assert.ok(vram.vram.weightsGb > 125 && vram.vram.weightsGb < 135);
  assert.ok(vram.vram.totalRequiredVramGb > 140);
  const h100 = vram.vram.gpuPlacement.find((g) => g.gpu.includes("H100"));
  assert.ok(h100 && h100.gpusRequired >= 2);

  const tco = executeFinOpsGpuCommand("Estimate monthly API token cost for 100k requests/day averaging 1500 input tokens and 500 output tokens at $2.50/1M input and $10/1M output.");
  assert.ok(tco?.apiTco);
  // Daily: 150M * 2.5/1M = $375 + 50M * 10/1M = $500 => $875/day => $26,250/mo
  assert.ok(Math.abs(tco.apiTco.monthlyCostUsd - 26250) < 1);
  assert.match(formatFinOpsGpuReport(vram), /NOCTIS-FINOPS-GPU-001/);
});

test("Engine #20 (NOCTIS-QUORUM-DIST-001): Raft/PBFT fault tolerance, even-node trap, Dynamo R+W>N & sharding", () => {
  const even = executeDistributedQuorumCommand("Analyze a 4-node Raft cluster for quorum size and split-brain fault tolerance.");
  assert.ok(even?.quorum);
  assert.equal(even.quorum.raftQuorum, 3);
  assert.equal(even.quorum.raftMaxFailures, 1);
  assert.equal(even.quorum.isEvenNodeTrap, true);
  assert.equal(even.quorum.verdict, "EVEN_CLUSTER_ANTI_PATTERN");

  const dyn = executeDistributedQuorumCommand("Check Dynamo quorum consistency for N=5 replicas with R=2 and W=2, plus consistent hashing from 10 to 11 shards.");
  assert.ok(dyn?.quorum);
  assert.equal(dyn.quorum.strictQuorumHolds, false);
  assert.equal(dyn.quorum.verdict, "STALE_READ_EVENTUAL_RISK");
  assert.ok(dyn.sharding);
  assert.ok(Math.abs(dyn.sharding.consistentHashMovePct - 9.09) < 0.05);
  assert.match(formatDistributedQuorumReport(dyn), /NOCTIS-QUORUM-DIST-001/);
});

test("Engine #21 (NOCTIS-REGEX-REDOS-001): catches nested-quantifier ReDoS O(2^n) & safely tests linear regex", () => {
  const vuln = executeRegexRedosCommand("Audit this regex for ReDoS catastrophic backtracking: /^([a-zA-Z0-9]+)+$/");
  assert.ok(vuln);
  assert.equal(vuln.verdict, "VULNERABLE_REDOS_CRITICAL");
  assert.ok(vuln.findings.some((f) => f.id === "REDOS-NESTED-QUANTIFIER"));

  const safe = executeRegexRedosCommand(`Test regex /^[a-z0-9_-]{3,16}$/ against "noctis_ai" and "NO!"`);
  assert.ok(safe);
  assert.equal(safe.verdict, "LINEAR_SAFE_REGEX");
  assert.equal(safe.testOutcomes.length, 2);
  assert.equal(safe.testOutcomes[0]!.matched, true);
  assert.equal(safe.testOutcomes[1]!.matched, false);
  assert.match(formatRegexRedosReport(vuln), /NOCTIS-REGEX-REDOS-001/);
});

test("Engine #22 (NOCTIS-DNS-EMAIL-001): live Cloudflare DoH SPF, DMARC & CAA audit on cloudflare.com", async () => {
  const res = await executeDnsEmailSecCommand("Audit live DNS SPF, DMARC, MX, and CAA email security records for cloudflare.com");
  assert.ok(res);
  assert.equal(res.domain, "cloudflare.com");
  if (res.liveDnsSucceeded) {
    assert.equal(res.verificationState, "VERIFIED_LIVE_DNS_DOH");
    assert.ok(res.spfRecord?.startsWith("v=spf1"));
    assert.ok(res.dmarcRecord?.startsWith("v=DMARC1"));
  } else {
    assert.equal(res.verificationState, "UNVERIFIED_DNS_OFFLINE");
  }
  assert.match(formatDnsEmailSecReport(res), /NOCTIS-DNS-EMAIL-001/);
});

test("Multi-Engine Chaining with Engines #19-#21: executes GPU VRAM + Raft Quorum + ReDoS in parallel", async () => {
  const prompt =
    "How much VRAM for a 70B LLM in INT4 with 16k context, analyze a 5-node Raft cluster with R=3 W=3, and audit regex /^([a-z]+)+$/ for ReDoS.";
  const route = classifySmartAutoTool(prompt);
  assert.ok(route);
  assert.equal(route.tool, "multichain");
  assert.deepEqual(route.chainedEngines, ["finops", "quorum", "regex"]);

  const chain = await executeMultiEngineChain(prompt, route.chainedEngines);
  assert.ok(chain);
  assert.equal(chain.engines.length, 3);
  assert.equal(chain.verificationState, "VERIFIED_MULTI_ENGINE_CHAIN");
});
