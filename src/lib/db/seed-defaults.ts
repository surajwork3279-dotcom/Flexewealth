import {
  ECOSYSTEM_URLS,
  FAQ_ITEMS,
  WHATSAPP_URL,
} from "@/data/content";
import { PROPERTY_DETAILS, SERVICE_DETAILS } from "@/data/details";
import { SEED_BLOG_POSTS } from "@/lib/blogs/seed";
import { BLOG_CATEGORIES, slugify } from "@/lib/blogs/types";
import {
  type BlogPost,
  type BlogTaxonomy,
  type CmsSettingsBundle,
  type GlobalFaqItem,
  type OfferingsCatalogSettings,
  type PageRecord,
  type RobotsTxtSettings,
  type SchemaEntity,
  type SiteGlobalSettings,
  type TestimonialItem,
  type TrackingSettings,
  createDefaultSeoConfig,
} from "@/lib/cms/types";

export const DEFAULT_SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://flexewealth.com"
).replace(/\/+$/, "");

export function getDefaultSiteGlobalSettings(): SiteGlobalSettings {
  return {
    brandName: "Flexewealth",
    brandSubtitle: "PORTFOLIO MANAGEMENT",
    siteUrl: DEFAULT_SITE_URL,
    defaultMetaTitleSuffix: " | Flexewealth",
    defaultMetaDescription:
      "Flexewealth advises Family Offices, HNIs, Private Investors, and Corporates on strategic real estate investments, yield monetization, and end-to-end asset stewardship in Gurugram and Delhi NCR.",
    defaultOgImage: "/images/commercial-office.jpg",
    defaultOgImageAlt:
      "Flexewealth Real Estate Portfolio Management — Gurugram & Delhi NCR",
    corporateOfficeAddress:
      "1st Floor, Plot No 44, Sector 44, near HUDA City Centre, Gurugram, Haryana, India 122003",
    registeredOfficeAddress:
      "505, 5th Floor, Eros City Square, Sector 49, Rosewood City, Gurugram, Haryana, India 122018",
    whatsappUrl: WHATSAPP_URL,
    socialLinks: [
      {
        id: "social-linkedin",
        label: "LinkedIn",
        href: "https://www.linkedin.com/company/flexettle",
      },
      {
        id: "social-facebook",
        label: "Facebook",
        href: "https://www.facebook.com/flexettle",
      },
      {
        id: "social-instagram",
        label: "Instagram",
        href: "https://www.instagram.com/flexettle",
      },
      {
        id: "social-x",
        label: "X",
        href: "https://www.twitter.com/flexettle",
      },
    ],
    copyrightText:
      "© 2026 Flexewealth (A Flexettle Initiative · Gangaur Realtech and Relocations Pvt Ltd). All rights reserved.",
    discourageSearchEngines: true,
    customGlobalHead: "",
    customGlobalFooter: "",
  };
}

