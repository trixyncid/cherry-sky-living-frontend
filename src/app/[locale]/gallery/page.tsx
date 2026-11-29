/** /gallery (redesign). */

import { dehydrate } from "@tanstack/react-query";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { GalleryPage } from "@/components/gallery/GalleryPage";
import { PublicHydration } from "@/components/query/public-hydration";
import { loadCatalogue } from "@/lib/catalogue-server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "galleryPage.meta" });
  return { title: t("title"), description: t("description") };
}

export default async function Page() {
  const { queryClient } = await loadCatalogue();
  return (
    <PublicHydration state={dehydrate(queryClient)}>
      <GalleryPage />
    </PublicHydration>
  );
}
