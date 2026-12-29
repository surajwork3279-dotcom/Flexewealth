import Link from "next/link";
import { CalBookingEmbed } from "@/components/CalBookingEmbed";
import { WHATSAPP_URL } from "@/data/content";
import type {
  GlobalFaqItem,
  PageSection,
  TestimonialItem,
} from "@/lib/cms/types";
import { TestimonialsCarouselClient } from "./TestimonialsCarouselClient";

interface SectionRendererProps {
  sections: PageSection[];
  globalTestimonials?: TestimonialItem[];
  globalFaqs?: GlobalFaqItem[];
  whatsappUrl?: string;
}

function surfaceClasses(surface: "white" | "slate"): string {
  return surface === "slate"
    ? "bg-light-surface-container-low"
    : "bg-light-surface";
}

function SmartActionLink({
  href,
  className,
  children,
}: {
  href: string;
  className: string;
  children: React.ReactNode;
}) {
  if (!href) return null;
  if (/^https?:\/\//i.test(href)) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
      >
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

export function SectionRenderer({
  sections,
  globalTestimonials = [],
  globalFaqs = [],
  whatsappUrl = WHATSAPP_URL,
}: SectionRendererProps) {
  const visibleSections = (sections || []).filter((s) => s.visible !== false);
  if (visibleSections.length === 0) return null;

  return (
    <>
      {visibleSections.map((section) => {
        const bgClass = surfaceClasses(section.surface);

        switch (section.type) {
          case "banner": {
            const isCenter = section.alignment === "center";
            const HeadingTag = section.headingLevel === "h1" ? "h1" : "h2";
            return (
              <section
                key={section.id}
                className={`${bgClass} py-section-sm lg:py-section-lg border-b border-light-outline-variant`}
              >
                <div className="max-w-7xl mx-auto px-5 md:px-page-margin">
                  <div
                    className={`grid grid-cols-1 gap-10 items-center ${
                      section.imageUrl && !isCenter
                        ? "lg:grid-cols-12"
                        : ""
                    }`}
                  >
                    <div
                      className={`flex flex-col gap-5 ${
                        isCenter
                          ? "max-w-4xl mx-auto text-center items-center"
                          : section.imageUrl
                            ? "lg:col-span-7"
                            : "max-w-3xl"
                      }`}
                    >
                      {section.eyebrow && (
                        <span className="inline-flex w-fit items-center px-3 py-1 rounded-full bg-light-primary-container text-light-on-primary-container font-label text-label-md">
                          {section.eyebrow}
                        </span>
                      )}
                      <HeadingTag className="font-headline text-display-lg-mobile md:text-display-lg text-light-on-surface text-balance">
                        {section.heading}
                      </HeadingTag>
                      {section.subheading && (
                        <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
                          {section.subheading}
                        </p>
                      )}
                      {(section.primaryCtaLabel || section.secondaryCtaLabel) && (
                        <div
                          className={`flex flex-wrap items-center gap-3 pt-1 ${
                            isCenter ? "justify-center" : ""
                          }`}
                        >
                          {section.primaryCtaLabel && section.primaryCtaHref && (
                            <SmartActionLink
                              href={section.primaryCtaHref}
                              className="inline-flex items-center justify-center gap-2 rounded bg-light-primary hover:bg-light-primary-hover text-light-on-primary px-6 py-3 min-h-11 font-label text-label-lg transition-colors duration-state-change"
                            >
                              <span>{section.primaryCtaLabel}</span>
                            </SmartActionLink>
                          )}
                          {section.secondaryCtaLabel &&
                            section.secondaryCtaHref && (
                              <SmartActionLink
                                href={section.secondaryCtaHref}
                                className="inline-flex items-center justify-center gap-2 rounded bg-light-surface hover:bg-light-primary-container text-light-primary border border-light-primary px-6 py-3 min-h-11 font-label text-label-lg transition-colors duration-state-change"
                              >
                                <span>{section.secondaryCtaLabel}</span>
                              </SmartActionLink>
                            )}
                        </div>
                      )}
                    </div>

                    {section.imageUrl && (
                      <div
                        className={
                          isCenter ? "max-w-4xl mx-auto w-full" : "lg:col-span-5"
                        }
                      >
                        <figure className="rounded-lg border border-light-outline-variant bg-light-surface overflow-hidden">
                          <img
                            src={section.imageUrl}
                            alt={section.imageAlt || section.heading}
                            width={1200}
                            height={800}
                            decoding="async"
                            className="w-full aspect-[4/3] object-cover"
                          />
                          {section.imageCaption && (
                            <figcaption className="px-4 py-2.5 border-t border-light-outline-variant font-body text-body-sm text-light-on-surface-variant">
                              {section.imageCaption}
                            </figcaption>
                          )}
                        </figure>
                      </div>
                    )}
                  </div>
                </div>
              </section>
            );
          }

          case "text_image": {
            const mediaLeft = section.mediaPosition === "left";
            return (
              <section
                key={section.id}
                className={`${bgClass} py-section-sm lg:py-section-lg border-b border-light-outline-variant`}
              >
                <div className="max-w-7xl mx-auto px-5 md:px-page-margin grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
                  <div
                    className={`lg:col-span-6 flex flex-col gap-4 ${
                      mediaLeft ? "lg:order-2" : "lg:order-1"
                    }`}
                  >
                    {section.eyebrow && (
                      <p className="font-label text-label-md tracking-wider uppercase text-light-primary">
                        {section.eyebrow}
                      </p>
                    )}
                    {section.heading && (
                      <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface text-balance">
                        {section.heading}
                      </h2>
                    )}
                    {section.bodyHtml && (
                      <div
                        className="blog-prose"
                        dangerouslySetInnerHTML={{ __html: section.bodyHtml }}
                      />
                    )}
                    {section.ctaLabel && section.ctaHref && (
                      <div className="pt-2">
                        <SmartActionLink
                          href={section.ctaHref}
                          className="inline-flex items-center gap-2 rounded bg-light-primary hover:bg-light-primary-hover text-light-on-primary px-6 py-3 min-h-11 font-label text-label-lg transition-colors duration-state-change"
                        >
                          <span>{section.ctaLabel}</span>
                          <span
                            className="material-symbols-outlined text-[18px]"
                            aria-hidden="true"
                          >
                            arrow_forward
                          </span>
                        </SmartActionLink>
                      </div>
                    )}
                  </div>

                  {section.imageUrl && (
                    <div
                      className={`lg:col-span-6 ${
                        mediaLeft ? "lg:order-1" : "lg:order-2"
                      }`}
                    >
                      <figure className="rounded-lg border border-light-outline-variant bg-light-surface overflow-hidden">
                        <img
                          src={section.imageUrl}
                          alt={section.imageAlt || section.heading}
                          width={1200}
                          height={800}
                          loading="lazy"
                          decoding="async"
                          className="w-full aspect-[4/3] object-cover"
                        />
                        {section.imageCaption && (
                          <figcaption className="px-4 py-2.5 border-t border-light-outline-variant font-body text-body-sm text-light-on-surface-variant">
                            {section.imageCaption}
                          </figcaption>
                        )}
                      </figure>
                    </div>
                  )}
                </div>
              </section>
            );
          }

          case "services_grid": {
            const colClass =
              section.columns === 2
                ? "grid-cols-1 md:grid-cols-2"
                : "grid-cols-1 md:grid-cols-3";
            return (
              <section
                key={section.id}
                className={`${bgClass} py-section-sm lg:py-section-lg border-b border-light-outline-variant`}
              >
                <div className="max-w-7xl mx-auto px-5 md:px-page-margin">
                  <div className="max-w-3xl mb-10 flex flex-col gap-3">
                    {section.eyebrow && (
                      <p className="font-label text-label-md tracking-wider uppercase text-light-primary">
                        {section.eyebrow}
                      </p>
                    )}
                    {section.heading && (
                      <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface text-balance">
                        {section.heading}
                      </h2>
                    )}
                    {section.intro && (
                      <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
                        {section.intro}
                      </p>
                    )}
                  </div>

                  <div className={`grid ${colClass} gap-6 items-stretch`}>
                    {(section.cards || []).map((card) => (
                      <article
                        key={card.id}
                        className="rounded-lg bg-light-surface border border-light-outline-variant overflow-hidden flex flex-col justify-between h-full"
                      >
                        <div>
                          {card.imageUrl && (
                            <img
                              src={card.imageUrl}
                              alt={card.imageAlt || card.title}
                              width={800}
                              height={500}
                              loading="lazy"
                              decoding="async"
                              className="w-full aspect-[16/10] object-cover border-b border-light-outline-variant"
                            />
                          )}
                          <div className="p-6 flex flex-col gap-3.5">
                            <div className="flex items-center justify-between gap-3">
                              <div className="w-10 h-10 rounded bg-light-primary-container text-light-primary flex items-center justify-center shrink-0">
                                <span
                                  className="material-symbols-outlined text-[20px]"
                                  aria-hidden="true"
                                >
                                  {card.icon || "domain"}
                                </span>
                              </div>
                              {card.badge && (
                                <span className="inline-flex items-center px-3 py-1 rounded-full bg-light-primary-container text-light-on-primary-container font-label text-label-md">
                                  {card.badge}
                                </span>
                              )}
                            </div>
                            <h3 className="font-headline text-headline-sm text-light-on-surface">
                              {card.title}
                            </h3>
                            {card.description && (
                              <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                                {card.description}
                              </p>
                            )}
                            {card.bullets && card.bullets.length > 0 && (
                              <ul className="flex flex-col gap-2 pt-1">
                                {card.bullets
                                  .filter(Boolean)
                                  .map((bullet, idx) => (
                                    <li
                                      key={idx}
                                      className="flex items-start gap-2 font-body text-body-sm text-light-on-surface-variant"
                                    >
                                      <span
                                        className="material-symbols-outlined text-[16px] text-light-primary shrink-0 mt-0.5"
                                        aria-hidden="true"
                                      >
                                        check_circle
                                      </span>
                                      <span>{bullet}</span>
                                    </li>
                                  ))}
                              </ul>
                            )}
                          </div>
                        </div>

                        {card.ctaLabel && card.ctaHref && (
                          <div className="px-6 py-4 border-t border-light-outline-variant">
                            <SmartActionLink
                              href={card.ctaHref}
                              className="inline-flex items-center gap-1.5 font-label text-label-lg text-light-primary hover:text-light-primary-hover transition-colors duration-state-change"
                            >
                              <span>{card.ctaLabel}</span>
                              <span
                                className="material-symbols-outlined text-[18px]"
                                aria-hidden="true"
                              >
                                arrow_forward
                              </span>
                            </SmartActionLink>
                          </div>
                        )}
                      </article>
                    ))}
                  </div>
                </div>
              </section>
            );
          }

          case "location_block": {
            return (
              <section
                key={section.id}
                className={`${bgClass} py-section-sm lg:py-section-lg border-b border-light-outline-variant`}
              >
                <div className="max-w-7xl mx-auto px-5 md:px-page-margin">
                  <div className="max-w-3xl mb-10 flex flex-col gap-3">
                    {section.eyebrow && (
                      <p className="font-label text-label-md tracking-wider uppercase text-light-primary">
                        {section.eyebrow}
                      </p>
                    )}
                    {section.heading && (
                      <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface text-balance">
                        {section.heading}
                      </h2>
                    )}
                    {section.intro && (
                      <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
                        {section.intro}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
                    {(section.locations || []).map((loc) => (
                      <article
                        key={loc.id}
                        className="rounded-lg bg-light-surface border border-light-outline-variant overflow-hidden flex flex-col justify-between h-full"
                      >
                        <div>
                          {loc.imageUrl && (
                            <figure className="border-b border-light-outline-variant">
                              <img
                                src={loc.imageUrl}
                                alt={loc.imageAlt || loc.name}
                                width={1000}
                                height={625}
                                loading="lazy"
                                decoding="async"
                                className="w-full aspect-[16/10] object-cover"
                              />
                              {loc.imageCaption && (
                                <figcaption className="px-4 py-2 font-body text-body-sm text-light-on-surface-variant bg-light-surface-container-low">
                                  {loc.imageCaption}
                                </figcaption>
                              )}
                            </figure>
                          )}
                          <div className="p-6 flex flex-col gap-3">
                            {loc.badges && loc.badges.length > 0 && (
                              <div className="flex flex-wrap gap-2">
                                {loc.badges.filter(Boolean).map((badge, i) => (
                                  <span
                                    key={i}
                                    className="inline-flex items-center px-3 py-1 rounded-full bg-light-primary-container text-light-on-primary-container font-label text-label-md"
                                  >
                                    {badge}
                                  </span>
                                ))}
                              </div>
                            )}
                            <h3 className="font-headline text-headline-sm text-light-on-surface">
                              {loc.name}
                            </h3>
                            {loc.tagline && (
                              <p className="font-title text-title-md text-light-primary">
                                {loc.tagline}
                              </p>
                            )}
                            {loc.address && (
                              <p className="font-body text-body-sm text-light-on-surface-variant flex items-start gap-1.5">
                                <span
                                  className="material-symbols-outlined text-[16px] text-light-primary shrink-0 mt-0.5"
                                  aria-hidden="true"
                                >
                                  location_on
                                </span>
                                <span>{loc.address}</span>
                              </p>
                            )}
                            {loc.highlights && loc.highlights.length > 0 && (
                              <ul className="flex flex-col gap-2 pt-2">
                                {loc.highlights.filter(Boolean).map((h, i) => (
                                  <li
                                    key={i}
                                    className="flex items-start gap-2 font-body text-body-sm text-light-on-surface-variant"
                                  >
                                    <span
                                      className="material-symbols-outlined text-[16px] text-light-primary shrink-0 mt-0.5"
                                      aria-hidden="true"
                                    >
                                      verified
                                    </span>
                                    <span>{h}</span>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        </div>

                        {(loc.ctaLabel || loc.mapLink) && (
                          <div className="px-6 py-4 border-t border-light-outline-variant flex flex-wrap items-center justify-between gap-3">
                            {loc.ctaLabel && loc.ctaHref && (
                              <SmartActionLink
                                href={loc.ctaHref}
                                className="inline-flex items-center gap-1.5 font-label text-label-lg text-light-primary hover:text-light-primary-hover transition-colors duration-state-change"
                              >
                                <span>{loc.ctaLabel}</span>
                                <span
                                  className="material-symbols-outlined text-[18px]"
                                  aria-hidden="true"
                                >
                                  arrow_forward
                                </span>
                              </SmartActionLink>
                            )}
                            {loc.mapLink && (
                              <a
                                href={loc.mapLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-label text-label-md text-light-on-surface-variant hover:text-light-primary"
                              >
                                <span>View Map</span>
                                <span
                                  className="material-symbols-outlined text-[15px]"
                                  aria-hidden="true"
                                >
                                  open_in_new
                                </span>
                              </a>
                            )}
                          </div>
                        )}
                      </article>
                    ))}
                  </div>
                </div>
              </section>
            );
          }

          case "testimonials": {
            const list =
              section.source === "global"
                ? globalTestimonials
                : section.items || [];
            if (list.length === 0) return null;
            return (
              <section
                key={section.id}
                className={`${bgClass} py-section-sm lg:py-section-lg border-b border-light-outline-variant`}
              >
                <div className="max-w-7xl mx-auto px-5 md:px-page-margin">
                  <div className="max-w-3xl mb-10 flex flex-col gap-3">
                    {section.eyebrow && (
                      <p className="font-label text-label-md tracking-wider uppercase text-light-primary">
                        {section.eyebrow}
                      </p>
                    )}
                    {section.heading && (
                      <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface text-balance">
                        {section.heading}
                      </h2>
                    )}
                    {section.intro && (
                      <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
                        {section.intro}
                      </p>
                    )}
                  </div>
                  <TestimonialsCarouselClient items={list} />
                </div>
              </section>
            );
          }

          case "faq": {
            const faqs =
              section.source === "global" ? globalFaqs : section.items || [];
            if (faqs.length === 0) return null;
            return (
              <section
                key={section.id}
                className={`${bgClass} py-section-sm lg:py-section-lg border-b border-light-outline-variant`}
              >
                <div className="max-w-4xl mx-auto px-5 md:px-page-margin">
                  <div className="mb-8 flex flex-col gap-2.5">
                    {section.eyebrow && (
                      <p className="font-label text-label-md tracking-wider uppercase text-light-primary">
                        {section.eyebrow}
                      </p>
                    )}
                    {section.heading && (
                      <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
                        {section.heading}
                      </h2>
                    )}
                    {section.intro && (
                      <p className="font-body text-body-md text-light-on-surface-variant">
                        {section.intro}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col divide-y divide-light-outline-variant rounded-md border border-light-outline-variant bg-light-surface">
                    {faqs.map((faq, idx) => (
                      <details
                        key={faq.id || idx}
                        className="group"
                        open={faq.defaultOpen ?? idx === 0}
                      >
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
            );
          }

          case "cta": {
            return (
              <section
                key={section.id}
                className={`${bgClass} py-section-sm lg:py-section-lg border-b border-light-outline-variant`}
              >
                <div className="max-w-7xl mx-auto px-5 md:px-page-margin">
                  <div className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-8 md:p-10 flex flex-col gap-6">
                    <div className="max-w-3xl flex flex-col gap-3">
                      {section.eyebrow && (
                        <p className="font-label text-label-md tracking-wider uppercase text-light-primary">
                          {section.eyebrow}
                        </p>
                      )}
                      {section.heading && (
                        <h2 className="font-headline text-headline-lg-mobile md:text-headline-md text-light-on-surface text-balance">
                          {section.heading}
                        </h2>
                      )}
                      {section.copy && (
                        <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
                          {section.copy}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      {section.primaryCtaLabel && section.primaryCtaHref && (
                        <SmartActionLink
                          href={section.primaryCtaHref}
                          className="inline-flex items-center justify-center gap-2 rounded bg-light-primary hover:bg-light-primary-hover text-light-on-primary px-6 py-3 min-h-11 font-label text-label-lg transition-colors duration-state-change"
                        >
                          <span>{section.primaryCtaLabel}</span>
                        </SmartActionLink>
                      )}
                      {section.secondaryCtaLabel && section.secondaryCtaHref && (
                        <SmartActionLink
                          href={section.secondaryCtaHref}
                          className="inline-flex items-center justify-center gap-2 rounded bg-light-surface hover:bg-light-primary-container text-light-primary border border-light-primary px-6 py-3 min-h-11 font-label text-label-lg transition-colors duration-state-change"
                        >
                          <span>{section.secondaryCtaLabel}</span>
                        </SmartActionLink>
                      )}
                      {section.showWhatsAppAction && (
                        <a
                          href={whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-2 rounded bg-light-surface hover:border-light-primary hover:text-light-primary text-light-on-surface border border-light-outline-variant px-5 py-3 min-h-11 font-label text-label-lg transition-colors duration-state-change"
                        >
                          <span
                            className="material-symbols-outlined text-[18px] text-light-primary"
                            aria-hidden="true"
                          >
                            chat
                          </span>
                          <span>Chat on WhatsApp</span>
                        </a>
                      )}
                    </div>

                    {section.showCalEmbed && (
                      <div className="pt-2">
                        <CalBookingEmbed />
                      </div>
                    )}
                  </div>
                </div>
              </section>
            );
          }

          case "rich_text": {
            return (
              <section
                key={section.id}
                className={`${bgClass} py-section-sm lg:py-section-lg border-b border-light-outline-variant`}
              >
                <div className="max-w-4xl mx-auto px-5 md:px-page-margin flex flex-col gap-4">
                  {section.eyebrow && (
                    <p className="font-label text-label-md tracking-wider uppercase text-light-primary">
                      {section.eyebrow}
                    </p>
                  )}
                  {section.heading && (
                    <h2 className="font-headline text-headline-lg-mobile md:text-headline-md text-light-on-surface">
                      {section.heading}
                    </h2>
                  )}
                  <div
                    className="blog-prose overflow-x-auto"
                    dangerouslySetInnerHTML={{
                      __html: section.bodyHtml || "<p></p>",
                    }}
                  />
                </div>
              </section>
            );
          }
        }
      })}
    </>
  );
}
