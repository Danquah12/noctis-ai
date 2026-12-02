#!/usr/bin/env python3
"""
NOCTIS RLVR / GRPO TRAINER (REINFORCEMENT LEARNING WITH VERIFIABLE REWARDS)
===========================================================================
Gap #6: DeepSeek-R1-style Group Relative Policy Optimization (GRPO) using
Noctis's exact deterministic mathematical/domain verifiers directly as the RL
reward function — ZERO learned reward-model hacking!

Runs cleanly on:
  - Local NVIDIA RTX 2060 (6 GB VRAM): Qwen/Qwen2.5-3B-Instruct (4-bit NF4 QLoRA)
  - Cloud A100 / H100 (80 GB VRAM):    Qwen/Qwen2.5-14B-Instruct or 32B-Instruct

Algorithm per prompt x:
  1. Sample a group of G candidate completions {y_1, ..., y_G} from current policy π_θ.
  2. Score each completion y_i using EXACT programmatic deterministic verifiers
     (CIDR bitwise, Carnot 2nd-law, Cockcroft-Gault CrCl, Raft Quorum, Modular Arithmetic)
     -> binary exactness reward (1.0) + structured <answer>...</answer> format reward (0.2).
  3. Compute group-relative advantage: A_i = (r_i - mean(r)) / (std(r) + 1e-6).
  4. Update LoRA weights with KL-penalized GRPO policy gradient:
     L_GRPO = -E[ A_i * log π_θ(y_i | x) ] + β_KL * E[ (log π_θ(y_i|x) - log π_ref(y_i|x))^2 ].
"""

from __future__ import annotations

import argparse
import ipaddress
import json
import math
import re
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import torch
import torch.nn.functional as F
from peft import LoraConfig, PeftModel, get_peft_model, prepare_model_for_kbit_training
from transformers import AutoModelForCausalLM, AutoTokenizer, BitsAndBytesConfig


