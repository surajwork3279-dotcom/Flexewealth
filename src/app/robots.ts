import type { MetadataRoute } from "next";
import { getAllSettingsUncached } from "@/lib/db/settings";

export const dynamic = "force-dynamic";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const settings = await getAllSettingsUncached();
  const siteUrl = (
    settings.site_global.siteUrl ||
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    "https://flexewealth.com"
  ).replace(/\/+$/, "");

  // Global indexing kill-switch
  if (settings.site_global.discourageSearchEngines) {
    return {
      rules: [{ userAgent: "*", disallow: "/" }],
    };
  }

  const cfg = settings.robots_txt;

  // Custom raw robots rules parser (structured into MetadataRoute.Robots)
  if (cfg.mode === "custom" && cfg.customRawRules.trim()) {
    const parsedRules: Array<{
      userAgent: string;
      allow?: string[];
      disallow?: string[];
    }> = [];
    let current: {
      userAgent: string;
      allow: string[];
      disallow: string[];
    } | null = null;

    for (const rawLine of cfg.customRawRules.split(/\r?\n/)) {
      const line = rawLine.split("#")[0].trim();
      if (!line) continue;
      const idx = line.indexOf(":");
      if (idx === -1) continue;
      const key = line.slice(0, idx).trim().toLowerCase();
      const val = line.slice(idx + 1).trim();
      if (key === "user-agent") {
        if (current) parsedRules.push(current);
        current = { userAgent: val || "*", allow: [], disallow: [] };
      } else if (key === "allow" && current) {
        current.allow.push(val);
      } else if (key === "disallow" && current) {
        current.disallow.push(val);
      }
    }
    if (current) parsedRules.push(current);

    if (parsedRules.length > 0) {
      return {
        rules: parsedRules.map((r) => ({
          userAgent: r.userAgent,
          ...(r.allow && r.allow.length > 0 ? { allow: r.allow } : {}),
          ...(r.disallow && r.disallow.length > 0
            ? { disallow: r.disallow }
            : {}),
        })),
        sitemap: `${siteUrl}/sitemap.xml`,
        host: siteUrl,
      };
    }
  }

  const disallowPaths = Array.from(
    new Set(["/admin", "/admin/", "/api/", ...(cfg.disallowPaths || [])])
  );

  const botRules = (cfg.botRules || []).map((bot) =>
    bot.allow
      ? {
          userAgent: bot.userAgent,
          allow: "/",
          disallow: disallowPaths,
        }
      : {
          userAgent: bot.userAgent,
          disallow: "/",
        }
  );

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: disallowPaths,
      },
      ...botRules,
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
