"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

export function AdminLoginView() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error || "Invalid credentials.");
        setSubmitting(false);
        return;
      }

      router.refresh();
    } catch {
      setError("Network error while signing in. Please try again.");
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-light-surface-container-low flex flex-col">
      <header className="bg-light-surface border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-5 md:px-page-margin h-20 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <span className="w-9 h-9 rounded bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
              <span
                className="material-symbols-outlined text-[20px]"
                aria-hidden="true"
              >
                account_balance
              </span>
            </span>
            <span className="flex flex-col">
              <span className="font-headline text-title-lg font-semibold tracking-tight leading-none text-light-on-surface">
                FLEXEWEALTH
              </span>
              <span className="font-label text-label-sm text-light-on-surface-variant tracking-wider uppercase leading-tight mt-0.5">
                ADMIN CONSOLE
              </span>
            </span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 font-label text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change"
          >
            <span
              className="material-symbols-outlined text-[18px]"
              aria-hidden="true"
            >
              arrow_back
            </span>
            <span>Public Site</span>
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-md rounded-lg bg-light-surface border border-light-outline-variant p-8 flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <div className="w-10 h-10 rounded bg-light-primary-container text-light-on-primary-container flex items-center justify-center mb-1">
              <span
                className="material-symbols-outlined text-[22px]"
                aria-hidden="true"
              >
                shield_lock
              </span>
            </div>
            <p className="font-label text-label-md tracking-wider uppercase text-light-primary">
              EDITORIAL ADMINISTRATION
            </p>
            <h1 className="font-headline text-headline-md text-light-on-surface">
              Sign in to Admin Console
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Authenticate to manage Flexewealth Journal posts, drafts, and live
              publishing.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-md bg-light-error-container border border-light-error/30 px-4 py-3 flex items-start gap-2.5 text-light-on-error-container"
            >
              <span
                className="material-symbols-outlined text-[18px] text-light-error shrink-0 mt-0.5"
                aria-hidden="true"
              >
                error
              </span>
              <p className="font-body text-body-sm">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <label
                htmlFor="admin-username"
                className="block font-label text-label-md text-light-on-surface mb-1.5"
              >
                Username
              </label>
              <input
                id="admin-username"
                name="username"
                type="text"
                autoComplete="username"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin"
                className="w-full rounded border border-light-outline-variant bg-light-surface px-3.5 py-2.5 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block font-label text-label-md text-light-on-surface mb-1.5"
              >
                Password
              </label>
              <input
                id="admin-password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded border border-light-outline-variant bg-light-surface px-3.5 py-2.5 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 w-full inline-flex items-center justify-center gap-2 rounded bg-light-primary text-light-on-primary px-5 py-3 font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-primary-hover disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
            >
              <span
                className="material-symbols-outlined text-[18px]"
                aria-hidden="true"
              >
                {submitting ? "progress_activity" : "login"}
              </span>
              <span>{submitting ? "Signing in..." : "Sign In"}</span>
            </button>
          </form>

          <p className="font-body text-body-sm text-light-on-surface-variant pt-4 border-t border-light-outline-variant">
            Protected by signed HttpOnly session cookies. All administrative API
            endpoints enforce server-side session verification.
          </p>
        </div>
      </main>
    </div>
  );
}
