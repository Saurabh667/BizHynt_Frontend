import React, { useState ,useEffect} from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import SeoHead from "../components/common/SeoHead";
import { getCanonicalUrl, getDefaultOgImage, SITE_CONFIG } from "../config/siteConfig";

import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock3,
  Command,
  Database,
  Download,
  Filter,
  Globe2,
  Layers3,
//   Linkedin,
  ListChecks,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  MousePointerClick,
  Phone,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Users,
  X,
  Zap,
} from "lucide-react";

/* =========================================================
   CONFIGURATION
   ========================================================= */

const BRAND = {
  name: "BizHynt",
  tagline: "Discover. Connect. Convert.",
  loginUrl: "/login",
};

const CONTACT_EMAIL = "saurav000667@gmail.com"; 
// Add your actual business email here.

const WHATSAPP_NUMBER = "919889709558";
// Add your WhatsApp number with country code, without +.
// Example format: 919876543210


/* =========================================================
   DATA
   ========================================================= */

const navigation = [
  { label: "Features", id: "features" },
  { label: "How it works", id: "how-it-works" },
  { label: "Who it's for", id: "audience" },
  { label: "Why BizHynt", id: "why-bizhynt" },
  { label: "Contact", id: "contact" },
];

const metrics = [
  { label: "Total leads", value: "2,480", change: "+18.6%" },
  { label: "Contacted", value: "1,840", change: "+12.4%" },
  { label: "Interested", value: "642", change: "+24.8%" },
  { label: "Converted", value: "186", change: "+16.2%" },
];

const leads = [
  {
    name: "Sharma Enterprises",
    category: "Wholesale",
    location: "Jhansi, UP",
    status: "Interested",
    initials: "SE",
  },
  {
    name: "Digital Growth Co.",
    category: "Marketing",
    location: "Delhi, India",
    status: "Contacted",
    initials: "DG",
  },
  {
    name: "Tech Solutions",
    category: "Software",
    location: "Lucknow, UP",
    status: "New Lead",
    initials: "TS",
  },
  {
    name: "Apex Traders",
    category: "Trading",
    location: "Kanpur, UP",
    status: "Converted",
    initials: "AT",
  },
];

const features = [
  {
    number: "01",
    icon: Search,
    title: "Business Discovery",
    description:
      "Discover potential customers and businesses using location, industry and business-category filters.",
    tag: "Find opportunities",
  },
  {
    number: "02",
    icon: Database,
    title: "Centralized Lead Management",
    description:
      "Keep your business data organized in one place. Import, manage and access your leads whenever needed.",
    tag: "Organize everything",
  },
  {
    number: "03",
    icon: ListChecks,
    title: "Sales Pipeline",
    description:
      "Track every lead from the first interaction to the final conversion with a clear sales pipeline.",
    tag: "Track progress",
  },
  {
    number: "04",
    icon: Users,
    title: "Team Management",
    description:
      "Manage your sales team, assign responsibilities and keep everyone aligned with business goals.",
    tag: "Work together",
  },
  {
    number: "05",
    icon: BarChart3,
    title: "Sales Analytics",
    description:
      "Understand your sales performance with useful insights into leads, conversions and team activity.",
    tag: "Make better decisions",
  },
  {
    number: "06",
    icon: Clock3,
    title: "Follow-up Management",
    description:
      "Keep track of your conversations, upcoming follow-ups and important customer interactions.",
    tag: "Never miss a lead",
  },
];

const steps = [
  {
    number: "01",
    icon: Target,
    title: "Discover businesses",
    description:
      "Find businesses based on location, category and your target audience.",
  },
  {
    number: "02",
    icon: Database,
    title: "Organize your leads",
    description:
      "Import and organize your business data in a centralized workspace.",
  },
  {
    number: "03",
    icon: MessageCircle,
    title: "Start conversations",
    description:
      "Contact potential customers and record every interaction.",
  },
  {
    number: "04",
    icon: TrendingUp,
    title: "Track conversions",
    description:
      "Monitor your pipeline, follow up and understand your sales performance.",
  },
];

const audiences = [
  {
    icon: Building2,
    title: "Marketing Agencies",
    description:
      "Find potential clients and manage outreach campaigns more efficiently.",
  },
  {
    icon: Globe2,
    title: "Software Agencies",
    description:
      "Discover businesses that may need websites, applications or software services.",
  },
  {
    icon: Users,
    title: "Sales Teams",
    description:
      "Manage prospects, assign leads and monitor individual team performance.",
  },
  {
    icon: Layers3,
    title: "Wholesalers & Traders",
    description:
      "Organize business contacts and build a structured customer database.",
  },
  {
    icon: Target,
    title: "Independent Sales Agents",
    description:
      "Keep track of prospects, conversations, follow-ups and conversions.",
  },
  {
    icon: Zap,
    title: "Growing Businesses",
    description:
      "Bring lead discovery and sales management into one organized workflow.",
  },
];

const benefits = [
  "One organized workspace for your leads",
  "Structured sales pipeline",
  "Better visibility into sales activities",
  "Location and category-based discovery",
  "Team and customer management",
  "Useful sales performance insights",
];

