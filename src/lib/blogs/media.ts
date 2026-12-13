import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import sharp from "sharp";
import { put } from "@vercel/blob";
import { slugify } from "./types";

const MAX_UPLOAD_BYTES = 12 * 1024 * 1024; // 12MB raw input limit
const MAX_WIDTH_PX = 1400;
const LOCAL_UPLOADS_DIR = path.join(process.cwd(), "public", "images", "uploads");

export interface UploadedImageResult {
  url: string;
  width: number;
  height: number;
  sizeBytes: number;
  format: "webp";
  storage: "vercel-blob" | "local-fs";
}

export async function processAndStoreImage(
  file: File
): Promise<UploadedImageResult> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Only image files (PNG, JPEG, WebP, GIF, AVIF) are allowed.");
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error("Image exceeds the 12 MB maximum upload limit.");
  }

  const inputBuffer = Buffer.from(await file.arrayBuffer());

  const { data: webpBuffer, info } = await sharp(inputBuffer)
    .rotate()
    .resize({
      width: MAX_WIDTH_PX,
      withoutEnlargement: true,
      fit: "inside",
    })
    .webp({ quality: 82 })
    .toBuffer({ resolveWithObject: true });

  const baseName = slugify(file.name.replace(/\.[^.]+$/, "")) || "image";
  const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;
  const filename = `${baseName.slice(0, 48)}-${uniqueSuffix}.webp`;

  if (process.env.BLOB_READ_WRITE_TOKEN?.trim()) {
    const blob = await put(`blogs/uploads/${filename}`, webpBuffer, {
      access: "public",
      contentType: "image/webp",
    });
    return {
      url: blob.url,
      width: info.width,
      height: info.height,
      sizeBytes: webpBuffer.length,
      format: "webp",
      storage: "vercel-blob",
    };
  }

  try {
    await fs.mkdir(LOCAL_UPLOADS_DIR, { recursive: true });
    await fs.writeFile(path.join(LOCAL_UPLOADS_DIR, filename), webpBuffer);
    return {
      url: `/images/uploads/${filename}`,
      width: info.width,
      height: info.height,
      sizeBytes: webpBuffer.length,
      format: "webp",
      storage: "local-fs",
    };
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === "EROFS" || code === "EACCES" || code === "EPERM") {
      throw new Error(
        "Read-only production filesystem detected. Connect Vercel Blob (BLOB_READ_WRITE_TOKEN) in Vercel Storage to upload images in production."
      );
    }
    throw err;
  }
}
