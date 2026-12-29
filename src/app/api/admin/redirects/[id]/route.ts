import { NextResponse } from "next/server";
import { appendAuditLog } from "@/lib/db/audit";
import {
  deleteRedirectRule,
  getRedirectById,
  listRedirects,
  updateRedirectRule,
} from "@/lib/db/redirects";
import { createRevision } from "@/lib/db/revisions";
import { requireCapability } from "@/lib/rbac";
import { validateRedirectCandidate } from "@/lib/seo/redirect-analyzer";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PUT(request: Request, context: RouteContext) {
  const auth = await requireCapability("technical_seo.write");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const current = await getRedirectById(id);
  if (!current) {
    return NextResponse.json({ error: "Redirect not found." }, { status: 404 });
  }

  try {
    const body = (await request.json()) as {
      sourcePath?: string;
      targetUrl?: string;
      statusCode?: 301 | 302;
      isActive?: boolean;
      notes?: string;
    };

    const existing = await listRedirects();
    const validation = validateRedirectCandidate(
      existing,
      {
        sourcePath: body.sourcePath ?? current.sourcePath,
        targetUrl: body.targetUrl ?? current.targetUrl,
        isActive: body.isActive ?? current.isActive,
      },
      id
    );
    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.error, loopPath: validation.loopPath },
        { status: 400 }
      );
    }

    const updated = await updateRedirectRule(id, body);

    await createRevision({
      entityType: "redirect",
      entityId: updated.id,
      snapshot: updated as unknown as Record<string, unknown>,
      changeSummary: `Updated ${updated.statusCode} redirect ${updated.sourcePath} → ${updated.targetUrl}`,
      createdBy: auth.session.username,
      createdByRole: auth.session.role,
    });

    await appendAuditLog({
      userId: auth.session.userId,
      username: auth.session.username,
      role: auth.session.role,
      action: "redirect.update",
      entityType: "redirect",
      entityId: updated.id,
      details: {
        sourcePath: updated.sourcePath,
        targetUrl: updated.targetUrl,
        statusCode: updated.statusCode,
        isActive: updated.isActive,
      },
    });

    return NextResponse.json({
      redirect: updated,
      chainWarning: validation.chainWarning,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to update redirect.";
    return NextResponse.json(
      { error: message },
      { status: message.includes("already uses") ? 400 : 500 }
    );
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireCapability("technical_seo.write");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const current = await getRedirectById(id);
  if (!current) {
    return NextResponse.json({ error: "Redirect not found." }, { status: 404 });
  }

  await deleteRedirectRule(id);
  await appendAuditLog({
    userId: auth.session.userId,
    username: auth.session.username,
    role: auth.session.role,
    action: "redirect.delete",
    entityType: "redirect",
    entityId: id,
    details: { sourcePath: current.sourcePath, targetUrl: current.targetUrl },
  });
  return NextResponse.json({ ok: true });
}
