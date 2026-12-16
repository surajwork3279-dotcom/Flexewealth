import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { Pool } from "pg";
import { revalidatePath, revalidateTag, unstable_cache } from "next/cache";
import { SEED_BLOG_POSTS } from "./seed";
import {
  type BlogCategory,
  type BlogFaq,
  type BlogPost,
  type BlogPostInput,
  type BlogStatus,
  estimateReadTime,
  isValidCategory,
  slugify,
} from "./types";

export const BLOGS_CACHE_TAG = "blogs";
const LOCAL_DATA_FILE = path.join(process.cwd(), "data", "blogs.json");

export type StorageMode = "postgresql" | "local-json";

function getPostgresUrl(): string | null {
  return (
    process.env.DATABASE_URL?.trim() ||
    process.env.POSTGRES_URL?.trim() ||
    null
  );
}

export function getStorageMode(): StorageMode {
  return getPostgresUrl() ? "postgresql" : "local-json";
}

// Lazy singleton pg Pool (safe at build time when DATABASE_URL is unset)
const globalForPg = globalThis as unknown as {
  __flexewealthPgPool?: Pool;
  __flexewealthPgInitPromise?: Promise<void>;
};

function getPool(): Pool {
  if (!globalForPg.__flexewealthPgPool) {
    const connectionString = getPostgresUrl();
    if (!connectionString) {
      throw new Error("DATABASE_URL is not configured.");
    }
    globalForPg.__flexewealthPgPool = new Pool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    });
  }
  return globalForPg.__flexewealthPgPool;
}

async function ensurePostgresTable(): Promise<void> {
  if (!globalForPg.__flexewealthPgInitPromise) {
    globalForPg.__flexewealthPgInitPromise = (async () => {
      const pool = getPool();
      await pool.query(`
        CREATE TABLE IF NOT EXISTS flexwealth_blogs (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          slug TEXT NOT NULL UNIQUE,
          status TEXT NOT NULL DEFAULT 'draft',
          featured BOOLEAN NOT NULL DEFAULT FALSE,
          cover_image TEXT NOT NULL DEFAULT '',
          excerpt TEXT NOT NULL DEFAULT '',
          author TEXT NOT NULL DEFAULT 'Suraj Sharma',
          author_role TEXT NOT NULL DEFAULT 'Founder & Principal Portfolio Manager',
          category TEXT NOT NULL DEFAULT 'Real Estate Investments',
          tags JSONB NOT NULL DEFAULT '[]'::jsonb,
          read_time TEXT NOT NULL DEFAULT '4 min read',
          publish_date TEXT NOT NULL,
          meta_title TEXT NOT NULL DEFAULT '',
          meta_description TEXT NOT NULL DEFAULT '',
          content TEXT NOT NULL DEFAULT '',
          faqs JSONB NOT NULL DEFAULT '[]'::jsonb,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        )
      `);

      const { rows } = await pool.query<{ cnt: number }>(
        "SELECT COUNT(*)::int AS cnt FROM flexwealth_blogs"
      );
      const count = Number(rows[0]?.cnt ?? 0);
      if (count === 0) {
        for (const post of SEED_BLOG_POSTS) {
          await pool.query(
            `
            INSERT INTO flexwealth_blogs (
              id, title, slug, status, featured, cover_image, excerpt,
              author, author_role, category, tags, read_time, publish_date,
              meta_title, meta_description, content, faqs, created_at, updated_at
            ) VALUES (
              $1, $2, $3, $4, $5,
              $6, $7, $8, $9, $10,
              $11::jsonb, $12, $13, $14, $15,
              $16, $17::jsonb, $18, $19
            )
            ON CONFLICT (id) DO NOTHING
            `,
            [
              post.id,
              post.title,
              post.slug,
              post.status,
              post.featured,
              post.coverImage,
              post.excerpt,
              post.author,
              post.authorRole,
              post.category,
              JSON.stringify(post.tags),
              post.readTime,
              post.publishDate,
              post.metaTitle,
              post.metaDescription,
              post.content,
              JSON.stringify(post.faqs),
              post.createdAt,
              post.updatedAt,
            ]
          );
        }
      }
    })().catch((err) => {
      globalForPg.__flexewealthPgInitPromise = undefined;
      throw err;
    });
  }
  await globalForPg.__flexewealthPgInitPromise;
}

