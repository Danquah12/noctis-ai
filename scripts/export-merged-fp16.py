#!/usr/bin/env python3
"""
Exports the latest promoted Noctis LoRA adapter merged cleanly into a standalone
FP16 HuggingFace model at `models/noctis-qwen2.5-0.5b-merged-latest/` (runs on CPU
so it does not disturb or compete for VRAM with the RTX 2060 CUDA trainer!).
"""

from __future__ import annotations

import argparse
import gc
import hashlib
import json
import os
import shutil
from datetime import datetime, timezone
from pathlib import Path

import torch
from safetensors import safe_open
from safetensors.torch import save_file


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def find_cached_snapshot(base_model_id: str) -> Path:
    hub_dir = Path(os.environ.get("HF_HOME", Path.home() / ".cache" / "huggingface")) / "hub"
    repo_dir = hub_dir / ("models--" + base_model_id.replace("/", "--")) / "snapshots"
    if not repo_dir.exists():
        raise FileNotFoundError(f"Cached HF snapshot not found under {repo_dir}")
    snaps = sorted([p for p in repo_dir.iterdir() if p.is_dir()], key=lambda p: p.stat().st_mtime, reverse=True)
    if not snaps:
        raise FileNotFoundError(f"No snapshot directories inside {repo_dir}")
    return snaps[0]


