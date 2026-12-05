"""No GPU, model, third-party data, external network, or private fixtures."""
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

from noctis_governed_sft_input import InputBlocked, load_governed_export
from noctis_sft_job_binding import (prepare_job, canonical, prepare_finite_sft_datasets,
                                     verify_completion_only_batch, build_completion_only_batch)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def row(prompt, answer):
    return {"messages": [{"role": "user", "content": prompt},
                         {"role": "assistant", "content": answer}]}


class GovernedInputTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.manifest = {
            "schema": "noctis.sft.preflight.v1",
            "mode": "private_sft_files_exported",
            "outcome": "offline_compatibility_preflight_only",
            "input_manifest_sha256": "a" * 64,
            "sealed_heldout_count": 1,
            "sealed_heldout_sha256": "b" * 64,
        }
        self.write_split("train", [row("What is 2 + 3?", "5")])
        self.write_split("development", [row("Name a primary color.", "Blue")])
        self.pin = self.save_manifest()

    def write_private(self, name, data):
        p = self.root / name
        p.write_bytes(data)
        p.chmod(0o600)

    def write_split(self, name, rows):
        raw = "".join(json.dumps(x, ensure_ascii=False, separators=(",", ":")) + "\n"
                      for x in rows).encode("utf-8")
        self.write_private(name + ".jsonl", raw)
        self.manifest[name + "_file_sha256"] = sha(raw)
        self.manifest[name + "_count"] = len(rows)
        hashes = [sha((x["messages"][0]["content"] + "\n" +
                       x["messages"][1]["content"]).encode("utf-8")) for x in rows]
        self.manifest[name + "_sha256"] = sha("\n".join(sorted(hashes)).encode("ascii"))

    def save_manifest(self):
        raw = json.dumps(self.manifest, indent=2).encode()
        self.write_private("manifest.json", raw)
        return sha(raw)

    def load(self, pin=None):
        return load_governed_export(self.root, self.pin if pin is None else pin)

    def test_valid_export(self):
        train, dev, meta = self.load()
        self.assertEqual(train[0]["messages"][1]["content"], "5")
        self.assertEqual(dev[0]["messages"][1]["content"], "Blue")
        self.assertFalse(meta["heldout_contents_loaded"])
        self.assertFalse(meta["training_executed"])
        self.assertNotIn("messages", meta)

    def test_file_tamper(self):
        self.write_private("train.jsonl", b"{}\n")
        with self.assertRaisesRegex(InputBlocked, "split_file_checksum_mismatch"):
            self.load()

    def test_rewritten_manifest_cannot_replace_independent_pin(self):
        self.write_split("train", [row("Changed question", "Changed answer")])
        self.save_manifest()
        with self.assertRaisesRegex(InputBlocked, "manifest_pin_mismatch"):
            self.load()

    def test_required_pin(self):
        with self.assertRaisesRegex(InputBlocked, "expected_manifest_sha256_required"):
            self.load("")

    def test_heldout_file_is_refused(self):
        self.write_private("heldout.jsonl", b"never read")
        with self.assertRaisesRegex(InputBlocked, "unexpected_export_files"):
            self.load()

    def test_nonprivate_file(self):
        (self.root / "train.jsonl").chmod(0o644)
        with self.assertRaisesRegex(InputBlocked, "private_regular_file_required"):
            self.load()

    def test_symlink_file(self):
        p = self.root / "train.jsonl"
        p.unlink()
        p.symlink_to(self.root / "development.jsonl")
        with self.assertRaisesRegex(InputBlocked, "private_export_unreadable"):
            self.load()

    def test_cross_split_normalized_duplicate(self):
        self.write_split("development", [row("WHAT  IS 2 + 3?", "Five")])
        with self.assertRaisesRegex(InputBlocked, "duplicate_or_cross_split_prompt"):
            self.load(self.save_manifest())

    def test_invalid_role_even_with_valid_hashes(self):
        item = row("Different prompt", "Answer")
        item["messages"][0]["role"] = "system"
        self.write_split("train", [item])
        with self.assertRaisesRegex(InputBlocked, "invalid_chatml"):
            self.load(self.save_manifest())

    def test_bad_example_digest(self):
        self.manifest["train_sha256"] = "0" * 64
        with self.assertRaisesRegex(InputBlocked, "example_fingerprint_mismatch"):
            self.load(self.save_manifest())

    def test_empty_or_boolean_count(self):
        for count in (0, True):
            with self.subTest(count=count):
                self.manifest["train_count"] = count
                with self.assertRaisesRegex(InputBlocked, "invalid_manifest_counts"):
                    self.load(self.save_manifest())

    def test_cli_does_not_print_examples(self):
        script = Path(__file__).with_name("noctis_governed_sft_input.py")
        args = [sys.executable, "-S", str(script), "--input-dir", str(self.root),
                "--expected-manifest-sha256", self.pin]
        result = subprocess.run(args, capture_output=True, text=True, check=True)
        self.assertNotIn("primary color", result.stdout)
        self.assertEqual(json.loads(result.stdout)["outcome"], "offline_trainer_input_validated_only")
        result = subprocess.run(args[:-1] + ["0" * 64], capture_output=True, text=True)
        self.assertEqual(result.returncode, 2)
        self.assertIn("manifest_pin_mismatch", result.stderr)
        self.assertEqual(result.stdout, "")

    def job_config(self):
        return {
            "schema": "noctis.sft.job.v1", "base_model": "ExampleOrg/TestModel",
            "base_revision": "a" * 40, "trainer_code_revision": "c" * 40,
            "dependency_lock_sha256": "d" * 64, "dataset_manifest_sha256": self.pin,
            "seed": 42, "epochs": 3, "batch_size": 2, "gradient_accumulation": 8,
            "learning_rate_millionths": 200, "lora_rank": 64, "lora_alpha": 128,
            "max_sequence_length": 2048,
        }

    def bind(self, config=None, pin=None):
        raw = canonical(self.job_config() if config is None else config)
        return prepare_job(self.root, raw, sha(raw) if pin is None else pin)

    def test_job_binding_deterministic_and_no_execution_claim(self):
        train, dev, record = self.bind()
        self.assertEqual(len(train), 1)
        self.assertEqual(len(dev), 1)
        self.assertEqual(record, self.bind()[2])
        self.assertEqual(record["outcome"], "offline_job_binding_only")
        for key in ("training_executed", "execution_authorized", "model_revision_verified",
                    "dependency_lock_verified", "trainer_code_verified", "resume_supported"):
            self.assertFalse(record[key])
        self.assertNotIn("primary color", json.dumps(record))
        self.assertEqual(record["dataset"]["manifest_sha256"], self.pin)

    def test_job_binding_changes_with_seed_or_model_revision(self):
        original = self.bind()[2]["job_binding_sha256"]
        for field, value in (("seed", 43), ("base_revision", "b" * 40)):
            config = self.job_config()
            config[field] = value
            self.assertNotEqual(original, self.bind(config)[2]["job_binding_sha256"])

    def test_job_config_pin_is_required_and_detects_changes(self):
        for pin in ("", "0" * 64):
            with self.subTest(pin=pin), self.assertRaises(InputBlocked):
                self.bind(pin=pin)

    def test_job_refuses_mutable_model_or_code_revision(self):
        for field in ("base_revision", "trainer_code_revision"):
            for value in ("main", "latest", "0" * 40):
                config = self.job_config()
                config[field] = value
                with self.subTest(field=field, value=value), self.assertRaisesRegex(InputBlocked, "immutable_revision_required"):
                    self.bind(config)

    def test_job_refuses_unexpected_execution_flags(self):
        for flag in ("resume_from_checkpoint", "push_to_hub", "trust_remote_code", "heldout_path"):
            config = self.job_config()
            config[flag] = True
            with self.subTest(flag=flag), self.assertRaisesRegex(InputBlocked, "invalid_job_schema"):
                self.bind(config)

    def test_job_rejects_boolean_or_out_of_bounds_config(self):
        for field, value in (("epochs", True), ("seed", -1), ("batch_size", 0),
                             ("learning_rate_millionths", 100001)):
            config = self.job_config()
            config[field] = value
            with self.subTest(field=field), self.assertRaisesRegex(InputBlocked, "invalid_" + field):
                self.bind(config)

    def test_job_binding_rechecks_dataset_bytes(self):
        self.write_private("train.jsonl", b"{}\n")
        with self.assertRaisesRegex(InputBlocked, "split_file_checksum_mismatch"):
            self.bind()

    def test_job_refuses_unapproved_dataset_pin(self):
        config = self.job_config()
        config["dataset_manifest_sha256"] = "0" * 64
        with self.assertRaisesRegex(InputBlocked, "manifest_pin_mismatch"):
            self.bind(config)

    def test_job_config_duplicate_key_rejected(self):
        raw = b'{"schema":"noctis.sft.job.v1","schema":"noctis.sft.job.v1"}'
        with self.assertRaisesRegex(InputBlocked, "duplicate_json_key"):
            prepare_job(self.root, raw, sha(raw))


    def finite(self, tokenizer=None, factory=list, config=None, tokenized=False):
        class LocalTemplateStub:
            def apply_chat_template(self, messages, **kwargs):
                if kwargs != {"tokenize": True, "add_generation_prompt": len(messages) == 1,
                              "truncation": False, "return_dict": False}:
                    raise AssertionError("unexpected tokenization flags")
                prefix = [1] + list(messages[0]["content"].encode()) + [2]
                if len(messages) == 1:
                    return prefix
                return prefix + list(messages[1]["content"].encode()) + [3]
        raw = canonical(self.job_config() if config is None else config)
        return prepare_finite_sft_datasets(self.root, raw, sha(raw),
                                           tokenizer=tokenizer or LocalTemplateStub(),
                                           dataset_from_list=factory, tokenized=tokenized)

    def test_finite_partitions_preserve_prompt_completion_and_no_training_claim(self):
        train, dev, record = self.finite()
        self.assertEqual(train, [{"prompt": [{"role": "user", "content": "What is 2 + 3?"}],
                                  "completion": [{"role": "assistant", "content": "5"}]}])
        self.assertEqual(dev[0]["completion"][0]["content"], "Blue")
        self.assertEqual(record["dataset_format"], "conversational_prompt_completion")
        self.assertGreater(record["train_max_template_tokens"], 0)
        for key in ("heldout_contents_loaded", "tokenizer_identity_verified",
                    "completion_loss_mask_verified", "trainer_compatibility_verified",
                    "training_executed", "execution_authorized"):
            self.assertFalse(record[key])

    def test_tokenized_partitions_to_verified_batches(self):
        train, dev, record = self.finite(tokenized=True)
        self.assertEqual(record["dataset_format"], "pretokenized_completion_reference")
        self.assertEqual(train[0], {
            "input_ids": [1] + list(b"What is 2 + 3?") + [2, 53, 3],
            "prompt_token_count": 16,
        })
        for rows in (train, dev):
            batch, audit = build_completion_only_batch(
                rows, pad_token_id=3, max_sequence_length=64)
            expected = rows[0]["input_ids"]
            boundary = rows[0]["prompt_token_count"]
            self.assertEqual(batch["labels"], [[-100] * boundary + expected[boundary:]])
            self.assertEqual(audit["rows_checked"], 1)
            self.assertFalse(audit["training_executed"])
        self.assertFalse(record["heldout_contents_loaded"])

    def test_invalid_tokenized_option(self):
        with self.assertRaisesRegex(InputBlocked, "invalid_tokenized_option"):
            self.finite(tokenized="true")

    def test_finite_rejects_long_development_example_before_factory(self):
        self.write_split("development", [row("New question", "A" * 100)])
        self.pin = self.save_manifest()
        config = self.job_config()
        config["max_sequence_length"] = 64
        calls = []
        with self.assertRaisesRegex(InputBlocked, "example_exceeds_sequence_limit"):
            self.finite(factory=lambda rows: calls.append(rows) or rows, config=config)
        self.assertEqual(calls, [])

    def test_finite_rejects_nonprefix_template(self):
        class BadTemplate:
            def apply_chat_template(self, messages, **kwargs):
                return [1, 2] if len(messages) == 1 else [1, 3, 4]
        with self.assertRaisesRegex(InputBlocked, "chat_template_completion_boundary_mismatch"):
            self.finite(tokenizer=BadTemplate())

    def test_finite_rejects_empty_or_invalid_template_tokens(self):
        for output in ([], [True], [-1], "text"):
            class InvalidTemplate:
                def apply_chat_template(self, messages, **kwargs):
                    return output
            with self.subTest(output=output), self.assertRaisesRegex(InputBlocked, "invalid_chat_template_tokens"):
                self.finite(tokenizer=InvalidTemplate())

    def test_finite_rejects_template_failure_without_example_disclosure(self):
        class FailingTemplate:
            def apply_chat_template(self, messages, **kwargs):
                raise RuntimeError("private example")
        with self.assertRaisesRegex(InputBlocked, "^chat_template_failed$"):
            self.finite(tokenizer=FailingTemplate())

    def test_finite_rejects_factory_row_loss(self):
        with self.assertRaisesRegex(InputBlocked, "finite_dataset_count_mismatch"):
            self.finite(factory=lambda rows: [])

    def test_finite_rejects_heldout_file_before_factory(self):
        self.write_private("heldout.jsonl", b"never read")
        calls = []
        with self.assertRaisesRegex(InputBlocked, "unexpected_export_files"):
            self.finite(factory=lambda rows: calls.append(rows) or rows)
        self.assertEqual(calls, [])


