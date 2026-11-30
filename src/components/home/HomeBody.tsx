/**
 * Home: residence picker banner, room-type pills, "why us" panel,
 * expandable residence rows and steps (redesign/26, after the Behance
 * "Inhouse" main page). Every name, photo and figure is from the dashboard.
 */

"use client";

import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ds/Button";
import { CountUp } from "@/components/ds/CountUp";
import { Reveal, stagger } from "@/components/ds/Reveal";
import { Icon } from "@/components/shared/Icon";
import { useEnquiry } from "@/components/site/Enquiry";
import {
  fromPrice,
  listedRooms,
  pick,
  residenceHref,
  residencePhoto,
  residencePhotos,
  roomHref,
  roomPhotos,
} from "@/components/site/site-data";
import { Link } from "@/i18n/routing";
import type { Kost } from "@/lib/types";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/utils/format";

const H2 =
  "font-ih-display text-[34px] leading-[1] font-medium tracking-[-0.02em] text-ds-ink sm:text-[44px]";
const WRAP = "mx-auto max-w-[1360px] px-4 sm:px-8";

/** Rounded night banner with residence choices stacked over its right edge. */
export function HomeFormat({
  kosts,
  photo,
}: {
  kosts: Kost[];
  photo?: string;
}) {
  const t = useTranslations("homePage.ih.format");
  if (kosts.length === 0) return null;
  const options = [
    ...kosts.map((k) => ({ href: residenceHref(k), label: k.name })),
    { href: "/residences", label: t("compare") },
  ];
  return (
    <section aria-labelledby="format-title" className="pt-20 lg:pt-28">
      <div className="mx-auto max-w-[1360px] px-2 sm:px-4">
        <div className="relative isolate overflow-hidden rounded-[28px] bg-ds-ink lg:overflow-visible">
          <div className="absolute inset-0 -z-10 overflow-hidden rounded-[28px]">
            {photo ? (
              <Image
                src={photo}
                alt=""
                fill
                sizes="100vw"
                className="object-cover"
              />
            ) : null}
            <div
              aria-hidden
              className="absolute inset-0 bg-gradient-to-r from-ds-ink/80 via-ds-ink/45 to-ds-ink/30"
            />
          </div>
          <div className="flex flex-col gap-8 p-6 sm:p-10 lg:min-h-[420px]">
            {/* Title top-left, short text top-right, as in the reference. */}
            <Reveal className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <h2
                id="format-title"
                className="font-ih-display text-[34px] leading-none font-medium tracking-[-0.02em] text-white sm:text-[48px]"
              >
                {t("title")}
              </h2>
              <p className="max-w-xs font-ih-sans text-[14px] leading-relaxed text-white/85">
                {t("line")}
              </p>
            </Reveal>
            {/* Cards hang slightly past the banner's right edge on desktop. */}
            <Reveal
              group
              className="flex flex-col gap-4 lg:-mr-16 lg:ml-auto lg:w-[360px]"
            >
              {options.map((o, i) => (
                <div key={o.href} style={stagger(i)}>
                  <Link
                    href={o.href}
                    className="group flex h-16 items-center justify-between rounded-[18px] bg-white px-6 shadow-[0_12px_30px_-18px_rgba(0,0,0,0.5)] transition-transform hover:-translate-x-1 motion-reduce:transition-none"
                  >
                    <span className="font-ih-display text-[20px] text-ih-muted transition-colors group-hover:text-ds-ink">
                      {o.label}
                    </span>
                    <span className="flex size-8 items-center justify-center rounded-full bg-ds-ink text-white">
                      <Icon name="chevron_right" size={20} weight={300} />
                    </span>
                  </Link>
                </div>
              ))}
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Heading on the left, a grid of room-type pills on the right. */
export function HomeRoomPills({ kosts }: { kosts: Kost[] }) {
  const t = useTranslations("homePage.ih.pills");
  const rooms = kosts.flatMap((k) => listedRooms(k).map((r) => ({ k, r })));
  if (rooms.length === 0) return null;
  const thumb = kosts.map(residencePhoto).find(Boolean);
  return (
    <section
      aria-labelledby="pills-title"
      className={cn(
        WRAP,
        "grid gap-10 pt-20 lg:grid-cols-[0.8fr_1.2fr] lg:pt-28",
      )}
    >
      <Reveal className="flex flex-col">
        <h2 id="pills-title" className={H2}>
          {t("title")}
        </h2>
        <p className="mt-4 max-w-sm font-ih-sans text-[14px] text-ih-muted">
          {t("line")}
        </p>
        {thumb ? (
          <div className="relative mt-auto hidden h-24 w-36 overflow-hidden rounded-[14px] lg:block">
            <Image
              src={thumb}
              alt=""
              fill
              sizes="144px"
              className="object-cover"
            />
          </div>
        ) : null}
      </Reveal>
      <Reveal as="ul" group className="grid gap-3 sm:grid-cols-2">
        {rooms.map(({ k, r }, i) => (
          <li key={r.id} style={stagger(i)}>
            <Link
              href={roomHref(k, r)}
              className="flex h-14 items-center gap-3 rounded-[16px] border border-ih-line bg-ih-gray px-5 font-ih-sans text-[15px] text-ds-ink transition-colors hover:bg-white"
            >
              <Icon
                name="bed"
                size={20}
                weight={300}
                className="text-ih-muted"
              />
              <span className="truncate">{r.name}</span>
              <span className="shrink-0 text-ih-muted">
                {kosts.length > 1 ? `${k.name} · ` : ""}
                {t("count", { count: r.totalCount })}
              </span>
            </Link>
          </li>
        ))}
      </Reveal>
    </section>
  );
}

/** Grey panel: photo, text, two real numbers, small thumbnails. */
export function HomeWhy({ kosts }: { kosts: Kost[] }) {
  const t = useTranslations("homePage.ih.why");
  const photos = kosts.flatMap(residencePhotos);
  const rooms = kosts.reduce((s, k) => s + k.totalRooms, 0);
  const prices = kosts.map(fromPrice).filter((p) => p > 0);
  if (kosts.length === 0) return null;
  return (
    <section
      aria-labelledby="why-title"
      className="mx-auto max-w-[1360px] px-2 pt-20 sm:px-4 lg:pt-28"
    >
      <Reveal className="grid gap-8 rounded-[28px] bg-ih-gray p-4 sm:p-8 lg:grid-cols-2 lg:gap-12 lg:p-10">
        <div className="relative aspect-[4/3] overflow-hidden rounded-[20px] bg-ih-line lg:aspect-auto lg:min-h-[340px]">
          {(photos[1] ?? photos[0]) ? (
            <Image
              src={(photos[1] ?? photos[0]) as string}
              alt=""
              fill
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover"
            />
          ) : null}
        </div>
        <div className="flex flex-col justify-between gap-8 py-2">
          <div className="flex items-start justify-between gap-6">
            <p className="max-w-sm font-ih-sans text-[14px] leading-relaxed text-ih-muted">
              {t("line")}
            </p>
            {photos[0] ? (
              <div className="relative hidden h-16 w-24 shrink-0 overflow-hidden rounded-[12px] sm:block">
                <Image
                  src={photos[0]}
                  alt=""
                  fill
                  sizes="96px"
                  className="object-cover"
                />
              </div>
            ) : null}
          </div>
          <h2 id="why-title" className={H2}>
            {t("title")}
          </h2>
          <dl className="flex flex-wrap gap-x-12 gap-y-6">
            <div>
              <dd className="font-ih-display text-[44px] leading-none font-medium text-ds-ink">
                <CountUp value={rooms} />
              </dd>
              <dt className="mt-2 max-w-[12rem] font-ih-sans text-[12px] text-ih-muted">
                {t("rooms")}
              </dt>
            </div>
            <div>
              <dd className="font-ih-display text-[44px] leading-none font-medium text-ds-ink">
                <CountUp value={kosts.length} />
              </dd>
              <dt className="mt-2 max-w-[12rem] font-ih-sans text-[12px] text-ih-muted">
                {t("residences")}
              </dt>
            </div>
            {prices.length ? (
              <div>
                <dd className="font-ih-display text-[44px] leading-none font-medium text-ds-ink">
                  {formatCurrency(Math.min(...prices), { compact: true })}
                </dd>
                <dt className="mt-2 max-w-[12rem] font-ih-sans text-[12px] text-ih-muted">
                  {t("from")}
                </dt>
              </div>
            ) : null}
          </dl>
        </div>
      </Reveal>
    </section>
  );
}

/** Large residence rows; the open one shows photos, text and a link. */
export function HomePlaces({ kosts }: { kosts: Kost[] }) {
  const t = useTranslations("homePage.ih.places");
  const locale = useLocale();
  const [open, setOpen] = useState(0);
  if (kosts.length === 0) return null;
  const lead = kosts.map(residencePhoto).find(Boolean);
  const city = kosts[0]?.location.city ?? "";
  return (
    <section
      aria-labelledby="places-title"
      className={cn(WRAP, "pt-20 lg:pt-28")}
    >
      <Reveal className="grid items-end gap-6 sm:grid-cols-2">
        {lead ? (
          <div className="relative hidden h-32 w-52 overflow-hidden rounded-[18px] sm:block">
            <Image
              src={lead}
              alt=""
              fill
              sizes="208px"
              className="object-cover"
            />
          </div>
        ) : (
          <span />
        )}
        <div className="sm:text-right">
          <h2 id="places-title" className={H2}>
            {t("title", { city })}
          </h2>
          <p className="mt-3 font-ih-sans text-[14px] text-ih-muted sm:ml-auto sm:max-w-sm">
            {t("line")}
          </p>
        </div>
      </Reveal>
      <Reveal as="ul" group className="mt-10">
        {kosts.map((k, i) => {
          const isOpen = open === i;
          const photos = residencePhotos(k);
          const roomShots = listedRooms(k)
            .flatMap(roomPhotos)
            .filter((p) => !photos.includes(p));
          const stack = [...photos.slice(1), ...roomShots].slice(0, 3);
          const text =
            pick(locale, k.web.descriptionId, k.web.descriptionEn) ||
            pick(locale, k.tagline?.id, k.tagline?.en);
          return (
            <li
              key={k.id}
              style={stagger(i)}
              className="border-b border-ih-line"
            >
              <h3>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`place-${k.id}`}
                  onClick={() => setOpen(isOpen ? -1 : i)}
                  className="flex w-full items-end justify-between gap-4 pt-6 pb-3 text-left"
                >
                  <span className="font-ih-display text-[26px] leading-tight font-medium tracking-[-0.01em] text-ds-ink sm:text-[34px]">
                    {k.name}
                  </span>
                  <span className="mb-1 inline-flex shrink-0 items-center gap-1 font-ih-sans text-[13px] text-ih-muted">
                    <Icon name="location_on" size={15} weight={300} />
                    {k.location.city}
                    <Icon
                      name="expand_more"
                      size={20}
                      weight={300}
                      className={cn(
                        "ml-1 text-ds-ink transition-transform duration-300 motion-reduce:transition-none",
                        isOpen && "rotate-180",
                      )}
                    />
                  </span>
                </button>
              </h3>
              {/* Height animates open/closed; inert keeps the closed one out of tab order. */}
              <div
                id={`place-${k.id}`}
                data-open={isOpen}
                inert={!isOpen}
                className="ds-collapse"
              >
                <div>
                  <div className="grid gap-6 pb-8 lg:grid-cols-[1.2fr_1fr_1fr] lg:items-end">
                    <div
                      className={cn(
                        "relative aspect-[4/3] overflow-hidden rounded-[22px] bg-ih-gray",
                        // No extra photos to fan out: let the main photo use that column.
                        stack.length === 0 && "lg:col-span-2 lg:aspect-[16/8]",
                      )}
                    >
                      {photos[0] ? (
                        <Image
                          src={photos[0]}
                          alt={k.name}
                          fill
                          sizes="(min-width: 1024px) 40vw, 100vw"
                          className="object-cover"
                        />
                      ) : null}
                    </div>
                    {stack.length > 0 ? (
                      <div className="relative hidden h-40 lg:block">
                        {stack.map((src, j) => (
                          <div
                            key={src}
                            className="ds-fan absolute bottom-0 h-40 w-44 overflow-hidden rounded-[18px] border-2 border-white shadow-md"
                            style={
                              {
                                left: `${j * 28}px`,
                                zIndex: stack.length - j,
                                "--ds-i": j,
                              } as React.CSSProperties
                            }
                          >
                            <Image
                              src={src}
                              alt=""
                              fill
                              sizes="176px"
                              className="object-cover"
                            />
                          </div>
                        ))}
                      </div>
                    ) : null}
                    <div className="flex flex-col gap-5">
                      {text ? (
                        <p className="font-ih-sans text-[14px] leading-relaxed text-ds-ink">
                          {text}
                        </p>
                      ) : null}
                      {fromPrice(k) > 0 ? (
                        <p className="font-ih-sans text-[14px] text-ih-muted">
                          {t("from", { price: formatCurrency(fromPrice(k)) })}
                        </p>
                      ) : null}
                      <Link
                        href={residenceHref(k)}
                        className="font-ih-sans text-[14px] text-ds-ink underline underline-offset-4"
                      >
                        {t("details")}
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </Reveal>
    </section>
  );
}

/** "How it works" as rounded step cards. */
export function HomeSteps() {
  const t = useTranslations("homePage.how");
  const ti = useTranslations("homePage.ih.steps");
  const { open } = useEnquiry();
  const steps = ["1", "2", "3", "4"] as const;
  return (
    <section
      aria-labelledby="steps-title"
      className={cn(WRAP, "pt-20 pb-24 lg:pt-28 lg:pb-32")}
    >
      <Reveal className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h2 id="steps-title" className={H2}>
            {ti("title")}
          </h2>
          <p className="mt-3 max-w-md font-ih-sans text-[14px] text-ih-muted">
            {ti("line")}
          </p>
        </div>
        <Button
          variant="whatsapp"
          onClick={() => open({ source: "home_steps" })}
        >
          {t("start")}
        </Button>
      </Reveal>
      <Reveal
        as="ol"
        group
        className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
      >
        {steps.map((s, i) => (
          <li
            key={s}
            style={stagger(i)}
            className="rounded-[20px] border border-ih-line bg-ih-gray p-6"
          >
            <p className="font-ih-display text-[20px] font-medium text-ds-ink">
              {s}. {t(`steps.${s}.title`)}
            </p>
            <p className="mt-3 font-ih-sans text-[13px] leading-relaxed text-ih-muted">
              {t(`steps.${s}.line`)}
            </p>
          </li>
        ))}
      </Reveal>
    </section>
  );
}
