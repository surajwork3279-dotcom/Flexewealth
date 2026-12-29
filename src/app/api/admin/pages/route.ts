import { NextResponse } from "next/server";
import type { PageInput } from "@/lib/cms/types";
import { appendAuditLog } from "@/lib/db/audit";
import { listAllBlogsUncached } from "@/lib/db/blogs";
import { createPageRecord, listAllPagesUncached } from "@/lib/db/pages";
import { createRevision } from "@/lib/db/revisions";
import { hasCapability, requireCapability } from "@/lib/rbac";
import { validateAndParseCustomSnippet } from "@/lib/seo/html-validator";
import { validatePageSchemas } from "@/lib/seo/schema-validator";

export async function GET() {
  const auth = await requireCapability("pages.view");
  if (!auth.ok) return auth.response;

  try {
    const pages = await listAllPagesUncached();
    return NextResponse.json({ pages });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load pages." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireCapability("pages.content_write");
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as Partial<PageInput>;

    // Gate custom head/footer strictly to Admin
    if (
      (body.customHead?.trim() || body.customFooter?.trim()) &&
      !hasCapability(auth.session.role, "custom_code.write")
    ) {
      return NextResponse.json(
        { error: "Forbidden: only Admin can set Custom Head or Footer code." },
        { status: 403 }
      );
    }

    if (
      body.schemas &&
      body.schemas.length > 0 &&
      !hasCapability(auth.session.role, "schema.write")
    ) {
      return NextResponse.json(
        {
          error:
            "Forbidden: only Admin or SEO Manager can configure Schema JSON-LD.",
        },
        { status: 403 }
      );
    }

    // Check cross-entity slug collision with blogs
    if (body.slug) {
      const normalized = body.slug.trim().toLowerCase();
      const blogs = await listAllBlogsUncached();
      if (blogs.some((b) => `/blogs/${b.slug}` === normalized)) {
        return NextResponse.json(
          { error: `URL "${normalized}" conflicts with an existing blog post.` },
          { status: 400 }
        );
      }
    }

    if (body.schemas && body.schemas.length > 0) {
      const report = validatePageSchemas(body.schemas);
      if (!report.valid) {
        return NextResponse.json(
          {
            error: report.errors[0]?.message || "Invalid JSON-LD schema.",
            schemaReport: report,
          },
          { status: 400 }
        );
      }
    }

    if (body.customHead?.trim()) {
      const headVal = validateAndParseCustomSnippet(body.customHead, "head");
      if (!headVal.valid) {
        return NextResponse.json(
          { error: headVal.errors.join(" ") },
          { status: 400 }
        );
      }
    }
    if (body.customFooter?.trim()) {
      const footVal = validateAndParseCustomSnippet(
        body.customFooter,
        "footer"
      );
      if (!footVal.valid) {
        return NextResponse.json(
          { error: footVal.errors.join(" ") },
          { status: 400 }
        );
      }
    }

    const page = await createPageRecord(body, auth.session.username);

    await createRevision({
      entityType: "page",
      entityId: page.id,
      snapshot: page as unknown as Record<string, unknown>,
      changeSummary: `Created page "${page.title}" (${page.slug})`,
      createdBy: auth.session.username,
      createdByRole: auth.session.role,
    });

    await appendAuditLog({
      userId: auth.session.userId,
      username: auth.session.username,
      role: auth.session.role,
      action: "page.create",
      entityType: "page",
      entityId: page.id,
      details: { slug: page.slug, title: page.title, status: page.status },
    });

    return NextResponse.json({ page }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to create page.";
    const status =
      message.includes("already exists") ||
      message.includes("required") ||
      message.includes("reserved") ||
      message.includes("must contain")
        ? 400
        : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