class CompletionMaskTests(unittest.TestCase):
    def setUp(self):
        self.refs = [{"input_ids": [1, 5, 2, 6, 9], "prompt_token_count": 3},
                     {"input_ids": [1, 2, 7, 9], "prompt_token_count": 2}]
        # EOS is also padding ID: real EOS remains supervised.
        self.batch = {"input_ids": [[1, 5, 2, 6, 9], [1, 2, 7, 9, 9]],
                      "attention_mask": [[1, 1, 1, 1, 1], [1, 1, 1, 1, 0]],
                      "labels": [[-100, -100, -100, 6, 9], [-100, -100, 7, 9, -100]]}

    def verify(self):
        return verify_completion_only_batch(self.refs, self.batch, pad_token_id=9,
                                            max_sequence_length=64)

    def test_valid_batch(self):
        result = self.verify()
        self.assertEqual(result["rows_checked"], 2)
        self.assertEqual(result["supervised_tokens"], 4)
        self.assertFalse(result["training_executed"])
        self.assertFalse(result["trainer_compatibility_verified"])
        self.assertNotIn("input_ids", result)

    def test_construct_matches_independent_expected_batch(self):
        batch, audit = build_completion_only_batch(self.refs, pad_token_id=9,
                                                   max_sequence_length=64)
        self.assertEqual(batch, self.batch)
        self.assertEqual(audit["supervised_tokens"], 4)

    def test_construct_preserves_sampler_order_and_repeated_rows(self):
        refs = [self.refs[1], self.refs[0], self.refs[1]]
        batch, audit = build_completion_only_batch(refs, pad_token_id=9,
                                                   max_sequence_length=64)
        self.assertEqual(batch["input_ids"],
                         [self.batch["input_ids"][1], self.batch["input_ids"][0],
                          self.batch["input_ids"][1]])
        self.assertEqual(audit["rows_checked"], 3)
        self.assertEqual(audit["supervised_tokens"], 6)

    def test_construct_output_does_not_mutate_reference(self):
        batch, _ = build_completion_only_batch(self.refs, pad_token_id=9,
                                                max_sequence_length=64)
        batch["input_ids"][0][0] = 99
        self.assertEqual(self.refs[0]["input_ids"][0], 1)

    def test_construct_refuses_invalid_rows_and_bounds(self):
        for refs in ([], [{"input_ids": [1, 2], "prompt_token_count": 2}],
                     [{"input_ids": [True, 2], "prompt_token_count": 1}],
                     [{"input_ids": [1, 2], "prompt_token_count": 1, "labels": [1, 2]}],
                     [{"input_ids": [1, 2, 3, 4, 5, 6], "prompt_token_count": 1}]):
            with self.subTest(refs=refs), self.assertRaises(InputBlocked):
                build_completion_only_batch(refs, pad_token_id=9, max_sequence_length=5)

    def test_prompt_leak(self):
        self.batch["labels"][0][1] = 5
        with self.assertRaisesRegex(InputBlocked, "batch_completion_loss_mask_mismatch"):
            self.verify()

    def test_dropped_completion(self):
        self.batch["labels"][1][3] = -100
        with self.assertRaisesRegex(InputBlocked, "batch_completion_loss_mask_mismatch"):
            self.verify()

    def test_supervised_padding(self):
        self.batch["labels"][1][-1] = 9
        with self.assertRaisesRegex(InputBlocked, "batch_completion_loss_mask_mismatch"):
            self.verify()

    def test_token_mismatch(self):
        self.batch["input_ids"][0][0] = 2
        with self.assertRaisesRegex(InputBlocked, "batch_token_mismatch"):
            self.verify()

    def test_attention_mismatch(self):
        self.batch["attention_mask"][1][-1] = 1
        with self.assertRaisesRegex(InputBlocked, "batch_attention_mismatch"):
            self.verify()

    def test_truncation(self):
        for key in self.batch:
            self.batch[key] = [row[:-1] for row in self.batch[key]]
        with self.assertRaisesRegex(InputBlocked, "batch_shape_mismatch"):
            self.verify()

    def test_boolean_mask_and_missing_rows(self):
        self.batch["attention_mask"][0][0] = True
        with self.assertRaisesRegex(InputBlocked, "invalid_batch_row"):
            self.verify()
        self.batch["attention_mask"][0][0] = 1
        self.batch["labels"].pop()
        with self.assertRaisesRegex(InputBlocked, "batch_count_mismatch"):
            self.verify()



