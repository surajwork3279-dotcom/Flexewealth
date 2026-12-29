import crypto from "crypto";
import type { NotFoundLogEntry, NotFoundStatus } from "@/lib/cms/types";
import { withLocalCmsMutation } from "./local-store";
import { getPool, getStorageMode, isProductionBuildPhase } from "./pool";
import { normalizeRedirectPath } from "./redirects";
import { ensureCmsSchema, loadLocalCmsData } from "./schema";

const NOISE_PREFIXES = ["/_next", "/api", "/__nextjs", "/uploads", "/images"];
const NOISE_EXTENSIONS = new Set([
  ".map",
  ".ico",
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".avif",
  ".gif",
  ".svg",
  ".css",
  ".js",
  ".mjs",
  ".woff",
  ".woff2",
  ".ttf",
  ".eot",
  ".txt",
  ".xml",
]);

export function shouldIgnore404Path(rawPath: string): boolean {
  const normalized = normalizeRedirectPath(rawPath).toLowerCase();
  if (!normalized || normalized === "/") return true;
  if (NOISE_PREFIXES.some((prefix) => normalized.startsWith(prefix))) {
    return true;
  }
  const dotIdx = normalized.lastIndexOf(".");
  if (dotIdx > normalized.lastIndexOf("/")) {
    const ext = normalized.slice(dotIdx);
    if (NOISE_EXTENSIONS.has(ext)) return true;
  }
  return false;
}

function mapPgNotFound(row: Record<string, unknown>): NotFoundLogEntry {
  const status: NotFoundStatus =
    row.status === "redirected" || row.status === "ignored"
      ? row.status
      : "open";
  return {
    id: String(row.id),
    path: String(row.path),
    hitCount: Number(row.hit_count ?? 1),
    lastReferrer: String(row.last_referrer ?? ""),
    lastUserAgent: String(row.last_user_agent ?? ""),
    status,
    redirectId: row.redirect_id ? String(row.redirect_id) : null,
    firstSeenAt:
      row.first_seen_at instanceof Date
        ? row.first_seen_at.toISOString()
        : String(row.first_seen_at ?? ""),
    lastSeenAt:
      row.last_seen_at instanceof Date
        ? row.last_seen_at.toISOString()
        : String(row.last_seen_at ?? ""),
  };
}

export async function record404Hit(input: {
  path: string;
  referrer?: string;
  userAgent?: string;
}): Promise<void> {
  if (isProductionBuildPhase()) return;
  const normalized = normalizeRedirectPath(input.path);
  if (shouldIgnore404Path(normalized)) return;

  const referrer = String(input.referrer ?? "").slice(0, 500);
  const userAgent = String(input.userAgent ?? "").slice(0, 300);
  const now = new Date().toISOString();

  if (getStorageMode() === "postgresql") {
    await ensureCmsSchema();
    const pool = getPool();
    await pool.query(
      `
      INSERT INTO flexwealth_404_logs (
        id, path, hit_count, last_referrer, last_user_agent, status, first_seen_at, last_seen_at
      ) VALUES ($1, $2, 1, $3, $4, 'open', $5, $5)
      ON CONFLICT (path) DO UPDATE SET
        hit_count = flexwealth_404_logs.hit_count + 1,
        last_referrer = CASE WHEN EXCLUDED.last_referrer <> '' THEN EXCLUDED.last_referrer ELSE flexwealth_404_logs.last_referrer END,
        last_user_agent = CASE WHEN EXCLUDED.last_user_agent <> '' THEN EXCLUDED.last_user_agent ELSE flexwealth_404_logs.last_user_agent END,
        last_seen_at = EXCLUDED.last_seen_at
      `,
      [crypto.randomUUID(), normalized, referrer, userAgent, now]
    );
    return;
  }

  await withLocalCmsMutation(loadLocalCmsData, (draft) => {
    const existing = draft.notFoundLogs.find((item) => item.path === normalized);
    if (existing) {
      existing.hitCount += 1;
      if (referrer) existing.lastReferrer = referrer;
      if (userAgent) existing.lastUserAgent = userAgent;
      existing.lastSeenAt = now;
    } else {
      draft.notFoundLogs.unshift({
        id: crypto.randomUUID(),
        path: normalized,
        hitCount: 1,
        lastReferrer: referrer,
        lastUserAgent: userAgent,
        status: "open",
        redirectId: null,
        firstSeenAt: now,
        lastSeenAt: now,
      });
    }
  });
}

export async function list404Logs(): Promise<NotFoundLogEntry[]> {
  if (getStorageMode() === "postgresql") {
    await ensureCmsSchema();
    const pool = getPool();
    const { rows } = await pool.query(
      "SELECT * FROM flexwealth_404_logs ORDER BY hit_count DESC, last_seen_at DESC"
    );
    return rows.map((r) => mapPgNotFound(r as Record<string, unknown>));
  }

  const data = await loadLocalCmsData();
  return [...data.notFoundLogs].sort((a, b) => {
    if (b.hitCount !== a.hitCount) return b.hitCount - a.hitCount;
    return (b.lastSeenAt || "").localeCompare(a.lastSeenAt || "");
  });
}

export async function get404LogById(
  id: string
): Promise<NotFoundLogEntry | null> {
  const all = await list404Logs();
  return all.find((item) => item.id === id) ?? null;
}

export async function update404Log(
  id: string,
  updates: { status?: NotFoundStatus; redirectId?: string | null }
): Promise<NotFoundLogEntry> {
  const existing = await get404LogById(id);
  if (!existing) throw new Error("404 log entry not found.");

  const nextStatus: NotFoundStatus = updates.status ?? existing.status;
  const nextRedirectId =
    updates.redirectId !== undefined ? updates.redirectId : existing.redirectId;

  if (getStorageMode() === "postgresql") {
    await ensureCmsSchema();
    const pool = getPool();
    const { rows } = await pool.query(
      `
      UPDATE flexwealth_404_logs
      SET status = $1, redirect_id = $2
      WHERE id = $3
      RETURNING *
      `,
      [nextStatus, nextRedirectId, id]
    );
    return mapPgNotFound(rows[0] as Record<string, unknown>);
  }

  return withLocalCmsMutation(loadLocalCmsData, (draft) => {
    const target = draft.notFoundLogs.find((item) => item.id === id);
    if (!target) throw new Error("404 log entry not found.");
    target.status = nextStatus;
    target.redirectId = nextRedirectId;
    return target;
  });
}

export async function delete404Log(id: string): Promise<void> {
  if (getStorageMode() === "postgresql") {
    await ensureCmsSchema();
    const pool = getPool();
    await pool.query("DELETE FROM flexwealth_404_logs WHERE id = $1", [id]);
    return;
  }
  await withLocalCmsMutation(loadLocalCmsData, (draft) => {
    draft.notFoundLogs = draft.notFoundLogs.filter((item) => item.id !== id);
  });
}
