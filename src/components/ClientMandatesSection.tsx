"use client";

import { useState } from "react";
import { CLIENT_MANDATES } from "@/data/content";

export function ClientMandatesSection() {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const toggleCard = (id: string) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section
      id="who-we-serve"
      className="bg-light-surface-container-low py-section-sm lg:py-section-lg border-b border-light-outline-variant"
    >
      <div className="max-w-7xl mx-auto px-5 md:px-page-margin">
        <div className="max-w-3xl mb-10 flex flex-col gap-3">
          <p
            className="font-label text-label-md tracking-wider uppercase text-light-primary"
            data-design-text-token="label-md"
          >
            CLIENT MANDATES
          </p>
          <h2
            className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface text-balance"
            data-design-text-token="headline-lg"
          >
            Tailored Real Estate Stewardship for Discerning Capital.
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
          {CLIENT_MANDATES.map((mandate) => {
            const isOpen = !!expanded[mandate.id];
            return (
              <article
                key={mandate.id}
                data-component-id="card-action"
                data-component-type="card"
                data-component-variant="action"
                className="rounded-lg bg-light-surface border border-light-outline-variant p-6 flex flex-col justify-between gap-5 h-full"
              >
                <div className="flex flex-col gap-4">
                  <div className="w-10 h-10 rounded bg-light-primary-container text-light-primary flex items-center justify-center shrink-0">
                    <span
                      className="material-symbols-outlined text-[20px]"
                      aria-hidden="true"
                    >
                      {mandate.icon}
                    </span>
                  </div>
                  <h3
                    className="font-headline text-headline-sm text-light-on-surface"
                    data-design-text-token="headline-sm"
                  >
                    {mandate.title}
                  </h3>
                  <p
                    id={mandate.id}
                    hidden={!isOpen}
                    className="font-body text-body-sm text-light-on-surface-variant text-pretty"
                    data-design-text-token="body-sm"
                  >
                    {mandate.detail}
                  </p>
                </div>
                <div className="pt-4 border-t border-light-outline-variant">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={mandate.id}
                    onClick={() => toggleCard(mandate.id)}
                    className="mandate-read-more w-full min-h-[44px] flex items-center justify-between gap-1.5 py-2 font-label text-label-lg text-light-primary hover:text-light-primary-hover transition-colors duration-state-change"
                  >
                    <span
                      className="mandate-btn-label pointer-events-none"
                      data-design-text-token="label-lg"
                    >
                      {isOpen ? "Show less" : "Read more"}
                    </span>
                    <span
                      className={`material-symbols-outlined text-[18px] mandate-btn-icon pointer-events-none transition-transform duration-state-change ${
                        isOpen ? "rotate-180" : ""
                      }`}
                      aria-hidden="true"
                    >
                      expand_more
                    </span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
