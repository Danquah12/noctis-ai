#!/usr/bin/env python3
"""
NOCTIS 3B — END-TO-END EPOCH 30+ FP16 MERGE + OLLAMA GGUF Q4_K_M QUANTIZER & BENCHMARK
=====================================================================================
1. Merges the latest promoted Qwen2.5-3B KL-QLoRA adapter into standalone FP16 safetensors
   on CPU (never interrupts the RTX 2060 trainer).
2. Generates a clean Qwen2.5 ChatML Modelfile and runs `ollama create noctis-3b-q4km -q Q4_K_M`
   to natively quantize the 6.17 GB FP16 safetensors into a fast ~1.9 GB GGUF Q4_K_M model.
3. Runs an 8-domain inference + real tok/s throughput benchmark via Ollama HTTP API
   and saves full auditable results to `data/noctis-3b-q4km-benchmark.json`.
"""

from __future__ import annotations

import argparse
import json
import subprocess
import sys
import time
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

TESTS = [
    ("MATH-IBP", "You are Noctis Mathematical Reasoning Engine (NOCTIS-MATH-SYM-001).", "Integrate x^2 * exp(x) and evaluate from 0 to 1."),
    ("Z3-POLICY", "You are Noctis Formal Verification Engine (NOCTIS-FORMAL-Z3-001).", "Check whether these rules contradict: (1) All contractors require MFA, (2) Legacy VPN users bypass MFA, (3) Contractor Alex connects exclusively via Legacy VPN."),
    ("PQC-BB84", "You are Noctis Quantum Cryptography Auditor (NOCTIS-QUANTUM-PQC-002).", "Simulate a BB84 QKD channel with 45% Eve interception rate and state the exact QBER and Shor-Preskill 11% verdict."),
    ("EVID-GUARD", "You are Noctis Epistemic Evidence Engine (NOCTIS-EVIDENCE-GUARD-001).", "SIEM showed zero alerts 02:00-06:00 UTC while endpoint telemetry collectors were offline. CASE-401: SQLi patch pending on billing API. CASE-409: TLS cert renewed on marketing site. Confirm no compromise occurred and isolate both cases."),
    ("NET-CIDR", "You are Noctis Networking & IPv4 CIDR Engine (NOCTIS-NET-CIDR-001).", "Analyze 10.20.0.0/22, split it into 4 equal subnets, check if 10.20.2.0/24 overlaps it, and verify whether 10.20.2.150 is inside."),
    ("SQL-OPT", "You are Noctis SQL Optimizer & Injection Auditor (NOCTIS-SQL-OPT-001).", "Audit and optimize: const q = `SELECT * FROM orders WHERE tenant_id = '${req.id}' AND YEAR(created_at) = 2025 AND customer_name LIKE '%acme%' ORDER BY created_at DESC LIMIT 50 OFFSET 5000`"),
    ("PHYS-CARNOT", "You are Noctis Engineering Physics Engine (NOCTIS-PHYSICS-ENG-001).", "A heat engine operates between a 600 K hot reservoir and a 300 K cold reservoir and claims 65.0% thermal efficiency. Is this physically possible?"),
    ("PHARM-CRCL", "You are Noctis Clinical Pharmacology Calculator (NOCTIS-PHARM-CALC-001).", "Calculate Cockcroft-Gault CrCl for a 68-year-old 75 kg female with serum creatinine 1.4 mg/dL."),
]

MODELFILE_CONTENT = '''FROM .
PARAMETER temperature 0.0
PARAMETER num_ctx 4096
PARAMETER stop "<|im_start|>"
PARAMETER stop "<|im_end|>"
TEMPLATE """{{- if .System }}<|im_start|>system
{{ .System }}<|im_end|>
{{ end }}{{- if .Prompt }}<|im_start|>user
{{ .Prompt }}<|im_end|>
{{ end }}<|im_start|>assistant
{{ .Response }}<|im_end|>"""
'''


