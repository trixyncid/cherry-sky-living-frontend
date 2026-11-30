/**
 * Floating WhatsApp button (redesign/03 §3). Appears once the visitor has
 * scrolled past the hero; opens the enquiry drawer. A one-time chat
 * bubble shows after 20s on the page, once per session, and hides itself
 * after 12s. Tapping the bubble opens the chat too.
 */

"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Icon } from "@/components/shared/Icon";
import { cn } from "@/lib/utils";
import { useEnquiry } from "./Enquiry";

const TIP_KEY = "csl_float_tip";

/** Remember for this session that the bubble was seen, so it stays gone. */
function markTipSeen() {
  try {
    sessionStorage.setItem(TIP_KEY, "1");
  } catch {}
}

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

  // Don't leave it covering the page: it goes away on its own.
  useEffect(() => {
    if (!(tip && visible)) return;
    const id = window.setTimeout(() => {
      setTip(false);
      markTipSeen();
    }, 12_000);
    return () => window.clearTimeout(id);
  }, [tip, visible]);

  function dismissTip() {
    setTip(false);
    markTipSeen();
  }

  function openChat() {
    dismissTip();
    open({ source: "floating" });
  }

  return (
    <div
      className={cn(
        hideOnMobile && "max-lg:hidden",
        "ds-dark fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 flex items-end gap-3 transition-[opacity,transform] duration-500 ease-ds sm:right-6 sm:bottom-6",
        visible ? "opacity-100" : "pointer-events-none translate-y-4 opacity-0",
      )}
    >
      {tip && visible ? (
        // Chat bubble: the small corner points at the button.
        <output className="ds-rise relative mb-3 flex w-[min(272px,calc(100vw-96px))] items-start rounded-[18px] rounded-br-md bg-white text-ds-ink shadow-[0_18px_40px_-18px_rgb(20_24_43/0.45)] ring-1 ring-ih-line">
          <button
            type="button"
            onClick={openChat}
            className="min-w-0 flex-1 rounded-[18px] py-3 pl-4 text-left"
          >
            <span className="block font-ih-sans text-[14px] font-medium leading-snug">
              {t("tipTitle")}
            </span>
            <span className="mt-0.5 block font-ih-sans text-[13px] leading-snug text-ih-muted">
              {t("tipLine")}
            </span>
          </button>
          <button
            type="button"
            onClick={dismissTip}
            aria-label={t("closeTip")}
            className="m-1 flex size-[40px] shrink-0 items-center justify-center rounded-full text-ih-muted transition-colors hover:bg-ih-gray hover:text-ds-ink"
          >
            <Icon name="close" size={18} weight={300} />
          </button>
        </output>
      ) : null}
      <button
        type="button"
        tabIndex={visible ? 0 : -1}
        aria-label={t("label")}
        onClick={openChat}
        className="relative flex size-14 items-center justify-center rounded-full bg-ds-ink text-ds-ivory shadow-xl ring-1 ring-ds-ivory/15 transition-colors hover:bg-ds-ink-soft"
      >
        <Icon name="whatsapp" size={24} />
      </button>
    </div>
  );
}
