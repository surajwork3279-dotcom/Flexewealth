"use client";

import { useState } from "react";
import type { BlogPost, PageRecord, SchemaEntity } from "@/lib/cms/types";
import {
  buildAutoBlogBreadcrumbSchema,
  buildAutoBlogPostingSchema,
  validatePageSchemas,
} from "@/lib/seo/schema-validator";
import { PageSchemaEditor } from "./PageSchemaEditor";
import type { NotifyFn } from "./admin-types";

interface SchemaManagementPanelProps {
  pages: PageRecord[];
  blogs: BlogPost[];
  onPageUpdated: (page: PageRecord) => void;
  onBlogUpdated: (blog: BlogPost) => void;
  canEdit: boolean;
  siteUrl: string;
  onNotify: NotifyFn;
}

export function SchemaManagementPanel({
  pages,
  blogs,
  onPageUpdated,
  onBlogUpdated,
  canEdit,
  siteUrl,
  onNotify,
}: SchemaManagementPanelProps) {
  const [selected, setSelected] = useState<
    { kind: "page"; id: string } | { kind: "blog"; id: string }
  >({ kind: "page", id: pages[0]?.id ?? "" });

  const activePage =
    selected.kind === "page"
      ? pages.find((p) => p.id === selected.id) ?? pages[0] ?? null
      : null;
  const activeBlog =
    selected.kind === "blog"
      ? blogs.find((b) => b.id === selected.id) ?? null
      : null;

  const currentKey = `${selected.kind}:${selected.id}`;
  const [loadedKey, setLoadedKey] = useState(currentKey);
  const [draftSchemas, setDraftSchemas] = useState<SchemaEntity[]>(
    activePage?.schemas ?? activeBlog?.schemas ?? []
  );
  const [saving, setSaving] = useState(false);

  if (currentKey !== loadedKey) {
    setLoadedKey(currentKey);
    setDraftSchemas(activePage?.schemas ?? activeBlog?.schemas ?? []);
  }

  const handleSave = async () => {
    setSaving(true);
    try {
      const report = validatePageSchemas(draftSchemas);
      if (!report.valid) {
        throw new Error(
          report.errors[0]?.message ||
            "Fix JSON-LD validation errors before saving."
        );
      }

      if (activePage) {
        const res = await fetch(`/api/admin/pages/${activePage.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            schemas: draftSchemas,
            changeSummary: `Updated Schema JSON-LD (${draftSchemas.length} entities)`,
          }),
        });
        const data = (await res.json()) as { page?: PageRecord; error?: string };
        if (!res.ok || !data.page) {
          throw new Error(data.error || "Failed to save schemas.");
        }
        onPageUpdated(data.page);
        onNotify("success", `Schemas saved for "${data.page.title}".`);
      } else if (activeBlog) {
        const res = await fetch(`/api/admin/blogs/${activeBlog.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            schemas: draftSchemas,
            changeSummary: `Updated Blog Schema JSON-LD (${draftSchemas.length} entities)`,
          }),
        });
        const data = (await res.json()) as { blog?: BlogPost; error?: string };
        if (!res.ok || !data.blog) {
          throw new Error(data.error || "Failed to save blog schemas.");
        }
        onBlogUpdated(data.blog);
        onNotify("success", `Schemas saved for blog "${data.blog.title}".`);
      }
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Failed to save schemas."
      );
    } finally {
      setSaving(false);
    }
  };

  const autoPreview = activeBlog
    ? [
        ...(activeBlog.autoBlogPostingSchema !== false
          ? [buildAutoBlogPostingSchema(activeBlog, siteUrl)]
          : []),
        buildAutoBlogBreadcrumbSchema(activeBlog, siteUrl),
      ]
    : [];

  return (
    <div className="flex flex-col gap-6 pb-20">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-label text-label-md uppercase tracking-wider text-light-primary">
            STRUCTURED DATA &amp; RICH RESULTS
          </p>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
            Schema Management (JSON-LD)
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Manage multiple independent JSON-LD entities per page or blog with
            live syntax validation, duplicate detection, and Rich Results
            linting.
          </p>
        </div>

        {canEdit && (
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-1.5 rounded bg-light-primary hover:bg-light-primary-hover text-light-on-primary px-5 py-2.5 font-label text-label-md disabled:opacity-60 shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]">save</span>
            <span>{saving ? "Saving..." : "Save Schema Entities"}</span>
          </button>
        )}
      </div>

      {/* Entity Picker */}
      <div className="rounded-lg bg-light-surface border border-light-outline-variant p-4 flex flex-wrap items-center gap-3">
        <label className="font-label text-label-md text-light-on-surface">
          Select Page or Blog:
        </label>
        <select
          value={currentKey}
          onChange={(e) => {
            const [kind, id] = e.target.value.split(":");
            setSelected({ kind: kind as "page" | "blog", id });
          }}
          className="flex-1 min-w-[260px] rounded border border-light-outline-variant bg-light-surface px-3.5 py-2 font-body text-body-sm"
        >
          <optgroup label="Website Pages">
            {pages.map((p) => (
              <option key={p.id} value={`page:${p.id}`}>
                [Page] {p.title} ({p.slug}) — {p.schemas.length} schema(s)
              </option>
            ))}
          </optgroup>
          <optgroup label="Blog Articles">
            {blogs.map((b) => (
              <option key={b.id} value={`blog:${b.id}`}>
                [Blog] {b.title} (/blogs/{b.slug}) — {b.schemas.length} custom
              </option>
            ))}
          </optgroup>
        </select>
      </div>

      <PageSchemaEditor
        schemas={draftSchemas}
        onChange={setDraftSchemas}
        canEdit={canEdit}
        siteUrl={siteUrl}
        pageTitle={activePage?.title || activeBlog?.title || "Flexewealth"}
        pageSlug={
          activePage
            ? activePage.slug
            : activeBlog
              ? `/blogs/${activeBlog.slug}`
              : "/"
        }
        pageDescription={
          activePage?.seo.metaDescription ||
          activeBlog?.seo.metaDescription ||
          activeBlog?.excerpt ||
          ""
        }
        autoSchemaPreview={autoPreview}
      />
    </div>
  );
}
