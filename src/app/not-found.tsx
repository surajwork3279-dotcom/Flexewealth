import { headers } from "next/headers";
import Link from "next/link";
import { record404Hit } from "@/lib/db/not-found";

export const dynamic = "force-dynamic";

export default async function NotFoundPage() {
  try {
    const hdrs = await headers();
    const path = hdrs.get("x-pathname") || "";
    const referrer = hdrs.get("x-referer") || hdrs.get("referer") || "";
    const userAgent = hdrs.get("x-user-agent") || hdrs.get("user-agent") || "";
    if (path && !path.startsWith("/admin")) {
      await record404Hit({ path, referrer, userAgent });
    }
  } catch {
    // Do not block rendering 404 page if DB logging fails
  }

  return (
    <main className="flex-1 bg-light-surface py-section-sm lg:py-section-lg flex items-center">
      <div className="max-w-3xl mx-auto px-5 md:px-page-margin text-center flex flex-col items-center gap-6">
        <span className="inline-flex items-center px-3 py-1 rounded-full bg-light-primary-container text-light-on-primary-container font-mono text-label-md">
          404 · PAGE NOT FOUND
        </span>
        <h1 className="font-headline text-display-lg-mobile md:text-headline-lg text-light-on-surface text-balance">
          This Page Could Not Be Located.
        </h1>
        <p className="font-body text-body-lg text-light-on-surface-variant text-pretty max-w-xl">
          The page you requested may have been moved, renamed, or unpublished.
          Explore our portfolio management services, asset classes, or journal
          below.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 rounded bg-light-primary hover:bg-light-primary-hover text-light-on-primary px-6 py-3 min-h-11 font-label text-label-lg transition-colors duration-state-change"
          >
            <span
              className="material-symbols-outlined text-[18px]"
              aria-hidden="true"
            >
              home
            </span>
            <span>Return to Home</span>
          </Link>
          <Link
            href="/blogs"
            className="inline-flex items-center justify-center gap-2 rounded bg-light-surface hover:bg-light-primary-container text-light-primary border border-light-primary px-6 py-3 min-h-11 font-label text-label-lg transition-colors duration-state-change"
          >
            <span>Explore Flexewealth Journal</span>
          </Link>
          <Link
            href="/about"
            className="inline-flex items-center justify-center gap-2 rounded bg-light-surface hover:border-light-primary hover:text-light-primary text-light-on-surface border border-light-outline-variant px-5 py-3 min-h-11 font-label text-label-lg transition-colors duration-state-change"
          >
            <span>About Flexewealth</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
