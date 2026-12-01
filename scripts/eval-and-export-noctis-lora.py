#!/usr/bin/env python3
"""
Noctis LoRA A/B Evaluation & Standalone Merged Model Export
===========================================================
Runs safely on CPU so the live RTX 2060 CUDA trainer (`task-61222`) never
competes for GPU VRAM. Evaluates:
  1. Baseline `Qwen/Qwen2.5-0.5B-Instruct` vs. Promoted Noctis LoRA Adapter
     on held-out SFT cross-entropy loss & perplexity (exp(loss)).
  2. Held-out DPO win-rate & preference margin on unseen pairs.
  3. 3 real side-by-side domain generations (RMF AC-2, Clinical Triage, EV HV Lockout).
  4. Merges the best LoRA weights cleanly via `merge_and_unload()` into
     `models/noctis-qwen2.5-0.5b-merged-latest/` ready for vLLM / Ollama / HF.
"""

import json
import math
import os
import time
from pathlib import Path

import torch
import torch.nn.functional as F
from peft import PeftModel
from transformers import AutoModelForCausalLM, AutoTokenizer

ROOT = Path(__file__).resolve().parent.parent
BASE_MODEL = os.environ.get("NOCTIS_BASE_MODEL", "Qwen/Qwen2.5-0.5B-Instruct")
ADAPTER_DIR = ROOT / "models" / "noctis-qwen2.5-0.5b-lora-sft-dpo"
MERGED_DIR = ROOT / "models" / "noctis-qwen2.5-0.5b-merged-latest"
SFT_PATH = ROOT / "data" / "noctis-unified-sft-export.jsonl"
DPO_PATH = ROOT / "data" / "noctis-unified-dpo-export.jsonl"


