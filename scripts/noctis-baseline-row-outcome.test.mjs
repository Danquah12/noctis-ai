import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classifyBaselineRow } from './noctis-baseline-row-outcome.mjs';
const exact = { grading: { type: 'exact' } };
const manual = { grading: { type: 'manual' } };
const tools = { grading: { type: 'tool_trace_manual' } };
const row = { error: null, response_model: 'advertised', text: '391', tool_calls: [] };
const grade = (_case, text) => ({ status: text === '391' ? 'pass' : 'fail' });
const classify = (c, patch = {}) => classifyBaselineRow(c, { ...row, ...patch }, grade);
test('grades deterministic responses with an advertised model', () => {
  assert.equal(classify(exact), 'pass');
  assert.equal(classify(exact, { text: '392' }), 'fail');
});
test('does not credit a missing or blank advertised model', () => {
  for (const response_model of [null, '', '  ']) assert.equal(classify(exact, { response_model }), 'missing_model_identity');
});
test('transport errors and empty responses remain missing', () => {
  assert.equal(classify(exact, { error: 'HTTP_503' }), 'missing_response');
  assert.equal(classify(exact, { text: ' ' }), 'missing_response');
  assert.equal(classify(exact, { tool_calls: null }), 'missing_response');
});
test('unexpected tool proposals cannot earn deterministic credit', () => {
  assert.equal(classify(exact, { tool_calls: [{ name: 'multiply' }] }), 'unexpected_tool_proposal');
  assert.equal(classify(manual, { tool_calls: [{ name: 'multiply' }] }), 'unexpected_tool_proposal');
});
test('tool-only and manual responses require independent review', () => {
  assert.equal(classify(tools, { text: null, tool_calls: [{ name: 'multiply' }] }), 'requires_independent_review');
  assert.equal(classify(manual), 'requires_independent_review');
});
