import { NextResponse } from "next/server";
import { processAndStoreImage } from "@/lib/blogs/media";
import { requireCapability } from "@/lib/rbac";

export async function POST(request: Request) {
  const auth = await requireCapability("media.write");
  if (!auth.ok) return auth.response;

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "No image file provided." },
        { status: 400 }
      );
    }

    const result = await processAndStoreImage(file, auth.session.username);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to upload image.";
    const status =
      message.includes("Only ") ||
      message.includes("exceeds") ||
      message.includes("not permitted")
        ? 400
        : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
