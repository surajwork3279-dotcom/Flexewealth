import { NextResponse } from "next/server";
import type { RevisionEntityType } from "@/lib/cms/types";
import { listRevisions } from "@/lib/db/revisions";
import { requireCapability } from "@/lib/rbac";

export async function GET(request: Request) {
  const auth = await requireCapability("revisions.view");
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const entityType = searchParams.get("entityType") as RevisionEntityType | null;
  const entityId = searchParams.get("entityId") || undefined;
  const limit = Math.min(200, Number(searchParams.get("limit") || 100));

  const revisions = await listRevisions({
    entityType: entityType || undefined,
    entityId,
    limit,
  });
  return NextResponse.json({ revisions });
}
