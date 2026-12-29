"use client";

import { useState } from "react";
import type { TestimonialItem } from "@/lib/cms/types";

interface TestimonialsCarouselClientProps {
  items: TestimonialItem[];
}

export function TestimonialsCarouselClient({
  items,
}: TestimonialsCarouselClientProps) {
  const [startIndex, setStartIndex] = useState(0);

  if (!items || items.length === 0) return null;

  const canNavigate = items.length > 1;
  const handlePrev = () => {
    setStartIndex((prev) => (prev - 1 + items.length) % items.length);
  };
  const handleNext = () => {
    setStartIndex((prev) => (prev + 1) % items.length);
  };

  // Show up to 3 cards starting from startIndex (manual arrow navigation only — no auto-scroll)
  const visibleCount = Math.min(3, items.length);
  const visibleItems: TestimonialItem[] = [];
  for (let i = 0; i < visibleCount; i++) {
    visibleItems.push(items[(startIndex + i) % items.length]);
  }

  return (
    <div className="flex flex-col gap-6">
      <div
        className={`grid grid-cols-1 gap-6 items-stretch ${
          visibleCount === 1
            ? "md:grid-cols-1 max-w-2xl"
            : visibleCount === 2
              ? "md:grid-cols-2"
              : "md:grid-cols-3"
        }`}
      >
        {visibleItems.map((item) => {
          const initials = item.authorName
            .split(" ")
            .filter(Boolean)
            .slice(0, 2)
            .map((w) => w[0]?.toUpperCase())
            .join("");

          return (
            <article
              key={item.id}
              className="rounded-lg bg-light-surface border border-light-outline-variant p-6 flex flex-col justify-between gap-5 h-full"
            >
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between gap-2">
                  {item.tag ? (
                    <span className="inline-flex items-center px-3 py-1 rounded-full bg-light-primary-container text-light-on-primary-container font-label text-label-md">
                      {item.tag}
                    </span>
                  ) : (
                    <span />
                  )}
                  <div
                    className="flex items-center gap-0.5 text-light-primary"
                    aria-label={`${item.rating || 5} out of 5 stars`}
                  >
                    {Array.from({ length: Math.min(5, Math.max(1, item.rating || 5)) }).map(
                      (_, idx) => (
                        <span
                          key={idx}
                          className="material-symbols-outlined text-[16px]"
                          aria-hidden="true"
                        >
                          star
                        </span>
                      )
                    )}
                  </div>
                </div>
                <blockquote className="font-body text-body-md text-light-on-surface text-pretty">
                  “{item.quote}”
                </blockquote>
              </div>

              <div className="pt-4 border-t border-light-outline-variant flex items-center gap-3">
                {item.avatarUrl ? (
                  <img
                    src={item.avatarUrl}
                    alt={item.avatarAlt || item.authorName}
                    width={40}
                    height={40}
                    loading="lazy"
                    decoding="async"
                    className="w-10 h-10 rounded-full object-cover border border-light-outline-variant shrink-0"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-light-primary-container text-light-on-primary-container font-label text-label-md flex items-center justify-center shrink-0">
                    {initials || "FW"}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="font-title text-title-md text-light-on-surface truncate">
                    {item.authorName}
                  </p>
                  {item.roleCompany && (
                    <p className="font-body text-body-sm text-light-on-surface-variant truncate">
                      {item.roleCompany}
                    </p>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {canNavigate && (
        <div className="flex items-center justify-between gap-4">
          <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
            Showing {startIndex + 1} / {items.length}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous testimonial"
              className="inline-flex items-center justify-center w-11 h-11 rounded bg-light-surface border border-light-outline-variant text-light-on-surface hover:border-light-primary hover:text-light-primary transition-colors duration-state-change"
            >
              <span
                className="material-symbols-outlined text-[20px]"
                aria-hidden="true"
              >
                arrow_back
              </span>
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next testimonial"
              className="inline-flex items-center justify-center w-11 h-11 rounded bg-light-surface border border-light-outline-variant text-light-on-surface hover:border-light-primary hover:text-light-primary transition-colors duration-state-change"
            >
              <span
                className="material-symbols-outlined text-[20px]"
                aria-hidden="true"
              >
                arrow_forward
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
