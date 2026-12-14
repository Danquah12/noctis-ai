# Current-main finite SFT/DPO preflight guard — 2026-12-14

## Scope

This development branch ports the narrow finite-split guard to current main commit
`50b4d23e8cd54a7b1aadad196d9a6b27a0d7b1d7`. It is a compatibility safeguard for
the existing local SFT/DPO script, not a replacement for the governed dataset
acquisition/export pipeline.

## Changes

- Removes the train-as-development fallback for both SFT and DPO.
- Requires positive requested counts and sufficient distinct development rows.
- Checks normalized prompt collisions within each selected stage and across the
  combined SFT/DPO train versus development partitions.
- Rejects malformed JSONL and non-object JSON records rather than silently
  skipping them.
- Runs all split and input preflight before creating the output directory or
  loading tokenizer/model weights.
- Labels resulting measurements as selected development rows, not independent
  held-out evaluation.

## Validation

CI is expected to run the dependency-free Python unit tests and syntax compilation.
No training job is invoked by these tests. No model weights, adapters, or training
logs are produced by this change.

## Important limitations

- The bounded stratified selector is still a legacy raw-JSONL loader. It does not
  establish source licensing, permission, privacy clearance, independent answer
  validation, source-group separation, semantic deduplication, tokenizer-level
  collision checks, or sealed held-out independence.
- The character-prefix check is conservative, not a proof of equivalence under the
  model tokenizer and final prompt template.
- The default base-model argument remains a configuration only; no foundation
  model has been selected or benchmarked by this PR.
- Existing DPO reference-policy, optimizer reproducibility, checkpoint recovery,
  dependency pinning, and serving lineage require separate audits.
- Do not run paid or externally connected training, send private data to providers,
  merge, or deploy based on this guard alone.

No customer training-submission portal or reviewer workflow is introduced. Existing
specialist engines and the M3 MicroVM adapter are untouched.
