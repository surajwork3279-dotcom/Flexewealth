"use client";

import { useMemo, useState } from "react";
import {
  type GlobalFaqItem,
  type MediaAsset,
  type PageRecord,
  type PageStatus,
  type TestimonialItem,
  normalizePageSlug,
} from "@/lib/cms/types";
import {
  computeSeoHealthScore,
  extractPageImagesForAudit,
} from "@/lib/seo/metadata";
import { validatePageSchemas } from "@/lib/seo/schema-validator";
import { MediaPickerModal } from "./MediaPickerModal";
import { OnPageSeoEditor } from "./OnPageSeoEditor";
import { PageBuilderEditor } from "./PageBuilderPanel";
import { PageSchemaEditor } from "./PageSchemaEditor";
import { RevisionDrawer } from "./RevisionDrawer";
import type { NotifyFn } from "./admin-types";

interface PageManagementPanelProps {
  pages: PageRecord[];
  onPagesChanged: (next: PageRecord[]) => void;
  onOpenInBuilder: (pageId: string) => void;
  canWriteContent: boolean;
  canDeletePages: boolean;
  canEditAdvancedSeo: boolean;
  canEditSchema: boolean;
  canEditCustomCode: boolean;
  canRestoreRevisions: boolean;
  siteUrl: string;
  mediaAssets: MediaAsset[];
  onMediaAssetsChanged: (next: MediaAsset[]) => void;
  globalTestimonials: TestimonialItem[];
  globalFaqs: GlobalFaqItem[];
  onNotify: NotifyFn;
}

