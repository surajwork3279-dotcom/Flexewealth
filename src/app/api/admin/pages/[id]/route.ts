import { NextResponse } from "next/server";
import { type PageInput, normalizePageSlug } from "@/lib/cms/types";
import { appendAuditLog } from "@/lib/db/audit";
import { listAllBlogsUncached } from "@/lib/db/blogs";
import {
  deletePageRecord,
  getPageById,
  updatePageRecord,
} from "@/lib/db/pages";
import { createRedirectRule, listRedirects } from "@/lib/db/redirects";
import { createRevision, summarizeSnapshotDiff } from "@/lib/db/revisions";
import { hasCapability, requireCapability } from "@/lib/rbac";
import { validateAndParseCustomSnippet } from "@/lib/seo/html-validator";
import { validateRedirectCandidate } from "@/lib/seo/redirect-analyzer";
import { validatePageSchemas } from "@/lib/seo/schema-validator";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  const auth = await requireCapability("pages.view");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const page = await getPageById(id);
  if (!page) {
    return NextResponse.json({ error: "Page not found." }, { status: 404 });
  }
  return NextResponse.json({ page });
}

interface UpdatePagePayload extends Partial<PageInput> {
  createRedirectOnSlugChange?: {
    enabled?: boolean;
    statusCode?: 301 | 302;
  };
  createRedirectOnUnpublish?: {
    enabled?: boolean;
    targetUrl?: string;
    statusCode?: 301 | 302;
  };
  changeSummary?: string;
}

