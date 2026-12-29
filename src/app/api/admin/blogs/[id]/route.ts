import { NextResponse } from "next/server";
import type { BlogPostInput } from "@/lib/cms/types";
import { appendAuditLog } from "@/lib/db/audit";
import {
  deleteBlogPost,
  getBlogByIdUncached,
  updateBlogPost,
} from "@/lib/db/blogs";
import { createRedirectRule, listRedirects } from "@/lib/db/redirects";
import { createRevision, summarizeSnapshotDiff } from "@/lib/db/revisions";
import { hasCapability, requireAuth, requireCapability } from "@/lib/rbac";
import { validateAndParseCustomSnippet } from "@/lib/seo/html-validator";
import { validateRedirectCandidate } from "@/lib/seo/redirect-analyzer";
import { validatePageSchemas } from "@/lib/seo/schema-validator";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const blog = await getBlogByIdUncached(id);
  if (!blog) {
    return NextResponse.json({ error: "Blog post not found." }, { status: 404 });
  }
  return NextResponse.json({ blog });
}

interface UpdateBlogPayload extends Partial<BlogPostInput> {
  updatedAt?: string;
  createRedirectOnSlugChange?: {
    enabled?: boolean;
    statusCode?: 301 | 302;
  };
  changeSummary?: string;
}

async function handleUpdate(request: Request, context: RouteContext) {
  const auth = await requireCapability("blogs.write");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const existing = await getBlogByIdUncached(id);
  if (!existing) {
    return NextResponse.json({ error: "Blog post not found." }, { status: 404 });
  }

  try {
    const body = (await request.json()) as UpdateBlogPayload;
    const role = auth.session.role;

    const changingCustomCode =
      (body.customHead !== undefined && body.customHead !== existing.customHead) ||
      (body.customFooter !== undefined &&
        body.customFooter !== existing.customFooter);
    if (changingCustomCode && !hasCapability(role, "custom_code.write")) {
      return NextResponse.json(
        { error: "Forbidden: only Admin can edit Custom Head or Footer code." },
        { status: 403 }
      );
    }

    const changingSchemas =
      body.schemas !== undefined &&
      JSON.stringify(body.schemas) !== JSON.stringify(existing.schemas);
    if (changingSchemas && !hasCapability(role, "schema.write")) {
      return NextResponse.json(
        {
          error:
            "Forbidden: only Admin or SEO Manager can edit custom blog Schema JSON-LD.",
        },
        { status: 403 }
      );
    }

    if (body.schemas !== undefined) {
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

    const { previous, updated } = await updateBlogPost(id, body);

    let createdRedirect = null;
    if (
      previous.status === "published" &&
      previous.slug !== updated.slug &&
      body.createRedirectOnSlugChange?.enabled
    ) {
      const existingRedirects = await listRedirects();
      const sourcePath = `/blogs/${previous.slug}`;
      const targetUrl = `/blogs/${updated.slug}`;
      const check = validateRedirectCandidate(existingRedirects, {
        sourcePath,
        targetUrl,
        isActive: true,
      });
      if (check.valid) {
        createdRedirect = await createRedirectRule({
          sourcePath,
          targetUrl,
          statusCode:
            body.createRedirectOnSlugChange.statusCode === 302 ? 302 : 301,
          isActive: true,
          notes: `Auto-created on slug change for blog "${updated.title}"`,
          createdBy: auth.session.username,
        });
      }
    }

    const diffSummary = summarizeSnapshotDiff(
      previous as unknown as Record<string, unknown>,
      updated as unknown as Record<string, unknown>
    );

    await createRevision({
      entityType: "blog",
      entityId: updated.id,
      snapshot: updated as unknown as Record<string, unknown>,
      changeSummary: body.changeSummary?.trim() || diffSummary.join("; "),
      createdBy: auth.session.username,
      createdByRole: auth.session.role,
    });

    await appendAuditLog({
      userId: auth.session.userId,
      username: auth.session.username,
      role: auth.session.role,
      action: "blog.update",
      entityType: "blog",
      entityId: updated.id,
      details: {
        slug: updated.slug,
        status: updated.status,
        changes: diffSummary,
        redirectCreated: createdRedirect?.id ?? null,
      },
    });

    return NextResponse.json({ blog: updated, createdRedirect });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to update blog post.";
    const status = message.includes("not found")
      ? 404
      : message.includes("already uses") ||
          message.includes("required") ||
          message.includes("only contain")
        ? 400
        : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function PUT(request: Request, context: RouteContext) {
  return handleUpdate(request, context);
}

export async function PATCH(request: Request, context: RouteContext) {
  return handleUpdate(request, context);
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireCapability("blogs.write");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  try {
    const { deletedSlug, deleted } = await deleteBlogPost(id);
    await appendAuditLog({
      userId: auth.session.userId,
      username: auth.session.username,
      role: auth.session.role,
      action: "blog.delete",
      entityType: "blog",
      entityId: id,
      details: { slug: deletedSlug, title: deleted.title },
    });
    return NextResponse.json({ ok: true, deletedSlug });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to delete blog post.";
    return NextResponse.json(
      { error: message },
      { status: message.includes("not found") ? 404 : 500 }
    );
  }
}
