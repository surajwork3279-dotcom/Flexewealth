"use client";

import { ChangeEvent, useMemo, useRef, useState } from "react";
import type { MediaAsset, MediaUsageReference } from "@/lib/cms/types";
import type { NotifyFn } from "./admin-types";

interface MediaLibraryPanelProps {
  assets: MediaAsset[];
  onAssetsChanged: (next: MediaAsset[]) => void;
  canForceDelete: boolean;
  onNotify: NotifyFn;
}

export function MediaLibraryPanel({
  assets,
  onAssetsChanged,
  canForceDelete,
  onNotify,
}: MediaLibraryPanelProps) {
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "missing_alt" | "featured">(
    "all"
  );
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [uploading, setUploading] = useState(false);

  const [selected, setSelected] = useState<MediaAsset | null>(null);
  const [usages, setUsages] = useState<MediaUsageReference[]>([]);
  const [editFilename, setEditFilename] = useState("");
  const [editTitle, setEditTitle] = useState("");
  const [editAlt, setEditAlt] = useState("");
  const [editCaption, setEditCaption] = useState("");
  const [editFeatured, setEditFeatured] = useState(false);
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assets.filter((a) => {
      if (filter === "missing_alt" && a.altText.trim()) return false;
      if (filter === "featured" && !a.isFeatured) return false;
      if (!q) return true;
      return (
        a.filename.toLowerCase().includes(q) ||
        a.title.toLowerCase().includes(q) ||
        a.altText.toLowerCase().includes(q)
      );
    });
  }, [assets, search, filter]);

  const inspectAsset = async (asset: MediaAsset) => {
    setSelected(asset);
    setEditFilename(asset.filename);
    setEditTitle(asset.title);
    setEditAlt(asset.altText);
    setEditCaption(asset.caption);
    setEditFeatured(asset.isFeatured);
    setUsages([]);

    const res = await fetch(`/api/admin/media/${asset.id}`);
    if (res.ok) {
      const data = (await res.json()) as { usages?: MediaUsageReference[] };
      setUsages(data.usages || []);
    }
  };

  const handleUploadFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploading(true);
    try {
      const fd = new FormData();
      Array.from(fileList).forEach((f) => fd.append("file", f));
      const res = await fetch("/api/admin/media", { method: "POST", body: fd });
      const data = (await res.json()) as {
        assets?: MediaAsset[];
        error?: string;
      };
      if (!res.ok || !data.assets) {
        throw new Error(data.error || "Upload failed.");
      }
      onAssetsChanged([...data.assets, ...assets]);
      onNotify("success", `Uploaded ${data.assets.length} image(s) to Media Library.`);
    } catch (err) {
      onNotify("error", err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const handleSaveMetadata = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/media/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: editFilename,
          title: editTitle,
          altText: editAlt,
          caption: editCaption,
          isFeatured: editFeatured,
        }),
      });
      const data = (await res.json()) as { asset?: MediaAsset; error?: string };
      if (!res.ok || !data.asset) {
        throw new Error(data.error || "Failed to update asset.");
      }
      onAssetsChanged(
        assets.map((a) => (a.id === data.asset!.id ? data.asset! : a))
      );
      setSelected(data.asset);
      onNotify("success", "Media metadata & filename saved.");
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Failed to update asset."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleReplaceFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !selected) return;
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch(`/api/admin/media/${selected.id}`, {
      method: "PUT",
      body: fd,
    });
    const data = (await res.json()) as { asset?: MediaAsset; error?: string };
    if (res.ok && data.asset) {
      onAssetsChanged(
        assets.map((a) => (a.id === data.asset!.id ? data.asset! : a))
      );
      setSelected(data.asset);
      onNotify("success", "Image file replaced while preserving ALT & references.");
    } else {
      onNotify("error", data.error || "Replace failed.");
    }
  };

  const handleDelete = async (force = false) => {
    if (!selected) return;
    if (
      !window.confirm(
        force
          ? `Force delete "${selected.filename}" even though it is referenced in ${usages.length} place(s)?`
          : `Delete "${selected.filename}" permanently?`
      )
    ) {
      return;
    }
    const res = await fetch(
      `/api/admin/media/${selected.id}${force ? "?force=true" : ""}`,
      { method: "DELETE" }
    );
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (res.ok) {
      onAssetsChanged(assets.filter((a) => a.id !== selected.id));
      setSelected(null);
      onNotify("success", `Deleted "${selected.filename}".`);
    } else {
      onNotify("error", data.error || "Delete failed.");
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-label text-label-md uppercase tracking-wider text-light-primary">
            CENTRAL DIGITAL ASSET MANAGER
          </p>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
            Media Library ({assets.length})
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Upload, rename, manage ALT text &amp; captions, inspect page usages,
            and reuse assets across the entire CMS.
          </p>
        </div>
        <div>
          <input
            ref={uploadInputRef}
            type="file"
            multiple
            accept="image/*"
            onChange={(e) => {
              void handleUploadFiles(e.target.files);
              e.target.value = "";
            }}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => uploadInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded bg-light-primary hover:bg-light-primary-hover text-light-on-primary px-5 py-2.5 font-label text-label-lg disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-[18px]">
              upload
            </span>
            <span>{uploading ? "Uploading..." : "Upload Images"}</span>
          </button>
        </div>
      </div>

      {/* Drag & Drop Zone + Filters */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          void handleUploadFiles(e.dataTransfer.files);
        }}
        className="rounded-lg bg-light-surface border border-dashed border-light-outline-variant p-4 flex flex-wrap items-center gap-3"
      >
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by filename, title, or ALT text (or drop images here)..."
          className="flex-1 min-w-[200px] rounded border border-light-outline-variant px-3.5 py-2 font-body text-body-sm"
        />
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value as typeof filter)}
          className="rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
        >
          <option value="all">All Assets</option>
          <option value="missing_alt">Missing ALT Text</option>
          <option value="featured">Featured</option>
        </select>
        <div className="inline-flex rounded border border-light-outline-variant overflow-hidden">
          <button
            type="button"
            onClick={() => setViewMode("grid")}
            className={`px-3 py-2 font-label text-label-sm ${
              viewMode === "grid"
                ? "bg-light-primary text-light-on-primary"
                : "bg-light-surface"
            }`}
          >
            Grid
          </button>
          <button
            type="button"
            onClick={() => setViewMode("list")}
            className={`px-3 py-2 font-label text-label-sm ${
              viewMode === "list"
                ? "bg-light-primary text-light-on-primary"
                : "bg-light-surface"
            }`}
          >
            List
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className={selected ? "lg:col-span-7" : "lg:col-span-12"}>
          {viewMode === "grid" ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {filtered.map((asset) => (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => void inspectAsset(asset)}
                  className={`text-left rounded-lg bg-light-surface border overflow-hidden flex flex-col transition-colors ${
                    selected?.id === asset.id
                      ? "border-light-primary ring-1 ring-light-primary"
                      : "border-light-outline-variant hover:border-light-primary"
                  }`}
                >
                  <div className="aspect-[4/3] w-full bg-light-surface-container-low overflow-hidden">
                    <img
                      src={asset.url}
                      alt={asset.altText || asset.title}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-3 flex flex-col gap-1">
                    <span className="font-label text-label-md text-light-on-surface truncate">
                      {asset.title || asset.filename}
                    </span>
                    <span className="font-mono text-label-sm text-light-on-surface-variant truncate">
                      {asset.width && asset.height
                        ? `${asset.width}×${asset.height}`
                        : asset.mimeType.replace("image/", "")}{" "}
                      · {Math.round(asset.sizeBytes / 1024)} KB
                    </span>
                    {!asset.altText.trim() && (
                      <span className="w-fit rounded-full bg-light-error-container text-light-error px-2 py-0.5 font-label text-label-sm">
                        Missing ALT
                      </span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="rounded-lg bg-light-surface border border-light-outline-variant divide-y divide-light-outline-variant">
              {filtered.map((asset) => (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => void inspectAsset(asset)}
                  className="w-full text-left p-3.5 flex items-center gap-3 hover:bg-light-surface-container-low/60"
                >
                  <img
                    src={asset.url}
                    alt={asset.altText || asset.title}
                    className="w-16 h-12 rounded object-cover border border-light-outline-variant shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-label text-label-md text-light-on-surface truncate">
                      {asset.filename}
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface-variant truncate">
                      {asset.altText || "No ALT text set"}
                    </p>
                  </div>
                  <span className="font-mono text-label-sm text-light-on-surface-variant shrink-0">
                    {Math.round(asset.sizeBytes / 1024)} KB
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Asset Inspector Drawer */}
        {selected && (
          <div className="lg:col-span-5 rounded-lg bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-4 sticky top-24">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-sm">Asset Details</h2>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="w-8 h-8 rounded border border-light-outline-variant inline-flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-[18px]">
                  close
                </span>
              </button>
            </div>

            <img
              src={selected.url}
              alt={selected.altText || selected.title}
              className="w-full aspect-[16/10] object-cover rounded border border-light-outline-variant bg-light-surface-container-low"
            />

            <div className="font-mono text-label-sm text-light-on-surface-variant">
              URL: {selected.url}
            </div>

            <div>
              <label className="block font-label text-label-sm mb-1">
                File Name {selected.folder !== "uploads" && "(Bundled asset — rename disabled)"}
              </label>
              <input
                type="text"
                disabled={selected.folder !== "uploads"}
                value={editFilename}
                onChange={(e) => setEditFilename(e.target.value)}
                className="w-full rounded border border-light-outline-variant px-3 py-1.5 font-mono text-body-sm disabled:bg-light-surface-container-low"
              />
            </div>

            <div>
              <label className="block font-label text-label-sm mb-1">
                Title
              </label>
              <input
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full rounded border border-light-outline-variant px-3 py-1.5 font-body text-body-sm"
              />
            </div>

            <div>
              <label className="block font-label text-label-sm mb-1">
                ALT Text (SEO &amp; Accessibility)
              </label>
              <input
                type="text"
                value={editAlt}
                onChange={(e) => setEditAlt(e.target.value)}
                placeholder="Descriptive ALT text..."
                className="w-full rounded border border-light-outline-variant px-3 py-1.5 font-body text-body-sm"
              />
            </div>

            <div>
              <label className="block font-label text-label-sm mb-1">
                Caption
              </label>
              <input
                type="text"
                value={editCaption}
                onChange={(e) => setEditCaption(e.target.value)}
                className="w-full rounded border border-light-outline-variant px-3 py-1.5 font-body text-body-sm"
              />
            </div>

            <label className="inline-flex items-center gap-2 font-body text-body-sm">
              <input
                type="checkbox"
                checked={editFeatured}
                onChange={(e) => setEditFeatured(e.target.checked)}
                className="rounded border-light-outline text-light-primary"
              />
              <span>Mark as Featured Asset</span>
            </label>

            {/* Usage Inspector */}
            <div className="rounded bg-light-surface-container-low border border-light-outline-variant p-3">
              <p className="font-label text-label-sm uppercase text-light-on-surface mb-1">
                Used In ({usages.length} reference{usages.length === 1 ? "" : "s"})
              </p>
              {usages.length === 0 ? (
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Not currently referenced by any page, blog, or offering.
                </p>
              ) : (
                <ul className="space-y-1 font-body text-body-sm text-light-on-surface-variant">
                  {usages.map((u, idx) => (
                    <li key={idx}>
                      • <strong>{u.entityTitle}</strong> ({u.field})
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-light-outline-variant">
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveMetadata()}
                className="rounded bg-light-primary text-light-on-primary px-4 py-2 font-label text-label-md"
              >
                {saving ? "Saving..." : "Save Metadata"}
              </button>
              {selected.folder === "uploads" && (
                <>
                  <input
                    ref={replaceInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleReplaceFile}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => replaceInputRef.current?.click()}
                    className="rounded border border-light-outline-variant px-3 py-2 font-label text-label-md hover:border-light-primary"
                  >
                    Replace File
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() =>
                  void handleDelete(usages.length > 0 && canForceDelete)
                }
                className="rounded border border-light-error text-light-error px-3 py-2 font-label text-label-md hover:bg-light-error-container ml-auto"
              >
                {usages.length > 0 && canForceDelete ? "Force Delete" : "Delete"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
