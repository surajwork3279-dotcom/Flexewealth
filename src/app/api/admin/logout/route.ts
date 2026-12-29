import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  getAdminSession,
  getSessionCookieOptions,
  revokeSessionToken,
} from "@/lib/auth";
import { appendAuditLog } from "@/lib/db/audit";

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  const session = await getAdminSession();
  if (token) {
    await revokeSessionToken(token);
  }
  if (session) {
    await appendAuditLog({
      userId: session.userId,
      username: session.username,
      role: session.role,
      action: "auth.logout",
      entityType: "user",
      entityId: session.userId,
    });
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.set({
    ...getSessionCookieOptions(0, request),
    value: "",
  });
  return response;
}
