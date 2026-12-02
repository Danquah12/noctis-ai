import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  computeDowntimeBudget,
  executeSystemsReliabilityCommand,
  formatSystemsReliabilityReport,
} from "./noctis-systems-reliability.server.ts";
import { classifySmartAutoTool } from "./noctis-smart-autorouter.server.ts";

describe("NOCTIS SYSTEMS ENGINEERING, RELIABILITY & CAPACITY ENGINE (NOCTIS-SYSTEMS-ARCH-001)", () => {
  it("computes exact 99.99% annual downtime (~52.6 min) and Little's Law concurrency (6,000) + 3-AZ failover", () => {
    const q = "Design a distributed API for 50,000 RPS with p99 latency 120 ms, 4 KB payload, 99.99% availability across 3 AZs, and RPO < 5 min. Calculate downtime budget, Little's Law concurrency, and AZ failure scenario.";
    const route = classifySmartAutoTool(q);
    assert.equal(route?.tool, "systems");

    const res = executeSystemsReliabilityCommand(q);
    assert.equal(res.rps, 50_000);
    assert.equal(res.latencyMs, 120);
    assert.equal(res.littlesLawConcurrency, 6_000);
    assert.equal(res.bandwidthMbps, 1_600);
    assert.equal(res.failoverMultiplier, 1.5);
    assert.ok(Math.abs(res.downtimeBudgets[0]!.annualMinutes - 52.596) < 0.05);

    const md = formatSystemsReliabilityReport(res);
    assert.match(md, /NOCTIS-SYSTEMS-ARCH-001/);
    assert.match(md, /6,000 concurrent requests/);
    assert.match(md, /1,600 Mbps/);
    assert.match(md, /52\.60 min/);
  });

  it("computes exact series vs parallel availability for 3 components at 99.9%", () => {
    const q = "Calculate the composite SLA availability for 3 serial components each at 99.9% vs 3 parallel redundant servers at 99.9%";
    const res = executeSystemsReliabilityCommand(q);
    assert.ok(res.seriesComposite);
    assert.ok(res.parallelComposite);
    assert.ok(Math.abs(res.seriesComposite!.availabilityPct - 99.7002999) < 0.001);
    assert.ok(res.parallelComposite!.availabilityPct > 99.999999);
    const b99999 = computeDowntimeBudget(99.999);
    assert.ok(Math.abs(b99999.annualMinutes - 5.26) < 0.02);
  });
});
