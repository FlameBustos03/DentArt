import type { Metadata } from "next";
import { ROUTE_META, type RoutePath } from "@/data/seoMeta";

export function routeMetadata(path: RoutePath): Metadata {
  const meta = ROUTE_META[path];
  return {
    title: { absolute: meta.title },
    description: meta.description,
    alternates: { canonical: path },
    openGraph: { url: path, title: meta.title, description: meta.description },
  };
}
