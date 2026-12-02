#!/usr/bin/env python3
"""
Exports the latest promoted Noctis LoRA adapter merged cleanly into a standalone
FP16 HuggingFace model at `models/noctis-qwen2.5-0.5b-merged-latest/` (runs on CPU
so it does not disturb or compete for VRAM with the RTX 2060 CUDA trainer!).
"""

from __future__ import annotations

import argparse
import hashlib
import json
from datetime import datetime, timezone
from pathlib import Path

import torch
from peft import PeftModel
from transformers import AutoModelForCausalLM, AutoTokenizer


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def main() -> None:
    parser = argparse.ArgumentParser(description="Export merged FP16 Noctis model on CPU")
    parser.add_argument("--base-model", default="Qwen/Qwen2.5-0.5B-Instruct")
    parser.add_argument("--adapter-dir", default="models/noctis-qwen2.5-0.5b-lora-sft-dpo")
    parser.add_argument("--merged-dir", default="models/noctis-qwen2.5-0.5b-merged-latest")
    parser.add_argument("--state-path", default="data/continuous-gpu-training-live.json")
    args = parser.parse_args()

    root = Path(__file__).resolve().parent.parent
    base_model_id = args.base_model
    adapter_dir = root / args.adapter_dir
    merged_dir = root / args.merged_dir
    state_path = root / args.state_path
    merged_dir.mkdir(parents=True, exist_ok=True)

    adapter_file = adapter_dir / "adapter_model.safetensors"
    adapter_sha = sha256_file(adapter_file) if adapter_file.exists() else "missing"

    tokenizer = AutoTokenizer.from_pretrained(base_model_id, local_files_only=True)
    base = AutoModelForCausalLM.from_pretrained(
        base_model_id,
        local_files_only=True,
        dtype=torch.float16,
        device_map="cpu",
    )
    peft_model = PeftModel.from_pretrained(base, str(adapter_dir), device_map="cpu")
    merged = peft_model.merge_and_unload()
    merged.save_pretrained(str(merged_dir), safe_serialization=True)
    tokenizer.save_pretrained(str(merged_dir))

    model_file = merged_dir / "model.safetensors"
    merged_sha = sha256_file(model_file) if model_file.exists() else "missing"
    live_meta = json.loads(state_path.read_text(encoding="utf-8")) if state_path.exists() else {}

    manifest = {
        "exportedAt": datetime.now(timezone.utc).isoformat(),
        "baseModel": base_model_id,
        "sourceAdapterSha256": adapter_sha,
        "mergedModelSha256": merged_sha,
        "mergedModelBytes": model_file.stat().st_size if model_file.exists() else 0,
        "epoch": live_meta.get("completedGpuEpochs"),
        "cumulativeGradientUpdates": live_meta.get("cumulativeNeuralGradientUpdates"),
        "promotedCheckpointsTotal": live_meta.get("promotedCheckpointsTotal"),
        "bestHeldOut": live_meta.get("bestHeldOut"),
    }
    (merged_dir / "export-manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(json.dumps(manifest, indent=2))


if __name__ == "__main__":
    main()
