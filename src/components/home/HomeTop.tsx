/**
 * Home: hero with search card, and the "best offers" room carousel
 * (redesign/26, after the Behance "Inhouse" main page). All data from the
 * dashboard. The search card goes to the chosen room's page, or filters
 * the offers below by residence and budget.
 */

"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { Button, ButtonLink, IconButton } from "@/components/ds/Button";
import { Select } from "@/components/ds/Fields";
import { Reveal, stagger } from "@/components/ds/Reveal";
import { Icon } from "@/components/shared/Icon";
import { useEnquiry } from "@/components/site/Enquiry";
import {
  listedRooms,
  monthlyPrice,
  residencePhoto,
  roomHref,
  roomPhotos,
} from "@/components/site/site-data";
import { Link, useRouter } from "@/i18n/routing";
import type { Kost, RoomType } from "@/lib/types";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/utils/format";
import { trackWhatsApp, whatsappUrl } from "@/lib/whatsapp";

export const BUDGETS = [1_500_000, 2_000_000, 3_000_000, 5_000_000];

export interface OfferFilter {
  residence: string;
  budget: number;
}

/** Start offset for a `ds-rise` entrance. */
const delay = (ms: number) =>
  ({ "--ds-delay": `${ms}ms` }) as React.CSSProperties;

export function HomeHero({
  kosts,
  photo,
  onFilter,
}: {
  kosts: Kost[];
  photo?: string;
  onFilter: (f: OfferFilter) => void;
}) {
  const t = useTranslations("homePage.ih.hero");
  const router = useRouter();
  const [residence, setResidence] = useState("");
  const [room, setRoom] = useState("");
  const [budget, setBudget] = useState("");
  const city = kosts[0]?.location.city ?? "Medan";
  const scoped = kosts.filter((k) => !residence || k.slug === residence);
  const rooms = scoped.flatMap((k) =>
    listedRooms(k).map((r) => ({ k, r, key: `${k.slug}/${r.slug}` })),
  );

  function search(e: React.FormEvent) {
    e.preventDefault();
    const pick = rooms.find((x) => x.key === room);
    if (pick) {
      router.push(roomHref(pick.k, pick.r));
      return;
    }
    onFilter({ residence, budget: Number(budget) || 0 });
    document.getElementById("offers")?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <section aria-labelledby="hero-title" className="px-2 pt-[76px] sm:px-4">
      <div className="relative mx-auto max-w-[1360px]">
        <div className="relative isolate flex min-h-[560px] flex-col items-center overflow-hidden rounded-[28px] bg-ih-gray px-4 pt-16 text-center sm:min-h-[640px] lg:pt-20">
          {photo ? (
            <Image
              src={photo}
              alt=""
              fill
              priority
              sizes="100vw"
              className="ds-kenburns -z-20 object-cover"
            />
          ) : null}
          {/* White wash at the top keeps the dark headline readable on any photo. */}
          <div
            aria-hidden
            className="absolute inset-x-0 top-0 -z-10 h-2/3 bg-gradient-to-b from-white/90 via-white/55 to-transparent"
          />
          <h1
            id="hero-title"
            className="font-ih-display text-[44px] leading-[0.95] font-medium tracking-[-0.03em] text-ds-ink sm:text-[64px] lg:text-[84px]"
          >
            <span className="ds-rise block">{t("title1")}</span>
            <span className="ds-rise block text-ds-ink/70" style={delay(120)}>
              {t("title2", { city })}
            </span>
          </h1>
          <p
            style={delay(240)}
            className="ds-rise mt-5 max-w-md font-ih-sans text-[15px] leading-relaxed text-ds-ink/80"
          >
            {t("line", { count: kosts.length, city })}
          </p>
        </div>

        <form
          onSubmit={search}
          aria-label={t("searchLabel")}
          style={delay(360)}
          className="ds-rise relative z-10 mx-3 -mt-24 flex flex-col gap-3 rounded-[22px] bg-white p-4 shadow-[0_18px_50px_-20px_rgba(20,24,43,0.35)] sm:mx-auto sm:max-w-[900px] md:flex-row md:items-end md:p-5"
        >
          <Select
            id="hs-residence"
            label={t("residence")}
            icon="location_on"
            value={residence}
            onChange={(v) => {
              setResidence(v);
              setRoom("");
            }}
            placeholder={t("any")}
            options={kosts.map((k) => ({ value: k.slug, label: k.name }))}
            className="flex-1"
          />
          <Select
            id="hs-room"
            label={t("room")}
            icon="bed"
            value={room}
            onChange={setRoom}
            placeholder={t("any")}
            options={rooms.map(({ k, r, key }) => ({
              value: key,
              label:
                kosts.length > 1 && !residence
                  ? `${r.name} · ${k.name}`
                  : r.name,
            }))}
            className="flex-1"
          />
          <Select
            id="hs-budget"
            label={t("budget")}
            icon="payments"
            value={budget}
            onChange={setBudget}
            placeholder={t("any")}
            options={BUDGETS.map((b) => ({
              value: String(b),
              label: t("upTo", { price: formatCurrency(b, { compact: true }) }),
            }))}
            className="flex-1"
          />
          <Button type="submit" icon="search" className="px-8">
            {t("search")}
          </Button>
        </form>
      </div>
    </section>
  );
}

