/**
 * ============================================================================
 * NOCTIS LIVE SBOM, DEPENDENCY & CVE VULNERABILITY AUDITOR
 * Subsystem: NOCTIS-SBOM-CVE-001 (Engine #15)
 * ============================================================================
 * Parses pasted `package.json`, `requirements.txt`, or inline `pkg@version`
 * dependency lists and queries the live OSV.dev vulnerability database
 * (`https://api.osv.dev/v1/querybatch`) to return REAL verified CVE/GHSA IDs
 * and patched versions — NEVER fabricates CVE IDs when offline!
 */

import crypto from "node:crypto";

export interface ParsedDependency {
  ecosystem: "npm" | "PyPI";
  name: string;
  version: string;
}

export interface VerifiedVulnHit {
  ecosystem: "npm" | "PyPI";
  packageName: string;
  version: string;
  vulnIds: string[];
  summary: string;
  fixedVersions: string[];
}

export interface SbomCveAuditResult {
  auditId: string;
  timestamp: string;
  question: string;
  parsedDependencies: ParsedDependency[];
  findings: VerifiedVulnHit[];
  cleanPackages: ParsedDependency[];
  liveApiSucceeded: boolean;
  apiError?: string;
  verificationState: "VERIFIED_LIVE_OSV_CVE" | "UNVERIFIED_OSV_OFFLINE";
  durationMs: number;
}

export function isSbomCveCommand(prompt: string): boolean {
  return /^\/(?:sbom|cve|deps|auditdeps)\s+\S+/i.test(String(prompt || "").trim());
}

export function extractDependenciesFromPrompt(prompt: string): ParsedDependency[] {
  const deps: ParsedDependency[] = [];
  const seen = new Set<string>();
  const add = (ecosystem: "npm" | "PyPI", name: string, version: string) => {
    const cleanName = name.trim();
    const cleanVer = version.trim().replace(/^[\^~>=<v]+/, "");
    if (!cleanName || !/^\d+\.\d+(?:\.\d+)?(?:[-+a-zA-Z0-9.]*)?$/.test(cleanVer)) return;
    const key = `${ecosystem}:${cleanName.toLowerCase()}@${cleanVer}`;
    if (seen.has(key)) return;
    seen.add(key);
    deps.push({ ecosystem, name: cleanName, version: cleanVer });
  };

  // 1. Try JSON package.json dependencies block
  const jsonBlocks = prompt.match(/\{[\s\S]*?"(?:dependencies|devDependencies)"[\s\S]*?\}/g) || [];
  for (const blk of jsonBlocks) {
    try {
      const obj = JSON.parse(blk) as Record<string, unknown>;
      for (const sec of ["dependencies", "devDependencies"]) {
        const map = obj[sec];
        if (map && typeof map === "object") {
          for (const [k, v] of Object.entries(map as Record<string, unknown>)) {
            if (typeof v === "string") add("npm", k, v);
          }
        }
      }
    } catch {
      /* fall through to line regex */
    }
  }

  // 2. Quoted JSON pairs: "lodash": "4.17.20"
  for (const m of prompt.matchAll(/"(@?[a-zA-Z0-9._/-]+)"\s*:\s*"[\^~]?(\d+\.\d+\.\d+(?:[-a-zA-Z0-9.]*)?)"/g)) {
    add("npm", m[1]!, m[2]!);
  }

  // 3. Python requirements.txt style: django==3.2.1, requests==2.25.0
  for (const m of prompt.matchAll(/\b([a-zA-Z][a-zA-Z0-9._-]{1,40})\s*==\s*(\d+\.\d+(?:\.\d+)?)\b/g)) {
    add("PyPI", m[1]!, m[2]!);
  }

  // 4. Inline "lodash@4.17.20" or "lodash 4.17.20"
  const pyHint = /\b(?:pypi|python|pip|requirements\.txt|django|flask|fastapi|requests|urllib3|pillow|numpy|cryptography)\b/i.test(prompt);
  for (const m of prompt.matchAll(/\b(@?[a-zA-Z][a-zA-Z0-9._/-]{1,40})(?:@|\s+v?)(\d+\.\d+\.\d+)\b/g)) {
    const name = m[1]!;
    if (/^(?:node|python|tls|http|ssl|version|cve|nist|fips|sp|rev)$/i.test(name)) continue;
    const isPyPkg = /^(?:django|flask|fastapi|requests|urllib3|pillow|cryptography|pyyaml|jinja2|werkzeug|aiohttp)$/i.test(name);
    add(isPyPkg || pyHint ? "PyPI" : "npm", name, m[2]!);
  }

  return deps.slice(0, 20);
}

