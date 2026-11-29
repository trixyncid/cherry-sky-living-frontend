/** Retired page (redesign/04 G6): redirects to /residences#map. */

import { redirect } from "@/i18n/routing";

export default async function Page({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  redirect({ href: "/residences#map", locale });
}
