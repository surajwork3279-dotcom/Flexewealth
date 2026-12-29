import type {
  BlogPost,
  GlobalFaqItem,
  PageRecord,
  SchemaDiagnostic,
  SchemaEntity,
  SchemaTemplateType,
  SchemaValidationReport,
} from "@/lib/cms/types";
import { resolveAbsoluteUrl } from "./metadata";

interface TypeRule {
  required: string[];
  recommended: string[];
}

const SCHEMA_RULES: Record<string, TypeRule> = {
  Organization: {
    required: ["name", "url"],
    recommended: ["logo", "sameAs", "description", "address"],
  },
  FinancialService: {
    required: ["name", "url"],
    recommended: ["logo", "image", "description", "address", "areaServed"],
  },
  WebSite: {
    required: ["name", "url"],
    recommended: ["publisher", "potentialAction"],
  },
  WebPage: {
    required: ["name", "url"],
    recommended: ["description", "isPartOf"],
  },
  LocalBusiness: {
    required: ["name", "address"],
    recommended: ["url", "image", "areaServed", "priceRange"],
  },
  Service: {
    required: ["name", "provider"],
    recommended: ["serviceType", "description", "areaServed", "url"],
  },
  Article: {
    required: ["headline", "author", "datePublished"],
    recommended: ["image", "publisher", "dateModified", "description", "mainEntityOfPage"],
  },
  BlogPosting: {
    required: ["headline", "author", "datePublished"],
    recommended: ["image", "publisher", "dateModified", "description", "mainEntityOfPage"],
  },
  BreadcrumbList: {
    required: ["itemListElement"],
    recommended: [],
  },
  FAQPage: {
    required: ["mainEntity"],
    recommended: [],
  },
};

export function createSchemaTemplate(
  type: SchemaTemplateType,
  context: {
    siteUrl: string;
    pageTitle?: string;
    pageSlug?: string;
    pageDescription?: string;
    faqs?: Array<{ question: string; answer: string }>;
  }
): string {
  const siteUrl = (context.siteUrl || "https://flexewealth.com").replace(
    /\/+$/,
    ""
  );
  const pageSlug = context.pageSlug || "/";
  const pageUrl =
    pageSlug === "/" ? `${siteUrl}/` : `${siteUrl}${pageSlug.startsWith("/") ? pageSlug : `/${pageSlug}`}`;
  const title = context.pageTitle || "Flexewealth";
  const description =
    context.pageDescription ||
    "Real Estate Portfolio Management for Family Offices, HNIs, and Corporates in Gurugram & Delhi NCR.";

  let obj: Record<string, unknown>;

  switch (type) {
    case "Organization":
      obj = {
        "@context": "https://schema.org",
        "@type": "Organization",
        "@id": `${siteUrl}/#organization`,
        name: "Flexewealth",
        url: siteUrl,
        logo: `${siteUrl}/icon.svg`,
        description,
        parentOrganization: {
          "@type": "Organization",
          name: "Gangaur Realtech and Relocations Pvt Ltd",
        },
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
        ],
      };
      break;
    case "WebSite":
      obj = {
        "@context": "https://schema.org",
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        name: "Flexewealth",
        url: siteUrl,
        publisher: { "@id": `${siteUrl}/#organization` },
      };
      break;
    case "WebPage":
      obj = {
        "@context": "https://schema.org",
        "@type": "WebPage",
        "@id": `${pageUrl}#webpage`,
        name: title,
        description,
        url: pageUrl,
        isPartOf: { "@id": `${siteUrl}/#website` },
      };
      break;
    case "LocalBusiness":
      obj = {
        "@context": "https://schema.org",
        "@type": "LocalBusiness",
        name: "Flexewealth — Gurugram Corporate Desk",
        url: pageUrl,
        image: `${siteUrl}/images/commercial-office.jpg`,
        description,
        address: {
          "@type": "PostalAddress",
          streetAddress:
            "1st Floor, Plot No 44, Sector 44, near HUDA City Centre",
          addressLocality: "Gurugram",
          addressRegion: "Haryana",
          postalCode: "122003",
          addressCountry: "IN",
        },
        areaServed: [
          { "@type": "City", name: "Gurugram" },
          { "@type": "AdministrativeArea", name: "Delhi NCR" },
        ],
        priceRange: "$$$$",
      };
      break;
    case "Service":
      obj = {
        "@context": "https://schema.org",
        "@type": "Service",
        name: title,
        serviceType: title,
        description,
        provider: {
          "@type": "Organization",
          name: "Flexewealth",
          url: siteUrl,
        },
        areaServed: [
          { "@type": "City", name: "Gurugram" },
          { "@type": "AdministrativeArea", name: "Delhi NCR" },
        ],
        url: pageUrl,
      };
      break;
    case "Article":
    case "BlogPosting":
      obj = {
        "@context": "https://schema.org",
        "@type": type,
        headline: title,
        description,
        image: `${siteUrl}/images/commercial-office.jpg`,
        author: {
          "@type": "Person",
          name: "Suraj Sharma",
          jobTitle: "Founder & Principal Portfolio Manager",
        },
        publisher: {
          "@type": "Organization",
          name: "Flexewealth",
          logo: {
            "@type": "ImageObject",
            url: `${siteUrl}/icon.svg`,
          },
        },
        datePublished: new Date().toISOString().slice(0, 10),
        dateModified: new Date().toISOString(),
        mainEntityOfPage: {
          "@type": "WebPage",
          "@id": pageUrl,
        },
      };
      break;
    case "BreadcrumbList": {
      const segments = pageSlug.split("/").filter(Boolean);
      const listItems: Array<Record<string, unknown>> = [
        {
          "@type": "ListItem",
          position: 1,
          name: "Home",
          item: `${siteUrl}/`,
        },
      ];
      let acc = "";
      segments.forEach((seg, idx) => {
        acc += `/${seg}`;
        listItems.push({
          "@type": "ListItem",
          position: idx + 2,
          name:
            idx === segments.length - 1
              ? title
              : seg
                  .replace(/-/g, " ")
                  .replace(/\b\w/g, (c) => c.toUpperCase()),
          item: `${siteUrl}${acc}`,
        });
      });
      obj = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: listItems,
      };
      break;
    }
    case "FAQPage":
      obj = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: (
          context.faqs && context.faqs.length > 0
            ? context.faqs
            : [
                {
                  question: "Sample question?",
                  answer: "Sample concise institutional answer.",
                },
              ]
        ).map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.answer,
          },
        })),
      };
      break;
    default:
      obj = {
        "@context": "https://schema.org",
        "@type": "Thing",
        name: title,
        url: pageUrl,
        description,
      };
      break;
  }

  return JSON.stringify(obj, null, 2);
}