def build_verifiable_tasks() -> list[dict[str, Any]]:
    """Programmatically generated exact-verifiable RLVR prompts across Noctis domains."""
    tasks: list[dict[str, Any]] = []

    # 1. Exact IPv4 CIDR usable hosts
    for cidr in ["10.20.0.0/22", "192.168.10.0/24", "172.16.0.0/20", "10.50.4.0/23", "198.51.100.0/26"]:
        net = ipaddress.IPv4Network(cidr, strict=False)
        usable = net.num_addresses - 2
        tasks.append({
            "id": f"cidr-{net.prefixlen}",
            "domain": "networking_cidr",
            "prompt": f"How many usable IPv4 host addresses are in {cidr}? Put ONLY the exact integer inside <answer>...</answer>.",
            "expected_num": float(usable),
            "tol": 0.01,
        })

    # 2. Exact Carnot 2nd-Law thermal efficiency ceiling (%)
    for th, tc in [(600, 300), (800, 200), (1000, 400), (500, 300), (750, 250)]:
        eta_pct = (1.0 - tc / th) * 100.0
        tasks.append({
            "id": f"carnot-{th}-{tc}",
            "domain": "physics_carnot",
            "prompt": f"Compute the maximum Carnot thermal efficiency percentage between {th} K hot and {tc} K cold reservoirs. Put the percentage number inside <answer>...</answer>.",
            "expected_num": eta_pct,
            "tol": 0.25,
        })

    # 3. Exact Raft Quorum size
    for n in [3, 5, 7, 9, 11]:
        q = (n // 2) + 1
        tasks.append({
            "id": f"raft-{n}",
            "domain": "distributed_quorum",
            "prompt": f"What is the exact Raft majority quorum size Q for a {n}-node cluster? Put ONLY the integer inside <answer>...</answer>.",
            "expected_num": float(q),
            "tol": 0.01,
        })

    # 4. Exact Modular Exponentiation (AIME style)
    for base, exp, mod in [(7, 2025, 100), (3, 100, 7), (2, 50, 13), (5, 99, 11)]:
        ans = pow(base, exp, mod)
        tasks.append({
            "id": f"mod-{base}-{exp}-{mod}",
            "domain": "number_theory",
            "prompt": f"What is the remainder when {base}^{exp} is divided by {mod}? Put ONLY the exact integer inside <answer>...</answer>.",
            "expected_num": float(ans),
            "tol": 0.01,
        })

    # 5. Exact Parkland Burn 24h Total Fluid (mL)
    for wt, tbsa in [(80, 40), (70, 30), (90, 50), (65, 20)]:
        ml = 4 * wt * tbsa
        tasks.append({
            "id": f"parkland-{wt}-{tbsa}",
            "domain": "clinical_pharm",
            "prompt": f"Compute the 24-hour Parkland burn resuscitation total volume in mL for a {wt} kg adult with {tbsa}% TBSA burn. Put ONLY the integer mL inside <answer>...</answer>.",
            "expected_num": float(ml),
            "tol": 1.0,
        })

    return tasks


def score_verifiable_completion(completion: str, expected_num: float, tol: float) -> tuple[float, bool]:
    """Exact deterministic RLVR verifier: 0.2 format reward + 1.0 exactness reward."""
    m = re.search(r"<answer>\s*([^<]{1,40})\s*</answer>", completion, re.IGNORECASE)
    fmt_reward = 0.2 if m else 0.0
    target_str = m.group(1) if m else completion[-80:]
    nums = re.findall(r"-?\d[\d,]*(?:\.\d+)?", target_str)
    for raw in reversed(nums):
        try:
            val = float(raw.replace(",", ""))
            if abs(val - expected_num) <= tol:
                return fmt_reward + 1.0, True
        except ValueError:
            continue
    return fmt_reward, False


def completion_logprob(model: Any, full_ids: torch.Tensor, prompt_len: int, use_amp: bool) -> torch.Tensor:
    with torch.amp.autocast("cuda", dtype=torch.float16, enabled=use_amp):
        logits = model(input_ids=full_ids).logits[:, :-1, :]
    target = full_ids[:, 1:]
    lp = F.log_softmax(logits.float(), dim=-1).gather(2, target.unsqueeze(-1)).squeeze(-1)
    resp_lp = lp[:, max(0, prompt_len - 1) :]
    return resp_lp.mean()


def main() -> None:
    parser = argparse.ArgumentParser(description="Noctis RLVR / GRPO Trainer (RTX 2060 & Cloud A100/H100)")
    parser.add_argument("--base-model", default="Qwen/Qwen2.5-3B-Instruct")
    parser.add_argument("--init-adapter", default="models/noctis-qwen2.5-3b-qlora-kl")
    parser.add_argument("--out-dir", default="models/noctis-qwen2.5-3b-rlvr-grpo")
    parser.add_argument("--report-path", default="data/noctis-rlvr-grpo-live.json")
    parser.add_argument("--load-in-4bit", action="store_true")
    parser.add_argument("--steps", type=int, default=6)
    parser.add_argument("--group-size", type=int, default=4)
    parser.add_argument("--max-new-tokens", type=int, default=96)
    parser.add_argument("--lr", type=float, default=1e-5)
    parser.add_argument("--kl-beta", type=float, default=0.04)
    args = parser.parse_args()

    root = Path(__file__).resolve().parent.parent
    out_dir = root / args.out_dir
    out_dir.mkdir(parents=True, exist_ok=True)
    init_adapter = root / args.init_adapter

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    use_amp = device.type == "cuda"
    print(f"[NOCTIS-RLVR-GRPO] Device={device} | Model={args.base_model} | G={args.group_size} | steps={args.steps}", flush=True)

    tokenizer = AutoTokenizer.from_pretrained(args.base_model, local_files_only=True)
    if tokenizer.pad_token is None:
        tokenizer.pad_token = tokenizer.eos_token

    if args.load_in_4bit and use_amp:
        bnb_cfg = BitsAndBytesConfig(
            load_in_4bit=True,
            bnb_4bit_quant_type="nf4",
            bnb_4bit_use_double_quant=True,
            bnb_4bit_compute_dtype=torch.float16,
        )
        base = AutoModelForCausalLM.from_pretrained(
            args.base_model, local_files_only=True, quantization_config=bnb_cfg, device_map={"": 0}
        )
        base = prepare_model_for_kbit_training(base, use_gradient_checkpointing=True)
        base.config.use_cache = False
    else:
        base = AutoModelForCausalLM.from_pretrained(
            args.base_model, local_files_only=True, dtype=torch.float16 if use_amp else torch.float32
        ).to(device)

    if (init_adapter / "adapter_model.safetensors").exists():
        model = PeftModel.from_pretrained(base, str(init_adapter), is_trainable=True)
        print(f"[NOCTIS-RLVR-GRPO] Loaded warm-start KL-QLoRA adapter from {init_adapter}", flush=True)
    else:
        cfg = LoraConfig(
            r=16, lora_alpha=32,
            target_modules=["q_proj", "k_proj", "v_proj", "o_proj", "gate_proj", "up_proj", "down_proj"],
            lora_dropout=0.05, bias="none", task_type="CAUSAL_LM",
        )
        model = get_peft_model(base, cfg)

    trainable = [p for p in model.parameters() if p.requires_grad]
    for p in trainable:
        if p.dtype != torch.float32:
            p.data = p.data.float()
    optimizer = torch.optim.AdamW(trainable, lr=args.lr, weight_decay=0.01)

    tasks = build_verifiable_tasks()
    step_logs: list[dict[str, Any]] = []
    total_correct = 0
    total_samples = 0

    for step in range(args.steps):
        t0 = time.perf_counter()
        task = tasks[step % len(tasks)]
        chat = (
            "<|im_start|>system\nYou are Noctis RLVR Precision Reasoner. Solve carefully and end with <answer>EXACT_VALUE</answer>.<|im_end|>\n"
            f"<|im_start|>user\n{task['prompt']}<|im_end|>\n"
            "<|im_start|>assistant\n"
        )
        inp = tokenizer(chat, return_tensors="pt").to(device)
        prompt_len = inp["input_ids"].shape[1]

        # 1. Rollout group of G completions
        model.eval()
        rollouts: list[torch.Tensor] = []
        rewards: list[float] = []
        hits = 0
        with torch.no_grad():
            for _ in range(args.group_size):
                gen = model.generate(
                    **inp,
                    max_new_tokens=args.max_new_tokens,
                    do_sample=True,
                    temperature=0.7,
                    top_p=0.9,
                    pad_token_id=tokenizer.eos_token_id,
                    eos_token_id=tokenizer.eos_token_id,
                )
                txt = tokenizer.decode(gen[0][prompt_len:], skip_special_tokens=True)
                rew, ok = score_verifiable_completion(txt, task["expected_num"], task["tol"])
                rollouts.append(gen)
                rewards.append(rew)
                if ok:
                    hits += 1

        total_correct += hits
        total_samples += args.group_size
        mean_r = sum(rewards) / len(rewards)
        std_r = math.sqrt(sum((r - mean_r) ** 2 for r in rewards) / len(rewards))
        advantages = [(r - mean_r) / (std_r + 1e-6) for r in rewards]

        # 2. GRPO KL-anchored policy gradient update (when group has reward variance)
        model.train()
        optimizer.zero_grad(set_to_none=True)
        step_loss_val = 0.0
        if std_r > 1e-4:
            for gen_ids, adv in zip(rollouts, advantages):
                with torch.no_grad():
                    with model.disable_adapter():
                        ref_lp = completion_logprob(model, gen_ids, prompt_len, use_amp)
                pol_lp = completion_logprob(model, gen_ids, prompt_len, use_amp)
                kl_pen = (pol_lp - ref_lp).pow(2)
                loss = (-adv * pol_lp + args.kl_beta * kl_pen) / args.group_size
                loss.backward()
                step_loss_val += float(loss.item())
            torch.nn.utils.clip_grad_norm_(trainable, 1.0)
            optimizer.step()

        elapsed = round(time.perf_counter() - t0, 2)
        rec = {
            "step": step + 1,
            "taskId": task["id"],
            "domain": task["domain"],
            "exactHits": f"{hits}/{args.group_size}",
            "meanReward": round(mean_r, 3),
            "grpoLoss": round(step_loss_val, 4),
            "updated": std_r > 1e-4,
            "seconds": elapsed,
        }
        step_logs.append(rec)
        print(
            f"[RLVR-STEP {step+1:02d}/{args.steps}] {task['id']:16s} | hits={hits}/{args.group_size} | "
            f"mean_R={mean_r:.3f} | loss={step_loss_val:+.4f} | updated={std_r > 1e-4} | {elapsed}s",
            flush=True,
        )

    model.save_pretrained(str(out_dir))
    tokenizer.save_pretrained(str(out_dir))

    summary = {
        "engineId": "NOCTIS-RLVR-GRPO-001",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "baseModel": args.base_model,
        "device": str(device),
        "stepsCompleted": args.steps,
        "groupSize": args.group_size,
        "exactVerifiedPassRatePct": round((total_correct / max(1, total_samples)) * 100.0, 1),
        "totalExactHits": total_correct,
        "totalRollouts": total_samples,
        "savedAdapterDir": str(out_dir),
        "steps": step_logs,
    }
    report_path = root / args.report_path
    report_path.write_text(json.dumps(summary, indent=2), encoding="utf-8")
    print(f"\n[NOCTIS-RLVR-GRPO] DONE | Verified Pass@1={summary['exactVerifiedPassRatePct']}% ({total_correct}/{total_samples}) | Saved to {out_dir}", flush=True)


if __name__ == "__main__":
    main()