function mapPgRow(row: Record<string, unknown>): BlogPost {
  const rawCategory = String(row.category ?? "Real Estate Investments").replace(
    /^Gurgaon Real Estates$/i,
    "Gurugram Real Estates"
  );
  const category: BlogCategory = isValidCategory(rawCategory)
    ? rawCategory
    : "Real Estate Investments";
  const status: BlogStatus = row.status === "published" ? "published" : "draft";
  const tags = Array.isArray(row.tags)
    ? row.tags.map((t) => String(t))
    : [];
  const faqs: BlogFaq[] = Array.isArray(row.faqs)
    ? row.faqs
        .filter(
          (item): item is { question?: unknown; answer?: unknown } =>
            typeof item === "object" && item !== null
        )
        .map((item) => ({
          question: String(item.question ?? ""),
          answer: String(item.answer ?? ""),
        }))
    : [];

  return {
    id: String(row.id),
    title: String(row.title ?? ""),
    slug: String(row.slug ?? ""),
    status,
    featured: Boolean(row.featured),
    coverImage: String(row.cover_image ?? ""),
    excerpt: String(row.excerpt ?? ""),
    author: String(row.author ?? "Suraj Sharma"),
    authorRole: String(
      row.author_role ?? "Founder & Principal Portfolio Manager"
    ),
    category,
    tags,
    readTime: String(row.read_time ?? "4 min read"),
    publishDate: String(row.publish_date ?? ""),
    metaTitle: String(row.meta_title ?? ""),
    metaDescription: String(row.meta_description ?? ""),
    content: String(row.content ?? ""),
    faqs,
    createdAt: String(row.created_at ?? ""),
    updatedAt: String(row.updated_at ?? ""),
  };
}

function sortBlogs(posts: BlogPost[]): BlogPost[] {
  return [...posts].sort((a, b) => {
    const dateDiff = (b.publishDate || "").localeCompare(a.publishDate || "");
    if (dateDiff !== 0) return dateDiff;
    return (b.updatedAt || "").localeCompare(a.updatedAt || "");
  });
}

// ---------- Local JSON Fallback Adapter (Dev Only when DATABASE_URL is unset) ----------
async function readLocalBlogs(): Promise<BlogPost[]> {
  try {
    const raw = await fs.readFile(LOCAL_DATA_FILE, "utf8");
    const parsed = JSON.parse(raw) as BlogPost[];
    if (Array.isArray(parsed)) {
      return sortBlogs(parsed);
    }
  } catch {
    try {
      await fs.mkdir(path.dirname(LOCAL_DATA_FILE), { recursive: true });
      await fs.writeFile(
        LOCAL_DATA_FILE,
        JSON.stringify(SEED_BLOG_POSTS, null, 2),
        "utf8"
      );
    } catch {
      // Fall back to in-memory seed if filesystem is not writable
    }
  }
  return sortBlogs(SEED_BLOG_POSTS);
}

async function writeLocalBlogs(posts: BlogPost[]): Promise<void> {
  await fs.mkdir(path.dirname(LOCAL_DATA_FILE), { recursive: true });
  await fs.writeFile(LOCAL_DATA_FILE, JSON.stringify(posts, null, 2), "utf8");
}

// ---------- Unified Operations ----------
export async function listAllBlogsUncached(): Promise<BlogPost[]> {
  if (getStorageMode() === "postgresql") {
    try {
      await ensurePostgresTable();
      const pool = getPool();
      const { rows } = await pool.query(
        "SELECT * FROM flexwealth_blogs ORDER BY publish_date DESC, updated_at DESC"
      );
      return rows.map((r) => mapPgRow(r as Record<string, unknown>));
    } catch (err) {
      if (process.env.NEXT_PHASE === "phase-production-build") {
        return sortBlogs(SEED_BLOG_POSTS);
      }
      throw err;
    }
  }
  return readLocalBlogs();
}

