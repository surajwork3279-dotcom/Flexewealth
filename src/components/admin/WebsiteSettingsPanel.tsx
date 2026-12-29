"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  CmsSettingsBundle,
  GlobalFaqItem,
  InquiryRecord,
  MediaAsset,
  NavigationSettings,
  SiteGlobalSettings,
  TestimonialItem,
} from "@/lib/cms/types";
import { MediaPickerModal } from "./MediaPickerModal";
import type { NotifyFn } from "./admin-types";

interface WebsiteSettingsPanelProps {
  settings: CmsSettingsBundle;
  onSettingsUpdated: (next: CmsSettingsBundle) => void;
  canWriteGlobal: boolean;
  canWriteContent: boolean;
  canViewInquiries: boolean;
  mediaAssets: MediaAsset[];
  onMediaAssetsChanged: (next: MediaAsset[]) => void;
  onNotify: NotifyFn;
}

export function WebsiteSettingsPanel({
  settings,
  onSettingsUpdated,
  canWriteGlobal,
  canWriteContent,
  canViewInquiries,
  mediaAssets,
  onMediaAssetsChanged,
  onNotify,
}: WebsiteSettingsPanelProps) {
  const [tab, setTab] = useState<
    "general" | "header" | "footer" | "content" | "inquiries"
  >(canWriteGlobal ? "general" : "content");

  const [siteGlobal, setSiteGlobal] = useState<SiteGlobalSettings>(
    settings.site_global
  );
  const [navigation, setNavigation] = useState<NavigationSettings>(
    settings.navigation
  );
  const [faqs, setFaqs] = useState<GlobalFaqItem[]>(settings.global_faqs);
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>(
    settings.global_testimonials
  );
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [saving, setSaving] = useState(false);
  const [showOgPicker, setShowOgPicker] = useState(false);

  const loadInquiries = useCallback(async () => {
    if (!canViewInquiries) return;
    const res = await fetch("/api/admin/inquiries");
    if (res.ok) {
      const data = (await res.json()) as { inquiries?: InquiryRecord[] };
      setInquiries(data.inquiries || []);
    }
  }, [canViewInquiries]);

  useEffect(() => {
    if (tab === "inquiries") {
      void loadInquiries();
    }
  }, [tab, loadInquiries]);

  const saveKey = async <K extends keyof CmsSettingsBundle>(
    key: K,
    value: CmsSettingsBundle[K],
    successMsg: string
  ) => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, value }),
      });
      const data = (await res.json()) as {
        value?: CmsSettingsBundle[K];
        error?: string;
      };
      if (!res.ok || data.value === undefined) {
        throw new Error(data.error || "Failed to save settings.");
      }
      onSettingsUpdated({ ...settings, [key]: data.value });
      onNotify("success", successMsg);
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Failed to save settings."
      );
    } finally {
      setSaving(false);
    }
  };

  const moveItem = <T,>(list: T[], idx: number, delta: number): T[] => {
    const target = idx + delta;
    if (target < 0 || target >= list.length) return list;
    const copy = [...list];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    return copy;
  };

  return (
    <div className="flex flex-col gap-6 pb-20">
      <div>
        <p className="font-label text-label-md uppercase tracking-wider text-light-primary">
          GLOBAL CONFIGURATION
        </p>
        <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
          Website Settings
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant">
          Manage global brand identity, live Header &amp; Footer navigation,
          Global FAQs &amp; Testimonials, and Partnership/Careers inquiries.
        </p>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-1 border-b border-light-outline-variant">
        {[
          { id: "general", label: "General & Global Details" },
          { id: "header", label: "Header & Navigation" },
          { id: "footer", label: "Footer & Ecosystem" },
          { id: "content", label: "Global Testimonials & FAQs" },
          ...(canViewInquiries
            ? [{ id: "inquiries", label: `Inquiries Inbox` }]
            : []),
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as typeof tab)}
            className={`px-4 py-2.5 font-label text-label-md border-b-2 ${
              tab === item.id
                ? "border-light-primary text-light-primary"
                : "border-transparent text-light-on-surface-variant"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* TAB 1: GENERAL */}
      {tab === "general" && (
        <div className="rounded-lg bg-light-surface border border-light-outline-variant p-6 flex flex-col gap-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-label text-label-md mb-1">
                Brand Name
              </label>
              <input
                type="text"
                disabled={!canWriteGlobal}
                value={siteGlobal.brandName}
                onChange={(e) =>
                  setSiteGlobal({ ...siteGlobal, brandName: e.target.value })
                }
                className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
              />
            </div>
            <div>
              <label className="block font-label text-label-md mb-1">
                Navbar Subtitle
              </label>
              <input
                type="text"
                disabled={!canWriteGlobal}
                value={siteGlobal.brandSubtitle}
                onChange={(e) =>
                  setSiteGlobal({ ...siteGlobal, brandSubtitle: e.target.value })
                }
                className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
              />
            </div>
            <div>
              <label className="block font-label text-label-md mb-1">
                Canonical Site URL
              </label>
              <input
                type="url"
                disabled={!canWriteGlobal}
                value={siteGlobal.siteUrl}
                onChange={(e) =>
                  setSiteGlobal({ ...siteGlobal, siteUrl: e.target.value })
                }
                className="w-full rounded border border-light-outline-variant px-3 py-2 font-mono text-body-sm"
              />
            </div>
            <div>
              <label className="block font-label text-label-md mb-1">
                Default Meta Title Suffix
              </label>
              <input
                type="text"
                disabled={!canWriteGlobal}
                value={siteGlobal.defaultMetaTitleSuffix}
                onChange={(e) =>
                  setSiteGlobal({
                    ...siteGlobal,
                    defaultMetaTitleSuffix: e.target.value,
                  })
                }
                className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block font-label text-label-md mb-1">
                Default Fallback Meta Description
              </label>
              <textarea
                rows={2}
                disabled={!canWriteGlobal}
                value={siteGlobal.defaultMetaDescription}
                onChange={(e) =>
                  setSiteGlobal({
                    ...siteGlobal,
                    defaultMetaDescription: e.target.value,
                  })
                }
                className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
              />
            </div>
            <div>
              <label className="block font-label text-label-md mb-1">
                Default Fallback OG Image
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  disabled={!canWriteGlobal}
                  value={siteGlobal.defaultOgImage}
                  onChange={(e) =>
                    setSiteGlobal({
                      ...siteGlobal,
                      defaultOgImage: e.target.value,
                    })
                  }
                  className="flex-1 rounded border border-light-outline-variant px-3 py-2 font-mono text-body-sm"
                />
                {canWriteGlobal && (
                  <button
                    type="button"
                    onClick={() => setShowOgPicker(true)}
                    className="rounded border border-light-primary text-light-primary px-3 py-2 font-label text-label-sm"
                  >
                    Pick
                  </button>
                )}
              </div>
            </div>
            <div>
              <label className="block font-label text-label-md mb-1">
                WhatsApp CTA Destination URL (Number remains hidden in copy)
              </label>
              <input
                type="url"
                disabled={!canWriteGlobal}
                value={siteGlobal.whatsappUrl}
                onChange={(e) =>
                  setSiteGlobal({ ...siteGlobal, whatsappUrl: e.target.value })
                }
                className="w-full rounded border border-light-outline-variant px-3 py-2 font-mono text-body-sm"
              />
            </div>
            <div>
              <label className="block font-label text-label-md mb-1">
                Corporate Office Address
              </label>
              <textarea
                rows={2}
                disabled={!canWriteGlobal}
                value={siteGlobal.corporateOfficeAddress}
                onChange={(e) =>
                  setSiteGlobal({
                    ...siteGlobal,
                    corporateOfficeAddress: e.target.value,
                  })
                }
                className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
              />
            </div>
            <div>
              <label className="block font-label text-label-md mb-1">
                Registered Office Address
              </label>
              <textarea
                rows={2}
                disabled={!canWriteGlobal}
                value={siteGlobal.registeredOfficeAddress}
                onChange={(e) =>
                  setSiteGlobal({
                    ...siteGlobal,
                    registeredOfficeAddress: e.target.value,
                  })
                }
                className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block font-label text-label-md mb-1">
                Global Custom &lt;head&gt; Code (Admin-only, Public Pages Only)
              </label>
              <textarea
                rows={3}
                disabled={!canWriteGlobal}
                value={siteGlobal.customGlobalHead}
                onChange={(e) =>
                  setSiteGlobal({
                    ...siteGlobal,
                    customGlobalHead: e.target.value,
                  })
                }
                className="w-full rounded border border-light-outline-variant px-3 py-2 font-mono text-body-sm"
              />
            </div>
          </div>

          {canWriteGlobal && (
            <div>
              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  void saveKey(
                    "site_global",
                    siteGlobal,
                    "Global site details saved and revalidated."
                  )
                }
                className="rounded bg-light-primary text-light-on-primary px-5 py-2.5 font-label text-label-md disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save Global Details"}
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: HEADER & NAVIGATION */}
      {tab === "header" && (
        <div className="rounded-lg bg-light-surface border border-light-outline-variant p-6 flex flex-col gap-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-label text-label-md mb-1">
                Primary Header CTA Label
              </label>
              <input
                type="text"
                disabled={!canWriteGlobal}
                value={navigation.headerCtaLabel}
                onChange={(e) =>
                  setNavigation({
                    ...navigation,
                    headerCtaLabel: e.target.value,
                  })
                }
                className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
              />
            </div>
            <div>
              <label className="block font-label text-label-md mb-1">
                Primary Header CTA Link
              </label>
              <input
                type="text"
                disabled={!canWriteGlobal}
                value={navigation.headerCtaHref}
                onChange={(e) =>
                  setNavigation({
                    ...navigation,
                    headerCtaHref: e.target.value,
                  })
                }
                className="w-full rounded border border-light-outline-variant px-3 py-2 font-mono text-body-sm"
              />
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-sm">
                Header Navigation Items
              </h2>
              {canWriteGlobal && (
                <button
                  type="button"
                  onClick={() =>
                    setNavigation({
                      ...navigation,
                      headerLinks: [
                        ...navigation.headerLinks,
                        {
                          id: `nav-${Date.now().toString(36)}`,
                          label: "New Link",
                          href: "/",
                          enabled: true,
                          openInNewTab: false,
                        },
                      ],
                    })
                  }
                  className="rounded border border-light-primary text-light-primary px-3 py-1 font-label text-label-sm"
                >
                  + Add Link
                </button>
              )}
            </div>

            {navigation.headerLinks.map((item, idx) => (
              <div
                key={item.id}
                className="rounded bg-light-surface-container-low border border-light-outline-variant p-3 flex flex-wrap items-center gap-2.5"
              >
                <input
                  type="text"
                  disabled={!canWriteGlobal}
                  value={item.label}
                  onChange={(e) =>
                    setNavigation({
                      ...navigation,
                      headerLinks: navigation.headerLinks.map((n) =>
                        n.id === item.id ? { ...n, label: e.target.value } : n
                      ),
                    })
                  }
                  className="rounded border border-light-outline-variant bg-light-surface px-2.5 py-1.5 font-body text-body-sm flex-1 min-w-[140px]"
                />
                <input
                  type="text"
                  disabled={!canWriteGlobal}
                  value={item.href}
                  onChange={(e) =>
                    setNavigation({
                      ...navigation,
                      headerLinks: navigation.headerLinks.map((n) =>
                        n.id === item.id ? { ...n, href: e.target.value } : n
                      ),
                    })
                  }
                  className="rounded border border-light-outline-variant bg-light-surface px-2.5 py-1.5 font-mono text-body-sm flex-1 min-w-[160px]"
                />
                <label className="inline-flex items-center gap-1 font-label text-label-sm">
                  <input
                    type="checkbox"
                    disabled={!canWriteGlobal}
                    checked={item.enabled}
                    onChange={(e) =>
                      setNavigation({
                        ...navigation,
                        headerLinks: navigation.headerLinks.map((n) =>
                          n.id === item.id
                            ? { ...n, enabled: e.target.checked }
                            : n
                        ),
                      })
                    }
                    className="rounded border-light-outline text-light-primary"
                  />
                  <span>Active</span>
                </label>
                {canWriteGlobal && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        setNavigation({
                          ...navigation,
                          headerLinks: moveItem(navigation.headerLinks, idx, -1),
                        })
                      }
                      className="rounded border border-light-outline-variant bg-light-surface px-2 py-1 text-label-sm"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setNavigation({
                          ...navigation,
                          headerLinks: moveItem(navigation.headerLinks, idx, 1),
                        })
                      }
                      className="rounded border border-light-outline-variant bg-light-surface px-2 py-1 text-label-sm"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setNavigation({
                          ...navigation,
                          headerLinks: navigation.headerLinks.filter(
                            (n) => n.id !== item.id
                          ),
                        })
                      }
                      className="rounded border border-light-outline-variant bg-light-surface px-2 py-1 text-label-sm text-light-error"
                    >
                      ×
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          {canWriteGlobal && (
            <div>
              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  void saveKey(
                    "navigation",
                    navigation,
                    "Header navigation updated live."
                  )
                }
                className="rounded bg-light-primary text-light-on-primary px-5 py-2.5 font-label text-label-md"
              >
                {saving ? "Saving..." : "Save Header Navigation"}
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: FOOTER & ECOSYSTEM */}
      {tab === "footer" && (
        <div className="rounded-lg bg-light-surface border border-light-outline-variant p-6 flex flex-col gap-5">
          <div>
            <label className="block font-label text-label-md mb-1">
              Footer Copyright Line
            </label>
            <input
              type="text"
              disabled={!canWriteGlobal}
              value={siteGlobal.copyrightText}
              onChange={(e) =>
                setSiteGlobal({ ...siteGlobal, copyrightText: e.target.value })
              }
              className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
            />
          </div>

          <div className="flex flex-col gap-2">
            <h3 className="font-headline text-headline-sm">
              Top Ecosystem Bar Sister Links
            </h3>
            {navigation.ecosystemLinks.map((eco) => (
              <div
                key={eco.id}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
              >
                <input
                  type="text"
                  disabled={!canWriteGlobal}
                  value={eco.label}
                  onChange={(e) =>
                    setNavigation({
                      ...navigation,
                      ecosystemLinks: navigation.ecosystemLinks.map((x) =>
                        x.id === eco.id ? { ...x, label: e.target.value } : x
                      ),
                    })
                  }
                  className="sm:col-span-6 rounded border border-light-outline-variant px-2.5 py-1.5 font-body text-body-sm"
                />
                <input
                  type="url"
                  disabled={!canWriteGlobal}
                  value={eco.href}
                  onChange={(e) =>
                    setNavigation({
                      ...navigation,
                      ecosystemLinks: navigation.ecosystemLinks.map((x) =>
                        x.id === eco.id ? { ...x, href: e.target.value } : x
                      ),
                    })
                  }
                  className="sm:col-span-5 rounded border border-light-outline-variant px-2.5 py-1.5 font-mono text-body-sm"
                />
                <input
                  type="checkbox"
                  disabled={!canWriteGlobal}
                  checked={eco.enabled}
                  onChange={(e) =>
                    setNavigation({
                      ...navigation,
                      ecosystemLinks: navigation.ecosystemLinks.map((x) =>
                        x.id === eco.id
                          ? { ...x, enabled: e.target.checked }
                          : x
                      ),
                    })
                  }
                  className="rounded border-light-outline text-light-primary"
                />
              </div>
            ))}
          </div>

          {canWriteGlobal && (
            <div className="flex gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={async () => {
                  await saveKey("navigation", navigation, "Footer & Ecosystem links saved.");
                  await saveKey("site_global", siteGlobal, "Footer copyright saved.");
                }}
                className="rounded bg-light-primary text-light-on-primary px-5 py-2.5 font-label text-label-md"
              >
                {saving ? "Saving..." : "Save Footer & Ecosystem"}
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: GLOBAL TESTIMONIALS & FAQS */}
      {tab === "content" && (
        <div className="flex flex-col gap-6">
          {/* Global FAQs */}
          <div className="rounded-lg bg-light-surface border border-light-outline-variant p-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-headline text-headline-sm">
                  Global FAQs ({faqs.length})
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Rendered on the Flexewealth Home page and reusable in any Page
                  Builder FAQ section.
                </p>
              </div>
              {canWriteContent && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setFaqs([
                        ...faqs,
                        {
                          id: `faq-${Date.now().toString(36)}`,
                          question: "",
                          answer: "",
                        },
                      ])
                    }
                    className="rounded border border-light-primary text-light-primary px-3 py-1.5 font-label text-label-sm"
                  >
                    + Add FAQ
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      void saveKey(
                        "global_faqs",
                        faqs,
                        "Global FAQs updated live."
                      )
                    }
                    className="rounded bg-light-primary text-light-on-primary px-4 py-1.5 font-label text-label-sm"
                  >
                    Save FAQs
                  </button>
                </div>
              )}
            </div>

            {faqs.map((faq, idx) => (
              <div
                key={faq.id}
                className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-4 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-sm">FAQ #{idx + 1}</span>
                  {canWriteContent && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setFaqs(moveItem(faqs, idx, -1))}
                        className="rounded border border-light-outline-variant bg-light-surface px-2 py-0.5 text-label-sm"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        onClick={() => setFaqs(moveItem(faqs, idx, 1))}
                        className="rounded border border-light-outline-variant bg-light-surface px-2 py-0.5 text-label-sm"
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setFaqs(faqs.filter((f) => f.id !== faq.id))
                        }
                        className="font-label text-label-sm text-light-error"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>
                <input
                  type="text"
                  disabled={!canWriteContent}
                  value={faq.question}
                  onChange={(e) =>
                    setFaqs(
                      faqs.map((f) =>
                        f.id === faq.id ? { ...f, question: e.target.value } : f
                      )
                    )
                  }
                  placeholder="Question"
                  className="rounded border border-light-outline-variant bg-light-surface px-3 py-1.5 font-body text-body-sm"
                />
                <textarea
                  rows={2}
                  disabled={!canWriteContent}
                  value={faq.answer}
                  onChange={(e) =>
                    setFaqs(
                      faqs.map((f) =>
                        f.id === faq.id ? { ...f, answer: e.target.value } : f
                      )
                    )
                  }
                  placeholder="Answer"
                  className="rounded border border-light-outline-variant bg-light-surface px-3 py-1.5 font-body text-body-sm"
                />
              </div>
            ))}
          </div>

          {/* Global Testimonials */}
          <div className="rounded-lg bg-light-surface border border-light-outline-variant p-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-headline text-headline-sm">
                  Global Testimonials ({testimonials.length})
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Reusable across any Testimonials Page Builder section.
                </p>
              </div>
              {canWriteContent && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setTestimonials([
                        ...testimonials,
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
                      ])
                    }
                    className="rounded border border-light-primary text-light-primary px-3 py-1.5 font-label text-label-sm"
                  >
                    + Add Testimonial
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      void saveKey(
                        "global_testimonials",
                        testimonials,
                        "Global Testimonials saved."
                      )
                    }
                    className="rounded bg-light-primary text-light-on-primary px-4 py-1.5 font-label text-label-sm"
                  >
                    Save Testimonials
                  </button>
                </div>
              )}
            </div>

            {testimonials.map((t, idx) => (
              <div
                key={t.id}
                className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-4 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-sm">
                    Testimonial #{idx + 1}
                  </span>
                  {canWriteContent && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setTestimonials(moveItem(testimonials, idx, -1))
                        }
                        className="rounded border border-light-outline-variant bg-light-surface px-2 py-0.5 text-label-sm"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setTestimonials(moveItem(testimonials, idx, 1))
                        }
                        className="rounded border border-light-outline-variant bg-light-surface px-2 py-0.5 text-label-sm"
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setTestimonials(
                            testimonials.filter((x) => x.id !== t.id)
                          )
                        }
                        className="font-label text-label-sm text-light-error"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>
                <textarea
                  rows={2}
                  disabled={!canWriteContent}
                  value={t.quote}
                  onChange={(e) =>
                    setTestimonials(
                      testimonials.map((x) =>
                        x.id === t.id ? { ...x, quote: e.target.value } : x
                      )
                    )
                  }
                  placeholder="Quote"
                  className="rounded border border-light-outline-variant bg-light-surface px-3 py-1.5 font-body text-body-sm"
                />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    disabled={!canWriteContent}
                    value={t.authorName}
                    onChange={(e) =>
                      setTestimonials(
                        testimonials.map((x) =>
                          x.id === t.id
                            ? { ...x, authorName: e.target.value }
                            : x
                        )
                      )
                    }
                    placeholder="Author / Principal"
                    className="rounded border border-light-outline-variant bg-light-surface px-2.5 py-1.5 font-body text-body-sm"
                  />
                  <input
                    type="text"
                    disabled={!canWriteContent}
                    value={t.roleCompany}
                    onChange={(e) =>
                      setTestimonials(
                        testimonials.map((x) =>
                          x.id === t.id
                            ? { ...x, roleCompany: e.target.value }
                            : x
                        )
                      )
                    }
                    placeholder="Role / Organization"
                    className="rounded border border-light-outline-variant bg-light-surface px-2.5 py-1.5 font-body text-body-sm"
                  />
                  <input
                    type="text"
                    disabled={!canWriteContent}
                    value={t.tag}
                    onChange={(e) =>
                      setTestimonials(
                        testimonials.map((x) =>
                          x.id === t.id ? { ...x, tag: e.target.value } : x
                        )
                      )
                    }
                    placeholder="Mandate Tag"
                    className="rounded border border-light-outline-variant bg-light-surface px-2.5 py-1.5 font-body text-body-sm"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: INQUIRIES INBOX */}
      {tab === "inquiries" && canViewInquiries && (
        <div className="rounded-lg bg-light-surface border border-light-outline-variant overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-light-surface-container-low border-b border-light-outline-variant font-label text-label-sm uppercase text-light-on-surface-variant">
                <th className="py-3 px-4">Type &amp; Contact</th>
                <th className="py-3 px-4">Notes</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {inquiries.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-8 text-center font-body text-body-sm text-light-on-surface-variant"
                  >
                    No inquiries submitted yet.
                  </td>
                </tr>
              ) : (
                inquiries.map((inq) => (
                  <tr key={inq.id}>
                    <td className="py-3 px-4">
                      <span className="inline-block rounded-full bg-light-primary-container text-light-on-primary-container px-2 py-0.5 font-label text-label-sm capitalize mb-1">
                        {inq.type}
                        {inq.context ? ` · ${inq.context}` : ""}
                      </span>
                      <p className="font-title text-title-md">{inq.name}</p>
                      <p className="font-mono text-label-sm text-light-on-surface-variant">
                        {inq.email} · {inq.phone}
                      </p>
                    </td>
                    <td className="py-3 px-4 font-body text-body-sm text-light-on-surface-variant max-w-sm">
                      {inq.notes || "—"}
                    </td>
                    <td className="py-3 px-4 font-mono text-label-sm text-light-on-surface-variant">
                      {new Date(inq.createdAt).toLocaleString("en-IN")}
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={inq.status}
                        onChange={async (e) => {
                          await fetch("/api/admin/inquiries", {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              id: inq.id,
                              status: e.target.value,
                            }),
                          });
                          await loadInquiries();
                        }}
                        className="rounded border border-light-outline-variant px-2 py-1 font-body text-body-sm"
                      >
                        <option value="new">New</option>
                        <option value="reviewed">Reviewed</option>
                        <option value="archived">Archived</option>
                      </select>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch(
                            `/api/admin/inquiries?id=${encodeURIComponent(inq.id)}`,
                            { method: "DELETE" }
                          );
                          await loadInquiries();
                        }}
                        className="font-label text-label-sm text-light-error hover:underline"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      <MediaPickerModal
        isOpen={showOgPicker}
        onClose={() => setShowOgPicker(false)}
        assets={mediaAssets}
        onAssetsChanged={onMediaAssetsChanged}
        onSelect={(asset) =>
          setSiteGlobal({
            ...siteGlobal,
            defaultOgImage: asset.url,
            defaultOgImageAlt: asset.altText || siteGlobal.defaultOgImageAlt,
          })
        }
      />
    </div>
  );
}
