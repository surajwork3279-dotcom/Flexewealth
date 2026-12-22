"use client";

import Link from "next/link";
import { useInquiryModal } from "@/components/InquiryModalProvider";
import { ECOSYSTEM_URLS, WHATSAPP_URL } from "@/data/content";

export function Footer() {
  const { openInquiryModal } = useInquiryModal();

  return (
    <footer className="bg-light-surface text-light-on-surface border-t border-light-outline-variant">
      <div className="max-w-7xl mx-auto px-5 md:px-page-margin pt-16 pb-24 sm:pb-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-12 pb-12 border-b border-light-outline-variant">
          {/* Column 1: ASSOCIATE WITH US */}
          <div className="flex flex-col gap-4">
            <h3
              className="font-label text-label-md tracking-wider uppercase text-light-on-surface"
              data-design-text-token="label-md"
            >
              ASSOCIATE WITH US
            </h3>
            <ul className="flex flex-col gap-3">
              <li>
                <button
                  type="button"
                  onClick={() => openInquiryModal("partner")}
                  className="text-left font-body text-body-sm text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change"
                  data-design-text-token="body-sm"
                >
                  Partner With Us (Family Offices &amp; HNIs)
                </button>
              </li>
              <li>
                <Link
                  href="/#who-we-serve"
                  className="font-body text-body-sm text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change"
                  data-design-text-token="body-sm"
                >
                  Institutional &amp; Corporate Mandates
                </Link>
              </li>
              <li>
                <Link
                  href="/services/property-monetization"
                  className="font-body text-body-sm text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change"
                  data-design-text-token="body-sm"
                >
                  Asset Monetization Inquiries
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openInquiryModal("careers")}
                  className="text-left font-body text-body-sm text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change"
                  data-design-text-token="body-sm"
                >
                  Careers
                </button>
              </li>
            </ul>
          </div>

          {/* Column 2: RELEVANT LINKS */}
          <div className="flex flex-col gap-4">
            <h3
              className="font-label text-label-md tracking-wider uppercase text-light-on-surface"
              data-design-text-token="label-md"
            >
              RELEVANT LINKS
            </h3>
            <ul className="flex flex-col gap-3">
              <li>
                <Link
                  href="/#top"
                  className="font-body text-body-sm text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change"
                  data-design-text-token="body-sm"
                >
                  Home
                </Link>
              </li>
              <li>
                <Link
                  href="/about"
                  className="font-body text-body-sm text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change"
                  data-design-text-token="body-sm"
                >
                  About Us
                </Link>
              </li>
              <li>
                <Link
                  href="/#who-we-serve"
                  className="font-body text-body-sm text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change"
                  data-design-text-token="body-sm"
                >
                  Clients
                </Link>
              </li>
              <li>
                <Link
                  href="/#services"
                  className="font-body text-body-sm text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change"
                  data-design-text-token="body-sm"
                >
                  Services
                </Link>
              </li>
              <li>
                <Link
                  href="/#asset-classes"
                  className="font-body text-body-sm text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change"
                  data-design-text-token="body-sm"
                >
                  Asset Classes
                </Link>
              </li>
              <li>
                <Link
                  href="/#why-flexwealth"
                  className="font-body text-body-sm text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change"
                  data-design-text-token="body-sm"
                >
                  Approach
                </Link>
              </li>
              <li>
                <Link
                  href="/blogs"
                  className="font-body text-body-sm text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change"
                  data-design-text-token="body-sm"
                >
                  Blogs
                </Link>
              </li>
              <li>
                <Link
                  href="/#faqs"
                  className="font-body text-body-sm text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change"
                  data-design-text-token="body-sm"
                >
                  FAQs
                </Link>
              </li>
              <li>
                <Link
                  href="/#book-call"
                  className="font-body text-body-sm text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change"
                  data-design-text-token="body-sm"
                >
                  Book a Video Call
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: OTHER VERTICALS */}
          <div className="flex flex-col gap-4">
            <h3
              className="font-label text-label-md tracking-wider uppercase text-light-on-surface"
              data-design-text-token="label-md"
            >
              OTHER VERTICALS
            </h3>
            <ul className="flex flex-col gap-3">
              <li>
                <a
                  href={ECOSYSTEM_URLS.flexettle}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-body text-body-sm text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change"
                  data-design-text-token="body-sm"
                >
                  <span>Corporate Real Estate Advisory — Flexettle</span>
                  <span
                    className="material-symbols-outlined text-[14px]"
                    aria-hidden="true"
                  >
                    open_in_new
                  </span>
                </a>
              </li>
              <li>
                <a
                  href={ECOSYSTEM_URLS.flexespace}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-body text-body-sm text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change"
                  data-design-text-token="body-sm"
                >
                  <span>Managed Coworking &amp; Coliving — Flexespaces</span>
                  <span
                    className="material-symbols-outlined text-[14px]"
                    aria-hidden="true"
                  >
                    open_in_new
                  </span>
                </a>
              </li>
            </ul>
            <div className="flex flex-wrap items-center gap-4 pt-3">
              <a
                href="https://www.linkedin.com/company/flexettle"
                target="_blank"
                rel="noopener noreferrer"
                className="font-label text-label-md text-light-on-surface hover:text-light-primary transition-colors duration-state-change"
                data-design-text-token="label-md"
              >
                LinkedIn
              </a>
              <a
                href="https://www.facebook.com/flexettle"
                target="_blank"
                rel="noopener noreferrer"
                className="font-label text-label-md text-light-on-surface hover:text-light-primary transition-colors duration-state-change"
                data-design-text-token="label-md"
              >
                Facebook
              </a>
              <a
                href="https://www.instagram.com/flexettle"
                target="_blank"
                rel="noopener noreferrer"
                className="font-label text-label-md text-light-on-surface hover:text-light-primary transition-colors duration-state-change"
                data-design-text-token="label-md"
              >
                Instagram
              </a>
              <a
                href="https://www.twitter.com/flexettle"
                target="_blank"
                rel="noopener noreferrer"
                className="font-label text-label-md text-light-on-surface hover:text-light-primary transition-colors duration-state-change"
                data-design-text-token="label-md"
              >
                X
              </a>
            </div>
          </div>

          {/* Column 4: OFFICE ADDRESSES & CONTACT */}
          <div className="flex flex-col gap-4">
            <h3
              className="font-label text-label-md tracking-wider uppercase text-light-on-surface"
              data-design-text-token="label-md"
            >
              OFFICE ADDRESSES &amp; CONTACT
            </h3>
            <div className="flex flex-col gap-3 font-body text-body-sm text-light-on-surface-variant">
              <p data-design-text-token="body-sm">
                <strong className="font-semibold text-light-on-surface">
                  Corporate Office:
                </strong>{" "}
                1st Floor, Plot No 44, Sector 44, near HUDA City Centre,
                Gurugram, Haryana, India 122003
              </p>
              <p data-design-text-token="body-sm">
                <strong className="font-semibold text-light-on-surface">
                  Registered Office:
                </strong>{" "}
                505, 5th Floor, Eros City Square, Sector 49, Rosewood City,
                Gurugram, Haryana, India 122018
              </p>
              <p data-design-text-token="body-sm">
                <a
                  href={WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-label text-label-md text-light-primary hover:text-light-primary-hover hover:underline transition-colors duration-state-change"
                >
                  <span
                    className="material-symbols-outlined text-[16px]"
                    aria-hidden="true"
                  >
                    chat
                  </span>
                  <span>Chat on WhatsApp</span>
                </a>
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Legal Bar */}
        <div className="pt-8 sm:pr-20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 font-body text-body-sm text-light-on-surface-variant">
          <p data-design-text-token="body-sm">
            © 2026 Flexewealth (A Flexettle Initiative · Gangaur Realtech and
            Relocations Pvt Ltd). All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            <Link
              href="/privacy-policy"
              className="hover:text-light-primary transition-colors duration-state-change"
              data-design-text-token="body-sm"
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms-and-conditions"
              className="hover:text-light-primary transition-colors duration-state-change"
              data-design-text-token="body-sm"
            >
              Terms &amp; Conditions
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
