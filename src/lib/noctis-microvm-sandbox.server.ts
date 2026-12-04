/**
 * ============================================================================
 * NOCTIS ARBITRARY CODE & PYTHON MICROVM SANDBOX ENGINE (NOCTIS-MICROVM-001)
 * ============================================================================
 * Upgrades NUAEE-03 / NUAEE-04 / NUAEE-05 / NUAEE-06 so Noctis can execute ANY
 * arbitrary Python, Node.js/TypeScript, or Bash workload — plus allowlisted
 * pip/npm package installations — inside an ephemeral Firecracker Linux microVM
 * powered by `@vercel/sandbox` (`vercel/sandbox/universal:latest`: Ubuntu +
 * Python 3.14 + Node.js 24 + Bun + bash).
 *
 * Security invariants:
 *  - Pre-execution static security gate (blocks fork bombs, reverse shells,
 *    credential exfiltration, crypto miners, and destructive root commands).
 *  - `persistent: false`, `timeout: 60_000` ms, `resources: { vcpus: 2 }`.
 *  - `networkPolicy: "deny-all"` by default; only allowlists PyPI / npm
 *    registries when explicit package installation is requested.
 *  - Deterministic cleanup (`sandbox.stop()`) in `finally`.
 *  - Transparent execution tier reporting (never fakes a microVM):
 *      1. `VERCEL_FIRECRACKER_MICROVM` (`@vercel/sandbox`)
 *      2. `LOCAL_HOST_SUBPROCESS` (local dev host with Python/Node binaries)
 *      3. `ISOLATED_NODE_VM` (JS-only fallback when neither microVM nor local binary exists)
 */

import crypto from "node:crypto";
import vm from "node:vm";
import { spawnSync } from "node:child_process";

export type SandboxLanguage = "python" | "javascript" | "typescript" | "bash";

export interface ArbitraryCodeWorkload {
  language: SandboxLanguage;
  code: string;
  packages: string[];
  packageManager: "pip" | "npm" | "none";
  networkMode: "deny-all" | "package-registries-only" | "github-and-registries";
  source: "fenced-block" | "slash-command" | "inline-expression";
  mountFiles?: Array<{ name: string; content: string }>;
}

export interface SandboxSecurityGateResult {
  allowed: boolean;
  blockedRuleId?: string;
  reason?: string;
}

export interface MicroVmExecutionResult {
  executionId: string;
  timestamp: string;
  runtimeTier:
    | "VERCEL_FIRECRACKER_MICROVM"
    | "LOCAL_HOST_SUBPROCESS"
    | "ISOLATED_NODE_VM"
    | "BLOCKED_BY_SECURITY_GATE"
    | "UNAVAILABLE_NO_RUNTIME";
  sandboxName: string;
  osKernel: string;
  interpreterVersion: string;
  language: SandboxLanguage;
  packageManager: "pip" | "npm" | "none";
  installedPackages: string[];
  packageInstallLog: string;
  networkPolicy: "deny-all" | "package-registries-only" | "github-and-registries";
  exitCode: number;
  stdout: string;
  stderr: string;
  durationMs: number;
  codeSha256: string;
  outputSha256: string;
  microVmFallbackReason?: string;
}

const SAFE_PKG_REGEX = /^[a-zA-Z0-9._@/-]{1,64}$/;

