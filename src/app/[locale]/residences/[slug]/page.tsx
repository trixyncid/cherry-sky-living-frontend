/** Property detail (redesign/09–10). */

import { dehydrate } from "@tanstack/react-query";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { PublicHydration } from "@/components/query/public-hydration";
import { ResidencePage } from "@/components/residence/ResidencePage";
import { findProperty, loadCatalogue, photoOf } from "@/lib/catalogue-server";
import { SITE_URL } from "@/lib/seo";

type Params = Promise<{ locale: string; slug: string }>;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const t = await getTranslations({ locale, namespace: "residencePage.meta" });
  const { rows } = await loadCatalogue();
  const p = findProperty(rows, slug);
  if (!p) return {};
  const description =
    (locale === "en"
      ? p.taglineEn || p.taglineId
      : p.taglineId || p.taglineEn) ||
    t("description", { name: p.name, city: p.city });
  return {
    title: t("title", { name: p.name, city: p.city }),
    description,
    openGraph: {
      title: t("title", { name: p.name, city: p.city }),
      description,
      ...(photoOf(p) ? { images: [{ url: photoOf(p) as string }] } : {}),
    },
  };
}

export default async function Page({ params }: { params: Params }) {
  const { slug, locale } = await params;
  const { queryClient, rows } = await loadCatalogue();
  const p = findProperty(rows, slug);
  if (!p) notFound();

  const prices = p.unitTypes
    .flatMap((u) => u.pricings)
    .filter((x) => x.durationDays === 30)
    .map((x) => x.price);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LodgingBusiness",
    // Same @id as the home page entry, so search engines merge the two.
    "@id": `${SITE_URL}/residences/${slug}#lodging`,
    url: `${SITE_URL}/${locale}/residences/${slug}`,
    parentOrganization: { "@id": `${SITE_URL}/#organization` },
    name: p.name,
    address: {
      "@type": "PostalAddress",
      streetAddress: p.address,
      addressLocality: p.city,
      addressCountry: "ID",
    },
    image: (p.propertyAttachments ?? []).map((a) => a.url).filter(Boolean),
    amenityFeature: (p.facilities ?? []).map((f) => ({
      "@type": "LocationFeatureSpecification",
      name: f.en || f.id,
      value: true,
    })),
    ...(prices.length
      ? {
          priceRange: `IDR ${Math.min(...prices)} - ${Math.max(...prices)} / month`,
        }
      : {}),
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
      <ResidencePage slug={slug} />
    </PublicHydration>
  );
}
