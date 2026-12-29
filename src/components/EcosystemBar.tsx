import type { NavigationSettings } from "@/lib/cms/types";

interface EcosystemBarProps {
  navigation: NavigationSettings;
}

export function EcosystemBar({ navigation }: EcosystemBarProps) {
  const links = (navigation.ecosystemLinks || []).filter((l) => l.enabled);
  if (links.length === 0) return null;

  return (
    <div className="hidden md:block bg-light-surface-container-low border-b border-light-outline-variant">
      <div className="max-w-7xl mx-auto px-5 md:px-page-margin py-2 flex flex-wrap items-center justify-between gap-x-6 gap-y-1.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span
            className="font-mono text-label-sm uppercase tracking-wider text-light-on-surface-variant"
            data-design-text-token="label-sm"
          >
            {navigation.ecosystemLabel || "FLEXETTLE ECOSYSTEM:"}
          </span>

          {links.map((item, idx) => (
            <span key={item.id} className="inline-flex items-center gap-x-3">
              {idx > 0 && (
                <span
                  className="text-light-outline-variant hidden sm:inline"
                  aria-hidden="true"
                >
                  |
                </span>
              )}
              <a
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-body text-body-sm text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change"
                data-design-text-token="body-sm"
              >
                <span>{item.label}</span>
                <span
                  className="material-symbols-outlined text-[13px]"
                  aria-hidden="true"
                >
                  open_in_new
                </span>
              </a>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
