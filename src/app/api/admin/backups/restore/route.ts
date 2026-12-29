import { NextResponse } from "next/server";
import { appendAuditLog } from "@/lib/db/audit";
import {
  getBackupWithPayload,
  restoreFromBackupPayload,
  validateBackupPayload,
} from "@/lib/db/backups";
import { requireCapability } from "@/lib/rbac";

export async function POST(request: Request) {
  const auth = await requireCapability("backups.manage");
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as {
      backupId?: string;
      payload?: unknown;
      confirmation?: string;
    };

    if (String(body.confirmation ?? "").trim() !== "RESTORE") {
      return NextResponse.json(
        {
          error:
            'Please confirm restoration by typing "RESTORE" explicitly.',
        },
        { status: 400 }
      );
    }

    let rawPayload: unknown = body.payload;
    if (body.backupId && !rawPayload) {
      const record = await getBackupWithPayload(body.backupId);
      if (!record || !record.payload) {
        return NextResponse.json(
          { error: "Backup snapshot not found." },
          { status: 404 }
        );
      }
      rawPayload = record.payload;
    }

    const validation = validateBackupPayload(rawPayload);
    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const result = await restoreFromBackupPayload(
      validation.payload,
      auth.session.username
    );

    await appendAuditLog({
      userId: auth.session.userId,
      username: auth.session.username,
      role: auth.session.role,
      action: "backup.restore",
      entityType: "backup",
      entityId: body.backupId ?? "uploaded-json",
      details: result,
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to restore CMS backup.",
      },
      { status: 500 }
    );
  }
}
