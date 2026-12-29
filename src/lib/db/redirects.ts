import crypto from "crypto";
import type { RedirectRule } from "@/lib/cms/types";
import { withLocalCmsMutation } from "./local-store";
import { getPool, getStorageMode, isProductionBuildPhase } from "./pool";
import { ensureCmsSchema, loadLocalCmsData } from "./schema";

export function normalizeRedirectPath(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "/";
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  const withoutQuery = trimmed.split("?")[0].split("#")[0];
  const withSlash = withoutQuery.startsWith("/")
    ? withoutQuery
    : `/${withoutQuery}`;
  const cleaned = withSlash.replace(/\/+/g, "/");
  return cleaned.length > 1 ? cleaned.replace(/\/+$/, "") : cleaned;
}

export function normalizeTargetUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "/";
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  const withSlash = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  const [pathnamePart, rest] = withSlash.split(/(?=[?#])/);
  const cleanedPath =
    pathnamePart.length > 1
      ? pathnamePart.replace(/\/+/g, "/").replace(/\/+$/, "")
      : "/";
  return rest ? `${cleanedPath}${rest}` : cleanedPath;
}

function mapPgRedirect(row: Record<string, unknown>): RedirectRule {
  return {
    id: String(row.id),
    sourcePath: String(row.source_path),
    targetUrl: String(row.target_url),
    statusCode: Number(row.status_code) === 302 ? 302 : 301,
    isActive: Boolean(row.is_active),
    hits: Number(row.hits ?? 0),
    notes: String(row.notes ?? ""),
    createdBy: row.created_by ? String(row.created_by) : null,
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at ?? ""),
    updatedAt:
      row.updated_at instanceof Date
        ? row.updated_at.toISOString()
        : String(row.updated_at ?? ""),
  };
}

export async function listRedirects(): Promise<RedirectRule[]> {
  if (getStorageMode() === "postgresql") {
    try {
      await ensureCmsSchema();
      const pool = getPool();
      const { rows } = await pool.query(
        "SELECT * FROM flexwealth_redirects ORDER BY created_at DESC"
      );
      return rows.map((r) => mapPgRedirect(r as Record<string, unknown>));
    } catch (err) {
      if (isProductionBuildPhase()) return [];
      throw err;
    }
  }
  const data = await loadLocalCmsData();
  return [...data.redirects].sort((a, b) =>
    (b.createdAt || "").localeCompare(a.createdAt || "")
  );
}

const globalForRedirectCache = globalThis as unknown as {
  __flexewealthActiveRedirectsCache?: Array<
    Pick<RedirectRule, "id" | "sourcePath" | "targetUrl" | "statusCode">
  > | null;
};

export function invalidateActiveRedirectsCache(): void {
  globalForRedirectCache.__flexewealthActiveRedirectsCache = null;
}

export async function listActiveRedirects(): Promise<
  Array<Pick<RedirectRule, "id" | "sourcePath" | "targetUrl" | "statusCode">>
> {
  if (
    globalForRedirectCache.__flexewealthActiveRedirectsCache !== undefined &&
    globalForRedirectCache.__flexewealthActiveRedirectsCache !== null
  ) {
    return globalForRedirectCache.__flexewealthActiveRedirectsCache;
  }
  const all = await listRedirects();
  const active = all
    .filter((r) => r.isActive)
    .map(({ id, sourcePath, targetUrl, statusCode }) => ({
      id,
      sourcePath,
      targetUrl,
      statusCode,
    }));
  globalForRedirectCache.__flexewealthActiveRedirectsCache = active;
  return active;
}

export async function getRedirectById(
  id: string
): Promise<RedirectRule | null> {
  const all = await listRedirects();
  return all.find((r) => r.id === id) ?? null;
}

export interface UpsertRedirectInput {
  sourcePath: string;
  targetUrl: string;
  statusCode: 301 | 302;
  isActive?: boolean;
  notes?: string;
  createdBy?: string | null;
}

export async function createRedirectRule(
  input: UpsertRedirectInput
): Promise<RedirectRule> {
  const sourcePath = normalizeRedirectPath(input.sourcePath);
  const targetUrl = normalizeTargetUrl(input.targetUrl);
  const statusCode: 301 | 302 = input.statusCode === 302 ? 302 : 301;
  const now = new Date().toISOString();

  if (sourcePath === "/") {
    throw new Error("Root path '/' cannot be used as a redirect source.");
  }

  const rule: RedirectRule = {
    id: crypto.randomUUID(),
    sourcePath,
    targetUrl,
    statusCode,
    isActive: input.isActive !== false,
    hits: 0,
    notes: String(input.notes ?? "").trim(),
    createdBy: input.createdBy ?? null,
    createdAt: now,
    updatedAt: now,
  };

  if (getStorageMode() === "postgresql") {
    await ensureCmsSchema();
    const pool = getPool();
    const dup = await pool.query(
      "SELECT id FROM flexwealth_redirects WHERE source_path = $1 LIMIT 1",
      [sourcePath]
    );
    if (dup.rows.length > 0) {
      throw new Error(
        `A redirect for source path "${sourcePath}" already exists.`
      );
    }
    await pool.query(
      `
      INSERT INTO flexwealth_redirects (
        id, source_path, target_url, status_code, is_active, hits, notes,
        created_by, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      `,
      [
        rule.id,
        rule.sourcePath,
        rule.targetUrl,
        rule.statusCode,
        rule.isActive,
        rule.hits,
        rule.notes,
        rule.createdBy,
        rule.createdAt,
        rule.updatedAt,
      ]
    );
    invalidateActiveRedirectsCache();
    return rule;
  }

  const created = await withLocalCmsMutation(loadLocalCmsData, (draft) => {
    if (draft.redirects.some((r) => r.sourcePath === sourcePath)) {
      throw new Error(
        `A redirect for source path "${sourcePath}" already exists.`
      );
    }
    draft.redirects.unshift(rule);
    return rule;
  });
  invalidateActiveRedirectsCache();
  return created;
}

export async function updateRedirectRule(
  id: string,
  input: Partial<UpsertRedirectInput>
): Promise<RedirectRule> {
  const existing = await getRedirectById(id);
  if (!existing) throw new Error("Redirect rule not found.");

  const sourcePath = input.sourcePath
    ? normalizeRedirectPath(input.sourcePath)
    : existing.sourcePath;
  const targetUrl = input.targetUrl
    ? normalizeTargetUrl(input.targetUrl)
    : existing.targetUrl;
  const statusCode: 301 | 302 =
    input.statusCode !== undefined
      ? input.statusCode === 302
        ? 302
        : 301
      : existing.statusCode;
  const isActive =
    input.isActive !== undefined ? Boolean(input.isActive) : existing.isActive;
  const notes =
    input.notes !== undefined ? String(input.notes).trim() : existing.notes;
  const now = new Date().toISOString();

  if (sourcePath === "/") {
    throw new Error("Root path '/' cannot be used as a redirect source.");
  }

  if (getStorageMode() === "postgresql") {
    await ensureCmsSchema();
    const pool = getPool();
    const dup = await pool.query(
      "SELECT id FROM flexwealth_redirects WHERE source_path = $1 AND id <> $2 LIMIT 1",
      [sourcePath, id]
    );
    if (dup.rows.length > 0) {
      throw new Error(
        `Another redirect already uses source path "${sourcePath}".`
      );
    }
    const { rows } = await pool.query(
      `
      UPDATE flexwealth_redirects
      SET source_path = $1, target_url = $2, status_code = $3, is_active = $4, notes = $5, updated_at = $6
      WHERE id = $7
      RETURNING *
      `,
      [sourcePath, targetUrl, statusCode, isActive, notes, now, id]
    );
    invalidateActiveRedirectsCache();
    return mapPgRedirect(rows[0] as Record<string, unknown>);
  }

  const updatedRule = await withLocalCmsMutation(loadLocalCmsData, (draft) => {
    if (
      draft.redirects.some((r) => r.sourcePath === sourcePath && r.id !== id)
    ) {
      throw new Error(
        `Another redirect already uses source path "${sourcePath}".`
      );
    }
    const target = draft.redirects.find((r) => r.id === id);
    if (!target) throw new Error("Redirect rule not found.");
    target.sourcePath = sourcePath;
    target.targetUrl = targetUrl;
    target.statusCode = statusCode;
    target.isActive = isActive;
    target.notes = notes;
    target.updatedAt = now;
    return target;
  });
  invalidateActiveRedirectsCache();
  return updatedRule;
}

export async function deleteRedirectRule(id: string): Promise<void> {
  if (getStorageMode() === "postgresql") {
    await ensureCmsSchema();
    const pool = getPool();
    await pool.query("DELETE FROM flexwealth_redirects WHERE id = $1", [id]);
    invalidateActiveRedirectsCache();
    return;
  }
  await withLocalCmsMutation(loadLocalCmsData, (draft) => {
    draft.redirects = draft.redirects.filter((r) => r.id !== id);
  });
  invalidateActiveRedirectsCache();
}

export async function incrementRedirectHit(id: string): Promise<void> {
  if (getStorageMode() === "postgresql") {
    await ensureCmsSchema();
    const pool = getPool();
    await pool.query(
      "UPDATE flexwealth_redirects SET hits = hits + 1 WHERE id = $1",
      [id]
    );
    return;
  }
  await withLocalCmsMutation(loadLocalCmsData, (draft) => {
    const found = draft.redirects.find((r) => r.id === id);
    if (found) found.hits += 1;
  });
}