export async function PUT(request: Request, context: RouteContext) {
  const auth = await requireCapability("pages.view");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const existing = await getPageById(id);
  if (!existing) {
    return NextResponse.json({ error: "Page not found." }, { status: 404 });
  }

  try {
    const body = (await request.json()) as UpdatePagePayload;
    const role = auth.session.role;

    // Granular field-level RBAC checks
    const changingCustomCode =
      (body.customHead !== undefined && body.customHead !== existing.customHead) ||
      (body.customFooter !== undefined &&
        body.customFooter !== existing.customFooter);
    if (changingCustomCode && !hasCapability(role, "custom_code.write")) {
      return NextResponse.json(
        {
          error:
            "Forbidden: only Admin can edit Custom Head or Footer code fields.",
        },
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
            "Forbidden: only Admin or SEO Manager can edit Schema JSON-LD.",
        },
        { status: 403 }
      );
    }

    const changingContent =
      (body.content !== undefined &&
        JSON.stringify(body.content) !== JSON.stringify(existing.content)) ||
      (body.status !== undefined && body.status !== existing.status) ||
      (body.title !== undefined && body.title !== existing.title);
    if (changingContent && !hasCapability(role, "pages.content_write")) {
      // Allow SEO Manager to update image ALT texts inside content, but block structural content edits
      return NextResponse.json(
        {
          error:
            "Forbidden: SEO Manager can edit SEO, Schema, and Sitemap settings, not page content or publish status.",
        },
        { status: 403 }
      );
    }

    // Block Editor from changing canonical/robots/sitemap directives
    if (body.seo !== undefined && !hasCapability(role, "seo.advanced_write")) {
      const advancedChanged =
        (body.seo.canonicalUrl !== undefined &&
          body.seo.canonicalUrl !== existing.seo.canonicalUrl) ||
        (body.seo.autoCanonical !== undefined &&
          body.seo.autoCanonical !== existing.seo.autoCanonical) ||
        (body.seo.robotsIndex !== undefined &&
          body.seo.robotsIndex !== existing.seo.robotsIndex) ||
        (body.seo.robotsFollow !== undefined &&
          body.seo.robotsFollow !== existing.seo.robotsFollow);
      if (advancedChanged) {
        return NextResponse.json(
          {
            error:
              "Forbidden: only Admin or SEO Manager can change Canonical URL or Robots directives.",
          },
          { status: 403 }
        );
      }
    }

    if (
      (body.sitemapInclude !== undefined &&
        body.sitemapInclude !== existing.sitemapInclude) &&
      !hasCapability(role, "technical_seo.write")
    ) {
      return NextResponse.json(
        {
          error:
            "Forbidden: only Admin or SEO Manager can change Sitemap inclusion settings.",
        },
        { status: 403 }
      );
    }

    // Validate JSON-LD schemas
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

    // Validate Custom Head / Footer code
    if (body.customHead !== undefined && body.customHead.trim()) {
      const headRes = validateAndParseCustomSnippet(body.customHead, "head");
      if (!headRes.valid) {
        return NextResponse.json(
          { error: headRes.errors.join(" ") },
          { status: 400 }
        );
      }
    }
    if (body.customFooter !== undefined && body.customFooter.trim()) {
      const footRes = validateAndParseCustomSnippet(
        body.customFooter,
        "footer"
      );
      if (!footRes.valid) {
        return NextResponse.json(
          { error: footRes.errors.join(" ") },
          { status: 400 }
        );
      }
    }

    // Cross-entity slug collision check
    const nextSlug =
      body.slug !== undefined ? normalizePageSlug(body.slug) : existing.slug;
    if (nextSlug !== existing.slug) {
      const blogs = await listAllBlogsUncached();
      if (blogs.some((b) => `/blogs/${b.slug}` === nextSlug)) {
        return NextResponse.json(
          { error: `URL "${nextSlug}" conflicts with an existing blog post.` },
          { status: 400 }
        );
      }
    }

    // Validate optional automatic redirect before persisting page
    const wantsSlugRedirect =
      existing.status === "published" &&
      nextSlug !== existing.slug &&
      body.createRedirectOnSlugChange?.enabled;
    const wantsUnpublishRedirect =
      existing.status === "published" &&
      body.status === "unpublished" &&
      body.createRedirectOnUnpublish?.enabled &&
      body.createRedirectOnUnpublish?.targetUrl;

    if (wantsSlugRedirect || wantsUnpublishRedirect) {
      const existingRedirects = await listRedirects();
      const targetUrl = wantsSlugRedirect
        ? nextSlug
        : body.createRedirectOnUnpublish!.targetUrl!;
      const redirectCheck = validateRedirectCandidate(existingRedirects, {
        sourcePath: existing.slug,
        targetUrl,
        isActive: true,
      });
      if (!redirectCheck.valid) {
        return NextResponse.json(
          { error: redirectCheck.error },
          { status: 400 }
        );
      }
    }

    const { previous, updated } = await updatePageRecord(
      id,
      body,
      auth.session.username
    );

    let createdRedirect = null;
    if (wantsSlugRedirect) {
      createdRedirect = await createRedirectRule({
        sourcePath: previous.slug,
        targetUrl: updated.slug,
        statusCode:
          body.createRedirectOnSlugChange?.statusCode === 302 ? 302 : 301,
        isActive: true,
        notes: `Auto-created on slug change for page "${updated.title}"`,
        createdBy: auth.session.username,
      });
    } else if (wantsUnpublishRedirect) {
      createdRedirect = await createRedirectRule({
        sourcePath: previous.slug,
        targetUrl: body.createRedirectOnUnpublish!.targetUrl!,
        statusCode:
          body.createRedirectOnUnpublish?.statusCode === 301 ? 301 : 302,
        isActive: true,
        notes: `Auto-created when unpublishing "${updated.title}"`,
        createdBy: auth.session.username,
      });
    }

    const diffSummary = summarizeSnapshotDiff(
      previous as unknown as Record<string, unknown>,
      updated as unknown as Record<string, unknown>
    );

    await createRevision({
      entityType: "page",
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
      action: "page.update",
      entityType: "page",
      entityId: updated.id,
      details: {
        slug: updated.slug,
        previousSlug: previous.slug,
        changes: diffSummary,
        redirectCreated: createdRedirect?.id ?? null,
      },
    });

    return NextResponse.json({
      page: updated,
      createdRedirect,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to update page.";
    const status =
      message.includes("not found")
        ? 404
        : message.includes("already uses") ||
            message.includes("cannot") ||
            message.includes("must contain") ||
            message.includes("reserved")
          ? 400
          : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const auth = await requireCapability("pages.delete");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  let options: {
    reassignChildrenTo?: string | null;
    createRedirect?: {
      enabled?: boolean;
      targetUrl?: string;
      statusCode?: 301 | 302;
    };
  } = {};

  try {
    const text = await request.text();
    if (text.trim()) {
      options = JSON.parse(text) as typeof options;
    }
  } catch {
    // ignore empty body
  }

  try {
    const deleted = await deletePageRecord(id, {
      reassignChildrenTo: options.reassignChildrenTo,
    });

    let createdRedirect = null;
    if (
      options.createRedirect?.enabled &&
      options.createRedirect.targetUrl?.trim()
    ) {
      const existingRedirects = await listRedirects();
      const check = validateRedirectCandidate(existingRedirects, {
        sourcePath: deleted.slug,
        targetUrl: options.createRedirect.targetUrl,
        isActive: true,
      });
      if (check.valid) {
        createdRedirect = await createRedirectRule({
          sourcePath: deleted.slug,
          targetUrl: options.createRedirect.targetUrl,
          statusCode: options.createRedirect.statusCode === 302 ? 302 : 301,
          isActive: true,
          notes: `Auto-created on deletion of "${deleted.title}"`,
          createdBy: auth.session.username,
        });
      }
    }

    await appendAuditLog({
      userId: auth.session.userId,
      username: auth.session.username,
      role: auth.session.role,
      action: "page.delete",
      entityType: "page",
      entityId: deleted.id,
      details: {
        slug: deleted.slug,
        title: deleted.title,
        redirectCreated: createdRedirect?.id ?? null,
      },
    });

    return NextResponse.json({
      ok: true,
      deletedSlug: deleted.slug,
      createdRedirect,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to delete page.";
    const status = message.includes("not found")
      ? 404
      : message.includes("protected") || message.includes("child")
        ? 400
        : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
