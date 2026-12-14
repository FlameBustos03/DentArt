import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/siteUrl";

const indexable = process.env.VERCEL_ENV === "production";

export default function robots(): MetadataRoute.Robots {
  if (!indexable) {
    return {
      rules: { userAgent: "*", disallow: "/" },
    };
  }

  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
