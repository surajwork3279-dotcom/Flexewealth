"use client";

import { ChangeEvent, useCallback, useEffect, useState } from "react";
import type {
  BackupRecord,
  RevisionEntityType,
  RevisionRecord,
} from "@/lib/cms/types";
import type { NotifyFn } from "./admin-types";

interface BackupsRevisionsPanelProps {
  canManageBackups: boolean;
  canRestoreRevisions: boolean;
  onDataRestored: () => void;
  onNotify: NotifyFn;
}

export function BackupsRevisionsPanel({
  canManageBackups,
  canRestoreRevisions,
  onDataRestored,
  onNotify,
}: BackupsRevisionsPanelProps) {
  const [subTab, setSubTab] = useState<"revisions" | "backups">("revisions");
  const [revisions, setRevisions] = useState<RevisionRecord[]>([]);
  const [entityFilter, setEntityFilter] = useState<"all" | RevisionEntityType>(
    "all"
  );
  const [inspectRev, setInspectRev] = useState<RevisionRecord | null>(null);

  // Backups state
  const [backups, setBackups] = useState<BackupRecord[]>([]);
  const [backupLabel, setBackupLabel] = useState("");
  const [creatingBackup, setCreatingBackup] = useState(false);

  // Restore confirmation modal
  const [restoreTarget, setRestoreTarget] = useState<{
    label: string;
    backupId?: string;
    payload?: unknown;
  } | null>(null);
  const [restoreConfirmText, setRestoreConfirmText] = useState("");
  const [restoring, setRestoring] = useState(false);

  const loadRevisions = useCallback(async () => {
    const query =
      entityFilter === "all"
        ? ""
        : `?entityType=${encodeURIComponent(entityFilter)}`;
    const res = await fetch(`/api/admin/revisions${query}`);
    if (res.ok) {
      const data = (await res.json()) as { revisions?: RevisionRecord[] };
      setRevisions(data.revisions || []);
    }
  }, [entityFilter]);

  const loadBackups = useCallback(async () => {
    if (!canManageBackups) return;
    const res = await fetch("/api/admin/backups");
    if (res.ok) {
      const data = (await res.json()) as { backups?: BackupRecord[] };
      setBackups(data.backups || []);
    }
  }, [canManageBackups]);

  useEffect(() => {
    void loadRevisions();
    void loadBackups();
  }, [loadRevisions, loadBackups]);

  const handleRestoreRevision = async (rev: RevisionRecord) => {
    const res = await fetch(`/api/admin/revisions/${rev.id}/restore`, {
      method: "POST",
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (res.ok) {
      onNotify(
        "success",
        `Restored ${rev.entityType} revision v${rev.versionNumber} (safety snapshot created first).`
      );
      await loadRevisions();
      onDataRestored();
    } else {
      onNotify("error", data.error || "Restore failed.");
    }
  };

  const handleCreateBackup = async () => {
    setCreatingBackup(true);
    try {
      const res = await fetch("/api/admin/backups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label: backupLabel }),
      });
      const data = (await res.json()) as { backup?: BackupRecord; error?: string };
      if (!res.ok || !data.backup) {
        throw new Error(data.error || "Backup creation failed.");
      }
      setBackupLabel("");
      await loadBackups();
      onNotify("success", `Backup "${data.backup.label}" created.`);
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Backup failed."
      );
    } finally {
      setCreatingBackup(false);
    }
  };

  const handleUploadBackupFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      setRestoreTarget({ label: `Uploaded file: ${file.name}`, payload: parsed });
      setRestoreConfirmText("");
    } catch {
      onNotify("error", "Uploaded file is not valid JSON.");
    }
  };

  const handleExecuteRestore = async () => {
    if (!restoreTarget) return;
    setRestoring(true);
    try {
      const res = await fetch("/api/admin/backups/restore", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          backupId: restoreTarget.backupId,
          payload: restoreTarget.payload,
          confirmation: restoreConfirmText,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) throw new Error(data.error || "Restore failed.");
      setRestoreTarget(null);
      setRestoreConfirmText("");
      await Promise.all([loadBackups(), loadRevisions()]);
      onDataRestored();
      onNotify(
        "success",
        "Full CMS backup restored cleanly inside a transaction (pre-restore safety backup created)."
      );
    } catch (err) {
      onNotify("error", err instanceof Error ? err.message : "Restore failed.");
    } finally {
      setRestoring(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 pb-20">
      <div>
        <p className="font-label text-label-md uppercase tracking-wider text-light-primary">
          RECOVERY &amp; VERSIONING
        </p>
        <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
          Backup &amp; Revision History
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant">
          Inspect entity version snapshots with one-click restore, or take and
          restore full transactional CMS backups.
        </p>
      </div>

      <div className="flex gap-1 border-b border-light-outline-variant">
        <button
          type="button"
          onClick={() => setSubTab("revisions")}
          className={`px-4 py-2.5 font-label text-label-md border-b-2 ${
            subTab === "revisions"
              ? "border-light-primary text-light-primary"
              : "border-transparent text-light-on-surface-variant"
          }`}
        >
          Entity Revision History ({revisions.length})
        </button>
        {canManageBackups && (
          <button
            type="button"
            onClick={() => setSubTab("backups")}
            className={`px-4 py-2.5 font-label text-label-md border-b-2 ${
              subTab === "backups"
                ? "border-light-primary text-light-primary"
                : "border-transparent text-light-on-surface-variant"
            }`}
          >
            Full CMS Backups ({backups.length})
          </button>
        )}
      </div>

      {subTab === "revisions" && (
        <div className="flex flex-col gap-4">
          <div className="rounded-lg bg-light-surface border border-light-outline-variant p-4 flex items-center gap-3">
            <label className="font-label text-label-md">Filter Entity:</label>
            <select
              value={entityFilter}
              onChange={(e) =>
                setEntityFilter(e.target.value as typeof entityFilter)
              }
              className="rounded border border-light-outline-variant px-3 py-1.5 font-body text-body-sm"
            >
              <option value="all">All Entities</option>
              <option value="page">Pages</option>
              <option value="blog">Blogs</option>
              <option value="offering">Services &amp; Asset Classes</option>
              <option value="settings">Website Settings</option>
              <option value="redirect">Redirects</option>
            </select>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 rounded-lg bg-light-surface border border-light-outline-variant divide-y divide-light-outline-variant">
              {revisions.length === 0 ? (
                <p className="p-8 text-center font-body text-body-sm text-light-on-surface-variant">
                  No revisions recorded yet.
                </p>
              ) : (
                revisions.map((rev) => (
                  <div key={rev.id} className="p-4 flex flex-col gap-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-light-primary-container text-light-on-primary-container px-2.5 py-0.5 font-mono text-label-sm">
                          {rev.entityType} · v{rev.versionNumber}
                        </span>
                        <span className="font-label text-label-sm">
                          {rev.createdBy || "system"}
                        </span>
                      </div>
                      <span className="font-mono text-label-sm text-light-on-surface-variant">
                        {new Date(rev.createdAt).toLocaleString("en-IN")}
                      </span>
                    </div>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      {rev.changeSummary}
                    </p>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setInspectRev(rev)}
                        className="rounded border border-light-outline-variant px-2.5 py-1 font-label text-label-sm hover:border-light-primary"
                      >
                        Inspect Snapshot
                      </button>
                      {canRestoreRevisions && rev.entityType !== "redirect" && (
                        <button
                          type="button"
                          onClick={() => void handleRestoreRevision(rev)}
                          className="rounded bg-light-primary text-light-on-primary px-2.5 py-1 font-label text-label-sm"
                        >
                          Restore Version
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="lg:col-span-5 rounded-lg bg-light-surface border border-light-outline-variant p-4">
              <p className="font-label text-label-md uppercase tracking-wider text-light-primary mb-2">
                {inspectRev
                  ? `Snapshot · ${inspectRev.entityType} v${inspectRev.versionNumber}`
                  : "Snapshot Diff / Preview"}
              </p>
              {inspectRev ? (
                <pre className="max-h-[460px] overflow-auto rounded bg-light-surface-container-low border border-light-outline-variant p-3 font-mono text-label-sm">
                  {JSON.stringify(inspectRev.snapshot, null, 2)}
                </pre>
              ) : (
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Select a revision to inspect its stored snapshot.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {subTab === "backups" && canManageBackups && (
        <div className="flex flex-col gap-5">
          <div className="rounded-lg bg-light-surface border border-light-outline-variant p-5 flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-wrap items-end gap-3 flex-1">
              <div className="flex-1 min-w-[220px]">
                <label className="block font-label text-label-md mb-1">
                  Manual Backup Label
                </label>
                <input
                  type="text"
                  value={backupLabel}
                  onChange={(e) => setBackupLabel(e.target.value)}
                  placeholder="e.g. Pre-SEO Campaign Snapshot"
                  className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
                />
              </div>
              <button
                type="button"
                disabled={creatingBackup}
                onClick={() => void handleCreateBackup()}
                className="rounded bg-light-primary text-light-on-primary px-4 py-2 font-label text-label-md disabled:opacity-60"
              >
                {creatingBackup ? "Creating..." : "Create Full CMS Backup"}
              </button>
            </div>

            <label className="cursor-pointer rounded border border-light-primary text-light-primary hover:bg-light-primary-container px-4 py-2 font-label text-label-md">
              Restore From .json File
              <input
                type="file"
                accept="application/json,.json"
                onChange={handleUploadBackupFile}
                className="hidden"
              />
            </label>
          </div>

          <div className="rounded-lg bg-light-surface border border-light-outline-variant divide-y divide-light-outline-variant">
            {backups.length === 0 ? (
              <p className="p-8 text-center font-body text-body-sm text-light-on-surface-variant">
                No backups saved yet. Create your first manual snapshot above.
              </p>
            ) : (
              backups.map((b) => (
                <div
                  key={b.id}
                  className="p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-title text-title-md text-light-on-surface">
                        {b.label}
                      </span>
                      <span className="rounded-full bg-light-surface-container-low border border-light-outline-variant px-2.5 py-0.5 font-mono text-label-sm">
                        {b.backupType}
                      </span>
                    </div>
                    <p className="font-mono text-label-sm text-light-on-surface-variant">
                      {new Date(b.createdAt).toLocaleString("en-IN")} ·{" "}
                      {Math.max(1, Math.round(b.sizeBytes / 1024))} KB · by{" "}
                      {b.createdBy || "admin"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href={`/api/admin/backups/${b.id}`}
                      className="rounded border border-light-outline-variant px-3 py-1.5 font-label text-label-sm hover:border-light-primary"
                    >
                      Download .json
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setRestoreTarget({ label: b.label, backupId: b.id });
                        setRestoreConfirmText("");
                      }}
                      className="rounded bg-light-primary text-light-on-primary px-3 py-1.5 font-label text-label-sm"
                    >
                      Restore
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!window.confirm(`Delete backup "${b.label}"?`)) return;
                        const res = await fetch(`/api/admin/backups/${b.id}`, {
                          method: "DELETE",
                        });
                        if (res.ok) {
                          await loadBackups();
                          onNotify("success", "Backup deleted.");
                        }
                      }}
                      className="rounded border border-light-outline-variant px-3 py-1.5 font-label text-label-sm text-light-error hover:bg-light-error-container"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Restore Confirmation Modal (requires typing RESTORE) */}
      {restoreTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-light-on-surface/50 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg rounded-lg bg-light-surface border border-light-outline-variant p-6 flex flex-col gap-4">
            <h2 className="font-headline text-headline-sm text-light-error">
              Restore Full CMS Backup?
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Restoring <strong>{restoreTarget.label}</strong> will replace all
              pages, blogs, taxonomies, redirects, 404 logs, and website
              settings inside a single database transaction. A{" "}
              <code className="font-mono">pre_restore</code> safety snapshot
              will be saved automatically first.
            </p>
            <p className="font-body text-body-sm">
              Type <code className="font-mono font-semibold">RESTORE</code>{" "}
              below to confirm:
            </p>
            <input
              type="text"
              value={restoreConfirmText}
              onChange={(e) => setRestoreConfirmText(e.target.value)}
              placeholder="RESTORE"
              className="rounded border border-light-outline-variant px-3 py-2 font-mono text-body-sm"
            />
            <div className="flex justify-end gap-2 pt-3 border-t border-light-outline-variant">
              <button
                type="button"
                disabled={restoring}
                onClick={() => setRestoreTarget(null)}
                className="rounded border border-light-outline-variant px-4 py-2 font-label text-label-md"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={restoring || restoreConfirmText.trim() !== "RESTORE"}
                onClick={() => void handleExecuteRestore()}
                className="rounded bg-light-error text-light-on-error px-4 py-2 font-label text-label-md disabled:opacity-50"
              >
                {restoring ? "Restoring..." : "Execute Full Restore"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
