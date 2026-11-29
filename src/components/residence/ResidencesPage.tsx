/**
 * Residences overview (redesign/07, plan redesign/08) at /residences.
 * Split hero, one feature block per property, comparison table (desktop
 * table, phone property toggle), "which is right for you", maps, CTA band.
 */

"use client";

import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { ButtonLink } from "@/components/ds/Button";
import { SEGMENT_TRACK, segmentClass } from "@/components/ds/Fields";
import { Breadcrumbs } from "@/components/ds/PageParts";
import { Badge } from "@/components/ds/Primitives";
import { Reveal } from "@/components/ds/Reveal";
import { SectionIntro } from "@/components/ds/SectionIntro";
import { directionsUrl, PlaceMap } from "@/components/kost/PlaceMap";
import { Icon } from "@/components/shared/Icon";
import { CtaBand } from "@/components/site/CtaBand";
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
  sizeRange,
} from "@/components/site/site-data";
import { Link } from "@/i18n/routing";
import { useKosts } from "@/lib/hooks/use-kost-data";
import type { Kost } from "@/lib/types";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/utils/format";
import { trackWhatsApp, whatsappUrl } from "@/lib/whatsapp";

const em = (c: React.ReactNode) => <em>{c}</em>;

function FadeCarousel({ photos, name }: { photos: string[]; name: string }) {
  const t = useTranslations("residencesPage");
  const [i, setI] = useState(0);
  const list = photos.slice(0, 5);
  useEffect(() => {
    if (list.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(
      () => setI((n) => (n + 1) % list.length),
      6000,
    );
    return () => window.clearInterval(id);
  }, [list.length]);
  return (
    <div className="relative aspect-[4/5] overflow-hidden rounded-[20px] bg-ds-linen">
      {list.map((src, j) => (
        <Image
          key={src}
          src={src}
          alt={t("photoAlt", { name, n: j + 1 })}
          fill
          sizes="(min-width: 1024px) 45vw, 100vw"
          className={cn(
            "object-cover transition-opacity duration-1000",
            j === i ? "opacity-100" : "opacity-0",
          )}
        />
      ))}
      {list.length > 1 ? (
        <div className="absolute inset-x-0 bottom-4 flex justify-center gap-1">
          {list.map((src, j) => (
            <button
              key={src}
              type="button"
              onClick={() => setI(j)}
              aria-label={t("showPhoto", { n: j + 1 })}
              aria-current={j === i}
              className="flex size-8 items-center justify-center"
            >
              <span
                className={cn(
                  "size-2 rounded-full ring-1 ring-ds-ivory",
                  j === i ? "bg-ds-ivory" : "bg-transparent",
                )}
              />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function FeatureBlock({ kost, index }: { kost: Kost; index: number }) {
  const t = useTranslations("residencesPage.feature");
  const locale = useLocale();
  const description = pick(
    locale,
    kost.web.descriptionId,
    kost.web.descriptionEn,
  );
  const tagline = pick(locale, kost.tagline?.id, kost.tagline?.en);
  const rooms = listedRooms(kost);
  return (
    <Reveal
      as="article"
      className="grid items-center gap-10 lg:grid-cols-12 lg:gap-6"
    >
      <div
        className={cn(
          "lg:col-span-6",
          index % 2 === 1 && "lg:order-2 lg:col-start-7",
        )}
      >
        <FadeCarousel photos={residencePhotos(kost)} name={kost.name} />
      </div>
      <div
        className={cn(
          "lg:col-span-5",
          index % 2 === 1 ? "lg:order-1 lg:col-start-1" : "lg:col-start-8",
        )}
      >
        <p className="ds-eyebrow">{kost.location.city}</p>
        <h2 className="ds-h2 mt-3">{kost.name}</h2>
        {description || tagline ? (
          <p className="ds-body mt-4 max-w-[60ch] text-ds-stone line-clamp-4">
            {description || tagline}
          </p>
        ) : null}
        {kost.facilities.length > 0 ? (
          <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-2">
            {kost.facilities.slice(0, 4).map((f) => (
              <li
                key={f.id}
                className="ds-small flex items-center gap-2 text-ds-ink"
              >
                <Icon
                  name={f.icon}
                  size={18}
                  weight={200}
                  className="text-ds-champagne-deep"
                />
                {locale === "en" ? (f.nameEn ?? f.name) : f.name}
              </li>
            ))}
          </ul>
        ) : null}
        {rooms.length > 0 ? (
          <ul className="mt-6 divide-y divide-ih-line border-y border-ih-line">
            {rooms.map((r) => (
              <li
                key={r.id}
                className="ds-small flex justify-between gap-4 py-2.5"
              >
                <span className="text-ds-ink">{r.name}</span>
                <span className="text-ds-stone">
                  {monthlyPrice(r) > 0
                    ? t("from", { price: formatCurrency(monthlyPrice(r)) })
                    : "—"}
                </span>
              </li>
            ))}
          </ul>
        ) : null}
        <div className="mt-5">
          <Badge>
            {kost.availableRooms > 0
              ? t("available", { count: kost.availableRooms })
              : t("full")}
          </Badge>
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href={residenceHref(kost)}>
            {t("explore", { name: kost.name })}
          </ButtonLink>
          <ButtonLink
            href={whatsappUrl(t("askMessage", { name: kost.name }))}
            external
            variant="secondary"
            onClick={() =>
              trackWhatsApp({
                ctaLocation: "residences_feature",
                property: kost.name,
              })
            }
          >
            {t("ask", { name: kost.name })}
          </ButtonLink>
        </div>
      </div>
    </Reveal>
  );
}

type Row = { label: string; cell: (k: Kost) => React.ReactNode };

function Compare({ kosts }: { kosts: Kost[] }) {
  const t = useTranslations("residencesPage.compare");
  const locale = useLocale();
  const [active, setActive] = useState(0);
  const yes = (v: boolean | null | undefined) =>
    v == null ? (
      "—"
    ) : v ? (
      <Icon
        name="check"
        size={20}
        weight={300}
        className="text-ds-champagne-deep"
        aria-label={t("yes")}
      />
    ) : (
      t("no")
    );
  const rows = (
    [
      { label: t("area"), cell: (k) => k.location.city },
      {
        label: t("roomTypes"),
        cell: (k) =>
          listedRooms(k)
            .map((r) => r.name)
            .join(", ") || "—",
      },
      {
        label: t("priceFrom"),
        cell: (k) =>
          fromPrice(k) > 0
            ? t("perMonth", { price: formatCurrency(fromPrice(k)) })
            : "—",
      },
      {
        label: t("sizes"),
        cell: (k) => (sizeRange(k) ? `${sizeRange(k)} m²` : "—"),
      },
      {
        label: t("bathroom"),
        cell: (k) => {
          const kinds = new Set(
            listedRooms(k)
              .map((r) => r.web.bathroom)
              .filter(Boolean),
          );
          if (kinds.size === 0) return "—";
          return kinds.size > 1
            ? t("bathSome")
            : kinds.has("private")
              ? t("bathPrivate")
              : t("bathShared");
        },
      },
      { label: t("kitchen"), cell: (k) => yes(k.web.kitchen) },
      {
        label: t("parking"),
        cell: (k) =>
          k.web.parking ? t(`parkingOption.${k.web.parking}`) : "—",
      },
      {
        label: t("housekeeping"),
        cell: (k) =>
          pick(locale, k.web.housekeepingId, k.web.housekeepingEn) || "—",
      },
      { label: t("pets"), cell: (k) => yes(k.web.petsAllowed) },
      {
        label: t("transit"),
        cell: (k) => {
          const n = (k.web.nearby ?? []).find((x) => x.group === "transit");
          return n
            ? `${pick(locale, n.id, n.en)}${n.minutes ? ` · ${t(n.mode, { minutes: n.minutes })}` : ""}`
            : "—";
        },
      },
      { label: t("minStay"), cell: (k) => t(`min.${minStay(k)}`) },
    ] as Row[]
  ).filter((r) => kosts.some((k) => r.cell(k) !== "—"));
  // Rows nobody has filled in yet are hidden rather than shown as all dashes.

  return (
    <>
      {/* Phones: property toggle keeps each value beside its label. */}
      <div className="md:hidden">
        <div
          role="tablist"
          aria-label={t("toggle")}
          className={cn("mt-10 grid-cols-2", SEGMENT_TRACK)}
        >
          {kosts.map((k, i) => (
            <button
              key={k.id}
              type="button"
              role="tab"
              aria-selected={active === i}
              onClick={() => setActive(i)}
              className={segmentClass(active === i)}
            >
              {k.name}
            </button>
          ))}
        </div>
        <div role="tabpanel">
          <dl className="mt-4 divide-y divide-ih-line">
            {rows.map((r) => (
              <div
                key={r.label}
                className="grid grid-cols-[42%_1fr] gap-3 py-3"
              >
                <dt className="ds-eyebrow text-[11px]">{r.label}</dt>
                <dd className="ds-small text-ds-ink">
                  {kosts[active] ? r.cell(kosts[active]) : "—"}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      {/* Tablet and up: the table with sticky property headers. */}
      <table className="mt-12 hidden w-full table-fixed border-collapse text-left md:table">
        <thead className="sticky top-[72px] z-10 bg-ds-ivory">
          <tr className="border-b border-ih-line">
            <th scope="col" className="w-[28%] py-4">
              <span className="sr-only">{t("feature")}</span>
            </th>
            {kosts.map((k) => (
              <th key={k.id} scope="col" className="px-4 py-4 font-normal">
                <Link
                  href={residenceHref(k)}
                  className="flex items-center gap-3"
                >
                  <span className="relative size-12 shrink-0 overflow-hidden rounded-[20px] bg-ds-linen">
                    {residencePhoto(k) ? (
                      <Image
                        src={residencePhoto(k) as string}
                        alt=""
                        fill
                        sizes="48px"
                        className="object-cover"
                      />
                    ) : null}
                  </span>
                  <span className="ds-h4">{k.name}</span>
                </Link>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label} className="border-b border-ih-line">
              <th scope="row" className="ds-eyebrow py-4 pr-4 align-top">
                {r.label}
              </th>
              {kosts.map((k) => (
                <td key={k.id} className="ds-body px-4 py-4 align-top">
                  {r.cell(k)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

export function ResidencesPage() {
  const t = useTranslations("residencesPage");
  const tn = useTranslations("site.nav");
  const locale = useLocale();
  const { data: kosts } = useKosts();
  const [hover, setHover] = useState<number | null>(null);
  const names = kosts.map((k) => k.name);
  const personas = kosts.filter((k) => (k.web.goodFor ?? []).length > 0);
  const ctaKost = kosts[1] ?? kosts[0];

  return (
    <SiteShell>
      {/* Split hero */}
      <section
        aria-labelledby="page-title"
        className="ds-dark relative isolate flex min-h-[60vh] overflow-hidden bg-ds-ink text-ds-ivory"
      >
        <div className="absolute inset-0 -z-10 flex">
          {kosts.slice(0, 2).map((k, i) => (
            // biome-ignore lint/a11y/noStaticElementInteractions: hover-widen is a desktop mouse nicety; nothing to operate
            <div
              key={k.id}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              className={cn(
                "relative h-full transition-[flex-basis] duration-700 ease-ds motion-reduce:transition-none",
                i === 1 && "border-l border-ih-line",
                hover === null
                  ? "basis-1/2"
                  : hover === i
                    ? "lg:basis-[60%] basis-1/2"
                    : "lg:basis-[40%] basis-1/2",
              )}
            >
              {residencePhoto(k) ? (
                <Image
                  src={residencePhoto(k) as string}
                  alt=""
                  fill
                  priority
                  sizes="60vw"
                  className="object-cover"
                />
              ) : null}
            </div>
          ))}
        </div>
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-t from-ds-ink/[0.7] via-ds-ink/30 to-ds-ink/25"
        />
        <div className="ds-container pointer-events-none mt-auto pt-32 pb-14 lg:pb-20">
          <Breadcrumbs
            items={[
              { label: tn("home"), href: "/" },
              { label: tn("residences") },
            ]}
            onDark
            className="pointer-events-auto mb-6"
          />
          <p className="ds-eyebrow text-ds-champagne">{t("eyebrow")}</p>
          <h1 id="page-title" className="ds-h1 mt-4 max-w-4xl text-balance">
            {t.rich("title", { em, count: kosts.length })}
          </h1>
        </div>
      </section>

      <section
        aria-label={t("featuresLabel")}
        className="ds-section bg-ds-ivory"
      >
        <div className="ds-container space-y-24 lg:space-y-32">
          {kosts.map((k, i) => (
            <FeatureBlock key={k.id} kost={k} index={i} />
          ))}
        </div>
      </section>

      {kosts.length > 1 ? (
        <section
          aria-labelledby="compare-title"
          className="ds-section bg-ds-ivory pt-0 lg:pt-0"
        >
          <div className="ds-container">
            <SectionIntro
              id="compare-title"
              eyebrow={t("compare.eyebrow")}
              title={t.rich("compare.title", { em })}
            />
            <Compare kosts={kosts} />
            <div className="mt-12 flex flex-wrap items-center gap-6 rounded-[20px] border border-ih-line bg-ih-gray p-6 md:justify-between">
              <p className="ds-body text-ds-ink">{t("compare.unsure")}</p>
              <ButtonLink
                href={whatsappUrl(
                  t("compare.unsureMessage", {
                    a: names[0] ?? "",
                    b: names[1] ?? "",
                  }),
                )}
                external
                variant="whatsapp"
                onClick={() =>
                  trackWhatsApp({ ctaLocation: "residences_compare" })
                }
              >
                {t("compare.help")}
              </ButtonLink>
            </div>
          </div>
        </section>
      ) : null}

      {personas.length > 0 ? (
        <section
          aria-labelledby="persona-title"
          className="ds-section bg-ds-linen"
        >
          <div className="ds-container">
            <SectionIntro
              id="persona-title"
              eyebrow={t("persona.eyebrow")}
              title={t.rich("persona.title", { em })}
            />
            <div className="mt-12 grid gap-6 md:grid-cols-2">
              {personas.map((k, i) => (
                <Reveal
                  key={k.id}
                  index={i}
                  className="rounded-[20px] border border-ih-line bg-white p-8"
                >
                  <h3 className="ds-h3">
                    {t("persona.choose", { name: k.name })}
                  </h3>
                  <ul className="mt-5 space-y-3">
                    {(k.web.goodFor ?? []).slice(0, 3).map((g) => (
                      <li
                        key={`${g.id}-${g.en}`}
                        className="ds-body flex gap-3 text-ds-ink"
                      >
                        <Icon
                          name="check"
                          size={20}
                          weight={300}
                          className="mt-1 shrink-0 text-ds-champagne-deep"
                        />
                        {pick(locale, g.id, g.en)}
                      </li>
                    ))}
                  </ul>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section
        id="map"
        aria-labelledby="map-title"
        className="ds-section bg-ds-ivory"
      >
        <div className="ds-container">
          <SectionIntro
            id="map-title"
            eyebrow={t("map.eyebrow")}
            title={t.rich("map.title", { em })}
          />
          <div className="mt-12 grid gap-10 md:grid-cols-2 md:gap-6">
            {kosts.map((k) => {
              const address = [k.location.address, k.location.city]
                .filter(Boolean)
                .join(", ");
              return (
                <div key={k.id}>
                  <PlaceMap
                    name={k.name}
                    address={address}
                    className="aspect-[3/2] rounded-[20px] border-ih-line bg-ds-linen [&_iframe]:[filter:grayscale(0.85)_sepia(0.15)_contrast(0.95)]"
                  />
                  <div className="mt-5 flex items-center gap-4">
                    <span className="relative size-14 shrink-0 overflow-hidden rounded-[20px] bg-ds-linen">
                      {residencePhoto(k) ? (
                        <Image
                          src={residencePhoto(k) as string}
                          alt=""
                          fill
                          sizes="56px"
                          className="object-cover"
                        />
                      ) : null}
                    </span>
                    <div>
                      <Link
                        href={residenceHref(k)}
                        className="ds-h4 hover:underline"
                      >
                        {k.name}
                      </Link>
                      <p className="ds-small text-ds-stone">{address}</p>
                      <a
                        href={k.mapsUrl || directionsUrl(k.name, address)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ds-small inline-flex items-center gap-1 font-medium text-ds-ink underline decoration-ds-ink/30 underline-offset-4"
                      >
                        {t("map.directions")}
                        <Icon name="north_east" size={14} weight={300} />
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <CtaBand
        image={ctaKost ? residencePhoto(ctaKost) : undefined}
        eyebrow={t("cta.eyebrow")}
        title={t.rich("cta.title", { em })}
        button={t("cta.button")}
        source="residences_cta"
      />
    </SiteShell>
  );
}
