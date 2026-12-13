import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { processAndStoreImage } from "@/lib/blogs/media";

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "No image file provided." },
        { status: 400 }
      );
    }

    const result = await processAndStoreImage(file);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to upload image.";
    const status =
      message.includes("Only image") || message.includes("exceeds") ? 400 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
