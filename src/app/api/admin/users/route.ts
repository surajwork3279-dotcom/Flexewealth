import { NextResponse } from "next/server";
import type { UserRole } from "@/lib/cms/types";
import { appendAuditLog } from "@/lib/db/audit";
import { createCmsUser, listUsers } from "@/lib/db/users";
import { requireCapability } from "@/lib/rbac";

export async function GET() {
  const auth = await requireCapability("users.manage");
  if (!auth.ok) return auth.response;

  const users = await listUsers();
  return NextResponse.json({ users });
}

export async function POST(request: Request) {
  const auth = await requireCapability("users.manage");
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as {
      username?: string;
      email?: string;
      fullName?: string;
      password?: string;
      role?: UserRole;
      isActive?: boolean;
    };
    const user = await createCmsUser({
      username: String(body.username ?? ""),
      email: String(body.email ?? ""),
      fullName: String(body.fullName ?? ""),
      password: String(body.password ?? ""),
      role: body.role || "editor",
      isActive: body.isActive !== false,
    });

    await appendAuditLog({
      userId: auth.session.userId,
      username: auth.session.username,
      role: auth.session.role,
      action: "user.create",
      entityType: "user",
      entityId: user.id,
      details: { username: user.username, role: user.role },
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to create user.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
