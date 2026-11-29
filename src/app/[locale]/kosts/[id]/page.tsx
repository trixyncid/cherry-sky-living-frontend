/** Old property address: /kosts/{id} → /residences/{slug} (redesign/10). */

import { notFound } from "next/navigation";
import { permanentRedirect } from "@/i18n/routing";
import {
  loadCatalogue,
  propertySlug,
  roomSlugOf,
} from "@/lib/catalogue-server";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string; locale: string }>;
}) {
  const { id: routeId, locale } = await params;
  // Very old links used /kosts/{propertyId}--{unitTypeId}.
  const [kostId, unitTypeId] = routeId.split("--");
  const { rows } = await loadCatalogue();
  const p = rows.find((r) => r.id === kostId);
  if (!p) notFound();
  const room = unitTypeId ? roomSlugOf(p, unitTypeId) : undefined;
  permanentRedirect({
    href: `/residences/${propertySlug(p)}${room ? `/${room}` : ""}`,
    locale,
  });
}
