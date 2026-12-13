"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

const AUTO_COLLAPSE_MS = 5000;
const FALLBACK_PHONE_DIGITS = "919899557876";
const DEFAULT_WHATSAPP_TEXT = "Hi there, I want to know about your services!";

function sanitizeDigits(value: string | undefined, fallback: string): string {
  const digits = (value ?? "").replace(/\D/g, "");
  return digits || fallback;
}

export function FloatingContactWidget() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isHoveringRef = useRef(false);

  const whatsappDigits = sanitizeDigits(
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
    FALLBACK_PHONE_DIGITS
  );
  const phoneDigits = sanitizeDigits(
    process.env.NEXT_PUBLIC_CONTACT_PHONE,
    FALLBACK_PHONE_DIGITS
  );

  const whatsappHref = `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
    DEFAULT_WHATSAPP_TEXT
  )}`;
  const telHref = `tel:+${phoneDigits}`;

  const clearCollapseTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const startCollapseTimer = useCallback(() => {
    clearCollapseTimer();
    timerRef.current = setTimeout(() => {
      setIsOpen(false);
      timerRef.current = null;
    }, AUTO_COLLAPSE_MS);
  }, [clearCollapseTimer]);

  // Collapse immediately on route change
  useEffect(() => {
    clearCollapseTimer();
    setIsOpen(false);
  }, [pathname, clearCollapseTimer]);

  // Start / clear the 5s auto-collapse timer whenever isOpen changes
  useEffect(() => {
    if (isOpen && !isHoveringRef.current) {
      startCollapseTimer();
    } else if (!isOpen) {
      clearCollapseTimer();
    }
    return () => {
      clearCollapseTimer();
    };
  }, [isOpen, startCollapseTimer, clearCollapseTimer]);

  // Escape key & click-outside collapse
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        clearCollapseTimer();
        setIsOpen(false);
      }
    };

    const handleMouseDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        clearCollapseTimer();
        setIsOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleMouseDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleMouseDown);
    };
  }, [isOpen, clearCollapseTimer]);

  if (pathname?.startsWith("/admin")) {
    return null;
  }

  const handleToggle = () => {
    setIsOpen((prev) => {
      const next = !prev;
      if (!next) {
        clearCollapseTimer();
      }
      return next;
    });
  };

  const handlePointerEnter = () => {
    isHoveringRef.current = true;
    if (isOpen) {
      clearCollapseTimer();
    }
  };

  const handlePointerLeave = () => {
    isHoveringRef.current = false;
    if (isOpen) {
      startCollapseTimer();
    }
  };

  const handleChildClick = () => {
    if (isOpen) {
      startCollapseTimer();
    }
  };

  return (
    <div
      ref={containerRef}
      className="fixed bottom-5 right-5 sm:bottom-6 sm:right-6 z-50 flex flex-col items-end gap-3"
      onMouseEnter={handlePointerEnter}
      onMouseLeave={handlePointerLeave}
    >
      {/* Stacked Child Action Buttons (WhatsApp + Phone) */}
      <div
        id="floating-contact-actions"
        aria-hidden={!isOpen}
        className={`flex flex-col items-end gap-3 ${
          isOpen ? "pointer-events-auto" : "pointer-events-none"
        }`}
      >
        {/* 1. WhatsApp Action (Top of stack: 50ms open stagger, 0ms close) */}
        <div
          className={`flex items-center gap-3 transition-[opacity,transform] duration-200 ease-surface-enter ${
            isOpen
              ? "opacity-100 translate-y-0 scale-100 delay-[50ms]"
              : "opacity-0 translate-y-4 scale-90 delay-0 pointer-events-none"
          }`}
        >
          <span className="hidden sm:inline-flex items-center rounded-full bg-light-surface border border-light-outline-variant px-3 py-1.5 font-label text-label-md text-light-on-surface shadow-ambient whitespace-nowrap select-none">
            WhatsApp
          </span>
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="WhatsApp"
            title="WhatsApp"
            tabIndex={isOpen ? 0 : -1}
            aria-hidden={!isOpen}
            onClick={handleChildClick}
            className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-light-surface border border-light-outline-variant text-[#25D366] shadow-ambient transition-colors duration-state-change ease-state-change hover:border-[#25D366] hover:bg-light-surface-container-low focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 32 32"
              width="22"
              height="22"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M16.002 2.667C8.64 2.667 2.667 8.64 2.667 16c0 2.353.615 4.651 1.784 6.677L2.667 29.333l6.828-1.79A13.27 13.27 0 0 0 16.002 29.333c7.362 0 13.331-5.973 13.331-13.333 0-7.36-5.969-13.333-13.331-13.333zm0 24.42c-2.094 0-4.142-.562-5.925-1.622l-.425-.252-4.052 1.063 1.082-3.95-.277-.44a10.996 10.996 0 0 1-1.693-5.886c0-6.113 4.974-11.086 11.09-11.086 6.113 0 11.085 4.973 11.085 11.086 0 6.114-4.972 11.087-11.085 11.087zm6.082-8.303c-.333-.167-1.972-.973-2.278-1.084-.305-.111-.528-.167-.75.167-.222.333-.861 1.084-1.055 1.306-.195.222-.389.25-.722.083-.333-.167-1.407-.519-2.68-1.654-.991-.883-1.66-1.974-1.855-2.307-.194-.333-.021-.514.146-.68.15-.149.333-.389.5-.583.167-.195.222-.333.333-.556.111-.222.056-.417-.028-.583-.083-.167-.75-1.806-1.028-2.473-.271-.649-.546-.561-.75-.571a12.8 12.8 0 0 0-.639-.011c-.222 0-.583.083-.889.417-.305.333-1.166 1.139-1.166 2.778 0 1.639 1.194 3.223 1.361 3.445.167.222 2.35 3.588 5.694 5.032.795.343 1.416.548 1.9.701.798.254 1.525.218 2.1.132.641-.096 1.972-.806 2.25-1.584.278-.778.278-1.445.195-1.584-.083-.139-.306-.222-.639-.389z" />
            </svg>
          </a>
        </div>

        {/* 2. Phone Call Action (Lower in stack: 0ms open, 50ms close stagger) */}
        <div
          className={`flex items-center gap-3 transition-[opacity,transform] duration-200 ease-surface-enter ${
            isOpen
              ? "opacity-100 translate-y-0 scale-100 delay-0"
              : "opacity-0 translate-y-3 scale-90 delay-[50ms] pointer-events-none"
          }`}
        >
          <span className="hidden sm:inline-flex items-center rounded-full bg-light-surface border border-light-outline-variant px-3 py-1.5 font-label text-label-md text-light-on-surface shadow-ambient whitespace-nowrap select-none">
            Call Us
          </span>
          <a
            href={telHref}
            aria-label="Call Us"
            title="Call Us"
            tabIndex={isOpen ? 0 : -1}
            aria-hidden={!isOpen}
            onClick={handleChildClick}
            className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-light-surface border border-light-outline-variant text-light-primary shadow-ambient transition-colors duration-state-change ease-state-change hover:border-light-primary hover:bg-light-surface-container-low focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
          >
            <span
              className="material-symbols-outlined text-[22px]"
              aria-hidden="true"
            >
              call
            </span>
          </a>
        </div>
      </div>

      {/* Primary Circular Trigger FAB (3-Dots -> Close) */}
      <button
        type="button"
        onClick={handleToggle}
        aria-label="Contact options"
        aria-expanded={isOpen}
        aria-controls="floating-contact-actions"
        className="inline-flex items-center justify-center w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-light-primary hover:bg-light-primary-hover text-light-on-primary shadow-md transition-[background-color,transform] duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
      >
        <span
          className={`material-symbols-outlined text-[24px] transition-transform duration-state-change ease-state-change ${
            isOpen ? "rotate-90" : "rotate-0"
          }`}
          aria-hidden="true"
        >
          {isOpen ? "close" : "more_vert"}
        </span>
      </button>
    </div>
  );
}
