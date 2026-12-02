"""Offline integrity preflight for a separately approved, flat local model snapshot.

No downloads, model loading, remote code execution, or training. This verifies
bytes against a trusted manifest, not upstream authorship, tensor validity,
license, model capability, or subsequent immutability. Stage and mount the
verified snapshot read-only before any future loader uses it.
"""
import hashlib
import os
import re
import stat

from noctis_governed_sft_input import decode_json, digest, is_hash, InputBlocked, require
from noctis_sft_job_binding import MODEL, REVISION

REQUIRED = {"config.json", "tokenizer_config.json", "tokenizer.json"}
OPTIONAL = {"generation_config.json", "special_tokens_map.json", "added_tokens.json",
            "vocab.json", "merges.txt", "chat_template.jinja"}
SINGLE = "model.safetensors"
INDEX = "model.safetensors.index.json"
SHARD = re.compile(r"model-(\d{5})-of-(\d{5})\.safetensors\Z")
MAX_MANIFEST = 262144
MAX_INDEX = 32 * 1024 * 1024


def verify_local_model_snapshot(directory, manifest_bytes, expected_manifest_sha256,
                                *, expected_model, expected_revision):
    """Verify all snapshot files against a pin obtained outside the snapshot.

    The expected model and revision must come from the approved training job.
    Only a flat safetensors + JSON tokenizer layout is supported; HF cache
    symlinks must be materialized into a separately controlled directory.
    Never use this result alone to authorize loading or training.
    """
    require(is_hash(expected_manifest_sha256), "snapshot_pin_required")
    require(type(manifest_bytes) is bytes and 0 < len(manifest_bytes) <= MAX_MANIFEST,
            "invalid_snapshot_manifest_size")
    require(digest(manifest_bytes) == expected_manifest_sha256, "snapshot_pin_mismatch")
    require(isinstance(expected_model, str) and MODEL.fullmatch(expected_model)
            and all(part not in (".", "..") for part in expected_model.split("/")),
            "invalid_snapshot_model")
    require(isinstance(expected_revision, str) and REVISION.fullmatch(expected_revision)
            and expected_revision != "0" * 40, "invalid_snapshot_revision")
    manifest = decode_json(manifest_bytes)
    require(type(manifest) is dict and set(manifest) == {"schema", "model", "revision", "files"}
            and manifest["schema"] == "noctis.local.model.snapshot.v1",
            "invalid_snapshot_manifest")
    require(manifest["model"] == expected_model and manifest["revision"] == expected_revision,
            "snapshot_job_identity_mismatch")
    files = manifest["files"]
    require(type(files) is dict and REQUIRED <= files.keys() and len(files) <= 1024,
            "missing_snapshot_assets")
    shards = {}
    for name, record in files.items():
        match = SHARD.fullmatch(name)
        require(name in REQUIRED | OPTIONAL | {SINGLE, INDEX} or match is not None,
                "unsupported_snapshot_asset")
        require(type(record) is dict and set(record) == {"bytes", "sha256"}
                and type(record["bytes"]) is int and 0 < record["bytes"] <= 2**40
                and is_hash(record["sha256"]), "invalid_snapshot_asset_record")
        if match:
            shards[name] = tuple(map(int, match.groups()))
    if SINGLE in files:
        require(not shards and INDEX not in files, "ambiguous_snapshot_weights")
    else:
        require(bool(shards) and INDEX in files, "missing_snapshot_weights")
        require(set(shards.values()) == {(i, len(shards)) for i in range(1, len(shards)+1)},
                "incomplete_snapshot_shards")
        require(files[INDEX]["bytes"] <= MAX_INDEX, "snapshot_index_too_large")
    require(hasattr(os, "O_NOFOLLOW") and hasattr(os, "O_DIRECTORY"),
            "posix_snapshot_checks_required")
    index_bytes = None
    try:
        root = os.open(directory, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
        try:
            require(not os.fstat(root).st_mode & 0o022, "snapshot_directory_writable")
            require(set(os.listdir(root)) == set(files), "snapshot_inventory_mismatch")
            for name, record in sorted(files.items()):
                fd = os.open(name, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=root)
                with os.fdopen(fd, "rb") as handle:
                    before = os.fstat(handle.fileno())
                    require(stat.S_ISREG(before.st_mode) and before.st_nlink == 1
                            and not before.st_mode & 0o022 and before.st_size == record["bytes"],
                            "invalid_snapshot_asset_type_or_size")
                    hasher = hashlib.sha256()
                    remaining = record["bytes"]
                    capture = bytearray() if name == INDEX else None
                    while remaining:
                        chunk = handle.read(min(remaining, 1024 * 1024))
                        require(bool(chunk), "snapshot_asset_short_read")
                        remaining -= len(chunk)
                        hasher.update(chunk)
                        if capture is not None:
                            capture.extend(chunk)
                    require(not handle.read(1), "snapshot_asset_grew")
                    after = os.fstat(handle.fileno())
                    current = os.stat(name, dir_fd=root, follow_symlinks=False)
                    fingerprint = lambda s: (s.st_dev, s.st_ino, s.st_mode, s.st_nlink,
                                              s.st_size, s.st_mtime_ns, s.st_ctime_ns)
                    require(fingerprint(before) == fingerprint(after) == fingerprint(current),
                            "snapshot_asset_changed")
                    require(hasher.hexdigest() == record["sha256"], "snapshot_asset_digest_mismatch")
                    if capture is not None:
                        index_bytes = bytes(capture)
            require(set(os.listdir(root)) == set(files), "snapshot_inventory_changed")
        finally:
            os.close(root)
    except OSError:
        raise InputBlocked("snapshot_asset_unreadable") from None
    if index_bytes is not None:
        index = decode_json(index_bytes)
        require(type(index) is dict and type(index.get("weight_map")) is dict
                and bool(index["weight_map"]), "invalid_snapshot_weight_index")
        values = list(index["weight_map"].values())
        require(all(type(v) is str and v in shards for v in values)
                and set(values) == set(shards), "snapshot_weight_index_mismatch")
    return {"outcome": "local_snapshot_bytes_verified_only",
            "model": expected_model, "revision": expected_revision,
            "manifest_sha256": expected_manifest_sha256,
            "files_checked": len(files), "bytes_checked": sum(r["bytes"] for r in files.values()),
            "upstream_revision_authenticated": False, "tokenizer_loaded": False,
            "weights_loaded": False, "runtime_immutability_verified": False,
            "training_executed": False, "execution_authorized": False}
