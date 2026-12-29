import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { InquiryTriggerButton } from "@/components/InquiryTriggerButton";
import { SectionRenderer } from "@/components/sections/SectionRenderer";
import { JsonLdScripts } from "@/components/seo/JsonLdScripts";
import { getPageBySlugUncached } from "@/lib/db/pages";
import { getAllSettingsUncached } from "@/lib/db/settings";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { resolveRenderedPageSchemas } from "@/lib/seo/schema-validator";

export const dynamic = "force-dynamic";

interface PropertyPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: PropertyPageProps): Promise<Metadata> {
  const { slug } = await params;
  const [settings, page] = await Promise.all([
    getAllSettingsUncached(),
    getPageBySlugUncached(`/properties/${slug}`),
  ]);
  const property = settings.offerings_catalog.properties.find(
    (item) => item.slug === slug
  );
  if (!property) {
    return { title: "Asset Class Not Found — Flexewealth" };
  }
  return buildPageMetadata({
    title: page?.seo.metaTitle || property.metaTitle || property.title,
    description:
      page?.seo.metaDescription ||
      property.metaDescription ||
      property.heroDescription,
    slug: `/properties/${slug}`,
    seo: {
      ...(page?.seo || {}),
      ogImage: page?.seo?.ogImage || property.image,
      ogImageAlt: page?.seo?.ogImageAlt || property.alt,
    },
    globalSettings: settings.site_global,
    trackingSettings: settings.tracking,
  });
}