export const getCachedAllBlogs = unstable_cache(
  async () => listAllBlogsUncached(),
  ["flexwealth-all-blogs"],
  { tags: [BLOGS_CACHE_TAG] }
);

export async function getPublishedBlogs(): Promise<BlogPost[]> {
  const all = await getCachedAllBlogs();
  return all.filter((post) => post.status === "published");
}

export async function getPublishedBlogBySlug(
  slug: string
): Promise<BlogPost | null> {
  const all = await getCachedAllBlogs();
  return (
    all.find((post) => post.slug === slug && post.status === "published") ??
    null
  );
}

export async function getBlogByIdUncached(id: string): Promise<BlogPost | null> {
  const all = await listAllBlogsUncached();
  return all.find((post) => post.id === id) ?? null;
}

export function normalizeBlogInput(raw: Partial<BlogPostInput>): BlogPostInput {
  const title = String(raw.title ?? "").trim();
  const rawSlug = String(raw.slug ?? "").trim();
  const slug = slugify(rawSlug || title);
  const status: BlogStatus = raw.status === "published" ? "published" : "draft";
  const featured = Boolean(raw.featured);
  const coverImage = String(raw.coverImage ?? "").trim();
  const excerpt = String(raw.excerpt ?? "").trim();
  const author = String(raw.author ?? "Suraj Sharma").trim() || "Suraj Sharma";
  const authorRole =
    String(raw.authorRole ?? "Founder & Principal Portfolio Manager").trim() ||
    "Founder & Principal Portfolio Manager";
  const rawCategory = String(raw.category ?? "Real Estate Investments").replace(
    /^Gurgaon Real Estates$/i,
    "Gurugram Real Estates"
  );
  const category: BlogCategory = isValidCategory(rawCategory)
    ? rawCategory
    : "Real Estate Investments";

  const tags = Array.isArray(raw.tags)
    ? Array.from(
        new Set(raw.tags.map((t) => String(t).trim()).filter(Boolean))
      )
    : [];

  const content = String(raw.content ?? "").trim() || "<p></p>";
  const readTime =
    String(raw.readTime ?? "").trim() || estimateReadTime(content);
  const publishDate =
    String(raw.publishDate ?? "").trim() ||
    new Date().toISOString().slice(0, 10);
  const metaTitle = String(raw.metaTitle ?? "").trim();
  const metaDescription = String(raw.metaDescription ?? "").trim();

  const faqs: BlogFaq[] = Array.isArray(raw.faqs)
    ? raw.faqs
        .map((item) => ({
          question: String(item?.question ?? "").trim(),
          answer: String(item?.answer ?? "").trim(),
        }))
        .filter((item) => item.question || item.answer)
    : [];

  return {
    title,
    slug,
    status,
    featured,
    coverImage,
    excerpt,
    author,
    authorRole,
    category,
    tags,
    readTime,
    publishDate,
    metaTitle,
    metaDescription,
    content,
    faqs,
  };
}

export function validateBlogInput(input: BlogPostInput): string | null {
  if (!input.title) return "Title is required.";
  if (!input.slug) return "URL slug is required.";
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(input.slug)) {
    return "URL slug may only contain lowercase letters, numbers, and hyphens.";
  }
  return null;
}

export function revalidateBlogRoutes(slugs: string[] = []): void {
  revalidateTag(BLOGS_CACHE_TAG);
  revalidatePath("/");
  revalidatePath("/blogs");
  revalidatePath("/journal");
  for (const slug of slugs) {
    if (slug) {
      revalidatePath(`/blogs/${slug}`);
      revalidatePath(`/journal/${slug}`);
    }
  }
}