export async function executeSbomCveCommand(rawPrompt: string): Promise<SbomCveAuditResult | null> {
  const t0 = performance.now();
  const timestamp = new Date().toISOString();
  const question = String(rawPrompt || "").replace(/^\/(?:sbom|cve|deps|auditdeps)\s+/i, "").trim();
  const auditId = `SBOM-CVE-${Date.now()}-${crypto.createHash("sha256").update(question).digest("hex").slice(0, 8)}`;

  const parsedDependencies = extractDependenciesFromPrompt(question);
  if (parsedDependencies.length === 0) return null;

  const findings: VerifiedVulnHit[] = [];
  const cleanPackages: ParsedDependency[] = [];
  let liveApiSucceeded = false;
  let apiError: string | undefined;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8_000);
    const batchRes = await fetch("https://api.osv.dev/v1/querybatch", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        queries: parsedDependencies.map((d) => ({
          version: d.version,
          package: { name: d.name, ecosystem: d.ecosystem },
        })),
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!batchRes.ok) {
      throw new Error(`OSV API returned HTTP ${batchRes.status}`);
    }

    const data = (await batchRes.json()) as {
      results?: Array<{ vulns?: Array<{ id: string; modified?: string }> }>;
    };
    liveApiSucceeded = true;

    const batchResults = data.results || [];
    for (let i = 0; i < parsedDependencies.length; i++) {
      const dep = parsedDependencies[i]!;
      const vulns = batchResults[i]?.vulns || [];
      if (vulns.length === 0) {
        cleanPackages.push(dep);
        continue;
      }

      // Fetch detail for the first vulnerability to extract real CVE alias & fixed version
      const topIds = vulns.slice(0, 5).map((v) => v.id);
      let summary = `${vulns.length} known OSV advisories affect ${dep.name}@${dep.version}`;
      const fixedVersions: string[] = [];
      try {
        const detRes = await fetch(`https://api.osv.dev/v1/vulns/${encodeURIComponent(topIds[0]!)}`, {
          signal: AbortSignal.timeout(3_500),
        });
        if (detRes.ok) {
          const det = (await detRes.json()) as {
            summary?: string;
            aliases?: string[];
            affected?: Array<{ ranges?: Array<{ events?: Array<{ fixed?: string }> }> }>;
          };
          if (det.summary) summary = det.summary.slice(0, 160);
          for (const alias of det.aliases || []) {
            if (/^CVE-/i.test(alias) && !topIds.includes(alias)) topIds.unshift(alias);
          }
          for (const aff of det.affected || []) {
            for (const rng of aff.ranges || []) {
              for (const ev of rng.events || []) {
                if (ev.fixed && !fixedVersions.includes(ev.fixed)) fixedVersions.push(ev.fixed);
              }
            }
          }
        }
      } catch {
        /* summary fallback stays accurate */
      }

      findings.push({
        ecosystem: dep.ecosystem,
        packageName: dep.name,
        version: dep.version,
        vulnIds: topIds.slice(0, 4),
        summary,
        fixedVersions: fixedVersions.slice(0, 3),
      });
    }
  } catch (err) {
    apiError = err instanceof Error ? err.message : String(err);
  }

  return {
    auditId,
    timestamp,
    question,
    parsedDependencies,
    findings,
    cleanPackages,
    liveApiSucceeded,
    apiError,
    verificationState: liveApiSucceeded ? "VERIFIED_LIVE_OSV_CVE" : "UNVERIFIED_OSV_OFFLINE",
    durationMs: Math.round((performance.now() - t0) * 100) / 100,
  };
}

export function formatSbomCveReport(res: SbomCveAuditResult): string {
  const sections: string[] = [
    `## Noctis Live SBOM & CVE Vulnerability Auditor (\`NOCTIS-SBOM-CVE-001\`)`,
    `**Audit ID:** \`${res.auditId}\` · **Source:** \`api.osv.dev (Live)\` · **Verification State:** \`${res.verificationState}\` · **Packages Scanned:** \`${res.parsedDependencies.length}\` · **Vulnerable:** \`${res.findings.length}\` · **Latency:** \`${res.durationMs} ms\``,
  ];

  if (!res.liveApiSucceeded) {
    sections.push(
      "",
      `> **Honest Offline Notice (\`UNVERIFIED_OSV_OFFLINE\`):** Could not reach live \`api.osv.dev\` (${res.apiError || "network unavailable"}). Parsed \`${res.parsedDependencies.length}\` dependencies without fabricating any CVE IDs.`,
    );
    return sections.join("\n");
  }

  if (res.findings.length > 0) {
    sections.push(
      "",
      `### Verified Vulnerable Dependencies (\`${res.findings.length}\`)`,
      `| Package | Version | Ecosystem | Verified CVE / GHSA IDs | Fixed Version(s) | Advisory Summary |`,
      `| :--- | :--- | :--- | :--- | :--- | :--- |`,
      ...res.findings.map(
        (f) =>
          `| **\`${f.packageName}\`** | \`${f.version}\` | \`${f.ecosystem}\` | \`${f.vulnIds.join(", ")}\` | **\`${f.fixedVersions.length > 0 ? f.fixedVersions.join(", ") : "Upgrade latest"}\`** | ${f.summary.replace(/\|/g, "/")} |`,
      ),
    );

    const npmUp = res.findings.filter((f) => f.ecosystem === "npm").map((f) => `${f.packageName}@latest`);
    const pyUp = res.findings.filter((f) => f.ecosystem === "PyPI").map((f) => `${f.packageName}`);
    const cmds: string[] = [];
    if (npmUp.length > 0) cmds.push(`npm install ${npmUp.join(" ")}`);
    if (pyUp.length > 0) cmds.push(`pip install --upgrade ${pyUp.join(" ")}`);
    if (cmds.length > 0) {
      sections.push("", `### Exact Remediation Commands`, "```bash", ...cmds, "```");
    }
  }

  if (res.cleanPackages.length > 0) {
    sections.push(
      "",
      `### Clean Dependencies (0 Known OSV Advisories)`,
      res.cleanPackages.map((c) => `- \`${c.name}@${c.version}\` (\`${c.ecosystem}\`) — \`NO_KNOWN_OSV_VULNS\``).join("\n"),
    );
  }

  return sections.join("\n");
}
