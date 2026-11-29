/**
 * Navigation list and the full-screen phone menu shared by the site
 * header (components/home/HomeChrome.tsx).
 */

"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { Button, ButtonLink } from "@/components/ds/Button";
import { Icon } from "@/components/shared/Icon";
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher";
import { siteConfig } from "@/config/site";
import { Link } from "@/i18n/routing";
import { useKosts } from "@/lib/hooks/use-kost-data";
import { useEnquiry } from "./Enquiry";
import { residenceHref, residencePhoto } from "./site-data";

/** Main navigation (redesign/03 §2). */
export const NAV = [
  { key: "living", href: "/living" },
  { key: "gallery", href: "/gallery" },
  { key: "about", href: "/about" },
  { key: "faq", href: "/faq" },
  { key: "contact", href: "/contact" },
] as const;

export function MobileMenu({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const t = useTranslations("site.nav");
  const { data: kosts } = useKosts();
  const { open: openEnquiry } = useEnquiry();
  const first = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    first.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      id="mobile-menu"
      role="dialog"
      aria-modal="true"
      aria-label={t("menu")}
      className="ds-dark fixed inset-0 z-50 flex flex-col bg-ds-ink pt-[72px] text-ds-ivory lg:hidden"
    >
      <nav className="flex-1 overflow-y-auto px-6 py-8">
        <ul className="space-y-4">
          {kosts.map((k, i) => (
            <li
              key={k.id}
              className="ds-reveal"
              data-shown="true"
              style={{ transitionDelay: `${i * 80}ms` }}
            >
              <Link
                ref={i === 0 ? first : undefined}
                href={residenceHref(k)}
                onClick={onClose}
                className="flex items-center gap-4"
              >
                <span className="relative h-14 w-16 shrink-0 overflow-hidden bg-ds-ink-soft">
                  {residencePhoto(k) ? (
                    <Image
                      src={residencePhoto(k) as string}
                      alt=""
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  ) : null}
                </span>
                <span>
                  <span className="ds-eyebrow block text-[11px] text-ds-champagne">
                    {k.location.city}
                  </span>
                  <span className="font-ds-display text-2xl font-medium">
                    {k.name}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <ul className="mt-8 border-t border-ds-ivory/15 pt-4">
          {NAV.map((n) => (
            <li key={n.key}>
              <Link
                href={n.href}
                onClick={onClose}
                className="block py-2.5 font-ds-display text-[22px] font-medium leading-snug"
              >
                {t(n.key)}
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-8 flex items-center gap-4">
          <LanguageSwitcher variant="pill" isSolid={false} />
          <a
            href={`tel:${siteConfig.phone}`}
            className="ds-small text-ds-ivory/80 underline-offset-4 hover:underline"
          >
            {t("call")} · {siteConfig.phoneDisplay}
          </a>
        </div>
      </nav>
      <div className="grid gap-2 border-t border-ds-ivory/15 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <ButtonLink
          href="/tenant/login"
          variant="secondary"
          onDark
          full
          icon="person"
          onClick={onClose}
        >
          {t("login")}
        </ButtonLink>
        <Button
          variant="whatsapp"
          onDark
          full
          onClick={() => {
            onClose();
            openEnquiry({ source: "mobile_menu" });
          }}
        >
          {t("enquireWhatsapp")}
        </Button>
      </div>
    </div>
  );
}
