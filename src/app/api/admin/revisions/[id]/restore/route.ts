import { NextResponse } from "next/server";
import type {
  BlogPost,
  CmsSettingsBundle,
  OfferingsCatalogSettings,
  PageRecord,
  SettingsKey,
} from "@/lib/cms/types";
import { appendAuditLog } from "@/lib/db/audit";
import { getBlogByIdUncached, updateBlogPost } from "@/lib/db/blogs";
import { getPageById, updatePageRecord } from "@/lib/db/pages";
import { createRevision, getRevisionById } from "@/lib/db/revisions";
import { getSettingUncached, updateSetting } from "@/lib/db/settings";
import { hasCapability, requireCapability } from "@/lib/rbac";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(_request: Request, context: RouteContext) {
  const auth = await requireCapability("revisions.view");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const revision = await getRevisionById(id);
  if (!revision) {
    return NextResponse.json({ error: "Revision not found." }, { status: 404 });
  }

  const role = auth.session.role;
  const canRestoreContent = hasCapability(role, "revisions.restore_content");
  const canRestoreSeo = hasCapability(role, "revisions.restore_seo");

  try {
    if (revision.entityType === "page") {
      const current = await getPageById(revision.entityId);
      if (!current) {
        return NextResponse.json(
          { error: "Target page no longer exists." },
          { status: 404 }
        );
      }
      const snap = revision.snapshot as unknown as PageRecord;

      // Save safety snapshot of current state first
      await createRevision({
        entityType: "page",
        entityId: current.id,
        snapshot: current as unknown as Record<string, unknown>,
        changeSummary: `Auto safety snapshot before restoring v${revision.versionNumber}`,
        createdBy: auth.session.username,
        createdByRole: role,
      });

      let updates: Partial<PageRecord>;
      if (role === "admin") {
        updates = {
          title: snap.title,
          slug: snap.slug,
          status: snap.status,
          content: snap.content,
          seo: snap.seo,
          schemas: snap.schemas,
          customHead: snap.customHead,
          customFooter: snap.customFooter,
          sitemapInclude: snap.sitemapInclude,
          sitemapPriority: snap.sitemapPriority,
          sitemapChangefreq: snap.sitemapChangefreq,
        };
      } else if (canRestoreSeo && !canRestoreContent) {
        // SEO Manager restores SEO + Schema + Sitemap fields only
        updates = {
          seo: snap.seo,
          schemas: snap.schemas,
          sitemapInclude: snap.sitemapInclude,
          sitemapPriority: snap.sitemapPriority,
          sitemapChangefreq: snap.sitemapChangefreq,
        };
      } else if (canRestoreContent) {
        // Editor restores content + title + status
        updates = {
          title: snap.title,
          status: snap.status,
          content: snap.content,
        };
      } else {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }

      const { updated } = await updatePageRecord(
        current.id,
        updates,
        auth.session.username
      );

      await createRevision({
        entityType: "page",
        entityId: updated.id,
        snapshot: updated as unknown as Record<string, unknown>,
        changeSummary: `Restored from revision v${revision.versionNumber}`,
        createdBy: auth.session.username,
        createdByRole: role,
      });

      await appendAuditLog({
        userId: auth.session.userId,
        username: auth.session.username,
        role,
        action: "revision.restore",
        entityType: "page",
        entityId: updated.id,
        details: { restoredRevisionId: revision.id, versionNumber: revision.versionNumber },
      });

      return NextResponse.json({ ok: true, entityType: "page", entity: updated });
    }

    if (revision.entityType === "blog") {
      if (!canRestoreContent && !canRestoreSeo) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      const current = await getBlogByIdUncached(revision.entityId);
      if (!current) {
        return NextResponse.json(
          { error: "Target blog post no longer exists." },
          { status: 404 }
        );
      }
      const snap = revision.snapshot as unknown as BlogPost;

      await createRevision({
        entityType: "blog",
        entityId: current.id,
        snapshot: current as unknown as Record<string, unknown>,
        changeSummary: `Auto safety snapshot before restoring v${revision.versionNumber}`,
        createdBy: auth.session.username,
        createdByRole: role,
      });

      const { updated } = await updateBlogPost(current.id, {
        title: snap.title,
        slug: snap.slug,
        status: snap.status,
        featured: snap.featured,
        coverImage: snap.coverImage,
        featuredImageAlt: snap.featuredImageAlt,
        featuredImageCaption: snap.featuredImageCaption,
        excerpt: snap.excerpt,
        author: snap.author,
        authorRole: snap.authorRole,
        category: snap.category,
        categories: snap.categories,
        tags: snap.tags,
        publishDate: snap.publishDate,
        scheduledAt: snap.scheduledAt,
        metaTitle: snap.metaTitle,
        metaDescription: snap.metaDescription,
        seo: snap.seo,
        schemas: role === "editor" ? current.schemas : snap.schemas,
        customHead: role === "admin" ? snap.customHead : current.customHead,
        customFooter: role === "admin" ? snap.customFooter : current.customFooter,
        content: snap.content,
        faqs: snap.faqs,
      });

      await createRevision({
        entityType: "blog",
        entityId: updated.id,
        snapshot: updated as unknown as Record<string, unknown>,
        changeSummary: `Restored from revision v${revision.versionNumber}`,
        createdBy: auth.session.username,
        createdByRole: role,
      });

      return NextResponse.json({ ok: true, entityType: "blog", entity: updated });
    }

    if (revision.entityType === "offering") {
      if (!canRestoreContent) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      const current = await getSettingUncached("offerings_catalog");
      await createRevision({
        entityType: "offering",
        entityId: "offerings_catalog",
        snapshot: current as unknown as Record<string, unknown>,
        changeSummary: `Auto safety snapshot before restoring v${revision.versionNumber}`,
        createdBy: auth.session.username,
        createdByRole: role,
      });
      const snap = revision.snapshot as unknown as OfferingsCatalogSettings;
      await updateSetting("offerings_catalog", snap, auth.session.username);
      return NextResponse.json({ ok: true, entityType: "offering", entity: snap });
    }

    if (revision.entityType === "settings") {
      const key = revision.entityId as SettingsKey;
      if (
        (key === "site_global" || key === "navigation") &&
        !hasCapability(role, "settings.global_write")
      ) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      if (
        (key === "robots_txt" || key === "tracking") &&
        !hasCapability(role, "technical_seo.write")
      ) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      const current = await getSettingUncached(key);
      await createRevision({
        entityType: "settings",
        entityId: key,
        snapshot: { key, value: current },
        changeSummary: `Auto safety snapshot before restoring v${revision.versionNumber}`,
        createdBy: auth.session.username,
        createdByRole: role,
      });
      const restoredVal = (
        revision.snapshot as { value?: CmsSettingsBundle[typeof key] }
      ).value;
      if (restoredVal !== undefined) {
        await updateSetting(key, restoredVal, auth.session.username);
      }
      return NextResponse.json({
        ok: true,
        entityType: "settings",
        entity: restoredVal,
      });
    }

    return NextResponse.json(
      { error: `Restore is not supported for entity type "${revision.entityType}".` },
      { status: 400 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to restore revision.",
      },
      { status: 500 }
    );
  }
}
