import { NextResponse } from "next/server";
import { incrementRedirectHit } from "@/lib/db/redirects";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    if (request.headers.get("x-internal-redirect-hit") !== "1") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const body = (await request.json()) as { id?: string };
    if (body.id) {
      await incrementRedirectHit(String(body.id));
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
