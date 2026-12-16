import { ECOSYSTEM_URLS } from "@/data/content";

export function EcosystemBar() {
  return (
    <div className="hidden md:block bg-light-surface-container-low border-b border-light-outline-variant">
      <div className="max-w-7xl mx-auto px-5 md:px-page-margin py-2 flex flex-wrap items-center justify-between gap-x-6 gap-y-1.5">
        {/* Flexettle Ecosystem Sister Verticals */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span
            className="font-mono text-label-sm uppercase tracking-wider text-light-on-surface-variant"
            data-design-text-token="label-sm"
          >
            FLEXETTLE ECOSYSTEM:
          </span>

          <a
            href={ECOSYSTEM_URLS.flexettle}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-body text-body-sm text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change"
            data-design-text-token="body-sm"
          >
            <span>Corporate Real Estate Advisory (Flexettle)</span>
            <span
              className="material-symbols-outlined text-[13px]"
              aria-hidden="true"
            >
              open_in_new
            </span>
          </a>

          <span
            className="text-light-outline-variant hidden sm:inline"
            aria-hidden="true"
          >
            |
          </span>

          <a
            href={ECOSYSTEM_URLS.flexespace}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-body text-body-sm text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change"
            data-design-text-token="body-sm"
          >
            <span>Coworking &amp; Coliving Spaces (Flexespaces)</span>
            <span
              className="material-symbols-outlined text-[13px]"
              aria-hidden="true"
            >
              open_in_new
            </span>
          </a>
        </div>
      </div>
    </div>
  );
}
