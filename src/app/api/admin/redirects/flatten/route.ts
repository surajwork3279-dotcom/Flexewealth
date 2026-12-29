import { NextResponse } from "next/server";
import { appendAuditLog } from "@/lib/db/audit";
import { listRedirects, updateRedirectRule } from "@/lib/db/redirects";
import { requireCapability } from "@/lib/rbac";
import { analyzeRedirectGraph } from "@/lib/seo/redirect-analyzer";

export async function POST(request: Request) {
  const auth = await requireCapability("technical_seo.write");
  if (!auth.ok) return auth.response;

  let body: { ruleId?: string; all?: boolean } = {};
  try {
    body = (await request.json()) as { ruleId?: string; all?: boolean };
  } catch {
    body = { all: true };
  }

  const redirects = await listRedirects();
  const analysis = analyzeRedirectGraph(redirects, new Map());

  const targets = body.ruleId
    ? analysis.chains.filter((c) => c.ruleId === body.ruleId)
    : analysis.chains;

  const flattened: Array<{ ruleId: string; sourcePath: string; targetUrl: string }> = [];
  for (const chain of targets) {
    const updated = await updateRedirectRule(chain.ruleId, {
      targetUrl: chain.finalTarget,
    });
    flattened.push({
      ruleId: updated.id,
      sourcePath: updated.sourcePath,
      targetUrl: updated.targetUrl,
    });
  }

  if (flattened.length > 0) {
    await appendAuditLog({
      userId: auth.session.userId,
      username: auth.session.username,
      role: auth.session.role,
      action: "redirect.flatten_chains",
      entityType: "redirect",
      entityId: body.ruleId ?? null,
      details: { flattenedCount: flattened.length, flattened },
    });
  }

  return NextResponse.json({ ok: true, flattened });
}
