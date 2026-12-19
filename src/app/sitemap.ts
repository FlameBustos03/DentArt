// src/app/sitemap.ts → /sitemap.xml
// Only deployed routes may be listed. Gate not-yet-built routes with the flags below (flip when the page returns 200).
import type { MetadataRoute } from "next";
import { ROUTE_PATHS } from "@/data/seoMeta";
import { absoluteUrl } from "@/lib/siteUrl";

// /nosotros /servicios /pacientes /seguros /contacto = PR #28 · /aviso-de-privacidad = PR #29/#30 · /sedes/* = new (this spec)
const NOT_DEPLOYED: string[] = []; // e.g. ["/sedes/poza-rica", "/sedes/villahermosa"] until those pages ship

export default function sitemap(): MetadataRoute.Sitemap {
  // No lastModified: no verified dates, and Google ignores unreliable lastmod.
  return ROUTE_PATHS.filter((p) => !NOT_DEPLOYED.includes(p)).map((p) => ({ url: absoluteUrl(p) }));
}
