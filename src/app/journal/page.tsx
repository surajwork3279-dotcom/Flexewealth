import type { Metadata } from "next";
import Link from "next/link";
import { JOURNAL_POSTS } from "@/data/content";

export const metadata: Metadata = {
  title: "Flexwealth Journal — Insights & Perspectives | Gurgaon & Delhi NCR",
  description:
    "Practical notes on Gurgaon commercial real estate, rental yields, title due diligence, and long-term portfolio care from Flexwealth.",
};

export default function JournalIndexPage() {
  return (
    <main className="flex-1 bg-light-surface">
      <section className="bg-light-surface py-14 md:py-section-lg border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-5 md:px-page-margin">
          <div className="max-w-3xl flex flex-col gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 font-label text-label-md text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change w-fit mb-2"
            >
              <span
                className="material-symbols-outlined text-[16px]"
                aria-hidden="true"
              >
                arrow_back
              </span>
              <span>Back to Flexwealth Home</span>
            </Link>
            <p
              className="font-label text-label-md tracking-wider uppercase text-light-primary"
              data-design-text-token="label-md"
            >
              INSIGHTS &amp; PERSPECTIVES
            </p>
            <h1
              className="font-headline text-display-lg-mobile md:text-display-lg text-light-on-surface text-balance"
              data-design-text-token="display-lg"
            >
              The Flexwealth Journal.
            </h1>
            <p
              className="font-body text-body-lg text-light-on-surface-variant text-pretty"
              data-design-text-token="body-lg"
            >
              Practical institutional notes on Gurgaon commercial real estate,
              yield structuring, title compliance, and long-term asset
              stewardship.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-light-surface-container-low py-14 md:py-section-lg">
        <div className="max-w-7xl mx-auto px-5 md:px-page-margin">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {JOURNAL_POSTS.map((post) => (
              <article
                key={post.slug}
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
                    <h2
                      className="font-headline text-headline-sm text-light-on-surface text-balance"
                      data-design-text-token="headline-sm"
                    >
                      <Link
                        href={`/journal/${post.slug}`}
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
                <footer className="px-6 py-4 border-t border-light-outline-variant">
                  <Link
                    href={`/journal/${post.slug}`}
                    className="inline-flex items-center gap-1.5 font-label text-label-lg text-light-primary hover:text-light-primary-hover transition-colors duration-state-change"
                  >
                    <span data-design-text-token="label-lg">
                      Read full article
                    </span>
                    <span
                      className="material-symbols-outlined text-[18px]"
                      aria-hidden="true"
                    >
                      arrow_forward
                    </span>
                  </Link>
                </footer>
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
