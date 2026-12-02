/**
 * ============================================================================
 * NOCTIS LIVE DNS, SPF, DMARC, MX & CAA DOMAIN SECURITY AUDITOR
 * Subsystem: NOCTIS-DNS-EMAIL-001 (Engine #22)
 * ============================================================================
 * Queries real LIVE DNS-over-HTTPS (`https://cloudflare-dns.com/dns-query`)
 * for MX, TXT (SPF RFC 7208 10-lookup check & -all/~all/+all policy),
 * `_dmarc.<domain>` (p=reject/quarantine/none, rua=), and CAA records.
 * NEVER fabricates DNS records — reports `UNVERIFIED_DNS_OFFLINE` honestly if
 * live DNS-over-HTTPS is unreachable.
 */

import crypto from "node:crypto";

export interface DnsEmailSecurityResult {
  auditId: string;
  timestamp: string;
  domain: string;
  mxRecords: string[];
  spfRecord: string | null;
  spfAllPolicy: "HARDFAIL (-all)" | "SOFTFAIL (~all)" | "PASS_ALL (+all CRITICAL)" | "NEUTRAL (?all)" | "MISSING";
  spfLookupEstimate: number;
  dmarcRecord: string | null;
  dmarcPolicy: "reject" | "quarantine" | "none" | "MISSING";
  dmarcHasRua: boolean;
  caaRecords: string[];
  grade: "A+" | "A" | "B" | "C" | "D" | "F" | "UNVERIFIED";
  recommendations: string[];
  liveDnsSucceeded: boolean;
  dnsError?: string;
  verificationState: "VERIFIED_LIVE_DNS_DOH" | "UNVERIFIED_DNS_OFFLINE";
  durationMs: number;
}

export function isDnsEmailSecCommand(prompt: string): boolean {
  return /^\/(?:dns|spf|dmarc|mx|emailsec|domainsec)\s+\S+/i.test(String(prompt || "").trim());
}

