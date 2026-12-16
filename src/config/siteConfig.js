const DEFAULT_SITE_URL = "https://bizhynt.vercel.app";

export const SITE_CONFIG = {
  name: "BizHynt",
  tagline: "Discover. Connect. Convert.",
  operator: "Saurabh Yadav",
  supportEmail: "saurav000667@gmail.com",
  whatsappNumber: "919889709558",
  whatsappDisplay: "+91 9889709558",
  siteUrl: (import.meta.env.VITE_SITE_URL || DEFAULT_SITE_URL).replace(/\/+$/, ""),
  logoPath: "/logoBizHynt.png",
  lastUpdated: "December 16, 2026",
};

export function getCanonicalUrl(pathname = "/") {
  const cleanPath =
    pathname === "/" ? "/" : `/${String(pathname).replace(/^\/+|\/+$/g, "")}`;
  return `${SITE_CONFIG.siteUrl}${cleanPath}`;
}

export function getDefaultOgImage() {
  return `${SITE_CONFIG.siteUrl}${SITE_CONFIG.logoPath}`;
}
