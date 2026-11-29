/**
 * Floating WhatsApp button (redesign/03 §3). Appears once the visitor has
 * scrolled past the hero; opens the enquiry drawer. A one-time tooltip
 * shows after 20s on the page, once per session.
 */

"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Icon } from "@/components/shared/Icon";
import { cn } from "@/lib/utils";
import { useEnquiry } from "./Enquiry";

const TIP_KEY = "csl_float_tip";

export function FloatingEnquire({
  hideOnMobile = false,
}: {
  hideOnMobile?: boolean;
}) {
  const t = useTranslations("site.floating");
  const { open } = useEnquiry();
  const [visible, setVisible] = useState(false);
  const [tip, setTip] = useState(false);

  useEffect(() => {
    const onScroll = () =>
      setVisible(window.scrollY > window.innerHeight * 0.85);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem(TIP_KEY) === "1";
    } catch {}
    if (seen) return;
    const id = window.setTimeout(() => setTip(true), 20_000);
    return () => window.clearTimeout(id);
  }, []);

  const dismissTip = () => {
    setTip(false);
    try {
      sessionStorage.setItem(TIP_KEY, "1");
    } catch {}
  };

  return (
    <div
      className={cn(
        hideOnMobile && "max-lg:hidden",
        "ds-dark fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 flex items-end gap-3 transition-[opacity,transform] duration-500 ease-ds sm:right-6 sm:bottom-6",
        visible ? "opacity-100" : "pointer-events-none translate-y-4 opacity-0",
      )}
    >
      {tip && visible ? (
        <output className="relative mb-2 flex max-w-[15rem] items-start gap-2 border border-ih-line bg-ds-ivory p-3 pr-2 text-ds-ink shadow-lg">
          <p className="ds-small">{t("tip")}</p>
          <button
            type="button"
            onClick={dismissTip}
            aria-label={t("closeTip")}
            className="flex size-8 shrink-0 items-center justify-center rounded-ds hover:bg-ds-linen"
          >
            <Icon name="close" size={16} weight={300} />
          </button>
        </output>
      ) : null}
      <button
        type="button"
        tabIndex={visible ? 0 : -1}
        aria-label={t("label")}
        onClick={() => {
          dismissTip();
          open({ source: "floating" });
        }}
        className="relative flex size-14 items-center justify-center rounded-full bg-ds-ink text-ds-ivory shadow-xl ring-1 ring-ds-ivory/15 transition-colors hover:bg-ds-ink-soft"
      >
        <Icon name="whatsapp" size={24} />
        <span
          aria-hidden
          className="absolute top-3 right-3 size-2.5 rounded-full bg-ds-ink ring-2 ring-ds-ink"
        />
      </button>
    </div>
  );
}
