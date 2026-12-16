import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import sharp from "sharp";
import { slugify } from "./types";

const MAX_UPLOAD_BYTES = 12 * 1024 * 1024; // 12 MB raw input limit
const MAX_WIDTH_PX = 1400;
export const UPLOADS_DIR = path.join(
  process.cwd(),
  "public",
  "images",
  "uploads"
);

export interface UploadedImageResult {
  url: string;
  width: number;
  height: number;
  sizeBytes: number;
  format: "webp";
  storage: "persistent-volume";
}

export async function processAndStoreImage(
  file: File
): Promise<UploadedImageResult> {
  if (!file.type.startsWith("image/")) {
    throw new Error(
      "Only image files (PNG, JPEG, WebP, GIF, AVIF) are allowed."
    );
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

  await fs.mkdir(UPLOADS_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOADS_DIR, filename), webpBuffer);

  return {
    url: `/uploads/${filename}`,
    width: info.width,
    height: info.height,
    sizeBytes: webpBuffer.length,
    format: "webp",
    storage: "persistent-volume",
  };
}
