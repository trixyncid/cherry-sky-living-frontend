/**
 * Property detail (redesign/09, plan redesign/10) at /residences/[slug].
 * Everything renders from the dashboard; sections with no data are left
 * out (testimonials D5, virtual tour P7).
 */

"use client";

import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Button, ButtonLink, TextLink } from "@/components/ds/Button";
import { chipClass, MonthPicker, Select } from "@/components/ds/Fields";
import { Breadcrumbs } from "@/components/ds/PageParts";
import { PhotoMosaic } from "@/components/ds/PhotoMosaic";
import { AmenityItem, Badge } from "@/components/ds/Primitives";
import { Reveal } from "@/components/ds/Reveal";
import { SectionIntro } from "@/components/ds/SectionIntro";
import { directionsUrl, PlaceMap } from "@/components/kost/PlaceMap";
import { Icon } from "@/components/shared/Icon";
import { CtaBand } from "@/components/site/CtaBand";
import { useEnquiryCopy } from "@/components/site/Enquiry";
import { MobileEnquireBar } from "@/components/site/MobileEnquireBar";
import { SiteShell } from "@/components/site/SiteShell";
import {
  fromPrice,
  listedRooms,
  minStay,
  monthlyPrice,
  pick,
  residenceHref,
  residencePhoto,
  residencePhotos,
  roomHref,
  roomPhotos,
  sizeRange,
} from "@/components/site/site-data";
import { Link } from "@/i18n/routing";
import { buildEnquiryMessage, EMPTY_ENQUIRY } from "@/lib/enquiry-message";
import { useKosts } from "@/lib/hooks/use-kost-data";
import type { Kost, RoomType } from "@/lib/types";
import type { NearbyGroup } from "@/lib/types/admin";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/utils/format";
import { openWhatsApp, trackWhatsApp, whatsappUrl } from "@/lib/whatsapp";

const em = (c: React.ReactNode) => <em>{c}</em>;
const STAYS = ["1", "3", "6", "12"] as const;
const GROUPS: NearbyGroup[] = ["transit", "offices", "daily", "dining"];

function EnquiryCard({ kost }: { kost: Kost }) {
  const t = useTranslations("residencePage.card");
  const te = useTranslations("site.enquiry");
  const copy = useEnquiryCopy();
  const [room, setRoom] = useState("");
  const [moveIn, setMoveIn] = useState("");
  const [stay, setStay] = useState("");
  const price = fromPrice(kost);
  const open = kost.availableRooms;

  return (
    <div className="rounded-[20px] border border-ih-line bg-white p-6">
      <p className="ds-small text-ds-stone">
        {price > 0
          ? t.rich("from", {
              price: formatCurrency(price),
              strong: (c) => (
                <span className="font-ds-display text-3xl font-medium text-ds-ink">
                  {c}
                </span>
              ),
            })
          : t("ask")}
      </p>
      <div className="mt-3">
        <Badge>{open > 0 ? t("available", { count: open }) : t("full")}</Badge>
      </div>
      <form
        className="mt-6 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          openWhatsApp(
            buildEnquiryMessage(
              { ...EMPTY_ENQUIRY, residence: kost.name, room, moveIn, stay },
              copy,
            ),
            {
              ctaLocation: "residence_card",
              property: kost.name,
              room: room || undefined,
            },
          );
        }}
      >
        <Select
          id="rc-room"
          label={te("room")}
          icon="bed"
          value={room}
          onChange={setRoom}
          placeholder={te("notSure")}
          options={listedRooms(kost).map((r) => ({
            value: r.name,
            label: r.name,
          }))}
        />
        <MonthPicker
          id="rc-month"
          label={te("moveIn")}
          value={moveIn}
          onChange={setMoveIn}
          placeholder={te("pickMonth")}
        />
        <Select
          id="rc-stay"
          label={te("stay")}
          icon="schedule"
          value={stay}
          onChange={setStay}
          placeholder={te("anyStay")}
          options={STAYS.map((s) => ({
            value: s,
            label: te(`stayOption.${s}`),
          }))}
        />
        <Button type="submit" variant="whatsapp" full>
          {t("check")}
        </Button>
      </form>
      <p className="ds-small mt-4 text-ds-stone">{t("reply")}</p>
      <a
        href={whatsappUrl(t("viewingMessage", { name: kost.name }))}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() =>
          trackWhatsApp({
            ctaLocation: "residence_viewing",
            property: kost.name,
          })
        }
        className="ds-small mt-2 inline-flex items-center gap-1.5 font-medium text-ds-ink underline decoration-ds-ink/30 underline-offset-4"
      >
        {t("viewing")}
      </a>
    </div>
  );
}

