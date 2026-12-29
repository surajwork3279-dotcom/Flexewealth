import { NextResponse } from "next/server";
import { appendAuditLog } from "@/lib/db/audit";
import { get404LogById, update404Log } from "@/lib/db/not-found";
import { createRedirectRule, listRedirects } from "@/lib/db/redirects";
import { requireCapability } from "@/lib/rbac";
import { validateRedirectCandidate } from "@/lib/seo/redirect-analyzer";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  const auth = await requireCapability("technical_seo.write");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const logEntry = await get404LogById(id);
  if (!logEntry) {
    return NextResponse.json(
      { error: "404 log entry not found." },
      { status: 404 }
    );
  }

  try {
    const body = (await request.json()) as {
      targetUrl?: string;
      statusCode?: 301 | 302;
      notes?: string;
    };
    const targetUrl = String(body.targetUrl ?? "").trim();
    if (!targetUrl) {
      return NextResponse.json(
        { error: "Target URL is required to create a redirect." },
        { status: 400 }
      );
    }

    const existing = await listRedirects();
    const validation = validateRedirectCandidate(existing, {
      sourcePath: logEntry.path,
      targetUrl,
      isActive: true,
    });
    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.error, loopPath: validation.loopPath },
        { status: 400 }
      );
    }

    const redirect = await createRedirectRule({
      sourcePath: logEntry.path,
      targetUrl,
      statusCode: body.statusCode === 302 ? 302 : 301,
      isActive: true,
      notes: body.notes || `Created from 404 Monitor (${logEntry.hitCount} hits)`,
      createdBy: auth.session.username,
    });

    const updatedLog = await update404Log(id, {
      status: "redirected",
      redirectId: redirect.id,
    });

    await appendAuditLog({
      userId: auth.session.userId,
      username: auth.session.username,
      role: auth.session.role,
      action: "404.create_redirect",
      entityType: "404_log",
      entityId: id,
      details: {
        path: logEntry.path,
        targetUrl: redirect.targetUrl,
        redirectId: redirect.id,
      },
    });

    return NextResponse.json(
      { redirect, log: updatedLog, chainWarning: validation.chainWarning },
      { status: 201 }
    );
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Failed to create redirect from 404 entry.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
