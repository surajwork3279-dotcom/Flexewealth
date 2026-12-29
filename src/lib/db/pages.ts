import crypto from "crypto";
import { revalidatePath, revalidateTag, unstable_cache } from "next/cache";
import {
  type PageContentData,
  type PageInput,
  type PageRecord,
  type PageStatus,
  type PageType,
  type SchemaEntity,
  type SitemapChangeFreq,
  createDefaultSeoConfig,
  normalizePageSlug,
} from "@/lib/cms/types";
import { withLocalCmsMutation } from "./local-store";
import { getPool, getStorageMode, isProductionBuildPhase } from "./pool";
import { ensureCmsSchema, loadLocalCmsData } from "./schema";
import { getSeedPages } from "./seed-defaults";

export const PAGES_CACHE_TAG = "cms-pages";

const RESERVED_PREFIXES = ["/admin", "/api", "/uploads", "/_next"];

function mapPgPage(row: Record<string, unknown>): PageRecord {
  const status: PageStatus =
    row.status === "published" ||
    row.status === "unpublished" ||
    row.status === "draft"
      ? row.status
      : "draft";
  const pageType: PageType =
    row.page_type === "system" ||
    row.page_type === "service" ||
    row.page_type === "asset_class" ||
    row.page_type === "custom"
      ? row.page_type
      : "custom";

  const rawContent =
    row.content && typeof row.content === "object"
      ? (row.content as Partial<PageContentData>)
      : {};
  const content: PageContentData = {
    h1: String(rawContent.h1 ?? ""),
    eyebrow: String(rawContent.eyebrow ?? ""),
    intro: String(rawContent.intro ?? ""),
    heroImage: rawContent.heroImage ? String(rawContent.heroImage) : "",
    heroImageAlt: rawContent.heroImageAlt
      ? String(rawContent.heroImageAlt)
      : "",
    sections: Array.isArray(rawContent.sections) ? rawContent.sections : [],
  };

  const seo = createDefaultSeoConfig(
    row.seo && typeof row.seo === "object"
      ? (row.seo as Record<string, unknown>)
      : {}
  );
  const schemas: SchemaEntity[] = Array.isArray(row.schemas)
    ? (row.schemas as SchemaEntity[])
    : [];

  return {
    id: String(row.id),
    slug: String(row.slug),
    parentId: row.parent_id ? String(row.parent_id) : null,
    title: String(row.title ?? ""),
    pageType,
    status,
    sortOrder: Number(row.sort_order ?? 0),
    content,
    seo,
    schemas,
    customHead: String(row.custom_head ?? ""),
    customFooter: String(row.custom_footer ?? ""),
    sitemapInclude:
      row.sitemap_include === undefined ? true : Boolean(row.sitemap_include),
    sitemapPriority: Number(row.sitemap_priority ?? 0.8),
    sitemapChangefreq: (row.sitemap_changefreq as SitemapChangeFreq) || "weekly",
    isDeletable:
      row.is_deletable === undefined ? true : Boolean(row.is_deletable),
    publishedAt: row.published_at
      ? row.published_at instanceof Date
        ? row.published_at.toISOString()
        : String(row.published_at)
      : null,
    createdBy: row.created_by ? String(row.created_by) : null,
    updatedBy: row.updated_by ? String(row.updated_by) : null,
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at ?? ""),
    updatedAt:
      row.updated_at instanceof Date
        ? row.updated_at.toISOString()
        : String(row.updated_at ?? ""),
  };
}

function sortPages(pages: PageRecord[]): PageRecord[] {
  return [...pages].sort((a, b) => {
    if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
    return a.slug.localeCompare(b.slug);
  });
}

export async function listAllPagesUncached(): Promise<PageRecord[]> {
  if (getStorageMode() === "postgresql") {
    try {
      await ensureCmsSchema();
      const pool = getPool();
      const { rows } = await pool.query(
        "SELECT * FROM flexwealth_pages ORDER BY sort_order ASC, slug ASC"
      );
      return rows.map((r) => mapPgPage(r as Record<string, unknown>));
    } catch (err) {
      if (isProductionBuildPhase()) {
        return getSeedPages();
      }
      throw err;
    }
  }
  const data = await loadLocalCmsData();
  return sortPages(data.pages);
}

