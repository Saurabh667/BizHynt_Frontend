import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { ArrowLeft, ArrowRight, Menu, X } from "lucide-react";
import { SITE_CONFIG } from "../../config/siteConfig";

const PUBLIC_NAV_LINKS = [
  { label: "Home", to: "/" },
  { label: "About Us", to: "/about" },
  { label: "Contact Us", to: "/contact" },
  { label: "Terms", to: "/terms" },
  { label: "Privacy", to: "/privacy" },
  { label: "Refund Policy", to: "/refund-policy" },
];

export default function PublicPageLayout({
  eyebrow,
  title,
  subtitle,
  lastUpdated = SITE_CONFIG.lastUpdated,
  children,
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [title]);

  return (
    <div className="min-h-screen overflow-x-clip bg-white font-sans text-[#0B1528]">
      <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 backdrop-blur-xl">
        <div className="mx-auto flex h-[76px] max-w-[1240px] items-center justify-between px-5 sm:px-8">
          <Link to="/" className="flex items-center gap-3">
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
                {SITE_CONFIG.tagline}
              </div>
            </div>
          </Link>

          <nav className="hidden items-center gap-6 lg:flex" aria-label="Public navigation">
            {PUBLIC_NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `text-sm font-semibold transition ${
                    isActive
                      ? "text-[#2563EB]"
                      : "text-slate-600 hover:text-[#2563EB]"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-3 lg:flex">
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700"
            >
              Login / Sign Up <ArrowRight size={15} />
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-[#0B1528] lg:hidden"
            aria-label="Toggle navigation"
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {menuOpen && (
          <div className="border-t border-slate-100 bg-white px-5 py-4 lg:hidden">
            <nav className="flex flex-col gap-1" aria-label="Mobile public navigation">
              {PUBLIC_NAV_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMenuOpen(false)}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
                      isActive
                        ? "bg-blue-50 text-[#2563EB]"
                        : "text-slate-700 hover:bg-slate-50"
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <Link
                to="/login"
                onClick={() => setMenuOpen(false)}
                className="mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-5 py-3 text-sm font-bold text-white"
              >
                Login / Sign Up <ArrowRight size={15} />
              </Link>
            </nav>
          </div>
        )}
      </header>

      <section className="border-b border-slate-200/70 bg-gradient-to-b from-slate-50 to-white py-12 sm:py-16">
        <div className="mx-auto max-w-[1000px] px-5 sm:px-8">
          <Link
            to="/"
            className="mb-5 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#2563EB] hover:underline"
          >
            <ArrowLeft size={14} /> Back to BizHynt Home
          </Link>
          {eyebrow && (
            <div>
              <span className="inline-flex items-center rounded-full bg-blue-50 px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.15em] text-[#2563EB]">
                {eyebrow}
              </span>
            </div>
          )}
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#0B1528] sm:text-4xl lg:text-5xl">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-4 max-w-3xl text-base leading-7 text-slate-600 sm:text-lg">
              {subtitle}
            </p>
          )}
          {lastUpdated && (
            <p className="mt-4 text-xs font-semibold uppercase tracking-[0.12em] text-slate-400">
              Last Updated: {lastUpdated} · Operated by {SITE_CONFIG.operator}
            </p>
          )}
        </div>
      </section>

      <main className="mx-auto max-w-[1000px] px-5 py-12 sm:px-8 sm:py-16">
        {children}
      </main>

      <footer className="bg-[#081221] text-white">
        <div className="mx-auto max-w-[1240px] px-5 pb-8 pt-14 sm:px-8">
          <div className="grid gap-10 border-b border-white/10 pb-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
            <div>
              <Link to="/" className="flex items-center gap-3">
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
                    {SITE_CONFIG.tagline}
                  </p>
                </div>
              </Link>
              <p className="mt-5 max-w-xs text-sm leading-7 text-slate-400">
                A smarter workspace for business discovery, lead management, and sales tracking, operated by {SITE_CONFIG.operator}.
              </p>
            </div>

            <div>
              <h4 className="mb-4 text-xs font-extrabold uppercase tracking-widest text-slate-300">
                Company
              </h4>
              <div className="space-y-3">
                <Link to="/" className="block text-sm text-slate-400 transition hover:text-white">
                  Home
                </Link>
                <Link to="/about" className="block text-sm text-slate-400 transition hover:text-white">
                  About Us
                </Link>
                <Link to="/contact" className="block text-sm text-slate-400 transition hover:text-white">
                  Contact Us
                </Link>
              </div>
            </div>

            <div>
              <h4 className="mb-4 text-xs font-extrabold uppercase tracking-widest text-slate-300">
                Legal
              </h4>
              <div className="space-y-3">
                <Link to="/terms" className="block text-sm text-slate-400 transition hover:text-white">
                  Terms &amp; Conditions
                </Link>
                <Link to="/privacy" className="block text-sm text-slate-400 transition hover:text-white">
                  Privacy Policy
                </Link>
                <Link to="/refund-policy" className="block text-sm text-slate-400 transition hover:text-white">
                  Refund &amp; Cancellation Policy
                </Link>
              </div>
            </div>

            <div>
              <h4 className="mb-4 text-xs font-extrabold uppercase tracking-widest text-slate-300">
                Support &amp; Account
              </h4>
              <div className="space-y-3">
                <Link to="/login" className="block text-sm text-slate-400 transition hover:text-white">
                  Login / Sign Up
                </Link>
                <a
                  href={`mailto:${SITE_CONFIG.supportEmail}`}
                  className="block break-all text-sm text-slate-400 transition hover:text-white"
                >
                  {SITE_CONFIG.supportEmail}
                </a>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center justify-between gap-4 pt-7 text-xs text-slate-500 sm:flex-row">
            <p>© {new Date().getFullYear()} BizHynt (Operated by {SITE_CONFIG.operator}). All rights reserved.</p>
            <p>Built to help businesses grow.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
