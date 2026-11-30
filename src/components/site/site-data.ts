/**
 * Small helpers that turn the admin catalogue (Kost) into what the
 * redesigned site shows. Everything here reads dashboard data only.
 */

import { EMPTY_IMAGE_PLACEHOLDER } from "@/lib/hooks/use-kost-data";
import type { Kost, RoomType } from "@/lib/types";

/** Property page (redesign/10). */
export const residenceHref = (k: Kost) => `/residences/${k.slug}`;

/** Room page (redesign/12). */
export const roomHref = (k: Kost, r: RoomType) =>
  `/residences/${k.slug}/${r.slug}`;

/** The admin's first property photo, or undefined when none is uploaded. */
export function residencePhoto(k: Kost): string | undefined {
  return k.thumbnail && k.thumbnail !== EMPTY_IMAGE_PLACEHOLDER
    ? k.thumbnail
    : undefined;
}

/** Real room photos only (the catalogue falls back to property photos). */
export function roomPhotos(r: RoomType): string[] {
  return r.images.filter((src) => src !== EMPTY_IMAGE_PLACEHOLDER);
}

export function monthlyPrice(r: RoomType) {
  return r.pricings?.find((p) => p.durationDays === 30)?.price ?? r.price;
}

/** Cheapest monthly price among rooms that exist, or 0. */
export function fromPrice(k: Kost) {
  const prices = k.roomTypes
    .filter((r) => r.totalCount > 0)
    .map(monthlyPrice)
    .filter((p) => p > 0);
  return prices.length ? Math.min(...prices) : 0;
}

/** Rooms that exist (unit types with at least one unit). */
export const listedRooms = (k: Kost) =>
  k.roomTypes.filter((r) => r.totalCount > 0);

/** Indonesian/English text pair → the page language, falling back to the other. */
export function pick(
  locale: string,
  id: string | null | undefined,
  en: string | null | undefined,
) {
  return (locale === "en" ? en || id : id || en) ?? "";
}

/** The admin's property photos (none = empty list, never a stock image). */
export function residencePhotos(k: Kost): string[] {
  return k.images.filter((src) => src !== EMPTY_IMAGE_PLACEHOLDER);
}

/**
 * Minimum stay from the prices (existing rule): a daily price means stays
 * from one week, otherwise a full month.
 */
export function minStay(k: Kost): "week" | "month" {
  return k.roomTypes.some((r) => r.pricings?.some((p) => p.durationDays === 1))
    ? "week"
    : "month";
}

/** Room sizes as "12–18" (m²), or "" when none are filled in. */
export function sizeRange(k: Kost) {
  const sizes = listedRooms(k)
    .map((r) => r.size)
    .filter((s): s is number => !!s);
  if (!sizes.length) return "";
  const lo = Math.min(...sizes);
  const hi = Math.max(...sizes);
  return lo === hi ? `${lo}` : `${lo}–${hi}`;
}
