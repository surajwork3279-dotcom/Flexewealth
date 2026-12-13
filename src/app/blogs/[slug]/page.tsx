import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlogArticleView } from "@/components/BlogArticleView";
import {
  getPublishedBlogBySlug,
  getPublishedBlogs,
} from "@/lib/blogs/storage";

export const dynamicParams = true;

interface BlogPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const posts = await getPublishedBlogs();
  return posts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: BlogPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedBlogBySlug(slug);
  if (!post) {
    return { title: "Article Not Found — Flexewealth Journal" };
  }
  return {
    title: post.metaTitle || `${post.title} — Flexewealth Journal`,
    description: post.metaDescription || post.excerpt,
  };
}

export default async function BlogArticlePage({ params }: BlogPageProps) {
  const { slug } = await params;
  const post = await getPublishedBlogBySlug(slug);

  if (!post) {
    notFound();
  }

  const allPublished = await getPublishedBlogs();
  const relatedPosts = allPublished.filter((p) => p.slug !== post.slug);

  return (
    <main className="flex-1 bg-light-surface">
      <BlogArticleView post={post} relatedPosts={relatedPosts} />
    </main>
  );
}
