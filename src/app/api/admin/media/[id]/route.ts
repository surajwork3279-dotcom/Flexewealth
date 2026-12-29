import { NextResponse } from "next/server";
import { appendAuditLog } from "@/lib/db/audit";
import {
  deleteMediaAsset,
  findMediaUsage,
  getMediaById,
  replaceMediaFile,
  updateMediaAsset,
} from "@/lib/db/media";
import { hasCapability, requireAuth, requireCapability } from "@/lib/rbac";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const asset = await getMediaById(id);
  if (!asset) {
    return NextResponse.json({ error: "Media asset not found." }, { status: 404 });
  }
  const usages = await findMediaUsage(asset.url);
  return NextResponse.json({ asset, usages });
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireCapability("media.write");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  try {
    const body = (await request.json()) as {
      filename?: string;
      title?: string;
      altText?: string;
      caption?: string;
      isFeatured?: boolean;
    };
    const asset = await updateMediaAsset(id, body);
    await appendAuditLog({
      userId: auth.session.userId,
      username: auth.session.username,
      role: auth.session.role,
      action: "media.update",
      entityType: "media",
      entityId: asset.id,
      details: { filename: asset.filename, altText: asset.altText },
    });
    return NextResponse.json({ asset });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to update media asset.";
    return NextResponse.json(
      { error: message },
      {
        status: message.includes("not found")
          ? 404
          : message.includes("already exists") || message.includes("valid")
            ? 400
            : 500,
      }
    );
  }
}

export async function PUT(request: Request, context: RouteContext) {
  const auth = await requireCapability("media.write");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Replacement image file is required." },
        { status: 400 }
      );
    }
    const asset = await replaceMediaFile(id, file);
    await appendAuditLog({
      userId: auth.session.userId,
      username: auth.session.username,
      role: auth.session.role,
      action: "media.replace",
      entityType: "media",
      entityId: asset.id,
      details: { filename: asset.filename },
    });
    return NextResponse.json({ asset });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to replace media file.";
    return NextResponse.json(
      { error: message },
      { status: message.includes("not found") ? 404 : 400 }
    );
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const auth = await requireCapability("media.write");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const { searchParams } = new URL(request.url);
  const force = searchParams.get("force") === "true";

  if (force && !hasCapability(auth.session.role, "media.force_delete")) {
    return NextResponse.json(
      { error: "Forbidden: only Admin can force-delete media assets currently in use." },
      { status: 403 }
    );
  }

  try {
    const { deleted } = await deleteMediaAsset(id, { force });
    await appendAuditLog({
      userId: auth.session.userId,
      username: auth.session.username,
      role: auth.session.role,
      action: "media.delete",
      entityType: "media",
      entityId: id,
      details: { filename: deleted.filename, url: deleted.url, force },
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to delete media asset.";
    const status = message.includes("not found")
      ? 404
      : message.includes("currently referenced")
        ? 409
        : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
