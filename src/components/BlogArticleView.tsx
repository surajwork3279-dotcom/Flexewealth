import Link from "next/link";
import {
  DEFAULT_BLOG_FAQS,
  type BlogPost,
  type BlogPostInput,
  formatPublishDate,
} from "@/lib/blogs/types";

interface BlogArticleViewProps {
  post: BlogPost | BlogPostInput;
  relatedPosts?: BlogPost[];
  isPreview?: boolean;
}

export function BlogArticleView({
  post,
  relatedPosts = [],
  isPreview = false,
}: BlogArticleViewProps) {
  const formattedDate = formatPublishDate(post.publishDate);
  const updatedIso = "updatedAt" in post ? post.updatedAt : "";
  const formattedUpdated =
    updatedIso && updatedIso.slice(0, 10) !== post.publishDate
      ? formatPublishDate(updatedIso)
      : "";
  const validFaqs = (post.faqs || []).filter(
    (item) => item.question.trim() && item.answer.trim()
  );
  const displayFaqs = validFaqs.length > 0 ? validFaqs : DEFAULT_BLOG_FAQS;

  return (
    <div className="bg-light-surface">
      <article>
        {/* Header Band */}
        <header className="bg-light-surface py-12 md:py-16 border-b border-light-outline-variant">
          <div className="max-w-4xl mx-auto px-5 md:px-page-margin flex flex-col gap-5">
            {isPreview ? (
              <span className="inline-flex items-center gap-1.5 font-label text-label-md text-light-primary w-fit">
                <span
                  className="material-symbols-outlined text-[16px]"
                  aria-hidden="true"
                >
                  arrow_back
                </span>
                <span>Back to Flexewealth Journal</span>
              </span>
            ) : (
              <Link
                href="/blogs"
                className="inline-flex items-center gap-1.5 font-label text-label-md text-light-primary hover:text-light-primary-hover transition-colors duration-state-change w-fit"
              >
                <span
                  className="material-symbols-outlined text-[16px]"
                  aria-hidden="true"
                >
                  arrow_back
                </span>
                <span>Back to Flexewealth Journal</span>
              </Link>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <span
                className="inline-flex items-center rounded-full bg-light-primary-container text-light-on-primary-container px-3 py-1 font-label text-label-md"
                data-design-text-token="label-md"
              >
                {post.category || "Real Estate Investments"}
              </span>
              {post.featured && (
                <span className="inline-flex items-center gap-1 rounded-full bg-light-surface border border-light-primary text-light-primary px-3 py-1 font-label text-label-md">
                  <span
                    className="material-symbols-outlined text-[14px]"
                    aria-hidden="true"
                  >
                    star
                  </span>
                  <span>Featured</span>
                </span>
              )}
              <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                Published {formattedDate || "Draft"}
                {formattedUpdated ? ` • Updated ${formattedUpdated}` : ""}
                {post.readTime ? ` • ${post.readTime}` : ""}
              </span>
            </div>

            <h1
              className="font-headline text-display-lg-mobile md:text-headline-lg text-light-on-surface text-balance"
              data-design-text-token="headline-lg"
            >
              {post.title || "Untitled Blog Post"}
            </h1>

            {post.excerpt && (
              <p
                className="font-body text-body-lg text-light-on-surface-variant text-pretty"
                data-design-text-token="body-lg"
              >
                {post.excerpt}
              </p>
            )}

            <div className="pt-4 border-t border-light-outline-variant flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-title text-title-md text-light-on-surface">
                  {post.author || "Suraj Sharma"}
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {post.authorRole || "Founder & Principal Portfolio Manager"}
                </p>
              </div>
              {isPreview ? (
                <span className="inline-flex items-center gap-2 rounded bg-light-primary text-light-on-primary px-4 py-2 font-label text-label-md">
                  <span
                    className="material-symbols-outlined text-[16px]"
                    aria-hidden="true"
                  >
                    videocam
                  </span>
                  <span>Discuss Your Portfolio</span>
                </span>
              ) : (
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
              )}
            </div>
          </div>
        </header>

        {/* Cover Image + Rich Editorial Content */}
        <div className="max-w-4xl mx-auto px-5 md:px-page-margin py-12 md:py-16 flex flex-col gap-10">
          {post.coverImage && (
            <figure className="rounded-lg overflow-hidden border border-light-outline-variant bg-light-surface-container-low">
              <img
                src={post.coverImage}
                alt={post.featuredImageAlt || post.title || "Blog cover"}
                width={1280}
                height={720}
                decoding="async"
                className="w-full aspect-[16/9] object-cover"
              />
              {post.featuredImageCaption && (
                <figcaption className="px-4 py-2.5 border-t border-light-outline-variant bg-light-surface font-body text-body-sm text-light-on-surface-variant">
                  {post.featuredImageCaption}
                </figcaption>
              )}
            </figure>
          )}

          {/* Rich TipTap Content */}
          <div
            className="blog-prose overflow-x-auto"
            dangerouslySetInnerHTML={{
              __html:
                post.content && post.content.trim() !== "<p></p>"
                  ? post.content
                  : "<p>Start writing your editorial content to see the live preview here.</p>",
            }}
          />

          {/* Article FAQs Accordion Group (Always Rendered) */}
          <section className="pt-6 border-t border-light-outline-variant flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <p className="font-label text-label-md tracking-wider uppercase text-light-primary">
                FREQUENTLY ASKED QUESTIONS
              </p>
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Key Questions Answered
              </h2>
            </div>
            <div className="flex flex-col divide-y divide-light-outline-variant rounded-md border border-light-outline-variant bg-light-surface">
              {displayFaqs.map((faq, idx) => (
                <details key={idx} className="group" open={idx === 0}>
                  <summary className="flex items-center justify-between gap-4 p-5 cursor-pointer list-none font-title text-title-md text-light-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change">
                    <span>{faq.question}</span>
                    <span
                      className="material-symbols-outlined text-light-on-surface-variant shrink-0 transition-transform duration-state-change group-open:rotate-180"
                      aria-hidden="true"
                    >
                      expand_more
                    </span>
                  </summary>
                  <div className="px-5 pb-5">
                    <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                      {faq.answer}
                    </p>
                  </div>
                </details>
              ))}
            </div>
          </section>

          {/* Tags Strip */}
          {post.tags && post.tags.length > 0 && (
            <div className="pt-6 border-t border-light-outline-variant flex flex-wrap items-center gap-2">
              <span className="font-label text-label-md uppercase tracking-wider text-light-on-surface-variant mr-1">
                Topics:
              </span>
              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center rounded-full bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant px-3 py-1 font-label text-label-md"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </article>

      {/* Related Articles */}
      {!isPreview && relatedPosts.length > 0 && (
        <section className="bg-light-surface-container-low py-section-sm lg:py-section-lg border-t border-light-outline-variant">
          <div className="max-w-4xl mx-auto px-5 md:px-page-margin">
            <div className="flex items-center justify-between gap-4 mb-8">
              <h2 className="font-headline text-headline-sm text-light-on-surface">
                More from the Flexewealth Journal
              </h2>
              <Link
                href="/blogs"
                className="font-label text-label-lg text-light-primary hover:text-light-primary-hover transition-colors duration-state-change"
              >
                View all articles
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {relatedPosts.slice(0, 2).map((related) => (
                <article
                  key={related.slug}
                  className="rounded-lg bg-light-surface border border-light-outline-variant p-6 flex flex-col justify-between gap-4"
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
                        href={`/blogs/${related.slug}`}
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
                    href={`/blogs/${related.slug}`}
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
      )}
    </div>
  );
}
