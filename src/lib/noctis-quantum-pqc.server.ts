/**
 * ============================================================================
 * NOCTIS LIVE QUANTUM ENCRYPTION, PQC TLS AUDITOR & BB84 QKD SIMULATOR
 * Subsystem: NOCTIS-QUANTUM-PQC-002
 * ============================================================================
 * 1. Live HTTPS / TLS 1.3 Post-Quantum Handshake Auditor (`tls.connect` with
 *    SSRF protection): inspects negotiated protocol, cipher, ephemeral key
 *    exchange (`X25519MLKEM768` vs classical `X25519`/`P-256`), X.509 cert key
 *    type/bits, expiry, CNSA 2.0 score, and hybrid migration config.
 * 2. Deterministic BB84 QKD Quantum Channel & Eavesdropper (Eve) Physics
 *    Simulator: computes sifted key length, observed QBER, binary Shannon
 *    entropy h2(Q), Shor-Preskill secret key rate r = max(0, 1 - 2*h2(Q)),
 *    11% abort threshold, AND emits a live interactive HTML5/SVG BB84 simulator
 *    rendered inline via Noctis Live Web Page Preview.
 * 3. NIST FIPS 203 (ML-KEM) / FIPS 204 (ML-DSA) / FIPS 205 (SLH-DSA) sizing &
 *    Mosca HNDL exposure audit bridging `noctis-pqc-shield.ts` and
 *    `noctis-cryptography-pqc-engine.ts`.
 */

import tls from "node:tls";
import net from "node:net";
import crypto from "node:crypto";
import { evaluatePqcMigration } from "./noctis-pqc-shield.ts";
import { evaluateMlKemLatticeSecurity } from "./noctis-cryptography-pqc-engine.ts";

export interface LiveTlsPqcAuditResult {
  ok: boolean;
  hostname: string;
  port: number;
  latencyMs: number;
  protocol: string;
  cipherName: string;
  ephemeralKeyType: string;
  ephemeralKeyName: string;
  ephemeralKeySize: number;
  pqcHybridNegotiated: boolean;
  certSubject: string;
  certIssuer: string;
  certKeyType: string;
  certKeyBits: number;
  certValidTo: string;
  certDaysRemaining: number | null;
  quantumReadinessScore: number;
  verdict: "PQC_HYBRID_ACTIVE" | "TLS13_CLASSICAL_HNDL_EXPOSED" | "LEGACY_TLS_HIGH_RISK" | "CONNECTION_FAILED";
  error?: string;
}

export interface Bb84SimulationResult {
  photonsSent: number;
  eveInterceptRatePct: number;
  siftedBits: number;
  bitErrors: number;
  observedQberPct: number;
  theoreticalQberPct: number;
  shannonEntropyH2: number;
  shorPreskillKeyRate: number;
  estimatedSecureKeyBits: number;
  eavesdropperDetected: boolean;
  verdict: "CHANNEL_SECURE_DISTILLABLE" | "EAVESDROPPER_DETECTED_ABORT";
}

export function isQuantumPqcCommand(prompt: string): boolean {
  const q = String(prompt || "").trim();
  if (!q) return false;
  if (/^\/(?:pqc|qkd|quantum)\b/i.test(q)) return true;
  if (
    /\b(?:bb84\s+(?:qkd\s+)?(?:simulat\w*|eavesdropper|demo)|audit\s+(?:pqc|post[- ]quantum|quantum)\s+(?:tls|https|cert)\s+(?:on|for)\s+[a-z0-9.-]+\.[a-z]{2,}|check\s+(?:pqc|post[- ]quantum|ml-kem)\s+tls\s+(?:on|for)\s+[a-z0-9.-]+\.[a-z]{2,})\b/i.test(
      q,
    )
  ) {
    return true;
  }
  return false;
}

function isSafePublicHostname(host: string): boolean {
  const clean = host.trim().toLowerCase().replace(/\.$/, "");
  if (!clean || clean.length > 253) return false;
  if (!/^[a-z0-9.-]+$/.test(clean) || !clean.includes(".")) return false;
  if (
    clean === "localhost" ||
    clean.endsWith(".local") ||
    clean.endsWith(".internal") ||
    clean.endsWith(".localhost") ||
    clean === "metadata.google.internal"
  ) {
    return false;
  }
  if (net.isIP(clean)) {
    // Reject all raw IP literals to prevent private/RFC1918/metadata SSRF
    return false;
  }
  return true;
}

