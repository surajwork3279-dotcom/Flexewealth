interface JsonLdScriptsProps {
  schemas: Record<string, unknown>[];
}

export function JsonLdScripts({ schemas }: JsonLdScriptsProps) {
  if (!schemas || schemas.length === 0) return null;

  return (
    <>
      {schemas.map((schema, idx) => (
        <script
          key={idx}
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
          }}
        />
      ))}
    </>
  );
}
