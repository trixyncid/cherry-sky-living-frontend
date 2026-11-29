/**
 * Home (redesign/05). Property data is prefetched on the server so the
 * hero, cards and SEO all render from the dashboard on first paint.
 */

import { dehydrate } from "@tanstack/react-query";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { HomePage } from "@/components/home/HomePage";
import { PublicHydration } from "@/components/query/public-hydration";
import { siteConfig } from "@/config/site";
import type { PublicProperty } from "@/lib/api/public/properties";
import { createPrefetchQueryClient } from "@/lib/query/get-query-client";
import { publicKeys } from "@/lib/query/keys";
import { prefetchPublicProperties } from "@/lib/query/prefetch-public";

async function loadProperties() {
  const queryClient = createPrefetchQueryClient();
  await prefetchPublicProperties(queryClient);
  const rows =
    queryClient.getQueryData<PublicProperty[]>(publicKeys.properties.all()) ??
    [];
  return { queryClient, rows };
}

const photoOf = (p: PublicProperty) => p.propertyAttachments?.[0]?.url;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "homePage.meta" });
  const { rows } = await loadProperties();
  const city = rows[0]?.city ?? "Medan";
  const hero = rows.map(photoOf).find(Boolean);
  return {
    title: t("title", { city }),
    description: t("description", { city }),
    alternates: { languages: { id: "/id", en: "/en" } },
    openGraph: {
      title: t("title", { city }),
      description: t("description", { city }),
      type: "website",
      locale: locale === "en" ? "en_US" : "id_ID",
      ...(hero ? { images: [{ url: hero }] } : {}),
    },
  };
}

export default async function Page() {
  const { queryClient, rows } = await loadProperties();

  // Organization + one LodgingBusiness per property, from the dashboard.
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: siteConfig.brandName,
      url: process.env.NEXT_PUBLIC_SITE_URL || undefined,
      contactPoint: {
        "@type": "ContactPoint",
        telephone: siteConfig.phoneDisplay,
        contactType: "customer service",
        availableLanguage: ["Indonesian", "English"],
      },
    },
    ...rows.map((p) => ({
      "@context": "https://schema.org",
      "@type": "LodgingBusiness",
      name: p.name,
      address: {
        "@type": "PostalAddress",
        streetAddress: p.address,
        addressLocality: p.city,
        addressCountry: "ID",
      },
      ...(photoOf(p) ? { image: photoOf(p) } : {}),
    })),
  ];

  return (
    <PublicHydration state={dehydrate(queryClient)}>
      <script
        type="application/ld+json"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD built from our own catalogue; "<" is escaped
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <HomePage />
    </PublicHydration>
  );
}
