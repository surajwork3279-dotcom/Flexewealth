import fs from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { UPLOADS_DIR } from "@/lib/blogs/media";

const SAFE_FILENAME_PATTERN = /^[a-z0-9][a-z0-9-]*\.webp$/i;

export async function GET(
  _request: Request,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;

  if (!SAFE_FILENAME_PATTERN.test(filename)) {
    return NextResponse.json({ error: "Invalid filename." }, { status: 400 });
  }

  const fullPath = path.join(UPLOADS_DIR, filename);

  try {
    const fileBuffer = await fs.readFile(fullPath);
    return new NextResponse(new Uint8Array(fileBuffer), {
      status: 200,
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "Image not found." }, { status: 404 });
  }
}
