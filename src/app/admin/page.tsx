import type { Metadata } from "next";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";
import { AdminLoginView } from "@/components/admin/AdminLoginView";
import { getAdminSession } from "@/lib/auth";
import {
  listAllBlogsUncached,
  listBlogTaxonomies,
} from "@/lib/db/blogs";
import { listMediaAssets } from "@/lib/db/media";
import { listAllPagesUncached } from "@/lib/db/pages";
import { getStorageMode } from "@/lib/db/pool";
import { getAllSettingsUncached } from "@/lib/db/settings";
import { getCapabilitiesForRole } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Control Center — Flexewealth CMS & SEO Platform",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const session = await getAdminSession();

  if (!session) {
    return <AdminLoginView />;
  }

  const [pages, blogs, taxonomies, media, settings] = await Promise.all([
    listAllPagesUncached(),
    listAllBlogsUncached(),
    listBlogTaxonomies(),
    listMediaAssets(),
    getAllSettingsUncached(),
  ]);

  return (
    <AdminDashboardClient
      user={{
        userId: session.userId,
        username: session.username,
        email: session.email,
        fullName: session.fullName,
        role: session.role,
        capabilities: getCapabilitiesForRole(session.role),
      }}
      storageMode={getStorageMode()}
      initialPages={pages}
      initialBlogs={blogs}
      initialTaxonomies={taxonomies}
      initialMedia={media}
      initialSettings={settings}
    />
  );
}
