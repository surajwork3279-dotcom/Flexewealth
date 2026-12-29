import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getStorageMode } from "@/lib/db/pool";
import { getCapabilitiesForRole } from "@/lib/rbac";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 200 });
  }
  return NextResponse.json({
    authenticated: true,
    user: {
      id: session.userId,
      username: session.username,
      email: session.email,
      fullName: session.fullName,
      role: session.role,
    },
    username: session.username,
    role: session.role,
    capabilities: getCapabilitiesForRole(session.role),
    storageMode: getStorageMode(),
  });
}
