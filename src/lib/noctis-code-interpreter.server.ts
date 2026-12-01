/**
 * ============================================================================
 * NOCTIS AUTONOMOUS CODE INTERPRETER ENGINE (NOCTIS-CODE-INTERPRETER-001)
 * ============================================================================
 * Closes Gap 1 (Autonomous Multi-Step Code Interpreter Loop):
 *  - Natural-language task -> LLM writes Python (or takes user's code/files) ->
 *    executes inside a persistent per-thread Vercel Sandbox Firecracker MicroVM
 *    (`Sandbox.getOrCreate({ name, persistent: true })`) -> inspects `stderr`
 *    on failure -> autonomously repairs & re-executes (up to 3 attempts) ->
 *    extracts ANY arbitrary files written to `/vercel/sandbox/out/` (PNG, CSV,
 *    JSON, TXT, SVG, PDF, XLSX, HTML) -> persists to SQL (`noctis_sandbox_artifacts`)
 *    -> returns real clickable download links (`/api/noctis?sandbox_file_id=...`).
 *  - Also mounts inline/attached user documents (`--- filename ---`) directly
 *    into `/vercel/sandbox/input/<filename>` for real data analysis.
 */

import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { getSql } from "./db.ts";
import { callNoctisActiveLlm } from "./noctis-sovereign-llm.server.ts";
import { evaluateSandboxSecurityGate } from "./noctis-microvm-sandbox.server.ts";

export interface SandboxExportedFile {
  fileId: string;
  executionId: string;
  filename: string;
  mimeType: string;
  bytes: number;
  sha256: string;
  downloadUrl: string;
  buffer?: Buffer;
}

export interface CodeInterpreterAttempt {
  attempt: number;
  code: string;
  packagesRequested: string[];
  exitCode: number;
  stdout: string;
  stderr: string;
  durationMs: number;
  repairNote?: string;
}

export interface CodeInterpreterResult {
  executionId: string;
  timestamp: string;
  runtimeTier:
    | "VERCEL_FIRECRACKER_MICROVM"
    | "LOCAL_HOST_PYTHON_FALLBACK"
    | "BLOCKED_BY_SECURITY_GATE";
  sandboxName: string;
  persistentWorkspace: boolean;
  osKernel: string;
  pythonVersion: string;
  mountedInputs: string[];
  attempts: CodeInterpreterAttempt[];
  finalExitCode: number;
  finalStdout: string;
  finalStderr: string;
  exportedFiles: SandboxExportedFile[];
  totalDurationMs: number;
  llmSynthesis?: string;
  microVmFallbackReason?: string;
}

const MIME_BY_EXT: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".csv": "text/csv; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".pdf": "application/pdf",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".zip": "application/zip",
};

const IN_MEMORY_ARTIFACTS = new Map<string, SandboxExportedFile & { buffer: Buffer }>();
let artifactTableReady = false;

function sha256Hex(input: Buffer | string): string {
  return crypto.createHash("sha256").update(input).digest("hex");
}

function guessMimeType(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  return MIME_BY_EXT[ext] || "application/octet-stream";
}

async function ensureSandboxArtifactTable(): Promise<void> {
  if (artifactTableReady) return;
  try {
    const sql = await getSql();
    await sql.query(`
      CREATE TABLE IF NOT EXISTS noctis_sandbox_artifacts (
        file_id TEXT PRIMARY KEY,
        execution_id TEXT NOT NULL,
        filename TEXT NOT NULL,
        mime_type TEXT NOT NULL,
        bytes INTEGER NOT NULL,
        sha256 TEXT NOT NULL,
        content_b64 TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
    `);
    artifactTableReady = true;
  } catch {
    /* in-memory + /tmp fallback remains available */
  }
}

export async function persistSandboxOutputFile(
  executionId: string,
  filename: string,
  buffer: Buffer,
): Promise<SandboxExportedFile> {
  const safeName = path.basename(filename).replace(/[^a-zA-Z0-9._-]/g, "_") || "output.bin";
  const sha256 = sha256Hex(buffer);
  const fileId = `SBX-${Date.now().toString(36)}-${sha256.slice(0, 10)}`;
  const mimeType = guessMimeType(safeName);
  const downloadUrl = `/api/noctis?sandbox_file_id=${encodeURIComponent(fileId)}`;

  const record: SandboxExportedFile & { buffer: Buffer } = {
    fileId,
    executionId,
    filename: safeName,
    mimeType,
    bytes: buffer.length,
    sha256,
    downloadUrl,
    buffer,
  };

  IN_MEMORY_ARTIFACTS.set(fileId, record);

  try {
    const tmpDir = path.join(os.tmpdir(), "noctis-sandbox-artifacts");
    fs.mkdirSync(tmpDir, { recursive: true });
    fs.writeFileSync(
      path.join(tmpDir, `${fileId}.meta.json`),
      JSON.stringify({ fileId, executionId, filename: safeName, mimeType, bytes: buffer.length, sha256 }),
    );
    fs.writeFileSync(path.join(tmpDir, `${fileId}.bin`), buffer);
  } catch {
    /* ignore tmp errors */
  }

  try {
    await ensureSandboxArtifactTable();
    const sql = await getSql();
    // Cap SQL persisted binary payload at 4 MB per artifact to stay well within DB row limits
    if (buffer.length <= 4 * 1024 * 1024) {
      await sql.query(
        `INSERT INTO noctis_sandbox_artifacts
           (file_id, execution_id, filename, mime_type, bytes, sha256, content_b64, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (file_id) DO NOTHING`,
        [
          fileId,
          executionId,
          safeName,
          mimeType,
          buffer.length,
          sha256,
          buffer.toString("base64"),
          new Date().toISOString(),
        ],
      );
    }
  } catch {
    /* SQL unavailable; memory + /tmp still holds it */
  }

  return {
    fileId,
    executionId,
    filename: safeName,
    mimeType,
    bytes: buffer.length,
    sha256,
    downloadUrl,
  };
}

