import crypto from "crypto";
import type { RevisionEntityType, RevisionRecord } from "@/lib/cms/types";
import { withLocalCmsMutation } from "./local-store";
import { getPool, getStorageMode } from "./pool";
import { ensureCmsSchema, loadLocalCmsData } from "./schema";

export interface CreateRevisionInput {
  entityType: RevisionEntityType;
  entityId: string;
  snapshot: Record<string, unknown>;
  changeSummary: string;
  createdBy: string | null;
  createdByRole: string | null;
}

function mapPgRevision(row: Record<string, unknown>): RevisionRecord {
  return {
    id: String(row.id),
    entityType: row.entity_type as RevisionEntityType,
    entityId: String(row.entity_id),
    versionNumber: Number(row.version_number ?? 1),
    snapshot:
      row.snapshot && typeof row.snapshot === "object"
        ? (row.snapshot as Record<string, unknown>)
        : {},
    changeSummary: String(row.change_summary ?? ""),
    createdBy: row.created_by ? String(row.created_by) : null,
    createdByRole: row.created_by_role ? String(row.created_by_role) : null,
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at ?? ""),
  };
}

export async function createRevision(
  input: CreateRevisionInput
): Promise<RevisionRecord> {
  const now = new Date().toISOString();

  if (getStorageMode() === "postgresql") {
    await ensureCmsSchema();
    const pool = getPool();
    const maxRes = await pool.query<{ max_ver: number }>(
      `
      SELECT COALESCE(MAX(version_number), 0)::int AS max_ver
      FROM flexwealth_revisions
      WHERE entity_type = $1 AND entity_id = $2
      `,
      [input.entityType, input.entityId]
    );
    const versionNumber = Number(maxRes.rows[0]?.max_ver ?? 0) + 1;
    const id = crypto.randomUUID();
    await pool.query(
      `
      INSERT INTO flexwealth_revisions (
        id, entity_type, entity_id, version_number, snapshot,
        change_summary, created_by, created_by_role, created_at
      ) VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7, $8, $9)
      `,
      [
        id,
        input.entityType,
        input.entityId,
        versionNumber,
        JSON.stringify(input.snapshot),
        input.changeSummary,
        input.createdBy,
        input.createdByRole,
        now,
      ]
    );
    return {
      id,
      entityType: input.entityType,
      entityId: input.entityId,
      versionNumber,
      snapshot: input.snapshot,
      changeSummary: input.changeSummary,
      createdBy: input.createdBy,
      createdByRole: input.createdByRole,
      createdAt: now,
    };
  }

  return withLocalCmsMutation(loadLocalCmsData, (draft) => {
    const existing = draft.revisions.filter(
      (r) => r.entityType === input.entityType && r.entityId === input.entityId
    );
    const maxVer = existing.reduce(
      (acc, item) => Math.max(acc, item.versionNumber),
      0
    );
    const record: RevisionRecord = {
      id: crypto.randomUUID(),
      entityType: input.entityType,
      entityId: input.entityId,
      versionNumber: maxVer + 1,
      snapshot: JSON.parse(JSON.stringify(input.snapshot)) as Record<
        string,
        unknown
      >,
      changeSummary: input.changeSummary,
      createdBy: input.createdBy,
      createdByRole: input.createdByRole,
      createdAt: now,
    };
    draft.revisions.unshift(record);
    return record;
  });
}

export async function listRevisions(filters?: {
  entityType?: RevisionEntityType;
  entityId?: string;
  limit?: number;
}): Promise<RevisionRecord[]> {
  const limit = filters?.limit ?? 100;

  if (getStorageMode() === "postgresql") {
    await ensureCmsSchema();
    const pool = getPool();
    const clauses: string[] = [];
    const params: unknown[] = [];

    if (filters?.entityType) {
      params.push(filters.entityType);
      clauses.push(`entity_type = $${params.length}`);
    }
    if (filters?.entityId) {
      params.push(filters.entityId);
      clauses.push(`entity_id = $${params.length}`);
    }

    params.push(limit);
    const where = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
    const { rows } = await pool.query(
      `SELECT * FROM flexwealth_revisions ${where} ORDER BY created_at DESC, version_number DESC LIMIT $${params.length}`,
      params
    );
    return rows.map((r) => mapPgRevision(r as Record<string, unknown>));
  }

  const data = await loadLocalCmsData();
  return data.revisions
    .filter((r) => {
      if (filters?.entityType && r.entityType !== filters.entityType)
        return false;
      if (filters?.entityId && r.entityId !== filters.entityId) return false;
      return true;
    })
    .slice(0, limit);
}

export async function getRevisionById(
  id: string
): Promise<RevisionRecord | null> {
  if (getStorageMode() === "postgresql") {
    await ensureCmsSchema();
    const pool = getPool();
    const { rows } = await pool.query(
      "SELECT * FROM flexwealth_revisions WHERE id = $1 LIMIT 1",
      [id]
    );
    return rows[0] ? mapPgRevision(rows[0] as Record<string, unknown>) : null;
  }
  const data = await loadLocalCmsData();
  return data.revisions.find((r) => r.id === id) ?? null;
}

export function summarizeSnapshotDiff(
  before: Record<string, unknown>,
  after: Record<string, unknown>
): string[] {
  const changes: string[] = [];
  const keys = Array.from(
    new Set([...Object.keys(before || {}), ...Object.keys(after || {})])
  );
  for (const key of keys) {
    if (["updatedAt", "createdAt", "updatedBy", "createdBy"].includes(key)) {
      continue;
    }
    const prevStr = JSON.stringify(before?.[key]);
    const nextStr = JSON.stringify(after?.[key]);
    if (prevStr !== nextStr) {
      if (key === "content" && typeof after[key] === "object" && after[key]) {
        const prevSec = Array.isArray(
          (before?.content as { sections?: unknown[] } | undefined)?.sections
        )
          ? (before.content as { sections: unknown[] }).sections.length
          : 0;
        const nextSec = Array.isArray(
          (after.content as { sections?: unknown[] }).sections
        )
          ? (after.content as { sections: unknown[] }).sections.length
          : 0;
        changes.push(
          prevSec !== nextSec
            ? `Content & sections (${prevSec} → ${nextSec} sections)`
            : "Page content updated"
        );
      } else if (key === "seo") {
        changes.push("On-page SEO settings updated");
      } else if (key === "schemas") {
        const prevLen = Array.isArray(before?.schemas)
          ? before.schemas.length
          : 0;
        const nextLen = Array.isArray(after?.schemas)
          ? after.schemas.length
          : 0;
        changes.push(`Schema JSON-LD entities (${prevLen} → ${nextLen})`);
      } else {
        changes.push(`Field "${key}" changed`);
      }
    }
  }
  return changes.length > 0 ? changes : ["No structural differences detected"];
}
