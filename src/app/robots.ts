// src/app/robots.ts → /robots.txt
import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/siteUrl";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/" }], // nothing to block: no /api, /admin or private routes exist
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
