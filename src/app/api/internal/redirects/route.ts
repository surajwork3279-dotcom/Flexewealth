import { NextResponse } from "next/server";
import { listActiveRedirects } from "@/lib/db/redirects";
import { getAllSettingsUncached } from "@/lib/db/settings";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [redirects, settings] = await Promise.all([
      listActiveRedirects(),
      getAllSettingsUncached(),
    ]);
    return NextResponse.json(
      {
        redirects,
        discourageSearchEngines: Boolean(
          settings.site_global.discourageSearchEngines
        ),
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch {
    return NextResponse.json(
      { redirects: [], discourageSearchEngines: true },
      {
        status: 200,
        headers: { "Cache-Control": "no-store, max-age=0" },
      }
    );
  }
}
