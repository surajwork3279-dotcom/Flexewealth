export const BLOG_CATEGORIES = [
  "Commercial Properties",
  "Gurugram Real Estates",
  "MNC's and Corporates",
  "Property Monetization",
  "Real Estate Investments",
  "Residential Properties",
] as const;

export type BlogCategory = (typeof BLOG_CATEGORIES)[number];

export type BlogStatus = "draft" | "published";

export interface BlogFaq {
  question: string;
  answer: string;
}

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  status: BlogStatus;
  featured: boolean;
  coverImage: string;
  excerpt: string;
  author: string;
  authorRole: string;
  category: BlogCategory;
  tags: string[];
  readTime: string;
  publishDate: string; // YYYY-MM-DD
  metaTitle: string;
  metaDescription: string;
  content: string; // Rich HTML from TipTap
  faqs: BlogFaq[];
  createdAt: string;
  updatedAt: string;
}

export type BlogPostInput = Omit<BlogPost, "id" | "createdAt" | "updatedAt">;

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
  const parsed = new Date(`${isoDate}T00:00:00`);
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

export function createEmptyBlogDraft(): BlogPostInput {
  const today = new Date().toISOString().slice(0, 10);
  return {
    title: "",
    slug: "",
    status: "draft",
    featured: false,
    coverImage: "",
    excerpt: "",
    author: "Suraj Sharma",
    authorRole: "Founder & Principal Portfolio Manager",
    category: "Real Estate Investments",
    tags: [],
    readTime: "4 min read",
    publishDate: today,
    metaTitle: "",
    metaDescription: "",
    content: "<p></p>",
    faqs: [],
  };
}
