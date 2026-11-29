/**
 * Mobile sticky bar for property and room pages (redesign/03 §3): price on
 * the left, "Enquire on WhatsApp" on the right, opening the drawer with
 * this residence (and room) pre-selected. Hidden from lg up, where the
 * sticky enquiry card takes over.
 */

"use client";

import { useTranslations } from "next-intl";
import { Icon } from "@/components/shared/Icon";
import { formatCurrency } from "@/lib/utils/format";
import { buttonClass } from "../ds/Button";
import { useEnquiry } from "./Enquiry";

export function MobileEnquireBar({
  price,
  residence,
  room,
  source,
  label,
}: {
  price: number;
  residence: string;
  room?: string;
  source: string;
  label?: string;
}) {
  const t = useTranslations("site.mobileBar");
  const { open } = useEnquiry();
  return (
    <div className="ds-dark fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 rounded-t-[22px] bg-ds-ink px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-ds-ivory lg:hidden">
      <p className="ds-small leading-tight">
        {price > 0 ? (
          <>
            <span className="block text-[11px] text-ds-ivory/60">
              {t("from")}
            </span>
            <span className="font-ds-display text-xl font-medium">
              {formatCurrency(price)}
            </span>
            <span className="text-ds-ivory/70"> {t("perMonth")}</span>
          </>
        ) : (
          residence
        )}
      </p>
      <button
        type="button"
        onClick={() => open({ residence, room, source })}
        className={buttonClass({ variant: "whatsapp", onDark: true })}
      >
        <Icon name="whatsapp" size={16} className="text-ds-whatsapp" />
        {label ?? t("enquire")}
      </button>
    </div>
  );
}
