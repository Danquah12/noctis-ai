#!/usr/bin/env python3
"""Offline SFT job identity contract; never launches training or loads models."""
import argparse
import json
import re
import sys

from noctis_governed_sft_input import (
    InputBlocked, decode_json, digest, is_hash, load_governed_export, require,
)

FIELDS = {"schema", "base_model", "base_revision", "dataset_manifest_sha256",
          "trainer_code_revision", "dependency_lock_sha256", "seed", "epochs",
          "batch_size", "gradient_accumulation", "learning_rate_millionths",
          "lora_rank", "lora_alpha", "max_sequence_length"}
REVISION = re.compile(r"[0-9a-f]{40}\Z")
MODEL = re.compile(r"[A-Za-z0-9][A-Za-z0-9_.-]{0,95}/[A-Za-z0-9][A-Za-z0-9_.-]{0,95}\Z")
BOUNDS = {
    "seed": (0, 2**32 - 1), "epochs": (1, 100), "batch_size": (1, 1024),
    "gradient_accumulation": (1, 1024), "learning_rate_millionths": (1, 100000),
    "lora_rank": (1, 1024), "lora_alpha": (1, 4096),
    "max_sequence_length": (64, 262144),
}


def canonical(value):
    return json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=True).encode("ascii")


def prepare_job(export_dir, config_bytes, expected_config_sha256):
    """Bind exact validated data and a pinned proposed config.

    Returns verified in-memory rows and metadata, not permission to run.
    The model/code/dependency identifiers are declared, not independently fetched.
    """
    require(is_hash(expected_config_sha256), "expected_config_sha256_required")
    require(isinstance(config_bytes, bytes) and 0 < len(config_bytes) <= 16384,
            "invalid_config_size")
    require(digest(config_bytes) == expected_config_sha256, "config_pin_mismatch")
    config = decode_json(config_bytes)
    require(isinstance(config, dict) and set(config) == FIELDS
            and config["schema"] == "noctis.sft.job.v1", "invalid_job_schema")
    model = config["base_model"]
    require(isinstance(model, str) and MODEL.fullmatch(model) is not None
            and all(part not in (".", "..") for part in model.split("/")), "invalid_model_id")
    for field in ("base_revision", "trainer_code_revision"):
        value = config[field]
        require(isinstance(value, str) and REVISION.fullmatch(value) is not None
                and value != "0" * 40, "immutable_revision_required")
    for field in ("dataset_manifest_sha256", "dependency_lock_sha256"):
        require(is_hash(config[field]), "invalid_job_digest")
    for field, (low, high) in BOUNDS.items():
        value = config[field]
        require(type(value) is int and low <= value <= high, "invalid_" + field)
    train, dev, dataset = load_governed_export(export_dir, config["dataset_manifest_sha256"])
    binding = {
        "schema": "noctis.sft.job.binding.v1",
        "config_sha256": expected_config_sha256,
        "config": config,
        "dataset": dataset,
    }
    record = {
        **binding,
        "job_binding_sha256": digest(canonical(binding)),
        "outcome": "offline_job_binding_only",
        "model_revision_verified": False,
        "dependency_lock_verified": False,
        "trainer_code_verified": False,
        "execution_authorized": False,
        "training_executed": False,
        "resume_supported": False,
    }
    return train, dev, record



def prepare_finite_sft_datasets(export_dir, config_bytes, expected_config_sha256,
                                *, tokenizer, dataset_from_list, tokenized=False):
    """Prepare finite conversational prompt/completion datasets for a future TRL caller.

    The caller supplies an already-approved local tokenizer and Dataset.from_list
    (or equivalent). This function does not establish their identities, download
    models, start optimization, or guarantee TRL's actual loss-mask behavior.
    Only train/development rows from the verified in-memory export are consumed.
    With tokenized=True the factory receives exact token IDs and prompt boundaries
    for the offline completion collator; no re-tokenization is necessary.
    Reject rather than truncate examples or accept a non-prefix chat template.
    """
    train, dev, record = prepare_job(export_dir, config_bytes, expected_config_sha256)
    limit = record["config"]["max_sequence_length"]
    require(callable(getattr(tokenizer, "apply_chat_template", None)),
            "chat_template_required")
    require(callable(dataset_from_list), "finite_dataset_factory_required")
    require(type(tokenized) is bool, "invalid_tokenized_option")

    def tokens(messages, generation):
        try:
            result = tokenizer.apply_chat_template(
                messages, tokenize=True, add_generation_prompt=generation,
                truncation=False, return_dict=False,
            )
        except Exception:
            raise InputBlocked("chat_template_failed") from None
        require(type(result) is list and len(result) > 0
                and all(type(token) is int and token >= 0 for token in result),
                "invalid_chat_template_tokens")
        return result

    def convert(rows):
        converted = []
        max_tokens = 0
        for row in rows:
            prompt = [dict(row["messages"][0])]
            completion = [dict(row["messages"][1])]
            # The prompt must be the exact token prefix of the full conversation.
            # A later trainer must use this same template and verify loss masking.
            prefix = tokens(prompt, True)
            full = tokens(prompt + completion, False)
            require(len(full) <= limit, "example_exceeds_sequence_limit")
            require(len(prefix) < len(full) and full[:len(prefix)] == prefix,
                    "chat_template_completion_boundary_mismatch")
            if tokenized:
                converted.append({"input_ids": list(full), "prompt_token_count": len(prefix)})
            else:
                converted.append({"prompt": prompt, "completion": completion})
            max_tokens = max(max_tokens, len(full))
        return converted, max_tokens

    # Validate both partitions before passing any rows to the dataset factory.
    train_rows, train_max = convert(train)
    dev_rows, dev_max = convert(dev)
    train_dataset = dataset_from_list(train_rows)
    dev_dataset = dataset_from_list(dev_rows)
    require(len(train_dataset) == len(train_rows) and len(dev_dataset) == len(dev_rows),
            "finite_dataset_count_mismatch")
    return train_dataset, dev_dataset, {
        **record,
        "outcome": "finite_sft_dataset_prepared_only",
        "dataset_format": ("pretokenized_completion_reference" if tokenized
                           else "conversational_prompt_completion"),
        "train_max_template_tokens": train_max,
        "development_max_template_tokens": dev_max,
        "heldout_contents_loaded": False,
        "tokenizer_identity_verified": False,
        "completion_loss_mask_verified": False,
        "trainer_compatibility_verified": False,
        "training_executed": False,
    }


