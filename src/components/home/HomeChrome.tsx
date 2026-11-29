/**
 * Home page header and footer in the rounded, pill-based look
 * (redesign/26, after the Behance "Inhouse" reference). Home only for now;
 * other pages keep SiteHeader / SiteFooter.
 */

"use client";

import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import {
  Button,
  buttonClass,
  IconButton,
  iconButtonClass,
} from "@/components/ds/Button";
import { Icon } from "@/components/shared/Icon";
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher";
import { useEnquiry } from "@/components/site/Enquiry";
import { MobileMenu, NAV } from "@/components/site/SiteHeader";
import { residenceHref } from "@/components/site/site-data";
import { localized, siteConfig } from "@/config/site";
import { Link } from "@/i18n/routing";
import { useKosts } from "@/lib/hooks/use-kost-data";
import { cn } from "@/lib/utils";

export function LogoPill({ light = false }: { light?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex h-9 items-center gap-1.5 rounded-full px-4 font-ih-display text-[15px] font-medium tracking-tight",
        light ? "bg-white text-ds-ink" : "bg-ds-ink text-white",
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-ds-blush" />
      Cherry Sky
    </span>
  );
}

export function HomeHeader() {
  const t = useTranslations("site.nav");
  const locale = useLocale();
  const pathname = usePathname();
  const { open } = useEnquiry();
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const close = useCallback(() => setMenu(false), []);
  const path = pathname.replace(/^\/(en|id)(?=\/|$)/, "") || "/";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-[55] transition-[background-color,box-shadow] duration-300",
          menu
            ? "bg-ds-ink"
            : scrolled
              ? "bg-white/90 shadow-[0_1px_0_var(--color-ih-line)] backdrop-blur"
              : "bg-white",
        )}
      >
        <div className="mx-auto flex h-[72px] max-w-[1360px] items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" aria-label={siteConfig.brandName}>
            <LogoPill light={menu} />
          </Link>
          <nav
            aria-label={t("main")}
            className="hidden items-center gap-1 rounded-full bg-ih-gray p-1 lg:flex"
          >
            {[{ key: "residences", href: "/residences" }, ...NAV].map((n) => {
              const active = path === n.href;
              return (
                <Link
                  key={n.key}
                  href={n.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "rounded-full px-4 py-1.5 font-ih-sans text-[14px] transition-colors",
                    active
                      ? "bg-ds-ink text-white"
                      : "text-ds-ink hover:bg-white",
                  )}
                >
                  {t(n.key)}
                </Link>
              );
            })}
          </nav>
          <div className="flex items-center gap-2">
            <div className="hidden sm:block">
              <LanguageSwitcher variant="pill" isSolid={!menu} />
            </div>
            <Link
              href="/tenant/login"
              aria-label={t("login")}
              className={cn(iconButtonClass(), "max-sm:hidden")}
            >
              <Icon name="person" size={19} weight={300} />
            </Link>
            <Button
              variant="secondary"
              icon="chat"
              className="max-md:hidden"
              onClick={() => open({ source: "home_header" })}
            >
              {t("enquire")}
            </Button>
            <IconButton
              icon={menu ? "close" : "menu"}
              label={menu ? t("closeMenu") : t("menu")}
              onDark={menu}
              aria-expanded={menu}
              aria-controls="mobile-menu"
              onClick={() => setMenu((m) => !m)}
              className="lg:hidden"
            />
          </div>
        </div>
      </header>
      <MobileMenu key={locale} open={menu} onClose={close} />
    </>
  );
}

export function HomeFooter() {
  const t = useTranslations("site.footer");
  const tn = useTranslations("site.nav");
  const locale = useLocale();
  const { data: kosts } = useKosts();
  const social = Object.entries(siteConfig.social).filter(([, url]) => url);
  const city = kosts[0]?.location.city;

  return (
    <footer className="mt-3 px-2 sm:px-4">
      <div className="mx-auto max-w-[1360px] rounded-t-[28px] bg-ds-ink px-6 pt-14 pb-8 text-white sm:px-10">
        <div className="grid gap-10 md:grid-cols-[1.2fr_repeat(3,1fr)]">
          <div>
            <LogoPill light />
            {social.length > 0 ? (
              <ul className="mt-6 flex gap-2">
                {social.map(([name, url]) => (
                  <li key={name}>
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={cn(
                        buttonClass({ variant: "secondary", onDark: true }),
                        "capitalize",
                      )}
                    >
                      {name}
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <div>
            <h2 className="font-ih-sans text-sm text-white/60">
              {t("residences")}
            </h2>
            <ul className="mt-4 space-y-2.5 font-ih-sans text-sm">
              {kosts.map((k) => (
                <li key={k.id}>
                  <Link href={residenceHref(k)} className="hover:text-white/70">
                    {k.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="font-ih-sans text-sm text-white/60">
              {t("explore")}
            </h2>
            <ul className="mt-4 space-y-2.5 font-ih-sans text-sm">
              {NAV.map((n) => (
                <li key={n.key}>
                  <Link href={n.href} className="hover:text-white/70">
                    {tn(n.key)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="font-ih-sans text-sm text-white/60">
              {t("contact")}
            </h2>
            <ul className="mt-4 space-y-2.5 font-ih-sans text-sm">
              <li className="flex items-center gap-2">
                <Icon name="call" size={16} weight={300} />
                <a
                  href={`tel:${siteConfig.phone}`}
                  className="hover:text-white/70"
                >
                  {siteConfig.phoneDisplay}
                </a>
              </li>
              <li className="flex items-center gap-2 text-white/75">
                <Icon name="schedule" size={16} weight={300} />
                {t("hours", {
                  days: localized(siteConfig.viewingHours.days, locale),
                  time: siteConfig.viewingHours.time,
                })}
              </li>
            </ul>
          </div>
        </div>
        <div className="mt-12 flex flex-col gap-3 border-t border-white/15 pt-6 font-ih-sans text-xs text-white/55 sm:flex-row sm:justify-between">
          <span>
            © {new Date().getFullYear()} {siteConfig.brandName}
            {city ? ` · ${t("designedIn", { city })}` : ""}
          </span>
          <span className="flex gap-4">
            <Link href="/privacy" className="hover:text-white">
              {t("privacy")}
            </Link>
            <Link href="/terms" className="hover:text-white">
              {t("terms")}
            </Link>
          </span>
        </div>
      </div>
    </footer>
  );
}
