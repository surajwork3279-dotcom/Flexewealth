import type {
  BlogPost,
  BlogTaxonomy,
  CmsSettingsBundle,
  MediaAsset,
  PageRecord,
  UserRole,
} from "@/lib/cms/types";
import type { StorageMode } from "@/lib/db/pool";
import type { CmsCapability } from "@/lib/rbac-types";

export type AdminSectionId =
  | "pages"
  | "builder"
  | "offerings"
  | "seo"
  | "schema"
  | "technical-seo"
  | "blogs"
  | "media"
  | "tracking"
  | "settings"
  | "users"
  | "backups";

export interface AdminUserContext {
  userId: string;
  username: string;
  email: string;
  fullName: string;
  role: UserRole;
  capabilities: CmsCapability[];
}

export interface AdminShellProps {
  user: AdminUserContext;
  storageMode: StorageMode;
  initialPages: PageRecord[];
  initialBlogs: BlogPost[];
  initialTaxonomies: BlogTaxonomy[];
  initialMedia: MediaAsset[];
  initialSettings: CmsSettingsBundle;
}

export type NotifyFn = (type: "success" | "error", text: string) => void;
