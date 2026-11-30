/**
 * Gallery hero (redesign/10 §1, 12 §1).
 * - `mosaic` (property): desktop 1 large + up to 4 small, 560px tall.
 * - `strip` (room): large 3:2 image with a thumbnail strip.
 * Phones get a swipe carousel with a "1 / n" counter. Any photo opens the
 * lightbox.
 */

"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { Icon } from "@/components/shared/Icon";
import { cn } from "@/lib/utils";
import { buttonClass } from "./Button";
import { Lightbox, type LightboxPhoto } from "./Lightbox";

export function PhotoMosaic({
  photos,
  variant = "mosaic",
}: {
  photos: LightboxPhoto[];
  variant?: "mosaic" | "strip";
}) {
  const t = useTranslations("site.lightbox");
  const [open, setOpen] = useState<number | null>(null);
  const [current, setCurrent] = useState(0);
  const track = useRef<HTMLUListElement>(null);

  if (photos.length === 0)
    return <div aria-hidden className="h-40 bg-ds-linen lg:h-64" />;

  const tile = (i: number, className: string, sizes: string) => {
    const p = photos[i];
    if (!p) return null;
    return (
      <button
        key={p.src}
        type="button"
        onClick={() => setOpen(i)}
        aria-label={t("open", { alt: p.alt })}
        className={cn(
          "group relative overflow-hidden rounded-[20px] bg-ds-linen",
          className,
        )}
      >
        <Image
          src={p.src}
          alt={p.alt}
          fill
          sizes={sizes}
          priority={i === 0}
          className="ds-zoom object-cover"
        />
      </button>
    );
  };

  return (
    <>
      {/* Phones: swipe carousel with counter. */}
      <div className="relative overflow-hidden rounded-[20px] lg:hidden">
        <ul
          ref={track}
          onScroll={(e) => {
            const el = e.currentTarget;
            setCurrent(Math.round(el.scrollLeft / el.clientWidth));
          }}
          className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]"
        >
          {photos.map((p, i) => (
            <li
              key={p.src}
              className="relative aspect-[4/5] w-full shrink-0 snap-start sm:aspect-[3/2]"
            >
              <button
                type="button"
                onClick={() => setOpen(i)}
                aria-label={t("open", { alt: p.alt })}
                className="absolute inset-0"
              >
                <Image
                  src={p.src}
                  alt={p.alt}
                  fill
                  sizes="100vw"
                  priority={i === 0}
                  className="object-cover"
                />
              </button>
            </li>
          ))}
        </ul>
        <p className="ds-small absolute right-3 bottom-3 rounded-full bg-black/45 px-2.5 py-0.5 tabular-nums text-white backdrop-blur">
          {t("counter", { n: current + 1, total: photos.length })}
        </p>
      </div>

      {/* Desktop. */}
      <div className="relative hidden lg:block">
        {variant === "mosaic" ? (
          <div className="grid h-[560px] grid-cols-3 grid-rows-2 gap-2">
            {tile(
              0,
              photos.length > 1
                ? "col-span-2 row-span-2"
                : "col-span-3 row-span-2",
              "66vw",
            )}
            {photos.length > 1 ? (
              <div className="row-span-2 grid grid-cols-2 grid-rows-2 gap-2">
                {[1, 2, 3, 4].map((i) =>
                  photos[i] ? (
                    tile(i, "h-full w-full", "17vw")
                  ) : (
                    <div key={i} className="bg-ds-linen" />
                  ),
                )}
              </div>
            ) : null}
          </div>
        ) : (
          <div>
            {tile(0, "block aspect-[3/2] w-full", "66vw")}
            {photos.length > 1 ? (
              <ul className="mt-2 grid grid-cols-6 gap-2">
                {photos.slice(1, 7).map((p, j) => (
                  <li key={p.src}>
                    {tile(j + 1, "block aspect-[4/3] w-full", "11vw")}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        )}
        {photos.length > 1 ? (
          <button
            type="button"
            onClick={() => setOpen(0)}
            className={cn(
              buttonClass({ variant: "secondary" }),
              "absolute right-4 bottom-4 shadow-md",
            )}
          >
            <Icon name="photo_library" size={18} weight={300} />
            {t("viewAll", { count: photos.length })}
          </button>
        ) : null}
      </div>

      <Lightbox
        photos={photos}
        index={open}
        onIndex={setOpen}
        onClose={() => setOpen(null)}
      />
    </>
  );
}