export function buildAutoBlogPostingSchema(
  blog: BlogPost,
  siteUrl: string
): SchemaEntity {
  const cleanSite = siteUrl.replace(/\/+$/, "");
  const pageUrl = `${cleanSite}/blogs/${blog.slug}`;
  const imageUrl = blog.coverImage
    ? resolveAbsoluteUrl(blog.coverImage, cleanSite)
    : `${cleanSite}/images/commercial-office.jpg`;

  const payload = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": `${pageUrl}#article`,
    headline: blog.title,
    description: blog.seo?.metaDescription || blog.metaDescription || blog.excerpt,
    image: imageUrl,
    author: {
      "@type": "Person",
      name: blog.author || "Suraj Sharma",
      jobTitle: blog.authorRole || "Founder & Principal Portfolio Manager",
    },
    publisher: {
      "@type": "Organization",
      name: "Flexewealth",
      url: cleanSite,
      logo: {
        "@type": "ImageObject",
        url: `${cleanSite}/icon.svg`,
      },
    },
    datePublished:
      blog.publishedAt ||
      (blog.publishDate ? `${blog.publishDate}T09:00:00.000Z` : blog.createdAt),
    dateModified: blog.updatedAt || blog.createdAt,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": pageUrl,
    },
    articleSection: blog.category,
    ...(blog.tags && blog.tags.length > 0
      ? { keywords: blog.tags.join(", ") }
      : {}),
  };

  return {
    id: `auto-blogposting-${blog.id}`,
    label: "Auto BlogPosting",
    schemaType: "BlogPosting",
    enabled: true,
    isAutoGenerated: true,
    jsonLd: JSON.stringify(payload, null, 2),
  };
}

