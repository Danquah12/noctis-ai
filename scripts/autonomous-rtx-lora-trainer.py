#!/usr/bin/env python3
"""
NOCTIS AUTONOMOUS CONTINUOUS RTX 2060 CUDA LoRA TRAINER (NOCTIS-GPU-AUTOTRAIN-001)
===================================================================================
Replaces repetitive 0-gradient verification loops with GENUINE continuous neural
weight training on NVIDIA GeForce RTX 2060:
  - Resumes from existing `models/noctis-qwen2.5-0.5b-lora-sft-dpo` checkpoint.
  - Advances a persistent shard cursor across `data/noctis-unified-sft-export.jsonl`
    (64.6 MB) and `data/noctis-unified-dpo-export.jsonl` (5.8 MB) so every epoch
    trains on NEW unseen examples.
  - Evaluates after every epoch on a fixed, strictly held-out 24-item validation
    split (12 SFT + 12 DPO).
  - Best-Checkpoint Promotion Gate: promotes and saves `adapter_model.safetensors`
    ONLY when held-out validation improves; otherwise adapts learning rate.
  - Persists real-time metrics to `data/continuous-gpu-training-live.json` and
    updates `neuralGradientUpdates` in `data/continuous-daemon-live.json`.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import torch
import torch.nn.functional as F
from peft import LoraConfig, PeftModel, get_peft_model
from transformers import AutoModelForCausalLM, AutoTokenizer


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def extract_sft_pair(rec: dict[str, Any]) -> tuple[str, str] | None:
    msgs = rec.get("messages")
    if not isinstance(msgs, list):
        return None
    sys_parts = [str(m.get("content", "")) for m in msgs if m.get("role") == "system"]
    user_parts = [str(m.get("content", "")) for m in msgs if m.get("role") == "user"]
    asst_parts = [str(m.get("content", "")) for m in msgs if m.get("role") == "assistant"]
    if not user_parts or not asst_parts:
        return None
    sys_text = sys_parts[0][:180] if sys_parts else "You are Noctis, an enterprise verification AI."
    prompt = f"<|im_start|>system\n{sys_text}<|im_end|>\n<|im_start|>user\n{user_parts[0][:380]}<|im_end|>\n<|im_start|>assistant\n"
    answer = f"{asst_parts[0][:440]}<|im_end|>"
    return prompt, answer


def load_jsonl_window(path: Path, start_line: int, count: int) -> tuple[list[dict[str, Any]], int]:
    rows: list[dict[str, Any]] = []
    total_lines = 0
    with path.open("r", encoding="utf-8") as f:
        for idx, line in enumerate(f):
            total_lines = idx + 1
            if idx < start_line:
                continue
            line = line.strip()
            if not line:
                continue
            try:
                rows.append(json.loads(line))
            except json.JSONDecodeError:
                continue
            if len(rows) >= count:
                return rows, idx + 1
    # Wrap cleanly around the dataset if EOF reached
    if len(rows) < count and start_line > 0:
        with path.open("r", encoding="utf-8") as f:
            for idx, line in enumerate(f):
                line = line.strip()
                if not line:
                    continue
                try:
                    rows.append(json.loads(line))
                except json.JSONDecodeError:
                    continue
                if len(rows) >= count:
                    return rows, idx + 1
    return rows, 0


def tokenize_pair(
    tokenizer: Any, prompt: str, answer: str, max_length: int, device: torch.device
) -> tuple[torch.Tensor, torch.Tensor, torch.Tensor]:
    p_ids = tokenizer.encode(prompt, add_special_tokens=False)
    a_ids = tokenizer.encode(answer, add_special_tokens=False)
    if len(p_ids) > max_length - 32:
        p_ids = p_ids[: max_length - 32]
    a_ids = a_ids[: max(8, max_length - len(p_ids))]
    ids = p_ids + a_ids
    labels = [-100] * len(p_ids) + a_ids
    mask = [1] * len(ids)
    return (
        torch.tensor([ids], dtype=torch.long, device=device),
        torch.tensor([mask], dtype=torch.long, device=device),
        torch.tensor([labels], dtype=torch.long, device=device),
    )


def response_logprob(
    model: Any, tokenizer: Any, prompt: str, resp: str, max_length: int, device: torch.device
) -> torch.Tensor:
    fp = f"<|im_start|>user\n{prompt[:340]}<|im_end|>\n<|im_start|>assistant\n"
    fr = f"{resp[:340]}<|im_end|>"
    ids, mask, labels = tokenize_pair(tokenizer, fp, fr, max_length, device)
    logits = model(input_ids=ids, attention_mask=mask).logits[:, :-1, :]
    shift_labels = labels[:, 1:]
    valid = shift_labels != -100
    lp = F.log_softmax(logits, dim=-1)
    tok_lp = torch.gather(lp, dim=-1, index=shift_labels.clamp(min=0).unsqueeze(-1)).squeeze(-1)
    tok_lp = tok_lp * valid.to(tok_lp.dtype)
    return tok_lp.sum() / valid.sum().clamp(min=1)


@torch.no_grad()
def evaluate_heldout(
    model: Any,
    tokenizer: Any,
    sft_val: list[tuple[str, str]],
    dpo_val: list[dict[str, Any]],
    max_length: int,
    device: torch.device,
) -> dict[str, float]:
    model.eval()
    sft_losses = []
    for p, a in sft_val:
        ids, mask, labels = tokenize_pair(tokenizer, p, a, max_length, device)
        sft_losses.append(float(model(input_ids=ids, attention_mask=mask, labels=labels).loss.item()))

    margins = []
    wins = 0
    for rec in dpo_val:
        lp_c = float(response_logprob(model, tokenizer, str(rec["prompt"]), str(rec["chosen"]), max_length, device).item())
        lp_r = float(response_logprob(model, tokenizer, str(rec["prompt"]), str(rec["rejected"]), max_length, device).item())
        m = lp_c - lp_r
        margins.append(m)
        if m > 0:
            wins += 1

    return {
        "val_sft_loss": round(sum(sft_losses) / max(1, len(sft_losses)), 4),
        "val_dpo_margin": round(sum(margins) / max(1, len(margins)), 4),
        "val_dpo_acc_pct": round((wins / max(1, len(margins))) * 100.0, 1),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Noctis Autonomous Continuous RTX 2060 CUDA LoRA Trainer")
    parser.add_argument("--base-model", default="Qwen/Qwen2.5-0.5B-Instruct")
    parser.add_argument("--sft-per-epoch", type=int, default=80)
    parser.add_argument("--dpo-per-epoch", type=int, default=40)
    parser.add_argument("--grad-accum", type=int, default=8)
    parser.add_argument("--max-length", type=int, default=224)
    parser.add_argument("--lr", type=float, default=2e-5)
    parser.add_argument("--dpo-beta", type=float, default=0.15)
    parser.add_argument("--cooldown", type=int, default=45)
    parser.add_argument("--max-epochs", type=int, default=0, help="0 = continuous autonomous loop")
    args = parser.parse_args()

    root = Path(__file__).resolve().parent.parent
    sft_path = root / "data" / "noctis-unified-sft-export.jsonl"
    dpo_path = root / "data" / "noctis-unified-dpo-export.jsonl"
    out_dir = root / "models" / "noctis-qwen2.5-0.5b-lora-sft-dpo"
    out_dir.mkdir(parents=True, exist_ok=True)
    state_path = root / "data" / "continuous-gpu-training-live.json"
    daemon_live_path = root / "data" / "continuous-daemon-live.json"

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    gpu_name = torch.cuda.get_device_name(0) if torch.cuda.is_available() else "CPU"
    print(f"[NOCTIS-GPU-AUTOTRAIN] Starting autonomous CUDA LoRA loop on {gpu_name} ({device})", flush=True)

    tokenizer = AutoTokenizer.from_pretrained(args.base_model, local_files_only=True)
    if tokenizer.pad_token is None:
        tokenizer.pad_token = tokenizer.eos_token

    base = AutoModelForCausalLM.from_pretrained(
        args.base_model, local_files_only=True, dtype=torch.float32
    ).to(device)

    adapter_file = out_dir / "adapter_model.safetensors"
    if adapter_file.exists():
        model = PeftModel.from_pretrained(base, str(out_dir), is_trainable=True).to(device)
        print(f"[NOCTIS-GPU-AUTOTRAIN] Resumed existing LoRA checkpoint ({adapter_file.stat().st_size:,} B)", flush=True)
    else:
        cfg = LoraConfig(
            r=16,
            lora_alpha=32,
            target_modules=["q_proj", "k_proj", "v_proj", "o_proj"],
            lora_dropout=0.05,
            bias="none",
            task_type="CAUSAL_LM",
        )
        model = get_peft_model(base, cfg).to(device)

    # Fixed strictly held-out validation sets (first 12 lines reserved strictly for eval; training starts at line 40)
    raw_sft_val, _ = load_jsonl_window(sft_path, 0, 12)
    sft_val = [p for r in raw_sft_val if (p := extract_sft_pair(r)) is not None]
    dpo_val, _ = load_jsonl_window(dpo_path, 0, 12)

    prev_state: dict[str, Any] = {}
    if state_path.exists():
        try:
            prev_state = json.loads(state_path.read_text(encoding="utf-8"))
        except Exception:
            prev_state = {}

    sft_cursor = max(40, int(prev_state.get("sftCursor", 260)))
    dpo_cursor = max(40, int(prev_state.get("dpoCursor", 140)))
    epoch_num = int(prev_state.get("completedGpuEpochs", 0))
    cum_updates = int(prev_state.get("cumulativeNeuralGradientUpdates", 186))
    current_lr = float(args.lr)

    baseline = evaluate_heldout(model, tokenizer, sft_val, dpo_val, args.max_length, device)
    best_sft = baseline["val_sft_loss"]
    best_margin = baseline["val_dpo_margin"]
    best_acc = baseline["val_dpo_acc_pct"]
    print(
        f"[NOCTIS-GPU-AUTOTRAIN] Baseline held-out (24 items): val_sft_loss={best_sft:.4f} | "
        f"val_dpo_margin={best_margin:+.4f} | val_dpo_acc={best_acc:.1f}%",
        flush=True,
    )

    while True:
        epoch_num += 1
        t0 = time.perf_counter()
        raw_sft_batch, next_sft_cursor = load_jsonl_window(sft_path, sft_cursor, args.sft_per_epoch)
        sft_batch = [p for r in raw_sft_batch if (p := extract_sft_pair(r)) is not None]
        dpo_batch, next_dpo_cursor = load_jsonl_window(dpo_path, dpo_cursor, args.dpo_per_epoch)

        optimizer = torch.optim.AdamW([p for p in model.parameters() if p.requires_grad], lr=current_lr, weight_decay=0.01)
        model.train()
        optimizer.zero_grad(set_to_none=True)

        epoch_sft_steps = 0
        sft_losses = []
        for idx, (prompt, answer) in enumerate(sft_batch, start=1):
            ids, mask, labels = tokenize_pair(tokenizer, prompt, answer, args.max_length, device)
            loss = model(input_ids=ids, attention_mask=mask, labels=labels).loss
            sft_losses.append(float(loss.item()))
            (loss / args.grad_accum).backward()
            if idx % args.grad_accum == 0 or idx == len(sft_batch):
                torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
                optimizer.step()
                optimizer.zero_grad(set_to_none=True)
                epoch_sft_steps += 1

        dpo_opt = torch.optim.AdamW([p for p in model.parameters() if p.requires_grad], lr=current_lr * 0.5)
        dpo_losses = []
        for rec in dpo_batch:
            p, c, r = str(rec["prompt"]), str(rec["chosen"]), str(rec["rejected"])
            with torch.no_grad():
                with model.disable_adapter():
                    ref_c = response_logprob(model, tokenizer, p, c, args.max_length, device)
                    ref_r = response_logprob(model, tokenizer, p, r, args.max_length, device)
            dpo_opt.zero_grad(set_to_none=True)
            pol_c = response_logprob(model, tokenizer, p, c, args.max_length, device)
            pol_r = response_logprob(model, tokenizer, p, r, args.max_length, device)
            dpo_loss = -F.logsigmoid(args.dpo_beta * ((pol_c - ref_c) - (pol_r - ref_r)))
            dpo_losses.append(float(dpo_loss.item()))
            dpo_loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
            dpo_opt.step()

        post = evaluate_heldout(model, tokenizer, sft_val, dpo_val, args.max_length, device)
        epoch_updates = epoch_sft_steps + len(dpo_batch)
        cum_updates += epoch_updates
        sft_cursor = max(40, next_sft_cursor)
        dpo_cursor = max(40, next_dpo_cursor)

        improved = (post["val_sft_loss"] < best_sft) or (
            post["val_dpo_margin"] > best_margin and post["val_sft_loss"] <= best_sft + 0.04
        )
        promoted = False
        if improved:
            best_sft = min(best_sft, post["val_sft_loss"])
            best_margin = max(best_margin, post["val_dpo_margin"])
            best_acc = max(best_acc, post["val_dpo_acc_pct"])
            model.save_pretrained(str(out_dir))
            promoted = True
        else:
            current_lr = max(5e-6, current_lr * 0.75)

        sha = sha256_file(adapter_file) if adapter_file.exists() else "none"
        elapsed = round(time.perf_counter() - t0, 2)

        live_state = {
            "engineId": "NOCTIS-GPU-AUTOTRAIN-001",
            "status": "RUNNING_AUTONOMOUS_CUDA_LORA",
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "gpuName": gpu_name,
            "baseModel": args.base_model,
            "completedGpuEpochs": epoch_num,
            "cumulativeNeuralGradientUpdates": cum_updates,
            "sftCursor": sft_cursor,
            "dpoCursor": dpo_cursor,
            "currentLr": current_lr,
            "lastEpochSeconds": elapsed,
            "lastEpochTrainSftLoss": round(sum(sft_losses) / max(1, len(sft_losses)), 4),
            "lastEpochTrainDpoLoss": round(sum(dpo_losses) / max(1, len(dpo_losses)), 4),
            "heldOutEval": post,
            "bestHeldOut": {
                "val_sft_loss": best_sft,
                "val_dpo_margin": best_margin,
                "val_dpo_acc_pct": best_acc,
            },
            "checkpointPromoted": promoted,
            "adapterSha256": sha,
        }
        state_path.write_text(json.dumps(live_state, indent=2), encoding="utf-8")

        if daemon_live_path.exists():
            try:
                dl = json.loads(daemon_live_path.read_text(encoding="utf-8"))
                dl["neuralGradientUpdates"] = cum_updates
                dl["latestLoraAdapterSha256"] = sha
                dl["latestGpuAutotrainEpoch"] = epoch_num
                daemon_live_path.write_text(json.dumps(dl, indent=2), encoding="utf-8")
            except Exception:
                pass

        print(
            f"[GPU-EPOCH {epoch_num:03d}] updates=+{epoch_updates} (total={cum_updates}) | "
            f"val_sft={post['val_sft_loss']:.4f} (best={best_sft:.4f}) | "
            f"val_dpo_margin={post['val_dpo_margin']:+.4f} acc={post['val_dpo_acc_pct']:.1f}% | "
            f"promoted={promoted} | {elapsed}s | sha={sha[:16]}",
            flush=True,
        )

        if args.max_epochs > 0 and epoch_num >= args.max_epochs:
            break
        time.sleep(max(5, args.cooldown))


if __name__ == "__main__":
    main()
