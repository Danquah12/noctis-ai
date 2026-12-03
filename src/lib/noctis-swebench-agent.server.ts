/**
 * ============================================================================
 * NOCTIS SWE-BENCH MULTI-FILE REPO ENGINEERING AGENT
 * Subsystem: NOCTIS-SWEBENCH-001 (Mission #3)
 * ============================================================================
 * True Claude Code / Codex / SWE-agent test-driven multi-file repair loop:
 *   1. Parses inline multi-file repositories (`--- path/to/file.py ---` or
 *      fenced blocks with file paths) OR fetches target files from a live
 *      GitHub repo (`github.com/owner/repo`).
 *   2. Materializes the repo inside an isolated git workspace in our
 *      Firecracker MicroVM (`NOCTIS-MICROVM-001`) and runs the real test suite
 *      (`pytest` / `unittest` / `node --test`) FIRST to reproduce the failure.
 *   3. Iteratively synthesizes strict-JSON multi-file patches via LLM using
 *      the exact failing traceback, writes all edited files, and re-runs the
 *      test suite (up to 3 repair iterations) until ALL tests pass.
 *   4. Emits the exact unified `git diff`, baseline-vs-patched test logs,
 *      runtime tier proof, and cryptographic audit ID.
 */

import crypto from "node:crypto";
import { callNoctisActiveLlm } from "./noctis-sovereign-llm.server.ts";
import { executeArbitraryCodeInMicroVm, type MicroVmExecutionResult } from "./noctis-microvm-sandbox.server.ts";

export interface SweBenchFile {
  path: string;
  content: string;
}

export interface SweBenchIteration {
  iteration: number;
  phase: "REPRODUCE_BASELINE" | "PATCH_AND_TEST";
  rootCause?: string;
  filesModified: string[];
  exitCode: number;
  stdout: string;
  stderr: string;
  runtimeTier: string;
  durationMs: number;
}

export interface SweBenchAgentResult {
  auditId: string;
  timestamp: string;
  language: "python" | "javascript";
  repoSource?: string;
  gitCommitSha?: string;
  taskDescription: string;
  filesLoaded: string[];
  baselineReproducedFailure: boolean;
  iterations: SweBenchIteration[];
  finalExitCode: number;
  unifiedDiff: string;
  patchedFiles?: Record<string, string>;
  rootCauseSummary: string;
  verificationState: "VERIFIED_SWEBENCH_TESTS_GREEN" | "PARTIAL_PATCH_UNVERIFIED" | "FAILED_SWEBENCH";
  totalDurationMs: number;
}

export interface SweBenchPrRequest {
  owner: string;
  repo: string;
  githubToken?: string;
  auditId: string;
  rootCauseSummary: string;
  unifiedDiff: string;
  patchedFiles: Record<string, string>;
  verificationState: SweBenchAgentResult["verificationState"];
  baseBranch?: string;
  title?: string;
}

export interface SweBenchPrResult {
  ok: boolean;
  subsystem: "NOCTIS-SWEBENCH-PR-001";
  branch?: string;
  prNumber?: number;
  prUrl?: string;
  filesCommitted?: string[];
  error?: string;
}

/**
 * Autonomous GitHub Pull Request Creator (NOCTIS-SWEBENCH-PR-001).
 * Strictly gated on `VERIFIED_SWEBENCH_TESTS_GREEN` — never opens an unverified PR.
 */
