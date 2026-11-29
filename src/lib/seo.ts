/**
 * SEO basics shared by metadata, the sitemap and robots.txt. Set
 * NEXT_PUBLIC_SITE_URL to the live domain (staging/production) so canonical
 * links, hreflang and the sitemap point at it.
 */

import { routing } from "@/i18n/routing";
import type { PublicProperty } from "@/lib/api/public/properties";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"
).replace(/\/$/, "");

/** Canonical + hreflang for `path` ("" = home); Indonesian is the default. */
export function alternatesFor(locale: string, path = "") {
  return {
    canonical: `/${locale}${path}`,
    languages: {
      ...Object.fromEntries(routing.locales.map((l) => [l, `/${l}${path}`])),
      "x-default": `/${routing.defaultLocale}${path}`,
    },
  };
}

/** Monthly prices (Rp) across a property's room types. */
export function monthlyPrices(p: PublicProperty): number[] {
  return p.unitTypes
    .flatMap((u) => u.pricings)
    .filter((x) => x.durationDays === 30 && x.price > 0)
    .map((x) => x.price);
}
