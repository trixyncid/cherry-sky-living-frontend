import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

/**
 * Production: everything crawlable except the API. The portals are kept out
 * of results by their noindex tag ((system)/layout.tsx), which Google must be
 * able to read. Staging/preview deployments (VERCEL_ENV ≠ production) are
 * blocked entirely so they never compete with the live site.
 */
export default function robots(): MetadataRoute.Robots {
  const live =
    !process.env.VERCEL_ENV || process.env.VERCEL_ENV === "production";
  return {
    rules: live
      ? { userAgent: "*", allow: "/", disallow: ["/api/"] }
      : { userAgent: "*", disallow: "/" },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