export function extractAuditDomain(prompt: string): string | null {
  const m = prompt.match(/\b([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+)\b/gi);
  if (!m) return null;
  for (const cand of m) {
    const lower = cand.toLowerCase();
    // Skip IPv4 addresses, version strings like 4.17.20, filenames like package.json / requirements.txt
    if (/^\d+(?:\.\d+)+$/.test(lower)) continue;
    if (/\.(?:json|txt|ts|js|py|md|csv|png|pdf|sql|yaml|yml|toml|lock|xml|html|css|exe|sh)$/i.test(lower)) continue;
    if (/^(?:e\.g|i\.e|v\d+\.\d+)$/i.test(lower)) continue;
    return lower;
  }
  return null;
}

interface DohAnswer {
  name?: string;
  type?: number;
  data?: string;
}

async function queryCloudflareDoh(name: string, type: "MX" | "TXT" | "CAA"): Promise<string[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6_000);
  try {
    const res = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(name)}&type=${type}`, {
      headers: { accept: "application/dns-json" },
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`DoH HTTP ${res.status}`);
    const data = (await res.json()) as { Answer?: DohAnswer[] };
    return (data.Answer || [])
      .map((a) => String(a.data || "").replace(/^"|"$/g, "").replace(/"\s+"/g, "").trim())
      .filter(Boolean);
  } finally {
    clearTimeout(timer);
  }
}

export async function executeDnsEmailSecCommand(rawPrompt: string): Promise<DnsEmailSecurityResult | null> {
  const t0 = performance.now();
  const timestamp = new Date().toISOString();
  const question = String(rawPrompt || "").replace(/^\/(?:dns|spf|dmarc|mx|emailsec|domainsec)\s+/i, "").trim();
  const domain = extractAuditDomain(question);
  if (!domain) return null;

  const auditId = `DNS-SEC-${Date.now()}-${crypto.createHash("sha256").update(domain).digest("hex").slice(0, 8)}`;

  try {
    const [mxRecords, txtRecords, dmarcTxts, caaRecords] = await Promise.all([
      queryCloudflareDoh(domain, "MX"),
      queryCloudflareDoh(domain, "TXT"),
      queryCloudflareDoh(`_dmarc.${domain}`, "TXT"),
      queryCloudflareDoh(domain, "CAA"),
    ]);

    const spfRecord = txtRecords.find((t) => /^v=spf1\b/i.test(t)) || null;
    let spfAllPolicy: DnsEmailSecurityResult["spfAllPolicy"] = "MISSING";
    let spfLookupEstimate = 0;
    if (spfRecord) {
      if (/(?:^|\s)-all(?:\s|$)/i.test(spfRecord)) spfAllPolicy = "HARDFAIL (-all)";
      else if (/(?:^|\s)~all(?:\s|$)/i.test(spfRecord)) spfAllPolicy = "SOFTFAIL (~all)";
      else if (/(?:^|\s)\+all(?:\s|$)/i.test(spfRecord)) spfAllPolicy = "PASS_ALL (+all CRITICAL)";
      else if (/(?:^|\s)\?all(?:\s|$)/i.test(spfRecord)) spfAllPolicy = "NEUTRAL (?all)";
      // Count RFC 7208 DNS-lookup mechanisms: include:, a, mx, ptr, exists:, redirect=
      const lookups = spfRecord.match(/(?:^|\s)(?:include:|redirect=|exists:|a(?:[:/]|$|\s)|mx(?:[:/]|$|\s)|ptr\b)/gi);
      spfLookupEstimate = lookups ? lookups.length : 0;
    }

    const dmarcRecord = dmarcTxts.find((t) => /^v=DMARC1\b/i.test(t)) || null;
    let dmarcPolicy: DnsEmailSecurityResult["dmarcPolicy"] = "MISSING";
    let dmarcHasRua = false;
    if (dmarcRecord) {
      const pM = dmarcRecord.match(/\bp\s*=\s*(reject|quarantine|none)\b/i);
      if (pM?.[1]) dmarcPolicy = pM[1].toLowerCase() as DnsEmailSecurityResult["dmarcPolicy"];
      dmarcHasRua = /\brua\s*=\s*mailto:/i.test(dmarcRecord);
    }

    const recommendations: string[] = [];
    let score = 0;
    if (spfRecord) {
      score += 25;
      if (spfAllPolicy === "HARDFAIL (-all)") score += 15;
      else if (spfAllPolicy === "SOFTFAIL (~all)") {
        score += 10;
        recommendations.push("Tighten SPF from `~all` (SoftFail) to `-all` (HardFail) once all legitimate senders are verified.");
      } else if (spfAllPolicy === "PASS_ALL (+all CRITICAL)") {
        score -= 25;
        recommendations.push("CRITICAL: Remove `+all` in SPF immediately — it authorizes ANY IP on the internet to spoof this domain.");
      }
      if (spfLookupEstimate > 10) {
        recommendations.push(`RFC 7208 PermError risk: SPF uses ~${spfLookupEstimate} DNS lookups (limit is 10). Flatten includes.`);
      }
    } else {
      recommendations.push("Publish a `v=spf1 ... -all` TXT record to restrict authorized sending IPs.");
    }

    if (dmarcRecord) {
      score += 20;
      if (dmarcPolicy === "reject") score += 25;
      else if (dmarcPolicy === "quarantine") {
        score += 15;
        recommendations.push("Advance DMARC policy from `p=quarantine` to `p=reject` for full spoofing protection.");
      } else {
        recommendations.push("DMARC is in monitoring-only mode (`p=none`); move to `p=quarantine` then `p=reject`.");
      }
      if (!dmarcHasRua) recommendations.push("Add `rua=mailto:...` to DMARC so you receive daily aggregate authentication reports.");
    } else {
      recommendations.push(`Publish \`_dmarc.${domain}\` TXT record starting with \`v=DMARC1; p=quarantine; rua=mailto:dmarc@${domain}\`.`);
    }

    if (caaRecords.length > 0) score += 15;
    else recommendations.push("Publish DNS CAA records to restrict which Certificate Authorities may issue TLS certificates for this domain.");

    const grade: DnsEmailSecurityResult["grade"] =
      score >= 95 ? "A+" : score >= 85 ? "A" : score >= 70 ? "B" : score >= 50 ? "C" : score >= 30 ? "D" : "F";

    return {
      auditId,
      timestamp,
      domain,
      mxRecords,
      spfRecord,
      spfAllPolicy,
      spfLookupEstimate,
      dmarcRecord,
      dmarcPolicy,
      dmarcHasRua,
      caaRecords,
      grade,
      recommendations,
      liveDnsSucceeded: true,
      verificationState: "VERIFIED_LIVE_DNS_DOH",
      durationMs: Math.round((performance.now() - t0) * 100) / 100,
    };
  } catch (err) {
    return {
      auditId,
      timestamp,
      domain,
      mxRecords: [],
      spfRecord: null,
      spfAllPolicy: "MISSING",
      spfLookupEstimate: 0,
      dmarcRecord: null,
      dmarcPolicy: "MISSING",
      dmarcHasRua: false,
      caaRecords: [],
      grade: "UNVERIFIED",
      recommendations: [],
      liveDnsSucceeded: false,
      dnsError: err instanceof Error ? err.message : String(err),
      verificationState: "UNVERIFIED_DNS_OFFLINE",
      durationMs: Math.round((performance.now() - t0) * 100) / 100,
    };
  }
}