def load_jsonl(path: Path):
    rows = []
    if not path.exists():
        return rows
    with path.open("r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            try:
                rows.append(json.loads(line))
            except Exception:
                pass
    return rows


def format_sft_pair(rec: dict) -> str:
    msgs = rec.get("messages")
    if isinstance(msgs, list) and msgs:
        parts = []
        for m in msgs:
            role = m.get("role", "user")
            content = str(m.get("content", "")).strip()
            parts.append(f"<|im_start|>{role}\n{content}<|im_end|>")
        return "\n".join(parts)
    q = str(rec.get("prompt") or rec.get("instruction") or rec.get("question") or "").strip()
    a = str(rec.get("response") or rec.get("output") or rec.get("answer") or "").strip()
    return f"<|im_start|>user\n{q}<|im_end|>\n<|im_start|>assistant\n{a}<|im_end|>"


def avg_logprob(model, tokenizer, text: str, max_len: int = 192) -> float:
    enc = tokenizer(text, return_tensors="pt", truncation=True, max_length=max_len)
    input_ids = enc["input_ids"]
    if input_ids.shape[1] < 2:
        return 0.0
    with torch.no_grad():
        logits = model(input_ids=input_ids).logits[:, :-1, :]
        targets = input_ids[:, 1:]
        log_probs = F.log_softmax(logits, dim=-1)
        token_lp = log_probs.gather(-1, targets.unsqueeze(-1)).squeeze(-1)
        return float(token_lp.mean().item())


def eval_sft(model, tokenizer, records, max_len: int = 192):
    losses = []
    for rec in records:
        txt = format_sft_pair(rec)
        enc = tokenizer(txt, return_tensors="pt", truncation=True, max_length=max_len)
        input_ids = enc["input_ids"]
        if input_ids.shape[1] < 2:
            continue
        with torch.no_grad():
            out = model(input_ids=input_ids, labels=input_ids)
            losses.append(float(out.loss.item()))
    mean_loss = sum(losses) / max(1, len(losses))
    return mean_loss, math.exp(min(20.0, mean_loss))


def eval_dpo(model, tokenizer, pairs, max_len: int = 192):
    wins = 0
    margins = []
    for rec in pairs:
        prompt = str(rec.get("prompt") or "").strip()
        chosen = str(rec.get("chosen") or "").strip()
        rejected = str(rec.get("rejected") or "").strip()
        if not (prompt and chosen and rejected):
            continue
        lp_c = avg_logprob(model, tokenizer, f"<|im_start|>user\n{prompt}<|im_end|>\n<|im_start|>assistant\n{chosen}<|im_end|>", max_len)
        lp_r = avg_logprob(model, tokenizer, f"<|im_start|>user\n{prompt}<|im_end|>\n<|im_start|>assistant\n{rejected}<|im_end|>", max_len)
        margin = lp_c - lp_r
        margins.append(margin)
        if margin > 0:
            wins += 1
    acc = (wins / max(1, len(margins))) * 100.0
    avg_m = sum(margins) / max(1, len(margins))
    return acc, avg_m


def generate_sample(model, tokenizer, prompt: str, max_new_tokens: int = 80) -> str:
    txt = f"<|im_start|>system\nYou are Noctis, a high-assurance technical & clinical assistant.<|im_end|>\n<|im_start|>user\n{prompt}<|im_end|>\n<|im_start|>assistant\n"
    enc = tokenizer(txt, return_tensors="pt", truncation=True, max_length=256)
    with torch.no_grad():
        out = model.generate(
            **enc,
            max_new_tokens=max_new_tokens,
            do_sample=False,
            pad_token_id=tokenizer.eos_token_id,
        )
    gen = out[0][enc["input_ids"].shape[1]:]
    return tokenizer.decode(gen, skip_special_tokens=True).strip()


def main():
    t0 = time.time()
    print(f"[EVAL] Loading tokenizer & baseline {BASE_MODEL} on CPU (RTX 2060 stays 100% free for live trainer)...", flush=True)
    tokenizer = AutoTokenizer.from_pretrained(BASE_MODEL)
    if tokenizer.pad_token is None:
        tokenizer.pad_token = tokenizer.eos_token

    sft_rows = load_jsonl(SFT_PATH)
    dpo_rows = load_jsonl(DPO_PATH)
    # Deterministic held-out slices matching tail of corpus
    sft_val = sft_rows[-24:]
    dpo_val = dpo_rows[-16:]

    sample_prompts = [
        "A terminated sysadmin account stayed active for 14 days. Which NIST SP 800-53 control failed and what is the immediate action?",
        "68-year-old male with crushing chest pain and BP 84/52, no labs provided yet. State top differential and safety rule.",
        "Tesla Model 3 shows P0AA6 isolation fault near the orange cable. What is the mandatory first safety step?",
    ]

    base_model = AutoModelForCausalLM.from_pretrained(BASE_MODEL, torch_dtype=torch.float32)
    base_model.eval()
    base_loss, base_ppl = eval_sft(base_model, tokenizer, sft_val)
    base_dpo_acc, base_dpo_margin = eval_dpo(base_model, tokenizer, dpo_val)
    base_gens = [generate_sample(base_model, tokenizer, p) for p in sample_prompts]
    print(f"[BASELINE] sft_loss={base_loss:.4f} | ppl={base_ppl:.2f} | dpo_acc={base_dpo_acc:.1f}% | dpo_margin={base_dpo_margin:+.4f}", flush=True)

    print(f"[EVAL] Attaching promoted Noctis LoRA adapter from {ADAPTER_DIR}...", flush=True)
    peft_model = PeftModel.from_pretrained(base_model, str(ADAPTER_DIR))
    merged_model = peft_model.merge_and_unload()
    merged_model.eval()

    lora_loss, lora_ppl = eval_sft(merged_model, tokenizer, sft_val)
    lora_dpo_acc, lora_dpo_margin = eval_dpo(merged_model, tokenizer, dpo_val)
    lora_gens = [generate_sample(merged_model, tokenizer, p) for p in sample_prompts]
    print(f"[NOCTIS-LORA] sft_loss={lora_loss:.4f} | ppl={lora_ppl:.2f} | dpo_acc={lora_dpo_acc:.1f}% | dpo_margin={lora_dpo_margin:+.4f}", flush=True)

    # Export standalone merged HuggingFace model bundle (fp16 for fast vLLM / Ollama serving)
    MERGED_DIR.mkdir(parents=True, exist_ok=True)
    merged_model.half().save_pretrained(str(MERGED_DIR), safe_serialization=True)
    tokenizer.save_pretrained(str(MERGED_DIR))

    report = {
        "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "base_model": BASE_MODEL,
        "adapter_dir": str(ADAPTER_DIR),
        "merged_export_dir": str(MERGED_DIR),
        "eval_counts": {"sft_held_out": len(sft_val), "dpo_held_out": len(dpo_val)},
        "baseline": {
            "sft_loss": round(base_loss, 4),
            "perplexity": round(base_ppl, 2),
            "dpo_accuracy_pct": round(base_dpo_acc, 1),
            "dpo_avg_margin": round(base_dpo_margin, 4),
        },
        "noctis_lora_merged": {
            "sft_loss": round(lora_loss, 4),
            "perplexity": round(lora_ppl, 2),
            "dpo_accuracy_pct": round(lora_dpo_acc, 1),
            "dpo_avg_margin": round(lora_dpo_margin, 4),
        },
        "delta": {
            "sft_loss_change": round(lora_loss - base_loss, 4),
            "sft_loss_reduction_pct": round(((base_loss - lora_loss) / max(1e-9, base_loss)) * 100.0, 2),
            "perplexity_reduction_pct": round(((base_ppl - lora_ppl) / max(1e-9, base_ppl)) * 100.0, 2),
            "dpo_accuracy_gain_pts": round(lora_dpo_acc - base_dpo_acc, 1),
            "dpo_margin_gain": round(lora_dpo_margin - base_dpo_margin, 4),
        },
        "side_by_side_samples": [
            {"prompt": p, "baseline": bg[:240], "noctis_lora": lg[:240]}
            for p, bg, lg in zip(sample_prompts, base_gens, lora_gens)
        ],
        "duration_sec": round(time.time() - t0, 2),
    }

    report_path = MERGED_DIR / "eval_ab_report.json"
    report_path.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(f"[EXPORTED] Standalone merged FP16 model + eval report -> {MERGED_DIR}", flush=True)
    print(json.dumps(report["delta"], indent=2), flush=True)


if __name__ == "__main__":
    main()
