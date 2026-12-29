import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";

interface ActiveRedirectItem {
  id: string;
  sourcePath: string;
  targetUrl: string;
  statusCode: 301 | 302;
}

const BYPASS_PREFIXES = [
  "/_next",
  "/api",
  "/admin",
  "/uploads",
  "/images",
  "/favicon.ico",
  "/icon.svg",
  "/robots.txt",
  "/sitemap.xml",
  "/llms.txt",
];

function normalizePath(pathname: string): string {
  const cleaned = pathname.replace(/\/+/g, "/");
  return cleaned.length > 1 ? cleaned.replace(/\/+$/, "") : "/";
}

function getInternalBaseUrl(request: NextRequest): string {
  const port = process.env.PORT || "3000";
  // Prefer local loopback inside Node/Coolify container to avoid Cloudflare hairpin latency
  if (
    request.nextUrl.hostname !== "localhost" &&
    request.nextUrl.hostname !== "127.0.0.1"
  ) {
    return `http://127.0.0.1:${port}`;
  }
  return request.nextUrl.origin;
}

interface EdgeRuntimeConfig {
  redirects: ActiveRedirectItem[];
  discourageSearchEngines: boolean;
}

async function fetchEdgeConfig(
  request: NextRequest
): Promise<EdgeRuntimeConfig> {
  const internalBase = getInternalBaseUrl(request);
  const candidates =
    internalBase === request.nextUrl.origin
      ? [internalBase]
      : [internalBase, request.nextUrl.origin];

  for (const base of candidates) {
    try {
      const res = await fetch(`${base}/api/internal/redirects`, {
        cache: "no-store",
        headers: { "x-internal-lookup": "1" },
      });
      if (res.ok) {
        const data = (await res.json()) as {
          redirects?: ActiveRedirectItem[];
          discourageSearchEngines?: boolean;
        };
        return {
          redirects: Array.isArray(data.redirects) ? data.redirects : [],
          discourageSearchEngines: Boolean(data.discourageSearchEngines),
        };
      }
    } catch {
      // Fall back to next candidate
    }
  }
  return { redirects: [], discourageSearchEngines: true };
}

export async function middleware(request: NextRequest, event: NextFetchEvent) {
  const pathname = request.nextUrl.pathname;
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", pathname);
  if (request.headers.get("referer")) {
    requestHeaders.set("x-referer", request.headers.get("referer") || "");
  }
  if (request.headers.get("user-agent")) {
    requestHeaders.set("x-user-agent", request.headers.get("user-agent") || "");
  }

  // Skip redirect lookups for admin, API, Next internals, and static files
  const shouldBypass =
    BYPASS_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    ) || /\.(?:png|jpg|jpeg|webp|avif|gif|svg|ico|css|js|map|woff2?)$/i.test(pathname);

  let discourageSearchEngines = false;

  if (!shouldBypass && (request.method === "GET" || request.method === "HEAD")) {
    const normalized = normalizePath(pathname);
    const edgeConfig = await fetchEdgeConfig(request);
    discourageSearchEngines = edgeConfig.discourageSearchEngines;
    const match = edgeConfig.redirects.find(
      (r) => normalizePath(r.sourcePath) === normalized
    );

    if (match) {
      const target = /^https?:\/\//i.test(match.targetUrl)
        ? match.targetUrl
        : new URL(match.targetUrl, request.url);

      // Fire-and-forget redirect hit increment
      const internalBase = getInternalBaseUrl(request);
      event.waitUntil(
        fetch(`${internalBase}/api/internal/redirects/hit`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-internal-redirect-hit": "1",
          },
          body: JSON.stringify({ id: match.id }),
        }).catch(() => undefined)
      );

      const response = NextResponse.redirect(
        target,
        match.statusCode === 302 ? 302 : 301
      );
      response.headers.set("Cache-Control", "no-store");
      if (discourageSearchEngines) {
        response.headers.set(
          "X-Robots-Tag",
          "noindex, nofollow, noarchive, nosnippet"
        );
      }
      return response;
    }
  } else if (pathname === "/llms.txt") {
    const edgeConfig = await fetchEdgeConfig(request);
    discourageSearchEngines = edgeConfig.discourageSearchEngines;
  }

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  if (discourageSearchEngines) {
    response.headers.set(
      "X-Robots-Tag",
      "noindex, nofollow, noarchive, nosnippet"
    );
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
