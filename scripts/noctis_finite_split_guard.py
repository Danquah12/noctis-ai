"""Fail-closed finite SFT/DPO development split guard.

This is a legacy trainer compatibility guard, not the governed export contract.
It checks selected records only, not source rights, semantic leakage, tokenizer
collisions, or the separate sealed evaluation corpus. No ML imports or I/O.
"""
import unicodedata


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
    for m in messages:
        _text(m.get("content"))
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


def _normalize(text):
    return " ".join(unicodedata.normalize("NFKC", text).casefold().split())


def _keys(prompt):
    # Both legacy formatters truncate characters; 360 is their smaller limit.
    # Conservative prefix equality is blocked even when full prompts differ.
    return {_normalize(prompt), _normalize(prompt[:360])}


def split_finite_training(sft_rows, dpo_rows, *, sft_count, dpo_count, dev_count=4):
    """Return separate selected raw records; never substitute training for dev."""
    for count in (sft_count, dpo_count, dev_count):
        if type(count) is not int or count <= 0:
            raise ValueError("positive_split_counts_required")
    if len(sft_rows) < sft_count + dev_count or len(dpo_rows) < dpo_count + dev_count:
        raise ValueError("insufficient_distinct_development_rows")
    st = sft_rows[:sft_count]
    sd = sft_rows[sft_count:sft_count + dev_count]
    dt = dpo_rows[:dpo_count]
    dd = dpo_rows[dpo_count:dpo_count + dev_count]

    def keys(sft, dpo):
        result = set()
        for rows, prompt_fn in ((sft, _sft_prompt), (dpo, _dpo_prompt)):
            stage_seen = set()
            for row in rows:
                prompt_keys = _keys(prompt_fn(row))
                if "" in prompt_keys or stage_seen.intersection(prompt_keys):
                    raise ValueError("duplicate_selected_stage_prompt")
                stage_seen.update(prompt_keys)
            result.update(stage_seen)
        return result

    if keys(st, dt).intersection(keys(sd, dd)):
        raise ValueError("training_development_prompt_overlap")
    return st, sd, dt, dd
