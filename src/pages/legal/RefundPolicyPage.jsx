import { Link } from "react-router-dom";
import SeoHead from "../../components/common/SeoHead";
import PublicPageLayout from "../../components/legal/PublicPageLayout";
import { getCanonicalUrl, SITE_CONFIG } from "../../config/siteConfig";

const REFUND_SECTIONS = [
  {
    id: "pricing-model",
    title: "1. Pay-As-You-Go Credit Model & Cancellation",
    paragraphs: [
      "BizHynt operates primarily on a Pay-As-You-Go one-time credit package model (such as Starter, Growth, and Business credit packs) plus a one-time free starter allocation (5 Search Credits and 15 Save Credits). Because credit packages are one-time purchases with no automatic recurring monthly billing, you are never charged automatically without initiating a checkout.",
      "If your account holds a legacy time-bound subscription cycle, you may cancel future renewal before the cycle ends; cancellation does not strip already-paid access before the current paid period expires, and BizHynt does not charge recurring auto-debit fees.",
    ],
  },
  {
    id: "refund-eligibility",
    title: "2. Refund Eligibility",
    paragraphs: [
      "Because digital Search and Save credits can be consumed immediately after purchase, completed credit package purchases are generally non-refundable once credits from that order have been used.",
      "Refund requests may be reviewed and approved by the BizHynt administration team for verified duplicate charges, verified unauthorized transactions, accidental purchases where purchased credits remain completely unconsumed, or verified platform billing defects.",
    ],
  },
  {
    id: "failed-transactions",
    title: "3. Failed & Pending Transactions",
    paragraphs: [
      "BizHynt allocates Search and Save credits only after backend verification of a genuine Razorpay signature or verified Razorpay webhook confirmation. Failed, cancelled, or unverified payments never allocate credits.",
      "If funds are deducted by your bank or UPI provider during a failed or timed-out Razorpay checkout attempt, the transaction is typically auto-reversed by Razorpay and the issuing bank without manual credit intervention. You can also share your Razorpay Order ID and Payment ID with our support email for status verification.",
    ],
  },
  {
    id: "duplicate-payments",
    title: "4. Duplicate Payments",
    paragraphs: [
      "BizHynt enforces backend idempotency checks so duplicate webhook notifications or repeated browser verification callbacks for the same Razorpay order never credit your wallet twice or redeem a coupon multiple times.",
      "If you accidentally initiate and complete two separate orders for the same intended purchase, contact support promptly with both Razorpay Order/Payment IDs and before consuming credits from the duplicate order so we can review and reverse the duplicate payment.",
    ],
  },
  {
    id: "credit-consumption",
    title: "5. Credit Consumption & Refund Reversal Policy",
    paragraphs: [
      "Search Credits and Save Credits are tracked independently in your Credit Wallet and cannot be exchanged for one another. Failed search API calls, duplicate lead saves, lead edits, status updates, and lead deletions consume zero credits.",
      "When an approved refund is processed in BizHynt, the system marks the payment record as Refunded and atomically reverses the corresponding unconsumed purchased credits from your wallet (safely bounded at zero so balances never go negative). Promotional or coupon discounts applied to a refunded payment are accounted for based on the actual final INR amount paid.",
    ],
  },
  {
    id: "timelines",
    title: "6. Refund Processing Timelines",
    paragraphs: [
      "Once a refund request is reviewed and approved by BizHynt support (" +
        SITE_CONFIG.supportEmail +
        "), the refund is initiated back to the original payment method through Razorpay. Final bank or card settlement timelines depend on Razorpay and your issuing bank or payment provider.",
    ],
  },
  {
    id: "how-to-request",
    title: "7. How to Request a Refund or Billing Review",
    paragraphs: [
      "To submit a refund or billing inquiry, email " +
        SITE_CONFIG.supportEmail +
        " from your registered BizHynt account email and include: (a) your registered name and account email, (b) the Razorpay Order ID and Payment ID (found in your Credit Wallet / Payment History), and (c) the reason for your request.",
    ],
  },
];

export default function RefundPolicyPage() {
  const canonical = getCanonicalUrl("/refund-policy");
  return (
    <>
      <SeoHead
        title="Refund & Cancellation Policy"
        description="Understand BizHynt's Refund & Cancellation Policy for one-time credit package purchases, Razorpay failed or duplicate payments, and credit reversal rules."
        path="/refund-policy"
        structuredData={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: "Refund & Cancellation Policy | BizHynt",
          url: canonical,
          description:
            "Refund, cancellation, duplicate payment, and credit reversal policy for BizHynt.",
        }}
      />

      <PublicPageLayout
        eyebrow="Billing & Legal"
        title="Refund & Cancellation Policy"
        subtitle="Transparent policies covering Pay-As-You-Go credit package purchases, failed or duplicate Razorpay transactions, legacy subscriptions, and credit reversals."
      >
        <div className="space-y-8">
          <div className="rounded-2xl border border-blue-100 bg-blue-50/60 p-5 text-sm leading-7 text-slate-700">
            Need help with a recent Razorpay transaction? Check your{" "}
            <strong className="text-[#0B1528]">Buy Credits → Payment History</strong> inside BizHynt
            for your Order ID, then reach out via our{" "}
            <Link to="/contact" className="font-semibold text-[#2563EB] hover:underline">
              Contact Us
            </Link>{" "}
            page or email{" "}
            <a
              href={`mailto:${SITE_CONFIG.supportEmail}`}
              className="font-semibold text-[#2563EB] hover:underline"
            >
              {SITE_CONFIG.supportEmail}
            </a>
            .
          </div>

          {REFUND_SECTIONS.map((section) => (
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
