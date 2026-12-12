"use client";

import Link from "next/link";
import { useState } from "react";
import { WHATSAPP_URL } from "@/data/content";

const NAV_LINKS = [
  { href: "/#who-we-serve", label: "Clients" },
  { href: "/#services", label: "Services" },
  { href: "/#why-flexwealth", label: "Approach" },
  { href: "/#principal", label: "Principal" },
  { href: "/#faqs", label: "FAQs" },
];

export function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-light-surface border-b border-light-outline-variant">
      <div className="max-w-7xl mx-auto px-5 md:px-page-margin h-20 flex items-center justify-between gap-6">
        {/* Brand Wordmark */}
        <Link
          href="/#top"
          className="flex flex-col focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-light-primary rounded-sm"
        >
          <span
            className="font-headline text-title-lg tracking-tight text-light-on-surface font-semibold"
            data-design-text-token="title-lg"
          >
            FLEXWEALTH
          </span>
          <span
            className="font-body text-body-sm text-light-on-surface-variant hidden sm:block"
            data-design-text-token="body-sm"
          >
            Real Estate Portfolio Management
          </span>
        </Link>

        {/* Desktop Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-7 shrink-0"
        >
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="shrink-0 font-label text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change"
              data-design-text-token="label-lg"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Header Actions */}
        <div className="flex items-center gap-3 shrink-0">
          {/* COMPONENT: button-primary */}
          <Link
            href="/#book-call"
            data-component-id="button-primary"
            data-component-type="button"
            data-component-variant="primary"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded bg-light-primary text-light-on-primary px-4 sm:px-5 py-2.5 font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-primary-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
          >
            <span data-design-text-token="label-lg">Book a Video Call</span>
          </Link>

          {/* Mobile Menu Toggle */}
          {/* COMPONENT: button-icon */}
          <button
            id="mobile-menu-toggle"
            data-component-id="button-icon"
            data-component-type="button"
            data-component-variant="icon"
            type="button"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded bg-light-surface text-light-on-surface border border-light-outline-variant transition-colors duration-state-change ease-state-change hover:bg-light-surface-container-low"
          >
            <span
              className="material-symbols-outlined text-[20px]"
              aria-hidden="true"
            >
              {mobileMenuOpen ? "close" : "menu"}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <div
        id="mobile-menu"
        hidden={!mobileMenuOpen}
        className="lg:hidden border-t border-light-outline-variant bg-light-surface px-5 py-4"
      >
        <nav aria-label="Mobile navigation" className="flex flex-col gap-3">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileMenuOpen(false)}
              className="mobile-nav-link py-2 font-label text-label-lg text-light-on-surface hover:text-light-primary"
              data-design-text-token="label-lg"
            >
              {item.label}
            </Link>
          ))}
          <a
            href={WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-flex items-center justify-center gap-2 rounded px-4 py-2.5 font-label text-label-lg text-light-on-surface border border-light-outline-variant bg-light-surface-container-low"
          >
            <span
              className="material-symbols-outlined text-[18px] text-light-primary"
              aria-hidden="true"
            >
              chat
            </span>
            <span data-design-text-token="label-lg">
              WhatsApp Direct (+91 98995 57876)
            </span>
          </a>
        </nav>
      </div>
    </header>
  );
}
