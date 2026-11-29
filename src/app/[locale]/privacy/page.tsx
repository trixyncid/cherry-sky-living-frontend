/** /privacy (redesign/23–24): reading layout over the existing text. */

import type { Metadata } from "next";
import { getMessages, getTranslations } from "next-intl/server";
import { LegalPage } from "@/components/legal/LegalPage";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "privacy.hero" });
  return {
    title: `${t("title")} · Cherry Sky Living`,
    description: t("description"),
  };
}

export default async function Page({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const messages = (await getMessages({ locale })) as unknown as Record<
    string,
    { sections: Record<string, { items?: unknown[] }> }
  >;
  const sections = Object.entries(messages.privacy?.sections ?? {}).map(
    ([key, s]) => ({ key, items: s.items?.length ?? 0 }),
  );
  return <LegalPage kind="privacy" sections={sections} />;
}
