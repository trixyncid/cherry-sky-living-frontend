/**
 * Contact (redesign/21, plan redesign/22) at /contact. Split hero with the
 * enquiry form inline (same component as the drawer), quick intents,
 * WhatsApp + hours cards (no email: the client has none), and a visit card
 * per residence. The QR SVG is rendered on the server and passed in.
 */

"use client";

import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { buttonClass } from "@/components/ds/Button";
import { Breadcrumbs } from "@/components/ds/PageParts";
import { Reveal } from "@/components/ds/Reveal";
import { SectionIntro } from "@/components/ds/SectionIntro";
import { directionsUrl, PlaceMap } from "@/components/kost/PlaceMap";
import { Icon } from "@/components/shared/Icon";
import { EnquiryForm } from "@/components/site/Enquiry";
import { SiteShell } from "@/components/site/SiteShell";
import { pick, residencePhoto } from "@/components/site/site-data";
import { localized, siteConfig } from "@/config/site";
import { useKosts } from "@/lib/hooks/use-kost-data";
import { openWhatsApp, trackWhatsApp, whatsappUrl } from "@/lib/whatsapp";

const em = (c: React.ReactNode) => <em>{c}</em>;
const INTENTS = ["availability", "viewing", "pricing"] as const;

export function ContactPage({ qrSvg }: { qrSvg: string }) {
  const t = useTranslations("contactPage");
  const tn = useTranslations("site.nav");
  const locale = useLocale();
  const { data: kosts } = useKosts();
  const hero = kosts[0] ? residencePhoto(kosts[0]) : undefined;

  async function copyNumber() {
    try {
      await navigator.clipboard.writeText(siteConfig.phoneDisplay);
      toast.success(t("copied"));
    } catch {
      toast.error(t("copyFailed"));
    }
  }

  return (
    <SiteShell>
      <section
        aria-labelledby="page-title"
        className="ds-hero-first mx-2 grid gap-2 sm:mx-4 lg:min-h-[calc(100vh-92px)] lg:grid-cols-2"
      >
        <div className="ds-dark relative isolate flex min-h-[60vh] flex-col justify-end overflow-hidden rounded-[28px] bg-ds-ink text-ds-ivory lg:min-h-0">
          {hero ? (
            <Image
              src={hero}
              alt=""
              fill
              priority
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="-z-20 object-cover"
            />
          ) : null}
          <div aria-hidden className="absolute inset-0 -z-10 bg-ds-ink/60" />
          <div className="px-4 pt-32 pb-12 sm:px-6 lg:px-12 lg:pb-16">
            <Breadcrumbs
              items={[
                { label: tn("home"), href: "/" },
                { label: tn("contact") },
              ]}
              onDark
              className="mb-6"
            />
            <h1 id="page-title" className="ds-h1 max-w-xl text-balance">
              {t.rich("hero.title", { em })}
            </h1>
            <p className="ds-body mt-5 max-w-md text-ds-ivory/85">
              {t("hero.line")}
            </p>
            <div className="mt-8">
              <p className="ds-eyebrow mb-3 text-ds-ivory/70">
                {t("quick.label")}
              </p>
              <div className="flex flex-wrap gap-2">
                {INTENTS.map((i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() =>
                      openWhatsApp(t(`quick.${i}Message`), {
                        ctaLocation: `contact_quick_${i}`,
                      })
                    }
                    className={buttonClass({
                      variant: "secondary",
                      onDark: true,
                    })}
                  >
                    {t(`quick.${i}`)}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="flex flex-col justify-center rounded-[28px] bg-ih-gray px-4 py-8 sm:px-8 lg:px-12 lg:py-12">
          <h2 className="ds-h3">{t("form.title")}</h2>
          <p className="ds-small mt-1.5 mb-6 text-ds-stone">
            {t("form.subtitle")}
          </p>
          <EnquiryForm source="contact_form" />
        </div>
      </section>

      <section
        aria-labelledby="details-title"
        className="ds-section bg-ds-linen"
      >
        <div className="ds-container">
          <h2 id="details-title" className="sr-only">
            {t("details.title")}
          </h2>
          <div className="grid gap-6 md:grid-cols-2">
            <Reveal className="flex gap-6 rounded-[20px] border border-ih-line bg-white p-8">
              <div className="flex-1">
                <p className="ds-eyebrow">WhatsApp</p>
                <a
                  href={whatsappUrl(t("hiMessage"))}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackWhatsApp({ ctaLocation: "contact_card" })}
                  className="ds-h3 mt-3 block hover:underline"
                >
                  {siteConfig.phoneDisplay}
                </a>
                <p className="ds-small mt-1 text-ds-stone">
                  {t("details.tap")}
                </p>
                <div className="mt-5 flex flex-wrap gap-4">
                  <button
                    type="button"
                    onClick={() => void copyNumber()}
                    className="ds-small inline-flex items-center gap-1.5 font-medium text-ds-ink underline decoration-ds-ink/30 underline-offset-4"
                  >
                    <Icon name="content_copy" size={16} weight={300} />
                    {t("details.copy")}
                  </button>
                  <a
                    href={`tel:${siteConfig.phone}`}
                    className="ds-small inline-flex items-center gap-1.5 font-medium text-ds-ink underline decoration-ds-ink/30 underline-offset-4"
                  >
                    <Icon name="call" size={16} weight={300} />
                    {t("details.call")}
                  </a>
                </div>
              </div>
              {/* Desktop only: scan to move the chat to your phone. */}
              <figure className="hidden shrink-0 text-center lg:block">
                <div
                  className="size-28 bg-white p-2"
                  role="img"
                  aria-label={t("details.qr")}
                  // biome-ignore lint/security/noDangerouslySetInnerHtml: SVG generated on our server from our own wa.me link
                  dangerouslySetInnerHTML={{ __html: qrSvg }}
                />
                <figcaption className="ds-small mt-2 max-w-28 text-ds-stone">
                  {t("details.scan")}
                </figcaption>
              </figure>
            </Reveal>
            <Reveal
              index={1}
              className="rounded-[20px] border border-ih-line bg-white p-8"
            >
              <p className="ds-eyebrow">{t("details.hours")}</p>
              <p className="ds-h3 mt-3">
                {localized(siteConfig.viewingHours.days, locale)},{" "}
                {siteConfig.viewingHours.time}
              </p>
              <p className="ds-small mt-1 text-ds-stone">
                {t("details.byAppointment")}
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      <section aria-labelledby="visit-title" className="ds-section bg-ds-ivory">
        <div className="ds-container">
          <SectionIntro
            id="visit-title"
            eyebrow={t("visit.eyebrow")}
            title={t.rich("visit.title", { em })}
          />
          <div className="mt-12 grid gap-10 md:grid-cols-2 md:gap-6">
            {kosts.map((k) => {
              const address = [k.location.address, k.location.city]
                .filter(Boolean)
                .join(", ");
              const transit = (k.web.nearby ?? []).find(
                (n) => n.group === "transit",
              );
              return (
                <Reveal
                  key={k.id}
                  className="flex flex-col border border-ih-line"
                >
                  <PlaceMap
                    name={k.name}
                    address={address}
                    className="aspect-[3/2] rounded-t-[20px] border-0 bg-ds-linen [&_iframe]:[filter:grayscale(0.85)_sepia(0.15)_contrast(0.95)]"
                  />
                  <div className="flex flex-1 flex-col p-6">
                    <h3 className="ds-h3">{k.name}</h3>
                    <p className="ds-small mt-1 text-ds-stone">{address}</p>
                    <ul className="ds-small mt-4 space-y-1.5 text-ds-ink">
                      {transit ? (
                        <li className="flex items-center gap-2">
                          <Icon
                            name="directions_transit"
                            size={18}
                            weight={200}
                            className="text-ds-champagne-deep"
                          />
                          {pick(locale, transit.id, transit.en)}
                          {transit.minutes
                            ? ` · ${t(`visit.${transit.mode}`, { minutes: transit.minutes })}`
                            : ""}
                        </li>
                      ) : null}
                      {k.web.parking ? (
                        <li className="flex items-center gap-2">
                          <Icon
                            name="local_parking"
                            size={18}
                            weight={200}
                            className="text-ds-champagne-deep"
                          />
                          {t(`visit.parking.${k.web.parking}`)}
                        </li>
                      ) : null}
                    </ul>
                    <div className="mt-auto flex flex-wrap gap-x-6 gap-y-3 pt-6">
                      <a
                        href={k.mapsUrl || directionsUrl(k.name, address)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ds-small inline-flex items-center gap-1.5 font-medium text-ds-ink underline decoration-ds-ink/30 underline-offset-4"
                      >
                        {t("visit.directions")}
                        <Icon name="north_east" size={16} weight={300} />
                      </a>
                      <a
                        href={whatsappUrl(
                          t("visit.viewingMessage", { name: k.name }),
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          trackWhatsApp({
                            ctaLocation: `contact_visit_${k.slug}`,
                            property: k.name,
                          })
                        }
                        className="ds-small inline-flex items-center gap-1.5 font-medium text-ds-ink underline decoration-ds-ink/30 underline-offset-4"
                      >
                        <Icon
                          name="whatsapp"
                          size={14}
                          className="text-ds-whatsapp"
                        />
                        {t("visit.viewing")}
                      </a>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
