/** Old room address: /kosts/{id}/{unitTypeId} → /residences/{slug}/{room} (redesign/12). */

import { notFound } from "next/navigation";
import { redirect } from "@/i18n/routing";
import {
  loadCatalogue,
  propertySlug,
  roomSlugOf,
} from "@/lib/catalogue-server";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string; unitTypeId: string; locale: string }>;
}) {
  const { id, unitTypeId, locale } = await params;
  const { rows } = await loadCatalogue();
  const p = rows.find((r) => r.id === id);
  if (!p) notFound();
  const room = roomSlugOf(p, unitTypeId);
  redirect({
    href: `/residences/${propertySlug(p)}${room ? `/${room}` : ""}`,
    locale,
  });
}
