/**
 * WhatsApp conversion helpers (redesign/01 "WhatsApp conversion rules").
 * Every entry point builds a context-carrying message and logs
 * `whatsapp_click` with page, property, room and cta_location.
 */

import { siteConfig } from "@/config/site";
import { track } from "@/lib/analytics";
import { generateWhatsAppURL } from "@/lib/utils/format";

export interface WhatsAppContext {
  /** Where on the site the click came from, e.g. "home_hero_bar". */
  ctaLocation: string;
  page?: string;
  property?: string;
  room?: string;
}

/** wa.me link with the message URL-encoded. */
export function whatsappUrl(message?: string) {
  return generateWhatsAppURL(siteConfig.whatsappNumber, message);
}

export function trackWhatsApp(ctx: WhatsAppContext) {
  track("whatsapp_click", {
    page:
      ctx.page ??
      (typeof window === "undefined" ? undefined : window.location.pathname),
    property: ctx.property,
    room: ctx.room,
    cta_location: ctx.ctaLocation,
  });
}

/** Opens WhatsApp in a new tab and logs the click (for buttons, not links). */
export function openWhatsApp(message: string, ctx: WhatsAppContext) {
  trackWhatsApp(ctx);
  window.open(whatsappUrl(message), "_blank", "noopener,noreferrer");
}
