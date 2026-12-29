import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import type {
  AuditLogEntry,
  BackupRecord,
  BlogPost,
  BlogTaxonomy,
  CmsSettingsBundle,
  CmsUser,
  InquiryRecord,
  MediaAsset,
  NotFoundLogEntry,
  PageRecord,
  RedirectRule,
  RevisionRecord,
} from "@/lib/cms/types";

export interface LocalSessionRow {
  tokenHash: string;
  userId: string;
  expiresAt: string;
  createdAt: string;
}

export interface LocalCmsData {
  initialized: boolean;
  users: CmsUser[];
  sessions: LocalSessionRow[];
  pages: PageRecord[];
  blogs: BlogPost[];
  blogTaxonomies: BlogTaxonomy[];
  media: MediaAsset[];
  redirects: RedirectRule[];
  notFoundLogs: NotFoundLogEntry[];
  settings: CmsSettingsBundle;
  revisions: RevisionRecord[];
  backups: BackupRecord[];
  auditLogs: AuditLogEntry[];
  inquiries: InquiryRecord[];
}

const LOCAL_CMS_FILE = path.join(process.cwd(), "data", "cms-store.json");
const LEGACY_BLOGS_FILE = path.join(process.cwd(), "data", "blogs.json");
const LEGACY_INQUIRIES_FILE = path.join(process.cwd(), "data", "inquiries.json");

const globalForLocal = globalThis as unknown as {
  __flexewealthLocalLock?: Promise<unknown>;
};

export async function readLegacyLocalJson<T>(filePath: string): Promise<T | null> {
  try {
    const raw = await fs.readFile(filePath, "utf8");
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function readLegacyLocalBlogs(): Promise<Record<string, unknown>[] | null> {
  const parsed = await readLegacyLocalJson<unknown>(LEGACY_BLOGS_FILE);
  return Array.isArray(parsed) ? (parsed as Record<string, unknown>[]) : null;
}

export async function readLegacyLocalInquiries(): Promise<InquiryRecord[] | null> {
  const parsed = await readLegacyLocalJson<unknown>(LEGACY_INQUIRIES_FILE);
  return Array.isArray(parsed) ? (parsed as InquiryRecord[]) : null;
}

export async function readLocalCmsFile(): Promise<LocalCmsData | null> {
  try {
    const raw = await fs.readFile(LOCAL_CMS_FILE, "utf8");
    return JSON.parse(raw) as LocalCmsData;
  } catch {
    return null;
  }
}

export async function writeLocalCmsFile(data: LocalCmsData): Promise<void> {
  await fs.mkdir(path.dirname(LOCAL_CMS_FILE), { recursive: true });
  const tempFile = `${LOCAL_CMS_FILE}.${crypto.randomBytes(4).toString("hex")}.tmp`;
  await fs.writeFile(tempFile, JSON.stringify(data, null, 2), "utf8");
  await fs.rename(tempFile, LOCAL_CMS_FILE);
}

/**
 * Serializes local JSON read-modify-write mutations to prevent concurrent races.
 */
export async function withLocalCmsMutation<T>(
  loader: () => Promise<LocalCmsData>,
  mutator: (draft: LocalCmsData) => Promise<T> | T
): Promise<T> {
  const previous = globalForLocal.__flexewealthLocalLock ?? Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });
  globalForLocal.__flexewealthLocalLock = previous.then(() => current);

  await previous;
  try {
    const data = await loader();
    const result = await mutator(data);
    await writeLocalCmsFile(data);
    return result;
  } finally {
    release();
  }
}