function RoomRow({ kost, room }: { kost: Kost; room: RoomType }) {
  const t = useTranslations("residencePage.rooms");
  const locale = useLocale();
  const photos = roomPhotos(room);
  const price = monthlyPrice(room);
  const features = (room.web.features ?? []).slice(0, 4);
  const ask = t("askMessage", { room: room.name, name: kost.name });

  return (
    <Reveal
      as="li"
      className="grid gap-6 border-t border-ih-line py-10 md:grid-cols-12 md:gap-8"
    >
      <Link
        href={roomHref(kost, room)}
        className="group relative block aspect-[4/3] overflow-hidden rounded-[20px] bg-ds-linen md:col-span-5"
        aria-label={t("view", { room: room.name })}
      >
        {photos[0] ? (
          <Image
            src={photos[0]}
            alt={t("photoAlt", { room: room.name, name: kost.name })}
            fill
            sizes="(min-width: 768px) 40vw, 100vw"
            className="ds-zoom object-cover"
          />
        ) : null}
        {photos.length > 1 ? (
          <span className="ds-small absolute right-3 bottom-3 inline-flex items-center gap-1 bg-ds-ink/75 px-2 py-1 text-ds-ivory">
            <Icon name="photo_library" size={14} weight={300} />
            {photos.length}
          </span>
        ) : null}
      </Link>
      <div className="flex flex-col md:col-span-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h3 className="ds-h3">{room.name}</h3>
          <Badge>
            {room.availableCount > 0 ? t("available") : t("waitlist")}
          </Badge>
        </div>
        <ul className="ds-small mt-3 flex flex-wrap gap-x-5 gap-y-1 text-ds-stone">
          {room.size ? <li>{room.size} m²</li> : null}
          {room.web.bedType ? <li>{t(`bed.${room.web.bedType}`)}</li> : null}
          {room.web.bathroom ? <li>{t(`bath.${room.web.bathroom}`)}</li> : null}
          {room.maxOccupants > 0 ? (
            <li>{t("occupants", { count: room.maxOccupants })}</li>
          ) : null}
        </ul>
        {features.length > 0 ? (
          <ul className="mt-5 grid grid-cols-2 gap-x-6 gap-y-2">
            {features.map((f) => (
              <li
                key={`${f.id}-${f.en}`}
                className="ds-small flex items-center gap-2 text-ds-ink"
              >
                <Icon
                  name="check"
                  size={18}
                  weight={200}
                  className="text-ds-champagne-deep"
                />
                {pick(locale, f.id, f.en)}
              </li>
            ))}
          </ul>
        ) : null}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-4 pt-7">
          <p className="ds-small text-ds-stone">
            {price > 0
              ? t.rich("from", {
                  price: formatCurrency(price),
                  strong: (c) => (
                    <span className="font-ds-display text-2xl font-medium text-ds-ink">
                      {c}
                    </span>
                  ),
                })
              : null}
          </p>
          <div className="flex flex-wrap gap-2">
            <ButtonLink
              href={roomHref(kost, room)}
              variant="secondary"
              className="px-5"
            >
              {t("viewShort")}
            </ButtonLink>
            <ButtonLink
              href={whatsappUrl(ask)}
              external
              variant="whatsapp"
              className="px-5"
              onClick={() =>
                trackWhatsApp({
                  ctaLocation: "residence_room_row",
                  property: kost.name,
                  room: room.name,
                })
              }
            >
              {t("ask")}
            </ButtonLink>
          </div>
        </div>
      </div>
    </Reveal>
  );
}

