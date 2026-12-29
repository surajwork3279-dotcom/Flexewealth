import { NextResponse } from "next/server";
import { appendAuditLog } from "@/lib/db/audit";
import { createCmsBackup, listCmsBackups } from "@/lib/db/backups";
import { requireCapability } from "@/lib/rbac";

export async function GET() {
  const auth = await requireCapability("backups.manage");
  if (!auth.ok) return auth.response;

  const backups = await listCmsBackups();
  return NextResponse.json({ backups });
}

export async function POST(request: Request) {
  const auth = await requireCapability("backups.manage");
  if (!auth.ok) return auth.response;

  let label = "";
  try {
    const body = (await request.json()) as { label?: string };
    label = String(body.label ?? "").trim();
  } catch {
    label = "";
  }

  const backup = await createCmsBackup({
    label: label || `Manual Backup ${new Date().toISOString().slice(0, 16)}`,
    backupType: "manual",
    createdBy: auth.session.username,
  });

  await appendAuditLog({
    userId: auth.session.userId,
    username: auth.session.username,
    role: auth.session.role,
    action: "backup.create",
    entityType: "backup",
    entityId: backup.id,
    details: { label: backup.label, sizeBytes: backup.sizeBytes },
  });

  return NextResponse.json({ backup }, { status: 201 });
}
