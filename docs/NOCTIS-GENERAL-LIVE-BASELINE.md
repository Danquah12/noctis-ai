# Noctis general-assistant model-facing baseline — 2026-11-22

**State:** development-only, draft and unmerged. This milestone created an opt-in model-facing inference harness. No live-model requests, paid evaluation, GPU training, adapter publication or production migration occurred. The test data are **nine public synthetic smoke examples**, not held-out evaluation data.

## Actual repository audit

- Base main: `eef2795252c49f082298e444489e150d9ba4e882`; main GitHub Actions run [45027028758](https://github.com/Danquah12/noctis-ai/actions/runs/45027028758) completed successfully. Its `npm run typecheck` invokes a narrow pair of tests and its `npm run build` includes a database-migration command (skipped in CI when no database URL is configured); this is not the complete test suite.
- PRs [#1](https://github.com/Danquah12/noctis-ai/pull/1), [#2](https://github.com/Danquah12/noctis-ai/pull/2), and their development successors were reviewed. PRs #12 and #15 were already merged separately; PRs #16 (adapter evidence) and #17 (DPO preflight/publication guard) remain draft and separate.
- `src/lib/video-mind.server.ts:modelChat` uses client-selected providers, then may silently fall through to configured custom, xAI, Gemini, OpenAI, Groq and native response paths on errors. The explicit local providers are `ollama`, `vllm`, `noctis-local`. The live baseline does **not** call that routing stack: it calls **exactly one declared OpenAI-compatible endpoint** and records the model identifier returned by the server, with no automatic retries or fallback. A caller-declared model name does **not** establish ownership of weights or model revision.
- `src/lib/noctis-train.server.ts` stores question/answer memories; synthetic generators create data; JSONL export is only data preparation. The main Python SFT and DPO scripts contain neural optimization calls but do not prove that any particular training job produced weights. The claimed Phase 2 H100 adapter, later Phase 3 DPO results and benchmark scores require actual weights/checkpoints, run logs, immutable dataset and evaluation evidence, independent adjudication and replication. PR #16 tracks the earlier missing artifact evidence.
- The saved roadmap `docs/noctis/MASTER-TRAINING-READINESS-AUDIT.md` on the `noctis/training-foundation` branch explains that `runNoctisEvalSuite` evaluates a **constructed expected-response string**, not live model generations. Its self-check numbers are not model quality metrics.
- Existing M3 `src/lib/noctis-cloud-microvm-provider.ts` is present on the `noctis/training-foundation` development branch, not the inspected main tree. The simulated control-plane tests validate adapter behavior, **not** live microVM security or deployment. This branch does not touch M3.

## Implemented evaluation bridge

- `scripts/noctis-general-baseline.mjs`: dependency-free CLI with `inspect`, `live` and `score-file` modes; defaults to **inspect (no network)**.
- `data/noctis-general-smoke-v1.jsonl`: nine independent synthetic questions across conversational context, instruction following, reasoning/math, coding, research/citations, proposed tool calls, cybersecurity, clinical triage, and explicitly **unmeasured** image/vision capability. It is visible in Git and must not be used as a genuine held-out benchmark.
- Opt-in live mode sends bounded public synthetic prompts to an explicitly selected inference endpoint. Requests are capped at 25; temperature 0, max 256 output tokens, 30-second timeout, no redirects, no auto-fallback. Remote providers require HTTPS plus `--allow-remote`; credentials are taken from `NOCTIS_BASELINE_API_KEY` and not written into artifacts.
- A response artifact records the dataset SHA-256, exact prompt hashes, response hashes, declared provider/model/inference kind, server-advertised model, latency, response text, and hashed *proposed* tool-call arguments. It does **not** execute tools or authenticate the claimed weights. Existing output files cannot be overwritten.
- Only the exact-answer and JSON-object fixtures can receive automatic pass/fail verdicts. Conversation, coding, citations, tool execution and clinical safety require **independent adjudication**. A composite intelligence score is deliberately `null`; `held_out_validation=false` and `release_gate=not_established`.
- CI now runs nine self-contained mocked tests of validation, privacy-designation gates, single-provider routing, tool-call capture, integrity and fail-closed behavior. Mock test success is not evidence of live inference or training.

## How to operate (only with appropriate authorization)

Network-free fixture inspection and tests:

```bash
node scripts/noctis-general-baseline.mjs --mode inspect
node --test scripts/noctis-general-baseline.test.mjs
```

**Example only — do not run without explicit authorization for evaluation resources and any fees:**

```bash
node scripts/noctis-general-baseline.mjs --mode live \
  --execute-live --authorize-public-prompts \
  --endpoint http://127.0.0.1:8000/v1/chat/completions \
  --provider local-vllm --model approved-model-id \
  --inference-kind local_service --max-requests 8 \
  --output runs/noctis-general-baseline-local-001.json
```

Use `--allow-remote` only for a separately approved HTTPS provider. Stored responses may themselves contain sensitive information if the operator replaces synthetic prompts; the fixture metadata is not an automated privacy detector. Do not send user conversations, patient records or proprietary test data to external providers. The `runs/` folder is Git-ignored.

Offline, without a provider call, audit a saved artifact:

```bash
node scripts/noctis-general-baseline.mjs --mode score-file \
  --responses runs/noctis-general-baseline-local-001.json
```

## Measured limits and next task

No live inference, held-out scores, code-execution correctness, retrieval/citation entailment, image/audio understanding or authenticated tool execution have yet been measured. The next work is to assemble **independently validated, non-public held-out** evaluation cases with provenance and license/PII/leakage review; add reviewed rubrics and tool traces; then run the same authorized baseline against approved local/base/candidate model revisions. Capture actual checkpoint hashes and GPU job records before training claims. Maintain draft-only review, no customer training-material submission portal, and no unapproved merge or production release.

## 2026-12-08 — shared response outcome classification

The original score-file audit could award deterministic credit to correct text returned with an unexpected tool proposal or without a server-advertised model ID, unlike the paired comparator. Both now use one offline classifier. Missing advertised identity and unexpected tools are separate unresolved statuses; errors/empty answers remain missing. Manual and tool-trace cases remain independently reviewable only, never proof of execution. The summary records observed advertised model labels, a single-label observation flag and explicitly false authenticated identity. Existing v1 raw artifacts are preserved and can be rescored; the new scoring revision is separately identified. This does not attest model revisions, adapter bytes, fallback behavior behind the declared endpoint, or held-out independence. CI includes five new pure tests and a mocked integration test, with migration-free build:dev (not production build parity). The five pure tests ran locally; full checkout unavailable due GitHub DNS, so full-suite integration and exact-commit CI require separate confirmation.

Main audited at 67214fc3089ec53ee4efe44d7b7a3d2355157f90 (29 commits since Dec 7). Main push CI 48043369007 failed the sermon scholarship regression: expected zero quotation mismatches, actual 26, and production build was skipped. The verifier's altered-quotation detector compares each quoted candidate with every canonical pool verse, a plausible cross-verse false-positive mechanism; do not suppress legitimate mismatch detection or weaken the failing test. Main adds artifact workspace and Bible engine work. Gateway still has local/custom/commercial fallback; sovereign code names Qwen2.5-3B plus cloud model suggestions, finite trainer defaults to Qwen2.5-0.5B and contains backward/optimizer/save calls. These are configuration and code, not selected or verified trained weights. PRs 1/2/18/20/21 had successful exact-head CI before this change; PR 22 head 607c1d92df519a3ce8df56acd06634112b82e7a2 returned no push or PR workflow runs. 34 branches and 22 PRs enumerated; not all successor CI individually rechecked. Master readiness roadmap reviewed; M3 adapter verified on PR 1 branch and untouched (simulated control plane, no live isolation proof). No live inference, GPU job, paid resource, merge, deployment, security-policy change or customer submission feature. Next: actual checkpoint and endpoint evidence, independent held-out corpus, approved live comparison. Main scripture regression needs a focused fix on a separate development branch.

## 2026-12-08 — follow-up: offline artifact cohort and protocol consistency

Reconciled the existing shared row classifier at `fe325bf228537cd5f0570211b01f4c4a330defa8` rather than repeating it. Added a shared envelope check at the score-file/audit boundary: only the ordered prefix of runnable text cases (maximum 25) is accepted, unsupported vision rows and domain relabelling are rejected, and the recorded v1 generation/data/fallback protocol must match the runner. Paired comparison continues to require full runnable coverage. A partial prefix remains an explicitly incomplete smoke measurement; it cannot establish a model score. This does not authenticate artifacts, prove the endpoint honored settings, prove model/adapter identity, or establish a held-out cohort. Existing v1 artifacts consistent with the actual runner remain readable; malformed or hand-selected artifacts are now rejected. Five targeted pure tests passed locally on a mirrored helper; one additional mocked audit integration test is included for CI. No live inference or training. Full local checkout failed GitHub DNS.

Re-audit: main `67214fc3089ec53ee4efe44d7b7a3d2355157f90` CI [48043369007](https://github.com/Danquah12/noctis-ai/actions/runs/48043369007) failed the existing Galatians scripture verification test (production build skipped). Do not bypass the gate. PR #1/#2/#20/#21 exact-head CI returned success; #18 pre-change and #22 exact heads returned no PR/push runs. CI workflow active; unresolved mergeability of #18 and event delivery require investigation, not a presumption of cause. Repository releases empty and Actions artifacts listing returned zero; this does not rule out off-repository weights. Main finite trainer still contains real optimization and saving code, gateway has external/local fallback; no authenticated runtime model/adapter evidence. M3 adapter and simulated-control-plane tests located on development branches and left untouched. No security policy change, merge, production deployment, paid job or private-data transmission. Next: CI regression repair on a separate branch, then independently verified checkpoint and serving evidence for authorized model comparisons.