export const getCachedAllPages = unstable_cache(
  async () => listAllPagesUncached(),
  ["flexwealth-cms-pages"],
  { tags: [PAGES_CACHE_TAG] }
);

export async function getPageBySlug(slug: string): Promise<PageRecord | null> {
  const normalized = normalizePageSlug(slug);
  const all = await getCachedAllPages();
  return all.find((p) => p.slug === normalized) ?? null;
}

export async function getPageBySlugUncached(
  slug: string
): Promise<PageRecord | null> {
  const normalized = normalizePageSlug(slug);
  const all = await listAllPagesUncached();
  return all.find((p) => p.slug === normalized) ?? null;
}

export async function getPageById(id: string): Promise<PageRecord | null> {
  const all = await listAllPagesUncached();
  return all.find((p) => p.id === id) ?? null;
}

export function revalidatePageRoutes(slugs: string[] = []): void {
  revalidateTag(PAGES_CACHE_TAG);
  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/sitemap.xml");
  for (const slug of slugs) {
    if (slug && slug.startsWith("/")) {
      revalidatePath(slug);
    }
  }
}

export function validatePageSlugFormat(slug: string): string | null {
  if (!slug) return "URL slug is required.";
  if (slug === "/") return null;
  if (!/^\/[a-z0-9]+(?:[-/][a-z0-9]+)*$/.test(slug)) {
    return "URL slug must contain only lowercase letters, numbers, hyphens, and '/' path segments.";
  }
  if (
    RESERVED_PREFIXES.some(
      (prefix) => slug === prefix || slug.startsWith(`${prefix}/`)
    )
  ) {
    return `URL slug cannot use reserved system prefix (${RESERVED_PREFIXES.join(", ")}).`;
  }
  return null;
}

export async function createPageRecord(
  input: Partial<PageInput>,
  actor: string
): Promise<PageRecord> {
  const title = String(input.title ?? "").trim();
  if (!title) throw new Error("Page title is required.");

  const slug = normalizePageSlug(input.slug || `/${title}`);
  const slugErr = validatePageSlugFormat(slug);
  if (slugErr) throw new Error(slugErr);

  const existing = await listAllPagesUncached();
  if (existing.some((p) => p.slug === slug)) {
    throw new Error(`A page with URL slug "${slug}" already exists.`);
  }

  const now = new Date().toISOString();
  const status: PageStatus =
    input.status === "published" || input.status === "unpublished"
      ? input.status
      : "draft";

  const page: PageRecord = {
    id: crypto.randomUUID(),
    slug,
    parentId: input.parentId ?? null,
    title,
    pageType: input.pageType ?? "custom",
    status,
    sortOrder: Number(input.sortOrder ?? existing.length + 1),
    content: {
      h1: input.content?.h1 ?? title,
      eyebrow: input.content?.eyebrow ?? "",
      intro: input.content?.intro ?? "",
      heroImage: input.content?.heroImage ?? "",
      heroImageAlt: input.content?.heroImageAlt ?? "",
      sections: Array.isArray(input.content?.sections)
        ? input.content.sections
        : [],
    },
    seo: createDefaultSeoConfig({
      metaTitle: `${title} — Flexewealth`,
      ...(input.seo || {}),
    }),
    schemas: Array.isArray(input.schemas) ? input.schemas : [],
    customHead: String(input.customHead ?? ""),
    customFooter: String(input.customFooter ?? ""),
    sitemapInclude: input.sitemapInclude !== false,
    sitemapPriority: Number(input.sitemapPriority ?? 0.8),
    sitemapChangefreq: input.sitemapChangefreq ?? "weekly",
    isDeletable: input.isDeletable !== false,
    publishedAt: status === "published" ? now : null,
    createdBy: actor,
    updatedBy: actor,
    createdAt: now,
    updatedAt: now,
  };

  if (getStorageMode() === "postgresql") {
    await ensureCmsSchema();
    const pool = getPool();
    await pool.query(
      `
      INSERT INTO flexwealth_pages (
        id, slug, parent_id, title, page_type, status, sort_order,
        content, seo, schemas, custom_head, custom_footer,
        sitemap_include, sitemap_priority, sitemap_changefreq,
        is_deletable, published_at, created_by, updated_by, created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7,
        $8::jsonb, $9::jsonb, $10::jsonb, $11, $12,
        $13, $14, $15, $16, $17, $18, $19, $20, $21
      )
      `,
      [
        page.id,
        page.slug,
        page.parentId,
        page.title,
        page.pageType,
        page.status,
        page.sortOrder,
        JSON.stringify(page.content),
        JSON.stringify(page.seo),
        JSON.stringify(page.schemas),
        page.customHead,
        page.customFooter,
        page.sitemapInclude,
        page.sitemapPriority,
        page.sitemapChangefreq,
        page.isDeletable,
        page.publishedAt,
        page.createdBy,
        page.updatedBy,
        page.createdAt,
        page.updatedAt,
      ]
    );
  } else {
    await withLocalCmsMutation(loadLocalCmsData, (draft) => {
      draft.pages.push(page);
    });
  }

  revalidatePageRoutes([page.slug]);
  return page;
}

