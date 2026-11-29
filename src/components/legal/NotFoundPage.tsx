/**
 * 404 (redesign/23 §1): ink sky fading to cherry, a few static CSS stars,
 * "This room doesn't exist, yet." with ways back.
 */

"use client";

import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { ButtonLink } from "@/components/ds/Button";
import { SiteShell } from "@/components/site/SiteShell";
import { trackWhatsApp, whatsappUrl } from "@/lib/whatsapp";

const STARS = [
  [8, 12],
  [22, 30],
  [35, 8],
  [48, 22],
  [62, 14],
  [74, 34],
  [86, 10],
  [92, 26],
  [15, 48],
  [28, 62],
  [54, 44],
  [70, 56],
  [83, 48],
  [40, 70],
  [6, 74],
  [95, 66],
  [60, 76],
  [18, 86],
  [78, 82],
  [46, 90],
] as const;

export function NotFoundPage() {
  const t = useTranslations("notFoundPage");
  const pathname = usePathname();
  return (
    <SiteShell>
      <section
        aria-labelledby="nf-title"
        className="ds-dark ds-hero-first relative isolate mx-2 flex min-h-[calc(100vh-92px)] items-center overflow-hidden rounded-[28px] sm:mx-4 bg-[linear-gradient(180deg,#14182b_0%,#2a3048_62%,#8e2c3a_130%)] text-ds-ivory"
      >
        {STARS.map(([x, y], i) => (
          <span
            key={`${x}-${y}`}
            aria-hidden
            className="absolute rounded-full bg-ds-ivory"
            style={{
              left: `${x}%`,
              top: `${y}%`,
              width: i % 3 === 0 ? 3 : 2,
              height: i % 3 === 0 ? 3 : 2,
              opacity: 0.35 + (i % 4) * 0.15,
            }}
          />
        ))}
        <div className="ds-container py-24">
          <p className="ds-eyebrow text-ds-champagne">404</p>
          <h1 id="nf-title" className="ds-h1 mt-4 max-w-3xl text-balance">
            {t.rich("title", { em: (c) => <em>{c}</em> })}
          </h1>
          <p className="ds-body mt-5 text-ds-ivory/80">{t("line")}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <ButtonLink href="/" onDark>
              {t("home")}
            </ButtonLink>
            <ButtonLink href="/residences" variant="secondary" onDark>
              {t("residences")}
            </ButtonLink>
          </div>
          <a
            href={whatsappUrl(t("message", { path: pathname }))}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackWhatsApp({ ctaLocation: "not_found" })}
            className="ds-small mt-6 inline-block text-ds-ivory/85 underline decoration-ds-ink/30 underline-offset-4 hover:text-ds-ivory"
          >
            {t("whatsapp")}
          </a>
        </div>
      </section>
    </SiteShell>
  );
}
