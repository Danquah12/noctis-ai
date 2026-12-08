/**
 * Noctis Universal Chart & Visual Analytics Engine (NOCTIS-ARTIFACT-002)
 *
 * Zero-dependency real chart renderer for ALL Noctis artifact exporters:
 *   - Automatic chart dataset extraction from CSV, Markdown tables, and metric bullets
 *   - True RFC-2083 PNG binary renderer (pure TypeScript RGBA rasterizer + zlib IDAT)
 *     embedded natively in Word (.docx word/media/chart1.png) and PowerPoint (.pptx ppt/media/chart1.png)
 *   - Native PDF 1.4 vector graphics chart drawer (resolution-independent bars, lines & gridlines)
 *   - Accessible SVG 1.1 vector charts (bar, line, pie/donut) for HTML5 dashboards & SVG exports
 */

import { deflateSync } from "node:zlib";

export type ArtifactChartKind = "bar" | "line" | "pie";

export interface ArtifactChartPoint {
  label: string;
  value: number;
}

export interface ArtifactChartSpec {
  title: string;
  kind: ArtifactChartKind;
  unit?: string;
  points: ArtifactChartPoint[];
  source: "csv" | "markdown_table" | "metric_lines";
}

export interface ChartThemeColors {
  primaryHex: string; // 6-char hex without #
  accentHex: string;
  surfaceHex: string;
  textHex: string;
  seriesHexes?: string[];
}

const DEFAULT_SERIES_HEXES = [
  "2563EB",
  "10B981",
  "F59E0B",
  "EF4444",
  "8B5CF6",
  "0EA5E9",
  "EC4899",
  "14B8A6",
];

