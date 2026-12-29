import type {
  RedirectAnalysis,
  RedirectChainInfo,
  RedirectConflictInfo,
  RedirectRule,
} from "@/lib/cms/types";
import { normalizeRedirectPath, normalizeTargetUrl } from "@/lib/db/redirects";

function extractInternalPath(urlOrPath: string): string | null {
  const trimmed = urlOrPath.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/")) {
    return normalizeRedirectPath(trimmed);
  }
  try {
    const parsed = new URL(trimmed);
    const siteHost = new URL(
      process.env.NEXT_PUBLIC_SITE_URL || "https://flexewealth.com"
    ).host;
    if (parsed.host.toLowerCase() === siteHost.toLowerCase()) {
      return normalizeRedirectPath(parsed.pathname);
    }
  } catch {
    return null;
  }
  return null;
}

export interface RedirectValidationResult {
  valid: boolean;
  error?: string;
  loopPath?: string[];
  chainWarning?: string;
}

export function validateRedirectCandidate(
  existingRules: RedirectRule[],
  candidate: {
    sourcePath: string;
    targetUrl: string;
    isActive?: boolean;
  },
  editingId?: string
): RedirectValidationResult {
  const source = normalizeRedirectPath(candidate.sourcePath);
  const target = normalizeTargetUrl(candidate.targetUrl);
  const targetInternal = extractInternalPath(target);

  if (!source || source === "/") {
    return {
      valid: false,
      error: "Source path cannot be empty or the root path '/'.",
    };
  }
  if (!target) {
    return { valid: false, error: "Target URL cannot be empty." };
  }
  if (targetInternal && targetInternal === source) {
    return {
      valid: false,
      error: `Self-redirect loop detected: "${source}" → "${target}".`,
      loopPath: [source, target],
    };
  }

  // Build adjacency map for active rules including candidate
  const graph = new Map<string, string>();
  for (const r of existingRules) {
    if (editingId && r.id === editingId) continue;
    if (!r.isActive) continue;
    const tPath = extractInternalPath(r.targetUrl);
    if (tPath) {
      graph.set(normalizeRedirectPath(r.sourcePath), tPath);
    }
  }
  if (candidate.isActive !== false && targetInternal) {
    graph.set(source, targetInternal);
  }

  // Walk from source to check for cycle or chain
  const visited = new Map<string, number>();
  const pathTrace: string[] = [source];
  visited.set(source, 0);

  let cursor = targetInternal;
  while (cursor) {
    pathTrace.push(cursor);
    if (visited.has(cursor)) {
      const cycleStart = visited.get(cursor)!;
      const cycle = pathTrace.slice(cycleStart);
      return {
        valid: false,
        error: `Redirect loop detected: ${cycle.join(" → ")}. Loops are blocked to protect crawlability.`,
        loopPath: cycle,
      };
    }
    visited.set(cursor, pathTrace.length - 1);
    cursor = graph.get(cursor) ?? null;
    if (pathTrace.length > 50) {
      return {
        valid: false,
        error: "Redirect chain depth exceeded safe maximum (possible cycle).",
      };
    }
  }

  // Also check if an existing rule points TO our new source (creating a chain)
  const upstreamSources = existingRules.filter(
    (r) =>
      (!editingId || r.id !== editingId) &&
      r.isActive &&
      extractInternalPath(r.targetUrl) === source
  );

  let chainWarning: string | undefined;
  if (pathTrace.length > 2) {
    chainWarning = `Redirect chain detected (${pathTrace.join(" → ")}). Consider flattening directly to "${pathTrace[pathTrace.length - 1]}".`;
  } else if (upstreamSources.length > 0) {
    chainWarning = `Existing redirect "${upstreamSources[0].sourcePath} → ${source}" will form a chain (${upstreamSources[0].sourcePath} → ${source} → ${target}). You can flatten chains in one click.`;
  }

  return { valid: true, chainWarning };
}

export function analyzeRedirectGraph(
  rules: RedirectRule[],
  publishedContentMap: Map<string, string>
): RedirectAnalysis {
  const activeBySource = new Map<string, RedirectRule>();
  for (const r of rules) {
    if (r.isActive) {
      activeBySource.set(normalizeRedirectPath(r.sourcePath), r);
    }
  }

  const chains: RedirectChainInfo[] = [];
  const conflicts: RedirectConflictInfo[] = [];

  for (const rule of rules) {
    const src = normalizeRedirectPath(rule.sourcePath);

    if (rule.isActive && publishedContentMap.has(src)) {
      conflicts.push({
        ruleId: rule.id,
        sourcePath: src,
        conflictingEntity: publishedContentMap.get(src)!,
      });
    }

    if (!rule.isActive) continue;

    const trace: string[] = [src];
    const seen = new Set<string>([src]);
    let currentTarget = normalizeTargetUrl(rule.targetUrl);
    let hops = 0;

    while (hops < 25) {
      trace.push(currentTarget);
      const internal = extractInternalPath(currentTarget);
      if (!internal || seen.has(internal)) break;
      seen.add(internal);
      const nextRule = activeBySource.get(internal);
      if (!nextRule) break;
      currentTarget = normalizeTargetUrl(nextRule.targetUrl);
      hops += 1;
    }

    if (trace.length > 2) {
      chains.push({
        ruleId: rule.id,
        sourcePath: src,
        chain: trace,
        finalTarget: trace[trace.length - 1],
      });
    }
  }

  return { chains, conflicts };
}