export function getDefaultNavigationSettings(): CmsSettingsBundle["navigation"] {
  return {
    ecosystemLabel: "FLEXETTLE ECOSYSTEM:",
    ecosystemLinks: [
      {
        id: "eco-flexettle",
        label: "Corporate Real Estate Advisory (Flexettle)",
        href: ECOSYSTEM_URLS.flexettle,
        enabled: true,
      },
      {
        id: "eco-flexespaces",
        label: "Coworking & Coliving Spaces (Flexespaces)",
        href: ECOSYSTEM_URLS.flexespace,
        enabled: true,
      },
    ],
    headerLinks: [
      {
        id: "nav-about",
        label: "About Us",
        href: "/about",
        enabled: true,
        openInNewTab: false,
      },
      {
        id: "nav-clients",
        label: "Clients",
        href: "/#who-we-serve",
        enabled: true,
        openInNewTab: false,
      },
      {
        id: "nav-services",
        label: "Services",
        href: "/#services",
        enabled: true,
        openInNewTab: false,
      },
      {
        id: "nav-approach",
        label: "Approach",
        href: "/#why-flexwealth",
        enabled: true,
        openInNewTab: false,
      },
      {
        id: "nav-blogs",
        label: "Blogs",
        href: "/blogs",
        enabled: true,
        openInNewTab: false,
      },
      {
        id: "nav-faqs",
        label: "FAQs",
        href: "/#faqs",
        enabled: true,
        openInNewTab: false,
      },
    ],
    headerCtaLabel: "Book a Video Call",
    headerCtaHref: "/#book-call",
    footerAssociateLinks: [
      {
        id: "fa-partner",
        label: "Partner With Us (Family Offices & HNIs)",
        href: "#partner",
        action: "partner_modal",
        enabled: true,
      },
      {
        id: "fa-mandates",
        label: "Institutional & Corporate Mandates",
        href: "/#who-we-serve",
        action: "link",
        enabled: true,
      },
      {
        id: "fa-monetization",
        label: "Asset Monetization Inquiries",
        href: "/services/property-monetization",
        action: "link",
        enabled: true,
      },
      {
        id: "fa-careers",
        label: "Careers",
        href: "/careers",
        action: "careers_modal",
        enabled: true,
      },
    ],
    footerRelevantLinks: [
      { id: "fr-home", label: "Home", href: "/#top", action: "link", enabled: true },
      { id: "fr-about", label: "About Us", href: "/about", action: "link", enabled: true },
      { id: "fr-clients", label: "Clients", href: "/#who-we-serve", action: "link", enabled: true },
      { id: "fr-services", label: "Services", href: "/#services", action: "link", enabled: true },
      { id: "fr-assets", label: "Asset Classes", href: "/#asset-classes", action: "link", enabled: true },
      { id: "fr-approach", label: "Approach", href: "/#why-flexwealth", action: "link", enabled: true },
      { id: "fr-blogs", label: "Blogs", href: "/blogs", action: "link", enabled: true },
      { id: "fr-faqs", label: "FAQs", href: "/#faqs", action: "link", enabled: true },
      { id: "fr-call", label: "Book a Video Call", href: "/#book-call", action: "link", enabled: true },
    ],
    footerOtherVerticals: [
      {
        id: "fv-flexettle",
        label: "Corporate Real Estate Advisory — Flexettle",
        href: ECOSYSTEM_URLS.flexettle,
        action: "link",
        openInNewTab: true,
        enabled: true,
      },
      {
        id: "fv-flexespaces",
        label: "Managed Coworking & Coliving — Flexespaces",
        href: ECOSYSTEM_URLS.flexespace,
        action: "link",
        openInNewTab: true,
        enabled: true,
      },
    ],
  };
}

export function getDefaultRobotsTxtSettings(): RobotsTxtSettings {
  return {
    mode: "structured",
    disallowPaths: ["/admin", "/admin/", "/api/"],
    botRules: [
      { userAgent: "Googlebot", allow: true },
      { userAgent: "Bingbot", allow: true },
      { userAgent: "GPTBot", allow: true },
      { userAgent: "OAI-SearchBot", allow: true },
      { userAgent: "ChatGPT-User", allow: true },
      { userAgent: "Google-Extended", allow: true },
      { userAgent: "ClaudeBot", allow: true },
      { userAgent: "anthropic-ai", allow: true },
      { userAgent: "PerplexityBot", allow: true },
    ],
    customRawRules: "",
  };
}

export function getDefaultTrackingSettings(): TrackingSettings {
  return {
    gtmContainerId: "",
    gtmEnabled: false,
    ga4MeasurementId: "",
    ga4Enabled: false,
    googleAdsConversionId: "",
    googleAdsConversionLabel: "",
    googleAdsEnabled: false,
    metaPixelId: "",
    metaPixelEnabled: false,
    googleSiteVerification: "",
    bingSiteVerification: "",
    customTags: [],
  };
}

export function getDefaultGlobalFaqs(): GlobalFaqItem[] {
  return FAQ_ITEMS.map((item, idx) => ({
    id: `faq-home-${idx + 1}`,
    question: item.question,
    answer: item.answerParts.map((part) => part.text).join(""),
    defaultOpen: Boolean(item.defaultOpen),
  }));
}