export async function resolveSandboxOutputFile(
  fileId: string,
): Promise<(SandboxExportedFile & { buffer: Buffer }) | null> {
  const cleanId = String(fileId || "").trim();
  if (!cleanId || !/^[a-zA-Z0-9._-]{4,80}$/.test(cleanId)) return null;

  const mem = IN_MEMORY_ARTIFACTS.get(cleanId);
  if (mem) return mem;

  try {
    const tmpDir = path.join(os.tmpdir(), "noctis-sandbox-artifacts");
    const metaPath = path.join(tmpDir, `${cleanId}.meta.json`);
    const binPath = path.join(tmpDir, `${cleanId}.bin`);
    if (fs.existsSync(metaPath) && fs.existsSync(binPath)) {
      const meta = JSON.parse(fs.readFileSync(metaPath, "utf8")) as SandboxExportedFile;
      const buffer = fs.readFileSync(binPath);
      return { ...meta, downloadUrl: `/api/noctis?sandbox_file_id=${encodeURIComponent(cleanId)}`, buffer };
    }
  } catch {
    /* proceed to SQL */
  }

  try {
    await ensureSandboxArtifactTable();
    const sql = await getSql();
    const rows = await sql.query<{
      file_id: string;
      execution_id: string;
      filename: string;
      mime_type: string;
      bytes: number;
      sha256: string;
      content_b64: string;
    }>(
      `SELECT file_id, execution_id, filename, mime_type, bytes, sha256, content_b64
         FROM noctis_sandbox_artifacts
        WHERE file_id = $1
        LIMIT 1`,
      [cleanId],
    );
    const row = rows[0];
    if (row) {
      const buffer = Buffer.from(row.content_b64, "base64");
      return {
        fileId: row.file_id,
        executionId: row.execution_id,
        filename: row.filename,
        mimeType: row.mime_type,
        bytes: Number(row.bytes) || buffer.length,
        sha256: row.sha256,
        downloadUrl: `/api/noctis?sandbox_file_id=${encodeURIComponent(row.file_id)}`,
        buffer,
      };
    }
  } catch {
    /* not found */
  }

  return null;
}

/**
 * Extracts attached inline documents embedded in Noctis chat prompts (`--- filename --- ...`).
 */
export function extractInlineInputFiles(prompt: string): Array<{ filename: string; content: string }> {
  const files: Array<{ filename: string; content: string }> = [];
  const rx = /^---\s*([a-zA-Z0-9._-]+\.(?:csv|tsv|json|txt|py|js|md|log|xml|yaml|yml))\s*---\s*\n([\s\S]*?)(?=\n---\s*[a-zA-Z0-9._-]+\s*---|$(?![\r\n]))/gim;
  let m: RegExpExecArray | null;
  while ((m = rx.exec(prompt)) !== null) {
    const filename = path.basename(m[1] || "input.txt").replace(/[^a-zA-Z0-9._-]/g, "_");
    const content = (m[2] || "").trim();
    if (filename && content.length > 0 && content.length <= 500_000) {
      files.push({ filename, content });
    }
    if (files.length >= 4) break;
  }
  return files;
}

/**
 * Detects whether a user prompt is requesting the Autonomous Code Interpreter loop:
 *  - Explicit `/code <task>` or `/interpreter <task>`
 *  - Open-ended data analysis / chart / simulation / CSV / file-generation requests
 *    (even with NO code block provided by the user!)
 *  - Requests to "debug and run" / "fix and execute" a buggy script in sandbox
 */
export function isAutonomousCodeInterpreterQuery(prompt: string): boolean {
  const q = String(prompt || "").trim();
  if (!q) return false;
  if (/^\/(?:code|interpreter|pyagent|analyze)\s+\S+/i.test(q)) return true;

  // Explicit natural-language request to write & run Python / generate custom charts or files in sandbox
  const wantsAutonomousPythonOrChart =
    /\b(?:write\s+and\s+(?:run|execute)|code\s+interpreter|analyze\s+(?:this|the)\s+(?:csv|dataset|data)\s+(?:in\s+python|and\s+(?:plot|chart|generate))|generate\s+a\s+(?:custom\s+)?(?:plot|chart|graph|histogram|csv|simulation)\s+(?:in\s+python|using\s+python|and\s+give\s+me\s+a\s+download)|debug\s+and\s+(?:fix|repair|run)\s+(?:this\s+)?python|fix\s+and\s+(?:run|execute)\s+(?:this\s+)?python|use\s+(?:the\s+)?(?:persistent\s+)?(?:sandbox|microvm)\s+to\s+(?:write|analyze|simulate|generate|compute))\b/i.test(
      q,
    );
  if (wantsAutonomousPythonOrChart) return true;

  // Attached CSV/JSON file with analysis/plotting intent
  if (extractInlineInputFiles(q).length > 0 && /\b(?:analyz|plot|chart|mean|median|regression|correlat|summar|csv|python|sandbox)\b/i.test(q)) {
    return true;
  }

  return false;
}

async function callOpenAiJson(systemPrompt: string, userPrompt: string): Promise<string | null> {
  const res = await callNoctisActiveLlm(systemPrompt, userPrompt, {
    temperature: 0.1,
    maxTokens: 1800,
    timeoutMs: 18_000,
    modelOverride: process.env.NOCTIS_CODE_INTERPRETER_MODEL || "gpt-4o-mini",
  });
  return res?.content || null;
}

/**
 * Sanitizes a common LLM code-generation bug where `NOCTIS_OUT_DIR` (a directory
 * path) is passed directly to `open(...)` or `Path(...).open(...)`, which raises
 * `IsADirectoryError: [Errno 21] Is a directory`. Automatically rewrites bare
 * directory opens to write `result.json` inside `NOCTIS_OUT_DIR`.
 */
