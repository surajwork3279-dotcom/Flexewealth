import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SectionRenderer } from "@/components/sections/SectionRenderer";
import { JsonLdScripts } from "@/components/seo/JsonLdScripts";
import { getAdminSession } from "@/lib/auth";
import { getPageBySlugUncached } from "@/lib/db/pages";
import { getAllSettingsUncached } from "@/lib/db/settings";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { resolveRenderedPageSchemas } from "@/lib/seo/schema-validator";

export const dynamic = "force-dynamic";

interface DynamicPageProps {
  params: Promise<{ slug: string[] }>;
  searchParams: Promise<{ preview?: string }>;
}

export async function generateMetadata({
  params,
  searchParams,
}: DynamicPageProps): Promise<Metadata> {
  const { slug } = await params;
  const sp = await searchParams;
  const pageSlug = `/${slug.join("/")}`;
  const [page, settings] = await Promise.all([
    getPageBySlugUncached(pageSlug),
    getAllSettingsUncached(),
  ]);

  if (!page) {
    return {
      title: "Page Not Found — Flexewealth",
      robots: { index: false, follow: false },
    };
  }

  const isPreview = sp?.preview === "1" || page.status !== "published";
  return buildPageMetadata({
    title: page.title,
    description: page.content.intro || settings.site_global.defaultMetaDescription,
    slug: page.slug,
    seo: page.seo,
    globalSettings: settings.site_global,
    trackingSettings: settings.tracking,
    isPreview,
  });
}

export default async function DynamicCmsPage({
  params,
  searchParams,
}: DynamicPageProps) {
  const { slug } = await params;
  const sp = await searchParams;
  const pageSlug = `/${slug.join("/")}`;

  const [page, settings] = await Promise.all([
    getPageBySlugUncached(pageSlug),
    getAllSettingsUncached(),
  ]);

  if (!page) {
    notFound();
  }

  let isPreviewMode = false;
  if (page.status !== "published") {
    if (sp?.preview === "1") {
      const session = await getAdminSession();
      if (!session) {
        notFound();
      }
      isPreviewMode = true;
    } else {
      notFound();
    }
  } else if (sp?.preview === "1") {
    const session = await getAdminSession();
    if (session) {
      isPreviewMode = true;
    }
  }

  const schemas = resolveRenderedPageSchemas(page, settings.global_faqs);
  const hasBannerH1 = (page.content.sections || []).some(
    (s) => s.visible && s.type === "banner" && s.headingLevel === "h1"
  );

  return (
    <main className="flex-1 bg-light-surface">
      <JsonLdScripts schemas={schemas} />

      {isPreviewMode && (
        <div className="bg-light-primary-container border-b border-light-primary text-light-on-primary-container">
          <div className="max-w-7xl mx-auto px-5 md:px-page-margin py-2.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-label text-label-md">
              <span
                className="material-symbols-outlined text-[18px] text-light-primary"
                aria-hidden="true"
              >
                visibility
              </span>
              <span>
                Draft Preview Mode ({page.status.toUpperCase()}) — This preview
                is hidden from search engines (`noindex, nofollow`).
              </span>
            </div>
            <Link
              href="/admin"
              className="font-label text-label-md text-light-primary hover:underline"
            >
              Return to Admin Console →
            </Link>
          </div>
        </div>
      )}

      {/* Default Header Hero Band if the Page Builder doesn't start with an H1 Banner */}
      {!hasBannerH1 && (
        <section className="bg-light-surface py-section-sm lg:py-section-lg border-b border-light-outline-variant">
          <div className="max-w-7xl mx-auto px-5 md:px-page-margin grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div
              className={`flex flex-col gap-4 ${
                page.content.heroImage ? "lg:col-span-7" : "lg:col-span-9"
              }`}
            >
              {page.content.eyebrow && (
                <span className="inline-flex w-fit items-center px-3 py-1 rounded-full bg-light-primary-container text-light-on-primary-container font-label text-label-md">
                  {page.content.eyebrow}
                </span>
              )}
              <h1 className="font-headline text-display-lg-mobile md:text-display-lg text-light-on-surface text-balance">
                {page.content.h1 || page.title}
              </h1>
              {page.content.intro && (
                <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
                  {page.content.intro}
                </p>
              )}
            </div>
            {page.content.heroImage && (
              <div className="lg:col-span-5">
                <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-low overflow-hidden">
                  <img
                    src={page.content.heroImage}
                    alt={page.content.heroImageAlt || page.title}
                    width={1200}
                    height={800}
                    decoding="async"
                    className="w-full aspect-[4/3] object-cover"
                  />
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      <SectionRenderer
        sections={page.content.sections}
        globalTestimonials={settings.global_testimonials}
        globalFaqs={settings.global_faqs}
        whatsappUrl={settings.site_global.whatsappUrl}
      />
    </main>
  );
}
