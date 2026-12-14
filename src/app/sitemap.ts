import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/siteUrl";

const PUBLIC_PATHS = [
  "/",
  "/nosotros",
  "/servicios",
  "/pacientes",
  "/seguros",
  "/contacto",
  "/aviso-de-privacidad",
] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return PUBLIC_PATHS.map((path) => ({
    url: new URL(path, siteUrl).toString(),
    lastModified,
  }));
}
