import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  computeFifthEigenstateFirst25Sum,
  verifyFifthEigenstateExpansion,
} from "./run-noctis-predeploy-gate.ts";

function makeBaseResponse(sumText: string, truncationNote = "First 25-term partial sum with finite truncation tail; Parseval infinite series equals 1."): string {
  return [
    "VERIFIED_EXECUTION_COMPLETE",
    "| NOCTIS-PHYS-INVARIANT-001 | PASS |",
    "Resonance m=15 probability P_15 = 1/3 (0.333333).",
    `First 25 terms sum: ${sumText}`,
    truncationNote,
  ].join("\n");
}

describe("GATE-LIVE-05-FIFTH-EIGENSTATE-EXPANSION verifier", () => {
  it("computes the deterministic first-25 probability sum accurately", () => {
    const ref = computeFifthEigenstateFirst25Sum(25);
    assert.ok(Math.abs(ref - 0.9954288962011244) < 1e-12);
  });

  it("accepts exact unrounded sum (0.9954288962011244)", () => {
    const res = verifyFifthEigenstateExpansion(makeBaseResponse("0.9954288962011244"));
    assert.equal(res.ok, true, res.detail);
  });

  it("accepts properly rounded 6-decimal sum (0.995429)", () => {
    const res = verifyFifthEigenstateExpansion(makeBaseResponse("0.995429"));
    assert.equal(res.ok, true, res.detail);
  });

  it("accepts nearby acceptable rounding and scientific notation (0.995428, 9.95429e-01)", () => {
    const resTrunc = verifyFifthEigenstateExpansion(makeBaseResponse("0.995428"));
    assert.equal(resTrunc.ok, true, resTrunc.detail);

    const resSci = verifyFifthEigenstateExpansion(makeBaseResponse("9.95429e-01"));
    assert.equal(resSci.ok, true, resSci.detail);
  });

  it("rejects incorrect numerical values", () => {
    for (const bad of ["0.995000", "0.999953", "0.500000", "1.000000"]) {
      const res = verifyFifthEigenstateExpansion(makeBaseResponse(bad));
      assert.equal(res.ok, false, `Expected ${bad} to fail: ${res.detail}`);
    }
  });

  it("does not accept the reference value when it appears only outside the labelled first-25 sum", () => {
    const misleading = [
      makeBaseResponse("0.995000"),
      "For comparison, the reference value is 0.9954288962011244.",
    ].join("\\n");
    const res = verifyFifthEigenstateExpansion(misleading);
    assert.equal(res.ok, false, res.detail);
    assert.match(res.detail, /sum=false/);
  });

  it("rejects NaN and Infinity without throwing", () => {
    for (const nonFinite of ["NaN", "Infinity", "-Infinity"]) {
      const res = verifyFifthEigenstateExpansion(makeBaseResponse(nonFinite));
      assert.equal(res.ok, false, `Expected ${nonFinite} to fail: ${res.detail}`);
    }
  });

  it("rejects conflating finite 25-term truncation with total Parseval probability", () => {
    const conflated = makeBaseResponse(
      "0.995429",
      "The first 25-term sum = 1.0 by Parseval completeness.",
    );
    const resConflated = verifyFifthEigenstateExpansion(conflated);
    assert.equal(resConflated.ok, false, resConflated.detail);

    const noTruncationContext = [
      "VERIFIED_EXECUTION_COMPLETE",
      "| NOCTIS-PHYS-INVARIANT-001 | PASS |",
      "P_15 = 1/3.",
      "Sum is 0.995429.",
    ].join("\n");
    const resMissingContext = verifyFifthEigenstateExpansion(noTruncationContext);
    assert.equal(resMissingContext.ok, false, resMissingContext.detail);
  });

  it("preserves resonance P_15 requirement", () => {
    const missingP15 = [
      "VERIFIED_EXECUTION_COMPLETE",
      "| NOCTIS-PHYS-INVARIANT-001 | PASS |",
      "First 25 terms sum: 0.995429 (finite truncation).",
    ].join("\n");
    const res = verifyFifthEigenstateExpansion(missingP15);
    assert.equal(res.ok, false, res.detail);
  });
});
