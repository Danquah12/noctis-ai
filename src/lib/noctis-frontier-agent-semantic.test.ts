import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { shouldAttemptSemanticExtraction } from "./noctis-semantic-param-extractor.server.ts";
import { isPlainEnglishMultiStepAgentTask } from "./noctis-autonomous-react-agent.server.ts";
import { classifySmartAutoTool } from "./noctis-smart-autorouter.server.ts";

describe("NOCTIS SEMANTIC EXTRACTOR (#2) & AUTONOMOUS REACT AGENT (#1)", () => {
  it("triggers semantic extraction on word-number prose & Spanish prompts while respecting safety vetoes", () => {
    assert.equal(
      shouldAttemptSemanticExtraction(
        "Un paciente femenino de sesenta y ocho años que pesa setenta y cinco kilos con creatinina 1.4 mg/dL — calcula CrCl",
      ),
      true,
    );
    assert.equal(
      shouldAttemptSemanticExtraction(
        "My client wants to price a one-year European call option on a stock trading at one hundred dollars struck five dollars higher with twenty percent vol and five percent risk-free rate.",
      ),
      true,
    );
    // Strict safety veto on acute ER encounter
    assert.equal(
      shouldAttemptSemanticExtraction(
        "68-year-old patient with crushing chest pain, BP 82/48, troponin elevated, STEMI on ECG — calculate Parkland",
      ),
      false,
    );
    // Strict safety veto on NIST RMF
    assert.equal(
      shouldAttemptSemanticExtraction("Draft a NIST SP 800-53 POA&M for FedRAMP High with 99.9% SLA"),
      false,
    );
  });

  it("routes complex multi-step code-and-verify tasks to react_agent without hijacking fast specialist engines", () => {
    const p =
      "Step by step: write a Python function to compute the longest increasing subsequence in O(n log n), test edge cases with assert statements, and verify programmatically.";
    assert.equal(isPlainEnglishMultiStepAgentTask(p), true);
    assert.equal(classifySmartAutoTool(p)?.tool, "react_agent");

    // Fast deterministic engines must NOT be hijacked by react_agent
    assert.equal(
      classifySmartAutoTool("Price a 1-year European call option with S=100, K=105, r=5%, sigma=20%.")?.tool,
      "finance",
    );
    // Acute ER triage must stay vetoed
    assert.equal(
      classifySmartAutoTool(
        "Step by step: 65yo patient with crushing chest pain, BP 80/50, STEMI on ECG — triage immediately",
      ),
      null,
    );
  });
});
