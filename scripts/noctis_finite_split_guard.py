"""Fail-closed finite SFT/DPO development split guard.

This legacy compatibility guard is not the governed dataset-export contract.
It blocks insufficient, malformed, duplicate, and cross-split prompt records
before model loading or artifact creation. It does not prove semantic or
tokenizer-level independence, source rights, or sealed held-out integrity.
"""
import json
import unicodedata
from collections import defaultdict
from pathlib import Path


def _text(value):
    if not isinstance(value, str) or not value.strip():
        raise ValueError("invalid_selected_training_record")
    return value


def _sft_prompt(row):
    if not isinstance(row, dict) or not isinstance(row.get("messages"), list):
        raise ValueError("invalid_selected_sft_record")
    messages = row["messages"]
    if any(not isinstance(m, dict) or m.get("role") not in
           ("system", "user", "assistant") for m in messages):
        raise ValueError("invalid_selected_sft_record")
    roles = [m["role"] for m in messages]
    if roles not in (["user", "assistant"], ["system", "user", "assistant"]):
        raise ValueError("invalid_selected_sft_record")
    for message in messages:
        _text(message.get("content"))
    return messages[-2]["content"]


def _dpo_prompt(row):
    if not isinstance(row, dict):
        raise ValueError("invalid_selected_dpo_record")
    prompt = _text(row.get("prompt"))
    chosen = _text(row.get("chosen"))
    rejected = _text(row.get("rejected"))
    if _normalize(chosen) == _normalize(rejected):
        raise ValueError("identical_preference_responses")
    return prompt


def _normalize(value):
    return " ".join(unicodedata.normalize("NFKC", value).casefold().split())


def _keys(prompt):
    # The legacy DPO formatter truncates prompt text to 360 characters.
    # Also check this prefix for SFT to conservatively catch truncation collisions.
    return {_normalize(prompt), _normalize(prompt[:360])}


def split_finite_training(sft_rows, dpo_rows, *, sft_count, dpo_count, dev_count=4):
    """Select distinct training/development records; never reuse train as dev."""
    for count in (sft_count, dpo_count, dev_count):
        if type(count) is not int or count <= 0:
            raise ValueError("positive_split_counts_required")
    if (len(sft_rows) < sft_count + dev_count or
            len(dpo_rows) < dpo_count + dev_count):
        raise ValueError("insufficient_distinct_development_rows")

    sft_train = sft_rows[:sft_count]
    sft_dev = sft_rows[sft_count:sft_count + dev_count]
    dpo_train = dpo_rows[:dpo_count]
    dpo_dev = dpo_rows[dpo_count:dpo_count + dev_count]

    def collect(sft_records, dpo_records):
        combined = set()
        for records, prompt_fn in ((sft_records, _sft_prompt),
                                   (dpo_records, _dpo_prompt)):
            stage_keys = set()
            for record in records:
                keys = _keys(prompt_fn(record))
                if "" in keys or stage_keys.intersection(keys):
                    raise ValueError("duplicate_selected_stage_prompt")
                stage_keys.update(keys)
            combined.update(stage_keys)
        return combined

    if collect(sft_train, dpo_train).intersection(collect(sft_dev, dpo_dev)):
        raise ValueError("training_development_prompt_overlap")
    return sft_train, sft_dev, dpo_train, dpo_dev


def load_stratified_jsonl(path, max_records, category_key="category"):
    """Load bounded stratified rows; malformed/non-object records fail closed."""
    buckets = defaultdict(list)
    with Path(path).open("r", encoding="utf-8") as stream:
        for index, line in enumerate(stream):
            line = line.strip()
            if not line:
                continue
            try:
                record = json.loads(line)
            except json.JSONDecodeError as exc:
                raise ValueError(f"invalid_jsonl_record:{path}:{index + 1}") from exc
            if not isinstance(record, dict):
                raise ValueError(f"jsonl_record_must_be_object:{path}:{index + 1}")
            category = str(record.get(category_key, "general"))
            if len(buckets[category]) < max(4, max_records // 2):
                buckets[category].append(record)
            if index > 8000 and sum(len(rows) for rows in buckets.values()) >= max_records * 3:
                break

    selected = []
    categories = sorted(buckets)
    round_index = 0
    while len(selected) < max_records:
        added = False
        for category in categories:
            if round_index < len(buckets[category]):
                selected.append(buckets[category][round_index])
                added = True
                if len(selected) >= max_records:
                    break
        if not added:
            break
        round_index += 1
    return selected
