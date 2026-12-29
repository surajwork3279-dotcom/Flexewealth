"use client";

import { useMemo, useState } from "react";
import { formatPublishDate } from "@/lib/blogs/types";
import type {
  BlogPost,
  BlogStatus,
  BlogTaxonomy,
  MediaAsset,
} from "@/lib/cms/types";
import { BlogEditorView } from "./BlogEditorView";
import type { NotifyFn } from "./admin-types";

interface BlogsManagerPanelProps {
  blogs: BlogPost[];
  taxonomies: BlogTaxonomy[];
  onBlogsChanged: (next: BlogPost[]) => void;
  onTaxonomiesChanged: (next: BlogTaxonomy[]) => void;
  mediaAssets: MediaAsset[];
  onMediaAssetsChanged: (next: MediaAsset[]) => void;
  siteUrl: string;
  canEditAdvancedSeo: boolean;
  canEditSchema: boolean;
  canEditCustomCode: boolean;
  canRestoreRevisions: boolean;
  onNotify: NotifyFn;
}

export function BlogsManagerPanel({
  blogs,
  taxonomies,
  onBlogsChanged,
  onTaxonomiesChanged,
  mediaAssets,
  onMediaAssetsChanged,
  siteUrl,
  canEditAdvancedSeo,
  canEditSchema,
  canEditCustomCode,
  canRestoreRevisions,
  onNotify,
}: BlogsManagerPanelProps) {
  const [subTab, setSubTab] = useState<"posts" | "taxonomies">("posts");
  const [view, setView] = useState<"list" | "editor">("list");
  const [editingPost, setEditingPost] = useState<BlogPost | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | BlogStatus>("all");

  // Taxonomy creation
  const [newTaxKind, setNewTaxKind] = useState<"category" | "tag">("category");
  const [newTaxName, setNewTaxName] = useState("");
  const [newTaxDesc, setNewTaxDesc] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return blogs.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [blogs, search, statusFilter]);

  const handleDeletePost = async (post: BlogPost) => {
    if (!window.confirm(`Permanently delete blog post "${post.title}"?`)) return;
    const res = await fetch(`/api/admin/blogs/${post.id}`, { method: "DELETE" });
    if (res.ok) {
      onBlogsChanged(blogs.filter((b) => b.id !== post.id));
      onNotify("success", `Deleted "${post.title}".`);
    } else {
      const d = (await res.json()) as { error?: string };
      onNotify("error", d.error || "Delete failed.");
    }
  };

  const handleAddTaxonomy = async () => {
    if (!newTaxName.trim()) return;
    const res = await fetch("/api/admin/blogs/taxonomies", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: newTaxKind,
        name: newTaxName,
        description: newTaxDesc,
      }),
    });
    const data = (await res.json()) as {
      taxonomy?: BlogTaxonomy;
      error?: string;
    };
    if (res.ok && data.taxonomy) {
      onTaxonomiesChanged([...taxonomies, data.taxonomy]);
      setNewTaxName("");
      setNewTaxDesc("");
      onNotify("success", `Added ${data.taxonomy.kind} "${data.taxonomy.name}".`);
    } else {
      onNotify("error", data.error || "Failed to add taxonomy.");
    }
  };

  if (view === "editor") {
    return (
      <BlogEditorView
        key={editingPost?.id ?? "new-blog"}
        existingPost={editingPost}
        allPosts={blogs}
        taxonomies={taxonomies}
        mediaAssets={mediaAssets}
        onMediaAssetsChanged={onMediaAssetsChanged}
        siteUrl={siteUrl}
        canEditAdvancedSeo={canEditAdvancedSeo}
        canEditSchema={canEditSchema}
        canEditCustomCode={canEditCustomCode}
        canRestoreRevisions={canRestoreRevisions}
        onSaved={(saved, isNew) => {
          const next = isNew
            ? [saved, ...blogs]
            : blogs.map((p) => (p.id === saved.id ? saved : p));
          onBlogsChanged(next);
          setEditingPost(saved);
        }}
        onCancel={() => setView("list")}
        onNotify={onNotify}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-label text-label-md uppercase tracking-wider text-light-primary">
            FLEXEWEALTH JOURNAL CMS
          </p>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
            Blog Management
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Publish, schedule, preview, and optimize Flexewealth Journal
            articles with automatic BlogPosting JSON-LD and taxonomy controls.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingPost(null);
            setView("editor");
          }}
          className="inline-flex items-center gap-2 rounded bg-light-primary hover:bg-light-primary-hover text-light-on-primary px-5 py-2.5 font-label text-label-lg shrink-0 w-fit"
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          <span>New Blog Post</span>
        </button>
      </div>

      {/* Sub Tabs */}
      <div className="flex items-center gap-2 border-b border-light-outline-variant">
        <button
          type="button"
          onClick={() => setSubTab("posts")}
          className={`px-4 py-2.5 font-label text-label-md border-b-2 ${
            subTab === "posts"
              ? "border-light-primary text-light-primary"
              : "border-transparent text-light-on-surface-variant"
          }`}
        >
          Articles ({blogs.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab("taxonomies")}
          className={`px-4 py-2.5 font-label text-label-md border-b-2 ${
            subTab === "taxonomies"
              ? "border-light-primary text-light-primary"
              : "border-transparent text-light-on-surface-variant"
          }`}
        >
          Categories &amp; Tags ({taxonomies.length})
        </button>
      </div>

      {subTab === "posts" ? (
        <>
          <div className="rounded-lg bg-light-surface border border-light-outline-variant p-4 flex flex-wrap items-center gap-3">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search articles by title, slug, or category..."
              className="flex-1 min-w-[200px] rounded border border-light-outline-variant px-3.5 py-2 font-body text-body-sm"
            />
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as "all" | BlogStatus)
              }
              className="rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
            >
              <option value="all">All Statuses</option>
              <option value="published">Published</option>
              <option value="scheduled">Scheduled</option>
              <option value="draft">Draft</option>
              <option value="unpublished">Unpublished</option>
            </select>
          </div>

          <div className="rounded-lg bg-light-surface border border-light-outline-variant divide-y divide-light-outline-variant">
            {filtered.map((post) => (
              <div
                key={post.id}
                className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-light-surface-container-low/50"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-28 aspect-[16/10] rounded border border-light-outline-variant bg-light-surface-container-low overflow-hidden shrink-0">
                    {post.coverImage && (
                      <img
                        src={post.coverImage}
                        alt={post.featuredImageAlt || post.title}
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-label text-label-sm capitalize ${
                          post.status === "published"
                            ? "bg-light-primary-container text-light-on-primary-container"
                            : post.status === "scheduled"
                              ? "bg-amber-50 border border-amber-200 text-amber-900"
                              : "bg-light-surface-container text-light-on-surface-variant"
                        }`}
                      >
                        {post.status}
                        {post.status === "scheduled" && post.scheduledAt
                          ? ` (${new Date(post.scheduledAt).toLocaleString("en-IN")})`
                          : ""}
                      </span>
                      <span className="rounded-full bg-light-surface border border-light-outline-variant px-2.5 py-0.5 font-label text-label-sm text-light-on-surface-variant">
                        {post.category}
                      </span>
                    </div>
                    <h2 className="font-headline text-headline-sm text-light-on-surface truncate">
                      {post.title}
                    </h2>
                    <p className="font-mono text-label-sm text-light-on-surface-variant">
                      /blogs/{post.slug} · Published{" "}
                      {formatPublishDate(post.publishDate)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingPost(post);
                      setView("editor");
                    }}
                    className="rounded border border-light-outline-variant bg-light-surface px-3 py-1.5 font-label text-label-sm hover:border-light-primary hover:text-light-primary"
                  >
                    Edit
                  </button>
                  <a
                    href={`/blogs/${post.slug}?preview=1`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded border border-light-outline-variant bg-light-surface px-3 py-1.5 font-label text-label-sm hover:border-light-primary"
                  >
                    Preview
                  </a>
                  <button
                    type="button"
                    onClick={() => void handleDeletePost(post)}
                    className="rounded border border-light-outline-variant bg-light-surface px-3 py-1.5 font-label text-label-sm text-light-error hover:bg-light-error-container"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="flex flex-col gap-5">
          <div className="rounded-lg bg-light-surface border border-light-outline-variant p-5 flex flex-wrap items-end gap-3">
            <div>
              <label className="block font-label text-label-sm mb-1">Type</label>
              <select
                value={newTaxKind}
                onChange={(e) =>
                  setNewTaxKind(e.target.value as "category" | "tag")
                }
                className="rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
              >
                <option value="category">Category</option>
                <option value="tag">Tag</option>
              </select>
            </div>
            <div className="flex-1 min-w-[200px]">
              <label className="block font-label text-label-sm mb-1">Name</label>
              <input
                type="text"
                value={newTaxName}
                onChange={(e) => setNewTaxName(e.target.value)}
                placeholder="e.g. Family Office Insights"
                className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
              />
            </div>
            <div className="flex-1 min-w-[200px]">
              <label className="block font-label text-label-sm mb-1">
                Description
              </label>
              <input
                type="text"
                value={newTaxDesc}
                onChange={(e) => setNewTaxDesc(e.target.value)}
                placeholder="Optional description"
                className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
              />
            </div>
            <button
              type="button"
              onClick={() => void handleAddTaxonomy()}
              className="rounded bg-light-primary text-light-on-primary px-4 py-2 font-label text-label-md"
            >
              Add
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {(["category", "tag"] as const).map((kind) => (
              <div
                key={kind}
                className="rounded-lg bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-3"
              >
                <h3 className="font-headline text-headline-sm capitalize">
                  {kind === "category" ? "Categories" : "Tags"}
                </h3>
                <div className="divide-y divide-light-outline-variant">
                  {taxonomies
                    .filter((t) => t.kind === kind)
                    .map((tax) => (
                      <div
                        key={tax.id}
                        className="py-2.5 flex items-center justify-between gap-2"
                      >
                        <div>
                          <p className="font-label text-label-md text-light-on-surface">
                            {tax.name}
                          </p>
                          <p className="font-mono text-label-sm text-light-on-surface-variant">
                            /{tax.slug}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await fetch(
                              `/api/admin/blogs/taxonomies?id=${encodeURIComponent(tax.id)}`,
                              { method: "DELETE" }
                            );
                            if (res.ok) {
                              onTaxonomiesChanged(
                                taxonomies.filter((t) => t.id !== tax.id)
                              );
                            }
                          }}
                          className="font-label text-label-sm text-light-error hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
