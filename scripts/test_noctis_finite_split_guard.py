import unittest

from noctis_finite_split_guard import split_finite_training


def sft(prompt):
    return {"messages": [{"role": "user", "content": prompt},
                         {"role": "assistant", "content": "answer"}]}


def dpo(prompt):
    return {"prompt": prompt, "chosen": "correct", "rejected": "wrong"}


class FiniteSplitGuardTests(unittest.TestCase):
    def setUp(self):
        self.sft = [sft("sft train"), sft("sft dev")]
        self.dpo = [dpo("dpo train"), dpo("dpo dev")]

    def split(self, **kwargs):
        return split_finite_training(self.sft, self.dpo,
                                     **({"sft_count": 1, "dpo_count": 1,
                                         "dev_count": 1} | kwargs))

    def test_disjoint_counts_and_exact_records(self):
        st, sd, dt, dd = self.split()
        self.assertEqual((st, sd, dt, dd), ([self.sft[0]], [self.sft[1]],
                                              [self.dpo[0]], [self.dpo[1]]))
        self.assertIs(st[0], self.sft[0])

    def test_missing_sft_dev_blocks(self):
        self.sft.pop()
        with self.assertRaisesRegex(ValueError, "insufficient_distinct"):
            self.split()

    def test_missing_dpo_dev_blocks(self):
        self.dpo.pop()
        with self.assertRaisesRegex(ValueError, "insufficient_distinct"):
            self.split()

    def test_normalized_cross_split_duplicate_blocks(self):
        self.sft[1] = sft(" SＦＴ   TRAIN ")
        with self.assertRaisesRegex(ValueError, "prompt_overlap"):
            self.split()

    def test_cross_stage_train_dev_overlap_blocks(self):
        self.dpo[1] = dpo("sft train")
        with self.assertRaisesRegex(ValueError, "prompt_overlap"):
            self.split()

    def test_reverse_cross_stage_overlap_blocks(self):
        self.sft[1] = sft("dpo train")
        with self.assertRaisesRegex(ValueError, "prompt_overlap"):
            self.split()

    def test_truncated_prefix_overlap_blocks(self):
        self.sft[0] = sft("x" * 360 + "A")
        self.dpo[1] = dpo("x" * 360 + "B")
        with self.assertRaisesRegex(ValueError, "prompt_overlap"):
            self.split()

    def test_invalid_sft_record_blocks(self):
        self.sft[1] = {"messages": [{"role": "user", "content": "missing reply"}]}
        with self.assertRaisesRegex(ValueError, "invalid_selected_sft"):
            self.split()

    def test_invalid_dpo_record_blocks(self):
        self.dpo[1]["rejected"] = " CORRECT "
        with self.assertRaisesRegex(ValueError, "identical_preference"):
            self.split()

    def test_zero_or_boolean_counts_block(self):
        for count in (0, -1, True):
            with self.subTest(count=count), self.assertRaisesRegex(ValueError, "positive_split"):
                self.split(sft_count=count)

    def test_within_stage_duplicate_blocks(self):
        self.sft.insert(1, sft("sft train"))
        with self.assertRaisesRegex(ValueError, "duplicate_selected_stage"):
            self.split(sft_count=2)

    def test_same_training_prompt_across_stages_allowed(self):
        self.dpo[0] = dpo("sft train")
        self.assertEqual(len(self.split()[2]), 1)


if __name__ == "__main__":
    unittest.main()