export function buildAutoBlogBreadcrumbSchema(
  blog: BlogPost,
  siteUrl: string
): SchemaEntity {
  const cleanSite = siteUrl.replace(/\/+$/, "");
  return {
    id: `auto-breadcrumb-blog-${blog.id}`,
    label: "Auto BreadcrumbList",
    schemaType: "BreadcrumbList",
    enabled: true,
    isAutoGenerated: true,
    jsonLd: JSON.stringify(
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${cleanSite}/` },
          {
            "@type": "ListItem",
            position: 2,
            name: "Blogs",
            item: `${cleanSite}/blogs`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: blog.title,
            item: `${cleanSite}/blogs/${blog.slug}`,
          },
        ],
      },
      null,
      2
    ),
  };
}

export function buildAutoFaqSchema(
  id: string,
  faqs: Array<{ question: string; answer: string }>
): SchemaEntity | null {
  const valid = faqs.filter((f) => f.question.trim() && f.answer.trim());
  if (valid.length === 0) return null;
  return {
    id,
    label: "Auto FAQPage",
    schemaType: "FAQPage",
    enabled: true,
    isAutoGenerated: true,
    jsonLd: JSON.stringify(
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: valid.map((f) => ({
          "@type": "Question",
          name: f.question.trim(),
          acceptedAnswer: {
            "@type": "Answer",
            text: f.answer.trim(),
          },
        })),
      },
      null,
      2
    ),
  };
}

function getTypesFromParsed(parsed: Record<string, unknown>): string[] {
  const rawType = parsed["@type"];
  if (typeof rawType === "string" && rawType.trim()) return [rawType.trim()];
  if (Array.isArray(rawType)) {
    return rawType.map(String).filter(Boolean);
  }
  return [];
}

function formatJsonSyntaxHint(raw: string, err: unknown): string {
  const msg = err instanceof Error ? err.message : "Invalid JSON syntax.";
  const posMatch = /position\s+(\d+)/i.exec(msg);
  if (posMatch) {
    const pos = Number(posMatch[1]);
    const before = raw.slice(0, pos);
    const lines = before.split("\n");
    const line = lines.length;
    const col = (lines[lines.length - 1]?.length ?? 0) + 1;
    return `${msg} (Line ${line}, Col ${col})`;
  }
  return msg;
}

export function validatePageSchemas(
  entities: SchemaEntity[]
): SchemaValidationReport {
  const errors: SchemaDiagnostic[] = [];
  const warnings: SchemaDiagnostic[] = [];

  const seenTypes = new Map<string, string>();
  const seenIds = new Map<string, string>();

  for (const entity of entities) {
    const label = entity.label || entity.schemaType || entity.id;

    let parsed: unknown;
    try {
      parsed = JSON.parse(entity.jsonLd);
    } catch (err) {
      errors.push({
        entityId: entity.id,
        entityLabel: label,
        severity: "error",
        code: "INVALID_JSON",
        message: `JSON syntax error: ${formatJsonSyntaxHint(entity.jsonLd, err)}`,
      });
      continue;
    }

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      errors.push({
        entityId: entity.id,
        entityLabel: label,
        severity: "error",
        code: "ROOT_NOT_OBJECT",
        message: "JSON-LD root must be a JSON object ({ ... }).",
      });
      continue;
    }

    const obj = parsed as Record<string, unknown>;
    const contextVal = String(obj["@context"] ?? "");
    if (!contextVal.toLowerCase().includes("schema.org")) {
      errors.push({
        entityId: entity.id,
        entityLabel: label,
        severity: "error",
        code: "MISSING_CONTEXT",
        message: 'Missing or invalid "@context" (expected "https://schema.org").',
      });
    }

    const types = getTypesFromParsed(obj);
    if (types.length === 0) {
      errors.push({
        entityId: entity.id,
        entityLabel: label,
        severity: "error",
        code: "MISSING_TYPE",
        message: 'Missing required "@type" property.',
      });
      continue;
    }

    // Only check cross-entity duplicates among enabled entities
    if (entity.enabled) {
      const entityAtId =
        typeof obj["@id"] === "string" ? obj["@id"].trim() : "";
      if (entityAtId) {
        if (seenIds.has(entityAtId)) {
          errors.push({
            entityId: entity.id,
            entityLabel: label,
            severity: "error",
            code: "DUPLICATE_ID",
            message: `Duplicate "@id" ("${entityAtId}") conflicts with "${seenIds.get(entityAtId)}".`,
          });
        } else {
          seenIds.set(entityAtId, label);
        }
      }

      for (const t of types) {
        const normalizedType = t === "Article" ? "BlogPosting" : t;
        if (seenTypes.has(normalizedType)) {
          warnings.push({
            entityId: entity.id,
            entityLabel: label,
            severity: "warning",
            code: "DUPLICATE_TYPE",
            message: `Duplicate active "@type" ("${t}") already emitted by "${seenTypes.get(normalizedType)}". Disable one to prevent conflicting markup.`,
          });
        } else {
          seenTypes.set(normalizedType, label);
        }
      }
    }

    // Required & recommended property linter per type
    for (const t of types) {
      const rule = SCHEMA_RULES[t];
      if (!rule) continue;
      for (const reqProp of rule.required) {
        const val = obj[reqProp];
        const missing =
          val === undefined ||
          val === null ||
          val === "" ||
          (Array.isArray(val) && val.length === 0);
        if (missing) {
          errors.push({
            entityId: entity.id,
            entityLabel: label,
            severity: "error",
            code: "MISSING_REQUIRED_PROPERTY",
            message: `${t} is missing required property "${reqProp}".`,
          });
        }
      }
      for (const recProp of rule.recommended) {
        const val = obj[recProp];
        const missing =
          val === undefined ||
          val === null ||
          val === "" ||
          (Array.isArray(val) && val.length === 0);
        if (missing) {
          warnings.push({
            entityId: entity.id,
            entityLabel: label,
            severity: "warning",
            code: "MISSING_RECOMMENDED_PROPERTY",
            message: `${t} is missing recommended Rich Results property "${recProp}".`,
          });
        }
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

export function resolveRenderedPageSchemas(
  page: PageRecord,
  globalFaqs: GlobalFaqItem[] = []
): Record<string, unknown>[] {
  const result: Record<string, unknown>[] = [];
  const emittedTypes = new Set<string>();

  for (const entity of page.schemas || []) {
    if (!entity.enabled) continue;
    try {
      const parsed = JSON.parse(entity.jsonLd) as Record<string, unknown>;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        result.push(parsed);
        for (const t of getTypesFromParsed(parsed)) {
          emittedTypes.add(t);
        }
      }
    } catch {
      // Never emit broken JSON
    }
  }

  // Auto-emit FAQPage if an enabled FAQ section opted in and no manual FAQPage exists
  if (!emittedTypes.has("FAQPage")) {
    const collectedFaqs: Array<{ question: string; answer: string }> = [];
    for (const sec of page.content.sections || []) {
      if (sec.visible && sec.type === "faq" && sec.emitFaqSchema) {
        const src = sec.source === "global" ? globalFaqs : sec.items;
        collectedFaqs.push(...src);
      }
    }
    const autoFaq = buildAutoFaqSchema(`auto-faq-${page.id}`, collectedFaqs);
    if (autoFaq) {
      result.push(JSON.parse(autoFaq.jsonLd) as Record<string, unknown>);
    }
  }

  return result;
}

export function resolveRenderedBlogSchemas(
  blog: BlogPost,
  siteUrl: string
): Record<string, unknown>[] {
  const result: Record<string, unknown>[] = [];
  const emittedTypes = new Set<string>();

  for (const entity of blog.schemas || []) {
    if (!entity.enabled) continue;
    try {
      const parsed = JSON.parse(entity.jsonLd) as Record<string, unknown>;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        result.push(parsed);
        for (const t of getTypesFromParsed(parsed)) {
          emittedTypes.add(t);
        }
      }
    } catch {
      // Never emit broken JSON
    }
  }

  const hasArticleOverride =
    emittedTypes.has("BlogPosting") || emittedTypes.has("Article");
  if (blog.autoBlogPostingSchema !== false && !hasArticleOverride) {
    const autoPost = buildAutoBlogPostingSchema(blog, siteUrl);
    result.push(JSON.parse(autoPost.jsonLd) as Record<string, unknown>);
    emittedTypes.add("BlogPosting");
  }

  if (!emittedTypes.has("BreadcrumbList")) {
    const autoBc = buildAutoBlogBreadcrumbSchema(blog, siteUrl);
    result.push(JSON.parse(autoBc.jsonLd) as Record<string, unknown>);
    emittedTypes.add("BreadcrumbList");
  }

  if (!emittedTypes.has("FAQPage") && blog.faqs && blog.faqs.length > 0) {
    const autoFaq = buildAutoFaqSchema(`auto-faq-blog-${blog.id}`, blog.faqs);
    if (autoFaq) {
      result.push(JSON.parse(autoFaq.jsonLd) as Record<string, unknown>);
    }
  }

  return result;
}
