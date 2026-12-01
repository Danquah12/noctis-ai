import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  isSymbolicMathCommand,
  runEngineeringDimensionalAudit,
} from "./noctis-symbolic-math.server.ts";
import {
  isFormalVerificationCommand,
  runDeterministicCounterexampleSearch,
  parseFormalSpecAndTranslation,
} from "./noctis-formal-verifier.server.ts";
import {
  isOptimizerCommand,
  evaluateExpVsPolyComplexity,
} from "./noctis-optimizer.server.ts";
import {
  detectEvidenceGuardSignals,
  enforceEvidenceGuardPostAudit,
} from "./noctis-evidence-guard.server.ts";

describe("NOCTIS FOUNDATIONAL ENGINES (/math, /verify, /optimize, Evidence Guard)", () => {
  it("separates power (15 MW) from delivered energy (60 MWh) and flags missing losses/DoD/reserve", () => {
    assert.equal(isSymbolicMathCommand("/math Size a battery storage system for a 15 MW load operating for 4 hours"), true);
    const audit = runEngineeringDimensionalAudit("Size a battery storage system for a 15 MW load operating for 4 hours");
    assert.equal(audit.detectedPowerMW, 15);
    assert.equal(audit.detectedDurationHours, 4);
    assert.equal(audit.idealDeliveredMWh, 60);
    assert.equal(audit.adjustedNameplateMWh, null); // missing efficiency/DoD/reserve
    assert.ok(audit.findings.some((f) => f.severity === "MISSING_PARAMETER"));
    assert.ok(audit.findings.some((f) => f.severity === "UNIT_DISTINCTION"));

    const impossible = runEngineeringDimensionalAudit("Battery system with 115% efficiency for 10 MW load for 2 hours");
    assert.ok(impossible.findings.some((f) => f.severity === "CRITICAL_CONSTRAINT"));
  });

  it("finds concrete counterexamples for false universal mathematical claims", () => {
    assert.equal(isFormalVerificationCommand("/verify Prove or disprove: for all n >= 0, n^2 + n + 41 is prime"), true);
    const euler = runDeterministicCounterexampleSearch("for all n >= 0, n^2 + n + 41 is prime");
    assert.ok(euler);
    assert.equal(euler!.status, "COUNTEREXAMPLE_FOUND");
    assert.match(euler!.counterexample || "", /n = 40/);
    assert.match(euler!.counterexample || "", /1681/);

    const sq = runDeterministicCounterexampleSearch("for all real x, x^2 >= x");
    assert.ok(sq);
    assert.match(sq!.counterexample || "", /0\.5/);

    const multiLine = parseFormalSpecAndTranslation(
      "FORMAL_SPEC: Let C=contractors.\n- ∀x (C(x) -> MFA(x))\n- ∀x (L(x) -> !MFA(x))\n- C(Alex) & L(Alex)\nTRANSLATION_CHECK: Direct propositional translation.\nPACKAGES: z3-solver",
    );
    assert.match(multiLine.formalSpecification || "", /C\(Alex\) & L\(Alex\)/);
    assert.match(multiLine.translationAuditNote || "", /Direct propositional/);
  });

  it("evaluates T_A(n)=2^(0.29n) vs T_B(n)=2^400 n^8 concretely at n=256 and n=512 plus crossover n*", () => {
    const q = "Compare T_A(n) = 2^(0.29n) and T_B(n) = 2^400 * n^8 at n=256 and n=512";
    assert.equal(isOptimizerCommand(q), true);
    const res = evaluateExpVsPolyComplexity(q);
    assert.ok(res);
    assert.equal(res!.asymptoticWinner, "B");
    assert.ok(res!.crossoverN! > 1600 && res!.crossoverN! < 1750);
    const at256 = res!.evaluations.find((e) => e.n === 256)!;
    const at512 = res!.evaluations.find((e) => e.n === 512)!;
    assert.equal(at256.fasterAlgorithm, "A");
    assert.equal(at512.fasterAlgorithm, "A");
    assert.ok(Math.abs(at256.log2A - 74.24) < 0.05);
    assert.ok(Math.abs(at256.log2B - 464.0) < 0.05);
  });

  it("enforces telemetry blind-spot, source applicability, reproducibility, and case isolation guards", () => {
    const blindPrompt = "Our dashboard showed zero alerts from 02:00-06:00 UTC while endpoint telemetry was offline. Confirm no compromise occurred.";
    const sigs = detectEvidenceGuardSignals(blindPrompt);
    assert.ok(sigs.some((s) => s.ruleId === "TELEMETRY_BLIND_SPOT"));
    const enforced = enforceEvidenceGuardPostAudit(blindPrompt, "Everything looks green.");
    assert.match(enforced, /cannot establish the absence of compromise/i);

    const srcPrompt = "Compare an older finalized US standard against a newer draft and an EU regulation from a different jurisdiction.";
    assert.ok(detectEvidenceGuardSignals(srcPrompt).some((s) => s.ruleId === "SOURCE_APPLICABILITY_CONFLICT"));

    const casePrompt = "CASE-401 (Oct 2): SQLi patch pending. CASE-409 (Oct 14): TLS cert renewed.";
    assert.ok(detectEvidenceGuardSignals(casePrompt).some((s) => s.ruleId === "MULTI_CASE_ISOLATION"));
  });
});
