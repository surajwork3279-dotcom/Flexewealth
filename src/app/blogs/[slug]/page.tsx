import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BlogArticleView } from "@/components/BlogArticleView";
import { JsonLdScripts } from "@/components/seo/JsonLdScripts";
import { getAdminSession } from "@/lib/auth";
import {
  getBlogBySlugUncached,
  getPublishedBlogs,
  isBlogPubliclyLive,
} from "@/lib/db/blogs";
import { getAllSettingsUncached } from "@/lib/db/settings";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { resolveRenderedBlogSchemas } from "@/lib/seo/schema-validator";

export const dynamic = "force-dynamic";

interface BlogPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ preview?: string }>;
}

export async function generateMetadata({
  params,
  searchParams,
}: BlogPageProps): Promise<Metadata> {
  const { slug } = await params;
  const sp = await searchParams;
  const [post, settings] = await Promise.all([
    getBlogBySlugUncached(slug),
    getAllSettingsUncached(),
  ]);

  if (!post) {
    return {
      title: "Article Not Found — Flexewealth Journal",
      robots: { index: false, follow: false },
    };
  }

  const live = isBlogPubliclyLive(post);
  const isPreview = sp?.preview === "1" || !live;

  return buildPageMetadata({
    title: post.seo?.metaTitle || post.metaTitle || `${post.title} — Flexewealth Journal`,
    description: post.seo?.metaDescription || post.metaDescription || post.excerpt,
    slug: `/blogs/${post.slug}`,
    seo: {
      ...post.seo,
      ogType: "article",
      ogImage: post.seo?.ogImage || post.coverImage,
      ogImageAlt: post.seo?.ogImageAlt || post.featuredImageAlt || post.title,
    },
    globalSettings: settings.site_global,
    trackingSettings: settings.tracking,
    isPreview,
    publishedTime: post.publishedAt || post.publishDate,
    modifiedTime: post.updatedAt,
    authors: [post.author],
    tags: post.tags,
  });
}

export default async function BlogArticlePage({
  params,
  searchParams,
}: BlogPageProps) {
  const { slug } = await params;
  const sp = await searchParams;
  const [post, settings] = await Promise.all([
    getBlogBySlugUncached(slug),
    getAllSettingsUncached(),
  ]);

  if (!post) {
    notFound();
  }

  const live = isBlogPubliclyLive(post);
  let isPreviewMode = false;

  if (!live) {
    if (sp?.preview === "1") {
      const session = await getAdminSession();
      if (!session) {
        notFound();
      }
      isPreviewMode = true;
    } else {
      notFound();
    }
  } else if (sp?.preview === "1") {
    const session = await getAdminSession();
    if (session) isPreviewMode = true;
  }

  const allPublished = await getPublishedBlogs();
  const relatedPosts = allPublished.filter((p) => p.slug !== post.slug);
  const schemas = resolveRenderedBlogSchemas(post, settings.site_global.siteUrl);

  return (
    <main className="flex-1 bg-light-surface">
      <JsonLdScripts schemas={schemas} />
      {isPreviewMode && (
        <div className="bg-light-primary-container border-b border-light-primary text-light-on-primary-container">
          <div className="max-w-7xl mx-auto px-5 md:px-page-margin py-2.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-label text-label-md">
              <span
                className="material-symbols-outlined text-[18px] text-light-primary"
                aria-hidden="true"
              >
                visibility
              </span>
              <span>
                Article Preview Mode ({post.status.toUpperCase()})
                {post.scheduledAt && post.status === "scheduled"
                  ? ` · Scheduled for ${new Date(post.scheduledAt).toLocaleString("en-IN")}`
                  : ""}{" "}
                — `noindex, nofollow` active.
              </span>
            </div>
            <Link
              href="/admin"
              className="font-label text-label-md text-light-primary hover:underline"
            >
              Return to Admin Console →
            </Link>
          </div>
        </div>
      )}
      <BlogArticleView post={post} relatedPosts={relatedPosts} />
    </main>
  );
}
