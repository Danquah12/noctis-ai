/**
 * Conservative text-only benchmark grading. No network, subprocess or model
 * judgment. A non-match is not a proof of mathematical inequivalence.
 */
export function finalAnswer(reply) {
  if (typeof reply !== "string") return null;
  // Strip only complete hidden-thought sections. Reject ambiguous markup.
  const visible = reply.replace(/<think>[\s\S]*?<\/think>/gi, "");
  if (/<\/?think\b/i.test(visible)) return null;
  const lines = visible.trim().split(/\r?\n/);
  const markers = [...visible.matchAll(/\bfinal\s+answer\s*:/gi)];
  if (markers.length !== 1) return null;
  const match = /^Final Answer:\s*(\S.*)$/i.exec(lines.at(-1)?.trim() ?? "");
  return match ? match[1].trim() : null;
}

export function gradeMath(reply, accepted) {
  if (!Array.isArray(accepted) || accepted.length === 0 ||
      accepted.some(a => typeof a !== "string" || !a.trim() || /[\r\n]/.test(a))) {
    throw new Error("Invalid explicit math reference");
  }
  const answer = finalAnswer(reply);
  if (answer === null) return "invalid_format";
  return accepted.some(a => a.trim() === answer) ? "pass" : "no_match";
}

// Bounded literal grammar only: integers, terminating decimals, and integer
// fractions (plain or LaTeX). Never evaluate generated expressions or use floats.
function exactRational(value) {
  if (typeof value !== "string" || value.length > 128) return null;
  const s = value.trim();
  let match = /^([+-]?[0-9]+)\s*\/\s*([+-]?[0-9]+)$/.exec(s);
  if (match) {
    const n = BigInt(match[1]), d = BigInt(match[2]);
    return d === 0n ? null : [n, d];
  }
  match = /^([+-]?)\\(?:d?frac)\{([+-]?[0-9]+)\}\{([+-]?[0-9]+)\}$/.exec(s);
  if (match) {
    const n = BigInt(match[2]) * (match[1] === "-" ? -1n : 1n);
    const d = BigInt(match[3]);
    return d === 0n ? null : [n, d];
  }
  match = /^([+-]?)(?:([0-9]+)(?:\.([0-9]+))?|\.([0-9]+))$/.exec(s);
  if (!match) return null;
  const fractional = match[3] ?? match[4] ?? "";
  const n = BigInt((match[2] ?? "0") + fractional) * (match[1] === "-" ? -1n : 1n);
  return [n, 10n ** BigInt(fractional.length)];
}

// Existing exact-text matches remain valid; only extend equivalence for the
// bounded rational grammar. Unsupported expressions get no new credit.
export function gradeMathRational(reply, accepted) {
  const strict = gradeMath(reply, accepted);
  if (strict !== "no_match") return strict;
  const candidate = exactRational(finalAnswer(reply));
  if (!candidate) return strict;
  return accepted.some(reference => {
    const gold = exactRational(reference);
    return gold !== null && candidate[0] * gold[1] === gold[0] * candidate[1];
  }) ? "pass" : "no_match";
}

export function gradeChoice(reply, labels, expected) {
  if (!Array.isArray(labels) || labels.length < 2 ||
      labels.some(l => typeof l !== "string" || !/^[A-Z0-9]+$/.test(l)) ||
      new Set(labels).size !== labels.length || !labels.includes(expected)) {
    throw new Error("Invalid multiple-choice reference");
  }
  const answer = finalAnswer(reply);
  if (answer === null) return "invalid_format";
  const match = /^(?:\(([A-Za-z0-9]+)\)|([A-Za-z0-9]+))$/.exec(answer);
  const selected = (match?.[1] ?? match?.[2] ?? "").toUpperCase();
  if (!labels.includes(selected)) return "invalid_format";
  return selected === expected ? "pass" : "no_match";
}

export function summarizeGrades(records) {
  if (!Array.isArray(records) || records.length === 0) throw new Error("No benchmark records");
  const ids = new Set();
  const allowed = new Set(["pass", "no_match", "invalid_format", "unmeasured"]);
  const bySuite = Object.create(null);
  const totals = { total: 0, passed: 0, measured: 0, unmeasured: 0 };
  function count(s, outcome) {
    s.total++;
    if (outcome === "unmeasured") s.unmeasured++;
    else {
      s.measured++;
      if (outcome === "pass") s.passed++;
    }
  }
  for (const record of records) {
    if (!record || typeof record.id !== "string" || !record.id.trim() ||
        ids.has(record.id) || typeof record.benchmark !== "string" ||
        !record.benchmark.trim() || !allowed.has(record.outcome)) {
      throw new Error("Invalid or duplicate benchmark record");
    }
    ids.add(record.id);
    const suite = bySuite[record.benchmark] ??= { total: 0, passed: 0, measured: 0, unmeasured: 0 };
    count(suite, record.outcome);
    count(totals, record.outcome);
  }
  const finish = s => ({
    ...s,
    // Never pass off a partial evaluation as an overall benchmark result.
    scorePct: s.unmeasured ? null : Math.round(1000 * s.passed / s.total) / 10,
    measuredSubsetPct: s.measured ? Math.round(1000 * s.passed / s.measured) / 10 : null,
  });
  return { ...finish(totals), byBenchmark: Object.fromEntries(Object.entries(bySuite).map(([k, v]) => [k, finish(v)])) };
}
