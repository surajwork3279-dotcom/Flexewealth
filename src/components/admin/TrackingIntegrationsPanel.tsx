"use client";

import { useMemo, useState } from "react";
import type { CustomTrackingTag, TrackingSettings } from "@/lib/cms/types";
import { validateTrackingSettings } from "@/lib/seo/html-validator";
import type { NotifyFn } from "./admin-types";

interface TrackingIntegrationsPanelProps {
  tracking: TrackingSettings;
  onTrackingUpdated: (next: TrackingSettings) => void;
  canWriteIds: boolean;
  canWriteCustomScripts: boolean;
  currentUsername: string;
  onNotify: NotifyFn;
}

export function TrackingIntegrationsPanel({
  tracking,
  onTrackingUpdated,
  canWriteIds,
  canWriteCustomScripts,
  currentUsername,
  onNotify,
}: TrackingIntegrationsPanelProps) {
  const [draft, setDraft] = useState<TrackingSettings>(tracking);
  const [saving, setSaving] = useState(false);

  const validation = useMemo(() => validateTrackingSettings(draft), [draft]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: "tracking", value: draft }),
      });
      const data = (await res.json()) as {
        value?: TrackingSettings;
        error?: string;
      };
      if (!res.ok || !data.value) {
        throw new Error(data.error || "Failed to save tracking configuration.");
      }
      onTrackingUpdated(data.value);
      setDraft(data.value);
      onNotify(
        "success",
        "Tracking & Integrations saved. Active tags render server-side on public pages only (isolated off /admin)."
      );
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Failed to save tracking settings."
      );
    } finally {
      setSaving(false);
    }
  };

  const addCustomTag = () => {
    const newTag: CustomTrackingTag = {
      id: `tag-${Date.now().toString(36)}`,
      name: "Approved Vendor Tag",
      placement: "head",
      code: "",
      enabled: true,
      approvedBy: currentUsername,
      updatedAt: new Date().toISOString(),
    };
    setDraft({ ...draft, customTags: [...(draft.customTags || []), newTag] });
  };

  return (
    <div className="flex flex-col gap-6 pb-20">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-label text-label-md uppercase tracking-wider text-light-primary">
            ANALYTICS &amp; VERIFICATION
          </p>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
            Tracking &amp; Integrations
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Configure GTM, GA4, Google Ads, Meta Pixel, Search Console/Bing
            Verification, and approved third-party tags. Strictly isolated from{" "}
            <code className="font-mono">/admin</code>.
          </p>
        </div>
        {canWriteIds && (
          <button
            type="button"
            disabled={saving || !validation.valid}
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-1.5 rounded bg-light-primary hover:bg-light-primary-hover text-light-on-primary px-5 py-2.5 font-label text-label-lg disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[18px]">save</span>
            <span>{saving ? "Saving..." : "Save Tracking Config"}</span>
          </button>
        )}
      </div>

      {validation.errors.length > 0 && (
        <div className="rounded-lg bg-light-error-container border border-light-error p-4 text-light-on-error-container font-body text-body-sm space-y-1">
          {validation.errors.map((err, i) => (
            <p key={i}>• {err}</p>
          ))}
        </div>
      )}

      {validation.warnings.length > 0 && (
        <div className="rounded-lg bg-amber-50 border border-amber-300 p-4 text-amber-950 font-body text-body-sm space-y-1">
          {validation.warnings.map((w, i) => (
            <p key={i}>Warning: {w}</p>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* GTM */}
        <div className="rounded-lg bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-sm">
              Google Tag Manager (GTM)
            </h2>
            <label className="inline-flex items-center gap-2 font-label text-label-md">
              <input
                type="checkbox"
                disabled={!canWriteIds}
                checked={draft.gtmEnabled}
                onChange={(e) =>
                  setDraft({ ...draft, gtmEnabled: e.target.checked })
                }
                className="rounded border-light-outline text-light-primary"
              />
              <span>Enabled</span>
            </label>
          </div>
          <input
            type="text"
            disabled={!canWriteIds}
            value={draft.gtmContainerId}
            onChange={(e) =>
              setDraft({ ...draft, gtmContainerId: e.target.value })
            }
            placeholder="GTM-XXXXXXX"
            className="rounded border border-light-outline-variant px-3 py-2 font-mono text-body-sm"
          />
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Injects standard GTM script in &lt;head&gt; and &lt;noscript&gt;
            iframe at top of &lt;body&gt;.
          </p>
        </div>

        {/* GA4 */}
        <div className="rounded-lg bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-sm">
              Google Analytics 4 (GA4)
            </h2>
            <label className="inline-flex items-center gap-2 font-label text-label-md">
              <input
                type="checkbox"
                disabled={!canWriteIds}
                checked={draft.ga4Enabled}
                onChange={(e) =>
                  setDraft({ ...draft, ga4Enabled: e.target.checked })
                }
                className="rounded border-light-outline text-light-primary"
              />
              <span>Enabled</span>
            </label>
          </div>
          <input
            type="text"
            disabled={!canWriteIds}
            value={draft.ga4MeasurementId}
            onChange={(e) =>
              setDraft({ ...draft, ga4MeasurementId: e.target.value })
            }
            placeholder="G-XXXXXXXXXX"
            className="rounded border border-light-outline-variant px-3 py-2 font-mono text-body-sm"
          />
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Loads gtag.js cleanly in SSR &lt;head&gt;.
          </p>
        </div>

        {/* Google Ads */}
        <div className="rounded-lg bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-sm">Google Ads</h2>
            <label className="inline-flex items-center gap-2 font-label text-label-md">
              <input
                type="checkbox"
                disabled={!canWriteIds}
                checked={draft.googleAdsEnabled}
                onChange={(e) =>
                  setDraft({ ...draft, googleAdsEnabled: e.target.checked })
                }
                className="rounded border-light-outline text-light-primary"
              />
              <span>Enabled</span>
            </label>
          </div>
          <input
            type="text"
            disabled={!canWriteIds}
            value={draft.googleAdsConversionId}
            onChange={(e) =>
              setDraft({ ...draft, googleAdsConversionId: e.target.value })
            }
            placeholder="AW-123456789"
            className="rounded border border-light-outline-variant px-3 py-2 font-mono text-body-sm"
          />
          <input
            type="text"
            disabled={!canWriteIds}
            value={draft.googleAdsConversionLabel}
            onChange={(e) =>
              setDraft({ ...draft, googleAdsConversionLabel: e.target.value })
            }
            placeholder="Optional default conversion label"
            className="rounded border border-light-outline-variant px-3 py-2 font-mono text-body-sm"
          />
        </div>

        {/* Meta Pixel */}
        <div className="rounded-lg bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-sm">Meta Pixel</h2>
            <label className="inline-flex items-center gap-2 font-label text-label-md">
              <input
                type="checkbox"
                disabled={!canWriteIds}
                checked={draft.metaPixelEnabled}
                onChange={(e) =>
                  setDraft({ ...draft, metaPixelEnabled: e.target.checked })
                }
                className="rounded border-light-outline text-light-primary"
              />
              <span>Enabled</span>
            </label>
          </div>
          <input
            type="text"
            disabled={!canWriteIds}
            value={draft.metaPixelId}
            onChange={(e) =>
              setDraft({ ...draft, metaPixelId: e.target.value })
            }
            placeholder="123456789012345"
            className="rounded border border-light-outline-variant px-3 py-2 font-mono text-body-sm"
          />
          <p className="font-body text-body-sm text-light-on-surface-variant">
            10–20 digit numeric Meta Pixel ID (injects base script + noscript
            pixel).
          </p>
        </div>
      </div>

      {/* Webmaster Verification Meta Tags */}
      <div className="rounded-lg bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-4">
        <h2 className="font-headline text-headline-sm">
          Search Console &amp; Webmaster Verification
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block font-label text-label-md mb-1">
              Google Site Verification Token (google-site-verification)
            </label>
            <input
              type="text"
              disabled={!canWriteIds}
              value={draft.googleSiteVerification}
              onChange={(e) =>
                setDraft({ ...draft, googleSiteVerification: e.target.value })
              }
              placeholder="Paste verification content token"
              className="w-full rounded border border-light-outline-variant px-3 py-2 font-mono text-body-sm"
            />
          </div>
          <div>
            <label className="block font-label text-label-md mb-1">
              Bing Webmaster Verification Token (msvalidate.01)
            </label>
            <input
              type="text"
              disabled={!canWriteIds}
              value={draft.bingSiteVerification}
              onChange={(e) =>
                setDraft({ ...draft, bingSiteVerification: e.target.value })
              }
              placeholder="Paste Bing verification token"
              className="w-full rounded border border-light-outline-variant px-3 py-2 font-mono text-body-sm"
            />
          </div>
        </div>
      </div>

      {/* Approved Custom Tracking Tags (Admin-only) */}
      <div className="rounded-lg bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-headline text-headline-sm">
              Approved Custom Tracking Tags (Admin-Gated)
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Add Microsoft Clarity, LinkedIn Insight, or other approved vendor
              snippets with placement control.
            </p>
          </div>
          {canWriteCustomScripts && (
            <button
              type="button"
              onClick={addCustomTag}
              className="rounded border border-light-primary text-light-primary hover:bg-light-primary-container px-3.5 py-1.5 font-label text-label-md"
            >
              + Add Custom Tag
            </button>
          )}
        </div>

        {(draft.customTags || []).length === 0 ? (
          <p className="font-body text-body-sm text-light-on-surface-variant">
            No custom tracking tags configured.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {draft.customTags.map((tag) => (
              <div
                key={tag.id}
                className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-4 flex flex-col gap-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 flex-1">
                    <input
                      type="text"
                      disabled={!canWriteCustomScripts}
                      value={tag.name}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          customTags: draft.customTags.map((t) =>
                            t.id === tag.id ? { ...t, name: e.target.value } : t
                          ),
                        })
                      }
                      className="rounded border border-light-outline-variant bg-light-surface px-3 py-1.5 font-title text-title-md"
                    />
                    <select
                      disabled={!canWriteCustomScripts}
                      value={tag.placement}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          customTags: draft.customTags.map((t) =>
                            t.id === tag.id
                              ? {
                                  ...t,
                                  placement: e.target
                                    .value as CustomTrackingTag["placement"],
                                }
                              : t
                          ),
                        })
                      }
                      className="rounded border border-light-outline-variant bg-light-surface px-3 py-1.5 font-body text-body-sm"
                    >
                      <option value="head">&lt;head&gt;</option>
                      <option value="body_start">Start of &lt;body&gt;</option>
                      <option value="body_end">End of &lt;body&gt;</option>
                    </select>
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="inline-flex items-center gap-1.5 font-label text-label-sm">
                      <input
                        type="checkbox"
                        disabled={!canWriteCustomScripts}
                        checked={tag.enabled}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            customTags: draft.customTags.map((t) =>
                              t.id === tag.id
                                ? { ...t, enabled: e.target.checked }
                                : t
                            ),
                          })
                        }
                        className="rounded border-light-outline text-light-primary"
                      />
                      <span>Enabled</span>
                    </label>
                    {canWriteCustomScripts && (
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            customTags: draft.customTags.filter(
                              (t) => t.id !== tag.id
                            ),
                          })
                        }
                        className="font-label text-label-sm text-light-error hover:underline"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
                <textarea
                  rows={3}
                  disabled={!canWriteCustomScripts}
                  value={tag.code}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      customTags: draft.customTags.map((t) =>
                        t.id === tag.id ? { ...t, code: e.target.value } : t
                      ),
                    })
                  }
                  placeholder="<script>/* approved tracking code */</script>"
                  className="w-full rounded border border-light-outline-variant bg-light-surface px-3 py-2 font-mono text-body-sm"
                />
                {tag.approvedBy && (
                  <p className="font-mono text-label-sm text-light-on-surface-variant">
                    Approved by: {tag.approvedBy}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
