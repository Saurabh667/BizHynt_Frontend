import { Link } from "react-router-dom";
import SeoHead from "../../components/common/SeoHead";
import PublicPageLayout from "../../components/legal/PublicPageLayout";
import { getCanonicalUrl, SITE_CONFIG } from "../../config/siteConfig";

const TERMS_SECTIONS = [
  {
    id: "registration",
    title: "1. User Registration & Account Responsibilities",
    paragraphs: [
      "To access BizHynt workspace features, you must create or be provisioned an active account using accurate registration details (either through administrator-created credentials or verified Google Sign-In). You are responsible for safeguarding your login credentials, access tokens, and any activity performed under your account.",
      "Workspace administrators and Super Admins are responsible for managing team roles, user access, and permissions within their organization. Notify us promptly at " +
        SITE_CONFIG.supportEmail +
        " if you suspect unauthorized access or account compromise.",
    ],
  },
  {
    id: "acceptable-use",
    title: "2. Acceptable Platform Usage",
    paragraphs: [
      "You agree to use BizHynt strictly for lawful B2B lead discovery, prospect outreach, customer relationship management, and internal sales operations. You must comply with all applicable data-protection, anti-spam, telecommunications, and electronic communications laws when contacting leads stored in your workspace.",
      "You may not attempt to reverse engineer the platform, bypass authentication or rate limits, automate unauthorized scraping against BizHynt endpoints, tamper with Razorpay order verification, abuse coupon codes, or upload malicious files or unlawful content.",
    ],
  },
  {
    id: "lead-services",
    title: "3. Lead Discovery & Lead Management Services",
    paragraphs: [
      "BizHynt provides location- and category-based business discovery powered by Google Places API integrations, optional business website enrichment, lead import tools (CSV/Excel/API), sales pipeline tracking, team assignments, follow-up reminders, and customer conversion workflows.",
      "Third-party business listing information is provided for discovery and workflow support; BizHynt does not guarantee the ongoing completeness, commercial availability, or conversion outcome of any external business record.",
    ],
  },
  {
    id: "payments",
    title: "4. Credit Packages, Legacy Subscriptions & Payments",
    paragraphs: [
      "Newly registered accounts receive an initial one-time starter allocation of free Search Credits and Save Credits (with no automatic weekly reset). Additional capacity is offered through configurable one-time Pay-As-You-Go credit packages billed in Indian Rupees (INR) via Razorpay, without automatic recurring monthly deductions.",
      "Any legacy time-bound subscription cycle that remains active on an account continues until the end of its already-paid billing cycle unless suspended or terminated for policy violations. Promotional coupon codes, when offered, are subject to configured validity periods, usage limits, minimum purchase rules, and backend validation.",
      "All pricing, package credit quantities, and order totals are verified authoritatively by the BizHynt backend at checkout before creating a Razorpay payment order. Credits are granted only after verified payment confirmation or verified Razorpay webhook settlement.",
    ],
  },
  {
    id: "credits",
    title: "5. Credit Usage & Limitations",
    paragraphs: [
      "BizHynt maintains two separate, non-interchangeable credit categories: Search Credits and Save Credits. One Search Credit is deducted per intentional search execution (including searches that return zero results), while viewing previews, refreshing existing results, or experiencing failed infrastructure/API requests consumes zero credits.",
      "One Save Credit is deducted only when a unique business lead is successfully saved to your CRM workspace. Saving an already-saved duplicate lead, updating lead fields, changing pipeline status, or deleting a lead consumes zero Save Credits. Purchased credits remain available until consumed, whereas legacy cycle-based subscription credits apply only within their active billing cycle.",
    ],
  },
  {
    id: "suspension",
    title: "6. Account Suspension & Termination",
    paragraphs: [
      "BizHynt (operated by " +
        SITE_CONFIG.operator +
        ") reserves the right to suspend or deactivate accounts that violate these Terms, engage in fraudulent payment or chargeback activity, exceed fair operational boundaries abusively, or pose security risks to the service.",
      "Workspace Super Admins may also suspend or reactivate user accounts within their organization. Account suspension preserves historical financial and audit records as required for accounting and compliance.",
    ],
  },
  {
    id: "ip",
    title: "7. Intellectual Property",
    paragraphs: [
      "All BizHynt software code, interface designs, branding, logos, documentation, and underlying platform architecture remain the intellectual property of BizHynt and its operator, " +
        SITE_CONFIG.operator +
        ". You retain ownership of the first-party customer notes, uploaded documents, and proprietary business records you store in your workspace.",
    ],
  },
  {
    id: "liability",
    title: "8. Limitation of Liability",
    paragraphs: [
      "To the maximum extent permitted by applicable law, BizHynt is provided on an 'as is' and 'as available' basis. Neither BizHynt nor its operator shall be liable for indirect, incidental, consequential, or lost-profit damages arising from third-party API downtime (including Google Places or Razorpay outages), network interruptions, or business decisions made from discovered lead records.",
    ],
  },
  {
    id: "changes",
    title: "9. Changes to These Terms",
    paragraphs: [
      "We may update these Terms & Conditions periodically to reflect platform updates, monetization changes, or regulatory obligations. The updated effective date is shown at the top of this page, and continued use of BizHynt after updates constitutes acceptance of the revised Terms.",
    ],
  },
];

export default function TermsPage() {
  const canonical = getCanonicalUrl("/terms");
  return (
    <>
      <SeoHead
        title="Terms & Conditions"
        description="Read the BizHynt Terms & Conditions covering user accounts, lead discovery, Pay-As-You-Go Search and Save credits, Razorpay payments, and acceptable use."
        path="/terms"
        structuredData={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: "Terms & Conditions | BizHynt",
          url: canonical,
          description:
            "Terms and conditions governing use of the BizHynt SaaS lead discovery and CRM platform.",
        }}
      />

      <PublicPageLayout
        eyebrow="Legal"
        title="Terms & Conditions"
        subtitle="Please read these terms carefully before using BizHynt for business discovery, lead management, credit purchases, or CRM operations."
      >
        <div className="space-y-8">
          <div className="rounded-2xl border border-blue-100 bg-blue-50/50 p-5 text-sm leading-7 text-slate-700">
            By creating an account, purchasing credit packages, or accessing BizHynt (operated by{" "}
            <strong className="text-[#0B1528]">{SITE_CONFIG.operator}</strong>), you agree to be
            bound by these Terms &amp; Conditions, our{" "}
            <Link to="/privacy" className="font-semibold text-[#2563EB] hover:underline">
              Privacy Policy
            </Link>
            , and our{" "}
            <Link to="/refund-policy" className="font-semibold text-[#2563EB] hover:underline">
              Refund &amp; Cancellation Policy
            </Link>
            .
          </div>

          {TERMS_SECTIONS.map((section) => (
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
