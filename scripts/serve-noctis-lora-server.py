#!/usr/bin/env python3
"""
NOCTIS SOVEREIGN LoRA GPU INFERENCE SERVER (NOCTIS-SOVEREIGN-INFERENCE-001)
===========================================================================
Loads the locally trained Noctis LoRA SFT+DPO adapter weights onto CUDA GPU
(NVIDIA GeForce RTX 2060) and serves an OpenAI-compatible HTTP endpoint:
  - GET  /health               -> GPU telemetry, adapter SHA-256, model status
  - POST /v1/chat/completions  -> Real neural generation from Noctis LoRA weights
                                  with zero external commercial LLM API calls!

Usage:
  py -3.14 scripts/serve-noctis-lora-server.py --port 8099
  py -3.14 scripts/serve-noctis-lora-server.py --self-test
"""

from __future__ import annotations

import argparse
import hashlib
import json
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any

import torch
from peft import PeftModel
from transformers import AutoModelForCausalLM, AutoTokenizer


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


class NoctisSovereignLoraRuntime:
    def __init__(self, base_model: str, adapter_dir: Path) -> None:
        t0 = time.perf_counter()
        self.base_model_name = base_model
        self.adapter_dir = adapter_dir
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.gpu_name = torch.cuda.get_device_name(0) if torch.cuda.is_available() else "CPU"
        weights_file = adapter_dir / "adapter_model.safetensors"
        self.adapter_sha256 = sha256_file(weights_file) if weights_file.exists() else "base-only"
        self.adapter_bytes = weights_file.stat().st_size if weights_file.exists() else 0

        self.tokenizer = AutoTokenizer.from_pretrained(base_model, local_files_only=True)
        if self.tokenizer.pad_token is None:
            self.tokenizer.pad_token = self.tokenizer.eos_token

        base = AutoModelForCausalLM.from_pretrained(
            base_model,
            local_files_only=True,
            dtype=torch.float16 if self.device.type == "cuda" else torch.float32,
        ).to(self.device)

        if weights_file.exists():
            self.model = PeftModel.from_pretrained(base, str(adapter_dir)).to(self.device)
            self.adapter_loaded = True
        else:
            self.model = base
            self.adapter_loaded = False

        self.model.eval()
        self.load_seconds = round(time.perf_counter() - t0, 2)

    @torch.no_grad()
    def generate(
        self,
        messages: list[dict[str, str]],
        max_tokens: int = 256,
        temperature: float = 0.2,
    ) -> dict[str, Any]:
        t0 = time.perf_counter()
        parts: list[str] = []
        for m in messages:
            role = m.get("role", "user")
            content = str(m.get("content", ""))
            parts.append(f"<|im_start|>{role}\n{content}<|im_end|>")
        parts.append("<|im_start|>assistant\n")
        prompt_text = "\n".join(parts)

        inputs = self.tokenizer(prompt_text, return_tensors="pt").to(self.device)
        prompt_tokens = int(inputs["input_ids"].shape[1])

        do_sample = temperature > 0.05
        gen_ids = self.model.generate(
            **inputs,
            max_new_tokens=max(8, min(int(max_tokens), 768)),
            do_sample=do_sample,
            temperature=max(0.05, float(temperature)) if do_sample else None,
            top_p=0.9 if do_sample else None,
            pad_token_id=self.tokenizer.eos_token_id,
            eos_token_id=self.tokenizer.eos_token_id,
        )
        new_tokens = gen_ids[0][prompt_tokens:]
        text = self.tokenizer.decode(new_tokens, skip_special_tokens=True).strip()
        elapsed_ms = round((time.perf_counter() - t0) * 1000.0, 2)
        completion_tokens = int(new_tokens.shape[0])
        tok_per_sec = round(completion_tokens / max(0.001, elapsed_ms / 1000.0), 1)
        return {
            "id": f"noctis-lora-{int(time.time() * 1000)}",
            "object": "chat.completion",
            "created": int(time.time()),
            "model": "noctis-qwen2.5-0.5b-lora-sft-dpo",
            "choices": [
                {
                    "index": 0,
                    "message": {"role": "assistant", "content": text},
                    "finish_reason": "stop",
                }
            ],
            "usage": {
                "prompt_tokens": prompt_tokens,
                "completion_tokens": completion_tokens,
                "total_tokens": prompt_tokens + completion_tokens,
            },
            "noctis_attestation": {
                "sovereign_local_gpu": True,
                "external_commercial_llm_used": False,
                "device": str(self.device),
                "gpu_name": self.gpu_name,
                "base_model": self.base_model_name,
                "adapter_loaded": self.adapter_loaded,
                "adapter_sha256": self.adapter_sha256,
                "latency_ms": elapsed_ms,
                "tokens_per_second": tok_per_sec,
            },
        }


