/**
 * FAQ & house rules (redesign/19, plan redesign/20) at /faq. Questions are
 * the client's existing answered FAQ (translation files); unanswered ones
 * stay hidden until the client confirms them (F5). Live search, sticky
 * category tabs, deep links (/faq#deposit), "Ask us" under every answer.
 * House rules come per property from the dashboard.
 */

"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { AccordionItem } from "@/components/ds/Accordion";
import { ButtonLink, buttonClass } from "@/components/ds/Button";
import { TextField } from "@/components/ds/Fields";
import { CompactHero } from "@/components/ds/PageParts";
import { SectionIntro } from "@/components/ds/SectionIntro";
import { Icon } from "@/components/shared/Icon";
import { SiteShell } from "@/components/site/SiteShell";
import { pick } from "@/components/site/site-data";
import { localized, siteConfig } from "@/config/site";
import { useKosts } from "@/lib/hooks/use-kost-data";
import { cn } from "@/lib/utils";
import { trackWhatsApp, whatsappUrl } from "@/lib/whatsapp";

/** Question key → category (redesign/19 §2). Keys = home.faq.items. */
const CATEGORIES = {
  booking: ["visit", "availability"],
  pricing: ["deposit", "electricity", "payment"],
  living: ["wifi", "parking", "maintenance"],
  rules: ["guests", "curfew", "gender", "pets"],
  moving: ["minimumStay", "cancellation"],
} as const;
type Category = keyof typeof CATEGORIES;

