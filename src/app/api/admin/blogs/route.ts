import { NextResponse } from "next/server";
import type { BlogPostInput } from "@/lib/cms/types";
import { appendAuditLog } from "@/lib/db/audit";
import {
  createBlogPost,
  listAllBlogsUncached,
  listBlogTaxonomies,
} from "@/lib/db/blogs";
import { listAllPagesUncached } from "@/lib/db/pages";
import { getStorageMode } from "@/lib/db/pool";
import { createRevision } from "@/lib/db/revisions";
import { hasCapability, requireAuth, requireCapability } from "@/lib/rbac";
import { validateAndParseCustomSnippet } from "@/lib/seo/html-validator";
import { validatePageSchemas } from "@/lib/seo/schema-validator";

export async function GET() {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  try {
    const [blogs, taxonomies] = await Promise.all([
      listAllBlogsUncached(),
      listBlogTaxonomies(),
    ]);
    return NextResponse.json({
      blogs,
      taxonomies,
      storageMode: getStorageMode(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to load blog posts.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireCapability("blogs.write");
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as Partial<BlogPostInput>;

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
            "Forbidden: only Admin or SEO Manager can configure custom blog Schema JSON-LD.",
        },
        { status: 403 }
      );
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
      const res = validateAndParseCustomSnippet(body.customHead, "head");
      if (!res.valid) {
        return NextResponse.json(
          { error: res.errors.join(" ") },
          { status: 400 }
        );
      }
    }
    if (body.customFooter?.trim()) {
      const res = validateAndParseCustomSnippet(body.customFooter, "footer");
      if (!res.valid) {
        return NextResponse.json(
          { error: res.errors.join(" ") },
          { status: 400 }
        );
      }
    }

    if (body.slug) {
      const pages = await listAllPagesUncached();
      if (pages.some((p) => p.slug === `/blogs/${body.slug}`)) {
        return NextResponse.json(
          { error: `URL "/blogs/${body.slug}" conflicts with an existing page.` },
          { status: 400 }
        );
      }
    }

    const blog = await createBlogPost(body);

    await createRevision({
      entityType: "blog",
      entityId: blog.id,
      snapshot: blog as unknown as Record<string, unknown>,
      changeSummary: `Created blog "${blog.title}" (${blog.status})`,
      createdBy: auth.session.username,
      createdByRole: auth.session.role,
    });

    await appendAuditLog({
      userId: auth.session.userId,
      username: auth.session.username,
      role: auth.session.role,
      action: "blog.create",
      entityType: "blog",
      entityId: blog.id,
      details: { slug: blog.slug, title: blog.title, status: blog.status },
    });

    return NextResponse.json({ blog }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to create blog post.";
    const status =
      message.includes("already exists") ||
      message.includes("required") ||
      message.includes("only contain")
        ? 400
        : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
