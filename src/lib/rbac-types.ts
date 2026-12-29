import type { UserRole } from "@/lib/cms/types";

export type CmsCapability =
  | "pages.view"
  | "pages.content_write"
  | "pages.delete"
  | "builder.write"
  | "offerings.content_write"
  | "offerings.seo_write"
  | "seo.basic_write"
  | "seo.advanced_write"
  | "custom_code.write"
  | "schema.view"
  | "schema.write"
  | "technical_seo.view"
  | "technical_seo.write"
  | "blogs.write"
  | "blogs.seo_write"
  | "media.write"
  | "media.force_delete"
  | "tracking.view"
  | "tracking.ids_write"
  | "tracking.custom_scripts_write"
  | "settings.view"
  | "settings.global_write"
  | "settings.content_write"
  | "inquiries.view"
  | "users.manage"
  | "revisions.view"
  | "revisions.restore_content"
  | "revisions.restore_seo"
  | "backups.manage";

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Admin",
  seo_manager: "SEO Manager",
  editor: "Editor",
};
