import { NextResponse } from "next/server";
import { appendAuditLog } from "@/lib/db/audit";
import { getPublishedBlogs } from "@/lib/db/blogs";
import { listAllPagesUncached } from "@/lib/db/pages";
import { createRedirectRule, listRedirects } from "@/lib/db/redirects";
import { createRevision } from "@/lib/db/revisions";
import { requireCapability } from "@/lib/rbac";
import {
  analyzeRedirectGraph,
  validateRedirectCandidate,
} from "@/lib/seo/redirect-analyzer";

export async function GET() {
  const auth = await requireCapability("technical_seo.view");
  if (!auth.ok) return auth.response;

  const [redirects, pages, blogs] = await Promise.all([
    listRedirects(),
    listAllPagesUncached(),
    getPublishedBlogs(),
  ]);

  const publishedMap = new Map<string, string>();
  for (const p of pages) {
    if (p.status === "published") {
      publishedMap.set(p.slug, `Page: ${p.title}`);
    }
  }
  for (const b of blogs) {
    publishedMap.set(`/blogs/${b.slug}`, `Blog: ${b.title}`);
  }

  const analysis = analyzeRedirectGraph(redirects, publishedMap);
  return NextResponse.json({ redirects, analysis });
}

export async function POST(request: Request) {
  const auth = await requireCapability("technical_seo.write");
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as {
      sourcePath?: string;
      targetUrl?: string;
      statusCode?: 301 | 302;
      isActive?: boolean;
      notes?: string;
    };

    const existing = await listRedirects();
    const validation = validateRedirectCandidate(existing, {
      sourcePath: String(body.sourcePath ?? ""),
      targetUrl: String(body.targetUrl ?? ""),
      isActive: body.isActive !== false,
    });
    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.error, loopPath: validation.loopPath },
        { status: 400 }
      );
    }

    const rule = await createRedirectRule({
      sourcePath: String(body.sourcePath ?? ""),
      targetUrl: String(body.targetUrl ?? ""),
      statusCode: body.statusCode === 302 ? 302 : 301,
      isActive: body.isActive !== false,
      notes: body.notes,
      createdBy: auth.session.username,
    });

    await createRevision({
      entityType: "redirect",
      entityId: rule.id,
      snapshot: rule as unknown as Record<string, unknown>,
      changeSummary: `Created ${rule.statusCode} redirect ${rule.sourcePath} → ${rule.targetUrl}`,
      createdBy: auth.session.username,
      createdByRole: auth.session.role,
    });

    await appendAuditLog({
      userId: auth.session.userId,
      username: auth.session.username,
      role: auth.session.role,
      action: "redirect.create",
      entityType: "redirect",
      entityId: rule.id,
      details: {
        sourcePath: rule.sourcePath,
        targetUrl: rule.targetUrl,
        statusCode: rule.statusCode,
      },
    });

    return NextResponse.json(
      { redirect: rule, chainWarning: validation.chainWarning },
      { status: 201 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to create redirect.";
    return NextResponse.json(
      { error: message },
      { status: message.includes("already exists") || message.includes("Root") ? 400 : 500 }
    );
  }
}
