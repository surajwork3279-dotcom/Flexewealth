import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getStorageMode } from "@/lib/blogs/storage";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json(
      { authenticated: false },
      { status: 200 }
    );
  }
  return NextResponse.json({
    authenticated: true,
    username: session.username,
    storageMode: getStorageMode(),
  });
}
