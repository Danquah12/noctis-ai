import json
import tempfile
import unittest
from pathlib import Path

from noctis_finite_split_guard import load_stratified_jsonl, split_finite_training


def sft(prompt):
    return {"messages": [{"role": "user", "content": prompt},
                         {"role": "assistant", "content": "answer"}]}


def dpo(prompt):
    return {"prompt": prompt, "chosen": "correct", "rejected": "wrong"}


class FiniteSplitGuardTests(unittest.TestCase):
    def setUp(self):
        self.sft_rows = [sft("sft train"), sft("sft dev")]
        self.dpo_rows = [dpo("dpo train"), dpo("dpo dev")]

    def split(self, **kwargs):
        options = {"sft_count": 1, "dpo_count": 1, "dev_count": 1}
        options.update(kwargs)
        return split_finite_training(self.sft_rows, self.dpo_rows, **options)

    def test_disjoint_counts_and_exact_records(self):
        st, sd, dt, dd = self.split()
        self.assertEqual((st, sd, dt, dd), ([self.sft_rows[0]], [self.sft_rows[1]],
                                             [self.dpo_rows[0]], [self.dpo_rows[1]]))
        self.assertIs(st[0], self.sft_rows[0])

    def test_missing_sft_development_blocks(self):
        self.sft_rows.pop()
        with self.assertRaisesRegex(ValueError, "insufficient_distinct"):
            self.split()

    def test_missing_dpo_development_blocks(self):
        self.dpo_rows.pop()
        with self.assertRaisesRegex(ValueError, "insufficient_distinct"):
            self.split()

    def test_normalized_cross_split_duplicate_blocks(self):
        self.sft_rows[1] = sft(" SＦＴ   TRAIN ")
        with self.assertRaisesRegex(ValueError, "training_development_prompt_overlap"):
            self.split()

    def test_cross_stage_train_development_overlap_blocks(self):
        self.dpo_rows[1] = dpo("sft train")
        with self.assertRaisesRegex(ValueError, "training_development_prompt_overlap"):
            self.split()

    def test_reverse_cross_stage_overlap_blocks(self):
        self.sft_rows[1] = sft("dpo train")
        with self.assertRaisesRegex(ValueError, "training_development_prompt_overlap"):
            self.split()

    def test_truncated_prefix_overlap_blocks(self):
        self.sft_rows[0] = sft("x" * 360 + "A")
        self.dpo_rows[1] = dpo("x" * 360 + "B")
        with self.assertRaisesRegex(ValueError, "training_development_prompt_overlap"):
            self.split()

    def test_invalid_sft_record_blocks(self):
        self.sft_rows[1] = {"messages": [{"role": "user", "content": "missing reply"}]}
        with self.assertRaisesRegex(ValueError, "invalid_selected_sft_record"):
            self.split()

    def test_invalid_dpo_record_blocks(self):
        self.dpo_rows[1]["rejected"] = " CORRECT "
        with self.assertRaisesRegex(ValueError, "identical_preference_responses"):
            self.split()

    def test_zero_negative_and_boolean_counts_block(self):
        for count in (0, -1, True):
            with self.subTest(count=count), self.assertRaisesRegex(ValueError, "positive_split_counts_required"):
                self.split(sft_count=count)

    def test_within_stage_duplicate_blocks(self):
        self.sft_rows.insert(1, sft("sft train"))
        with self.assertRaisesRegex(ValueError, "duplicate_selected_stage_prompt"):
            self.split(sft_count=2)

    def test_same_training_prompt_across_stages_allowed(self):
        self.dpo_rows[0] = dpo("sft train")
        self.assertEqual(len(self.split()[2]), 1)


    def test_malformed_jsonl_fails_closed(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "bad.jsonl"
            path.write_text('{"category":"math"}\n{bad json\n', encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "invalid_jsonl_record"):
                load_stratified_jsonl(path, 1)

    def test_non_object_jsonl_fails_closed(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "bad.jsonl"
            path.write_text(json.dumps(["not", "an", "object"]) + "\n", encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "jsonl_record_must_be_object"):
                load_stratified_jsonl(path, 1)


if __name__ == "__main__":
    unittest.main()
