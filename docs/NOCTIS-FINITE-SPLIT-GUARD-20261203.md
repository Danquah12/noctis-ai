# Finite local trainer development-split guard — 2026-12-03

Based on main f960aafa91ebb4d991055c79db29671fc606209e. This narrow patch connects a dependency-free guard directly to the existing finite SFT+DPO optimizer entry point, before it loads a model or creates its output directory. It removes both train-as-validation fallbacks, requires all selected rows to be valid and enough development rows to exist, and blocks normalized prompt overlap across SFT/DPO training and development, including a conservative 360-character prefix check. Same training prompt across SFT and DPO is permitted. Existing report metric names remain for consumers, but validationScope explicitly identifies these as development metrics, not independent held-out intelligence. No training job is authorized or run by this change.

Limitations: this legacy selector still samples raw JSONL and skips malformed JSON before selection. It does not enforce PR #14/#20's separately pinned governed export, source/license/independent validation, semantic deduplication, token-level collisions, sealed held-out independence, pinned base/tokenizer or dependency identity, checkpoint recovery or DPO reference lineage. The autonomous RTX trainer still has a separate small-frontier overlap and hot-reload problem; untouched. No user submission feature. Do not run the trainers on real data until their governed interfaces, authorization and model artifact provenance are reconciled.

Run the dependency-free tests with:
```
python3 -m unittest discover -s scripts -p test_noctis_finite_split_guard.py -v
python3 -m py_compile scripts/train-noctis-lora-sft-dpo.py scripts/noctis_finite_split_guard.py
```
The CI step does not load models or execute the trainer. Existing M3 branch and draft PR #20 remain unchanged.
