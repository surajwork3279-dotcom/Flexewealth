import Link from "next/link";
import { ClientMandatesSection } from "@/components/ClientMandatesSection";
import { ConsultationBookingWidget } from "@/components/ConsultationBookingWidget";
import { JournalSection } from "@/components/JournalSection";
import {
  ASSET_CLASSES,
  ECOSYSTEM_PILLARS,
  FAQ_ITEMS,
  SERVICE_PILLARS,
  WHY_FLEXWEALTH,
} from "@/data/content";
import { getPublishedBlogs } from "@/lib/blogs/storage";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const publishedBlogs = await getPublishedBlogs();

  return (
    <main id="top" className="flex-1">
      {/* Section 1: Hero Section */}
      <section className="relative w-full md:min-h-[calc(100svh-7.25rem)] flex items-center justify-center overflow-hidden bg-light-surface pt-10 pb-24 md:py-24 border-b border-light-outline-variant">
        <img
          src="/images/hero-bg.webp"
          alt=""
          width={1376}
          height={768}
          fetchPriority="high"
          decoding="async"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-25 pointer-events-none"
        />
        <div className="relative z-10 w-full max-w-5xl mx-auto px-5 md:px-page-margin text-center flex flex-col items-center gap-6">
          <span
            className="inline-flex items-center px-3 py-1 rounded-full bg-light-primary-container text-light-on-primary-container font-label text-label-md"
            data-design-text-token="label-md"
          >
            Real Estate Portfolio Management · Gurugram &amp; Delhi NCR
          </span>

          <h1
            className="font-headline text-display-lg-mobile md:text-display-lg text-light-on-surface text-balance max-w-4xl"
            data-design-text-token="display-lg"
          >
            Institutional Discipline for Private &amp; Corporate Real Estate
            Portfolios.
          </h1>

          <p
            className="font-body text-body-lg text-light-on-surface-variant max-w-2xl text-pretty"
            data-design-text-token="body-lg"
          >
            Flexewealth advises Family Offices, HNIs, Private Investors, and
            Corporates on strategic real estate investments, yield monetization,
            and end-to-end asset stewardship—turning physical real estate into a
            compounding, hands-free financial asset.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-4 pt-2">
            {/* COMPONENT: button-with-icon */}
            <a
              href="#book-call"
              data-component-id="button-with-icon"
              data-component-type="button"
              data-component-variant="with-icon"
              className="inline-flex items-center justify-center gap-2 rounded bg-light-primary hover:bg-light-primary-hover text-light-on-primary px-6 py-3 min-h-11 font-label text-label-lg transition-colors duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
            >
              <span
                className="material-symbols-outlined text-[18px]"
                aria-hidden="true"
              >
                videocam
              </span>
              <span data-design-text-token="label-lg">
                Schedule a 1-on-1 Video Consultation
              </span>
            </a>
          </div>
        </div>
      </section>

      {/* Section 2: Who We Serve */}
      <ClientMandatesSection />

      {/* Section 3: Core Services (The Three Pillars of Flexewealth) */}
      <section
        id="services"
        className="bg-light-surface py-section-sm lg:py-section-lg border-b border-light-outline-variant"
      >
        <div className="max-w-7xl mx-auto px-5 md:px-page-margin">
          <div className="max-w-3xl mb-12 flex flex-col gap-3">
            <p
              className="font-label text-label-md tracking-wider uppercase text-light-primary"
              data-design-text-token="label-md"
            >
              OUR CAPABILITIES
            </p>
            <h2
              className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface text-balance"
              data-design-text-token="headline-lg"
            >
              End-to-End Lifecycle Management Across Every Stage of Ownership.
            </h2>
            <p
              className="font-body text-body-lg text-light-on-surface-variant text-pretty"
              data-design-text-token="body-lg"
            >
              Real estate value is rarely created at a single moment—it is
              engineered across how you buy, how you monetize, how you maintain,
              and when you exit.
            </p>
          </div>

          <div className="flex flex-col gap-8">
            {SERVICE_PILLARS.map((pillar) => (
              <article
                key={pillar.badge}
                className="rounded-lg border border-light-outline-variant bg-light-surface p-6 md:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8"
              >
                <div className="lg:col-span-5 flex flex-col justify-between gap-5">
                  <div className="flex flex-col gap-3">
                    <span
                      className="inline-flex w-fit items-center rounded-full bg-light-primary-container text-light-on-primary-container px-3 py-1 font-label text-label-md tabular-nums"
                      data-design-text-token="label-md"
                    >
                      {pillar.badge}
                    </span>
                    <h3
                      className="font-headline text-headline-md text-light-on-surface"
                      data-design-text-token="headline-md"
                    >
                      <Link
                        href={`/services/${pillar.slug}`}
                        className="hover:text-light-primary transition-colors duration-state-change"
                      >
                        {pillar.title}
                      </Link>
                    </h3>
                    <p
                      className="font-title text-title-md text-light-primary"
                      data-design-text-token="title-md"
                    >
                      {pillar.subtitle}
                    </p>
                    <p
                      className="font-body text-body-md text-light-on-surface-variant text-pretty mt-1"
                      data-design-text-token="body-md"
                    >
                      {pillar.description}
                    </p>
                  </div>
                  <div className="pt-4 border-t border-light-outline-variant">
                    <Link
                      href={`/services/${pillar.slug}`}
                      className="inline-flex items-center gap-1.5 min-h-[44px] font-label text-label-lg text-light-primary hover:text-light-primary-hover transition-colors duration-state-change"
                    >
                      <span data-design-text-token="label-lg">
                        View more services
                      </span>
                      <span
                        className="material-symbols-outlined text-[18px]"
                        aria-hidden="true"
                      >
                        arrow_forward
                      </span>
                    </Link>
                  </div>
                </div>
                <div className="lg:col-span-7 grid grid-cols-1 gap-4">
                  {pillar.items.map((item) => (
                    <div
                      key={item.title}
                      className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-5 flex gap-4"
                    >
                      <div className="w-10 h-10 rounded bg-light-primary-container text-light-primary flex items-center justify-center shrink-0">
                        <span
                          className="material-symbols-outlined text-[20px]"
                          aria-hidden="true"
                        >
                          {item.icon}
                        </span>
                      </div>
                      <div className="flex flex-col gap-1">
                        <h4
                          className="font-title text-title-md text-light-on-surface"
                          data-design-text-token="title-md"
                        >
                          {item.title}
                        </h4>
                        <p
                          className={`font-body text-body-md text-light-on-surface-variant ${
                            item.textBalance ? "text-balance" : ""
                          }`}
                          data-design-text-token="body-md"
                        >
                          {item.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Asset Classes We Manage */}
      <section
        id="asset-classes"
        className="bg-light-surface-container-low py-section-sm lg:py-section-lg border-b border-light-outline-variant"
      >
        <div className="max-w-7xl mx-auto px-5 md:px-page-margin">
          <div className="max-w-3xl mb-12 flex flex-col gap-3">
            <p
              className="font-label text-label-md tracking-wider uppercase text-light-primary"
              data-design-text-token="label-md"
            >
              ASSET CLASSES
            </p>
            <h2
              className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface text-balance"
              data-design-text-token="headline-lg"
            >
              Types of Real Estate We Manage.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {ASSET_CLASSES.map((asset) => (
              <Link
                key={asset.slug}
                href={`/properties/${asset.slug}`}
                className="group rounded-lg border border-light-outline-variant hover:border-light-primary bg-light-surface overflow-hidden flex flex-col justify-between h-full transition-colors duration-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
              >
                <div className="bg-light-surface-container-low overflow-hidden">
                  <img
                    src={asset.image}
                    alt={asset.alt}
                    width={1200}
                    height={800}
                    loading="lazy"
                    decoding="async"
                    className="w-full aspect-[4/3] object-cover"
                  />
                </div>
                <div className="p-6 border-t border-light-outline-variant flex items-center justify-between gap-3">
                  <h3
                    className="font-headline text-headline-sm text-light-on-surface group-hover:text-light-primary transition-colors duration-state-change"
                    data-design-text-token="headline-sm"
                  >
                    {asset.title}
                  </h3>
                  <span
                    className="material-symbols-outlined text-[20px] text-light-primary shrink-0"
                    aria-hidden="true"
                  >
                    arrow_forward
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Section 4: Why Flexewealth */}
      <section
        id="why-flexwealth"
        className="bg-light-surface py-section-sm lg:py-section-lg border-b border-light-outline-variant"
      >
        <div className="max-w-7xl mx-auto px-5 md:px-page-margin">
          <div className="max-w-3xl mb-12 flex flex-col gap-3">
            <p
              className="font-label text-label-md tracking-wider uppercase text-light-primary"
              data-design-text-token="label-md"
            >
              WHY FLEXEWEALTH
            </p>
            <h2
              className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface text-balance"
              data-design-text-token="headline-lg"
            >
              Why Investors Choose a Dedicated Partner Over Volume Brokers.
            </h2>
            <p
              className="font-body text-body-lg text-light-on-surface-variant text-pretty"
              data-design-text-token="body-lg"
            >
              Most real estate agencies focus on closing as many deals as
              possible, pushing whatever properties pay the highest commission.
              Flexewealth works the opposite way:{" "}
              <strong className="font-semibold text-light-on-surface">
                personal, long-term care for your properties
              </strong>
              , where our success is measured by how well your investments
              perform over time.
            </p>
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
                  <h3
                    className="font-title text-title-lg text-light-on-surface"
                    data-design-text-token="title-lg"
                  >
                    {item.title}
                  </h3>
                </div>
                <p
                  className="font-body text-body-md text-light-on-surface-variant text-pretty"
                  data-design-text-token="body-md"
                >
                  {item.emphasizeWalkAway ? (
                    <>
                      Every mandate is led directly by the founder—not delegated
                      to junior relationship managers. You receive candid
                      advice, including telling you <em>when to walk away</em>{" "}
                      from a deal that doesn&apos;t meet strict risk-reward
                      thresholds.
                    </>
                  ) : (
                    item.description
                  )}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Section 5: Meet the Principal, Vision & Mission */}
      <section
        id="principal"
        className="bg-light-surface-container-low py-section-sm lg:py-section-lg border-b border-light-outline-variant"
      >
        <div className="max-w-7xl mx-auto px-5 md:px-page-margin">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Left Column: Executive Portrait Card */}
            <div className="lg:col-span-5">
              <article
                data-component-id="card-action"
                data-component-type="card"
                data-component-variant="action"
                className="rounded-lg bg-light-surface border border-light-outline-variant overflow-hidden"
              >
                <div className="bg-light-surface-container-low p-3 pb-0">
                  <img
                    src="/images/principal-suraj-sharma.jpg"
                    alt="Suraj Sharma, Founder and Principal Portfolio Manager at Flexewealth"
                    width={900}
                    height={1200}
                    loading="lazy"
                    decoding="async"
                    className="w-full aspect-[3/4] object-cover object-top rounded-t-md"
                  />
                </div>
                <div className="p-6 flex flex-col gap-4">
                  <div className="flex flex-col gap-1">
                    <h3
                      className="font-headline text-headline-sm text-light-on-surface"
                      data-design-text-token="headline-sm"
                    >
                      Suraj Sharma
                    </h3>
                    <p
                      className="font-title text-title-md text-light-primary"
                      data-design-text-token="title-md"
                    >
                      Founder &amp; Principal Portfolio Manager, Flexewealth
                    </p>
                    <p
                      className="font-body text-body-sm text-light-on-surface-variant flex items-center gap-1.5 mt-1"
                      data-design-text-token="body-sm"
                    >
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
                      <span data-design-text-token="label-lg">
                        Connect on LinkedIn
                      </span>
                    </a>
                    <span
                      className="text-light-outline-variant"
                      aria-hidden="true"
                    >
                      |
                    </span>
                    <a
                      href="#book-call"
                      className="inline-flex items-center gap-1.5 font-label text-label-lg text-light-primary hover:text-light-primary-hover transition-colors duration-state-change"
                    >
                      <span data-design-text-token="label-lg">
                        Book a Video Call with Suraj
                      </span>
                    </a>
                  </div>
                </div>
              </article>
            </div>

            {/* Right Column: Founder's Note */}
            <div className="lg:col-span-7 flex flex-col gap-6">
              <div className="flex flex-col gap-3">
                <p
                  className="font-label text-label-md tracking-wider uppercase text-light-primary"
                  data-design-text-token="label-md"
                >
                  MEET YOUR PORTFOLIO PARTNER
                </p>
                <h2
                  className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface text-balance"
                  data-design-text-token="headline-lg"
                >
                  Built on Alignment, Clarity, and Long-Term Stewardship.
                </h2>
              </div>

              <blockquote className="rounded-md bg-light-surface border border-light-outline-variant p-7 flex flex-col gap-5">
                <p
                  className="font-body text-body-lg text-light-on-surface text-pretty"
                  data-design-text-token="body-lg"
                >
                  “Across India, discerning investors, business families, and
                  corporates hold extraordinary wealth in real estate—yet most
                  are underserved by a fragmented market of transactional
                  brokers who disappear the moment a sale deed or lease is
                  signed.
                </p>
                <p
                  className="font-body text-body-lg text-light-on-surface text-pretty"
                  data-design-text-token="body-lg"
                >
                  I started{" "}
                  <strong className="font-semibold">Flexewealth</strong> to
                  bring institutional discipline and personal accountability to
                  private and corporate real estate portfolios. Whether we are
                  evaluating your very first commercial acquisition, structuring
                  a &apos;Leased-to-Divest&apos; exit, or overseeing the
                  day-to-day upkeep of a prime asset, my commitment is simple: I
                  treat every square foot in your portfolio with the exact
                  rigor, caution, and ambition I apply to my own capital.
                </p>
                <p
                  className="font-body text-body-lg text-light-on-surface text-pretty"
                  data-design-text-token="body-lg"
                >
                  No noise, no sales pressure—just transparent underwriting and
                  dedicated execution. I invite you to schedule a private video
                  call so we can discuss your portfolio goals directly.”
                </p>
                <div className="pt-3 border-t border-light-outline-variant">
                  <p
                    className="font-title text-title-md text-light-on-surface"
                    data-design-text-token="title-md"
                  >
                    — Suraj Sharma,{" "}
                    <span className="font-normal text-light-on-surface-variant">
                      Founder, Flexewealth
                    </span>
                  </p>
                </div>
              </blockquote>

              {/* Vision & Mission Side-by-Side Cards */}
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
                    <h3
                      className="font-title text-title-lg text-light-on-surface"
                      data-design-text-token="title-lg"
                    >
                      Our Vision
                    </h3>
                  </div>
                  <p
                    className="font-body text-body-md text-light-on-surface-variant text-pretty"
                    data-design-text-token="body-md"
                  >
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
                    <h3
                      className="font-title text-title-lg text-light-on-surface"
                      data-design-text-token="title-lg"
                    >
                      Our Mission
                    </h3>
                  </div>
                  <p
                    className="font-body text-body-md text-light-on-surface-variant text-pretty"
                    data-design-text-token="body-md"
                  >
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

          {/* The Flex Family Ecosystem */}
          <div className="mt-14 pt-12 border-t border-light-outline-variant">
            <div className="max-w-3xl mb-8 flex flex-col gap-2.5">
              <p
                className="font-label text-label-md tracking-wider uppercase text-light-primary"
                data-design-text-token="label-md"
              >
                THE FLEX FAMILY ECOSYSTEM
              </p>
              <h3
                className="font-headline text-headline-md text-light-on-surface text-balance"
                data-design-text-token="headline-md"
              >
                Grounded in Real-World Operating Experience Across Three
                Pillars.
              </h3>
              <p
                className="font-body text-body-md text-light-on-surface-variant text-pretty"
                data-design-text-token="body-md"
              >
                Led by Suraj Sharma, Flexewealth draws institutional market
                intelligence and operational rigor from two established sister
                businesses in the Flex Family.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
              {ECOSYSTEM_PILLARS.map((pillar) => (
                <article
                  key={pillar.title}
                  data-component-id="card-elevated"
                  data-component-type="card"
                  data-component-variant="elevated"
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
                        data-design-text-token="label-md"
                      >
                        {pillar.badge}
                      </span>
                    </div>
                    <h4
                      className="font-headline text-headline-sm text-light-on-surface"
                      data-design-text-token="headline-sm"
                    >
                      {pillar.title}
                    </h4>
                    <p
                      className="font-body text-body-md text-light-on-surface-variant text-pretty"
                      data-design-text-token="body-md"
                    >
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
                      <span data-design-text-token="label-lg">
                        {pillar.linkLabel}
                      </span>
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
        </div>
      </section>

      {/* Section 7: Book a Video Call */}
      <section
        id="book-call"
        className="bg-light-surface py-section-sm lg:py-section-lg border-b border-light-outline-variant"
      >
        <div className="max-w-7xl mx-auto px-5 md:px-page-margin">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Left Side: Consultation Details */}
            <div className="lg:col-span-6 flex flex-col gap-6">
              <div className="flex flex-col gap-3">
                <p
                  className="font-label text-label-md tracking-wider uppercase text-light-primary"
                  data-design-text-token="label-md"
                >
                  PRIVATE CONSULTATION
                </p>
                <h2
                  className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface text-balance"
                  data-design-text-token="headline-lg"
                >
                  Let’s Discuss Your Real Estate Portfolio Over a Private Video
                  Call.
                </h2>
                <p
                  className="font-body text-body-lg text-light-on-surface-variant text-pretty"
                  data-design-text-token="body-lg"
                >
                  Schedule a confidential, 30-minute 1-on-1 video consultation
                  directly with Suraj Sharma. Whether you are looking to deploy
                  fresh capital, unlock higher yield from an existing property,
                  or hand over daily management of your assets, you will walk
                  away with clear, actionable market perspective.
                </p>
              </div>

              <p
                className="font-body text-body-sm text-light-on-surface-variant italic"
                data-design-text-token="body-sm"
              >
                Strictly confidential • Zero obligation • Direct conversation
                with the Principal
              </p>
            </div>

            {/* Right Side: Interactive Booking Widget + WhatsApp Fallback */}
            <ConsultationBookingWidget />
          </div>
        </div>
      </section>

      {/* Section 8: Frequently Asked Questions */}
      <section
        id="faqs"
        className="bg-light-surface-container-low py-section-sm lg:py-section-lg border-b border-light-outline-variant"
      >
        <div className="max-w-4xl mx-auto px-5 md:px-page-margin">
          <div className="mb-10 flex flex-col gap-3">
            <p
              className="font-label text-label-md tracking-wider uppercase text-light-primary"
              data-design-text-token="label-md"
            >
              CLARITY &amp; GOVERNANCE
            </p>
            <h2
              className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface"
              data-design-text-token="headline-lg"
            >
              Frequently Asked Questions
            </h2>
          </div>

          {/* COMPONENT: accordion-group */}
          <div
            data-component-id="accordion-group"
            data-component-type="accordion"
            data-component-variant="group"
            className="flex flex-col divide-y divide-light-outline-variant rounded-md border border-light-outline-variant bg-light-surface"
          >
            {FAQ_ITEMS.map((faq) => (
              <details
                key={faq.question}
                className="group"
                open={faq.defaultOpen}
              >
                <summary className="flex items-center justify-between gap-4 p-6 cursor-pointer list-none font-title text-title-md text-light-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change">
                  <span data-design-text-token="title-md">{faq.question}</span>
                  <span
                    className="material-symbols-outlined text-light-on-surface-variant shrink-0 transition-transform duration-state-change group-open:rotate-180"
                    aria-hidden="true"
                  >
                    expand_more
                  </span>
                </summary>
                <div className="px-6 pb-6">
                  <p
                    className="font-body text-body-md text-light-on-surface-variant text-pretty"
                    data-design-text-token="body-md"
                  >
                    {faq.answerParts.map((part, idx) =>
                      part.strong ? (
                        <strong
                          key={idx}
                          className="font-semibold text-light-on-surface"
                        >
                          {part.text}
                        </strong>
                      ) : (
                        <span key={idx}>{part.text}</span>
                      )
                    )}
                  </p>
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Section 9: Blog / Insights */}
      <JournalSection posts={publishedBlogs} />
    </main>
  );
}
