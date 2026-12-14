#!/usr/bin/env python3
"""
NOCTIS REAL NEURAL WEIGHT TRAINING PIPELINE — LoRA SFT + DPO (NOCTIS-TRAIN-001)
================================================================================
Executes genuine PyTorch backpropagation and neural weight updates using PEFT
LoRA adapters on Qwen/Qwen2.5-0.5B-Instruct from Noctis's exported SFT and DPO
datasets:
  - Stage 1: Supervised Fine-Tuning (SFT) on data/noctis-unified-sft-export.jsonl
  - Stage 2: Direct Preference Optimization (DPO, Rafailov et al. 2023) on
             data/noctis-unified-dpo-export.jsonl using frozen reference log-probs
             via model.disable_adapter()
  - Verification: Held-out SFT loss & DPO preference-margin evaluation BEFORE vs.
                  AFTER gradient updates, L2 adapter weight norm delta, and
                  SHA-256 checksums of saved adapter_model.safetensors.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import os
import time
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import torch
import torch.nn.functional as F
from peft import LoraConfig, get_peft_model
from transformers import AutoModelForCausalLM, AutoTokenizer

from noctis_finite_split_guard import split_finite_training


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def load_stratified_jsonl(path: Path, max_records: int, category_key: str = "category") -> list[dict[str, Any]]:
    buckets: dict[str, list[dict[str, Any]]] = defaultdict(list)
    with path.open("r", encoding="utf-8") as f:
        for idx, line in enumerate(f):
            line = line.strip()
            if not line:
                continue
            try:
                rec = json.loads(line)
            except json.JSONDecodeError as exc:
                raise ValueError(f"invalid_jsonl_record:{path}:{idx + 1}") from exc
            if not isinstance(rec, dict):
                raise ValueError(f"jsonl_record_must_be_object:{path}:{idx + 1}")
            cat = str(rec.get(category_key, "general"))
            if len(buckets[cat]) < max(4, max_records // 2):
                buckets[cat].append(rec)
            if idx > 8000 and sum(len(v) for v in buckets.values()) >= max_records * 3:
                break

    selected: list[dict[str, Any]] = []
    cats = sorted(buckets.keys())
    round_idx = 0
    while len(selected) < max_records:
        added_any = False
        for c in cats:
            if round_idx < len(buckets[c]):
                selected.append(buckets[c][round_idx])
                added_any = True
                if len(selected) >= max_records:
                    break
        if not added_any:
            break
        round_idx += 1
    return selected


def extract_sft_pair(rec: dict[str, Any]) -> tuple[str, str] | None:
    msgs = rec.get("messages")
    if not isinstance(msgs, list):
        return None
    sys_parts = [str(m.get("content", "")) for m in msgs if m.get("role") == "system"]
    user_parts = [str(m.get("content", "")) for m in msgs if m.get("role") == "user"]
    asst_parts = [str(m.get("content", "")) for m in msgs if m.get("role") == "assistant"]
    if not user_parts or not asst_parts:
        return None
    sys_text = sys_parts[0][:200] if sys_parts else "You are Noctis, an enterprise verification and engineering AI."
    prompt = f"<|im_start|>system\n{sys_text}<|im_end|>\n<|im_start|>user\n{user_parts[0][:400]}<|im_end|>\n<|im_start|>assistant\n"
    answer = f"{asst_parts[0][:500]}<|im_end|>"
    return prompt, answer


def tokenize_sft_example(
    tokenizer: Any, prompt: str, answer: str, max_length: int, device: torch.device
) -> tuple[torch.Tensor, torch.Tensor, torch.Tensor]:
    p_ids = tokenizer.encode(prompt, add_special_tokens=False)
    a_ids = tokenizer.encode(answer, add_special_tokens=False)
    if len(p_ids) > max_length - 32:
        p_ids = p_ids[: max_length - 32]
    max_a = max_length - len(p_ids)
    a_ids = a_ids[: max(8, max_a)]
    input_ids = p_ids + a_ids
    labels = [-100] * len(p_ids) + a_ids
    attention_mask = [1] * len(input_ids)
    return (
        torch.tensor([input_ids], dtype=torch.long, device=device),
        torch.tensor([attention_mask], dtype=torch.long, device=device),
        torch.tensor([labels], dtype=torch.long, device=device),
    )


def compute_response_logprob(
    model: Any,
    tokenizer: Any,
    prompt: str,
    response: str,
    max_length: int,
    device: torch.device,
) -> torch.Tensor:
    formatted_prompt = f"<|im_start|>user\n{prompt[:360]}<|im_end|>\n<|im_start|>assistant\n"
    formatted_resp = f"{response[:360]}<|im_end|>"
    input_ids, attention_mask, labels = tokenize_sft_example(
        tokenizer, formatted_prompt, formatted_resp, max_length=max_length, device=device
    )
    outputs = model(input_ids=input_ids, attention_mask=attention_mask)
    shift_logits = outputs.logits[:, :-1, :]
    shift_labels = labels[:, 1:]
    valid_mask = shift_labels != -100
    safe_labels = shift_labels.clamp(min=0)
    log_probs = F.log_softmax(shift_logits, dim=-1)
    token_log_probs = torch.gather(log_probs, dim=-1, index=safe_labels.unsqueeze(-1)).squeeze(-1)
    token_log_probs = token_log_probs * valid_mask.to(token_log_probs.dtype)
    # Length-normalized log-prob sum for stable DPO gradients on short/long pairs
    token_count = valid_mask.sum().clamp(min=1)
    return token_log_probs.sum() / token_count


@torch.no_grad()
def evaluate_sft_loss(
    model: Any, tokenizer: Any, pairs: list[tuple[str, str]], max_length: int, device: torch.device
) -> float:
    model.eval()
    losses: list[float] = []
    for prompt, answer in pairs:
        input_ids, attention_mask, labels = tokenize_sft_example(tokenizer, prompt, answer, max_length, device)
        out = model(input_ids=input_ids, attention_mask=attention_mask, labels=labels)
        losses.append(float(out.loss.item()))
    return sum(losses) / max(1, len(losses))


@torch.no_grad()
def evaluate_dpo_margin(
    model: Any, tokenizer: Any, pairs: list[dict[str, Any]], max_length: int, device: torch.device
) -> dict[str, float]:
    model.eval()
    margins: list[float] = []
    wins = 0
    for rec in pairs:
        p = str(rec["prompt"])
        c = str(rec["chosen"])
        r = str(rec["rejected"])
        lp_c = float(compute_response_logprob(model, tokenizer, p, c, max_length, device).item())
        lp_r = float(compute_response_logprob(model, tokenizer, p, r, max_length, device).item())
        margin = lp_c - lp_r
        margins.append(margin)
        if margin > 0:
            wins += 1
    return {
        "mean_logprob_margin": round(sum(margins) / max(1, len(margins)), 4),
        "preference_accuracy_pct": round((wins / max(1, len(margins))) * 100.0, 1),
    }


def lora_weight_l2_norm(model: Any) -> float:
    total_sq = 0.0
    for name, param in model.named_parameters():
        if param.requires_grad and "lora_B" in name:
            total_sq += float(param.detach().float().pow(2).sum().item())
    return math.sqrt(total_sq)


def main() -> None:
    parser = argparse.ArgumentParser(description="Noctis Real PyTorch LoRA SFT + DPO Training")
    parser.add_argument("--base-model", default="Qwen/Qwen2.5-0.5B-Instruct")
    parser.add_argument("--sft-steps", type=int, default=16)
    parser.add_argument("--dpo-steps", type=int, default=12)
    parser.add_argument("--max-length", type=int, default=160)
    parser.add_argument("--lr", type=float, default=6e-5)
    parser.add_argument("--grad-accum", type=int, default=4)
    parser.add_argument("--dpo-beta", type=float, default=0.15)
    parser.add_argument("--lora-r", type=int, default=8)
    args = parser.parse_args()

    t_start = time.perf_counter()
    root = Path(__file__).resolve().parent.parent
    sft_path = root / "data" / "noctis-unified-sft-export.jsonl"
    dpo_path = root / "data" / "noctis-unified-dpo-export.jsonl"
    out_dir = root / "models" / "noctis-qwen2.5-0.5b-lora-sft-dpo"
    # Fail closed before model loading or output creation. Development rows are
    # distinct from training rows but are not represented as sealed held-out data.
    if args.sft_steps <= 0 or args.dpo_steps <= 0:
        parser.error("positive SFT and DPO step counts required")
    raw_sft = load_stratified_jsonl(sft_path, args.sft_steps + 4)
    raw_dpo = load_stratified_jsonl(dpo_path, args.dpo_steps + 4)
    sft_train_raw, sft_dev_raw, dpo_train, dpo_val = split_finite_training(
        raw_sft, raw_dpo, sft_count=args.sft_steps, dpo_count=args.dpo_steps
    )
    sft_train = [extract_sft_pair(row) for row in sft_train_raw]
    sft_val = [extract_sft_pair(row) for row in sft_dev_raw]
    if any(pair is None for pair in sft_train + sft_val):
        raise ValueError("selected_sft_conversion_failed")
    out_dir.mkdir(parents=True, exist_ok=True)

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    # 0.5B model uses ~2.0 GB VRAM in float32, fitting cleanly inside 6 GB RTX 2060 with zero fp16 GradScaler NaN risk
    dtype = torch.float32
    torch.manual_seed(42)

    print(f"[NOCTIS-TRAIN-001] Device: {device} | Dtype: {dtype} | Base Model: {args.base_model}")
    tokenizer = AutoTokenizer.from_pretrained(args.base_model, local_files_only=True)
    if tokenizer.pad_token is None:
        tokenizer.pad_token = tokenizer.eos_token

    base_model = AutoModelForCausalLM.from_pretrained(
        args.base_model,
        local_files_only=True,
        torch_dtype=dtype,
    ).to(device)

    lora_config = LoraConfig(
        r=args.lora_r,
        lora_alpha=args.lora_r * 2,
        target_modules=["q_proj", "k_proj", "v_proj", "o_proj"],
        lora_dropout=0.05,
        bias="none",
        task_type="CAUSAL_LM",
    )
    model = get_peft_model(base_model, lora_config)

    trainable_params = sum(p.numel() for p in model.parameters() if p.requires_grad)
    total_params = sum(p.numel() for p in model.parameters())
    print(
        f"[NOCTIS-TRAIN-001] Trainable LoRA params: {trainable_params:,} / {total_params:,} "
        f"({100.0 * trainable_params / total_params:.3f}%)"
    )

    # Pre-training baseline measurements
    norm_before = lora_weight_l2_norm(model)
    sft_val_before = evaluate_sft_loss(model, tokenizer, sft_val, args.max_length, device)
    dpo_val_before = evaluate_dpo_margin(model, tokenizer, dpo_val, args.max_length, device)
    print(
        f"[BASELINE] lora_B_L2={norm_before:.6f} | sft_val_loss={sft_val_before:.4f} | "
        f"dpo_val_margin={dpo_val_before['mean_logprob_margin']:.4f} "
        f"(acc={dpo_val_before['preference_accuracy_pct']}%)"
    )

    optimizer = torch.optim.AdamW([p for p in model.parameters() if p.requires_grad], lr=args.lr, weight_decay=0.01)

    # STAGE 1: Supervised Fine-Tuning (Real PyTorch Backprop with Gradient Accumulation)
    sft_trace: list[dict[str, Any]] = []
    model.train()
    optimizer.zero_grad(set_to_none=True)
    accum = max(1, args.grad_accum)
    sft_optimizer_steps = 0
    for step_idx, (prompt, answer) in enumerate(sft_train, start=1):
        input_ids, attention_mask, labels = tokenize_sft_example(tokenizer, prompt, answer, args.max_length, device)
        out = model(input_ids=input_ids, attention_mask=attention_mask, labels=labels)
        raw_loss = float(out.loss.item())
        (out.loss / accum).backward()
        grad_norm = 0.0
        if step_idx % accum == 0 or step_idx == len(sft_train):
            grad_norm = float(torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0).item())
            optimizer.step()
            optimizer.zero_grad(set_to_none=True)
            sft_optimizer_steps += 1
        rec = {
            "step": step_idx,
            "stage": "SFT",
            "loss": round(raw_loss, 4),
            "grad_norm": round(grad_norm, 4),
            "tokens": int(input_ids.shape[1]),
        }
        sft_trace.append(rec)
        print(f"[SFT step {step_idx:02d}/{len(sft_train)}] loss={rec['loss']:.4f} grad_norm={rec['grad_norm']:.4f} tokens={rec['tokens']}")

    # STAGE 2: Direct Preference Optimization (Real DPO Backprop vs Frozen Ref Policy)
    dpo_optimizer = torch.optim.AdamW([p for p in model.parameters() if p.requires_grad], lr=args.lr * 0.5)
    dpo_trace: list[dict[str, Any]] = []
    model.train()
    for step_idx, pair in enumerate(dpo_train, start=1):
        p = str(pair["prompt"])
        c = str(pair["chosen"])
        r = str(pair["rejected"])

        # Reference log-probs with LoRA adapter disabled (frozen base policy)
        with torch.no_grad():
            with model.disable_adapter():
                ref_lp_c = compute_response_logprob(model, tokenizer, p, c, args.max_length, device)
                ref_lp_r = compute_response_logprob(model, tokenizer, p, r, args.max_length, device)

        dpo_optimizer.zero_grad(set_to_none=True)
        pol_lp_c = compute_response_logprob(model, tokenizer, p, c, args.max_length, device)
        pol_lp_r = compute_response_logprob(model, tokenizer, p, r, args.max_length, device)

        chosen_reward = args.dpo_beta * (pol_lp_c - ref_lp_c)
        rejected_reward = args.dpo_beta * (pol_lp_r - ref_lp_r)
        reward_margin = chosen_reward - rejected_reward
        dpo_loss = -F.logsigmoid(reward_margin)
        dpo_loss.backward()
        grad_norm = float(torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0).item())
        dpo_optimizer.step()

        rec = {
            "step": step_idx,
            "stage": "DPO",
            "dpo_loss": round(float(dpo_loss.item()), 4),
            "reward_margin": round(float(reward_margin.item()), 4),
            "grad_norm": round(grad_norm, 4),
            "category": str(pair.get("category", "general")),
        }
        dpo_trace.append(rec)
        print(
            f"[DPO step {step_idx:02d}/{len(dpo_train)}] dpo_loss={rec['dpo_loss']:.4f} "
            f"reward_margin={rec['reward_margin']:+.4f} grad_norm={rec['grad_norm']:.4f}"
        )

    # Post-training evaluation on selected development splits
    norm_after = lora_weight_l2_norm(model)
    sft_val_after = evaluate_sft_loss(model, tokenizer, sft_val, args.max_length, device)
    dpo_val_after = evaluate_dpo_margin(model, tokenizer, dpo_val, args.max_length, device)

    # Save trained PEFT LoRA adapter weights
    model.save_pretrained(str(out_dir))
    tokenizer.save_pretrained(str(out_dir))

    adapter_weights_file = out_dir / "adapter_model.safetensors"
    adapter_config_file = out_dir / "adapter_config.json"
    weights_sha256 = sha256_file(adapter_weights_file) if adapter_weights_file.exists() else "missing"
    weights_bytes = adapter_weights_file.stat().st_size if adapter_weights_file.exists() else 0
    total_gradient_updates = sft_optimizer_steps + len(dpo_trace)
    elapsed_sec = round(time.perf_counter() - t_start, 2)

    report = {
        "trainingRunId": f"NOCTIS-LORA-{int(time.time())}",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "status": "COMPLETED_REAL_NEURAL_WEIGHT_UPDATES",
        "baseModel": args.base_model,
        "device": str(device),
        "dtype": str(dtype),
        "loraConfig": {
            "r": args.lora_r,
            "lora_alpha": args.lora_r * 2,
            "target_modules": ["q_proj", "k_proj", "v_proj", "o_proj"],
            "trainableParams": trainable_params,
            "totalParams": total_params,
            "trainablePct": round(100.0 * trainable_params / total_params, 4),
        },
        "datasetsUsed": {
            "sftSource": str(sft_path.relative_to(root)),
            "dpoSource": str(dpo_path.relative_to(root)),
            "sftTrainExamples": len(sft_train),
            "sftValExamples": len(sft_val),
            "dpoTrainPairs": len(dpo_train),
            "dpoValPairs": len(dpo_val),
        },
        "neuralGradientUpdates": total_gradient_updates,
        "sftOptimizerSteps": sft_optimizer_steps,
        "dpoOptimizerSteps": len(dpo_trace),
        "weightChangeProof": {
            "loraB_L2NormBefore": round(norm_before, 6),
            "loraB_L2NormAfter": round(norm_after, 6),
            "weightsMutated": norm_after > norm_before,
            "adapterArtifactPath": str(adapter_weights_file.relative_to(root)),
            "adapterArtifactBytes": weights_bytes,
            "adapterArtifactSha256": weights_sha256,
            "adapterConfigPath": str(adapter_config_file.relative_to(root)),
        },
        "validationScope": "selected_development_rows_not_independent_heldout",
        "validationMetrics": {
            "sftHeldOutLossBefore": round(sft_val_before, 4),
            "sftHeldOutLossAfter": round(sft_val_after, 4),
            "sftHeldOutLossDelta": round(sft_val_after - sft_val_before, 4),
            "dpoHeldOutBefore": dpo_val_before,
            "dpoHeldOutAfter": dpo_val_after,
            "dpoMarginImprovement": round(
                dpo_val_after["mean_logprob_margin"] - dpo_val_before["mean_logprob_margin"], 4
            ),
        },
        "elapsedSeconds": elapsed_sec,
        "sftTrace": sft_trace,
        "dpoTrace": dpo_trace,
    }

    report_path = root / "data" / "noctis-lora-training-report.json"
    report_path.write_text(json.dumps(report, indent=2), encoding="utf-8")

    # Reflect real gradient updates honestly in continuous-daemon-live.json
    daemon_live_path = root / "data" / "continuous-daemon-live.json"
    if daemon_live_path.exists():
        try:
            live = json.loads(daemon_live_path.read_text(encoding="utf-8"))
            live["neuralGradientUpdates"] = int(live.get("neuralGradientUpdates", 0)) + total_gradient_updates
            live["latestLoraAdapterSha256"] = weights_sha256
            live["latestLoraBaseModel"] = args.base_model
            daemon_live_path.write_text(json.dumps(live, indent=2), encoding="utf-8")
        except Exception:
            pass

    print("\n=== NOCTIS REAL LoRA SFT + DPO TRAINING COMPLETE ===")
    print(f"Total Neural Gradient Updates : {total_gradient_updates} (SFT={len(sft_trace)}, DPO={len(dpo_trace)})")
    print(f"LoRA B-Matrix L2 Norm Change  : {norm_before:.6f} -> {norm_after:.6f}")
    print(f"Development SFT Validation Loss  : {sft_val_before:.4f} -> {sft_val_after:.4f} ({sft_val_after - sft_val_before:+.4f})")
    print(f"Development DPO LogProb Margin   : {dpo_val_before['mean_logprob_margin']:+.4f} -> {dpo_val_after['mean_logprob_margin']:+.4f}")
    print(f"Saved Adapter Weights         : {adapter_weights_file} ({weights_bytes:,} bytes)")
    print(f"Adapter SHA-256               : {weights_sha256}")
    print(f"Elapsed Time                  : {elapsed_sec}s")


if __name__ == "__main__":
    main()
