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

interface ServicePageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ServicePageProps): Promise<Metadata> {
  const { slug } = await params;
  const [settings, page] = await Promise.all([
    getAllSettingsUncached(),
    getPageBySlugUncached(`/services/${slug}`),
  ]);
  const service = settings.offerings_catalog.services.find(
    (s) => s.slug === slug
  );
  if (!service) {
    return { title: "Service Not Found — Flexewealth" };
  }
  return buildPageMetadata({
    title: page?.seo.metaTitle || service.metaTitle || service.title,
    description:
      page?.seo.metaDescription ||
      service.metaDescription ||
      service.heroDescription,
    slug: `/services/${slug}`,
    seo: page?.seo,
    globalSettings: settings.site_global,
    trackingSettings: settings.tracking,
  });
}

export default async function ServiceDetailPage({ params }: ServicePageProps) {
  const { slug } = await params;
  const [settings, page] = await Promise.all([
    getAllSettingsUncached(),
    getPageBySlugUncached(`/services/${slug}`),
  ]);
  const allServices = settings.offerings_catalog.services;
  const service = allServices.find((s) => s.slug === slug);

  if (!service) {
    notFound();
  }

  const otherServices = allServices.filter((s) => s.slug !== service.slug);
  const schemas = page
    ? resolveRenderedPageSchemas(page, settings.global_faqs)
    : [];

  return (
    <main className="flex-1 bg-light-surface">
      <JsonLdScripts schemas={schemas} />

      {/* Hero Band */}
      <section className="bg-light-surface py-section-sm lg:py-section-lg border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-5 md:px-page-margin">
          <div className="max-w-3xl flex flex-col gap-4">
            <Link
              href="/#services"
              className="inline-flex items-center gap-1.5 font-label text-label-md text-light-primary hover:text-light-primary-hover transition-colors duration-state-change w-fit"
            >
              <span
                className="material-symbols-outlined text-[16px]"
                aria-hidden="true"
              >
                arrow_back
              </span>
              <span>Back to All Services</span>
            </Link>

            <span className="inline-flex w-fit items-center rounded-full bg-light-primary-container text-light-on-primary-container px-3 py-1 font-label text-label-md tabular-nums">
              {service.badge}
            </span>

            <h1 className="font-headline text-display-lg-mobile md:text-display-lg text-light-on-surface text-balance">
              {service.title}
            </h1>

            <p className="font-title text-title-lg text-light-primary">
              {service.subtitle}
            </p>

            <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
              {service.heroDescription}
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
                <span>Schedule a 1-on-1 Video Consultation</span>
              </Link>
              <InquiryTriggerButton
                type="partner"
                context={service.title}
                className="inline-flex items-center justify-center gap-2 rounded bg-light-surface hover:bg-light-primary-container text-light-primary border border-light-primary px-6 py-3 min-h-11 font-label text-label-lg transition-colors duration-state-change ease-state-change"
              >
                <span>Submit Mandate Inquiry</span>
              </InquiryTriggerButton>
            </div>
          </div>
        </div>
      </section>

      {/* Strategic Overview & Ideal Mandates */}
      <section className="bg-light-surface-container-low py-section-sm lg:py-section-lg border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-5 md:px-page-margin grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 flex flex-col gap-3">
            <p className="font-label text-label-md tracking-wider uppercase text-light-primary">
              PRACTICE OVERVIEW
            </p>
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-md text-light-on-surface">
              Institutional Rigor Across Every Decision.
            </h2>
            <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
              {service.overview}
            </p>
          </div>

          <div className="lg:col-span-4 rounded-lg bg-light-surface border border-light-outline-variant p-6 flex flex-col gap-4">
            <h3 className="font-label text-label-md tracking-wider uppercase text-light-on-surface">
              DESIGNED FOR
            </h3>
            <div className="flex flex-wrap gap-2">
              {service.idealFor.map((client) => (
                <span
                  key={client}
                  className="inline-flex items-center px-3 py-1 rounded-full bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant font-label text-label-md"
                >
                  {client}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Detailed Service Capabilities */}
      <section className="bg-light-surface py-section-sm lg:py-section-lg border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-5 md:px-page-margin">
          <div className="max-w-3xl mb-12 flex flex-col gap-3">
            <p className="font-label text-label-md tracking-wider uppercase text-light-primary">
              DETAILED CAPABILITIES
            </p>
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface text-balance">
              What Is Included Under {service.title}.
            </h2>
          </div>

          <div className="flex flex-col gap-6">
            {service.deliverables.map((item) => (
              <article
                key={item.title}
                className="rounded-lg bg-light-surface border border-light-outline-variant p-6 md:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6"
              >
                <div className="lg:col-span-5 flex flex-col gap-3">
                  <div className="w-10 h-10 rounded bg-light-primary-container text-light-primary flex items-center justify-center shrink-0">
                    <span
                      className="material-symbols-outlined text-[20px]"
                      aria-hidden="true"
                    >
                      {item.icon}
                    </span>
                  </div>
                  <h3 className="font-headline text-headline-sm text-light-on-surface">
                    {item.title}
                  </h3>
                  <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                    {item.summary}
                  </p>
                </div>
                <div className="lg:col-span-7 rounded-md bg-light-surface-container-low border border-light-outline-variant p-5 flex flex-col gap-3">
                  <p className="font-label text-label-md tracking-wider uppercase text-light-on-surface">
                    KEY DELIVERABLES
                  </p>
                  <ul className="flex flex-col gap-2.5">
                    {item.bullets.map((bullet) => (
                      <li
                        key={bullet}
                        className="flex items-start gap-2.5 font-body text-body-md text-light-on-surface-variant"
                      >
                        <span
                          className="material-symbols-outlined text-[18px] text-light-primary shrink-0 mt-0.5"
                          aria-hidden="true"
                        >
                          check_circle
                        </span>
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Execution Process */}
      <section className="bg-light-surface-container-low py-section-sm lg:py-section-lg border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-5 md:px-page-margin">
          <div className="max-w-3xl mb-12 flex flex-col gap-3">
            <p className="font-label text-label-md tracking-wider uppercase text-light-primary">
              EXECUTION FRAMEWORK
            </p>
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
              How We Deliver Every Mandate.
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
            {service.processSteps.map((step) => (
              <article
                key={step.step}
                className="rounded-lg bg-light-surface border border-light-outline-variant p-6 flex flex-col gap-3 h-full"
              >
                <span className="font-mono text-label-md text-light-primary tabular-nums">
                  STEP {step.step}
                </span>
                <h3 className="font-title text-title-lg text-light-on-surface">
                  {step.title}
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                  {step.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Service FAQs */}
      <section className="bg-light-surface py-section-sm lg:py-section-lg border-b border-light-outline-variant">
        <div className="max-w-4xl mx-auto px-5 md:px-page-margin">
          <div className="mb-8 flex flex-col gap-2">
            <p className="font-label text-label-md tracking-wider uppercase text-light-primary">
              SERVICE FAQS
            </p>
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-md text-light-on-surface">
              Common Questions on {service.title}
            </h2>
          </div>
          <div className="flex flex-col divide-y divide-light-outline-variant rounded-md border border-light-outline-variant bg-light-surface">
            {service.faqs.map((faq, idx) => (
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

      {/* Explore Other Service Pillars */}
      <section className="bg-light-surface-container-low py-section-sm lg:py-section-lg">
        <div className="max-w-7xl mx-auto px-5 md:px-page-margin">
          <div className="mb-8 flex flex-col gap-2">
            <p className="font-label text-label-md tracking-wider uppercase text-light-primary">
              EXPLORE OTHER PILLARS
            </p>
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Complete Lifecycle Portfolio Capabilities
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {otherServices.map((other) => (
              <Link
                key={other.slug}
                href={`/services/${other.slug}`}
                className="rounded-lg bg-light-surface border border-light-outline-variant hover:border-light-primary p-6 flex flex-col justify-between gap-4 transition-colors duration-state-change"
              >
                <div className="flex flex-col gap-2.5">
                  <span className="inline-flex w-fit items-center rounded-full bg-light-primary-container text-light-on-primary-container px-3 py-1 font-label text-label-md tabular-nums">
                    {other.badge}
                  </span>
                  <h3 className="font-headline text-headline-sm text-light-on-surface">
                    {other.title}
                  </h3>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    {other.subtitle}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 font-label text-label-lg text-light-primary">
                  <span>View more services</span>
                  <span
                    className="material-symbols-outlined text-[18px]"
                    aria-hidden="true"
                  >
                    arrow_forward
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
