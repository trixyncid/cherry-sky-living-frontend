/** Room detail (redesign/11–12). */

import { dehydrate } from "@tanstack/react-query";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { PublicHydration } from "@/components/query/public-hydration";
import { RoomPage } from "@/components/residence/RoomPage";
import { findProperty, findRoom, loadCatalogue } from "@/lib/catalogue-server";

type Params = Promise<{ locale: string; slug: string; room: string }>;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { locale, slug, room } = await params;
  const t = await getTranslations({ locale, namespace: "roomPage.meta" });
  const { rows } = await loadCatalogue();
  const p = findProperty(rows, slug);
  const r = p && findRoom(p, room);
  if (!p || !r) return {};
  const title = r.size
    ? t("titleSize", { room: r.name, name: p.name, size: r.size })
    : t("title", { room: r.name, name: p.name });
  const photo = r.unitTypeAttachments?.[0]?.url;
  return {
    title,
    description: t("description", { room: r.name, name: p.name, city: p.city }),
    openGraph: { title, ...(photo ? { images: [{ url: photo }] } : {}) },
  };
}

export default async function Page({ params }: { params: Params }) {
  const { slug, room } = await params;
  const { queryClient, rows } = await loadCatalogue();
  const p = findProperty(rows, slug);
  const r = p && findRoom(p, room);
  if (!p || !r) notFound();

  const monthly = r.pricings.find((x) => x.durationDays === 30)?.price;
  const occupancy = Math.max(0, ...r.units.map((u) => u.maxOccupancy ?? 0));
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "HotelRoom",
    name: `${r.name} — ${p.name}`,
    ...(r.size
      ? {
          floorSize: {
            "@type": "QuantitativeValue",
            value: r.size,
            unitCode: "MTK",
          },
        }
      : {}),
    ...(occupancy
      ? { occupancy: { "@type": "QuantitativeValue", maxValue: occupancy } }
      : {}),
    ...(r.bedType ? { bed: r.bedType } : {}),
    ...(monthly
      ? {
          offers: {
            "@type": "Offer",
            price: monthly,
            priceCurrency: "IDR",
            unitText: "MONTH",
          },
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
      <RoomPage slug={slug} roomSlug={room} />
    </PublicHydration>
  );
}
