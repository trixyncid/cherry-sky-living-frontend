/** Residences overview (redesign/07–08). */

import { dehydrate } from "@tanstack/react-query";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PublicHydration } from "@/components/query/public-hydration";
import { ResidencesPage } from "@/components/residence/ResidencesPage";
import { loadCatalogue, propertySlug } from "@/lib/catalogue-server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "residencesPage.meta" });
  const { rows } = await loadCatalogue();
  const city = rows[0]?.city ?? "Medan";
  return {
    title: t("title", { city }),
    description: t("description", { city }),
  };
}

export default async function Page() {
  const { queryClient, rows } = await loadCatalogue();
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: rows.map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: `${site}/residences/${propertySlug(p)}`,
      item: {
        "@type": "LodgingBusiness",
        name: p.name,
        address: {
          "@type": "PostalAddress",
          streetAddress: p.address,
          addressLocality: p.city,
          addressCountry: "ID",
        },
      },
    })),
  };
  return (
    <PublicHydration state={dehydrate(queryClient)}>
      <script
        type="application/ld+json"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD from our own catalogue; "<" is escaped
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <ResidencesPage />
    </PublicHydration>
  );
}
