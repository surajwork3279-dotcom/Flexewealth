"use client";

import { useMemo, useState } from "react";
import type { BlogPost, MediaAsset, PageRecord, SeoConfig } from "@/lib/cms/types";
import {
  computeSeoHealthScore,
  extractBlogImagesForAudit,
  extractPageImagesForAudit,
} from "@/lib/seo/metadata";
import { validatePageSchemas } from "@/lib/seo/schema-validator";
import { OnPageSeoEditor } from "./OnPageSeoEditor";
import type { NotifyFn } from "./admin-types";

interface SeoManagementPanelProps {
  pages: PageRecord[];
  blogs: BlogPost[];
  onPageUpdated: (page: PageRecord) => void;
  onBlogUpdated: (blog: BlogPost) => void;
  canEditAdvancedSeo: boolean;
  canEditCustomCode: boolean;
  siteUrl: string;
  mediaAssets: MediaAsset[];
  onMediaAssetsChanged: (next: MediaAsset[]) => void;
  onNotify: NotifyFn;
}

type SelectedTarget =
  | { kind: "page"; id: string }
  | { kind: "blog"; id: string };

export function SeoManagementPanel({
  pages,
  blogs,
  onPageUpdated,
  onBlogUpdated,
  canEditAdvancedSeo,
  canEditCustomCode,
  siteUrl,
  mediaAssets,
  onMediaAssetsChanged,
  onNotify,
}: SeoManagementPanelProps) {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<SelectedTarget | null>(null);
  const [draftSeo, setDraftSeo] = useState<SeoConfig | null>(null);
  const [draftCustomHead, setDraftCustomHead] = useState("");
  const [draftCustomFooter, setDraftCustomFooter] = useState("");
  const [saving, setSaving] = useState(false);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const pageRows = pages.map((p) => {
      const imgs = extractPageImagesForAudit(p);
      const missingAlt = imgs.filter((i) => !i.altText.trim()).length;
      const schemaErrs = validatePageSchemas(p.schemas).errors.length;
      const health = computeSeoHealthScore({
        metaTitle: p.seo.metaTitle,
        metaDescription: p.seo.metaDescription,
        ogImage: p.seo.ogImage,
        missingAltCount: missingAlt,
        schemaErrorCount: schemaErrs,
        robotsIndex: p.seo.robotsIndex,
      });
      return {
        kind: "page" as const,
        id: p.id,
        title: p.title,
        slug: p.slug,
        status: p.status,
        metaTitle: p.seo.metaTitle,
        robotsIndex: p.seo.robotsIndex,
        missingAlt,
        health,
      };
    });

    const blogRows = blogs.map((b) => {
      const imgs = extractBlogImagesForAudit(b);
      const missingAlt = imgs.filter((i) => !i.altText.trim()).length;
      const schemaErrs = validatePageSchemas(b.schemas).errors.length;
      const health = computeSeoHealthScore({
        metaTitle: b.seo.metaTitle || b.metaTitle,
        metaDescription: b.seo.metaDescription || b.metaDescription,
        ogImage: b.seo.ogImage || b.coverImage,
        missingAltCount: missingAlt,
        schemaErrorCount: schemaErrs,
        robotsIndex: b.seo.robotsIndex,
      });
      return {
        kind: "blog" as const,
        id: b.id,
        title: b.title,
        slug: `/blogs/${b.slug}`,
        status: b.status,
        metaTitle: b.seo.metaTitle || b.metaTitle,
        robotsIndex: b.seo.robotsIndex,
        missingAlt,
        health,
      };
    });

    return [...pageRows, ...blogRows].filter(
      (r) =>
        !q ||
        r.title.toLowerCase().includes(q) ||
        r.slug.toLowerCase().includes(q)
    );
  }, [pages, blogs, search]);

  const openEditor = (target: SelectedTarget) => {
    if (target.kind === "page") {
      const p = pages.find((x) => x.id === target.id);
      if (!p) return;
      setSelected(target);
      setDraftSeo({ ...p.seo });
      setDraftCustomHead(p.customHead || "");
      setDraftCustomFooter(p.customFooter || "");
    } else {
      const b = blogs.find((x) => x.id === target.id);
      if (!b) return;
      setSelected(target);
      setDraftSeo({ ...b.seo });
      setDraftCustomHead(b.customHead || "");
      setDraftCustomFooter(b.customFooter || "");
    }
  };

  const handleSave = async () => {
    if (!selected || !draftSeo) return;
    setSaving(true);
    try {
      if (selected.kind === "page") {
        const res = await fetch(`/api/admin/pages/${selected.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            seo: draftSeo,
            ...(canEditCustomCode
              ? { customHead: draftCustomHead, customFooter: draftCustomFooter }
              : {}),
            changeSummary: "Updated On-Page SEO settings",
          }),
        });
        const data = (await res.json()) as { page?: PageRecord; error?: string };
        if (!res.ok || !data.page) {
          throw new Error(data.error || "Failed to save SEO settings.");
        }
        onPageUpdated(data.page);
        onNotify("success", `On-Page SEO saved for "${data.page.title}".`);
      } else {
        const res = await fetch(`/api/admin/blogs/${selected.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            metaTitle: draftSeo.metaTitle,
            metaDescription: draftSeo.metaDescription,
            seo: draftSeo,
            ...(canEditCustomCode
              ? { customHead: draftCustomHead, customFooter: draftCustomFooter }
              : {}),
            changeSummary: "Updated Blog On-Page SEO settings",
          }),
        });
        const data = (await res.json()) as { blog?: BlogPost; error?: string };
        if (!res.ok || !data.blog) {
          throw new Error(data.error || "Failed to save blog SEO.");
        }
        onBlogUpdated(data.blog);
        onNotify("success", `Blog SEO saved for "${data.blog.title}".`);
      }
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Failed to save SEO settings."
      );
    } finally {
      setSaving(false);
    }
  };

  if (selected && draftSeo) {
    const activePage =
      selected.kind === "page"
        ? pages.find((p) => p.id === selected.id) ?? null
        : null;
    const activeBlog =
      selected.kind === "blog"
        ? blogs.find((b) => b.id === selected.id) ?? null
        : null;
    const title = activePage?.title || activeBlog?.title || "";
    const slug = activePage ? activePage.slug : `/blogs/${activeBlog?.slug}`;

    return (
      <div className="flex flex-col gap-6 pb-20">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="inline-flex items-center gap-1 rounded border border-light-outline-variant bg-light-surface px-3 py-2 font-label text-label-md hover:border-light-primary"
            >
              <span className="material-symbols-outlined text-[16px]">
                arrow_back
              </span>
              <span>SEO Overview</span>
            </button>
            <div>
              <h1 className="font-headline text-headline-md text-light-on-surface">
                On-Page SEO — {title}
              </h1>
              <p className="font-mono text-label-sm text-light-on-surface-variant">
                {slug}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-1.5 rounded bg-light-primary hover:bg-light-primary-hover text-light-on-primary px-5 py-2.5 font-label text-label-md disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-[18px]">save</span>
            <span>{saving ? "Saving..." : "Save On-Page SEO"}</span>
          </button>
        </div>

        <OnPageSeoEditor
          seo={draftSeo}
          onChange={setDraftSeo}
          slug={slug}
          pageTitle={title}
          siteUrl={siteUrl}
          canEditAdvancedSeo={canEditAdvancedSeo}
          canEditCustomCode={canEditCustomCode}
          customHead={draftCustomHead}
          customFooter={draftCustomFooter}
          onCustomCodeChange={({ customHead, customFooter }) => {
            setDraftCustomHead(customHead);
            setDraftCustomFooter(customFooter);
          }}
          imageAuditItems={
            activePage
              ? extractPageImagesForAudit(activePage)
              : activeBlog
                ? extractBlogImagesForAudit(activeBlog)
                : []
          }
          mediaAssets={mediaAssets}
          onMediaAssetsChanged={onMediaAssetsChanged}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="font-label text-label-md uppercase tracking-wider text-light-primary">
          ON-PAGE SEO CONTROL CENTER
        </p>
        <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
          SEO Management
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant">
          Audit and edit Meta Titles, Meta Descriptions, Canonical URLs, Robots
          directives, Open Graph, Twitter Cards, and Image ALT text across all
          pages and blogs.
        </p>
      </div>

      <div className="rounded-lg bg-light-surface border border-light-outline-variant p-4">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter pages and blog posts by title or URL..."
          className="w-full rounded border border-light-outline-variant px-3.5 py-2 font-body text-body-sm"
        />
      </div>

      <div className="rounded-lg bg-light-surface border border-light-outline-variant overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-light-surface-container-low border-b border-light-outline-variant font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">
              <th className="py-3 px-4">URL &amp; Title</th>
              <th className="py-3 px-4">Meta Title</th>
              <th className="py-3 px-4">Indexing</th>
              <th className="py-3 px-4">Health</th>
              <th className="py-3 px-4 text-right">Edit SEO</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline-variant">
            {rows.map((row) => (
              <tr
                key={`${row.kind}-${row.id}`}
                className="hover:bg-light-surface-container-low/50"
              >
                <td className="py-3.5 px-4">
                  <div className="flex flex-col">
                    <span className="font-title text-title-md text-light-on-surface">
                      {row.title}
                    </span>
                    <span className="font-mono text-label-sm text-light-on-surface-variant">
                      {row.slug} · {row.kind}
                    </span>
                  </div>
                </td>
                <td className="py-3.5 px-4 max-w-xs truncate font-body text-body-sm text-light-on-surface-variant">
                  {row.metaTitle || (
                    <span className="text-light-error">Missing Meta Title</span>
                  )}
                </td>
                <td className="py-3.5 px-4">
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-mono text-label-sm ${
                      row.robotsIndex
                        ? "bg-light-primary-container text-light-on-primary-container"
                        : "bg-light-error-container text-light-on-error-container"
                    }`}
                  >
                    {row.robotsIndex ? "index" : "noindex"}
                  </span>
                </td>
                <td className="py-3.5 px-4">
                  <span
                    title={row.health.notes.join("; ")}
                    className={`rounded-full px-2.5 py-0.5 font-mono text-label-sm tabular-nums ${
                      row.health.status === "good"
                        ? "bg-light-primary-container text-light-on-primary-container"
                        : row.health.status === "needs_work"
                          ? "bg-amber-50 text-amber-800 border border-amber-200"
                          : "bg-light-error-container text-light-on-error-container"
                    }`}
                  >
                    {row.health.score}/100
                  </span>
                </td>
                <td className="py-3.5 px-4 text-right">
                  <button
                    type="button"
                    onClick={() =>
                      openEditor({ kind: row.kind, id: row.id })
                    }
                    className="rounded border border-light-primary text-light-primary hover:bg-light-primary-container px-3 py-1.5 font-label text-label-sm"
                  >
                    Manage SEO
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
