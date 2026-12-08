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
