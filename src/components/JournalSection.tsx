"use client";

import Link from "next/link";
import { useState } from "react";
import type { BlogPost } from "@/lib/blogs/types";

interface JournalSectionProps {
  posts: BlogPost[];
}

function stripHtmlSummary(html: string): string {
  const plain = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  if (plain.length <= 220) return plain;
  return `${plain.slice(0, 217).trimEnd()}...`;
}

export function JournalSection({ posts }: JournalSectionProps) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const togglePost = (id: string) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Prioritize featured published posts, then newest publishDate, up to 3 cards on Home
  const visiblePosts = [...posts]
    .sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      return (b.publishDate || "").localeCompare(a.publishDate || "");
    })
    .slice(0, 3);

  return (
    <section
      id="blog"
      className="bg-light-surface py-section-sm lg:py-section-lg"
    >
      <div className="max-w-7xl mx-auto px-5 md:px-page-margin">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="max-w-3xl flex flex-col gap-3">
            <p
              className="font-label text-label-md tracking-wider uppercase text-light-primary"
              data-design-text-token="label-md"
            >
              INSIGHTS &amp; PERSPECTIVES
            </p>
            <h2
              className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface text-balance"
              data-design-text-token="headline-lg"
            >
              Latest from the Flexewealth Journal.
            </h2>
            <p
              className="font-body text-body-lg text-light-on-surface-variant text-pretty"
              data-design-text-token="body-lg"
            >
              Practical notes on Gurugram commercial real estate, rental yields,
              and long-term portfolio care.
            </p>
          </div>
          {posts.length > 0 && (
            <Link
              href="/blogs"
              className="inline-flex items-center gap-1.5 font-label text-label-lg text-light-primary hover:text-light-primary-hover transition-colors duration-state-change shrink-0 w-fit"
            >
              <span>View all articles</span>
              <span
                className="material-symbols-outlined text-[18px]"
                aria-hidden="true"
              >
                arrow_forward
              </span>
            </Link>
          )}
        </div>

        {visiblePosts.length === 0 ? (
          <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-low p-10 text-center">
            <p className="font-body text-body-md text-light-on-surface-variant">
              New institutional market notes will appear here shortly.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {visiblePosts.map((post) => {
              const isOpen = !!expanded[post.id];
              const previewNote = stripHtmlSummary(post.content);
              return (
                <article
                  key={post.id}
                  data-component-id="card-action"
                  data-component-type="card"
                  data-component-variant="action"
                  className="rounded-lg bg-light-surface border border-light-outline-variant overflow-hidden flex flex-col justify-between h-full"
                >
                  <div>
                    <div className="bg-light-surface-container-low">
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
                      <h3
                        className="font-headline text-headline-sm text-light-on-surface text-balance"
                        data-design-text-token="headline-sm"
                      >
                        <Link
                          href={`/blogs/${post.slug}`}
                          className="hover:text-light-primary transition-colors duration-state-change"
                        >
                          {post.title}
                        </Link>
                      </h3>
                      <p
                        className="font-body text-body-md text-light-on-surface-variant text-pretty"
                        data-design-text-token="body-md"
                      >
                        {post.excerpt}
                      </p>
                      <div
                        id={`blog-detail-${post.id}`}
                        hidden={!isOpen}
                        className="flex flex-col gap-3 pt-2 border-t border-light-outline-variant"
                      >
                        <p
                          className="font-body text-body-sm text-light-on-surface-variant text-pretty"
                          data-design-text-token="body-sm"
                        >
                          {previewNote}
                        </p>
                        <Link
                          href={`/blogs/${post.slug}`}
                          className="inline-flex items-center gap-1 font-label text-label-md text-light-primary hover:text-light-primary-hover transition-colors duration-state-change w-fit"
                        >
                          <span>Read full article</span>
                          <span
                            className="material-symbols-outlined text-[16px]"
                            aria-hidden="true"
                          >
                            arrow_forward
                          </span>
                        </Link>
                      </div>
                    </div>
                  </div>
                  <div className="px-6 py-4 border-t border-light-outline-variant">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={`blog-detail-${post.id}`}
                      onClick={() => togglePost(post.id)}
                      className="mandate-read-more w-full min-h-[44px] flex items-center justify-between gap-1.5 py-2 font-label text-label-lg text-light-primary hover:text-light-primary-hover transition-colors duration-state-change"
                    >
                      <span
                        className="mandate-btn-label pointer-events-none"
                        data-design-text-token="label-lg"
                      >
                        {isOpen ? "Show less" : "Read more"}
                      </span>
                      <span
                        className={`material-symbols-outlined text-[18px] mandate-btn-icon pointer-events-none transition-transform duration-state-change ${
                          isOpen ? "rotate-180" : ""
                        }`}
                        aria-hidden="true"
                      >
                        expand_more
                      </span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
