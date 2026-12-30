import {
  type BlogFaq,
  type BlogPost,
  type BlogPostInput,
  type BlogStatus,
  createDefaultSeoConfig,
} from "@/lib/cms/types";

export const BLOG_CATEGORIES = [
  "Commercial Properties",
  "Gurugram Real Estates",
  "MNC's and Corporates",
  "Property Monetization",
  "Real Estate Investments",
  "Residential Properties",
] as const;

export type BlogCategory = (typeof BLOG_CATEGORIES)[number];

export type { BlogFaq, BlogPost, BlogPostInput, BlogStatus };

export interface LegacySeedBlogPost {
  id: string;
  title: string;
  slug: string;
  status: BlogStatus;
  featured: boolean;
  coverImage: string;
  excerpt: string;
  author: string;
  authorRole: string;
  category: string;
  tags: string[];
  readTime: string;
  publishDate: string;
  metaTitle: string;
  metaDescription: string;
  content: string;
  faqs: BlogFaq[];
  createdAt: string;
  updatedAt: string;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/['"’‘]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

export function formatPublishDate(isoDate: string): string {
  if (!isoDate) return "";
  const datePart = isoDate.includes("T") ? isoDate : `${isoDate}T00:00:00`;
  const parsed = new Date(datePart);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function estimateReadTime(html: string): string {
  const plain = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  const words = plain ? plain.split(" ").length : 0;
  const minutes = Math.max(1, Math.ceil(words / 200));
  return `${minutes} min read`;
}

export function isValidCategory(value: string): value is BlogCategory {
  return (BLOG_CATEGORIES as readonly string[]).includes(value);
}

export function isBlogPubliclyLive(
  post: Pick<BlogPost, "status" | "scheduledAt">,
  nowMs = Date.now()
): boolean {
  if (post.status === "published") return true;
  if (post.status === "scheduled" && post.scheduledAt) {
    const scheduledMs = Date.parse(post.scheduledAt);
    return !Number.isNaN(scheduledMs) && scheduledMs <= nowMs;
  }
  return false;
}

export const DEFAULT_BLOG_FAQS: BlogFaq[] = [
  {
    question:
      "How does Flexewealth advise Family Offices, HNIs, and Corporates on real estate portfolios?",
    answer:
      "Flexewealth provides institutional-grade advisory across Real Estate Investments, Property Monetization, and end-to-end Property Management in Gurugram and Delhi NCR—structuring every mandate around capital preservation, risk-adjusted yield, and clean exit liquidity.",
  },
  {
    question:
      "Can Flexewealth assist with both acquisition due diligence and post-purchase asset stewardship?",
    answer:
      "Yes. Our mandate spans the full asset lifecycle, from title and technical due diligence and transaction structuring through corporate tenant placement, proactive upkeep, and strategic divestment.",
  },
  {
    question:
      "How can I schedule a confidential portfolio consultation with the Flexewealth team?",
    answer:
      "You can book a 1-on-1 video consultation directly from our homepage or reach out via the Partner With Us inquiry form to discuss your specific real estate holdings and investment objectives.",
  },
];

export function createEmptyBlogDraft(): BlogPostInput {
  const today = new Date().toISOString().slice(0, 10);
  return {
    title: "",
    slug: "",
    status: "draft",
    featured: false,
    coverImage: "",
    featuredImageAlt: "",
    featuredImageCaption: "",
    excerpt: "",
    author: "Suraj Sharma",
    authorRole: "Founder & Principal Portfolio Manager",
    category: "Real Estate Investments",
    categories: ["Real Estate Investments"],
    tags: [],
    readTime: "4 min read",
    publishDate: today,
    publishedAt: null,
    scheduledAt: null,
    metaTitle: "",
    metaDescription: "",
    seo: createDefaultSeoConfig({ ogType: "article" }),
    schemas: [],
    autoBlogPostingSchema: true,
    customHead: "",
    customFooter: "",
    content: "<p></p>",
    faqs: [{ question: "", answer: "" }],
  };
}