const faqs = [
  {
    question: "What is BizHynt?",
    answer:
      "BizHynt is a business lead generation and sales management platform designed to help businesses discover prospects, organize leads, manage customer interactions and track sales progress.",
  },
  {
    question: "Who can use BizHynt?",
    answer:
      "Marketing agencies, software agencies, wholesalers, traders, sales teams, independent sales agents and growing businesses can use BizHynt to organize their sales activities.",
  },
  {
    question: "Can I manage my existing leads?",
    answer:
      "Yes. BizHynt is designed to help you manage your existing business data and organize leads in a centralized workspace.",
  },
  {
    question: "Can I track the progress of each lead?",
    answer:
      "Yes. You can organize leads according to their sales status and track their progress through your sales pipeline.",
  },
  {
    question: "Can multiple team members use BizHynt?",
    answer:
      "BizHynt includes team-management capabilities to help businesses organize responsibilities and coordinate sales activities.",
  },
  {
    question: "How can I get started?",
    answer:
      "Use the Get Started or Contact Us buttons to reach the BizHynt team and learn about access to the platform.",
  },
];


/* =========================================================
   COMMON COMPONENTS
   ========================================================= */

const Reveal = ({ children, delay = 0, className = "" }) => (
  <motion.div
    initial={{ opacity: 0, y: 24 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, amount: 0.12 }}
    transition={{ duration: 0.55, delay }}
    className={className}
  >
    {children}
  </motion.div>
);

const SectionHeading = ({
  eyebrow,
  title,
  description,
  light = false,
}) => (
  <div className="mx-auto mb-14 max-w-2xl text-center">
    <span
      className={`mb-4 inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] ${
        light
          ? "border border-white/10 bg-white/5 text-blue-300"
          : "bg-blue-50 text-blue-700"
      }`}
    >
      <Sparkles size={14} />
      {eyebrow}
    </span>

    <h2
      className={`text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl ${
        light ? "text-white" : "text-[#0B1528]"
      }`}
    >
      {title}
    </h2>

    {description && (
      <p
        className={`mt-5 text-base leading-8 sm:text-lg ${
          light ? "text-slate-400" : "text-slate-500"
        }`}
      >
        {description}
      </p>
    )}
  </div>
);

const PrimaryButton = ({ children, href, onClick, className = "" }) => {
  const classes = `inline-flex items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition-all duration-300 hover:-translate-y-0.5 hover:bg-blue-700 ${className}`;

  if (href) {
    return (
      <Link to={href} className={classes}>
        {children}
      </Link>
    );
  }

  return (
    <button onClick={onClick} className={classes}>
      {children}
    </button>
  );
};

const scrollToSection = (id) => {
  document.getElementById(id)?.scrollIntoView({
    behavior: "smooth",
    block: "start",
  });
};


/* =========================================================
   NAVBAR
   ========================================================= */

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="fixed left-0 right-0 top-0 z-50 border-b border-slate-200/70 bg-white/90 backdrop-blur-xl">
      <div className="mx-auto flex h-[76px] max-w-[1240px] items-center justify-between px-5 sm:px-8">

        {/* <Link to="/" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}  className="flex items-center gap-3">
          
          <div className="flex h-10 w-10 items-center justify-center">
  <img
    src="/logoBizHynt.png"
    alt="BizHynt Logo"
    className="h-full w-full object-contain"
  />
</div>

          <div>
            <div className="text-xl font-extrabold tracking-tight text-[#0B1528]">
              Biz<span className="text-[#2563EB]">Hynt</span>
            </div>
            <div className="text-[9px] font-bold uppercase tracking-[0.2em] text-slate-400">
              Discover. Connect. Convert.
            </div>
          </div>
        </Link> */}
        <Link
  to="/"
  onClick={(e) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (window.location.pathname !== "/") {
      window.location.href = "/";
    }
  }}
  className="flex items-center gap-3"
>
  <div className="flex h-10 w-10 items-center justify-center">
    <img
      src="/logoBizHynt.png"
      alt="BizHynt Logo"
      className="h-full w-full object-contain"
    />
  </div>

  <div>
    <div className="text-xl font-extrabold tracking-tight text-[#0B1528]">
      Biz<span className="text-[#2563EB]">Hynt</span>
    </div>
    <div className="text-[9px] font-bold uppercase tracking-[0.2em] text-slate-400">
      Discover. Connect. Convert.
    </div>
  </div>
</Link>

        <nav className="hidden items-center gap-8 lg:flex">
          {navigation.map((item) => (
            <button
              key={item.id}
              onClick={() => scrollToSection(item.id)}
              className="text-sm font-semibold text-slate-600 transition hover:text-[#2563EB]"
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="hidden items-center gap-5 lg:flex">
          <Link
            to="/login"
            className="text-sm font-bold text-[#0B1528] transition hover:text-[#2563EB]"
          >
            <PrimaryButton>
            Login/SignUp
            </PrimaryButton>
          </Link>

          <PrimaryButton onClick={() => scrollToSection("contact")}>
            Contact <ArrowRight size={12} />
          </PrimaryButton>
        </div>

        <button
          onClick={() => setMenuOpen(!menuOpen)}
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-[#0B1528] lg:hidden"
          aria-label="Toggle navigation"
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden border-t border-slate-100 bg-white lg:hidden"
          >
            <div className="flex flex-col gap-1 px-5 py-5">
              {navigation.map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    scrollToSection(item.id);
                    setMenuOpen(false);
                  }}
                  className="rounded-lg px-3 py-3 text-left text-sm font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700"
                >
                  {item.label}
                </button>
              ))}

              <Link
                to="/login"
                onClick={() => setMenuOpen(false)}
                className="rounded-lg px-3 py-3 text-sm font-semibold text-slate-700 hover:bg-blue-50"
              >
                Log in
              </Link>

              <button
                onClick={() => {
                  scrollToSection("contact");
                  setMenuOpen(false);
                }}
                className="mt-2 rounded-xl bg-[#2563EB] px-5 py-3 text-sm font-bold text-white"
              >
                Get Started
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}


