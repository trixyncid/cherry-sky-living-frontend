/** Retired page (redesign/04 G6): redirects to /living. */

import { permanentRedirect } from "@/i18n/routing";

export default async function Page({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  permanentRedirect({ href: "/living", locale });
}
