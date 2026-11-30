/**
 * Living page (redesign/13, plan redesign/14) at /living. Built from what
 * the dashboard holds today: property photos (shared spaces), facilities
 * (amenities matrix) and "good for" lists (who lives here). Services (L3)
 * and community (L6) wait for real content.
 */

"use client";

import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { ButtonLink } from "@/components/ds/Button";
import { SEGMENT_TRACK, segmentClass } from "@/components/ds/Fields";
import { PageHero } from "@/components/ds/PageParts";
import { Reveal } from "@/components/ds/Reveal";
import { SectionIntro } from "@/components/ds/SectionIntro";
import { Icon } from "@/components/shared/Icon";
import { CtaBand } from "@/components/site/CtaBand";
import { SiteShell } from "@/components/site/SiteShell";
import {
  pick,
  residencePhoto,
  residencePhotos,
} from "@/components/site/site-data";
import { useKosts } from "@/lib/hooks/use-kost-data";
import { cn } from "@/lib/utils";
import { trackWhatsApp, whatsappUrl } from "@/lib/whatsapp";

const em = (c: React.ReactNode) => <em>{c}</em>;

export function LivingPage() {
  const t = useTranslations("livingPage");
  const tn = useTranslations("site.nav");
  const locale = useLocale();
  const { data: kosts } = useKosts();
  const [active, setActive] = useState(0);

  // Shared spaces: every property photo, tagged with its residence.
  const spaces = kosts.flatMap((k) =>
    residencePhotos(k).map((src, i) => ({ src, kost: k, i })),
  );
  // Amenity matrix: union of facility names, ✓ / — per residence.
  const names = new Map<string, { id: string; en?: string }>();
  for (const k of kosts)
    for (const f of k.facilities)
      if (!names.has(f.name.toLowerCase()))
        names.set(f.name.toLowerCase(), { id: f.name, en: f.nameEn });
  const amenities = [...names.entries()];
  const has = (kIdx: number, key: string) =>
    kosts[kIdx]?.facilities.some((f) => f.name.toLowerCase() === key);
  const personas = kosts.flatMap((k) =>
    (k.web.goodFor ?? []).map((g) => ({ ...g, kost: k })),
  );
  const message = t("cta.message");

  return (
    <SiteShell>
      <PageHero
        height="70vh"
        image={kosts[0] ? residencePhoto(kosts[0]) : undefined}
        eyebrow={t("hero.eyebrow")}
        title={t.rich("hero.title", { em })}
        crumbs={[{ label: tn("home"), href: "/" }, { label: tn("living") }]}
      />

      <section
        aria-label={t("philosophy.label")}
        className="ds-section bg-ds-ivory"
      >
        <Reveal className="ds-container max-w-3xl text-center">
          <span aria-hidden className="mx-auto block h-px w-16 bg-ih-line" />
          <p className="mx-auto mt-10 max-w-[34ch] font-ds-display text-[28px] leading-snug text-ds-ink md:text-[34px]">
            {t("philosophy.text")}
          </p>
          <span
            aria-hidden
            className="mx-auto mt-10 block h-px w-16 bg-ih-line"
          />
        </Reveal>
      </section>

      {spaces.length > 0 ? (
        <section
          aria-labelledby="spaces-title"
          className="ds-section bg-ds-linen"
        >
          <div className="ds-container">
            <SectionIntro
              id="spaces-title"
              eyebrow={t("spaces.eyebrow")}
              title={t.rich("spaces.title", { em })}
            />
            <ul className="mt-12 columns-1 gap-4 sm:columns-2 lg:columns-3">
              {spaces.slice(0, 12).map(({ src, kost, i }, n) => (
                <li key={src} className="mb-4 break-inside-avoid">
                  <figure>
                    <div
                      className={cn(
                        "relative overflow-hidden bg-ds-ivory",
                        n % 3 === 1 ? "aspect-[3/2]" : "aspect-[4/5]",
                      )}
                    >
                      <Image
                        src={src}
                        alt={t("spaces.alt", { name: kost.name, n: i + 1 })}
                        fill
                        sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                        className="object-cover"
                      />
                    </div>
                    <figcaption className="mt-2">
                      <span className="ds-small inline-flex bg-ih-gray px-2.5 py-0.5 text-ds-ink">
                        {kost.name}
                      </span>
                    </figcaption>
                  </figure>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      {amenities.length > 0 ? (
        <section
          aria-labelledby="matrix-title"
          className="ds-section bg-ds-ivory"
        >
          <div className="ds-container">
            <SectionIntro
              id="matrix-title"
              eyebrow={t("matrix.eyebrow")}
              title={t.rich("matrix.title", { em })}
            />
            {/* Phones: one residence at a time. */}
            <div className="md:hidden">
              <div
                role="tablist"
                aria-label={t("matrix.toggle")}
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
              <ul role="tabpanel" className="mt-4 divide-y divide-ih-line">
                {amenities.map(([key, a]) => (
                  <li
                    key={key}
                    className="ds-small flex justify-between gap-4 py-3"
                  >
                    <span>{locale === "en" ? (a.en ?? a.id) : a.id}</span>
                    {has(active, key) ? (
                      <Icon
                        name="check"
                        size={20}
                        weight={300}
                        className="text-ds-champagne-deep"
                        aria-label={t("matrix.yes")}
                      />
                    ) : (
                      <>
                        <span aria-hidden>—</span>
                        <span className="sr-only">{t("matrix.no")}</span>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            </div>
            <table className="mt-12 hidden w-full table-fixed border-collapse text-left md:table">
              <thead className="sticky top-[72px] bg-ds-ivory">
                <tr className="border-b border-ih-line">
                  <th scope="col" className="w-1/2 py-4">
                    <span className="sr-only">{t("matrix.amenity")}</span>
                  </th>
                  {kosts.map((k) => (
                    <th
                      key={k.id}
                      scope="col"
                      className="ds-h4 px-4 py-4 text-center font-medium"
                    >
                      {k.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {amenities.map(([key, a]) => (
                  <tr key={key} className="border-b border-ih-line">
                    <th scope="row" className="ds-body py-3.5 pr-4 font-normal">
                      {locale === "en" ? (a.en ?? a.id) : a.id}
                    </th>
                    {kosts.map((k, i) => (
                      <td key={k.id} className="px-4 py-3.5 text-center">
                        {has(i, key) ? (
                          <Icon
                            name="check"
                            size={20}
                            weight={300}
                            className="text-ds-champagne-deep"
                            aria-label={t("matrix.yes")}
                          />
                        ) : (
                          <>
                            <span aria-hidden>—</span>
                            <span className="sr-only">{t("matrix.no")}</span>
                          </>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {personas.length > 0 ? (
        <section aria-labelledby="who-title" className="ds-section bg-ds-linen">
          <div className="ds-container">
            <SectionIntro
              id="who-title"
              eyebrow={t("who.eyebrow")}
              title={t.rich("who.title", { em })}
            />
            <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {personas.slice(0, 6).map((p, i) => (
                <Reveal
                  as="li"
                  key={`${p.kost.id}-${p.id}-${p.en}`}
                  index={i % 3}
                  className="border-t border-ih-line pt-6"
                >
                  <p className="ds-eyebrow">{p.kost.name}</p>
                  <p className="ds-h4 mt-3">{pick(locale, p.id, p.en)}</p>
                </Reveal>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <CtaBand
        image={kosts[1] ? residencePhoto(kosts[1]) : undefined}
        eyebrow={t("cta.eyebrow")}
        title={t.rich("cta.title", { em })}
        source="living_cta"
        actions={
          <ButtonLink
            href={whatsappUrl(message)}
            external
            variant="whatsapp"
            onDark
            onClick={() => trackWhatsApp({ ctaLocation: "living_cta" })}
          >
            {t("cta.button")}
          </ButtonLink>
        }
      />
    </SiteShell>
  );
}
