/** Retired page (redesign/04 G6): redirects to /residences#map. */

import { permanentRedirect } from "@/i18n/routing";

export default async function Page({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  permanentRedirect({ href: "/residences#map", locale });
}
