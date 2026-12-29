import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import sharp from "sharp";
import { slugify } from "@/lib/blogs/types";
import type { MediaAsset, MediaUsageReference } from "@/lib/cms/types";
import { listAllBlogsUncached } from "./blogs";
import { withLocalCmsMutation } from "./local-store";
import { listAllPagesUncached } from "./pages";
import { getPool, getStorageMode } from "./pool";
import { ensureCmsSchema, loadLocalCmsData } from "./schema";
import { getAllSettingsUncached } from "./settings";

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_WIDTH_PX = 1600;

export const UPLOADS_DIR = process.env.UPLOADS_DIR?.trim()
  ? path.resolve(process.env.UPLOADS_DIR.trim())
  : path.join(process.cwd(), "public", "images", "uploads");

const ALLOWED_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/avif",
  "image/svg+xml",
  "image/gif",
]);

function mapPgMedia(row: Record<string, unknown>): MediaAsset {
  return {
    id: String(row.id),
    filename: String(row.filename),
    originalName: String(row.original_name),
    url: String(row.url),
    mimeType: String(row.mime_type),
    sizeBytes: Number(row.size_bytes ?? 0),
    width: row.width !== null && row.width !== undefined ? Number(row.width) : null,
    height: row.height !== null && row.height !== undefined ? Number(row.height) : null,
    altText: String(row.alt_text ?? ""),
    caption: String(row.caption ?? ""),
    title: String(row.title ?? ""),
    isFeatured: Boolean(row.is_featured),
    folder: String(row.folder ?? "uploads"),
    uploadedBy: row.uploaded_by ? String(row.uploaded_by) : null,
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

export async function listMediaAssets(): Promise<MediaAsset[]> {
  if (getStorageMode() === "postgresql") {
    await ensureCmsSchema();
    const pool = getPool();
    const { rows } = await pool.query(
      "SELECT * FROM flexwealth_media ORDER BY created_at DESC"
    );
    return rows.map((r) => mapPgMedia(r as Record<string, unknown>));
  }
  const data = await loadLocalCmsData();
  return [...data.media].sort((a, b) =>
    (b.createdAt || "").localeCompare(a.createdAt || "")
  );
}

export async function getMediaById(id: string): Promise<MediaAsset | null> {
  const all = await listMediaAssets();
  return all.find((a) => a.id === id) ?? null;
}

async function processImageFile(file: File): Promise<{
  buffer: Buffer;
  ext: string;
  mimeType: string;
  width: number | null;
  height: number | null;
}> {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new Error(
      "Only PNG, JPEG, WebP, AVIF, GIF, or SVG image files are allowed."
    );
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error("Image exceeds the 10 MB maximum upload limit.");
  }

  const inputBuffer = Buffer.from(await file.arrayBuffer());

  if (file.type === "image/svg+xml") {
    const svgText = inputBuffer.toString("utf8");
    if (/<script[\s>]/i.test(svgText)) {
      throw new Error("SVG files containing <script> tags are not permitted.");
    }
    return {
      buffer: inputBuffer,
      ext: ".svg",
      mimeType: "image/svg+xml",
      width: null,
      height: null,
    };
  }

  const { data: webpBuffer, info } = await sharp(inputBuffer)
    .rotate()
    .resize({
      width: MAX_WIDTH_PX,
      withoutEnlargement: true,
      fit: "inside",
    })
    .webp({ quality: 84 })
    .toBuffer({ resolveWithObject: true });

  return {
    buffer: webpBuffer,
    ext: ".webp",
    mimeType: "image/webp",
    width: info.width ?? null,
    height: info.height ?? null,
  };
}

export async function uploadMediaAsset(
  file: File,
  options?: {
    altText?: string;
    caption?: string;
    title?: string;
    isFeatured?: boolean;
    uploadedBy?: string | null;
  }
): Promise<MediaAsset> {
  const processed = await processImageFile(file);
  const rawBase = file.name.replace(/\.[^.]+$/, "");
  const cleanBase = slugify(rawBase) || "image";
  const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;
  const filename = `${cleanBase.slice(0, 48)}-${uniqueSuffix}${processed.ext}`;

  await fs.mkdir(UPLOADS_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOADS_DIR, filename), processed.buffer);

  const now = new Date().toISOString();
  const displayTitle =
    options?.title?.trim() ||
    rawBase.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

  const asset: MediaAsset = {
    id: crypto.randomUUID(),
    filename,
    originalName: file.name,
    url: `/uploads/${filename}`,
    mimeType: processed.mimeType,
    sizeBytes: processed.buffer.length,
    width: processed.width,
    height: processed.height,
    altText: options?.altText?.trim() ?? "",
    caption: options?.caption?.trim() ?? "",
    title: displayTitle,
    isFeatured: Boolean(options?.isFeatured),
    folder: "uploads",
    uploadedBy: options?.uploadedBy ?? null,
    createdAt: now,
    updatedAt: now,
  };

  if (getStorageMode() === "postgresql") {
    await ensureCmsSchema();
    const pool = getPool();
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
    return asset;
  }

  await withLocalCmsMutation(loadLocalCmsData, (draft) => {
    draft.media.unshift(asset);
  });
  return asset;
}

