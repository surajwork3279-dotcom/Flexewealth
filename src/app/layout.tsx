import type { Metadata } from "next";
import { headers } from "next/headers";
import {
  Instrument_Sans,
  Red_Hat_Text,
  Source_Code_Pro,
} from "next/font/google";
import "./globals.css";
import { SiteChrome } from "@/components/SiteChrome";
import {
  CustomFooterTags,
  CustomHeadTags,
} from "@/components/seo/CustomHeadTags";
import {
  TrackingBodyEndScripts,
  TrackingBodyStartScripts,
  TrackingHeadScripts,
} from "@/components/seo/TrackingScripts";
import { getBlogBySlugUncached } from "@/lib/db/blogs";
import { getPageBySlugUncached } from "@/lib/db/pages";
import { getAllSettingsUncached } from "@/lib/db/settings";
import { buildPageMetadata } from "@/lib/seo/metadata";

const redHatText = Red_Hat_Text({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-red-hat-text",
  display: "swap",
});

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-instrument-sans",
  display: "swap",
});

const sourceCodePro = Source_Code_Pro({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-source-code-pro",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getAllSettingsUncached();
  return buildPageMetadata({
    title:
      "Flexewealth — Real Estate Portfolio Management | Gurugram & Delhi NCR",
    description: settings.site_global.defaultMetaDescription,
    slug: "/",
    globalSettings: settings.site_global,
    trackingSettings: settings.tracking,
  });
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [hdrs, settings] = await Promise.all([
    headers(),
    getAllSettingsUncached(),
  ]);

  const rawPathname = hdrs.get("x-pathname") || "/";
  const isAdminRoute =
    rawPathname === "/admin" || rawPathname.startsWith("/admin/");

  // Resolve per-page or per-blog custom head/footer snippets for SSR on public routes ONLY
  const headSnippets: Array<{ id: string; code: string }> = [];
  const footerSnippets: Array<{ id: string; code: string }> = [];

  if (!isAdminRoute) {
    if (settings.site_global.customGlobalHead?.trim()) {
      headSnippets.push({
        id: "global-head",
        code: settings.site_global.customGlobalHead,
      });
    }
    if (settings.site_global.customGlobalFooter?.trim()) {
      footerSnippets.push({
        id: "global-footer",
        code: settings.site_global.customGlobalFooter,
      });
    }

    try {
      const normalizedPath =
        rawPathname.length > 1 ? rawPathname.replace(/\/+$/, "") : "/";
      if (
        normalizedPath.startsWith("/blogs/") ||
        normalizedPath.startsWith("/journal/")
      ) {
        const blogSlug = normalizedPath.split("/")[2];
        if (blogSlug) {
          const blog = await getBlogBySlugUncached(blogSlug);
          if (blog?.customHead?.trim()) {
            headSnippets.push({
              id: `blog-head-${blog.id}`,
              code: blog.customHead,
            });
          }
          if (blog?.customFooter?.trim()) {
            footerSnippets.push({
              id: `blog-footer-${blog.id}`,
              code: blog.customFooter,
            });
          }
        }
      } else {
        const page = await getPageBySlugUncached(normalizedPath);
        if (page?.customHead?.trim()) {
          headSnippets.push({
            id: `page-head-${page.id}`,
            code: page.customHead,
          });
        }
        if (page?.customFooter?.trim()) {
          footerSnippets.push({
            id: `page-footer-${page.id}`,
            code: page.customFooter,
          });
        }
      }
    } catch {
      // Non-fatal fallback
    }
  }

  return (
    <html
      lang="en"
      className={`scroll-smooth ${redHatText.variable} ${instrumentSans.variable} ${sourceCodePro.variable}`}
    >
      <head>
        {rawPathname === "/" && (
          <>
            <link
              rel="preload"
              as="image"
              type="image/webp"
              href="/images/hero-mobile-cover.webp"
              media="(max-width: 767px)"
              fetchPriority="high"
            />
            <link
              rel="preload"
              as="image"
              type="image/webp"
              href="/images/hero-desktop-cover.webp"
              media="(min-width: 768px)"
              fetchPriority="high"
            />
          </>
        )}
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
          rel="stylesheet"
        />
        {!isAdminRoute && (
          <>
            <TrackingHeadScripts tracking={settings.tracking} />
            <CustomHeadTags snippets={headSnippets} />
          </>
        )}
      </head>
      <body className="bg-light-surface text-light-on-surface font-body antialiased min-h-screen flex flex-col selection:bg-light-primary-container selection:text-light-on-primary-container">
        {!isAdminRoute && (
          <TrackingBodyStartScripts tracking={settings.tracking} />
        )}
        <SiteChrome
          siteGlobal={settings.site_global}
          navigation={settings.navigation}
        >
          {children}
        </SiteChrome>
        {!isAdminRoute && (
          <>
            <TrackingBodyEndScripts tracking={settings.tracking} />
            <CustomFooterTags snippets={footerSnippets} />
          </>
        )}
      </body>
    </html>
  );
}