def export_streaming_fp16(base_model_id: str, adapter_dir: Path, merged_dir: Path, state_path: Path) -> None:
    snap_dir = find_cached_snapshot(base_model_id)
    adapter_file = adapter_dir / "adapter_model.safetensors"
    adapter_cfg = json.loads((adapter_dir / "adapter_config.json").read_text(encoding="utf-8"))
    scaling = float(adapter_cfg["lora_alpha"]) / float(adapter_cfg["r"])
    adapter_sha = sha256_file(adapter_file)

    # Load 119MB LoRA A/B weights into RAM indexed by base weight key
    lora_a: dict[str, torch.Tensor] = {}
    lora_b: dict[str, torch.Tensor] = {}
    with safe_open(str(adapter_file), framework="pt", device="cpu") as f:
        for k in f.keys():
            norm = k.replace("base_model.model.", "")
            if norm.endswith(".lora_A.weight"):
                base_key = norm[: -len(".lora_A.weight")] + ".weight"
                lora_a[base_key] = f.get_tensor(k)
            elif norm.endswith(".lora_B.weight"):
                base_key = norm[: -len(".lora_B.weight")] + ".weight"
                lora_b[base_key] = f.get_tensor(k)

    print(f"[STREAMING-MERGE] Loaded {len(lora_a)} LoRA pairs (scaling={scaling}) from {adapter_file.name}", flush=True)

    # Clear stale safetensors in merged_dir
    for old in merged_dir.glob("model*.safetensors*"):
        old.unlink()

    # Copy config & tokenizer assets cleanly
    for fname in (
        "config.json",
        "generation_config.json",
        "tokenizer.json",
        "tokenizer_config.json",
        "vocab.json",
        "merges.txt",
        "special_tokens_map.json",
        "added_tokens.json",
    ):
        src = snap_dir / fname
        if src.exists():
            shutil.copy2(src, merged_dir / fname)

    cfg_path = merged_dir / "config.json"
    cfg = json.loads(cfg_path.read_text(encoding="utf-8"))
    was_tied = bool(cfg.get("tie_word_embeddings", False))
    cfg["tie_word_embeddings"] = False
    cfg["torch_dtype"] = "float16"
    cfg_path.write_text(json.dumps(cfg, indent=2), encoding="utf-8")

    index_file = snap_dir / "model.safetensors.index.json"
    if index_file.exists():
        idx = json.loads(index_file.read_text(encoding="utf-8"))
        shard_names = sorted(set(idx["weight_map"].values()))
    else:
        shard_names = ["model.safetensors"]

    weight_map: dict[str, str] = {}
    embed_clone: torch.Tensor | None = None
    merged_count = 0
    total_bytes = 0
    out_tensors: dict[str, torch.Tensor] = {}
    out_buf_bytes = 0
    out_shard_idx = 0
    MAX_SHARD_BYTES = 700 * 1024 * 1024  # 700 MB per shard -> <1.5 GB peak RAM!

    def flush_shard() -> None:
        nonlocal out_tensors, out_buf_bytes, out_shard_idx, total_bytes
        if not out_tensors:
            return
        out_shard_idx += 1
        out_name = f"model-{out_shard_idx:05d}.safetensors"
        for tk in out_tensors:
            weight_map[tk] = out_name
        dst = merged_dir / out_name
        save_file(out_tensors, str(dst), metadata={"format": "pt"})
        total_bytes += dst.stat().st_size
        print(f"[STREAMING-MERGE] Wrote {out_name} ({dst.stat().st_size / (1024**2):.1f} MB, {len(out_tensors)} tensors)", flush=True)
        out_tensors.clear()
        out_buf_bytes = 0
        gc.collect()

    math_device = torch.device("cuda") if torch.cuda.is_available() else torch.device("cpu")
    print(f"[STREAMING-MERGE] Using per-tensor math device: {math_device}", flush=True)

    for shard_name in shard_names:
        src_shard = snap_dir / shard_name
        with safe_open(str(src_shard), framework="pt", device="cpu") as f:
            for k in f.keys():
                t = f.get_tensor(k)
                if k in lora_a and k in lora_b:
                    with torch.no_grad():
                        tg = t.to(math_device, dtype=torch.float32)
                        bg = lora_b[k].to(math_device, dtype=torch.float32)
                        ag = lora_a[k].to(math_device, dtype=torch.float32)
                        tg.addmm_(bg, ag, alpha=scaling)
                        t = tg.to(torch.float16).cpu()
                        del tg, bg, ag
                    merged_count += 1
                else:
                    t = t.to(torch.float16).clone() if t.is_floating_point() else t.clone()
                if k == "model.embed_tokens.weight" and was_tied:
                    embed_clone = t.clone()
                t_bytes = t.numel() * t.element_size()
                if out_buf_bytes + t_bytes > MAX_SHARD_BYTES and out_tensors:
                    flush_shard()
                out_tensors[k] = t
                out_buf_bytes += t_bytes
        if math_device.type == "cuda":
            torch.cuda.empty_cache()
        gc.collect()

    if was_tied and "lm_head.weight" not in weight_map and "lm_head.weight" not in out_tensors and embed_clone is not None:
        out_tensors["lm_head.weight"] = embed_clone
        embed_clone = None
    flush_shard()

    out_idx = {"metadata": {"total_size": total_bytes}, "weight_map": weight_map}
    (merged_dir / "model.safetensors.index.json").write_text(json.dumps(out_idx, indent=2), encoding="utf-8")

    assert merged_count == len(lora_a), f"Expected {len(lora_a)} merged LoRA tensors, got {merged_count}"
    live_meta = json.loads(state_path.read_text(encoding="utf-8")) if state_path.exists() else {}
    manifest = {
        "exportedAt": datetime.now(timezone.utc).isoformat(),
        "baseModel": base_model_id,
        "mode": "streaming_fp16_untied",
        "mergedLoraLayers": merged_count,
        "sourceAdapterSha256": adapter_sha,
        "mergedModelBytes": total_bytes,
        "epoch": live_meta.get("completedGpuEpochs"),
        "cumulativeGradientUpdates": live_meta.get("cumulativeNeuralGradientUpdates"),
        "promotedCheckpointsTotal": live_meta.get("promotedCheckpointsTotal"),
        "bestHeldOut": live_meta.get("bestHeldOut"),
    }
    (merged_dir / "export-manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(json.dumps(manifest, indent=2), flush=True)


def main() -> None:
    parser = argparse.ArgumentParser(description="Export merged FP16 Noctis model on CPU")
    parser.add_argument("--base-model", default="Qwen/Qwen2.5-0.5B-Instruct")
    parser.add_argument("--adapter-dir", default="models/noctis-qwen2.5-0.5b-lora-sft-dpo")
    parser.add_argument("--merged-dir", default="models/noctis-qwen2.5-0.5b-merged-latest")
    parser.add_argument("--state-path", default="data/continuous-gpu-training-live.json")
    parser.add_argument("--streaming", action="store_true", help="Ultra-low-RAM shard-by-shard safetensors LoRA merge")
    args = parser.parse_args()

    root = Path(__file__).resolve().parent.parent
    base_model_id = args.base_model
    adapter_dir = root / args.adapter_dir
    merged_dir = root / args.merged_dir
    state_path = root / args.state_path
    merged_dir.mkdir(parents=True, exist_ok=True)

    if args.streaming:
        export_streaming_fp16(base_model_id, adapter_dir, merged_dir, state_path)
        return

    from peft import PeftModel
    from transformers import AutoModelForCausalLM, AutoTokenizer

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
    # Untie lm_head.weight so Ollama/GGUF converters always see an explicit output projection tensor
    if getattr(merged.config, "tie_word_embeddings", False) and hasattr(merged, "lm_head") and hasattr(merged.model, "embed_tokens"):
        merged.config.tie_word_embeddings = False
        merged.lm_head.weight = torch.nn.Parameter(merged.model.embed_tokens.weight.detach().clone())
    merged.save_pretrained(str(merged_dir), safe_serialization=True)
    tokenizer.save_pretrained(str(merged_dir))
    # Ensure vocab.json and merges.txt are copied from base HF cache for Ollama/llama.cpp Qwen2 GGUF conversion
    try:
        from huggingface_hub import hf_hub_download
        for fname in ("vocab.json", "merges.txt", "tokenizer_config.json", "tokenizer.json"):
            try:
                src = Path(hf_hub_download(base_model_id, filename=fname))
                if src.exists():
                    shutil.copy2(src, merged_dir / fname)
            except Exception:
                pass
    except Exception:
        pass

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
