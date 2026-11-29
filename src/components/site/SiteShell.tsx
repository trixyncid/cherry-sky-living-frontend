/**
 * Frame for every public page: pill header, content, rounded footer,
 * floating enquiry button and the enquiry drawer (redesign/26).
 */

"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { HomeFooter, HomeHeader } from "../home/HomeChrome";
import { EnquiryProvider } from "./Enquiry";
import { FloatingEnquire } from "./FloatingEnquire";

export function SiteShell({
  children,
  mobileBar = false,
}: {
  children: ReactNode;
  /** Page has its own phone bar: hide the floating button below lg. */
  mobileBar?: boolean;
}) {
  const t = useTranslations("site");
  return (
    <div className="ds min-h-screen">
      <EnquiryProvider>
        <a
          href="#main"
          className="sr-only z-[70] bg-ds-ink px-4 py-3 text-ds-ivory focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          {t("skip")}
        </a>
        <HomeHeader />
        <main id="main">{children}</main>
        <HomeFooter />
        <FloatingEnquire hideOnMobile={mobileBar} />
      </EnquiryProvider>
    </div>
  );
}
