import type { Metadata } from "next";
import Link from "next/link";
import { BlogsCatalogClient } from "@/components/BlogsCatalogClient";
import { getPublishedBlogs } from "@/lib/blogs/storage";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Flexewealth Journal & Blogs — Insights | Gurugram & Delhi NCR",
  description:
    "Practical notes on Gurugram commercial real estate, rental yields, title due diligence, and long-term portfolio stewardship from Flexewealth.",
};

export default async function BlogsIndexPage() {
  const posts = await getPublishedBlogs();

  return (
    <main className="flex-1 bg-light-surface flex flex-col">
      <section className="bg-light-surface py-section-sm lg:py-section-lg border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-5 md:px-page-margin">
          <div className="max-w-3xl flex flex-col gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 font-label text-label-md text-light-primary hover:text-light-primary-hover transition-colors duration-state-change w-fit mb-2"
            >
              <span
                className="material-symbols-outlined text-[16px]"
                aria-hidden="true"
              >
                arrow_back
              </span>
              <span>Back to Flexewealth Home</span>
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
              The Flexewealth Journal.
            </h1>
            <p
              className="font-body text-body-lg text-light-on-surface-variant text-pretty"
              data-design-text-token="body-lg"
            >
              Practical institutional notes on Gurugram commercial real estate,
              yield structuring, title compliance, and long-term asset
              stewardship.
            </p>
          </div>
        </div>
      </section>

      <BlogsCatalogClient posts={posts} />
    </main>
  );
}
