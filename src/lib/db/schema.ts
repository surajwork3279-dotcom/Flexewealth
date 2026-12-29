import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import sharp from "sharp";
import {
  getBootstrapAdminCredentials,
  hashPassword,
} from "@/lib/auth-crypto";
import {
  type BlogPost,
  type CmsUser,
  type MediaAsset,
  type SettingsKey,
  createDefaultSeoConfig,
} from "@/lib/cms/types";
import {
  type LocalCmsData,
  readLegacyLocalBlogs,
  readLegacyLocalInquiries,
  readLocalCmsFile,
  writeLocalCmsFile,
} from "./local-store";
import { getPool, getStorageMode, isProductionBuildPhase } from "./pool";
import {
  getDefaultSettingsBundle,
  getSeedBlogPosts,
  getSeedBlogTaxonomies,
  getSeedPages,
} from "./seed-defaults";

const PUBLIC_IMAGES_DIR = path.join(process.cwd(), "public", "images");
const UPLOADS_IMAGES_DIR = path.join(
  process.cwd(),
  "public",
  "images",
  "uploads"
);

const MIME_BY_EXT: Record<string, string> = {
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".avif": "image/avif",
  ".svg": "image/svg+xml",
  ".gif": "image/gif",
};

const KNOWN_IMAGE_ALTS: Record<string, { title: string; altText: string }> = {
  "commercial-office.jpg": {
    title: "Commercial Office & Institutional",
    altText: "Commercial Office and Institutional real estate in Gurugram",
  },
  "residential-plots.jpg": {
    title: "Residential Plots & Land",
    altText: "Residential Plots and Land in Gurugram and Delhi NCR",
  },
  "farms-resorts.jpg": {
    title: "Farms & Resorts",
    altText: "Luxury Farms and Resorts in Gurugram and Delhi NCR",
  },
  "principal-suraj-sharma.jpg": {
    title: "Suraj Sharma — Principal Portrait",
    altText: "Suraj Sharma, Founder and Principal Portfolio Manager at Flexewealth",
  },
  "asset-care-facade.jpg": {
    title: "Commercial Building Facade",
    altText: "Modern commercial building facade in Gurugram",
  },
  "hero-bg.webp": {
    title: "Hero Growth Background",
    altText: "Subtle portfolio growth line background",
  },
  "flexewealth-logo.svg": {
    title: "Flexewealth Brand Mark",
    altText: "Flexewealth logo mark",
  },
};

async function scanDiskImagesForSeed(): Promise<MediaAsset[]> {
  const assets: MediaAsset[] = [];
  const now = new Date().toISOString();

  const scanDir = async (dir: string, folder: string, urlPrefix: string) => {
    let entries: string[] = [];
    try {
      entries = await fs.readdir(dir);
    } catch {
      return;
    }
    for (const filename of entries) {
      const ext = path.extname(filename).toLowerCase();
      const mimeType = MIME_BY_EXT[ext];
      if (!mimeType) continue;
      const fullPath = path.join(dir, filename);
      try {
        const stat = await fs.stat(fullPath);
        if (!stat.isFile()) continue;
        let width: number | null = null;
        let height: number | null = null;
        if (ext !== ".svg") {
          try {
            const meta = await sharp(fullPath).metadata();
            width = meta.width ?? null;
            height = meta.height ?? null;
          } catch {
            // ignore dimension error
          }
        }
        const known = KNOWN_IMAGE_ALTS[filename];
        const fallbackTitle = filename
          .replace(/\.[^.]+$/, "")
          .replace(/[-_]+/g, " ")
          .replace(/\b\w/g, (c) => c.toUpperCase());
        assets.push({
          id: `media-${crypto.createHash("md5").update(`${folder}/${filename}`).digest("hex").slice(0, 12)}`,
          filename,
          originalName: filename,
          url: `${urlPrefix}/${filename}`,
          mimeType,
          sizeBytes: stat.size,
          width,
          height,
          altText: known?.altText ?? fallbackTitle,
          caption: "",
          title: known?.title ?? fallbackTitle,
          isFeatured: filename === "commercial-office.jpg",
          folder,
          uploadedBy: "system",
          createdAt: now,
          updatedAt: now,
        });
      } catch {
        // ignore unreadable file
      }
    }
  };

  await scanDir(PUBLIC_IMAGES_DIR, "site", "/images");
  await scanDir(UPLOADS_IMAGES_DIR, "uploads", "/uploads");
  return assets;
}