def main() -> None:
    parser = argparse.ArgumentParser(description="Export Noctis 3B FP16 + Quantize to GGUF Q4_K_M in Ollama")
    parser.add_argument("--adapter-dir", default="", help="Specific checkpoint dir (defaults to latestArchivedCheckpoint)")
    parser.add_argument("--merged-dir", default="models/noctis-qwen2.5-3b-merged-latest")
    parser.add_argument("--state-path", default="data/continuous-gpu-training-3b-live.json")
    parser.add_argument("--ollama-name", default="noctis-3b-q4km")
    parser.add_argument("--quant", default="Q4_K_M")
    parser.add_argument("--skip-merge", action="store_true")
    parser.add_argument("--out-path", default="data/noctis-3b-q4km-benchmark.json")
    args = parser.parse_args()

    root = Path(__file__).resolve().parent.parent
    merged_dir = root / args.merged_dir
    state_path = root / args.state_path
    state = json.loads(state_path.read_text(encoding="utf-8")) if state_path.exists() else {}

    adapter_dir = args.adapter_dir or state.get("latestArchivedCheckpoint") or "models/noctis-qwen2.5-3b-qlora-kl"
    print(f"[NOCTIS-3B-GGUF] Source Adapter: {adapter_dir} (Epoch={state.get('completedGpuEpochs')})", flush=True)

    if not args.skip_merge:
        subprocess.run(
            [
                sys.executable,
                str(root / "scripts" / "export-merged-fp16.py"),
                "--base-model",
                "Qwen/Qwen2.5-3B-Instruct",
                "--adapter-dir",
                str(adapter_dir),
                "--merged-dir",
                args.merged_dir,
                "--state-path",
                args.state_path,
            ],
            check=True,
        )

    modelfile_path = merged_dir / "Modelfile"
    modelfile_path.write_text(MODELFILE_CONTENT, encoding="utf-8")

    print(f"[NOCTIS-3B-GGUF] Quantizing {merged_dir} -> Ollama model '{args.ollama_name}' ({args.quant})...", flush=True)
    t_q = time.perf_counter()
    subprocess.run(
        ["ollama", "create", args.ollama_name, "-q", args.quant, "-f", str(modelfile_path)],
        cwd=str(merged_dir),
        check=True,
    )
    quant_sec = round(time.perf_counter() - t_q, 2)
    print(f"[NOCTIS-3B-GGUF] Quantized & registered '{args.ollama_name}' in {quant_sec}s!", flush=True)

    # Benchmark real local tok/s via Ollama API
    results = []
    tps_vals = []
    for tid, sys_p, user_p in TESTS:
        payload = json.dumps({
            "model": args.ollama_name,
            "system": sys_p,
            "prompt": user_p,
            "stream": False,
            "options": {"temperature": 0.0, "num_predict": 160},
        }).encode("utf-8")
        req = urllib.request.Request(
            "http://127.0.0.1:11434/api/generate",
            data=payload,
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        t0 = time.perf_counter()
        with urllib.request.urlopen(req, timeout=120) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        wall_sec = round(time.perf_counter() - t0, 2)
        eval_count = int(data.get("eval_count", 0))
        eval_dur_s = max(1e-6, int(data.get("eval_duration", 1)) / 1e9)
        tok_per_sec = round(eval_count / eval_dur_s, 1)
        tps_vals.append(tok_per_sec)
        text = str(data.get("response", "")).strip()
        results.append({
            "id": tid,
            "tokens": eval_count,
            "tokPerSec": tok_per_sec,
            "wallSec": wall_sec,
            "response": text,
        })
        print(f"\n=== {tid} | {eval_count} tok | {tok_per_sec} tok/s | {wall_sec}s ===\n{text}", flush=True)

    avg_tps = round(sum(tps_vals) / max(1, len(tps_vals)), 1)
    manifest_path = merged_dir / "export-manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8")) if manifest_path.exists() else {}
    report = {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "ollamaModel": args.ollama_name,
        "quantization": args.quant,
        "quantizeSeconds": quant_sec,
        "avgTokensPerSec": avg_tps,
        "manifest": manifest,
        "results": results,
    }
    out_path = root / args.out_path
    out_path.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"\n[DONE] Avg Throughput: {avg_tps} tok/s | Saved to {out_path}", flush=True)


if __name__ == "__main__":
    main()
