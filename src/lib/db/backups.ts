import crypto from "crypto";
import type {
  BackupPayload,
  BackupRecord,
  SettingsKey,
} from "@/lib/cms/types";
import {
  listAllBlogsUncached,
  listBlogTaxonomies,
  revalidateBlogRoutes,
} from "./blogs";
import { withLocalCmsMutation } from "./local-store";
import { listMediaAssets } from "./media";
import { list404Logs } from "./not-found";
import { listAllPagesUncached, revalidatePageRoutes } from "./pages";
import { getPool, getStorageMode, withTransaction } from "./pool";
import { invalidateActiveRedirectsCache, listRedirects } from "./redirects";
import { listRevisions } from "./revisions";
import { ensureCmsSchema, loadLocalCmsData } from "./schema";
import { getAllSettingsUncached, revalidateSettingsRoutes } from "./settings";

export async function buildBackupPayload(): Promise<BackupPayload> {
  const [
    pages,
    blogs,
    blogTaxonomies,
    media,
    redirects,
    notFoundLogs,
    settings,
    revisions,
  ] = await Promise.all([
    listAllPagesUncached(),
    listAllBlogsUncached(),
    listBlogTaxonomies(),
    listMediaAssets(),
    listRedirects(),
    list404Logs(),
    getAllSettingsUncached(),
    listRevisions({ limit: 500 }),
  ]);

  return {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    brand: "Flexewealth",
    pages,
    blogs,
    blogTaxonomies,
    media,
    redirects,
    notFoundLogs,
    settings,
    revisionsMeta: revisions.map((r) => ({
      id: r.id,
      entityType: r.entityType,
      entityId: r.entityId,
      versionNumber: r.versionNumber,
      changeSummary: r.changeSummary,
      createdBy: r.createdBy,
      createdAt: r.createdAt,
    })),
  };
}

export function validateBackupPayload(
  raw: unknown
): { valid: true; payload: BackupPayload } | { valid: false; error: string } {
  if (!raw || typeof raw !== "object") {
    return { valid: false, error: "Backup file must be a valid JSON object." };
  }
  const obj = raw as Partial<BackupPayload>;
  if (obj.schemaVersion !== 1) {
    return {
      valid: false,
      error: "Unsupported or missing backup schemaVersion (expected 1).",
    };
  }
  if (!Array.isArray(obj.pages) || !Array.isArray(obj.blogs)) {
    return {
      valid: false,
      error: "Backup payload is missing required pages or blogs arrays.",
    };
  }
  if (!obj.settings || typeof obj.settings !== "object") {
    return {
      valid: false,
      error: "Backup payload is missing required website settings object.",
    };
  }
  return { valid: true, payload: obj as BackupPayload };
}

export async function createCmsBackup(input: {
  label: string;
  backupType?: BackupRecord["backupType"];
  createdBy: string | null;
}): Promise<BackupRecord> {
  const payload = await buildBackupPayload();
  const serialized = JSON.stringify(payload);
  const sizeBytes = Buffer.byteLength(serialized, "utf8");
  const now = new Date().toISOString();

  const record: BackupRecord = {
    id: crypto.randomUUID(),
    label: input.label.trim() || `CMS Backup ${now.slice(0, 16)}`,
    backupType: input.backupType ?? "manual",
    sizeBytes,
    payload,
    createdBy: input.createdBy,
    createdAt: now,
  };

  if (getStorageMode() === "postgresql") {
    await ensureCmsSchema();
    const pool = getPool();
    await pool.query(
      `
      INSERT INTO flexwealth_backups (
        id, label, backup_type, size_bytes, payload, created_by, created_at
      ) VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7)
      `,
      [
        record.id,
        record.label,
        record.backupType,
        record.sizeBytes,
        serialized,
        record.createdBy,
        record.createdAt,
      ]
    );
    return { ...record, payload: undefined };
  }

  await withLocalCmsMutation(loadLocalCmsData, (draft) => {
    draft.backups.unshift(record);
  });
  return { ...record, payload: undefined };
}

