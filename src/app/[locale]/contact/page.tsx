/** /contact (redesign/21–22). */

import { dehydrate } from "@tanstack/react-query";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import QRCode from "qrcode";
import { ContactPage } from "@/components/contact/ContactPage";
import { PublicHydration } from "@/components/query/public-hydration";
import { siteConfig } from "@/config/site";
import { loadCatalogue } from "@/lib/catalogue-server";
import { whatsappUrl } from "@/lib/whatsapp";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "contactPage.meta" });
  return { title: t("title"), description: t("description") };
}

export default async function Page({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "contactPage" });
  const { queryClient } = await loadCatalogue();
  // Same wa.me link as the card's "Tap to chat" (generic greeting).
  const qrSvg = await QRCode.toString(whatsappUrl(t("hiMessage")), {
    type: "svg",
    margin: 0,
    color: { dark: "#14182b", light: "#ffffff" },
  });
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: siteConfig.brandName,
    contactPoint: {
      "@type": "ContactPoint",
      telephone: siteConfig.phoneDisplay,
      contactType: "customer service",
      areaServed: "ID",
      availableLanguage: ["Indonesian", "English"],
    },
  };
  return (
    <PublicHydration state={dehydrate(queryClient)}>
      <script
        type="application/ld+json"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD from our own settings; "<" is escaped
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <ContactPage qrSvg={qrSvg} />
    </PublicHydration>
  );
}
