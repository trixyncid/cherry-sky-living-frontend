import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { loadCatalogue, propertySlug } from "@/lib/catalogue-server";
import { SITE_URL } from "@/lib/seo";
import { roomSlugs } from "@/lib/slug";

/** Live public pages (not the retired redirects). */
const STATIC: { path: string; priority: number }[] = [
  { path: "", priority: 1 },
  { path: "/residences", priority: 0.9 },
  { path: "/living", priority: 0.7 },
  { path: "/gallery", priority: 0.6 },
  { path: "/faq", priority: 0.6 },
  { path: "/about", priority: 0.5 },
  { path: "/contact", priority: 0.6 },
  { path: "/privacy", priority: 0.2 },
  { path: "/terms", priority: 0.2 },
];

// Rebuild hourly so new rooms and residences show up without a deploy.
export const revalidate = 3600;

/** Every public page in both languages, each with its hreflang alternates. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { rows } = await loadCatalogue();
  const dynamic = rows.flatMap((p) => {
    const base = `/residences/${propertySlug(p)}`;
    return [
      { path: base, priority: 0.9 },
      ...roomSlugs(p.unitTypes.map((u) => u.name)).map((room) => ({
        path: `${base}/${room}`,
        priority: 0.8,
      })),
    ];
  });
  const lastModified = new Date();
  return [...STATIC, ...dynamic].flatMap(({ path, priority }) =>
    routing.locales.map((locale) => ({
      url: `${SITE_URL}/${locale}${path}`,
      lastModified,
      changeFrequency: path === "" ? ("daily" as const) : ("weekly" as const),
      priority,
      alternates: {
        languages: Object.fromEntries(
          routing.locales.map((l) => [l, `${SITE_URL}/${l}${path}`]),
        ),
      },
    })),
  );
}