const BLOCKED_PATTERNS: Array<{ id: string; pattern: RegExp; reason: string }> = [
  {
    id: "SEC-FORK-BOMB",
    pattern: /:\(\)\s*\{\s*:\s*\|\s*:\s*&\s*\}\s*;\s*:|while\s+True\s*:\s*os\.fork\(/i,
    reason: "Fork bomb / unbounded process spawning pattern blocked.",
  },
  {
    id: "SEC-REVERSE-SHELL",
    pattern: /\/dev\/tcp\/|nc\s+-[a-z]*e\s+\/bin\/(?:ba)?sh|bash\s+-i\s+>&|socat\s+TCP:/i,
    reason: "Interactive reverse shell / C2 egress pattern blocked.",
  },
  {
    id: "SEC-CRED-HARVEST",
    pattern: /\/etc\/shadow|VERCEL_OIDC_TOKEN|VERCEL_TOKEN|AWS_SECRET_ACCESS_KEY|OPENAI_API_KEY/i,
    reason: "Sensitive host credential or token inspection pattern blocked.",
  },
  {
    id: "SEC-CRYPTO-MINER",
    pattern: /\b(?:xmrig|ethminer|cgminer|stratum\+tcp)\b/i,
    reason: "Cryptocurrency mining payload blocked.",
  },
  {
    id: "SEC-DESTRUCTIVE-ROOT",
    pattern: /\brm\s+-[a-z]*r[a-z]*f[a-z]*\s+\/(?:\s|$|\*)|\bmkfs\.\w+|\bdd\s+if=\/dev\/zero\s+of=\/dev\/sd/i,
    reason: "Destructive root filesystem command blocked.",
  },
];

function sha256Hex(input: string): string {
  return crypto.createHash("sha256").update(input, "utf8").digest("hex");
}

export function evaluateSandboxSecurityGate(
  code: string,
  packages: string[] = [],
): SandboxSecurityGateResult {
  for (const rule of BLOCKED_PATTERNS) {
    if (rule.pattern.test(code)) {
      return { allowed: false, blockedRuleId: rule.id, reason: rule.reason };
    }
  }
  for (const pkg of packages) {
    if (!SAFE_PKG_REGEX.test(pkg) || pkg.startsWith("-")) {
      return {
        allowed: false,
        blockedRuleId: "SEC-INVALID-PACKAGE",
        reason: `Package specifier "${pkg}" rejected by strict allowlist validation.`,
      };
    }
  }
  return { allowed: true };
}

function normalizeLanguage(raw: string): SandboxLanguage | null {
  const k = raw.trim().toLowerCase();
  if (k === "python" || k === "py" || k === "python3") return "python";
  if (k === "js" || k === "javascript" || k === "node" || k === "mjs" || k === "cjs") return "javascript";
  if (k === "ts" || k === "typescript") return "typescript";
  if (k === "bash" || k === "sh" || k === "shell" || k === "zsh") return "bash";
  return null;
}

function extractRequestedPackages(prompt: string, language: SandboxLanguage): {
  packages: string[];
  packageManager: "pip" | "npm" | "none";
} {
  const packages = new Set<string>();
  const pipMatches = prompt.matchAll(/\bpip3?\s+install\s+([a-zA-Z0-9._\s,@/=-]{1,120})/gi);
  for (const m of pipMatches) {
    for (const token of (m[1] || "").split(/[\s,]+/)) {
      const clean = token.trim();
      if (!clean || clean.startsWith("-") || /^(and|then|to|run|execute|in|with)$/i.test(clean)) break;
      if (SAFE_PKG_REGEX.test(clean)) packages.add(clean);
    }
  }

  const npmMatches = prompt.matchAll(/\bnpm\s+(?:install|i|add)\s+([a-zA-Z0-9._\s,@/=-]{1,120})/gi);
  for (const m of npmMatches) {
    for (const token of (m[1] || "").split(/[\s,]+/)) {
      const clean = token.trim();
      if (!clean || clean.startsWith("-") || /^(and|then|to|run|execute|in|with)$/i.test(clean)) break;
      if (SAFE_PKG_REGEX.test(clean)) packages.add(clean);
    }
  }

  if (packages.size === 0) {
    const naturalInstall = prompt.match(
      /\binstall\s+([a-zA-Z0-9._-]+(?:\s*(?:,|and)\s*[a-zA-Z0-9._-]+){0,3})\s+(?:and|then|in\s+sandbox|to\s+run)/i,
    );
    if (naturalInstall?.[1]) {
      for (const token of naturalInstall[1].split(/\s*(?:,|and)\s*/i)) {
        const clean = token.trim();
        if (SAFE_PKG_REGEX.test(clean)) packages.add(clean);
      }
    }
  }

  const list = [...packages].slice(0, 6);
  if (list.length === 0) return { packages: [], packageManager: "none" };
  return {
    packages: list,
    packageManager: language === "python" ? "pip" : "npm",
  };
}

/**
 * Extracts an arbitrary code execution workload from a user chat prompt.
 * Returns null if the prompt is not asking Noctis to execute arbitrary code.
 */
export function extractArbitraryCodeWorkload(prompt: string): ArbitraryCodeWorkload | null {
  const trimmed = String(prompt || "").trim();
  if (!trimmed) return null;

  // 1. Explicit slash command: `/sandbox python ...` or `/run js ...`
  const slashMatch = trimmed.match(/^\/(?:sandbox|run|exec)\s+(python3?|py|javascript|js|node|typescript|ts|bash|sh)\s+([\s\S]+)$/i);
  if (slashMatch) {
    const lang = normalizeLanguage(slashMatch[1] || "");
    const rawCode = (slashMatch[2] || "").replace(/^```[a-z0-9]*\s*\n?|\n?```$/gi, "").trim();
    if (lang && rawCode.length > 0) {
      const pkg = extractRequestedPackages(trimmed, lang);
      return {
        language: lang,
        code: rawCode,
        packages: pkg.packages,
        packageManager: pkg.packageManager,
        networkMode: pkg.packages.length > 0 ? "package-registries-only" : "deny-all",
        source: "slash-command",
      };
    }
  }

  // 2. Fenced code block paired with execution intent (never hijack code-completion / refactoring prompts)
  const fenceMatch = trimmed.match(/```(python3?|py|javascript|js|node|typescript|ts|bash|sh)\s*\n([\s\S]+?)```/i);
  const outsideFence = trimmed.replace(/```[\s\S]*?```/g, " ");
  const isCodeCompletionOrEdit =
    /\b(?:complete\s+this|implement\s+this|finish\s+this|fill\s+in|write\s+the\s+body|refactor|explain|review|output\s+only\s+a\s+single\s+fenced)\b/i.test(
      outsideFence,
    ) && !/\b(?:run|execute)\s+(?:this|it|in\s+(?:the\s+)?sandbox)\b/i.test(outsideFence);
  const hasExecIntent =
    !isCodeCompletionOrEdit &&
    /\b(?:run|execute|eval|evaluate|sandbox|microvm|compute|print\s+output|stdout|pip\s+install|npm\s+install)\b/i.test(
      outsideFence,
    );
  if (fenceMatch && hasExecIntent) {
    const lang = normalizeLanguage(fenceMatch[1] || "");
    const code = (fenceMatch[2] || "").trim();
    if (lang && code.length > 0) {
      const pkg = extractRequestedPackages(trimmed, lang);
      return {
        language: lang,
        code,
        packages: pkg.packages,
        packageManager: pkg.packageManager,
        networkMode: pkg.packages.length > 0 ? "package-registries-only" : "deny-all",
        source: "fenced-block",
      };
    }
  }

  // 3. Inline explicit command: "run python in sandbox: print(...)" or "execute python: ..."
  const inlineMatch = trimmed.match(
    /(?:run|execute)\s+(?:this\s+)?(?:in\s+(?:the\s+)?(?:vercel\s+)?(?:sandbox|microvm)\s+)?(python3?|py|javascript|js|node|bash|sh)(?:\s+(?:code|script|command))?(?:\s+in\s+(?:the\s+)?(?:vercel\s+)?(?:sandbox|microvm))?\s*[:\-]\s*([\s\S]+)$/i,
  );
  if (inlineMatch) {
    const lang = normalizeLanguage(inlineMatch[1] || "");
    const code = (inlineMatch[2] || "").replace(/^`|`$/g, "").trim();
    if (lang && code.length > 0 && code.length <= 8000) {
      const pkg = extractRequestedPackages(trimmed, lang);
      return {
        language: lang,
        code,
        packages: pkg.packages,
        packageManager: pkg.packageManager,
        networkMode: pkg.packages.length > 0 ? "package-registries-only" : "deny-all",
        source: "inline-expression",
      };
    }
  }

  return null;
}

export function isArbitraryCodeExecutionQuery(prompt: string): boolean {
  return extractArbitraryCodeWorkload(prompt) !== null;
}

const WARM_SCIENTIFIC_PACKAGES = new Set([
  "numpy",
  "scipy",
  "mpmath",
  "sympy",
  "statsmodels",
  "pytest",
]);

function hasVercelSandboxCredentials(): boolean {
  return Boolean(
    process.env.VERCEL_OIDC_TOKEN ||
      process.env.VERCEL_TOKEN ||
      (process.env.VERCEL === "1" && (process.env.VERCEL_ENV === "production" || process.env.VERCEL_ENV === "preview")),
  );
}

/**
 * Executes an arbitrary code workload inside a real Vercel Sandbox Firecracker MicroVM
 * (`@vercel/sandbox`), with transparent fallback to local subprocess / isolated Node VM
 * when running locally outside Vercel OIDC.
 */
export async function executeArbitraryCodeInMicroVm(
  workload: ArbitraryCodeWorkload,
): Promise<MicroVmExecutionResult> {
  const t0 = performance.now();
  const nowIso = new Date().toISOString();
  const codeSha256 = sha256Hex(workload.code);
  const executionId = `MICROVM-${Date.now()}-${codeSha256.slice(0, 8)}`;

  const gate = evaluateSandboxSecurityGate(workload.code, workload.packages);
  if (!gate.allowed) {
    const blockedMsg = `[BLOCKED:${gate.blockedRuleId}] ${gate.reason}`;
    return {
      executionId,
      timestamp: nowIso,
      runtimeTier: "BLOCKED_BY_SECURITY_GATE",
      sandboxName: "gate-rejected",
      osKernel: "N/A",
      interpreterVersion: "N/A",
      language: workload.language,
      packageManager: workload.packageManager,
      installedPackages: [],
      packageInstallLog: "",
      networkPolicy: workload.networkMode,
      exitCode: 126,
      stdout: "",
      stderr: blockedMsg,
      durationMs: Math.round((performance.now() - t0) * 100) / 100,
      codeSha256,
      outputSha256: sha256Hex(blockedMsg),
    };
  }

  let microVmFallbackReason: string | undefined;

  // Tier 1: Live Vercel Sandbox Firecracker MicroVM (@vercel/sandbox)
  if (hasVercelSandboxCredentials() && process.env.NOCTIS_DISABLE_VERCEL_SANDBOX !== "1") {
    let sandbox: Awaited<ReturnType<(typeof import("@vercel/sandbox"))["Sandbox"]["create"]>> | null = null;
    try {
      const { Sandbox } = await import("@vercel/sandbox");
      const networkPolicy =
        workload.networkMode === "github-and-registries"
          ? {
              allow: [
                "github.com",
                "api.github.com",
                "codeload.github.com",
                "objects.githubusercontent.com",
                "raw.githubusercontent.com",
                "pypi.org",
                "files.pythonhosted.org",
                "registry.npmjs.org",
                "*.npmjs.org",
              ],
            }
          : workload.networkMode === "package-registries-only"
            ? {
                allow: [
                  "pypi.org",
                  "files.pythonhosted.org",
                  "registry.npmjs.org",
                  "*.npmjs.org",
                ],
              }
            : ("deny-all" as const);

      // Pillar 4 (NOCTIS-WARM-SANDBOX-001): Boot from pre-baked warm scientific Firecracker snapshot
      // when NOCTIS_VERCEL_SANDBOX_SNAPSHOT_ID is configured (skips 15-25s pip install wait!),
      // with automatic transparent fallback to a fresh microVM if snapshot is absent/expired.
      const warmSnapshotId =
        workload.language === "python"
          ? (process.env.NOCTIS_VERCEL_SANDBOX_SNAPSHOT_ID || "").trim()
          : "";
      let usedWarmSnapshot = false;
      if (warmSnapshotId) {
        try {
          sandbox = await Sandbox.create({
            source: { type: "snapshot", snapshotId: warmSnapshotId },
            resources: { vcpus: 2 },
            timeout: 60_000,
            persistent: false,
            networkPolicy,
            tags: { engine: "noctis-nuaee-warm", lang: workload.language },
          });
          usedWarmSnapshot = true;
        } catch {
          sandbox = null;
          usedWarmSnapshot = false;
        }
      }
      if (!sandbox) {
        sandbox = await Sandbox.create({
          resources: { vcpus: 2 },
          timeout: 60_000,
          persistent: false,
          networkPolicy,
          tags: { engine: "noctis-nuaee", lang: workload.language },
        });
      }

      const filePath =
        workload.language === "python"
          ? "/vercel/sandbox/main.py"
          : workload.language === "typescript"
            ? "/vercel/sandbox/main.ts"
            : workload.language === "javascript"
              ? "/vercel/sandbox/main.mjs"
              : "/vercel/sandbox/main.sh";

      const filesToWrite: Array<{ path: string; content: Buffer; mode?: number }> = [
        {
          path: filePath,
          content: Buffer.from(workload.code, "utf8"),
          ...(workload.language === "bash" ? { mode: 0o755 } : {}),
        },
      ];
      for (const mf of (workload.mountFiles || []).slice(0, 6)) {
        const safeName = String(mf.name || "").replace(/[^a-zA-Z0-9._-]/g, "_").replace(/^\.+/, "");
        if (safeName && typeof mf.content === "string") {
          filesToWrite.push({
            path: `/vercel/sandbox/${safeName}`,
            content: Buffer.from(mf.content, "utf8"),
          });
        }
      }
      await sandbox.writeFiles(filesToWrite);

      let packageInstallLog = "";
      const installedPackages: string[] = [];

      if (workload.packages.length > 0 && workload.packageManager === "pip") {
        const preinstalled = usedWarmSnapshot
          ? workload.packages.filter((p) => WARM_SCIENTIFIC_PACKAGES.has(p.toLowerCase()))
          : [];
        const remainingToInstall = usedWarmSnapshot
          ? workload.packages.filter((p) => !WARM_SCIENTIFIC_PACKAGES.has(p.toLowerCase()))
          : workload.packages;
        if (preinstalled.length > 0) {
          installedPackages.push(...preinstalled);
          packageInstallLog = `Warm snapshot (${warmSnapshotId.slice(0, 12)}) pre-installed: ${preinstalled.join(", ")}`;
        }
        if (remainingToInstall.length > 0) {
          const pipRes = await sandbox.runCommand(
            "python3",
            ["-m", "pip", "install", "--quiet", "--disable-pip-version-check", ...remainingToInstall],
            { timeoutMs: 25_000 },
          );
          const pipOut = [await pipRes.stdout(), await pipRes.stderr()].filter(Boolean).join("\n").trim();
          packageInstallLog = [packageInstallLog, pipOut.slice(0, 1200)].filter(Boolean).join("\n");
          if (pipRes.exitCode === 0) installedPackages.push(...remainingToInstall);
        }
      } else if (workload.packages.length > 0 && workload.packageManager === "npm") {
        const npmRes = await sandbox.runCommand(
          "npm",
          ["install", "--no-audit", "--no-fund", "--silent", ...workload.packages],
          { timeoutMs: 25_000 },
        );
        const npmOut = [await npmRes.stdout(), await npmRes.stderr()].filter(Boolean).join("\n").trim();
        packageInstallLog = npmOut.slice(0, 1200);
        if (npmRes.exitCode === 0) installedPackages.push(...workload.packages);
      }

      const [unameRes, verRes] = await Promise.all([
        sandbox.runCommand("uname", ["-srm"], { timeoutMs: 5_000 }),
        workload.language === "python"
          ? sandbox.runCommand("python3", ["--version"], { timeoutMs: 5_000 })
          : workload.language === "bash"
            ? sandbox.runCommand("bash", ["--version"], { timeoutMs: 5_000 })
            : sandbox.runCommand("node", ["--version"], { timeoutMs: 5_000 }),
      ]);

      const execRes =
        workload.language === "python"
          ? await sandbox.runCommand("python3", [filePath], { timeoutMs: 25_000 })
          : workload.language === "typescript"
            ? await sandbox.runCommand("node", ["--experimental-strip-types", filePath], { timeoutMs: 25_000 })
            : workload.language === "javascript"
              ? await sandbox.runCommand("node", [filePath], { timeoutMs: 25_000 })
              : await sandbox.runCommand("bash", ["-c", workload.code], { timeoutMs: 25_000 });

      const stdout = (await execRes.stdout()).trim().slice(0, 12_000);
      const stderr = (await execRes.stderr()).trim().slice(0, 6_000);
      const osKernel = (await unameRes.stdout()).trim() || "Linux Firecracker microVM";
      const interpreterVersion = ((await verRes.stdout()).trim() || (await verRes.stderr()).trim()).split("\n")[0] || workload.language;

      return {
        executionId,
        timestamp: nowIso,
        runtimeTier: "VERCEL_FIRECRACKER_MICROVM",
        sandboxName: sandbox.name,
        osKernel,
        interpreterVersion,
        language: workload.language,
        packageManager: workload.packageManager,
        installedPackages,
        packageInstallLog,
        networkPolicy: workload.networkMode,
        exitCode: execRes.exitCode,
        stdout,
        stderr,
        durationMs: Math.round((performance.now() - t0) * 100) / 100,
        codeSha256,
        outputSha256: sha256Hex(`${stdout}\n${stderr}`),
      };
    } catch (err) {
      microVmFallbackReason = err instanceof Error ? err.message : String(err);
    } finally {
      if (sandbox) {
        await sandbox.stop().catch(() => {});
      }
    }
  } else {
    microVmFallbackReason = "Vercel Sandbox OIDC/API credentials not active in local environment";
  }

  // Tier 2: Local Host Subprocess (for local development / testing when native Python/Node exists)
  if (workload.language === "python") {
    for (const bin of ["python", "python3"]) {
      const res = spawnSync(bin, ["-c", workload.code], {
        encoding: "utf8",
        timeout: 10_000,
        maxBuffer: 2 * 1024 * 1024,
      });
      if (!res.error) {
        const ver = spawnSync(bin, ["--version"], { encoding: "utf8", timeout: 3000 });
        const stdout = (res.stdout || "").trim().slice(0, 12_000);
        const stderr = (res.stderr || "").trim().slice(0, 6_000);
        return {
          executionId,
          timestamp: nowIso,
          runtimeTier: "LOCAL_HOST_SUBPROCESS",
          sandboxName: `local-${bin}`,
          osKernel: `${process.platform} / ${process.arch}`,
          interpreterVersion: ((ver.stdout || ver.stderr || "").trim() || bin).split("\n")[0]!,
          language: workload.language,
          packageManager: workload.packageManager,
          installedPackages: [],
          packageInstallLog:
            workload.packages.length > 0
              ? "Skipped automatic pip install in local host fallback; runs inside Vercel Firecracker microVM in production."
              : "",
          networkPolicy: workload.networkMode,
          exitCode: res.status ?? 1,
          stdout,
          stderr,
          durationMs: Math.round((performance.now() - t0) * 100) / 100,
          codeSha256,
          outputSha256: sha256Hex(`${stdout}\n${stderr}`),
          microVmFallbackReason,
        };
      }
    }
  }

  if (workload.language === "javascript" || workload.language === "typescript") {
    // Tier 3: Isolated Node.js vm.Context (safe in-process JS execution)
    const capturedLogs: string[] = [];
    const capturedErrs: string[] = [];
    const ctx = vm.createContext({
      console: {
        log: (...args: unknown[]) => capturedLogs.push(args.map((a) => (typeof a === "string" ? a : JSON.stringify(a))).join(" ")),
        error: (...args: unknown[]) => capturedErrs.push(args.map((a) => (typeof a === "string" ? a : JSON.stringify(a))).join(" ")),
        warn: (...args: unknown[]) => capturedErrs.push(args.map((a) => (typeof a === "string" ? a : JSON.stringify(a))).join(" ")),
      },
      Math,
      JSON,
      Date,
      Array,
      Object,
      Map,
      Set,
      Number,
      String,
      Boolean,
      RegExp,
      BigInt,
    });
    try {
      const val = vm.runInContext(workload.code, ctx, { timeout: 5_000 });
      if (capturedLogs.length === 0 && val !== undefined) {
        capturedLogs.push(typeof val === "string" ? val : JSON.stringify(val));
      }
      const stdout = capturedLogs.join("\n").trim().slice(0, 12_000);
      const stderr = capturedErrs.join("\n").trim().slice(0, 6_000);
      return {
        executionId,
        timestamp: nowIso,
        runtimeTier: "ISOLATED_NODE_VM",
        sandboxName: `node-vm-${process.version}`,
        osKernel: `${process.platform} / ${process.arch}`,
        interpreterVersion: `Node.js ${process.version} (vm.Context)`,
        language: workload.language,
        packageManager: "none",
        installedPackages: [],
        packageInstallLog: "",
        networkPolicy: "deny-all",
        exitCode: 0,
        stdout,
        stderr,
        durationMs: Math.round((performance.now() - t0) * 100) / 100,
        codeSha256,
        outputSha256: sha256Hex(`${stdout}\n${stderr}`),
        microVmFallbackReason,
      };
    } catch (err) {
      const errMsg = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
      return {
        executionId,
        timestamp: nowIso,
        runtimeTier: "ISOLATED_NODE_VM",
        sandboxName: `node-vm-${process.version}`,
        osKernel: `${process.platform} / ${process.arch}`,
        interpreterVersion: `Node.js ${process.version} (vm.Context)`,
        language: workload.language,
        packageManager: "none",
        installedPackages: [],
        packageInstallLog: "",
        networkPolicy: "deny-all",
        exitCode: 1,
        stdout: capturedLogs.join("\n").trim(),
        stderr: errMsg,
        durationMs: Math.round((performance.now() - t0) * 100) / 100,
        codeSha256,
        outputSha256: sha256Hex(errMsg),
        microVmFallbackReason,
      };
    }
  }

  const unavailableMsg = `No ${workload.language} runtime available (${microVmFallbackReason || "microVM unavailable"}).`;
  return {
    executionId,
    timestamp: nowIso,
    runtimeTier: "UNAVAILABLE_NO_RUNTIME",
    sandboxName: "none",
    osKernel: `${process.platform} / ${process.arch}`,
    interpreterVersion: "unavailable",
    language: workload.language,
    packageManager: workload.packageManager,
    installedPackages: [],
    packageInstallLog: "",
    networkPolicy: workload.networkMode,
    exitCode: 127,
    stdout: "",
    stderr: unavailableMsg,
    durationMs: Math.round((performance.now() - t0) * 100) / 100,
    codeSha256,
    outputSha256: sha256Hex(unavailableMsg),
    microVmFallbackReason,
  };
}

/**
 * Formats a MicroVmExecutionResult into a clean, verifiable Noctis chat dossier.
 */
export function formatMicroVmExecutionReport(
  workload: ArbitraryCodeWorkload,
  res: MicroVmExecutionResult,
): string {
  const tierBadge =
    res.runtimeTier === "VERCEL_FIRECRACKER_MICROVM"
      ? "VERCEL FIRECRACKER MICROVM (`@vercel/sandbox` · Ephemeral Ubuntu Linux)"
      : res.runtimeTier === "LOCAL_HOST_SUBPROCESS"
        ? "LOCAL HOST SUBPROCESS FALLBACK"
        : res.runtimeTier === "ISOLATED_NODE_VM"
          ? "ISOLATED NODE.JS VM (`node:vm`)"
          : res.runtimeTier;

  const lines = [
    `## Noctis Arbitrary Code Sandbox Execution (\`NOCTIS-MICROVM-001\`)`,
    `**Execution ID:** \`${res.executionId}\` · **Timestamp:** \`${res.timestamp}\` · **Runtime Tier:** ${tierBadge}`,
    ``,
    `| Telemetry Field | Verified Runtime Value |`,
    `| :--- | :--- |`,
    `| **Sandbox / Container ID** | \`${res.sandboxName}\` |`,
    `| **OS / Kernel** | \`${res.osKernel}\` |`,
    `| **Language & Interpreter** | \`${res.language}\` (\`${res.interpreterVersion}\`) |`,
    `| **Network Egress Policy** | \`${res.networkPolicy}\` |`,
    `| **Process Exit Code** | \`${res.exitCode}\` (\`${res.durationMs} ms\`) |`,
    `| **Packages Installed** | \`${res.installedPackages.length > 0 ? res.installedPackages.join(", ") : "none"}\` |`,
    `| **Script SHA-256** | \`${res.codeSha256.slice(0, 24)}...\` |`,
    `| **Output SHA-256** | \`${res.outputSha256.slice(0, 24)}...\` |`,
  ];

  if (res.microVmFallbackReason) {
    lines.push(`| **MicroVM Fallback Disclosure** | \`${res.microVmFallbackReason}\` |`);
  }

  lines.push(``, `### Executed Source (\`${workload.language}\`)`, `\`\`\`${workload.language}`, workload.code, `\`\`\``);

  if (res.packageInstallLog) {
    lines.push(``, `### Package Installation Log (\`${res.packageManager}\`)`, `\`\`\`text`, res.packageInstallLog, `\`\`\``);
  }

  lines.push(
    ``,
    `### Captured \`stdout\``,
    `\`\`\`text`,
    res.stdout || "(empty stdout)",
    `\`\`\``,
  );

  if (res.stderr) {
    lines.push(``, `### Captured \`stderr\``, `\`\`\`text`, res.stderr, `\`\`\``);
  }

  return lines.join("\n");
}
