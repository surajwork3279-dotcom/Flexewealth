import { validateAndParseCustomSnippet } from "@/lib/seo/html-validator";

function mapHtmlAttrsToReact(
  attrs: Record<string, string>
): Record<string, string | boolean> {
  const mapped: Record<string, string | boolean> = {};
  for (const [k, v] of Object.entries(attrs)) {
    const lower = k.toLowerCase();
    if (lower === "class") {
      mapped.className = v;
    } else if (lower === "charset") {
      mapped.charSet = v;
    } else if (lower === "http-equiv") {
      mapped.httpEquiv = v;
    } else if (lower === "crossorigin") {
      mapped.crossOrigin = v || "anonymous";
    } else if (lower === "referrerpolicy") {
      mapped.referrerPolicy = v;
    } else if (lower === "async" || lower === "defer") {
      mapped[lower] = true;
    } else {
      mapped[k] = v;
    }
  }
  return mapped;
}

export function CustomHeadTags({
  snippets,
}: {
  snippets: Array<{ id: string; code: string }>;
}) {
  const rendered: React.ReactNode[] = [];

  for (const snippet of snippets) {
    if (!snippet.code?.trim()) continue;
    const { parsedTags } = validateAndParseCustomSnippet(snippet.code, "head");
    parsedTags.forEach((item, idx) => {
      const key = `${snippet.id}-${idx}`;
      const props = mapHtmlAttrsToReact(item.attrs);
      if (item.tag === "meta") {
        rendered.push(<meta key={key} {...props} />);
      } else if (item.tag === "link") {
        rendered.push(<link key={key} {...props} />);
      } else if (item.tag === "script") {
        if (item.content?.trim()) {
          rendered.push(
            <script
              key={key}
              {...props}
              dangerouslySetInnerHTML={{ __html: item.content }}
            />
          );
        } else {
          rendered.push(<script key={key} {...props} />);
        }
      } else if (item.tag === "style") {
        rendered.push(
          <style
            key={key}
            {...props}
            dangerouslySetInnerHTML={{ __html: item.content || "" }}
          />
        );
      } else if (item.tag === "noscript") {
        rendered.push(
          <noscript
            key={key}
            dangerouslySetInnerHTML={{ __html: item.content || "" }}
          />
        );
      }
    });
  }

  return <>{rendered}</>;
}

export function CustomFooterTags({
  snippets,
}: {
  snippets: Array<{ id: string; code: string }>;
}) {
  const validSnippets = snippets.filter((s) => s.code?.trim());
  if (validSnippets.length === 0) return null;

  return (
    <>
      {validSnippets.map((snippet) => {
        const { parsedTags } = validateAndParseCustomSnippet(
          snippet.code,
          "footer"
        );
        if (parsedTags.length === 0) return null;
        return parsedTags.map((item, idx) => {
          const key = `${snippet.id}-foot-${idx}`;
          const props = mapHtmlAttrsToReact(item.attrs);
          if (item.tag === "script") {
            return item.content?.trim() ? (
              <script
                key={key}
                {...props}
                dangerouslySetInnerHTML={{ __html: item.content }}
              />
            ) : (
              <script key={key} {...props} />
            );
          }
          if (item.tag === "noscript") {
            return (
              <noscript
                key={key}
                dangerouslySetInnerHTML={{ __html: item.content || "" }}
              />
            );
          }
          if (item.tag === "style") {
            return (
              <style
                key={key}
                {...props}
                dangerouslySetInnerHTML={{ __html: item.content || "" }}
              />
            );
          }
          return null;
        });
      })}
    </>
  );
}