export function extractTargetHostname(prompt: string): string | null {
  const urlMatch = prompt.match(/https?:\/\/([a-z0-9.-]+\.[a-z]{2,})/i);
  if (urlMatch?.[1] && isSafePublicHostname(urlMatch[1])) return urlMatch[1].toLowerCase();

  const hostMatch = prompt.match(/\b(?:audit|check(?:\s+if)?|scan|inspect|test|probe|on|for|is|does)\s+([a-z0-9-]+(?:\.[a-z0-9-]+)+)\b/i);
  if (hostMatch?.[1] && isSafePublicHostname(hostMatch[1])) {
    const candidate = hostMatch[1].toLowerCase();
    if (!/\.(?:py|ts|js|json|csv|pdf|docx|html|svg|png|txt)$/i.test(candidate)) {
      return candidate;
    }
  }

  // Fallback: any standalone public domain token in the prompt (e.g. "cloudflare.com", "www.dstrike.app")
  const anyDomainMatch = prompt.match(/\b([a-z0-9-]{2,}(?:\.[a-z0-9-]+)*\.(?:com|org|net|app|io|dev|gov|edu|ai|co|uk|de|cloud))\b/i);
  if (anyDomainMatch?.[1] && isSafePublicHostname(anyDomainMatch[1])) {
    return anyDomainMatch[1].toLowerCase();
  }

  // Bare `/pqc example.com`
  const bareMatch = prompt.trim().match(/^\/(?:pqc|quantum)\s+([a-z0-9-]+(?:\.[a-z0-9-]+)+)$/i);
  if (bareMatch?.[1] && isSafePublicHostname(bareMatch[1])) {
    return bareMatch[1].toLowerCase();
  }
  return null;
}

