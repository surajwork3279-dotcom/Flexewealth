import type { TrackingSettings } from "@/lib/cms/types";

export interface ParsedHtmlTag {
  tag: "meta" | "link" | "script" | "style" | "noscript";
  attrs: Record<string, string>;
  content?: string;
}

export interface HtmlValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  parsedTags: ParsedHtmlTag[];
}

const HEAD_ALLOWED_TAGS = new Set([
  "meta",
  "link",
  "script",
  "style",
  "noscript",
]);
const VOID_TAGS = new Set(["meta", "link"]);

function parseAttributes(attrString: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrRegex =
    /([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m: RegExpExecArray | null;
  while ((m = attrRegex.exec(attrString)) !== null) {
    const rawName = m[1];
    if (!rawName) continue;
    const value = m[2] ?? m[3] ?? m[4] ?? "";
    attrs[rawName] = value;
  }
  return attrs;
}

export function validateAndParseCustomSnippet(
  code: string,
  placement: "head" | "footer"
): HtmlValidationResult {
  const trimmed = (code || "").trim();
  if (!trimmed) {
    return { valid: true, errors: [], warnings: [], parsedTags: [] };
  }

  const errors: string[] = [];
  const warnings: string[] = [];
  const parsedTags: ParsedHtmlTag[] = [];

  // Strip HTML comments for validation
  const cleaned = trimmed.replace(/<!--[\s\S]*?-->/g, "").trim();
  if (!cleaned) {
    return { valid: true, errors: [], warnings: [], parsedTags: [] };
  }

  // Warn on inline event handlers (e.g. onclick=, onerror=)
  if (/\bon[a-z]+\s*=/i.test(cleaned)) {
    warnings.push(
      "Inline DOM event handler attribute detected (e.g., onload/onerror/onclick). Verify this script is from an approved vendor."
    );
  }

  // Check balanced open/close counts for paired tags
  for (const tag of ["script", "style", "noscript"]) {
    const openCount = (
      cleaned.match(new RegExp(`<${tag}\\b[^>]*>`, "gi")) || []
    ).length;
    const closeCount = (
      cleaned.match(new RegExp(`</${tag}\\s*>`, "gi")) || []
    ).length;
    if (openCount !== closeCount) {
      errors.push(
        `Unbalanced <${tag}> tags (${openCount} opening vs ${closeCount} closing).`
      );
    }
  }

  // Parse top-level allowed tags cleanly
  const tokenRegex =
    /<(meta|link)\b([^>]*?)\/?>|<(script|style|noscript)\b([^>]*)>([\s\S]*?)<\/\3\s*>/gi;

  let cursor = 0;
  let m: RegExpExecArray | null;
  while ((m = tokenRegex.exec(cleaned)) !== null) {
    const between = cleaned.slice(cursor, m.index).trim();
    if (between) {
      if (placement === "head") {
        errors.push(
          `Disallowed or malformed markup in <head>: "${between.slice(0, 60)}". Only <meta>, <link>, <script>, <style>, and <noscript> tags are allowed in <head>.`
        );
      } else {
        warnings.push(
          `Non-standard markup in footer snippet: "${between.slice(0, 60)}".`
        );
      }
    }
    cursor = m.index + m[0].length;

    if (m[1]) {
      const tag = m[1].toLowerCase() as "meta" | "link";
      const attrs = parseAttributes(m[2] || "");
      parsedTags.push({ tag, attrs });
    } else if (m[3]) {
      const tag = m[3].toLowerCase() as "script" | "style" | "noscript";
      const attrs = parseAttributes(m[4] || "");
      const content = m[5] || "";
      parsedTags.push({ tag, attrs, content });
    }
  }

  const trailing = cleaned.slice(cursor).trim();
  if (trailing) {
    if (placement === "head") {
      // Check if an unrecognized tag was used
      const badTagMatch = /<([a-zA-Z][a-zA-Z0-9-]*)\b/.exec(trailing);
      if (badTagMatch && !HEAD_ALLOWED_TAGS.has(badTagMatch[1].toLowerCase())) {
        errors.push(
          `Tag <${badTagMatch[1]}> is not permitted inside <head>. Allowed: meta, link, script, style, noscript.`
        );
      } else {
        errors.push(
          `Malformed or unclosed HTML near: "${trailing.slice(0, 60)}".`
        );
      }
    } else if (/<[a-z]+[^>]*$/i.test(trailing)) {
      errors.push(`Unclosed HTML tag near: "${trailing.slice(0, 60)}".`);
    }
  }

  // Guard against void tags having stray closing tags
  for (const voidTag of VOID_TAGS) {
    if (new RegExp(`</${voidTag}\\s*>`, "i").test(cleaned)) {
      warnings.push(`<${voidTag}> is a void element and should not have a closing tag.`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    parsedTags,
  };
}

export function validateTrackingSettings(tracking: TrackingSettings): {
  valid: boolean;
  errors: string[];
  warnings: string[];
} {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (tracking.gtmContainerId.trim()) {
    if (!/^GTM-[A-Z0-9]+$/i.test(tracking.gtmContainerId.trim())) {
      errors.push(
        'Invalid Google Tag Manager Container ID (expected format "GTM-XXXXXXX").'
      );
    }
  } else if (tracking.gtmEnabled) {
    errors.push("Enter a GTM Container ID before enabling Google Tag Manager.");
  }

  if (tracking.ga4MeasurementId.trim()) {
    if (!/^G-[A-Z0-9]+$/i.test(tracking.ga4MeasurementId.trim())) {
      errors.push(
        'Invalid GA4 Measurement ID (expected format "G-XXXXXXXXXX").'
      );
    }
  } else if (tracking.ga4Enabled) {
    errors.push("Enter a GA4 Measurement ID before enabling Google Analytics 4.");
  }

  if (tracking.gtmEnabled && tracking.ga4Enabled) {
    warnings.push(
      "Both GTM and direct GA4 are enabled. Ensure your GTM container does not also fire the same GA4 tag to avoid double-counting."
    );
  }

  if (tracking.googleAdsConversionId.trim()) {
    if (!/^AW-[0-9]+$/i.test(tracking.googleAdsConversionId.trim())) {
      errors.push(
        'Invalid Google Ads Conversion ID (expected format "AW-123456789").'
      );
    }
  } else if (tracking.googleAdsEnabled) {
    errors.push("Enter a Google Ads Conversion ID before enabling Google Ads.");
  }

  if (tracking.metaPixelId.trim()) {
    if (!/^[0-9]{10,20}$/.test(tracking.metaPixelId.trim())) {
      errors.push(
        "Invalid Meta Pixel ID (expected a 10–20 digit numeric ID)."
      );
    }
  } else if (tracking.metaPixelEnabled) {
    errors.push("Enter a Meta Pixel ID before enabling Meta Pixel.");
  }

  for (const tag of tracking.customTags || []) {
    if (!tag.name.trim()) {
      errors.push("Every custom tracking tag must have a descriptive name.");
    }
    const res = validateAndParseCustomSnippet(
      tag.code,
      tag.placement === "head" ? "head" : "footer"
    );
    if (!res.valid) {
      errors.push(
        `Custom tag "${tag.name || tag.id}": ${res.errors.join("; ")}`
      );
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}
