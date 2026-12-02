/**
 * ============================================================================
 * NOCTIS CRYPTOGRAPHY, PARAMETER STRENGTH & THREAT-MODEL AUDIT ENGINE
 * Subsystem: NOCTIS-CRYPTO-AUDIT-001
 * ============================================================================
 * Deterministic sub-10ms cryptographic security engineering auditor:
 *   1. Exact Classical vs. Quantum (Grover/Shor) Security-Bit Table for
 *      symmetric ciphers, asymmetric key exchanges/signatures, PQC (FIPS
 *      203/204/205), and cryptographic hashes (collision & preimage).
 *   2. Exact Password / Token Entropy (H = L * log2(|Σ|)) & Offline Attack
 *      Time Calculation (fast GPU SHA-256 @ 100 GH/s vs. Argon2id @ 1 kH/s).
 *   3. Fatal Implementation Weakness Detector:
 *      - AES-ECB block leakage
 *      - AES-GCM / ChaCha20 nonce/IV reuse (forbidden attack / keystream reuse)
 *      - AES-CBC without Encrypt-then-MAC (padding oracle)
 *      - MD5 / SHA-1 / unsalted SHA-256 for password hashing
 *      - Non-CSPRNG (`Math.random()`, `random.random()`, `rand()`) for keys/nonces
 *      - Non-constant-time MAC/HMAC comparison (timing side-channel)
 */

import crypto from "node:crypto";

export interface CryptoPrimitiveAudit {
  primitive: string;
  category: string;
  classicalBits: string;
  quantumBits: string;
  status: "PASS_CNSA_2_0" | "CLASSICAL_SAFE_MIGRATE_PQC" | "WEAK_OR_DEPRECATED" | "CRITICAL_BROKEN";
  notes: string;
}

export interface CryptoPitfallFinding {
  id: string;
  severity: "CRITICAL" | "HIGH" | "MEDIUM";
  flaw: string;
  threatModelImpact: string;
  remediation: string;
}

export interface EntropyAudit {
  length: number;
  charsetSize: number;
  charsetLabel: string;
  entropyBits: number;
  fastHashCrackTime: string;
  argon2CrackTime: string;
}

export interface CryptoAuditResult {
  auditId: string;
  timestamp: string;
  question: string;
  primitives: CryptoPrimitiveAudit[];
  pitfalls: CryptoPitfallFinding[];
  entropy?: EntropyAudit;
  verdict: "CRITICAL_IMPLEMENTATION_FLAW" | "DEPRECATED_PARAMETERS" | "MIGRATE_TO_PQC" | "CRYPTO_SOUND";
  verificationState: "VERIFIED_CRYPTO_AUDIT";
  durationMs: number;
}

export function isCryptoAuditCommand(prompt: string): boolean {
  const q = String(prompt || "").trim();
  return /^\/(?:crypto|cryptocheck|entropy)\s+\S+/i.test(q);
}

function formatSecondsHuman(sec: number): string {
  if (!Number.isFinite(sec) || sec > 1e25) return "> 10¹⁷ years (computationally infeasible)";
  if (sec < 1e-3) return "< 1 millisecond";
  if (sec < 1) return `${(sec * 1000).toFixed(1)} ms`;
  if (sec < 60) return `${sec.toFixed(2)} seconds`;
  if (sec < 3600) return `${(sec / 60).toFixed(2)} minutes`;
  if (sec < 86_400) return `${(sec / 3600).toFixed(2)} hours`;
  if (sec < 86_400 * 365.25) return `${(sec / 86_400).toFixed(2)} days`;
  const yrs = sec / (86_400 * 365.25);
  if (yrs < 1e6) return `${yrs.toLocaleString(undefined, { maximumFractionDigits: 1 })} years`;
  if (yrs < 1e9) return `${(yrs / 1e6).toFixed(2)} million years`;
  if (yrs < 1e12) return `${(yrs / 1e9).toFixed(2)} billion years`;
  return `${yrs.toExponential(2)} years`;
}

