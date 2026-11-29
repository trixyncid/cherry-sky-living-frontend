/**
 * Room detail (redesign/11, plan redesign/12) at /residences/[slug]/[room].
 * One page per room type. Long stays show the same monthly price (K1 option
 * a: the site never promises a price billing won't charge). Sections
 * without data yet are left out: included checklist (K5), shared spaces (K6).
 */

"use client";

import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Button, ButtonLink } from "@/components/ds/Button";
import {
  MonthPicker,
  SEGMENT_TRACK,
  segmentClass,
} from "@/components/ds/Fields";
import { Breadcrumbs } from "@/components/ds/PageParts";
import { PhotoMosaic } from "@/components/ds/PhotoMosaic";
import { AmenityItem, Badge } from "@/components/ds/Primitives";
import { Reveal } from "@/components/ds/Reveal";
import { SectionIntro } from "@/components/ds/SectionIntro";
import { Icon } from "@/components/shared/Icon";
import { CtaBand } from "@/components/site/CtaBand";
import { useEnquiryCopy } from "@/components/site/Enquiry";
import { MobileEnquireBar } from "@/components/site/MobileEnquireBar";
import { SiteShell } from "@/components/site/SiteShell";
import {
  listedRooms,
  minStay,
  monthlyPrice,
  pick,
  residenceHref,
  residencePhoto,
  roomHref,
  roomPhotos,
} from "@/components/site/site-data";
import { Link } from "@/i18n/routing";
import { useKosts } from "@/lib/hooks/use-kost-data";
import type { Kost, RoomType } from "@/lib/types";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/utils/format";
import { openWhatsApp } from "@/lib/whatsapp";

const em = (c: React.ReactNode) => <em>{c}</em>;
const STAYS = ["1", "3", "6", "12"] as const;

function BookingCard({ kost, room }: { kost: Kost; room: RoomType }) {
  const t = useTranslations("roomPage.card");
  const te = useTranslations("site.enquiry");
  const copy = useEnquiryCopy();
  const [stay, setStay] = useState<(typeof STAYS)[number]>("1");
  const [moveIn, setMoveIn] = useState("");
  const price = monthlyPrice(room);
  const vacant = room.availableCount > 0;
  const month = moveIn ? copy.formatMonth(moveIn) : "";

  const reserve = () =>
    openWhatsApp(
      vacant
        ? t("reserveMessage", {
            room: room.name,
            name: kost.name,
            month: month || t("flexible"),
            months: Number(stay),
          })
        : t("waitlistMessage", { room: room.name, name: kost.name }),
      {
        ctaLocation: vacant ? "room_card_reserve" : "room_card_waitlist",
        property: kost.name,
        room: room.name,
      },
    );

  return (
    <div className="rounded-[20px] border border-ih-line bg-white p-6">
      <p className="text-ds-stone">
        {price > 0 ? (
          t.rich("price", {
            price: formatCurrency(price),
            strong: (c) => (
              <span className="font-ds-display text-4xl font-medium text-ds-ink">
                {c}
              </span>
            ),
          })
        ) : (
          <span className="ds-small">{t("ask")}</span>
        )}
      </p>
      <fieldset className="mt-5">
        <legend className="ds-eyebrow mb-2 text-[11px]">{te("stay")}</legend>
        <div className={cn("grid-cols-4", SEGMENT_TRACK)}>
          {STAYS.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={stay === s}
              onClick={() => setStay(s)}
              className={segmentClass(stay === s)}
            >
              {t(`stayShort.${s}`)}
            </button>
          ))}
        </div>
      </fieldset>
      <p className="ds-small mt-5 flex items-center gap-2 text-ds-ink">
        <span
          aria-hidden
          className={cn(
            "size-2 rounded-full",
            vacant ? "bg-emerald-600" : "bg-ih-line",
          )}
        />
        {vacant ? t("availableNow") : t("fullNow")}
      </p>
      <MonthPicker
        id="rm-month"
        label={te("moveIn")}
        value={moveIn}
        onChange={setMoveIn}
        placeholder={te("pickMonth")}
        className="mt-5"
      />
      <Button variant="whatsapp" full onClick={reserve} className="mt-5">
        {vacant ? t("reserve") : t("waitlist")}
      </Button>
      <Button
        variant="secondary"
        full
        icon="calendar_month"
        className="mt-3"
        onClick={() =>
          openWhatsApp(
            t("viewingMessage", { room: room.name, name: kost.name }),
            {
              ctaLocation: "room_card_viewing",
              property: kost.name,
              room: room.name,
            },
          )
        }
      >
        {t("viewing")}
      </Button>
      <p className="ds-small mt-4 text-ds-stone">{t("smallPrint")}</p>
    </div>
  );
}