async function replaceUrlReferencesAcrossCms(
  oldUrl: string,
  newUrl: string
): Promise<void> {
  if (oldUrl === newUrl) return;
  const replaceStr = (value: unknown): unknown => {
    if (typeof value === "string") {
      return value.split(oldUrl).join(newUrl);
    }
    if (Array.isArray(value)) {
      return value.map(replaceStr);
    }
    if (value && typeof value === "object") {
      const next: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(value)) {
        next[k] = replaceStr(v);
      }
      return next;
    }
    return value;
  };

  if (getStorageMode() === "postgresql") {
    const pool = getPool();
    const pages = await listAllPagesUncached();
    for (const p of pages) {
      if (JSON.stringify(p).includes(oldUrl)) {
        const updatedContent = replaceStr(p.content);
        const updatedSeo = replaceStr(p.seo);
        const updatedSchemas = replaceStr(p.schemas);
        await pool.query(
          "UPDATE flexwealth_pages SET content = $1::jsonb, seo = $2::jsonb, schemas = $3::jsonb WHERE id = $4",
          [
            JSON.stringify(updatedContent),
            JSON.stringify(updatedSeo),
            JSON.stringify(updatedSchemas),
            p.id,
          ]
        );
      }
    }
    const blogs = await listAllBlogsUncached();
    for (const b of blogs) {
      if (JSON.stringify(b).includes(oldUrl)) {
        await pool.query(
          "UPDATE flexwealth_blogs SET cover_image = $1, content = $2, seo = $3::jsonb, schemas = $4::jsonb WHERE id = $5",
          [
            b.coverImage.split(oldUrl).join(newUrl),
            b.content.split(oldUrl).join(newUrl),
            JSON.stringify(replaceStr(b.seo)),
            JSON.stringify(replaceStr(b.schemas)),
            b.id,
          ]
        );
      }
    }
    const settings = await getAllSettingsUncached();
    if (JSON.stringify(settings).includes(oldUrl)) {
      for (const [key, val] of Object.entries(settings)) {
        if (JSON.stringify(val).includes(oldUrl)) {
          await pool.query(
            "UPDATE flexwealth_settings SET value = $1::jsonb WHERE key = $2",
            [JSON.stringify(replaceStr(val)), key]
          );
        }
      }
    }
    return;
  }

  await withLocalCmsMutation(loadLocalCmsData, (draft) => {
    draft.pages = replaceStr(draft.pages) as typeof draft.pages;
    draft.blogs = replaceStr(draft.blogs) as typeof draft.blogs;
    draft.settings = replaceStr(draft.settings) as typeof draft.settings;
  });
}

