"use client";

import { useCallback, useEffect, useState } from "react";
import type { RevisionEntityType, RevisionRecord } from "@/lib/cms/types";
import type { NotifyFn } from "./admin-types";

interface RevisionDrawerProps {
  entityType: RevisionEntityType;
  entityId: string;
  canRestore: boolean;
  onRestored: () => void;
  onNotify: NotifyFn;
}

export function RevisionDrawer({
  entityType,
  entityId,
  canRestore,
  onRestored,
  onNotify,
}: RevisionDrawerProps) {
  const [revisions, setRevisions] = useState<RevisionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [restoringId, setRestoringId] = useState<string | null>(null);

  const loadRevisions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/admin/revisions?entityType=${encodeURIComponent(entityType)}&entityId=${encodeURIComponent(entityId)}`
      );
      if (res.ok) {
        const data = (await res.json()) as { revisions?: RevisionRecord[] };
        setRevisions(data.revisions || []);
      }
    } finally {
      setLoading(false);
    }
  }, [entityType, entityId]);

  useEffect(() => {
    void loadRevisions();
  }, [loadRevisions]);

  const handleRestore = async (rev: RevisionRecord) => {
    setRestoringId(rev.id);
    try {
      const res = await fetch(`/api/admin/revisions/${rev.id}/restore`, {
        method: "POST",
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Unable to restore revision.");
      }
      onNotify(
        "success",
        `Restored version v${rev.versionNumber} (safety snapshot created first).`
      );
      await loadRevisions();
      onRestored();
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Failed to restore revision."
      );
    } finally {
      setRestoringId(null);
    }
  };

  const selected = revisions.find((r) => r.id === selectedId) ?? null;

  if (loading) {
    return (
      <div className="rounded-lg bg-light-surface border border-light-outline-variant p-6 font-body text-body-sm text-light-on-surface-variant">
        Loading revision history...
      </div>
    );
  }

  if (revisions.length === 0) {
    return (
      <div className="rounded-lg bg-light-surface border border-light-outline-variant p-8 text-center font-body text-body-md text-light-on-surface-variant">
        No revisions recorded yet. Every save creates an automatic versioned
        snapshot here.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-6 rounded-lg bg-light-surface border border-light-outline-variant divide-y divide-light-outline-variant overflow-hidden">
        {revisions.map((rev) => (
          <div
            key={rev.id}
            className={`p-4 flex flex-col gap-2 ${
              selectedId === rev.id ? "bg-light-primary-container/40" : ""
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-light-primary-container text-light-on-primary-container px-2.5 py-0.5 font-mono text-label-sm">
                  v{rev.versionNumber}
                </span>
                <span className="font-label text-label-md text-light-on-surface">
                  {rev.createdBy || "system"}
                </span>
                {rev.createdByRole && (
                  <span className="font-mono text-label-sm text-light-on-surface-variant">
                    ({rev.createdByRole})
                  </span>
                )}
              </div>
              <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                {new Date(rev.createdAt).toLocaleString("en-IN")}
              </span>
            </div>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              {rev.changeSummary || "Snapshot saved"}
            </p>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() =>
                  setSelectedId(selectedId === rev.id ? null : rev.id)
                }
                className="rounded border border-light-outline-variant bg-light-surface px-3 py-1 font-label text-label-sm hover:border-light-primary"
              >
                {selectedId === rev.id ? "Hide Snapshot" : "Inspect Snapshot"}
              </button>
              {canRestore && (
                <button
                  type="button"
                  disabled={restoringId === rev.id}
                  onClick={() => void handleRestore(rev)}
                  className="rounded bg-light-primary hover:bg-light-primary-hover text-light-on-primary px-3 py-1 font-label text-label-sm disabled:opacity-60"
                >
                  {restoringId === rev.id
                    ? "Restoring..."
                    : "Restore Version"}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="lg:col-span-6 rounded-lg bg-light-surface border border-light-outline-variant p-4">
        <p className="font-label text-label-md uppercase tracking-wider text-light-primary mb-2">
          {selected
            ? `SNAPSHOT PREVIEW · v${selected.versionNumber}`
            : "SELECT A REVISION TO INSPECT"}
        </p>
        {selected ? (
          <pre className="max-h-[420px] overflow-auto rounded bg-light-surface-container-low border border-light-outline-variant p-3 font-mono text-label-sm text-light-on-surface">
            {JSON.stringify(selected.snapshot, null, 2)}
          </pre>
        ) : (
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Click &ldquo;Inspect Snapshot&rdquo; on any revision to review its
            exact stored content, SEO fields, and schema markup before
            restoring.
          </p>
        )}
      </div>
    </div>
  );
}
