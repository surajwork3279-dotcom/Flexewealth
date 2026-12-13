"use client";

import { ChangeEvent, DragEvent, useRef, useState } from "react";

interface CoverImageDropzoneProps {
  value: string;
  onChange: (url: string) => void;
  onUploadMessage?: (type: "success" | "error", text: string) => void;
}

export function CoverImageDropzone({
  value,
  onChange,
  onUploadMessage,
}: CoverImageDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [metaInfo, setMetaInfo] = useState<string | null>(null);

  const uploadFile = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      onUploadMessage?.("error", "Please select a valid image file.");
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as {
        url?: string;
        width?: number;
        height?: number;
        sizeBytes?: number;
        error?: string;
      };

      if (!res.ok || !data.url) {
        throw new Error(data.error || "Failed to upload cover image.");
      }

      onChange(data.url);
      if (data.width && data.height && data.sizeBytes) {
        const kb = Math.max(1, Math.round(data.sizeBytes / 1024));
        setMetaInfo(`WebP • ${data.width}×${data.height}px • ${kb} KB`);
      } else {
        setMetaInfo("Converted to WebP (max 1400px)");
      }
      onUploadMessage?.("success", "Cover image compressed to WebP and uploaded.");
    } catch (err) {
      onUploadMessage?.(
        "error",
        err instanceof Error ? err.message : "Image upload failed."
      );
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void uploadFile(file);
    }
    e.target.value = "";
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void uploadFile(file);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {value ? (
        <div className="rounded-md border border-light-outline-variant bg-light-surface-container-low overflow-hidden">
          <div className="relative">
            <img
              src={value}
              alt="Blog cover preview"
              width={1280}
              height={720}
              decoding="async"
              className="w-full aspect-[16/9] object-cover"
            />
            {uploading && (
              <div className="absolute inset-0 bg-light-surface/85 flex items-center justify-center gap-2">
                <span
                  className="material-symbols-outlined text-[20px] text-light-primary animate-spin"
                  aria-hidden="true"
                >
                  progress_activity
                </span>
                <span className="font-label text-label-md text-light-on-surface">
                  Converting to WebP...
                </span>
              </div>
            )}
          </div>
          <div className="px-4 py-3 bg-light-surface border-t border-light-outline-variant flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-col gap-0.5 min-w-0">
              <span className="font-mono text-label-sm text-light-on-surface-variant truncate">
                {metaInfo || value}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={uploading}
                onClick={() => inputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded border border-light-outline-variant bg-light-surface px-3 py-1.5 font-label text-label-md text-light-on-surface hover:border-light-primary hover:text-light-primary transition-colors duration-state-change"
              >
                <span
                  className="material-symbols-outlined text-[16px]"
                  aria-hidden="true"
                >
                  swap_horiz
                </span>
                <span>Replace</span>
              </button>
              <button
                type="button"
                disabled={uploading}
                onClick={() => {
                  onChange("");
                  setMetaInfo(null);
                }}
                className="inline-flex items-center gap-1.5 rounded border border-light-outline-variant bg-light-surface px-3 py-1.5 font-label text-label-md text-light-error hover:bg-light-error-container hover:border-light-error/40 transition-colors duration-state-change"
              >
                <span
                  className="material-symbols-outlined text-[16px]"
                  aria-hidden="true"
                >
                  delete
                </span>
                <span>Remove</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => !uploading && inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if ((e.key === "Enter" || e.key === " ") && !uploading) {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          className={`rounded-md border border-dashed p-8 text-center cursor-pointer transition-colors duration-state-change flex flex-col items-center justify-center gap-2.5 ${
            dragging
              ? "border-light-primary bg-light-primary-container"
              : "border-light-outline bg-light-surface-container-low hover:border-light-primary"
          }`}
        >
          <div className="w-10 h-10 rounded bg-light-surface border border-light-outline-variant text-light-primary flex items-center justify-center">
            <span
              className={`material-symbols-outlined text-[22px] ${
                uploading ? "animate-spin" : ""
              }`}
              aria-hidden="true"
            >
              {uploading ? "progress_activity" : "cloud_upload"}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <p className="font-title text-title-md text-light-on-surface">
              {uploading
                ? "Compressing & uploading WebP..."
                : "Drag and drop a cover image, or click to browse"}
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Automatically compressed &amp; converted to WebP (max width
              1400px). PNG, JPG, WebP up to 12 MB.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
