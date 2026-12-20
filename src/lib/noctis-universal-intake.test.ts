import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  classifySemanticDomainFallback,
  extractCyberIntakeSchema,
  extractScienceIntakeSchema,
  extractUniversalTemperatures,
  normalizeUnitsAndNumbersInText,
} from "./noctis-universal-schema.ts";
import { classifyNoctisIntent } from "./noctis-intent-router.server.ts";
import { executeVerifiedCyberQuery, isComplexCyberRmfAssessmentPrompt } from "./noctis-cyber-verifier.server.ts";
import { runDeterministicScienceSuite } from "./noctis-science-verifier.server.ts";

describe("Noctis Universal Platform Schema & First-Try Unseen-Question Intelligence", () => {
  it("normalizes written number-words and mixed °C / °F / K temperatures cleanly across STEM & Carnot physics", () => {
    const norm = normalizeUnitsAndNumbersInText(
      "A heat engine operates between six hundred kelvin and twenty-seven celsius claiming sixty percent efficiency.",
    );
    assert.ok(norm.includes("600 kelvin"));
    assert.ok(norm.includes("27 celsius"));

    const temps = extractUniversalTemperatures("Heat source at 327°C and cold sink at 27°C achieving 65% efficiency.");
    assert.equal(temps.length, 2);
    assert.equal(temps[0]!.kelvin, 600.15);
    assert.equal(temps[1]!.kelvin, 300.15);

    const sciSchema = extractScienceIntakeSchema("Carnot engine between 327°C and 27°C claims 65% thermal efficiency.");
    assert.ok(sciSchema.carnotPair);
    assert.equal(sciSchema.carnotPair.claimedEfficiencyPct, 65);

    const suite = runDeterministicScienceSuite("Carnot engine between 327°C and 27°C claims 65% thermal efficiency.");
    assert.equal(suite.invariantFailure?.failClosedState, "NOCTIS_PHYSICAL_LAW_VIOLATED");
  });

  it("parses paraphrased cloud Zero-Trust postures and Markdown table POA&M findings deterministically", async () => {
    const paraphrasedCyberPrompt = [
      "Evaluate ATO readiness and Zero-Trust maturity for our production cluster:",
      "- Identity uses Okta SMS OTP with no FIDO2 hardware keys; workstations run CrowdStrike EDR.",
      "- Workloads enforce Istio mutual TLS (mTLS) across namespaces; CodeQL SAST is enabled in CI; S3 buckets use AWS KMS CMK.",
      "",
      "| Finding | Severity | KEV / EPSS | Age & Closure Claim |",
      "| --- | --- | --- | --- |",
      "| POAM-77 | LOW | Listed on CISA KEV, EPSS 0.9% | Open 21 days |",
      "| IA-5(1) | HIGH | Not on KEV | Open 10 days, closed as false positive via policy memo without technical evidence |",
    ].join("\n");

    const schema = extractCyberIntakeSchema(paraphrasedCyberPrompt);
    assert.equal(schema.hasZeroTrustSignals, true);
    assert.ok(schema.zeroTrust);
    assert.equal(schema.zeroTrust.identityPhishingResistantMfa, false);
    assert.equal(schema.zeroTrust.devicesCompliantEdR, true);
    assert.equal(schema.zeroTrust.networkMicrosegmentedMtls, true);
    assert.equal(schema.zeroTrust.appsPerRequestAuthzSastGated, true);
    assert.equal(schema.zeroTrust.dataEncryptedKmsDlpTagged, true);
    assert.equal(schema.poamFindings.length, 2);
    assert.equal(schema.poamFindings[0]!.kevListed, true);
    assert.equal(schema.poamFindings[0]!.daysOpen, 21);
    assert.equal(schema.poamFindings[1]!.claimedFalsePositiveWithoutReproduction, true);

    assert.equal(isComplexCyberRmfAssessmentPrompt(paraphrasedCyberPrompt), true);
    const verified = await executeVerifiedCyberQuery(paraphrasedCyberPrompt, { skipLlm: true, fetchLiveSources: false });
    assert.notEqual(verified.failClosedState, "OK");
    assert.match(verified.markdown, /POAM-77|P0_IMMEDIATE/);
    assert.match(verified.markdown, /OVERDUE/i);
  });

  it("semantic concept rescue routes unseen paraphrased prompts across Cyber, Science, Legal, Finance, and Energy without hijacking general chat", () => {
    const k8sCyber = classifyNoctisIntent(
      "Audit Kubernetes RBAC cluster-admin bindings for multi-tenant isolation and token privilege escalation risks.",
    );
    assert.equal(k8sCyber.routeId, "cve_cyber");

    const arrheniusSci = classifyNoctisIntent(
      "Compare Arrhenius activation energy barriers in catalysis at 400 kelvin vs 500 kelvin with enthalpy shift in kJ/mol.",
    );
    assert.equal(arrheniusSci.routeId, "science");

    const delawareLegal = classifyNoctisIntent(
      "Analyze fiduciary duty of care, exculpation clauses, and plaintiff summary judgment burdens in a governance dispute.",
    );
    assert.equal(delawareLegal.routeId, "legal");

    const finVal = classifyNoctisIntent(
      "Assess how working capital swings affect free cash flow yield, duration risk, and discount rate sensitivity.",
    );
    assert.equal(finVal.routeId, "invest");

    const gridRes = classifyNoctisIntent(
      "Evaluate substation feeder voltage stability under grid-forming inverter backup power and solar PV dispatch.",
    );
    assert.equal(gridRes.routeId, "energy_grid");

    // Safety guards: general writing & website builds must NOT be hijacked by specialist semantic rescue
    assert.equal(classifySemanticDomainFallback("Write a short story about two friends hiking in the mountains."), null);
    assert.equal(classifySemanticDomainFallback("Build a responsive landing page website for a coffee shop in React."), null);
    assert.equal(classifySemanticDomainFallback("Implement quicksort cleanly in Python with unit tests."), null);
  });
});
