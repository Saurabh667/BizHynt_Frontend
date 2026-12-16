import { Link } from "react-router-dom";
import { ArrowRight, BarChart3, CheckCircle2, Database, Search, ShieldCheck, Users } from "lucide-react";
import SeoHead from "../../components/common/SeoHead";
import PublicPageLayout from "../../components/legal/PublicPageLayout";
import { getCanonicalUrl, SITE_CONFIG } from "../../config/siteConfig";

const CAPABILITIES = [
  {
    icon: Search,
    title: "Targeted Lead Discovery",
    description:
      "Search businesses by category and location using Google Places integration, and save unique qualified prospects into your CRM.",
  },
  {
    icon: Database,
    title: "Centralized Lead & Pipeline CRM",
    description:
      "Organize leads across pipeline stages, attach notes, schedule email/WhatsApp/call follow-ups, and prevent duplicate records.",
  },
  {
    icon: Users,
    title: "Team Ownership & Assignments",
    description:
      "Group teams by industry domain, distribute leads transparently across reps, and maintain complete assignment history.",
  },
  {
    icon: BarChart3,
    title: "Analytics & Transparent Credits",
    description:
      "Monitor conversion metrics alongside an immutable Search and Save Credit Wallet with flexible pay-as-you-go INR credit packs.",
  },
];

export default function AboutPage() {
  const canonical = getCanonicalUrl("/about");
  return (
    <>
      <SeoHead
        title="About Us"
        description="Learn about BizHynt (operated by Saurabh Yadav)—a B2B lead discovery and CRM workspace built to simplify business prospecting, pipeline tracking, and customer conversion."
        path="/about"
        structuredData={{
          "@context": "https://schema.org",
          "@type": "AboutPage",
          name: "About BizHynt",
          url: canonical,
          mainEntity: {
            "@type": "Organization",
            name: SITE_CONFIG.name,
            url: SITE_CONFIG.siteUrl,
            founder: {
              "@type": "Person",
              name: SITE_CONFIG.operator,
            },
            email: SITE_CONFIG.supportEmail,
          },
        }}
      />

      <PublicPageLayout
        eyebrow="About BizHynt"
        title="Built to simplify B2B lead discovery and sales execution"
        subtitle="BizHynt brings business discovery, website enrichment, team collaboration, and pipeline conversion tracking into one unified workspace."
        lastUpdated={null}
      >
        <div className="space-y-12">
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-10">
            <h2 className="text-2xl font-extrabold text-[#0B1528]">What is BizHynt?</h2>
            <p className="mt-4 text-base leading-8 text-slate-600">
              <strong className="text-[#0B1528]">BizHynt</strong> ({SITE_CONFIG.tagline}) is a B2B
              lead generation and sales management SaaS platform designed for marketing agencies,
              software studios, wholesalers, sales teams, and independent consultants. Instead of
              juggling disconnected spreadsheets, search tabs, and manual reminders, teams use
              BizHynt to find potential business clients, enrich contact insights, assign outreach,
              and track every deal from first contact to customer conversion.
            </p>
            <p className="mt-4 text-base leading-8 text-slate-600">
              BizHynt is operated by <strong className="text-[#0B1528]">{SITE_CONFIG.operator}</strong>{" "}
              with a straightforward mission: make structured sales prospecting accessible,
              transparent, and free from forced monthly lock-in through a pay-as-you-go Search and
              Save Credit Wallet.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-extrabold text-[#0B1528]">Key Platform Capabilities</h2>
            <div className="mt-6 grid gap-6 sm:grid-cols-2">
              {CAPABILITIES.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-slate-200 bg-white p-6 transition hover:border-blue-200 hover:shadow-md"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
                      <Icon size={20} />
                    </div>
                    <h3 className="mt-4 text-lg font-bold text-[#0B1528]">{item.title}</h3>
                    <p className="mt-2 text-sm leading-7 text-slate-600">{item.description}</p>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-3xl bg-[#0B1528] p-6 text-white sm:p-10">
            <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
              <div className="max-w-xl">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs font-bold uppercase tracking-widest text-blue-300">
                  <ShieldCheck size={14} /> Our Mission &amp; Transparency
                </div>
                <h2 className="mt-4 text-2xl font-extrabold sm:text-3xl">
                  Predictable tools without subscription bloat
                </h2>
                <ul className="mt-5 space-y-3 text-sm text-slate-300">
                  {[
                    "Starter allocation of 5 Search Credits and 15 Save Credits on registration",
                    "Pay-as-you-go INR credit packages that remain available until used",
                    "Separate Search and Save tracking so failed calls or duplicates cost zero credits",
                  ].map((point) => (
                    <li key={point} className="flex items-start gap-2.5">
                      <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-blue-400" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-blue-700"
                >
                  Open BizHynt <ArrowRight size={16} />
                </Link>
                <Link
                  to="/contact"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-white/10"
                >
                  Contact Support
                </Link>
              </div>
            </div>
          </section>
        </div>
      </PublicPageLayout>
    </>
  );
}
