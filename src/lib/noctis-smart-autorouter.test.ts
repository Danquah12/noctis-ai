import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { classifySmartAutoTool } from "./noctis-smart-autorouter.server.ts";

describe("NOCTIS ZERO-COMMAND SMART AUTO-ROUTER (NOCTIS-SMART-ROUTER-001)", () => {
  it("auto-routes plain English prompts to the exact right tool with zero slash commands", () => {
    assert.equal(classifySmartAutoTool("Integrate x^2 * exp(x) and evaluate from 0 to 1")?.tool, "math");
    assert.equal(classifySmartAutoTool("Size a battery storage system for a 20 MW load for 6 hours")?.tool, "math");
    assert.equal(
      classifySmartAutoTool("Is it mathematically true that for all real x, x^2 >= x? Prove or disprove.")?.tool,
      "verify",
    );
    assert.equal(
      classifySmartAutoTool("Check whether these firewall rules contradict each other")?.tool,
      "verify",
    );
    assert.equal(
      classifySmartAutoTool("Schedule 4 engineers across 3 shifts minimizing cost where Alice cannot work Night")?.tool,
      "optimize",
    );
    assert.equal(
      classifySmartAutoTool("Compare T_A(n) = 2^(0.29n) and T_B(n) = 2^400 * n^8 at n=256 and n=512")?.tool,
      "optimize",
    );
    assert.equal(classifySmartAutoTool("Check if cloudflare.com uses post-quantum TLS encryption")?.tool, "pqc");
    assert.equal(classifySmartAutoTool("Simulate BB84 eavesdropping at 40% interception")?.tool, "pqc");
    assert.equal(
      classifySmartAutoTool("Run a 10,000-trial Monte Carlo simulation and save a PNG histogram chart")?.tool,
      "code",
    );
    assert.equal(
      classifySmartAutoTool("Compare solid-state battery energy density breakthroughs in 2025–2026")?.tool,
      "deepsearch",
    );
  });

  it("strictly respects non-hijack safety vetoes (HTML apps, clinical, RMF, automotive, evidence guards, casual chat)", () => {
    assert.equal(
      classifySmartAutoTool("Build a self-contained HTML/SVG interactive mortgage amortization calculator"),
      null,
    );
    assert.equal(
      classifySmartAutoTool("68-year-old male with crushing chest pain, BP 84/52, HR 118, SpO2 91% — emergency triage"),
      null,
    );
    assert.equal(
      classifySmartAutoTool("Our SIEM showed zero alerts while EDR and firewall telemetry were offline. Confirm no compromise."),
      null,
    );
    assert.equal(
      classifySmartAutoTool("CASE-401 (Oct 2): SQL injection patch pending. CASE-409 (Oct 14): expired TLS cert renewed."),
      null,
    );
    assert.equal(
      classifySmartAutoTool("Audit a terminated sysadmin account active 14 days against NIST SP 800-53 AC-2"),
      null,
    );
    assert.equal(
      classifySmartAutoTool("2021 Ford F-150 3.5L EcoBoost cylinder head bolt torque spec and NHTSA recalls"),
      null,
    );
    assert.equal(classifySmartAutoTool("Hello Noctis, what can you help me with today?"), null);
  });
});
