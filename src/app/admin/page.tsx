import type { Metadata } from "next";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";
import { AdminLoginView } from "@/components/admin/AdminLoginView";
import { getAdminSession } from "@/lib/auth";
import { getStorageMode, listAllBlogsUncached } from "@/lib/blogs/storage";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Console — Flexewealth Blogs Management",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const session = await getAdminSession();

  if (!session) {
    return <AdminLoginView />;
  }

  const blogs = await listAllBlogsUncached();
  const storageMode = getStorageMode();

  return (
    <AdminDashboardClient
      initialBlogs={blogs}
      username={session.username}
      storageMode={storageMode}
    />
  );
}
