"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  BLOG_CATEGORIES,
  type BlogPost,
  formatPublishDate,
} from "@/lib/blogs/types";

export function BlogsCatalogClient({ posts }: { posts: BlogPost[] }) {
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((post) => {
      const matchesCategory =
        selectedCategory === "All" || post.category === selectedCategory;
      const matchesQuery =
        !q ||
        post.title.toLowerCase().includes(q) ||
        post.excerpt.toLowerCase().includes(q) ||
        post.tags.some((t) => t.toLowerCase().includes(q));
      return matchesCategory && matchesQuery;
    });
  }, [posts, selectedCategory, searchQuery]);

  return (
    <section className="bg-light-surface-container-low py-section-sm lg:py-section-lg flex-1">
      <div className="max-w-7xl mx-auto px-5 md:px-page-margin flex flex-col gap-8">
        {/* Filter Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {["All", ...BLOG_CATEGORIES].map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-full px-3.5 py-1.5 font-label text-label-md border transition-colors duration-state-change ${
                    active
                      ? "bg-light-primary text-light-on-primary border-light-primary"
                      : "bg-light-surface text-light-on-surface-variant border-light-outline-variant hover:border-light-outline hover:text-light-on-surface"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
          <div className="relative w-full lg:w-72 shrink-0">
            <span
              className="material-symbols-outlined text-[18px] text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search articles..."
              className="w-full rounded border border-light-outline-variant bg-light-surface pl-9 pr-3.5 py-2 font-body text-body-sm text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            />
          </div>
        </div>

        {/* Articles Grid */}
        {filteredPosts.length === 0 ? (
          <div className="rounded-lg border border-light-outline-variant bg-light-surface p-12 text-center flex flex-col items-center gap-3">
            <span
              className="material-symbols-outlined text-[32px] text-light-on-surface-variant"
              aria-hidden="true"
            >
              article
            </span>
            <h2 className="font-headline text-headline-sm text-light-on-surface">
              No matching articles found
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant max-w-md">
              Try selecting another category or clearing your search query.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("All");
                setSearchQuery("");
              }}
              className="mt-1 rounded border border-light-outline-variant bg-light-surface px-4 py-2 font-label text-label-md text-light-primary hover:border-light-primary transition-colors duration-state-change"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {filteredPosts.map((post) => (
              <article
                key={post.id}
                className="rounded-lg bg-light-surface border border-light-outline-variant overflow-hidden flex flex-col justify-between h-full"
              >
                <div>
                  <div className="bg-light-surface-container-low relative">
                    {post.coverImage ? (
                      <img
                        src={post.coverImage}
                        alt={post.title}
                        width={1200}
                        height={750}
                        loading="lazy"
                        decoding="async"
                        className="w-full aspect-[16/10] object-cover"
                      />
                    ) : (
                      <div className="w-full aspect-[16/10] flex items-center justify-center text-light-on-surface-variant">
                        <span
                          className="material-symbols-outlined text-[36px]"
                          aria-hidden="true"
                        >
                          article
                        </span>
                      </div>
                    )}
                    {post.featured && (
                      <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-light-surface border border-light-primary text-light-primary px-2.5 py-0.5 font-label text-label-md">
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
                  <div className="p-6 flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="inline-flex items-center rounded-full bg-light-primary-container text-light-on-primary-container px-3 py-1 font-label text-label-md"
                        data-design-text-token="label-md"
                      >
                        {post.category}
                      </span>
                      <span
                        className="font-label text-label-md text-light-on-surface-variant tabular-nums"
                        data-design-text-token="label-md"
                      >
                        {post.readTime}
                      </span>
                    </div>
                    <h2
                      className="font-headline text-headline-sm text-light-on-surface text-balance"
                      data-design-text-token="headline-sm"
                    >
                      <Link
                        href={`/blogs/${post.slug}`}
                        className="hover:text-light-primary transition-colors duration-state-change"
                      >
                        {post.title}
                      </Link>
                    </h2>
                    <p
                      className="font-body text-body-md text-light-on-surface-variant text-pretty"
                      data-design-text-token="body-md"
                    >
                      {post.excerpt}
                    </p>
                  </div>
                </div>
                <div className="px-6 py-4 border-t border-light-outline-variant flex items-center justify-between gap-3">
                  <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                    {formatPublishDate(post.publishDate)}
                  </span>
                  <Link
                    href={`/blogs/${post.slug}`}
                    className="inline-flex items-center gap-1.5 font-label text-label-lg text-light-primary hover:text-light-primary-hover transition-colors duration-state-change"
                  >
                    <span data-design-text-token="label-lg">Read article</span>
                    <span
                      className="material-symbols-outlined text-[18px]"
                      aria-hidden="true"
                    >
                      arrow_forward
                    </span>
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
