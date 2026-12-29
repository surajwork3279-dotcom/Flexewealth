import { NextResponse } from "next/server";
import { appendAuditLog } from "@/lib/db/audit";
import { listMediaAssets, uploadMediaAsset } from "@/lib/db/media";
import { requireAuth, requireCapability } from "@/lib/rbac";

export async function GET() {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const assets = await listMediaAssets();
  return NextResponse.json({ assets });
}

export async function POST(request: Request) {
  const auth = await requireCapability("media.write");
  if (!auth.ok) return auth.response;

  try {
    const formData = await request.formData();
    const files = formData.getAll("file").filter((f): f is File => f instanceof File);
    if (files.length === 0) {
      return NextResponse.json(
        { error: "No image file provided." },
        { status: 400 }
      );
    }

    const altText = String(formData.get("altText") ?? "");
    const caption = String(formData.get("caption") ?? "");
    const title = String(formData.get("title") ?? "");

    const uploaded = [];
    for (const file of files) {
      const asset = await uploadMediaAsset(file, {
        altText: files.length === 1 ? altText : "",
        caption: files.length === 1 ? caption : "",
        title: files.length === 1 ? title : "",
        uploadedBy: auth.session.username,
      });
      uploaded.push(asset);
      await appendAuditLog({
        userId: auth.session.userId,
        username: auth.session.username,
        role: auth.session.role,
        action: "media.upload",
        entityType: "media",
        entityId: asset.id,
        details: { filename: asset.filename, url: asset.url },
      });
    }

    return NextResponse.json(
      { asset: uploaded[0], assets: uploaded },
      { status: 201 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to upload media asset.";
    const status =
      message.includes("Only ") ||
      message.includes("exceeds") ||
      message.includes("not permitted")
        ? 400
        : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
