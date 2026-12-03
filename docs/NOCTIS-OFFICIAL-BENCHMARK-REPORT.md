# Noctis AI — Official Public HuggingFace Benchmark Report
**Executed:** `2026-12-03T20:12:37.862Z` · **Endpoint:** `https://www.dstrike.app/api/noctis` · **Source:** Unmodified public rows via `datasets-server.huggingface.co`

## Overall Score: **38 / 40 (95%)**
- **Median Latency (P50):** `12380 ms` · **P95 Latency:** `30857 ms`

| Official Public Benchmark | Split | Live Score | Pass Rate |
| :--- | :--- | :---: | :---: |
| **HuggingFaceH4/MATH-500 (Official)** | `test` | **14 / 15** | **93.3%** |
| **openai/openai_humaneval (Official)** | `test` | **10 / 10** | **100%** |
| **allenai/ai2_arc ARC-Challenge (Official)** | `test` | **14 / 15** | **93.3%** |

## Methodology
- **MATH-500:** Live unmodified problems from `HuggingFaceH4/MATH-500` (`test` offset 0–14) verified against official gold answers.
- **HumanEval:** Live unmodified problems from `openai/openai_humaneval` (`test` offset 0–9) verified by executing Noctis's generated Python function against each task's official `check(candidate)` unit test harness.
- **ARC-Challenge:** Live unmodified science reasoning MCQs from `allenai/ai2_arc` (`ARC-Challenge`, `test` offset 0–14).