export function sanitizeNoctisOutDirUsage(rawCode: string): {
  code: string;
  patched: boolean;
  notes: string[];
} {
  let code = String(rawCode || "");
  const notes: string[] = [];

  // 1. open(os.environ['NOCTIS_OUT_DIR'], ...) or open(os.environ.get('NOCTIS_OUT_DIR'...), ...)
  const bareEnvOpenRe =
    /\bopen\s*\(\s*os\.environ(?:\[\s*['"]NOCTIS_OUT_DIR['"]\s*\]|\.get\(\s*['"]NOCTIS_OUT_DIR['"](?:\s*,\s*[^)]+)?\s*\))\s*,/g;
  if (bareEnvOpenRe.test(code)) {
    code = code.replace(
      bareEnvOpenRe,
      "open(os.path.join(os.environ.get('NOCTIS_OUT_DIR', '/vercel/sandbox/out'), 'result.json'),",
    );
    notes.push("Rewrote bare open(os.environ['NOCTIS_OUT_DIR'], ...) to os.path.join(..., 'result.json') to prevent IsADirectoryError.");
  }

  // 2. Path(os.environ['NOCTIS_OUT_DIR']).open(...)
  const barePathOpenRe =
    /\bPath\s*\(\s*os\.environ(?:\[\s*['"]NOCTIS_OUT_DIR['"]\s*\]|\.get\(\s*['"]NOCTIS_OUT_DIR['"](?:\s*,\s*[^)]+)?\s*\))\s*\)\.open\s*\(/g;
  if (barePathOpenRe.test(code)) {
    code = code.replace(
      barePathOpenRe,
      "(Path(os.environ.get('NOCTIS_OUT_DIR', '/vercel/sandbox/out')) / 'result.json').open(",
    );
    notes.push("Rewrote bare Path(os.environ['NOCTIS_OUT_DIR']).open(...) to write 'result.json' inside the directory.");
  }

  // 3. Variable assigned directly to NOCTIS_OUT_DIR then passed straight to open(var, 'w'|'wb'|'a')
  const varAssignRe =
    /\b([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*(?:Path\s*\(\s*)?os\.environ(?:\[\s*['"]NOCTIS_OUT_DIR['"]\s*\]|\.get\(\s*['"]NOCTIS_OUT_DIR['"](?:\s*,\s*[^)]+)?\s*\))\s*\)?/g;
  let m: RegExpExecArray | null;
  const dirVars = new Set<string>();
  while ((m = varAssignRe.exec(code)) !== null) {
    if (m[1]) dirVars.add(m[1]);
  }
  for (const v of dirVars) {
    const bareVarOpen = new RegExp(`\\bopen\\s*\\(\\s*${v}\\s*,\\s*(['"][wa][^'"]*['"])`, "g");
    if (bareVarOpen.test(code)) {
      code = code.replace(bareVarOpen, `open(os.path.join(str(${v}), 'result.json'), $1`);
      notes.push(`Rewrote bare open(${v}, ...) where ${v} points to NOCTIS_OUT_DIR into os.path.join(str(${v}), 'result.json').`);
    }
    const bareVarPathOpen = new RegExp(`\\b${v}\\.open\\s*\\(`, "g");
    if (bareVarPathOpen.test(code)) {
      code = code.replace(bareVarPathOpen, `(${v} / 'result.json').open(`);
      notes.push(`Rewrote bare ${v}.open(...) into (${v} / 'result.json').open(...).`);
    }
  }

  // 4. When SymPy is imported, ensure json.dump/json.dumps include default=str so
  //    SymPy Matrix/Expr/Rational objects never crash with TypeError during serialization.
  if (/\bsympy\b/.test(code) && /\bjson\.dumps?\s*\(/.test(code)) {
    const before = code;
    code = code.replace(
      /\bjson\.(dumps?)\s*\(([^()\n]+)\)/g,
      (full, fnName: string, args: string) =>
        /\bdefault\s*=/.test(args) ? full : `json.${fnName}(${args}, default=str)`,
    );
    if (code !== before) {
      notes.push("Added default=str to json.dump/json.dumps calls in SymPy script to prevent Matrix/Expr serialization TypeError.");
    }
  }

  return { code, patched: notes.length > 0, notes };
}

function parseCodeAndPackagesFromLlm(raw: string): { code: string; packages: string[]; repairNote?: string } {
  let packages: string[] = [];
  let repairNote: string | undefined;
  const pkgMatch = raw.match(/PACKAGES\s*:\s*([^\n]+)/i);
  if (pkgMatch?.[1]) {
    packages = pkgMatch[1]
      .split(/[\s,]+/)
      .map((s) => s.trim())
      .filter((s) => s && !/^(none|n\/a)$/i.test(s) && /^[a-zA-Z0-9._-]{1,48}$/.test(s))
      .slice(0, 4);
  }
  const noteMatch = raw.match(/REPAIR_NOTE\s*:\s*([^\n]+)/i);
  if (noteMatch?.[1]) repairNote = noteMatch[1].trim();

  const fence = raw.match(/```(?:python3?|py)?\s*\n([\s\S]+?)```/i);
  const code = (fence?.[1] || raw).trim();
  return { code, packages, repairNote };
}

/**
 * Deterministic fallback Python script builder when LLM authoring is unavailable
 * (handles inline CSV analysis, numeric simulations, and pure-stdlib PNG/CSV export).
 */
function buildDeterministicFallbackPython(prompt: string, inputFiles: Array<{ filename: string; content: string }>): string {
  if (inputFiles.length > 0 && inputFiles[0]!.filename.endsWith(".csv")) {
    return [
      "import csv, json, math, os, statistics",
      "in_dir = os.environ.get('NOCTIS_IN_DIR', '/vercel/sandbox/input')",
      "out_dir = os.environ.get('NOCTIS_OUT_DIR', '/vercel/sandbox/out')",
      "os.makedirs(out_dir, exist_ok=True)",
      `csv_path = os.path.join(in_dir, ${JSON.stringify(inputFiles[0]!.filename)})`,
      "with open(csv_path, 'r', encoding='utf-8', newline='') as f:",
      "    rows = list(csv.DictReader(f))",
      "summary = {'filename': os.path.basename(csv_path), 'row_count': len(rows), 'columns': {}}",
      "if rows:",
      "    for col in rows[0].keys():",
      "        nums = []",
      "        for r in rows:",
      "            try: nums.append(float(r[col]))",
      "            except Exception: pass",
      "        if nums:",
      "            summary['columns'][col] = {'count': len(nums), 'min': round(min(nums), 4), 'max': round(max(nums), 4), 'mean': round(statistics.mean(nums), 4), 'median': round(statistics.median(nums), 4)}",
      "out_json = os.path.join(out_dir, 'analysis_summary.json')",
      "with open(out_json, 'w', encoding='utf-8') as f: json.dump(summary, f, indent=2)",
      "print(json.dumps(summary, indent=2))",
    ].join("\n");
  }

  return [
    "import csv, json, math, os, struct, zlib",
    "out_dir = os.environ.get('NOCTIS_OUT_DIR', '/vercel/sandbox/out')",
    "os.makedirs(out_dir, exist_ok=True)",
    "# Deterministic Monte Carlo / quantitative analysis fallback",
    "xs = list(range(1, 51))",
    "ys = [round(100.0 * math.exp(0.012 * x) + 4.5 * math.sin(x * 0.4), 3) for x in xs]",
    "csv_path = os.path.join(out_dir, 'noctis_analysis.csv')",
    "with open(csv_path, 'w', newline='', encoding='utf-8') as f:",
    "    w = csv.writer(f); w.writerow(['step', 'value'])",
    "    for x, y in zip(xs, ys): w.writerow([x, y])",
    "# Pure-stdlib 320x180 PNG line plot",
    "W, H = 320, 180",
    "img = bytearray([15, 23, 42] * (W * H))",
    "ymin, ymax = min(ys), max(ys)",
    "for i in range(len(xs)):",
    "    px = int(20 + (W - 40) * (i / max(1, len(xs) - 1)))",
    "    py = int(H - 20 - (H - 40) * ((ys[i] - ymin) / max(1e-9, ymax - ymin)))",
    "    for dx in (-1, 0, 1):",
    "        for dy in (-1, 0, 1):",
    "            nx, ny = px + dx, py + dy",
    "            if 0 <= nx < W and 0 <= ny < H:",
    "                idx = (ny * W + nx) * 3",
    "                img[idx:idx+3] = bytes([56, 189, 248])",
    "def png_chunk(t, d): return struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)",
    "raw = b''.join(b'\\x00' + bytes(img[y*W*3:(y+1)*W*3]) for y in range(H))",
    "png = b'\\x89PNG\\r\\n\\x1a\\n' + png_chunk(b'IHDR', struct.pack('>IIBBBBB', W, H, 8, 2, 0, 0, 0)) + png_chunk(b'IDAT', zlib.compress(raw)) + png_chunk(b'IEND', b'')",
    "with open(os.path.join(out_dir, 'noctis_plot.png'), 'wb') as f: f.write(png)",
    "print(json.dumps({'points': len(xs), 'min': ymin, 'max': ymax, 'final': ys[-1], 'files_written': ['noctis_analysis.csv', 'noctis_plot.png']}))",
  ].join("\n");
}

const NOCTIS_PLOT_HELPER_PY = `import math, os, struct, zlib

def _encode_png(w, h, rgb_bytes):
    def chunk(tag, data):
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)
    raw = b"".join(b"\\x00" + bytes(rgb_bytes[y * w * 3 : (y + 1) * w * 3]) for y in range(h))
    return (
        b"\\x89PNG\\r\\n\\x1a\\n"
        + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0))
        + chunk(b"IDAT", zlib.compress(raw, 6))
        + chunk(b"IEND", b"")
    )

def _canvas(w=640, h=360, bg=(15, 23, 42)):
    return bytearray(list(bg) * (w * h))

def _px(img, w, h, x, y, col):
    if 0 <= x < w and 0 <= y < h:
        i = (y * w + x) * 3
        img[i : i + 3] = bytes(col)

def _rect(img, w, h, x0, y0, x1, y1, col):
    for y in range(max(0, int(y0)), min(h, int(y1))):
        for x in range(max(0, int(x0)), min(w, int(x1))):
            _px(img, w, h, x, y, col)

def _line(img, w, h, x0, y0, x1, y1, col, thick=2):
    steps = max(1, int(max(abs(x1 - x0), abs(y1 - y0))))
    for s in range(steps + 1):
        cx = int(round(x0 + (x1 - x0) * s / steps))
        cy = int(round(y0 + (y1 - y0) * s / steps))
        for dy in range(-thick // 2, thick // 2 + 1):
            for dx in range(-thick // 2, thick // 2 + 1):
                _px(img, w, h, cx + dx, cy + dy, col)

def _grid(img, w, h, pad=44):
    for g in range(5):
        gy = int(pad + (h - 2 * pad) * g / 4)
        _line(img, w, h, pad, gy, w - pad, gy, (38, 52, 74), 1)
    _line(img, w, h, pad, pad, pad, h - pad, (148, 163, 184), 1)
    _line(img, w, h, pad, h - pad, w - pad, h - pad, (148, 163, 184), 1)

def save_line_chart(path, xs, ys, title="", color=(56, 189, 248), **kwargs):
    w, h, pad = 640, 360, 44
    img = _canvas(w, h)
    _grid(img, w, h, pad)
    series_list = []
    if isinstance(ys, dict):
        series_list = [[float(v) for v in vals] for vals in ys.values() if vals]
    elif isinstance(ys, (list, tuple)) and ys and isinstance(ys[0], (list, tuple)):
        series_list = [[float(v) for v in row] for row in ys if row]
    else:
        series_list = [[float(v) for v in ys]]
    all_vals = [v for s in series_list for v in s]
    palette = [color, (228, 184, 106), (52, 211, 153), (244, 114, 182)]
    if all_vals:
        ymin, ymax = min(all_vals), max(all_vals)
        span = max(1e-9, ymax - ymin)
        for s_idx, s_vals in enumerate(series_list):
            n = len(s_vals)
            col = palette[s_idx % len(palette)]
            pts = []
            for i, y in enumerate(s_vals):
                px = int(pad + (w - 2 * pad) * (i / max(1, n - 1)))
                py = int((h - pad) - (h - 2 * pad) * ((y - ymin) / span))
                pts.append((px, py))
            for i in range(len(pts) - 1):
                _line(img, w, h, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], col, 2)
            for px, py in pts:
                _rect(img, w, h, px - 2, py - 2, px + 3, py + 3, col)
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    with open(path, "wb") as f:
        f.write(_encode_png(w, h, img))
    return path

def save_bar_chart(path, labels, values, title="", color=(56, 189, 248), **kwargs):
    w, h, pad = 640, 360, 44
    img = _canvas(w, h)
    _grid(img, w, h, pad)
    if isinstance(values, dict):
        values = list(values.values())
    vals = [float(v) for v in values]
    n = max(1, len(vals))
    vmax = max([abs(v) for v in vals] + [1e-9])
    bw = max(4, int((w - 2 * pad) / n * 0.72))
    step = (w - 2 * pad) / n
    for i, v in enumerate(vals):
        bh = int((h - 2 * pad) * (max(0.0, v) / vmax))
        x0 = int(pad + i * step + (step - bw) / 2)
        _rect(img, w, h, x0, h - pad - bh, x0 + bw, h - pad, color)
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    with open(path, "wb") as f:
        f.write(_encode_png(w, h, img))
    return path

def save_histogram(path, values, bins=20, title="", color=(228, 184, 106), **kwargs):
    vals = [float(v) for v in values]
    if not vals:
        return save_bar_chart(path, [], [], title=title, color=color)
    lo, hi = min(vals), max(vals)
    span = max(1e-9, hi - lo)
    counts = [0] * max(1, int(bins))
    for v in vals:
        idx = min(len(counts) - 1, int((v - lo) / span * len(counts)))
        counts[idx] += 1
    return save_bar_chart(path, [str(i) for i in range(len(counts))], counts, title=title, color=color)
`;

function hasVercelSandboxCreds(): boolean {
  return Boolean(
    process.env.VERCEL_OIDC_TOKEN ||
      process.env.VERCEL_TOKEN ||
      (process.env.VERCEL === "1" && (process.env.VERCEL_ENV === "production" || process.env.VERCEL_ENV === "preview")),
  );
}

/**
 * Executes the full Autonomous Code Interpreter loop:
 *  1. Authors (or extracts user-supplied) Python script
 *  2. Runs in persistent per-thread Firecracker microVM (or local Python fallback)
 *  3. On non-zero exit code, feeds `stderr` back to LLM for autonomous patch & retry (up to 3 attempts)
 *  4. Extracts ANY files written to `/vercel/sandbox/out/` and persists them to SQL download store
 */
export async function runAutonomousCodeInterpreterLoop(
  prompt: string,
  options: { threadKey?: string; maxAttempts?: number } = {},
): Promise<CodeInterpreterResult> {
  const t0 = performance.now();
  const timestamp = new Date().toISOString();
  const executionId = `NOCTIS-CI-${Date.now()}-${sha256Hex(prompt).slice(0, 8)}`;
  const maxAttempts = Math.min(3, Math.max(1, options.maxAttempts ?? 3));
  const inputFiles = extractInlineInputFiles(prompt);

  // Check if the user supplied an explicit Python code block to debug/run first
  const userFence = prompt.match(/```(?:python3?|py)\s*\n([\s\S]+?)```/i);
  let currentCode = userFence?.[1]?.trim() || "";
  let currentPackages: string[] = [];
  if (currentCode) {
    const parsedPromptPkgs = parseCodeAndPackagesFromLlm(prompt);
    currentPackages = parsedPromptPkgs.packages;
  }

  if (!currentCode) {
    const sysPrompt = [
      "You are the Noctis Autonomous Code Interpreter.",
      "Write a clean, self-contained Python 3 script that solves the user's request.",
      "STRICT RULES:",
      "1. USE PYTHON STANDARD LIBRARY ONLY (`csv`, `json`, `math`, `statistics`, `random`, `os`, `collections`, `datetime`, `struct`, `zlib`) PLUS the pre-installed helper module `import noctis_plot`! NEVER import `matplotlib`, `pandas`, `numpy`, or `scipy` (they are NOT installed in deny-all mode). For ANY requested PNG chart/plot/histogram, call `noctis_plot.save_line_chart(out_path, xs, ys, title=...)`, `noctis_plot.save_bar_chart(out_path, labels, values, title=...)`, or `noctis_plot.save_histogram(out_path, values, bins=24, title=...)` to write a real, valid PNG image into a file inside `NOCTIS_OUT_DIR`.",
      "2. ALWAYS read attached input files from `os.path.join(os.environ.get('NOCTIS_IN_DIR', '/vercel/sandbox/input'), '<exact_filename>')`. NEVER use placeholder paths like 'path_to_your_csv_file.csv'.",
      "3. `NOCTIS_OUT_DIR` is a DIRECTORY path, NOT a file path! NEVER call `open(os.environ['NOCTIS_OUT_DIR'], 'w')`. ALWAYS join a filename inside it: `out_dir = os.environ.get('NOCTIS_OUT_DIR', '/vercel/sandbox/out'); os.makedirs(out_dir, exist_ok=True); out_file = os.path.join(out_dir, 'result.json')`. When the user asks for a `.png`, ALWAYS write a real `.png` via `noctis_plot` — never substitute `.txt`.",
      "4. Print clear, concise numerical results and verification summaries to stdout (e.g., for Fibonacci(n), compute F(n) where F(0)=0, F(1)=1, ..., F(20)=6765).",
      "5. Output ONLY a single ```python ... ``` block (and optional `PACKAGES: none` line before it).",
    ].join("\n");

    const fileListNote =
      inputFiles.length > 0
        ? `\n\nMOUNTED INPUT FILES AVAILABLE RIGHT NOW IN os.environ['NOCTIS_IN_DIR']:\n` +
          inputFiles
            .map((f) => `- Filename: ${f.filename} (${f.content.length} bytes) | First 3 lines:\n${f.content.split(/\r?\n/).slice(0, 3).join("\n")}`)
            .join("\n")
        : "";
    const authored = await callOpenAiJson(sysPrompt, `${prompt}${fileListNote}`);
    if (authored) {
      const parsed = parseCodeAndPackagesFromLlm(authored);
      currentCode = parsed.code;
      currentPackages = parsed.packages;
    } else {
      currentCode = buildDeterministicFallbackPython(prompt, inputFiles);
    }
  }

  // Pre-execution security gate
  const gate = evaluateSandboxSecurityGate(currentCode, currentPackages);
  if (!gate.allowed) {
    return {
      executionId,
      timestamp,
      runtimeTier: "BLOCKED_BY_SECURITY_GATE",
      sandboxName: "gate-rejected",
      persistentWorkspace: false,
      osKernel: "N/A",
      pythonVersion: "N/A",
      mountedInputs: inputFiles.map((f) => f.filename),
      attempts: [
        {
          attempt: 1,
          code: currentCode,
          packagesRequested: currentPackages,
          exitCode: 126,
          stdout: "",
          stderr: `[BLOCKED:${gate.blockedRuleId}] ${gate.reason}`,
          durationMs: 0.5,
        },
      ],
      finalExitCode: 126,
      finalStdout: "",
      finalStderr: `[BLOCKED:${gate.blockedRuleId}] ${gate.reason}`,
      exportedFiles: [],
      totalDurationMs: Math.round((performance.now() - t0) * 100) / 100,
    };
  }

  const attempts: CodeInterpreterAttempt[] = [];
  const exportedFiles: SandboxExportedFile[] = [];
  let runtimeTier: CodeInterpreterResult["runtimeTier"] = "LOCAL_HOST_PYTHON_FALLBACK";
  let sandboxName = "local-python";
  let persistentWorkspace = false;
  let osKernel = `${process.platform} / ${process.arch}`;
  let pythonVersion = "Python 3";
  let microVmFallbackReason: string | undefined;

  const useVercelMicroVm =
    hasVercelSandboxCreds() && process.env.NOCTIS_DISABLE_VERCEL_SANDBOX !== "1";

  if (useVercelMicroVm) {
    let sandbox: Awaited<ReturnType<(typeof import("@vercel/sandbox"))["Sandbox"]["create"]>> | null = null;
    try {
      const { Sandbox } = await import("@vercel/sandbox");
      const networkPolicy =
        currentPackages.length > 0
          ? { allow: ["pypi.org", "files.pythonhosted.org"] }
          : ("deny-all" as const);

      const safeThreadSlug = options.threadKey
        ? `noctis-ci-${sha256Hex(options.threadKey).slice(0, 12)}`
        : undefined;

      if (safeThreadSlug) {
        sandbox = await Sandbox.getOrCreate({
          name: safeThreadSlug,
          resources: { vcpus: 2 },
          timeout: 90_000,
          persistent: true,
          snapshotExpiration: 24 * 60 * 60 * 1000,
          networkPolicy,
          tags: { engine: "noctis-code-interpreter" },
        });
        persistentWorkspace = true;
      } else {
        sandbox = await Sandbox.create({
          resources: { vcpus: 2 },
          timeout: 90_000,
          persistent: false,
          networkPolicy,
          tags: { engine: "noctis-code-interpreter" },
        });
      }

      runtimeTier = "VERCEL_FIRECRACKER_MICROVM";
      sandboxName = sandbox.name;

      // Prepare clean per-execution output directory + persistent workspace + pre-installed noctis_plot helper
      const outDir = `/vercel/sandbox/out/${executionId}`;
      const inDir = `/vercel/sandbox/input`;
      await sandbox.runCommand("bash", ["-c", `mkdir -p "${outDir}" "${inDir}" /vercel/sandbox/workspace`], {
        timeoutMs: 8_000,
      });

      await sandbox.writeFiles([
        {
          path: "/vercel/sandbox/workspace/noctis_plot.py",
          content: Buffer.from(NOCTIS_PLOT_HELPER_PY, "utf8"),
        },
        ...inputFiles.map((f) => ({
          path: `${inDir}/${f.filename}`,
          content: Buffer.from(f.content, "utf8"),
        })),
      ]);

      const [uRes, pRes] = await Promise.all([
        sandbox.runCommand("uname", ["-srm"], { timeoutMs: 5_000 }),
        sandbox.runCommand("python3", ["--version"], { timeoutMs: 5_000 }),
      ]);
      osKernel = (await uRes.stdout()).trim() || "Linux Firecracker microVM";
      pythonVersion = ((await pRes.stdout()).trim() || (await pRes.stderr()).trim()).split("\n")[0] || "Python 3";

      let repairNote: string | undefined;
      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        const stepGate = evaluateSandboxSecurityGate(currentCode, currentPackages);
        if (!stepGate.allowed) {
          attempts.push({
            attempt,
            code: currentCode,
            packagesRequested: currentPackages,
            exitCode: 126,
            stdout: "",
            stderr: `[BLOCKED:${stepGate.blockedRuleId}] ${stepGate.reason}`,
            durationMs: 0.5,
            repairNote,
          });
          break;
        }

        const tAttempt = performance.now();
        if (currentPackages.length > 0) {
          await sandbox.runCommand(
            "python3",
            ["-m", "pip", "install", "--quiet", "--disable-pip-version-check", ...currentPackages],
            { timeoutMs: 30_000 },
          );
        }

        const sanitizedStep = sanitizeNoctisOutDirUsage(currentCode);
        if (sanitizedStep.patched) {
          currentCode = sanitizedStep.code;
        }
        const scriptPath = `/vercel/sandbox/workspace/step_${attempt}.py`;
        await sandbox.writeFiles([{ path: scriptPath, content: Buffer.from(currentCode, "utf8") }]);

        const runRes = await sandbox.runCommand({
          cmd: "python3",
          args: [scriptPath],
          cwd: "/vercel/sandbox/workspace",
          env: {
            NOCTIS_OUT_DIR: outDir,
            NOCTIS_IN_DIR: inDir,
            NOCTIS_WORKSPACE_DIR: "/vercel/sandbox/workspace",
            MPLBACKEND: "Agg",
          },
          timeoutMs: 25_000,
        });

        const stdout = (await runRes.stdout()).trim().slice(0, 12_000);
        const stderr = (await runRes.stderr()).trim().slice(0, 6_000);
        attempts.push({
          attempt,
          code: currentCode,
          packagesRequested: [...currentPackages],
          exitCode: runRes.exitCode,
          stdout,
          stderr,
          durationMs: Math.round((performance.now() - tAttempt) * 100) / 100,
          repairNote,
        });

        if (runRes.exitCode === 0) break;

        // Autonomous Self-Debugging Loop: feed exact stderr traceback back to LLM
        if (attempt < maxAttempts) {
          const extraHint = /ModuleNotFoundError/i.test(stderr)
            ? "\nCRITICAL FIX HINT: A third-party module is NOT installed in this deny-all sandbox. Rewrite the script using ONLY Python 3 standard library (`csv`, `json`, `math`, `statistics`, `os`, `struct`, `zlib`)."
            : "";
          const filesHint =
            inputFiles.length > 0
              ? `\nMOUNTED INPUT FILES IN os.environ['NOCTIS_IN_DIR']: ${inputFiles.map((f) => f.filename).join(", ")}`
              : "";
          const repairedRaw = await callOpenAiJson(
            "You are Noctis's autonomous Python debugger. Fix the exact bug shown in the stderr traceback while preserving the true mathematical/logical intent of the program (for example, to compute an average, divide by `len(nums)`, not `1`). Return `REPAIR_NOTE: <1-sentence explanation>` and a single fixed ```python ... ``` block. CRITICAL: `NOCTIS_OUT_DIR` is a DIRECTORY, NOT a file — NEVER call `open(os.environ['NOCTIS_OUT_DIR'], 'w')`; ALWAYS join a filename like `os.path.join(os.environ['NOCTIS_OUT_DIR'], 'result.json')`.",
            `ORIGINAL TASK:\n${prompt}${filesHint}${extraHint}\n\nFAILING PYTHON SCRIPT (Attempt ${attempt}):\n\`\`\`python\n${currentCode}\n\`\`\`\n\nSTDERR TRACEBACK:\n\`\`\`text\n${stderr || "(non-zero exit with empty stderr)"}\n\`\`\``,
          );
          if (!repairedRaw) break;
          const parsedRepair = parseCodeAndPackagesFromLlm(repairedRaw);
          if (!parsedRepair.code || parsedRepair.code === currentCode) break;
          currentCode = parsedRepair.code;
          if (parsedRepair.packages.length > 0) currentPackages = parsedRepair.packages;
          repairNote = parsedRepair.repairNote || `Auto-patched traceback from Attempt ${attempt}`;
        }
      }

      // Extract EVERY arbitrary file generated inside `/vercel/sandbox/out/<executionId>`
      const listRes = await sandbox.runCommand("bash", ["-c", `ls -1A "${outDir}" 2>/dev/null || true`], {
        timeoutMs: 5_000,
      });
      const fileNames = (await listRes.stdout())
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 8);

      for (const fname of fileNames) {
        const buf = await sandbox.readFileToBuffer({ path: `${outDir}/${fname}` });
        if (buf && buf.length > 0) {
          const saved = await persistSandboxOutputFile(executionId, fname, Buffer.from(buf));
          exportedFiles.push(saved);
        }
      }
    } catch (err) {
      microVmFallbackReason = err instanceof Error ? err.message : String(err);
    } finally {
      if (sandbox && !persistentWorkspace) {
        await sandbox.stop().catch(() => {});
      }
    }
  } else {
    microVmFallbackReason = "Vercel Sandbox OIDC/API credentials not active in local environment";
  }

  // Local Host Fallback (runs full iterative self-debugging + arbitrary file extraction locally too!)
  if (attempts.length === 0) {
    runtimeTier = "LOCAL_HOST_PYTHON_FALLBACK";
    const workRoot = path.join(os.tmpdir(), "noctis-ci-local", executionId);
    const inDir = path.join(workRoot, "input");
    const outDir = path.join(workRoot, "out");
    fs.mkdirSync(inDir, { recursive: true });
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(workRoot, "noctis_plot.py"), NOCTIS_PLOT_HELPER_PY, "utf8");

    for (const f of inputFiles) {
      fs.writeFileSync(path.join(inDir, f.filename), f.content, "utf8");
    }

    const pyBin = spawnSync("python", ["--version"], { encoding: "utf8", timeout: 3000 }).error ? "python3" : "python";
    const pyVerRes = spawnSync(pyBin, ["--version"], { encoding: "utf8", timeout: 3000 });
    pythonVersion = ((pyVerRes.stdout || pyVerRes.stderr || "").trim() || pyBin).split("\n")[0]!;
    sandboxName = `local-${pyBin}`;

    let repairNote: string | undefined;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const stepGate = evaluateSandboxSecurityGate(currentCode, currentPackages);
      if (!stepGate.allowed) {
        attempts.push({
          attempt,
          code: currentCode,
          packagesRequested: currentPackages,
          exitCode: 126,
          stdout: "",
          stderr: `[BLOCKED:${stepGate.blockedRuleId}] ${stepGate.reason}`,
          durationMs: 0.5,
          repairNote,
        });
        break;
      }

      const tAttempt = performance.now();
      const sanitizedLocal = sanitizeNoctisOutDirUsage(currentCode);
      if (sanitizedLocal.patched) {
        currentCode = sanitizedLocal.code;
      }
      const scriptFile = path.join(workRoot, `step_${attempt}.py`);
      fs.writeFileSync(scriptFile, currentCode, "utf8");
      const res = spawnSync(pyBin, [scriptFile], {
        cwd: workRoot,
        encoding: "utf8",
        timeout: 15_000,
        env: {
          ...process.env,
          NOCTIS_OUT_DIR: outDir,
          NOCTIS_IN_DIR: inDir,
          NOCTIS_WORKSPACE_DIR: workRoot,
          MPLBACKEND: "Agg",
        },
      });
      const stdout = (res.stdout || "").trim().slice(0, 12_000);
      const stderr = (res.stderr || "").trim().slice(0, 6_000);
      const exitCode = res.status ?? 1;
      attempts.push({
        attempt,
        code: currentCode,
        packagesRequested: [...currentPackages],
        exitCode,
        stdout,
        stderr,
        durationMs: Math.round((performance.now() - tAttempt) * 100) / 100,
        repairNote,
      });

      if (exitCode === 0) break;

      if (attempt < maxAttempts) {
        const repairedRaw = await callOpenAiJson(
          "You are Noctis's autonomous Python debugger. Fix the exact bug shown in the stderr traceback while preserving the true mathematical/logical intent of the program (e.g., to compute an average, divide by `len(nums)`). Return `REPAIR_NOTE: <1-sentence explanation>` and a single fixed ```python ... ``` block. CRITICAL: `NOCTIS_OUT_DIR` is a DIRECTORY, NOT a file — NEVER call `open(os.environ['NOCTIS_OUT_DIR'], 'w')`; ALWAYS join a filename like `os.path.join(os.environ.get('NOCTIS_OUT_DIR', '.'), 'result.json')`.",
          `ORIGINAL TASK:\n${prompt}\n\nFAILING PYTHON SCRIPT (Attempt ${attempt}):\n\`\`\`python\n${currentCode}\n\`\`\`\n\nSTDERR TRACEBACK:\n\`\`\`text\n${stderr}\n\`\`\``,
        );
        if (!repairedRaw) break;
        const parsedRepair = parseCodeAndPackagesFromLlm(repairedRaw);
        if (!parsedRepair.code || parsedRepair.code === currentCode) break;
        currentCode = parsedRepair.code;
        repairNote = parsedRepair.repairNote || `Auto-patched traceback from Attempt ${attempt}`;
      }
    }

    // Collect arbitrary files written to outDir
    try {
      const produced = fs.readdirSync(outDir).slice(0, 8);
      for (const fname of produced) {
        const full = path.join(outDir, fname);
        if (fs.statSync(full).isFile()) {
          const buf = fs.readFileSync(full);
          if (buf.length > 0) {
            exportedFiles.push(await persistSandboxOutputFile(executionId, fname, buf));
          }
        }
      }
    } catch {
      /* ignore */
    }
  }

  const lastAttempt = attempts[attempts.length - 1];
  const finalExitCode = lastAttempt?.exitCode ?? 1;
  const finalStdout = lastAttempt?.stdout ?? "";
  const finalStderr = lastAttempt?.stderr ?? "";

  return {
    executionId,
    timestamp,
    runtimeTier,
    sandboxName,
    persistentWorkspace,
    osKernel,
    pythonVersion,
    mountedInputs: inputFiles.map((f) => f.filename),
    attempts,
    finalExitCode,
    finalStdout,
    finalStderr,
    exportedFiles,
    totalDurationMs: Math.round((performance.now() - t0) * 100) / 100,
    microVmFallbackReason,
  };
}

export function formatCodeInterpreterReport(res: CodeInterpreterResult): string {
  const tierLabel =
    res.runtimeTier === "VERCEL_FIRECRACKER_MICROVM"
      ? `VERCEL FIRECRACKER MICROVM (\`@vercel/sandbox\` · ${res.persistentWorkspace ? "Persistent Thread Session" : "Ephemeral Ubuntu Linux"})`
      : res.runtimeTier;

  const lines: string[] = [
    `## Noctis Autonomous Code Interpreter (\`NOCTIS-CODE-INTERPRETER-001\`)`,
    `**Execution ID:** \`${res.executionId}\` · **Runtime:** ${tierLabel} · **Sandbox ID:** \`${res.sandboxName}\` · **OS / Python:** \`${res.osKernel}\` / \`${res.pythonVersion}\` · **Attempts:** \`${res.attempts.length}\` · **Final Exit Code:** \`${res.finalExitCode}\` (\`${res.totalDurationMs} ms\`)`,
  ];

  if (res.mountedInputs.length > 0) {
    lines.push(`**Mounted User Input Files (\`/vercel/sandbox/input/\`):** \`${res.mountedInputs.join(", ")}\``);
  }

  if (res.exportedFiles.length > 0) {
    lines.push(
      ``,
      `### Generated Downloadable Files From Sandbox (\`${res.exportedFiles.length}\` Verified Artifacts)`,
      `| Filename | MIME Type | Size | SHA-256 Checksum | Download Link |`,
      `| :--- | :--- | :--- | :--- | :--- |`,
    );
    for (const f of res.exportedFiles) {
      lines.push(
        `| \`${f.filename}\` | \`${f.mimeType}\` | \`${f.bytes.toLocaleString()} B\` | \`${f.sha256.slice(0, 20)}...\` | [Download ${f.filename}](${f.downloadUrl}) |`,
      );
    }
  }

  lines.push(
    ``,
    `### Execution Result (\`stdout\`)`,
    `\`\`\`text`,
    res.finalStdout || "(empty stdout)",
    `\`\`\``,
  );

  if (res.finalStderr) {
    lines.push(``, `### Captured \`stderr\``, `\`\`\`text`, res.finalStderr, `\`\`\``);
  }

  if (res.attempts.length > 1) {
    lines.push(
      ``,
      `### Autonomous Self-Debugging Loop Trace (\`${res.attempts.length}\` Iterations)`,
      `| Attempt | Exit Code | Duration | Self-Correction / Diagnosis |`,
      `| :--- | :--- | :--- | :--- |`,
    );
    for (const a of res.attempts) {
      const diag =
        a.exitCode === 0
          ? a.repairNote || "Verified clean execution (exitCode=0)"
          : (a.stderr.split(/\r?\n/).filter(Boolean).pop() || "Non-zero exit").replace(/\|/g, "/").slice(0, 160);
      lines.push(`| Attempt \`${a.attempt}\` | \`${a.exitCode}\` | \`${a.durationMs} ms\` | ${diag} |`);
    }
  }

  const finalCode = res.attempts[res.attempts.length - 1]?.code || "";
  if (finalCode) {
    lines.push(``, `### Final Executed Python Script`, `\`\`\`python`, finalCode, `\`\`\``);
  }

  return lines.join("\n");
}
