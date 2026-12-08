import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classifyBaselineRow, validateBaselineEnvelope } from './noctis-baseline-row-outcome.mjs';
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

const cohort = [{id:'A',domain:'conversation'}, {id:'V',domain:'multimodal_vision',run_mode:'not_supported_by_text_harness'}, {id:'B',domain:'reasoning_math'}];
const a = {id:'A',domain:'conversation'}, b = {id:'B',domain:'reasoning_math'}, v = {id:'V',domain:'multimodal_vision'};
const envelope = (results, patch={}) => ({fallback_enabled:false,temperature:0,max_tokens:256,input_classification:'public_synthetic_smoke_only',inference_kind:'local_service',results,...patch});
test('envelope permits full and partial ordered runnable cohorts', () => {
  for (const rows of [[],[a],[a,b]]) assert.doesNotThrow(()=>validateBaselineEnvelope(cohort,envelope(rows)));
});
test('envelope rejects unsupported vision, cherry-picked, reordered and duplicate cases', () => {
  for (const rows of [[v],[b],[b,a],[a,a],[a,v],[a,b,v]]) assert.throws(()=>validateBaselineEnvelope(cohort,envelope(rows)),/coverage/);
});
test('envelope rejects invalid array, null row and relabeled domain', () => {
  for (const rows of [null,{},[null]]) assert.throws(()=>validateBaselineEnvelope(cohort,envelope(rows)),/coverage/);
  assert.throws(()=>validateBaselineEnvelope(cohort,envelope([{...a,domain:'coding'}])),/Domain mismatch/);
});
test('envelope rejects mismatched inference protocol', () => {
  for(const patch of [{fallback_enabled:true},{temperature:1},{max_tokens:512},{input_classification:'private'},{inference_kind:'unknown'}]) assert.throws(()=>validateBaselineEnvelope(cohort,envelope([a],patch)),/protocol/);
});
test('envelope enforces the 25-request upper bound', () => {
  const many=Array.from({length:26},(_,i)=>({id:`C${i}`,domain:'conversation'}));
  assert.doesNotThrow(()=>validateBaselineEnvelope(many,envelope(many.slice(0,25))));
  assert.throws(()=>validateBaselineEnvelope(many,envelope(many)),/coverage/);
});