export default async function PropertyDetailPage({
  params,
}: PropertyPageProps) {
  const { slug } = await params;
  const [settings, page] = await Promise.all([
    getAllSettingsUncached(),
    getPageBySlugUncached(`/properties/${slug}`),
  ]);
  const allProperties = settings.offerings_catalog.properties;
  const property = allProperties.find((item) => item.slug === slug);

  if (!property) {
    notFound();
  }

  const otherProperties = allProperties.filter(
    (item) => item.slug !== property.slug
  );
  const schemas = page
    ? resolveRenderedPageSchemas(page, settings.global_faqs)
    : [];

  return (
    <main className="flex-1 bg-light-surface">
      <JsonLdScripts schemas={schemas} />

      {/* Hero Band */}
      <section className="bg-light-surface py-section-sm lg:py-section-lg border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-5 md:px-page-margin grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 flex flex-col gap-4">
            <Link
              href="/#asset-classes"
              className="inline-flex items-center gap-1.5 font-label text-label-md text-light-primary hover:text-light-primary-hover transition-colors duration-state-change w-fit"
            >
              <span
                className="material-symbols-outlined text-[16px]"
                aria-hidden="true"
              >
                arrow_back
              </span>
              <span>Back to Asset Classes</span>
            </Link>

            <span className="inline-flex w-fit items-center rounded-full bg-light-primary-container text-light-on-primary-container px-3 py-1 font-label text-label-md tabular-nums">
              {property.eyebrow}
            </span>

            <h1 className="font-headline text-display-lg-mobile md:text-display-lg text-light-on-surface text-balance">
              {property.title}
            </h1>

            <p className="font-title text-title-lg text-light-primary">
              {property.subtitle}
            </p>

            <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
              {property.heroDescription}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/#book-call"
                className="inline-flex items-center justify-center gap-2 rounded bg-light-primary hover:bg-light-primary-hover text-light-on-primary px-6 py-3 min-h-11 font-label text-label-lg transition-colors duration-state-change ease-state-change"
              >
                <span
                  className="material-symbols-outlined text-[18px]"
                  aria-hidden="true"
                >
                  videocam
                </span>
                <span>Discuss This Asset Class</span>
              </Link>
              <InquiryTriggerButton
                type="partner"
                context={property.title}
                className="inline-flex items-center justify-center gap-2 rounded bg-light-surface hover:bg-light-primary-container text-light-primary border border-light-primary px-6 py-3 min-h-11 font-label text-label-lg transition-colors duration-state-change ease-state-change"
              >
                <span>Request Mandate Brief</span>
              </InquiryTriggerButton>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-low overflow-hidden">
              <img
                src={property.image}
                alt={property.alt}
                width={1200}
                height={800}
                decoding="async"
                className="w-full aspect-[4/3] object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Priority Micro-Markets */}
      <section className="bg-light-surface-container-low py-section-sm border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-5 md:px-page-margin flex flex-col gap-4">
          <p className="font-label text-label-md tracking-wider uppercase text-light-primary">
            KEY MICRO-MARKETS &amp; CORRIDORS
          </p>
          <div className="flex flex-wrap gap-2.5">
            {property.corridors.map((corridor) => (
              <span
                key={corridor}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-light-surface border border-light-outline-variant text-light-on-surface font-label text-label-md"
              >
                <span
                  className="material-symbols-outlined text-[15px] text-light-primary"
                  aria-hidden="true"
                >
                  location_on
                </span>
                <span>{corridor}</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Strategic Highlights */}
      <section className="bg-light-surface py-section-sm lg:py-section-lg border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-5 md:px-page-margin">
          <div className="max-w-3xl mb-12 flex flex-col gap-3">
            <p className="font-label text-label-md tracking-wider uppercase text-light-primary">
              INVESTMENT &amp; STEWARDSHIP LENS
            </p>
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
              How We Underwrite {property.title}.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            {property.highlights.map((item) => (
              <article
                key={item.title}
                className="rounded-lg bg-light-surface border border-light-outline-variant p-6 flex flex-col gap-4 h-full"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded bg-light-primary-container text-light-primary flex items-center justify-center shrink-0">
                    <span
                      className="material-symbols-outlined text-[20px]"
                      aria-hidden="true"
                    >
                      {item.icon}
                    </span>
                  </div>
                  <h3 className="font-title text-title-lg text-light-on-surface">
                    {item.title}
                  </h3>
                </div>
                <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                  {item.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Lifecycle Approach & Due-Diligence Checklist */}
      <section className="bg-light-surface-container-low py-section-sm lg:py-section-lg border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-5 md:px-page-margin grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-6 flex flex-col gap-6">
            <div className="flex flex-col gap-2">
              <p className="font-label text-label-md tracking-wider uppercase text-light-primary">
                FULL-LIFECYCLE MANDATE
              </p>
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Acquire, Monetize &amp; Steward.
              </h2>
            </div>

            <div className="flex flex-col gap-4">
              {property.lifecycleStrategies.map((item) => (
                <article
                  key={item.stage}
                  className="rounded-lg bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-2"
                >
                  <span className="font-mono text-label-sm uppercase tracking-wider text-light-primary">
                    {item.stage}
                  </span>
                  <h3 className="font-title text-title-md text-light-on-surface">
                    {item.title}
                  </h3>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    {item.description}
                  </p>
                </article>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 rounded-lg bg-light-surface border border-light-outline-variant p-6 md:p-8 flex flex-col gap-5">
            <div className="flex flex-col gap-1.5 border-b border-light-outline-variant pb-4">
              <p className="font-label text-label-md tracking-wider uppercase text-light-primary">
                DUE-DILIGENCE PROTOCOL
              </p>
              <h2 className="font-headline text-headline-sm text-light-on-surface">
                Verification Gates Before Capital Commitment
              </h2>
            </div>

            <ul className="flex flex-col gap-3.5">
              {property.diligenceChecklist.map((check) => (
                <li
                  key={check}
                  className="flex items-start gap-3 font-body text-body-md text-light-on-surface-variant"
                >
                  <span
                    className="material-symbols-outlined text-[20px] text-light-primary shrink-0 mt-0.5"
                    aria-hidden="true"
                  >
                    verified
                  </span>
                  <span>{check}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Asset Class FAQs */}
      <section className="bg-light-surface py-section-sm lg:py-section-lg border-b border-light-outline-variant">
        <div className="max-w-4xl mx-auto px-5 md:px-page-margin">
          <div className="mb-8 flex flex-col gap-2">
            <p className="font-label text-label-md tracking-wider uppercase text-light-primary">
              ASSET CLASS FAQS
            </p>
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-md text-light-on-surface">
              Key Questions on {property.title}
            </h2>
          </div>
          <div className="flex flex-col divide-y divide-light-outline-variant rounded-md border border-light-outline-variant bg-light-surface">
            {property.faqs.map((faq, idx) => (
              <details key={faq.question} className="group" open={idx === 0}>
                <summary className="flex items-center justify-between gap-4 p-6 cursor-pointer list-none font-title text-title-md text-light-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change">
                  <span>{faq.question}</span>
                  <span
                    className="material-symbols-outlined text-light-on-surface-variant shrink-0 transition-transform duration-state-change group-open:rotate-180"
                    aria-hidden="true"
                  >
                    expand_more
                  </span>
                </summary>
                <div className="px-6 pb-6">
                  <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                    {faq.answer}
                  </p>
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>

      {page && page.content.sections.length > 0 && (
        <SectionRenderer
          sections={page.content.sections}
          globalTestimonials={settings.global_testimonials}
          globalFaqs={settings.global_faqs}
          whatsappUrl={settings.site_global.whatsappUrl}
        />
      )}

      {/* Other Property Types */}
      <section className="bg-light-surface-container-low py-section-sm lg:py-section-lg">
        <div className="max-w-7xl mx-auto px-5 md:px-page-margin">
          <div className="mb-8 flex flex-col gap-2">
            <p className="font-label text-label-md tracking-wider uppercase text-light-primary">
              OTHER ASSET CLASSES
            </p>
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Explore Other Property Types We Manage
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {otherProperties.map((other) => (
              <Link
                key={other.slug}
                href={`/properties/${other.slug}`}
                className="rounded-lg bg-light-surface border border-light-outline-variant hover:border-light-primary overflow-hidden flex flex-col sm:flex-row transition-colors duration-state-change"
              >
                <div className="sm:w-48 shrink-0 bg-light-surface-container-low">
                  <img
                    src={other.image}
                    alt={other.alt}
                    width={600}
                    height={450}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-44 sm:h-full object-cover"
                  />
                </div>
                <div className="p-6 flex flex-col justify-between gap-3">
                  <div className="flex flex-col gap-1.5">
                    <span className="font-label text-label-md text-light-primary uppercase tracking-wider">
                      {other.eyebrow}
                    </span>
                    <h3 className="font-headline text-headline-sm text-light-on-surface">
                      {other.title}
                    </h3>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      {other.subtitle}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 font-label text-label-lg text-light-primary">
                    <span>Explore asset class</span>
                    <span
                      className="material-symbols-outlined text-[18px]"
                      aria-hidden="true"
                    >
                      arrow_forward
                    </span>
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
