import crypto from "crypto";
import type { AuditLogEntry } from "@/lib/cms/types";
import { withLocalCmsMutation } from "./local-store";
import { getPool, getStorageMode } from "./pool";
import { ensureCmsSchema, loadLocalCmsData } from "./schema";

export interface AppendAuditInput {
  userId?: string | null;
  username: string;
  role: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: Record<string, unknown>;
}

export async function appendAuditLog(input: AppendAuditInput): Promise<void> {
  const entry: AuditLogEntry = {
    id: crypto.randomUUID(),
    userId: input.userId ?? null,
    username: input.username,
    role: input.role,
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId ?? null,
    details: input.details ?? {},
    createdAt: new Date().toISOString(),
  };

  if (getStorageMode() === "postgresql") {
    await ensureCmsSchema();
    const pool = getPool();
    await pool.query(
      `
      INSERT INTO flexwealth_audit_logs (
        id, user_id, username, role, action, entity_type, entity_id, details, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9)
      `,
      [
        entry.id,
        entry.userId,
        entry.username,
        entry.role,
        entry.action,
        entry.entityType,
        entry.entityId,
        JSON.stringify(entry.details),
        entry.createdAt,
      ]
    );
    return;
  }

  await withLocalCmsMutation(loadLocalCmsData, (draft) => {
    draft.auditLogs = [entry, ...draft.auditLogs].slice(0, 500);
  });
}

export async function listAuditLogs(limit = 150): Promise<AuditLogEntry[]> {
  if (getStorageMode() === "postgresql") {
    await ensureCmsSchema();
    const pool = getPool();
    const { rows } = await pool.query(
      "SELECT * FROM flexwealth_audit_logs ORDER BY created_at DESC LIMIT $1",
      [limit]
    );
    return rows.map((row) => ({
      id: String(row.id),
      userId: row.user_id ? String(row.user_id) : null,
      username: String(row.username ?? ""),
      role: String(row.role ?? ""),
      action: String(row.action ?? ""),
      entityType: String(row.entity_type ?? ""),
      entityId: row.entity_id ? String(row.entity_id) : null,
      details:
        row.details && typeof row.details === "object"
          ? (row.details as Record<string, unknown>)
          : {},
      createdAt:
        row.created_at instanceof Date
          ? row.created_at.toISOString()
          : String(row.created_at ?? ""),
    }));
  }

  const data = await loadLocalCmsData();
  return data.auditLogs.slice(0, limit);
}
