/**
 * Full-screen photo lightbox (redesign/10, 12, 16): ink backdrop, arrows,
 * swipe, ← → and Esc, counter, captions, thumbnail strip, focus trapped
 * (Radix Dialog) and returned to the opener on close. `actions` renders
 * per-photo buttons (gallery: "View this room", "Ask about this").
 */

"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { Dialog } from "radix-ui";
import { type ReactNode, useEffect, useRef } from "react";
import { Icon } from "@/components/shared/Icon";
import { cn } from "@/lib/utils";
import { iconButtonClass } from "./Button";

export interface LightboxPhoto {
  src: string;
  alt: string;
  caption?: string;
}

export function Lightbox({
  photos,
  index,
  onIndex,
  onClose,
  actions,
}: {
  photos: LightboxPhoto[];
  /** Open photo, or null when closed. */
  index: number | null;
  onIndex: (i: number) => void;
  onClose: () => void;
  actions?: (photo: LightboxPhoto, i: number) => ReactNode;
}) {
  const t = useTranslations("site.lightbox");
  const touchX = useRef<number | null>(null);
  const open = index !== null;
  const i = index ?? 0;
  const photo = photos[i];
  const go = (d: number) => onIndex((i + d + photos.length) % photos.length);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") onIndex((i + 1) % photos.length);
      if (e.key === "ArrowLeft")
        onIndex((i - 1 + photos.length) % photos.length);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, i, photos.length, onIndex]);

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Content
          className="ds ds-dark fixed inset-0 z-[70] flex flex-col bg-ds-ink text-ds-ivory outline-none"
          onTouchStart={(e) => {
            touchX.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            const start = touchX.current;
            const end = e.changedTouches[0]?.clientX;
            if (start != null && end != null && Math.abs(end - start) > 50)
              go(end < start ? 1 : -1);
            touchX.current = null;
          }}
        >
          <div className="flex items-center justify-between px-4 py-3 sm:px-6">
            <p className="ds-small tabular-nums text-ds-ivory/75">
              {t("counter", { n: i + 1, total: photos.length })}
            </p>
            <Dialog.Title className="sr-only">{t("title")}</Dialog.Title>
            <Dialog.Close
              aria-label={t("close")}
              className={iconButtonClass("secondary", true)}
            >
              <Icon name="close" size={24} weight={300} />
            </Dialog.Close>
          </div>
          <div className="relative min-h-0 flex-1">
            {photo ? (
              <Image
                key={photo.src}
                src={photo.src}
                alt={photo.alt}
                fill
                sizes="100vw"
                className="object-contain"
              />
            ) : null}
            {photos.length > 1 ? (
              <>
                <button
                  type="button"
                  onClick={() => go(-1)}
                  aria-label={t("prev")}
                  className={cn(
                    iconButtonClass("primary", true),
                    "absolute top-1/2 left-2 -translate-y-1/2 sm:left-6",
                  )}
                >
                  <Icon name="arrow_back" size={22} weight={300} />
                </button>
                <button
                  type="button"
                  onClick={() => go(1)}
                  aria-label={t("next")}
                  className={cn(
                    iconButtonClass("primary", true),
                    "absolute top-1/2 right-2 -translate-y-1/2 sm:right-6",
                  )}
                >
                  <Icon name="arrow_forward" size={22} weight={300} />
                </button>
              </>
            ) : null}
          </div>
          <div className="px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
            <Dialog.Description className="ds-small min-h-6 text-center text-ds-ivory/85">
              {photo?.caption || photo?.alt}
            </Dialog.Description>
            {photo && actions ? (
              <div className="mt-3 flex flex-wrap justify-center gap-3">
                {actions(photo, i)}
              </div>
            ) : null}
            {photos.length > 1 ? (
              <ul className="mt-4 flex justify-center gap-2 overflow-x-auto pb-1">
                {photos.map((p, j) => (
                  <li key={p.src} className="shrink-0">
                    <button
                      type="button"
                      onClick={() => onIndex(j)}
                      aria-label={t("show", { n: j + 1 })}
                      aria-current={j === i}
                      className={cn(
                        "relative block h-12 w-16 overflow-hidden transition-opacity",
                        j === i
                          ? "ring-2 ring-white"
                          : "opacity-50 hover:opacity-100",
                      )}
                    >
                      <Image
                        src={p.src}
                        alt=""
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