export function getDefaultGlobalTestimonials(): TestimonialItem[] {
  return [
    {
      id: "testimonial-1",
      quote:
        "Flexewealth structured our commercial floor acquisition on Golf Course Road with institutional diligence and secured a marquee MNC tenant before closing.",
      authorName: "Managing Principal",
      roleCompany: "Private Family Office · Gurugram",
      avatarUrl: "",
      avatarAlt: "",
      tag: "Real Estate Investments",
      rating: 5,
    },
    {
      id: "testimonial-2",
      quote:
        "Having a single accountable partner oversee quarterly asset inspections, vendor SLAs, and lease renewals turned our NCR holdings into a genuinely hands-free yield portfolio.",
      authorName: "NRI Portfolio Investor",
      roleCompany: "Singapore & Delhi NCR",
      avatarUrl: "",
      avatarAlt: "",
      tag: "Property Management",
      rating: 5,
    },
    {
      id: "testimonial-3",
      quote:
        "Their Leased-to-Divest strategy lifted our realized exit multiple significantly above vacant offers while keeping the entire disposition completely confidential.",
      authorName: "Director, Corporate Strategy",
      roleCompany: "Enterprise Occupier · Cyber City",
      avatarUrl: "",
      avatarAlt: "",
      tag: "Property Monetization",
      rating: 5,
    },
  ];
}

export function getDefaultOfferingsCatalog(): OfferingsCatalogSettings {
  return {
    services: SERVICE_DETAILS.map((s) => ({
      ...s,
      idealFor: [...s.idealFor],
      deliverables: s.deliverables.map((d) => ({ ...d, bullets: [...d.bullets] })),
      processSteps: s.processSteps.map((p) => ({ ...p })),
      faqs: s.faqs.map((f) => ({ ...f })),
    })),
    properties: PROPERTY_DETAILS.map((p) => ({
      ...p,
      corridors: [...p.corridors],
      highlights: p.highlights.map((h) => ({ ...h })),
      diligenceChecklist: [...p.diligenceChecklist],
      lifecycleStrategies: p.lifecycleStrategies.map((l) => ({ ...l })),
      faqs: p.faqs.map((f) => ({ ...f })),
    })),
  };
}

export function getDefaultSettingsBundle(): CmsSettingsBundle {
  return {
    site_global: getDefaultSiteGlobalSettings(),
    navigation: getDefaultNavigationSettings(),
    robots_txt: getDefaultRobotsTxtSettings(),
    tracking: getDefaultTrackingSettings(),
    global_testimonials: getDefaultGlobalTestimonials(),
    global_faqs: getDefaultGlobalFaqs(),
    offerings_catalog: getDefaultOfferingsCatalog(),
  };
}

function makeOrgSchema(siteUrl: string): SchemaEntity {
  return {
    id: "schema-org-home",
    label: "Flexewealth Organization",
    schemaType: "Organization",
    enabled: true,
    isAutoGenerated: false,
    jsonLd: JSON.stringify(
      {
        "@context": "https://schema.org",
        "@type": ["FinancialService", "Organization"],
        "@id": `${siteUrl}/#organization`,
        name: "Flexewealth",
        alternateName: "Flexewealth Real Estate Portfolio Management",
        url: siteUrl,
        logo: `${siteUrl}/icon.svg`,
        image: `${siteUrl}/images/commercial-office.jpg`,
        description:
          "Flexewealth advises Family Offices, HNIs, Private Investors, and Corporates on strategic real estate investments, yield monetization, and end-to-end asset stewardship in Gurugram and Delhi NCR.",
        founder: {
          "@type": "Person",
          name: "Suraj Sharma",
          jobTitle: "Founder & Principal Portfolio Manager",
        },
        parentOrganization: {
          "@type": "Organization",
          name: "Gangaur Realtech and Relocations Pvt Ltd",
        },
        areaServed: [
          { "@type": "City", name: "Gurugram" },
          { "@type": "AdministrativeArea", name: "Delhi NCR" },
        ],
        address: {
          "@type": "PostalAddress",
          streetAddress:
            "1st Floor, Plot No 44, Sector 44, near HUDA City Centre",
          addressLocality: "Gurugram",
          addressRegion: "Haryana",
          postalCode: "122003",
          addressCountry: "IN",
        },
        sameAs: [
          "https://www.linkedin.com/company/flexettle",
          "https://www.facebook.com/flexettle",
          "https://www.instagram.com/flexettle",
          "https://www.twitter.com/flexettle",
        ],
      },
      null,
      2
    ),
  };
}

function makeWebSiteSchema(siteUrl: string): SchemaEntity {
  return {
    id: "schema-website-home",
    label: "Flexewealth WebSite",
    schemaType: "WebSite",
    enabled: true,
    isAutoGenerated: false,
    jsonLd: JSON.stringify(
      {
        "@context": "https://schema.org",
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        name: "Flexewealth",
        url: siteUrl,
        publisher: {
          "@id": `${siteUrl}/#organization`,
        },
      },
      null,
      2
    ),
  };
}

