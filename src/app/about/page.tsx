import type { Metadata } from "next";
import Link from "next/link";
import { InquiryTriggerButton } from "@/components/InquiryTriggerButton";
import { SectionRenderer } from "@/components/sections/SectionRenderer";
import { JsonLdScripts } from "@/components/seo/JsonLdScripts";
import { ECOSYSTEM_PILLARS, WHY_FLEXWEALTH } from "@/data/content";
import { getPageBySlugUncached } from "@/lib/db/pages";
import { getAllSettingsUncached } from "@/lib/db/settings";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { resolveRenderedPageSchemas } from "@/lib/seo/schema-validator";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const [page, settings] = await Promise.all([
    getPageBySlugUncached("/about"),
    getAllSettingsUncached(),
  ]);
  return buildPageMetadata({
    title: page?.title || "About Us",
    description:
      page?.content.intro ||
      "Learn about Flexewealth, Founder & Principal Portfolio Manager Suraj Sharma, our institutional investment philosophy, Vision & Mission, and the Flex Family Ecosystem in Gurugram & Delhi NCR.",
    slug: "/about",
    seo: page?.seo,
    globalSettings: settings.site_global,
    trackingSettings: settings.tracking,
  });
}

export default async function AboutPage() {
  const [page, settings] = await Promise.all([
    getPageBySlugUncached("/about"),
    getAllSettingsUncached(),
  ]);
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
            <span className="inline-flex w-fit items-center px-3 py-1 rounded-full bg-light-primary-container text-light-on-primary-container font-label text-label-md">
              {page?.content.eyebrow ||
                "About Flexewealth · Gurugram & Delhi NCR"}
            </span>
            <h1 className="font-headline text-display-lg-mobile md:text-display-lg text-light-on-surface text-balance">
              {page?.content.h1 ||
                "Built on Alignment, Clarity, and Long-Term Stewardship."}
            </h1>
            <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
              {page?.content.intro ||
                "Flexewealth is a boutique real estate portfolio management practice advising Family Offices, HNIs, Private Investors, and Corporates across Gurugram and Delhi NCR—replacing transactional brokerage friction with institutional underwriting and hands-free asset care."}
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
                className="inline-flex items-center justify-center gap-2 rounded bg-light-surface hover:bg-light-primary-container text-light-primary border border-light-primary px-6 py-3 min-h-11 font-label text-label-lg transition-colors duration-state-change ease-state-change"
              >
                <span>Partner With Us</span>
              </InquiryTriggerButton>
            </div>
          </div>
        </div>
      </section>

      {/* Meet the Principal + Founder's Note + Vision & Mission */}
      <section className="bg-light-surface-container-low py-section-sm lg:py-section-lg border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-5 md:px-page-margin">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <div className="lg:col-span-5">
              <article className="rounded-lg bg-light-surface border border-light-outline-variant overflow-hidden">
                <div className="bg-light-surface-container-low p-3 pb-0">
                  <img
                    src={
                      page?.content.heroImage ||
                      "/images/principal-suraj-sharma.jpg"
                    }
                    alt={
                      page?.content.heroImageAlt ||
                      "Suraj Sharma, Founder and Principal Portfolio Manager at Flexewealth"
                    }
                    width={900}
                    height={1200}
                    decoding="async"
                    className="w-full aspect-[3/4] object-cover object-top rounded-t-md"
                  />
                </div>
                <div className="p-6 flex flex-col gap-4">
                  <div className="flex flex-col gap-1">
                    <h2 className="font-headline text-headline-sm text-light-on-surface">
                      Suraj Sharma
                    </h2>
                    <p className="font-title text-title-md text-light-primary">
                      Founder &amp; Principal Portfolio Manager, Flexewealth
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface-variant flex items-center gap-1.5 mt-1">
                      <span
                        className="material-symbols-outlined text-[16px]"
                        aria-hidden="true"
                      >
                        location_on
                      </span>
                      Gurugram, Delhi NCR
                    </p>
                  </div>
                  <div className="pt-4 border-t border-light-outline-variant flex flex-wrap items-center gap-4">
                    <a
                      href="https://www.linkedin.com/company/flexettle"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-label text-label-lg text-light-on-surface hover:text-light-primary transition-colors duration-state-change"
                    >
                      <span
                        className="material-symbols-outlined text-[18px]"
                        aria-hidden="true"
                      >
                        open_in_new
                      </span>
                      <span>Connect on LinkedIn</span>
                    </a>
                    <span className="text-light-outline-variant" aria-hidden="true">
                      |
                    </span>
                    <Link
                      href="/#book-call"
                      className="inline-flex items-center gap-1.5 font-label text-label-lg text-light-primary hover:text-light-primary-hover transition-colors duration-state-change"
                    >
                      <span>Book a Video Call with Suraj</span>
                    </Link>
                  </div>
                </div>
              </article>
            </div>

            <div className="lg:col-span-7 flex flex-col gap-6">
              <div className="flex flex-col gap-2">
                <p className="font-label text-label-md tracking-wider uppercase text-light-primary">
                  FOUNDER&apos;S NOTE
                </p>
                <h2 className="font-headline text-headline-lg-mobile md:text-headline-md text-light-on-surface">
                  Why We Founded Flexewealth.
                </h2>
              </div>

              <blockquote className="rounded-md bg-light-surface border border-light-outline-variant p-7 flex flex-col gap-5">
                <p className="font-body text-body-lg text-light-on-surface text-pretty">
                  “Across India, discerning investors, business families, and
                  corporates hold extraordinary wealth in real estate—yet most
                  are underserved by a fragmented market of transactional
                  brokers who disappear the moment a sale deed or lease is
                  signed.
                </p>
                <p className="font-body text-body-lg text-light-on-surface text-pretty">
                  I started <strong className="font-semibold">Flexewealth</strong>{" "}
                  to bring institutional discipline and personal accountability
                  to private and corporate real estate portfolios. Whether we
                  are evaluating your very first commercial acquisition,
                  structuring a &apos;Leased-to-Divest&apos; exit, or overseeing
                  the day-to-day upkeep of a prime asset, my commitment is
                  simple: I treat every square foot in your portfolio with the
                  exact rigor, caution, and ambition I apply to my own capital.
                </p>
                <p className="font-body text-body-lg text-light-on-surface text-pretty">
                  No noise, no sales pressure—just transparent underwriting and
                  dedicated execution. I invite you to schedule a private video
                  call so we can discuss your portfolio goals directly.”
                </p>
                <div className="pt-3 border-t border-light-outline-variant">
                  <p className="font-title text-title-md text-light-on-surface">
                    — Suraj Sharma,{" "}
                    <span className="font-normal text-light-on-surface-variant">
                      Founder, Flexewealth
                    </span>
                  </p>
                </div>
              </blockquote>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 items-stretch">
                <article className="rounded-lg bg-light-surface border border-light-outline-variant p-6 flex flex-col gap-3 h-full">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded bg-light-primary-container text-light-primary flex items-center justify-center shrink-0">
                      <span
                        className="material-symbols-outlined text-[20px]"
                        aria-hidden="true"
                      >
                        visibility
                      </span>
                    </div>
                    <h3 className="font-title text-title-lg text-light-on-surface">
                      Our Vision
                    </h3>
                  </div>
                  <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                    To become India’s most trusted boutique real estate
                    portfolio partner for Family Offices, HNIs, Investors, and
                    Corporates—redefining property ownership from fragmented,
                    high-friction transactions into a transparent,
                    institutional-grade wealth asset class.
                  </p>
                </article>

                <article className="rounded-lg bg-light-surface border border-light-outline-variant p-6 flex flex-col gap-3 h-full">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded bg-light-primary-container text-light-primary flex items-center justify-center shrink-0">
                      <span
                        className="material-symbols-outlined text-[20px]"
                        aria-hidden="true"
                      >
                        compass_calibration
                      </span>
                    </div>
                    <h3 className="font-title text-title-lg text-light-on-surface">
                      Our Mission
                    </h3>
                  </div>
                  <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                    To protect and compound our clients’ real estate wealth
                    across every market cycle through disciplined entry and exit
                    advisory, creative yield monetization, and meticulous
                    on-ground property stewardship—anchored in fiduciary
                    integrity and uncompromising discretion.
                  </p>
                </article>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Operating Philosophy / Why Flexewealth */}
      <section className="bg-light-surface py-section-sm lg:py-section-lg border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-5 md:px-page-margin">
          <div className="max-w-3xl mb-12 flex flex-col gap-3">
            <p className="font-label text-label-md tracking-wider uppercase text-light-primary">
              OUR OPERATING PRINCIPLES
            </p>
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface text-balance">
              Why Discerning Capital Chooses a Dedicated Partner.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            {WHY_FLEXWEALTH.map((item) => (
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

      {/* The Flex Family Ecosystem */}
      <section className="bg-light-surface-container-low py-section-sm lg:py-section-lg border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-5 md:px-page-margin">
          <div className="max-w-3xl mb-10 flex flex-col gap-2.5">
            <p className="font-label text-label-md tracking-wider uppercase text-light-primary">
              THE FLEX FAMILY ECOSYSTEM
            </p>
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface text-balance">
              Grounded in Real-World Operating Experience Across Three Pillars.
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
              Led by Suraj Sharma, Flexewealth draws institutional market
              intelligence and operational rigor from two established sister
              businesses in the Flex Family.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {ECOSYSTEM_PILLARS.map((pillar) => (
              <article
                key={pillar.title}
                className={`rounded-lg p-6 flex flex-col justify-between gap-4 h-full border bg-light-surface ${
                  pillar.featured
                    ? "border-light-primary"
                    : "border-light-outline-variant hover:border-light-primary transition-colors duration-state-change"
                }`}
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="w-10 h-10 rounded bg-light-primary-container text-light-primary flex items-center justify-center shrink-0">
                      <span
                        className="material-symbols-outlined text-[20px]"
                        aria-hidden="true"
                      >
                        {pillar.icon}
                      </span>
                    </div>
                    <span
                      className={`inline-flex items-center rounded-full px-3 py-1 font-label text-label-md ${
                        pillar.featured
                          ? "bg-light-primary-container text-light-on-primary-container"
                          : "bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant"
                      }`}
                    >
                      {pillar.badge}
                    </span>
                  </div>
                  <h3 className="font-headline text-headline-sm text-light-on-surface">
                    {pillar.title}
                  </h3>
                  <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                    {pillar.description}
                  </p>
                </div>
                <div className="pt-4 border-t border-light-outline-variant">
                  <a
                    href={pillar.href}
                    target={pillar.featured ? undefined : "_blank"}
                    rel={pillar.featured ? undefined : "noopener noreferrer"}
                    className="inline-flex items-center gap-1.5 font-label text-label-lg text-light-primary hover:text-light-primary-hover transition-colors duration-state-change"
                  >
                    <span>{pillar.linkLabel}</span>
                    <span
                      className="material-symbols-outlined text-[16px]"
                      aria-hidden="true"
                    >
                      open_in_new
                    </span>
                  </a>
                </div>
              </article>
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

      {/* Gurugram Presence & Consultation CTA */}
      <section className="bg-light-surface py-section-sm lg:py-section-lg">
        <div className="max-w-7xl mx-auto px-5 md:px-page-margin">
          <div className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-8 md:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 flex flex-col gap-3">
              <p className="font-label text-label-md tracking-wider uppercase text-light-primary">
                OUR PRESENCE IN GURUGRAM
              </p>
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Rooted On-Ground in Gurugram &amp; Delhi NCR.
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 font-body text-body-sm text-light-on-surface-variant">
                <div className="rounded-md bg-light-surface border border-light-outline-variant p-4">
                  <p className="font-label text-label-md text-light-on-surface mb-1">
                    Corporate Office
                  </p>
                  <p>{settings.site_global.corporateOfficeAddress}</p>
                </div>
                <div className="rounded-md bg-light-surface border border-light-outline-variant p-4">
                  <p className="font-label text-label-md text-light-on-surface mb-1">
                    Registered Office
                  </p>
                  <p>{settings.site_global.registeredOfficeAddress}</p>
                </div>
              </div>
            </div>
            <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col gap-3">
              <Link
                href="/#book-call"
                className="inline-flex items-center justify-center gap-2 rounded bg-light-primary hover:bg-light-primary-hover text-light-on-primary px-6 py-3 min-h-11 font-label text-label-lg transition-colors duration-state-change"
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
                className="inline-flex items-center justify-center gap-2 rounded bg-light-surface hover:bg-light-primary-container text-light-primary border border-light-primary px-6 py-3 min-h-11 font-label text-label-lg transition-colors duration-state-change"
              >
                <span>Partner With Us</span>
              </InquiryTriggerButton>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
