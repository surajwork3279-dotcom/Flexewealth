import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import type { OfferingsCatalogSettings } from "@/lib/cms/types";
import { appendAuditLog } from "@/lib/db/audit";
import { getPageBySlugUncached, updatePageRecord } from "@/lib/db/pages";
import { createRevision } from "@/lib/db/revisions";
import { getSettingUncached, updateSetting } from "@/lib/db/settings";
import { hasCapability, requireAuth } from "@/lib/rbac";

export async function GET() {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const offerings = await getSettingUncached("offerings_catalog");
  return NextResponse.json({ offerings });
}

export async function PUT(request: Request) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const role = auth.session.role;
  const canContent = hasCapability(role, "offerings.content_write");
  const canSeo = hasCapability(role, "offerings.seo_write");

  if (!canContent && !canSeo) {
    return NextResponse.json(
      { error: "Forbidden: insufficient permissions to update offerings." },
      { status: 403 }
    );
  }

  try {
    const body = (await request.json()) as Partial<OfferingsCatalogSettings>;
    const current = await getSettingUncached("offerings_catalog");

    let next: OfferingsCatalogSettings;
    if (canContent) {
      next = {
        services: Array.isArray(body.services)
          ? body.services
          : current.services,
        properties: Array.isArray(body.properties)
          ? body.properties
          : current.properties,
      };
    } else {
      // SEO Manager: only update metaTitle, metaDescription, and image alt fields
      next = {
        services: current.services.map((svc) => {
          const incoming = body.services?.find((s) => s.slug === svc.slug);
          if (!incoming) return svc;
          return {
            ...svc,
            metaTitle: incoming.metaTitle ?? svc.metaTitle,
            metaDescription: incoming.metaDescription ?? svc.metaDescription,
          };
        }),
        properties: current.properties.map((prop) => {
          const incoming = body.properties?.find((p) => p.slug === prop.slug);
          if (!incoming) return prop;
          return {
            ...prop,
            metaTitle: incoming.metaTitle ?? prop.metaTitle,
            metaDescription: incoming.metaDescription ?? prop.metaDescription,
            alt: incoming.alt ?? prop.alt,
          };
        }),
      };
    }

    await updateSetting("offerings_catalog", next, auth.session.username);

    // Sync corresponding page records' SEO title/description & image ALT
    for (const svc of next.services) {
      const page = await getPageBySlugUncached(`/services/${svc.slug}`);
      if (page) {
        await updatePageRecord(
          page.id,
          {
            title: svc.title,
            seo: {
              ...page.seo,
              metaTitle: svc.metaTitle,
              metaDescription: svc.metaDescription,
            },
          },
          auth.session.username
        );
      }
      revalidatePath(`/services/${svc.slug}`);
    }
    for (const prop of next.properties) {
      const page = await getPageBySlugUncached(`/properties/${prop.slug}`);
      if (page) {
        await updatePageRecord(
          page.id,
          {
            title: prop.title,
            content: {
              ...page.content,
              heroImage: prop.image,
              heroImageAlt: prop.alt,
            },
            seo: {
              ...page.seo,
              metaTitle: prop.metaTitle,
              metaDescription: prop.metaDescription,
              ogImage: prop.image,
              ogImageAlt: prop.alt,
            },
          },
          auth.session.username
        );
      }
      revalidatePath(`/properties/${prop.slug}`);
    }
    revalidatePath("/");

    await createRevision({
      entityType: "offering",
      entityId: "offerings_catalog",
      snapshot: next as unknown as Record<string, unknown>,
      changeSummary: "Updated Services & Asset Classes catalog",
      createdBy: auth.session.username,
      createdByRole: auth.session.role,
    });

    await appendAuditLog({
      userId: auth.session.userId,
      username: auth.session.username,
      role: auth.session.role,
      action: "offerings.update",
      entityType: "offering",
      entityId: "offerings_catalog",
    });

    return NextResponse.json({ offerings: next });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to update Services & Asset Classes.",
      },
      { status: 500 }
    );
  }
}
