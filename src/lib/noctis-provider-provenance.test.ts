import assert from "node:assert/strict";
import { test } from "node:test";
import { getSovereignLlmConfig } from "./noctis-sovereign-llm.server.ts";

test("provider provenance uses exact parsed host and explicit attestation", () => {
  const keys = ["NOCTIS_SOVEREIGN_LLM_URL", "NOCTIS_OLLAMA_URL", "GROQ_API_KEY", "NOCTIS_SELF_HOSTED_ATTESTED"] as const;
  const saved = keys.map(key => process.env[key]);
  try {
    for (const key of keys) delete process.env[key];
    const cases = [
      ["https://api.groq.com/openai/v1", false, "EXTERNAL_PROVIDER_ENDPOINT"],
      ["https://api.x.ai/v1", true, "EXTERNAL_PROVIDER_ENDPOINT"],
      ["https://api.groq.com.example.org/v1", false, "UNVERIFIED_ENDPOINT"],
      ["https://example.org/api.groq.com", false, "UNVERIFIED_ENDPOINT"],
      ["https://example.org/?host=api.groq.com", false, "UNVERIFIED_ENDPOINT"],
      ["https://user:pass@api.groq.com/v1", true, "UNVERIFIED_ENDPOINT"],
      ["https://[invalid", true, "UNVERIFIED_ENDPOINT"],
      ["http://localhost:11434", false, "UNVERIFIED_ENDPOINT"],
      ["http://localhost:11434", true, "SOVEREIGN_SELF_HOSTED_GPU"],
    ] as const;
    for (const [url, attested, expected] of cases) {
      process.env.NOCTIS_SOVEREIGN_LLM_URL = url;
      process.env.NOCTIS_SELF_HOSTED_ATTESTED = String(attested);
      assert.equal(getSovereignLlmConfig().sovereignProviderClass, expected, url);
    }
    delete process.env.NOCTIS_SOVEREIGN_LLM_URL;
    assert.equal(getSovereignLlmConfig().sovereignProviderClass, "NONE");
  } finally {
    keys.forEach((key, i) => {
      if (saved[i] === undefined) delete process.env[key];
      else process.env[key] = saved[i];
    });
  }
});