function cleanHex(hex: string | undefined, fallback: string): string {
  const s = String(hex || "").replace(/^#/, "").trim().toUpperCase();
  return /^[0-9A-F]{6}$/.test(s) ? s : fallback;
}

function hexToRgb(hex: string): [number, number, number] {
  const h = cleanHex(hex, "1E3A8A");
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

function hexToPdfRgb(hex: string): string {
  const [r, g, b] = hexToRgb(hex);
  return `${(r / 255).toFixed(3)} ${(g / 255).toFixed(3)} ${(b / 255).toFixed(3)}`;
}

function escapeXml(s: string): string {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function sanitizeAsciiPdf(s: string): string {
  return String(s || "")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function parseNumericToken(raw: string): { value: number; unit?: string } | null {
  const s = String(raw || "").replace(/\*\*/g, "").trim();
  if (!s || /^https?:\/\//i.test(s) || /^ART-/i.test(s)) return null;
  const m = s.match(/^([$€£])?\s*(-?\d[\d,]*(?:\.\d+)?)\s*(%|k|m|b|ms|s|kb|mb|gb)?$/i);
  if (!m) return null;
  const num = Number(m[2]!.replace(/,/g, ""));
  if (!Number.isFinite(num)) return null;
  const unit = m[1] || m[3] || undefined;
  return { value: num, unit };
}

function detectChartKind(text: string): ArtifactChartKind {
  if (/\b(pie\s+chart|donut\s+chart|share\s+breakdown|distribution\s+pie|proportion)\b/i.test(text)) {
    return "pie";
  }
  if (/\b(line\s+chart|trend|over\s+time|monthly|quarterly|yearly|forecast|trajectory|growth\s+curve)\b/i.test(text)) {
    return "line";
  }
  return "bar";
}

/**
 * Automatically extract structured numeric chart series from CSV, Markdown tables, or bullet KPIs.
 */
export function extractChartSeriesFromContent(params: {
  markdown: string;
  csvInput?: string;
  title?: string;
  prompt?: string;
}): ArtifactChartSpec | null {
  const hintText = `${params.prompt || ""} ${params.title || ""}`;
  const kind = detectChartKind(hintText);

  // 1. CSV Dataset (highest priority)
  if (params.csvInput && params.csvInput.trim().includes(",")) {
    const lines = params.csvInput.trim().split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length >= 3) {
      const headers = lines[0]!.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
      const rows = lines.slice(1).map((l) => l.split(",").map((c) => c.trim().replace(/^"|"$/g, "")));
      const numCol = headers.findIndex((_, cIdx) => {
        if (cIdx === 0) return false;
        let numericHits = 0;
        for (const r of rows) {
          if (parseNumericToken(r[cIdx] || "")) numericHits++;
        }
        return numericHits >= Math.max(2, Math.floor(rows.length * 0.6));
      });
      if (numCol > 0) {
        const points: ArtifactChartPoint[] = [];
        let unit: string | undefined;
        for (const r of rows.slice(0, 10)) {
          const parsed = parseNumericToken(r[numCol] || "");
          if (parsed && r[0]) {
            if (!unit && parsed.unit) unit = parsed.unit;
            points.push({ label: r[0].slice(0, 22), value: parsed.value });
          }
        }
        if (points.length >= 2) {
          return {
            title: `${headers[numCol]} by ${headers[0]}`.slice(0, 56),
            kind,
            unit,
            points,
            source: "csv",
          };
        }
      }
    }
  }

  // 2. Markdown Table extraction
  const md = String(params.markdown || "").replace(/<think>[\s\S]*?<\/think>/gi, "");
  const lines = md.split(/\r?\n/);
  for (let i = 0; i < lines.length - 2; i++) {
    const l0 = lines[i]!.trim();
    const l1 = lines[i + 1]!.trim();
    if (l0.startsWith("|") && /^\|[\s:|-]+\|/.test(l1)) {
      const headers = l0.split("|").map((c) => c.trim().replace(/\*\*/g, "")).filter(Boolean);
      const tableRows: string[][] = [];
      let j = i + 2;
      while (j < lines.length && lines[j]!.trim().startsWith("|")) {
        const cells = lines[j]!.trim().split("|").map((c) => c.trim()).filter(Boolean);
        if (cells.length >= 2) tableRows.push(cells);
        j++;
      }
      if (tableRows.length >= 2 && headers.length >= 2) {
        // NEVER chart internal verification metadata or execution latency tables!
        const headerJoined = headers.join(" ");
        if (
          /^(Check|File Name|Query Execution ID|Operation|Step|Deliverable)$/i.test(headers[0] || "") ||
          /\b(Execution Evidence|Elapsed|Latency|Verified Execution|Query Execution)\b/i.test(headerJoined)
        ) {
          i = j;
          continue;
        }
        const numCol = headers.findIndex((_, cIdx) => {
          if (cIdx === 0) return false;
          let hits = 0;
          for (const r of tableRows) {
            if (parseNumericToken(r[cIdx] || "")) hits++;
          }
          return hits >= Math.max(2, Math.floor(tableRows.length * 0.6));
        });
        if (numCol > 0) {
          const points: ArtifactChartPoint[] = [];
          let unit: string | undefined;
          for (const r of tableRows.slice(0, 10)) {
            const parsed = parseNumericToken(r[numCol] || "");
            const lbl = (r[0] || "").replace(/\*\*/g, "").replace(/`/g, "").trim();
            if (parsed && lbl && !/^total$/i.test(lbl)) {
              if (!unit && parsed.unit) unit = parsed.unit;
              points.push({ label: lbl.slice(0, 22), value: parsed.value });
            }
          }
          if (points.length >= 2) {
            return {
              title: `${headers[numCol]} by ${headers[0]}`.slice(0, 56),
              kind,
              unit,
              points,
              source: "markdown_table",
            };
          }
        }
      }
      i = j;
    }
  }

  // 3. Bullet / Key-Value Metric Lines (e.g. "- Critical Findings: 14")
  const metricPoints: ArtifactChartPoint[] = [];
  let metricUnit: string | undefined;
  for (const rawLine of lines) {
    const m = rawLine.trim().match(/^[-*•]\s+\*{0,2}([A-Za-z][A-Za-z0-9\s/&()-]{1,26})\*{0,2}\s*[:=]\s*([$€£]?\s*-?\d[\d,]*(?:\.\d+)?\s*(?:%|k|m|b)?)\b/i);
    if (m) {
      const parsed = parseNumericToken(m[2]!);
      if (parsed) {
        if (!metricUnit && parsed.unit) metricUnit = parsed.unit;
        metricPoints.push({ label: m[1]!.trim().slice(0, 22), value: parsed.value });
        if (metricPoints.length >= 8) break;
      }
    }
  }
  if (metricPoints.length >= 3) {
    return {
      title: (params.title || "Key Quantitative Metrics").slice(0, 56),
      kind,
      unit: metricUnit,
      points: metricPoints,
      source: "metric_lines",
    };
  }

  return null;
}

// ============================================================================
// 1. PURE TYPESCRIPT RFC-2083 PNG RENDERER (Zero Native Dependencies!)
// ============================================================================

const PNG_CRC32_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[i] = c >>> 0;
  }
  return t;
})();

function pngCrc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = PNG_CRC32_TABLE[(c ^ buf[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function makePngChunk(type: string, data: Buffer): Buffer {
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(pngCrc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodeRgbaToPng(width: number, height: number, rgba: Uint8Array): Uint8Array {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0; // Filter type 0 (None)
    raw.set(rgba.subarray(y * stride, (y + 1) * stride), rowStart + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // 8-bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const idat = deflateSync(raw, { level: 6 });
  return new Uint8Array(
    Buffer.concat([sig, makePngChunk("IHDR", ihdr), makePngChunk("IDAT", idat), makePngChunk("IEND", Buffer.alloc(0))]),
  );
}

// Compact 5x7 ASCII pixel font for crisp chart labels inside PNG binaries
const FONT_5X7: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "10010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10011", "10101", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["01110", "10000", "11110", "10001", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  "%": ["11001", "11010", "00100", "00100", "01011", "10011", "00000"],
  "$": ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  "/": ["00001", "00010", "00100", "00100", "01000", "10000", "00000"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
};

class PixelCanvas {
  readonly width: number;
  readonly height: number;
  readonly buf: Uint8Array;

  constructor(width: number, height: number, bgHex = "FFFFFF") {
    this.width = width;
    this.height = height;
    this.buf = new Uint8Array(width * height * 4);
    const [r, g, b] = hexToRgb(bgHex);
    for (let i = 0; i < width * height; i++) {
      this.buf[i * 4] = r;
      this.buf[i * 4 + 1] = g;
      this.buf[i * 4 + 2] = b;
      this.buf[i * 4 + 3] = 255;
    }
  }

  setPixel(x: number, y: number, r: number, g: number, b: number): void {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || iy < 0 || ix >= this.width || iy >= this.height) return;
    const idx = (iy * this.width + ix) * 4;
    this.buf[idx] = r;
    this.buf[idx + 1] = g;
    this.buf[idx + 2] = b;
    this.buf[idx + 3] = 255;
  }

  fillRect(x: number, y: number, w: number, h: number, hex: string): void {
    const [r, g, b] = hexToRgb(hex);
    const x0 = Math.max(0, Math.floor(x));
    const y0 = Math.max(0, Math.floor(y));
    const x1 = Math.min(this.width, Math.ceil(x + w));
    const y1 = Math.min(this.height, Math.ceil(y + h));
    for (let py = y0; py < y1; py++) {
      for (let px = x0; px < x1; px++) {
        const idx = (py * this.width + px) * 4;
        this.buf[idx] = r;
        this.buf[idx + 1] = g;
        this.buf[idx + 2] = b;
        this.buf[idx + 3] = 255;
      }
    }
  }

  drawLine(x0: number, y0: number, x1: number, y1: number, hex: string, thickness = 1): void {
    const [r, g, b] = hexToRgb(hex);
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    const rad = Math.floor(thickness / 2);
    for (let i = 0; i <= steps; i++) {
      const px = x0 + ((x1 - x0) * i) / steps;
      const py = y0 + ((y1 - y0) * i) / steps;
      for (let dy = -rad; dy <= rad; dy++) {
        for (let dx = -rad; dx <= rad; dx++) {
          this.setPixel(px + dx, py + dy, r, g, b);
        }
      }
    }
  }

  fillCircle(cx: number, cy: number, radius: number, hex: string): void {
    const [r, g, b] = hexToRgb(hex);
    const r2 = radius * radius;
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (dx * dx + dy * dy <= r2) this.setPixel(cx + dx, cy + dy, r, g, b);
      }
    }
  }

  drawText(text: string, x: number, y: number, hex: string, scale = 1): void {
    const [r, g, b] = hexToRgb(hex);
    const upper = String(text || "").toUpperCase();
    let cx = Math.round(x);
    for (const ch of upper) {
      const glyph = FONT_5X7[ch] || FONT_5X7[" "]!;
      for (let gy = 0; gy < 7; gy++) {
        const row = glyph[gy]!;
        for (let gx = 0; gx < 5; gx++) {
          if (row[gx] === "1") {
            for (let sy = 0; sy < scale; sy++) {
              for (let sx = 0; sx < scale; sx++) {
                this.setPixel(cx + gx * scale + sx, y + gy * scale + sy, r, g, b);
              }
            }
          }
        }
      }
      cx += 6 * scale;
    }
  }

  toPng(): Uint8Array {
    return encodeRgbaToPng(this.width, this.height, this.buf);
  }
}

function formatChartValue(v: number, unit?: string): string {
  const numStr = Math.abs(v) >= 1000 ? `${(v / 1000).toFixed(1)}K` : Number.isInteger(v) ? String(v) : v.toFixed(1);
  if (!unit) return numStr;
  return /^[$€£]$/.test(unit) ? `${unit}${numStr}` : `${numStr}${unit}`;
}

/**
 * Render a real RFC-2083 PNG chart binary (bar, line, or pie) for embedding inside DOCX & PPTX.
 */
export function renderChartPngBytes(chart: ArtifactChartSpec, theme: ChartThemeColors): {
  bytes: Uint8Array;
  width: number;
  height: number;
} {
  const width = 640;
  const height = 360;
  const primary = cleanHex(theme.primaryHex, "1E3A8A");
  const accent = cleanHex(theme.accentHex, "2563EB");
  const surface = cleanHex(theme.surfaceHex, "F8FAFC");
  const text = cleanHex(theme.textHex, "0F172A");
  const series = theme.seriesHexes && theme.seriesHexes.length >= 4 ? theme.seriesHexes : [accent, ...DEFAULT_SERIES_HEXES];

  const canvas = new PixelCanvas(width, height, "FFFFFF");
  // Header banner & frame
  canvas.fillRect(0, 0, width, 44, primary);
  canvas.fillRect(0, 44, width, 3, accent);
  canvas.fillRect(16, 56, width - 32, height - 72, surface);
  canvas.drawText(chart.title.slice(0, 46), 18, 15, "FFFFFF", 2);

  const pts = chart.points.slice(0, 10);
  const maxVal = Math.max(1, ...pts.map((p) => Math.abs(p.value)));

  if (chart.kind === "pie") {
    const cx = 200;
    const cy = 204;
    const radius = 105;
    const total = pts.reduce((s, p) => s + Math.max(0.001, Math.abs(p.value)), 0);
    const angles: Array<{ start: number; end: number; hex: string; pt: ArtifactChartPoint; pct: number }> = [];
    let cur = -Math.PI / 2;
    pts.forEach((pt, idx) => {
      const share = Math.max(0.001, Math.abs(pt.value)) / total;
      const end = cur + share * Math.PI * 2;
      angles.push({ start: cur, end, hex: series[idx % series.length]!, pt, pct: share * 100 });
      cur = end;
    });

    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const dist2 = dx * dx + dy * dy;
        if (dist2 <= radius * radius && dist2 >= 36 * 36) {
          let ang = Math.atan2(dy, dx);
          if (ang < -Math.PI / 2) ang += Math.PI * 2;
          const slice = angles.find((a) => ang >= a.start && ang <= a.end) || angles[angles.length - 1]!;
          const [r, g, b] = hexToRgb(slice.hex);
          canvas.setPixel(cx + dx, cy + dy, r, g, b);
        }
      }
    }
    // Legend on right
    angles.slice(0, 7).forEach((s, idx) => {
      const ly = 86 + idx * 32;
      canvas.fillRect(350, ly, 14, 14, s.hex);
      canvas.drawText(`${s.pt.label.slice(0, 16)} ${s.pct.toFixed(0)}%`, 372, ly + 3, text, 1);
    });
  } else {
    const plotX = 64;
    const plotY = 78;
    const plotW = width - 96;
    const plotH = 205;
    const baseY = plotY + plotH;

    // Horizontal gridlines & Y labels
    for (let g = 0; g <= 4; g++) {
      const gy = plotY + Math.round((plotH * g) / 4);
      canvas.drawLine(plotX, gy, plotX + plotW, gy, "CBD5E1", 1);
      const tickVal = maxVal * (1 - g / 4);
      canvas.drawText(formatChartValue(tickVal, chart.unit).slice(0, 7), 18, gy - 3, "475569", 1);
    }
    // Axes
    canvas.drawLine(plotX, plotY, plotX, baseY, "64748B", 2);
    canvas.drawLine(plotX, baseY, plotX + plotW, baseY, "64748B", 2);

    const slotW = plotW / pts.length;
    if (chart.kind === "line") {
      const coords = pts.map((pt, idx) => ({
        x: Math.round(plotX + slotW * idx + slotW / 2),
        y: Math.round(baseY - (Math.max(0, pt.value) / maxVal) * (plotH - 12)),
        pt,
      }));
      for (let i = 0; i < coords.length - 1; i++) {
        canvas.drawLine(coords[i]!.x, coords[i]!.y, coords[i + 1]!.x, coords[i + 1]!.y, accent, 3);
      }
      for (const c of coords) {
        canvas.fillCircle(c.x, c.y, 5, primary);
        canvas.drawText(formatChartValue(c.pt.value, chart.unit), c.x - 14, Math.max(plotY - 12, c.y - 16), text, 1);
        canvas.drawText(c.pt.label.slice(0, 8), c.x - 20, baseY + 12, "334155", 1);
      }
    } else {
      const barW = Math.max(14, Math.min(54, Math.floor(slotW * 0.62)));
      pts.forEach((pt, idx) => {
        const barH = Math.max(4, Math.round((Math.max(0, pt.value) / maxVal) * (plotH - 12)));
        const bx = Math.round(plotX + slotW * idx + (slotW - barW) / 2);
        const by = baseY - barH;
        const barHex = series[idx % series.length]!;
        canvas.fillRect(bx, by, barW, barH, barHex);
        canvas.drawText(formatChartValue(pt.value, chart.unit), bx, Math.max(plotY - 12, by - 12), text, 1);
        canvas.drawText(pt.label.slice(0, 14), Math.max(plotX, bx - 6), baseY + 12, "334155", 1);
      });
    }
  }

  return { bytes: canvas.toPng(), width, height };
}

// ============================================================================
// 2. NATIVE PDF 1.4 VECTOR CHART DRAWING OPERATORS
// ============================================================================

/**
 * Generates resolution-independent PDF vector drawing commands for a crisp embedded chart.
 */
export function buildPdfVectorChartOps(params: {
  chart: ArtifactChartSpec;
  theme: ChartThemeColors;
  x: number;
  y: number;
  width: number;
  height: number;
}): string[] {
  const { chart, theme, x, y, width, height } = params;
  const primaryRgb = hexToPdfRgb(theme.primaryHex);
  const accentRgb = hexToPdfRgb(theme.accentHex);
  const surfaceRgb = hexToPdfRgb(theme.surfaceHex || "F8FAFC");
  const series = theme.seriesHexes && theme.seriesHexes.length >= 4 ? theme.seriesHexes : [theme.accentHex, ...DEFAULT_SERIES_HEXES];

  const ops: string[] = [
    "q",
    // Outer chart card
    `${surfaceRgb} rg`,
    `${x} ${y} ${width} ${height} re f`,
    "0.80 0.84 0.88 RG",
    "0.75 w",
    `${x} ${y} ${width} ${height} re S`,
    // Header strip
    `${primaryRgb} rg`,
    `${x} ${y + height - 22} ${width} 22 re f`,
    "1 1 1 rg",
    "BT",
    "/F2 9 Tf",
    `${x + 10} ${y + height - 15} Td`,
    `(${sanitizeAsciiPdf(`CHART: ${chart.title.slice(0, 62)}`)}) Tj`,
    "ET",
  ];

  const pts = chart.points.slice(0, 8);
  const maxVal = Math.max(1, ...pts.map((p) => Math.abs(p.value)));
  const plotX = x + 44;
  const plotY = y + 26;
  const plotW = width - 60;
  const plotH = height - 64;

  // Gridlines
  ops.push("0.85 0.88 0.91 RG", "0.5 w");
  for (let g = 0; g <= 3; g++) {
    const gy = plotY + (plotH * g) / 3;
    ops.push(`${plotX} ${gy.toFixed(1)} m ${(plotX + plotW).toFixed(1)} ${gy.toFixed(1)} l S`);
  }
  // Axes
  ops.push("0.35 0.40 0.48 RG", "1 w");
  ops.push(`${plotX} ${plotY} m ${plotX} ${(plotY + plotH).toFixed(1)} l S`);
  ops.push(`${plotX} ${plotY} m ${(plotX + plotW).toFixed(1)} ${plotY} l S`);

  const slotW = plotW / pts.length;
  if (chart.kind === "line") {
    const coords = pts.map((pt, idx) => ({
      cx: plotX + slotW * idx + slotW / 2,
      cy: plotY + (Math.max(0, pt.value) / maxVal) * (plotH - 8),
      pt,
    }));
    ops.push(`${accentRgb} RG`, "2 w");
    coords.forEach((c, idx) => {
      ops.push(`${c.cx.toFixed(1)} ${c.cy.toFixed(1)} ${idx === 0 ? "m" : "l"}`);
    });
    ops.push("S");
    for (const c of coords) {
      ops.push(`${primaryRgb} rg`, `${(c.cx - 2.5).toFixed(1)} ${(c.cy - 2.5).toFixed(1)} 5 5 re f`);
      ops.push("0.15 0.20 0.28 rg", "BT", "/F1 7 Tf", `${(c.cx - 10).toFixed(1)} ${(c.cy + 6).toFixed(1)} Td`, `(${sanitizeAsciiPdf(formatChartValue(c.pt.value, chart.unit))}) Tj`, "ET");
      ops.push("0.30 0.36 0.45 rg", "BT", "/F1 6.5 Tf", `${(c.cx - 16).toFixed(1)} ${(plotY - 12).toFixed(1)} Td`, `(${sanitizeAsciiPdf(c.pt.label.slice(0, 10))}) Tj`, "ET");
    }
  } else {
    const barW = Math.max(12, Math.min(38, slotW * 0.58));
    pts.forEach((pt, idx) => {
      const barH = Math.max(3, (Math.max(0, pt.value) / maxVal) * (plotH - 10));
      const bx = plotX + slotW * idx + (slotW - barW) / 2;
      ops.push(`${hexToPdfRgb(series[idx % series.length]!)} rg`);
      ops.push(`${bx.toFixed(1)} ${plotY.toFixed(1)} ${barW.toFixed(1)} ${barH.toFixed(1)} re f`);
      ops.push("0.15 0.20 0.28 rg", "BT", "/F1 7 Tf", `${bx.toFixed(1)} ${(plotY + barH + 4).toFixed(1)} Td`, `(${sanitizeAsciiPdf(formatChartValue(pt.value, chart.unit))}) Tj`, "ET");
      ops.push("0.30 0.36 0.45 rg", "BT", "/F1 6.5 Tf", `${bx.toFixed(1)} ${(plotY - 12).toFixed(1)} Td`, `(${sanitizeAsciiPdf(pt.label.slice(0, 10))}) Tj`, "ET");
    });
  }

  ops.push("Q");
  return ops;
}

// ============================================================================
// 3. ACCESSIBLE SVG 1.1 VECTOR CHART RENDERER (HTML5 Dashboards & SVG Exports)
// ============================================================================

export function renderChartSvg(chart: ArtifactChartSpec, theme: ChartThemeColors): string {
  const width = 760;
  const height = 380;
  const primary = cleanHex(theme.primaryHex, "1E3A8A");
  const accent = cleanHex(theme.accentHex, "2563EB");
  const series = theme.seriesHexes && theme.seriesHexes.length >= 4 ? theme.seriesHexes : [accent, ...DEFAULT_SERIES_HEXES];
  const pts = chart.points.slice(0, 10);
  const maxVal = Math.max(1, ...pts.map((p) => Math.abs(p.value)));

  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${escapeXml(chart.title)}">`,
    `<rect width="${width}" height="${height}" rx="14" fill="#0F172A"/>`,
    `<rect x="0" y="0" width="${width}" height="48" rx="14" fill="#${primary}"/>`,
    `<text x="24" y="30" fill="#FFFFFF" font-family="system-ui,Arial,sans-serif" font-size="16" font-weight="700">${escapeXml(chart.title)}</text>`,
    `<text x="${width - 24}" y="30" text-anchor="end" fill="#CBD5E1" font-family="system-ui,Arial,sans-serif" font-size="11">NOCTIS-ARTIFACT-002</text>`,
  ];

  if (chart.kind === "pie") {
    const cx = 210;
    const cy = 218;
    const r = 110;
    const total = pts.reduce((s, p) => s + Math.max(0.001, Math.abs(p.value)), 0);
    let ang = -Math.PI / 2;
    pts.forEach((pt, idx) => {
      const share = Math.max(0.001, Math.abs(pt.value)) / total;
      const next = ang + share * Math.PI * 2;
      const x1 = cx + r * Math.cos(ang);
      const y1 = cy + r * Math.sin(ang);
      const x2 = cx + r * Math.cos(next);
      const y2 = cy + r * Math.sin(next);
      const large = share > 0.5 ? 1 : 0;
      const col = series[idx % series.length]!;
      parts.push(
        `<path d="M ${cx} ${cy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 ${large} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z" fill="#${col}" stroke="#0F172A" stroke-width="2"><title>${escapeXml(pt.label)}: ${formatChartValue(pt.value, chart.unit)} (${(share * 100).toFixed(1)}%)</title></path>`,
      );
      if (idx < 8) {
        const ly = 96 + idx * 30;
        parts.push(
          `<rect x="380" y="${ly}" width="14" height="14" rx="3" fill="#${col}"/>`,
          `<text x="404" y="${ly + 12}" fill="#E2E8F0" font-family="system-ui,Arial,sans-serif" font-size="12">${escapeXml(pt.label)} — ${formatChartValue(pt.value, chart.unit)} (${(share * 100).toFixed(1)}%)</text>`,
        );
      }
      ang = next;
    });
    parts.push(`<circle cx="${cx}" cy="${cy}" r="42" fill="#0F172A"/>`);
  } else {
    const plotX = 72;
    const plotY = 80;
    const plotW = width - 108;
    const plotH = 228;
    const baseY = plotY + plotH;

    for (let g = 0; g <= 4; g++) {
      const gy = plotY + (plotH * g) / 4;
      const tick = maxVal * (1 - g / 4);
      parts.push(
        `<line x1="${plotX}" y1="${gy.toFixed(1)}" x2="${plotX + plotW}" y2="${gy.toFixed(1)}" stroke="#334155" stroke-dasharray="4 4"/>`,
        `<text x="${plotX - 10}" y="${(gy + 4).toFixed(1)}" text-anchor="end" fill="#94A3B8" font-family="system-ui,Arial,sans-serif" font-size="11">${escapeXml(formatChartValue(tick, chart.unit))}</text>`,
      );
    }
    parts.push(
      `<line x1="${plotX}" y1="${plotY}" x2="${plotX}" y2="${baseY}" stroke="#64748B" stroke-width="1.5"/>`,
      `<line x1="${plotX}" y1="${baseY}" x2="${plotX + plotW}" y2="${baseY}" stroke="#64748B" stroke-width="1.5"/>`,
    );

    const slotW = plotW / pts.length;
    if (chart.kind === "line") {
      const coords = pts.map((pt, idx) => ({
        x: plotX + slotW * idx + slotW / 2,
        y: baseY - (Math.max(0, pt.value) / maxVal) * (plotH - 14),
        pt,
      }));
      parts.push(
        `<polyline fill="none" stroke="#${accent}" stroke-width="3" points="${coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ")}"/>`,
      );
      for (const c of coords) {
        parts.push(
          `<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="5" fill="#${series[1]}" stroke="#FFFFFF" stroke-width="1.5"><title>${escapeXml(c.pt.label)}: ${formatChartValue(c.pt.value, chart.unit)}</title></circle>`,
          `<text x="${c.x.toFixed(1)}" y="${(c.y - 10).toFixed(1)}" text-anchor="middle" fill="#F8FAFC" font-family="system-ui,Arial,sans-serif" font-size="11" font-weight="600">${escapeXml(formatChartValue(c.pt.value, chart.unit))}</text>`,
          `<text x="${c.x.toFixed(1)}" y="${baseY + 20}" text-anchor="middle" fill="#CBD5E1" font-family="system-ui,Arial,sans-serif" font-size="11">${escapeXml(c.pt.label.slice(0, 14))}</text>`,
        );
      }
    } else {
      const barW = Math.max(18, Math.min(58, slotW * 0.6));
      pts.forEach((pt, idx) => {
        const barH = Math.max(4, (Math.max(0, pt.value) / maxVal) * (plotH - 14));
        const bx = plotX + slotW * idx + (slotW - barW) / 2;
        const by = baseY - barH;
        const col = series[idx % series.length]!;
        parts.push(
          `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${barW.toFixed(1)}" height="${barH.toFixed(1)}" rx="5" fill="#${col}"><title>${escapeXml(pt.label)}: ${formatChartValue(pt.value, chart.unit)}</title></rect>`,
          `<text x="${(bx + barW / 2).toFixed(1)}" y="${(by - 8).toFixed(1)}" text-anchor="middle" fill="#F8FAFC" font-family="system-ui,Arial,sans-serif" font-size="11" font-weight="600">${escapeXml(formatChartValue(pt.value, chart.unit))}</text>`,
          `<text x="${(bx + barW / 2).toFixed(1)}" y="${baseY + 20}" text-anchor="middle" fill="#CBD5E1" font-family="system-ui,Arial,sans-serif" font-size="11">${escapeXml(pt.label.slice(0, 14))}</text>`,
        );
      });
    }
  }

  parts.push("</svg>");
  return parts.join("\n");
}
