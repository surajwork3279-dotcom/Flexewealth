import { NextResponse } from "next/server";
import type { UserRole } from "@/lib/cms/types";
import { appendAuditLog } from "@/lib/db/audit";
import { deleteCmsUser, updateCmsUser } from "@/lib/db/users";
import { requireCapability } from "@/lib/rbac";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireCapability("users.manage");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  try {
    const body = (await request.json()) as {
      fullName?: string;
      email?: string;
      role?: UserRole;
      isActive?: boolean;
      password?: string;
    };
    const user = await updateCmsUser(id, body);
    await appendAuditLog({
      userId: auth.session.userId,
      username: auth.session.username,
      role: auth.session.role,
      action: "user.update",
      entityType: "user",
      entityId: user.id,
      details: {
        username: user.username,
        role: user.role,
        isActive: user.isActive,
        passwordChanged: Boolean(body.password),
      },
    });
    return NextResponse.json({ user });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to update user.";
    return NextResponse.json(
      { error: message },
      { status: message.includes("not found") ? 404 : 400 }
    );
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireCapability("users.manage");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  try {
    await deleteCmsUser(id);
    await appendAuditLog({
      userId: auth.session.userId,
      username: auth.session.username,
      role: auth.session.role,
      action: "user.delete",
      entityType: "user",
      entityId: id,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to delete user.";
    return NextResponse.json(
      { error: message },
      { status: message.includes("not found") ? 404 : 400 }
    );
  }
}
