import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JOURNAL_POSTS } from "@/data/content";

interface JournalArticlePageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return JOURNAL_POSTS.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: JournalArticlePageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = JOURNAL_POSTS.find((p) => p.slug === slug);
  if (!post) {
    return { title: "Article Not Found — Flexwealth Journal" };
  }
  return {
    title: `${post.title} — Flexwealth Journal`,
    description: post.excerpt,
  };
}

export default async function JournalArticlePage({
  params,
}: JournalArticlePageProps) {
  const { slug } = await params;
  const post = JOURNAL_POSTS.find((p) => p.slug === slug);

  if (!post) {
    notFound();
  }

  const relatedPosts = JOURNAL_POSTS.filter((p) => p.slug !== post.slug);

  return (
    <main className="flex-1 bg-light-surface">
      <article>
        {/* Header Band */}
        <header className="bg-light-surface py-12 md:py-16 border-b border-light-outline-variant">
          <div className="max-w-4xl mx-auto px-5 md:px-page-margin flex flex-col gap-5">
            <Link
              href="/#blog"
              className="inline-flex items-center gap-1.5 font-label text-label-md text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change w-fit"
            >
              <span
                className="material-symbols-outlined text-[16px]"
                aria-hidden="true"
              >
                arrow_back
              </span>
              <span>Back to Flexwealth Journal</span>
            </Link>

            <div className="flex flex-wrap items-center gap-3">
              <span
                className="inline-flex items-center rounded-full bg-light-primary-container text-light-on-primary-container px-3 py-1 font-label text-label-md"
                data-design-text-token="label-md"
              >
                {post.category}
              </span>
              <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                {post.publishedDate} • {post.readTime}
              </span>
            </div>

            <h1
              className="font-headline text-display-lg-mobile md:text-headline-lg text-light-on-surface text-balance"
              data-design-text-token="headline-lg"
            >
              {post.title}
            </h1>

            <p
              className="font-body text-body-lg text-light-on-surface-variant text-pretty"
              data-design-text-token="body-lg"
            >
              {post.excerpt}
            </p>

            <div className="pt-4 border-t border-light-outline-variant flex items-center justify-between gap-4">
              <div>
                <p className="font-title text-title-md text-light-on-surface">
                  {post.author}
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {post.authorRole}
                </p>
              </div>
              <Link
                href="/#book-call"
                className="inline-flex items-center gap-2 rounded bg-light-primary text-light-on-primary px-4 py-2 font-label text-label-md hover:bg-light-primary-hover transition-colors duration-state-change"
              >
                <span
                  className="material-symbols-outlined text-[16px]"
                  aria-hidden="true"
                >
                  videocam
                </span>
                <span>Discuss Your Portfolio</span>
              </Link>
            </div>
          </div>
        </header>

        {/* Hero Image + Body */}
        <div className="max-w-4xl mx-auto px-5 md:px-page-margin py-12 md:py-16 flex flex-col gap-10">
          <div className="rounded-lg overflow-hidden border border-light-outline-variant bg-light-surface-container-low">
            <img
              src={post.image}
              alt={post.alt}
              className="w-full aspect-[16/9] object-cover"
            />
          </div>

          <div className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-6">
            <p className="font-label text-label-md uppercase tracking-wider text-light-primary mb-2">
              EXECUTIVE SUMMARY
            </p>
            <p className="font-body text-body-lg text-light-on-surface text-pretty">
              {post.expandedNote}
            </p>
          </div>

          <div className="flex flex-col gap-8">
            {post.sections.map((sec) => (
              <section key={sec.heading} className="flex flex-col gap-4">
                <h2
                  className="font-headline text-headline-md text-light-on-surface"
                  data-design-text-token="headline-md"
                >
                  {sec.heading}
                </h2>
                {sec.paragraphs.map((para, idx) => (
                  <p
                    key={idx}
                    className="font-body text-body-lg text-light-on-surface-variant text-pretty"
                    data-design-text-token="body-lg"
                  >
                    {para}
                  </p>
                ))}
                {sec.bullets && (
                  <ul className="flex flex-col gap-3 pt-1">
                    {sec.bullets.map((bullet) => (
                      <li
                        key={bullet}
                        className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-4 font-body text-body-md text-light-on-surface"
                      >
                        {bullet}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>

          {/* Key Takeaway */}
          <aside className="rounded-md bg-light-primary-container border border-light-primary p-6 flex flex-col gap-2">
            <p className="font-label text-label-md uppercase tracking-wider text-light-on-primary-container">
              PRINCIPAL TAKEAWAY
            </p>
            <p className="font-body text-body-lg text-light-on-primary-container text-pretty">
              {post.keyTakeaway}
            </p>
          </aside>
        </div>
      </article>

      {/* Related Notes */}
      <section className="bg-light-surface-container-low py-14 md:py-16 border-t border-light-outline-variant">
        <div className="max-w-4xl mx-auto px-5 md:px-page-margin">
          <div className="flex items-center justify-between gap-4 mb-8">
            <h2 className="font-headline text-headline-sm text-light-on-surface">
              More from the Flexwealth Journal
            </h2>
            <Link
              href="/journal"
              className="font-label text-label-lg text-light-primary hover:text-light-primary-hover transition-colors duration-state-change"
            >
              View all articles
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {relatedPosts.map((related) => (
              <article
                key={related.slug}
                className="rounded-md bg-light-surface border border-light-outline-variant p-6 flex flex-col justify-between gap-4"
              >
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center rounded-full bg-light-primary-container text-light-on-primary-container px-3 py-1 font-label text-label-md">
                      {related.category}
                    </span>
                    <span className="font-label text-label-md text-light-on-surface-variant tabular-nums">
                      {related.readTime}
                    </span>
                  </div>
                  <h3 className="font-headline text-headline-sm text-light-on-surface">
                    <Link
                      href={`/journal/${related.slug}`}
                      className="hover:text-light-primary transition-colors duration-state-change"
                    >
                      {related.title}
                    </Link>
                  </h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {related.excerpt}
                  </p>
                </div>
                <Link
                  href={`/journal/${related.slug}`}
                  className="inline-flex items-center gap-1.5 font-label text-label-lg text-light-primary hover:text-light-primary-hover transition-colors duration-state-change w-fit"
                >
                  <span>Read article</span>
                  <span
                    className="material-symbols-outlined text-[18px]"
                    aria-hidden="true"
                  >
                    arrow_forward
                  </span>
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
