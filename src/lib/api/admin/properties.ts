import { apiFetch } from "@/lib/api/client";
import type {
  ApiDataResponse,
  ApiListResponse,
  LocalizedText,
  Property,
  PropertyGender,
  PropertyWebsiteDetails,
} from "@/lib/types/admin";

export async function listProperties(): Promise<Property[]> {
  const res = await apiFetch<ApiListResponse<Property>>("/admin/properties");
  return res.data;
}

export async function getProperty(id: string): Promise<Property> {
  const res = await apiFetch<ApiDataResponse<Property>>(
    `/admin/properties/${id}`,
  );
  return res.data;
}

export type PropertyPaymentInput = {
  name: string;
  address: string;
  city: string;
  paymentDueDay?: number;
  lateFeePerDay?: number;
  renewalConfirmDaysBeforeEnd?: number;
  /** null clears it. */
  depositAmount?: number | null;
  taglineId?: string | null;
  taglineEn?: string | null;
  gender?: PropertyGender | null;
  mapsUrl?: string | null;
  facilities?: LocalizedText[];
  rules?: LocalizedText[];
} & PropertyWebsiteDetails;

export async function createProperty(
  input: PropertyPaymentInput,
): Promise<Property> {
  const res = await apiFetch<ApiDataResponse<Property>>("/admin/properties", {
    method: "POST",
    body: input,
  });
  return res.data;
}

export async function updateProperty(
  id: string,
  input: Partial<PropertyPaymentInput>,
): Promise<Property> {
  const res = await apiFetch<ApiDataResponse<Property>>(
    `/admin/properties/${id}`,
    { method: "PUT", body: input },
  );
  return res.data;
}

export async function deleteProperty(id: string): Promise<Property> {
  const res = await apiFetch<ApiDataResponse<Property>>(
    `/admin/properties/${id}`,
    { method: "DELETE" },
  );
  return res.data;
}
