"use client";

import { useCallback, useEffect, useState } from "react";
import type { AuditLogEntry, SafeCmsUser, UserRole } from "@/lib/cms/types";
import type { NotifyFn } from "./admin-types";

interface UsersPermissionsPanelProps {
  currentUserId: string;
  onNotify: NotifyFn;
}

const MATRIX_ROWS: Array<{
  capability: string;
  admin: string;
  seo: string;
  editor: string;
}> = [
  { capability: "Page Management (Create/Edit/Publish)", admin: "Full", seo: "SEO / Meta only", editor: "Full" },
  { capability: "Delete Pages", admin: "Yes (Safeguarded)", seo: "No (403)", editor: "No (403)" },
  { capability: "Page Builder (8 Sections)", admin: "Full", seo: "Read-only", editor: "Full" },
  { capability: "Services & Asset Classes", admin: "Full", seo: "SEO / ALT only", editor: "Full" },
  { capability: "On-Page SEO (Meta, Canonical, Robots, OG/X)", admin: "Full", seo: "Full", editor: "Basic Meta & ALT" },
  { capability: "Custom Head / Footer Code", admin: "Full (Validated)", seo: "Read-only (403)", editor: "No (403)" },
  { capability: "Schema Management (JSON-LD)", admin: "Full", seo: "Full", editor: "Read-only (403)" },
  { capability: "Technical SEO (Robots, Sitemap, Redirects, 404)", admin: "Full", seo: "Full", editor: "No (403)" },
  { capability: "Blog Management & Scheduling", admin: "Full", seo: "Full (incl. SEO/Schema)", editor: "Full" },
  { capability: "Media Library", admin: "Full", seo: "Upload & ALT", editor: "Upload & ALT" },
  { capability: "Tracking & Integrations", admin: "Full", seo: "Approved IDs only", editor: "No (403)" },
  { capability: "Website Settings (Global/Header/Footer)", admin: "Full", seo: "Read-only", editor: "FAQs & Testimonials" },
  { capability: "Users & Permissions + Audit Log", admin: "Full", seo: "No (403)", editor: "No (403)" },
  { capability: "Full Site Backups & Restore", admin: "Full", seo: "No (403)", editor: "No (403)" },
];

