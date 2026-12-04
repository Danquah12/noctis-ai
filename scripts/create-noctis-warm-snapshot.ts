/**
 * ============================================================================
 * NOCTIS WARM SCIENTIFIC FIRECRACKER SNAPSHOT BUILDER (NOCTIS-WARM-SANDBOX-001)
 * ============================================================================
 * Pre-installs numpy, scipy, mpmath, sympy, statsmodels, and pytest into a
 * Vercel Firecracker MicroVM and creates a reusable Snapshot so production
 * runs boot in ~1-2s instead of spending 15-25s on cold pip installs.
 *
 * Usage:
 *   node --experimental-strip-types scripts/create-noctis-warm-snapshot.ts
 * Then set NOCTIS_VERCEL_SANDBOX_SNAPSHOT_ID=<snapshotId> in Vercel env.
 */

import { Sandbox } from "@vercel/sandbox";

const PACKAGES = ["numpy", "scipy", "mpmath", "sympy", "statsmodels", "pytest"];

async function main() {
  console.log(`[noctis-warm-snapshot] Creating Firecracker sandbox to pre-install: ${PACKAGES.join(", ")}...`);
  const sandbox = await Sandbox.create({
    resources: { vcpus: 4 },
    timeout: 180_000,
    persistent: false,
    networkPolicy: {
      allow: ["pypi.org", "files.pythonhosted.org"],
    },
    tags: { engine: "noctis-warm-scientific-base" },
  });

  try {
    const t0 = Date.now();
    const pip = await sandbox.runCommand(
      "python3",
      ["-m", "pip", "install", "--quiet", "--disable-pip-version-check", ...PACKAGES],
      { timeoutMs: 120_000 },
    );
    if (pip.exitCode !== 0) {
      throw new Error(`pip install failed (exit ${pip.exitCode}): ${await pip.stderr()}`);
    }
    const verify = await sandbox.runCommand(
      "python3",
      [
        "-c",
        "import numpy, scipy, mpmath, sympy, statsmodels, pytest; print('OK', numpy.__version__, scipy.__version__, mpmath.__version__, sympy.__version__, statsmodels.__version__, pytest.__version__)",
      ],
      { timeoutMs: 15_000 },
    );
    console.log(`[noctis-warm-snapshot] Verified in ${Date.now() - t0} ms: ${(await verify.stdout()).trim()}`);
    if (verify.exitCode !== 0) {
      throw new Error(`Import verification failed: ${await verify.stderr()}`);
    }

    const snap = await sandbox.snapshot({ expiration: 0 });
    console.log(`\n=== NOCTIS WARM SCIENTIFIC SNAPSHOT READY ===`);
    console.log(`SNAPSHOT_ID=${snap.snapshotId}`);
    console.log(`Run: vercel env add NOCTIS_VERCEL_SANDBOX_SNAPSHOT_ID production <<< "${snap.snapshotId}"`);
  } finally {
    await sandbox.stop().catch(() => {});
  }
}

main().catch((err) => {
  console.error("[noctis-warm-snapshot] Error:", err instanceof Error ? err.message : String(err));
  process.exit(1);
});