export async function createVerifiedGitHubPullRequest(req: SweBenchPrRequest): Promise<SweBenchPrResult> {
  if (req.verificationState !== "VERIFIED_SWEBENCH_TESTS_GREEN") {
    return {
      ok: false,
      subsystem: "NOCTIS-SWEBENCH-PR-001",
      error: `Refused to create PR: verificationState is ${req.verificationState} (must be VERIFIED_SWEBENCH_TESTS_GREEN).`,
    };
  }
  const owner = String(req.owner || "").trim();
  const repo = String(req.repo || "").trim().replace(/\.git$/i, "");
  if (!SAFE_GH_SEGMENT_RE.test(owner) || !SAFE_GH_SEGMENT_RE.test(repo)) {
    return { ok: false, subsystem: "NOCTIS-SWEBENCH-PR-001", error: "Invalid GitHub owner/repo identifier." };
  }
  const fileEntries = Object.entries(req.patchedFiles || {}).filter(([p, c]) => p.trim() && typeof c === "string");
  if (fileEntries.length === 0) {
    return { ok: false, subsystem: "NOCTIS-SWEBENCH-PR-001", error: "No patched files provided to commit." };
  }
  const token = (req.githubToken || process.env.GITHUB_TOKEN || "").trim();
  if (!token) {
    return {
      ok: false,
      subsystem: "NOCTIS-SWEBENCH-PR-001",
      error: "GitHub token required (pass githubToken in request or set GITHUB_TOKEN env var).",
    };
  }

  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "Content-Type": "application/json",
    "User-Agent": "Noctis-SWEBench-PR/1.0",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  const apiBase = `https://api.github.com/repos/${owner}/${repo}`;

  try {
    // 1. Resolve default branch & HEAD SHA
    const repoRes = await fetch(apiBase, { headers, signal: AbortSignal.timeout(12_000) });
    if (!repoRes.ok) {
      return { ok: false, subsystem: "NOCTIS-SWEBENCH-PR-001", error: `GitHub repo lookup failed (HTTP ${repoRes.status}).` };
    }
    const repoInfo = (await repoRes.json()) as { default_branch?: string };
    const baseBranch = (req.baseBranch || repoInfo.default_branch || "main").trim();

    const refRes = await fetch(`${apiBase}/git/ref/heads/${encodeURIComponent(baseBranch)}`, {
      headers,
      signal: AbortSignal.timeout(12_000),
    });
    if (!refRes.ok) {
      return { ok: false, subsystem: "NOCTIS-SWEBENCH-PR-001", error: `Failed to resolve base branch ${baseBranch} (HTTP ${refRes.status}).` };
    }
    const refData = (await refRes.json()) as { object?: { sha?: string } };
    const baseSha = refData.object?.sha;
    if (!baseSha) {
      return { ok: false, subsystem: "NOCTIS-SWEBENCH-PR-001", error: "Could not resolve base branch commit SHA." };
    }

    // 2. Create isolated fix branch
    const slug = req.auditId.replace(/[^a-zA-Z0-9]/g, "").slice(-8).toLowerCase() || String(Date.now()).slice(-6);
    const branch = `noctis/fix-${slug}`;
    const createRefRes = await fetch(`${apiBase}/git/refs`, {
      method: "POST",
      headers,
      body: JSON.stringify({ ref: `refs/heads/${branch}`, sha: baseSha }),
      signal: AbortSignal.timeout(12_000),
    });
    if (!createRefRes.ok) {
      return { ok: false, subsystem: "NOCTIS-SWEBENCH-PR-001", error: `Failed to create branch ${branch} (HTTP ${createRefRes.status}).` };
    }

    // 3. Commit each verified patched file onto the new branch
    const committed: string[] = [];
    for (const [rawPath, content] of fileEntries.slice(0, 10)) {
      const cleanPath = rawPath.replace(/^\/+/, "").replace(/\.\./g, "");
      let existingSha: string | undefined;
      const getFileRes = await fetch(
        `${apiBase}/contents/${cleanPath.split("/").map(encodeURIComponent).join("/")}?ref=${encodeURIComponent(branch)}`,
        { headers, signal: AbortSignal.timeout(10_000) },
      );
      if (getFileRes.ok) {
        const fData = (await getFileRes.json()) as { sha?: string };
        existingSha = fData.sha;
      }
      const putRes = await fetch(
        `${apiBase}/contents/${cleanPath.split("/").map(encodeURIComponent).join("/")}`,
        {
          method: "PUT",
          headers,
          body: JSON.stringify({
            message: `fix: ${req.rootCauseSummary.slice(0, 72)} (${req.auditId})`,
            content: Buffer.from(content.endsWith("\n") ? content : `${content}\n`, "utf8").toString("base64"),
            branch,
            ...(existingSha ? { sha: existingSha } : {}),
          }),
          signal: AbortSignal.timeout(12_000),
        },
      );
      if (!putRes.ok) {
        return { ok: false, subsystem: "NOCTIS-SWEBENCH-PR-001", error: `Failed to commit ${cleanPath} (HTTP ${putRes.status}).` };
      }
      committed.push(cleanPath);
    }

    // 4. Open Pull Request with full Firecracker verification evidence
    const prBody = [
      `## Noctis Autonomous Verified Fix (\`NOCTIS-SWEBENCH-PR-001\`)`,
      `**Audit ID:** \`${req.auditId}\` · **Verification State:** \`VERIFIED_SWEBENCH_TESTS_GREEN\``,
      "",
      `### Root Cause Diagnosis`,
      req.rootCauseSummary,
      "",
      `### Verified Unified Diff`,
      "```diff",
      (req.unifiedDiff || "(see committed files)").slice(0, 4000),
      "```",
    ].join("\n");

    const prRes = await fetch(`${apiBase}/pulls`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        title: req.title || `fix: ${req.rootCauseSummary.slice(0, 72)}`,
        head: branch,
        base: baseBranch,
        body: prBody,
      }),
      signal: AbortSignal.timeout(12_000),
    });
    if (!prRes.ok) {
      return { ok: false, subsystem: "NOCTIS-SWEBENCH-PR-001", branch, filesCommitted: committed, error: `Branch pushed but PR creation failed (HTTP ${prRes.status}).` };
    }
    const prData = (await prRes.json()) as { number?: number; html_url?: string };
    return {
      ok: true,
      subsystem: "NOCTIS-SWEBENCH-PR-001",
      branch,
      prNumber: prData.number,
      prUrl: prData.html_url,
      filesCommitted: committed,
    };
  } catch (err) {
    return {
      ok: false,
      subsystem: "NOCTIS-SWEBENCH-PR-001",
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export interface GitHubCloneTarget {
  owner: string;
  repo: string;
  branch?: string;
  url: string;
}

const SAFE_GH_SEGMENT_RE = /^[A-Za-z0-9_.-]{1,100}$/;

export function extractGitHubCloneTarget(prompt: string): GitHubCloneTarget | null {
  const m = String(prompt || "").match(
    /(?:https?:\/\/)?github\.com\/([A-Za-z0-9_.-]{1,100})\/([A-Za-z0-9_.-]{1,100})(?:\.git)?(?:\/tree\/([A-Za-z0-9_./-]{1,80}))?/i,
  );
  if (!m?.[1] || !m?.[2]) return null;
  const owner = m[1];
  const repo = m[2].replace(/\.git$/i, "");
  const branch = m[3]?.trim();
  if (!SAFE_GH_SEGMENT_RE.test(owner) || !SAFE_GH_SEGMENT_RE.test(repo)) return null;
  if (branch && !/^[A-Za-z0-9_./-]{1,80}$/.test(branch)) return null;
  return {
    owner,
    repo,
    ...(branch ? { branch } : {}),
    url: `https://github.com/${owner}/${repo}`,
  };
}

export function isSweBenchCommand(prompt: string): boolean {
  return /^\/(?:swebench|fixrepo|patchrepo)\s+\S+/i.test(String(prompt || "").trim());
}

/**
 * Extracts multi-file payloads formatted as:
 *   --- path/to/file.py ---
 *   <code...>
 * or fenced blocks preceded by a filename header.
 */
export function extractMultiFileRepoFromPrompt(prompt: string): {
  taskDescription: string;
  files: SweBenchFile[];
} {
  const files: SweBenchFile[] = [];
  const headerRe = /(?:^|\n)[ \t]*(?:---+|===+|###)[ \t]*([A-Za-z0-9_./-]+\.(?:py|js|mjs|ts|json))[ \t]*(?:---+|===+)?[ \t]*\n/g;
  const matches = [...prompt.matchAll(headerRe)];

  if (matches.length >= 2) {
    const taskDescription = prompt.slice(0, matches[0]!.index).trim() || "Fix the failing multi-file test suite.";
    for (let i = 0; i < matches.length; i++) {
      const m = matches[i]!;
      const filePath = m[1]!.replace(/^\/+/, "").replace(/\.\./g, "");
      const start = (m.index ?? 0) + m[0].length;
      const end = i + 1 < matches.length ? matches[i + 1]!.index! : prompt.length;
      let body = prompt.slice(start, end).trim();
      // Strip optional surrounding markdown code fence
      const fenced = body.match(/^```[a-zA-Z0-9_-]*\n([\s\S]*?)\n```$/);
      if (fenced?.[1] !== undefined) body = fenced[1];
      if (filePath && body) {
        files.push({ path: filePath, content: body });
      }
    }
    return { taskDescription, files };
  }

  // Fallback: labeled fenced blocks e.g. `file: calc.py\n```python\n...\n````
  const labeledFenceRe = /(?:^|\n)(?:file|path|filename)?[:\s`*]*(?:([A-Za-z0-9_./-]+\.(?:py|js|mjs|ts)))[`*:\s]*\n```[a-zA-Z0-9_-]*\n([\s\S]*?)\n```/gi;
  let firstIdx = prompt.length;
  for (const m of prompt.matchAll(labeledFenceRe)) {
    if ((m.index ?? prompt.length) < firstIdx) firstIdx = m.index ?? prompt.length;
    const filePath = m[1]!.replace(/^\/+/, "").replace(/\.\./g, "");
    if (filePath && m[2]) {
      files.push({ path: filePath, content: m[2] });
    }
  }
  const taskDescription = prompt.slice(0, firstIdx).trim() || "Fix the failing multi-file test suite.";
  return { taskDescription, files };
}

export function isPlainEnglishSweBenchTask(prompt: string): boolean {
  const q = String(prompt || "").trim();
  if (q.length < 28) return false;
  // Mode A: Real public GitHub repo clone + execute tests / patch in Firecracker
  const gh = extractGitHubCloneTarget(q);
  if (gh) {
    const wantsRepoExecution =
      /\b(?:clone|checkout|run\s+(?:the\s+|its\s+)?(?:test|tests|pytest|unittest|vitest|jest|test\s+suite)|fix\s+(?:the\s+)?(?:bug|failing\s+tests?|issue)|patch\s+(?:the\s+)?repo|swe[- ]?bench|execute\s+(?:the\s+)?tests?)\b/i.test(
        q,
      );
    if (wantsRepoExecution) return true;
  }
  if (q.length < 60) return false;
  // Mode B: Inline multi-file repo payload
  const { files } = extractMultiFileRepoFromPrompt(q);
  if (files.length < 2) return false;
  const hasTestFile = files.some((f) => /(?:^|\/)test_|\.test\.|_test\./i.test(f.path));
  const hasFixIntent = /\b(?:fix|bug|patch|debug|repair|failing\s+tests?|make\s+(?:all\s+)?tests?\s+pass|swe[- ]?bench|pytest|node\s+--test|unittest)\b/i.test(q);
  return hasTestFile && hasFixIntent;
}

function buildGitHubRepoHarnessScript(
  target: GitHubCloneTarget,
  patchedFiles: Record<string, string> | null,
  taskKeywords: string[] = [],
): string {
  const patchJson = patchedFiles ? JSON.stringify(patchedFiles) : "null";
  const kwJson = JSON.stringify(taskKeywords.slice(0, 12));
  const repoSlug = `${target.owner}/${target.repo}`;
  const cloneUrl = `https://github.com/${repoSlug}.git`;
  const tarballUrl = target.branch
    ? `https://codeload.github.com/${repoSlug}/tar.gz/refs/heads/${target.branch}`
    : `https://codeload.github.com/${repoSlug}/tar.gz/HEAD`;

  return [
    "import difflib, importlib.util, io, json, os, re, shutil, subprocess, sys, tarfile, tempfile, traceback, unittest, urllib.request",
    `CLONE_URL = ${JSON.stringify(cloneUrl)}`,
    `TARBALL_URL = ${JSON.stringify(tarballUrl)}`,
    `BRANCH = ${JSON.stringify(target.branch || "")}`,
    `PATCH_FILES = json.loads(${JSON.stringify(patchJson)})`,
    `TASK_KEYWORDS = json.loads(${JSON.stringify(kwJson)})`,
    "def run_native_py_tests(repo_root, test_files):",
    "    sys.path.insert(0, repo_root)",
    "    src_dir = os.path.join(repo_root, 'src')",
    "    if os.path.isdir(src_dir): sys.path.insert(0, src_dir)",
    "    passed, failed, out_lines = 0, 0, []",
    "    for rel in test_files[:25]:",
    "        full = os.path.join(repo_root, rel)",
    "        mod_name = 'noctis_test_' + re.sub(r'[^a-zA-Z0-9_]', '_', rel)",
    "        try:",
    "            spec = importlib.util.spec_from_file_location(mod_name, full)",
    "            mod = importlib.util.module_from_spec(spec)",
    "            spec.loader.exec_module(mod)",
    "        except Exception:",
    "            failed += 1",
    "            out_lines.append(f'ERROR importing {rel}:\\n' + traceback.format_exc())",
    "            continue",
    "        suite = unittest.defaultTestLoader.loadTestsFromModule(mod)",
    "        if suite.countTestCases() > 0:",
    "            buf = io.StringIO()",
    "            res = unittest.TextTestRunner(stream=buf, verbosity=2).run(suite)",
    "            passed += res.testsRun - len(res.failures) - len(res.errors)",
    "            failed += len(res.failures) + len(res.errors)",
    "            out_lines.append(buf.getvalue().strip())",
    "        for name in sorted(dir(mod)):",
    "            if name.startswith('test_') and callable(getattr(mod, name)):",
    "                fn = getattr(mod, name)",
    "                try:",
    "                    fn()",
    "                    passed += 1",
    "                    out_lines.append(f'PASSED {rel}::{name}')",
    "                except Exception:",
    "                    failed += 1",
    "                    out_lines.append(f'FAILED {rel}::{name}\\n' + traceback.format_exc())",
    "    out_lines.append(f'Summary: {passed} passed, {failed} failed')",
    "    return (0 if failed == 0 and passed > 0 else 1), '\\n'.join(out_lines)",
    "root = tempfile.mkdtemp(prefix='noctis_gh_swe_')",
    "repo_dir = os.path.join(root, 'repo')",
    "commit_sha = 'tarball-HEAD'",
    "try:",
    "    cloned = False",
    "    if shutil.which('git'):",
    "        gcmd = ['git', 'clone', '--depth', '1'] + (['--branch', BRANCH] if BRANCH else []) + [CLONE_URL, repo_dir]",
    "        gproc = subprocess.run(gcmd, capture_output=True, text=True, timeout=22)",
    "        if gproc.returncode == 0 and os.path.isdir(repo_dir):",
    "            cloned = True",
    "            sha_p = subprocess.run(['git', 'rev-parse', '--short', 'HEAD'], cwd=repo_dir, capture_output=True, text=True)",
    "            if sha_p.returncode == 0 and sha_p.stdout.strip(): commit_sha = sha_p.stdout.strip()",
    "    if not cloned:",
    "        req = urllib.request.Request(TARBALL_URL, headers={'User-Agent': 'Noctis-SWEBench/1.0'})",
    "        with urllib.request.urlopen(req, timeout=20) as resp:",
    "            data = resp.read()",
    "        os.makedirs(repo_dir, exist_ok=True)",
    "        with tarfile.open(fileobj=io.BytesIO(data), mode='r:gz') as tf:",
    "            members = tf.getmembers()",
    "            top = members[0].name.split('/')[0] if members else ''",
    "            for m in members:",
    "                if not m.isfile(): continue",
    "                rel = m.name[len(top) + 1:] if top and m.name.startswith(top + '/') else m.name",
    "                if not rel or '..' in rel or rel.startswith('/'): continue",
    "                dst = os.path.join(repo_dir, rel)",
    "                os.makedirs(os.path.dirname(dst), exist_ok=True)",
    "                src_f = tf.extractfile(m)",
    "                if src_f:",
    "                    with open(dst, 'wb') as out_f: out_f.write(src_f.read())",
    "    all_files = []",
    "    for dp, dns, fns in os.walk(repo_dir):",
    "        dns[:] = [d for d in dns if d not in ('.git', 'node_modules', '__pycache__', '.venv', 'dist', 'build')]",
    "        for fn in sorted(fns):",
    "            rel = os.path.relpath(os.path.join(dp, fn), repo_dir).replace('\\\\', '/')",
    "            all_files.append(rel)",
    "    diffs = []",
    "    if PATCH_FILES:",
    "        for rel, new_content in PATCH_FILES.items():",
    "            safe_rel = rel.lstrip('/').replace('..', '')",
    "            full = os.path.join(repo_dir, safe_rel)",
    "            old_content = ''",
    "            if os.path.isfile(full):",
    "                with open(full, 'r', encoding='utf-8', errors='replace') as f: old_content = f.read()",
    "            os.makedirs(os.path.dirname(full), exist_ok=True)",
    "            with open(full, 'w', encoding='utf-8') as f: f.write(new_content + '\\n')",
    "            d = ''.join(difflib.unified_diff(old_content.splitlines(True), (new_content + '\\n').splitlines(True), fromfile=f'a/{safe_rel}', tofile=f'b/{safe_rel}'))",
    "            if d: diffs.append(d)",
    "    py_files = [f for f in all_files if f.endswith('.py')]",
    "    js_files = [f for f in all_files if f.endswith(('.js', '.mjs', '.ts'))]",
    "    lang = 'python' if len(py_files) >= len(js_files) and len(py_files) > 0 else 'javascript'",
    "    env = dict(os.environ)",
    "    env['PYTHONPATH'] = repo_dir + (':' + os.path.join(repo_dir, 'src') if os.path.isdir(os.path.join(repo_dir, 'src')) else '')",
    "    rc, test_stdout, test_stderr, cmd_str = 1, '', '', ''",
    "    if lang == 'python':",
    "        chk = subprocess.run([sys.executable, '-c', 'import pytest'], capture_output=True)",
    "        if chk.returncode == 0:",
    "            cmd = [sys.executable, '-m', 'pytest', '-q']",
    "            cmd_str = ' '.join(cmd)",
    "            proc = subprocess.run(cmd, cwd=repo_dir, env=env, capture_output=True, text=True, timeout=22)",
    "            rc, test_stdout, test_stderr = proc.returncode, proc.stdout.strip(), proc.stderr.strip()",
    "        else:",
    "            py_tests = [f for f in py_files if re.search(r'(?:^|/)test_.*\\.py$|_test\\.py$', f)]",
    "            cmd_str = f'native-pytest-runner ({len(py_tests)} test files)'",
    "            rc, test_stdout = run_native_py_tests(repo_dir, py_tests)",
    "        # Auto-install up to 2 missing pure-Python deps if ModuleNotFoundError occurred",
    "        missing_mods = re.findall(r\"No module named '([a-zA-Z0-9_-]+)'\", test_stdout + '\\n' + test_stderr)",
    "        if rc != 0 and missing_mods:",
    "            pkgs = [m for m in dict.fromkeys(missing_mods) if m not in ('pytest', 'unittest')][:2]",
    "            if pkgs:",
    "                subprocess.run([sys.executable, '-m', 'pip', 'install', '--quiet', '--disable-pip-version-check'] + pkgs, capture_output=True, timeout=18)",
    "                if chk.returncode == 0:",
    "                    proc = subprocess.run([sys.executable, '-m', 'pytest', '-q'], cwd=repo_dir, env=env, capture_output=True, text=True, timeout=22)",
    "                    rc, test_stdout, test_stderr = proc.returncode, proc.stdout.strip(), proc.stderr.strip()",
    "                else:",
    "                    py_tests = [f for f in py_files if re.search(r'(?:^|/)test_.*\\.py$|_test\\.py$', f)]",
    "                    rc, test_stdout = run_native_py_tests(repo_dir, py_tests)",
    "    else:",
    "        js_tests = [f for f in js_files if ('test' in f.lower() or f.endswith('.spec.js'))][:12]",
    "        if js_tests and shutil.which('node'):",
    "            cmd = ['node', '--experimental-strip-types', '--test'] + js_tests",
    "        elif os.path.isfile(os.path.join(repo_dir, 'package.json')) and shutil.which('npm'):",
    "            cmd = ['npm', 'test', '--silent']",
    "        else:",
    "            cmd = [sys.executable, '-m', 'unittest', 'discover', '-s', repo_dir, '-v']",
    "        cmd_str = ' '.join(cmd)",
    "        proc = subprocess.run(cmd, cwd=repo_dir, env=env, capture_output=True, text=True, timeout=22)",
    "        rc, test_stdout, test_stderr = proc.returncode, proc.stdout.strip(), proc.stderr.strip()",
    "    # Keyword + traceback-guided repo search across full tree (scales to 1,000+ file repos)",
    "    snapshot = {}",
    "    budget = 36000",
    "    combined_err = (test_stdout + '\\n' + test_stderr).lower()",
    "    scored = []",
    "    for rel in all_files:",
    "        if not rel.endswith(('.py', '.js', '.mjs', '.ts')): continue",
    "        score = 0",
    "        rl = rel.lower()",
    "        if os.path.basename(rl) in combined_err: score += 10",
    "        if 'test' in rl: score += 3",
    "        if len(rel.split('/')) <= 2: score += 2",
    "        for kw in TASK_KEYWORDS:",
    "            if kw.lower() in rl: score += 6",
    "        if score == 0 and TASK_KEYWORDS:",
    "            try:",
    "                head = open(os.path.join(repo_dir, rel), 'r', encoding='utf-8', errors='replace').read(3000).lower()",
    "                for kw in TASK_KEYWORDS:",
    "                    if kw.lower() in head: score += 4",
    "            except Exception: pass",
    "        scored.append((score, rel))",
    "    scored.sort(key=lambda x: (-x[0], len(x[1]), x[1]))",
    "    for _, rel in scored[:24]:",
    "        if budget <= 0: break",
    "        try:",
    "            txt = open(os.path.join(repo_dir, rel), 'r', encoding='utf-8', errors='replace').read()",
    "            if len(txt) <= 5500 and len(txt) <= budget:",
    "                snapshot[rel] = txt",
    "                budget -= len(txt)",
    "        except Exception: pass",
    "    print('===REPO_META===' + json.dumps({'commit': commit_sha, 'lang': lang, 'fileCount': len(all_files), 'files': all_files[:40], 'cmd': cmd_str}))",
    "    print('===REPO_SNAPSHOT===' + json.dumps(snapshot))",
    "    print('===TEST_STDOUT===')",
    "    print(test_stdout)",
    "    if test_stderr:",
    "        print('===TEST_STDERR===')",
    "        print(test_stderr)",
    "    if diffs:",
    "        print('===UNIFIED_DIFF===')",
    "        print('\\n'.join(diffs))",
    "    sys.exit(rc)",
    "finally:",
    "    shutil.rmtree(root, ignore_errors=True)",
  ].join("\n");
}

function buildHarnessScript(
  language: "python" | "javascript",
  baseFiles: SweBenchFile[],
  patchedFiles: Record<string, string> | null,
): string {
  const baseJson = JSON.stringify(
    Object.fromEntries(baseFiles.map((f) => [f.path, f.content])),
  );
  const patchJson = patchedFiles ? JSON.stringify(patchedFiles) : "null";

  if (language === "python") {
    return [
      "import difflib, importlib.util, io, json, os, re, shutil, subprocess, sys, tempfile, traceback, unittest",
      `BASE_FILES = json.loads(${JSON.stringify(baseJson)})`,
      `PATCH_FILES = json.loads(${JSON.stringify(patchJson)})`,
      "root = tempfile.mkdtemp(prefix='noctis_swe_')",
      "try:",
      "    for rel, content in BASE_FILES.items():",
      "        full = os.path.join(root, rel)",
      "        os.makedirs(os.path.dirname(full), exist_ok=True)",
      "        with open(full, 'w', encoding='utf-8') as f: f.write(content + '\\n')",
      "    diffs = []",
      "    if PATCH_FILES:",
      "        for rel, new_content in PATCH_FILES.items():",
      "            old_content = BASE_FILES.get(rel, '')",
      "            full = os.path.join(root, rel)",
      "            os.makedirs(os.path.dirname(full), exist_ok=True)",
      "            with open(full, 'w', encoding='utf-8') as f: f.write(new_content + '\\n')",
      "            d = ''.join(difflib.unified_diff(old_content.splitlines(True), (new_content + '\\n').splitlines(True), fromfile=f'a/{rel}', tofile=f'b/{rel}'))",
      "            if d: diffs.append(d)",
      "    env = dict(os.environ); env['PYTHONPATH'] = root",
      "    chk = subprocess.run([sys.executable, '-c', 'import pytest'], capture_output=True)",
      "    if chk.returncode == 0:",
      "        proc = subprocess.run([sys.executable, '-m', 'pytest', '-q', root], cwd=root, env=env, capture_output=True, text=True, timeout=20)",
      "        rc, out_txt, err_txt = proc.returncode, proc.stdout.strip(), proc.stderr.strip()",
      "    else:",
      "        # Zero-dependency native pytest + unittest runner (discovers BOTH unittest.TestCase & plain def test_* functions!)",
      "        sys.path.insert(0, root)",
      "        test_files = [k for k in BASE_FILES.keys() if re.search(r'(?:^|/)test_.*\\.py$|_test\\.py$', k)]",
      "        passed, failed, lines = 0, 0, []",
      "        for rel in test_files:",
      "            full = os.path.join(root, rel)",
      "            mod_name = 'noctis_t_' + re.sub(r'[^a-zA-Z0-9_]', '_', rel)",
      "            try:",
      "                spec = importlib.util.spec_from_file_location(mod_name, full)",
      "                mod = importlib.util.module_from_spec(spec)",
      "                spec.loader.exec_module(mod)",
      "            except Exception:",
      "                failed += 1",
      "                lines.append(f'ERROR importing {rel}:\\n' + traceback.format_exc())",
      "                continue",
      "            suite = unittest.defaultTestLoader.loadTestsFromModule(mod)",
      "            if suite.countTestCases() > 0:",
      "                buf = io.StringIO()",
      "                res = unittest.TextTestRunner(stream=buf, verbosity=2).run(suite)",
      "                passed += res.testsRun - len(res.failures) - len(res.errors)",
      "                failed += len(res.failures) + len(res.errors)",
      "                lines.append(buf.getvalue().strip())",
      "            for name in sorted(dir(mod)):",
      "                if name.startswith('test_') and callable(getattr(mod, name)):",
      "                    try:",
      "                        getattr(mod, name)()",
      "                        passed += 1",
      "                        lines.append(f'PASSED {rel}::{name}')",
      "                    except Exception:",
      "                        failed += 1",
      "                        lines.append(f'FAILED {rel}::{name}\\n' + traceback.format_exc())",
      "        lines.append(f'Summary: {passed} passed, {failed} failed')",
      "        rc = 0 if (failed == 0 and passed > 0) else 1",
      "        out_txt, err_txt = '\\n'.join(lines), ''",
      "    print('===TEST_STDOUT===')",
      "    print(out_txt)",
      "    if err_txt:",
      "        print('===TEST_STDERR===')",
      "        print(err_txt)",
      "    if diffs:",
      "        print('===UNIFIED_DIFF===')",
      "        print('\\n'.join(diffs))",
      "    sys.exit(rc)",
      "finally:",
      "    shutil.rmtree(root, ignore_errors=True)",
    ].join("\n");
  }

  // JavaScript / TypeScript via Node built-in test runner
  return [
    "import fs from 'node:fs';",
    "import path from 'node:path';",
    "import os from 'node:os';",
    "import { spawnSync } from 'node:child_process';",
    `const BASE_FILES = JSON.parse(${JSON.stringify(baseJson)});`,
    `const PATCH_FILES = JSON.parse(${JSON.stringify(patchJson)});`,
    "const root = fs.mkdtempSync(path.join(os.tmpdir(), 'noctis_swe_'));",
    "try {",
    "  for (const [rel, content] of Object.entries(BASE_FILES)) {",
    "    const full = path.join(root, rel);",
    "    fs.mkdirSync(path.dirname(full), { recursive: true });",
    "    fs.writeFileSync(full, content + '\\n', 'utf8');",
    "  }",
    "  const diffs = [];",
    "  if (PATCH_FILES) {",
    "    for (const [rel, newContent] of Object.entries(PATCH_FILES)) {",
    "      const oldContent = BASE_FILES[rel] || '';",
    "      const full = path.join(root, rel);",
    "      fs.mkdirSync(path.dirname(full), { recursive: true });",
    "      fs.writeFileSync(full, newContent + '\\n', 'utf8');",
    "      if (oldContent.trim() !== newContent.trim()) {",
    "        diffs.push(`--- a/${rel}\\n+++ b/${rel}\\n@@ patched ${rel} (${oldContent.split('\\n').length} -> ${newContent.split('\\n').length} lines) @@`);",
    "      }",
    "    }",
    "  }",
    "  const testFiles = Object.keys(BASE_FILES).filter(f => /(?:^|\\/)test_|\\.test\\.|_test\\./i.test(f));",
    "  const proc = spawnSync(process.execPath, ['--experimental-strip-types', '--test', ...testFiles], { cwd: root, encoding: 'utf8', timeout: 20000 });",
    "  console.log('===TEST_STDOUT===');",
    "  console.log((proc.stdout || '').trim());",
    "  if ((proc.stderr || '').trim()) { console.log('===TEST_STDERR==='); console.log(proc.stderr.trim()); }",
    "  if (diffs.length) { console.log('===UNIFIED_DIFF==='); console.log(diffs.join('\\n')); }",
    "  process.exit(proc.status ?? 1);",
    "} finally {",
    "  fs.rmSync(root, { recursive: true, force: true });",
    "}",
  ].join("\n");
}

function parseHarnessOutput(res: MicroVmExecutionResult): { stdout: string; stderr: string; diff: string } {
  const full = res.stdout || "";
  const diffSplit = full.split("===UNIFIED_DIFF===");
  const diff = (diffSplit[1] || "").trim();
  const mainPart = diffSplit[0] || "";
  const errSplit = mainPart.split("===TEST_STDERR===");
  const stdout = (errSplit[0] || "").replace("===TEST_STDOUT===", "").trim();
  const stderr = [errSplit[1]?.trim() || "", res.stderr?.trim() || ""].filter(Boolean).join("\n");
  return { stdout, stderr, diff };
}

function parseLlmPatchJson(raw: string): { rootCause: string; files: Record<string, string> } | null {
  const cleaned = String(raw || "")
    .replace(/```json\s*/gi, "")
    .replace(/```/g, "")
    .trim();
  const s = cleaned.indexOf("{");
  const e = cleaned.lastIndexOf("}");
  if (s < 0 || e <= s) return null;
  try {
    const obj = JSON.parse(cleaned.slice(s, e + 1));
    if (!obj?.files || typeof obj.files !== "object") return null;
    const files: Record<string, string> = {};
    for (const [k, v] of Object.entries(obj.files)) {
      if (typeof v === "string" && k.trim()) {
        files[k.trim().replace(/^\/+/, "")] = v;
      }
    }
    if (Object.keys(files).length === 0) return null;
    return { rootCause: String(obj.rootCause || "Fixed defect identified in failing test output."), files };
  } catch {
    return null;
  }
}

function parseGitHubHarnessOutput(res: MicroVmExecutionResult): {
  meta: { commit: string; lang: "python" | "javascript"; fileCount: number; files: string[]; cmd: string } | null;
  snapshot: Record<string, string>;
  stdout: string;
  stderr: string;
  diff: string;
} {
  const full = res.stdout || "";
  let meta = null;
  let snapshot: Record<string, string> = {};
  const metaM = full.match(/===REPO_META===([^\n]+)/);
  if (metaM?.[1]) {
    try {
      meta = JSON.parse(metaM[1]);
    } catch {}
  }
  const snapM = full.match(/===REPO_SNAPSHOT===([^\n]+)/);
  if (snapM?.[1]) {
    try {
      snapshot = JSON.parse(snapM[1]);
    } catch {}
  }
  const afterSnap = full.includes("===TEST_STDOUT===")
    ? full.slice(full.indexOf("===TEST_STDOUT==="))
    : full;
  const parsed = parseHarnessOutput({ ...res, stdout: afterSnap });
  return { meta, snapshot, ...parsed };
}

export async function executeSweBenchRepoAgent(
  rawPrompt: string,
  options?: { maxRepairIterations?: number; onProgress?: (step: string, detail: string) => void },
): Promise<SweBenchAgentResult | null> {
  const t0 = performance.now();
  const timestamp = new Date().toISOString();
  const cleanedPrompt = String(rawPrompt || "").replace(/^\/(?:swebench|fixrepo|patchrepo)\s+/i, "").trim();
  const { taskDescription, files } = extractMultiFileRepoFromPrompt(cleanedPrompt);
  const ghTarget = files.length < 2 ? extractGitHubCloneTarget(cleanedPrompt) : null;

  // Mode A: Live GitHub Repository Clone & Test-Driven Repair in Firecracker (NOCTIS-SWEBENCH-GIT-001)
  if (ghTarget) {
    const auditId = `SWEBENCH-GIT-${Date.now()}-${crypto.createHash("sha256").update(cleanedPrompt).digest("hex").slice(0, 8)}`;
    const maxIters = Math.min(2, Math.max(1, options?.maxRepairIterations ?? 2));
    const iterations: SweBenchIteration[] = [];

    options?.onProgress?.("swebench_clone", `Cloning ${ghTarget.owner}/${ghTarget.repo} inside Firecracker MicroVM & running baseline tests...`);
    const taskKeywords = (cleanedPrompt.match(/\b[a-zA-Z_][a-zA-Z0-9_]{3,32}\b/g) || []).filter(
      (w) => !/^(?:clone|github|https|firecracker|tests?|pytest|unittest|repo|repository|check|verify|patch|please|their|about|which|where|should|would)$/i.test(w),
    );
    const baseScript = buildGitHubRepoHarnessScript(ghTarget, null, taskKeywords);
    const baseExec = await executeArbitraryCodeInMicroVm({
      language: "python",
      code: baseScript,
      packages: [],
      packageManager: "none",
      networkMode: "github-and-registries",
      source: "fenced-block",
    });
    const baseParsed = parseGitHubHarnessOutput(baseExec);
    const language: "python" | "javascript" = baseParsed.meta?.lang === "javascript" ? "javascript" : "python";
    const filesLoaded = baseParsed.meta?.files || Object.keys(baseParsed.snapshot);
    const baselineReproducedFailure = baseExec.exitCode !== 0;

    iterations.push({
      iteration: 0,
      phase: "REPRODUCE_BASELINE",
      filesModified: [],
      exitCode: baseExec.exitCode,
      stdout: baseParsed.stdout.slice(0, 1200),
      stderr: baseParsed.stderr.slice(0, 600),
      runtimeTier: baseExec.runtimeTier,
      durationMs: baseExec.durationMs,
    });

    if (!baselineReproducedFailure) {
      return {
        auditId,
        timestamp,
        language,
        repoSource: ghTarget.url,
        gitCommitSha: baseParsed.meta?.commit || "HEAD",
        taskDescription: cleanedPrompt,
        filesLoaded,
        baselineReproducedFailure: false,
        iterations,
        finalExitCode: 0,
        unifiedDiff: "(No patch required — cloned repository test suite passed cleanly on baseline run.)",
        rootCauseSummary: `Cloned ${ghTarget.owner}/${ghTarget.repo} (${baseParsed.meta?.commit || "HEAD"}, ${baseParsed.meta?.fileCount ?? filesLoaded.length} files) and executed \`${baseParsed.meta?.cmd || "test suite"}\` inside ${baseExec.runtimeTier} with exitCode=0.`,
        verificationState: "VERIFIED_SWEBENCH_TESTS_GREEN",
        totalDurationMs: Math.round(performance.now() - t0),
      };
    }

    // Baseline failed -> Escalate to Frontier Reasoning Tier to synthesize surgical patch against real repo files
    const currentMap: Record<string, string> = { ...baseParsed.snapshot };
    let lastErrorLog = `${baseParsed.stdout}\n${baseParsed.stderr}`.trim();
    let unifiedDiff = "";
    let rootCauseSummary = "";
    let finalExitCode = baseExec.exitCode;

    const GH_PATCH_SYSTEM_PROMPT = `You are Noctis SWE-bench Git Repository Engineer (NOCTIS-SWEBENCH-GIT-001).
You cloned a real GitHub repository inside Firecracker and observed the EXACT failing test output.
Diagnose the root cause and return minimal, surgical file patches (NEVER weaken or delete test assertions unless asked).

Return STRICT JSON ONLY (no markdown fences):
{
  "rootCause": "<concise 1-2 sentence root cause diagnosis>",
  "files": {
    "<relative/path/to/modified_file>": "<COMPLETE updated file contents>"
  }
}`;

    for (let iter = 1; iter <= maxIters; iter++) {
      const repoBlock = Object.entries(currentMap)
        .map(([p, c]) => `=== ${p} ===\n${c}`)
        .join("\n\n");
      const llm = await callNoctisActiveLlm(
        GH_PATCH_SYSTEM_PROMPT,
        `Repository: ${ghTarget.url} (${baseParsed.meta?.commit || "HEAD"})\nTask: ${cleanedPrompt}\n\nIndexed Files (${filesLoaded.length} total):\n${repoBlock.slice(0, 18000)}\n\nExact Failing Test Output:\n${lastErrorLog.slice(0, 1800)}`,
        { temperature: 0.05, maxTokens: 2048, timeoutMs: 22_000, tier: "reasoning" },
      );
      const parsedPatch = llm?.content ? parseLlmPatchJson(llm.content) : null;
      if (!parsedPatch) break;

      rootCauseSummary = parsedPatch.rootCause;
      const modifiedPaths = Object.keys(parsedPatch.files);
      for (const [p, c] of Object.entries(parsedPatch.files)) {
        currentMap[p] = c;
      }

      const patchExec = await executeArbitraryCodeInMicroVm({
        language: "python",
        code: buildGitHubRepoHarnessScript(ghTarget, parsedPatch.files, taskKeywords),
        packages: [],
        packageManager: "none",
        networkMode: "github-and-registries",
        source: "fenced-block",
      });
      const patchParsed = parseGitHubHarnessOutput(patchExec);
      finalExitCode = patchExec.exitCode;
      if (patchParsed.diff) unifiedDiff = patchParsed.diff;
      lastErrorLog = `${patchParsed.stdout}\n${patchParsed.stderr}`.trim();

      iterations.push({
        iteration: iter,
        phase: "PATCH_AND_TEST",
        rootCause: parsedPatch.rootCause,
        filesModified: modifiedPaths,
        exitCode: patchExec.exitCode,
        stdout: patchParsed.stdout.slice(0, 1200),
        stderr: patchParsed.stderr.slice(0, 600),
        runtimeTier: patchExec.runtimeTier,
        durationMs: patchExec.durationMs,
      });

      if (patchExec.exitCode === 0) break;
    }

    return {
      auditId,
      timestamp,
      language,
      repoSource: ghTarget.url,
      gitCommitSha: baseParsed.meta?.commit || "HEAD",
      taskDescription: cleanedPrompt,
      filesLoaded,
      baselineReproducedFailure,
      iterations,
      finalExitCode,
      unifiedDiff: unifiedDiff || "(No diff captured)",
      patchedFiles: currentMap,
      rootCauseSummary: rootCauseSummary || "Baseline failure observed; automatic patch could not pass tests within budget.",
      verificationState:
        finalExitCode === 0
          ? "VERIFIED_SWEBENCH_TESTS_GREEN"
          : iterations.length > 1
            ? "PARTIAL_PATCH_UNVERIFIED"
            : "FAILED_SWEBENCH",
      totalDurationMs: Math.round(performance.now() - t0),
    };
  }

  if (files.length < 2) return null;

  const auditId = `SWEBENCH-${Date.now()}-${crypto.createHash("sha256").update(cleanedPrompt).digest("hex").slice(0, 8)}`;
  const language: "python" | "javascript" = files.some((f) => f.path.endsWith(".py")) ? "python" : "javascript";
  const maxIters = Math.min(3, Math.max(1, options?.maxRepairIterations ?? 3));
  const iterations: SweBenchIteration[] = [];

  // Step 1: Reproduce baseline test failure inside isolated MicroVM / sandbox
  options?.onProgress?.("swebench_reproduce", `Reproducing baseline test suite across ${files.length} files (${language})...`);
  const baseScript = buildHarnessScript(language, files, null);
  const baseExec = await executeArbitraryCodeInMicroVm({
    language,
    code: baseScript,
    packages: [],
    packageManager: "none",
    networkMode: "deny-all",
    source: "fenced-block",
  });
  const baseParsed = parseHarnessOutput(baseExec);
  const baselineReproducedFailure = baseExec.exitCode !== 0;

  iterations.push({
    iteration: 0,
    phase: "REPRODUCE_BASELINE",
    filesModified: [],
    exitCode: baseExec.exitCode,
    stdout: baseParsed.stdout.slice(0, 1200),
    stderr: baseParsed.stderr.slice(0, 600),
    runtimeTier: baseExec.runtimeTier,
    durationMs: baseExec.durationMs,
  });

  if (!baselineReproducedFailure) {
    return {
      auditId,
      timestamp,
      language,
      taskDescription,
      filesLoaded: files.map((f) => f.path),
      baselineReproducedFailure: false,
      iterations,
      finalExitCode: 0,
      unifiedDiff: "(No patch required — baseline test suite already passed.)",
      rootCauseSummary: "All tests passed on initial baseline run.",
      verificationState: "VERIFIED_SWEBENCH_TESTS_GREEN",
      totalDurationMs: Math.round(performance.now() - t0),
    };
  }

  // Step 2: Iterative Multi-File Patch -> Execute Tests -> Repair Loop
  const currentMap = Object.fromEntries(files.map((f) => [f.path, f.content]));
  let lastErrorLog = `${baseParsed.stdout}\n${baseParsed.stderr}`.trim();
  let unifiedDiff = "";
  let rootCauseSummary = "";
  let finalExitCode = baseExec.exitCode;

  const PATCH_SYSTEM_PROMPT = `You are Noctis SWE-bench Multi-File Software Engineer (NOCTIS-SWEBENCH-001).
You are given a multi-file repository and the EXACT failing test output from executing the test suite.
Fix the root cause in the source file(s) ONLY (NEVER weaken, skip, or delete test assertions unless the task explicitly asks to fix a broken test).

Return STRICT JSON ONLY (no markdown fences):
{
  "rootCause": "<concise 1-2 sentence root cause diagnosis>",
  "files": {
    "<relative/path/to/modified_file>": "<COMPLETE updated file contents>"
  }
}`;

  for (let iter = 1; iter <= maxIters; iter++) {
    options?.onProgress?.("swebench_patch", `Repair iteration ${iter}/${maxIters}: diagnosing traceback & generating multi-file patch...`);
    const repoBlock = Object.entries(currentMap)
      .map(([p, c]) => `=== ${p} ===\n${c}`)
      .join("\n\n");
    const llm = await callNoctisActiveLlm(
      PATCH_SYSTEM_PROMPT,
      `Task: ${taskDescription}\n\nRepository Files:\n${repoBlock}\n\nExact Failing Test Output:\n${lastErrorLog.slice(0, 1600)}`,
      { temperature: 0.05, maxTokens: 1600, timeoutMs: 20_000, tier: "reasoning" },
    );

    const parsedPatch = llm?.content ? parseLlmPatchJson(llm.content) : null;
    if (!parsedPatch) break;

    rootCauseSummary = parsedPatch.rootCause;
    const modifiedPaths = Object.keys(parsedPatch.files);
    for (const [p, c] of Object.entries(parsedPatch.files)) {
      currentMap[p] = c;
    }

    options?.onProgress?.("swebench_test", `Running test suite after patching ${modifiedPaths.join(", ")}...`);
    const testScript = buildHarnessScript(language, files, currentMap);
    const runExec = await executeArbitraryCodeInMicroVm({
      language,
      code: testScript,
      packages: [],
      packageManager: "none",
      networkMode: "deny-all",
      source: "fenced-block",
    });
    const runParsed = parseHarnessOutput(runExec);
    finalExitCode = runExec.exitCode;
    if (runParsed.diff) unifiedDiff = runParsed.diff;
    lastErrorLog = `${runParsed.stdout}\n${runParsed.stderr}`.trim();

    iterations.push({
      iteration: iter,
      phase: "PATCH_AND_TEST",
      rootCause: parsedPatch.rootCause,
      filesModified: modifiedPaths,
      exitCode: runExec.exitCode,
      stdout: runParsed.stdout.slice(0, 1200),
      stderr: runParsed.stderr.slice(0, 600),
      runtimeTier: runExec.runtimeTier,
      durationMs: runExec.durationMs,
    });

    if (runExec.exitCode === 0) break;
  }

  return {
    auditId,
    timestamp,
    language,
    taskDescription,
    filesLoaded: files.map((f) => f.path),
    baselineReproducedFailure,
    iterations,
    finalExitCode,
    unifiedDiff: unifiedDiff || "(No diff captured)",
    rootCauseSummary: rootCauseSummary || "Diagnosis unavailable.",
    verificationState:
      finalExitCode === 0
        ? "VERIFIED_SWEBENCH_TESTS_GREEN"
        : iterations.length > 1
          ? "PARTIAL_PATCH_UNVERIFIED"
          : "FAILED_SWEBENCH",
    totalDurationMs: Math.round(performance.now() - t0),
  };
}

export function formatSweBenchReport(res: SweBenchAgentResult): string {
  const traceRows = res.iterations.map(
    (it) =>
      `| \`${it.iteration}\` | \`${it.phase}\` | ${it.filesModified.length ? `\`${it.filesModified.join(", ")}\`` : "—"} | **\`${it.exitCode === 0 ? "PASS (0)" : `FAIL (${it.exitCode})`}\`** | \`${it.runtimeTier}\` | \`${it.durationMs} ms\` |`,
  );
  const lastIter = res.iterations[res.iterations.length - 1];

  const repoTag = res.repoSource
    ? ` · **Git Repo:** \`${res.repoSource}\` (\`${res.gitCommitSha || "HEAD"}\`)`
    : "";

  return [
    `## Noctis SWE-bench Multi-File Repo Engineering Agent (\`${res.repoSource ? "NOCTIS-SWEBENCH-GIT-001" : "NOCTIS-SWEBENCH-001"}\`)`,
    `**Audit ID:** \`${res.auditId}\`${repoTag} · **Language:** \`${res.language}\` · **Files Indexed:** \`${res.filesLoaded.length}\` · **Baseline Bug Reproduced:** \`${res.baselineReproducedFailure ? "YES" : "NO"}\` · **State:** **\`${res.verificationState}\`** · **Total Latency:** \`${res.totalDurationMs} ms\``,
    "",
    `### Root Cause Diagnosis`,
    `${res.rootCauseSummary}`,
    "",
    `### Test-Driven Repair Execution Log`,
    `| Iter | Phase | Files Patched | Test Exit | Sandbox Runtime | Latency |`,
    `| :--- | :--- | :--- | :--- | :--- | :--- |`,
    ...traceRows,
    "",
    `### Verified Unified Patch (\`git diff\`)`,
    "```diff",
    res.unifiedDiff.slice(0, 3500),
    "```",
    "",
    `### Final Test Runner Output`,
    "```text",
    (lastIter?.stdout || lastIter?.stderr || "(no test output)").slice(0, 1500),
    "```",
  ].join("\n");
}
