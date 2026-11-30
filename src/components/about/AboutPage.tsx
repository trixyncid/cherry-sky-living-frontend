/**
 * About (redesign/17, plan redesign/18) at /about. The story and values
 * reuse the client's existing about copy; numbers are counted from the
 * dashboard. Timeline (A3), team (A4) and tenants hosted (A5) wait for
 * real dates, people and a decision.
 */

"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { PageHero } from "@/components/ds/PageParts";
import { Stat } from "@/components/ds/Primitives";
import { Reveal } from "@/components/ds/Reveal";
import { SectionIntro } from "@/components/ds/SectionIntro";
import { CtaBand } from "@/components/site/CtaBand";
import { SiteShell } from "@/components/site/SiteShell";
import { residencePhoto, residencePhotos } from "@/components/site/site-data";
import { useKosts } from "@/lib/hooks/use-kost-data";

const em = (c: React.ReactNode) => <em>{c}</em>;
const VALUES = ["quality", "trust", "community", "innovation"] as const;

export function AboutPage() {
  const t = useTranslations("aboutPage");
  const ta = useTranslations("about");
  const tn = useTranslations("site.nav");
  const { data: kosts } = useKosts();
  const photos = kosts.flatMap(residencePhotos);
  const rooms = kosts.reduce((s, k) => s + k.totalRooms, 0);

  return (
    <SiteShell>
      <PageHero
        height="70vh"
        image={photos[0]}
        eyebrow={t("hero.eyebrow")}
        title={t.rich("hero.title", { em })}
        crumbs={[{ label: tn("home"), href: "/" }, { label: tn("about") }]}
      />

      <section
        aria-labelledby="origin-title"
        className="ds-section bg-ds-ivory"
      >
        <div className="ds-container grid items-center gap-12 lg:grid-cols-12 lg:gap-6">
          <Reveal className="lg:col-span-5">
            <div className="relative mr-4 mb-4">
              <div
                aria-hidden
                className="absolute inset-0 translate-x-4 translate-y-4 border border-ih-line"
              />
              <div className="relative aspect-[3/4] overflow-hidden rounded-[20px] bg-ds-linen">
                {(photos[1] ?? photos[0]) ? (
                  <Image
                    src={(photos[1] ?? photos[0]) as string}
                    alt={t("origin.photoAlt")}
                    fill
                    sizes="(min-width: 1024px) 40vw, 100vw"
                    className="object-cover"
                  />
                ) : null}
              </div>
            </div>
          </Reveal>
          <div className="lg:col-span-6 lg:col-start-7">
            <SectionIntro
              id="origin-title"
              eyebrow={ta("mission.eyebrow")}
              title={t.rich("origin.title", { em })}
            />
            <Reveal index={1}>
              <p className="ds-body mt-6 max-w-[68ch] text-ds-stone">
                {ta("mission.storyDescription")}
              </p>
              <p className="ds-body mt-4 max-w-[68ch] text-ds-stone">
                {ta("mission.description")}
              </p>
              <p className="ds-body mt-4 max-w-[68ch] text-ds-stone">
                {ta("mission.visionDescription")}
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      <section
        aria-label={t("name.label")}
        className="ds-dark ds-section bg-ds-ink text-ds-ivory"
      >
        <Reveal className="ds-container max-w-3xl text-center">
          <span aria-hidden className="mx-auto block h-px w-16 bg-ih-line" />
          <blockquote className="mt-10 font-ds-display text-[30px] leading-snug tracking-[-0.01em] md:text-[40px]">
            {t("name.quote")}
          </blockquote>
          <span
            aria-hidden
            className="mx-auto mt-10 block h-px w-16 bg-ih-line"
          />
        </Reveal>
      </section>

      <section
        aria-labelledby="values-title"
        className="ds-section bg-ds-linen"
      >
        <div className="ds-container">
          <SectionIntro
            id="values-title"
            eyebrow={ta("values.subtitle")}
            title={t.rich("values.title", { em })}
          />
          <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {VALUES.map((v, i) => (
              <Reveal
                as="li"
                key={v}
                index={i}
                className="rounded-[20px] border border-ih-line bg-white p-6"
              >
                <span className="font-ds-display text-4xl font-medium text-ds-champagne-deep">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="ds-h4 mt-4">{ta(`values.${v}.title`)}</h3>
                <p className="ds-small mt-2 text-ds-stone-deep">
                  {ta(`values.${v}.description`)}
                </p>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {kosts.length > 0 ? (
        <section
          aria-labelledby="numbers-title"
          className="ds-section bg-ds-ivory"
        >
          <div className="ds-container">
            <h2 id="numbers-title" className="sr-only">
              {ta("stats.title")}
            </h2>
            <dl className="grid grid-cols-2 gap-10 border-y border-ih-line py-12">
              <Stat
                value={kosts.length}
                label={t("numbers.residences", { count: kosts.length })}
              />
              <Stat
                value={rooms}
                label={t("numbers.rooms", { count: rooms })}
              />
            </dl>
          </div>
        </section>
      ) : null}

      <CtaBand
        image={kosts[1] ? residencePhoto(kosts[1]) : photos[0]}
        eyebrow={t("cta.eyebrow")}
        title={t.rich("cta.title", { em })}
        button={t("cta.button")}
        source="about_cta"
      />
    </SiteShell>
  );
}
