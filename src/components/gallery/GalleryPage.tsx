/**
 * Gallery (redesign/15, plan redesign/16) at /gallery: every property and
 * room photo from the dashboard. Filters sync to ?residence=&space= so a
 * view can be shared. Space is "rooms" for room-type photos and
 * "building" for property photos until per-photo tags exist (G-b).
 * Tiles use fixed aspect ratios, so nothing shifts while photos load.
 */

"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { ButtonLink, buttonClass } from "@/components/ds/Button";
import { chipClass } from "@/components/ds/Fields";
import { Lightbox } from "@/components/ds/Lightbox";
import { CompactHero } from "@/components/ds/PageParts";
import { CtaBand } from "@/components/site/CtaBand";
import { SiteShell } from "@/components/site/SiteShell";
import {
  residencePhoto,
  residencePhotos,
  roomHref,
  roomPhotos,
} from "@/components/site/site-data";
import { useKosts } from "@/lib/hooks/use-kost-data";
import type { Kost, RoomType } from "@/lib/types";
import { cn } from "@/lib/utils";
import { trackWhatsApp, whatsappUrl } from "@/lib/whatsapp";

const BATCH = 18;
const SPACES = ["all", "rooms", "building"] as const;
type Space = (typeof SPACES)[number];

interface Photo {
  src: string;
  alt: string;
  kost: Kost;
  room?: RoomType;
  space: Exclude<Space, "all">;
}

function readQuery() {
  const q = new URLSearchParams(window.location.search);
  const space = q.get("space") as Space | null;
  return {
    residence: q.get("residence") ?? "all",
    space: space && SPACES.includes(space) ? space : "all",
  };
}

