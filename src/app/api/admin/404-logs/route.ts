import { NextResponse } from "next/server";
import { list404Logs } from "@/lib/db/not-found";
import { requireCapability } from "@/lib/rbac";

export async function GET() {
  const auth = await requireCapability("technical_seo.view");
  if (!auth.ok) return auth.response;

  const logs = await list404Logs();
  return NextResponse.json({ logs });
}
