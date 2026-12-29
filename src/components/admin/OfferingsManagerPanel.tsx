"use client";

import { useState } from "react";
import type { MediaAsset, OfferingsCatalogSettings } from "@/lib/cms/types";
import { MediaPickerModal } from "./MediaPickerModal";
import type { NotifyFn } from "./admin-types";

interface OfferingsManagerPanelProps {
  offerings: OfferingsCatalogSettings;
  onOfferingsChanged: (next: OfferingsCatalogSettings) => void;
  canWriteContent: boolean;
  canWriteSeo: boolean;
  mediaAssets: MediaAsset[];
  onMediaAssetsChanged: (next: MediaAsset[]) => void;
  onNotify: NotifyFn;
}

export function OfferingsManagerPanel({
  offerings,
  onOfferingsChanged,
  canWriteContent,
  canWriteSeo,
  mediaAssets,
  onMediaAssetsChanged,
  onNotify,
}: OfferingsManagerPanelProps) {
  const [draft, setDraft] = useState<OfferingsCatalogSettings>(offerings);
  const [activeTab, setActiveTab] = useState<"services" | "properties">(
    "services"
  );
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [saving, setSaving] = useState(false);
  const [showPicker, setShowPicker] = useState(false);

  const canSave = canWriteContent || canWriteSeo;
  const isDirty = JSON.stringify(draft) !== JSON.stringify(offerings);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/offerings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const data = (await res.json()) as {
        offerings?: OfferingsCatalogSettings;
        error?: string;
      };
      if (!res.ok || !data.offerings) {
        throw new Error(data.error || "Failed to save offerings.");
      }
      onOfferingsChanged(data.offerings);
      setDraft(data.offerings);
      onNotify(
        "success",
        "Services & Asset Classes saved and synced with their page SEO records."
      );
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Failed to save offerings."
      );
    } finally {
      setSaving(false);
    }
  };

  const activeService = draft.services[selectedIndex] ?? draft.services[0];
  const activeProperty = draft.properties[selectedIndex] ?? draft.properties[0];

  return (
    <div className="flex flex-col gap-6 pb-20">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-label text-label-md uppercase tracking-wider text-light-primary">
            PORTFOLIO OFFERINGS CMS
          </p>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
            Services &amp; Asset Classes
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Manage Flexewealth&apos;s 3 Core Service Pillars and 3 Managed Asset
            Classes—automatically synced to Home, /services/*, and /properties/*.
          </p>
        </div>
        {canSave && (
          <button
            type="button"
            disabled={saving || !isDirty}
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-1.5 rounded bg-light-primary hover:bg-light-primary-hover text-light-on-primary px-5 py-2.5 font-label text-label-lg disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[18px]">save</span>
            <span>{saving ? "Saving..." : "Save Changes"}</span>
          </button>
        )}
      </div>

      {/* Category Switcher */}
      <div className="flex items-center gap-2 border-b border-light-outline-variant pb-3">
        <button
          type="button"
          onClick={() => {
            setActiveTab("services");
            setSelectedIndex(0);
          }}
          className={`rounded px-4 py-2 font-label text-label-md ${
            activeTab === "services"
              ? "bg-light-primary text-light-on-primary"
              : "bg-light-surface border border-light-outline-variant text-light-on-surface"
          }`}
        >
          3 Core Service Pillars ({draft.services.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab("properties");
            setSelectedIndex(0);
          }}
          className={`rounded px-4 py-2 font-label text-label-md ${
            activeTab === "properties"
              ? "bg-light-primary text-light-on-primary"
              : "bg-light-surface border border-light-outline-variant text-light-on-surface"
          }`}
        >
          3 Managed Asset Classes ({draft.properties.length})
        </button>
      </div>

      {/* Selector Pills */}
      <div className="flex flex-wrap gap-2">
        {(activeTab === "services" ? draft.services : draft.properties).map(
          (item, idx) => (
            <button
              key={item.slug}
              type="button"
              onClick={() => setSelectedIndex(idx)}
              className={`rounded-full px-4 py-1.5 font-label text-label-md border ${
                selectedIndex === idx
                  ? "bg-light-primary-container border-light-primary text-light-on-primary-container"
                  : "bg-light-surface border-light-outline-variant text-light-on-surface-variant hover:border-light-primary"
              }`}
            >
              {item.title}
            </button>
          )
        )}
      </div>

      {/* Active Service Pillar Editor */}
      {activeTab === "services" && activeService && (
        <div className="rounded-lg bg-light-surface border border-light-outline-variant p-6 flex flex-col gap-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-light-outline-variant">
            <span className="font-mono text-label-sm text-light-primary">
              Route: /services/{activeService.slug}
            </span>
            <a
              href={`/services/${activeService.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-label text-label-md text-light-primary hover:underline"
            >
              Open Live Page →
            </a>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-label text-label-md mb-1">
                Pillar Title
              </label>
              <input
                type="text"
                disabled={!canWriteContent}
                value={activeService.title}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    services: draft.services.map((s, i) =>
                      i === selectedIndex ? { ...s, title: e.target.value } : s
                    ),
                  })
                }
                className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-md disabled:bg-light-surface-container-low"
              />
            </div>
            <div>
              <label className="block font-label text-label-md mb-1">
                Subtitle
              </label>
              <input
                type="text"
                disabled={!canWriteContent}
                value={activeService.subtitle}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    services: draft.services.map((s, i) =>
                      i === selectedIndex
                        ? { ...s, subtitle: e.target.value }
                        : s
                    ),
                  })
                }
                className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm disabled:bg-light-surface-container-low"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block font-label text-label-md mb-1">
                Hero Description
              </label>
              <textarea
                rows={3}
                disabled={!canWriteContent}
                value={activeService.heroDescription}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    services: draft.services.map((s, i) =>
                      i === selectedIndex
                        ? { ...s, heroDescription: e.target.value }
                        : s
                    ),
                  })
                }
                className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm disabled:bg-light-surface-container-low"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block font-label text-label-md mb-1">
                Practice Overview
              </label>
              <textarea
                rows={3}
                disabled={!canWriteContent}
                value={activeService.overview}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    services: draft.services.map((s, i) =>
                      i === selectedIndex
                        ? { ...s, overview: e.target.value }
                        : s
                    ),
                  })
                }
                className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm disabled:bg-light-surface-container-low"
              />
            </div>
            <div>
              <label className="block font-label text-label-md mb-1">
                Meta Title (Synced with Page SEO)
              </label>
              <input
                type="text"
                disabled={!canSave}
                value={activeService.metaTitle}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    services: draft.services.map((s, i) =>
                      i === selectedIndex
                        ? { ...s, metaTitle: e.target.value }
                        : s
                    ),
                  })
                }
                className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
              />
            </div>
            <div>
              <label className="block font-label text-label-md mb-1">
                Meta Description (Synced with Page SEO)
              </label>
              <input
                type="text"
                disabled={!canSave}
                value={activeService.metaDescription}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    services: draft.services.map((s, i) =>
                      i === selectedIndex
                        ? { ...s, metaDescription: e.target.value }
                        : s
                    ),
                  })
                }
                className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-light-outline-variant flex flex-col gap-3">
            <h3 className="font-title text-title-lg text-light-on-surface">
              Service Deliverables ({activeService.deliverables.length})
            </h3>
            {activeService.deliverables.map((del, dIdx) => (
              <div
                key={dIdx}
                className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-4 flex flex-col gap-2.5"
              >
                <input
                  type="text"
                  disabled={!canWriteContent}
                  value={del.title}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      services: draft.services.map((s, i) =>
                        i === selectedIndex
                          ? {
                              ...s,
                              deliverables: s.deliverables.map((d, j) =>
                                j === dIdx ? { ...d, title: e.target.value } : d
                              ),
                            }
                          : s
                      ),
                    })
                  }
                  className="rounded border border-light-outline-variant bg-light-surface px-3 py-1.5 font-title text-title-md"
                />
                <textarea
                  rows={2}
                  disabled={!canWriteContent}
                  value={del.summary}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      services: draft.services.map((s, i) =>
                        i === selectedIndex
                          ? {
                              ...s,
                              deliverables: s.deliverables.map((d, j) =>
                                j === dIdx
                                  ? { ...d, summary: e.target.value }
                                  : d
                              ),
                            }
                          : s
                      ),
                    })
                  }
                  className="rounded border border-light-outline-variant bg-light-surface px-3 py-1.5 font-body text-body-sm"
                />
                <textarea
                  rows={3}
                  disabled={!canWriteContent}
                  value={del.bullets.join("\n")}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      services: draft.services.map((s, i) =>
                        i === selectedIndex
                          ? {
                              ...s,
                              deliverables: s.deliverables.map((d, j) =>
                                j === dIdx
                                  ? {
                                      ...d,
                                      bullets: e.target.value
                                        .split("\n")
                                        .map((b) => b.trim())
                                        .filter(Boolean),
                                    }
                                  : d
                              ),
                            }
                          : s
                      ),
                    })
                  }
                  placeholder="One deliverable bullet per line"
                  className="rounded border border-light-outline-variant bg-light-surface px-3 py-1.5 font-body text-body-sm"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Active Asset Class Editor */}
      {activeTab === "properties" && activeProperty && (
        <div className="rounded-lg bg-light-surface border border-light-outline-variant p-6 flex flex-col gap-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-light-outline-variant">
            <span className="font-mono text-label-sm text-light-primary">
              Route: /properties/{activeProperty.slug}
            </span>
            <a
              href={`/properties/${activeProperty.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-label text-label-md text-light-primary hover:underline"
            >
              Open Live Page →
            </a>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-label text-label-md mb-1">
                Asset Class Title
              </label>
              <input
                type="text"
                disabled={!canWriteContent}
                value={activeProperty.title}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    properties: draft.properties.map((p, i) =>
                      i === selectedIndex ? { ...p, title: e.target.value } : p
                    ),
                  })
                }
                className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-md disabled:bg-light-surface-container-low"
              />
            </div>
            <div>
              <label className="block font-label text-label-md mb-1">
                Subtitle
              </label>
              <input
                type="text"
                disabled={!canWriteContent}
                value={activeProperty.subtitle}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    properties: draft.properties.map((p, i) =>
                      i === selectedIndex
                        ? { ...p, subtitle: e.target.value }
                        : p
                    ),
                  })
                }
                className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm disabled:bg-light-surface-container-low"
              />
            </div>
            <div>
              <label className="block font-label text-label-md mb-1">
                Featured Image
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  disabled={!canWriteContent}
                  value={activeProperty.image}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      properties: draft.properties.map((p, i) =>
                        i === selectedIndex
                          ? { ...p, image: e.target.value }
                          : p
                      ),
                    })
                  }
                  className="flex-1 rounded border border-light-outline-variant px-3 py-2 font-mono text-body-sm"
                />
                {canWriteContent && (
                  <button
                    type="button"
                    onClick={() => setShowPicker(true)}
                    className="rounded border border-light-primary text-light-primary px-3 py-2 font-label text-label-md"
                  >
                    Media Library
                  </button>
                )}
              </div>
            </div>
            <div>
              <label className="block font-label text-label-md mb-1">
                Image ALT Text (SEO)
              </label>
              <input
                type="text"
                disabled={!canSave}
                value={activeProperty.alt}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    properties: draft.properties.map((p, i) =>
                      i === selectedIndex ? { ...p, alt: e.target.value } : p
                    ),
                  })
                }
                className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block font-label text-label-md mb-1">
                Hero Description
              </label>
              <textarea
                rows={3}
                disabled={!canWriteContent}
                value={activeProperty.heroDescription}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    properties: draft.properties.map((p, i) =>
                      i === selectedIndex
                        ? { ...p, heroDescription: e.target.value }
                        : p
                    ),
                  })
                }
                className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block font-label text-label-md mb-1">
                Key Micro-Markets &amp; Corridors (comma-separated)
              </label>
              <input
                type="text"
                disabled={!canWriteContent}
                value={activeProperty.corridors.join(", ")}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    properties: draft.properties.map((p, i) =>
                      i === selectedIndex
                        ? {
                            ...p,
                            corridors: e.target.value
                              .split(",")
                              .map((c) => c.trim())
                              .filter(Boolean),
                          }
                        : p
                    ),
                  })
                }
                className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block font-label text-label-md mb-1">
                Due-Diligence Verification Gates (one per line)
              </label>
              <textarea
                rows={5}
                disabled={!canWriteContent}
                value={activeProperty.diligenceChecklist.join("\n")}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    properties: draft.properties.map((p, i) =>
                      i === selectedIndex
                        ? {
                            ...p,
                            diligenceChecklist: e.target.value
                              .split("\n")
                              .map((c) => c.trim())
                              .filter(Boolean),
                          }
                        : p
                    ),
                  })
                }
                className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
              />
            </div>
            <div>
              <label className="block font-label text-label-md mb-1">
                Meta Title
              </label>
              <input
                type="text"
                disabled={!canSave}
                value={activeProperty.metaTitle}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    properties: draft.properties.map((p, i) =>
                      i === selectedIndex
                        ? { ...p, metaTitle: e.target.value }
                        : p
                    ),
                  })
                }
                className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
              />
            </div>
            <div>
              <label className="block font-label text-label-md mb-1">
                Meta Description
              </label>
              <input
                type="text"
                disabled={!canSave}
                value={activeProperty.metaDescription}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    properties: draft.properties.map((p, i) =>
                      i === selectedIndex
                        ? { ...p, metaDescription: e.target.value }
                        : p
                    ),
                  })
                }
                className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
              />
            </div>
          </div>
        </div>
      )}

      <MediaPickerModal
        isOpen={showPicker}
        onClose={() => setShowPicker(false)}
        assets={mediaAssets}
        onAssetsChanged={onMediaAssetsChanged}
        onSelect={(asset) =>
          setDraft({
            ...draft,
            properties: draft.properties.map((p, i) =>
              i === selectedIndex
                ? {
                    ...p,
                    image: asset.url,
                    alt: asset.altText || p.alt || asset.title,
                  }
                : p
            ),
          })
        }
      />
    </div>
  );
}