def verify_completion_only_batch(references, batch, *, pad_token_id, max_sequence_length):
    """Audit supplied post-collation CPU lists for unpacked, right-padded SFT.

    Each reference must come from the exact governed example and approved
    tokenizer in batch order, independently of the collator output. Reference
    input_ids are the full chat template tokens and prompt_token_count is the
    length of its verified generation-prompt prefix. Keep tokens private.
    This does not establish tokenizer identity or actual trainer compatibility.
    """
    require(type(pad_token_id) is int and pad_token_id >= 0, "invalid_pad_token")
    require(type(max_sequence_length) is int and max_sequence_length > 0,
            "invalid_sequence_limit")
    require(type(references) is list and len(references) > 0, "missing_batch_references")
    require(isinstance(batch, dict) and set(batch) == {"input_ids", "attention_mask", "labels"},
            "invalid_batch_fields")
    require(all(type(batch[key]) is list and len(batch[key]) == len(references)
                for key in batch), "batch_count_mismatch")
    width = None
    supervised = 0
    for index, ref in enumerate(references):
        require(isinstance(ref, dict) and set(ref) == {"input_ids", "prompt_token_count"},
                "invalid_batch_reference")
        expected = ref["input_ids"]
        boundary = ref["prompt_token_count"]
        require(type(expected) is list and all(type(x) is int and x >= 0 for x in expected)
                and type(boundary) is int and 0 < boundary < len(expected)
                <= max_sequence_length, "invalid_batch_reference")
        ids, attention, labels = (batch[key][index] for key in
                                  ("input_ids", "attention_mask", "labels"))
        require(all(type(seq) is list and all(type(x) is int for x in seq)
                    for seq in (ids, attention, labels)), "invalid_batch_row")
        if width is None:
            width = len(ids)
        require(len(expected) <= width <= max_sequence_length
                and len(ids) == len(attention) == len(labels) == width,
                "batch_shape_mismatch")
        padding = width - len(expected)
        require(ids == expected + [pad_token_id] * padding, "batch_token_mismatch")
        require(attention == [1] * len(expected) + [0] * padding, "batch_attention_mismatch")
        require(labels == [-100] * boundary + expected[boundary:] + [-100] * padding,
                "batch_completion_loss_mask_mismatch")
        supervised += len(expected) - boundary
    return {"outcome": "supplied_batch_completion_mask_verified_only",
            "rows_checked": len(references), "supervised_tokens": supervised,
            "padded_sequence_length": width, "training_executed": False,
            "trainer_compatibility_verified": False,
            "tokenizer_identity_verified": False}


def build_completion_only_batch(references, *, pad_token_id, max_sequence_length):
    """Construct and verify a right-padded, unpacked causal-LM batch.

    References must be the trusted pretokenized train/development records from
    prepare_finite_sft_datasets(tokenized=True), in sampler order. This is an
    offline collator core: no model loading, no tensors, no optimizer and no
    claim that a particular Trainer preserves these records or labels.
    """
    require(type(pad_token_id) is int and pad_token_id >= 0, "invalid_pad_token")
    require(type(max_sequence_length) is int and max_sequence_length > 0,
            "invalid_sequence_limit")
    require(type(references) is list and len(references) > 0, "missing_batch_references")
    for ref in references:
        require(isinstance(ref, dict) and set(ref) == {"input_ids", "prompt_token_count"},
                "invalid_batch_reference")
        ids, boundary = ref["input_ids"], ref["prompt_token_count"]
        require(type(ids) is list and all(type(x) is int and x >= 0 for x in ids)
                and type(boundary) is int and 0 < boundary < len(ids)
                <= max_sequence_length, "invalid_batch_reference")
    width = max(len(ref["input_ids"]) for ref in references)
    batch = {"input_ids": [], "attention_mask": [], "labels": []}
    for ref in references:
        ids, boundary = ref["input_ids"], ref["prompt_token_count"]
        padding = width - len(ids)
        batch["input_ids"].append(ids + [pad_token_id] * padding)
        batch["attention_mask"].append([1] * len(ids) + [0] * padding)
        batch["labels"].append([-100] * boundary + ids[boundary:] + [-100] * padding)
    audit = verify_completion_only_batch(references, batch, pad_token_id=pad_token_id,
                                         max_sequence_length=max_sequence_length)
    return batch, audit


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input-dir", required=True)
    parser.add_argument("--config", required=True)
    parser.add_argument("--expected-config-sha256", required=True)
    args = parser.parse_args()
    try:
        with open(args.config, "rb") as handle:
            config = handle.read(16385)
        _, _, record = prepare_job(args.input_dir, config, args.expected_config_sha256)
    except (InputBlocked, OSError):
        print("Noctis job binding blocked: invalid or unreadable input", file=sys.stderr)
        return 2
    print(json.dumps(record, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
