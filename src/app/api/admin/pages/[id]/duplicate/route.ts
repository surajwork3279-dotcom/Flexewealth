import { NextResponse } from "next/server";
import { appendAuditLog } from "@/lib/db/audit";
import { duplicatePageRecord } from "@/lib/db/pages";
import { createRevision } from "@/lib/db/revisions";
import { requireCapability } from "@/lib/rbac";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(_request: Request, context: RouteContext) {
  const auth = await requireCapability("pages.content_write");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  try {
    const copy = await duplicatePageRecord(id, auth.session.username);
    await createRevision({
      entityType: "page",
      entityId: copy.id,
      snapshot: copy as unknown as Record<string, unknown>,
      changeSummary: `Duplicated from page ${id} into draft "${copy.slug}"`,
      createdBy: auth.session.username,
      createdByRole: auth.session.role,
    });
    await appendAuditLog({
      userId: auth.session.userId,
      username: auth.session.username,
      role: auth.session.role,
      action: "page.duplicate",
      entityType: "page",
      entityId: copy.id,
      details: { sourceId: id, newSlug: copy.slug },
    });
    return NextResponse.json({ page: copy }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to duplicate page.";
    return NextResponse.json(
      { error: message },
      { status: message.includes("not found") ? 404 : 500 }
    );
  }
}