function makeWebPageSchema(
  id: string,
  name: string,
  description: string,
  slug: string,
  siteUrl: string
): SchemaEntity {
  const url = slug === "/" ? `${siteUrl}/` : `${siteUrl}${slug}`;
  return {
    id,
    label: `${name} WebPage`,
    schemaType: "WebPage",
    enabled: true,
    isAutoGenerated: false,
    jsonLd: JSON.stringify(
      {
        "@context": "https://schema.org",
        "@type": "WebPage",
        "@id": `${url}#webpage`,
        name,
        description,
        url,
        isPartOf: { "@id": `${siteUrl}/#website` },
      },
      null,
      2
    ),
  };
}

function makeBreadcrumbSchema(
  id: string,
  items: Array<{ name: string; path: string }>,
  siteUrl: string
): SchemaEntity {
  return {
    id,
    label: "BreadcrumbList",
    schemaType: "BreadcrumbList",
    enabled: true,
    isAutoGenerated: false,
    jsonLd: JSON.stringify(
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: items.map((item, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: item.name,
          item: item.path === "/" ? `${siteUrl}/` : `${siteUrl}${item.path}`,
        })),
      },
      null,
      2
    ),
  };
}

export function getSeedPages(siteUrl = DEFAULT_SITE_URL): PageRecord[] {
  const now = new Date().toISOString();

  const homePage: PageRecord = {
    id: "page-home",
    slug: "/",
    parentId: null,
    title: "Home",
    pageType: "system",
    status: "published",
    sortOrder: 0,
    content: {
      eyebrow: "Real Estate Portfolio Management · Gurugram & Delhi NCR",
      h1: "Institutional Discipline for Private & Corporate Real Estate Portfolios.",
      intro:
        "Flexewealth advises Family Offices, HNIs, Private Investors, and Corporates on strategic real estate investments, yield monetization, and end-to-end asset stewardship—turning physical real estate into a compounding, hands-free financial asset.",
      heroImage: "/images/hero-bg.webp",
      heroImageAlt: "",
      sections: [],
    },
    seo: createDefaultSeoConfig({
      metaTitle:
        "Flexewealth — Real Estate Portfolio Management | Gurugram & Delhi NCR",
      metaDescription:
        "Flexewealth advises Family Offices, HNIs, Private Investors, and Corporates on strategic real estate investments, yield monetization, and end-to-end asset stewardship in Gurugram and Delhi NCR.",
      ogTitle:
        "Flexewealth — Real Estate Portfolio Management | Gurugram & Delhi NCR",
      ogDescription:
        "Flexewealth advises Family Offices, HNIs, Private Investors, and Corporates on strategic real estate investments, yield monetization, and end-to-end asset stewardship in Gurugram and Delhi NCR.",
      ogImage: "/images/commercial-office.jpg",
      ogImageAlt:
        "Flexewealth Real Estate Portfolio Management — Gurugram & Delhi NCR",
    }),
    schemas: [makeOrgSchema(siteUrl), makeWebSiteSchema(siteUrl)],
    customHead: "",
    customFooter: "",
    sitemapInclude: true,
    sitemapPriority: 1.0,
    sitemapChangefreq: "weekly",
    isDeletable: false,
    publishedAt: now,
    createdBy: "system",
    updatedBy: "system",
    createdAt: now,
    updatedAt: now,
  };

  const aboutPage: PageRecord = {
    id: "page-about",
    slug: "/about",
    parentId: null,
    title: "About Us",
    pageType: "system",
    status: "published",
    sortOrder: 1,
    content: {
      eyebrow: "About Flexewealth · Gurugram & Delhi NCR",
      h1: "Built on Alignment, Clarity, and Long-Term Stewardship.",
      intro:
        "Flexewealth is a boutique real estate portfolio management practice advising Family Offices, HNIs, Private Investors, and Corporates across Gurugram and Delhi NCR—replacing transactional brokerage friction with institutional underwriting and hands-free asset care.",
      heroImage: "/images/principal-suraj-sharma.jpg",
      heroImageAlt:
        "Suraj Sharma, Founder and Principal Portfolio Manager at Flexewealth",
      sections: [],
    },
    seo: createDefaultSeoConfig({
      metaTitle: "About Us — Flexewealth | Real Estate Portfolio Management",
      metaDescription:
        "Learn about Flexewealth, Founder & Principal Portfolio Manager Suraj Sharma, our institutional investment philosophy, Vision & Mission, and the Flex Family Ecosystem in Gurugram & Delhi NCR.",
      ogImage: "/images/principal-suraj-sharma.jpg",
      ogImageAlt:
        "Suraj Sharma, Founder and Principal Portfolio Manager at Flexewealth",
    }),
    schemas: [
      makeWebPageSchema(
        "schema-webpage-about",
        "About Us — Flexewealth",
        "Learn about Flexewealth, Founder & Principal Portfolio Manager Suraj Sharma, and our investment philosophy.",
        "/about",
        siteUrl
      ),
      makeBreadcrumbSchema(
        "schema-bc-about",
        [
          { name: "Home", path: "/" },
          { name: "About Us", path: "/about" },
        ],
        siteUrl
      ),
    ],
    customHead: "",
    customFooter: "",
    sitemapInclude: true,
    sitemapPriority: 0.9,
    sitemapChangefreq: "monthly",
    isDeletable: false,
    publishedAt: now,
    createdBy: "system",
    updatedBy: "system",
    createdAt: now,
    updatedAt: now,
  };

  const servicePages: PageRecord[] = SERVICE_DETAILS.map((svc, idx) => ({
    id: `page-service-${svc.slug}`,
    slug: `/services/${svc.slug}`,
    parentId: null,
    title: svc.title,
    pageType: "service",
    status: "published",
    sortOrder: 10 + idx,
    content: {
      eyebrow: svc.badge,
      h1: svc.title,
      intro: svc.heroDescription,
      sections: [],
    },
    seo: createDefaultSeoConfig({
      metaTitle: svc.metaTitle,
      metaDescription: svc.metaDescription,
      ogImage: "/images/commercial-office.jpg",
      ogImageAlt: `${svc.title} — Flexewealth`,
    }),
    schemas: [
      {
        id: `schema-service-${svc.slug}`,
        label: `${svc.title} Service`,
        schemaType: "Service",
        enabled: true,
        isAutoGenerated: false,
        jsonLd: JSON.stringify(
          {
            "@context": "https://schema.org",
            "@type": "Service",
            name: svc.title,
            serviceType: svc.title,
            description: svc.metaDescription,
            provider: {
              "@type": "Organization",
              name: "Flexewealth",
              url: siteUrl,
            },
            areaServed: [
              { "@type": "City", name: "Gurugram" },
              { "@type": "AdministrativeArea", name: "Delhi NCR" },
            ],
            url: `${siteUrl}/services/${svc.slug}`,
          },
          null,
          2
        ),
      },
      makeBreadcrumbSchema(
        `schema-bc-service-${svc.slug}`,
        [
          { name: "Home", path: "/" },
          { name: svc.title, path: `/services/${svc.slug}` },
        ],
        siteUrl
      ),
    ],
    customHead: "",
    customFooter: "",
    sitemapInclude: true,
    sitemapPriority: 0.9,
    sitemapChangefreq: "monthly",
    isDeletable: false,
    publishedAt: now,
    createdBy: "system",
    updatedBy: "system",
    createdAt: now,
    updatedAt: now,
  }));

  const assetClassPages: PageRecord[] = PROPERTY_DETAILS.map((prop, idx) => ({
    id: `page-property-${prop.slug}`,
    slug: `/properties/${prop.slug}`,
    parentId: null,
    title: prop.title,
    pageType: "asset_class",
    status: "published",
    sortOrder: 20 + idx,
    content: {
      eyebrow: prop.eyebrow,
      h1: prop.title,
      intro: prop.heroDescription,
      heroImage: prop.image,
      heroImageAlt: prop.alt,
      sections: [],
    },
    seo: createDefaultSeoConfig({
      metaTitle: prop.metaTitle,
      metaDescription: prop.metaDescription,
      ogImage: prop.image,
      ogImageAlt: prop.alt,
    }),
    schemas: [
      makeWebPageSchema(
        `schema-webpage-prop-${prop.slug}`,
        prop.title,
        prop.metaDescription,
        `/properties/${prop.slug}`,
        siteUrl
      ),
      makeBreadcrumbSchema(
        `schema-bc-prop-${prop.slug}`,
        [
          { name: "Home", path: "/" },
          { name: prop.title, path: `/properties/${prop.slug}` },
        ],
        siteUrl
      ),
    ],
    customHead: "",
    customFooter: "",
    sitemapInclude: true,
    sitemapPriority: 0.85,
    sitemapChangefreq: "monthly",
    isDeletable: false,
    publishedAt: now,
    createdBy: "system",
    updatedBy: "system",
    createdAt: now,
    updatedAt: now,
  }));

  const blogsPage: PageRecord = {
    id: "page-blogs",
    slug: "/blogs",
    parentId: null,
    title: "Flexewealth Journal & Blogs",
    pageType: "system",
    status: "published",
    sortOrder: 30,
    content: {
      eyebrow: "INSIGHTS & PERSPECTIVES",
      h1: "The Flexewealth Journal.",
      intro:
        "Practical institutional notes on Gurugram commercial real estate, yield structuring, title compliance, and long-term asset stewardship.",
      sections: [],
    },
    seo: createDefaultSeoConfig({
      metaTitle:
        "Flexewealth Journal & Blogs — Insights | Gurugram & Delhi NCR",
      metaDescription:
        "Practical notes on Gurugram commercial real estate, rental yields, title due diligence, and long-term portfolio stewardship from Flexewealth.",
      ogImage: "/images/commercial-office.jpg",
      ogImageAlt: "The Flexewealth Journal",
    }),
    schemas: [
      makeWebPageSchema(
        "schema-webpage-blogs",
        "The Flexewealth Journal",
        "Practical notes on Gurugram commercial real estate, rental yields, title due diligence, and long-term portfolio stewardship.",
        "/blogs",
        siteUrl
      ),
      makeBreadcrumbSchema(
        "schema-bc-blogs",
        [
          { name: "Home", path: "/" },
          { name: "Blogs", path: "/blogs" },
        ],
        siteUrl
      ),
    ],
    customHead: "",
    customFooter: "",
    sitemapInclude: true,
    sitemapPriority: 0.9,
    sitemapChangefreq: "weekly",
    isDeletable: false,
    publishedAt: now,
    createdBy: "system",
    updatedBy: "system",
    createdAt: now,
    updatedAt: now,
  };

  const careersPage: PageRecord = {
    id: "page-careers",
    slug: "/careers",
    parentId: null,
    title: "Careers",
    pageType: "system",
    status: "published",
    sortOrder: 31,
    content: {
      eyebrow: "CAREERS AT FLEXEWEALTH",
      h1: "Build an Institutional Career in Private Real Estate Stewardship.",
      intro:
        "We operate a lean, principal-led practice in Gurugram where rigor, discretion, and long-term client alignment matter far more than transactional volume.",
      sections: [],
    },
    seo: createDefaultSeoConfig({
      metaTitle: "Careers — Flexewealth | Real Estate Portfolio Management",
      metaDescription:
        "Explore institutional real estate advisory, asset management, and underwriting roles with Flexewealth in Gurugram, Delhi NCR.",
    }),
    schemas: [
      makeWebPageSchema(
        "schema-webpage-careers",
        "Careers — Flexewealth",
        "Institutional real estate advisory and asset management careers at Flexewealth in Gurugram.",
        "/careers",
        siteUrl
      ),
      makeBreadcrumbSchema(
        "schema-bc-careers",
        [
          { name: "Home", path: "/" },
          { name: "Careers", path: "/careers" },
        ],
        siteUrl
      ),
    ],
    customHead: "",
    customFooter: "",
    sitemapInclude: true,
    sitemapPriority: 0.7,
    sitemapChangefreq: "monthly",
    isDeletable: false,
    publishedAt: now,
    createdBy: "system",
    updatedBy: "system",
    createdAt: now,
    updatedAt: now,
  };

  const privacyPage: PageRecord = {
    id: "page-privacy-policy",
    slug: "/privacy-policy",
    parentId: null,
    title: "Privacy Policy",
    pageType: "system",
    status: "published",
    sortOrder: 40,
    content: {
      eyebrow: "GOVERNANCE & PRIVACY",
      h1: "Privacy Policy",
      intro:
        "How Flexewealth (A Flexettle Initiative) safeguards client confidentiality, consultation records, and personal data.",
      sections: [],
    },
    seo: createDefaultSeoConfig({
      metaTitle:
        "Privacy Policy — Flexewealth | Real Estate Portfolio Management",
      metaDescription:
        "How Flexewealth (A Flexettle Initiative) safeguards client confidentiality, consultation records, and personal data.",
    }),
    schemas: [
      makeWebPageSchema(
        "schema-webpage-privacy",
        "Privacy Policy — Flexewealth",
        "Client confidentiality and privacy governance at Flexewealth.",
        "/privacy-policy",
        siteUrl
      ),
    ],
    customHead: "",
    customFooter: "",
    sitemapInclude: true,
    sitemapPriority: 0.3,
    sitemapChangefreq: "yearly",
    isDeletable: false,
    publishedAt: now,
    createdBy: "system",
    updatedBy: "system",
    createdAt: now,
    updatedAt: now,
  };

  const termsPage: PageRecord = {
    id: "page-terms-and-conditions",
    slug: "/terms-and-conditions",
    parentId: null,
    title: "Terms & Conditions",
    pageType: "system",
    status: "published",
    sortOrder: 41,
    content: {
      eyebrow: "LEGAL & ENGAGEMENT TERMS",
      h1: "Terms & Conditions",
      intro:
        "Terms governing the use of Flexewealth advisory materials, consultation scheduling, and real estate portfolio management engagements.",
      sections: [],
    },
    seo: createDefaultSeoConfig({
      metaTitle:
        "Terms & Conditions — Flexewealth | Real Estate Portfolio Management",
      metaDescription:
        "Terms governing the use of Flexewealth advisory materials, consultation scheduling, and real estate portfolio management engagements.",
    }),
    schemas: [
      makeWebPageSchema(
        "schema-webpage-terms",
        "Terms & Conditions — Flexewealth",
        "Terms governing Flexewealth advisory materials and engagements.",
        "/terms-and-conditions",
        siteUrl
      ),
    ],
    customHead: "",
    customFooter: "",
    sitemapInclude: true,
    sitemapPriority: 0.3,
    sitemapChangefreq: "yearly",
    isDeletable: false,
    publishedAt: now,
    createdBy: "system",
    updatedBy: "system",
    createdAt: now,
    updatedAt: now,
  };

  return [
    homePage,
    aboutPage,
    ...servicePages,
    ...assetClassPages,
    blogsPage,
    careersPage,
    privacyPage,
    termsPage,
  ];
}

