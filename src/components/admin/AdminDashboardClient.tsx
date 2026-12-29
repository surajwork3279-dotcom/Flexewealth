"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { FlexewealthLogo } from "@/components/FlexewealthLogo";
import type {
  BlogPost,
  BlogTaxonomy,
  CmsSettingsBundle,
  MediaAsset,
  PageRecord,
} from "@/lib/cms/types";
import { type CmsCapability, ROLE_LABELS } from "@/lib/rbac-types";
import { BackupsRevisionsPanel } from "./BackupsRevisionsPanel";
import { BlogsManagerPanel } from "./BlogsManagerPanel";
import { MediaLibraryPanel } from "./MediaLibraryPanel";
import { OfferingsManagerPanel } from "./OfferingsManagerPanel";
import { PageBuilderPanel } from "./PageBuilderPanel";
import { PageManagementPanel } from "./PageManagementPanel";
import { SchemaManagementPanel } from "./SchemaManagementPanel";
import { SeoManagementPanel } from "./SeoManagementPanel";
import { TechnicalSeoPanel } from "./TechnicalSeoPanel";
import { TrackingIntegrationsPanel } from "./TrackingIntegrationsPanel";
import { UsersPermissionsPanel } from "./UsersPermissionsPanel";
import { WebsiteSettingsPanel } from "./WebsiteSettingsPanel";
import type { AdminSectionId, AdminShellProps } from "./admin-types";

interface ToastMessage {
  id: number;
  type: "success" | "error";
  text: string;
}

interface SidebarItem {
  id: AdminSectionId;
  label: string;
  icon: string;
  requiredCap?: CmsCapability;
}

const SIDEBAR_ITEMS: SidebarItem[] = [
  { id: "pages", label: "Page Management", icon: "web", requiredCap: "pages.view" },
  { id: "builder", label: "Page Builder", icon: "dashboard_customize", requiredCap: "pages.view" },
  { id: "offerings", label: "Services & Asset Classes", icon: "account_balance", requiredCap: "pages.view" },
  { id: "seo", label: "SEO Management", icon: "search_insights", requiredCap: "seo.basic_write" },
  { id: "schema", label: "Schema Management", icon: "data_object", requiredCap: "schema.view" },
  { id: "technical-seo", label: "Technical SEO", icon: "tune", requiredCap: "technical_seo.view" },
  { id: "blogs", label: "Blog Management", icon: "article", requiredCap: "blogs.write" },
  { id: "media", label: "Media Library", icon: "photo_library", requiredCap: "media.write" },
  { id: "tracking", label: "Tracking & Integrations", icon: "analytics", requiredCap: "tracking.view" },
  { id: "settings", label: "Website Settings", icon: "settings", requiredCap: "settings.view" },
  { id: "users", label: "Users & Permissions", icon: "admin_panel_settings", requiredCap: "users.manage" },
  { id: "backups", label: "Backup & Revisions", icon: "history", requiredCap: "revisions.view" },
];

