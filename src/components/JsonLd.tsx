// src/components/JsonLd.tsx — REPLACES the hand-written graph (JsonLd.tsx:1-127). Server component: JSON-LD is in the initial HTML.
//   layout.tsx : <JsonLd data={buildSitewideGraph()} />      (once, inside <body>)
//   page.tsx   : <JsonLd data={buildRouteGraph("/nosotros")} />   (one per route; /sedes/[slug] passes `/sedes/${slug}`)
import type { ReactElement } from "react";

export function JsonLd({ data }: { data: Record<string, unknown> }): ReactElement {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
