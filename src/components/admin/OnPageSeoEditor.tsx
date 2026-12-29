"use client";

import { useMemo, useState } from "react";
import type { MediaAsset, SeoConfig } from "@/lib/cms/types";
import { validateAndParseCustomSnippet } from "@/lib/seo/html-validator";
import type { PageImageAuditItem } from "@/lib/seo/metadata";
import { MediaPickerModal } from "./MediaPickerModal";

interface OnPageSeoEditorProps {
  seo: SeoConfig;
  onChange: (next: SeoConfig) => void;
  slug: string;
  pageTitle: string;
  siteUrl: string;
  canEditAdvancedSeo: boolean;
  canEditCustomCode: boolean;
  customHead?: string;
  customFooter?: string;
  onCustomCodeChange?: (next: { customHead: string; customFooter: string }) => void;
  imageAuditItems?: PageImageAuditItem[];
  onImageAltChange?: (key: string, nextAlt: string) => void;
  mediaAssets: MediaAsset[];
  onMediaAssetsChanged: (next: MediaAsset[]) => void;
}

export function OnPageSeoEditor({
  seo,
  onChange,
  slug,
  pageTitle,
  siteUrl,
  canEditAdvancedSeo,
  canEditCustomCode,
  customHead = "",
  customFooter = "",
  onCustomCodeChange,
  imageAuditItems = [],
  onImageAltChange,
  mediaAssets,
  onMediaAssetsChanged,
}: OnPageSeoEditorProps) {
  const [serpMode, setSerpMode] = useState<"desktop" | "mobile">("desktop");
  const [pickerTarget, setPickerTarget] = useState<"og" | "twitter" | null>(null);

  const cleanSite = (siteUrl || "https://flexewealth.com").replace(/\/+$/, "");
  const normalizedSlug = slug.startsWith("/") ? slug : `/${slug}`;
  const fullUrl =
    normalizedSlug === "/" ? `${cleanSite}/` : `${cleanSite}${normalizedSlug}`;

  const displayTitle = seo.metaTitle?.trim() || `${pageTitle} | Flexewealth`;
  const displayDesc =
    seo.metaDescription?.trim() ||
    "Add a compelling 120–160 character meta description to optimize click-through rate in Google Search.";

  const titleLen = (seo.metaTitle || "").trim().length;
  const descLen = (seo.metaDescription || "").trim().length;

  const headValidation = useMemo(
    () => validateAndParseCustomSnippet(customHead, "head"),
    [customHead]
  );
  const footerValidation = useMemo(
    () => validateAndParseCustomSnippet(customFooter, "footer"),
    [customFooter]
  );

  const missingAltCount = imageAuditItems.filter(
    (item) => !item.altText.trim()
  ).length;

  const update = (patch: Partial<SeoConfig>) => onChange({ ...seo, ...patch });

  return (
    <div className="flex flex-col gap-6">
      {/* Live Google SERP Preview */}
      <div className="rounded-lg bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-label text-label-md uppercase tracking-wider text-light-primary">
              GOOGLE SERP LIVE PREVIEW
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Updates live as you edit Meta Title, URL Slug, and Meta Description.
            </p>
          </div>
          <div className="inline-flex rounded border border-light-outline-variant overflow-hidden">
            <button
              type="button"
              onClick={() => setSerpMode("desktop")}
              className={`px-3 py-1.5 font-label text-label-md ${
                serpMode === "desktop"
                  ? "bg-light-primary text-light-on-primary"
                  : "bg-light-surface text-light-on-surface-variant hover:text-light-on-surface"
              }`}
            >
              Desktop
            </button>
            <button
              type="button"
              onClick={() => setSerpMode("mobile")}
              className={`px-3 py-1.5 font-label text-label-md ${
                serpMode === "mobile"
                  ? "bg-light-primary text-light-on-primary"
                  : "bg-light-surface text-light-on-surface-variant hover:text-light-on-surface"
              }`}
            >
              Mobile
            </button>
          </div>
        </div>

        <div
          className={`rounded-md bg-light-surface-container-low border border-light-outline-variant p-4 ${
            serpMode === "mobile" ? "max-w-sm" : "max-w-2xl"
          }`}
        >
          <p className="font-mono text-label-sm text-light-on-surface-variant truncate">
            {seo.autoCanonical === false && seo.canonicalUrl
              ? seo.canonicalUrl
              : fullUrl}
          </p>
          <p className="font-title text-title-lg text-[#1a0dab] leading-snug mt-0.5 line-clamp-2">
            {displayTitle}
          </p>
          <p className="font-body text-body-sm text-light-on-surface-variant mt-1 line-clamp-3">
            {displayDesc}
          </p>
          {(!seo.robotsIndex || !seo.robotsFollow) && (
            <p className="mt-2 font-mono text-label-sm text-light-error">
              Robots: {seo.robotsIndex ? "index" : "noindex"},{" "}
              {seo.robotsFollow ? "follow" : "nofollow"}
            </p>
          )}
        </div>
      </div>

      {/* Meta Title & Description */}
      <div className="rounded-lg bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-4">
        <h3 className="font-headline text-headline-sm text-light-on-surface">
          Core On-Page Metadata
        </h3>

        <div>
          <div className="flex items-center justify-between gap-2 mb-1">
            <label className="font-label text-label-md text-light-on-surface">
              Meta Title
            </label>
            <span
              className={`font-mono text-label-sm tabular-nums ${
                titleLen === 0
                  ? "text-light-on-surface-variant"
                  : titleLen >= 30 && titleLen <= 60
                    ? "text-light-primary"
                    : "text-light-error"
              }`}
            >
              {titleLen} / 60 chars (ideal 50–60)
            </span>
          </div>
          <input
            type="text"
            value={seo.metaTitle}
            onChange={(e) => update({ metaTitle: e.target.value })}
            placeholder={`${pageTitle} — Flexewealth | Gurugram & Delhi NCR`}
            className="w-full rounded border border-light-outline-variant bg-light-surface px-3.5 py-2.5 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
          />
        </div>

        <div>
          <div className="flex items-center justify-between gap-2 mb-1">
            <label className="font-label text-label-md text-light-on-surface">
              Meta Description
            </label>
            <span
              className={`font-mono text-label-sm tabular-nums ${
                descLen === 0
                  ? "text-light-on-surface-variant"
                  : descLen >= 120 && descLen <= 160
                    ? "text-light-primary"
                    : "text-light-error"
              }`}
            >
              {descLen} / 160 chars (ideal 120–160)
            </span>
          </div>
          <textarea
            rows={3}
            value={seo.metaDescription}
            onChange={(e) => update({ metaDescription: e.target.value })}
            placeholder="Concise institutional summary shown in search results..."
            className="w-full rounded border border-light-outline-variant bg-light-surface px-3.5 py-2.5 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
          />
        </div>
      </div>

      {/* Canonical URL & Robots Directives */}
      <div className="rounded-lg bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-headline text-headline-sm text-light-on-surface">
            Canonical URL &amp; Robots Directives
          </h3>
          {!canEditAdvancedSeo && (
            <span className="rounded-full bg-light-surface-container px-2.5 py-0.5 font-label text-label-sm text-light-on-surface-variant">
              Read-only (Admin / SEO Manager only)
            </span>
          )}
        </div>

        <label className="inline-flex items-center gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            disabled={!canEditAdvancedSeo}
            checked={seo.autoCanonical !== false}
            onChange={(e) => update({ autoCanonical: e.target.checked })}
            className="rounded border-light-outline text-light-primary focus:ring-light-primary"
          />
          <span className="font-body text-body-sm text-light-on-surface">
            Auto self-referencing canonical (recommended:{" "}
            <code className="font-mono text-label-sm">{fullUrl}</code>)
          </span>
        </label>

        {seo.autoCanonical === false && (
          <div>
            <label className="block font-label text-label-md text-light-on-surface mb-1">
              Custom Canonical URL
            </label>
            <input
              type="url"
              disabled={!canEditAdvancedSeo}
              value={seo.canonicalUrl}
              onChange={(e) => update({ canonicalUrl: e.target.value })}
              placeholder={fullUrl}
              className="w-full rounded border border-light-outline-variant bg-light-surface px-3.5 py-2 font-mono text-body-sm text-light-on-surface disabled:bg-light-surface-container-low"
            />
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-light-outline-variant">
          <div>
            <label className="block font-label text-label-md text-light-on-surface mb-1">
              Indexing
            </label>
            <select
              disabled={!canEditAdvancedSeo}
              value={seo.robotsIndex ? "index" : "noindex"}
              onChange={(e) =>
                update({ robotsIndex: e.target.value === "index" })
              }
              className="w-full rounded border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-body-sm disabled:bg-light-surface-container-low"
            >
              <option value="index">index (Allow search engines)</option>
              <option value="noindex">noindex (Exclude &amp; hide from sitemap)</option>
            </select>
          </div>

          <div>
            <label className="block font-label text-label-md text-light-on-surface mb-1">
              Link Following
            </label>
            <select
              disabled={!canEditAdvancedSeo}
              value={seo.robotsFollow ? "follow" : "nofollow"}
              onChange={(e) =>
                update({ robotsFollow: e.target.value === "follow" })
              }
              className="w-full rounded border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-body-sm disabled:bg-light-surface-container-low"
            >
              <option value="follow">follow</option>
              <option value="nofollow">nofollow</option>
            </select>
          </div>

          <div>
            <label className="block font-label text-label-md text-light-on-surface mb-1">
              Image Preview
            </label>
            <select
              disabled={!canEditAdvancedSeo}
              value={seo.robotsMaxImagePreview || "large"}
              onChange={(e) =>
                update({
                  robotsMaxImagePreview: e.target.value as
                    | "large"
                    | "standard"
                    | "none",
                })
              }
              className="w-full rounded border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-body-sm disabled:bg-light-surface-container-low"
            >
              <option value="large">max-image-preview:large</option>
              <option value="standard">max-image-preview:standard</option>
              <option value="none">max-image-preview:none</option>
            </select>
          </div>

          <div className="flex flex-col justify-center gap-2 pt-4">
            <label className="inline-flex items-center gap-2 text-body-sm font-body text-light-on-surface">
              <input
                type="checkbox"
                disabled={!canEditAdvancedSeo}
                checked={Boolean(seo.robotsNoArchive)}
                onChange={(e) => update({ robotsNoArchive: e.target.checked })}
                className="rounded border-light-outline text-light-primary"
              />
              <span>noarchive</span>
            </label>
            <label className="inline-flex items-center gap-2 text-body-sm font-body text-light-on-surface">
              <input
                type="checkbox"
                disabled={!canEditAdvancedSeo}
                checked={Boolean(seo.robotsNoSnippet)}
                onChange={(e) => update({ robotsNoSnippet: e.target.checked })}
                className="rounded border-light-outline text-light-primary"
              />
              <span>nosnippet</span>
            </label>
          </div>
        </div>
      </div>

      {/* Open Graph & Twitter/X Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-lg bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-3.5">
          <h3 className="font-headline text-headline-sm text-light-on-surface">
            Open Graph (Social Sharing)
          </h3>
          <div>
            <label className="block font-label text-label-md mb-1">
              og:title (falls back to Meta Title)
            </label>
            <input
              type="text"
              value={seo.ogTitle}
              onChange={(e) => update({ ogTitle: e.target.value })}
              className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
            />
          </div>
          <div>
            <label className="block font-label text-label-md mb-1">
              og:description
            </label>
            <textarea
              rows={2}
              value={seo.ogDescription}
              onChange={(e) => update({ ogDescription: e.target.value })}
              className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-label text-label-md mb-1">
                og:type
              </label>
              <select
                value={seo.ogType}
                onChange={(e) =>
                  update({ ogType: e.target.value as SeoConfig["ogType"] })
                }
                className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
              >
                <option value="website">website</option>
                <option value="article">article</option>
                <option value="profile">profile</option>
                <option value="product">product</option>
              </select>
            </div>
            <div>
              <label className="block font-label text-label-md mb-1">
                og:url (defaults to canonical)
              </label>
              <input
                type="text"
                value={seo.ogUrl}
                onChange={(e) => update({ ogUrl: e.target.value })}
                placeholder={fullUrl}
                className="w-full rounded border border-light-outline-variant px-3 py-2 font-mono text-body-sm"
              />
            </div>
          </div>
          <div>
            <label className="block font-label text-label-md mb-1">
              og:image
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={seo.ogImage}
                onChange={(e) => update({ ogImage: e.target.value })}
                placeholder="/images/commercial-office.jpg"
                className="flex-1 rounded border border-light-outline-variant px-3 py-2 font-mono text-body-sm"
              />
              <button
                type="button"
                onClick={() => setPickerTarget("og")}
                className="rounded border border-light-primary text-light-primary hover:bg-light-primary-container px-3 py-2 font-label text-label-md shrink-0"
              >
                Media Library
              </button>
            </div>
          </div>
          <div>
            <label className="block font-label text-label-md mb-1">
              og:image ALT Text
            </label>
            <input
              type="text"
              value={seo.ogImageAlt}
              onChange={(e) => update({ ogImageAlt: e.target.value })}
              className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
            />
          </div>
        </div>

        <div className="rounded-lg bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-3.5">
          <h3 className="font-headline text-headline-sm text-light-on-surface">
            Twitter / X Card
          </h3>
          <div>
            <label className="block font-label text-label-md mb-1">
              twitter:card
            </label>
            <select
              value={seo.twitterCard}
              onChange={(e) =>
                update({
                  twitterCard: e.target.value as SeoConfig["twitterCard"],
                })
              }
              className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
            >
              <option value="summary_large_image">summary_large_image</option>
              <option value="summary">summary</option>
            </select>
          </div>
          <div>
            <label className="block font-label text-label-md mb-1">
              twitter:title (falls back to OG / Meta Title)
            </label>
            <input
              type="text"
              value={seo.twitterTitle}
              onChange={(e) => update({ twitterTitle: e.target.value })}
              className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
            />
          </div>
          <div>
            <label className="block font-label text-label-md mb-1">
              twitter:description
            </label>
            <textarea
              rows={2}
              value={seo.twitterDescription}
              onChange={(e) => update({ twitterDescription: e.target.value })}
              className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
            />
          </div>
          <div>
            <label className="block font-label text-label-md mb-1">
              twitter:image (falls back to OG Image)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={seo.twitterImage}
                onChange={(e) => update({ twitterImage: e.target.value })}
                placeholder="/images/commercial-office.jpg"
                className="flex-1 rounded border border-light-outline-variant px-3 py-2 font-mono text-body-sm"
              />
              <button
                type="button"
                onClick={() => setPickerTarget("twitter")}
                className="rounded border border-light-primary text-light-primary hover:bg-light-primary-container px-3 py-2 font-label text-label-md shrink-0"
              >
                Media Library
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Page Image ALT Text Inspector */}
      {imageAuditItems.length > 0 && (
        <div className="rounded-lg bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-headline text-headline-sm text-light-on-surface">
                Page Image ALT Text Inspector
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Review and fix accessibility &amp; SEO ALT text for every image
                attached to this page.
              </p>
            </div>
            <span
              className={`rounded-full px-3 py-1 font-label text-label-md ${
                missingAltCount === 0
                  ? "bg-light-primary-container text-light-on-primary-container"
                  : "bg-light-error-container text-light-on-error-container"
              }`}
            >
              {missingAltCount === 0
                ? "All ALT tags present"
                : `${missingAltCount} missing ALT`}
            </span>
          </div>

          <div className="flex flex-col divide-y divide-light-outline-variant border border-light-outline-variant rounded-md">
            {imageAuditItems.map((item) => (
              <div
                key={item.key}
                className="p-3.5 flex flex-col sm:flex-row sm:items-center gap-3"
              >
                <img
                  src={item.url}
                  alt={item.altText || item.location}
                  className="w-16 h-12 rounded object-cover border border-light-outline-variant shrink-0 bg-light-surface-container-low"
                />
                <div className="flex-1 flex flex-col gap-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-label text-label-md text-light-on-surface">
                      {item.location}
                    </span>
                    {!item.altText.trim() && (
                      <span className="rounded-full bg-light-error-container text-light-error px-2 py-0.5 font-label text-label-sm">
                        Missing ALT
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    value={item.altText}
                    disabled={!onImageAltChange}
                    onChange={(e) =>
                      onImageAltChange?.(item.key, e.target.value)
                    }
                    placeholder="Describe this image accurately for screen readers & Google Images..."
                    className="w-full rounded border border-light-outline-variant px-3 py-1.5 font-body text-body-sm"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Controlled Custom Head / Footer Code (Admin-gated) */}
      {onCustomCodeChange && (
        <div className="rounded-lg bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-headline text-headline-sm text-light-on-surface">
                Custom &lt;head&gt; &amp; Footer Code (Controlled)
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Validated before save and injected server-side on public pages
                only (never on /admin).
              </p>
            </div>
            <span className="rounded-full bg-light-surface-container-low border border-light-outline-variant px-3 py-1 font-label text-label-sm text-light-on-surface-variant">
              {canEditCustomCode ? "Admin Authorized" : "Admin Only (Read-Only)"}
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="font-label text-label-md text-light-on-surface">
                Custom &lt;head&gt; Snippet (&lt;meta&gt;, &lt;link&gt;, &lt;script&gt;)
              </label>
              <textarea
                rows={4}
                disabled={!canEditCustomCode}
                value={customHead}
                onChange={(e) =>
                  onCustomCodeChange({
                    customHead: e.target.value,
                    customFooter,
                  })
                }
                placeholder='<meta name="author" content="Flexewealth" />'
                className="w-full rounded border border-light-outline-variant bg-light-surface px-3 py-2 font-mono text-body-sm disabled:bg-light-surface-container-low"
              />
              {headValidation.errors.map((err, i) => (
                <p key={i} className="font-body text-body-sm text-light-error">
                  Error: {err}
                </p>
              ))}
              {headValidation.warnings.map((w, i) => (
                <p key={i} className="font-body text-body-sm text-amber-700">
                  Warning: {w}
                </p>
              ))}
              {headValidation.parsedTags.length > 0 && (
                <div className="rounded bg-light-surface-container-low border border-light-outline-variant p-2.5">
                  <p className="font-label text-label-sm uppercase text-light-on-surface-variant mb-1">
                    Parsed SSR Tag Preview ({headValidation.parsedTags.length})
                  </p>
                  <ul className="font-mono text-label-sm text-light-on-surface space-y-0.5">
                    {headValidation.parsedTags.map((t, idx) => (
                      <li key={idx}>
                        &lt;{t.tag}{" "}
                        {Object.entries(t.attrs)
                          .map(([k, v]) => `${k}="${v}"`)
                          .join(" ")}
                        &gt;
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="font-label text-label-md text-light-on-surface">
                Custom Footer Snippet (Before &lt;/body&gt;)
              </label>
              <textarea
                rows={4}
                disabled={!canEditCustomCode}
                value={customFooter}
                onChange={(e) =>
                  onCustomCodeChange({
                    customHead,
                    customFooter: e.target.value,
                  })
                }
                placeholder="<script>/* approved snippet */</script>"
                className="w-full rounded border border-light-outline-variant bg-light-surface px-3 py-2 font-mono text-body-sm disabled:bg-light-surface-container-low"
              />
              {footerValidation.errors.map((err, i) => (
                <p key={i} className="font-body text-body-sm text-light-error">
                  Error: {err}
                </p>
              ))}
              {footerValidation.warnings.map((w, i) => (
                <p key={i} className="font-body text-body-sm text-amber-700">
                  Warning: {w}
                </p>
              ))}
            </div>
          </div>
        </div>
      )}

      <MediaPickerModal
        isOpen={pickerTarget !== null}
        onClose={() => setPickerTarget(null)}
        assets={mediaAssets}
        onAssetsChanged={onMediaAssetsChanged}
        title={
          pickerTarget === "twitter"
            ? "Select Twitter / X Card Image"
            : "Select Open Graph Image"
        }
        onSelect={(asset) => {
          if (pickerTarget === "og") {
            update({
              ogImage: asset.url,
              ogImageAlt: asset.altText || seo.ogImageAlt || asset.title,
            });
          } else if (pickerTarget === "twitter") {
            update({ twitterImage: asset.url });
          }
        }}
      />
    </div>
  );
}