/* =========================================================
   HERO MOCKUP
   ========================================================= */

function HeroMockup() {
  return (
    <div className="relative mx-auto w-full max-w-[600px]">
      <div className="absolute -inset-8 rounded-full bg-blue-500/10 blur-3xl" />

      <motion.div
        initial={{ opacity: 0, y: 35, rotate: 1 }}
        animate={{ opacity: 1, y: 0, rotate: 0 }}
        transition={{ duration: 0.8, delay: 0.2 }}
        className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_30px_100px_-30px_rgba(15,23,42,0.25)]"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-3">
            {/* <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#2563EB] text-white">
              <Command size={19} />
            </div> */}
            <div className="flex h-10 w-10 items-center justify-center">
  <img
    src="/logoBizHynt.png"
    alt="BizHynt Logo"
    className="h-full w-full object-contain"
  />
</div>
            <div>
              <p className="text-sm font-extrabold text-[#0B1528]">
                Sales Overview
              </p>
              <p className="text-[10px] text-slate-400">
                Your business workspace
              </p>
            </div>
          </div>

          <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-[10px] font-bold text-emerald-600">
            ● Live Overview
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-4 sm:p-5">
          {metrics.map((metric) => (
            <div
              key={metric.label}
              className="rounded-xl border border-slate-100 bg-slate-50 p-3"
            >
              <p className="text-[10px] font-medium text-slate-400">
                {metric.label}
              </p>
              <p className="mt-2 text-xl font-extrabold text-[#0B1528]">
                {metric.value}
              </p>
              <p className="mt-1 text-[10px] font-bold text-emerald-600">
                {metric.change}
              </p>
            </div>
          ))}
        </div>

        <div className="grid gap-4 px-4 pb-5 sm:grid-cols-[1.3fr_0.7fr] sm:px-5">
          <div className="rounded-xl border border-slate-100 p-4">
            <div className="mb-5 flex items-center justify-between">
              <p className="text-xs font-bold text-[#0B1528]">
                Lead Activity
              </p>
              <span className="text-[10px] text-slate-400">Overview</span>
            </div>

            <div className="flex h-32 items-end gap-3">
              {[40, 65, 48, 80, 58, 92, 72, 100, 75, 88, 65, 95].map(
                (height, index) => (
                  <div
                    key={index}
                    className="flex flex-1 items-end"
                    style={{ height: "100%" }}
                  >
                    <div
                      className="w-full rounded-t-md bg-[#2563EB]"
                      style={{
                        height: `${height}%`,
                        opacity: 0.45 + index * 0.04,
                      }}
                    />
                  </div>
                )
              )}
            </div>

            <div className="mt-3 flex justify-between text-[9px] text-slate-400">
              <span>Jan</span>
              <span>Mar</span>
              <span>May</span>
              <span>Jul</span>
              <span>Sep</span>
              <span>Dec</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-100 p-4">
            <p className="text-xs font-bold text-[#0B1528]">
              Lead Distribution
            </p>

            <div className="mx-auto mt-5 flex h-28 w-28 items-center justify-center rounded-full bg-[conic-gradient(#2563EB_0_42%,#60A5FA_42%_70%,#BFDBFE_70%_88%,#E2E8F0_88%_100%)]">
              <div className="flex h-20 w-20 flex-col items-center justify-center rounded-full bg-white">
                <span className="text-lg font-extrabold text-[#0B1528]">
                  2.4k
                </span>
                <span className="text-[8px] text-slate-400">Total leads</span>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              {[
                ["New", "#2563EB"],
                ["Contacted", "#60A5FA"],
                ["Interested", "#BFDBFE"],
              ].map(([label, color]) => (
                <div
                  key={label}
                  className="flex items-center justify-between text-[9px]"
                >
                  <span className="flex items-center gap-2 text-slate-500">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ background: color }}
                    />
                    {label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="border-t border-slate-100 bg-slate-50/80 px-5 py-3">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-bold text-slate-500">
              Your sales workflow, organized.
            </p>
            <span className="text-[10px] font-bold text-[#2563EB]">
              BizHynt
            </span>
          </div>
        </div>
      </motion.div>

      <motion.div
        animate={{ y: [0, -8, 0] }}
        transition={{ repeat: Infinity, duration: 4 }}
        className="absolute -left-4 top-20 hidden rounded-xl border border-slate-100 bg-white p-4 shadow-xl sm:block"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
            <CheckCircle2 size={19} />
          </div>
          <div>
            <p className="text-xs font-extrabold text-[#0B1528]">
              Lead Organized
            </p>
            <p className="text-[10px] text-slate-400">
              Follow-up recorded
            </p>
          </div>
        </div>
      </motion.div>

      <motion.div
        animate={{ y: [0, 8, 0] }}
        transition={{ repeat: Infinity, duration: 4.5 }}
        className="absolute -right-4 bottom-20 hidden rounded-xl border border-slate-100 bg-white p-4 shadow-xl sm:block"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <TrendingUp size={19} />
          </div>
          <div>
            <p className="text-xs font-extrabold text-[#0B1528]">
              Sales Tracking
            </p>
            <p className="text-[10px] text-slate-400">
              Pipeline overview
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}


/* =========================================================
   HERO
   ========================================================= */

function Hero() {
  return (
    <section className="relative overflow-hidden bg-white pb-24 pt-36 sm:pt-40">
      <div className="pointer-events-none absolute -right-40 top-20 h-[500px] w-[500px] rounded-full bg-blue-100/60 blur-3xl" />
      <div className="pointer-events-none absolute -left-40 bottom-0 h-[350px] w-[350px] rounded-full bg-indigo-50 blur-3xl" />

      <div className="relative mx-auto grid max-w-[1240px] items-center gap-16 px-5 sm:px-8 lg:grid-cols-2">
        <div>
          <Reveal>
            <span className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-4 py-2 text-xs font-bold text-blue-700">
              <span className="h-2 w-2 animate-pulse rounded-full bg-blue-600" />
              A smarter way to manage sales
            </span>

            <h1 className="mt-7 text-4xl font-extrabold leading-[1.12] tracking-tight text-[#0B1528] sm:text-5xl lg:text-[62px]">
              Find better leads.
              <br />
              <span className="text-[#2563EB]">
                Build better sales.
              </span>
            </h1>

            <p className="mt-7 max-w-xl text-base leading-8 text-slate-500 sm:text-lg">
              Discover potential customers, organize business leads and manage
              your entire sales journey with one powerful workspace.
              BizHynt helps you turn business opportunities into organized
              sales activity.
            </p>

            <div className="mt-9 flex flex-col gap-4 sm:flex-row">
              <Link to="/login"
                onClick={() => setMenuOpen(false)}>
              <PrimaryButton >
                
                Get Started <ArrowRight size={17} />
              </PrimaryButton>
</Link>
              <button
                onClick={() => scrollToSection("features")}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-bold text-[#0B1528] transition hover:border-blue-300 hover:text-blue-700"
              >
                Explore Features <ArrowUpRight size={17} />
              </button>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-3 text-xs font-semibold text-slate-500">
              <span className="flex items-center gap-2">
                <CheckCircle2 size={15} className="text-emerald-500" />
                Organized lead management
              </span>
              <span className="flex items-center gap-2">
                <CheckCircle2 size={15} className="text-emerald-500" />
                Sales pipeline tracking
              </span>
            </div>
          </Reveal>
        </div>

        <HeroMockup />
      </div>
    </section>
  );
}


/* =========================================================
   MARQUEE
   ========================================================= */

function Marquee() {
  const items = [
    "Lead Discovery",
    "Sales Management",
    "Business Intelligence",
    "Team Collaboration",
    "Customer Tracking",
    "Sales Analytics",
  ];

  return (
    <div className="overflow-hidden border-y border-slate-200 bg-slate-50 py-6">
      <div className="flex w-max animate-[marquee_35s_linear_infinite]">
        {[...items, ...items, ...items].map((item, index) => (
          <div
            key={index}
            className="flex items-center gap-8 px-8 text-xs font-extrabold uppercase tracking-[0.15em] text-slate-400"
          >
            <span>{item}</span>
            <span className="h-2 w-2 rounded-full bg-[#2563EB]" />
          </div>
        ))}
      </div>
    </div>
  );
}


/* =========================================================
   FEATURES
   ========================================================= */

function Features() {
  return (
    <section id="features" className="scroll-mt-24 bg-white py-24">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <SectionHeading
          eyebrow="Platform capabilities"
          title="Everything you need to manage your sales"
          description="From discovering potential customers to managing your sales pipeline, bring your business development workflow together."
        />

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature, index) => {
            const Icon = feature.icon;

            return (
              <Reveal key={feature.number} delay={index * 0.07}>
                <div className="group h-full rounded-2xl border border-slate-200 bg-white p-7 transition-all duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-[0_20px_50px_-25px_rgba(37,99,235,0.25)]">
                  <div className="mb-7 flex items-center justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB] transition group-hover:bg-[#2563EB] group-hover:text-white">
                      <Icon size={23} />
                    </div>

                    <span className="text-sm font-extrabold text-slate-200">
                      {feature.number}
                    </span>
                  </div>

                  <h3 className="text-lg font-extrabold text-[#0B1528]">
                    {feature.title}
                  </h3>

                  <p className="mt-3 text-sm leading-7 text-slate-500">
                    {feature.description}
                  </p>

                  <div className="mt-6 flex items-center gap-2 text-xs font-bold text-[#2563EB]">
                    <CheckCircle2 size={14} />
                    {feature.tag}
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}


/* =========================================================
   HOW IT WORKS
   ========================================================= */

function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-24 bg-[#F8FAFC] py-24"
    >
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <SectionHeading
          eyebrow="Simple workflow"
          title="From business discovery to conversion"
          description="A structured process to help you manage every stage of your sales journey."
        />

        <div className="relative grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="absolute left-[12%] right-[12%] top-8 hidden h-px border-t-2 border-dashed border-blue-200 lg:block" />

          {steps.map((step, index) => {
            const Icon = step.icon;

            return (
              <Reveal key={step.number} delay={index * 0.1}>
                <div className="relative text-center">
                  <div className="relative z-10 mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border-4 border-[#F8FAFC] bg-[#2563EB] text-white shadow-lg shadow-blue-600/20">
                    <Icon size={25} />
                  </div>

                  <p className="mt-5 text-xs font-extrabold uppercase tracking-widest text-[#2563EB]">
                    STEP {step.number}
                  </p>

                  <h3 className="mt-3 text-lg font-extrabold text-[#0B1528]">
                    {step.title}
                  </h3>

                  <p className="mx-auto mt-3 max-w-xs text-sm leading-7 text-slate-500">
                    {step.description}
                  </p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}


/* =========================================================
   AUDIENCE
   ========================================================= */

function Audience() {
  return (
    <section id="audience" className="scroll-mt-24 bg-white py-24">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <SectionHeading
          eyebrow="Who can use BizHynt?"
          title="Built for businesses that want to grow"
          description="Whether you're finding clients, managing customers or coordinating a sales team, BizHynt helps bring your workflow together."
        />

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {audiences.map((item, index) => {
            const Icon = item.icon;

            return (
              <Reveal key={item.title} delay={index * 0.06}>
                <div className="flex h-full gap-5 rounded-2xl border border-slate-200 p-6 transition hover:border-blue-200 hover:bg-blue-50/30">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
                    <Icon size={22} />
                  </div>

                  <div>
                    <h3 className="font-extrabold text-[#0B1528]">
                      {item.title}
                    </h3>

                    <p className="mt-2 text-sm leading-7 text-slate-500">
                      {item.description}
                    </p>
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}


/* =========================================================
   DASHBOARD SHOWCASE
   ========================================================= */

function Showcase() {
  return (
    <section className="overflow-hidden bg-[#0B1528] py-24">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <SectionHeading
          eyebrow="Inside the platform"
          title="Your sales activity. One workspace."
          description="Get a clear overview of your leads, customers and sales activities without switching between disconnected tools."
          light
        />

        <Reveal>
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#111F36] shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4 sm:px-7">
              <div className="flex items-center gap-3">
                {/* <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#2563EB] text-white">
                  <Command size={18} />
                </div> */}
                <div className="flex h-10 w-10 items-center justify-center">
  <img
    src="/logoBizHynt.png"
    alt="BizHynt Logo"
    className="h-full w-full object-contain"
  />
</div>

                <div>
                  <p className="text-sm font-extrabold text-white">
                    BizHynt Workspace
                  </p>
                  <p className="text-[10px] text-slate-400">
                    Sales management dashboard
                  </p>
                </div>
              </div>

              <span className="hidden rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1.5 text-[10px] font-bold text-emerald-400 sm:block">
                Workspace Overview
              </span>
            </div>

            <div className="grid lg:grid-cols-[190px_1fr]">
              <aside className="hidden border-r border-white/10 p-5 lg:block">
                <p className="mb-4 text-[9px] font-bold uppercase tracking-widest text-slate-500">
                  Workspace
                </p>

                {[
                  ["Dashboard", BarChart3],
                  ["Leads", Users],
                  ["Customers", Building2],
                  ["Analytics", TrendingUp],
                  ["Activity", Clock3],
                ].map(([label, Icon], index) => (
                  <div
                    key={label}
                    className={`mb-2 flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-semibold ${
                      index === 0
                        ? "bg-blue-600 text-white"
                        : "text-slate-400"
                    }`}
                  >
                    <Icon size={15} />
                    {label}
                  </div>
                ))}
              </aside>

              <div className="min-w-0 p-4 sm:p-7">
                <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h3 className="text-xl font-extrabold text-white">
                      Sales Dashboard
                    </h3>
                    <p className="mt-1 text-xs text-slate-400">
                      Your business performance at a glance.
                    </p>
                  </div>

                  <span className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-[10px] text-slate-300">
                    All time
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                  {metrics.map((metric) => (
                    <div
                      key={metric.label}
                      className="rounded-xl border border-white/10 bg-white/[0.04] p-4"
                    >
                      <p className="text-[10px] text-slate-400">
                        {metric.label}
                      </p>

                      <p className="mt-3 text-2xl font-extrabold text-white">
                        {metric.value}
                      </p>

                      <p className="mt-2 text-[10px] font-bold text-emerald-400">
                        {metric.change}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-6 grid gap-5 xl:grid-cols-[1.5fr_1fr]">
                  <div className="min-w-0 rounded-xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
                    <div className="mb-5 flex items-center justify-between">
                      <h4 className="text-sm font-bold text-white">
                        Recent Leads
                      </h4>

                      <span className="text-[10px] text-slate-400">
                        Sample data
                      </span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[440px] text-left">
                        <thead>
                          <tr className="border-b border-white/10 text-[10px] text-slate-500">
                            <th className="pb-3 font-semibold">Business</th>
                            <th className="pb-3 font-semibold">Category</th>
                            <th className="pb-3 font-semibold">Status</th>
                          </tr>
                        </thead>

                        <tbody>
                          {leads.map((lead) => (
                            <tr
                              key={lead.name}
                              className="border-b border-white/5 last:border-0"
                            >
                              <td className="py-3">
                                <div className="flex items-center gap-3">
                                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-500/20 text-[10px] font-bold text-blue-300">
                                    {lead.initials}
                                  </div>

                                  <div>
                                    <p className="text-xs font-bold text-slate-200">
                                      {lead.name}
                                    </p>
                                    <p className="mt-1 text-[9px] text-slate-500">
                                      {lead.location}
                                    </p>
                                  </div>
                                </div>
                              </td>

                              <td className="py-3 text-[10px] text-slate-400">
                                {lead.category}
                              </td>

                              <td className="py-3">
                                <span className="whitespace-nowrap rounded-full bg-blue-500/10 px-2 py-1 text-[9px] font-bold text-blue-300">
                                  {lead.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
                    <h4 className="text-sm font-bold text-white">
                      Sales Pipeline
                    </h4>

                    <div className="mt-6 space-y-5">
                      {[
                        ["New Leads", 85, "2,480"],
                        ["Contacted", 68, "1,840"],
                        ["Interested", 42, "642"],
                        ["Converted", 24, "186"],
                      ].map(([label, width, value]) => (
                        <div key={label}>
                          <div className="mb-2 flex justify-between text-[10px]">
                            <span className="text-slate-400">{label}</span>
                            <span className="font-bold text-white">
                              {value}
                            </span>
                          </div>

                          <div className="h-2 overflow-hidden rounded-full bg-white/10">
                            <div
                              className="h-full rounded-full bg-[#2563EB]"
                              style={{ width: `${width}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="mt-7 rounded-xl border border-blue-500/20 bg-blue-500/10 p-4">
                      <div className="flex items-center gap-2 text-blue-300">
                        <TrendingUp size={16} />
                        <span className="text-xs font-bold">
                          Sales Overview
                        </span>
                      </div>

                      <p className="mt-2 text-[10px] leading-5 text-slate-400">
                        Monitor lead progress and understand your sales
                        activities in one place.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Reveal>

        <p className="mt-5 text-center text-xs text-slate-500">
          Illustrative dashboard preview. Numbers and business records shown
          are sample data.
        </p>
      </div>
    </section>
  );
}


/* =========================================================
   WHY BIZHYNT
   ========================================================= */

function WhyChoose() {
  return (
    <section
      id="why-bizhynt"
      className="scroll-mt-24 bg-white py-24"
    >
      <div className="mx-auto grid max-w-[1240px] items-center gap-16 px-5 sm:px-8 lg:grid-cols-2">
        <Reveal>
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-4 py-2 text-xs font-bold uppercase tracking-widest text-blue-700">
              <ShieldCheck size={15} />
              Why BizHynt
            </span>

            <h2 className="mt-6 text-3xl font-extrabold leading-tight tracking-tight text-[#0B1528] sm:text-4xl lg:text-5xl">
              Spend less time organizing.
              <span className="text-[#2563EB]">
                {" "}
                More time growing.
              </span>
            </h2>

            <p className="mt-6 text-base leading-8 text-slate-500">
              Managing business leads across spreadsheets, messages and
              disconnected tools can make sales difficult to track.
              BizHynt brings your lead and sales activities into a more
              structured workflow.
            </p>

            <div className="mt-8 space-y-4">
              {benefits.map((benefit) => (
                <div key={benefit} className="flex items-center gap-3">
                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                    <Check size={14} />
                  </div>

                  <span className="text-sm font-semibold text-slate-700">
                    {benefit}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-9">
              <PrimaryButton onClick={() => scrollToSection("contact")}>
                Talk to Our Team <ArrowRight size={16} />
              </PrimaryButton>
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.15}>
          <div className="relative rounded-3xl bg-[#0B1528] p-6 sm:p-9">
            <div className="absolute -right-5 -top-5 h-28 w-28 rounded-full bg-blue-500/20 blur-2xl" />

            <div className="relative">
              <div className="mb-8 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-blue-300">
                    YOUR SALES WORKSPACE
                  </p>
                  <h3 className="mt-2 text-2xl font-extrabold text-white">
                    Everything connected.
                  </h3>
                </div>

                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600 text-white">
                  <Layers3 size={23} />
                </div>
              </div>

              <div className="space-y-3">
                {[
                  [Search, "Business Discovery", "Find potential customers"],
                  [Database, "Lead Management", "Keep data organized"],
                  [MessageCircle, "Customer Interaction", "Track conversations"],
                  [TrendingUp, "Sales Analytics", "Understand performance"],
                ].map(([Icon, title, description]) => (
                  <div
                    key={title}
                    className="flex items-center gap-4 rounded-xl border border-white/10 bg-white/[0.05] p-4"
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-blue-500/15 text-blue-300">
                      <Icon size={20} />
                    </div>

                    <div>
                      <p className="text-sm font-bold text-white">
                        {title}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {description}
                      </p>
                    </div>

                    <CheckCircle2
                      size={17}
                      className="ml-auto shrink-0 text-emerald-400"
                    />
                  </div>
                ))}
              </div>

              <div className="mt-5 rounded-xl bg-blue-600 p-5">
                <p className="text-xs font-semibold text-blue-100">
                  A more organized approach to sales.
                </p>

                <p className="mt-2 text-xl font-extrabold text-white">
                  Discover. Connect. Convert.
                </p>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}


/* =========================================================
   FAQ
   ========================================================= */

function FAQ() {
  const [active, setActive] = useState(0);

  return (
    <section className="bg-[#F8FAFC] py-24">
      <div className="mx-auto max-w-[850px] px-5 sm:px-8">
        <SectionHeading
          eyebrow="Frequently asked questions"
          title="Got questions?"
          description="Find answers to common questions about BizHynt."
        />

        <div className="space-y-3">
          {faqs.map((faq, index) => {
            const isOpen = active === index;

            return (
              <div
                key={faq.question}
                className={`overflow-hidden rounded-xl border bg-white transition ${
                  isOpen
                    ? "border-blue-200 shadow-sm"
                    : "border-slate-200"
                }`}
              >
                <button
                  onClick={() => setActive(isOpen ? -1 : index)}
                  className="flex w-full items-center justify-between gap-4 p-5 text-left"
                  aria-expanded={isOpen}
                >
                  <span className="text-sm font-bold text-[#0B1528] sm:text-base">
                    {faq.question}
                  </span>

                  <ChevronDown
                    size={19}
                    className={`shrink-0 text-[#2563EB] transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25 }}
                    >
                      <p className="px-5 pb-5 text-sm leading-7 text-slate-500">
                        {faq.answer}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}


/* =========================================================
   CONTACT
   ========================================================= */

function Contact() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    company: "",
    message: "",
  });

  const [error, setError] = useState("");

  const handleChange = (event) => {
    setForm({
      ...form,
      [event.target.name]: event.target.value,
    });

    setError("");
  };

//   const handleSubmit = (event) => {
//     event.preventDefault();

//     if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
//       setError("Please fill in all required fields.");
//       return;
//     }

//     const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email);

//     if (!emailValid) {
//       setError("Please enter a valid email address.");
//       return;
//     }

//     const subject = encodeURIComponent(
//       `BizHynt enquiry from ${form.name}`
//     );

//     const body = encodeURIComponent(
//       `Name: ${form.name}\nEmail: ${form.email}\nCompany: ${form.company}\n\nMessage:\n${form.message}`
//     );

//     if (WHATSAPP_NUMBER) {
//       const whatsappMessage = encodeURIComponent(
//         `Hello BizHynt!\n\nName: ${form.name}\nEmail: ${form.email}\nCompany: ${form.company}\n\nMessage: ${form.message}`
//       );

//       window.open(
//         `https://wa.me/${WHATSAPP_NUMBER}?text=${whatsappMessage}`,
//         "_blank",
//         "noopener,noreferrer"
//       );

//       return;
//     }

//     if (CONTACT_EMAIL) {
//       window.location.href =
//         `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;

//       return;
//     }

//     setError(
//       "Contact is not configured yet. Please add your business email or WhatsApp number in Landing.jsx."
//     );
//   };
const handleSubmit = (event) => {
  event.preventDefault();

  if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
    setError("Please fill in all required fields.");
    return;
  }

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email);

  if (!emailValid) {
    setError("Please enter a valid email address.");
    return;
  }

  if (!/^\d{10,15}$/.test(WHATSAPP_NUMBER)) {
    setError("WhatsApp number is not configured correctly.");
    return;
  }

  const whatsappMessage = `
Hello BizHynt!

New Website Enquiry

Name: ${form.name}
Email: ${form.email}
Company: ${form.company || "Not provided"}

Message:
${form.message}
  `;

  const whatsappURL = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    whatsappMessage
  )}`;

  window.location.href = whatsappURL;
};

  return (
    <section
      id="contact"
      className="scroll-mt-24 bg-white py-24"
    >
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <div className="grid overflow-hidden rounded-3xl bg-[#0B1528] lg:grid-cols-2">
          <div className="relative overflow-hidden p-8 sm:p-12 lg:p-14">
            <div className="absolute -right-20 top-0 h-72 w-72 rounded-full bg-blue-600/20 blur-3xl" />

            <div className="relative">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-bold uppercase tracking-widest text-blue-300">
                <MessageCircle size={14} />
                Let's connect
              </span>

              <h2 className="mt-7 text-3xl font-extrabold leading-tight text-white sm:text-4xl">
                Ready to organize your sales journey?
              </h2>

              <p className="mt-6 text-sm leading-8 text-slate-400 sm:text-base">
                Tell us a little about your business and how you manage your
                leads. Our team can help you understand how BizHynt fits into
                your workflow.
              </p>

              <div className="mt-10 space-y-5">
                <div className="flex items-center gap-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/15 text-blue-300">
                    <Mail size={19} />
                  </div>

                  <div>
                    <p className="text-xs text-slate-500">Email</p>
                    <p className="mt-1 text-sm font-bold text-white">
                      {CONTACT_EMAIL || "Configure your contact email"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/15 text-blue-300">
                    <MessageCircle size={19} />
                  </div>

                  <div>
                    <p className="text-xs text-slate-500">WhatsApp</p>
                    <p className="mt-1 text-sm font-bold text-white">
                      +{WHATSAPP_NUMBER || "Configure your WhatsApp number"}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white p-8 sm:p-12 lg:p-14">
            <h3 className="text-2xl font-extrabold text-[#0B1528]">
              Get in touch
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              To get an account just fill the form.
            </p>

            <form onSubmit={handleSubmit} className="mt-8 space-y-5">
              <div>
                <label className="mb-2 block text-xs font-bold text-slate-700">
                  Full Name *
                </label>

                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Enter your name"
                  className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold text-slate-700">
                  Email Address *
                </label>

                <input
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="you@company.com"
                  className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold text-slate-700">
                  Company Name
                </label>

                <input
                  name="company"
                  value={form.company}
                  onChange={handleChange}
                  placeholder="Your company"
                  className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold text-slate-700">
                  How can we help? *
                </label>

                <textarea
                  name="message"
                  value={form.message}
                  onChange={handleChange}
                  rows={4}
                  placeholder="Tell us about your requirements..."
                  className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                />
              </div>

              {error && (
                <p className="rounded-lg bg-red-50 p-3 text-xs font-medium leading-5 text-red-600">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-6 py-4 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700"
              >
                Send Enquiry <ArrowRight size={17} />
              </button>

              <p className="text-center text-[10px] leading-5 text-slate-400">
                Your enquiry will open your configured email or WhatsApp
                application. This form does not currently save data to the
                backend.
              </p>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}


/* =========================================================
   FOOTER
   ========================================================= */

function Footer() {
  return (
    <footer className="bg-[#081221] text-white">
      <div className="mx-auto max-w-[1240px] px-5 pb-8 pt-16 sm:px-8">
        <div className="grid gap-10 border-b border-white/10 pb-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1fr]">
          <div>
            <Link to="/" className="flex items-center gap-3">
              {/* <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2563EB]">
                <Command size={21} />
              </div> */}
<div className="flex h-10 w-10 items-center justify-center">
  <img
    src="/logoBizHynt.png"
    alt="BizHynt Logo"
    className="h-full w-full object-contain"
  />
</div>
              <div>
                <p className="text-xl font-extrabold">
                  Biz<span className="text-blue-400">Hynt</span>
                </p>
                <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-slate-500">
                  Discover. Connect. Convert.
                </p>
              </div>
            </Link>

            <p className="mt-6 max-w-xs text-sm leading-7 text-slate-400">
              A smarter workspace for business discovery, lead management
              and sales tracking. Operated by {SITE_CONFIG.operator}.
            </p>
          </div>

          <div>
            <h4 className="mb-5 text-xs font-extrabold uppercase tracking-widest text-slate-300">
              Platform
            </h4>

            <div className="space-y-4">
              {[
                ["Features", "features"],
                ["How it works", "how-it-works"],
                ["Dashboard", "showcase"],
              ].map(([label, id]) => (
                <button
                  key={label}
                  onClick={() => scrollToSection(id)}
                  className="block text-sm text-slate-400 transition hover:text-white"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h4 className="mb-5 text-xs font-extrabold uppercase tracking-widest text-slate-300">
              Company
            </h4>

            <div className="space-y-4">
              <Link
                to="/about"
                className="block text-sm text-slate-400 transition hover:text-white"
              >
                About Us
              </Link>

              <Link
                to="/contact"
                className="block text-sm text-slate-400 transition hover:text-white"
              >
                Contact Us
              </Link>

              <button
                onClick={() => scrollToSection("audience")}
                className="block text-sm text-slate-400 transition hover:text-white"
              >
                Who it's for
              </button>

              <button
                onClick={() => scrollToSection("why-bizhynt")}
                className="block text-sm text-slate-400 transition hover:text-white"
              >
                Why BizHynt
              </button>
            </div>
          </div>

          <div>
            <h4 className="mb-5 text-xs font-extrabold uppercase tracking-widest text-slate-300">
              Legal
            </h4>

            <div className="space-y-4">
              <Link
                to="/terms"
                className="block text-sm text-slate-400 transition hover:text-white"
              >
                Terms &amp; Conditions
              </Link>

              <Link
                to="/privacy"
                className="block text-sm text-slate-400 transition hover:text-white"
              >
                Privacy Policy
              </Link>

              <Link
                to="/refund-policy"
                className="block text-sm text-slate-400 transition hover:text-white"
              >
                Refund &amp; Cancellation Policy
              </Link>
            </div>
          </div>

          <div>
            <h4 className="mb-5 text-xs font-extrabold uppercase tracking-widest text-slate-300">
              Account
            </h4>

            <div className="space-y-4">
              <Link
                to="/login"
                className="block text-sm text-slate-400 transition hover:text-white"
              >
                Login
              </Link>

              <button
                onClick={() => scrollToSection("contact")}
                className="block text-sm text-slate-400 transition hover:text-white"
              >
                Get Started
              </button>

              <a
                href={`mailto:${SITE_CONFIG.supportEmail}`}
                className="block break-all text-sm text-slate-400 transition hover:text-white"
              >
                {SITE_CONFIG.supportEmail}
              </a>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-4 pt-8 text-xs text-slate-500 sm:flex-row">
          <p>
            © {new Date().getFullYear()} BizHynt (Operated by {SITE_CONFIG.operator}). All rights reserved.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link to="/terms" className="transition hover:text-slate-300">
              Terms
            </Link>
            <Link to="/privacy" className="transition hover:text-slate-300">
              Privacy
            </Link>
            <Link to="/refund-policy" className="transition hover:text-slate-300">
              Refund Policy
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}


/* =========================================================
   LANDING PAGE
   ========================================================= */

export default function Landing() {
    useEffect(() => {
    if (window.location.hash === "#contact") {
      const timer = setTimeout(() => {
        document.getElementById("contact")?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 300);

      return () => clearTimeout(timer);
    }
  }, []);
  const homeStructuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: SITE_CONFIG.name,
        url: getCanonicalUrl("/"),
        logo: getDefaultOgImage(),
        email: SITE_CONFIG.supportEmail,
        founder: {
          "@type": "Person",
          name: SITE_CONFIG.operator,
        },
      },
      {
        "@type": "WebSite",
        name: SITE_CONFIG.name,
        url: getCanonicalUrl("/"),
      },
      {
        "@type": "SoftwareApplication",
        name: SITE_CONFIG.name,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        description:
          "B2B lead discovery, website enrichment, team ownership, follow-up tracking, and sales pipeline management SaaS platform.",
        url: getCanonicalUrl("/"),
        provider: {
          "@type": "Person",
          name: SITE_CONFIG.operator,
        },
      },
    ],
  };

  return (
    <main className="min-h-screen overflow-x-clip bg-white font-sans text-[#0B1528]">
      <SeoHead
        title="B2B Lead Discovery & Sales Pipeline CRM"
        description="BizHynt helps agencies, sales teams, and growing businesses discover targeted B2B leads, organize customer pipelines, track follow-ups, and manage conversions."
        path="/"
        structuredData={homeStructuredData}
      />
      <Navbar />

      <Hero />

      <Marquee />

      <Features />

      <HowItWorks />

      <Audience />

      <div id="showcase" className="scroll-mt-24">
        <Showcase />
      </div>

      <WhyChoose />

      <FAQ />

      <Contact />

      <Footer />
    </main>
  );
}