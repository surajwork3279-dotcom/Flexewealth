import type { Metadata } from "next";
import Link from "next/link";
import { BlogsCatalogClient } from "@/components/BlogsCatalogClient";
import { SectionRenderer } from "@/components/sections/SectionRenderer";
import { JsonLdScripts } from "@/components/seo/JsonLdScripts";
import { getPublishedBlogs } from "@/lib/db/blogs";
import { getPageBySlugUncached } from "@/lib/db/pages";
import { getAllSettingsUncached } from "@/lib/db/settings";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { resolveRenderedPageSchemas } from "@/lib/seo/schema-validator";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const [page, settings] = await Promise.all([
    getPageBySlugUncached("/blogs"),
    getAllSettingsUncached(),
  ]);
  return buildPageMetadata({
    title:
      page?.title ||
      "Flexewealth Journal & Blogs — Insights | Gurugram & Delhi NCR",
    description:
      page?.content.intro ||
      "Practical notes on Gurugram commercial real estate, rental yields, title due diligence, and long-term portfolio stewardship from Flexewealth.",
    slug: "/blogs",
    seo: page?.seo,
    globalSettings: settings.site_global,
    trackingSettings: settings.tracking,
  });
}

export default async function BlogsIndexPage() {
  const [posts, page, settings] = await Promise.all([
    getPublishedBlogs(),
    getPageBySlugUncached("/blogs"),
    getAllSettingsUncached(),
  ]);
  const schemas = page
    ? resolveRenderedPageSchemas(page, settings.global_faqs)
    : [];

  return (
    <main className="flex-1 bg-light-surface flex flex-col">
      <JsonLdScripts schemas={schemas} />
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
              {page?.content.eyebrow || "INSIGHTS & PERSPECTIVES"}
            </p>
            <h1
              className="font-headline text-display-lg-mobile md:text-display-lg text-light-on-surface text-balance"
              data-design-text-token="display-lg"
            >
              {page?.content.h1 || "The Flexewealth Journal."}
            </h1>
            <p
              className="font-body text-body-lg text-light-on-surface-variant text-pretty"
              data-design-text-token="body-lg"
            >
              {page?.content.intro ||
                "Practical institutional notes on Gurugram commercial real estate, yield structuring, title compliance, and long-term asset stewardship."}
            </p>
          </div>
        </div>
      </section>

      <BlogsCatalogClient posts={posts} />

      {page && page.content.sections.length > 0 && (
        <SectionRenderer
          sections={page.content.sections}
          globalTestimonials={settings.global_testimonials}
          globalFaqs={settings.global_faqs}
          whatsappUrl={settings.site_global.whatsappUrl}
        />
      )}
    </main>
  );
}