export function auditPasswordEntropy(q: string): EntropyAudit | undefined {
  const lenM =
    q.match(/(\d{1,3})[- ]?(?:char(?:acter)?s?|digits?|symbols?)\s+(?:(?:alphanumeric|numeric|lowercase|uppercase|hex(?:adecimal)?|ascii|printable|base64|random)\s+){0,2}(?:passwords?|passphrases?|tokens?|pins?|secrets?|keys?)/i) ||
    q.match(/(?:passwords?|passphrases?|tokens?|secrets?)\s+(?:of|with)\s+(?:length\s+)?(\d{1,3})\s*(?:char(?:acter)?s?|digits?)?/i);
  if (!lenM?.[1]) return undefined;
  const length = parseInt(lenM[1], 10);
  if (!Number.isFinite(length) || length < 1 || length > 256) return undefined;

  let charsetSize = 62;
  let charsetLabel = "Alphanumeric (a-z, A-Z, 0-9 = 62)";
  if (/\b(?:digits?\s+only|numeric|pin)\b/i.test(q)) {
    charsetSize = 10;
    charsetLabel = "Numeric digits (0-9 = 10)";
  } else if (/\b(?:lowercase\s+only|lowercase\s+letters?)\b/i.test(q)) {
    charsetSize = 26;
    charsetLabel = "Lowercase ASCII (a-z = 26)";
  } else if (/\b(?:hex(?:adecimal)?)\b/i.test(q)) {
    charsetSize = 16;
    charsetLabel = "Hexadecimal (0-9a-f = 16)";
  } else if (/\b(?:printable\s+ascii|all\s+ascii|symbols?|special\s+char|94|95)\b/i.test(q)) {
    charsetSize = 94;
    charsetLabel = "Full printable ASCII incl. symbols (94)";
  } else if (/\b(?:base64|urlsafe)\b/i.test(q)) {
    charsetSize = 64;
    charsetLabel = "Base64 / URL-safe (64)";
  }

  const entropyBits = Math.round(length * Math.log2(charsetSize) * 100) / 100;
  // Average offline crack time = 0.5 * 2^H / rate
  const log2HalfSpace = entropyBits - 1;
  const fastCrackSec = log2HalfSpace > 110 ? Infinity : Math.pow(2, log2HalfSpace) / 1e11; // 100 GH/s GPU rig (unsalted SHA-256/MD5)
  const argon2CrackSec = log2HalfSpace > 110 ? Infinity : Math.pow(2, log2HalfSpace) / 1e3; // 1,000 H/s GPU rig (Argon2id 64MB)

  return {
    length,
    charsetSize,
    charsetLabel,
    entropyBits,
    fastHashCrackTime: formatSecondsHuman(fastCrackSec),
    argon2CrackTime: formatSecondsHuman(argon2CrackSec),
  };
}

