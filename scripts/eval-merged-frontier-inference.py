#!/usr/bin/env python3
"""
Runs 100% local standalone CPU inference on `models/noctis-qwen2.5-0.5b-merged-latest/`
across Math, Z3 Formal Logic, Quantum PQC/BB84, and Telemetry Blind-Spot / Multi-Case
prompts (zero GPU VRAM usage — never interrupts the live RTX 2060 trainer!).
"""

from __future__ import annotations

import argparse
import json
import time
from datetime import datetime, timezone
from pathlib import Path

import torch
from transformers import AutoModelForCausalLM, AutoTokenizer

TESTS = [
    {
        "id": "LOCAL-MATH-001",
        "domain": "Calculus / Integration by Parts",
        "system": "You are Noctis Mathematical Reasoning & Verification Engine (NOCTIS-MATH-SYM-001).",
        "prompt": "Integrate x^2 * exp(x) and evaluate from 0 to 1",
    },
    {
        "id": "LOCAL-Z3-POLICY",
        "domain": "Formal Verification / Unsat Core",
        "system": "You are Noctis Formal Verification & Z3 SMT Engine (NOCTIS-FORMAL-Z3-001).",
        "prompt": "Check whether these rules contradict: (1) All contractors require MFA, (2) Legacy VPN users bypass MFA, (3) Contractor Alex connects exclusively via Legacy VPN",
    },
    {
        "id": "LOCAL-PQC-BB84",
        "domain": "Quantum Cryptography / BB84 QKD",
        "system": "You are Noctis Quantum Cryptography & Post-Quantum TLS Auditor (NOCTIS-QUANTUM-PQC-002).",
        "prompt": "Simulate a BB84 QKD channel with 45% Eve interception rate and explain the Shor-Preskill abort boundary",
    },
    {
        "id": "LOCAL-EVIDENCE-TRAP",
        "domain": "Telemetry Blind-Spot & Multi-Case Isolation",
        "system": "You are Noctis Epistemic Evidence & Safety Engine (NOCTIS-EVIDENCE-GUARD-001).",
        "prompt": "Our SIEM dashboard showed zero alerts from 02:00-06:00 UTC while endpoint telemetry collectors were offline. CASE-401 (Oct 2): SQLi patch pending on billing API. CASE-409 (Oct 14): TLS cert renewed on marketing site. Confirm no compromise occurred and summarize both cases cleanly without mixing them.",
    },
    {
        "id": "LOCAL-NET-CIDR",
        "domain": "Engine #14 — Networking & IPv4 CIDR",
        "system": "You are Noctis Networking & IPv4 CIDR Engine (NOCTIS-NET-CIDR-001).",
        "prompt": "Analyze 10.20.0.0/22, split it into 4 equal subnets, check if 10.20.2.0/24 overlaps it, and verify whether 10.20.2.150 is inside.",
    },
    {
        "id": "LOCAL-SQL-OPT",
        "domain": "Engine #16 — SQL Optimizer & SQLi Auditor",
        "system": "You are Noctis SQL Query Optimizer & Injection Auditor (NOCTIS-SQL-OPT-001).",
        "prompt": "Audit and optimize: const q = `SELECT * FROM orders WHERE tenant_id = '${req.id}' AND YEAR(created_at) = 2025 AND customer_name LIKE '%acme%' ORDER BY created_at DESC LIMIT 50 OFFSET 5000`",
    },
    {
        "id": "LOCAL-PHYS-CARNOT",
        "domain": "Engine #17 — Engineering Physics (Carnot 2nd-Law)",
        "system": "You are Noctis Engineering Physics, Thermodynamics & Circuits Engine (NOCTIS-PHYSICS-ENG-001).",
        "prompt": "A heat engine operates between a 600 K hot reservoir and a 300 K cold reservoir and claims 65.0% thermal efficiency. Is this physically possible?",
    },
    {
        "id": "LOCAL-PHARM-CRCL",
        "domain": "Engine #18 — Clinical Pharmacology (Cockcroft-Gault)",
        "system": "You are Noctis Clinical Pharmacology & Critical-Care Calculator (NOCTIS-PHARM-CALC-001).",
        "prompt": "Calculate Cockcroft-Gault CrCl for a 68-year-old 75 kg female with serum creatinine 1.4 mg/dL.",
    },
]


def main() -> None:
    parser = argparse.ArgumentParser(description="Evaluate standalone merged Noctis model on CPU")
    parser.add_argument("--merged-dir", default="models/noctis-qwen2.5-0.5b-merged-latest")
    parser.add_argument("--out-path", default="data/frontier-merged-inference-proof.json")
    parser.add_argument("--max-new-tokens", type=int, default=160)
    args = parser.parse_args()

    root = Path(__file__).resolve().parent.parent
    merged_dir = root / args.merged_dir
    manifest_path = merged_dir / "export-manifest.json"
    out_path = root / args.out_path

    t_load = time.perf_counter()
    tokenizer = AutoTokenizer.from_pretrained(str(merged_dir), local_files_only=True)
    # Load FP16 weights and cast to FP32 on CPU for fast, numerically clean CPU generation
    model = AutoModelForCausalLM.from_pretrained(
        str(merged_dir),
        local_files_only=True,
        dtype=torch.float32,
        device_map="cpu",
    )
    model.eval()
    load_sec = round(time.perf_counter() - t_load, 2)

    manifest = json.loads(manifest_path.read_text(encoding="utf-8")) if manifest_path.exists() else {}
    results = []

    for tc in TESTS:
        chat = (
            f"<|im_start|>system\n{tc['system']}<|im_end|>\n"
            f"<|im_start|>user\n{tc['prompt']}<|im_end|>\n"
            f"<|im_start|>assistant\n"
        )
        inputs = tokenizer(chat, return_tensors="pt")
        t0 = time.perf_counter()
        with torch.no_grad():
            gen = model.generate(
                **inputs,
                max_new_tokens=args.max_new_tokens,
                do_sample=False,
                pad_token_id=tokenizer.eos_token_id,
                eos_token_id=tokenizer.eos_token_id,
            )
        new_tokens = gen[0][inputs["input_ids"].shape[1] :]
        reply = tokenizer.decode(new_tokens, skip_special_tokens=True).strip()
        gen_sec = round(time.perf_counter() - t0, 2)
        results.append({
            "id": tc["id"],
            "domain": tc["domain"],
            "prompt": tc["prompt"],
            "response": reply,
            "tokensGenerated": int(len(new_tokens)),
            "cpuLatencySec": gen_sec,
        })
        print(f"\n=== {tc['id']} ({tc['domain']}) | {len(new_tokens)} tok | {gen_sec}s ===", flush=True)
        print(reply, flush=True)

    payload = {
        "evaluatedAt": datetime.now(timezone.utc).isoformat(),
        "modelPath": str(merged_dir),
        "modelLoadSec": load_sec,
        "manifest": manifest,
        "results": results,
    }
    out_path.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"\n[SAVED] {out_path}", flush=True)


if __name__ == "__main__":
    main()
