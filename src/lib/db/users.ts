import crypto from "crypto";
import { hashPassword } from "@/lib/auth-crypto";
import type { CmsUser, SafeCmsUser, UserRole } from "@/lib/cms/types";
import { withLocalCmsMutation } from "./local-store";
import { getPool, getStorageMode } from "./pool";
import { ensureCmsSchema, loadLocalCmsData } from "./schema";

export function toSafeUser(user: CmsUser): SafeCmsUser {
  const { passwordHash: _ignored, ...safe } = user;
  void _ignored;
  return safe;
}

function mapPgUser(row: Record<string, unknown>): CmsUser {
  const role: UserRole =
    row.role === "admin" || row.role === "seo_manager" || row.role === "editor"
      ? row.role
      : "editor";
  return {
    id: String(row.id),
    username: String(row.username),
    email: String(row.email),
    fullName: String(row.full_name ?? ""),
    passwordHash: String(row.password_hash ?? ""),
    role,
    isActive: Boolean(row.is_active),
    lastLoginAt: row.last_login_at
      ? row.last_login_at instanceof Date
        ? row.last_login_at.toISOString()
        : String(row.last_login_at)
      : null,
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

export async function listUsers(): Promise<SafeCmsUser[]> {
  if (getStorageMode() === "postgresql") {
    await ensureCmsSchema();
    const pool = getPool();
    const { rows } = await pool.query(
      "SELECT * FROM flexwealth_users ORDER BY created_at ASC"
    );
    return rows.map((r) => toSafeUser(mapPgUser(r as Record<string, unknown>)));
  }
  const data = await loadLocalCmsData();
  return data.users.map(toSafeUser);
}

export async function findUserByUsernameOrEmail(
  identifier: string
): Promise<CmsUser | null> {
  const needle = identifier.trim().toLowerCase();
  if (!needle) return null;

  if (getStorageMode() === "postgresql") {
    await ensureCmsSchema();
    const pool = getPool();
    const { rows } = await pool.query(
      "SELECT * FROM flexwealth_users WHERE LOWER(username) = $1 OR LOWER(email) = $1 LIMIT 1",
      [needle]
    );
    if (!rows[0]) return null;
    return mapPgUser(rows[0] as Record<string, unknown>);
  }

  const data = await loadLocalCmsData();
  return (
    data.users.find(
      (u) =>
        u.username.toLowerCase() === needle || u.email.toLowerCase() === needle
    ) ?? null
  );
}

export async function findUserById(id: string): Promise<CmsUser | null> {
  if (getStorageMode() === "postgresql") {
    await ensureCmsSchema();
    const pool = getPool();
    const { rows } = await pool.query(
      "SELECT * FROM flexwealth_users WHERE id = $1 LIMIT 1",
      [id]
    );
    if (!rows[0]) return null;
    return mapPgUser(rows[0] as Record<string, unknown>);
  }
  const data = await loadLocalCmsData();
  return data.users.find((u) => u.id === id) ?? null;
}

export async function markUserLastLogin(userId: string): Promise<void> {
  const now = new Date().toISOString();
  if (getStorageMode() === "postgresql") {
    await ensureCmsSchema();
    const pool = getPool();
    await pool.query(
      "UPDATE flexwealth_users SET last_login_at = $1, updated_at = $1 WHERE id = $2",
      [now, userId]
    );
    return;
  }
  await withLocalCmsMutation(loadLocalCmsData, (draft) => {
    const user = draft.users.find((u) => u.id === userId);
    if (user) {
      user.lastLoginAt = now;
      user.updatedAt = now;
    }
  });
}

export interface CreateUserInput {
  username: string;
  email: string;
  fullName: string;
  password: string;
  role: UserRole;
  isActive?: boolean;
}

export async function createCmsUser(
  input: CreateUserInput
): Promise<SafeCmsUser> {
  const username = input.username.trim().toLowerCase();
  const email = input.email.trim().toLowerCase();
  const fullName = input.fullName.trim() || username;
  const password = input.password;
  const role: UserRole =
    input.role === "admin" ||
    input.role === "seo_manager" ||
    input.role === "editor"
      ? input.role
      : "editor";

  if (!username || !/^[a-z0-9._-]{3,40}$/.test(username)) {
    throw new Error(
      "Username must be 3–40 characters (letters, numbers, dot, underscore, or hyphen)."
    );
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("A valid email address is required.");
  }
  if (!password || password.length < 6) {
    throw new Error("Password must be at least 6 characters long.");
  }

  const now = new Date().toISOString();
  const user: CmsUser = {
    id: crypto.randomUUID(),
    username,
    email,
    fullName,
    passwordHash: hashPassword(password),
    role,
    isActive: input.isActive !== false,
    lastLoginAt: null,
    createdAt: now,
    updatedAt: now,
  };

  if (getStorageMode() === "postgresql") {
    await ensureCmsSchema();
    const pool = getPool();
    const dup = await pool.query(
      "SELECT id FROM flexwealth_users WHERE LOWER(username) = $1 OR LOWER(email) = $2 LIMIT 1",
      [username, email]
    );
    if (dup.rows.length > 0) {
      throw new Error("A user with that username or email already exists.");
    }
    await pool.query(
      `
      INSERT INTO flexwealth_users (
        id, username, email, full_name, password_hash, role, is_active, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      `,
      [
        user.id,
        user.username,
        user.email,
        user.fullName,
        user.passwordHash,
        user.role,
        user.isActive,
        user.createdAt,
        user.updatedAt,
      ]
    );
    return toSafeUser(user);
  }

  return withLocalCmsMutation(loadLocalCmsData, (draft) => {
    if (
      draft.users.some(
        (u) =>
          u.username.toLowerCase() === username ||
          u.email.toLowerCase() === email
      )
    ) {
      throw new Error("A user with that username or email already exists.");
    }
    draft.users.push(user);
    return toSafeUser(user);
  });
}

export interface UpdateUserInput {
  fullName?: string;
  email?: string;
  role?: UserRole;
  isActive?: boolean;
  password?: string;
}

export async function updateCmsUser(
  id: string,
  input: UpdateUserInput
): Promise<SafeCmsUser> {
  const existing = await findUserById(id);
  if (!existing) {
    throw new Error("User not found.");
  }

  const nextRole: UserRole =
    input.role === "admin" ||
    input.role === "seo_manager" ||
    input.role === "editor"
      ? input.role
      : existing.role;
  const nextActive =
    input.isActive !== undefined ? Boolean(input.isActive) : existing.isActive;

  // Safeguard: never demote or deactivate the last active Admin
  if (
    existing.role === "admin" &&
    existing.isActive &&
    (nextRole !== "admin" || !nextActive)
  ) {
    const all = await listUsers();
    const otherActiveAdmins = all.filter(
      (u) => u.id !== id && u.role === "admin" && u.isActive
    );
    if (otherActiveAdmins.length === 0) {
      throw new Error(
        "Cannot demote or deactivate the last active Admin account."
      );
    }
  }

  const nextEmail = input.email?.trim().toLowerCase() || existing.email;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail)) {
    throw new Error("A valid email address is required.");
  }
  const nextFullName = input.fullName?.trim() || existing.fullName;
  let nextPasswordHash = existing.passwordHash;
  if (input.password !== undefined && input.password !== "") {
    if (input.password.length < 6) {
      throw new Error("New password must be at least 6 characters long.");
    }
    nextPasswordHash = hashPassword(input.password);
  }
  const now = new Date().toISOString();

  if (getStorageMode() === "postgresql") {
    await ensureCmsSchema();
    const pool = getPool();
    const dup = await pool.query(
      "SELECT id FROM flexwealth_users WHERE LOWER(email) = $1 AND id <> $2 LIMIT 1",
      [nextEmail, id]
    );
    if (dup.rows.length > 0) {
      throw new Error("Another user already uses that email address.");
    }
    await pool.query(
      `
      UPDATE flexwealth_users
      SET full_name = $1, email = $2, role = $3, is_active = $4, password_hash = $5, updated_at = $6
      WHERE id = $7
      `,
      [nextFullName, nextEmail, nextRole, nextActive, nextPasswordHash, now, id]
    );
    if (!nextActive) {
      await pool.query("DELETE FROM flexwealth_sessions WHERE user_id = $1", [
        id,
      ]);
    }
    const updated = await findUserById(id);
    if (!updated) throw new Error("User not found after update.");
    return toSafeUser(updated);
  }

  return withLocalCmsMutation(loadLocalCmsData, (draft) => {
    if (
      draft.users.some(
        (u) => u.id !== id && u.email.toLowerCase() === nextEmail
      )
    ) {
      throw new Error("Another user already uses that email address.");
    }
    const target = draft.users.find((u) => u.id === id);
    if (!target) throw new Error("User not found.");
    target.fullName = nextFullName;
    target.email = nextEmail;
    target.role = nextRole;
    target.isActive = nextActive;
    target.passwordHash = nextPasswordHash;
    target.updatedAt = now;
    if (!nextActive) {
      draft.sessions = draft.sessions.filter((s) => s.userId !== id);
    }
    return toSafeUser(target);
  });
}

export async function deleteCmsUser(id: string): Promise<void> {
  const target = await findUserById(id);
  if (!target) {
    throw new Error("User not found.");
  }

  if (target.role === "admin" && target.isActive) {
    const all = await listUsers();
    const otherActiveAdmins = all.filter(
      (u) => u.id !== id && u.role === "admin" && u.isActive
    );
    if (otherActiveAdmins.length === 0) {
      throw new Error("Cannot delete the last active Admin account.");
    }
  }

  if (getStorageMode() === "postgresql") {
    await ensureCmsSchema();
    const pool = getPool();
    await pool.query("DELETE FROM flexwealth_users WHERE id = $1", [id]);
    return;
  }

  await withLocalCmsMutation(loadLocalCmsData, (draft) => {
    draft.users = draft.users.filter((u) => u.id !== id);
    draft.sessions = draft.sessions.filter((s) => s.userId !== id);
  });
}
