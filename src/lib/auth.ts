import { cookies } from "next/headers";
import {
  generateSessionToken,
  hashSessionToken,
  verifyPassword,
} from "@/lib/auth-crypto";
import type { SafeCmsUser, UserRole } from "@/lib/cms/types";
import { withLocalCmsMutation } from "@/lib/db/local-store";
import { getPool, getStorageMode } from "@/lib/db/pool";
import { ensureCmsSchema, loadLocalCmsData } from "@/lib/db/schema";
import {
  findUserById,
  findUserByUsernameOrEmail,
  markUserLastLogin,
  toSafeUser,
} from "@/lib/db/users";

export const ADMIN_COOKIE_NAME = "fw_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface AdminSession {
  userId: string;
  username: string;
  email: string;
  fullName: string;
  role: UserRole;
  expiresAt: string;
}

export async function authenticateUser(
  identifier: string,
  password: string
): Promise<SafeCmsUser | null> {
  const user = await findUserByUsernameOrEmail(identifier);
  if (!user || !user.isActive) return null;
  if (!verifyPassword(password, user.passwordHash)) return null;
  await markUserLastLogin(user.id);
  return toSafeUser(user);
}

export async function createUserSession(userId: string): Promise<{
  token: string;
  expiresAt: string;
}> {
  const token = generateSessionToken();
  const tokenHash = hashSessionToken(token);
  const expiresAt = new Date(
    Date.now() + SESSION_TTL_SECONDS * 1000
  ).toISOString();
  const createdAt = new Date().toISOString();

  if (getStorageMode() === "postgresql") {
    await ensureCmsSchema();
    const pool = getPool();
    // Prune expired sessions occasionally
    await pool.query(
      "DELETE FROM flexwealth_sessions WHERE expires_at < NOW()"
    );
    await pool.query(
      `
      INSERT INTO flexwealth_sessions (token_hash, user_id, expires_at, created_at)
      VALUES ($1, $2, $3, $4)
      `,
      [tokenHash, userId, expiresAt, createdAt]
    );
  } else {
    await withLocalCmsMutation(loadLocalCmsData, (draft) => {
      const nowMs = Date.now();
      draft.sessions = draft.sessions.filter(
        (s) => new Date(s.expiresAt).getTime() > nowMs
      );
      draft.sessions.push({ tokenHash, userId, expiresAt, createdAt });
    });
  }

  return { token, expiresAt };
}

export async function verifySessionToken(
  token: string | undefined | null
): Promise<AdminSession | null> {
  if (!token) return null;
  const tokenHash = hashSessionToken(token);

  if (getStorageMode() === "postgresql") {
    await ensureCmsSchema();
    const pool = getPool();
    const { rows } = await pool.query(
      `
      SELECT s.expires_at, u.id, u.username, u.email, u.full_name, u.role, u.is_active
      FROM flexwealth_sessions s
      JOIN flexwealth_users u ON u.id = s.user_id
      WHERE s.token_hash = $1
      LIMIT 1
      `,
      [tokenHash]
    );
    const row = rows[0];
    if (!row || !row.is_active) return null;
    const expiresAt =
      row.expires_at instanceof Date
        ? row.expires_at.toISOString()
        : String(row.expires_at);
    if (new Date(expiresAt).getTime() <= Date.now()) {
      await pool.query("DELETE FROM flexwealth_sessions WHERE token_hash = $1", [
        tokenHash,
      ]);
      return null;
    }
    return {
      userId: String(row.id),
      username: String(row.username),
      email: String(row.email),
      fullName: String(row.full_name),
      role: row.role as UserRole,
      expiresAt,
    };
  }

  const data = await loadLocalCmsData();
  const session = data.sessions.find((s) => s.tokenHash === tokenHash);
  if (!session) return null;
  if (new Date(session.expiresAt).getTime() <= Date.now()) {
    return null;
  }
  const user = await findUserById(session.userId);
  if (!user || !user.isActive) return null;

  return {
    userId: user.id,
    username: user.username,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    expiresAt: session.expiresAt,
  };
}

export async function revokeSessionToken(
  token: string | undefined | null
): Promise<void> {
  if (!token) return;
  const tokenHash = hashSessionToken(token);

  if (getStorageMode() === "postgresql") {
    await ensureCmsSchema();
    const pool = getPool();
    await pool.query("DELETE FROM flexwealth_sessions WHERE token_hash = $1", [
      tokenHash,
    ]);
    return;
  }

  await withLocalCmsMutation(loadLocalCmsData, (draft) => {
    draft.sessions = draft.sessions.filter((s) => s.tokenHash !== tokenHash);
  });
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export function getSessionCookieOptions(
  maxAge = SESSION_TTL_SECONDS,
  request?: Request
) {
  let secure = false;
  if (request) {
    const forwardedProto = request.headers
      .get("x-forwarded-proto")
      ?.split(",")[0]
      ?.trim()
      .toLowerCase();
    secure =
      forwardedProto === "https" || request.url.toLowerCase().startsWith("https://");
  } else {
    secure =
      process.env.NODE_ENV === "production" &&
      process.env.ALLOW_INSECURE_LOCAL_COOKIE !== "true";
  }
  return {
    name: ADMIN_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    secure,
    path: "/",
    maxAge,
  };
}