export function PageManagementPanel({
  pages,
  onPagesChanged,
  onOpenInBuilder,
  canWriteContent,
  canDeletePages,
  canEditAdvancedSeo,
  canEditSchema,
  canEditCustomCode,
  canRestoreRevisions,
  siteUrl,
  mediaAssets,
  onMediaAssetsChanged,
  globalTestimonials,
  globalFaqs,
  onNotify,
}: PageManagementPanelProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | PageStatus>("all");
  const [editingPage, setEditingPage] = useState<PageRecord | null>(null);
  const [editorTab, setEditorTab] = useState<
    "content" | "seo" | "schema" | "settings" | "revisions"
  >("content");
  const [saving, setSaving] = useState(false);

  // Create Page modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newParentId, setNewParentId] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [newStatus, setNewStatus] = useState<PageStatus>("draft");
  const [creating, setCreating] = useState(false);

  // Slug-change automatic redirect modal
  const [slugRedirectPrompt, setSlugRedirectPrompt] = useState<{
    oldSlug: string;
    newSlug: string;
    createRedirect: boolean;
    statusCode: 301 | 302;
  } | null>(null);

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState<PageRecord | null>(null);
  const [deleteConfirmSlug, setDeleteConfirmSlug] = useState("");
  const [deleteCreateRedirect, setDeleteCreateRedirect] = useState(true);
  const [deleteRedirectTarget, setDeleteRedirectTarget] = useState("/");
  const [deleting, setDeleting] = useState(false);

  // Hero media picker inside Page Editor
  const [showHeroPicker, setShowHeroPicker] = useState(false);

  const originalEditing = useMemo(
    () =>
      editingPage ? pages.find((p) => p.id === editingPage.id) ?? null : null,
    [editingPage, pages]
  );

  const filteredPages = useMemo(() => {
    const q = search.trim().toLowerCase();
    return pages.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        p.pageType.toLowerCase().includes(q)
      );
    });
  }, [pages, search, statusFilter]);

  const refreshPagesFromServer = async () => {
    const res = await fetch("/api/admin/pages");
    if (res.ok) {
      const data = (await res.json()) as { pages?: PageRecord[] };
      if (data.pages) {
        onPagesChanged(data.pages);
        if (editingPage) {
          const updated = data.pages.find((p) => p.id === editingPage.id);
          if (updated) setEditingPage(updated);
        }
      }
    }
  };

  const handleCreatePage = async () => {
    setCreating(true);
    try {
      const parent = pages.find((p) => p.id === newParentId);
      const rawSlug =
        newSlug.trim() ||
        `${parent && parent.slug !== "/" ? parent.slug : ""}/${newTitle}`;
      const res = await fetch("/api/admin/pages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTitle,
          parentId: newParentId || null,
          slug: normalizePageSlug(rawSlug),
          status: newStatus,
        }),
      });
      const data = (await res.json()) as { page?: PageRecord; error?: string };
      if (!res.ok || !data.page) {
        throw new Error(data.error || "Failed to create page.");
      }
      onPagesChanged([...pages, data.page]);
      setShowCreateModal(false);
      setNewTitle("");
      setNewSlug("");
      setNewParentId("");
      setEditingPage(data.page);
      setEditorTab("content");
      onNotify("success", `Page "${data.page.title}" created at ${data.page.slug}.`);
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Failed to create page."
      );
    } finally {
      setCreating(false);
    }
  };

  const handleDuplicate = async (page: PageRecord) => {
    try {
      const res = await fetch(`/api/admin/pages/${page.id}/duplicate`, {
        method: "POST",
      });
      const data = (await res.json()) as { page?: PageRecord; error?: string };
      if (!res.ok || !data.page) {
        throw new Error(data.error || "Failed to duplicate page.");
      }
      onPagesChanged([...pages, data.page]);
      onNotify(
        "success",
        `Duplicated "${page.title}" into draft ${data.page.slug}.`
      );
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Duplicate failed."
      );
    }
  };

  const executePageSave = async (
    pageToSave: PageRecord,
    redirectOpts?: { enabled: boolean; statusCode: 301 | 302 }
  ) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/pages/${pageToSave.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: pageToSave.title,
          slug: pageToSave.slug,
          parentId: pageToSave.parentId,
          status: pageToSave.status,
          content: pageToSave.content,
          seo: pageToSave.seo,
          schemas: pageToSave.schemas,
          customHead: pageToSave.customHead,
          customFooter: pageToSave.customFooter,
          sitemapInclude: pageToSave.sitemapInclude,
          sitemapPriority: pageToSave.sitemapPriority,
          sitemapChangefreq: pageToSave.sitemapChangefreq,
          createRedirectOnSlugChange: redirectOpts,
        }),
      });
      const data = (await res.json()) as {
        page?: PageRecord;
        createdRedirect?: { sourcePath: string; targetUrl: string; statusCode: number } | null;
        error?: string;
      };
      if (!res.ok || !data.page) {
        throw new Error(data.error || "Failed to save page.");
      }
      onPagesChanged(
        pages.map((p) => (p.id === data.page!.id ? data.page! : p))
      );
      setEditingPage(data.page);
      setSlugRedirectPrompt(null);
      onNotify(
        "success",
        data.createdRedirect
          ? `Saved "${data.page.title}" + created ${data.createdRedirect.statusCode} redirect ${data.createdRedirect.sourcePath} → ${data.createdRedirect.targetUrl}.`
          : `Saved "${data.page.title}" and revalidated live routes.`
      );
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Failed to save page."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSaveClick = () => {
    if (!editingPage || !originalEditing) return;
    const normalizedNext = normalizePageSlug(editingPage.slug);
    const nextPage = { ...editingPage, slug: normalizedNext };

    // Trigger automatic 301/302 Redirect Prompt whenever changing a published page's URL slug!
    if (
      originalEditing.status === "published" &&
      normalizedNext !== originalEditing.slug
    ) {
      setSlugRedirectPrompt({
        oldSlug: originalEditing.slug,
        newSlug: normalizedNext,
        createRedirect: true,
        statusCode: 301,
      });
      return;
    }
    void executePageSave(nextPage);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/pages/${deleteTarget.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reassignChildrenTo: null,
          createRedirect: deleteCreateRedirect
            ? {
                enabled: true,
                targetUrl: deleteRedirectTarget || "/",
                statusCode: 301,
              }
            : { enabled: false },
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) throw new Error(data.error || "Delete failed.");
      onPagesChanged(pages.filter((p) => p.id !== deleteTarget.id));
      if (editingPage?.id === deleteTarget.id) setEditingPage(null);
      setDeleteTarget(null);
      setDeleteConfirmSlug("");
      onNotify("success", `Deleted page "${deleteTarget.title}".`);
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Unable to delete page."
      );
    } finally {
      setDeleting(false);
    }
  };

  const handleInlineImageAltUpdate = (key: string, nextAlt: string) => {
    if (!editingPage) return;
    if (key === "heroImage") {
      setEditingPage({
        ...editingPage,
        content: { ...editingPage.content, heroImageAlt: nextAlt },
      });
      return;
    }
    if (key === "seo.ogImage") {
      setEditingPage({
        ...editingPage,
        seo: { ...editingPage.seo, ogImageAlt: nextAlt },
      });
      return;
    }
    if (key.startsWith("section:")) {
      const parts = key.split(":");
      const secId = parts[1];
      const nextSections = editingPage.content.sections.map((sec) => {
        if (sec.id !== secId) return sec;
        if (sec.type === "banner" || sec.type === "text_image") {
          return { ...sec, imageAlt: nextAlt };
        }
        if (sec.type === "services_grid" && parts[2] === "card") {
          return {
            ...sec,
            cards: sec.cards.map((c) =>
              c.id === parts[3] ? { ...c, imageAlt: nextAlt } : c
            ),
          };
        }
        if (sec.type === "location_block" && parts[2] === "location") {
          return {
            ...sec,
            locations: sec.locations.map((l) =>
              l.id === parts[3] ? { ...l, imageAlt: nextAlt } : l
            ),
          };
        }
        return sec;
      });
      setEditingPage({
        ...editingPage,
        content: { ...editingPage.content, sections: nextSections },
      });
    }
  };

  // ==================== PAGE EDITOR VIEW ====================
  if (editingPage && originalEditing) {
    const isDirty =
      JSON.stringify(editingPage) !== JSON.stringify(originalEditing);
    const imageAuditItems = extractPageImagesForAudit(editingPage);

    return (
      <div className="flex flex-col gap-6 pb-24">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setEditingPage(null)}
              className="inline-flex items-center gap-1 rounded border border-light-outline-variant bg-light-surface px-3 py-2 font-label text-label-md hover:border-light-primary"
            >
              <span className="material-symbols-outlined text-[16px]">
                arrow_back
              </span>
              <span>All Pages</span>
            </button>
            <div>
              <h1 className="font-headline text-headline-md text-light-on-surface">
                {editingPage.title}
              </h1>
              <p className="font-mono text-label-sm text-light-on-surface-variant">
                {editingPage.slug} · {editingPage.pageType} ·{" "}
                {editingPage.status}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={`${editingPage.slug}${editingPage.status !== "published" ? "?preview=1" : ""}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded border border-light-outline-variant bg-light-surface px-3.5 py-2 font-label text-label-md hover:border-light-primary hover:text-light-primary"
            >
              <span className="material-symbols-outlined text-[16px]">
                open_in_new
              </span>
              <span>
                {editingPage.status === "published"
                  ? "View Live"
                  : "Preview Draft"}
              </span>
            </a>
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveClick}
              className="inline-flex items-center gap-1.5 rounded bg-light-primary hover:bg-light-primary-hover text-light-on-primary px-4 py-2 font-label text-label-md disabled:opacity-60"
            >
              <span className="material-symbols-outlined text-[18px]">save</span>
              <span>{saving ? "Saving..." : "Save Changes"}</span>
            </button>
          </div>
        </div>

        {/* Editor Sub-Tabs */}
        <div className="flex flex-wrap gap-1 border-b border-light-outline-variant">
          {[
            { id: "content", label: "Content & Page Builder" },
            { id: "seo", label: "On-Page SEO" },
            { id: "schema", label: `Schema (${editingPage.schemas.length})` },
            { id: "settings", label: "URL, Status & Sitemap" },
            { id: "revisions", label: "Revisions" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() =>
                setEditorTab(tab.id as typeof editorTab)
              }
              className={`px-4 py-2.5 font-label text-label-md border-b-2 transition-colors ${
                editorTab === tab.id
                  ? "border-light-primary text-light-primary"
                  : "border-transparent text-light-on-surface-variant hover:text-light-on-surface"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {editorTab === "content" && (
          <div className="flex flex-col gap-6">
            <div className="rounded-lg bg-light-surface border border-light-outline-variant p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-label text-label-md mb-1">
                  Page Title
                </label>
                <input
                  type="text"
                  disabled={!canWriteContent}
                  value={editingPage.title}
                  onChange={(e) =>
                    setEditingPage({ ...editingPage, title: e.target.value })
                  }
                  className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-md disabled:bg-light-surface-container-low"
                />
              </div>
              <div>
                <label className="block font-label text-label-md mb-1">
                  Hero Eyebrow Pill
                </label>
                <input
                  type="text"
                  disabled={!canWriteContent}
                  value={editingPage.content.eyebrow}
                  onChange={(e) =>
                    setEditingPage({
                      ...editingPage,
                      content: {
                        ...editingPage.content,
                        eyebrow: e.target.value,
                      },
                    })
                  }
                  className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-md disabled:bg-light-surface-container-low"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block font-label text-label-md mb-1">
                  Primary H1 Heading
                </label>
                <input
                  type="text"
                  disabled={!canWriteContent}
                  value={editingPage.content.h1}
                  onChange={(e) =>
                    setEditingPage({
                      ...editingPage,
                      content: { ...editingPage.content, h1: e.target.value },
                    })
                  }
                  className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-md disabled:bg-light-surface-container-low"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block font-label text-label-md mb-1">
                  Intro Paragraph
                </label>
                <textarea
                  rows={3}
                  disabled={!canWriteContent}
                  value={editingPage.content.intro}
                  onChange={(e) =>
                    setEditingPage({
                      ...editingPage,
                      content: { ...editingPage.content, intro: e.target.value },
                    })
                  }
                  className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm disabled:bg-light-surface-container-low"
                />
              </div>
              <div>
                <label className="block font-label text-label-md mb-1">
                  Hero Image (Optional)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    disabled={!canWriteContent}
                    value={editingPage.content.heroImage || ""}
                    onChange={(e) =>
                      setEditingPage({
                        ...editingPage,
                        content: {
                          ...editingPage.content,
                          heroImage: e.target.value,
                        },
                      })
                    }
                    placeholder="/images/..."
                    className="flex-1 rounded border border-light-outline-variant px-3 py-2 font-mono text-body-sm"
                  />
                  {canWriteContent && (
                    <button
                      type="button"
                      onClick={() => setShowHeroPicker(true)}
                      className="rounded border border-light-primary text-light-primary px-3 py-2 font-label text-label-md"
                    >
                      Media Library
                    </button>
                  )}
                </div>
              </div>
              <div>
                <label className="block font-label text-label-md mb-1">
                  Hero Image ALT Text
                </label>
                <input
                  type="text"
                  disabled={!canWriteContent && !canEditAdvancedSeo}
                  value={editingPage.content.heroImageAlt || ""}
                  onChange={(e) =>
                    setEditingPage({
                      ...editingPage,
                      content: {
                        ...editingPage.content,
                        heroImageAlt: e.target.value,
                      },
                    })
                  }
                  className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
                />
              </div>
            </div>

            <PageBuilderEditor
              sections={editingPage.content.sections}
              onChange={(sections) =>
                setEditingPage({
                  ...editingPage,
                  content: { ...editingPage.content, sections },
                })
              }
              canEdit={canWriteContent}
              mediaAssets={mediaAssets}
              onMediaAssetsChanged={onMediaAssetsChanged}
              globalTestimonials={globalTestimonials}
              globalFaqs={globalFaqs}
              onNotify={onNotify}
            />
          </div>
        )}

        {editorTab === "seo" && (
          <OnPageSeoEditor
            seo={editingPage.seo}
            onChange={(seo) => setEditingPage({ ...editingPage, seo })}
            slug={editingPage.slug}
            pageTitle={editingPage.title}
            siteUrl={siteUrl}
            canEditAdvancedSeo={canEditAdvancedSeo}
            canEditCustomCode={canEditCustomCode}
            customHead={editingPage.customHead}
            customFooter={editingPage.customFooter}
            onCustomCodeChange={({ customHead, customFooter }) =>
              setEditingPage({ ...editingPage, customHead, customFooter })
            }
            imageAuditItems={imageAuditItems}
            onImageAltChange={handleInlineImageAltUpdate}
            mediaAssets={mediaAssets}
            onMediaAssetsChanged={onMediaAssetsChanged}
          />
        )}

        {editorTab === "schema" && (
          <PageSchemaEditor
            schemas={editingPage.schemas}
            onChange={(schemas) => setEditingPage({ ...editingPage, schemas })}
            canEdit={canEditSchema}
            siteUrl={siteUrl}
            pageTitle={editingPage.title}
            pageSlug={editingPage.slug}
            pageDescription={
              editingPage.seo.metaDescription || editingPage.content.intro
            }
          />
        )}

        {editorTab === "settings" && (
          <div className="rounded-lg bg-light-surface border border-light-outline-variant p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-label text-label-md mb-1">
                URL Slug / Permalink
              </label>
              <input
                type="text"
                disabled={
                  editingPage.slug === "/" ||
                  (!canWriteContent && !canEditAdvancedSeo)
                }
                value={editingPage.slug}
                onChange={(e) =>
                  setEditingPage({ ...editingPage, slug: e.target.value })
                }
                className="w-full rounded border border-light-outline-variant px-3 py-2 font-mono text-body-sm disabled:bg-light-surface-container-low"
              />
              {originalEditing.status === "published" &&
                normalizePageSlug(editingPage.slug) !== originalEditing.slug && (
                  <p className="mt-1 font-body text-body-sm text-light-primary">
                    Changing a published URL will prompt to create an automatic
                    301 redirect on save.
                  </p>
                )}
            </div>

            <div>
              <label className="block font-label text-label-md mb-1">
                Publish Status
              </label>
              <select
                disabled={!canWriteContent}
                value={editingPage.status}
                onChange={(e) =>
                  setEditingPage({
                    ...editingPage,
                    status: e.target.value as PageStatus,
                  })
                }
                className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm disabled:bg-light-surface-container-low"
              >
                <option value="published">Published (Live)</option>
                <option value="draft">Draft (Hidden, Previewable)</option>
                <option value="unpublished">Unpublished (Hidden)</option>
              </select>
            </div>

            <div>
              <label className="block font-label text-label-md mb-1">
                Parent Page (Hierarchy)
              </label>
              <select
                disabled={!canWriteContent || editingPage.slug === "/"}
                value={editingPage.parentId || ""}
                onChange={(e) =>
                  setEditingPage({
                    ...editingPage,
                    parentId: e.target.value || null,
                  })
                }
                className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm disabled:bg-light-surface-container-low"
              >
                <option value="">None (Top-Level Page)</option>
                {pages
                  .filter((p) => p.id !== editingPage.id)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} ({p.slug})
                    </option>
                  ))}
              </select>
            </div>

            <div className="flex flex-col justify-center gap-2 pt-4">
              <label className="inline-flex items-center gap-2 font-body text-body-sm">
                <input
                  type="checkbox"
                  disabled={!canEditAdvancedSeo}
                  checked={editingPage.sitemapInclude}
                  onChange={(e) =>
                    setEditingPage({
                      ...editingPage,
                      sitemapInclude: e.target.checked,
                    })
                  }
                  className="rounded border-light-outline text-light-primary"
                />
                <span>Include in XML Sitemap (/sitemap.xml)</span>
              </label>
            </div>

            <div>
              <label className="block font-label text-label-md mb-1">
                Sitemap Priority (0.1 – 1.0)
              </label>
              <input
                type="number"
                min={0.1}
                max={1.0}
                step={0.1}
                disabled={!canEditAdvancedSeo}
                value={editingPage.sitemapPriority}
                onChange={(e) =>
                  setEditingPage({
                    ...editingPage,
                    sitemapPriority: Number(e.target.value),
                  })
                }
                className="w-full rounded border border-light-outline-variant px-3 py-2 font-mono text-body-sm"
              />
            </div>

            <div>
              <label className="block font-label text-label-md mb-1">
                Sitemap Change Frequency
              </label>
              <select
                disabled={!canEditAdvancedSeo}
                value={editingPage.sitemapChangefreq}
                onChange={(e) =>
                  setEditingPage({
                    ...editingPage,
                    sitemapChangefreq: e.target
                      .value as PageRecord["sitemapChangefreq"],
                  })
                }
                className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
              >
                {["daily", "weekly", "monthly", "yearly"].map((freq) => (
                  <option key={freq} value={freq}>
                    {freq}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {editorTab === "revisions" && (
          <RevisionDrawer
            entityType="page"
            entityId={editingPage.id}
            canRestore={canRestoreRevisions}
            onRestored={() => void refreshPagesFromServer()}
            onNotify={onNotify}
          />
        )}

        {/* Sticky Unsaved Bar */}
        {isDirty && (
          <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-2xl rounded-lg bg-light-surface border border-light-primary shadow-ambient px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <span className="font-label text-label-md text-light-on-surface">
              Unsaved changes on <strong>{editingPage.title}</strong>
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => setEditingPage(originalEditing)}
                className="rounded border border-light-outline-variant px-3.5 py-2 font-label text-label-md"
              >
                Discard
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveClick}
                className="rounded bg-light-primary hover:bg-light-primary-hover text-light-on-primary px-4 py-2 font-label text-label-md disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save & Publish Changes"}
              </button>
            </div>
          </div>
        )}

        {/* Automatic 301/302 Redirect Prompt Modal */}
        {slugRedirectPrompt && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 bg-light-on-surface/50 flex items-center justify-center p-4"
          >
            <div className="w-full max-w-lg rounded-lg bg-light-surface border border-light-outline-variant p-6 flex flex-col gap-4">
              <h2 className="font-headline text-headline-sm text-light-on-surface">
                Create Automatic Redirect for Published URL?
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                You are changing a published URL from{" "}
                <code className="font-mono text-light-on-surface">
                  {slugRedirectPrompt.oldSlug}
                </code>{" "}
                to{" "}
                <code className="font-mono text-light-primary">
                  {slugRedirectPrompt.newSlug}
                </code>
                . Creating an automatic 301 Permanent Redirect preserves search
                rankings and prevents 404 errors.
              </p>
              <label className="inline-flex items-center gap-2 font-body text-body-sm">
                <input
                  type="checkbox"
                  checked={slugRedirectPrompt.createRedirect}
                  onChange={(e) =>
                    setSlugRedirectPrompt({
                      ...slugRedirectPrompt,
                      createRedirect: e.target.checked,
                    })
                  }
                  className="rounded border-light-outline text-light-primary"
                />
                <span>Yes, automatically create redirect</span>
              </label>
              {slugRedirectPrompt.createRedirect && (
                <select
                  value={slugRedirectPrompt.statusCode}
                  onChange={(e) =>
                    setSlugRedirectPrompt({
                      ...slugRedirectPrompt,
                      statusCode: Number(e.target.value) === 302 ? 302 : 301,
                    })
                  }
                  className="rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
                >
                  <option value={301}>301 Permanent Redirect (Recommended)</option>
                  <option value={302}>302 Temporary Redirect</option>
                </select>
              )}
              <div className="flex justify-end gap-2 pt-3 border-t border-light-outline-variant">
                <button
                  type="button"
                  onClick={() => setSlugRedirectPrompt(null)}
                  className="rounded border border-light-outline-variant px-4 py-2 font-label text-label-md"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    void executePageSave(
                      { ...editingPage, slug: slugRedirectPrompt.newSlug },
                      {
                        enabled: slugRedirectPrompt.createRedirect,
                        statusCode: slugRedirectPrompt.statusCode,
                      }
                    )
                  }
                  className="rounded bg-light-primary text-light-on-primary px-4 py-2 font-label text-label-md"
                >
                  {saving ? "Saving..." : "Confirm & Save"}
                </button>
              </div>
            </div>
          </div>
        )}

        <MediaPickerModal
          isOpen={showHeroPicker}
          onClose={() => setShowHeroPicker(false)}
          assets={mediaAssets}
          onAssetsChanged={onMediaAssetsChanged}
          onSelect={(asset) =>
            setEditingPage({
              ...editingPage,
              content: {
                ...editingPage.content,
                heroImage: asset.url,
                heroImageAlt:
                  asset.altText || editingPage.content.heroImageAlt || asset.title,
              },
            })
          }
        />
      </div>
    );
  }

  // ==================== PAGES LIST VIEW ====================
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-label text-label-md uppercase tracking-wider text-light-primary">
            SITE ARCHITECTURE &amp; CONTENT
          </p>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
            Page Management
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Manage all existing Flexewealth routes and create new custom pages
            or subpages with full SSR SEO and JSON-LD control.
          </p>
        </div>
        {canWriteContent && (
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 rounded bg-light-primary hover:bg-light-primary-hover text-light-on-primary px-5 py-2.5 font-label text-label-lg shrink-0 w-fit"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            <span>New Page / Subpage</span>
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="rounded-lg bg-light-surface border border-light-outline-variant p-4 flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search pages by title, URL slug, or type..."
          className="flex-1 min-w-[220px] rounded border border-light-outline-variant px-3.5 py-2 font-body text-body-sm"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as "all" | PageStatus)}
          className="rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
        >
          <option value="all">All Statuses ({pages.length})</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="unpublished">Unpublished</option>
        </select>
      </div>

      {/* Pages Table */}
      <div className="rounded-lg bg-light-surface border border-light-outline-variant overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-light-surface-container-low border-b border-light-outline-variant font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">
              <th className="py-3 px-4">Page &amp; URL Slug</th>
              <th className="py-3 px-4">Type</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">SEO Health</th>
              <th className="py-3 px-4">Schemas</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline-variant">
            {filteredPages.map((page) => {
              const images = extractPageImagesForAudit(page);
              const missingAlt = images.filter((i) => !i.altText.trim()).length;
              const schemaReport = validatePageSchemas(page.schemas);
              const health = computeSeoHealthScore({
                metaTitle: page.seo.metaTitle,
                metaDescription: page.seo.metaDescription,
                ogImage: page.seo.ogImage,
                missingAltCount: missingAlt,
                schemaErrorCount: schemaReport.errors.length,
                robotsIndex: page.seo.robotsIndex,
              });
              const parent = page.parentId
                ? pages.find((p) => p.id === page.parentId)
                : null;

              return (
                <tr
                  key={page.id}
                  className="hover:bg-light-surface-container-low/50"
                >
                  <td className="py-3.5 px-4">
                    <div className="flex flex-col">
                      <span className="font-title text-title-md text-light-on-surface">
                        {parent ? `↳ ${page.title}` : page.title}
                      </span>
                      <span className="font-mono text-label-sm text-light-on-surface-variant">
                        {page.slug}
                      </span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="rounded-full bg-light-surface-container-low border border-light-outline-variant px-2.5 py-0.5 font-label text-label-sm capitalize">
                      {page.pageType.replace("_", " ")}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-label text-label-sm capitalize ${
                        page.status === "published"
                          ? "bg-light-primary-container text-light-on-primary-container"
                          : "bg-light-surface-container text-light-on-surface-variant"
                      }`}
                    >
                      {page.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      title={health.notes.join("; ") || "All SEO checks passed"}
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-mono text-label-sm tabular-nums ${
                        health.status === "good"
                          ? "bg-light-primary-container text-light-on-primary-container"
                          : health.status === "needs_work"
                            ? "bg-amber-50 text-amber-800 border border-amber-200"
                            : "bg-light-error-container text-light-on-error-container"
                      }`}
                    >
                      {health.score}/100
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-label-sm tabular-nums text-light-on-surface-variant">
                    {page.schemas.filter((s) => s.enabled).length} active
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center justify-end gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPage(page);
                          setEditorTab(canWriteContent ? "content" : "seo");
                        }}
                        className="rounded border border-light-outline-variant bg-light-surface px-2.5 py-1.5 font-label text-label-sm hover:border-light-primary hover:text-light-primary"
                      >
                        Edit
                      </button>
                      {canWriteContent && (
                        <>
                          <button
                            type="button"
                            onClick={() => onOpenInBuilder(page.id)}
                            className="rounded border border-light-outline-variant bg-light-surface px-2.5 py-1.5 font-label text-label-sm hover:border-light-primary hover:text-light-primary"
                          >
                            Builder
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDuplicate(page)}
                            className="rounded border border-light-outline-variant bg-light-surface px-2.5 py-1.5 font-label text-label-sm hover:border-light-primary"
                          >
                            Duplicate
                          </button>
                        </>
                      )}
                      {canDeletePages && page.isDeletable && (
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteTarget(page);
                            setDeleteConfirmSlug("");
                          }}
                          className="rounded border border-light-outline-variant bg-light-surface px-2.5 py-1.5 font-label text-label-sm text-light-error hover:bg-light-error-container"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Create New Page Modal */}
      {showCreateModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-light-on-surface/50 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg rounded-lg bg-light-surface border border-light-outline-variant p-6 flex flex-col gap-4">
            <h2 className="font-headline text-headline-sm text-light-on-surface">
              Create New Page / Subpage
            </h2>
            <div>
              <label className="block font-label text-label-md mb-1">
                Page Title *
              </label>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => {
                  const val = e.target.value;
                  setNewTitle(val);
                  const parent = pages.find((p) => p.id === newParentId);
                  const prefix =
                    parent && parent.slug !== "/" ? parent.slug : "";
                  setNewSlug(normalizePageSlug(`${prefix}/${val}`));
                }}
                placeholder="e.g. Family Office Advisory Desk"
                className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-md"
              />
            </div>
            <div>
              <label className="block font-label text-label-md mb-1">
                Parent Page (Optional)
              </label>
              <select
                value={newParentId}
                onChange={(e) => {
                  const pid = e.target.value;
                  setNewParentId(pid);
                  const parent = pages.find((p) => p.id === pid);
                  const prefix =
                    parent && parent.slug !== "/" ? parent.slug : "";
                  if (newTitle) {
                    setNewSlug(normalizePageSlug(`${prefix}/${newTitle}`));
                  }
                }}
                className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
              >
                <option value="">None (Root-level page)</option>
                {pages.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} ({p.slug})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-label text-label-md mb-1">
                URL Slug *
              </label>
              <input
                type="text"
                value={newSlug}
                onChange={(e) => setNewSlug(e.target.value)}
                placeholder="/advisory/family-office-desk"
                className="w-full rounded border border-light-outline-variant px-3 py-2 font-mono text-body-sm"
              />
            </div>
            <div>
              <label className="block font-label text-label-md mb-1">
                Initial Status
              </label>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value as PageStatus)}
                className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-light-outline-variant">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded border border-light-outline-variant px-4 py-2 font-label text-label-md"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={creating || !newTitle.trim()}
                onClick={() => void handleCreatePage()}
                className="rounded bg-light-primary text-light-on-primary px-4 py-2 font-label text-label-md disabled:opacity-60"
              >
                {creating ? "Creating..." : "Create Page"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Page Confirmation Modal */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-light-on-surface/50 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg rounded-lg bg-light-surface border border-light-outline-variant p-6 flex flex-col gap-4">
            <h2 className="font-headline text-headline-sm text-light-error">
              Delete Page &ldquo;{deleteTarget.title}&rdquo;?
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Type <code className="font-mono text-light-on-surface">{deleteTarget.slug}</code>{" "}
              to confirm permanent deletion.
            </p>
            <input
              type="text"
              value={deleteConfirmSlug}
              onChange={(e) => setDeleteConfirmSlug(e.target.value)}
              placeholder={deleteTarget.slug}
              className="w-full rounded border border-light-outline-variant px-3 py-2 font-mono text-body-sm"
            />
            <label className="inline-flex items-center gap-2 font-body text-body-sm">
              <input
                type="checkbox"
                checked={deleteCreateRedirect}
                onChange={(e) => setDeleteCreateRedirect(e.target.checked)}
                className="rounded border-light-outline text-light-primary"
              />
              <span>Create 301 redirect from {deleteTarget.slug} to avoid 404</span>
            </label>
            {deleteCreateRedirect && (
              <input
                type="text"
                value={deleteRedirectTarget}
                onChange={(e) => setDeleteRedirectTarget(e.target.value)}
                placeholder="/"
                className="w-full rounded border border-light-outline-variant px-3 py-2 font-mono text-body-sm"
              />
            )}
            <div className="flex justify-end gap-2 pt-3 border-t border-light-outline-variant">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded border border-light-outline-variant px-4 py-2 font-label text-label-md"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting || deleteConfirmSlug.trim() !== deleteTarget.slug}
                onClick={() => void handleConfirmDelete()}
                className="rounded bg-light-error text-light-on-error px-4 py-2 font-label text-label-md disabled:opacity-50"
              >
                {deleting ? "Deleting..." : "Confirm Permanent Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
