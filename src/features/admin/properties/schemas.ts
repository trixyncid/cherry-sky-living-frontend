import { z } from "zod";

/** Mirrors backend `property.schema.ts` ranges. */
export const propertyFormSchema = z.object({
  name: z.string().min(1),
  address: z.string().min(1),
  city: z.string().min(1),
  paymentDueDay: z.number().int().min(1).max(28),
  lateFeePerDay: z.number().int().min(0),
  renewalConfirmDaysBeforeEnd: z.number().int().min(1).max(28),
  /** Refundable deposit (Rp); null = not set, hidden on the website. */
  depositAmount: z.number().int().min(0).nullable(),
  // Website content; blank text = null (hidden).
  taglineId: z.string().max(200).nullable(),
  taglineEn: z.string().max(200).nullable(),
  gender: z.enum(["putra", "putri", "campur"]).nullable(),
  mapsUrl: z
    .string()
    .max(500)
    .regex(/^https:\/\//, "Link Google Maps harus diawali https://")
    .nullable(),
  facilities: z
    .array(z.object({ id: z.string().max(200), en: z.string().max(200) }))
    .max(30),
  rules: z
    .array(z.object({ id: z.string().max(200), en: z.string().max(200) }))
    .max(30),
  descriptionId: z.string().max(2000).nullable(),
  descriptionEn: z.string().max(2000).nullable(),
  nearby: z
    .array(
      z.object({
        id: z.string().max(120),
        en: z.string().max(120),
        minutes: z.number().int().min(1).max(240).nullable(),
        mode: z.enum(["walk", "drive"]),
        group: z.enum(["transit", "offices", "daily", "dining"]),
      }),
    )
    .max(30),
  goodFor: z
    .array(z.object({ id: z.string().max(200), en: z.string().max(200) }))
    .max(30),
  parking: z.enum(["car", "motorbike", "both", "none"]).nullable(),
  kitchen: z.boolean().nullable(),
  petsAllowed: z.boolean().nullable(),
  housekeepingId: z.string().max(200).nullable(),
  housekeepingEn: z.string().max(200).nullable(),
});

export type PropertyFormValues = z.infer<typeof propertyFormSchema>;

export const unitTypeSizeSchema = z.number().int().positive().nullable();

export const unitMaxOccupancySchema = z.number().int().positive().nullable();