const fold = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function FaqPage() {
  const t = useTranslations("faqPage");
  const tq = useTranslations("home.faq.items");
  const tn = useTranslations("site.nav");
  const locale = useLocale();
  const { data: kosts } = useKosts();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<string | null>(null);

  // Only questions with a confirmed answer are shown.
  const groups = useMemo(
    () =>
      (Object.keys(CATEGORIES) as Category[]).map((c) => ({
        key: c,
        items: CATEGORIES[c]
          .map((k) => ({ id: k, q: tq(`${k}.q`), a: tq(`${k}.a`) }))
          .filter((x) => x.a.trim()),
      })),
    [tq],
  );
  const q = fold(query.trim());
  const shown = groups
    .map((g) => ({
      ...g,
      items: q
        ? g.items.filter((x) => fold(`${x.q} ${x.a}`).includes(q))
        : g.items,
    }))
    .filter((g) => g.items.length > 0);

  // /faq#deposit opens that answer.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!id) return;
    setOpen(id);
    window.setTimeout(
      () => document.getElementById(id)?.scrollIntoView({ block: "start" }),
      100,
    );
  }, []);

  const hours = t("hours", {
    days: localized(siteConfig.viewingHours.days, locale),
    time: siteConfig.viewingHours.time,
  });

  return (
    <SiteShell>
      <CompactHero
        eyebrow={t("eyebrow")}
        title={t.rich("title", { em: (c) => <em>{c}</em> })}
        crumbs={[{ label: tn("home"), href: "/" }, { label: tn("faq") }]}
      >
        <TextField
          id="faq-search"
          type="search"
          icon="search"
          aria-label={t("search")}
          placeholder={t("search")}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="mt-8 max-w-xl"
        />
      </CompactHero>

      <nav
        aria-label={t("categories")}
        className="sticky top-[72px] z-30 border-y border-ih-line bg-ds-ivory/95 backdrop-blur"
      >
        <ul className="ds-container flex gap-2 overflow-x-auto py-3 [scrollbar-width:none]">
          {shown.map((g) => (
            <li key={g.key} className="shrink-0">
              <a
                href={`#cat-${g.key}`}
                className={buttonClass({ variant: "secondary" })}
              >
                {t(`cat.${g.key}`)}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="ds-container ds-section max-w-4xl">
        {shown.length === 0 ? (
          <div className="rounded-[20px] border border-ih-line bg-ih-gray p-8 text-center">
            <p className="ds-body text-ds-ink">{t("noResults")}</p>
            <div className="mt-5 flex justify-center">
              <ButtonLink
                href={whatsappUrl(t("askMessage", { q: query }))}
                external
                variant="whatsapp"
                onClick={() => trackWhatsApp({ ctaLocation: "faq_no_results" })}
              >
                {t("askWhatsApp")}
              </ButtonLink>
            </div>
          </div>
        ) : (
          shown.map((g) => (
            <section
              key={g.key}
              id={`cat-${g.key}`}
              aria-labelledby={`cat-${g.key}-title`}
              className="mb-16 last:mb-0"
            >
              <h2 id={`cat-${g.key}-title`} className="ds-eyebrow">
                {t(`cat.${g.key}`)}
              </h2>
              <div className="mt-2 border-t border-ih-line">
                {g.items.map((x) => (
                  <AccordionItem
                    key={x.id}
                    id={x.id}
                    title={x.q}
                    open={open === x.id || q.length > 0}
                    onToggle={() => setOpen((o) => (o === x.id ? null : x.id))}
                  >
                    <p className="ds-body max-w-[68ch] text-ds-stone">{x.a}</p>
                    <a
                      href={whatsappUrl(t("askMessage", { q: x.q }))}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() =>
                        trackWhatsApp({ ctaLocation: "faq_answer" })
                      }
                      className="ds-small mt-4 inline-flex items-center gap-1.5 font-medium text-ds-ink underline decoration-ds-ink/30 underline-offset-4"
                    >
                      {t("stillUnsure")}
                    </a>
                  </AccordionItem>
                ))}
              </div>
            </section>
          ))
        )}
      </div>

      {kosts.some(
        (k) => (k.localizedRules ?? []).length > 0 || k.web.petsAllowed != null,
      ) ? (
        <section
          aria-labelledby="rules-title"
          className="ds-section bg-ds-linen"
        >
          <div className="ds-container">
            <SectionIntro
              id="rules-title"
              eyebrow={t("rules.eyebrow")}
              title={t.rich("rules.title", { em: (c) => <em>{c}</em> })}
            />
            <div
              className={cn(
                "mt-12 grid gap-6",
                kosts.length > 1 && "md:grid-cols-2",
              )}
            >
              {kosts.map((k) => (
                <div
                  key={k.id}
                  className="rounded-[20px] border border-ih-line bg-white p-8"
                >
                  <h3 className="ds-h3">{k.name}</h3>
                  <ul className="mt-5 divide-y divide-ih-line">
                    {(k.localizedRules ?? []).map((r) => (
                      <li
                        key={`${r.id}-${r.en}`}
                        className="ds-body flex gap-3 py-3 text-ds-ink"
                      >
                        <Icon
                          name="info"
                          size={20}
                          weight={200}
                          className="mt-1 shrink-0 text-ds-champagne-deep"
                        />
                        {pick(locale, r.id, r.en)}
                      </li>
                    ))}
                    {k.web.petsAllowed != null ? (
                      <li className="ds-body flex gap-3 py-3 text-ds-ink">
                        <Icon
                          name="pets"
                          size={20}
                          weight={200}
                          className="mt-1 shrink-0 text-ds-champagne-deep"
                        />
                        {k.web.petsAllowed
                          ? t("rules.pets")
                          : t("rules.noPets")}
                      </li>
                    ) : null}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section
        aria-labelledby="still-title"
        className="ds-section bg-ds-ivory text-center"
      >
        <div className="ds-container max-w-2xl">
          <h2 id="still-title" className="ds-h2">
            {t.rich("still.title", { em: (c) => <em>{c}</em> })}
          </h2>
          <p className="ds-body mt-4 text-ds-stone">{hours}</p>
          <div className="mt-8 flex justify-center">
            <ButtonLink
              href={whatsappUrl(t("still.message"))}
              external
              variant="whatsapp"
              onClick={() => trackWhatsApp({ ctaLocation: "faq_still" })}
            >
              {t("askWhatsApp")}
            </ButtonLink>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
