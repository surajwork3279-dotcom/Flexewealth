import { NextResponse } from "next/server";
import {
  authenticateUser,
  createUserSession,
  getSessionCookieOptions,
} from "@/lib/auth";
import { appendAuditLog } from "@/lib/db/audit";
import { getCapabilitiesForRole } from "@/lib/rbac";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      username?: string;
      password?: string;
    };
    const username = String(body.username ?? "").trim();
    const password = String(body.password ?? "");

    if (!username || !password) {
      return NextResponse.json(
        { error: "Username/email and password are required." },
        { status: 400 }
      );
    }

    const user = await authenticateUser(username, password);
    if (!user) {
      return NextResponse.json(
        {
          error:
            "Invalid credentials or inactive account. Please check your username and password.",
        },
        { status: 401 }
      );
    }

    const { token } = await createUserSession(user.id);
    await appendAuditLog({
      userId: user.id,
      username: user.username,
      role: user.role,
      action: "auth.login",
      entityType: "user",
      entityId: user.id,
      details: { username: user.username },
    });

    const response = NextResponse.json({
      ok: true,
      user,
      username: user.username,
      role: user.role,
      capabilities: getCapabilitiesForRole(user.role),
    });
    response.cookies.set({
      ...getSessionCookieOptions(undefined, request),
      value: token,
    });
    return response;
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Unable to process login request.",
      },
      { status: 400 }
    );
  }
}