function createBootstrapAdminUser(): CmsUser {
  const creds = getBootstrapAdminCredentials();
  const now = new Date().toISOString();
  return {
    id: "user-admin-root",
    username: creds.username,
    email: creds.email,
    fullName: "Flexewealth Administrator",
    passwordHash: hashPassword(creds.password),
    role: "admin",
    isActive: true,
    lastLoginAt: null,
    createdAt: now,
    updatedAt: now,
  };
}

function upgradeLegacyLocalBlog(raw: Record<string, unknown>): BlogPost {
  const title = String(raw.title ?? "Untitled");
  const excerpt = String(raw.excerpt ?? "");
  const coverImage = String(raw.coverImage ?? "");
  const category = String(raw.category ?? "Real Estate Investments").replace(
    /^Gurgaon Real Estates$/i,
    "Gurugram Real Estates"
  );
  const status =
    raw.status === "published" ||
    raw.status === "scheduled" ||
    raw.status === "unpublished"
      ? raw.status
      : "draft";
  const publishDate =
    String(raw.publishDate ?? "") || new Date().toISOString().slice(0, 10);
  const metaTitle = String(raw.metaTitle ?? "");
  const metaDescription = String(raw.metaDescription ?? "");

  return {
    id: String(raw.id ?? crypto.randomUUID()),
    title,
    slug: String(raw.slug ?? ""),
    status,
    featured: Boolean(raw.featured),
    coverImage,
    featuredImageAlt: String(raw.featuredImageAlt ?? title),
    featuredImageCaption: String(raw.featuredImageCaption ?? ""),
    excerpt,
    author: String(raw.author ?? "Suraj Sharma"),
    authorRole: String(
      raw.authorRole ?? "Founder & Principal Portfolio Manager"
    ),
    category,
    categories:
      Array.isArray(raw.categories) && raw.categories.length > 0
        ? raw.categories.map(String)
        : [category],
    tags: Array.isArray(raw.tags) ? raw.tags.map(String) : [],
    readTime: String(raw.readTime ?? "4 min read"),
    publishDate,
    publishedAt:
      raw.publishedAt !== undefined
        ? (raw.publishedAt as string | null)
        : status === "published"
          ? `${publishDate}T09:00:00.000Z`
          : null,
    scheduledAt: (raw.scheduledAt as string | null) ?? null,
    metaTitle,
    metaDescription,
    seo:
      raw.seo && typeof raw.seo === "object"
        ? createDefaultSeoConfig(raw.seo as Record<string, unknown>)
        : createDefaultSeoConfig({
            metaTitle: metaTitle || `${title} — Flexewealth Journal`,
            metaDescription: metaDescription || excerpt,
            ogType: "article",
            ogTitle: metaTitle || title,
            ogDescription: metaDescription || excerpt,
            ogImage: coverImage,
            ogImageAlt: title,
            twitterTitle: metaTitle || title,
            twitterDescription: metaDescription || excerpt,
            twitterImage: coverImage,
          }),
    schemas: Array.isArray(raw.schemas) ? (raw.schemas as BlogPost["schemas"]) : [],
    autoBlogPostingSchema:
      raw.autoBlogPostingSchema === undefined
        ? true
        : Boolean(raw.autoBlogPostingSchema),
    customHead: String(raw.customHead ?? ""),
    customFooter: String(raw.customFooter ?? ""),
    content: String(raw.content ?? "<p></p>"),
    faqs: Array.isArray(raw.faqs) ? (raw.faqs as BlogPost["faqs"]) : [],
    createdAt: String(raw.createdAt ?? new Date().toISOString()),
    updatedAt: String(raw.updatedAt ?? new Date().toISOString()),
  };
}

