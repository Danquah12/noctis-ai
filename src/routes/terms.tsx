import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Building2, FileText, Scale, ShieldAlert } from "lucide-react";

export const Route = createFileRoute("/terms")({
  head: () => ({ meta: [{ title: "Terms of Service · Noctis AI by Expedite Consults LLC" }] }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <main className="min-h-dvh bg-[#0a0f12] px-6 py-10 text-zinc-200">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/noctis"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-zinc-200 hover:bg-white/10"
          >
            <ArrowLeft className="size-3.5" />
            Back to Noctis
          </Link>
          <div className="flex items-center gap-3 text-xs">
            <Link to="/pricing" className="text-emerald-300 hover:underline">
              Plans & Pricing
            </Link>
            <Link to="/privacy" className="text-zinc-400 hover:text-white hover:underline">
              Privacy Policy
            </Link>
          </div>
        </div>

        <header className="space-y-2 rounded-2xl border border-blue-400/25 bg-[#10181c] p-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-blue-500/15 px-3 py-1 text-xs font-semibold text-blue-300">
            <Scale className="size-3.5" />
            Terms of Service & Decision-Support Disclosures
          </div>
          <h1 className="text-2xl font-bold text-white">Noctis AI Terms of Service</h1>
          <p className="text-sm text-zinc-400">
            Effective December 11, 2026 · Operated by{" "}
            <strong className="text-zinc-200">Expedite Consults LLC</strong>{" "}
            at{" "}
            <span className="text-zinc-200">dstrike.app</span>
          </p>
        </header>

        <section className="space-y-4 rounded-2xl border border-white/10 bg-[#10181c] p-6 text-sm leading-relaxed">
          <div className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-black/25 p-4">
            <Building2 className="mt-0.5 size-4 shrink-0 text-blue-300" />
            <div>
              <h2 className="font-semibold text-white">1. Operating Entity</h2>
              <p className="mt-1 text-zinc-300">
                Noctis AI and associated workspaces at{" "}
                <strong>dstrike.app</strong>{" "}
                are owned and operated by{" "}
                <strong>Expedite Consults LLC</strong>{" "}
                (“Company,” “we,” or “us”). These Terms govern your use of our web platform, document generation studio, APIs, and paid subscriptions.
              </p>
            </div>
          </div>

          <div className="space-y-2 rounded-xl border border-amber-500/25 bg-amber-950/15 p-4">
            <div className="flex items-center gap-2 font-semibold text-amber-200">
              <ShieldAlert className="size-4 shrink-0" />
              <h2>2. Important Decision-Support & Non-Substitution Boundaries</h2>
            </div>
            <ul className="list-disc space-y-1.5 pl-5 text-xs text-zinc-300">
              <li>
                <strong>Cybersecurity, RMF & Compliance:</strong>{" "}
                Automated CVSS scoring, NIST SP 800-53/53A/207 checks, POA&M trackers, and SSP/briefing drafts are technical engineering aids.{" "}
                <strong>Expedite Consults LLC is not a FedRAMP 3PAO or federal Authorizing Official</strong>; platform outputs do not constitute a government Authorization to Operate (ATO) or FedRAMP authorization.
              </li>
              <li>
                <strong>Legal Intelligence:</strong>{" "}
                Legal research, IRAC/CREAC structuring, and contract checklists are informational software tools only —{" "}
                <strong>not legal advice and do not establish an attorney-client relationship</strong>. Consult a licensed attorney in the relevant jurisdiction before relying on legal filings.
              </li>
              <li>
                <strong>Clinical & Biomedical Modules:</strong>{" "}
                Clinical calculation tools are strictly educational reference aids —{" "}
                <strong>not medical diagnosis, prescriptions, or an FDA-cleared medical device</strong>. Always obtain evaluation from a licensed clinician.
              </li>
              <li>
                <strong>Financial & Quantitative Models:</strong>{" "}
                DCF, Black-Scholes, NPV/IRR, and tax/payroll spreadsheets are analytical tools —{" "}
                <strong>not registered investment advisor (RIA), fiduciary, tax, or accounting advice</strong>.
              </li>
              <li>
                <strong>Biblical & Theological Study Tools:</strong>{" "}
                Public-domain scriptural retrieval (KJV/ASV/WEB), Strong's lexical aids, and comparative tradition notes distinguish verifiable source texts from theological interpretation.
              </li>
            </ul>
          </div>

          <div className="space-y-1.5">
            <h2 className="text-base font-semibold text-white">3. Subscriptions, Billing, Usage Quotas & Cancellation</h2>
            <p className="text-zinc-300">
              Paid plans (Ministry Studio, Verified Artifact Studio, RMF & Enterprise Desk) are billed monthly or annually via{" "}
              <strong>Stripe</strong>{" "}
              in the name of{" "}
              <strong>Expedite Consults LLC</strong>. You may cancel anytime through the Stripe Customer Portal; cancellation stops future renewals immediately while preserving access through the end of your paid billing period. Usage exceeding plan limits or abusive automated scraping may be rate-limited or paused cleanly.
            </p>
          </div>

          <div className="space-y-1.5">
            <h2 className="text-base font-semibold text-white">4. Customer Data Ownership & Zero Silent Training</h2>
            <p className="text-zinc-300">
              You retain ownership of documents, code, spreadsheets, and prompts you submit and the artifacts generated for your account. We do not sell customer data or silently train shared public foundation models on private tenant documents. Tenant API keys are stored using irreversible SHA-256 cryptographic hashes.
            </p>
          </div>

          <div className="space-y-1.5">
            <h2 className="text-base font-semibold text-white">5. Acceptable Use & Safety Policy</h2>
            <p className="text-zinc-300">
              Noctis security and engineering tools are strictly for defensive verification, authorized remediation, education, and software quality assurance. Generating weaponized malware, ransomware payloads, keyloggers, unauthorized exploitation scripts, or fabricating audit logs/compliance attestations is prohibited.
            </p>
          </div>

          <div className="space-y-1.5">
            <h2 className="text-base font-semibold text-white">6. Disclaimer of Warranties & Limitation of Liability</h2>
            <p className="text-zinc-300">
              To the maximum extent permitted by applicable law, the service is provided “as is” and “as available” without warranties of uninterrupted availability or suitability for an unreviewed regulated submission. In no event shall Expedite Consults LLC's aggregate liability exceed the fees paid by you to Expedite Consults LLC in the preceding twelve (12) months (or $100 USD if on a free tier).
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4 text-xs text-zinc-400">
            <span className="inline-flex items-center gap-1.5">
              <FileText className="size-3.5 text-zinc-400" />
              Billing & legal inquiries:{" "}
              <a href="mailto:hello@dstrike.app" className="text-blue-300 underline">
                hello@dstrike.app
              </a>
            </span>
            <span>© {new Date().getUTCFullYear()} Expedite Consults LLC</span>
          </div>
        </section>
      </div>
    </main>
  );
}
