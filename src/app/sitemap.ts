import type { MetadataRoute } from "next";
import { getPublishedBlogs } from "@/lib/db/blogs";
import { listAllPagesUncached } from "@/lib/db/pages";
import { getAllSettingsUncached } from "@/lib/db/settings";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [settings, pages, publishedBlogs] = await Promise.all([
    getAllSettingsUncached(),
    listAllPagesUncached(),
    getPublishedBlogs(),
  ]);

  if (settings.site_global.discourageSearchEngines) {
    return [];
  }

  const siteUrl = (
    settings.site_global.siteUrl ||
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    "https://flexewealth.com"
  ).replace(/\/+$/, "");
  const now = new Date();

  const pageEntries: MetadataRoute.Sitemap = pages
    .filter(
      (page) =>
        page.status === "published" &&
        page.sitemapInclude !== false &&
        page.seo?.robotsIndex !== false
    )
    .map((page) => ({
      url: page.slug === "/" ? `${siteUrl}/` : `${siteUrl}${page.slug}`,
      lastModified: page.updatedAt ? new Date(page.updatedAt) : now,
      changeFrequency: page.sitemapChangefreq || "weekly",
      priority: Number(page.sitemapPriority ?? 0.8),
    }));

  const blogEntries: MetadataRoute.Sitemap = publishedBlogs
    .filter((post) => post.seo?.robotsIndex !== false)
    .map((post) => ({
      url: `${siteUrl}/blogs/${post.slug}`,
      lastModified: post.updatedAt ? new Date(post.updatedAt) : now,
      changeFrequency: "monthly",
      priority: 0.8,
    }));

  return [...pageEntries, ...blogEntries];
}
