import { Link } from "react-router-dom";
import SeoHead from "../../components/common/SeoHead";
import PublicPageLayout from "../../components/legal/PublicPageLayout";
import { getCanonicalUrl, SITE_CONFIG } from "../../config/siteConfig";

const PRIVACY_SECTIONS = [
  {
    id: "information-collected",
    title: "1. Information Collected from Users",
    paragraphs: [
      "When you register or are added to BizHynt, we collect essential account details including your name, email address, company name, user role, and—when using Google Sign-In—your verified Google subject identifier (sub) and verified profile email.",
      "When you use the platform, we also store the business leads, contact notes, follow-up reminders, team assignments, audit logs, credit transaction ledger entries, and optional document files you intentionally upload or save into your workspace.",
    ],
  },
  {
    id: "business-data",
    title: "2. Account, Search & Business Data Processing",
    paragraphs: [
      "BizHynt processes user and CRM records strictly to authenticate sessions, enforce role-based access control, track Search and Save credit balances atomically, manage lead assignments, and display analytics within your organization.",
      "Search queries submitted through Lead Discovery are forwarded to Google Places API (New) to return matching business results, and operational metadata (endpoint type, query summary, result count, HTTP status) is logged for usage accounting and error diagnostics.",
    ],
  },
  {
    id: "cookies-storage",
    title: "3. Cookies, Local Storage & Session Tokens",
    paragraphs: [
      "BizHynt uses JWT Bearer authentication stored in browser local storage (`leadflow_token`) to maintain authenticated API sessions and support UI theme preferences. We do not sell browsing profiles or run third-party advertising trackers inside the application.",
      "Google Identity Services scripts may set or read browser storage strictly as needed to render and verify Google Sign-In when you choose that authentication option.",
    ],
  },
  {
    id: "third-parties",
    title: "4. Third-Party Services & Payment Processors",
    paragraphs: [
      "To deliver core platform functionality, BizHynt integrates with trusted infrastructure and service providers, including Razorpay (for INR payment order creation, Checkout processing, payment verification, and webhook notifications), Google Identity Services & Google Places API (for sign-in and business discovery), and Amazon S3 (for optional document/contract storage).",
      "BizHynt does not collect or store raw credit card numbers, CVV codes, netbanking passwords, or UPI PINs on its own servers. Payment instrument details are processed directly by Razorpay under Razorpay's security and privacy terms; BizHynt retains only order IDs, payment IDs, verification flags, amounts, coupon metadata, and payment status.",
    ],
  },
  {
    id: "security",
    title: "5. Data Security",
    paragraphs: [
      "We apply industry-standard security controls including bcrypt password hashing, signed HS256 JWT authentication, TLS/SSL encryption in transit for client API calls and database connections, HMAC-SHA256 verification of Razorpay payment signatures and webhooks, atomic database transactions for credit updates, and AES-GCM encryption for Social Media Vault credential records.",
      "While we take reasonable technical and organizational steps to safeguard data, no internet-based system can guarantee absolute security.",
    ],
  },
  {
    id: "retention-deletion",
    title: "6. Data Retention & Deletion Requests",
    paragraphs: [
      "Account records, saved CRM leads, and workspace files are retained for as long as your account remains active or as required to provide the service. Financial ledger entries, Razorpay payment references, coupon redemptions, and security audit logs may be retained as required for accounting, fraud prevention, and dispute resolution.",
      "You may request correction, export, or deletion of your personal account data by emailing " +
        SITE_CONFIG.supportEmail +
        " from your registered email address.",
    ],
  },
  {
    id: "rights",
    title: "7. Your Privacy Rights",
    paragraphs: [
      "Depending on applicable law, you may request access to the personal information held about you, request correction of inaccurate account details, object to or restrict certain processing, or request deletion/deactivation of your account where legal or financial retention obligations do not require preservation.",
    ],
  },
  {
    id: "contact",
    title: "8. Privacy Contact Information",
    paragraphs: [
      "For privacy questions, data access inquiries, or deletion requests, please contact the platform operator, " +
        SITE_CONFIG.operator +
        ", at " +
        SITE_CONFIG.supportEmail +
        ".",
    ],
  },
];

export default function PrivacyPage() {
  const canonical = getCanonicalUrl("/privacy");
  return (
    <>
      <SeoHead
        title="Privacy Policy"
        description="Learn how BizHynt collects, stores, secures, and processes account information, CRM leads, Google Sign-In credentials, and Razorpay payment metadata."
        path="/privacy"
        structuredData={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: "Privacy Policy | BizHynt",
          url: canonical,
          description: "Privacy Policy for the BizHynt B2B lead discovery and CRM platform.",
        }}
      />

      <PublicPageLayout
        eyebrow="Legal"
        title="Privacy Policy"
        subtitle="How BizHynt collects, uses, protects, and retains account, workspace, and payment information."
      >
        <div className="space-y-8">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-sm leading-7 text-slate-700">
            This Privacy Policy describes data practices for <strong className="text-[#0B1528]">BizHynt</strong>,
            operated by <strong className="text-[#0B1528]">{SITE_CONFIG.operator}</strong>. For
            terms governing service usage and refunds, see our{" "}
            <Link to="/terms" className="font-semibold text-[#2563EB] hover:underline">
              Terms &amp; Conditions
            </Link>{" "}
            and{" "}
            <Link to="/refund-policy" className="font-semibold text-[#2563EB] hover:underline">
              Refund &amp; Cancellation Policy
            </Link>
            .
          </div>

          {PRIVACY_SECTIONS.map((section) => (
            <section
              key={section.id}
              id={section.id}
              className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-8"
            >
              <h2 className="text-xl font-bold text-[#0B1528] sm:text-2xl">
                {section.title}
              </h2>
              <div className="mt-4 space-y-4 text-sm leading-7 text-slate-600 sm:text-base sm:leading-8">
                {section.paragraphs.map((text, idx) => (
                  <p key={idx}>{text}</p>
                ))}
              </div>
            </section>
          ))}
        </div>
      </PublicPageLayout>
    </>
  );
}
