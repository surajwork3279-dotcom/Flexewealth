"use client";

import { useMemo, useState } from "react";
import { BlogArticleView } from "@/components/BlogArticleView";
import {
  BLOG_CATEGORIES,
  createEmptyBlogDraft,
  estimateReadTime,
  slugify,
} from "@/lib/blogs/types";
import {
  type BlogPost,
  type BlogPostInput,
  type BlogStatus,
  type BlogTaxonomy,
  type MediaAsset,
  createDefaultSeoConfig,
} from "@/lib/cms/types";
import { extractBlogImagesForAudit } from "@/lib/seo/metadata";
import {
  buildAutoBlogBreadcrumbSchema,
  buildAutoBlogPostingSchema,
} from "@/lib/seo/schema-validator";
import { MediaPickerModal } from "./MediaPickerModal";
import { OnPageSeoEditor } from "./OnPageSeoEditor";
import { PageSchemaEditor } from "./PageSchemaEditor";
import { RevisionDrawer } from "./RevisionDrawer";
import { RichTextEditor } from "./RichTextEditor";
import type { NotifyFn } from "./admin-types";

interface BlogEditorViewProps {
  existingPost: BlogPost | null;
  allPosts: BlogPost[];
  taxonomies: BlogTaxonomy[];
  mediaAssets: MediaAsset[];
  onMediaAssetsChanged: (next: MediaAsset[]) => void;
  siteUrl: string;
  canEditAdvancedSeo: boolean;
  canEditSchema: boolean;
  canEditCustomCode: boolean;
  canRestoreRevisions: boolean;
  onSaved: (post: BlogPost, isNew: boolean) => void;
  onCancel: () => void;
  onNotify: NotifyFn;
}

function toBlogInput(post: BlogPost | null): BlogPostInput {
  if (!post) return createEmptyBlogDraft();
  return {
    title: post.title,
    slug: post.slug,
    status: post.status,
    featured: post.featured,
    coverImage: post.coverImage,
    featuredImageAlt: post.featuredImageAlt || post.title,
    featuredImageCaption: post.featuredImageCaption || "",
    excerpt: post.excerpt,
    author: post.author,
    authorRole: post.authorRole,
    category: post.category,
    categories:
      post.categories && post.categories.length > 0
        ? [...post.categories]
        : [post.category],
    tags: [...post.tags],
    readTime: post.readTime,
    publishDate: post.publishDate,
    publishedAt: post.publishedAt,
    scheduledAt: post.scheduledAt,
    metaTitle: post.metaTitle,
    metaDescription: post.metaDescription,
    seo: createDefaultSeoConfig(post.seo),
    schemas: [...(post.schemas || [])],
    autoBlogPostingSchema: post.autoBlogPostingSchema !== false,
    customHead: post.customHead || "",
    customFooter: post.customFooter || "",
    content: post.content,
    faqs: post.faqs.map((f) => ({ ...f })),
  };
}