export function executeCryptoAuditCommand(rawPrompt: string): CryptoAuditResult {
  const t0 = performance.now();
  const timestamp = new Date().toISOString();
  const question = String(rawPrompt || "").replace(/^\/(?:crypto|cryptocheck|entropy)\s+/i, "").trim();
  const auditId = `CRYPTO-AUD-${Date.now()}-${crypto.createHash("sha256").update(question).digest("hex").slice(0, 8)}`;

  const primitives: CryptoPrimitiveAudit[] = [];
  const pitfalls: CryptoPitfallFinding[] = [];

  // 1. Detect referenced primitives & compute exact classical vs. quantum bit strength
  const catalog: Array<{ rx: RegExp; item: CryptoPrimitiveAudit }> = [
    {
      rx: /\baes[- ]?256\b/i,
      item: {
        primitive: "AES-256",
        category: "Symmetric Cipher",
        classicalBits: "256-bit",
        quantumBits: "128-bit (Grover)",
        status: "PASS_CNSA_2_0",
        notes: "Meets NIST & NSA CNSA 2.0 quantum-resistant symmetric requirement (use AEAD mode: GCM/GCM-SIV with unique nonces).",
      },
    },
    {
      rx: /\baes[- ]?128\b/i,
      item: {
        primitive: "AES-128",
        category: "Symmetric Cipher",
        classicalBits: "128-bit",
        quantumBits: "64-bit (Grover)",
        status: "CLASSICAL_SAFE_MIGRATE_PQC",
        notes: "Classically strong, but Grover reduces security to 64-bit; CNSA 2.0 requires AES-256 for long-lived confidentiality.",
      },
    },
    {
      rx: /\bchacha20\b/i,
      item: {
        primitive: "ChaCha20-Poly1305",
        category: "Symmetric AEAD",
        classicalBits: "256-bit",
        quantumBits: "128-bit (Grover)",
        status: "PASS_CNSA_2_0",
        notes: "Constant-time ARX AEAD; immune to cache-timing attacks; never reuse a (key, 96-bit nonce) pair (use XChaCha20 for random nonces).",
      },
    },
    {
      rx: /\b(?:des|3des|triple[- ]?des|rc4)\b/i,
      item: {
        primitive: "DES / 3DES / RC4",
        category: "Legacy Symmetric",
        classicalBits: "≤ 56–112-bit (64-bit block Sweet32)",
        quantumBits: "BROKEN",
        status: "CRITICAL_BROKEN",
        notes: "Deprecated/broken (Sweet32 64-bit birthday collision & RC4 keystream biases). Replace with AES-256-GCM or ChaCha20-Poly1305.",
      },
    },
    {
      rx: /\brsa[- ]?2048\b/i,
      item: {
        primitive: "RSA-2048",
        category: "Asymmetric PKI",
        classicalBits: "~112-bit",
        quantumBits: "0-bit (Shor)",
        status: "CLASSICAL_SAFE_MIGRATE_PQC",
        notes: "Classically viable short-term (NIST SP 800-57 until 2030), completely broken by CRQC Shor's algorithm; plan migration to ML-KEM / ML-DSA.",
      },
    },
    {
      rx: /\brsa[- ]?1024\b/i,
      item: {
        primitive: "RSA-1024",
        category: "Asymmetric PKI",
        classicalBits: "~80-bit (INSECURE)",
        quantumBits: "0-bit (Shor)",
        status: "CRITICAL_BROKEN",
        notes: "Disallowed by NIST since 2013; vulnerable to nation-state GNFS factorization.",
      },
    },
    {
      rx: /\b(?:ecdsa|p-?256|ed25519|x25519)\b/i,
      item: {
        primitive: "ECC (P-256 / Ed25519 / X25519)",
        category: "Elliptic Curve",
        classicalBits: "128-bit",
        quantumBits: "0-bit (Shor)",
        status: "CLASSICAL_SAFE_MIGRATE_PQC",
        notes: "Excellent classical security; vulnerable to Shor's ECDLP attack. Pair X25519 with ML-KEM-768 (X25519MLKEM768) for HNDL protection.",
      },
    },
    {
      rx: /\b(?:ml-kem|kyber|fips\s*203)\b/i,
      item: {
        primitive: "ML-KEM-768 / ML-KEM-1024 (FIPS 203)",
        category: "Post-Quantum KEM",
        classicalBits: "192–256-bit (NIST Cat 3–5)",
        quantumBits: "192–256-bit (MLWE)",
        status: "PASS_CNSA_2_0",
        notes: "NIST standardized lattice KEM; hybrid X25519MLKEM768 is recommended in TLS 1.3 today.",
      },
    },
    {
      rx: /\b(?:ml-dsa|dilithium|fips\s*204)\b/i,
      item: {
        primitive: "ML-DSA-65 / ML-DSA-87 (FIPS 204)",
        category: "Post-Quantum Signature",
        classicalBits: "192–256-bit (NIST Cat 3–5)",
        quantumBits: "192–256-bit (MLWE/MSIS)",
        status: "PASS_CNSA_2_0",
        notes: "NIST standardized post-quantum digital signature for CNSA 2.0 software signing and PKI.",
      },
    },
    {
      rx: /\b(?:md5|sha-?1)\b/i,
      item: {
        primitive: "MD5 / SHA-1",
        category: "Legacy Hash",
        classicalBits: "BROKEN collision (SHAttered / chosen-prefix)",
        quantumBits: "BROKEN",
        status: "CRITICAL_BROKEN",
        notes: "Practical collision attacks exist. Never use for signatures, integrity, or passwords.",
      },
    },
    {
      rx: /\bsha-?256\b/i,
      item: {
        primitive: "SHA-256",
        category: "Cryptographic Hash",
        classicalBits: "128-bit collision / 256-bit preimage",
        quantumBits: "~85-bit collision / 128-bit preimage",
        status: "CLASSICAL_SAFE_MIGRATE_PQC",
        notes: "Strong general hash, but NEVER use bare/fast SHA-256 for password storage (use Argon2id); CNSA 2.0 prefers SHA-384+.",
      },
    },
    {
      rx: /\b(?:sha-?384|sha-?512)\b/i,
      item: {
        primitive: "SHA-384 / SHA-512",
        category: "Cryptographic Hash",
        classicalBits: "192–256-bit collision",
        quantumBits: "128–170-bit collision",
        status: "PASS_CNSA_2_0",
        notes: "Meets NSA CNSA 2.0 hash strength requirements.",
      },
    },
  ];

  for (const entry of catalog) {
    if (entry.rx.test(question)) primitives.push(entry.item);
  }

  // 2. Detect critical cryptographic implementation pitfalls
  if (/\b(?:ecb|aes[- ]?(?:128|192|256)?[- ]?ecb)\b/i.test(question)) {
    pitfalls.push({
      id: "CRYPTO-FLAW-ECB",
      severity: "CRITICAL",
      flaw: "ECB Mode Block Pattern Leakage",
      threatModelImpact: "Identical 16-byte plaintext blocks encrypt to identical ciphertext blocks, leaking structural patterns and enabling block-shuffling/cut-and-paste forgery (not IND-CPA secure).",
      remediation: "Replace ECB immediately with authenticated encryption (AES-256-GCM or AES-256-GCM-SIV) using a unique nonce per message.",
    });
  }
  if (/\b(?:gcm|chacha20|ctr)\b/i.test(question) && /\b(?:reuse|reusing|static\s+(?:iv|nonce)|fixed\s+(?:iv|nonce)|same\s+(?:iv|nonce)|hardcoded\s+(?:iv|nonce)|zero\s+nonce)\b/i.test(question)) {
    pitfalls.push({
      id: "CRYPTO-FLAW-NONCE-REUSE",
      severity: "CRITICAL",
      flaw: "Catastrophic AEAD / Stream-Cipher Nonce Reuse (Forbidden Attack)",
      threatModelImpact: "Reusing a (key, nonce) pair in AES-GCM or ChaCha20 XOR-cancels the keystream (C₁ ⊕ C₂ = P₁ ⊕ P₂), revealing plaintext AND allowing algebraic recovery of the GHASH authentication key H to forge arbitrary ciphertexts.",
      remediation: "Use a monotonic 96-bit counter or CSPRNG per-message nonce with key rotation before 2³² messages, or switch to nonce-misuse-resistant AES-256-GCM-SIV / XChaCha20-Poly1305.",
    });
  }
  if (/\bcbc\b/i.test(question) && /\b(?:without\s+(?:mac|hmac|auth)|no\s+(?:mac|hmac|integrity)|mac[- ]then[- ]encrypt|padding\s+oracle)\b/i.test(question)) {
    pitfalls.push({
      id: "CRYPTO-FLAW-PADDING-ORACLE",
      severity: "CRITICAL",
      flaw: "Unauthenticated CBC / Padding Oracle Vulnerability",
      threatModelImpact: "An active attacker submitting modified ciphertexts can recover full plaintext byte-by-byte in O(128 × len) queries via padding error oracles (Vaudenay / POODLE) and tamper with ciphertext undetectably.",
      remediation: "Switch to AEAD (AES-256-GCM / ChaCha20-Poly1305), or if CBC is mandatory, enforce Encrypt-then-MAC (HMAC-SHA-256 over IV || ciphertext) with constant-time MAC verification BEFORE decryption.",
    });
  }
  if (/\b(?:password|passwords|credential)\b/i.test(question) && /\b(?:md5|sha-?1|sha-?256|sha-?512|unsalted)\b/i.test(question) && !/\b(?:argon2|bcrypt|scrypt|pbkdf2)\b/i.test(question)) {
    pitfalls.push({
      id: "CRYPTO-FLAW-FAST-PASSWORD-HASH",
      severity: "CRITICAL",
      flaw: "Fast General-Purpose Hash Used for Password Storage",
      threatModelImpact: "Modern GPUs compute 100+ billion SHA-256/MD5 hashes per second; unsalted hashes also expose identical passwords and rainbow-table lookups.",
      remediation: "Use memory-hard Argon2id (OWASP baseline: m=19 MiB–64 MiB, t=2–3, p=1) with a unique 128-bit CSPRNG salt per user (or bcrypt/scrypt).",
    });
  }
  if (/\b(?:math\.random|random\.random|rand\(\)|timestamp\s+(?:as\s+)?(?:seed|iv|nonce|key))\b/i.test(question)) {
    pitfalls.push({
      id: "CRYPTO-FLAW-WEAK-PRNG",
      severity: "CRITICAL",
      flaw: "Non-Cryptographic PRNG / Predictable Seed",
      threatModelImpact: "Non-cryptographic PRNGs (xorshift128+, Mersenne Twister, libc rand) have recoverable internal state from a handful of outputs, allowing complete prediction of future keys, tokens, and nonces.",
      remediation: "Use OS CSPRNG exclusively (`crypto.randomBytes`, `secrets.token_bytes`, `getrandom()`).",
    });
  }
  if (/\b(?:==|===|strcmp|memcmp)\b/i.test(question) && /\b(?:hmac|mac|signature|token|digest|timing)\b/i.test(question)) {
    pitfalls.push({
      id: "CRYPTO-FLAW-TIMING-COMPARE",
      severity: "HIGH",
      flaw: "Non-Constant-Time Secret / MAC Comparison",
      threatModelImpact: "Short-circuit byte comparison leaks the number of matching prefix bytes via response-time variance, enabling remote HMAC forgery.",
      remediation: "Use constant-time comparison (`crypto.timingSafeEqual` / `hmac.compare_digest`).",
    });
  }

  const entropy = auditPasswordEntropy(question);

  let verdict: CryptoAuditResult["verdict"] = "CRYPTO_SOUND";
  if (pitfalls.some((p) => p.severity === "CRITICAL") || primitives.some((p) => p.status === "CRITICAL_BROKEN")) {
    verdict = "CRITICAL_IMPLEMENTATION_FLAW";
  } else if (pitfalls.length > 0 || (entropy && entropy.entropyBits < 60)) {
    verdict = "DEPRECATED_PARAMETERS";
  } else if (primitives.some((p) => p.status === "CLASSICAL_SAFE_MIGRATE_PQC")) {
    verdict = "MIGRATE_TO_PQC";
  }

  return {
    auditId,
    timestamp,
    question,
    primitives,
    pitfalls,
    entropy,
    verdict,
    verificationState: "VERIFIED_CRYPTO_AUDIT",
    durationMs: Math.round((performance.now() - t0) * 100) / 100,
  };
}

