#!/usr/bin/env python3
"""Optional offline PyTorch bridge and tiny random-model CPU smoke test.

No downloads, external calls, checkpoints, user data, or foundation-model
training. Requires an already installed PyTorch. Run directly for a synthetic
one-step causal loss/gradient test; never invokes a production trainer.
"""
import json

from noctis_governed_sft_input import InputBlocked, require
from noctis_sft_job_binding import build_completion_only_batch, verify_completion_only_batch


def tensorize_completion_batch(references, *, pad_token_id, max_sequence_length, vocab_size):
    """Convert trusted finite references into checked CPU int64 tensors.

    The caller must preserve reference columns and sampler order. This does
    not authenticate the tokenizer, model, dataset or actual Trainer path.
    """
    import torch

    require(type(vocab_size) is int and vocab_size > 0, "invalid_vocabulary_size")
    batch, audit = build_completion_only_batch(
        references, pad_token_id=pad_token_id, max_sequence_length=max_sequence_length)
    require(pad_token_id < vocab_size and all(
        0 <= token < vocab_size for row in batch["input_ids"] for token in row),
        "token_outside_model_vocabulary")
    tensors = {key: torch.tensor(value, dtype=torch.long, device="cpu")
               for key, value in batch.items()}
    verify_completion_only_batch(
        references, {key: value.tolist() for key, value in tensors.items()},
        pad_token_id=pad_token_id, max_sequence_length=max_sequence_length)
    return tensors, audit


def run_cpu_smoke():
    """Exercise actual autograd, causal shifting and one optimizer update."""
    import torch
    from torch import nn
    from torch.nn import functional as F

    # Two synthetic sequences; EOS and padding deliberately share ID 9.
    refs = [{"input_ids": [1, 5, 2, 6, 9], "prompt_token_count": 3},
            {"input_ids": [1, 2, 7, 9], "prompt_token_count": 2}]
    batch, audit = tensorize_completion_batch(
        refs, pad_token_id=9, max_sequence_length=8, vocab_size=16)
    expected_labels = [[-100, -100, -100, 6, 9], [-100, -100, 7, 9, -100]]
    require(batch["labels"].tolist() == expected_labels, "unexpected_fixture_labels")
    require(all(t.dtype == torch.long and t.device.type == "cpu" for t in batch.values()),
            "unexpected_tensor_type")
    try:
        tensorize_completion_batch(refs, pad_token_id=9, max_sequence_length=8, vocab_size=9)
    except InputBlocked as exc:
        require(str(exc) == "token_outside_model_vocabulary", "wrong_rejection")
    else:
        raise InputBlocked("out_of_vocabulary_not_rejected")

    # Random tiny causal recurrent decoder, not a pretrained foundation model.
    class TinyDecoder(nn.Module):
        def __init__(self):
            super().__init__()
            self.embedding = nn.Embedding(16, 8)
            self.recurrent = nn.GRU(8, 12, batch_first=True)
            self.output = nn.Linear(12, 16)

        def forward(self, ids):
            return self.output(self.recurrent(self.embedding(ids))[0])

    # Do not perturb the caller's global RNG state.
    with torch.random.fork_rng(devices=[]):
        torch.manual_seed(42)
        model = TinyDecoder().cpu().train()
        optimizer = torch.optim.SGD(model.parameters(), lr=0.05)
        before = [p.detach().clone() for p in model.parameters()]
        optimizer.zero_grad(set_to_none=True)
        logits = model(batch["input_ids"])
        logits.retain_grad()
        loss = F.cross_entropy(logits[:, :-1].reshape(-1, 16),
                               batch["labels"][:, 1:].reshape(-1), ignore_index=-100)
        # Independent oracle: positions predict only the four completion IDs.
        positions = [(0, 2, 6), (0, 3, 9), (1, 1, 7), (1, 2, 9)]
        oracle = -torch.stack([F.log_softmax(logits[r, t], dim=-1)[v]
                               for r, t, v in positions]).mean()
        require(bool(torch.isfinite(loss)) and bool(torch.allclose(loss, oracle, atol=1e-6)),
                "causal_loss_oracle_mismatch")
        loss.backward()
        active = logits.grad.abs().sum(dim=-1).ne(0)
        expected_active = torch.zeros_like(active)
        for r, t, _ in positions:
            expected_active[r, t] = True
        require(torch.equal(active, expected_active), "unexpected_logit_gradient_positions")
        require(all(p.grad is not None and bool(torch.isfinite(p.grad).all())
                    for p in model.parameters()), "invalid_parameter_gradient")
        optimizer.step()
        changed = sum(not torch.equal(old, p.detach()) for old, p in zip(before, model.parameters()))
        require(changed > 0, "optimizer_did_not_update_parameters")
        with torch.no_grad():
            after_logits = model(batch["input_ids"])
            after_loss = F.cross_entropy(after_logits[:, :-1].reshape(-1, 16),
                                         batch["labels"][:, 1:].reshape(-1), ignore_index=-100)
        require(bool(torch.isfinite(after_loss)) and float(after_loss) < float(loss.detach()),
                "fixture_loss_did_not_decrease")

    return {"outcome": "synthetic_cpu_optimizer_smoke_passed", "torch_version": str(torch.__version__),
            "device": "cpu", "seed": 42, "rows": audit["rows_checked"],
            "supervised_tokens": audit["supervised_tokens"], "optimizer_steps": 1,
            "changed_parameter_tensors": changed, "loss_before": float(loss.detach()),
            "loss_after": float(after_loss), "causal_loss_oracle_verified": True,
            "logit_gradient_positions_verified": True, "out_of_vocabulary_rejected": True,
            "foundation_model_training_executed": False, "trainer_compatibility_verified": False,
            "checkpoint_written": False, "intelligence_evaluated": False}


if __name__ == "__main__":
    print(json.dumps(run_cpu_smoke(), indent=2, sort_keys=True))
