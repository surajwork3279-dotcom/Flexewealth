import fs from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { UPLOADS_DIR } from "@/lib/db/media";

const SAFE_FILENAME_PATTERN = /^[a-z0-9][a-z0-9._-]*\.(webp|png|jpg|jpeg|avif|gif|svg)$/i;

const MIME_MAP: Record<string, string> = {
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".avif": "image/avif",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
};

export async function GET(
  _request: Request,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;

  if (!SAFE_FILENAME_PATTERN.test(filename) || filename.includes("..")) {
    return NextResponse.json({ error: "Invalid filename." }, { status: 400 });
  }

  const ext = path.extname(filename).toLowerCase();
  const contentType = MIME_MAP[ext] || "application/octet-stream";
  const fullPath = path.join(UPLOADS_DIR, filename);

  try {
    const fileBuffer = await fs.readFile(fullPath);
    return new NextResponse(new Uint8Array(fileBuffer), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "Image not found." }, { status: 404 });
  }
}
