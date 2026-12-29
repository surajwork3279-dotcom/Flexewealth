import type { Metadata } from "next";
import Link from "next/link";
import { SectionRenderer } from "@/components/sections/SectionRenderer";
import { JsonLdScripts } from "@/components/seo/JsonLdScripts";
import { getPageBySlugUncached } from "@/lib/db/pages";
import { getAllSettingsUncached } from "@/lib/db/settings";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { resolveRenderedPageSchemas } from "@/lib/seo/schema-validator";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const [page, settings] = await Promise.all([
    getPageBySlugUncached("/terms-and-conditions"),
    getAllSettingsUncached(),
  ]);
  return buildPageMetadata({
    title: page?.title || "Terms & Conditions",
    description:
      page?.content.intro ||
      "Terms governing the use of Flexewealth advisory materials, consultation scheduling, and real estate portfolio management engagements.",
    slug: "/terms-and-conditions",
    seo: page?.seo,
    globalSettings: settings.site_global,
    trackingSettings: settings.tracking,
  });
}

const TERMS_SECTIONS = [
  {
    title: "1. Advisory Scope & No Public Offer",
    body: "Materials published on this website—including journal notes, mandate frameworks, and asset class overviews—are provided for informational purposes only and do not constitute a public solicitation, legal opinion, or tax advice. Formal advisory, transaction structuring, or property management engagements commence strictly under a signed bilateral mandate agreement.",
  },
  {
    title: "2. Conflict-Free Representation",
    body: "Flexewealth maintains strict separation between asset-owner monetization mandates and corporate tenant representation mandates. Any potential conflict of interest is disclosed transparently in writing prior to executing a transaction or lease advisory engagement.",
  },
  {
    title: "3. Independent Legal & Tax Verification",
    body: "While Flexewealth coordinates technical, title, and compliance due diligence with qualified domain specialists across Gurugram and Delhi NCR, clients are advised to rely on formal written opinions from appointed legal counsel and chartered accountants prior to executing conveyance deeds or capital commitments.",
  },
  {
    title: "4. Intellectual Property",
    body: "All branding, written frameworks, visual systems, and editorial content on this site belong to Flexewealth (A Flexettle Initiative · Gangaur Realtech and Relocations Pvt Ltd) and may not be reproduced or redistributed commercially without prior written consent.",
  },
  {
    title: "5. Governing Law & Jurisdiction",
    body: "These terms and any disputes arising out of the use of this website are governed by the laws of India, subject to the exclusive jurisdiction of the competent courts in Gurugram, Haryana.",
  },
];

export default async function TermsAndConditionsPage() {
  const [page, settings] = await Promise.all([
    getPageBySlugUncached("/terms-and-conditions"),
    getAllSettingsUncached(),
  ]);
  const schemas = page
    ? resolveRenderedPageSchemas(page, settings.global_faqs)
    : [];

  return (
    <main className="flex-1 bg-light-surface">
      <JsonLdScripts schemas={schemas} />
      <section className="bg-light-surface py-section-sm lg:py-section-lg border-b border-light-outline-variant">
        <div className="max-w-4xl mx-auto px-5 md:px-page-margin flex flex-col gap-3">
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
            {page?.content.eyebrow || "LEGAL & ENGAGEMENT TERMS"}
          </p>
          <h1 className="font-headline text-display-lg-mobile md:text-headline-lg text-light-on-surface">
            {page?.content.h1 || "Terms & Conditions"}
          </h1>
          <p className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
            Last Updated: December 2026 • Flexewealth (A Flexettle Initiative)
          </p>
        </div>
      </section>

      <section className="bg-light-surface-container-low py-section-sm lg:py-section-lg">
        <div className="max-w-4xl mx-auto px-5 md:px-page-margin flex flex-col gap-6">
          {TERMS_SECTIONS.map((section) => (
            <article
              key={section.title}
              className="rounded-lg bg-light-surface border border-light-outline-variant p-6 md:p-8 flex flex-col gap-3"
            >
              <h2 className="font-headline text-headline-sm text-light-on-surface">
                {section.title}
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                {section.body}
              </p>
            </article>
          ))}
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
