"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { FlexewealthLogo } from "@/components/FlexewealthLogo";
import type { NavigationSettings, SiteGlobalSettings } from "@/lib/cms/types";

interface HeaderProps {
  siteGlobal: SiteGlobalSettings;
  navigation: NavigationSettings;
}

export function Header({ siteGlobal, navigation }: HeaderProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = (navigation.headerLinks || []).filter((item) => item.enabled);

  const isRouteActive = (href: string) => {
    if (href === "/about") {
      return pathname === "/about";
    }
    if (href === "/#services" || href === "/services") {
      return pathname?.startsWith("/services/");
    }
    if (href === "/blogs") {
      return (
        pathname === "/blogs" ||
        pathname?.startsWith("/blogs/") ||
        pathname === "/journal" ||
        pathname?.startsWith("/journal/")
      );
    }
    if (href.startsWith("/") && !href.includes("#") && href !== "/") {
      return pathname === href || pathname?.startsWith(`${href}/`);
    }
    return false;
  };

  const renderNavLink = (
    item: (typeof navLinks)[number],
    className: string,
    onClick?: () => void
  ) => {
    const active = isRouteActive(item.href);
    if (item.openInNewTab || /^https?:\/\//i.test(item.href)) {
      return (
        <a
          key={item.id}
          href={item.href}
          target="_blank"
          rel="noopener noreferrer"
          onClick={onClick}
          className={className}
          data-design-text-token="label-lg"
        >
          {item.label}
        </a>
      );
    }
    return (
      <Link
        key={item.id}
        href={item.href}
        aria-current={active ? "page" : undefined}
        onClick={onClick}
        className={className}
        data-design-text-token="label-lg"
      >
        {item.label}
      </Link>
    );
  };

  const brandWordmark = (siteGlobal.brandName || "Flexewealth").toUpperCase();
  const brandSubtitle =
    (siteGlobal.brandSubtitle || "PORTFOLIO MANAGEMENT").toUpperCase();
  const ctaLabel = navigation.headerCtaLabel || "Book a Video Call";
  const ctaHref = navigation.headerCtaHref || "/#book-call";

  return (
    <header className="sticky top-0 z-40 bg-light-surface border-b border-light-outline-variant">
      <div className="max-w-7xl mx-auto px-4 sm:px-5 md:px-page-margin h-20 flex items-center justify-between gap-2 sm:gap-4 lg:gap-6">
        {/* Brand Wordmark & SVG Logo */}
        <Link
          href="/#top"
          className="flex items-center gap-2.5 sm:gap-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-light-primary rounded-sm shrink-0"
        >
          <FlexewealthLogo className="h-8 sm:h-9 w-auto shrink-0" />
          <span className="flex flex-col">
            <span
              className="font-headline text-[15px] leading-none sm:text-title-lg font-semibold tracking-tight sm:leading-none text-light-on-surface"
              data-design-text-token="title-lg"
            >
              {brandWordmark}
            </span>
            <span
              className="hidden sm:block font-label text-label-sm text-light-on-surface-variant tracking-wider uppercase leading-tight mt-0.5"
              data-design-text-token="label-sm"
            >
              {brandSubtitle}
            </span>
          </span>
        </Link>

        {/* Desktop Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-7 shrink-0"
        >
          {navLinks.map((item) => {
            const active = isRouteActive(item.href);
            return renderNavLink(
              item,
              active
                ? "shrink-0 font-label text-label-lg text-light-primary border-b-2 border-light-primary py-1"
                : "shrink-0 font-label text-label-lg text-light-on-surface-variant hover:text-light-primary py-1 transition-colors duration-state-change"
            );
          })}
        </nav>

        {/* Header Actions */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/^https?:\/\//i.test(ctaHref) ? (
            <a
              href={ctaHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded bg-light-primary hover:bg-light-primary-hover text-light-on-primary px-3 sm:px-5 py-2.5 min-h-11 font-label text-[13px] leading-5 sm:text-label-lg whitespace-nowrap transition-colors duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
            >
              <span data-design-text-token="label-lg">{ctaLabel}</span>
            </a>
          ) : (
            <Link
              href={ctaHref}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded bg-light-primary hover:bg-light-primary-hover text-light-on-primary px-3 sm:px-5 py-2.5 min-h-11 font-label text-[13px] leading-5 sm:text-label-lg whitespace-nowrap transition-colors duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
            >
              <span data-design-text-token="label-lg">{ctaLabel}</span>
            </Link>
          )}

          {/* Mobile Menu Toggle */}
          <button
            id="mobile-menu-toggle"
            type="button"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded bg-light-surface text-light-on-surface border border-light-outline-variant transition-colors duration-state-change ease-state-change hover:border-light-primary hover:bg-light-surface-container-low"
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
        <nav aria-label="Mobile navigation" className="flex flex-col gap-2">
          {navLinks.map((item) => {
            const active = isRouteActive(item.href);
            return renderNavLink(
              item,
              active
                ? "mobile-nav-link px-3 py-2 rounded bg-light-primary-container text-light-on-primary-container font-label text-label-lg"
                : "mobile-nav-link px-3 py-2 rounded font-label text-label-lg text-light-on-surface hover:text-light-primary transition-colors duration-state-change",
              () => setMobileMenuOpen(false)
            );
          })}
          <a
            href={siteGlobal.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-flex items-center justify-center gap-2 rounded px-4 py-2.5 min-h-11 font-label text-label-lg text-light-on-surface border border-light-outline-variant bg-light-surface hover:border-light-primary hover:text-light-primary transition-colors duration-state-change"
          >
            <span
              className="material-symbols-outlined text-[18px] text-light-primary"
              aria-hidden="true"
            >
              chat
            </span>
            <span data-design-text-token="label-lg">Chat on WhatsApp</span>
          </a>
        </nav>
      </div>
    </header>
  );
}
