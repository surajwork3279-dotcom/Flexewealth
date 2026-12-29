import crypto from "crypto";

const SCRYPT_KEYLEN = 64;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto
    .scryptSync(password, salt, SCRYPT_KEYLEN)
    .toString("hex");
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash || !storedHash.startsWith("scrypt$")) return false;
  const parts = storedHash.split("$");
  if (parts.length !== 3) return false;
  const [, salt, keyHex] = parts;
  if (!salt || !keyHex) return false;

  try {
    const expected = Buffer.from(keyHex, "hex");
    const derived = crypto.scryptSync(password, salt, expected.length);
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString("base64url");
}

export function hashSessionToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function getBootstrapAdminCredentials(): {
  username: string;
  password: string;
  email: string;
} {
  const isDev = process.env.NODE_ENV !== "production";
  const username =
    process.env.ADMIN_USERNAME?.trim() || (isDev ? "admin" : "admin");
  const password =
    process.env.ADMIN_PASSWORD?.trim() || (isDev ? "admin" : "admin");
  const email =
    process.env.ADMIN_EMAIL?.trim() || `${username}@flexewealth.com`;
  return { username, password, email };
}