export async function updatePageRecord(
  id: string,
  updates: Partial<PageInput>,
  actor: string
): Promise<{ previous: PageRecord; updated: PageRecord }> {
  const existing = await listAllPagesUncached();
  const current = existing.find((p) => p.id === id);
  if (!current) throw new Error("Page not found.");

  const nextSlug =
    updates.slug !== undefined
      ? normalizePageSlug(updates.slug)
      : current.slug;
  if (current.slug === "/" && nextSlug !== "/") {
    throw new Error("The Home page root slug '/' cannot be changed.");
  }
  const slugErr = validatePageSlugFormat(nextSlug);
  if (slugErr) throw new Error(slugErr);
  if (existing.some((p) => p.slug === nextSlug && p.id !== id)) {
    throw new Error(`Another page already uses URL slug "${nextSlug}".`);
  }

  const nextTitle =
    updates.title !== undefined ? String(updates.title).trim() : current.title;
  if (!nextTitle) throw new Error("Page title cannot be empty.");

  const nextStatus: PageStatus =
    updates.status === "published" ||
    updates.status === "draft" ||
    updates.status === "unpublished"
      ? updates.status
      : current.status;

  const now = new Date().toISOString();
  const publishedAt =
    nextStatus === "published"
      ? current.publishedAt || now
      : current.publishedAt;

  const updated: PageRecord = {
    ...current,
    slug: nextSlug,
    parentId: updates.parentId !== undefined ? updates.parentId : current.parentId,
    title: nextTitle,
    status: nextStatus,
    sortOrder:
      updates.sortOrder !== undefined
        ? Number(updates.sortOrder)
        : current.sortOrder,
    content: updates.content
      ? {
          ...current.content,
          ...updates.content,
          sections: Array.isArray(updates.content.sections)
            ? updates.content.sections
            : current.content.sections,
        }
      : current.content,
    seo: updates.seo
      ? createDefaultSeoConfig({ ...current.seo, ...updates.seo })
      : current.seo,
    schemas: Array.isArray(updates.schemas) ? updates.schemas : current.schemas,
    customHead:
      updates.customHead !== undefined
        ? String(updates.customHead)
        : current.customHead,
    customFooter:
      updates.customFooter !== undefined
        ? String(updates.customFooter)
        : current.customFooter,
    sitemapInclude:
      updates.sitemapInclude !== undefined
        ? Boolean(updates.sitemapInclude)
        : current.sitemapInclude,
    sitemapPriority:
      updates.sitemapPriority !== undefined
        ? Number(updates.sitemapPriority)
        : current.sitemapPriority,
    sitemapChangefreq: updates.sitemapChangefreq ?? current.sitemapChangefreq,
    publishedAt,
    updatedBy: actor,
    updatedAt: now,
  };

  if (getStorageMode() === "postgresql") {
    await ensureCmsSchema();
    const pool = getPool();
    await pool.query(
      `
      UPDATE flexwealth_pages
      SET
        slug = $1,
        parent_id = $2,
        title = $3,
        status = $4,
        sort_order = $5,
        content = $6::jsonb,
        seo = $7::jsonb,
        schemas = $8::jsonb,
        custom_head = $9,
        custom_footer = $10,
        sitemap_include = $11,
        sitemap_priority = $12,
        sitemap_changefreq = $13,
        published_at = $14,
        updated_by = $15,
        updated_at = $16
      WHERE id = $17
      `,
      [
        updated.slug,
        updated.parentId,
        updated.title,
        updated.status,
        updated.sortOrder,
        JSON.stringify(updated.content),
        JSON.stringify(updated.seo),
        JSON.stringify(updated.schemas),
        updated.customHead,
        updated.customFooter,
        updated.sitemapInclude,
        updated.sitemapPriority,
        updated.sitemapChangefreq,
        updated.publishedAt,
        updated.updatedBy,
        updated.updatedAt,
        id,
      ]
    );
  } else {
    await withLocalCmsMutation(loadLocalCmsData, (draft) => {
      draft.pages = draft.pages.map((p) => (p.id === id ? updated : p));
    });
  }

  revalidatePageRoutes([current.slug, updated.slug]);
  return { previous: current, updated };
}