export function formatDnsEmailSecReport(res: DnsEmailSecurityResult): string {
  const sections: string[] = [
    `## Noctis Live DNS, SPF, DMARC & CAA Security Auditor (\`NOCTIS-DNS-EMAIL-001\`)`,
    `**Audit ID:** \`${res.auditId}\` · **Domain:** \`${res.domain}\` · **Grade:** **\`${res.grade}\`** · **Source:** \`Cloudflare DoH (Live)\` · **Verification State:** \`${res.verificationState}\` · **Latency:** \`${res.durationMs} ms\``,
  ];

  if (!res.liveDnsSucceeded) {
    sections.push(
      "",
      `> **Honest Offline Notice (\`UNVERIFIED_DNS_OFFLINE\`):** Could not reach live DNS-over-HTTPS for \`${res.domain}\` (${res.dnsError || "network unavailable"}). Zero DNS records fabricated.`,
    );
    return sections.join("\n");
  }

  sections.push(
    "",
    `### Live Authoritative DNS Security Posture`,
    `| Control | Status | Observed Live Record / Detail |`,
    `| :--- | :--- | :--- |`,
    `| **SPF (RFC 7208)** | **\`${res.spfAllPolicy}\`** (\`${res.spfLookupEstimate}/10\` lookups) | \`${res.spfRecord ? res.spfRecord.slice(0, 140).replace(/\|/g, "/") : "NONE FOUND"}\` |`,
    `| **DMARC (RFC 7489)** | **\`p=${res.dmarcPolicy}\`** (\`rua=${res.dmarcHasRua ? "YES" : "NO"}\`) | \`${res.dmarcRecord ? res.dmarcRecord.slice(0, 140).replace(/\|/g, "/") : "NONE FOUND"}\` |`,
    `| **CAA (RFC 8659)** | **\`${res.caaRecords.length > 0 ? `ENFORCED (${res.caaRecords.length})` : "MISSING"}\`** | \`${res.caaRecords.length > 0 ? res.caaRecords.slice(0, 3).join("; ") : "Any CA can issue certs"}\` |`,
    `| **MX Mail Exchangers** | \`${res.mxRecords.length} record(s)\` | \`${res.mxRecords.length > 0 ? res.mxRecords.slice(0, 3).join("; ") : "No MX records"}\` |`,
  );

  if (res.recommendations.length > 0) {
    sections.push("", `### Actionable Remediation`, ...res.recommendations.map((r) => `- ${r}`));
  } else {
    sections.push("", `> **Hardened Domain Posture:** SPF, DMARC enforcement, and CAA certificate-authority locks are all active.`);
  }

  return sections.join("\n");
}
