import crypto from "crypto";
import { revalidatePath, revalidateTag, unstable_cache } from "next/cache";
import {
  type BlogFaq,
  type BlogPost,
  type BlogPostInput,
  type BlogStatus,
  type BlogTaxonomy,
  type SchemaEntity,
  createDefaultSeoConfig,
} from "@/lib/cms/types";
import { estimateReadTime, slugify } from "@/lib/blogs/types";
import { withLocalCmsMutation } from "./local-store";
import { getPool, getStorageMode, isProductionBuildPhase } from "./pool";
import { ensureCmsSchema, loadLocalCmsData } from "./schema";
import { getSeedBlogPosts, getSeedBlogTaxonomies } from "./seed-defaults";

export const BLOGS_CACHE_TAG = "blogs";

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

function mapPgBlog(row: Record<string, unknown>): BlogPost {
  const title = String(row.title ?? "");
  const excerpt = String(row.excerpt ?? "");
  const coverImage = String(row.cover_image ?? "");
  const rawCategory = String(row.category ?? "Real Estate Investments").replace(
    /^Gurgaon Real Estates$/i,
    "Gurugram Real Estates"
  );
  const rawStatus = String(row.status ?? "draft");
  const status: BlogStatus =
    rawStatus === "published" ||
    rawStatus === "scheduled" ||
    rawStatus === "unpublished"
      ? rawStatus
      : "draft";

  const categories =
    Array.isArray(row.categories) && row.categories.length > 0
      ? row.categories.map(String)
      : [rawCategory];
  const tags = Array.isArray(row.tags) ? row.tags.map(String) : [];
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

  const metaTitle = String(row.meta_title ?? "");
  const metaDescription = String(row.meta_description ?? "");
  const rawSeo =
    row.seo && typeof row.seo === "object"
      ? (row.seo as Record<string, unknown>)
      : {};
  const seo = createDefaultSeoConfig({
    ogType: "article",
    metaTitle: metaTitle || undefined,
    metaDescription: metaDescription || undefined,
    ogImage: coverImage || undefined,
    ogImageAlt: String(row.featured_image_alt || title),
    ...rawSeo,
  });

  const schemas: SchemaEntity[] = Array.isArray(row.schemas)
    ? (row.schemas as SchemaEntity[])
    : [];
  const publishDate = String(row.publish_date ?? "");

  return {
    id: String(row.id),
    title,
    slug: String(row.slug ?? ""),
    status,
    featured: Boolean(row.featured),
    coverImage,
    featuredImageAlt: String(row.featured_image_alt || title),
    featuredImageCaption: String(row.featured_image_caption ?? ""),
    excerpt,
    author: String(row.author ?? "Suraj Sharma"),
    authorRole: String(
      row.author_role ?? "Founder & Principal Portfolio Manager"
    ),
    category: rawCategory,
    categories,
    tags,
    readTime: String(row.read_time ?? "4 min read"),
    publishDate,
    publishedAt: row.published_at
      ? String(row.published_at)
      : status === "published" && publishDate
        ? `${publishDate}T09:00:00.000Z`
        : null,
    scheduledAt: row.scheduled_at ? String(row.scheduled_at) : null,
    metaTitle: metaTitle || seo.metaTitle,
    metaDescription: metaDescription || seo.metaDescription,
    seo,
    schemas,
    autoBlogPostingSchema:
      row.auto_blog_posting_schema === undefined
        ? true
        : Boolean(row.auto_blog_posting_schema),
    customHead: String(row.custom_head ?? ""),
    customFooter: String(row.custom_footer ?? ""),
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

async function promoteDueScheduledBlogs(posts: BlogPost[]): Promise<BlogPost[]> {
  if (isProductionBuildPhase()) return posts;
  const nowMs = Date.now();
  const due = posts.filter(
    (p) =>
      p.status === "scheduled" &&
      p.scheduledAt &&
      !Number.isNaN(Date.parse(p.scheduledAt)) &&
      Date.parse(p.scheduledAt) <= nowMs
  );
  if (due.length === 0) return posts;

  const promotedIds = new Set(due.map((p) => p.id));
  try {
    if (getStorageMode() === "postgresql") {
      const pool = getPool();
      for (const post of due) {
        const pubIso = post.scheduledAt || new Date().toISOString();
        const pubDate = pubIso.slice(0, 10);
        await pool.query(
          `
          UPDATE flexwealth_blogs
          SET status = 'published', published_at = COALESCE(published_at, $1), publish_date = $2
          WHERE id = $3 AND status = 'scheduled'
          `,
          [pubIso, pubDate, post.id]
        );
      }
    } else {
      await withLocalCmsMutation(loadLocalCmsData, (draft) => {
        for (const post of draft.blogs) {
          if (promotedIds.has(post.id) && post.status === "scheduled") {
            post.status = "published";
            post.publishedAt = post.publishedAt || post.scheduledAt || new Date().toISOString();
            post.publishDate = post.publishedAt.slice(0, 10);
          }
        }
      });
    }
  } catch {
    // Non-fatal lazy promotion failure; live check still treats due post as published
  }

  return posts.map((post) =>
    promotedIds.has(post.id)
      ? {
          ...post,
          status: "published" as const,
          publishedAt: post.publishedAt || post.scheduledAt || new Date().toISOString(),
        }
      : post
  );
}

export async function listAllBlogsUncached(): Promise<BlogPost[]> {
  let posts: BlogPost[];
  if (getStorageMode() === "postgresql") {
    try {
      await ensureCmsSchema();
      const pool = getPool();
      const { rows } = await pool.query(
        "SELECT * FROM flexwealth_blogs ORDER BY publish_date DESC, updated_at DESC"
      );
      posts = rows.map((r) => mapPgBlog(r as Record<string, unknown>));
    } catch (err) {
      if (isProductionBuildPhase()) {
        return sortBlogs(getSeedBlogPosts());
      }
      throw err;
    }
  } else {
    const data = await loadLocalCmsData();
    posts = sortBlogs(data.blogs);
  }
  return promoteDueScheduledBlogs(posts);
}

export const getCachedAllBlogs = unstable_cache(
  async () => listAllBlogsUncached(),
  ["flexwealth-all-blogs"],
  { tags: [BLOGS_CACHE_TAG], revalidate: 30 }
);

export async function getPublishedBlogs(): Promise<BlogPost[]> {
  // Use uncached check when scheduled posts might cross threshold immediately
  const all = await listAllBlogsUncached();
  const nowMs = Date.now();
  return all.filter((post) => isBlogPubliclyLive(post, nowMs));
}

export async function getPublishedBlogBySlug(
  slug: string
): Promise<BlogPost | null> {
  const all = await listAllBlogsUncached();
  const nowMs = Date.now();
  return (
    all.find((post) => post.slug === slug && isBlogPubliclyLive(post, nowMs)) ??
    null
  );
}

export async function getBlogBySlugUncached(
  slug: string
): Promise<BlogPost | null> {
  const all = await listAllBlogsUncached();
  return all.find((post) => post.slug === slug) ?? null;
}

export async function getBlogByIdUncached(
  id: string
): Promise<BlogPost | null> {
  const all = await listAllBlogsUncached();
  return all.find((post) => post.id === id) ?? null;
}

export function normalizeBlogInput(
  raw: Partial<BlogPostInput>
): BlogPostInput {
  const title = String(raw.title ?? "").trim();
  const rawSlug = String(raw.slug ?? "").trim();
  const slug = slugify(rawSlug || title);
  const status: BlogStatus =
    raw.status === "published" ||
    raw.status === "scheduled" ||
    raw.status === "unpublished"
      ? raw.status
      : "draft";
  const featured = Boolean(raw.featured);
  const coverImage = String(raw.coverImage ?? "").trim();
  const featuredImageAlt =
    String(raw.featuredImageAlt ?? "").trim() || title;
  const featuredImageCaption = String(raw.featuredImageCaption ?? "").trim();
  const excerpt = String(raw.excerpt ?? "").trim();
  const author =
    String(raw.author ?? "Suraj Sharma").trim() || "Suraj Sharma";
  const authorRole =
    String(raw.authorRole ?? "Founder & Principal Portfolio Manager").trim() ||
    "Founder & Principal Portfolio Manager";

  const categories = Array.isArray(raw.categories)
    ? Array.from(
        new Set(
          raw.categories
            .map((c) =>
              String(c)
                .trim()
                .replace(/^Gurgaon Real Estates$/i, "Gurugram Real Estates")
            )
            .filter(Boolean)
        )
      )
    : [];
  const primaryCategory =
    String(raw.category ?? categories[0] ?? "Real Estate Investments")
      .trim()
      .replace(/^Gurgaon Real Estates$/i, "Gurugram Real Estates") ||
    "Real Estate Investments";
  const normalizedCategories =
    categories.length > 0
      ? categories.includes(primaryCategory)
        ? categories
        : [primaryCategory, ...categories]
      : [primaryCategory];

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

  let scheduledAt: string | null = null;
  if (raw.scheduledAt) {
    const parsed = new Date(raw.scheduledAt);
    if (!Number.isNaN(parsed.getTime())) {
      scheduledAt = parsed.toISOString();
    }
  }
  const publishedAt =
    raw.publishedAt ||
    (status === "published" ? `${publishDate}T09:00:00.000Z` : null);

  const metaTitle =
    String(raw.metaTitle ?? raw.seo?.metaTitle ?? "").trim();
  const metaDescription =
    String(raw.metaDescription ?? raw.seo?.metaDescription ?? "").trim();

  const seo = createDefaultSeoConfig({
    ogType: "article",
    ...(raw.seo || {}),
    metaTitle: metaTitle || raw.seo?.metaTitle || "",
    metaDescription: metaDescription || raw.seo?.metaDescription || "",
    ogImage: raw.seo?.ogImage || coverImage,
    ogImageAlt: raw.seo?.ogImageAlt || featuredImageAlt,
  });

  const schemas: SchemaEntity[] = Array.isArray(raw.schemas) ? raw.schemas : [];
  const autoBlogPostingSchema =
    raw.autoBlogPostingSchema === undefined
      ? true
      : Boolean(raw.autoBlogPostingSchema);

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
    featuredImageAlt,
    featuredImageCaption,
    excerpt,
    author,
    authorRole,
    category: primaryCategory,
    categories: normalizedCategories,
    tags,
    readTime,
    publishDate,
    publishedAt,
    scheduledAt,
    metaTitle,
    metaDescription,
    seo,
    schemas,
    autoBlogPostingSchema,
    customHead: String(raw.customHead ?? ""),
    customFooter: String(raw.customFooter ?? ""),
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
  if (input.status === "scheduled" && !input.scheduledAt) {
    return "A valid schedule date & time is required for Scheduled posts.";
  }
  return null;
}

export function revalidateBlogRoutes(slugs: string[] = []): void {
  revalidateTag(BLOGS_CACHE_TAG);
  revalidatePath("/");
  revalidatePath("/blogs");
  revalidatePath("/journal");
  revalidatePath("/sitemap.xml");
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
  if (validationError) throw new Error(validationError);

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
    await ensureCmsSchema();
    const pool = getPool();
    await pool.query(
      `
      INSERT INTO flexwealth_blogs (
        id, title, slug, status, featured, cover_image,
        featured_image_alt, featured_image_caption, excerpt,
        author, author_role, category, categories, tags, read_time,
        publish_date, published_at, scheduled_at, meta_title, meta_description,
        seo, schemas, auto_blog_posting_schema, custom_head, custom_footer,
        content, faqs, created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6,
        $7, $8, $9,
        $10, $11, $12, $13::jsonb, $14::jsonb, $15,
        $16, $17, $18, $19, $20,
        $21::jsonb, $22::jsonb, $23, $24, $25,
        $26, $27::jsonb, $28, $29
      )
      `,
      [
        created.id,
        created.title,
        created.slug,
        created.status,
        created.featured,
        created.coverImage,
        created.featuredImageAlt,
        created.featuredImageCaption,
        created.excerpt,
        created.author,
        created.authorRole,
        created.category,
        JSON.stringify(created.categories),
        JSON.stringify(created.tags),
        created.readTime,
        created.publishDate,
        created.publishedAt,
        created.scheduledAt,
        created.metaTitle,
        created.metaDescription,
        JSON.stringify(created.seo),
        JSON.stringify(created.schemas),
        created.autoBlogPostingSchema,
        created.customHead,
        created.customFooter,
        created.content,
        JSON.stringify(created.faqs),
        created.createdAt,
        created.updatedAt,
      ]
    );
  } else {
    await withLocalCmsMutation(loadLocalCmsData, (draft) => {
      draft.blogs = sortBlogs([created, ...draft.blogs]);
    });
  }

  revalidateBlogRoutes([created.slug]);
  return created;
}

export async function updateBlogPost(
  id: string,
  rawInput: Partial<BlogPostInput> & { updatedAt?: string }
): Promise<{ previous: BlogPost; updated: BlogPost }> {
  const existing = await listAllBlogsUncached();
  const current = existing.find((p) => p.id === id);
  if (!current) throw new Error("Blog post not found.");

  const mergedSeo = rawInput.seo
    ? { ...current.seo, ...rawInput.seo }
    : current.seo;

  const input = normalizeBlogInput({
    ...current,
    ...rawInput,
    seo: mergedSeo,
  });
  const validationError = validateBlogInput(input);
  if (validationError) throw new Error(validationError);

  if (existing.some((p) => p.slug === input.slug && p.id !== id)) {
    throw new Error(
      `Another blog post already uses the slug "${input.slug}". Please choose a unique URL slug.`
    );
  }

  const updatedAt =
    rawInput.updatedAt && !Number.isNaN(Date.parse(rawInput.updatedAt))
      ? new Date(rawInput.updatedAt).toISOString()
      : new Date().toISOString();

  const updated: BlogPost = {
    ...current,
    ...input,
    id: current.id,
    createdAt: current.createdAt,
    updatedAt,
  };

  if (getStorageMode() === "postgresql") {
    await ensureCmsSchema();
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
        featured_image_alt = $6,
        featured_image_caption = $7,
        excerpt = $8,
        author = $9,
        author_role = $10,
        category = $11,
        categories = $12::jsonb,
        tags = $13::jsonb,
        read_time = $14,
        publish_date = $15,
        published_at = $16,
        scheduled_at = $17,
        meta_title = $18,
        meta_description = $19,
        seo = $20::jsonb,
        schemas = $21::jsonb,
        auto_blog_posting_schema = $22,
        custom_head = $23,
        custom_footer = $24,
        content = $25,
        faqs = $26::jsonb,
        updated_at = $27
      WHERE id = $28
      `,
      [
        updated.title,
        updated.slug,
        updated.status,
        updated.featured,
        updated.coverImage,
        updated.featuredImageAlt,
        updated.featuredImageCaption,
        updated.excerpt,
        updated.author,
        updated.authorRole,
        updated.category,
        JSON.stringify(updated.categories),
        JSON.stringify(updated.tags),
        updated.readTime,
        updated.publishDate,
        updated.publishedAt,
        updated.scheduledAt,
        updated.metaTitle,
        updated.metaDescription,
        JSON.stringify(updated.seo),
        JSON.stringify(updated.schemas),
        updated.autoBlogPostingSchema,
        updated.customHead,
        updated.customFooter,
        updated.content,
        JSON.stringify(updated.faqs),
        updated.updatedAt,
        id,
      ]
    );
  } else {
    await withLocalCmsMutation(loadLocalCmsData, (draft) => {
      draft.blogs = sortBlogs(
        draft.blogs.map((p) => (p.id === id ? updated : p))
      );
    });
  }

  revalidateBlogRoutes([current.slug, updated.slug]);
  return { previous: current, updated };
}

export async function deleteBlogPost(
  id: string
): Promise<{ deletedSlug: string; deleted: BlogPost }> {
  const existing = await listAllBlogsUncached();
  const target = existing.find((p) => p.id === id);
  if (!target) throw new Error("Blog post not found.");

  if (getStorageMode() === "postgresql") {
    await ensureCmsSchema();
    const pool = getPool();
    await pool.query("DELETE FROM flexwealth_blogs WHERE id = $1", [id]);
  } else {
    await withLocalCmsMutation(loadLocalCmsData, (draft) => {
      draft.blogs = draft.blogs.filter((p) => p.id !== id);
    });
  }

  revalidateBlogRoutes([target.slug]);
  return { deletedSlug: target.slug, deleted: target };
}

// ======================== TAXONOMIES (CATEGORIES & TAGS) ========================

export async function listBlogTaxonomies(): Promise<BlogTaxonomy[]> {
  if (getStorageMode() === "postgresql") {
    try {
      await ensureCmsSchema();
      const pool = getPool();
      const { rows } = await pool.query(
        "SELECT * FROM flexwealth_blog_taxonomies ORDER BY kind ASC, name ASC"
      );
      return rows.map((r) => ({
        id: String(r.id),
        kind: r.kind === "tag" ? "tag" : "category",
        name: String(r.name),
        slug: String(r.slug),
        description: String(r.description ?? ""),
        createdAt:
          r.created_at instanceof Date
            ? r.created_at.toISOString()
            : String(r.created_at ?? ""),
      }));
    } catch (err) {
      if (isProductionBuildPhase()) return getSeedBlogTaxonomies();
      throw err;
    }
  }
  const data = await loadLocalCmsData();
  return [...data.blogTaxonomies].sort((a, b) =>
    a.kind === b.kind
      ? a.name.localeCompare(b.name)
      : a.kind.localeCompare(b.kind)
  );
}

export async function createBlogTaxonomy(input: {
  kind: "category" | "tag";
  name: string;
  description?: string;
}): Promise<BlogTaxonomy> {
  const name = input.name.trim();
  if (!name) throw new Error("Taxonomy name is required.");
  const slug = slugify(name);
  if (!slug) throw new Error("Unable to derive a valid slug.");
  const kind = input.kind === "tag" ? "tag" : "category";
  const now = new Date().toISOString();

  const tax: BlogTaxonomy = {
    id: crypto.randomUUID(),
    kind,
    name,
    slug,
    description: String(input.description ?? "").trim(),
    createdAt: now,
  };

  if (getStorageMode() === "postgresql") {
    await ensureCmsSchema();
    const pool = getPool();
    const dup = await pool.query(
      "SELECT id FROM flexwealth_blog_taxonomies WHERE kind = $1 AND slug = $2 LIMIT 1",
      [kind, slug]
    );
    if (dup.rows.length > 0) {
      throw new Error(`A ${kind} named "${name}" already exists.`);
    }
    await pool.query(
      `
      INSERT INTO flexwealth_blog_taxonomies (id, kind, name, slug, description, created_at)
      VALUES ($1, $2, $3, $4, $5, $6)
      `,
      [tax.id, tax.kind, tax.name, tax.slug, tax.description, tax.createdAt]
    );
    return tax;
  }

  return withLocalCmsMutation(loadLocalCmsData, (draft) => {
    if (
      draft.blogTaxonomies.some((t) => t.kind === kind && t.slug === slug)
    ) {
      throw new Error(`A ${kind} named "${name}" already exists.`);
    }
    draft.blogTaxonomies.push(tax);
    return tax;
  });
}

export async function deleteBlogTaxonomy(id: string): Promise<void> {
  if (getStorageMode() === "postgresql") {
    await ensureCmsSchema();
    const pool = getPool();
    await pool.query("DELETE FROM flexwealth_blog_taxonomies WHERE id = $1", [
      id,
    ]);
    return;
  }
  await withLocalCmsMutation(loadLocalCmsData, (draft) => {
    draft.blogTaxonomies = draft.blogTaxonomies.filter((t) => t.id !== id);
  });
}