export async function duplicatePageRecord(
  id: string,
  actor: string
): Promise<PageRecord> {
  const existing = await listAllPagesUncached();
  const source = existing.find((p) => p.id === id);
  if (!source) throw new Error("Source page not found.");

  const baseSlug = source.slug === "/" ? "/home-copy" : `${source.slug}-copy`;
  let candidateSlug = baseSlug;
  let counter = 2;
  while (existing.some((p) => p.slug === candidateSlug)) {
    candidateSlug = `${baseSlug}-${counter++}`;
  }

  return createPageRecord(
    {
      slug: candidateSlug,
      parentId: source.parentId,
      title: `${source.title} (Copy)`,
      pageType: "custom",
      status: "draft",
      sortOrder: existing.length + 1,
      content: JSON.parse(JSON.stringify(source.content)) as PageContentData,
      seo: {
        ...JSON.parse(JSON.stringify(source.seo)),
        canonicalUrl: "",
        autoCanonical: true,
      },
      schemas: JSON.parse(JSON.stringify(source.schemas)) as SchemaEntity[],
      customHead: "",
      customFooter: "",
      sitemapInclude: source.sitemapInclude,
      sitemapPriority: source.sitemapPriority,
      sitemapChangefreq: source.sitemapChangefreq,
      isDeletable: true,
      publishedAt: null,
    },
    actor
  );
}

export async function deletePageRecord(
  id: string,
  options?: { reassignChildrenTo?: string | null }
): Promise<PageRecord> {
  const existing = await listAllPagesUncached();
  const target = existing.find((p) => p.id === id);
  if (!target) throw new Error("Page not found.");
  if (!target.isDeletable || target.slug === "/") {
    throw new Error(
      `System page "${target.title}" (${target.slug}) is protected and cannot be deleted.`
    );
  }

  const children = existing.filter((p) => p.parentId === id);
  if (children.length > 0 && options?.reassignChildrenTo === undefined) {
    throw new Error(
      `This page has ${children.length} child subpage(s). Confirm reassigning child pages before deleting.`
    );
  }

  if (getStorageMode() === "postgresql") {
    await ensureCmsSchema();
    const pool = getPool();
    if (children.length > 0) {
      await pool.query(
        "UPDATE flexwealth_pages SET parent_id = $1 WHERE parent_id = $2",
        [options?.reassignChildrenTo ?? null, id]
      );
    }
    await pool.query("DELETE FROM flexwealth_pages WHERE id = $1", [id]);
  } else {
    await withLocalCmsMutation(loadLocalCmsData, (draft) => {
      for (const child of draft.pages) {
        if (child.parentId === id) {
          child.parentId = options?.reassignChildrenTo ?? null;
        }
      }
      draft.pages = draft.pages.filter((p) => p.id !== id);
    });
  }

  revalidatePageRoutes([target.slug]);
  return target;
}
