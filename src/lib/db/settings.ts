import { revalidatePath, revalidateTag, unstable_cache } from "next/cache";
import type { CmsSettingsBundle, SettingsKey } from "@/lib/cms/types";
import { withLocalCmsMutation } from "./local-store";
import { getPool, getStorageMode, isProductionBuildPhase } from "./pool";
import { ensureCmsSchema, loadLocalCmsData } from "./schema";
import { getDefaultSettingsBundle } from "./seed-defaults";

export const SETTINGS_CACHE_TAG = "cms-settings";

export async function getAllSettingsUncached(): Promise<CmsSettingsBundle> {
  const defaults = getDefaultSettingsBundle();

  if (getStorageMode() === "postgresql") {
    try {
      await ensureCmsSchema();
      const pool = getPool();
      const { rows } = await pool.query<{ key: string; value: unknown }>(
        "SELECT key, value FROM flexwealth_settings"
      );
      const merged = { ...defaults } as Record<string, unknown>;
      for (const row of rows) {
        if (row.key in defaults && row.value !== null && row.value !== undefined) {
          const defVal = defaults[row.key as SettingsKey];
          if (
            typeof defVal === "object" &&
            !Array.isArray(defVal) &&
            typeof row.value === "object" &&
            !Array.isArray(row.value)
          ) {
            merged[row.key] = { ...defVal, ...(row.value as Record<string, unknown>) };
          } else {
            merged[row.key] = row.value;
          }
        }
      }
      return merged as unknown as CmsSettingsBundle;
    } catch (err) {
      if (isProductionBuildPhase()) {
        return defaults;
      }
      throw err;
    }
  }

  const data = await loadLocalCmsData();
  return {
    site_global: { ...defaults.site_global, ...data.settings.site_global },
    navigation: { ...defaults.navigation, ...data.settings.navigation },
    robots_txt: { ...defaults.robots_txt, ...data.settings.robots_txt },
    tracking: { ...defaults.tracking, ...data.settings.tracking },
    global_testimonials:
      data.settings.global_testimonials ?? defaults.global_testimonials,
    global_faqs: data.settings.global_faqs ?? defaults.global_faqs,
    offerings_catalog: {
      ...defaults.offerings_catalog,
      ...(data.settings.offerings_catalog || {}),
    },
  };
}

export const getCachedSettings = unstable_cache(
  async () => getAllSettingsUncached(),
  ["flexwealth-cms-settings"],
  { tags: [SETTINGS_CACHE_TAG] }
);

export async function getSetting<K extends SettingsKey>(
  key: K
): Promise<CmsSettingsBundle[K]> {
  const bundle = await getCachedSettings();
  return bundle[key];
}

export async function getSettingUncached<K extends SettingsKey>(
  key: K
): Promise<CmsSettingsBundle[K]> {
  const bundle = await getAllSettingsUncached();
  return bundle[key];
}

export function revalidateSettingsRoutes(): void {
  revalidateTag(SETTINGS_CACHE_TAG);
  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/about");
  revalidatePath("/blogs");
  revalidatePath("/careers");
  revalidatePath("/robots.txt");
  revalidatePath("/sitemap.xml");
}

export async function updateSetting<K extends SettingsKey>(
  key: K,
  value: CmsSettingsBundle[K],
  updatedBy: string
): Promise<CmsSettingsBundle[K]> {
  const now = new Date().toISOString();

  if (getStorageMode() === "postgresql") {
    await ensureCmsSchema();
    const pool = getPool();
    await pool.query(
      `
      INSERT INTO flexwealth_settings (key, value, updated_by, updated_at)
      VALUES ($1, $2::jsonb, $3, $4)
      ON CONFLICT (key) DO UPDATE
      SET value = EXCLUDED.value, updated_by = EXCLUDED.updated_by, updated_at = EXCLUDED.updated_at
      `,
      [key, JSON.stringify(value), updatedBy, now]
    );
  } else {
    await withLocalCmsMutation(loadLocalCmsData, (draft) => {
      draft.settings[key] = value;
    });
  }

  revalidateSettingsRoutes();
  return value;
}
