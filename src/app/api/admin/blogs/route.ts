import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import {
  createBlogPost,
  getStorageMode,
  listAllBlogsUncached,
} from "@/lib/blogs/storage";
import type { BlogPostInput } from "@/lib/blogs/types";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const blogs = await listAllBlogsUncached();
    return NextResponse.json({
      blogs,
      storageMode: getStorageMode(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to load blog posts.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Partial<BlogPostInput>;
    const blog = await createBlogPost(body);
    return NextResponse.json({ blog }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to create blog post.";
    const status =
      message.includes("already exists") || message.includes("required") || message.includes("only contain")
        ? 400
        : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