export function getSeedBlogPosts(): BlogPost[] {
  return SEED_BLOG_POSTS.map((post) => ({
    ...post,
    featuredImageAlt: post.title,
    featuredImageCaption: "",
    categories: [post.category],
    publishedAt:
      post.status === "published"
        ? `${post.publishDate || "2026-12-01"}T09:00:00.000Z`
        : null,
    scheduledAt: null,
    seo: createDefaultSeoConfig({
      metaTitle: post.metaTitle || `${post.title} — Flexewealth Journal`,
      metaDescription: post.metaDescription || post.excerpt,
      ogType: "article",
      ogTitle: post.metaTitle || post.title,
      ogDescription: post.metaDescription || post.excerpt,
      ogImage: post.coverImage,
      ogImageAlt: post.title,
      twitterTitle: post.metaTitle || post.title,
      twitterDescription: post.metaDescription || post.excerpt,
      twitterImage: post.coverImage,
    }),
    schemas: [],
    autoBlogPostingSchema: true,
    customHead: "",
    customFooter: "",
  }));
}

export function getSeedBlogTaxonomies(): BlogTaxonomy[] {
  const now = new Date().toISOString();
  const categories: BlogTaxonomy[] = BLOG_CATEGORIES.map((name) => ({
    id: `tax-cat-${slugify(name)}`,
    kind: "category",
    name,
    slug: slugify(name),
    description: `Flexewealth Journal articles covering ${name}.`,
    createdAt: now,
  }));

  const uniqueTags = Array.from(
    new Set(SEED_BLOG_POSTS.flatMap((p) => p.tags))
  );
  const tags: BlogTaxonomy[] = uniqueTags.map((name) => ({
    id: `tax-tag-${slugify(name)}`,
    kind: "tag",
    name,
    slug: slugify(name),
    description: "",
    createdAt: now,
  }));

  return [...categories, ...tags];
}
