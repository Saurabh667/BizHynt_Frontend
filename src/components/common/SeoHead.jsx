import { useEffect } from "react";
import { getCanonicalUrl, getDefaultOgImage, SITE_CONFIG } from "../../config/siteConfig";

function upsertMeta(selector, attributes) {
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement("meta");
    document.head.appendChild(el);
  }
  Object.entries(attributes).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      el.setAttribute(key, value);
    }
  });
}

function upsertLink(rel, href) {
  let el = document.head.querySelector(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", rel);
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

/**
 * Lightweight React 19 compatible head manager for page title, canonical URL,
 * Open Graph, Twitter Card tags, robots directives, and JSON-LD structured data.
 */
export default function SeoHead({
  title,
  description,
  path = "/",
  image,
  type = "website",
  noIndex = false,
  structuredData = null,
}) {
  const fullTitle = title ? `${title} | ${SITE_CONFIG.name}` : `${SITE_CONFIG.name} — ${SITE_CONFIG.tagline}`;
  const metaDescription =
    description ||
    "BizHynt is a B2B lead discovery and sales pipeline platform helping businesses find verified prospects, organize CRM workflows, and manage customer conversions.";
  const canonicalUrl = getCanonicalUrl(path);
  const ogImage = image || getDefaultOgImage();
  const robotsValue = noIndex ? "noindex, nofollow" : "index, follow";
  const jsonLdString = structuredData ? JSON.stringify(structuredData) : null;

  useEffect(() => {
    document.title = fullTitle;

    upsertMeta('meta[name="description"]', {
      name: "description",
      content: metaDescription,
    });
    upsertMeta('meta[name="robots"]', {
      name: "robots",
      content: robotsValue,
    });
    upsertLink("canonical", canonicalUrl);

    upsertMeta('meta[property="og:site_name"]', {
      property: "og:site_name",
      content: SITE_CONFIG.name,
    });
    upsertMeta('meta[property="og:type"]', {
      property: "og:type",
      content: type,
    });
    upsertMeta('meta[property="og:title"]', {
      property: "og:title",
      content: fullTitle,
    });
    upsertMeta('meta[property="og:description"]', {
      property: "og:description",
      content: metaDescription,
    });
    upsertMeta('meta[property="og:url"]', {
      property: "og:url",
      content: canonicalUrl,
    });
    upsertMeta('meta[property="og:image"]', {
      property: "og:image",
      content: ogImage,
    });

    upsertMeta('meta[name="twitter:card"]', {
      name: "twitter:card",
      content: "summary_large_image",
    });
    upsertMeta('meta[name="twitter:title"]', {
      name: "twitter:title",
      content: fullTitle,
    });
    upsertMeta('meta[name="twitter:description"]', {
      name: "twitter:description",
      content: metaDescription,
    });
    upsertMeta('meta[name="twitter:image"]', {
      name: "twitter:image",
      content: ogImage,
    });

    const scriptId = "bizhynt-structured-data";
    let ldScript = document.getElementById(scriptId);
    if (jsonLdString) {
      if (!ldScript) {
        ldScript = document.createElement("script");
        ldScript.id = scriptId;
        ldScript.type = "application/ld+json";
        document.head.appendChild(ldScript);
      }
      ldScript.textContent = jsonLdString;
    } else if (ldScript) {
      ldScript.remove();
    }

    return () => {
      const activeScript = document.getElementById(scriptId);
      if (activeScript && jsonLdString) {
        activeScript.remove();
      }
    };
  }, [fullTitle, metaDescription, robotsValue, canonicalUrl, type, ogImage, jsonLdString]);

  return null;
}
