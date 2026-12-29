import { NextResponse } from "next/server";
import type { SchemaEntity } from "@/lib/cms/types";
import { requireCapability } from "@/lib/rbac";
import { validatePageSchemas } from "@/lib/seo/schema-validator";

export async function POST(request: Request) {
  const auth = await requireCapability("schema.view");
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as { schemas?: SchemaEntity[] };
    const report = validatePageSchemas(
      Array.isArray(body.schemas) ? body.schemas : []
    );
    return NextResponse.json({ report });
  } catch {
    return NextResponse.json(
      { error: "Unable to validate schema payload." },
      { status: 400 }
    );
  }
}
