"use client";

import { usePathname } from "next/navigation";

const FALLBACK_PHONE_DIGITS = "919899557876";
const DEFAULT_WHATSAPP_TEXT = "Hi there, I want to know about your services!";

function sanitizeDigits(value: string | undefined, fallback: string): string {
  const digits = (value ?? "").replace(/\D/g, "");
  return digits || fallback;
}

export function FloatingContactWidget() {
  const pathname = usePathname();

  if (pathname?.startsWith("/admin")) {
    return null;
  }

  const whatsappDigits = sanitizeDigits(
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
    FALLBACK_PHONE_DIGITS
  );

  const whatsappHref = `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
    DEFAULT_WHATSAPP_TEXT
  )}`;

  return (
    <a
      href={whatsappHref}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      title="Chat on WhatsApp"
      className="fixed bottom-5 right-5 sm:bottom-6 sm:right-6 z-50 inline-flex items-center justify-center w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#25D366] hover:bg-[#1EBE5D] text-white shadow-md transition-[background-color,transform] duration-state-change ease-state-change hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#25D366]"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 32 32"
        width="26"
        height="26"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M16.002 2.667C8.64 2.667 2.667 8.64 2.667 16c0 2.353.615 4.651 1.784 6.677L2.667 29.333l6.828-1.79A13.27 13.27 0 0 0 16.002 29.333c7.362 0 13.331-5.973 13.331-13.333 0-7.36-5.969-13.333-13.331-13.333zm0 24.42c-2.094 0-4.142-.562-5.925-1.622l-.425-.252-4.052 1.063 1.082-3.95-.277-.44a10.996 10.996 0 0 1-1.693-5.886c0-6.113 4.974-11.086 11.09-11.086 6.113 0 11.085 4.973 11.085 11.086 0 6.114-4.972 11.087-11.085 11.087zm6.082-8.303c-.333-.167-1.972-.973-2.278-1.084-.305-.111-.528-.167-.75.167-.222.333-.861 1.084-1.055 1.306-.195.222-.389.25-.722.083-.333-.167-1.407-.519-2.68-1.654-.991-.883-1.66-1.974-1.855-2.307-.194-.333-.021-.514.146-.68.15-.149.333-.389.5-.583.167-.195.222-.333.333-.556.111-.222.056-.417-.028-.583-.083-.167-.75-1.806-1.028-2.473-.271-.649-.546-.561-.75-.571a12.8 12.8 0 0 0-.639-.011c-.222 0-.583.083-.889.417-.305.333-1.166 1.139-1.166 2.778 0 1.639 1.194 3.223 1.361 3.445.167.222 2.35 3.588 5.694 5.032.795.343 1.416.548 1.9.701.798.254 1.525.218 2.1.132.641-.096 1.972-.806 2.25-1.584.278-.778.278-1.445.195-1.584-.083-.139-.306-.222-.639-.389z" />
      </svg>
    </a>
  );
}
