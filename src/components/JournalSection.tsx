"use client";

import Link from "next/link";
import { useState } from "react";
import { JOURNAL_POSTS } from "@/data/content";

export function JournalSection() {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const togglePost = (id: string) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section
      id="blog"
      className="bg-light-surface py-16 md:py-section-lg border-t border-light-outline-variant"
    >
      <div className="max-w-7xl mx-auto px-5 md:px-page-margin">
        <div className="max-w-3xl mb-12 flex flex-col gap-3">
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
            Latest from the Flexwealth Journal.
          </h2>
          <p
            className="font-body text-body-lg text-light-on-surface-variant text-pretty"
            data-design-text-token="body-lg"
          >
            Practical notes on Gurgaon commercial real estate, rental yields,
            and long-term portfolio care.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {JOURNAL_POSTS.map((post) => {
            const isOpen = !!expanded[post.id];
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
                    <img
                      src={post.image}
                      alt={post.alt}
                      className="w-full aspect-[16/10] object-cover"
                    />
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
                        href={`/journal/${post.slug}`}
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
                      id={post.id}
                      hidden={!isOpen}
                      className="flex flex-col gap-3 pt-2 border-t border-light-outline-variant"
                    >
                      <p
                        className="font-body text-body-sm text-light-on-surface-variant text-pretty"
                        data-design-text-token="body-sm"
                      >
                        {post.expandedNote}
                      </p>
                      <Link
                        href={`/journal/${post.slug}`}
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
                <footer className="px-6 py-4 border-t border-light-outline-variant">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={post.id}
                    onClick={() => togglePost(post.id)}
                    className="mandate-read-more inline-flex items-center gap-1.5 font-label text-label-lg text-light-primary hover:text-light-primary-hover transition-colors duration-state-change"
                  >
                    <span
                      className="mandate-btn-label"
                      data-design-text-token="label-lg"
                    >
                      {isOpen ? "Show less" : "Read more"}
                    </span>
                    <span
                      className={`material-symbols-outlined text-[18px] mandate-btn-icon transition-transform duration-state-change ${
                        isOpen ? "rotate-180" : ""
                      }`}
                      aria-hidden="true"
                    >
                      expand_more
                    </span>
                  </button>
                </footer>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
