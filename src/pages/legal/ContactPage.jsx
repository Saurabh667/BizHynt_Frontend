import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Mail, MessageCircle, ShieldCheck, UserCheck } from "lucide-react";
import SeoHead from "../../components/common/SeoHead";
import PublicPageLayout from "../../components/legal/PublicPageLayout";
import { getCanonicalUrl, SITE_CONFIG } from "../../config/siteConfig";

export default function ContactPage() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    topic: "General & Product Enquiry",
    message: "",
  });
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError("");
  };

  const handleEmailEnquiry = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      setError("Please fill in your name, email address, and message.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    const subject = encodeURIComponent(`[BizHynt ${form.topic}] Enquiry from ${form.name.trim()}`);
    const body = encodeURIComponent(
      `Name: ${form.name.trim()}\nEmail: ${form.email.trim()}\nTopic: ${form.topic}\n\nMessage:\n${form.message.trim()}`
    );
    window.location.href = `mailto:${SITE_CONFIG.supportEmail}?subject=${subject}&body=${body}`;
  };

  const handleWhatsAppEnquiry = () => {
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      setError("Please fill in your name, email address, and message before opening WhatsApp.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    const text = encodeURIComponent(
      `Hello BizHynt!\n\nTopic: ${form.topic}\nName: ${form.name.trim()}\nEmail: ${form.email.trim()}\n\nMessage:\n${form.message.trim()}`
    );
    window.open(
      `https://wa.me/${SITE_CONFIG.whatsappNumber}?text=${text}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const canonical = getCanonicalUrl("/contact");

  return (
    <>
      <SeoHead
        title="Contact Us"
        description="Contact BizHynt support (operated by Saurabh Yadav) for product questions, credit package billing assistance, privacy inquiries, or refund requests."
        path="/contact"
        structuredData={{
          "@context": "https://schema.org",
          "@type": "ContactPage",
          name: "Contact BizHynt",
          url: canonical,
          mainEntity: {
            "@type": "Organization",
            name: SITE_CONFIG.name,
            url: SITE_CONFIG.siteUrl,
            founder: {
              "@type": "Person",
              name: SITE_CONFIG.operator,
            },
            contactPoint: {
              "@type": "ContactPoint",
              email: SITE_CONFIG.supportEmail,
              contactType: "customer support",
            },
          },
        }}
      />

      <PublicPageLayout
        eyebrow="Support & Enquiries"
        title="Contact BizHynt"
        subtitle="Have questions about BizHynt accounts, credit packages, Razorpay billing, or workspace onboarding? Reach out using our verified support channels below."
        lastUpdated={null}
      >
        <div className="grid gap-8 lg:grid-cols-[0.95fr_1.05fr]">
          <div className="space-y-6">
            <div className="rounded-3xl bg-[#0B1528] p-7 text-white sm:p-8">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs font-bold uppercase tracking-widest text-blue-300">
                <ShieldCheck size={14} /> Official Support Details
              </span>
              <h2 className="mt-5 text-2xl font-extrabold">Business &amp; Support Contact</h2>
              <p className="mt-3 text-sm leading-7 text-slate-300">
                For account support, credit purchase billing questions, privacy requests, or refund
                reviews, please contact us with your registered account email and any Razorpay
                Order ID if applicable.
              </p>

              <div className="mt-8 space-y-5">
                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-500/15 text-blue-300">
                    <UserCheck size={19} />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Operated By
                    </p>
                    <p className="mt-1 text-sm font-bold text-white">{SITE_CONFIG.operator}</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-500/15 text-blue-300">
                    <Mail size={19} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Support Email
                    </p>
                    <a
                      href={`mailto:${SITE_CONFIG.supportEmail}`}
                      className="mt-1 block break-all text-sm font-bold text-blue-300 hover:underline"
                    >
                      {SITE_CONFIG.supportEmail}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-500/15 text-blue-300">
                    <MessageCircle size={19} />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      WhatsApp Support
                    </p>
                    <a
                      href={`https://wa.me/${SITE_CONFIG.whatsappNumber}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 block text-sm font-bold text-blue-300 hover:underline"
                    >
                      {SITE_CONFIG.whatsappDisplay}
                    </a>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#0B1528]">
                Helpful Policy Links
              </h3>
              <ul className="mt-3 space-y-2.5 text-sm">
                <li>
                  <Link to="/refund-policy" className="font-semibold text-[#2563EB] hover:underline">
                    Refund &amp; Cancellation Policy →
                  </Link>
                </li>
                <li>
                  <Link to="/terms" className="font-semibold text-[#2563EB] hover:underline">
                    Terms &amp; Conditions →
                  </Link>
                </li>
                <li>
                  <Link to="/privacy" className="font-semibold text-[#2563EB] hover:underline">
                    Privacy Policy →
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-xs sm:p-9">
            <h2 className="text-2xl font-extrabold text-[#0B1528]">Send an Enquiry</h2>
            <p className="mt-2 text-sm text-slate-500">
              Complete the form below to compose an email or WhatsApp message directly to BizHynt support.
            </p>

            <form onSubmit={handleEmailEnquiry} className="mt-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Full Name *
                </label>
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Enter your full name"
                  className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm outline-none transition focus:border-[#2563EB] focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Email Address *
                </label>
                <input
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="you@company.com"
                  className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm outline-none transition focus:border-[#2563EB] focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Enquiry Topic
                </label>
                <select
                  name="topic"
                  value={form.topic}
                  onChange={handleChange}
                  className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm outline-none transition focus:border-[#2563EB] focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                >
                  <option value="General & Product Enquiry">General &amp; Product Enquiry</option>
                  <option value="Billing & Credit Package Support">Billing &amp; Credit Package Support</option>
                  <option value="Refund Request">Refund Request</option>
                  <option value="Privacy & Data Request">Privacy &amp; Data Request</option>
                  <option value="Account & Access Issue">Account &amp; Access Issue</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Message *
                </label>
                <textarea
                  name="message"
                  value={form.message}
                  onChange={handleChange}
                  rows={4}
                  placeholder="Include your question or Razorpay Order ID if reporting a billing issue..."
                  className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-[#2563EB] focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                />
              </div>

              {error && (
                <p className="rounded-lg bg-red-50 p-3 text-xs font-medium text-red-600" role="alert">
                  {error}
                </p>
              )}

              <div className="grid gap-3 pt-1 sm:grid-cols-2">
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700"
                >
                  <Mail size={16} /> Send via Email <ArrowRight size={15} />
                </button>
                <button
                  type="button"
                  onClick={handleWhatsAppEnquiry}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3.5 text-sm font-bold text-[#0B1528] transition hover:border-[#2563EB] hover:text-[#2563EB]"
                >
                  <MessageCircle size={16} /> Send via WhatsApp
                </button>
              </div>
            </form>
          </div>
        </div>
      </PublicPageLayout>
    </>
  );
}
