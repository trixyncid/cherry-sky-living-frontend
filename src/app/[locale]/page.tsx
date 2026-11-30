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
import { propertySlug } from "@/lib/catalogue-server";
import { createPrefetchQueryClient } from "@/lib/query/get-query-client";
import { publicKeys } from "@/lib/query/keys";
import { prefetchPublicProperties } from "@/lib/query/prefetch-public";
import { alternatesFor, monthlyPrices, SITE_URL } from "@/lib/seo";
import { formatCurrency } from "@/lib/utils/format";

async function loadProperties() {
  const queryClient = createPrefetchQueryClient();
  await prefetchPublicProperties(queryClient);
  const rows =
    queryClient.getQueryData<PublicProperty[]>(publicKeys.properties.all()) ??
    [];
  return { queryClient, rows };
}

const photoOf = (p: PublicProperty) => p.propertyAttachments?.[0]?.url;

/** "Cherry Kost dan Sky Kost" / "Cherry Kost and Sky Kost". */
const listOf = (names: string[], locale: string) =>
  new Intl.ListFormat(locale === "en" ? "en" : "id", {
    type: "conjunction",
  }).format(names);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "homePage.meta" });
  const { rows } = await loadProperties();
  const city = rows[0]?.city ?? "Medan";
  const prices = rows.flatMap(monthlyPrices);
  const values = {
    city,
    names: listOf(
      rows.map((p) => p.name),
      locale,
    ),
    price: prices.length ? formatCurrency(Math.min(...prices)) : "",
  };
  const title = t("title", values);
  const description = prices.length
    ? t("description", values)
    : t("descriptionNoPrice", values);
  const images = rows
    .map(photoOf)
    .filter(Boolean)
    .slice(0, 1)
    .map((url) => ({ url: url as string, alt: title }));
  return {
    title,
    description,
    alternates: alternatesFor(locale),
    openGraph: {
      title,
      description,
      url: `/${locale}`,
      siteName: siteConfig.brandName,
      type: "website",
      locale: locale === "en" ? "en_US" : "id_ID",
      alternateLocale: locale === "en" ? ["id_ID"] : ["en_US"],
      images,
    },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export default async function Page({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const { queryClient, rows } = await loadProperties();
  const org = `${SITE_URL}/#organization`;
  const social = Object.values(siteConfig.social).filter(Boolean);

  // One graph: the site, the company, and each residence linked to it.
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: `${SITE_URL}/${locale}`,
        name: siteConfig.brandName,
        inLanguage: locale === "en" ? "en" : "id-ID",
        publisher: { "@id": org },
      },
      {
        "@type": "Organization",
        "@id": org,
        name: siteConfig.brandName,
        url: SITE_URL,
        logo: `${SITE_URL}/brand/cherry-sky-logo.png`,
        email: siteConfig.email,
        telephone: siteConfig.phoneDisplay,
        contactPoint: {
          "@type": "ContactPoint",
          telephone: siteConfig.phoneDisplay,
          contactType: "customer service",
          availableLanguage: ["Indonesian", "English"],
        },
        ...(social.length ? { sameAs: social } : {}),
      },
      ...rows.map((p) => {
        const url = `${SITE_URL}/${locale}/residences/${propertySlug(p)}`;
        const prices = monthlyPrices(p);
        return {
          "@type": "LodgingBusiness",
          "@id": `${SITE_URL}/residences/${propertySlug(p)}#lodging`,
          name: p.name,
          url,
          telephone: siteConfig.phoneDisplay,
          address: {
            "@type": "PostalAddress",
            streetAddress: p.address,
            addressLocality: p.city,
            addressCountry: "ID",
          },
          image: (p.propertyAttachments ?? [])
            .map((a) => a.url)
            .filter(Boolean),
          ...(prices.length
            ? {
                priceRange: `${formatCurrency(Math.min(...prices))} – ${formatCurrency(Math.max(...prices))} / bulan`,
              }
            : {}),
          amenityFeature: (p.facilities ?? []).map((f) => ({
            "@type": "LocationFeatureSpecification",
            name: f.en || f.id,
            value: true,
          })),
          ...(p.mapsUrl ? { hasMap: p.mapsUrl } : {}),
          parentOrganization: { "@id": org },
        };
      }),
    ],
  };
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
