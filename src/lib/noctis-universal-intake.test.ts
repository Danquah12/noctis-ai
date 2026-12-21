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
import { resolveFollowUpContext } from "./noctis-followup-resolver.ts";
import { recallTrainedAnswer } from "./noctis-train.server.ts";
import { parseArtifactSpecification } from "./noctis-artifact-spec.ts";
import { attachUniversalArtifactsToReply } from "./noctis-artifact-store.server.ts";
import { decomposeBibleRequest } from "./noctis-bible-operations.ts";
import { extractBibleIntakeSchema, resolveCanonicalBookFuzzy } from "./noctis-bible-intake.ts";
import { parseSermonRequestSpec } from "./noctis-bible-sermon-engine.server.ts";
import { isCyberSecurityReport } from "./noctis-plain-language.ts";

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

  it("detects multi-turn meta/checklist/summary follow-ups across engines and blocks trained-pair cross-chat leakage", () => {
    const sermonAssistantTurn = [
      "# Walking with God in a Broken World: Noah's Ark and the Hope of Redemption",
      "Noah walked with God in a corrupt generation (Genesis 6:9 KJV).",
      "For those incarcerated today, this storm is not wasted — trust God inside the ark of Christ.",
    ].join("\n\n");

    const turnsTurn2 = [
      { role: "user" as const, content: "/bible MAKE sermon about Noah and the ark for those incarcerated" },
      { role: "assistant" as const, content: sermonAssistantTurn },
      {
        role: "user" as const,
        content: "Summarize your answer in 3 simple everyday sentences and give me the single most important takeaway.",
      },
    ];
    const followUp2 = resolveFollowUpContext(turnsTurn2, turnsTurn2[2]!.content);
    assert.equal(followUp2.isFollowUp, true);
    assert.equal(followUp2.relation, "depth_or_format_shift");

    const turnsTurn3 = [
      ...turnsTurn2.slice(0, 2),
      turnsTurn2[2]!,
      { role: "assistant" as const, content: "1. Noah stayed faithful. 2. Prison can be a season of renewal. 3. Takeaway: walk with God daily." },
      {
        role: "user" as const,
        content: "Turn this response into a simple, numbered step-by-step action checklist showing exactly what to do first, second, and third.",
      },
    ];
    const followUp3 = resolveFollowUpContext(turnsTurn3, turnsTurn3[4]!.content);
    assert.equal(followUp3.isFollowUp, true);
    assert.equal(followUp3.relation, "depth_or_format_shift");

    // Never recall unrelated trained answers (like automotive engine misfire) on meta-conversational follow-ups
    assert.equal(
      recallTrainedAnswer("Summarize your answer in 3 simple everyday sentences and give me the single most important takeaway."),
      null,
    );
    assert.equal(
      recallTrainedAnswer("Turn this response into a simple, numbered step-by-step action checklist showing exactly what to do first, second, and third."),
      null,
    );
  });

  it("triggers real downloadable binary artifacts for natural 'and a download' phrasing and strips fake copy-paste boilerplate", async () => {
    const prompt =
      "/bible MAKE sermon and a download for Geneses about Noah and the ark and how it applies to those who have been incacerated";
    const spec = parseArtifactSpecification(prompt, "BIBLE_THEOLOGY");
    assert.equal(spec.shouldGenerateArtifact, true);
    assert.ok(spec.artifact.formats.includes("docx"));
    assert.ok(spec.artifact.formats.includes("pdf"));
    assert.equal(spec.artifact.template, "sermon");
    assert.doesNotMatch(spec.artifact.title, /download/i);

    const legalSpec = parseArtifactSpecification("Prepare a legal compliance memo and a download for counsel.");
    assert.equal(legalSpec.shouldGenerateArtifact, true);

    const fakeLlmReply = [
      "# Walking in the Ark: Hope Inside Prison Walls",
      "",
      "Genesis 6:9 (KJV) reminds us that Noah walked with God.",
      "",
      "### Downloadable Version",
      "Copy the full sermon text above into a word processor or notes app and save it as a PDF titled Noah_Ark_Sermon.pdf.",
      "",
      `<!-- noctis-route:{"routeId":"bible","label":"Bible · Exegesis & Study","confidence":99,"override":true,"targetPanel":"bible"} -->`,
    ].join("\n");

    const wrapped = await attachUniversalArtifactsToReply({
      prompt,
      replyText: fakeLlmReply,
      domainHint: "Bible · Exegesis & Study",
    });
    assert.ok(wrapped.artifacts.length >= 2);
    assert.doesNotMatch(wrapped.text, /Copy the full sermon text above into a word processor/i);
    assert.match(wrapped.text, /<!--\s*noctis-artifacts:\[/);
    assert.match(wrapped.text, /\[Download\]\(\/api\/artifacts\/ART-/);
  });

  it("resolves misspelled 'Geneses', 'incacerated', 'MAKE sermon', and 'Noah and the ark' narratives cleanly", () => {
    const q = "MAKE sermon and a download for Geneses about Noah and the ark and how it applies to those who have been incacerated";
    assert.equal(resolveCanonicalBookFuzzy("Geneses").book?.name, "Genesis");

    const intake = extractBibleIntakeSchema(q);
    assert.equal(intake.audience, "PRISON_MINISTRY");
    assert.equal(intake.intentCategory, "SERMON_OR_MINISTRY");

    const decomp = decomposeBibleRequest(q);
    assert.equal(decomp.isStandaloneSermon, true);
    assert.equal(decomp.primaryOperation, "SERMON_GENERATION");
    assert.ok(decomp.allAnchorRefs.some((r) => r.book?.code === "GEN" && r.chapter === 6));

    const sermonSpec = parseSermonRequestSpec(q, null, { isStandaloneSermon: true });
    assert.equal(sermonSpec.requested, true);
    assert.equal(sermonSpec.audienceCategory, "PRISON_MINISTRY");
  });

  it("does not misclassify pastoral/general prose with single words like 'vulnerable' as a cybersecurity CVE report", () => {
    assert.equal(
      isCyberSecurityReport("When people behind bars feel vulnerable and isolated, Genesis 6 shows God builds an ark of mercy."),
      false,
    );
    assert.equal(
      isCyberSecurityReport("CVE-2024-3094 has CVSS 10.0 CRITICAL and CISA KEV listing; patch liblzma immediately."),
      true,
    );
  });
});
