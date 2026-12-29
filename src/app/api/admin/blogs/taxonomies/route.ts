import { NextResponse } from "next/server";
import { appendAuditLog } from "@/lib/db/audit";
import {
  createBlogTaxonomy,
  deleteBlogTaxonomy,
  listBlogTaxonomies,
} from "@/lib/db/blogs";
import { requireAuth, requireCapability } from "@/lib/rbac";

export async function GET() {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const taxonomies = await listBlogTaxonomies();
  return NextResponse.json({ taxonomies });
}

export async function POST(request: Request) {
  const auth = await requireCapability("blogs.write");
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as {
      kind?: "category" | "tag";
      name?: string;
      description?: string;
    };
    const taxonomy = await createBlogTaxonomy({
      kind: body.kind === "tag" ? "tag" : "category",
      name: String(body.name ?? ""),
      description: body.description,
    });
    await appendAuditLog({
      userId: auth.session.userId,
      username: auth.session.username,
      role: auth.session.role,
      action: "taxonomy.create",
      entityType: "blog_taxonomy",
      entityId: taxonomy.id,
      details: { kind: taxonomy.kind, name: taxonomy.name },
    });
    return NextResponse.json({ taxonomy }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to create taxonomy.";
    return NextResponse.json(
      { error: message },
      { status: message.includes("already exists") || message.includes("required") ? 400 : 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const auth = await requireCapability("blogs.write");
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Taxonomy id is required." }, { status: 400 });
  }
  await deleteBlogTaxonomy(id);
  await appendAuditLog({
    userId: auth.session.userId,
    username: auth.session.username,
    role: auth.session.role,
    action: "taxonomy.delete",
    entityType: "blog_taxonomy",
    entityId: id,
  });
  return NextResponse.json({ ok: true });
}