export async function createBlogPost(
  rawInput: Partial<BlogPostInput>
): Promise<BlogPost> {
  const input = normalizeBlogInput(rawInput);
  const validationError = validateBlogInput(input);
  if (validationError) {
    throw new Error(validationError);
  }

  const existing = await listAllBlogsUncached();
  if (existing.some((p) => p.slug === input.slug)) {
    throw new Error(
      `A blog post with the slug "${input.slug}" already exists. Please choose a unique URL slug.`
    );
  }

  const now = new Date().toISOString();
  const created: BlogPost = {
    id: crypto.randomUUID(),
    ...input,
    createdAt: now,
    updatedAt: now,
  };

  if (getStorageMode() === "postgresql") {
    await ensurePostgresTable();
    const pool = getPool();
    await pool.query(
      `
      INSERT INTO flexwealth_blogs (
        id, title, slug, status, featured, cover_image, excerpt,
        author, author_role, category, tags, read_time, publish_date,
        meta_title, meta_description, content, faqs, created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5,
        $6, $7, $8, $9, $10,
        $11::jsonb, $12, $13, $14, $15,
        $16, $17::jsonb, $18, $19
      )
      `,
      [
        created.id,
        created.title,
        created.slug,
        created.status,
        created.featured,
        created.coverImage,
        created.excerpt,
        created.author,
        created.authorRole,
        created.category,
        JSON.stringify(created.tags),
        created.readTime,
        created.publishDate,
        created.metaTitle,
        created.metaDescription,
        created.content,
        JSON.stringify(created.faqs),
        created.createdAt,
        created.updatedAt,
      ]
    );
  } else {
    await writeLocalBlogs(sortBlogs([created, ...existing]));
  }

  revalidateBlogRoutes([created.slug]);
  return created;
}

export async function updateBlogPost(
  id: string,
  rawInput: Partial<BlogPostInput>
): Promise<BlogPost> {
  const existing = await listAllBlogsUncached();
  const current = existing.find((p) => p.id === id);
  if (!current) {
    throw new Error("Blog post not found.");
  }

  const input = normalizeBlogInput({ ...current, ...rawInput });
  const validationError = validateBlogInput(input);
  if (validationError) {
    throw new Error(validationError);
  }

  if (existing.some((p) => p.slug === input.slug && p.id !== id)) {
    throw new Error(
      `Another blog post already uses the slug "${input.slug}". Please choose a unique URL slug.`
    );
  }

  const updated: BlogPost = {
    ...current,
    ...input,
    id: current.id,
    createdAt: current.createdAt,
    updatedAt: new Date().toISOString(),
  };

  if (getStorageMode() === "postgresql") {
    await ensurePostgresTable();
    const pool = getPool();
    await pool.query(
      `
      UPDATE flexwealth_blogs
      SET
        title = $1,
        slug = $2,
        status = $3,
        featured = $4,
        cover_image = $5,
        excerpt = $6,
        author = $7,
        author_role = $8,
        category = $9,
        tags = $10::jsonb,
        read_time = $11,
        publish_date = $12,
        meta_title = $13,
        meta_description = $14,
        content = $15,
        faqs = $16::jsonb,
        updated_at = $17
      WHERE id = $18
      `,
      [
        updated.title,
        updated.slug,
        updated.status,
        updated.featured,
        updated.coverImage,
        updated.excerpt,
        updated.author,
        updated.authorRole,
        updated.category,
        JSON.stringify(updated.tags),
        updated.readTime,
        updated.publishDate,
        updated.metaTitle,
        updated.metaDescription,
        updated.content,
        JSON.stringify(updated.faqs),
        updated.updatedAt,
        id,
      ]
    );
  } else {
    const next = sortBlogs(existing.map((p) => (p.id === id ? updated : p)));
    await writeLocalBlogs(next);
  }

  revalidateBlogRoutes([current.slug, updated.slug]);
  return updated;
}

export async function deleteBlogPost(
  id: string
): Promise<{ deletedSlug: string }> {
  const existing = await listAllBlogsUncached();
  const target = existing.find((p) => p.id === id);
  if (!target) {
    throw new Error("Blog post not found.");
  }

  if (getStorageMode() === "postgresql") {
    await ensurePostgresTable();
    const pool = getPool();
    await pool.query("DELETE FROM flexwealth_blogs WHERE id = $1", [id]);
  } else {
    await writeLocalBlogs(existing.filter((p) => p.id !== id));
  }

  revalidateBlogRoutes([target.slug]);
  return { deletedSlug: target.slug };
}