export async function updateMediaAsset(
  id: string,
  updates: {
    filename?: string;
    title?: string;
    altText?: string;
    caption?: string;
    isFeatured?: boolean;
  }
): Promise<MediaAsset> {
  const existing = await getMediaById(id);
  if (!existing) throw new Error("Media asset not found.");

  let nextFilename = existing.filename;
  let nextUrl = existing.url;

  // Safe file rename for uploaded assets (preserving extension & updating references)
  if (
    updates.filename &&
    updates.filename.trim() &&
    updates.filename.trim() !== existing.filename &&
    existing.folder === "uploads"
  ) {
    const ext = path.extname(existing.filename) || ".webp";
    const desiredBase = slugify(
      updates.filename.trim().replace(/\.[^.]+$/, "")
    );
    if (!desiredBase) {
      throw new Error("Filename must contain valid letters or numbers.");
    }
    const candidateFilename = `${desiredBase.slice(0, 72)}${ext}`;
    if (candidateFilename !== existing.filename) {
      const all = await listMediaAssets();
      if (all.some((a) => a.id !== id && a.filename === candidateFilename)) {
        throw new Error(
          `A media file named "${candidateFilename}" already exists.`
        );
      }
      const oldDiskPath = path.join(UPLOADS_DIR, existing.filename);
      const newDiskPath = path.join(UPLOADS_DIR, candidateFilename);
      try {
        await fs.rename(oldDiskPath, newDiskPath);
      } catch {
        // Keep metadata consistent if file already renamed or missing locally
      }
      nextFilename = candidateFilename;
      nextUrl = `/uploads/${candidateFilename}`;
      await replaceUrlReferencesAcrossCms(existing.url, nextUrl);
    }
  }

  const now = new Date().toISOString();
  const updated: MediaAsset = {
    ...existing,
    filename: nextFilename,
    url: nextUrl,
    title:
      updates.title !== undefined ? updates.title.trim() : existing.title,
    altText:
      updates.altText !== undefined ? updates.altText.trim() : existing.altText,
    caption:
      updates.caption !== undefined ? updates.caption.trim() : existing.caption,
    isFeatured:
      updates.isFeatured !== undefined
        ? Boolean(updates.isFeatured)
        : existing.isFeatured,
    updatedAt: now,
  };

  if (getStorageMode() === "postgresql") {
    await ensureCmsSchema();
    const pool = getPool();
    await pool.query(
      `
      UPDATE flexwealth_media
      SET filename = $1, url = $2, title = $3, alt_text = $4, caption = $5, is_featured = $6, updated_at = $7
      WHERE id = $8
      `,
      [
        updated.filename,
        updated.url,
        updated.title,
        updated.altText,
        updated.caption,
        updated.isFeatured,
        updated.updatedAt,
        id,
      ]
    );
    return updated;
  }

  await withLocalCmsMutation(loadLocalCmsData, (draft) => {
    draft.media = draft.media.map((a) => (a.id === id ? updated : a));
  });
  return updated;
}

export async function replaceMediaFile(
  id: string,
  file: File
): Promise<MediaAsset> {
  const existing = await getMediaById(id);
  if (!existing) throw new Error("Media asset not found.");
  if (existing.folder !== "uploads") {
    throw new Error(
      "Bundled site theme images cannot be overwritten in-place. Upload a new asset instead."
    );
  }

  const processed = await processImageFile(file);
  const baseName = existing.filename.replace(/\.[^.]+$/, "");
  const nextFilename = `${baseName}${processed.ext}`;
  const nextUrl = `/uploads/${nextFilename}`;

  await fs.mkdir(UPLOADS_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOADS_DIR, nextFilename), processed.buffer);
  if (nextFilename !== existing.filename) {
    await fs
      .unlink(path.join(UPLOADS_DIR, existing.filename))
      .catch(() => undefined);
    await replaceUrlReferencesAcrossCms(existing.url, nextUrl);
  }

  const now = new Date().toISOString();
  const updated: MediaAsset = {
    ...existing,
    filename: nextFilename,
    originalName: file.name,
    url: nextUrl,
    mimeType: processed.mimeType,
    sizeBytes: processed.buffer.length,
    width: processed.width,
    height: processed.height,
    updatedAt: now,
  };

  if (getStorageMode() === "postgresql") {
    await ensureCmsSchema();
    const pool = getPool();
    await pool.query(
      `
      UPDATE flexwealth_media
      SET filename = $1, original_name = $2, url = $3, mime_type = $4, size_bytes = $5,
          width = $6, height = $7, updated_at = $8
      WHERE id = $9
      `,
      [
        updated.filename,
        updated.originalName,
        updated.url,
        updated.mimeType,
        updated.sizeBytes,
        updated.width,
        updated.height,
        updated.updatedAt,
        id,
      ]
    );
    return updated;
  }

  await withLocalCmsMutation(loadLocalCmsData, (draft) => {
    draft.media = draft.media.map((a) => (a.id === id ? updated : a));
  });
  return updated;
}