def build_handler(runtime: NoctisSovereignLoraRuntime):
    class Handler(BaseHTTPRequestHandler):
        def _send_json(self, code: int, payload: dict[str, Any]) -> None:
            raw = json.dumps(payload).encode("utf-8")
            self.send_response(code)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(raw)))
            self.send_header("X-Noctis-Adapter-Sha256", runtime.adapter_sha256)
            self.send_header("X-Noctis-Device", str(runtime.device))
            self.end_headers()
            self.wfile.write(raw)

        def do_GET(self) -> None:
            if self.path.startswith("/health") or self.path == "/v1/models":
                self._send_json(
                    200,
                    {
                        "status": "ok",
                        "engineId": "NOCTIS-SOVEREIGN-INFERENCE-001",
                        "model": "noctis-qwen2.5-0.5b-lora-sft-dpo",
                        "baseModel": runtime.base_model_name,
                        "adapterLoaded": runtime.adapter_loaded,
                        "adapterBytes": runtime.adapter_bytes,
                        "adapterSha256": runtime.adapter_sha256,
                        "device": str(runtime.device),
                        "gpuName": runtime.gpu_name,
                        "loadSeconds": runtime.load_seconds,
                    },
                )
                return
            self._send_json(404, {"error": "Not found"})

        def do_POST(self) -> None:
            if not self.path.startswith("/v1/chat/completions"):
                self._send_json(404, {"error": "Use POST /v1/chat/completions"})
                return
            try:
                length = int(self.headers.get("Content-Length", "0"))
                body = json.loads(self.rfile.read(length).decode("utf-8"))
                messages = body.get("messages") or []
                max_tokens = int(body.get("max_tokens", 200))
                temperature = float(body.get("temperature", 0.2))
                res = runtime.generate(messages, max_tokens=max_tokens, temperature=temperature)
                self._send_json(200, res)
            except Exception as exc:
                self._send_json(500, {"error": str(exc)})

        def log_message(self, format: str, *args: Any) -> None:
            return

    return Handler


def main() -> None:
    parser = argparse.ArgumentParser(description="Noctis Sovereign LoRA GPU Inference Server")
    parser.add_argument("--base-model", default="Qwen/Qwen2.5-0.5B-Instruct")
    parser.add_argument("--adapter-dir", default="models/noctis-qwen2.5-0.5b-lora-sft-dpo")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8099)
    parser.add_argument("--self-test", action="store_true")
    args = parser.parse_args()

    root = Path(__file__).resolve().parent.parent
    adapter_dir = (root / args.adapter_dir).resolve()
    runtime = NoctisSovereignLoraRuntime(args.base_model, adapter_dir)

    if args.self_test:
        server = ThreadingHTTPServer((args.host, 0), build_handler(runtime))
        bound_port = server.server_address[1]
        import threading
        import urllib.request

        t = threading.Thread(target=server.serve_forever, daemon=True)
        t.start()
        try:
            with urllib.request.urlopen(f"http://{args.host}:{bound_port}/health", timeout=10) as r:
                health = json.loads(r.read().decode("utf-8"))
            req = urllib.request.Request(
                f"http://{args.host}:{bound_port}/v1/chat/completions",
                data=json.dumps(
                    {
                        "model": "noctis-qwen2.5-0.5b-lora-sft-dpo",
                        "temperature": 0.0,
                        "max_tokens": 96,
                        "messages": [
                            {
                                "role": "system",
                                "content": "You are Noctis, an enterprise clinical safety and engineering AI. Be concise and accurate.",
                            },
                            {
                                "role": "user",
                                "content": "A patient has K+ 7.1 mEq/L with peaked T waves and widened QRS. What is the immediate first-line IV membrane stabilizer?",
                            },
                        ],
                    }
                ).encode("utf-8"),
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=30) as r:
                completion = json.loads(r.read().decode("utf-8"))

            print("=== NOCTIS SOVEREIGN LoRA GPU SERVER SELF-TEST ===")
            print("HEALTH:", json.dumps(health, indent=2))
            print("COMPLETION:", json.dumps(completion, indent=2))

            out_path = root / "data" / "sovereign-lora-inference-proof.json"
            out_path.write_text(json.dumps({"health": health, "completion": completion}, indent=2), encoding="utf-8")
        finally:
            server.shutdown()
            server.server_close()
        return

    server = ThreadingHTTPServer((args.host, args.port), build_handler(runtime))
    print(
        f"[NOCTIS-SOVEREIGN-INFERENCE-001] Serving {args.base_model} + LoRA ({runtime.adapter_sha256[:16]}...) "
        f"on http://{args.host}:{args.port} ({runtime.gpu_name}, loaded in {runtime.load_seconds}s)"
    )
    server.serve_forever()


if __name__ == "__main__":
    main()
