import { NextResponse } from "next/server";
import type { NotFoundStatus } from "@/lib/cms/types";
import { appendAuditLog } from "@/lib/db/audit";
import { delete404Log, update404Log } from "@/lib/db/not-found";
import { requireCapability } from "@/lib/rbac";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireCapability("technical_seo.write");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  try {
    const body = (await request.json()) as { status?: NotFoundStatus };
    const status: NotFoundStatus =
      body.status === "ignored" || body.status === "redirected"
        ? body.status
        : "open";
    const log = await update404Log(id, { status });
    await appendAuditLog({
      userId: auth.session.userId,
      username: auth.session.username,
      role: auth.session.role,
      action: "404.update_status",
      entityType: "404_log",
      entityId: id,
      details: { path: log.path, status },
    });
    return NextResponse.json({ log });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update 404 log." },
      { status: 404 }
    );
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireCapability("technical_seo.write");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  await delete404Log(id);
  await appendAuditLog({
    userId: auth.session.userId,
    username: auth.session.username,
    role: auth.session.role,
    action: "404.delete",
    entityType: "404_log",
    entityId: id,
  });
  return NextResponse.json({ ok: true });
}
