// Canonical origin for metadata and JSON-LD. Does not connect DNS or the
// dentart.com.mx domain. Override with NEXT_PUBLIC_SITE_URL when that exists.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://dentart.com.mx").replace(/\/$/, "");

export const siteUrl = SITE_URL;

export function absoluteUrl(path = "/"): string {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