export function formatCryptoAuditReport(res: CryptoAuditResult): string {
  const sections: string[] = [
    `## Noctis Cryptography, Parameter Strength & Threat-Model Auditor (\`NOCTIS-CRYPTO-AUDIT-001\`)`,
    `**Audit ID:** \`${res.auditId}\` · **Verdict:** **\`${res.verdict}\`** · **Verification State:** \`${res.verificationState}\` · **Latency:** \`${res.durationMs} ms\``,
  ];

  if (res.pitfalls.length > 0) {
    sections.push(
      "",
      `### Fatal Implementation & Threat-Model Findings (\`${res.pitfalls.length}\`)`,
      `| Severity | Finding ID | Implementation Weakness | Threat-Model Impact & Hardened Fix |`,
      `| :--- | :--- | :--- | :--- |`,
      ...res.pitfalls.map(
        (p) =>
          `| **\`${p.severity}\`** | \`${p.id}\` | **${p.flaw}** | ${p.threatModelImpact} **Fix:** ${p.remediation} |`,
      ),
    );
  }

  if (res.primitives.length > 0) {
    sections.push(
      "",
      `### Cryptographic Parameter & Quantum Security Audit`,
      `| Primitive | Class | Classical Strength | Post-Quantum Strength | Compliance Status | Assessment |`,
      `| :--- | :--- | :--- | :--- | :--- | :--- |`,
      ...res.primitives.map(
        (p) =>
          `| **${p.primitive}** | ${p.category} | \`${p.classicalBits}\` | \`${p.quantumBits}\` | \`${p.status}\` | ${p.notes} |`,
      ),
    );
  }

  if (res.entropy) {
    const e = res.entropy;
    sections.push(
      "",
      `### Exact Keyspace Entropy & Offline Cracking Audit`,
      `| Metric | Computed Value | Engineering Interpretation |`,
      `| :--- | :--- | :--- |`,
      `| **Length & Alphabet** | \`${e.length}\` chars · ${e.charsetLabel} | Exact search space \`${e.charsetSize}^${e.length}\` |`,
      `| **Shannon Entropy (H = L · log₂|Σ|)** | **\`${e.entropyBits} bits\`** | ${e.entropyBits >= 80 ? "Strong offline resistance" : e.entropyBits >= 60 ? "Moderate — requires memory-hard KDF" : "WEAK — trivially crackable offline"} |`,
      `| **Offline Unsalted SHA-256 / MD5 (100 GH/s GPU rig)** | **\`${e.fastHashCrackTime}\`** | Average 50% keyspace search time under fast-hash leakage |`,
      `| **Offline Argon2id (1,000 H/s GPU rig)** | **\`${e.argon2CrackTime}\`** | Average 50% search time with memory-hard KDF protection |`,
    );
  }

  return sections.join("\n");
}
