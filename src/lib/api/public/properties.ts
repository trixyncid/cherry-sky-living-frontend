import { type ApiFetchOptions, apiFetch } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import type {
  LocalizedText,
  PropertyGender,
  PropertyWebsiteDetails,
  RoomWebsiteDetails,
} from "@/lib/types/admin";

export interface PublicAttachment {
  id: string;
  url: string;
}

export interface PublicPricing {
  id: string;
  durationDays: number;
  price: number;
}

export interface PublicUnit {
  id: string;
  name: string;
  maxOccupancy: number | null;
  status: "vacant" | "occupied";
}

export interface PublicUnitType extends RoomWebsiteDetails {
  id: string;
  name: string;
  description: string | null;
  size: number | null;
  unitTypeAttachments?: PublicAttachment[];
  pricings: PublicPricing[];
  units: PublicUnit[];
}

export interface PublicProperty extends PropertyWebsiteDetails {
  id: string;
  name: string;
  address: string;
  city: string;
  /** Refundable deposit (Rp); null when the owner hasn't set one. */
  depositAmount?: number | null;
  /** Rent due day of the month and late fee per day (shown in terms). */
  paymentDueDay?: number;
  lateFeePerDay?: number;
  /** Website content from the admin (Indonesian + English). */
  taglineId?: string | null;
  taglineEn?: string | null;
  gender?: PropertyGender | null;
  mapsUrl?: string | null;
  facilities?: LocalizedText[];
  rules?: LocalizedText[];
  propertyAttachments?: PublicAttachment[];
  unitTypes: PublicUnitType[];
}

export interface PublicPropertiesResponse {
  data: PublicProperty[];
}

export interface PublicPropertyResponse {
  data: PublicProperty;
}

function unwrapList<T>(payload: { data: T[] } | T[] | null | undefined): T[] {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload;
  return payload.data ?? [];
}

function unwrapItem<T>(payload: { data: T } | T | null | undefined): T | null {
  if (!payload) return null;
  if (
    typeof payload === "object" &&
    "data" in payload &&
    payload.data != null &&
    !Array.isArray(payload.data)
  ) {
    return payload.data as T;
  }
  return payload as T;
}

export async function listPublicProperties(
  options?: ApiFetchOptions,
): Promise<PublicProperty[]> {
  const res = await apiFetch<PublicPropertiesResponse | PublicProperty[]>(
    "/public/properties",
    options,
  );
  return unwrapList(res);
}

export async function getPublicProperty(
  id: string,
  options?: ApiFetchOptions,
): Promise<PublicProperty> {
  const res = await apiFetch<PublicPropertyResponse | PublicProperty>(
    `/public/properties/${id}`,
    options,
  );
  const property = unwrapItem(res);
  if (!property) {
    throw new ApiError("NOT_FOUND", "Property not found", 404);
  }
  return property;
}
