"use client";

import Link from "next/link";
import { KeyboardEvent, useMemo, useState } from "react";
import { BlogArticleView } from "@/components/BlogArticleView";
import { CoverImageDropzone } from "./CoverImageDropzone";
import { RichTextEditor } from "./RichTextEditor";
import {
  BLOG_CATEGORIES,
  type BlogCategory,
  type BlogPost,
  type BlogPostInput,
  createEmptyBlogDraft,
  estimateReadTime,
  slugify,
} from "@/lib/blogs/types";

interface BlogEditorViewProps {
  existingPost: BlogPost | null;
  allPosts: BlogPost[];
  onSaved: (saved: BlogPost, isNew: boolean) => void;
  onCancel: () => void;
  onNotify: (type: "success" | "error", text: string) => void;
}

type EditorMode = "edit" | "split" | "preview";

function postToInput(post: BlogPost | null): BlogPostInput {
  if (!post) return createEmptyBlogDraft();
  return {
    title: post.title,
    slug: post.slug,
    status: post.status,
    featured: post.featured,
    coverImage: post.coverImage,
    excerpt: post.excerpt,
    author: post.author,
    authorRole: post.authorRole,
    category: post.category,
    tags: [...post.tags],
    readTime: post.readTime,
    publishDate: post.publishDate,
    metaTitle: post.metaTitle,
    metaDescription: post.metaDescription,
    content: post.content,
    faqs: post.faqs.map((f) => ({ ...f })),
  };
}

