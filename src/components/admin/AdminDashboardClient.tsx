"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { BlogArticleView } from "@/components/BlogArticleView";
import { BlogEditorView } from "./BlogEditorView";
import type { StorageMode } from "@/lib/blogs/storage";
import {
  BLOG_CATEGORIES,
  type BlogPost,
  formatPublishDate,
} from "@/lib/blogs/types";

interface AdminDashboardClientProps {
  initialBlogs: BlogPost[];
  username: string;
  storageMode: StorageMode;
}

interface ToastMessage {
  id: number;
  type: "success" | "error";
  text: string;
}

const STORAGE_LABELS: Record<StorageMode, string> = {
  "neon-postgres": "Neon Postgres",
  "vercel-blob": "Vercel Blob",
  "local-json": "Local JSON",
};

export function AdminDashboardClient({
  initialBlogs,
  username,
  storageMode,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [blogs, setBlogs] = useState<BlogPost[]>(initialBlogs);
  const [view, setView] = useState<"list" | "editor">("list");
  const [editingPost, setEditingPost] = useState<BlogPost | null>(null);
  const [previewPost, setPreviewPost] = useState<BlogPost | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BlogPost | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "published" | "draft"
  >("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  // Toasts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((type: "success" | "error", text: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const stats = useMemo(() => {
    const published = blogs.filter((b) => b.status === "published").length;
    const drafts = blogs.filter((b) => b.status === "draft").length;
    const featured = blogs.filter((b) => b.featured).length;
    return { total: blogs.length, published, drafts, featured };
  }, [blogs]);

  const filteredBlogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return blogs.filter((post) => {
      const matchesStatus =
        statusFilter === "all" || post.status === statusFilter;
      const matchesCategory =
        categoryFilter === "all" || post.category === categoryFilter;
      const matchesQuery =
        !q ||
        post.title.toLowerCase().includes(q) ||
        post.slug.toLowerCase().includes(q) ||
        post.excerpt.toLowerCase().includes(q) ||
        post.author.toLowerCase().includes(q) ||
        post.tags.some((t) => t.toLowerCase().includes(q));
      return matchesStatus && matchesCategory && matchesQuery;
    });
  }, [blogs, searchQuery, statusFilter, categoryFilter]);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/admin/logout", { method: "POST" });
      router.refresh();
    } catch {
      notify("error", "Unable to sign out right now.");
      setLoggingOut(false);
    }
  };

  const handleCreateNew = () => {
    setEditingPost(null);
    setView("editor");
  };

  const handleEdit = (post: BlogPost) => {
    setEditingPost(post);
    setView("editor");
  };

  const handleSaved = (saved: BlogPost, isNew: boolean) => {
    setBlogs((prev) => {
      const next = isNew
        ? [saved, ...prev]
        : prev.map((p) => (p.id === saved.id ? saved : p));
      return next.sort((a, b) =>
        (b.publishDate || "").localeCompare(a.publishDate || "")
      );
    });
    setEditingPost(saved);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/blogs/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Failed to delete blog post.");
      }
      setBlogs((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      notify("success", `"${deleteTarget.title}" deleted and site revalidated.`);
      setDeleteTarget(null);
    } catch (err) {
      notify(
        "error",
        err instanceof Error ? err.message : "Unable to delete blog post."
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="min-h-screen bg-light-surface-container-low flex flex-col">
      {/* Clean Executive Admin Header */}
      <header className="sticky top-0 z-40 bg-light-surface border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-5 md:px-page-margin h-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setView("list")}
              className="flex items-center gap-3 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-light-primary rounded-sm"
            >
              <span className="w-9 h-9 rounded bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
                <span
                  className="material-symbols-outlined text-[20px]"
                  aria-hidden="true"
                >
                  account_balance
                </span>
              </span>
              <span className="flex flex-col">
                <span className="font-headline text-title-lg font-semibold tracking-tight leading-none text-light-on-surface">
                  FLEXEWEALTH
                </span>
                <span className="hidden sm:block font-label text-label-sm text-light-on-surface-variant tracking-wider uppercase leading-tight mt-0.5">
                  ADMIN CONSOLE
                </span>
              </span>
            </button>

            <span
              className="h-6 w-px bg-light-outline-variant hidden sm:block"
              aria-hidden="true"
            />

            {/* Active Section Indicator */}
            <nav aria-label="Admin navigation" className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setView("list")}
                className="inline-flex items-center gap-2 rounded-full bg-light-primary-container text-light-on-primary-container px-3.5 py-1.5 font-label text-label-md"
              >
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-light-primary" />
                <span>Blogs</span>
              </button>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <span
              title="Active persistence backend"
              className="hidden md:inline-flex items-center gap-1.5 rounded-full bg-light-surface-container-low border border-light-outline-variant px-3 py-1 font-mono text-label-sm text-light-on-surface-variant"
            >
              <span
                className="material-symbols-outlined text-[14px] text-light-primary"
                aria-hidden="true"
              >
                database
              </span>
              <span>{STORAGE_LABELS[storageMode]}</span>
            </span>

            <Link
              href="/blogs"
              target="_blank"
              className="hidden sm:inline-flex items-center gap-1.5 rounded border border-light-outline-variant bg-light-surface px-3.5 py-2 font-label text-label-md text-light-on-surface hover:border-light-primary hover:text-light-primary transition-colors duration-state-change"
            >
              <span
                className="material-symbols-outlined text-[16px]"
                aria-hidden="true"
              >
                open_in_new
              </span>
              <span>View Public Blogs</span>
            </Link>

            <span className="hidden lg:inline-block font-body text-body-sm text-light-on-surface-variant">
              Signed in as{" "}
              <strong className="font-semibold text-light-on-surface">
                {username}
              </strong>
            </span>

            <button
              type="button"
              disabled={loggingOut}
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded border border-light-outline-variant bg-light-surface px-3.5 py-2 font-label text-label-md text-light-on-surface hover:border-light-error hover:text-light-error transition-colors duration-state-change"
            >
              <span
                className="material-symbols-outlined text-[16px]"
                aria-hidden="true"
              >
                logout
              </span>
              <span>{loggingOut ? "Signing out..." : "Logout"}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-5 md:px-page-margin py-8 md:py-10">
        {view === "editor" ? (
          <BlogEditorView
            key={editingPost?.id ?? "new-post"}
            existingPost={editingPost}
            allPosts={blogs}
            onSaved={handleSaved}
            onCancel={() => setView("list")}
            onNotify={notify}
          />
        ) : (
          <div className="flex flex-col gap-8">
            {/* Top Header Row */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="flex flex-col gap-1.5">
                <p className="font-label text-label-md tracking-wider uppercase text-light-primary">
                  CONTENT MANAGEMENT
                </p>
                <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
                  Blogs Management
                </h1>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Create, edit, preview, and publish Flexewealth Journal articles
                  with instant live cache revalidation.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCreateNew}
                className="inline-flex items-center justify-center gap-2 rounded bg-light-primary text-light-on-primary px-5 py-3 font-label text-label-lg hover:bg-light-primary-hover transition-colors duration-state-change shrink-0 w-fit"
              >
                <span
                  className="material-symbols-outlined text-[18px]"
                  aria-hidden="true"
                >
                  add
                </span>
                <span>New Blog Post</span>
              </button>
            </div>

            {/* Summary Metrics */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: "Total Posts", value: stats.total },
                { label: "Published", value: stats.published, accent: true },
                { label: "Drafts", value: stats.drafts },
                { label: "Featured", value: stats.featured },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-md bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-1"
                >
                  <span className="font-label text-label-md text-light-on-surface-variant uppercase tracking-wider">
                    {stat.label}
                  </span>
                  <span
                    className={`font-headline text-headline-md tabular-nums ${
                      stat.accent
                        ? "text-light-primary"
                        : "text-light-on-surface"
                    }`}
                  >
                    {stat.value}
                  </span>
                </div>
              ))}
            </div>

            {/* Search & Filter Controls */}
            <div className="rounded-lg bg-light-surface border border-light-outline-variant p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="relative flex-1">
                <span
                  className="material-symbols-outlined text-[18px] text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                >
                  search
                </span>
                <input
                  id="admin-blog-search"
                  name="search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by title, slug, excerpt, author, or tag..."
                  className="w-full rounded border border-light-outline-variant bg-light-surface pl-9 pr-3.5 py-2 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <select
                  id="admin-status-filter"
                  name="statusFilter"
                  aria-label="Filter by status"
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(
                      e.target.value as "all" | "published" | "draft"
                    )
                  }
                  className="rounded border border-light-outline-variant bg-light-surface pl-3.5 pr-9 py-2 font-body text-body-sm text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                >
                  <option value="all">All Statuses</option>
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                </select>

                <select
                  id="admin-category-filter"
                  name="categoryFilter"
                  aria-label="Filter by category"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="rounded border border-light-outline-variant bg-light-surface pl-3.5 pr-9 py-2 font-body text-body-sm text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                >
                  <option value="all">All Categories</option>
                  {BLOG_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Blog List Table / Cards */}
            {filteredBlogs.length === 0 ? (
              <div className="rounded-lg bg-light-surface border border-light-outline-variant p-12 text-center flex flex-col items-center gap-3">
                <span
                  className="material-symbols-outlined text-[36px] text-light-on-surface-variant"
                  aria-hidden="true"
                >
                  article
                </span>
                <h2 className="font-headline text-headline-sm text-light-on-surface">
                  No blog posts match your filters
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant max-w-md">
                  Adjust your search or create a new Flexewealth Journal entry.
                </p>
                <div className="flex items-center gap-3 mt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setStatusFilter("all");
                      setCategoryFilter("all");
                    }}
                    className="rounded border border-light-outline-variant bg-light-surface px-4 py-2 font-label text-label-md text-light-on-surface hover:border-light-primary transition-colors duration-state-change"
                  >
                    Clear Filters
                  </button>
                  <button
                    type="button"
                    onClick={handleCreateNew}
                    className="rounded bg-light-primary text-light-on-primary px-4 py-2 font-label text-label-md hover:bg-light-primary-hover transition-colors duration-state-change"
                  >
                    + New Blog Post
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-lg bg-light-surface border border-light-outline-variant divide-y divide-light-outline-variant overflow-hidden">
                {filteredBlogs.map((post) => (
                  <article
                    key={post.id}
                    className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-5 hover:bg-light-surface-container-low/60 transition-colors duration-state-change"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4 min-w-0 flex-1">
                      {/* Cover Thumbnail */}
                      <div className="w-full sm:w-36 aspect-[16/10] rounded-md border border-light-outline-variant bg-light-surface-container-low overflow-hidden shrink-0 flex items-center justify-center">
                        {post.coverImage ? (
                          <img
                            src={post.coverImage}
                            alt={post.title}
                            width={320}
                            height={200}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span
                            className="material-symbols-outlined text-[24px] text-light-on-surface-variant"
                            aria-hidden="true"
                          >
                            image
                          </span>
                        )}
                      </div>

                      {/* Details */}
                      <div className="flex flex-col gap-2 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          {/* Status Badge */}
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-label text-label-md ${
                              post.status === "published"
                                ? "bg-light-primary-container text-light-on-primary-container"
                                : "bg-light-surface-container text-light-on-surface-variant"
                            }`}
                          >
                            <span
                              className={`inline-block w-1.5 h-1.5 rounded-full ${
                                post.status === "published"
                                  ? "bg-light-primary"
                                  : "bg-light-outline"
                              }`}
                            />
                            <span>
                              {post.status === "published"
                                ? "Published"
                                : "Draft"}
                            </span>
                          </span>

                          {/* Category */}
                          <span className="inline-flex items-center rounded-full bg-light-surface border border-light-outline-variant text-light-on-surface-variant px-2.5 py-0.5 font-label text-label-md">
                            {post.category}
                          </span>

                          {/* Featured Indicator */}
                          {post.featured && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-light-surface border border-light-primary text-light-primary px-2.5 py-0.5 font-label text-label-md">
                              <span
                                className="material-symbols-outlined text-[14px]"
                                aria-hidden="true"
                              >
                                star
                              </span>
                              <span>Featured</span>
                            </span>
                          )}
                        </div>

                        <h2 className="font-headline text-headline-sm text-light-on-surface truncate">
                          {post.title}
                        </h2>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                          <span>{formatPublishDate(post.publishDate)}</span>
                          <span>•</span>
                          <span>{post.readTime}</span>
                          <span>•</span>
                          <span className="truncate">/blogs/{post.slug}</span>
                        </div>
                      </div>
                    </div>

                    {/* Row Actions */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleEdit(post)}
                        className="inline-flex items-center gap-1.5 rounded border border-light-outline-variant bg-light-surface px-3.5 py-2 font-label text-label-md text-light-on-surface hover:border-light-primary hover:text-light-primary transition-colors duration-state-change"
                      >
                        <span
                          className="material-symbols-outlined text-[16px]"
                          aria-hidden="true"
                        >
                          edit
                        </span>
                        <span>Edit</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPreviewPost(post)}
                        className="inline-flex items-center gap-1.5 rounded border border-light-outline-variant bg-light-surface px-3.5 py-2 font-label text-label-md text-light-on-surface hover:border-light-primary hover:text-light-primary transition-colors duration-state-change"
                      >
                        <span
                          className="material-symbols-outlined text-[16px]"
                          aria-hidden="true"
                        >
                          visibility
                        </span>
                        <span>Preview</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setDeleteTarget(post)}
                        className="inline-flex items-center gap-1.5 rounded border border-light-outline-variant bg-light-surface px-3.5 py-2 font-label text-label-md text-light-error hover:bg-light-error-container hover:border-light-error/40 transition-colors duration-state-change"
                      >
                        <span
                          className="material-symbols-outlined text-[16px]"
                          aria-hidden="true"
                        >
                          delete
                        </span>
                        <span>Delete</span>
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Preview Modal */}
      {previewPost && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Preview: ${previewPost.title}`}
          className="fixed inset-0 z-50 bg-light-on-surface/50 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-5xl max-h-[90vh] rounded-lg bg-light-surface border border-light-outline-variant flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 bg-light-surface-container-low border-b border-light-outline-variant flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="inline-block w-2 h-2 rounded-full bg-light-primary shrink-0" />
                <span className="font-label text-label-md uppercase tracking-wider text-light-on-surface">
                  Article Preview
                </span>
                <span className="font-mono text-label-sm text-light-on-surface-variant truncate">
                  /blogs/{previewPost.slug}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {previewPost.status === "published" && (
                  <Link
                    href={`/blogs/${previewPost.slug}`}
                    target="_blank"
                    className="inline-flex items-center gap-1 rounded border border-light-outline-variant bg-light-surface px-3 py-1.5 font-label text-label-md text-light-primary hover:border-light-primary"
                  >
                    <span
                      className="material-symbols-outlined text-[16px]"
                      aria-hidden="true"
                    >
                      open_in_new
                    </span>
                    <span>Open Live Page</span>
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => setPreviewPost(null)}
                  aria-label="Close preview"
                  className="inline-flex items-center justify-center w-8 h-8 rounded border border-light-outline-variant bg-light-surface text-light-on-surface hover:bg-light-surface-container"
                >
                  <span
                    className="material-symbols-outlined text-[18px]"
                    aria-hidden="true"
                  >
                    close
                  </span>
                </button>
              </div>
            </div>
            <div className="overflow-y-auto flex-1">
              <BlogArticleView post={previewPost} isPreview />
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-dialog-title"
          className="fixed inset-0 z-50 bg-light-on-surface/50 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-lg bg-light-surface border border-light-outline-variant p-6 flex flex-col gap-5">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded bg-light-error-container text-light-error flex items-center justify-center shrink-0">
                <span
                  className="material-symbols-outlined text-[22px]"
                  aria-hidden="true"
                >
                  warning
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <h2
                  id="delete-dialog-title"
                  className="font-headline text-headline-sm text-light-on-surface"
                >
                  Delete Blog Post?
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  This will permanently remove{" "}
                  <strong className="font-semibold text-light-on-surface">
                    &ldquo;{deleteTarget.title}&rdquo;
                  </strong>{" "}
                  and immediately update the public Flexewealth Journal.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-light-outline-variant">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="rounded border border-light-outline-variant bg-light-surface px-4 py-2 font-label text-label-lg text-light-on-surface hover:bg-light-surface-container-low"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="inline-flex items-center gap-1.5 rounded bg-light-error text-light-on-error px-4 py-2 font-label text-label-lg hover:opacity-90 disabled:opacity-60 transition-opacity duration-state-change"
              >
                <span
                  className="material-symbols-outlined text-[18px]"
                  aria-hidden="true"
                >
                  delete
                </span>
                <span>{deleting ? "Deleting..." : "Confirm Delete"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notifications */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed top-24 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`pointer-events-auto rounded-md border px-4 py-3 shadow-ambient flex items-start gap-2.5 ${
                toast.type === "success"
                  ? "bg-light-surface border-light-primary text-light-on-surface"
                  : "bg-light-error-container border-light-error text-light-on-error-container"
              }`}
            >
              <span
                className={`material-symbols-outlined text-[18px] shrink-0 mt-0.5 ${
                  toast.type === "success"
                    ? "text-light-primary"
                    : "text-light-error"
                }`}
                aria-hidden="true"
              >
                {toast.type === "success" ? "check_circle" : "error"}
              </span>
              <p className="font-body text-body-sm flex-1">{toast.text}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
