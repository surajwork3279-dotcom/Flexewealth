"use client";

import { useState } from "react";
import { SectionRenderer } from "@/components/sections/SectionRenderer";
import {
  SECTION_TEMPLATE_META,
  createSectionTemplate,
} from "@/lib/cms/section-factories";
import type {
  GlobalFaqItem,
  MediaAsset,
  PageRecord,
  PageSection,
  PageSectionType,
  TestimonialItem,
} from "@/lib/cms/types";
import { MediaPickerModal } from "./MediaPickerModal";
import { RichTextEditor } from "./RichTextEditor";
import type { NotifyFn } from "./admin-types";

interface PageBuilderEditorProps {
  sections: PageSection[];
  onChange: (next: PageSection[]) => void;
  canEdit: boolean;
  mediaAssets: MediaAsset[];
  onMediaAssetsChanged: (next: MediaAsset[]) => void;
  globalTestimonials: TestimonialItem[];
  globalFaqs: GlobalFaqItem[];
  onNotify: NotifyFn;
}

export function PageBuilderEditor({
  sections,
  onChange,
  canEdit,
  mediaAssets,
  onMediaAssetsChanged,
  globalTestimonials,
  globalFaqs,
  onNotify,
}: PageBuilderEditorProps) {
  const [expandedId, setExpandedId] = useState<string | null>(
    sections[0]?.id ?? null
  );
  const [showAddModal, setShowAddModal] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [pickerCallback, setPickerCallback] = useState<
    ((asset: MediaAsset) => void) | null
  >(null);

  const openMediaPicker = (cb: (asset: MediaAsset) => void) => {
    setPickerCallback(() => cb);
  };

  const addSection = (type: PageSectionType) => {
    const created = createSectionTemplate(type);
    onChange([...sections, created]);
    setExpandedId(created.id);
    setShowAddModal(false);
  };

  const updateSection = (id: string, nextSec: PageSection) => {
    onChange(sections.map((s) => (s.id === id ? nextSec : s)));
  };

  const moveSection = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= sections.length) return;
    const copy = [...sections];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    onChange(copy);
  };

  const duplicateSection = (index: number) => {
    const original = sections[index];
    const cloned = JSON.parse(JSON.stringify(original)) as PageSection;
    cloned.id = `sec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const copy = [...sections];
    copy.splice(index + 1, 0, cloned);
    onChange(copy);
    setExpandedId(cloned.id);
  };

  const deleteSection = (id: string) => {
    if (!window.confirm("Remove this section from the page?")) return;
    onChange(sections.filter((s) => s.id !== id));
  };

  const handleDrop = (targetIdx: number) => {
    if (dragIndex === null || dragIndex === targetIdx) {
      setDragIndex(null);
      return;
    }
    const copy = [...sections];
    const [moved] = copy.splice(dragIndex, 1);
    copy.splice(targetIdx, 0, moved);
    onChange(copy);
    setDragIndex(null);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-label text-label-md uppercase tracking-wider text-light-primary">
            VISUAL PAGE BUILDER ({sections.length} SECTIONS)
          </p>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Add, drag-and-drop reorder, duplicate, hide, or edit reusable
            Flexewealth sections without writing code.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowPreview(true)}
            className="inline-flex items-center gap-1.5 rounded border border-light-outline-variant bg-light-surface px-3.5 py-2 font-label text-label-md hover:border-light-primary hover:text-light-primary"
          >
            <span className="material-symbols-outlined text-[18px]">
              visibility
            </span>
            <span>Live Preview</span>
          </button>
          {canEdit && (
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-1.5 rounded bg-light-primary hover:bg-light-primary-hover text-light-on-primary px-4 py-2 font-label text-label-md"
            >
              <span className="material-symbols-outlined text-[18px]">add</span>
              <span>Add Section</span>
            </button>
          )}
        </div>
      </div>

      {sections.length === 0 ? (
        <div className="rounded-lg bg-light-surface border border-dashed border-light-outline-variant p-10 text-center flex flex-col items-center gap-3">
          <span className="material-symbols-outlined text-[32px] text-light-primary">
            view_agenda
          </span>
          <p className="font-headline text-headline-sm text-light-on-surface">
            No custom builder sections on this page yet
          </p>
          <p className="font-body text-body-sm text-light-on-surface-variant max-w-md">
            Add Banner, Text &amp; Image, Services Grid, Location Block,
            Testimonials, FAQ, CTA, or Rich Text sections to compose or extend
            this page visually.
          </p>
          {canEdit && (
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="rounded bg-light-primary hover:bg-light-primary-hover text-light-on-primary px-4 py-2 font-label text-label-md"
            >
              + Add Your First Section
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {sections.map((section, idx) => {
            const meta = SECTION_TEMPLATE_META.find(
              (m) => m.type === section.type
            );
            const isOpen = expandedId === section.id;

            return (
              <div
                key={section.id}
                draggable={canEdit}
                onDragStart={() => setDragIndex(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDrop(idx)}
                className={`rounded-lg bg-light-surface border overflow-hidden ${
                  section.visible
                    ? "border-light-outline-variant"
                    : "border-dashed border-light-outline opacity-75"
                }`}
              >
                {/* Section Header Strip */}
                <div className="px-4 py-3 bg-light-surface-container-low border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {canEdit && (
                      <span
                        title="Drag to reorder"
                        className="material-symbols-outlined text-[18px] text-light-on-surface-variant cursor-grab"
                      >
                        drag_indicator
                      </span>
                    )}
                    <span className="w-8 h-8 rounded bg-light-primary-container text-light-primary inline-flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[18px]">
                        {meta?.icon || "widgets"}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? null : section.id)}
                      className="text-left min-w-0"
                    >
                      <span className="block font-title text-title-md text-light-on-surface truncate">
                        {idx + 1}. {meta?.label || section.type}
                        {"heading" in section && section.heading
                          ? ` — ${section.heading}`
                          : ""}
                      </span>
                      <span className="block font-mono text-label-sm text-light-on-surface-variant">
                        Surface: {section.surface} ·{" "}
                        {section.visible ? "Visible" : "Hidden"}
                      </span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {canEdit && (
                      <>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveSection(idx, -1)}
                          title="Move Up"
                          className="w-8 h-8 rounded border border-light-outline-variant bg-light-surface inline-flex items-center justify-center disabled:opacity-40 hover:border-light-primary"
                        >
                          <span className="material-symbols-outlined text-[16px]">
                            arrow_upward
                          </span>
                        </button>
                        <button
                          type="button"
                          disabled={idx === sections.length - 1}
                          onClick={() => moveSection(idx, 1)}
                          title="Move Down"
                          className="w-8 h-8 rounded border border-light-outline-variant bg-light-surface inline-flex items-center justify-center disabled:opacity-40 hover:border-light-primary"
                        >
                          <span className="material-symbols-outlined text-[16px]">
                            arrow_downward
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => duplicateSection(idx)}
                          title="Duplicate Section"
                          className="w-8 h-8 rounded border border-light-outline-variant bg-light-surface inline-flex items-center justify-center hover:border-light-primary"
                        >
                          <span className="material-symbols-outlined text-[16px]">
                            content_copy
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateSection(section.id, {
                              ...section,
                              visible: !section.visible,
                            })
                          }
                          title={section.visible ? "Hide Section" : "Show Section"}
                          className="w-8 h-8 rounded border border-light-outline-variant bg-light-surface inline-flex items-center justify-center hover:border-light-primary"
                        >
                          <span className="material-symbols-outlined text-[16px]">
                            {section.visible ? "visibility" : "visibility_off"}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteSection(section.id)}
                          title="Delete Section"
                          className="w-8 h-8 rounded border border-light-outline-variant bg-light-surface inline-flex items-center justify-center text-light-error hover:bg-light-error-container"
                        >
                          <span className="material-symbols-outlined text-[16px]">
                            delete
                          </span>
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? null : section.id)}
                      className="rounded border border-light-outline-variant bg-light-surface px-2.5 py-1 font-label text-label-sm hover:border-light-primary"
                    >
                      {isOpen ? "Collapse" : "Edit"}
                    </button>
                  </div>
                </div>

                {/* Expanded Section Editor Body */}
                {isOpen && (
                  <div className="p-5 flex flex-col gap-4">
                    {/* Common surface toggle */}
                    <div className="flex flex-wrap items-center gap-4 pb-3 border-b border-light-outline-variant">
                      <label className="font-label text-label-md text-light-on-surface">
                        Background Surface:
                      </label>
                      <select
                        disabled={!canEdit}
                        value={section.surface}
                        onChange={(e) =>
                          updateSection(section.id, {
                            ...section,
                            surface: e.target.value as "white" | "slate",
                          })
                        }
                        className="rounded border border-light-outline-variant px-3 py-1.5 font-body text-body-sm"
                      >
                        <option value="white">White (#FFFFFF)</option>
                        <option value="slate">Soft Slate (#F8FAFC)</option>
                      </select>
                    </div>

                    {/* Section-specific controls */}
                    {section.type === "banner" && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block font-label text-label-md mb-1">
                            Eyebrow Pill
                          </label>
                          <input
                            type="text"
                            disabled={!canEdit}
                            value={section.eyebrow}
                            onChange={(e) =>
                              updateSection(section.id, {
                                ...section,
                                eyebrow: e.target.value,
                              })
                            }
                            className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block font-label text-label-md mb-1">
                              Heading Level
                            </label>
                            <select
                              disabled={!canEdit}
                              value={section.headingLevel}
                              onChange={(e) =>
                                updateSection(section.id, {
                                  ...section,
                                  headingLevel: e.target.value as "h1" | "h2",
                                })
                              }
                              className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
                            >
                              <option value="h1">H1 (Primary Hero)</option>
                              <option value="h2">H2 (Section Banner)</option>
                            </select>
                          </div>
                          <div>
                            <label className="block font-label text-label-md mb-1">
                              Alignment
                            </label>
                            <select
                              disabled={!canEdit}
                              value={section.alignment}
                              onChange={(e) =>
                                updateSection(section.id, {
                                  ...section,
                                  alignment: e.target.value as "left" | "center",
                                })
                              }
                              className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
                            >
                              <option value="left">Left</option>
                              <option value="center">Center</option>
                            </select>
                          </div>
                        </div>
                        <div className="md:col-span-2">
                          <label className="block font-label text-label-md mb-1">
                            Heading
                          </label>
                          <input
                            type="text"
                            disabled={!canEdit}
                            value={section.heading}
                            onChange={(e) =>
                              updateSection(section.id, {
                                ...section,
                                heading: e.target.value,
                              })
                            }
                            className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-md"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <label className="block font-label text-label-md mb-1">
                            Subheading
                          </label>
                          <textarea
                            rows={2}
                            disabled={!canEdit}
                            value={section.subheading}
                            onChange={(e) =>
                              updateSection(section.id, {
                                ...section,
                                subheading: e.target.value,
                              })
                            }
                            className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
                          />
                        </div>
                        <div>
                          <label className="block font-label text-label-md mb-1">
                            Primary CTA Label
                          </label>
                          <input
                            type="text"
                            disabled={!canEdit}
                            value={section.primaryCtaLabel}
                            onChange={(e) =>
                              updateSection(section.id, {
                                ...section,
                                primaryCtaLabel: e.target.value,
                              })
                            }
                            className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
                          />
                        </div>
                        <div>
                          <label className="block font-label text-label-md mb-1">
                            Primary CTA Link
                          </label>
                          <input
                            type="text"
                            disabled={!canEdit}
                            value={section.primaryCtaHref}
                            onChange={(e) =>
                              updateSection(section.id, {
                                ...section,
                                primaryCtaHref: e.target.value,
                              })
                            }
                            className="w-full rounded border border-light-outline-variant px-3 py-2 font-mono text-body-sm"
                          />
                        </div>
                        <div>
                          <label className="block font-label text-label-md mb-1">
                            Secondary CTA Label
                          </label>
                          <input
                            type="text"
                            disabled={!canEdit}
                            value={section.secondaryCtaLabel}
                            onChange={(e) =>
                              updateSection(section.id, {
                                ...section,
                                secondaryCtaLabel: e.target.value,
                              })
                            }
                            className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
                          />
                        </div>
                        <div>
                          <label className="block font-label text-label-md mb-1">
                            Secondary CTA Link
                          </label>
                          <input
                            type="text"
                            disabled={!canEdit}
                            value={section.secondaryCtaHref}
                            onChange={(e) =>
                              updateSection(section.id, {
                                ...section,
                                secondaryCtaHref: e.target.value,
                              })
                            }
                            className="w-full rounded border border-light-outline-variant px-3 py-2 font-mono text-body-sm"
                          />
                        </div>
                        <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-light-outline-variant">
                          <div>
                            <label className="block font-label text-label-md mb-1">
                              Optional Banner Image
                            </label>
                            <div className="flex gap-2">
                              <input
                                type="text"
                                disabled={!canEdit}
                                value={section.imageUrl}
                                onChange={(e) =>
                                  updateSection(section.id, {
                                    ...section,
                                    imageUrl: e.target.value,
                                  })
                                }
                                placeholder="/images/..."
                                className="flex-1 rounded border border-light-outline-variant px-2.5 py-1.5 font-mono text-body-sm"
                              />
                              {canEdit && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    openMediaPicker((asset) =>
                                      updateSection(section.id, {
                                        ...section,
                                        imageUrl: asset.url,
                                        imageAlt:
                                          asset.altText ||
                                          section.imageAlt ||
                                          asset.title,
                                        imageCaption:
                                          asset.caption || section.imageCaption,
                                      })
                                    )
                                  }
                                  className="rounded border border-light-primary text-light-primary px-2.5 py-1.5 font-label text-label-sm"
                                >
                                  Pick
                                </button>
                              )}
                            </div>
                          </div>
                          <div>
                            <label className="block font-label text-label-md mb-1">
                              Image ALT Text
                            </label>
                            <input
                              type="text"
                              disabled={!canEdit}
                              value={section.imageAlt}
                              onChange={(e) =>
                                updateSection(section.id, {
                                  ...section,
                                  imageAlt: e.target.value,
                                })
                              }
                              className="w-full rounded border border-light-outline-variant px-2.5 py-1.5 font-body text-body-sm"
                            />
                          </div>
                          <div>
                            <label className="block font-label text-label-md mb-1">
                              Caption
                            </label>
                            <input
                              type="text"
                              disabled={!canEdit}
                              value={section.imageCaption}
                              onChange={(e) =>
                                updateSection(section.id, {
                                  ...section,
                                  imageCaption: e.target.value,
                                })
                              }
                              className="w-full rounded border border-light-outline-variant px-2.5 py-1.5 font-body text-body-sm"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {section.type === "text_image" && (
                      <div className="flex flex-col gap-4">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          <div>
                            <label className="block font-label text-label-md mb-1">
                              Eyebrow
                            </label>
                            <input
                              type="text"
                              disabled={!canEdit}
                              value={section.eyebrow}
                              onChange={(e) =>
                                updateSection(section.id, {
                                  ...section,
                                  eyebrow: e.target.value,
                                })
                              }
                              className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
                            />
                          </div>
                          <div>
                            <label className="block font-label text-label-md mb-1">
                              Heading (H2)
                            </label>
                            <input
                              type="text"
                              disabled={!canEdit}
                              value={section.heading}
                              onChange={(e) =>
                                updateSection(section.id, {
                                  ...section,
                                  heading: e.target.value,
                                })
                              }
                              className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
                            />
                          </div>
                          <div>
                            <label className="block font-label text-label-md mb-1">
                              Image Side
                            </label>
                            <select
                              disabled={!canEdit}
                              value={section.mediaPosition}
                              onChange={(e) =>
                                updateSection(section.id, {
                                  ...section,
                                  mediaPosition: e.target.value as
                                    | "left"
                                    | "right",
                                })
                              }
                              className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
                            >
                              <option value="right">Image Right</option>
                              <option value="left">Image Left</option>
                            </select>
                          </div>
                        </div>
                        <div>
                          <label className="block font-label text-label-md mb-1">
                            Rich Body Copy
                          </label>
                          <RichTextEditor
                            value={section.bodyHtml}
                            onChange={(html) =>
                              canEdit &&
                              updateSection(section.id, {
                                ...section,
                                bodyHtml: html,
                              })
                            }
                            onUploadMessage={onNotify}
                          />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          <div>
                            <label className="block font-label text-label-md mb-1">
                              Image URL
                            </label>
                            <div className="flex gap-2">
                              <input
                                type="text"
                                disabled={!canEdit}
                                value={section.imageUrl}
                                onChange={(e) =>
                                  updateSection(section.id, {
                                    ...section,
                                    imageUrl: e.target.value,
                                  })
                                }
                                className="flex-1 rounded border border-light-outline-variant px-2.5 py-1.5 font-mono text-body-sm"
                              />
                              {canEdit && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    openMediaPicker((asset) =>
                                      updateSection(section.id, {
                                        ...section,
                                        imageUrl: asset.url,
                                        imageAlt:
                                          asset.altText || section.imageAlt,
                                        imageCaption:
                                          asset.caption || section.imageCaption,
                                      })
                                    )
                                  }
                                  className="rounded border border-light-primary text-light-primary px-2.5 py-1.5 font-label text-label-sm"
                                >
                                  Pick
                                </button>
                              )}
                            </div>
                          </div>
                          <div>
                            <label className="block font-label text-label-md mb-1">
                              ALT Text
                            </label>
                            <input
                              type="text"
                              disabled={!canEdit}
                              value={section.imageAlt}
                              onChange={(e) =>
                                updateSection(section.id, {
                                  ...section,
                                  imageAlt: e.target.value,
                                })
                              }
                              className="w-full rounded border border-light-outline-variant px-2.5 py-1.5 font-body text-body-sm"
                            />
                          </div>
                          <div>
                            <label className="block font-label text-label-md mb-1">
                              Caption
                            </label>
                            <input
                              type="text"
                              disabled={!canEdit}
                              value={section.imageCaption}
                              onChange={(e) =>
                                updateSection(section.id, {
                                  ...section,
                                  imageCaption: e.target.value,
                                })
                              }
                              className="w-full rounded border border-light-outline-variant px-2.5 py-1.5 font-body text-body-sm"
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            type="text"
                            disabled={!canEdit}
                            value={section.ctaLabel}
                            onChange={(e) =>
                              updateSection(section.id, {
                                ...section,
                                ctaLabel: e.target.value,
                              })
                            }
                            placeholder="Optional CTA label"
                            className="rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
                          />
                          <input
                            type="text"
                            disabled={!canEdit}
                            value={section.ctaHref}
                            onChange={(e) =>
                              updateSection(section.id, {
                                ...section,
                                ctaHref: e.target.value,
                              })
                            }
                            placeholder="/#book-call"
                            className="rounded border border-light-outline-variant px-3 py-2 font-mono text-body-sm"
                          />
                        </div>
                      </div>
                    )}

                    {section.type === "services_grid" && (
                      <div className="flex flex-col gap-4">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          <input
                            type="text"
                            disabled={!canEdit}
                            value={section.eyebrow}
                            onChange={(e) =>
                              updateSection(section.id, {
                                ...section,
                                eyebrow: e.target.value,
                              })
                            }
                            placeholder="Eyebrow"
                            className="rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
                          />
                          <input
                            type="text"
                            disabled={!canEdit}
                            value={section.heading}
                            onChange={(e) =>
                              updateSection(section.id, {
                                ...section,
                                heading: e.target.value,
                              })
                            }
                            placeholder="Section Heading"
                            className="rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
                          />
                          <select
                            disabled={!canEdit}
                            value={section.columns}
                            onChange={(e) =>
                              updateSection(section.id, {
                                ...section,
                                columns: Number(e.target.value) === 2 ? 2 : 3,
                              })
                            }
                            className="rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
                          >
                            <option value={3}>3 Columns</option>
                            <option value={2}>2 Columns</option>
                          </select>
                        </div>
                        <textarea
                          rows={2}
                          disabled={!canEdit}
                          value={section.intro}
                          onChange={(e) =>
                            updateSection(section.id, {
                              ...section,
                              intro: e.target.value,
                            })
                          }
                          placeholder="Section intro paragraph"
                          className="rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
                        />

                        <div className="flex flex-col gap-3">
                          {section.cards.map((card, cIdx) => (
                            <div
                              key={card.id}
                              className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-4 flex flex-col gap-2.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-label text-label-md text-light-on-surface">
                                  Card #{cIdx + 1}
                                </span>
                                {canEdit && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateSection(section.id, {
                                        ...section,
                                        cards: section.cards.filter(
                                          (c) => c.id !== card.id
                                        ),
                                      })
                                    }
                                    className="font-label text-label-sm text-light-error hover:underline"
                                  >
                                    Remove Card
                                  </button>
                                )}
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                <input
                                  type="text"
                                  disabled={!canEdit}
                                  value={card.title}
                                  onChange={(e) =>
                                    updateSection(section.id, {
                                      ...section,
                                      cards: section.cards.map((c) =>
                                        c.id === card.id
                                          ? { ...c, title: e.target.value }
                                          : c
                                      ),
                                    })
                                  }
                                  placeholder="Card Title"
                                  className="rounded border border-light-outline-variant bg-light-surface px-2.5 py-1.5 font-body text-body-sm"
                                />
                                <input
                                  type="text"
                                  disabled={!canEdit}
                                  value={card.icon}
                                  onChange={(e) =>
                                    updateSection(section.id, {
                                      ...section,
                                      cards: section.cards.map((c) =>
                                        c.id === card.id
                                          ? { ...c, icon: e.target.value }
                                          : c
                                      ),
                                    })
                                  }
                                  placeholder="Material icon (e.g. gavel)"
                                  className="rounded border border-light-outline-variant bg-light-surface px-2.5 py-1.5 font-mono text-body-sm"
                                />
                                <input
                                  type="text"
                                  disabled={!canEdit}
                                  value={card.badge}
                                  onChange={(e) =>
                                    updateSection(section.id, {
                                      ...section,
                                      cards: section.cards.map((c) =>
                                        c.id === card.id
                                          ? { ...c, badge: e.target.value }
                                          : c
                                      ),
                                    })
                                  }
                                  placeholder="Badge (optional)"
                                  className="rounded border border-light-outline-variant bg-light-surface px-2.5 py-1.5 font-body text-body-sm"
                                />
                              </div>
                              <textarea
                                rows={2}
                                disabled={!canEdit}
                                value={card.description}
                                onChange={(e) =>
                                  updateSection(section.id, {
                                    ...section,
                                    cards: section.cards.map((c) =>
                                      c.id === card.id
                                        ? { ...c, description: e.target.value }
                                        : c
                                    ),
                                  })
                                }
                                placeholder="Card description"
                                className="rounded border border-light-outline-variant bg-light-surface px-2.5 py-1.5 font-body text-body-sm"
                              />
                              <input
                                type="text"
                                disabled={!canEdit}
                                value={(card.bullets || []).join(" | ")}
                                onChange={(e) =>
                                  updateSection(section.id, {
                                    ...section,
                                    cards: section.cards.map((c) =>
                                      c.id === card.id
                                        ? {
                                            ...c,
                                            bullets: e.target.value
                                              .split("|")
                                              .map((b) => b.trim())
                                              .filter(Boolean),
                                          }
                                        : c
                                    ),
                                  })
                                }
                                placeholder="Bullets separated by | (e.g. Bullet 1 | Bullet 2)"
                                className="rounded border border-light-outline-variant bg-light-surface px-2.5 py-1.5 font-body text-body-sm"
                              />
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                <input
                                  type="text"
                                  disabled={!canEdit}
                                  value={card.ctaLabel}
                                  onChange={(e) =>
                                    updateSection(section.id, {
                                      ...section,
                                      cards: section.cards.map((c) =>
                                        c.id === card.id
                                          ? { ...c, ctaLabel: e.target.value }
                                          : c
                                      ),
                                    })
                                  }
                                  placeholder="CTA label"
                                  className="rounded border border-light-outline-variant bg-light-surface px-2.5 py-1.5 font-body text-body-sm"
                                />
                                <input
                                  type="text"
                                  disabled={!canEdit}
                                  value={card.ctaHref}
                                  onChange={(e) =>
                                    updateSection(section.id, {
                                      ...section,
                                      cards: section.cards.map((c) =>
                                        c.id === card.id
                                          ? { ...c, ctaHref: e.target.value }
                                          : c
                                      ),
                                    })
                                  }
                                  placeholder="CTA href"
                                  className="rounded border border-light-outline-variant bg-light-surface px-2.5 py-1.5 font-mono text-body-sm"
                                />
                              </div>
                            </div>
                          ))}
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() =>
                                updateSection(section.id, {
                                  ...section,
                                  cards: [
                                    ...section.cards,
                                    {
                                      id: `card-${Date.now().toString(36)}`,
                                      icon: "domain",
                                      badge: "",
                                      title: "New Capability",
                                      description: "",
                                      bullets: [],
                                      imageUrl: "",
                                      imageAlt: "",
                                      ctaLabel: "Learn more",
                                      ctaHref: "/#book-call",
                                    },
                                  ],
                                })
                              }
                              className="w-fit rounded border border-light-primary text-light-primary px-3 py-1.5 font-label text-label-md hover:bg-light-primary-container"
                            >
                              + Add Card
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    {section.type === "location_block" && (
                      <div className="flex flex-col gap-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <input
                            type="text"
                            disabled={!canEdit}
                            value={section.eyebrow}
                            onChange={(e) =>
                              updateSection(section.id, {
                                ...section,
                                eyebrow: e.target.value,
                              })
                            }
                            placeholder="Eyebrow"
                            className="rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
                          />
                          <input
                            type="text"
                            disabled={!canEdit}
                            value={section.heading}
                            onChange={(e) =>
                              updateSection(section.id, {
                                ...section,
                                heading: e.target.value,
                              })
                            }
                            placeholder="Heading"
                            className="rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
                          />
                        </div>
                        <textarea
                          rows={2}
                          disabled={!canEdit}
                          value={section.intro}
                          onChange={(e) =>
                            updateSection(section.id, {
                              ...section,
                              intro: e.target.value,
                            })
                          }
                          placeholder="Intro paragraph"
                          className="rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
                        />
                        {section.locations.map((loc, lIdx) => (
                          <div
                            key={loc.id}
                            className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-4 flex flex-col gap-2.5"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-label text-label-md">
                                Location #{lIdx + 1}
                              </span>
                              {canEdit && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateSection(section.id, {
                                      ...section,
                                      locations: section.locations.filter(
                                        (l) => l.id !== loc.id
                                      ),
                                    })
                                  }
                                  className="font-label text-label-sm text-light-error hover:underline"
                                >
                                  Remove
                                </button>
                              )}
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              <input
                                type="text"
                                disabled={!canEdit}
                                value={loc.name}
                                onChange={(e) =>
                                  updateSection(section.id, {
                                    ...section,
                                    locations: section.locations.map((l) =>
                                      l.id === loc.id
                                        ? { ...l, name: e.target.value }
                                        : l
                                    ),
                                  })
                                }
                                placeholder="Location / Corridor Name"
                                className="rounded border border-light-outline-variant bg-light-surface px-2.5 py-1.5 font-body text-body-sm"
                              />
                              <input
                                type="text"
                                disabled={!canEdit}
                                value={loc.tagline}
                                onChange={(e) =>
                                  updateSection(section.id, {
                                    ...section,
                                    locations: section.locations.map((l) =>
                                      l.id === loc.id
                                        ? { ...l, tagline: e.target.value }
                                        : l
                                    ),
                                  })
                                }
                                placeholder="Tagline"
                                className="rounded border border-light-outline-variant bg-light-surface px-2.5 py-1.5 font-body text-body-sm"
                              />
                              <input
                                type="text"
                                disabled={!canEdit}
                                value={loc.address}
                                onChange={(e) =>
                                  updateSection(section.id, {
                                    ...section,
                                    locations: section.locations.map((l) =>
                                      l.id === loc.id
                                        ? { ...l, address: e.target.value }
                                        : l
                                    ),
                                  })
                                }
                                placeholder="Address / Belt"
                                className="rounded border border-light-outline-variant bg-light-surface px-2.5 py-1.5 font-body text-body-sm"
                              />
                              <div className="flex gap-2">
                                <input
                                  type="text"
                                  disabled={!canEdit}
                                  value={loc.imageUrl}
                                  onChange={(e) =>
                                    updateSection(section.id, {
                                      ...section,
                                      locations: section.locations.map((l) =>
                                        l.id === loc.id
                                          ? { ...l, imageUrl: e.target.value }
                                          : l
                                      ),
                                    })
                                  }
                                  placeholder="Image URL"
                                  className="flex-1 rounded border border-light-outline-variant bg-light-surface px-2.5 py-1.5 font-mono text-body-sm"
                                />
                                {canEdit && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      openMediaPicker((asset) =>
                                        updateSection(section.id, {
                                          ...section,
                                          locations: section.locations.map((l) =>
                                            l.id === loc.id
                                              ? {
                                                  ...l,
                                                  imageUrl: asset.url,
                                                  imageAlt:
                                                    asset.altText || l.imageAlt,
                                                }
                                              : l
                                          ),
                                        })
                                      )
                                    }
                                    className="rounded border border-light-primary text-light-primary px-2.5 py-1 font-label text-label-sm"
                                  >
                                    Pick
                                  </button>
                                )}
                              </div>
                            </div>
                            <input
                              type="text"
                              disabled={!canEdit}
                              value={loc.imageAlt}
                              onChange={(e) =>
                                updateSection(section.id, {
                                  ...section,
                                  locations: section.locations.map((l) =>
                                    l.id === loc.id
                                      ? { ...l, imageAlt: e.target.value }
                                      : l
                                  ),
                                })
                              }
                              placeholder="Image ALT Text"
                              className="rounded border border-light-outline-variant bg-light-surface px-2.5 py-1.5 font-body text-body-sm"
                            />
                            <input
                              type="text"
                              disabled={!canEdit}
                              value={(loc.highlights || []).join(" | ")}
                              onChange={(e) =>
                                updateSection(section.id, {
                                  ...section,
                                  locations: section.locations.map((l) =>
                                    l.id === loc.id
                                      ? {
                                          ...l,
                                          highlights: e.target.value
                                            .split("|")
                                            .map((x) => x.trim())
                                            .filter(Boolean),
                                        }
                                      : l
                                  ),
                                })
                              }
                              placeholder="Highlights separated by |"
                              className="rounded border border-light-outline-variant bg-light-surface px-2.5 py-1.5 font-body text-body-sm"
                            />
                          </div>
                        ))}
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() =>
                              updateSection(section.id, {
                                ...section,
                                locations: [
                                  ...section.locations,
                                  {
                                    id: `loc-${Date.now().toString(36)}`,
                                    name: "New Gurugram Corridor",
                                    tagline: "",
                                    address: "Gurugram, Haryana",
                                    highlights: [],
                                    badges: [],
                                    imageUrl: "/images/commercial-office.jpg",
                                    imageAlt: "Gurugram commercial office corridor",
                                    imageCaption: "",
                                    mapLink: "",
                                    ctaLabel: "Discuss Corridor",
                                    ctaHref: "/#book-call",
                                  },
                                ],
                              })
                            }
                            className="w-fit rounded border border-light-primary text-light-primary px-3 py-1.5 font-label text-label-md hover:bg-light-primary-container"
                          >
                            + Add Location Card
                          </button>
                        )}
                      </div>
                    )}

                    {section.type === "testimonials" && (
                      <div className="flex flex-col gap-3">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          <input
                            type="text"
                            disabled={!canEdit}
                            value={section.eyebrow}
                            onChange={(e) =>
                              updateSection(section.id, {
                                ...section,
                                eyebrow: e.target.value,
                              })
                            }
                            placeholder="Eyebrow"
                            className="rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
                          />
                          <input
                            type="text"
                            disabled={!canEdit}
                            value={section.heading}
                            onChange={(e) =>
                              updateSection(section.id, {
                                ...section,
                                heading: e.target.value,
                              })
                            }
                            placeholder="Heading"
                            className="rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
                          />
                          <select
                            disabled={!canEdit}
                            value={section.source}
                            onChange={(e) =>
                              updateSection(section.id, {
                                ...section,
                                source: e.target.value as "global" | "custom",
                              })
                            }
                            className="rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
                          >
                            <option value="global">
                              Use Global Testimonials ({globalTestimonials.length})
                            </option>
                            <option value="custom">Custom Section Items</option>
                          </select>
                        </div>

                        {section.source === "custom" && (
                          <div className="flex flex-col gap-2.5">
                            {section.items.map((item, tIdx) => (
                              <div
                                key={item.id}
                                className="rounded bg-light-surface-container-low border border-light-outline-variant p-3.5 flex flex-col gap-2"
                              >
                                <div className="flex justify-between">
                                  <span className="font-label text-label-md">
                                    Testimonial #{tIdx + 1}
                                  </span>
                                  {canEdit && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateSection(section.id, {
                                          ...section,
                                          items: section.items.filter(
                                            (x) => x.id !== item.id
                                          ),
                                        })
                                      }
                                      className="font-label text-label-sm text-light-error"
                                    >
                                      Remove
                                    </button>
                                  )}
                                </div>
                                <textarea
                                  rows={2}
                                  disabled={!canEdit}
                                  value={item.quote}
                                  onChange={(e) =>
                                    updateSection(section.id, {
                                      ...section,
                                      items: section.items.map((x) =>
                                        x.id === item.id
                                          ? { ...x, quote: e.target.value }
                                          : x
                                      ),
                                    })
                                  }
                                  placeholder="Client quote"
                                  className="rounded border border-light-outline-variant bg-light-surface px-2.5 py-1.5 font-body text-body-sm"
                                />
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                  <input
                                    type="text"
                                    disabled={!canEdit}
                                    value={item.authorName}
                                    onChange={(e) =>
                                      updateSection(section.id, {
                                        ...section,
                                        items: section.items.map((x) =>
                                          x.id === item.id
                                            ? { ...x, authorName: e.target.value }
                                            : x
                                        ),
                                      })
                                    }
                                    placeholder="Author Name"
                                    className="rounded border border-light-outline-variant bg-light-surface px-2.5 py-1.5 font-body text-body-sm"
                                  />
                                  <input
                                    type="text"
                                    disabled={!canEdit}
                                    value={item.roleCompany}
                                    onChange={(e) =>
                                      updateSection(section.id, {
                                        ...section,
                                        items: section.items.map((x) =>
                                          x.id === item.id
                                            ? {
                                                ...x,
                                                roleCompany: e.target.value,
                                              }
                                            : x
                                        ),
                                      })
                                    }
                                    placeholder="Role / Family Office"
                                    className="rounded border border-light-outline-variant bg-light-surface px-2.5 py-1.5 font-body text-body-sm"
                                  />
                                  <input
                                    type="text"
                                    disabled={!canEdit}
                                    value={item.tag}
                                    onChange={(e) =>
                                      updateSection(section.id, {
                                        ...section,
                                        items: section.items.map((x) =>
                                          x.id === item.id
                                            ? { ...x, tag: e.target.value }
                                            : x
                                        ),
                                      })
                                    }
                                    placeholder="Tag"
                                    className="rounded border border-light-outline-variant bg-light-surface px-2.5 py-1.5 font-body text-body-sm"
                                  />
                                </div>
                              </div>
                            ))}
                            {canEdit && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateSection(section.id, {
                                    ...section,
                                    items: [
                                      ...section.items,
                                      {
                                        id: `test-${Date.now().toString(36)}`,
                                        quote: "",
                                        authorName: "",
                                        roleCompany: "",
                                        avatarUrl: "",
                                        avatarAlt: "",
                                        tag: "Portfolio Advisory",
                                        rating: 5,
                                      },
                                    ],
                                  })
                                }
                                className="w-fit rounded border border-light-primary text-light-primary px-3 py-1.5 font-label text-label-md"
                              >
                                + Add Testimonial
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {section.type === "faq" && (
                      <div className="flex flex-col gap-3">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          <input
                            type="text"
                            disabled={!canEdit}
                            value={section.eyebrow}
                            onChange={(e) =>
                              updateSection(section.id, {
                                ...section,
                                eyebrow: e.target.value,
                              })
                            }
                            placeholder="Eyebrow"
                            className="rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
                          />
                          <input
                            type="text"
                            disabled={!canEdit}
                            value={section.heading}
                            onChange={(e) =>
                              updateSection(section.id, {
                                ...section,
                                heading: e.target.value,
                              })
                            }
                            placeholder="Heading"
                            className="rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
                          />
                          <select
                            disabled={!canEdit}
                            value={section.source}
                            onChange={(e) =>
                              updateSection(section.id, {
                                ...section,
                                source: e.target.value as "global" | "custom",
                              })
                            }
                            className="rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
                          >
                            <option value="custom">Custom Section FAQs</option>
                            <option value="global">
                              Use Global FAQs ({globalFaqs.length})
                            </option>
                          </select>
                        </div>

                        <label className="inline-flex items-center gap-2 font-body text-body-sm text-light-on-surface cursor-pointer">
                          <input
                            type="checkbox"
                            disabled={!canEdit}
                            checked={section.emitFaqSchema}
                            onChange={(e) =>
                              updateSection(section.id, {
                                ...section,
                                emitFaqSchema: e.target.checked,
                              })
                            }
                            className="rounded border-light-outline text-light-primary"
                          />
                          <span>
                            Auto-emit FAQPage JSON-LD schema for this section
                            (automatically skipped if manual FAQPage schema
                            exists)
                          </span>
                        </label>

                        {section.source === "custom" && (
                          <div className="flex flex-col gap-2.5">
                            {section.items.map((faq, fIdx) => (
                              <div
                                key={faq.id}
                                className="rounded bg-light-surface-container-low border border-light-outline-variant p-3.5 flex flex-col gap-2"
                              >
                                <div className="flex justify-between">
                                  <span className="font-label text-label-md">
                                    FAQ #{fIdx + 1}
                                  </span>
                                  {canEdit && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateSection(section.id, {
                                          ...section,
                                          items: section.items.filter(
                                            (x) => x.id !== faq.id
                                          ),
                                        })
                                      }
                                      className="font-label text-label-sm text-light-error"
                                    >
                                      Remove
                                    </button>
                                  )}
                                </div>
                                <input
                                  type="text"
                                  disabled={!canEdit}
                                  value={faq.question}
                                  onChange={(e) =>
                                    updateSection(section.id, {
                                      ...section,
                                      items: section.items.map((x) =>
                                        x.id === faq.id
                                          ? { ...x, question: e.target.value }
                                          : x
                                      ),
                                    })
                                  }
                                  placeholder="Question"
                                  className="rounded border border-light-outline-variant bg-light-surface px-2.5 py-1.5 font-body text-body-sm"
                                />
                                <textarea
                                  rows={2}
                                  disabled={!canEdit}
                                  value={faq.answer}
                                  onChange={(e) =>
                                    updateSection(section.id, {
                                      ...section,
                                      items: section.items.map((x) =>
                                        x.id === faq.id
                                          ? { ...x, answer: e.target.value }
                                          : x
                                      ),
                                    })
                                  }
                                  placeholder="Answer"
                                  className="rounded border border-light-outline-variant bg-light-surface px-2.5 py-1.5 font-body text-body-sm"
                                />
                              </div>
                            ))}
                            {canEdit && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateSection(section.id, {
                                    ...section,
                                    items: [
                                      ...section.items,
                                      {
                                        id: `faq-${Date.now().toString(36)}`,
                                        question: "",
                                        answer: "",
                                      },
                                    ],
                                  })
                                }
                                className="w-fit rounded border border-light-primary text-light-primary px-3 py-1.5 font-label text-label-md"
                              >
                                + Add FAQ Item
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {section.type === "cta" && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <input
                          type="text"
                          disabled={!canEdit}
                          value={section.eyebrow}
                          onChange={(e) =>
                            updateSection(section.id, {
                              ...section,
                              eyebrow: e.target.value,
                            })
                          }
                          placeholder="Eyebrow"
                          className="rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
                        />
                        <input
                          type="text"
                          disabled={!canEdit}
                          value={section.heading}
                          onChange={(e) =>
                            updateSection(section.id, {
                              ...section,
                              heading: e.target.value,
                            })
                          }
                          placeholder="CTA Heading"
                          className="rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
                        />
                        <textarea
                          rows={2}
                          disabled={!canEdit}
                          value={section.copy}
                          onChange={(e) =>
                            updateSection(section.id, {
                              ...section,
                              copy: e.target.value,
                            })
                          }
                          placeholder="Supporting copy"
                          className="md:col-span-2 rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
                        />
                        <input
                          type="text"
                          disabled={!canEdit}
                          value={section.primaryCtaLabel}
                          onChange={(e) =>
                            updateSection(section.id, {
                              ...section,
                              primaryCtaLabel: e.target.value,
                            })
                          }
                          placeholder="Primary CTA Label"
                          className="rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
                        />
                        <input
                          type="text"
                          disabled={!canEdit}
                          value={section.primaryCtaHref}
                          onChange={(e) =>
                            updateSection(section.id, {
                              ...section,
                              primaryCtaHref: e.target.value,
                            })
                          }
                          placeholder="Primary CTA Href"
                          className="rounded border border-light-outline-variant px-3 py-2 font-mono text-body-sm"
                        />
                        <label className="inline-flex items-center gap-2 font-body text-body-sm">
                          <input
                            type="checkbox"
                            disabled={!canEdit}
                            checked={section.showCalEmbed}
                            onChange={(e) =>
                              updateSection(section.id, {
                                ...section,
                                showCalEmbed: e.target.checked,
                              })
                            }
                            className="rounded border-light-outline text-light-primary"
                          />
                          <span>Embed Cal.com Video Call Widget</span>
                        </label>
                        <label className="inline-flex items-center gap-2 font-body text-body-sm">
                          <input
                            type="checkbox"
                            disabled={!canEdit}
                            checked={section.showWhatsAppAction}
                            onChange={(e) =>
                              updateSection(section.id, {
                                ...section,
                                showWhatsAppAction: e.target.checked,
                              })
                            }
                            className="rounded border-light-outline text-light-primary"
                          />
                          <span>Show Chat on WhatsApp Button</span>
                        </label>
                      </div>
                    )}

                    {section.type === "rich_text" && (
                      <div className="flex flex-col gap-3">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <input
                            type="text"
                            disabled={!canEdit}
                            value={section.eyebrow}
                            onChange={(e) =>
                              updateSection(section.id, {
                                ...section,
                                eyebrow: e.target.value,
                              })
                            }
                            placeholder="Eyebrow"
                            className="rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
                          />
                          <input
                            type="text"
                            disabled={!canEdit}
                            value={section.heading}
                            onChange={(e) =>
                              updateSection(section.id, {
                                ...section,
                                heading: e.target.value,
                              })
                            }
                            placeholder="Heading (H2)"
                            className="rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
                          />
                        </div>
                        <RichTextEditor
                          value={section.bodyHtml}
                          onChange={(html) =>
                            canEdit &&
                            updateSection(section.id, {
                              ...section,
                              bodyHtml: html,
                            })
                          }
                          onUploadMessage={onNotify}
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Add Section Template Modal */}
      {showAddModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Add Page Builder Section"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAddModal(false);
          }}
          className="fixed inset-0 z-50 bg-light-on-surface/50 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-3xl max-h-[85vh] rounded-lg bg-light-surface border border-light-outline-variant shadow-ambient flex flex-col overflow-hidden">
            <div className="px-6 py-4 bg-light-surface-container-low border-b border-light-outline-variant flex items-center justify-between">
              <h3 className="font-headline text-headline-sm text-light-on-surface">
                Choose a Reusable Section Template
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="w-8 h-8 rounded border border-light-outline-variant bg-light-surface inline-flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-[18px]">
                  close
                </span>
              </button>
            </div>
            <div className="p-6 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-4">
              {SECTION_TEMPLATE_META.map((tpl) => (
                <button
                  key={tpl.type}
                  type="button"
                  onClick={() => addSection(tpl.type)}
                  className="text-left rounded-lg border border-light-outline-variant hover:border-light-primary bg-light-surface p-4 flex items-start gap-3.5 transition-colors duration-state-change"
                >
                  <div className="w-10 h-10 rounded bg-light-primary-container text-light-primary flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[20px]">
                      {tpl.icon}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="font-title text-title-md text-light-on-surface">
                      {tpl.label}
                    </span>
                    <span className="font-body text-body-sm text-light-on-surface-variant">
                      {tpl.description}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Live Preview Modal */}
      {showPreview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Page Builder Live Preview"
          className="fixed inset-0 z-50 bg-light-on-surface/50 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-6xl max-h-[90vh] rounded-lg bg-light-surface border border-light-outline-variant flex flex-col overflow-hidden">
            <div className="px-5 py-3 bg-light-surface-container-low border-b border-light-outline-variant flex items-center justify-between">
              <span className="font-label text-label-md uppercase tracking-wider text-light-primary">
                Live Public Section Preview
              </span>
              <button
                type="button"
                onClick={() => setShowPreview(false)}
                className="rounded border border-light-outline-variant bg-light-surface px-3 py-1 font-label text-label-md"
              >
                Close Preview
              </button>
            </div>
            <div className="overflow-y-auto flex-1 bg-light-surface">
              <SectionRenderer
                sections={sections}
                globalTestimonials={globalTestimonials}
                globalFaqs={globalFaqs}
              />
            </div>
          </div>
        </div>
      )}

      <MediaPickerModal
        isOpen={pickerCallback !== null}
        onClose={() => setPickerCallback(null)}
        assets={mediaAssets}
        onAssetsChanged={onMediaAssetsChanged}
        onSelect={(asset) => {
          pickerCallback?.(asset);
          setPickerCallback(null);
        }}
      />
    </div>
  );
}

/**
 * Standalone Page Builder view accessible from Sidebar Section #2.
 */
export function PageBuilderPanel({
  pages,
  selectedPageId,
  onSelectPageId,
  onPageUpdated,
  canEdit,
  mediaAssets,
  onMediaAssetsChanged,
  globalTestimonials,
  globalFaqs,
  onNotify,
}: {
  pages: PageRecord[];
  selectedPageId: string;
  onSelectPageId: (id: string) => void;
  onPageUpdated: (page: PageRecord) => void;
  canEdit: boolean;
  mediaAssets: MediaAsset[];
  onMediaAssetsChanged: (next: MediaAsset[]) => void;
  globalTestimonials: TestimonialItem[];
  globalFaqs: GlobalFaqItem[];
  onNotify: NotifyFn;
}) {
  const activePage =
    pages.find((p) => p.id === selectedPageId) ?? pages[0] ?? null;
  const [draftSections, setDraftSections] = useState<PageSection[]>(
    activePage?.content.sections ?? []
  );
  const [draftPageId, setDraftPageId] = useState<string>(activePage?.id ?? "");
  const [saving, setSaving] = useState(false);

  if (activePage && activePage.id !== draftPageId) {
    setDraftPageId(activePage.id);
    setDraftSections(activePage.content.sections ?? []);
  }

  if (!activePage) {
    return (
      <div className="rounded-lg bg-light-surface border border-light-outline-variant p-8 text-center">
        No pages available.
      </div>
    );
  }

  const isDirty =
    JSON.stringify(draftSections) !==
    JSON.stringify(activePage.content.sections);

  const handleSave = async (nextStatus?: PageRecord["status"]) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/pages/${activePage.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: nextStatus ?? activePage.status,
          content: {
            ...activePage.content,
            sections: draftSections,
          },
          changeSummary: `Updated Page Builder sections (${draftSections.length} sections)`,
        }),
      });
      const data = (await res.json()) as { page?: PageRecord; error?: string };
      if (!res.ok || !data.page) {
        throw new Error(data.error || "Failed to save sections.");
      }
      onPageUpdated(data.page);
      setDraftSections(data.page.content.sections);
      onNotify("success", `Saved Page Builder sections for "${data.page.title}".`);
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Failed to save sections."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 pb-24">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-label text-label-md uppercase tracking-wider text-light-primary">
            VISUAL LAYOUT STUDIO
          </p>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
            Page Builder
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={activePage.id}
            onChange={(e) => onSelectPageId(e.target.value)}
            className="rounded border border-light-outline-variant bg-light-surface px-3.5 py-2 font-body text-body-sm"
          >
            {pages.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title} ({p.slug}) [{p.status}]
              </option>
            ))}
          </select>
          <a
            href={`${activePage.slug}${activePage.status !== "published" ? "?preview=1" : ""}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded border border-light-outline-variant bg-light-surface px-3 py-2 font-label text-label-md hover:border-light-primary hover:text-light-primary"
          >
            <span className="material-symbols-outlined text-[16px]">
              open_in_new
            </span>
            <span>Open Page</span>
          </a>
        </div>
      </div>

      <PageBuilderEditor
        sections={draftSections}
        onChange={setDraftSections}
        canEdit={canEdit}
        mediaAssets={mediaAssets}
        onMediaAssetsChanged={onMediaAssetsChanged}
        globalTestimonials={globalTestimonials}
        globalFaqs={globalFaqs}
        onNotify={onNotify}
      />

      {canEdit && isDirty && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-2xl rounded-lg bg-light-surface border border-light-primary shadow-ambient px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <span className="font-label text-label-md text-light-on-surface">
            Unsaved Page Builder changes on <strong>{activePage.slug}</strong>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => setDraftSections(activePage.content.sections)}
              className="rounded border border-light-outline-variant px-3.5 py-2 font-label text-label-md"
            >
              Discard
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave()}
              className="rounded bg-light-primary hover:bg-light-primary-hover text-light-on-primary px-4 py-2 font-label text-label-md disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save & Publish Sections"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