export function BlogEditorView({
  existingPost,
  allPosts,
  onSaved,
  onCancel,
  onNotify,
}: BlogEditorViewProps) {
  const initialSnapshot = useMemo(
    () => postToInput(existingPost),
    [existingPost]
  );

  const [form, setForm] = useState<BlogPostInput>(initialSnapshot);
  const [savedSnapshot, setSavedSnapshot] =
    useState<BlogPostInput>(initialSnapshot);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(
    Boolean(existingPost)
  );
  const [mode, setMode] = useState<EditorMode>("edit");
  const [tagDraft, setTagDraft] = useState("");
  const [saving, setSaving] = useState(false);

  const isDirty = useMemo(
    () => JSON.stringify(form) !== JSON.stringify(savedSnapshot),
    [form, savedSnapshot]
  );

  const slugConflict = useMemo(() => {
    const clean = slugify(form.slug);
    if (!clean) return false;
    return allPosts.some(
      (p) => p.slug === clean && p.id !== existingPost?.id
    );
  }, [allPosts, existingPost?.id, form.slug]);

  const updateField = <K extends keyof BlogPostInput>(
    key: K,
    value: BlogPostInput[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleTitleChange = (nextTitle: string) => {
    setForm((prev) => ({
      ...prev,
      title: nextTitle,
      slug: slugManuallyEdited ? prev.slug : slugify(nextTitle),
    }));
  };

  const handleSlugChange = (nextSlug: string) => {
    setSlugManuallyEdited(true);
    updateField("slug", slugify(nextSlug));
  };

  const addTagsFromString = (raw: string) => {
    const pieces = raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (pieces.length === 0) return;
    setForm((prev) => ({
      ...prev,
      tags: Array.from(new Set([...prev.tags, ...pieces])),
    }));
    setTagDraft("");
  };

  const handleTagKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addTagsFromString(tagDraft);
    }
  };

  const removeTag = (tagToRemove: string) => {
    updateField(
      "tags",
      form.tags.filter((t) => t !== tagToRemove)
    );
  };

  const addFaq = () => {
    updateField("faqs", [...form.faqs, { question: "", answer: "" }]);
  };

  const updateFaq = (
    index: number,
    field: "question" | "answer",
    value: string
  ) => {
    const next = form.faqs.map((item, idx) =>
      idx === index ? { ...item, [field]: value } : item
    );
    updateField("faqs", next);
  };

  const removeFaq = (index: number) => {
    updateField(
      "faqs",
      form.faqs.filter((_, idx) => idx !== index)
    );
  };

  const handleDiscard = () => {
    setForm(savedSnapshot);
    setTagDraft("");
    onNotify("success", "Unsaved changes discarded.");
  };

  const handleSave = async (overrideStatus?: "draft" | "published") => {
    const payload: BlogPostInput = {
      ...form,
      status: overrideStatus ?? form.status,
      slug: slugify(form.slug || form.title),
    };

    if (!payload.title.trim()) {
      onNotify("error", "Please enter a blog title before saving.");
      return;
    }
    if (!payload.slug) {
      onNotify("error", "Please provide a valid URL slug.");
      return;
    }
    if (slugConflict) {
      onNotify(
        "error",
        `The URL slug "${payload.slug}" is already used by another post.`
      );
      return;
    }

    setSaving(true);
    try {
      const isNew = !existingPost;
      const endpoint = isNew
        ? "/api/admin/blogs"
        : `/api/admin/blogs/${existingPost.id}`;
      const method = isNew ? "POST" : "PUT";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as { blog?: BlogPost; error?: string };
      if (!res.ok || !data.blog) {
        throw new Error(data.error || "Unable to save blog post.");
      }

      const persistedInput = postToInput(data.blog);
      setForm(persistedInput);
      setSavedSnapshot(persistedInput);
      setSlugManuallyEdited(true);
      onSaved(data.blog, isNew);
      onNotify(
        "success",
        data.blog.status === "published"
          ? "Saved & published live — public pages revalidated."
          : "Draft saved successfully."
      );
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Failed to save changes."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 pb-28">
      {/* Editor Sub-Header */}
      <div className="rounded-lg bg-light-surface border border-light-outline-variant p-4 md:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 rounded border border-light-outline-variant bg-light-surface px-3 py-2 font-label text-label-md text-light-on-surface hover:border-light-primary hover:text-light-primary transition-colors duration-state-change"
          >
            <span
              className="material-symbols-outlined text-[16px]"
              aria-hidden="true"
            >
              arrow_back
            </span>
            <span>All Blogs</span>
          </button>
          <div className="flex flex-col">
            <h1 className="font-headline text-headline-sm text-light-on-surface">
              {existingPost ? "Edit Blog Post" : "New Blog Post"}
            </h1>
            <span className="font-mono text-label-sm text-light-on-surface-variant">
              /blogs/{form.slug || "untitled"}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Mode Switcher */}
          <div
            role="tablist"
            aria-label="Editor view mode"
            className="inline-flex rounded border border-light-outline-variant bg-light-surface-container-low p-1"
          >
            {(
              [
                { id: "edit", label: "Edit", icon: "edit_note" },
                { id: "split", label: "Split", icon: "vertical_split" },
                { id: "preview", label: "Live Preview", icon: "visibility" },
              ] as const
            ).map((tab) => {
              const active = mode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setMode(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 font-label text-label-md transition-colors duration-state-change ${
                    active
                      ? "bg-light-surface text-light-primary border border-light-outline-variant"
                      : "text-light-on-surface-variant hover:text-light-on-surface border border-transparent"
                  } ${tab.id === "split" ? "hidden xl:inline-flex" : ""}`}
                >
                  <span
                    className="material-symbols-outlined text-[16px]"
                    aria-hidden="true"
                  >
                    {tab.icon}
                  </span>
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {existingPost?.status === "published" && (
            <Link
              href={`/blogs/${existingPost.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded border border-light-outline-variant bg-light-surface px-3 py-2 font-label text-label-md text-light-on-surface hover:border-light-primary hover:text-light-primary transition-colors duration-state-change"
            >
              <span
                className="material-symbols-outlined text-[16px]"
                aria-hidden="true"
              >
                open_in_new
              </span>
              <span>View Live</span>
            </Link>
          )}
        </div>
      </div>

      {/* Main Workspace Grid */}
      <div
        className={`grid gap-6 items-start ${
          mode === "split" ? "grid-cols-1 xl:grid-cols-12" : "grid-cols-1"
        }`}
      >
        {/* Editor Pane */}
        {mode !== "preview" && (
          <div
            className={`flex flex-col gap-6 ${
              mode === "split" ? "xl:col-span-6" : ""
            }`}
          >
            {/* Card 1: Title, Slug & Visibility */}
            <section className="rounded-lg bg-light-surface border border-light-outline-variant p-6 flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-light-outline-variant pb-4">
                <h2 className="font-title text-title-lg text-light-on-surface">
                  Title, Slug &amp; Visibility
                </h2>
                <div className="flex items-center gap-3">
                  {/* Status Toggle */}
                  <div className="inline-flex rounded border border-light-outline-variant bg-light-surface-container-low p-0.5">
                    <button
                      type="button"
                      onClick={() => updateField("status", "draft")}
                      className={`rounded px-3 py-1 font-label text-label-md transition-colors duration-state-change ${
                        form.status === "draft"
                          ? "bg-light-surface text-light-on-surface border border-light-outline-variant"
                          : "text-light-on-surface-variant border border-transparent"
                      }`}
                    >
                      Draft
                    </button>
                    <button
                      type="button"
                      onClick={() => updateField("status", "published")}
                      className={`rounded px-3 py-1 font-label text-label-md transition-colors duration-state-change ${
                        form.status === "published"
                          ? "bg-light-primary text-light-on-primary border border-light-primary"
                          : "text-light-on-surface-variant border border-transparent"
                      }`}
                    >
                      Published
                    </button>
                  </div>

                  {/* Featured Toggle */}
                  <button
                    type="button"
                    role="switch"
                    aria-checked={form.featured}
                    onClick={() => updateField("featured", !form.featured)}
                    className={`inline-flex items-center gap-1.5 rounded border px-3 py-1.5 font-label text-label-md transition-colors duration-state-change ${
                      form.featured
                        ? "bg-light-primary-container border-light-primary text-light-on-primary-container"
                        : "bg-light-surface border-light-outline-variant text-light-on-surface-variant hover:border-light-outline"
                    }`}
                  >
                    <span
                      className="material-symbols-outlined text-[16px]"
                      aria-hidden="true"
                    >
                      star
                    </span>
                    <span>Featured</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-4">
                <div>
                  <label
                    htmlFor="blog-title"
                    className="block font-label text-label-md text-light-on-surface mb-1.5"
                  >
                    Post Title <span className="text-light-error">*</span>
                  </label>
                  <input
                    id="blog-title"
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => handleTitleChange(e.target.value)}
                    placeholder="e.g., Grade-A Commercial Leasing Outlook for Golf Course Road"
                    className="w-full rounded border border-light-outline-variant bg-light-surface px-3.5 py-2.5 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label
                      htmlFor="blog-slug"
                      className="block font-label text-label-md text-light-on-surface"
                    >
                      URL Slug <span className="text-light-error">*</span>
                    </label>
                    {slugManuallyEdited && form.title && (
                      <button
                        type="button"
                        onClick={() => {
                          setSlugManuallyEdited(false);
                          updateField("slug", slugify(form.title));
                        }}
                        className="font-label text-label-md text-light-primary hover:text-light-primary-hover"
                      >
                        Regenerate from title
                      </button>
                    )}
                  </div>
                  <div className="flex items-center rounded border border-light-outline-variant bg-light-surface focus-within:border-light-primary focus-within:ring-1 focus-within:ring-light-primary overflow-hidden">
                    <span className="bg-light-surface-container-low border-r border-light-outline-variant px-3 py-2.5 font-mono text-label-sm text-light-on-surface-variant select-none">
                      /blogs/
                    </span>
                    <input
                      id="blog-slug"
                      type="text"
                      value={form.slug}
                      onChange={(e) => handleSlugChange(e.target.value)}
                      placeholder="grade-a-commercial-leasing-outlook"
                      className="w-full border-0 bg-transparent px-3 py-2.5 font-mono text-body-sm text-light-on-surface focus:ring-0"
                    />
                  </div>
                  {slugConflict ? (
                    <p className="mt-1.5 font-body text-body-sm text-light-error">
                      This slug is already assigned to another blog post. Please
                      choose a unique URL slug.
                    </p>
                  ) : (
                    form.slug && (
                      <p className="mt-1.5 font-body text-body-sm text-light-on-surface-variant">
                        URL slug is unique and valid.
                      </p>
                    )
                  )}
                </div>
              </div>
            </section>

            {/* Card 2: Cover Image */}
            <section className="rounded-lg bg-light-surface border border-light-outline-variant p-6 flex flex-col gap-4">
              <div className="border-b border-light-outline-variant pb-3">
                <h2 className="font-title text-title-lg text-light-on-surface">
                  Cover Image
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Displayed on the Flexewealth Journal grid and the top of the
                  article page.
                </p>
              </div>
              <CoverImageDropzone
                value={form.coverImage}
                onChange={(url) => updateField("coverImage", url)}
                onUploadMessage={onNotify}
              />
            </section>

            {/* Card 3: Metadata */}
            <section className="rounded-lg bg-light-surface border border-light-outline-variant p-6 flex flex-col gap-4">
              <div className="border-b border-light-outline-variant pb-3">
                <h2 className="font-title text-title-lg text-light-on-surface">
                  Article Metadata
                </h2>
              </div>

              <div>
                <label
                  htmlFor="blog-excerpt"
                  className="block font-label text-label-md text-light-on-surface mb-1.5"
                >
                  Excerpt / Short Summary
                </label>
                <textarea
                  id="blog-excerpt"
                  rows={3}
                  value={form.excerpt}
                  onChange={(e) => updateField("excerpt", e.target.value)}
                  placeholder="Concise 1–2 sentence executive summary displayed on cards and article header."
                  className="w-full rounded border border-light-outline-variant bg-light-surface px-3.5 py-2.5 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="blog-category"
                    className="block font-label text-label-md text-light-on-surface mb-1.5"
                  >
                    Category
                  </label>
                  <select
                    id="blog-category"
                    value={form.category}
                    onChange={(e) =>
                      updateField("category", e.target.value as BlogCategory)
                    }
                    className="w-full rounded border border-light-outline-variant bg-light-surface px-3.5 py-2.5 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                  >
                    {BLOG_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="blog-author"
                    className="block font-label text-label-md text-light-on-surface mb-1.5"
                  >
                    Author Name
                  </label>
                  <input
                    id="blog-author"
                    type="text"
                    value={form.author}
                    onChange={(e) => updateField("author", e.target.value)}
                    placeholder="Suraj Sharma"
                    className="w-full rounded border border-light-outline-variant bg-light-surface px-3.5 py-2.5 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="blog-publish-date"
                    className="block font-label text-label-md text-light-on-surface mb-1.5"
                  >
                    Publish Date
                  </label>
                  <input
                    id="blog-publish-date"
                    type="date"
                    value={form.publishDate}
                    onChange={(e) => updateField("publishDate", e.target.value)}
                    className="w-full rounded border border-light-outline-variant bg-light-surface px-3.5 py-2.5 font-body text-body-md text-light-on-surface tabular-nums focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label
                      htmlFor="blog-read-time"
                      className="block font-label text-label-md text-light-on-surface"
                    >
                      Read Time
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        updateField("readTime", estimateReadTime(form.content))
                      }
                      className="font-label text-label-md text-light-primary hover:text-light-primary-hover"
                    >
                      Auto-estimate
                    </button>
                  </div>
                  <input
                    id="blog-read-time"
                    type="text"
                    value={form.readTime}
                    onChange={(e) => updateField("readTime", e.target.value)}
                    placeholder="5 min read"
                    className="w-full rounded border border-light-outline-variant bg-light-surface px-3.5 py-2.5 font-body text-body-md text-light-on-surface tabular-nums focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                  />
                </div>
              </div>

              {/* Tags */}
              <div>
                <label
                  htmlFor="blog-tags"
                  className="block font-label text-label-md text-light-on-surface mb-1.5"
                >
                  Tags
                </label>
                <div className="flex gap-2">
                  <input
                    id="blog-tags"
                    type="text"
                    value={tagDraft}
                    onChange={(e) => setTagDraft(e.target.value)}
                    onKeyDown={handleTagKeyDown}
                    placeholder="Type a tag and press Enter (e.g., Gurugram, Commercial Yield)"
                    className="w-full rounded border border-light-outline-variant bg-light-surface px-3.5 py-2 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                  />
                  <button
                    type="button"
                    onClick={() => addTagsFromString(tagDraft)}
                    className="rounded border border-light-outline-variant bg-light-surface-container-low px-4 py-2 font-label text-label-md text-light-on-surface hover:border-light-primary hover:text-light-primary transition-colors duration-state-change shrink-0"
                  >
                    Add
                  </button>
                </div>
                {form.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2.5">
                    {form.tags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 rounded-full bg-light-primary-container text-light-on-primary-container px-3 py-1 font-label text-label-md"
                      >
                        <span>{tag}</span>
                        <button
                          type="button"
                          aria-label={`Remove tag ${tag}`}
                          onClick={() => removeTag(tag)}
                          className="inline-flex items-center justify-center hover:text-light-primary-hover"
                        >
                          <span
                            className="material-symbols-outlined text-[14px]"
                            aria-hidden="true"
                          >
                            close
                          </span>
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* Card 4: Rich Content Editor */}
            <section className="rounded-lg bg-light-surface border border-light-outline-variant p-6 flex flex-col gap-4">
              <div className="border-b border-light-outline-variant pb-3">
                <h2 className="font-title text-title-lg text-light-on-surface">
                  Article Content
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Supports H2/H3 headings, bold/italic, lists, comparison
                  tables, blockquotes, and drag-and-drop WebP images.
                </p>
              </div>
              <RichTextEditor
                value={form.content}
                onChange={(html) => updateField("content", html)}
                onUploadMessage={onNotify}
              />
            </section>

            {/* Card 5: Structured FAQs */}
            <section className="rounded-lg bg-light-surface border border-light-outline-variant p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-3 border-b border-light-outline-variant pb-3">
                <div>
                  <h2 className="font-title text-title-lg text-light-on-surface">
                    Article FAQs
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Rendered as an executive accordion at the bottom of the
                    article.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addFaq}
                  className="inline-flex items-center gap-1.5 rounded border border-light-outline-variant bg-light-surface px-3 py-1.5 font-label text-label-md text-light-primary hover:border-light-primary transition-colors duration-state-change shrink-0"
                >
                  <span
                    className="material-symbols-outlined text-[16px]"
                    aria-hidden="true"
                  >
                    add
                  </span>
                  <span>Add FAQ</span>
                </button>
              </div>

              {form.faqs.length === 0 ? (
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  No FAQs added yet. Click &ldquo;Add FAQ&rdquo; to include
                  structured Q&amp;As.
                </p>
              ) : (
                <div className="flex flex-col gap-4">
                  {form.faqs.map((faq, idx) => (
                    <div
                      key={idx}
                      className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-4 flex flex-col gap-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-label-sm text-light-primary uppercase">
                          FAQ {idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeFaq(idx)}
                          className="inline-flex items-center gap-1 font-label text-label-md text-light-error hover:underline"
                        >
                          <span
                            className="material-symbols-outlined text-[16px]"
                            aria-hidden="true"
                          >
                            delete
                          </span>
                          <span>Remove</span>
                        </button>
                      </div>
                      <input
                        type="text"
                        value={faq.question}
                        onChange={(e) =>
                          updateFaq(idx, "question", e.target.value)
                        }
                        placeholder="Question"
                        className="w-full rounded border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                      />
                      <textarea
                        rows={2}
                        value={faq.answer}
                        onChange={(e) =>
                          updateFaq(idx, "answer", e.target.value)
                        }
                        placeholder="Answer"
                        className="w-full rounded border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                      />
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Card 6: SEO Fields */}
            <section className="rounded-lg bg-light-surface border border-light-outline-variant p-6 flex flex-col gap-4">
              <div className="border-b border-light-outline-variant pb-3">
                <h2 className="font-title text-title-lg text-light-on-surface">
                  SEO Settings (Optional)
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Leave blank to automatically inherit the post title and
                  excerpt.
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="blog-meta-title"
                    className="font-label text-label-md text-light-on-surface"
                  >
                    Meta Title
                  </label>
                  <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                    {(form.metaTitle || form.title).length} chars
                  </span>
                </div>
                <input
                  id="blog-meta-title"
                  type="text"
                  value={form.metaTitle}
                  onChange={(e) => updateField("metaTitle", e.target.value)}
                  placeholder={form.title || "Custom SEO title"}
                  className="w-full rounded border border-light-outline-variant bg-light-surface px-3.5 py-2.5 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="blog-meta-description"
                    className="font-label text-label-md text-light-on-surface"
                  >
                    Meta Description
                  </label>
                  <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                    {(form.metaDescription || form.excerpt).length} chars
                  </span>
                </div>
                <textarea
                  id="blog-meta-description"
                  rows={2}
                  value={form.metaDescription}
                  onChange={(e) =>
                    updateField("metaDescription", e.target.value)
                  }
                  placeholder={
                    form.excerpt || "Concise search engine meta description"
                  }
                  className="w-full rounded border border-light-outline-variant bg-light-surface px-3.5 py-2.5 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                />
              </div>
            </section>
          </div>
        )}

        {/* Live Preview Pane (1:1 match with /blogs/[slug]) */}
        {mode !== "edit" && (
          <div
            className={`rounded-lg border border-light-outline-variant bg-light-surface overflow-hidden ${
              mode === "split" ? "xl:col-span-6 xl:sticky xl:top-24" : ""
            }`}
          >
            <div className="bg-light-surface-container-low border-b border-light-outline-variant px-5 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="inline-block w-2 h-2 rounded-full bg-light-primary" />
                <span className="font-label text-label-md uppercase tracking-wider text-light-on-surface">
                  Live Public Preview
                </span>
              </div>
              <span className="font-mono text-label-sm text-light-on-surface-variant">
                /blogs/{form.slug || "untitled"}
              </span>
            </div>
            <div
              className={
                mode === "split" ? "max-h-[calc(100vh-11rem)] overflow-y-auto" : ""
              }
            >
              <BlogArticleView post={form} isPreview />
            </div>
          </div>
        )}
      </div>

      {/* Floating Sticky Save Bar when unsaved changes exist */}
      {isDirty && (
        <div
          role="region"
          aria-label="Unsaved changes"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-4xl rounded-lg bg-light-surface border border-light-primary shadow-ambient px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-light-primary shrink-0" />
            <div className="flex flex-col">
              <span className="font-label text-label-lg text-light-on-surface">
                You have unsaved changes
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant">
                {form.status === "published"
                  ? "Saving will immediately sync /, /blogs, and /blogs/[slug]."
                  : "Status is currently set to Draft."}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={saving}
              onClick={handleDiscard}
              className="rounded border border-light-outline-variant bg-light-surface px-4 py-2 font-label text-label-lg text-light-on-surface hover:bg-light-surface-container-low disabled:opacity-50 transition-colors duration-state-change"
            >
              Discard Changes
            </button>
            {form.status === "draft" && (
              <button
                type="button"
                disabled={saving || slugConflict}
                onClick={() => void handleSave("draft")}
                className="rounded border border-light-primary bg-light-primary-container px-4 py-2 font-label text-label-lg text-light-on-primary-container hover:bg-light-surface disabled:opacity-50 transition-colors duration-state-change"
              >
                Save Draft
              </button>
            )}
            <button
              type="button"
              disabled={saving || slugConflict}
              onClick={() => void handleSave("published")}
              className="inline-flex items-center gap-2 rounded bg-light-primary text-light-on-primary px-5 py-2 font-label text-label-lg hover:bg-light-primary-hover disabled:opacity-50 transition-colors duration-state-change"
            >
              <span
                className={`material-symbols-outlined text-[18px] ${
                  saving ? "animate-spin" : ""
                }`}
                aria-hidden="true"
              >
                {saving ? "progress_activity" : "publish"}
              </span>
              <span>
                {saving ? "Saving..." : "Save & Publish Changes"}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