class LocalSnapshotTests(unittest.TestCase):
    def setUp(self):
        from noctis_local_model_snapshot import verify_local_model_snapshot
        self.verify_snapshot = verify_local_model_snapshot
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.model = "Qwen/Qwen2.5-0.5B-Instruct"
        self.revision = "a" * 40
        # Deliberately fake bytes: this is an integrity test, not model parsing.
        self.assets = {"config.json": b"{}", "tokenizer_config.json": b"{}",
                       "tokenizer.json": b"{}", "model.safetensors": b"synthetic"}
        self.stage()

    def stage(self):
        for name, data in self.assets.items():
            (self.root / name).write_bytes(data)

    def manifest(self):
        return canonical({"schema": "noctis.local.model.snapshot.v1", "model": self.model,
                          "revision": self.revision, "files": {
                              n: {"bytes": len(b), "sha256": sha(b)}
                              for n, b in self.assets.items()}})

    def verify(self, *, raw=None, pin=None, revision=None):
        raw = self.manifest() if raw is None else raw
        return self.verify_snapshot(self.root, raw, sha(raw) if pin is None else pin,
                                    expected_model=self.model,
                                    expected_revision=self.revision if revision is None else revision)

    def test_snapshot_exact_bytes(self):
        evidence = self.verify()
        self.assertEqual(evidence["files_checked"], 4)
        self.assertEqual(evidence["bytes_checked"], sum(map(len, self.assets.values())))
        self.assertEqual(evidence["outcome"], "local_snapshot_bytes_verified_only")
        self.assertFalse(evidence["weights_loaded"])
        self.assertFalse(evidence["upstream_revision_authenticated"])
        self.assertFalse(evidence["execution_authorized"])

    def test_snapshot_wrong_pin_and_revision(self):
        with self.assertRaisesRegex(InputBlocked, "snapshot_pin_mismatch"):
            self.verify(pin="b" * 64)
        with self.assertRaisesRegex(InputBlocked, "snapshot_job_identity_mismatch"):
            self.verify(revision="b" * 40)

    def test_snapshot_same_size_tamper(self):
        (self.root / "model.safetensors").write_bytes(b"corrupted")
        with self.assertRaisesRegex(InputBlocked, "snapshot_asset_digest_mismatch"):
            self.verify()

    def test_snapshot_missing_and_extra_asset(self):
        (self.root / "tokenizer.json").unlink()
        with self.assertRaisesRegex(InputBlocked, "snapshot_inventory_mismatch"):
            self.verify()
        self.stage()
        (self.root / "unapproved.py").write_text("pass")
        with self.assertRaisesRegex(InputBlocked, "snapshot_inventory_mismatch"):
            self.verify()

    def test_snapshot_disallowed_manifest_path(self):
        self.assets["../outside"] = b"no"
        with self.assertRaisesRegex(InputBlocked, "unsupported_snapshot_asset"):
            self.verify()

    def test_snapshot_symlink_rejected(self):
        target = self.root / "model.safetensors"
        target.unlink()
        target.symlink_to(self.root / "config.json")
        with self.assertRaises(InputBlocked):
            self.verify()

    def test_snapshot_writable_asset_rejected(self):
        (self.root / "model.safetensors").chmod(0o666)
        with self.assertRaisesRegex(InputBlocked, "invalid_snapshot_asset_type_or_size"):
            self.verify()

    def stage_shards(self, weight_map):
        (self.root / "model.safetensors").unlink()
        del self.assets["model.safetensors"]
        self.assets["model-00001-of-00002.safetensors"] = b"a"
        self.assets["model-00002-of-00002.safetensors"] = b"b"
        self.assets["model.safetensors.index.json"] = canonical({"weight_map": weight_map})
        self.stage()

    def test_snapshot_sharded_valid(self):
        self.stage_shards({"a": "model-00001-of-00002.safetensors",
                           "b": "model-00002-of-00002.safetensors"})
        self.assertEqual(self.verify()["files_checked"], 6)

    def test_snapshot_sharded_invalid_index(self):
        self.stage_shards({"a": "model-00001-of-00002.safetensors", "b": "../other"})
        with self.assertRaisesRegex(InputBlocked, "snapshot_weight_index_mismatch"):
            self.verify()

    def test_snapshot_sharded_missing_number(self):
        self.stage_shards({"a": "model-00001-of-00002.safetensors"})
        del self.assets["model-00002-of-00002.safetensors"]
        (self.root / "model-00002-of-00002.safetensors").unlink()
        with self.assertRaisesRegex(InputBlocked, "incomplete_snapshot_shards"):
            self.verify()


if __name__ == "__main__":
    unittest.main()