export async function listCmsBackups(): Promise<BackupRecord[]> {
  if (getStorageMode() === "postgresql") {
    await ensureCmsSchema();
    const pool = getPool();
    const { rows } = await pool.query(
      `
      SELECT id, label, backup_type, size_bytes, created_by, created_at
      FROM flexwealth_backups
      ORDER BY created_at DESC
      `
    );
    return rows.map((row) => ({
      id: String(row.id),
      label: String(row.label),
      backupType: row.backup_type as BackupRecord["backupType"],
      sizeBytes: Number(row.size_bytes ?? 0),
      createdBy: row.created_by ? String(row.created_by) : null,
      createdAt:
        row.created_at instanceof Date
          ? row.created_at.toISOString()
          : String(row.created_at ?? ""),
    }));
  }

  const data = await loadLocalCmsData();
  return data.backups.map(({ payload: _ignored, ...meta }) => {
    void _ignored;
    return meta;
  });
}

export async function getBackupWithPayload(
  id: string
): Promise<BackupRecord | null> {
  if (getStorageMode() === "postgresql") {
    await ensureCmsSchema();
    const pool = getPool();
    const { rows } = await pool.query(
      "SELECT * FROM flexwealth_backups WHERE id = $1 LIMIT 1",
      [id]
    );
    const row = rows[0];
    if (!row) return null;
    return {
      id: String(row.id),
      label: String(row.label),
      backupType: row.backup_type as BackupRecord["backupType"],
      sizeBytes: Number(row.size_bytes ?? 0),
      payload: row.payload as BackupPayload,
      createdBy: row.created_by ? String(row.created_by) : null,
      createdAt:
        row.created_at instanceof Date
          ? row.created_at.toISOString()
          : String(row.created_at ?? ""),
    };
  }
  const data = await loadLocalCmsData();
  return data.backups.find((b) => b.id === id) ?? null;
}

export async function deleteCmsBackup(id: string): Promise<void> {
  if (getStorageMode() === "postgresql") {
    await ensureCmsSchema();
    const pool = getPool();
    await pool.query("DELETE FROM flexwealth_backups WHERE id = $1", [id]);
    return;
  }
  await withLocalCmsMutation(loadLocalCmsData, (draft) => {
    draft.backups = draft.backups.filter((b) => b.id !== id);
  });
}

