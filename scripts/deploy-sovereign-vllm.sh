#!/usr/bin/env bash
# ============================================================================
# Noctis Sovereign 14B / 32B Cloud GPU vLLM One-Command Launcher
# Usage:
#   ./scripts/deploy-sovereign-vllm.sh [14b|32b]
# Then set in Vercel Production:
#   vercel env add NOCTIS_SOVEREIGN_LLM_URL production   # https://<gpu-host>:8000/v1
#   vercel env add NOCTIS_SOVEREIGN_LLM_KEY production   # <your-bearer-token>
#   vercel env add NOCTIS_SOVEREIGN_MODEL production     # noctis-14b-sovereign
# ============================================================================
set -euo pipefail

TIER="${1:-14b}"
if [ "$TIER" = "32b" ]; then
  BASE_MODEL="Qwen/Qwen2.5-32B-Instruct"
  SERVED_NAME="noctis-32b-sovereign"
  MAX_LEN="16384"
else
  BASE_MODEL="Qwen/Qwen2.5-14B-Instruct"
  SERVED_NAME="noctis-14b-sovereign"
  MAX_LEN="16384"
fi

API_KEY="${NOCTIS_API_KEY:-$(openssl rand -hex 24)}"
PORT="${NOCTIS_PORT:-8000}"

echo "[Noctis Sovereign vLLM] Building container for ${BASE_MODEL} (${SERVED_NAME})..."
docker build -f docker/Dockerfile.noctis-vllm -t noctis-vllm:latest .

echo "[Noctis Sovereign vLLM] Starting GPU container on port ${PORT}..."
docker rm -f noctis-sovereign-vllm >/dev/null 2>&1 || true
docker run -d \
  --name noctis-sovereign-vllm \
  --gpus all \
  --restart unless-stopped \
  -p "${PORT}:8000" \
  -e NOCTIS_BASE_MODEL="${BASE_MODEL}" \
  -e NOCTIS_SERVED_NAME="${SERVED_NAME}" \
  -e NOCTIS_MAX_MODEL_LEN="${MAX_LEN}" \
  -e NOCTIS_API_KEY="${API_KEY}" \
  -v "${HOME}/.cache/huggingface:/root/.cache/huggingface" \
  noctis-vllm:latest

echo ""
echo "✅ Noctis Sovereign vLLM launched!"
echo "   Model:  ${SERVED_NAME} (${BASE_MODEL})"
echo "   URL:    http://<your-gpu-host>:${PORT}/v1"
echo "   Health: http://<your-gpu-host>:${PORT}/health"
echo "   Key:    ${API_KEY}"
