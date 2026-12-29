import type { Metadata } from "next";
import Link from "next/link";
import { InquiryTriggerButton } from "@/components/InquiryTriggerButton";
import { SectionRenderer } from "@/components/sections/SectionRenderer";
import { JsonLdScripts } from "@/components/seo/JsonLdScripts";
import { getPageBySlugUncached } from "@/lib/db/pages";
import { getAllSettingsUncached } from "@/lib/db/settings";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { resolveRenderedPageSchemas } from "@/lib/seo/schema-validator";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const [page, settings] = await Promise.all([
    getPageBySlugUncached("/careers"),
    getAllSettingsUncached(),
  ]);
  return buildPageMetadata({
    title: page?.title || "Careers",
    description:
      page?.content.intro ||
      "Explore institutional real estate advisory, asset management, and underwriting roles with Flexewealth in Gurugram, Delhi NCR.",
    slug: "/careers",
    seo: page?.seo,
    globalSettings: settings.site_global,
    trackingSettings: settings.tracking,
  });
}

const OPEN_TRACKS = [
  {
    icon: "analytics",
    badge: "Advisory & Underwriting",
    title: "Real Estate Investment Analyst",
    location: "Sector 44, Gurugram",
    summary:
      "Build micro-market rent benchmarks, cap-rate models, and title/compliance checklists supporting Family Office and HNI acquisition mandates.",
  },
  {
    icon: "handshake",
    badge: "Corporate Leasing",
    title: "Associate — Tenant Representation",
    location: "Sector 44, Gurugram",
    summary:
      "Lead space discovery, lease financial comparisons, and commercial negotiations for multinational corporate occupiers across Delhi NCR.",
  },
  {
    icon: "engineering",
    badge: "Asset Stewardship",
    title: "Property Operations & Upkeep Lead",
    location: "Gurugram & Delhi NCR",
    summary:
      "Oversee preventive maintenance, vendor SLAs, technical audits, and tenant renewals across our managed commercial and luxury residential portfolio.",
  },
];

export default async function CareersPage() {
  const [page, settings] = await Promise.all([
    getPageBySlugUncached("/careers"),
    getAllSettingsUncached(),
  ]);
  const schemas = page
    ? resolveRenderedPageSchemas(page, settings.global_faqs)
    : [];

  return (
    <main className="flex-1 bg-light-surface">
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
              <span>Back to Home</span>
            </Link>
            <p className="font-label text-label-md tracking-wider uppercase text-light-primary">
              {page?.content.eyebrow || "CAREERS AT FLEXEWEALTH"}
            </p>
            <h1 className="font-headline text-display-lg-mobile md:text-display-lg text-light-on-surface text-balance">
              {page?.content.h1 ||
                "Build an Institutional Career in Private Real Estate Stewardship."}
            </h1>
            <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
              {page?.content.intro ||
                "We operate a lean, principal-led practice in Gurugram where rigor, discretion, and long-term client alignment matter far more than transactional volume."}
            </p>
          </div>
        </div>
      </section>

      <section className="bg-light-surface-container-low py-section-sm lg:py-section-lg border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-5 md:px-page-margin">
          <div className="max-w-3xl mb-10 flex flex-col gap-2">
            <p className="font-label text-label-md tracking-wider uppercase text-light-primary">
              PRACTICE TRACKS
            </p>
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
              Current Opportunities
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {OPEN_TRACKS.map((role) => (
              <article
                key={role.title}
                className="rounded-lg bg-light-surface border border-light-outline-variant p-6 flex flex-col justify-between gap-5 h-full"
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="w-10 h-10 rounded bg-light-primary-container text-light-primary flex items-center justify-center shrink-0">
                      <span
                        className="material-symbols-outlined text-[20px]"
                        aria-hidden="true"
                      >
                        {role.icon}
                      </span>
                    </div>
                    <span className="inline-flex items-center rounded-full bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant px-3 py-1 font-label text-label-md">
                      {role.badge}
                    </span>
                  </div>
                  <h3 className="font-headline text-headline-sm text-light-on-surface">
                    {role.title}
                  </h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant flex items-center gap-1.5">
                    <span
                      className="material-symbols-outlined text-[16px]"
                      aria-hidden="true"
                    >
                      location_on
                    </span>
                    {role.location}
                  </p>
                  <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                    {role.summary}
                  </p>
                </div>
                <div className="pt-4 border-t border-light-outline-variant">
                  <InquiryTriggerButton
                    type="careers"
                    context={role.title}
                    className="inline-flex items-center gap-1.5 min-h-[44px] font-label text-label-lg text-light-primary hover:text-light-primary-hover transition-colors duration-state-change"
                  >
                    <span>Express Interest</span>
                    <span
                      className="material-symbols-outlined text-[18px]"
                      aria-hidden="true"
                    >
                      arrow_forward
                    </span>
                  </InquiryTriggerButton>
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
    </main>
  );
}