export function GalleryPage() {
  const t = useTranslations("galleryPage");
  const tn = useTranslations("site.nav");
  const reduce = useReducedMotion();
  const { data: kosts } = useKosts();
  const [residence, setResidence] = useState("all");
  const [space, setSpace] = useState<Space>("all");
  const [shown, setShown] = useState(BATCH);
  const [open, setOpen] = useState<number | null>(null);

  useEffect(() => {
    const q = readQuery();
    setResidence(q.residence);
    setSpace(q.space);
  }, []);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    residence === "all" ? q.delete("residence") : q.set("residence", residence);
    space === "all" ? q.delete("space") : q.set("space", space);
    const qs = q.toString();
    window.history.replaceState(
      window.history.state,
      "",
      `${window.location.pathname}${qs ? `?${qs}` : ""}`,
    );
  }, [residence, space]);

  const all = useMemo<Photo[]>(() => {
    const seen = new Set<string>();
    const list: Photo[] = [];
    for (const k of kosts) {
      for (const [i, src] of residencePhotos(k).entries()) {
        if (seen.has(src)) continue;
        seen.add(src);
        list.push({
          src,
          kost: k,
          space: "building",
          alt: t("altBuilding", { name: k.name, n: i + 1 }),
        });
      }
      for (const r of k.roomTypes) {
        for (const [i, src] of roomPhotos(r).entries()) {
          if (seen.has(src)) continue;
          seen.add(src);
          list.push({
            src,
            kost: k,
            room: r,
            space: "rooms",
            alt: t("altRoom", { room: r.name, name: k.name, n: i + 1 }),
          });
        }
      }
    }
    return list;
  }, [kosts, t]);

  const filtered = all.filter(
    (p) =>
      (residence === "all" || p.kost.slug === residence) &&
      (space === "all" || p.space === space),
  );
  const visible = filtered.slice(0, shown);
  const chip = chipClass;

  return (
    <SiteShell>
      <CompactHero
        eyebrow={t("eyebrow")}
        title={t.rich("title", { em: (c) => <em>{c}</em> })}
        crumbs={[{ label: tn("home"), href: "/" }, { label: tn("gallery") }]}
        tint={kosts[0] ? residencePhoto(kosts[0]) : undefined}
      />

      <div className="sticky top-[72px] z-30 border-b border-ih-line bg-ds-ivory/95 backdrop-blur">
        <div className="ds-container flex flex-wrap gap-x-8 gap-y-3 py-4">
          <fieldset className="flex flex-wrap items-center gap-2">
            <legend className="sr-only">{t("residence")}</legend>
            {[{ slug: "all", name: t("all") }, ...kosts].map((k) => (
              <button
                key={k.slug}
                type="button"
                aria-pressed={residence === k.slug}
                onClick={() => {
                  setResidence(k.slug);
                  setShown(BATCH);
                }}
                className={chip(residence === k.slug)}
              >
                {k.name}
              </button>
            ))}
          </fieldset>
          <fieldset className="flex flex-wrap items-center gap-2">
            <legend className="sr-only">{t("space")}</legend>
            {SPACES.map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={space === s}
                onClick={() => {
                  setSpace(s);
                  setShown(BATCH);
                }}
                className={chip(space === s)}
              >
                {t(`spaces.${s}`)}
              </button>
            ))}
          </fieldset>
        </div>
      </div>

      <section aria-label={t("grid")} className="ds-container py-12 lg:py-16">
        {visible.length === 0 ? (
          <p className="ds-body text-ds-stone">{t("empty")}</p>
        ) : (
          <motion.ul
            layout={!reduce}
            className="columns-1 gap-4 sm:columns-2 lg:columns-3"
          >
            <AnimatePresence initial={false}>
              {visible.map((p, n) => (
                <motion.li
                  key={p.src}
                  layout={!reduce}
                  initial={reduce ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={reduce ? undefined : { opacity: 0 }}
                  transition={{ duration: 0.35 }}
                  className="mb-4 break-inside-avoid"
                >
                  <button
                    type="button"
                    onClick={() => setOpen(n)}
                    aria-label={p.alt}
                    className={cn(
                      "group relative block w-full overflow-hidden rounded-[20px] bg-ds-linen",
                      n % 4 === 1 || n % 4 === 2
                        ? "aspect-[3/2]"
                        : "aspect-[4/5]",
                    )}
                  >
                    <Image
                      src={p.src}
                      alt={p.alt}
                      fill
                      sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                      className="ds-zoom object-cover"
                    />
                    <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-ds-ink/70 to-transparent p-4 text-left opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
                      <span className="ds-small text-ds-ivory">
                        {p.room?.name ?? t(`spaces.${p.space}`)}
                      </span>
                      <span className="ds-small bg-ih-gray px-2.5 py-0.5 text-ds-ink">
                        {p.kost.name}
                      </span>
                    </span>
                  </button>
                </motion.li>
              ))}
            </AnimatePresence>
          </motion.ul>
        )}
        {filtered.length > shown ? (
          <div className="mt-10 flex justify-center">
            <button
              type="button"
              onClick={() => setShown((s) => s + BATCH)}
              className={buttonClass({ variant: "secondary" })}
            >
              {t("more", { count: filtered.length - shown })}
            </button>
          </div>
        ) : null}
      </section>

      <Lightbox
        photos={visible.map((p) => ({
          src: p.src,
          alt: p.alt,
          caption: `${p.room ? `${p.room.name} · ` : ""}${p.kost.name}`,
        }))}
        index={open}
        onIndex={setOpen}
        onClose={() => setOpen(null)}
        actions={(_, i) => {
          const p = visible[i];
          if (!p) return null;
          const what = p.room?.name ?? t(`spaces.${p.space}`);
          return (
            <>
              {p.room ? (
                <ButtonLink
                  href={roomHref(p.kost, p.room)}
                  variant="secondary"
                  onDark
                >
                  {t("viewRoom")}
                </ButtonLink>
              ) : null}
              <ButtonLink
                href={whatsappUrl(t("askMessage", { what, name: p.kost.name }))}
                external
                variant="whatsapp"
                onDark
                onClick={() =>
                  trackWhatsApp({
                    ctaLocation: "gallery_lightbox",
                    property: p.kost.name,
                    room: p.room?.name,
                  })
                }
              >
                {t("ask")}
              </ButtonLink>
            </>
          );
        }}
      />

      <CtaBand
        image={kosts[1] ? residencePhoto(kosts[1]) : undefined}
        eyebrow={t("cta.eyebrow")}
        title={t.rich("cta.title", { em: (c) => <em>{c}</em> })}
        button={t("cta.button")}
        source="gallery_cta"
      />
    </SiteShell>
  );
}
