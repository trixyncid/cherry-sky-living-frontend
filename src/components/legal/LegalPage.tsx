/**
 * Privacy / terms reading layout (redesign/23 §2): compact ivory hero,
 * 720px column, Cormorant H2s, sticky table of contents on desktop (current
 * section highlighted), collapsible contents on phones. Text comes from the
 * existing `privacy` / `terms` translations (lawyer review: redesign/24 U1).
 */

"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { CompactHero } from "@/components/ds/PageParts";
import { SiteShell } from "@/components/site/SiteShell";
import { cn } from "@/lib/utils";

export function LegalPage({
  kind,
  sections,
}: {
  kind: "privacy" | "terms";
  /** Section keys in order, each with title / content / optional items. */
  sections: { key: string; items: number }[];
}) {
  const t = useTranslations(kind);
  const tl = useTranslations("legalPage");
  const tn = useTranslations("site.footer");
  const [current, setCurrent] = useState(sections[0]?.key ?? "");

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        const top = entries.find((e) => e.isIntersecting);
        if (top) setCurrent(top.target.id);
      },
      { rootMargin: "-20% 0px -70% 0px" },
    );
    for (const s of sections) {
      const el = document.getElementById(s.key);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, [sections]);

  const toc = (
    <ol className="space-y-1">
      {sections.map((s) => (
        <li key={s.key}>
          <a
            href={`#${s.key}`}
            aria-current={current === s.key ? "location" : undefined}
            className={cn(
              "ds-small block border-l py-1.5 pl-4 transition-colors",
              current === s.key
                ? "border-ds-cherry font-medium text-ds-ink"
                : "border-ih-line text-ds-stone hover:text-ds-ink",
            )}
          >
            {t(`sections.${s.key}.title`)}
          </a>
        </li>
      ))}
    </ol>
  );

  return (
    <SiteShell>
      <CompactHero
        title={t("hero.title")}
        crumbs={[{ label: tl("home"), href: "/" }, { label: tn(kind) }]}
      >
        <p className="ds-small mt-4 text-ds-stone">{t("lastUpdated")}</p>
      </CompactHero>
      <div className="ds-container grid gap-10 pb-28 lg:grid-cols-12 lg:gap-6">
        <details className="rounded-[20px] border border-ih-line p-4 lg:hidden">
          <summary className="ds-eyebrow cursor-pointer">
            {tl("contents")}
          </summary>
          <div className="mt-4">{toc}</div>
        </details>
        <nav
          aria-label={tl("contents")}
          className="hidden lg:col-span-3 lg:block"
        >
          <div className="sticky top-[104px]">{toc}</div>
        </nav>
        <article className="max-w-[720px] lg:col-span-8 lg:col-start-5">
          {sections.map((s) => (
            <section key={s.key} id={s.key} className="pt-10 first:pt-0">
              <h2 className="ds-h3">{t(`sections.${s.key}.title`)}</h2>
              <p className="ds-body mt-4 text-ds-ink/85">
                {t(`sections.${s.key}.content`)}
              </p>
              {s.items > 0 ? (
                <ul className="ds-body mt-4 list-disc space-y-2 pl-6 text-ds-ink/85 marker:text-ds-champagne-deep">
                  {Array.from({ length: s.items }, (_, i) => (
                    <li key={i}>{t(`sections.${s.key}.items.${i}`)}</li>
                  ))}
                </ul>
              ) : null}
            </section>
          ))}
        </article>
      </div>
    </SiteShell>
  );
}
