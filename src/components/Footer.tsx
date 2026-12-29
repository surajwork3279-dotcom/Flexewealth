"use client";

import Link from "next/link";
import { useInquiryModal } from "@/components/InquiryModalProvider";
import type {
  FooterColumnLink,
  NavigationSettings,
  SiteGlobalSettings,
} from "@/lib/cms/types";

interface FooterProps {
  siteGlobal: SiteGlobalSettings;
  navigation: NavigationSettings;
}

export function Footer({ siteGlobal, navigation }: FooterProps) {
  const { openInquiryModal } = useInquiryModal();

  const renderFooterLink = (item: FooterColumnLink) => {
    if (item.action === "partner_modal") {
      return (
        <button
          type="button"
          onClick={() => openInquiryModal("partner")}
          className="text-left font-body text-body-sm text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change"
          data-design-text-token="body-sm"
        >
          {item.label}
        </button>
      );
    }
    if (item.action === "careers_modal") {
      return (
        <button
          type="button"
          onClick={() => openInquiryModal("careers")}
          className="text-left font-body text-body-sm text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change"
          data-design-text-token="body-sm"
        >
          {item.label}
        </button>
      );
    }
    if (item.openInNewTab || /^https?:\/\//i.test(item.href)) {
      return (
        <a
          href={item.href}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-body text-body-sm text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change"
          data-design-text-token="body-sm"
        >
          <span>{item.label}</span>
          <span
            className="material-symbols-outlined text-[14px]"
            aria-hidden="true"
          >
            open_in_new
          </span>
        </a>
      );
    }
    return (
      <Link
        href={item.href}
        className="font-body text-body-sm text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change"
        data-design-text-token="body-sm"
      >
        {item.label}
      </Link>
    );
  };

  const associateLinks = (navigation.footerAssociateLinks || []).filter(
    (l) => l.enabled
  );
  const relevantLinks = (navigation.footerRelevantLinks || []).filter(
    (l) => l.enabled
  );
  const otherVerticals = (navigation.footerOtherVerticals || []).filter(
    (l) => l.enabled
  );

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
              {associateLinks.map((item) => (
                <li key={item.id}>{renderFooterLink(item)}</li>
              ))}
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
              {relevantLinks.map((item) => (
                <li key={item.id}>{renderFooterLink(item)}</li>
              ))}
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
              {otherVerticals.map((item) => (
                <li key={item.id}>{renderFooterLink(item)}</li>
              ))}
            </ul>
            <div className="flex flex-wrap items-center gap-4 pt-3">
              {(siteGlobal.socialLinks || []).map((social) => (
                <a
                  key={social.id}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-label text-label-md text-light-on-surface hover:text-light-primary transition-colors duration-state-change"
                  data-design-text-token="label-md"
                >
                  {social.label}
                </a>
              ))}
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
                {siteGlobal.corporateOfficeAddress}
              </p>
              <p data-design-text-token="body-sm">
                <strong className="font-semibold text-light-on-surface">
                  Registered Office:
                </strong>{" "}
                {siteGlobal.registeredOfficeAddress}
              </p>
              <p data-design-text-token="body-sm">
                <a
                  href={siteGlobal.whatsappUrl}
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
          <p data-design-text-token="body-sm">{siteGlobal.copyrightText}</p>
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