export async function findMediaUsage(
  assetUrl: string
): Promise<MediaUsageReference[]> {
  const usages: MediaUsageReference[] = [];
  const [pages, blogs, settings] = await Promise.all([
    listAllPagesUncached(),
    listAllBlogsUncached(),
    getAllSettingsUncached(),
  ]);

  for (const page of pages) {
    if (page.content.heroImage === assetUrl) {
      usages.push({
        entityType: "page",
        entityId: page.id,
        entityTitle: page.title,
        field: "Hero Image",
        urlPath: page.slug,
      });
    }
    if (page.seo.ogImage === assetUrl || page.seo.twitterImage === assetUrl) {
      usages.push({
        entityType: "page",
        entityId: page.id,
        entityTitle: page.title,
        field: "SEO / Social Image",
        urlPath: page.slug,
      });
    }
    if (JSON.stringify(page.content.sections).includes(assetUrl)) {
      usages.push({
        entityType: "page",
        entityId: page.id,
        entityTitle: page.title,
        field: "Page Builder Section",
        urlPath: page.slug,
      });
    }
  }

  for (const blog of blogs) {
    if (blog.coverImage === assetUrl) {
      usages.push({
        entityType: "blog",
        entityId: blog.id,
        entityTitle: blog.title,
        field: "Featured Image",
        urlPath: `/blogs/${blog.slug}`,
      });
    } else if (
      blog.content.includes(assetUrl) ||
      blog.seo.ogImage === assetUrl ||
      blog.seo.twitterImage === assetUrl
    ) {
      usages.push({
        entityType: "blog",
        entityId: blog.id,
        entityTitle: blog.title,
        field: "Blog Content / SEO",
        urlPath: `/blogs/${blog.slug}`,
      });
    }
  }

  if (settings.site_global.defaultOgImage === assetUrl) {
    usages.push({
      entityType: "settings",
      entityId: "site_global",
      entityTitle: "Website Settings",
      field: "Default Fallback OG Image",
    });
  }

  for (const prop of settings.offerings_catalog.properties) {
    if (prop.image === assetUrl) {
      usages.push({
        entityType: "offering",
        entityId: prop.slug,
        entityTitle: prop.title,
        field: "Asset Class Image",
        urlPath: `/properties/${prop.slug}`,
      });
    }
  }

  return usages;
}

export async function deleteMediaAsset(
  id: string,
  options?: { force?: boolean }
): Promise<{ deleted: MediaAsset; usages: MediaUsageReference[] }> {
  const existing = await getMediaById(id);
  if (!existing) throw new Error("Media asset not found.");

  const usages = await findMediaUsage(existing.url);
  if (usages.length > 0 && !options?.force) {
    throw new Error(
      `This image is currently referenced in ${usages.length} place(s): ${usages
        .slice(0, 3)
        .map((u) => `${u.entityTitle} (${u.field})`)
        .join(", ")}. Detach it first or confirm forced deletion.`
    );
  }

  if (existing.folder === "uploads") {
    await fs
      .unlink(path.join(UPLOADS_DIR, existing.filename))
      .catch(() => undefined);
  }

  if (getStorageMode() === "postgresql") {
    await ensureCmsSchema();
    const pool = getPool();
    await pool.query("DELETE FROM flexwealth_media WHERE id = $1", [id]);
  } else {
    await withLocalCmsMutation(loadLocalCmsData, (draft) => {
      draft.media = draft.media.filter((a) => a.id !== id);
    });
  }

  return { deleted: existing, usages };
}
