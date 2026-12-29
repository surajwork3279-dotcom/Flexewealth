import { NextResponse } from "next/server";
import { type AdminSession, getAdminSession } from "@/lib/auth";
import type { UserRole } from "@/lib/cms/types";
import { type CmsCapability, ROLE_LABELS } from "@/lib/rbac-types";

export { type CmsCapability, ROLE_LABELS };

const ROLE_CAPABILITIES: Record<UserRole, ReadonlySet<CmsCapability>> = {
  admin: new Set<CmsCapability>([
    "pages.view",
    "pages.content_write",
    "pages.delete",
    "builder.write",
    "offerings.content_write",
    "offerings.seo_write",
    "seo.basic_write",
    "seo.advanced_write",
    "custom_code.write",
    "schema.view",
    "schema.write",
    "technical_seo.view",
    "technical_seo.write",
    "blogs.write",
    "blogs.seo_write",
    "media.write",
    "media.force_delete",
    "tracking.view",
    "tracking.ids_write",
    "tracking.custom_scripts_write",
    "settings.view",
    "settings.global_write",
    "settings.content_write",
    "inquiries.view",
    "users.manage",
    "revisions.view",
    "revisions.restore_content",
    "revisions.restore_seo",
    "backups.manage",
  ]),
  seo_manager: new Set<CmsCapability>([
    "pages.view",
    "offerings.seo_write",
    "seo.basic_write",
    "seo.advanced_write",
    "schema.view",
    "schema.write",
    "technical_seo.view",
    "technical_seo.write",
    "blogs.write",
    "blogs.seo_write",
    "media.write",
    "tracking.view",
    "tracking.ids_write",
    "settings.view",
    "revisions.view",
    "revisions.restore_seo",
  ]),
  editor: new Set<CmsCapability>([
    "pages.view",
    "pages.content_write",
    "builder.write",
    "offerings.content_write",
    "seo.basic_write",
    "schema.view",
    "blogs.write",
    "media.write",
    "settings.view",
    "settings.content_write",
    "revisions.view",
    "revisions.restore_content",
  ]),
};

export function hasCapability(
  role: UserRole,
  capability: CmsCapability
): boolean {
  return ROLE_CAPABILITIES[role]?.has(capability) ?? false;
}

export function getCapabilitiesForRole(role: UserRole): CmsCapability[] {
  return Array.from(ROLE_CAPABILITIES[role] ?? []);
}

export type AuthGuardResult =
  | { ok: true; session: AdminSession }
  | { ok: false; response: NextResponse };

export async function requireAuth(): Promise<AuthGuardResult> {
  const session = await getAdminSession();
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      ),
    };
  }
  return { ok: true, session };
}

export async function requireRole(
  allowedRoles: UserRole[]
): Promise<AuthGuardResult> {
  const auth = await requireAuth();
  if (!auth.ok) return auth;

  if (!allowedRoles.includes(auth.session.role)) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: `Forbidden: requires role ${allowedRoles.join(" or ")} (current role: ${auth.session.role}).`,
        },
        { status: 403 }
      ),
    };
  }

  return auth;
}

export async function requireCapability(
  capability: CmsCapability
): Promise<AuthGuardResult> {
  const auth = await requireAuth();
  if (!auth.ok) return auth;

  if (!hasCapability(auth.session.role, capability)) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: `Forbidden: your role (${auth.session.role}) does not have permission for "${capability}".`,
        },
        { status: 403 }
      ),
    };
  }

  return auth;
}