export async function restoreFromBackupPayload(
  payload: BackupPayload,
  actor: string
): Promise<{ safetyBackupId: string; restoredCounts: Record<string, number> }> {
  // 1. Always take an automatic pre_restore safety backup first
  const safety = await createCmsBackup({
    label: `Auto Pre-Restore Safety Snapshot (${new Date().toISOString().slice(0, 16)})`,
    backupType: "pre_restore",
    createdBy: actor,
  });

  if (getStorageMode() === "postgresql") {
    await ensureCmsSchema();
    await withTransaction(async (client) => {
      // Clear & restore in FK-safe order
      await client.query("DELETE FROM flexwealth_404_logs");
      await client.query("DELETE FROM flexwealth_redirects");
      await client.query("DELETE FROM flexwealth_pages");
      await client.query("DELETE FROM flexwealth_blogs");
      await client.query("DELETE FROM flexwealth_blog_taxonomies");
      await client.query("DELETE FROM flexwealth_media");
      await client.query("DELETE FROM flexwealth_settings");

      // Insert pages (first without parent_id to avoid FK ordering issues, then wire parent_id)
      for (const page of payload.pages) {
        await client.query(
          `
          INSERT INTO flexwealth_pages (
            id, slug, parent_id, title, page_type, status, sort_order,
            content, seo, schemas, custom_head, custom_footer,
            sitemap_include, sitemap_priority, sitemap_changefreq,
            is_deletable, published_at, created_by, updated_by, created_at, updated_at
          ) VALUES (
            $1, $2, NULL, $3, $4, $5, $6,
            $7::jsonb, $8::jsonb, $9::jsonb, $10, $11,
            $12, $13, $14, $15, $16, $17, $18, $19, $20
          )
          `,
          [
            page.id,
            page.slug,
            page.title,
            page.pageType,
            page.status,
            page.sortOrder,
            JSON.stringify(page.content),
            JSON.stringify(page.seo),
            JSON.stringify(page.schemas),
            page.customHead || "",
            page.customFooter || "",
            page.sitemapInclude,
            page.sitemapPriority,
            page.sitemapChangefreq,
            page.isDeletable,
            page.publishedAt,
            page.createdBy,
            actor,
            page.createdAt || new Date().toISOString(),
            page.updatedAt || new Date().toISOString(),
          ]
        );
      }
      for (const page of payload.pages) {
        if (page.parentId) {
          await client.query(
            "UPDATE flexwealth_pages SET parent_id = $1 WHERE id = $2",
            [page.parentId, page.id]
          );
        }
      }

      for (const post of payload.blogs) {
        await client.query(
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
            post.id,
            post.title,
            post.slug,
            post.status,
            post.featured,
            post.coverImage,
            post.featuredImageAlt || "",
            post.featuredImageCaption || "",
            post.excerpt,
            post.author,
            post.authorRole,
            post.category,
            JSON.stringify(post.categories || [post.category]),
            JSON.stringify(post.tags || []),
            post.readTime,
            post.publishDate,
            post.publishedAt,
            post.scheduledAt,
            post.metaTitle,
            post.metaDescription,
            JSON.stringify(post.seo || {}),
            JSON.stringify(post.schemas || []),
            post.autoBlogPostingSchema !== false,
            post.customHead || "",
            post.customFooter || "",
            post.content,
            JSON.stringify(post.faqs || []),
            post.createdAt,
            post.updatedAt,
          ]
        );
      }

      for (const tax of payload.blogTaxonomies || []) {
        await client.query(
          `
          INSERT INTO flexwealth_blog_taxonomies (id, kind, name, slug, description, created_at)
          VALUES ($1, $2, $3, $4, $5, $6)
          ON CONFLICT (kind, slug) DO NOTHING
          `,
          [tax.id, tax.kind, tax.name, tax.slug, tax.description, tax.createdAt]
        );
      }

      for (const asset of payload.media || []) {
        await client.query(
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

      for (const rule of payload.redirects || []) {
        await client.query(
          `
          INSERT INTO flexwealth_redirects (
            id, source_path, target_url, status_code, is_active, hits, notes,
            created_by, created_at, updated_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
          `,
          [
            rule.id,
            rule.sourcePath,
            rule.targetUrl,
            rule.statusCode,
            rule.isActive,
            rule.hits,
            rule.notes,
            rule.createdBy,
            rule.createdAt,
            rule.updatedAt,
          ]
        );
      }

      for (const log of payload.notFoundLogs || []) {
        await client.query(
          `
          INSERT INTO flexwealth_404_logs (
            id, path, hit_count, last_referrer, last_user_agent, status,
            redirect_id, first_seen_at, last_seen_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
          `,
          [
            log.id,
            log.path,
            log.hitCount,
            log.lastReferrer,
            log.lastUserAgent,
            log.status,
            log.redirectId,
            log.firstSeenAt,
            log.lastSeenAt,
          ]
        );
      }

      for (const key of Object.keys(payload.settings) as SettingsKey[]) {
        await client.query(
          `
          INSERT INTO flexwealth_settings (key, value, updated_by, updated_at)
          VALUES ($1, $2::jsonb, $3, NOW())
          `,
          [key, JSON.stringify(payload.settings[key]), actor]
        );
      }
    });
  } else {
    await withLocalCmsMutation(loadLocalCmsData, (draft) => {
      draft.pages = JSON.parse(JSON.stringify(payload.pages));
      draft.blogs = JSON.parse(JSON.stringify(payload.blogs));
      draft.blogTaxonomies = JSON.parse(
        JSON.stringify(payload.blogTaxonomies || [])
      );
      draft.media = JSON.parse(JSON.stringify(payload.media || []));
      draft.redirects = JSON.parse(JSON.stringify(payload.redirects || []));
      draft.notFoundLogs = JSON.parse(
        JSON.stringify(payload.notFoundLogs || [])
      );
      draft.settings = JSON.parse(JSON.stringify(payload.settings));
    });
  }

  revalidatePageRoutes(payload.pages.map((p) => p.slug));
  revalidateBlogRoutes(payload.blogs.map((b) => b.slug));
  revalidateSettingsRoutes();
  invalidateActiveRedirectsCache();

  return {
    safetyBackupId: safety.id,
    restoredCounts: {
      pages: payload.pages.length,
      blogs: payload.blogs.length,
      redirects: (payload.redirects || []).length,
      media: (payload.media || []).length,
    },
  };
}