export function ResidencePage({ slug }: { slug: string }) {
  const t = useTranslations("residencePage");
  const tn = useTranslations("site.nav");
  const locale = useLocale();
  const { data: kosts } = useKosts();
  const [filter, setFilter] = useState<"all" | "private" | "now">("all");
  const [allAmenities, setAllAmenities] = useState(false);
  const [readMore, setReadMore] = useState(false);
  const kost = kosts.find((k) => k.slug === slug);
  if (!kost) return null;

  const other = kosts.find((k) => k.id !== kost.id);
  const tagline = pick(locale, kost.tagline?.id, kost.tagline?.en);
  const description = pick(
    locale,
    kost.web.descriptionId,
    kost.web.descriptionEn,
  );
  const words = description.split(/\s+/).filter(Boolean).length;
  const rooms = listedRooms(kost);
  const shownRooms = rooms.filter((r) =>
    filter === "private"
      ? r.web.bathroom === "private"
      : filter === "now"
        ? r.availableCount > 0
        : true,
  );
  const transit = (kost.web.nearby ?? []).find((n) => n.group === "transit");
  const sizes = sizeRange(kost);
  const address = [kost.location.address, kost.location.city]
    .filter(Boolean)
    .join(", ");
  const facilities = kost.facilities;
  const rules = kost.localizedRules ?? [];
  const photos = residencePhotos(kost).map((src, i) => ({
    src,
    alt: t("photoAlt", { name: kost.name, n: i + 1 }),
  }));

  const facts = [
    { icon: "bed", label: t("facts.rooms", { count: kost.totalRooms }) },
    sizes
      ? { icon: "square_foot", label: t("facts.sizes", { range: sizes }) }
      : null,
    transit?.minutes
      ? {
          icon: transit.mode === "walk" ? "directions_walk" : "directions_car",
          label: t("facts.transit", {
            minutes: transit.minutes,
            place: pick(locale, transit.id, transit.en),
          }),
        }
      : null,
  ].filter(Boolean) as { icon: string; label: string }[];

  return (
    <SiteShell mobileBar>
      <div className="ds-container pt-[96px] pb-8 lg:pt-[112px]">
        <Breadcrumbs
          items={[
            { label: tn("home"), href: "/" },
            { label: tn("residences"), href: "/residences" },
            { label: kost.name },
          ]}
        />
      </div>
      <div className="ds-container">
        <PhotoMosaic photos={photos} />
      </div>

      <div className="ds-container grid gap-12 pt-12 pb-20 lg:grid-cols-12 lg:gap-6 lg:pt-16">
        <div className="lg:col-span-8">
          <p className="ds-eyebrow">{kost.location.city}</p>
          <h1 className="ds-h1 mt-3">{kost.name}</h1>
          {tagline ? (
            <p className="mt-3 font-ds-display text-2xl text-ds-stone">
              {tagline}
            </p>
          ) : null}
          {facts.length > 0 ? (
            <ul className="mt-8 flex flex-wrap gap-x-8 gap-y-3 border-y border-ih-line py-5">
              {facts.map((f) => (
                <li
                  key={f.icon}
                  className="ds-small flex items-center gap-2 text-ds-ink"
                >
                  <Icon
                    name={f.icon}
                    size={20}
                    weight={200}
                    className="text-ds-champagne-deep"
                  />
                  {f.label}
                </li>
              ))}
            </ul>
          ) : null}

          {description || facilities.length > 0 ? (
            <section aria-labelledby="about-title" className="mt-16">
              <h2 id="about-title" className="ds-h2">
                {t.rich("aboutTitle", { em })}
              </h2>
              {description ? (
                <div className="mt-6">
                  <p
                    className={cn(
                      "ds-body max-w-[68ch] whitespace-pre-line text-ds-stone",
                      words > 120 && !readMore && "line-clamp-5",
                    )}
                  >
                    {description}
                  </p>
                  {words > 120 ? (
                    <button
                      type="button"
                      aria-expanded={readMore}
                      onClick={() => setReadMore((v) => !v)}
                      className="ds-small mt-3 font-medium text-ds-ink underline decoration-ds-ink/30 underline-offset-4"
                    >
                      {readMore ? t("readLess") : t("readMore")}
                    </button>
                  ) : null}
                </div>
              ) : null}
              {facilities.length > 0 ? (
                <ul className="mt-8 grid gap-x-8 gap-y-3 sm:grid-cols-2">
                  {facilities.slice(0, 6).map((f) => (
                    <li
                      key={f.id}
                      className="ds-body flex items-center gap-3 text-ds-ink"
                    >
                      <Icon
                        name={f.icon}
                        size={22}
                        weight={200}
                        className="text-ds-champagne-deep"
                      />
                      {locale === "en" ? (f.nameEn ?? f.name) : f.name}
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          ) : null}
        </div>
        <aside className="hidden lg:col-span-4 lg:block">
          <div className="sticky top-[112px]">
            <EnquiryCard kost={kost} />
          </div>
        </aside>
      </div>

      {/* Rooms */}
      <section
        id="rooms"
        aria-labelledby="rooms-title"
        className="ds-section bg-ds-ivory pt-0 lg:pt-0"
      >
        <div className="ds-container">
          <SectionIntro
            id="rooms-title"
            eyebrow={t("rooms.eyebrow")}
            title={t.rich("rooms.title", { em })}
          />
          <fieldset className="mt-8 flex flex-wrap gap-2">
            <legend className="sr-only">{t("rooms.filter")}</legend>
            {(
              [
                "all",
                ...(rooms.some((r) => r.web.bathroom === "private")
                  ? (["private"] as const)
                  : []),
                "now",
              ] as const
            ).map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={filter === f}
                onClick={() => setFilter(f)}
                className={chipClass(filter === f)}
              >
                {t(`rooms.chip.${f}`)}
              </button>
            ))}
          </fieldset>
          {shownRooms.length > 0 ? (
            <ul className="mt-6 border-b border-ih-line">
              {shownRooms.map((r) => (
                <RoomRow key={r.id} kost={kost} room={r} />
              ))}
            </ul>
          ) : (
            <p className="ds-body mt-10 text-ds-stone">{t("rooms.none")}</p>
          )}
        </div>
      </section>

      {/* Amenities */}
      {facilities.length > 0 ? (
        <section
          aria-labelledby="amenities-title"
          className="ds-section bg-ds-linen"
        >
          <div className="ds-container">
            <SectionIntro
              id="amenities-title"
              eyebrow={t("amenities.eyebrow")}
              title={t.rich("amenities.title", { em })}
            />
            <ul className="mt-12 grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4">
              {(allAmenities ? facilities : facilities.slice(0, 12)).map(
                (f) => (
                  <li key={f.id}>
                    <AmenityItem
                      icon={f.icon}
                      label={locale === "en" ? (f.nameEn ?? f.name) : f.name}
                    />
                  </li>
                ),
              )}
            </ul>
            {facilities.length > 12 ? (
              <div className="mt-10">
                <Button
                  variant="secondary"
                  aria-expanded={allAmenities}
                  onClick={() => setAllAmenities((v) => !v)}
                >
                  {allAmenities
                    ? t("amenities.less")
                    : t("amenities.all", { count: facilities.length })}
                </Button>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      {/* Location */}
      <section
        id="location"
        aria-labelledby="loc-title"
        className="ds-section bg-ds-ivory"
      >
        <div className="ds-container grid gap-10 lg:grid-cols-12 lg:gap-6">
          <PlaceMap
            name={kost.name}
            address={address}
            className="aspect-[4/3] rounded-[20px] border-ih-line bg-ds-linen lg:col-span-7 [&_iframe]:[filter:grayscale(0.85)_sepia(0.15)_contrast(0.95)]"
          />
          <div className="lg:col-span-5">
            <SectionIntro
              id="loc-title"
              eyebrow={t("location.eyebrow")}
              title={t.rich("location.title", { em })}
            />
            <p className="ds-body mt-6 text-ds-ink">{address}</p>
            <a
              href={kost.mapsUrl || directionsUrl(kost.name, address)}
              target="_blank"
              rel="noopener noreferrer"
              className="ds-small mt-2 inline-flex items-center gap-1.5 font-medium text-ds-ink underline decoration-ds-ink/30 underline-offset-4"
            >
              {t("location.maps")}
              <Icon name="north_east" size={16} weight={300} />
            </a>
            {GROUPS.map((g) => {
              const places = (kost.web.nearby ?? []).filter(
                (n) => n.group === g,
              );
              if (!places.length) return null;
              return (
                <div key={g} className="mt-8">
                  <h3 className="ds-eyebrow">{t(`location.group.${g}`)}</h3>
                  <ul className="mt-3 divide-y divide-ih-line">
                    {places.map((n) => (
                      <li
                        key={`${n.id}-${n.en}`}
                        className="ds-small flex justify-between gap-4 py-2.5 text-ds-ink"
                      >
                        <span>{pick(locale, n.id, n.en)}</span>
                        {n.minutes ? (
                          <span className="shrink-0 text-ds-stone">
                            {t(`location.${n.mode}`, { minutes: n.minutes })}
                          </span>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Rules & terms */}
      <section aria-labelledby="terms-title" className="ds-section bg-ds-linen">
        <div className="ds-container">
          <SectionIntro
            id="terms-title"
            eyebrow={t("terms.eyebrow")}
            title={t.rich("terms.title", { em })}
          />
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            <div className="rounded-[20px] border border-ih-line bg-white p-6">
              <h3 className="ds-h4">{t("terms.stayTitle")}</h3>
              <p className="ds-small mt-3 text-ds-stone-deep">
                {t(`terms.minStay.${minStay(kost)}`)}
              </p>
            </div>
            <div className="rounded-[20px] border border-ih-line bg-white p-6">
              <h3 className="ds-h4">{t("terms.payTitle")}</h3>
              <ul className="ds-small mt-3 space-y-1.5 text-ds-stone-deep">
                <li>
                  {kost.deposit
                    ? t("terms.deposit", {
                        amount: formatCurrency(kost.deposit),
                      })
                    : t("terms.depositAsk")}
                </li>
                {kost.paymentDueDay ? (
                  <li>{t("terms.due", { day: kost.paymentDueDay })}</li>
                ) : null}
                {kost.lateFeePerDay ? (
                  <li>
                    {t("terms.lateFee", {
                      amount: formatCurrency(kost.lateFeePerDay),
                    })}
                  </li>
                ) : null}
              </ul>
            </div>
            <div className="rounded-[20px] border border-ih-line bg-white p-6">
              <h3 className="ds-h4">{t("terms.rulesTitle")}</h3>
              <ul className="ds-small mt-3 space-y-1.5 text-ds-stone-deep">
                {rules.slice(0, 5).map((r) => (
                  <li key={`${r.id}-${r.en}`}>{pick(locale, r.id, r.en)}</li>
                ))}
                {kost.web.petsAllowed != null ? (
                  <li>
                    {kost.web.petsAllowed ? t("terms.pets") : t("terms.noPets")}
                  </li>
                ) : null}
                {rules.length === 0 && kost.web.petsAllowed == null ? (
                  <li>{t("terms.rulesAsk")}</li>
                ) : null}
              </ul>
            </div>
          </div>
          <div className="mt-8">
            <TextLink href="/faq">{t("terms.faq")}</TextLink>
          </div>
        </div>
      </section>

      {/* Other residence */}
      {other ? (
        <section
          aria-labelledby="other-title"
          className="ds-section bg-ds-ivory"
        >
          <div className="ds-container">
            <Link
              href={residenceHref(other)}
              className="group grid overflow-hidden border border-ih-line md:grid-cols-2"
            >
              <span className="relative block aspect-[3/2] overflow-hidden rounded-[20px] bg-ds-linen md:aspect-auto md:min-h-80">
                {residencePhoto(other) ? (
                  <Image
                    src={residencePhoto(other) as string}
                    alt=""
                    fill
                    sizes="(min-width: 768px) 50vw, 100vw"
                    className="ds-zoom object-cover"
                  />
                ) : null}
              </span>
              <span className="flex flex-col justify-center gap-3 p-8 lg:p-12">
                <span className="ds-eyebrow">{t("other.eyebrow")}</span>
                <span id="other-title" className="ds-h2">
                  {other.name}
                </span>
                <span className="ds-small text-ds-stone">
                  {other.location.city}
                  {fromPrice(other) > 0
                    ? ` · ${t("other.from", { price: formatCurrency(fromPrice(other)) })}`
                    : ""}
                </span>
                <span className="mt-3 inline-flex items-center gap-1.5 font-ds-sans text-sm font-medium text-ds-ink">
                  {t("other.view")}
                  <Icon name="arrow_forward" size={16} weight={300} />
                </span>
              </span>
            </Link>
          </div>
        </section>
      ) : null}

      <CtaBand
        image={residencePhotos(kost)[1] ?? residencePhoto(kost)}
        eyebrow={kost.name}
        title={t.rich("cta.title", { em })}
        source="residence_cta"
        actions={
          <>
            <ButtonLink
              href={whatsappUrl(t("card.viewingMessage", { name: kost.name }))}
              external
              variant="whatsapp"
              onDark
              onClick={() =>
                trackWhatsApp({
                  ctaLocation: "residence_cta_viewing",
                  property: kost.name,
                })
              }
            >
              {t("cta.viewing")}
            </ButtonLink>
            <ButtonLink
              href={whatsappUrl(t("cta.questionMessage", { name: kost.name }))}
              external
              variant="secondary"
              onDark
              onClick={() =>
                trackWhatsApp({
                  ctaLocation: "residence_cta_question",
                  property: kost.name,
                })
              }
            >
              {t("cta.question")}
            </ButtonLink>
          </>
        }
      />
      <div className="h-20 lg:hidden" aria-hidden />
      <MobileEnquireBar
        price={fromPrice(kost)}
        residence={kost.name}
        source="residence_mobile_bar"
      />
    </SiteShell>
  );
}