// ======================== POSTGRESQL SCHEMA & SEEDING ========================

const globalForSchema = globalThis as unknown as {
  __flexewealthCmsSchemaPromise?: Promise<void>;
  __flexewealthLocalSeedPromise?: Promise<LocalCmsData>;
};

export async function ensureCmsSchema(): Promise<void> {
  if (getStorageMode() !== "postgresql") {
    await loadLocalCmsData();
    return;
  }

  if (!globalForSchema.__flexewealthCmsSchemaPromise) {
    globalForSchema.__flexewealthCmsSchemaPromise = (async () => {
      const pool = getPool();

      // 1. Users
      await pool.query(`
        CREATE TABLE IF NOT EXISTS flexwealth_users (
          id TEXT PRIMARY KEY,
          username TEXT UNIQUE NOT NULL,
          email TEXT UNIQUE NOT NULL,
          full_name TEXT NOT NULL,
          password_hash TEXT NOT NULL,
          role TEXT NOT NULL CHECK (role IN ('admin', 'seo_manager', 'editor')),
          is_active BOOLEAN NOT NULL DEFAULT TRUE,
          last_login_at TIMESTAMPTZ,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);

      // 2. Sessions
      await pool.query(`
        CREATE TABLE IF NOT EXISTS flexwealth_sessions (
          token_hash TEXT PRIMARY KEY,
          user_id TEXT NOT NULL REFERENCES flexwealth_users(id) ON DELETE CASCADE,
          expires_at TIMESTAMPTZ NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);

      // 3. Pages
      await pool.query(`
        CREATE TABLE IF NOT EXISTS flexwealth_pages (
          id TEXT PRIMARY KEY,
          slug TEXT UNIQUE NOT NULL,
          parent_id TEXT REFERENCES flexwealth_pages(id) ON DELETE SET NULL,
          title TEXT NOT NULL,
          page_type TEXT NOT NULL DEFAULT 'custom',
          status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'unpublished')),
          sort_order INT NOT NULL DEFAULT 0,
          content JSONB NOT NULL DEFAULT '{}'::jsonb,
          seo JSONB NOT NULL DEFAULT '{}'::jsonb,
          schemas JSONB NOT NULL DEFAULT '[]'::jsonb,
          custom_head TEXT NOT NULL DEFAULT '',
          custom_footer TEXT NOT NULL DEFAULT '',
          sitemap_include BOOLEAN NOT NULL DEFAULT TRUE,
          sitemap_priority NUMERIC(2,1) NOT NULL DEFAULT 0.8,
          sitemap_changefreq TEXT NOT NULL DEFAULT 'weekly',
          is_deletable BOOLEAN NOT NULL DEFAULT TRUE,
          published_at TIMESTAMPTZ,
          created_by TEXT,
          updated_by TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);

      // 4. Blogs (preserve existing table & add new columns idempotently)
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
      await pool.query(`
        ALTER TABLE flexwealth_blogs
          ADD COLUMN IF NOT EXISTS featured_image_alt TEXT NOT NULL DEFAULT '',
          ADD COLUMN IF NOT EXISTS featured_image_caption TEXT NOT NULL DEFAULT '',
          ADD COLUMN IF NOT EXISTS categories JSONB NOT NULL DEFAULT '[]'::jsonb,
          ADD COLUMN IF NOT EXISTS published_at TEXT,
          ADD COLUMN IF NOT EXISTS scheduled_at TEXT,
          ADD COLUMN IF NOT EXISTS seo JSONB NOT NULL DEFAULT '{}'::jsonb,
          ADD COLUMN IF NOT EXISTS schemas JSONB NOT NULL DEFAULT '[]'::jsonb,
          ADD COLUMN IF NOT EXISTS auto_blog_posting_schema BOOLEAN NOT NULL DEFAULT TRUE,
          ADD COLUMN IF NOT EXISTS custom_head TEXT NOT NULL DEFAULT '',
          ADD COLUMN IF NOT EXISTS custom_footer TEXT NOT NULL DEFAULT ''
      `);

      // 5. Blog Taxonomies
      await pool.query(`
        CREATE TABLE IF NOT EXISTS flexwealth_blog_taxonomies (
          id TEXT PRIMARY KEY,
          kind TEXT NOT NULL CHECK (kind IN ('category', 'tag')),
          name TEXT NOT NULL,
          slug TEXT NOT NULL,
          description TEXT NOT NULL DEFAULT '',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          UNIQUE (kind, slug)
        )
      `);

      // 6. Media Library
      await pool.query(`
        CREATE TABLE IF NOT EXISTS flexwealth_media (
          id TEXT PRIMARY KEY,
          filename TEXT UNIQUE NOT NULL,
          original_name TEXT NOT NULL,
          url TEXT UNIQUE NOT NULL,
          mime_type TEXT NOT NULL,
          size_bytes INT NOT NULL,
          width INT,
          height INT,
          alt_text TEXT NOT NULL DEFAULT '',
          caption TEXT NOT NULL DEFAULT '',
          title TEXT NOT NULL DEFAULT '',
          is_featured BOOLEAN NOT NULL DEFAULT FALSE,
          folder TEXT NOT NULL DEFAULT 'uploads',
          uploaded_by TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);

      // 7. Redirects
      await pool.query(`
        CREATE TABLE IF NOT EXISTS flexwealth_redirects (
          id TEXT PRIMARY KEY,
          source_path TEXT UNIQUE NOT NULL,
          target_url TEXT NOT NULL,
          status_code INT NOT NULL CHECK (status_code IN (301, 302)),
          is_active BOOLEAN NOT NULL DEFAULT TRUE,
          hits INT NOT NULL DEFAULT 0,
          notes TEXT NOT NULL DEFAULT '',
          created_by TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);

      // 8. 404 Logs
      await pool.query(`
        CREATE TABLE IF NOT EXISTS flexwealth_404_logs (
          id TEXT PRIMARY KEY,
          path TEXT UNIQUE NOT NULL,
          hit_count INT NOT NULL DEFAULT 1,
          last_referrer TEXT NOT NULL DEFAULT '',
          last_user_agent TEXT NOT NULL DEFAULT '',
          status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'redirected', 'ignored')),
          redirect_id TEXT REFERENCES flexwealth_redirects(id) ON DELETE SET NULL,
          first_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);

      // 9. Settings
      await pool.query(`
        CREATE TABLE IF NOT EXISTS flexwealth_settings (
          key TEXT PRIMARY KEY,
          value JSONB NOT NULL,
          updated_by TEXT,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);

      // 10. Revisions
      await pool.query(`
        CREATE TABLE IF NOT EXISTS flexwealth_revisions (
          id TEXT PRIMARY KEY,
          entity_type TEXT NOT NULL,
          entity_id TEXT NOT NULL,
          version_number INT NOT NULL,
          snapshot JSONB NOT NULL,
          change_summary TEXT NOT NULL DEFAULT '',
          created_by TEXT,
          created_by_role TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);
      await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_flexwealth_revisions_entity
          ON flexwealth_revisions (entity_type, entity_id, version_number DESC)
      `);

      // 11. Backups
      await pool.query(`
        CREATE TABLE IF NOT EXISTS flexwealth_backups (
          id TEXT PRIMARY KEY,
          label TEXT NOT NULL,
          backup_type TEXT NOT NULL CHECK (backup_type IN ('manual', 'pre_restore', 'scheduled')),
          size_bytes INT NOT NULL,
          payload JSONB NOT NULL,
          created_by TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);

      // 12. Audit Logs
      await pool.query(`
        CREATE TABLE IF NOT EXISTS flexwealth_audit_logs (
          id TEXT PRIMARY KEY,
          user_id TEXT,
          username TEXT NOT NULL DEFAULT '',
          role TEXT NOT NULL DEFAULT '',
          action TEXT NOT NULL,
          entity_type TEXT NOT NULL,
          entity_id TEXT,
          details JSONB NOT NULL DEFAULT '{}'::jsonb,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);

      // 13. Inquiries (preserve existing table & add status idempotently)
      await pool.query(`
        CREATE TABLE IF NOT EXISTS flexwealth_inquiries (
          id TEXT PRIMARY KEY,
          type TEXT NOT NULL,
          context TEXT NOT NULL DEFAULT '',
          name TEXT NOT NULL,
          email TEXT NOT NULL,
          phone TEXT NOT NULL,
          notes TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL
        )
      `);
      await pool.query(`
        ALTER TABLE flexwealth_inquiries
          ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'new'
      `);

      // -------- Idempotent Seeding --------

      // Seed default admin if users table empty
      const userCountRes = await pool.query<{ cnt: number }>(
        "SELECT COUNT(*)::int AS cnt FROM flexwealth_users"
      );
      if (Number(userCountRes.rows[0]?.cnt ?? 0) === 0) {
        const rootAdmin = createBootstrapAdminUser();
        await pool.query(
          `
          INSERT INTO flexwealth_users (
            id, username, email, full_name, password_hash, role, is_active, created_at, updated_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
          ON CONFLICT (username) DO NOTHING
          `,
          [
            rootAdmin.id,
            rootAdmin.username,
            rootAdmin.email,
            rootAdmin.fullName,
            rootAdmin.passwordHash,
            rootAdmin.role,
            rootAdmin.isActive,
            rootAdmin.createdAt,
            rootAdmin.updatedAt,
          ]
        );
      }

      // Seed settings keys individually (ON CONFLICT DO NOTHING)
      const defaultSettings = getDefaultSettingsBundle();
      for (const key of Object.keys(defaultSettings) as SettingsKey[]) {
        await pool.query(
          `
          INSERT INTO flexwealth_settings (key, value, updated_by)
          VALUES ($1, $2::jsonb, 'system')
          ON CONFLICT (key) DO NOTHING
          `,
          [key, JSON.stringify(defaultSettings[key])]
        );
      }

      // Seed pages if none exist (or ensure core system pages exist via ON CONFLICT)
      const pagesCountRes = await pool.query<{ cnt: number }>(
        "SELECT COUNT(*)::int AS cnt FROM flexwealth_pages"
      );
      if (Number(pagesCountRes.rows[0]?.cnt ?? 0) === 0) {
        const seedPages = getSeedPages(defaultSettings.site_global.siteUrl);
        for (const page of seedPages) {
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
            ON CONFLICT (slug) DO NOTHING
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
        }
      }

      // Seed blogs ONLY if flexwealth_blogs is empty
      const blogsCountRes = await pool.query<{ cnt: number }>(
        "SELECT COUNT(*)::int AS cnt FROM flexwealth_blogs"
      );
      if (Number(blogsCountRes.rows[0]?.cnt ?? 0) === 0) {
        for (const post of getSeedBlogPosts()) {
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
            ON CONFLICT (id) DO NOTHING
            `,
            [
              post.id,
              post.title,
              post.slug,
              post.status,
              post.featured,
              post.coverImage,
              post.featuredImageAlt,
              post.featuredImageCaption,
              post.excerpt,
              post.author,
              post.authorRole,
              post.category,
              JSON.stringify(post.categories),
              JSON.stringify(post.tags),
              post.readTime,
              post.publishDate,
              post.publishedAt,
              post.scheduledAt,
              post.metaTitle,
              post.metaDescription,
              JSON.stringify(post.seo),
              JSON.stringify(post.schemas),
              post.autoBlogPostingSchema,
              post.customHead,
              post.customFooter,
              post.content,
              JSON.stringify(post.faqs),
              post.createdAt,
              post.updatedAt,
            ]
          );
        }
      }

      // Seed blog taxonomies if empty
      const taxCountRes = await pool.query<{ cnt: number }>(
        "SELECT COUNT(*)::int AS cnt FROM flexwealth_blog_taxonomies"
      );
      if (Number(taxCountRes.rows[0]?.cnt ?? 0) === 0) {
        for (const tax of getSeedBlogTaxonomies()) {
          await pool.query(
            `
            INSERT INTO flexwealth_blog_taxonomies (id, kind, name, slug, description, created_at)
            VALUES ($1, $2, $3, $4, $5, $6)
            ON CONFLICT (kind, slug) DO NOTHING
            `,
            [tax.id, tax.kind, tax.name, tax.slug, tax.description, tax.createdAt]
          );
        }
      }

      // Auto-index existing site/upload images into flexwealth_media if empty
      const mediaCountRes = await pool.query<{ cnt: number }>(
        "SELECT COUNT(*)::int AS cnt FROM flexwealth_media"
      );
      if (Number(mediaCountRes.rows[0]?.cnt ?? 0) === 0) {
        const diskMedia = await scanDiskImagesForSeed();
        for (const asset of diskMedia) {
          await pool.query(
            `
            INSERT INTO flexwealth_media (
              id, filename, original_name, url, mime_type, size_bytes,
              width, height, alt_text, caption, title, is_featured,
              folder, uploaded_by, created_at, updated_at
            ) VALUES (
              $1, $2, $3, $4, $5, $6,
              $7, $8, $9, $10, $11, $12,
              $13, $14, $15, $16
            )
            ON CONFLICT (url) DO NOTHING
            `,
            [
              asset.id,
              asset.filename,
              asset.originalName,
              asset.url,
              asset.mimeType,
              asset.sizeBytes,
              asset.width,
              asset.height,
              asset.altText,
              asset.caption,
              asset.title,
              asset.isFeatured,
              asset.folder,
              asset.uploadedBy,
              asset.createdAt,
              asset.updatedAt,
            ]
          );
        }
      }
    })().catch((err) => {
      globalForSchema.__flexewealthCmsSchemaPromise = undefined;
      throw err;
    });
  }

  await globalForSchema.__flexewealthCmsSchemaPromise;
}

// ======================== LOCAL JSON FALLBACK LOADER ========================

export async function loadLocalCmsData(): Promise<LocalCmsData> {
  const existing = await readLocalCmsFile();
  if (existing && existing.initialized) {
    // Ensure default keys exist even if older file
    const defaults = getDefaultSettingsBundle();
    existing.settings = {
      ...defaults,
      ...(existing.settings || {}),
    };
    if (!Array.isArray(existing.users) || existing.users.length === 0) {
      existing.users = [createBootstrapAdminUser()];
    }
    return existing;
  }

  if (!globalForSchema.__flexewealthLocalSeedPromise) {
    globalForSchema.__flexewealthLocalSeedPromise = (async () => {
      const legacyBlogs = await readLegacyLocalBlogs();
      const legacyInquiries = await readLegacyLocalInquiries();
      const settings = getDefaultSettingsBundle();
      const media = await scanDiskImagesForSeed();

      const fresh: LocalCmsData = {
        initialized: true,
        users: [createBootstrapAdminUser()],
        sessions: [],
        pages: getSeedPages(settings.site_global.siteUrl),
        blogs:
          legacyBlogs && legacyBlogs.length > 0
            ? legacyBlogs.map(upgradeLegacyLocalBlog)
            : getSeedBlogPosts(),
        blogTaxonomies: getSeedBlogTaxonomies(),
        media,
        redirects: [],
        notFoundLogs: [],
        settings,
        revisions: [],
        backups: [],
        auditLogs: [],
        inquiries:
          legacyInquiries?.map((item) => ({
            ...item,
            status: item.status || "new",
          })) ?? [],
      };

      if (!isProductionBuildPhase()) {
        try {
          await writeLocalCmsFile(fresh);
        } catch {
          // Read-only fallback during build
        }
      }
      return fresh;
    })().finally(() => {
      globalForSchema.__flexewealthLocalSeedPromise = undefined;
    });
  }

  return globalForSchema.__flexewealthLocalSeedPromise;
}