function toDateTimeLocalValue(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function BlogEditorView({
  existingPost,
  allPosts,
  taxonomies,
  mediaAssets,
  onMediaAssetsChanged,
  siteUrl,
  canEditAdvancedSeo,
  canEditSchema,
  canEditCustomCode,
  canRestoreRevisions,
  onSaved,
  onCancel,
  onNotify,
}: BlogEditorViewProps) {
  const [draft, setDraft] = useState<BlogPostInput>(() =>
    toBlogInput(existingPost)
  );
  const [updatedDateOverride, setUpdatedDateOverride] = useState(
    existingPost?.updatedAt ? existingPost.updatedAt.slice(0, 10) : ""
  );
  const [slugTouched, setSlugTouched] = useState(Boolean(existingPost));
  const [tagsText, setTagsText] = useState(draft.tags.join(", "));
  const [tab, setTab] = useState<
    "content" | "seo" | "schema" | "preview" | "revisions"
  >("content");
  const [saving, setSaving] = useState(false);
  const [showMediaPicker, setShowMediaPicker] = useState(false);
  const [slugRedirectPrompt, setSlugRedirectPrompt] = useState<{
    oldSlug: string;
    newSlug: string;
    createRedirect: boolean;
    statusCode: 301 | 302;
  } | null>(null);

  const initialSnapshot = useMemo(
    () => JSON.stringify(toBlogInput(existingPost)),
    [existingPost]
  );
  const isDirty = JSON.stringify(draft) !== initialSnapshot;

  const availableCategories = useMemo(() => {
    const fromTax = taxonomies
      .filter((t) => t.kind === "category")
      .map((t) => t.name);
    return Array.from(new Set([...BLOG_CATEGORIES, ...fromTax]));
  }, [taxonomies]);

  const availableTags = useMemo(
    () => taxonomies.filter((t) => t.kind === "tag").map((t) => t.name),
    [taxonomies]
  );

  const slugConflict = useMemo(() => {
    if (!draft.slug) return false;
    return allPosts.some(
      (p) => p.slug === draft.slug && p.id !== existingPost?.id
    );
  }, [allPosts, draft.slug, existingPost?.id]);

  const executeSave = async (
    redirectOpts?: { enabled: boolean; statusCode: 301 | 302 }
  ) => {
    setSaving(true);
    try {
      const payload = {
        ...draft,
        metaTitle: draft.seo.metaTitle || draft.metaTitle,
        metaDescription: draft.seo.metaDescription || draft.metaDescription,
        ...(updatedDateOverride
          ? { updatedAt: `${updatedDateOverride}T12:00:00.000Z` }
          : {}),
        createRedirectOnSlugChange: redirectOpts,
      };
      const url = existingPost
        ? `/api/admin/blogs/${existingPost.id}`
        : "/api/admin/blogs";
      const method = existingPost ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        blog?: BlogPost;
        createdRedirect?: { sourcePath: string; targetUrl: string } | null;
        error?: string;
      };
      if (!res.ok || !data.blog) {
        throw new Error(data.error || "Failed to save blog post.");
      }
      onSaved(data.blog, !existingPost);
      setSlugRedirectPrompt(null);
      onNotify(
        "success",
        data.createdRedirect
          ? `Saved "${data.blog.title}" + created redirect ${data.createdRedirect.sourcePath} → ${data.createdRedirect.targetUrl}.`
          : `Saved "${data.blog.title}" (${data.blog.status}).`
      );
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Failed to save blog post."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSaveClick = () => {
    if (slugConflict) {
      onNotify("error", `Slug "${draft.slug}" is already used by another post.`);
      return;
    }
    if (
      existingPost &&
      existingPost.status === "published" &&
      draft.slug !== existingPost.slug
    ) {
      setSlugRedirectPrompt({
        oldSlug: `/blogs/${existingPost.slug}`,
        newSlug: `/blogs/${draft.slug}`,
        createRedirect: true,
        statusCode: 301,
      });
      return;
    }
    void executeSave();
  };

  const previewBlogObj: BlogPost = {
    id: existingPost?.id || "preview-draft",
    ...draft,
    createdAt: existingPost?.createdAt || new Date().toISOString(),
    updatedAt: updatedDateOverride
      ? `${updatedDateOverride}T12:00:00.000Z`
      : new Date().toISOString(),
  };

  const autoSchemaPreview = [
    ...(draft.autoBlogPostingSchema
      ? [buildAutoBlogPostingSchema(previewBlogObj, siteUrl)]
      : []),
    buildAutoBlogBreadcrumbSchema(previewBlogObj, siteUrl),
  ];

  return (
    <div className="flex flex-col gap-6 pb-24">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1 rounded border border-light-outline-variant bg-light-surface px-3 py-2 font-label text-label-md hover:border-light-primary"
          >
            <span className="material-symbols-outlined text-[16px]">
              arrow_back
            </span>
            <span>All Posts</span>
          </button>
          <div>
            <h1 className="font-headline text-headline-md text-light-on-surface">
              {existingPost ? existingPost.title : "New Blog Article"}
            </h1>
            <p className="font-mono text-label-sm text-light-on-surface-variant">
              /blogs/{draft.slug || "untitled"} · {draft.status}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {existingPost && (
            <a
              href={`/blogs/${existingPost.slug}?preview=1`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded border border-light-outline-variant bg-light-surface px-3.5 py-2 font-label text-label-md hover:border-light-primary hover:text-light-primary"
            >
              <span className="material-symbols-outlined text-[16px]">
                open_in_new
              </span>
              <span>Preview Post</span>
            </a>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={handleSaveClick}
            className="inline-flex items-center gap-1.5 rounded bg-light-primary hover:bg-light-primary-hover text-light-on-primary px-5 py-2 font-label text-label-md disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-[18px]">save</span>
            <span>{saving ? "Saving..." : "Save Article"}</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 border-b border-light-outline-variant">
        {[
          { id: "content", label: "Editorial Content" },
          { id: "seo", label: "SEO & Social" },
          { id: "schema", label: "Schema (BlogPosting)" },
          { id: "preview", label: "Live Preview" },
          ...(existingPost ? [{ id: "revisions", label: "Revisions" }] : []),
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`px-4 py-2.5 font-label text-label-md border-b-2 ${
              tab === t.id
                ? "border-light-primary text-light-primary"
                : "border-transparent text-light-on-surface-variant hover:text-light-on-surface"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "content" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Main Column */}
          <div className="lg:col-span-8 flex flex-col gap-5">
            <div className="rounded-lg bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-4">
              <div>
                <label className="block font-label text-label-md mb-1">
                  Blog Title *
                </label>
                <input
                  type="text"
                  value={draft.title}
                  onChange={(e) => {
                    const nextTitle = e.target.value;
                    setDraft((prev) => ({
                      ...prev,
                      title: nextTitle,
                      slug: slugTouched ? prev.slug : slugify(nextTitle),
                    }));
                  }}
                  placeholder="e.g. Institutional Yield Benchmarks Across Golf Course Road"
                  className="w-full rounded border border-light-outline-variant px-3.5 py-2.5 font-body text-body-md"
                />
              </div>

              <div>
                <label className="block font-label text-label-md mb-1">
                  URL Slug * (/blogs/...)
                </label>
                <input
                  type="text"
                  value={draft.slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setDraft({ ...draft, slug: slugify(e.target.value) });
                  }}
                  className={`w-full rounded border px-3.5 py-2 font-mono text-body-sm ${
                    slugConflict
                      ? "border-light-error"
                      : "border-light-outline-variant"
                  }`}
                />
                {slugConflict && (
                  <p className="mt-1 font-body text-body-sm text-light-error">
                    This slug is already used by another blog post.
                  </p>
                )}
              </div>

              <div>
                <label className="block font-label text-label-md mb-1">
                  Excerpt / Short Summary
                </label>
                <textarea
                  rows={2}
                  value={draft.excerpt}
                  onChange={(e) =>
                    setDraft({ ...draft, excerpt: e.target.value })
                  }
                  className="w-full rounded border border-light-outline-variant px-3.5 py-2 font-body text-body-sm"
                />
              </div>
            </div>

            <div className="rounded-lg bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-3">
              <label className="font-label text-label-md text-light-on-surface">
                Article Body (Rich Text)
              </label>
              <RichTextEditor
                value={draft.content}
                onChange={(html) =>
                  setDraft((prev) => ({
                    ...prev,
                    content: html,
                    readTime: estimateReadTime(html),
                  }))
                }
                onUploadMessage={onNotify}
              />
            </div>

            {/* Article FAQs */}
            <div className="rounded-lg bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h3 className="font-headline text-headline-sm">
                  Article FAQs (Auto-emits FAQPage Schema)
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      faqs: [...draft.faqs, { question: "", answer: "" }],
                    })
                  }
                  className="rounded border border-light-primary text-light-primary px-3 py-1 font-label text-label-sm"
                >
                  + Add FAQ
                </button>
              </div>
              {draft.faqs.map((faq, idx) => (
                <div
                  key={idx}
                  className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-3.5 flex flex-col gap-2"
                >
                  <div className="flex justify-between">
                    <span className="font-label text-label-sm">
                      FAQ #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          faqs: draft.faqs.filter((_, i) => i !== idx),
                        })
                      }
                      className="font-label text-label-sm text-light-error"
                    >
                      Remove
                    </button>
                  </div>
                  <input
                    type="text"
                    value={faq.question}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        faqs: draft.faqs.map((f, i) =>
                          i === idx ? { ...f, question: e.target.value } : f
                        ),
                      })
                    }
                    placeholder="Question"
                    className="rounded border border-light-outline-variant bg-light-surface px-2.5 py-1.5 font-body text-body-sm"
                  />
                  <textarea
                    rows={2}
                    value={faq.answer}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        faqs: draft.faqs.map((f, i) =>
                          i === idx ? { ...f, answer: e.target.value } : f
                        ),
                      })
                    }
                    placeholder="Answer"
                    className="rounded border border-light-outline-variant bg-light-surface px-2.5 py-1.5 font-body text-body-sm"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Right Sidebar Metadata */}
          <div className="lg:col-span-4 flex flex-col gap-5">
            {/* Publishing & Scheduling */}
            <div className="rounded-lg bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-3.5">
              <h3 className="font-headline text-headline-sm">
                Publishing &amp; Scheduling
              </h3>
              <div>
                <label className="block font-label text-label-md mb-1">
                  Status
                </label>
                <select
                  value={draft.status}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      status: e.target.value as BlogStatus,
                    })
                  }
                  className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published (Live)</option>
                  <option value="scheduled">Scheduled (Future Publish)</option>
                  <option value="unpublished">Unpublished</option>
                </select>
              </div>

              {draft.status === "scheduled" && (
                <div>
                  <label className="block font-label text-label-md mb-1">
                    Schedule Date &amp; Time (Local / IST)
                  </label>
                  <input
                    type="datetime-local"
                    value={toDateTimeLocalValue(draft.scheduledAt)}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        scheduledAt: e.target.value
                          ? new Date(e.target.value).toISOString()
                          : null,
                      })
                    }
                    className="w-full rounded border border-light-outline-variant px-3 py-2 font-mono text-body-sm"
                  />
                  <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">
                    Automatically goes live and enters /sitemap.xml once this
                    timestamp passes.
                  </p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-label text-label-md mb-1">
                    Publish Date
                  </label>
                  <input
                    type="date"
                    value={draft.publishDate}
                    onChange={(e) =>
                      setDraft({ ...draft, publishDate: e.target.value })
                    }
                    className="w-full rounded border border-light-outline-variant px-2.5 py-2 font-mono text-body-sm"
                  />
                </div>
                <div>
                  <label className="block font-label text-label-md mb-1">
                    Update Date
                  </label>
                  <input
                    type="date"
                    value={updatedDateOverride}
                    onChange={(e) => setUpdatedDateOverride(e.target.value)}
                    className="w-full rounded border border-light-outline-variant px-2.5 py-2 font-mono text-body-sm"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 font-body text-body-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.featured}
                  onChange={(e) =>
                    setDraft({ ...draft, featured: e.target.checked })
                  }
                  className="rounded border-light-outline text-light-primary"
                />
                <span>Featured Journal Article</span>
              </label>
            </div>

            {/* Featured Image + ALT + Caption */}
            <div className="rounded-lg bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h3 className="font-headline text-headline-sm">
                  Featured Image
                </h3>
                <button
                  type="button"
                  onClick={() => setShowMediaPicker(true)}
                  className="rounded border border-light-primary text-light-primary px-3 py-1 font-label text-label-sm hover:bg-light-primary-container"
                >
                  Media Library
                </button>
              </div>
              {draft.coverImage && (
                <img
                  src={draft.coverImage}
                  alt={draft.featuredImageAlt || draft.title}
                  className="w-full aspect-[16/9] object-cover rounded border border-light-outline-variant"
                />
              )}
              <input
                type="text"
                value={draft.coverImage}
                onChange={(e) =>
                  setDraft({ ...draft, coverImage: e.target.value })
                }
                placeholder="/uploads/..."
                className="rounded border border-light-outline-variant px-3 py-1.5 font-mono text-body-sm"
              />
              <div>
                <label className="block font-label text-label-sm mb-1">
                  Featured Image ALT Text *
                </label>
                <input
                  type="text"
                  value={draft.featuredImageAlt}
                  onChange={(e) =>
                    setDraft({ ...draft, featuredImageAlt: e.target.value })
                  }
                  placeholder="Describe the cover image for SEO & accessibility"
                  className="w-full rounded border border-light-outline-variant px-3 py-1.5 font-body text-body-sm"
                />
              </div>
              <div>
                <label className="block font-label text-label-sm mb-1">
                  Image Caption (Optional)
                </label>
                <input
                  type="text"
                  value={draft.featuredImageCaption}
                  onChange={(e) =>
                    setDraft({ ...draft, featuredImageCaption: e.target.value })
                  }
                  className="w-full rounded border border-light-outline-variant px-3 py-1.5 font-body text-body-sm"
                />
              </div>
            </div>

            {/* Author, Categories & Tags */}
            <div className="rounded-lg bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-3">
              <h3 className="font-headline text-headline-sm">
                Author &amp; Taxonomies
              </h3>
              <input
                type="text"
                value={draft.author}
                onChange={(e) => setDraft({ ...draft, author: e.target.value })}
                placeholder="Author Name"
                className="rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
              />
              <input
                type="text"
                value={draft.authorRole}
                onChange={(e) =>
                  setDraft({ ...draft, authorRole: e.target.value })
                }
                placeholder="Author Role"
                className="rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
              />
              <div>
                <label className="block font-label text-label-sm mb-1">
                  Primary Category
                </label>
                <select
                  value={draft.category}
                  onChange={(e) => {
                    const cat = e.target.value;
                    setDraft({
                      ...draft,
                      category: cat,
                      categories: Array.from(
                        new Set([cat, ...(draft.categories || [])])
                      ),
                    });
                  }}
                  className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
                >
                  {availableCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-label text-label-sm mb-1">
                  Tags (comma-separated)
                </label>
                <input
                  type="text"
                  value={tagsText}
                  onChange={(e) => {
                    setTagsText(e.target.value);
                    setDraft({
                      ...draft,
                      tags: e.target.value
                        .split(",")
                        .map((t) => t.trim())
                        .filter(Boolean),
                    });
                  }}
                  placeholder="Yield Strategy, Gurugram, Commercial Leasing"
                  className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
                />
                {availableTags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {availableTags.slice(0, 8).map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => {
                          if (draft.tags.includes(tag)) return;
                          const next = [...draft.tags, tag];
                          setDraft({ ...draft, tags: next });
                          setTagsText(next.join(", "));
                        }}
                        className="rounded-full bg-light-surface-container-low border border-light-outline-variant px-2 py-0.5 font-label text-label-sm hover:border-light-primary"
                      >
                        + {tag}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "seo" && (
        <OnPageSeoEditor
          seo={draft.seo}
          onChange={(seo) =>
            setDraft({
              ...draft,
              seo,
              metaTitle: seo.metaTitle,
              metaDescription: seo.metaDescription,
            })
          }
          slug={`/blogs/${draft.slug}`}
          pageTitle={draft.title || "Untitled Article"}
          siteUrl={siteUrl}
          canEditAdvancedSeo={canEditAdvancedSeo}
          canEditCustomCode={canEditCustomCode}
          customHead={draft.customHead}
          customFooter={draft.customFooter}
          onCustomCodeChange={({ customHead, customFooter }) =>
            setDraft({ ...draft, customHead, customFooter })
          }
          imageAuditItems={extractBlogImagesForAudit(previewBlogObj)}
          onImageAltChange={(key, nextAlt) => {
            if (key === "coverImage") {
              setDraft({ ...draft, featuredImageAlt: nextAlt });
            } else if (key === "seo.ogImage") {
              setDraft({ ...draft, seo: { ...draft.seo, ogImageAlt: nextAlt } });
            }
          }}
          mediaAssets={mediaAssets}
          onMediaAssetsChanged={onMediaAssetsChanged}
        />
      )}

      {tab === "schema" && (
        <div className="flex flex-col gap-4">
          <label className="rounded-lg bg-light-surface border border-light-outline-variant p-4 inline-flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              disabled={!canEditSchema}
              checked={draft.autoBlogPostingSchema}
              onChange={(e) =>
                setDraft({ ...draft, autoBlogPostingSchema: e.target.checked })
              }
              className="rounded border-light-outline text-light-primary"
            />
            <span className="font-body text-body-sm text-light-on-surface">
              Automatically emit valid <strong>BlogPosting</strong> &amp;{" "}
              <strong>BreadcrumbList</strong> JSON-LD (automatically yields if
              you add a manual override below).
            </span>
          </label>
          <PageSchemaEditor
            schemas={draft.schemas}
            onChange={(schemas) => setDraft({ ...draft, schemas })}
            canEdit={canEditSchema}
            siteUrl={siteUrl}
            pageTitle={draft.title || "Untitled Article"}
            pageSlug={`/blogs/${draft.slug}`}
            pageDescription={draft.seo.metaDescription || draft.excerpt}
            faqs={draft.faqs}
            autoSchemaPreview={autoSchemaPreview}
          />
        </div>
      )}

      {tab === "preview" && (
        <div className="rounded-lg border border-light-outline-variant overflow-hidden">
          <BlogArticleView post={previewBlogObj} isPreview />
        </div>
      )}

      {tab === "revisions" && existingPost && (
        <RevisionDrawer
          entityType="blog"
          entityId={existingPost.id}
          canRestore={canRestoreRevisions}
          onRestored={() => {
            void fetch(`/api/admin/blogs/${existingPost.id}`)
              .then((r) => r.json())
              .then((d: { blog?: BlogPost }) => {
                if (d.blog) {
                  setDraft(toBlogInput(d.blog));
                  onSaved(d.blog, false);
                }
              });
          }}
          onNotify={onNotify}
        />
      )}

      {isDirty && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-2xl rounded-lg bg-light-surface border border-light-primary shadow-ambient px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <span className="font-label text-label-md text-light-on-surface">
            Unsaved article edits
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => setDraft(toBlogInput(existingPost))}
              className="rounded border border-light-outline-variant px-3.5 py-2 font-label text-label-md"
            >
              Discard
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveClick}
              className="rounded bg-light-primary text-light-on-primary px-4 py-2 font-label text-label-md disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save & Sync"}
            </button>
          </div>
        </div>
      )}

      {/* Slug Change Redirect Prompt */}
      {slugRedirectPrompt && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-light-on-surface/50 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg rounded-lg bg-light-surface border border-light-outline-variant p-6 flex flex-col gap-4">
            <h2 className="font-headline text-headline-sm">
              Create Automatic 301 Redirect for Published Post?
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Redirect <code className="font-mono">{slugRedirectPrompt.oldSlug}</code>{" "}
              to <code className="font-mono text-light-primary">{slugRedirectPrompt.newSlug}</code>{" "}
              automatically so existing links &amp; search rankings stay intact.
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
              <span>Create automatic 301 redirect</span>
            </label>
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
                onClick={() =>
                  void executeSave({
                    enabled: slugRedirectPrompt.createRedirect,
                    statusCode: slugRedirectPrompt.statusCode,
                  })
                }
                className="rounded bg-light-primary text-light-on-primary px-4 py-2 font-label text-label-md"
              >
                Confirm &amp; Save
              </button>
            </div>
          </div>
        </div>
      )}

      <MediaPickerModal
        isOpen={showMediaPicker}
        onClose={() => setShowMediaPicker(false)}
        assets={mediaAssets}
        onAssetsChanged={onMediaAssetsChanged}
        title="Select Featured Cover Image"
        onSelect={(asset) =>
          setDraft({
            ...draft,
            coverImage: asset.url,
            featuredImageAlt:
              asset.altText || draft.featuredImageAlt || asset.title,
            featuredImageCaption:
              asset.caption || draft.featuredImageCaption,
            seo: {
              ...draft.seo,
              ogImage: draft.seo.ogImage || asset.url,
              ogImageAlt:
                draft.seo.ogImageAlt || asset.altText || asset.title,
            },
          })
        }
      />
    </div>
  );
}