export async function auditLiveTlsPqc(rawHostname: string): Promise<LiveTlsPqcAuditResult> {
  const hostname = rawHostname.trim().toLowerCase().replace(/^https?:\/\//, "").split("/")[0]!.split(":")[0]!;
  const t0 = performance.now();

  if (!isSafePublicHostname(hostname)) {
    return {
      ok: false,
      hostname,
      port: 443,
      latencyMs: 0,
      protocol: "N/A",
      cipherName: "N/A",
      ephemeralKeyType: "N/A",
      ephemeralKeyName: "N/A",
      ephemeralKeySize: 0,
      pqcHybridNegotiated: false,
      certSubject: "N/A",
      certIssuer: "N/A",
      certKeyType: "N/A",
      certKeyBits: 0,
      certValidTo: "N/A",
      certDaysRemaining: null,
      quantumReadinessScore: 0,
      verdict: "CONNECTION_FAILED",
      error: "Blocked by SSRF policy: only public DNS hostnames are allowed.",
    };
  }

  const probe = (ecdhCurve?: string) =>
    new Promise<LiveTlsPqcAuditResult>((resolve, reject) => {
      const socket = tls.connect(
        {
          host: hostname,
          port: 443,
          servername: hostname,
          rejectUnauthorized: false,
          ...(ecdhCurve ? { ecdhCurve } : {}),
        },
        () => {
          try {
            const protocol = socket.getProtocol() || "Unknown";
            const cipher = socket.getCipher();
            const eph = (socket.getEphemeralKeyInfo() || {}) as {
              type?: string;
              name?: string;
              size?: number;
            };
            const cert = socket.getPeerCertificate(true);
            const rawCert = cert?.raw;

            let certKeyType = "Unknown";
            let certKeyBits = cert?.bits || 0;
            if (rawCert && Buffer.isBuffer(rawCert)) {
              try {
                const x509 = new crypto.X509Certificate(rawCert);
                const pk = x509.publicKey;
                certKeyType = pk.asymmetricKeyType?.toUpperCase() || "Unknown";
                const details = pk.asymmetricKeyDetails || {};
                if (details.modulusLength) certKeyBits = details.modulusLength;
                else if (details.namedCurve) {
                  certKeyType = `ECDSA (${details.namedCurve})`;
                  certKeyBits = /384/.test(details.namedCurve) ? 384 : /521/.test(details.namedCurve) ? 521 : 256;
                }
              } catch {
                /* fallback to peer cert fields */
              }
            }

            const validTo = cert?.valid_to || "Unknown";
            let certDaysRemaining: number | null = null;
            if (cert?.valid_to) {
              const expMs = Date.parse(cert.valid_to);
              if (Number.isFinite(expMs)) {
                certDaysRemaining = Math.round((expMs - Date.now()) / 86_400_000);
              }
            }

            const ephName = eph.name || eph.type || "Unknown";
            const pqcHybridNegotiated = /mlkem|kyber|x25519mlkem768|secp256r1mlkem768/i.test(
              `${ephName} ${cipher?.name || ""}`,
            );

            let score = 20;
            if (protocol === "TLSv1.3") score += 35;
            else if (protocol === "TLSv1.2") score += 15;
            if (/AES_256_GCM|CHACHA20_POLY1305/i.test(cipher?.name || "")) score += 15;
            if (pqcHybridNegotiated) score += 30;
            else if (/X25519|P-256|P-384/i.test(ephName)) score += 5;
            if (certDaysRemaining !== null && certDaysRemaining > 14) score += 5;
            score = Math.min(100, score);

            const verdict: LiveTlsPqcAuditResult["verdict"] = pqcHybridNegotiated
              ? "PQC_HYBRID_ACTIVE"
              : protocol === "TLSv1.3"
                ? "TLS13_CLASSICAL_HNDL_EXPOSED"
                : "LEGACY_TLS_HIGH_RISK";

            socket.end();
            resolve({
              ok: true,
              hostname,
              port: 443,
              latencyMs: Math.round((performance.now() - t0) * 100) / 100,
              protocol,
              cipherName: cipher?.name || "Unknown",
              ephemeralKeyType: eph.type || "Unknown",
              ephemeralKeyName: ephName,
              ephemeralKeySize: eph.size || 0,
              pqcHybridNegotiated,
              certSubject: cert?.subject?.CN || hostname,
              certIssuer: cert?.issuer?.O || cert?.issuer?.CN || "Unknown",
              certKeyType,
              certKeyBits,
              certValidTo: validTo,
              certDaysRemaining,
              quantumReadinessScore: score,
              verdict,
            });
          } catch (err) {
            socket.destroy();
            reject(err);
          }
        },
      );
      socket.setTimeout(6000, () => {
        socket.destroy();
        reject(new Error("TLS handshake timed out after 6000ms"));
      });
      socket.on("error", (err) => {
        socket.destroy();
        reject(err);
      });
    });

  try {
    return await probe("X25519MLKEM768:X25519:P-256:P-384");
  } catch {
    try {
      return await probe(undefined);
    } catch (err) {
      return {
        ok: false,
        hostname,
        port: 443,
        latencyMs: Math.round((performance.now() - t0) * 100) / 100,
        protocol: "N/A",
        cipherName: "N/A",
        ephemeralKeyType: "N/A",
        ephemeralKeyName: "N/A",
        ephemeralKeySize: 0,
        pqcHybridNegotiated: false,
        certSubject: "N/A",
        certIssuer: "N/A",
        certKeyType: "N/A",
        certKeyBits: 0,
        certValidTo: "N/A",
        certDaysRemaining: null,
        quantumReadinessScore: 0,
        verdict: "CONNECTION_FAILED",
        error: err instanceof Error ? err.message : String(err),
      };
    }
  }
}

export function binaryEntropyH2(p: number): number {
  if (p <= 0 || p >= 1) return 0;
  return -(p * Math.log2(p) + (1 - p) * Math.log2(1 - p));
}

/**
 * Deterministic PRNG BB84 Quantum Key Distribution simulation (seeded so runs
 * are reproducible and exact). Models Alice's random bit/basis prep, Eve's
 * intercept-resend attack at `eveInterceptRatePct`, and Bob's measurement.
 */
export function runBb84Simulation(photonsSent = 2048, eveInterceptRatePct = 50): Bb84SimulationResult {
  const n = Math.max(64, Math.min(20_000, Math.round(photonsSent)));
  const eveProb = Math.max(0, Math.min(1, eveInterceptRatePct / 100));

  // Deterministic LCG seeded by parameters
  let seed = (n * 2654435761 + Math.round(eveProb * 10000) * 1597334677) >>> 0;
  const rand = () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  let siftedBits = 0;
  let bitErrors = 0;

  for (let i = 0; i < n; i++) {
    const aliceBit = rand() < 0.5 ? 0 : 1;
    const aliceBasis = rand() < 0.5 ? 0 : 1; // 0 = Rectilinear (+), 1 = Diagonal (x)
    const bobBasis = rand() < 0.5 ? 0 : 1;

    let transmittedBit = aliceBit;
    let transmittedBasis = aliceBasis;

    if (rand() < eveProb) {
      const eveBasis = rand() < 0.5 ? 0 : 1;
      if (eveBasis !== aliceBasis) {
        // Wrong-basis measurement collapses state randomly
        transmittedBit = rand() < 0.5 ? 0 : 1;
        transmittedBasis = eveBasis;
      }
    }

    if (aliceBasis === bobBasis) {
      siftedBits++;
      const bobBit =
        transmittedBasis === bobBasis ? transmittedBit : rand() < 0.5 ? 0 : 1;
      if (bobBit !== aliceBit) bitErrors++;
    }
  }

  const qber = siftedBits > 0 ? bitErrors / siftedBits : 0;
  const h2 = binaryEntropyH2(qber);
  const shorPreskillRate = Math.max(0, 1 - 2 * h2);
  const eavesdropperDetected = qber >= 0.11;

  return {
    photonsSent: n,
    eveInterceptRatePct: Math.round(eveProb * 1000) / 10,
    siftedBits,
    bitErrors,
    observedQberPct: Math.round(qber * 10000) / 100,
    theoreticalQberPct: Math.round(0.25 * eveProb * 10000) / 100,
    shannonEntropyH2: Math.round(h2 * 10000) / 10000,
    shorPreskillKeyRate: Math.round(shorPreskillRate * 10000) / 10000,
    estimatedSecureKeyBits: eavesdropperDetected ? 0 : Math.floor(siftedBits * shorPreskillRate),
    eavesdropperDetected,
    verdict: eavesdropperDetected ? "EAVESDROPPER_DETECTED_ABORT" : "CHANNEL_SECURE_DISTILLABLE",
  };
}

function buildInteractiveBb84Html(initialEvePct: number, initialPhotons: number): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Noctis BB84 QKD Eavesdropper Simulator</title>
<style>
  :root { --bg:#090f1d; --card:#111a2e; --border:#1f2d4a; --text:#e2e8f0; --muted:#94a3b8; --teal:#2dd4bf; --gold:#e4b86a; --red:#f43f5e; --green:#10b981; }
  * { box-sizing:border-box; }
  body { margin:0; padding:18px; font-family:system-ui,-apple-system,sans-serif; background:var(--bg); color:var(--text); }
  .wrap { max-width:900px; margin:0 auto; display:grid; gap:14px; }
  .header { display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:10px; background:var(--card); border:1px solid var(--border); border-radius:14px; padding:14px 18px; }
  .badge { padding:4px 10px; border-radius:999px; font-size:12px; font-weight:700; }
  .safe { background:rgba(16,185,129,.15); color:var(--green); border:1px solid rgba(16,185,129,.4); }
  .abort { background:rgba(244,63,94,.18); color:var(--red); border:1px solid rgba(244,63,94,.45); }
  .controls { display:grid; grid-template-columns:repeat(auto-fit,minmax(220px,1fr)); gap:12px; background:var(--card); border:1px solid var(--border); border-radius:14px; padding:14px 18px; }
  label { display:block; font-size:12px; color:var(--muted); margin-bottom:6px; font-weight:600; }
  input[type=range] { width:100%; accent-color:var(--gold); }
  button { background:var(--gold); color:#181207; border:0; border-radius:10px; padding:9px 14px; font-weight:700; cursor:pointer; font-size:12px; }
  .kpis { display:grid; grid-template-columns:repeat(auto-fit,minmax(160px,1fr)); gap:10px; }
  .kpi { background:var(--card); border:1px solid var(--border); border-radius:12px; padding:12px 14px; }
  .kpi .lbl { font-size:11px; color:var(--muted); text-transform:uppercase; letter-spacing:.06em; }
  .kpi .val { font-size:22px; font-weight:800; margin-top:4px; }
  .panel { background:var(--card); border:1px solid var(--border); border-radius:14px; padding:14px 18px; }
  svg { width:100%; height:auto; display:block; }
</style>
</head>
<body>
<div class="wrap">
  <div class="header">
    <div>
      <div style="font-size:16px;font-weight:800;">Noctis BB84 Quantum Key Distribution Simulator</div>
      <div style="font-size:12px;color:var(--muted);">Real-time photon polarization (+ / &times;) &amp; Eve intercept-resend QBER detector</div>
    </div>
    <span id="statusBadge" class="badge safe">CHANNEL SECURE</span>
  </div>

  <div class="controls">
    <div>
      <label>Eve Interception Rate: <strong id="eveLbl" style="color:var(--gold)">${initialEvePct}%</strong></label>
      <input id="eveRange" type="range" min="0" max="100" step="5" value="${initialEvePct}">
    </div>
    <div>
      <label>Photons Sent (N): <strong id="nLbl" style="color:var(--teal)">${initialPhotons}</strong></label>
      <input id="nRange" type="range" min="128" max="4096" step="128" value="${initialPhotons}">
    </div>
    <div style="display:flex;align-items:flex-end;gap:8px;">
      <button id="runBtn" type="button">Transmit New Photon Burst</button>
    </div>
  </div>

  <div class="kpis">
    <div class="kpi"><div class="lbl">Observed QBER</div><div id="kQber" class="val">0.0%</div></div>
    <div class="kpi"><div class="lbl">Shor-Preskill Rate</div><div id="kRate" class="val" style="color:var(--teal)">1.000</div></div>
    <div class="kpi"><div class="lbl">Sifted Key Bits</div><div id="kSift" class="val">0</div></div>
    <div class="kpi"><div class="lbl">Distillable Secure Bits</div><div id="kSec" class="val" style="color:var(--gold)">0</div></div>
  </div>

  <div class="panel">
    <div style="font-size:12px;font-weight:700;margin-bottom:8px;color:var(--muted);">LIVE PHOTON CHANNEL SAMPLE (FIRST 24 SIFTED PHOTONS &middot; RED = EVE-INDUCED BIT ERROR)</div>
    <svg id="channelSvg" viewBox="0 0 840 165"></svg>
  </div>
</div>
<script>
(function(){
  const eveEl = document.getElementById('eveRange');
  const nEl = document.getElementById('nRange');
  const eveLbl = document.getElementById('eveLbl');
  const nLbl = document.getElementById('nLbl');
  const badge = document.getElementById('statusBadge');
  const svg = document.getElementById('channelSvg');

  function h2(p){ if(p<=0||p>=1) return 0; return -(p*Math.log2(p)+(1-p)*Math.log2(1-p)); }

  function simulate(){
    const eveP = Number(eveEl.value)/100;
    const N = Number(nEl.value);
    eveLbl.textContent = eveEl.value + '%';
    nLbl.textContent = N;
    let sifted=0, errs=0, sample=[];
    for(let i=0;i<N;i++){
      const aBit = Math.random()<0.5?0:1;
      const aBas = Math.random()<0.5?0:1;
      const bBas = Math.random()<0.5?0:1;
      let tBit=aBit, tBas=aBas, tapped=false;
      if(Math.random()<eveP){
        tapped=true;
        const eBas=Math.random()<0.5?0:1;
        if(eBas!==aBas){ tBit=Math.random()<0.5?0:1; tBas=eBas; }
      }
      if(aBas===bBas){
        sifted++;
        const bBit = tBas===bBas ? tBit : (Math.random()<0.5?0:1);
        const err = bBit!==aBit;
        if(err) errs++;
        if(sample.length<24) sample.push({aBit,bBit,basis:aBas?'×':'+',tapped,err});
      }
    }
    const q = sifted>0 ? errs/sifted : 0;
    const rate = Math.max(0, 1 - 2*h2(q));
    const abort = q >= 0.11;
    document.getElementById('kQber').textContent = (q*100).toFixed(2) + '%';
    document.getElementById('kQber').style.color = abort ? '#f43f5e' : '#10b981';
    document.getElementById('kRate').textContent = rate.toFixed(3);
    document.getElementById('kSift').textContent = sifted;
    document.getElementById('kSec').textContent = abort ? '0 (ABORT)' : Math.floor(sifted*rate);
    badge.className = 'badge ' + (abort ? 'abort' : 'safe');
    badge.textContent = abort ? 'EAVESDROPPER DETECTED (QBER >= 11% — ABORT)' : 'CHANNEL SECURE (DISTILLABLE KEY)';

    let out = '<rect x="0" y="0" width="840" height="165" rx="10" fill="#0b1324"/>';
    out += '<line x1="20" y1="60" x2="820" y2="60" stroke="#1e293b" stroke-width="2" stroke-dasharray="6 4"/>';
    sample.forEach((s, idx) => {
      const x = 35 + idx * 33;
      const col = s.err ? '#f43f5e' : (s.tapped ? '#e4b86a' : '#2dd4bf');
      out += '<circle cx="'+x+'" cy="60" r="11" fill="'+col+'" fill-opacity="0.2" stroke="'+col+'" stroke-width="2"/>';
      out += '<text x="'+x+'" y="64" text-anchor="middle" fill="'+col+'" font-size="11" font-weight="700">'+s.basis+'</text>';
      out += '<text x="'+x+'" y="28" text-anchor="middle" fill="#94a3b8" font-size="10">A:'+s.aBit+'</text>';
      out += '<text x="'+x+'" y="95" text-anchor="middle" fill="'+(s.err?'#f43f5e':'#cbd5e1')+'" font-size="10">B:'+s.bBit+'</text>';
    });
    const barW = Math.min(760, Math.round((q/0.30)*760));
    const threshX = 40 + Math.round((0.11/0.30)*760);
    out += '<text x="40" y="126" fill="#94a3b8" font-size="11">QBER Meter (0% to 30% · Red line = 11.0% Shor-Preskill Abort Threshold)</text>';
    out += '<rect x="40" y="134" width="760" height="14" rx="7" fill="#1e293b"/>';
    out += '<rect x="40" y="134" width="'+barW+'" height="14" rx="7" fill="'+(abort?'#f43f5e':'#10b981')+'"/>';
    out += '<line x1="'+threshX+'" y1="129" x2="'+threshX+'" y2="153" stroke="#f43f5e" stroke-width="2.5"/>';
    svg.innerHTML = out;
  }

  eveEl.addEventListener('input', simulate);
  nEl.addEventListener('input', simulate);
  document.getElementById('runBtn').addEventListener('click', simulate);
  simulate();
})();
</script>
</body>
</html>`;
}

export async function executeQuantumPqcCommand(prompt: string): Promise<string> {
  const clean = String(prompt || "").trim();
  const wantsBb84 = /\b(?:bb84|qkd|eavesdropper|photon|qber|shor[- ]preskill)\b/i.test(clean);
  const host = extractTargetHostname(clean);

  // Mode 1: Live HTTPS TLS / Post-Quantum Handshake Audit
  if (host) {
    const audit = await auditLiveTlsPqc(host);
    const mosca = evaluatePqcMigration({ assetId: "asset-tls-ingress", dataRetentionYears: 10, migrationDurationYears: 3 });

    return [
      `## Noctis Live Post-Quantum TLS & CNSA 2.0 Audit (\`NOCTIS-QUANTUM-PQC-002\`)`,
      `**Target Host:** \`https://${audit.hostname}:443\` · **Handshake Latency:** \`${audit.latencyMs} ms\` · **Verdict:** **\`${audit.verdict}\`** · **Quantum Readiness Score:** **\`${audit.quantumReadinessScore}/100\`**`,
      "",
      audit.ok
        ? [
            `| Live Handshake Field | Observed Production Value | Quantum Security Assessment |`,
            `| :--- | :--- | :--- |`,
            `| **TLS Protocol** | \`${audit.protocol}\` | ${audit.protocol === "TLSv1.3" ? "PASS (Required baseline for hybrid PQC)" : "UPGRADE REQUIRED (TLS 1.3 mandatory for ML-KEM)"} |`,
            `| **Cipher Suite** | \`${audit.cipherName}\` | ${/AES_256|CHACHA20/i.test(audit.cipherName) ? "Grover-resistant 256-bit symmetric key (128-bit quantum security)" : "128-bit symmetric key (64-bit post-Grover) — prefer AES-256-GCM or CHACHA20-POLY1305 for CNSA 2.0"} |`,
            `| **Ephemeral Key Exchange** | \`${audit.ephemeralKeyName}\` (${audit.ephemeralKeySize || "n/a"} bits) | ${audit.pqcHybridNegotiated ? "**HYBRID PQC ACTIVE (ML-KEM Protected)**" : "**CLASSICAL ONLY — Exposed to Harvest-Now-Decrypt-Later (HNDL)**"} |`,
            `| **Leaf X.509 Certificate** | \`${audit.certSubject}\` (Issuer: ${audit.certIssuer}) | Key: \`${audit.certKeyType}\` (${audit.certKeyBits} bits) · Expires: ${audit.certValidTo} (${audit.certDaysRemaining ?? "?"} days left) |`,
            `| **Mosca HNDL Horizon** | Shelf-life 10y + Migration 3y = **13y** | Exposure Gap: **${mosca.exposureGapYears > 0 ? `+${mosca.exposureGapYears} yrs active HNDL risk` : "Within safe window"}** |`,
          ].join("\n")
        : `> **Live TLS Handshake Error:** ${audit.error || "Could not complete TLS handshake."}`,
      "",
      `### Recommended Production Hybrid PQC Config (\`X25519MLKEM768\`)`,
      "```nginx",
      "ssl_protocols TLSv1.3;",
      "ssl_ecdh_curve X25519MLKEM768:X25519:prime256v1;",
      "ssl_conf_command Groups X25519MLKEM768:X25519;",
      "```",
      "",
      `**Standards Referenced:** NIST FIPS 203 (ML-KEM-768) · NIST FIPS 204 (ML-DSA-65) · NSA CNSA 2.0 (2025/2030/2033 Transition Milestones)`,
    ].join("\n");
  }

  // Mode 2: Deterministic BB84 QKD Physics Simulation + Live Interactive HTML/SVG Simulator
  if (wantsBb84) {
    const eveMatch = clean.match(/(\d{1,3})\s*%|\beve\s*(?:=|at|rate)?\s*(\d{1,3})/i);
    const nMatch = clean.match(/(\d{3,5})\s*photons?/i);
    const evePct = eveMatch ? Math.min(100, parseInt(eveMatch[1] || eveMatch[2] || "50", 10)) : 50;
    const photons = nMatch ? parseInt(nMatch[1]!, 10) : 2048;

    const sim = runBb84Simulation(photons, evePct);
    const html = buildInteractiveBb84Html(Math.round(sim.eveInterceptRatePct), sim.photonsSent);

    return [
      `## Noctis BB84 Quantum Key Distribution & Eavesdropper Audit (\`NOCTIS-QUANTUM-PQC-002\`)`,
      `**Photons Transmitted:** \`${sim.photonsSent}\` · **Eve Interception Rate:** \`${sim.eveInterceptRatePct}%\` · **Observed QBER:** **\`${sim.observedQberPct}%\`** · **Verdict:** **\`${sim.verdict}\`**`,
      "",
      `| Quantum Channel Invariant | Computed Value | Physics Basis |`,
      `| :--- | :--- | :--- |`,
      `| **Sifted Key Bits (Basis Match)** | \`${sim.siftedBits}\` / \`${sim.photonsSent}\` | Expected ~50% matching Rectilinear (+) / Diagonal (×) bases |`,
      `| **Observed QBER** | **\`${sim.observedQberPct}%\`** (\`${sim.bitErrors}\` errors) | Theoretical intercept-resend QBER ≈ \`0.25 × Eve% = ${sim.theoreticalQberPct}%\` |`,
      `| **Binary Shannon Entropy h₂(Q)** | \`${sim.shannonEntropyH2}\` bits | Information leaked to eavesdropper |`,
      `| **Shor-Preskill Secret Key Rate** | **\`${sim.shorPreskillKeyRate}\`** | r = max(0, 1 − 2·h₂(Q)) (drops to \`0\` at \`QBER >= 11.0%\`) |`,
      `| **Distillable Secure Key Bits** | **\`${sim.estimatedSecureKeyBits}\` bits** | ${sim.eavesdropperDetected ? "**ABORTED** — channel compromised above 11% threshold" : "Safe for error correction + privacy amplification"} |`,
      "",
      `### Interactive BB84 Quantum Channel Simulator`,
      `Adjust **Eve's Interception Rate (0%–100%)** and **Photon Count** live below to watch the QBER cross the **11.0% Shor-Preskill abort boundary**:`,
      "",
      "```html",
      html,
      "```",
    ].join("\n");
  }

  // Mode 3: Comprehensive NIST FIPS 203/204/205 Reference + Mosca HNDL Audit
  const mlkem768 = evaluateMlKemLatticeSecurity({
    parameterSet: "ML-KEM-768",
    claimedClassicalSecurityBits: 192,
    claimedQuantumSecurityBits: 175,
    ciphertextSizeBytes: 1088,
    publicKeySizeBytes: 1184,
  });
  const mosca = evaluatePqcMigration({ assetId: "asset-tls-ingress", dataRetentionYears: 10, migrationDurationYears: 3 });

  return [
    `## Noctis Quantum Encryption & NIST PQC Command Desk (\`NOCTIS-QUANTUM-PQC-002\`)`,
    `**Engine Verification:** \`${mlkem768.status}\` (${mlkem768.cryptoMetrics.fipsCompliance}) · **Mosca HNDL Gap:** \`${mosca.exposureGapYears > 0 ? `+${mosca.exposureGapYears} yrs` : "Safe"}\``,
    "",
    `### Finalized NIST Post-Quantum Standards (Byte Sizes & Security Categories)`,
    `| Standard | Parameter Set | NIST Level | Public Key | Ciphertext / Signature | Primary Role |`,
    `| :--- | :--- | :---: | :---: | :---: | :--- |`,
    `| **FIPS 203** | \`ML-KEM-512\` | Level 1 (AES-128) | \`800 B\` | \`768 B\` | Lightweight KEM |`,
    `| **FIPS 203** | **\`ML-KEM-768\`** *(Recommended)* | Level 3 (AES-192) | \`1,184 B\` | \`1,088 B\` | Hybrid TLS (\`X25519MLKEM768\`) |`,
    `| **FIPS 203** | \`ML-KEM-1024\` | Level 5 (AES-256) | \`1,568 B\` | \`1,568 B\` | CNSA 2.0 National Security |`,
    `| **FIPS 204** | \`ML-DSA-65\` *(Dilithium)* | Level 3 | \`1,952 B\` | \`3,309 B\` | Code & X.509 Signatures |`,
    `| **FIPS 204** | \`ML-DSA-87\` | Level 5 | \`2,592 B\` | \`4,627 B\` | CNSA 2.0 Root CA / Firmware |`,
    `| **FIPS 205** | \`SLH-DSA-128s\` *(SPHINCS+)* | Level 1 | \`32 B\` | \`7,856 B\` | Stateless Hash-Based Backup |`,
    "",
    `### Try Live Quantum Tools Right Now`,
    `- **Audit any real website's TLS & PQC readiness:** \`/pqc audit cloudflare.com\` or \`/pqc audit dstrike.app\``,
    `- **Launch the live interactive BB84 QKD Eavesdropper Simulator:** \`/pqc bb84 simulator eve 40%\``,
    `- **Full multi-agent QKD vs ML-KEM executive briefing:** \`/agent Compare QKD vs NIST ML-KEM (FIPS 203) enterprise migration cost and latency in 2026\``,
  ].join("\n");
}
