"use client";

import { ChangeEvent, useEffect, useMemo, useRef, useState } from "react";
import type { MediaAsset } from "@/lib/cms/types";

interface MediaPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (asset: MediaAsset) => void;
  assets: MediaAsset[];
  onAssetsChanged: (next: MediaAsset[]) => void;
  title?: string;
}

export function MediaPickerModal({
  isOpen,
  onClose,
  onSelect,
  assets,
  onAssetsChanged,
  title = "Select or Upload Image",
}: MediaPickerModalProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return assets;
    return assets.filter(
      (a) =>
        a.filename.toLowerCase().includes(q) ||
        a.title.toLowerCase().includes(q) ||
        a.altText.toLowerCase().includes(q)
    );
  }, [assets, search]);

  if (!isOpen) return null;

  const handleUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/media", { method: "POST", body: fd });
      const data = (await res.json()) as { asset?: MediaAsset; error?: string };
      if (!res.ok || !data.asset) {
        throw new Error(data.error || "Upload failed.");
      }
      const nextList = [data.asset, ...assets];
      onAssetsChanged(nextList);
      onSelect(data.asset);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-light-on-surface/50 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-4xl max-h-[85vh] rounded-lg bg-light-surface border border-light-outline-variant shadow-ambient flex flex-col overflow-hidden">
        <div className="px-6 py-4 bg-light-surface-container-low border-b border-light-outline-variant flex items-center justify-between gap-4">
          <h2 className="font-headline text-headline-sm text-light-on-surface">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close media picker"
            className="w-9 h-9 rounded border border-light-outline-variant bg-light-surface inline-flex items-center justify-center text-light-on-surface hover:border-light-primary"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        <div className="px-6 py-3 border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-3">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by filename, title, or ALT text..."
            className="flex-1 min-w-[200px] rounded border border-light-outline-variant bg-light-surface px-3.5 py-2 font-body text-body-sm text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
          />
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={handleUpload}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded bg-light-primary hover:bg-light-primary-hover text-light-on-primary px-4 py-2 font-label text-label-md disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-[18px]">
              {uploading ? "progress_activity" : "upload"}
            </span>
            <span>{uploading ? "Uploading..." : "Upload New Image"}</span>
          </button>
        </div>

        {error && (
          <div className="mx-6 mt-3 rounded-md bg-light-error-container border border-light-error/30 px-4 py-2.5 text-light-on-error-container font-body text-body-sm">
            {error}
          </div>
        )}

        <div className="p-6 overflow-y-auto flex-1">
          {filtered.length === 0 ? (
            <p className="text-center py-12 font-body text-body-md text-light-on-surface-variant">
              No media assets match your search. Upload an image above to add it
              to the Media Library.
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {filtered.map((asset) => (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => {
                    onSelect(asset);
                    onClose();
                  }}
                  className="group text-left rounded-md border border-light-outline-variant hover:border-light-primary bg-light-surface overflow-hidden flex flex-col transition-colors duration-state-change"
                >
                  <div className="aspect-[4/3] w-full bg-light-surface-container-low overflow-hidden flex items-center justify-center">
                    <img
                      src={asset.url}
                      alt={asset.altText || asset.title}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-2.5 flex flex-col gap-0.5">
                    <span className="font-label text-label-md text-light-on-surface truncate group-hover:text-light-primary">
                      {asset.title || asset.filename}
                    </span>
                    <span className="font-mono text-label-sm text-light-on-surface-variant truncate">
                      {asset.altText ? `ALT: ${asset.altText}` : "Missing ALT"}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
