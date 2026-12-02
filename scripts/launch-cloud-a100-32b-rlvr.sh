#!/usr/bin/env bash
# ==============================================================================
# NOCTIS CLOUD A100/H100 (80GB VRAM) — 14B / 32B KL-ANCHORED SFT+DPO + RLVR GRPO
# ==============================================================================
# Drop-in launch script for RunPod, Lambda Labs, Modal, or Azure/AWS A100/H100.
# Stage 1: KL-Anchored SFT + Margin-Capped DPO on 1,028-pair 43-category Frontier corpus
# Stage 2: DeepSeek-R1-style GRPO RLVR using Noctis exact deterministic verifiers!
#
# Usage:
#   MODEL="Qwen/Qwen2.5-14B-Instruct" bash scripts/launch-cloud-a100-32b-rlvr.sh
#   MODEL="Qwen/Qwen2.5-32B-Instruct" bash scripts/launch-cloud-a100-32b-rlvr.sh

set -euo pipefail

MODEL="${MODEL:-Qwen/Qwen2.5-14B-Instruct}"
TAG="$(echo "$MODEL" | tr '/[:upper:]' '-[:lower:]')"
SFT_ADAPTER="models/noctis-${TAG}-kl-lora"
RLVR_ADAPTER="models/noctis-${TAG}-rlvr-grpo"
MERGED_DIR="models/noctis-${TAG}-merged-fp16"

echo "=== [STAGE 0] Building 1,028-pair 43-category verified Frontier curriculum ==="
python3 scripts/build-frontier-curriculum.py

echo "=== [STAGE 1] KL-Anchored SFT + Margin-Capped DPO on ${MODEL} ==="
python3 scripts/autonomous-rtx-lora-trainer.py \
  --base-model "${MODEL}" \
  --load-in-4bit \
  --allow-download \
  --grad-checkpointing \
  --lora-all-linear \
  --lora-rank 32 \
  --batch-size 4 \
  --grad-accum 4 \
  --eval-batch-size 4 \
  --eval-every 2 \
  --max-length 1024 \
  --sft-per-epoch 128 \
  --dpo-per-epoch 48 \
  --frontier-ratio 0.65 \
  --lr 2e-5 \
  --min-lr 4e-6 \
  --dpo-beta 0.10 \
  --dpo-margin-cap 10.0 \
  --kl-coef 0.002 \
  --max-epochs 20 \
  --out-dir "${SFT_ADAPTER}" \
  --archive-root "models/checkpoints-${TAG}" \
  --state-path "data/cloud-${TAG}-sft-dpo-live.json" \
  --history-path "data/cloud-${TAG}-history.jsonl"

echo "=== [STAGE 2] DeepSeek-R1-style GRPO RLVR with Noctis Deterministic Verifiers ==="
python3 scripts/train-noctis-rlvr-grpo.py \
  --base-model "${MODEL}" \
  --init-adapter "${SFT_ADAPTER}" \
  --out-dir "${RLVR_ADAPTER}" \
  --report-path "data/cloud-${TAG}-rlvr-grpo.json" \
  --load-in-4bit \
  --steps 200 \
  --group-size 8 \
  --max-new-tokens 256 \
  --lr 8e-6 \
  --kl-beta 0.04

echo "=== [STAGE 3] Exporting Standalone Untied FP16 Merged Weights ==="
python3 scripts/export-merged-fp16.py \
  --base-model "${MODEL}" \
  --adapter-dir "${RLVR_ADAPTER}" \
  --merged-dir "${MERGED_DIR}" \
  --state-path "data/cloud-${TAG}-sft-dpo-live.json"

echo "=== [DONE] Sovereign ${MODEL} RLVR/GRPO Weights Ready at ${MERGED_DIR} ==="
