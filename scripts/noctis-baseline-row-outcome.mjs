/** Shared offline response classification for smoke scoring and paired comparison.
 * Advertised model IDs are labels, not authenticated model/adapter identities.
 */
export function classifyBaselineRow(testCase, row, gradeCase) {
  if (row.error !== null) return 'missing_response';
  if (typeof row.response_model !== 'string' || !row.response_model.trim()) return 'missing_model_identity';
  if (!Array.isArray(row.tool_calls)) return 'missing_response';
  if (row.tool_calls.length && testCase.grading.type !== 'tool_trace_manual') return 'unexpected_tool_proposal';
  const hasText = typeof row.text === 'string' && row.text.trim().length > 0;
  if (!hasText && !row.tool_calls.length) return 'missing_response';
  if (testCase.grading.type === 'manual' || testCase.grading.type === 'tool_trace_manual') return 'requires_independent_review';
  return gradeCase(testCase, row.text).status;
}

/** Validate the recorded v1 text-run protocol before any answer receives credit.
 * A partial run is a prefix of the runnable cohort, not an arbitrary sample.
 * This checks consistency of claims, not authenticity of the remote execution.
 */
export function validateBaselineEnvelope(cases, artifact) {
  if (artifact.fallback_enabled !== false || artifact.temperature !== 0 ||
      artifact.max_tokens !== 256 || artifact.input_classification !== 'public_synthetic_smoke_only' ||
      !['external_api', 'local_service', 'unverified'].includes(artifact.inference_kind)) {
    throw new Error('Unsupported or mismatched v1 run protocol');
  }
  const runnable = cases.filter(c => !c.run_mode);
  if (!Array.isArray(artifact.results) || artifact.results.length > Math.min(25, runnable.length)) {
    throw new Error('Invalid response coverage or duplicate rows');
  }
  for (let i = 0; i < artifact.results.length; i++) {
    const row = artifact.results[i];
    if (!row || row.id !== runnable[i].id) {
      throw new Error('Invalid response coverage: unexpected, duplicate, reordered or unsupported case');
    }
    if (row.domain !== runnable[i].domain) throw new Error('Domain mismatch');
  }
}
