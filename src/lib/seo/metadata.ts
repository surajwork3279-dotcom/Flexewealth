import type { Metadata } from "next";
import type {
  BlogPost,
  PageRecord,
  SeoConfig,
  SiteGlobalSettings,
  TrackingSettings,
} from "@/lib/cms/types";

export function resolveAbsoluteUrl(urlOrPath: string, siteUrl: string): string {
  const cleanSite = siteUrl.replace(/\/+$/, "");
  const trimmed = (urlOrPath || "").trim();
  if (!trimmed) return `${cleanSite}/`;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const withSlash = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return `${cleanSite}${withSlash}`;
}

export interface BuildMetadataArgs {
  title: string;
  description: string;
  slug: string; // e.g. "/" or "/about" or "/blogs/my-post"
  seo?: Partial<SeoConfig>;
  globalSettings: SiteGlobalSettings;
  trackingSettings?: TrackingSettings;
  isPreview?: boolean;
  publishedTime?: string | null;
  modifiedTime?: string | null;
  authors?: string[];
  tags?: string[];
}

export function buildPageMetadata({
  title,
  description,
  slug,
  seo,
  globalSettings,
  trackingSettings,
  isPreview = false,
  publishedTime,
  modifiedTime,
  authors,
  tags,
}: BuildMetadataArgs): Metadata {
  const siteUrl = (globalSettings.siteUrl || "https://flexewealth.com").replace(
    /\/+$/,
    ""
  );
  const normalizedSlug =
    slug === "/" ? "/" : slug.startsWith("/") ? slug : `/${slug}`;
  const defaultCanonical =
    normalizedSlug === "/" ? `${siteUrl}/` : `${siteUrl}${normalizedSlug}`;

  const resolvedTitle =
    seo?.metaTitle?.trim() ||
    (title.includes(globalSettings.brandName)
      ? title
      : `${title}${globalSettings.defaultMetaTitleSuffix || " | Flexewealth"}`);

  const resolvedDescription =
    seo?.metaDescription?.trim() ||
    description?.trim() ||
    globalSettings.defaultMetaDescription;

  const useAutoCanonical = seo?.autoCanonical !== false;
  const canonical =
    !useAutoCanonical && seo?.canonicalUrl?.trim()
      ? resolveAbsoluteUrl(seo.canonicalUrl.trim(), siteUrl)
      : defaultCanonical;

  const discourage = Boolean(globalSettings.discourageSearchEngines);
  const robotsIndex =
    isPreview || discourage ? false : seo?.robotsIndex !== false;
  const robotsFollow =
    isPreview || discourage ? false : seo?.robotsFollow !== false;

  const ogTitle = seo?.ogTitle?.trim() || resolvedTitle;
  const ogDescription = seo?.ogDescription?.trim() || resolvedDescription;
  const ogImageRaw = seo?.ogImage?.trim() || globalSettings.defaultOgImage;
  const ogImage = ogImageRaw
    ? resolveAbsoluteUrl(ogImageRaw, siteUrl)
    : undefined;
  const ogImageAlt =
    seo?.ogImageAlt?.trim() ||
    globalSettings.defaultOgImageAlt ||
    resolvedTitle;
  const ogUrl = seo?.ogUrl?.trim()
    ? resolveAbsoluteUrl(seo.ogUrl.trim(), siteUrl)
    : canonical;
  const ogType = seo?.ogType === "article" ? "article" : "website";

  const twitterCard =
    seo?.twitterCard === "summary" ? "summary" : "summary_large_image";
  const twitterTitle = seo?.twitterTitle?.trim() || ogTitle;
  const twitterDescription = seo?.twitterDescription?.trim() || ogDescription;
  const twitterImageRaw = seo?.twitterImage?.trim() || ogImageRaw;
  const twitterImage = twitterImageRaw
    ? resolveAbsoluteUrl(twitterImageRaw, siteUrl)
    : undefined;

  const verificationOther: Record<string, string> = {};
  if (trackingSettings?.bingSiteVerification?.trim()) {
    verificationOther["msvalidate.01"] =
      trackingSettings.bingSiteVerification.trim();
  }

  const metadata: Metadata = {
    metadataBase: new URL(siteUrl),
    title: resolvedTitle,
    description: resolvedDescription,
    alternates: {
      canonical,
    },
    robots: {
      index: robotsIndex,
      follow: robotsFollow,
      noarchive: Boolean(seo?.robotsNoArchive),
      nosnippet: Boolean(seo?.robotsNoSnippet),
      "max-image-preview": seo?.robotsMaxImagePreview || "large",
    },
    openGraph: {
      title: ogTitle,
      description: ogDescription,
      url: ogUrl,
      siteName: globalSettings.brandName || "Flexewealth",
      type: ogType,
      ...(ogType === "article" && publishedTime
        ? {
            publishedTime,
            ...(modifiedTime ? { modifiedTime } : {}),
            ...(authors && authors.length > 0 ? { authors } : {}),
            ...(tags && tags.length > 0 ? { tags } : {}),
          }
        : {}),
      ...(ogImage
        ? {
            images: [
              {
                url: ogImage,
                alt: ogImageAlt,
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: twitterCard,
      title: twitterTitle,
      description: twitterDescription,
      ...(twitterImage ? { images: [twitterImage] } : {}),
    },
  };

  if (
    trackingSettings?.googleSiteVerification?.trim() ||
    Object.keys(verificationOther).length > 0
  ) {
    metadata.verification = {
      ...(trackingSettings?.googleSiteVerification?.trim()
        ? { google: trackingSettings.googleSiteVerification.trim() }
        : {}),
      ...(Object.keys(verificationOther).length > 0
        ? { other: verificationOther }
        : {}),
    };
  }

  return metadata;
}

export interface PageImageAuditItem {
  key: string;
  location: string;
  url: string;
  altText: string;
}

export function extractPageImagesForAudit(
  page: PageRecord
): PageImageAuditItem[] {
  const items: PageImageAuditItem[] = [];

  if (page.content.heroImage) {
    items.push({
      key: "heroImage",
      location: "Hero Image",
      url: page.content.heroImage,
      altText: page.content.heroImageAlt || "",
    });
  }
  if (page.seo.ogImage) {
    items.push({
      key: "seo.ogImage",
      location: "Open Graph (OG) Image",
      url: page.seo.ogImage,
      altText: page.seo.ogImageAlt || "",
    });
  }

  page.content.sections.forEach((sec, secIdx) => {
    if (sec.type === "banner" && sec.imageUrl) {
      items.push({
        key: `section:${sec.id}:image`,
        location: `Section #${secIdx + 1} (Banner)`,
        url: sec.imageUrl,
        altText: sec.imageAlt || "",
      });
    } else if (sec.type === "text_image" && sec.imageUrl) {
      items.push({
        key: `section:${sec.id}:image`,
        location: `Section #${secIdx + 1} (Text & Image)`,
        url: sec.imageUrl,
        altText: sec.imageAlt || "",
      });
    } else if (sec.type === "services_grid") {
      sec.cards.forEach((card, cardIdx) => {
        if (card.imageUrl) {
          items.push({
            key: `section:${sec.id}:card:${card.id}`,
            location: `Section #${secIdx + 1} · Card #${cardIdx + 1} (${card.title || "Card"})`,
            url: card.imageUrl,
            altText: card.imageAlt || "",
          });
        }
      });
    } else if (sec.type === "location_block") {
      sec.locations.forEach((loc, locIdx) => {
        if (loc.imageUrl) {
          items.push({
            key: `section:${sec.id}:location:${loc.id}`,
            location: `Section #${secIdx + 1} · Location #${locIdx + 1} (${loc.name || "Location"})`,
            url: loc.imageUrl,
            altText: loc.imageAlt || "",
          });
        }
      });
    } else if (sec.type === "testimonials") {
      sec.items.forEach((item, tIdx) => {
        if (item.avatarUrl) {
          items.push({
            key: `section:${sec.id}:testimonial:${item.id}`,
            location: `Section #${secIdx + 1} · Testimonial #${tIdx + 1}`,
            url: item.avatarUrl,
            altText: item.avatarAlt || "",
          });
        }
      });
    }
  });

  return items;
}

export function extractBlogImagesForAudit(blog: BlogPost): PageImageAuditItem[] {
  const items: PageImageAuditItem[] = [];
  if (blog.coverImage) {
    items.push({
      key: "coverImage",
      location: "Featured Cover Image",
      url: blog.coverImage,
      altText: blog.featuredImageAlt || "",
    });
  }
  if (blog.seo.ogImage && blog.seo.ogImage !== blog.coverImage) {
    items.push({
      key: "seo.ogImage",
      location: "Open Graph (OG) Image",
      url: blog.seo.ogImage,
      altText: blog.seo.ogImageAlt || "",
    });
  }

  // Detect inline <img> tags inside rich HTML content
  const imgRegex = /<img\b[^>]*>/gi;
  let match: RegExpExecArray | null;
  let idx = 0;
  while ((match = imgRegex.exec(blog.content || "")) !== null) {
    const tag = match[0];
    const srcMatch = /\bsrc\s*=\s*["']([^"']+)["']/i.exec(tag);
    const altMatch = /\balt\s*=\s*["']([^"']*)["']/i.exec(tag);
    if (srcMatch?.[1]) {
      idx += 1;
      items.push({
        key: `inline:${idx}`,
        location: `Inline Content Image #${idx}`,
        url: srcMatch[1],
        altText: altMatch?.[1] ?? "",
      });
    }
  }
  return items;
}

export function computeSeoHealthScore(input: {
  metaTitle?: string;
  metaDescription?: string;
  ogImage?: string;
  missingAltCount: number;
  schemaErrorCount: number;
  robotsIndex: boolean;
}): { score: number; status: "good" | "needs_work" | "issues"; notes: string[] } {
  let score = 100;
  const notes: string[] = [];

  const titleLen = (input.metaTitle || "").trim().length;
  const descLen = (input.metaDescription || "").trim().length;

  if (titleLen === 0) {
    score -= 25;
    notes.push("Missing Meta Title");
  } else if (titleLen < 30 || titleLen > 65) {
    score -= 10;
    notes.push(`Meta Title length (${titleLen} chars) outside ideal 30–60 range`);
  }

  if (descLen === 0) {
    score -= 25;
    notes.push("Missing Meta Description");
  } else if (descLen < 80 || descLen > 165) {
    score -= 10;
    notes.push(
      `Meta Description length (${descLen} chars) outside ideal 120–160 range`
    );
  }

  if (!input.ogImage?.trim()) {
    score -= 10;
    notes.push("Using global fallback OG image");
  }

  if (input.missingAltCount > 0) {
    score -= Math.min(20, input.missingAltCount * 10);
    notes.push(`${input.missingAltCount} image(s) missing ALT text`);
  }

  if (input.schemaErrorCount > 0) {
    score -= 20;
    notes.push(`${input.schemaErrorCount} Schema JSON-LD error(s)`);
  }

  if (!input.robotsIndex) {
    notes.push("Page is currently set to noindex");
  }

  const clamped = Math.max(0, score);
  const status =
    clamped >= 80 && input.schemaErrorCount === 0
      ? "good"
      : clamped >= 55
        ? "needs_work"
        : "issues";
  return { score: clamped, status, notes };
}