function OfferCard({
  kost,
  room,
  index,
}: {
  kost: Kost;
  room: RoomType;
  index: number;
}) {
  const t = useTranslations("homePage.ih.offers");
  const { open } = useEnquiry();
  const photos = roomPhotos(room);
  const photo = photos[0] ?? residencePhoto(kost);
  const price = monthlyPrice(room);
  const specs = [
    room.size ? { icon: "square_foot", label: `${room.size} m²` } : null,
    room.maxOccupants
      ? { icon: "group", label: t("guests", { count: room.maxOccupants }) }
      : null,
    room.web.bathroom
      ? { icon: "shower", label: t(`bath.${room.web.bathroom}`) }
      : null,
  ].filter(Boolean) as { icon: string; label: string }[];

  return (
    <li
      style={stagger(index)}
      className="w-[78vw] max-w-[300px] shrink-0 snap-start"
    >
      <div className="ds-lift h-full rounded-[20px] border border-ih-line bg-white p-2">
        <Link href={roomHref(kost, room)} className="group block">
          <span className="relative block aspect-[4/3] overflow-hidden rounded-[14px] bg-ih-gray">
            {photo ? (
              <Image
                src={photo}
                alt={t("photoAlt", { room: room.name, name: kost.name })}
                fill
                sizes="300px"
                className="ds-zoom object-cover"
              />
            ) : null}
            {photos.length > 1 ? (
              <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-black/45 px-2 py-0.5 font-ih-sans text-[12px] text-white backdrop-blur">
                <Icon name="photo_camera" size={14} weight={300} />
                {photos.length}
              </span>
            ) : null}
            <span
              className={cn(
                "absolute top-2.5 right-2.5 rounded-full px-2.5 py-0.5 font-ih-sans text-[12px] backdrop-blur",
                room.availableCount > 0
                  ? "bg-white/85 text-ds-ink"
                  : "bg-ds-ink/70 text-white",
              )}
            >
              {room.availableCount > 0 ? t("available") : t("waitlist")}
            </span>
          </span>
          <span className="flex items-start justify-between gap-3 px-2 pt-3">
            <span className="font-ih-sans text-[15px] font-medium leading-snug text-ds-ink">
              {room.name}
            </span>
            {price > 0 ? (
              <span className="inline-flex shrink-0 items-center gap-1 font-ih-sans text-[14px] text-ds-ink">
                <Icon name="sell" size={15} weight={300} />
                {formatCurrency(price, { compact: true })}
              </span>
            ) : null}
          </span>
          <span className="mt-1 flex items-center gap-1 px-2 font-ih-sans text-[13px] text-ih-muted">
            <Icon name="location_on" size={14} weight={300} />
            {kost.name}, {kost.location.city}
          </span>
          {specs.length > 0 ? (
            <span className="mt-3 flex flex-wrap gap-x-4 gap-y-1 px-2 font-ih-sans text-[12px] text-ih-muted">
              {specs.map((s) => (
                <span key={s.icon} className="inline-flex items-center gap-1">
                  <Icon name={s.icon} size={14} weight={300} />
                  {s.label}
                </span>
              ))}
            </span>
          ) : null}
        </Link>
        <div className="mt-3 grid grid-cols-2 gap-1.5">
          <ButtonLink
            external
            variant="soft"
            icon="calendar_month"
            className="px-3"
            href={whatsappUrl(
              t("viewingMessage", { room: room.name, name: kost.name }),
            )}
            onClick={() =>
              trackWhatsApp({
                ctaLocation: "home_offer_viewing",
                property: kost.name,
                room: room.name,
              })
            }
          >
            {t("viewing")}
          </ButtonLink>
          <Button
            variant="soft"
            icon="chat"
            className="px-3"
            onClick={() =>
              open({
                residence: kost.name,
                room: room.name,
                source: "home_offer_contact",
              })
            }
          >
            {t("contact")}
          </Button>
        </div>
      </div>
    </li>
  );
}

