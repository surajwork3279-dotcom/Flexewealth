import { NextResponse } from "next/server";
import { listAuditLogs } from "@/lib/db/audit";
import { requireCapability } from "@/lib/rbac";

export async function GET() {
  const auth = await requireCapability("users.manage");
  if (!auth.ok) return auth.response;

  const logs = await listAuditLogs(200);
  return NextResponse.json({ logs });
}
