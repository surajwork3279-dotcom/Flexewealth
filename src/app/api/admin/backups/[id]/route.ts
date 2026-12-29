import { NextResponse } from "next/server";
import { appendAuditLog } from "@/lib/db/audit";
import { deleteCmsBackup, getBackupWithPayload } from "@/lib/db/backups";
import { requireCapability } from "@/lib/rbac";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  const auth = await requireCapability("backups.manage");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const backup = await getBackupWithPayload(id);
  if (!backup || !backup.payload) {
    return NextResponse.json({ error: "Backup not found." }, { status: 404 });
  }

  const stamp = backup.createdAt
    .slice(0, 16)
    .replace("T", "-")
    .replace(":", "");
  const filename = `flexewealth-backup-${stamp}.json`;

  return new NextResponse(JSON.stringify(backup.payload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireCapability("backups.manage");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  await deleteCmsBackup(id);
  await appendAuditLog({
    userId: auth.session.userId,
    username: auth.session.username,
    role: auth.session.role,
    action: "backup.delete",
    entityType: "backup",
    entityId: id,
  });
  return NextResponse.json({ ok: true });
}
