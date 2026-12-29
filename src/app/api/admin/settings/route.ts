import { NextResponse } from "next/server";
import type {
  CmsSettingsBundle,
  SettingsKey,
  SiteGlobalSettings,
  TrackingSettings,
} from "@/lib/cms/types";
import { appendAuditLog } from "@/lib/db/audit";
import { createRevision } from "@/lib/db/revisions";
import {
  getAllSettingsUncached,
  getSettingUncached,
  updateSetting,
} from "@/lib/db/settings";
import { hasCapability, requireAuth } from "@/lib/rbac";
import {
  validateAndParseCustomSnippet,
  validateTrackingSettings,
} from "@/lib/seo/html-validator";

export async function GET() {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const settings = await getAllSettingsUncached();
  return NextResponse.json({ settings });
}

export async function PUT(request: Request) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const role = auth.session.role;

  try {
    const body = (await request.json()) as {
      key?: SettingsKey | "indexing_switch";
      value?: unknown;
    };
    const key = body.key;
    if (!key) {
      return NextResponse.json(
        { error: "Settings key is required." },
        { status: 400 }
      );
    }

    // Special scoped endpoint key allowing SEO Manager + Admin to toggle global indexing switch cleanly
    if (key === "indexing_switch") {
      if (!hasCapability(role, "technical_seo.write")) {
        return NextResponse.json(
          { error: "Forbidden: requires Admin or SEO Manager role." },
          { status: 403 }
        );
      }
      const current = await getSettingUncached("site_global");
      const next: SiteGlobalSettings = {
        ...current,
        discourageSearchEngines: Boolean(
          (body.value as { discourageSearchEngines?: boolean })
            ?.discourageSearchEngines
        ),
      };
      await updateSetting("site_global", next, auth.session.username);
      await createRevision({
        entityType: "settings",
        entityId: "site_global",
        snapshot: next as unknown as Record<string, unknown>,
        changeSummary: `Global indexing switch set to ${next.discourageSearchEngines ? "Discourage Search Engines (noindex)" : "Indexable"}`,
        createdBy: auth.session.username,
        createdByRole: role,
      });
      await appendAuditLog({
        userId: auth.session.userId,
        username: auth.session.username,
        role,
        action: "settings.indexing_switch",
        entityType: "settings",
        entityId: "site_global",
        details: { discourageSearchEngines: next.discourageSearchEngines },
      });
      return NextResponse.json({ key: "site_global", value: next });
    }

    // Strict RBAC by settings key
    if (key === "robots_txt") {
      if (!hasCapability(role, "technical_seo.write")) {
        return NextResponse.json(
          {
            error:
              "Forbidden: only Admin or SEO Manager can edit Robots.txt settings.",
          },
          { status: 403 }
        );
      }
    } else if (key === "tracking") {
      if (!hasCapability(role, "tracking.ids_write")) {
        return NextResponse.json(
          {
            error:
              "Forbidden: only Admin or SEO Manager can configure Tracking & Integrations.",
          },
          { status: 403 }
        );
      }
      const incoming = body.value as TrackingSettings;
      const current = await getSettingUncached("tracking");
      const changingCustomTags =
        JSON.stringify(incoming.customTags || []) !==
        JSON.stringify(current.customTags || []);
      if (
        changingCustomTags &&
        !hasCapability(role, "tracking.custom_scripts_write")
      ) {
        return NextResponse.json(
          {
            error:
              "Forbidden: only Admin can add, edit, or delete raw Custom Tracking Scripts.",
          },
          { status: 403 }
        );
      }
      const check = validateTrackingSettings(incoming);
      if (!check.valid) {
        return NextResponse.json(
          { error: check.errors.join(" "), warnings: check.warnings },
          { status: 400 }
        );
      }
    } else if (key === "site_global" || key === "navigation") {
      if (!hasCapability(role, "settings.global_write")) {
        return NextResponse.json(
          {
            error: `Forbidden: only Admin can modify "${key}" settings.`,
          },
          { status: 403 }
        );
      }
      if (key === "site_global") {
        const incoming = body.value as SiteGlobalSettings;
        if (incoming.customGlobalHead?.trim()) {
          const headVal = validateAndParseCustomSnippet(
            incoming.customGlobalHead,
            "head"
          );
          if (!headVal.valid) {
            return NextResponse.json(
              { error: headVal.errors.join(" ") },
              { status: 400 }
            );
          }
        }
        if (incoming.customGlobalFooter?.trim()) {
          const footVal = validateAndParseCustomSnippet(
            incoming.customGlobalFooter,
            "footer"
          );
          if (!footVal.valid) {
            return NextResponse.json(
              { error: footVal.errors.join(" ") },
              { status: 400 }
            );
          }
        }
      }
    } else if (key === "global_testimonials" || key === "global_faqs") {
      if (!hasCapability(role, "settings.content_write")) {
        return NextResponse.json(
          {
            error: `Forbidden: only Admin or Editor can modify "${key}".`,
          },
          { status: 403 }
        );
      }
    } else if (key === "offerings_catalog") {
      if (!hasCapability(role, "offerings.content_write")) {
        return NextResponse.json(
          { error: "Forbidden: insufficient permissions." },
          { status: 403 }
        );
      }
    } else {
      return NextResponse.json(
        { error: `Unknown settings key "${String(key)}".` },
        { status: 400 }
      );
    }

    const updated = await updateSetting(
      key,
      body.value as CmsSettingsBundle[typeof key],
      auth.session.username
    );

    await createRevision({
      entityType: "settings",
      entityId: key,
      snapshot: { key, value: updated } as Record<string, unknown>,
      changeSummary: `Updated website setting "${key}"`,
      createdBy: auth.session.username,
      createdByRole: role,
    });

    await appendAuditLog({
      userId: auth.session.userId,
      username: auth.session.username,
      role,
      action: "settings.update",
      entityType: "settings",
      entityId: key,
    });

    return NextResponse.json({ key, value: updated });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to save settings.",
      },
      { status: 500 }
    );
  }
}