export function AdminDashboardClient({
  user,
  storageMode,
  initialPages,
  initialBlogs,
  initialTaxonomies,
  initialMedia,
  initialSettings,
}: AdminShellProps) {
  const router = useRouter();
  const capSet = useMemo(() => new Set(user.capabilities), [user.capabilities]);
  const hasCap = useCallback((cap: CmsCapability) => capSet.has(cap), [capSet]);

  const visibleNavItems = useMemo(
    () =>
      SIDEBAR_ITEMS.filter(
        (item) => !item.requiredCap || capSet.has(item.requiredCap)
      ),
    [capSet]
  );

  const [activeSection, setActiveSection] = useState<AdminSectionId>("pages");
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [pages, setPages] = useState<PageRecord[]>(initialPages);
  const [blogs, setBlogs] = useState<BlogPost[]>(initialBlogs);
  const [taxonomies, setTaxonomies] =
    useState<BlogTaxonomy[]>(initialTaxonomies);
  const [mediaAssets, setMediaAssets] = useState<MediaAsset[]>(initialMedia);
  const [settings, setSettings] = useState<CmsSettingsBundle>(initialSettings);
  const [builderPageId, setBuilderPageId] = useState<string>(
    initialPages[0]?.id ?? ""
  );

  const [loggingOut, setLoggingOut] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((type: "success" | "error", text: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const refreshAllState = useCallback(async () => {
    const [pRes, bRes, mRes, sRes] = await Promise.all([
      fetch("/api/admin/pages"),
      fetch("/api/admin/blogs"),
      fetch("/api/admin/media"),
      fetch("/api/admin/settings"),
    ]);
    if (pRes.ok) {
      const d = (await pRes.json()) as { pages?: PageRecord[] };
      if (d.pages) setPages(d.pages);
    }
    if (bRes.ok) {
      const d = (await bRes.json()) as {
        blogs?: BlogPost[];
        taxonomies?: BlogTaxonomy[];
      };
      if (d.blogs) setBlogs(d.blogs);
      if (d.taxonomies) setTaxonomies(d.taxonomies);
    }
    if (mRes.ok) {
      const d = (await mRes.json()) as { assets?: MediaAsset[] };
      if (d.assets) setMediaAssets(d.assets);
    }
    if (sRes.ok) {
      const d = (await sRes.json()) as { settings?: CmsSettingsBundle };
      if (d.settings) setSettings(d.settings);
    }
  }, []);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/admin/logout", { method: "POST" });
      router.refresh();
    } catch {
      notify("error", "Unable to sign out right now.");
      setLoggingOut(false);
    }
  };

  const siteUrl = settings.site_global.siteUrl || "https://flexewealth.com";

  return (
    <div className="min-h-screen bg-light-surface-container-low flex flex-col">
      {/* Loud Staging / Noindex Banner if Global Discourage Search Engines is ON */}
      {settings.site_global.discourageSearchEngines && (
        <div className="bg-light-error text-light-on-error px-5 py-2 text-center font-label text-label-md">
          WARNING: Search Engine Indexing is currently DISABLED site-wide
          (`noindex` + `Disallow: /`). Re-enable in Technical SEO → Indexing
          Controls when ready for search traffic.
        </div>
      )}

      {/* Top Executive Admin Bar */}
      <header className="sticky top-0 z-40 bg-light-surface border-b border-light-outline-variant h-16 px-4 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Toggle Admin Navigation"
            onClick={() => setMobileSidebarOpen((v) => !v)}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded border border-light-outline-variant bg-light-surface text-light-on-surface hover:border-light-primary"
          >
            <span className="material-symbols-outlined text-[20px]">
              {mobileSidebarOpen ? "close" : "menu"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection("pages")}
            className="flex items-center gap-2.5 text-left"
          >
            <FlexewealthLogo className="h-8 w-auto shrink-0" />
            <span className="flex flex-col">
              <span className="font-headline text-title-md font-semibold tracking-tight leading-none text-light-on-surface">
                FLEXEWEALTH
              </span>
              <span className="hidden sm:block font-label text-label-sm text-light-on-surface-variant tracking-wider uppercase leading-tight mt-0.5">
                ENTERPRISE CMS &amp; SEO
              </span>
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3">
          <span className="hidden md:inline-flex items-center gap-1.5 rounded-full bg-light-surface-container-low border border-light-outline-variant px-3 py-1 font-mono text-label-sm text-light-on-surface-variant">
            <span className="material-symbols-outlined text-[14px] text-light-primary">
              database
            </span>
            <span>{storageMode === "postgresql" ? "PostgreSQL" : "Local JSON"}</span>
          </span>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-light-primary-container text-light-on-primary-container px-3 py-1 font-label text-label-sm">
            <span>{user.username}</span>
            <span>·</span>
            <span>{ROLE_LABELS[user.role]}</span>
          </span>

          <Link
            href="/"
            target="_blank"
            className="hidden sm:inline-flex items-center gap-1 rounded border border-light-outline-variant bg-light-surface px-3 py-1.5 font-label text-label-sm text-light-on-surface hover:border-light-primary hover:text-light-primary"
          >
            <span className="material-symbols-outlined text-[15px]">
              open_in_new
            </span>
            <span>Live Site</span>
          </Link>

          <button
            type="button"
            disabled={loggingOut}
            onClick={() => void handleLogout()}
            className="inline-flex items-center gap-1 rounded border border-light-outline-variant bg-light-surface px-3 py-1.5 font-label text-label-sm text-light-on-surface hover:border-light-error hover:text-light-error"
          >
            <span className="material-symbols-outlined text-[15px]">logout</span>
            <span className="hidden sm:inline">
              {loggingOut ? "Signing out..." : "Logout"}
            </span>
          </button>
        </div>
      </header>

      {/* Main Split Shell: Persistent Sidebar + Content Workspace */}
      <div className="flex-1 flex relative">
        {/* Desktop Persistent Left Sidebar + Mobile Collapsible Drawer */}
        <aside
          aria-label="Admin CMS Navigation"
          className={`${
            mobileSidebarOpen
              ? "fixed inset-y-16 left-0 z-30 flex shadow-ambient"
              : "hidden"
          } lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] lg:flex w-64 shrink-0 flex-col bg-light-surface border-r border-light-outline-variant overflow-y-auto`}
        >
          <nav className="p-3 flex flex-col gap-1">
            {visibleNavItems.map((item) => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveSection(item.id);
                    setMobileSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 rounded px-3 py-2.5 text-left font-label text-label-md transition-colors duration-state-change ${
                    active
                      ? "bg-light-primary-container text-light-on-primary-container"
                      : "text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface"
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-[20px] ${
                      active ? "text-light-primary" : "text-light-outline"
                    }`}
                    aria-hidden="true"
                  >
                    {item.icon}
                  </span>
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Active Module Workspace */}
        <main className="flex-1 min-w-0 p-5 sm:p-8 max-w-6xl w-full mx-auto">
          {activeSection === "pages" && (
            <PageManagementPanel
              pages={pages}
              onPagesChanged={setPages}
              onOpenInBuilder={(pageId) => {
                setBuilderPageId(pageId);
                setActiveSection("builder");
              }}
              canWriteContent={hasCap("pages.content_write")}
              canDeletePages={hasCap("pages.delete")}
              canEditAdvancedSeo={hasCap("seo.advanced_write")}
              canEditSchema={hasCap("schema.write")}
              canEditCustomCode={hasCap("custom_code.write")}
              canRestoreRevisions={
                hasCap("revisions.restore_content") ||
                hasCap("revisions.restore_seo")
              }
              siteUrl={siteUrl}
              mediaAssets={mediaAssets}
              onMediaAssetsChanged={setMediaAssets}
              globalTestimonials={settings.global_testimonials}
              globalFaqs={settings.global_faqs}
              onNotify={notify}
            />
          )}

          {activeSection === "builder" && (
            <PageBuilderPanel
              pages={pages}
              selectedPageId={builderPageId}
              onSelectPageId={setBuilderPageId}
              onPageUpdated={(updated) =>
                setPages((prev) =>
                  prev.map((p) => (p.id === updated.id ? updated : p))
                )
              }
              canEdit={hasCap("builder.write")}
              mediaAssets={mediaAssets}
              onMediaAssetsChanged={setMediaAssets}
              globalTestimonials={settings.global_testimonials}
              globalFaqs={settings.global_faqs}
              onNotify={notify}
            />
          )}

          {activeSection === "offerings" && (
            <OfferingsManagerPanel
              offerings={settings.offerings_catalog}
              onOfferingsChanged={(next) =>
                setSettings((prev) => ({ ...prev, offerings_catalog: next }))
              }
              canWriteContent={hasCap("offerings.content_write")}
              canWriteSeo={hasCap("offerings.seo_write")}
              mediaAssets={mediaAssets}
              onMediaAssetsChanged={setMediaAssets}
              onNotify={notify}
            />
          )}

          {activeSection === "seo" && (
            <SeoManagementPanel
              pages={pages}
              blogs={blogs}
              onPageUpdated={(updated) =>
                setPages((prev) =>
                  prev.map((p) => (p.id === updated.id ? updated : p))
                )
              }
              onBlogUpdated={(updated) =>
                setBlogs((prev) =>
                  prev.map((b) => (b.id === updated.id ? updated : b))
                )
              }
              canEditAdvancedSeo={hasCap("seo.advanced_write")}
              canEditCustomCode={hasCap("custom_code.write")}
              siteUrl={siteUrl}
              mediaAssets={mediaAssets}
              onMediaAssetsChanged={setMediaAssets}
              onNotify={notify}
            />
          )}

          {activeSection === "schema" && (
            <SchemaManagementPanel
              pages={pages}
              blogs={blogs}
              onPageUpdated={(updated) =>
                setPages((prev) =>
                  prev.map((p) => (p.id === updated.id ? updated : p))
                )
              }
              onBlogUpdated={(updated) =>
                setBlogs((prev) =>
                  prev.map((b) => (b.id === updated.id ? updated : b))
                )
              }
              canEdit={hasCap("schema.write")}
              siteUrl={siteUrl}
              onNotify={notify}
            />
          )}

          {activeSection === "technical-seo" && (
            <TechnicalSeoPanel
              pages={pages}
              blogs={blogs}
              onPageUpdated={(updated) =>
                setPages((prev) =>
                  prev.map((p) => (p.id === updated.id ? updated : p))
                )
              }
              onBlogUpdated={(updated) =>
                setBlogs((prev) =>
                  prev.map((b) => (b.id === updated.id ? updated : b))
                )
              }
              robotsSettings={settings.robots_txt}
              siteGlobal={settings.site_global}
              onRobotsUpdated={(next) =>
                setSettings((prev) => ({ ...prev, robots_txt: next }))
              }
              onSiteGlobalUpdated={(next) =>
                setSettings((prev) => ({ ...prev, site_global: next }))
              }
              canWrite={hasCap("technical_seo.write")}
              onNotify={notify}
            />
          )}

          {activeSection === "blogs" && (
            <BlogsManagerPanel
              blogs={blogs}
              taxonomies={taxonomies}
              onBlogsChanged={setBlogs}
              onTaxonomiesChanged={setTaxonomies}
              mediaAssets={mediaAssets}
              onMediaAssetsChanged={setMediaAssets}
              siteUrl={siteUrl}
              canEditAdvancedSeo={hasCap("seo.advanced_write")}
              canEditSchema={hasCap("schema.write")}
              canEditCustomCode={hasCap("custom_code.write")}
              canRestoreRevisions={
                hasCap("revisions.restore_content") ||
                hasCap("revisions.restore_seo")
              }
              onNotify={notify}
            />
          )}

          {activeSection === "media" && (
            <MediaLibraryPanel
              assets={mediaAssets}
              onAssetsChanged={setMediaAssets}
              canForceDelete={hasCap("media.force_delete")}
              onNotify={notify}
            />
          )}

          {activeSection === "tracking" && (
            <TrackingIntegrationsPanel
              tracking={settings.tracking}
              onTrackingUpdated={(next) =>
                setSettings((prev) => ({ ...prev, tracking: next }))
              }
              canWriteIds={hasCap("tracking.ids_write")}
              canWriteCustomScripts={hasCap("tracking.custom_scripts_write")}
              currentUsername={user.username}
              onNotify={notify}
            />
          )}

          {activeSection === "settings" && (
            <WebsiteSettingsPanel
              settings={settings}
              onSettingsUpdated={setSettings}
              canWriteGlobal={hasCap("settings.global_write")}
              canWriteContent={hasCap("settings.content_write")}
              canViewInquiries={hasCap("inquiries.view")}
              mediaAssets={mediaAssets}
              onMediaAssetsChanged={setMediaAssets}
              onNotify={notify}
            />
          )}

          {activeSection === "users" && hasCap("users.manage") && (
            <UsersPermissionsPanel
              currentUserId={user.userId}
              onNotify={notify}
            />
          )}

          {activeSection === "backups" && (
            <BackupsRevisionsPanel
              canManageBackups={hasCap("backups.manage")}
              canRestoreRevisions={
                hasCap("revisions.restore_content") ||
                hasCap("revisions.restore_seo")
              }
              onDataRestored={() => void refreshAllState()}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      {/* Global Toast Notifications */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed top-20 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`pointer-events-auto rounded-md border px-4 py-3 shadow-ambient flex items-start gap-2.5 ${
                toast.type === "success"
                  ? "bg-light-surface border-light-primary text-light-on-surface"
                  : "bg-light-error-container border-light-error text-light-on-error-container"
              }`}
            >
              <span
                className={`material-symbols-outlined text-[18px] shrink-0 mt-0.5 ${
                  toast.type === "success"
                    ? "text-light-primary"
                    : "text-light-error"
                }`}
              >
                {toast.type === "success" ? "check_circle" : "error"}
              </span>
              <p className="font-body text-body-sm flex-1">{toast.text}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