export function HomeOffers({
  kosts,
  filter,
  onClear,
}: {
  kosts: Kost[];
  filter: OfferFilter;
  onClear: () => void;
}) {
  const t = useTranslations("homePage.ih.offers");
  const track = useRef<HTMLElement>(null);
  const all = kosts.flatMap((k) => listedRooms(k).map((room) => ({ k, room })));
  const rooms = all
    .filter(({ k }) => !filter.residence || k.slug === filter.residence)
    .filter(
      ({ room }) =>
        !filter.budget ||
        (monthlyPrice(room) > 0 && monthlyPrice(room) <= filter.budget),
    )
    .sort(
      (a, b) =>
        Number(b.room.availableCount > 0) - Number(a.room.availableCount > 0) ||
        monthlyPrice(a.room) - monthlyPrice(b.room),
    );
  if (all.length === 0) return null;
  const filtered = Boolean(filter.residence || filter.budget);
  const scroll = (dir: 1 | -1) =>
    track.current?.scrollBy({
      left: dir * 320,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });

  return (
    <section
      id="offers"
      aria-labelledby="offers-title"
      className="scroll-mt-24 pt-20 lg:pt-28"
    >
      <Reveal className="mx-auto flex max-w-[1360px] items-end justify-between gap-6 px-4 sm:px-8">
        <div>
          <h2
            id="offers-title"
            className="font-ih-display text-[34px] leading-none font-medium tracking-[-0.02em] text-ds-ink sm:text-[44px]"
          >
            {t("title")}
          </h2>
          <p className="mt-3 font-ih-sans text-[14px] text-ih-muted">
            {filtered ? (
              <>
                {t("filtered", { count: rooms.length })}{" "}
                <button
                  type="button"
                  onClick={onClear}
                  className="text-ds-ink underline underline-offset-4"
                >
                  {t("clear")}
                </button>
              </>
            ) : (
              t("line")
            )}
          </p>
        </div>
        <div className="hidden gap-2 sm:flex">
          {([-1, 1] as const).map((d) => (
            <IconButton
              key={d}
              variant="primary"
              icon={d < 0 ? "chevron_left" : "chevron_right"}
              label={d < 0 ? t("prev") : t("next")}
              onClick={() => scroll(d)}
            />
          ))}
        </div>
      </Reveal>
      {rooms.length === 0 ? (
        <p className="mx-auto mt-10 max-w-[1360px] px-4 font-ih-sans text-ih-muted sm:px-8">
          {t("none")}
        </p>
      ) : (
        <Reveal
          as="ul"
          group
          // A new search remounts the list so the cards cascade in again.
          key={`${filter.residence}|${filter.budget}`}
          ref={track}
          className="mx-auto mt-8 flex max-w-[1360px] snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-2 [scrollbar-width:none] sm:scroll-px-8 sm:px-8"
        >
          {rooms.map(({ k, room }, i) => (
            <OfferCard key={room.id} kost={k} room={room} index={i} />
          ))}
        </Reveal>
      )}
      <div className="mt-8 flex justify-center">
        <ButtonLink href="/residences">{t("more")}</ButtonLink>
      </div>
    </section>
  );
}
