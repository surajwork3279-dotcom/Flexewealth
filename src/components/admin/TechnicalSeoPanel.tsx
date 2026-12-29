"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type {
  BlogPost,
  NotFoundLogEntry,
  PageRecord,
  RedirectAnalysis,
  RedirectRule,
  RobotsTxtSettings,
  SiteGlobalSettings,
} from "@/lib/cms/types";
import { isBlogPubliclyLive } from "@/lib/blogs/types";
import type { NotifyFn } from "./admin-types";

interface TechnicalSeoPanelProps {
  pages: PageRecord[];
  blogs: BlogPost[];
  onPageUpdated: (page: PageRecord) => void;
  onBlogUpdated: (blog: BlogPost) => void;
  robotsSettings: RobotsTxtSettings;
  siteGlobal: SiteGlobalSettings;
  onRobotsUpdated: (next: RobotsTxtSettings) => void;
  onSiteGlobalUpdated: (next: SiteGlobalSettings) => void;
  canWrite: boolean;
  onNotify: NotifyFn;
}

export function TechnicalSeoPanel({
  pages,
  blogs,
  onPageUpdated,
  onBlogUpdated,
  robotsSettings,
  siteGlobal,
  onRobotsUpdated,
  onSiteGlobalUpdated,
  canWrite,
  onNotify,
}: TechnicalSeoPanelProps) {
  const [tab, setTab] = useState<
    "robots" | "sitemap" | "redirects" | "404" | "indexing"
  >("robots");

  // Robots state
  const [robotsDraft, setRobotsDraft] =
    useState<RobotsTxtSettings>(robotsSettings);
  const [savingRobots, setSavingRobots] = useState(false);

  // Redirects state
  const [redirects, setRedirects] = useState<RedirectRule[]>([]);
  const [analysis, setAnalysis] = useState<RedirectAnalysis>({
    chains: [],
    conflicts: [],
  });
  const [newSource, setNewSource] = useState("");
  const [newTarget, setNewTarget] = useState("/");
  const [newCode, setNewCode] = useState<301 | 302>(301);
  const [newNotes, setNewNotes] = useState("");
  const [addingRedirect, setAddingRedirect] = useState(false);

  // 404 logs state
  const [logs404, setLogs404] = useState<NotFoundLogEntry[]>([]);
  const [filter404, setFilter404] = useState<
    "all" | "open" | "redirected" | "ignored"
  >("all");
  const [search404, setSearch404] = useState("");
  const [redirectModalLog, setRedirectModalLog] =
    useState<NotFoundLogEntry | null>(null);
  const [modalTargetUrl, setModalTargetUrl] = useState("/");
  const [modalCode, setModalCode] = useState<301 | 302>(301);

  const loadRedirects = useCallback(async () => {
    const res = await fetch("/api/admin/redirects");
    if (res.ok) {
      const data = (await res.json()) as {
        redirects?: RedirectRule[];
        analysis?: RedirectAnalysis;
      };
      setRedirects(data.redirects || []);
      setAnalysis(data.analysis || { chains: [], conflicts: [] });
    }
  }, []);

  const load404s = useCallback(async () => {
    const res = await fetch("/api/admin/404-logs");
    if (res.ok) {
      const data = (await res.json()) as { logs?: NotFoundLogEntry[] };
      setLogs404(data.logs || []);
    }
  }, []);

  useEffect(() => {
    void loadRedirects();
    void load404s();
  }, [loadRedirects, load404s]);

  // Live robots.txt preview
  const robotsPreview = useMemo(() => {
    const siteUrl = (siteGlobal.siteUrl || "https://flexewealth.com").replace(
      /\/+$/,
      ""
    );
    if (siteGlobal.discourageSearchEngines) {
      return `User-Agent: *\nDisallow: /\n\nHost: ${siteUrl}\nSitemap: ${siteUrl}/sitemap.xml`;
    }
    if (robotsDraft.mode === "custom" && robotsDraft.customRawRules.trim()) {
      return `${robotsDraft.customRawRules.trim()}\n\nHost: ${siteUrl}\nSitemap: ${siteUrl}/sitemap.xml`;
    }
    const disallows = Array.from(
      new Set(["/admin", "/admin/", "/api/", ...(robotsDraft.disallowPaths || [])])
    );
    const lines = ["User-Agent: *", "Allow: /", ...disallows.map((d) => `Disallow: ${d}`)];
    for (const bot of robotsDraft.botRules || []) {
      lines.push("", `User-Agent: ${bot.userAgent}`);
      if (bot.allow) {
        lines.push("Allow: /", ...disallows.map((d) => `Disallow: ${d}`));
      } else {
        lines.push("Disallow: /");
      }
    }
    lines.push("", `Host: ${siteUrl}`, `Sitemap: ${siteUrl}/sitemap.xml`);
    return lines.join("\n");
  }, [robotsDraft, siteGlobal]);

  const handleSaveRobots = async () => {
    setSavingRobots(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: "robots_txt", value: robotsDraft }),
      });
      const data = (await res.json()) as {
        value?: RobotsTxtSettings;
        error?: string;
      };
      if (!res.ok || !data.value) {
        throw new Error(data.error || "Failed to save robots.txt.");
      }
      onRobotsUpdated(data.value);
      onNotify("success", "Robots.txt saved and updated live at /robots.txt.");
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Failed to save robots.txt."
      );
    } finally {
      setSavingRobots(false);
    }
  };

  const handleCreateRedirect = async () => {
    setAddingRedirect(true);
    try {
      const res = await fetch("/api/admin/redirects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourcePath: newSource,
          targetUrl: newTarget,
          statusCode: newCode,
          isActive: true,
          notes: newNotes,
        }),
      });
      const data = (await res.json()) as {
        redirect?: RedirectRule;
        chainWarning?: string;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || "Failed to create redirect.");
      }
      setNewSource("");
      setNewNotes("");
      await loadRedirects();
      onNotify(
        "success",
        data.chainWarning
          ? `Redirect created (Chain detected: ${data.chainWarning})`
          : `Redirect ${data.redirect?.sourcePath} → ${data.redirect?.targetUrl} active immediately.`
      );
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Failed to create redirect."
      );
    } finally {
      setAddingRedirect(false);
    }
  };

  const handleFlattenChain = async (ruleId?: string) => {
    try {
      const res = await fetch("/api/admin/redirects/flatten", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(ruleId ? { ruleId } : { all: true }),
      });
      const data = (await res.json()) as {
        flattened?: unknown[];
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || "Failed to flatten chains.");
      await loadRedirects();
      onNotify(
        "success",
        `Flattened ${data.flattened?.length ?? 0} redirect chain(s).`
      );
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Failed to flatten chains."
      );
    }
  };

  const handleDeleteRedirect = async (id: string) => {
    const res = await fetch(`/api/admin/redirects/${id}`, { method: "DELETE" });
    if (res.ok) {
      await loadRedirects();
      onNotify("success", "Redirect rule removed.");
    }
  };

  const handleCreate404Redirect = async () => {
    if (!redirectModalLog) return;
    try {
      const res = await fetch(
        `/api/admin/404-logs/${redirectModalLog.id}/redirect`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            targetUrl: modalTargetUrl,
            statusCode: modalCode,
          }),
        }
      );
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Failed to create redirect.");
      setRedirectModalLog(null);
      await Promise.all([loadRedirects(), load404s()]);
      onNotify(
        "success",
        `Created ${modalCode} redirect for ${redirectModalLog.path} → ${modalTargetUrl}.`
      );
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Unable to create redirect."
      );
    }
  };

  const handleToggleGlobalIndexing = async (discourage: boolean) => {
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          key: "indexing_switch",
          value: { discourageSearchEngines: discourage },
        }),
      });
      const data = (await res.json()) as {
        value?: SiteGlobalSettings;
        error?: string;
      };
      if (!res.ok || !data.value) {
        throw new Error(data.error || "Failed to update indexing switch.");
      }
      onSiteGlobalUpdated(data.value);
      onNotify(
        "success",
        discourage
          ? "Site-wide search engine indexing discouraged (noindex + Disallow: / active)."
          : "Site-wide search engine indexing restored."
      );
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Failed to update indexing."
      );
    }
  };

  const handleQuickPageSitemapUpdate = async (
    page: PageRecord,
    patch: Partial<PageRecord>
  ) => {
    const res = await fetch(`/api/admin/pages/${page.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const data = (await res.json()) as { page?: PageRecord; error?: string };
    if (res.ok && data.page) {
      onPageUpdated(data.page);
      onNotify("success", `Updated SEO indexing for ${data.page.slug}.`);
    } else {
      onNotify("error", data.error || "Update failed.");
    }
  };

  const handleQuickBlogIndexToggle = async (blog: BlogPost, index: boolean) => {
    const res = await fetch(`/api/admin/blogs/${blog.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        seo: { ...blog.seo, robotsIndex: index },
      }),
    });
    const data = (await res.json()) as { blog?: BlogPost; error?: string };
    if (res.ok && data.blog) {
      onBlogUpdated(data.blog);
      onNotify("success", `Updated robots indexing for /blogs/${blog.slug}.`);
    }
  };

  const publishedDestinations = useMemo(
    () => [
      ...pages
        .filter((p) => p.status === "published")
        .map((p) => ({ label: `[Page] ${p.title} (${p.slug})`, value: p.slug })),
      ...blogs
        .filter((b) => isBlogPubliclyLive(b))
        .map((b) => ({
          label: `[Blog] ${b.title} (/blogs/${b.slug})`,
          value: `/blogs/${b.slug}`,
        })),
    ],
    [pages, blogs]
  );

  const filtered404s = useMemo(() => {
    const q = search404.trim().toLowerCase();
    return logs404.filter((item) => {
      if (filter404 !== "all" && item.status !== filter404) return false;
      return !q || item.path.toLowerCase().includes(q);
    });
  }, [logs404, filter404, search404]);

  return (
    <div className="flex flex-col gap-6 pb-20">
      <div>
        <p className="font-label text-label-md uppercase tracking-wider text-light-primary">
          CRAWLABILITY &amp; ARCHITECTURE
        </p>
        <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
          Technical SEO
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant">
          Control Robots.txt, dynamic XML Sitemap, HTTP 301/302 Redirects (with
          loop &amp; chain detection), 404 Monitoring, and Search Engine
          Indexing.
        </p>
      </div>

      {/* 5 Technical SEO Tabs */}
      <div className="flex flex-wrap gap-1 border-b border-light-outline-variant">
        {[
          { id: "robots", label: "Robots.txt" },
          { id: "sitemap", label: "XML Sitemap" },
          {
            id: "redirects",
            label: `Redirects (${redirects.length})${analysis.chains.length > 0 ? ` · ${analysis.chains.length} Chain` : ""}`,
          },
          {
            id: "404",
            label: `404 Monitor (${logs404.filter((l) => l.status === "open").length} Open)`,
          },
          { id: "indexing", label: "Indexing Controls" },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as typeof tab)}
            className={`px-4 py-2.5 font-label text-label-md border-b-2 ${
              tab === item.id
                ? "border-light-primary text-light-primary"
                : "border-transparent text-light-on-surface-variant hover:text-light-on-surface"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* TAB 1: ROBOTS.TXT */}
      {tab === "robots" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-lg bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-headline text-headline-sm">
                Robots.txt Configuration
              </h2>
              <div className="flex items-center gap-2">
                <a
                  href="/robots.txt"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-label text-label-md text-light-primary hover:underline"
                >
                  Open /robots.txt →
                </a>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={!canWrite}
                onClick={() =>
                  setRobotsDraft({ ...robotsDraft, mode: "structured" })
                }
                className={`rounded px-3.5 py-1.5 font-label text-label-md ${
                  robotsDraft.mode === "structured"
                    ? "bg-light-primary text-light-on-primary"
                    : "border border-light-outline-variant"
                }`}
              >
                Structured Builder
              </button>
              <button
                type="button"
                disabled={!canWrite}
                onClick={() =>
                  setRobotsDraft({ ...robotsDraft, mode: "custom" })
                }
                className={`rounded px-3.5 py-1.5 font-label text-label-md ${
                  robotsDraft.mode === "custom"
                    ? "bg-light-primary text-light-on-primary"
                    : "border border-light-outline-variant"
                }`}
              >
                Custom Raw Rules
              </button>
            </div>

            {robotsDraft.mode === "structured" ? (
              <div className="flex flex-col gap-4">
                <div>
                  <label className="block font-label text-label-md mb-1">
                    Disallowed Paths (one per line — /admin and /api/ always
                    protected)
                  </label>
                  <textarea
                    rows={4}
                    disabled={!canWrite}
                    value={(robotsDraft.disallowPaths || []).join("\n")}
                    onChange={(e) =>
                      setRobotsDraft({
                        ...robotsDraft,
                        disallowPaths: e.target.value
                          .split("\n")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    className="w-full rounded border border-light-outline-variant px-3 py-2 font-mono text-body-sm"
                  />
                </div>

                <div>
                  <p className="font-label text-label-md mb-2">
                    Search &amp; AI Crawler Presets
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {(robotsDraft.botRules || []).map((bot, idx) => (
                      <label
                        key={bot.userAgent}
                        className="rounded border border-light-outline-variant px-3 py-2 flex items-center justify-between gap-2 bg-light-surface-container-low cursor-pointer"
                      >
                        <span className="font-mono text-label-md">
                          {bot.userAgent}
                        </span>
                        <input
                          type="checkbox"
                          disabled={!canWrite}
                          checked={bot.allow}
                          onChange={(e) =>
                            setRobotsDraft({
                              ...robotsDraft,
                              botRules: robotsDraft.botRules.map((b, i) =>
                                i === idx ? { ...b, allow: e.target.checked } : b
                              ),
                            })
                          }
                          className="rounded border-light-outline text-light-primary"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div>
                <label className="block font-label text-label-md mb-1">
                  Raw robots.txt Directives
                </label>
                <textarea
                  rows={12}
                  disabled={!canWrite}
                  value={robotsDraft.customRawRules}
                  onChange={(e) =>
                    setRobotsDraft({
                      ...robotsDraft,
                      customRawRules: e.target.value,
                    })
                  }
                  placeholder={`User-Agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/`}
                  className="w-full rounded border border-light-outline-variant px-3 py-2 font-mono text-body-sm"
                />
                {robotsDraft.customRawRules.includes("Allow: /admin") && (
                  <p className="mt-1 font-body text-body-sm text-light-error">
                    Warning: Allowing /admin in robots.txt exposes admin paths
                    to crawlers.
                  </p>
                )}
              </div>
            )}

            {canWrite && (
              <div className="pt-2">
                <button
                  type="button"
                  disabled={savingRobots}
                  onClick={() => void handleSaveRobots()}
                  className="rounded bg-light-primary hover:bg-light-primary-hover text-light-on-primary px-5 py-2.5 font-label text-label-md disabled:opacity-60"
                >
                  {savingRobots ? "Saving..." : "Save Robots.txt Live"}
                </button>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 rounded-lg bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-3">
            <p className="font-label text-label-md uppercase tracking-wider text-light-primary">
              LIVE OUTPUT PREVIEW
            </p>
            <pre className="flex-1 rounded bg-light-surface-container-low border border-light-outline-variant p-4 font-mono text-label-sm overflow-x-auto text-light-on-surface">
              {robotsPreview}
            </pre>
          </div>
        </div>
      )}

      {/* TAB 2: XML SITEMAP */}
      {tab === "sitemap" && (
        <div className="flex flex-col gap-4">
          <div className="rounded-lg bg-light-surface border border-light-outline-variant p-4 flex flex-wrap items-center justify-between gap-3">
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Dynamic XML sitemap automatically excludes Draft, Scheduled
              (future), Unpublished, and <code className="font-mono">noindex</code>{" "}
              URLs.
            </p>
            <a
              href="/sitemap.xml"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded border border-light-primary text-light-primary hover:bg-light-primary-container px-3.5 py-2 font-label text-label-md"
            >
              Preview Live /sitemap.xml →
            </a>
          </div>

          <div className="rounded-lg bg-light-surface border border-light-outline-variant overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-light-surface-container-low border-b border-light-outline-variant font-label text-label-sm uppercase text-light-on-surface-variant">
                  <th className="py-3 px-4">URL</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Sitemap Status</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Include</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {pages.map((p) => {
                  let reason = "";
                  if (siteGlobal.discourageSearchEngines)
                    reason = "Site-wide noindex";
                  else if (p.status !== "published") reason = `Status: ${p.status}`;
                  else if (!p.seo.robotsIndex) reason = "Noindex";
                  else if (!p.sitemapInclude) reason = "Manually Excluded";

                  return (
                    <tr key={p.id}>
                      <td className="py-3 px-4 font-mono text-label-sm">
                        {p.slug}
                      </td>
                      <td className="py-3 px-4 font-label text-label-sm capitalize">
                        {p.status}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-label text-label-sm ${
                            !reason
                              ? "bg-light-primary-container text-light-on-primary-container"
                              : "bg-light-surface-container text-light-on-surface-variant"
                          }`}
                        >
                          {reason ? `Excluded (${reason})` : "Included"}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <input
                          type="number"
                          min={0.1}
                          max={1.0}
                          step={0.1}
                          disabled={!canWrite}
                          defaultValue={p.sitemapPriority}
                          onBlur={(e) =>
                            void handleQuickPageSitemapUpdate(p, {
                              sitemapPriority: Number(e.target.value),
                            })
                          }
                          className="w-20 rounded border border-light-outline-variant px-2 py-1 font-mono text-label-sm"
                        />
                      </td>
                      <td className="py-3 px-4">
                        <input
                          type="checkbox"
                          disabled={!canWrite}
                          checked={p.sitemapInclude}
                          onChange={(e) =>
                            void handleQuickPageSitemapUpdate(p, {
                              sitemapInclude: e.target.checked,
                            })
                          }
                          className="rounded border-light-outline text-light-primary"
                        />
                      </td>
                    </tr>
                  );
                })}
                {blogs.map((b) => {
                  const live = isBlogPubliclyLive(b);
                  let reason = "";
                  if (siteGlobal.discourageSearchEngines)
                    reason = "Site-wide noindex";
                  else if (!live) reason = `Status: ${b.status}`;
                  else if (!b.seo.robotsIndex) reason = "Noindex";
                  return (
                    <tr key={b.id}>
                      <td className="py-3 px-4 font-mono text-label-sm">
                        /blogs/{b.slug}
                      </td>
                      <td className="py-3 px-4 font-label text-label-sm capitalize">
                        {b.status}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-label text-label-sm ${
                            !reason
                              ? "bg-light-primary-container text-light-on-primary-container"
                              : "bg-light-surface-container text-light-on-surface-variant"
                          }`}
                        >
                          {reason ? `Excluded (${reason})` : "Included"}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-label-sm text-light-on-surface-variant">
                        0.8
                      </td>
                      <td className="py-3 px-4 font-body text-body-sm text-light-on-surface-variant">
                        Auto
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: REDIRECT MANAGER */}
      {tab === "redirects" && (
        <div className="flex flex-col gap-5">
          {analysis.chains.length > 0 && (
            <div className="rounded-lg bg-amber-50 border border-amber-300 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="font-body text-body-sm text-amber-950">
                <strong>
                  {analysis.chains.length} Redirect Chain(s) Detected:
                </strong>{" "}
                Multi-hop redirects waste crawl budget. Flatten them directly to
                their final destination.
              </div>
              {canWrite && (
                <button
                  type="button"
                  onClick={() => void handleFlattenChain()}
                  className="rounded bg-light-primary text-light-on-primary px-4 py-2 font-label text-label-md"
                >
                  Detect &amp; Fix All Chains
                </button>
              )}
            </div>
          )}

          {canWrite && (
            <div className="rounded-lg bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-3">
              <h2 className="font-headline text-headline-sm">
                Add 301 / 302 Redirect Rule
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                <input
                  type="text"
                  value={newSource}
                  onChange={(e) => setNewSource(e.target.value)}
                  placeholder="/old-url-path"
                  className="md:col-span-4 rounded border border-light-outline-variant px-3 py-2 font-mono text-body-sm"
                />
                <input
                  type="text"
                  value={newTarget}
                  onChange={(e) => setNewTarget(e.target.value)}
                  placeholder="/new-destination or https://..."
                  className="md:col-span-4 rounded border border-light-outline-variant px-3 py-2 font-mono text-body-sm"
                />
                <select
                  value={newCode}
                  onChange={(e) =>
                    setNewCode(Number(e.target.value) === 302 ? 302 : 301)
                  }
                  className="md:col-span-2 rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
                >
                  <option value={301}>301 Permanent</option>
                  <option value={302}>302 Temporary</option>
                </select>
                <button
                  type="button"
                  disabled={addingRedirect || !newSource.trim() || !newTarget.trim()}
                  onClick={() => void handleCreateRedirect()}
                  className="md:col-span-2 rounded bg-light-primary hover:bg-light-primary-hover text-light-on-primary px-4 py-2 font-label text-label-md disabled:opacity-50"
                >
                  {addingRedirect ? "Adding..." : "Add Rule"}
                </button>
              </div>
              <input
                type="text"
                value={newNotes}
                onChange={(e) => setNewNotes(e.target.value)}
                placeholder="Optional notes (e.g. Campaign migration or slug rename)"
                className="rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
              />
            </div>
          )}

          <div className="rounded-lg bg-light-surface border border-light-outline-variant overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-light-surface-container-low border-b border-light-outline-variant font-label text-label-sm uppercase text-light-on-surface-variant">
                  <th className="py-3 px-4">Source Path</th>
                  <th className="py-3 px-4">Target URL</th>
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Hits</th>
                  <th className="py-3 px-4">Health</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {redirects.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-8 text-center font-body text-body-sm text-light-on-surface-variant"
                    >
                      No redirects configured yet.
                    </td>
                  </tr>
                ) : (
                  redirects.map((rule) => {
                    const chain = analysis.chains.find(
                      (c) => c.ruleId === rule.id
                    );
                    const conflict = analysis.conflicts.find(
                      (c) => c.ruleId === rule.id
                    );
                    return (
                      <tr key={rule.id}>
                        <td className="py-3 px-4 font-mono text-label-sm text-light-on-surface">
                          {rule.sourcePath}
                        </td>
                        <td className="py-3 px-4 font-mono text-label-sm text-light-primary">
                          {rule.targetUrl}
                        </td>
                        <td className="py-3 px-4 font-mono text-label-sm">
                          {rule.statusCode}
                        </td>
                        <td className="py-3 px-4 font-mono text-label-sm tabular-nums">
                          {rule.hits}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex flex-wrap gap-1">
                            {chain && (
                              <span
                                title={chain.chain.join(" → ")}
                                className="rounded-full bg-amber-100 text-amber-900 px-2.5 py-0.5 font-label text-label-sm"
                              >
                                Chain ({chain.chain.join(" → ")})
                              </span>
                            )}
                            {conflict && (
                              <span className="rounded-full bg-light-error-container text-light-error px-2.5 py-0.5 font-label text-label-sm">
                                Conflicts with {conflict.conflictingEntity}
                              </span>
                            )}
                            {!chain && !conflict && (
                              <span className="rounded-full bg-light-primary-container text-light-on-primary-container px-2.5 py-0.5 font-label text-label-sm">
                                Healthy
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex justify-end gap-1.5">
                            {chain && canWrite && (
                              <button
                                type="button"
                                onClick={() => void handleFlattenChain(rule.id)}
                                className="rounded border border-light-primary text-light-primary px-2.5 py-1 font-label text-label-sm"
                              >
                                Flatten Chain
                              </button>
                            )}
                            {canWrite && (
                              <button
                                type="button"
                                onClick={() => void handleDeleteRedirect(rule.id)}
                                className="rounded border border-light-outline-variant px-2.5 py-1 font-label text-label-sm text-light-error hover:bg-light-error-container"
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: 404 MONITOR */}
      {tab === "404" && (
        <div className="flex flex-col gap-4">
          <div className="rounded-lg bg-light-surface border border-light-outline-variant p-4 flex flex-wrap items-center gap-3">
            <input
              type="search"
              value={search404}
              onChange={(e) => setSearch404(e.target.value)}
              placeholder="Search captured 404 paths..."
              className="flex-1 min-w-[200px] rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
            />
            <select
              value={filter404}
              onChange={(e) =>
                setFilter404(e.target.value as typeof filter404)
              }
              className="rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
            >
              <option value="all">All Statuses</option>
              <option value="open">Open</option>
              <option value="redirected">Redirected</option>
              <option value="ignored">Ignored</option>
            </select>
          </div>

          <div className="rounded-lg bg-light-surface border border-light-outline-variant overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-light-surface-container-low border-b border-light-outline-variant font-label text-label-sm uppercase text-light-on-surface-variant">
                  <th className="py-3 px-4">404 Path</th>
                  <th className="py-3 px-4">Hits</th>
                  <th className="py-3 px-4">Last Seen</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {filtered404s.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-8 text-center font-body text-body-sm text-light-on-surface-variant"
                    >
                      No 404 URLs captured matching this filter.
                    </td>
                  </tr>
                ) : (
                  filtered404s.map((log) => (
                    <tr key={log.id}>
                      <td className="py-3 px-4 font-mono text-label-sm text-light-on-surface">
                        {log.path}
                      </td>
                      <td className="py-3 px-4 font-mono text-label-sm tabular-nums">
                        {log.hitCount}
                      </td>
                      <td className="py-3 px-4 font-mono text-label-sm text-light-on-surface-variant">
                        {new Date(log.lastSeenAt).toLocaleString("en-IN")}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-label text-label-sm capitalize ${
                            log.status === "redirected"
                              ? "bg-light-primary-container text-light-on-primary-container"
                              : log.status === "open"
                                ? "bg-light-error-container text-light-on-error-container"
                                : "bg-light-surface-container text-light-on-surface-variant"
                          }`}
                        >
                          {log.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {canWrite && (
                          <div className="flex justify-end gap-1.5">
                            {log.status !== "redirected" && (
                              <button
                                type="button"
                                onClick={() => {
                                  setRedirectModalLog(log);
                                  setModalTargetUrl("/");
                                  setModalCode(301);
                                }}
                                className="rounded bg-light-primary text-light-on-primary px-3 py-1 font-label text-label-sm"
                              >
                                Create Redirect
                              </button>
                            )}
                            {log.status === "open" && (
                              <button
                                type="button"
                                onClick={async () => {
                                  await fetch(`/api/admin/404-logs/${log.id}`, {
                                    method: "PATCH",
                                    headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({ status: "ignored" }),
                                  });
                                  await load404s();
                                }}
                                className="rounded border border-light-outline-variant px-2.5 py-1 font-label text-label-sm"
                              >
                                Ignore
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={async () => {
                                await fetch(`/api/admin/404-logs/${log.id}`, {
                                  method: "DELETE",
                                });
                                await load404s();
                              }}
                              className="rounded border border-light-outline-variant px-2.5 py-1 font-label text-label-sm text-light-error"
                            >
                              Delete
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: INDEXING CONTROLS */}
      {tab === "indexing" && (
        <div className="flex flex-col gap-5">
          <div
            className={`rounded-lg border p-5 flex flex-wrap items-center justify-between gap-4 ${
              siteGlobal.discourageSearchEngines
                ? "bg-light-error-container border-light-error text-light-on-error-container"
                : "bg-light-surface border-light-outline-variant"
            }`}
          >
            <div>
              <h2 className="font-headline text-headline-sm">
                Global Search Engine Indexing Switch
              </h2>
              <p className="font-body text-body-sm mt-1">
                {siteGlobal.discourageSearchEngines
                  ? "WARNING: Search engines are currently blocked site-wide (noindex + Disallow: /)."
                  : "Public pages are indexable according to their individual robots directives."}
              </p>
            </div>
            {canWrite && (
              <button
                type="button"
                onClick={() =>
                  void handleToggleGlobalIndexing(
                    !siteGlobal.discourageSearchEngines
                  )
                }
                className={`rounded px-4 py-2 font-label text-label-md ${
                  siteGlobal.discourageSearchEngines
                    ? "bg-light-primary text-light-on-primary"
                    : "bg-light-error text-light-on-error"
                }`}
              >
                {siteGlobal.discourageSearchEngines
                  ? "Re-Enable Site Indexing"
                  : "Discourage Search Engines (Staging Mode)"}
              </button>
            )}
          </div>

          <div className="rounded-lg bg-light-surface border border-light-outline-variant overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-light-surface-container-low border-b border-light-outline-variant font-label text-label-sm uppercase text-light-on-surface-variant">
                  <th className="py-3 px-4">Entity &amp; Path</th>
                  <th className="py-3 px-4">Indexable</th>
                  <th className="py-3 px-4">Follow Links</th>
                  <th className="py-3 px-4">Canonical</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {pages.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 px-4 font-mono text-label-sm">
                      {p.slug}
                    </td>
                    <td className="py-3 px-4">
                      <input
                        type="checkbox"
                        disabled={!canWrite}
                        checked={p.seo.robotsIndex}
                        onChange={(e) =>
                          void handleQuickPageSitemapUpdate(p, {
                            seo: { ...p.seo, robotsIndex: e.target.checked },
                          })
                        }
                        className="rounded border-light-outline text-light-primary"
                      />
                    </td>
                    <td className="py-3 px-4">
                      <input
                        type="checkbox"
                        disabled={!canWrite}
                        checked={p.seo.robotsFollow}
                        onChange={(e) =>
                          void handleQuickPageSitemapUpdate(p, {
                            seo: { ...p.seo, robotsFollow: e.target.checked },
                          })
                        }
                        className="rounded border-light-outline text-light-primary"
                      />
                    </td>
                    <td className="py-3 px-4 font-mono text-label-sm text-light-on-surface-variant">
                      {p.seo.autoCanonical !== false
                        ? "Auto self-canonical"
                        : p.seo.canonicalUrl || "Custom"}
                    </td>
                  </tr>
                ))}
                {blogs.map((b) => (
                  <tr key={b.id}>
                    <td className="py-3 px-4 font-mono text-label-sm">
                      /blogs/{b.slug}
                    </td>
                    <td className="py-3 px-4">
                      <input
                        type="checkbox"
                        disabled={!canWrite}
                        checked={b.seo.robotsIndex}
                        onChange={(e) =>
                          void handleQuickBlogIndexToggle(b, e.target.checked)
                        }
                        className="rounded border-light-outline text-light-primary"
                      />
                    </td>
                    <td className="py-3 px-4 font-mono text-label-sm">
                      {b.seo.robotsFollow ? "follow" : "nofollow"}
                    </td>
                    <td className="py-3 px-4 font-mono text-label-sm text-light-on-surface-variant">
                      {b.seo.autoCanonical !== false
                        ? "Auto self-canonical"
                        : b.seo.canonicalUrl || "Custom"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 1-Click 404 Redirect Modal */}
      {redirectModalLog && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-light-on-surface/50 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg rounded-lg bg-light-surface border border-light-outline-variant p-6 flex flex-col gap-4">
            <h2 className="font-headline text-headline-sm">
              Create Redirect for 404 Path
            </h2>
            <div>
              <label className="block font-label text-label-md mb-1">
                Source 404 Path
              </label>
              <input
                type="text"
                disabled
                value={redirectModalLog.path}
                className="w-full rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 font-mono text-body-sm"
              />
            </div>
            <div>
              <label className="block font-label text-label-md mb-1">
                Pick Existing Destination Page / Blog
              </label>
              <select
                value={modalTargetUrl}
                onChange={(e) => setModalTargetUrl(e.target.value)}
                className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
              >
                {publishedDestinations.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-label text-label-md mb-1">
                Or Enter Custom Target URL
              </label>
              <input
                type="text"
                value={modalTargetUrl}
                onChange={(e) => setModalTargetUrl(e.target.value)}
                className="w-full rounded border border-light-outline-variant px-3 py-2 font-mono text-body-sm"
              />
            </div>
            <div>
              <label className="block font-label text-label-md mb-1">
                Redirect Status Code
              </label>
              <select
                value={modalCode}
                onChange={(e) =>
                  setModalCode(Number(e.target.value) === 302 ? 302 : 301)
                }
                className="w-full rounded border border-light-outline-variant px-3 py-2 font-body text-body-sm"
              >
                <option value={301}>301 Permanent (Recommended)</option>
                <option value={302}>302 Temporary</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-light-outline-variant">
              <button
                type="button"
                onClick={() => setRedirectModalLog(null)}
                className="rounded border border-light-outline-variant px-4 py-2 font-label text-label-md"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleCreate404Redirect()}
                className="rounded bg-light-primary text-light-on-primary px-4 py-2 font-label text-label-md"
              >
                Create Redirect &amp; Resolve 404
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