function RoomCard({ kost, room }: { kost: Kost; room: RoomType }) {
  const t = useTranslations("roomPage.other");
  const photo = roomPhotos(room)[0] ?? residencePhoto(kost);
  const price = monthlyPrice(room);
  return (
    <li className="w-[78vw] max-w-[20rem] shrink-0 snap-start">
      <Link href={roomHref(kost, room)} className="group block">
        <span className="relative block aspect-[4/5] overflow-hidden rounded-[20px] bg-ds-linen">
          {photo ? (
            <Image
              src={photo}
              alt=""
              fill
              sizes="320px"
              className="ds-zoom object-cover"
            />
          ) : null}
        </span>
        <span className="ds-eyebrow mt-4 block">{kost.name}</span>
        <span className="ds-h4 mt-1 block">{room.name}</span>
        {price > 0 ? (
          <span className="ds-small mt-1 block text-ds-stone">
            {t("from", { price: formatCurrency(price) })}
          </span>
        ) : null}
      </Link>
    </li>
  );
}

export function RoomPage({
  slug,
  roomSlug,
}: {
  slug: string;
  roomSlug: string;
}) {
  const t = useTranslations("roomPage");
  const tn = useTranslations("site.nav");
  const locale = useLocale();
  const { data: kosts } = useKosts();
  const kost = kosts.find((k) => k.slug === slug);
  const room = kost?.roomTypes.find((r) => r.slug === roomSlug);
  if (!kost || !room) return null;

  const price = monthlyPrice(room);
  const tagline = pick(locale, room.web.taglineId, room.web.taglineEn);
  const description = pick(locale, room.description, room.web.descriptionEn);
  const features = room.web.features ?? [];
  const photos = roomPhotos(room).map((src, i) => ({
    src,
    alt: t("photoAlt", { room: room.name, name: kost.name, n: i + 1 }),
  }));
  const others = listedRooms(kost).filter((r) => r.id !== room.id);
  const otherKost = kosts.find((k) => k.id !== kost.id);
  const otherRoom = otherKost ? listedRooms(otherKost)[0] : undefined;

  const specs = [
    room.size ? { icon: "square_foot", label: `${room.size} m²` } : null,
    room.web.bedType
      ? { icon: "bed", label: t(`bed.${room.web.bedType}`) }
      : null,
    room.web.bathroom
      ? { icon: "shower", label: t(`bath.${room.web.bathroom}`) }
      : null,
    room.maxOccupants > 0
      ? { icon: "group", label: t("occupants", { count: room.maxOccupants }) }
      : null,
  ].filter(Boolean) as { icon: string; label: string }[];

  return (
    <SiteShell mobileBar>
      <div className="ds-container pt-[96px] pb-8 lg:pt-[112px]">
        <Breadcrumbs
          items={[
            { label: tn("home"), href: "/" },
            { label: tn("residences"), href: "/residences" },
            { label: kost.name, href: residenceHref(kost) },
            { label: room.name },
          ]}
        />
      </div>

      <div className="ds-container grid gap-12 pb-20 lg:grid-cols-12 lg:gap-6">
        <div className="lg:col-span-8">
          <PhotoMosaic photos={photos} variant="strip" />
        </div>
        <aside className="hidden lg:col-span-4 lg:row-span-3 lg:block">
          <div className="sticky top-[112px]">
            <BookingCard kost={kost} room={room} />
          </div>
        </aside>

        <div className="lg:col-span-8">
          <p className="ds-eyebrow">
            {kost.name} · {kost.location.city}
          </p>
          <h1 className="ds-h1 mt-3">{room.name}</h1>
          {tagline ? (
            <p className="mt-3 font-ds-display text-2xl text-ds-stone">
              {tagline}
            </p>
          ) : null}
          {specs.length > 0 ? (
            <ul className="mt-8 flex flex-wrap gap-x-8 gap-y-3 border-y border-ih-line py-5">
              {specs.map((s) => (
                <li
                  key={s.icon}
                  className="ds-small flex items-center gap-2 text-ds-ink"
                >
                  <Icon
                    name={s.icon}
                    size={20}
                    weight={200}
                    className="text-ds-champagne-deep"
                  />
                  {s.label}
                </li>
              ))}
            </ul>
          ) : null}

          {description ? (
            <section aria-labelledby="room-desc" className="mt-14">
              <h2 id="room-desc" className="ds-h2">
                {t.rich("descTitle", { em })}
              </h2>
              <p className="ds-body mt-5 max-w-[68ch] whitespace-pre-line text-ds-stone">
                {description}
              </p>
            </section>
          ) : null}

          {features.length > 0 ? (
            <section aria-labelledby="room-in" className="mt-14">
              <h2 id="room-in" className="ds-h2">
                {t.rich("inTitle", { em })}
              </h2>
              <ul className="mt-8 grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3">
                {features.map((f) => (
                  <li key={`${f.id}-${f.en}`}>
                    <AmenityItem
                      icon="check_circle"
                      label={pick(locale, f.id, f.en)}
                    />
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section aria-labelledby="room-price" className="mt-14">
            <h2 id="room-price" className="ds-h2">
              {t.rich("priceTitle", { em })}
            </h2>
            <table className="mt-6 w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-ih-line">
                  <th scope="col" className="ds-eyebrow py-3 font-medium">
                    {t("table.stay")}
                  </th>
                  <th scope="col" className="ds-eyebrow py-3 font-medium">
                    {t("table.monthly")}
                  </th>
                  <th scope="col" className="ds-eyebrow py-3 font-medium">
                    {t("table.deposit")}
                  </th>
                </tr>
              </thead>
              <tbody className="ds-body">
                {STAYS.map((s) => (
                  <tr key={s} className="border-b border-ih-line">
                    <td className="py-3">{t(`stayLong.${s}`)}</td>
                    <td className="py-3">
                      {price > 0 ? formatCurrency(price) : "—"}
                    </td>
                    <td className="py-3">
                      {kost.deposit ? formatCurrency(kost.deposit) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="ds-small mt-4 max-w-[68ch] text-ds-stone">
              {t(`note.${minStay(kost)}`)}
              {kost.paymentDueDay
                ? ` ${t("note.due", { day: kost.paymentDueDay })}`
                : ""}
            </p>
          </section>
        </div>
      </div>

      {others.length > 0 || otherRoom ? (
        <section
          aria-labelledby="other-rooms"
          className="ds-section bg-ds-linen"
        >
          <div className="ds-container">
            <SectionIntro
              id="other-rooms"
              eyebrow={t("other.eyebrow")}
              title={t.rich("other.title", { em, name: kost.name })}
            />
          </div>
          <Reveal>
            <ul className="mt-10 flex snap-x snap-mandatory gap-6 overflow-x-auto scroll-px-4 px-4 pb-4 sm:scroll-px-6 sm:px-6 xl:scroll-px-[calc((100vw-1280px)/2)] xl:px-[calc((100vw-1280px)/2)]">
              {others.map((r) => (
                <RoomCard key={r.id} kost={kost} room={r} />
              ))}
              {otherKost && otherRoom ? (
                <RoomCard kost={otherKost} room={otherRoom} />
              ) : null}
            </ul>
          </Reveal>
        </section>
      ) : null}

      <CtaBand
        image={roomPhotos(room)[1] ?? residencePhoto(kost)}
        eyebrow={room.name}
        title={t.rich("cta.title", { em })}
        source="room_cta"
        actions={
          <ButtonLink href={residenceHref(kost)} variant="secondary" onDark>
            {t("cta.back", { name: kost.name })}
          </ButtonLink>
        }
      />
      <div className="h-20 lg:hidden" aria-hidden />
      <MobileEnquireBar
        price={price}
        residence={kost.name}
        room={room.name}
        source="room_mobile_bar"
        label={room.availableCount > 0 ? t("card.reserve") : t("card.waitlist")}
      />
    </SiteShell>
  );
}