export function UsersPermissionsPanel({
  currentUserId,
  onNotify,
}: UsersPermissionsPanelProps) {
  const [subTab, setSubTab] = useState<"users" | "matrix" | "audit">("users");
  const [users, setUsers] = useState<SafeCmsUser[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  // Create user form
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("editor");
  const [creating, setCreating] = useState(false);

  // Reset password modal
  const [resetTarget, setResetTarget] = useState<SafeCmsUser | null>(null);
  const [newPassword, setNewPassword] = useState("");

  const loadData = useCallback(async () => {
    const [uRes, aRes] = await Promise.all([
      fetch("/api/admin/users"),
      fetch("/api/admin/audit-logs"),
    ]);
    if (uRes.ok) {
      const data = (await uRes.json()) as { users?: SafeCmsUser[] };
      setUsers(data.users || []);
    }
    if (aRes.ok) {
      const data = (await aRes.json()) as { logs?: AuditLogEntry[] };
      setAuditLogs(data.logs || []);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleCreateUser = async () => {
    setCreating(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, email, fullName, password, role }),
      });
      const data = (await res.json()) as { user?: SafeCmsUser; error?: string };
      if (!res.ok || !data.user) {
        throw new Error(data.error || "Failed to create user.");
      }
      setUsername("");
      setEmail("");
      setFullName("");
      setPassword("");
      await loadData();
      onNotify("success", `Created ${data.user.role} user "${data.user.username}".`);
    } catch (err) {
      onNotify("error", err instanceof Error ? err.message : "Failed to create user.");
    } finally {
      setCreating(false);
    }
  };

  const handleUpdateUser = async (
    id: string,
    patch: { role?: UserRole; isActive?: boolean; password?: string }
  ) => {
    const res = await fetch(`/api/admin/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const data = (await res.json()) as { error?: string };
    if (res.ok) {
      await loadData();
      onNotify("success", "User account updated.");
    } else {
      onNotify("error", data.error || "Failed to update user.");
    }
  };

  const handleDeleteUser = async (u: SafeCmsUser) => {
    if (!window.confirm(`Permanently delete user "${u.username}"?`)) return;
    const res = await fetch(`/api/admin/users/${u.id}`, { method: "DELETE" });
    const data = (await res.json()) as { error?: string };
    if (res.ok) {
      await loadData();
      onNotify("success", `User "${u.username}" deleted.`);
    } else {
      onNotify("error", data.error || "Delete failed.");
    }
  };

  return (
    <div className="flex flex-col gap-6 pb-20">
      <div>
        <p className="font-label text-label-md uppercase tracking-wider text-light-primary">
          ROLE-BASED ACCESS CONTROL (RBAC)
        </p>
        <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
          Users &amp; Permissions
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant">
          Manage Admin, SEO Manager, and Editor accounts with server-enforced
          RBAC and full audit logging.
        </p>
      </div>

      <div className="flex gap-1 border-b border-light-outline-variant">
        {[
          { id: "users", label: `Users (${users.length})` },
          { id: "matrix", label: "Role Permission Matrix" },
          { id: "audit", label: `Activity & Audit Log (${auditLogs.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id as typeof subTab)}
            className={`px-4 py-2.5 font-label text-label-md border-b-2 ${
              subTab === t.id
                ? "border-light-primary text-light-primary"
                : "border-transparent text-light-on-surface-variant"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === "users" && (
        <div className="flex flex-col gap-5">
          {/* Create User Form */}
          <div className="rounded-lg bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-3">
            <h2 className="font-headline text-headline-sm">Create New User</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Username"
                className="rounded border border-light-outline-variant px-3 py-2 font-mono text-body-sm"
              />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                className="rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
              />
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full Name"
                className="rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
              />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (min 6 chars)"
                className="rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
              />
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
              >
                <option value="editor">Editor</option>
                <option value="seo_manager">SEO Manager</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div>
              <button
                type="button"
                disabled={creating || !username.trim() || !email.trim() || !password}
                onClick={() => void handleCreateUser()}
                className="rounded bg-light-primary text-light-on-primary px-4 py-2 font-label text-label-md disabled:opacity-50"
              >
                {creating ? "Creating..." : "Create Account"}
              </button>
            </div>
          </div>

          {/* Users Table */}
          <div className="rounded-lg bg-light-surface border border-light-outline-variant overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-light-surface-container-low border-b border-light-outline-variant font-label text-label-sm uppercase text-light-on-surface-variant">
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Last Login</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 px-4">
                      <p className="font-title text-title-md text-light-on-surface">
                        {u.fullName}{" "}
                        {u.id === currentUserId && (
                          <span className="font-mono text-label-sm text-light-primary">
                            (You)
                          </span>
                        )}
                      </p>
                      <p className="font-mono text-label-sm text-light-on-surface-variant">
                        {u.username} · {u.email}
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={u.role}
                        onChange={(e) =>
                          void handleUpdateUser(u.id, {
                            role: e.target.value as UserRole,
                          })
                        }
                        className="rounded border border-light-outline-variant px-2.5 py-1 font-body text-body-sm"
                      >
                        <option value="admin">Admin</option>
                        <option value="seo_manager">SEO Manager</option>
                        <option value="editor">Editor</option>
                      </select>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() =>
                          void handleUpdateUser(u.id, { isActive: !u.isActive })
                        }
                        className={`rounded-full px-2.5 py-0.5 font-label text-label-sm ${
                          u.isActive
                            ? "bg-light-primary-container text-light-on-primary-container"
                            : "bg-light-error-container text-light-on-error-container"
                        }`}
                      >
                        {u.isActive ? "Active" : "Inactive"}
                      </button>
                    </td>
                    <td className="py-3 px-4 font-mono text-label-sm text-light-on-surface-variant">
                      {u.lastLoginAt
                        ? new Date(u.lastLoginAt).toLocaleString("en-IN")
                        : "Never"}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setResetTarget(u);
                            setNewPassword("");
                          }}
                          className="rounded border border-light-outline-variant px-2.5 py-1 font-label text-label-sm hover:border-light-primary"
                        >
                          Reset Password
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteUser(u)}
                          className="rounded border border-light-outline-variant px-2.5 py-1 font-label text-label-sm text-light-error hover:bg-light-error-container"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === "matrix" && (
        <div className="rounded-lg bg-light-surface border border-light-outline-variant overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-light-surface-container-low border-b border-light-outline-variant font-label text-label-sm uppercase text-light-on-surface-variant">
                <th className="py-3 px-4">Capability / Section</th>
                <th className="py-3 px-4">Admin</th>
                <th className="py-3 px-4">SEO Manager</th>
                <th className="py-3 px-4">Editor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant font-body text-body-sm">
              {MATRIX_ROWS.map((row) => (
                <tr key={row.capability}>
                  <td className="py-3 px-4 font-label text-light-on-surface">
                    {row.capability}
                  </td>
                  <td className="py-3 px-4 text-light-primary">{row.admin}</td>
                  <td className="py-3 px-4">{row.seo}</td>
                  <td className="py-3 px-4">{row.editor}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {subTab === "audit" && (
        <div className="rounded-lg bg-light-surface border border-light-outline-variant overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-light-surface-container-low border-b border-light-outline-variant font-label text-label-sm uppercase text-light-on-surface-variant">
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">User &amp; Role</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Entity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant font-body text-body-sm">
              {auditLogs.map((entry) => (
                <tr key={entry.id}>
                  <td className="py-2.5 px-4 font-mono text-label-sm text-light-on-surface-variant">
                    {new Date(entry.createdAt).toLocaleString("en-IN")}
                  </td>
                  <td className="py-2.5 px-4">
                    <strong>{entry.username}</strong>{" "}
                    <span className="font-mono text-label-sm text-light-on-surface-variant">
                      ({entry.role})
                    </span>
                  </td>
                  <td className="py-2.5 px-4 font-mono text-label-sm text-light-primary">
                    {entry.action}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-label-sm text-light-on-surface-variant">
                    {entry.entityType}
                    {entry.entityId ? `:${entry.entityId.slice(0, 12)}` : ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Password Reset Modal */}
      {resetTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-light-on-surface/50 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-lg bg-light-surface border border-light-outline-variant p-6 flex flex-col gap-4">
            <h2 className="font-headline text-headline-sm">
              Reset Password for {resetTarget.username}
            </h2>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password (minimum 6 characters)"
              className="rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="rounded border border-light-outline-variant px-4 py-2 font-label text-label-md"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={newPassword.length < 6}
                onClick={async () => {
                  await handleUpdateUser(resetTarget.id, {
                    password: newPassword,
                  });
                  setResetTarget(null);
                }}
                className="rounded bg-light-primary text-light-on-primary px-4 py-2 font-label text-label-md disabled:opacity-50"
              >
                Update Password
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
