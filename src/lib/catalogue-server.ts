/**
 * Server-side catalogue for the redesigned pages: prefetches the public
 * property list once (shared 60s data cache) and finds a property or room
 * type by its URL slug.
 */

import "server-only";
import type {
  PublicProperty,
  PublicUnitType,
} from "@/lib/api/public/properties";
import { createPrefetchQueryClient } from "@/lib/query/get-query-client";
import { publicKeys } from "@/lib/query/keys";
import { prefetchPublicProperties } from "@/lib/query/prefetch-public";
import { roomSlugs, toSlug } from "@/lib/slug";

export async function loadCatalogue() {
  const queryClient = createPrefetchQueryClient();
  await prefetchPublicProperties(queryClient);
  const rows =
    queryClient.getQueryData<PublicProperty[]>(publicKeys.properties.all()) ??
    [];
  return { queryClient, rows };
}

export const propertySlug = (p: PublicProperty) => toSlug(p.name);

export function findProperty(rows: PublicProperty[], slug: string) {
  return rows.find((p) => propertySlug(p) === slug);
}

export function findRoom(
  property: PublicProperty,
  slug: string,
): PublicUnitType | undefined {
  const slugs = roomSlugs(property.unitTypes.map((u) => u.name));
  return property.unitTypes[slugs.indexOf(slug)];
}

export function roomSlugOf(property: PublicProperty, unitTypeId: string) {
  const i = property.unitTypes.findIndex((u) => u.id === unitTypeId);
  return i < 0
    ? undefined
    : roomSlugs(property.unitTypes.map((u) => u.name))[i];
}

export const photoOf = (p: PublicProperty) => p.propertyAttachments?.[0]?.url;
