import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import {
  deleteBlogPost,
  getBlogByIdUncached,
  updateBlogPost,
} from "@/lib/blogs/storage";
import type { BlogPostInput } from "@/lib/blogs/types";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const blog = await getBlogByIdUncached(id);
  if (!blog) {
    return NextResponse.json({ error: "Blog post not found." }, { status: 404 });
  }
  return NextResponse.json({ blog });
}

async function handleUpdate(request: Request, context: RouteContext) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  try {
    const body = (await request.json()) as Partial<BlogPostInput>;
    const blog = await updateBlogPost(id, body);
    return NextResponse.json({ blog });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to update blog post.";
    const status = message.includes("not found")
      ? 404
      : message.includes("already uses") ||
          message.includes("required") ||
          message.includes("only contain")
        ? 400
        : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function PUT(request: Request, context: RouteContext) {
  return handleUpdate(request, context);
}

export async function PATCH(request: Request, context: RouteContext) {
  return handleUpdate(request, context);
}

export async function DELETE(_request: Request, context: RouteContext) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  try {
    const result = await deleteBlogPost(id);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to delete blog post.";
    const status = message.includes("not found") ? 404 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
