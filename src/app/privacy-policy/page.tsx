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
    getPageBySlugUncached("/privacy-policy"),
    getAllSettingsUncached(),
  ]);
  return buildPageMetadata({
    title: page?.title || "Privacy Policy",
    description:
      page?.content.intro ||
      "How Flexewealth (A Flexettle Initiative) safeguards client confidentiality, consultation records, and personal data.",
    slug: "/privacy-policy",
    seo: page?.seo,
    globalSettings: settings.site_global,
    trackingSettings: settings.tracking,
  });
}

const POLICY_SECTIONS = [
  {
    title: "1. Confidentiality & Institutional Discretion",
    body: "Flexewealth (A Flexettle Initiative) treats client confidentiality as a foundational obligation. Information shared during portfolio consultations, mandate scoping, property evaluations, or direct correspondence is used solely to advise you and coordinate requested services across Gurugram and Delhi NCR.",
  },
  {
    title: "2. Information We Collect",
    body: "When you schedule a 1-on-1 video consultation or contact our principal desk via WhatsApp or inquiry form, we collect only the contact and mandate details you explicitly provide—such as your name, work or private email address, preferred consultation slot, and portfolio focus.",
  },
  {
    title: "3. How We Use Your Information",
    body: "We use your details exclusively to schedule and conduct requested advisory sessions, prepare relevant micro-market research or due-diligence briefs, and respond to ongoing portfolio management inquiries. We never sell, rent, or distribute client records to third-party brokers or marketing lists.",
  },
  {
    title: "4. Data Retention & Security",
    body: "Mandate documentation and consultation records are maintained under restricted principal-level access controls. You may request access to, correction of, or deletion of your contact information at any time by reaching out to our Gurugram corporate office.",
  },
  {
    title: "5. Contact for Privacy Matters",
    body: "Corporate Office: 1st Floor, Plot No 44, Sector 44, near HUDA City Centre, Gurugram, Haryana, India 122003. Registered Office: 505, 5th Floor, Eros City Square, Sector 49, Rosewood City, Gurugram, Haryana, India 122018.",
  },
];

export default async function PrivacyPolicyPage() {
  const [page, settings] = await Promise.all([
    getPageBySlugUncached("/privacy-policy"),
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
            {page?.content.eyebrow || "GOVERNANCE & PRIVACY"}
          </p>
          <h1 className="font-headline text-display-lg-mobile md:text-headline-lg text-light-on-surface">
            {page?.content.h1 || "Privacy Policy"}
          </h1>
          <p className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
            Effective Date: December 2026 • Flexewealth (A Flexettle Initiative)
          </p>
        </div>
      </section>

      <section className="bg-light-surface-container-low py-section-sm lg:py-section-lg">
        <div className="max-w-4xl mx-auto px-5 md:px-page-margin flex flex-col gap-6">
          {POLICY_SECTIONS.map((section) => (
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
