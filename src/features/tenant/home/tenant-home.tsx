"use client";

import { useLocale, useTranslations } from "next-intl";
import { useMemo } from "react";
import { ButtonLink } from "@/components/ds/Button";
import { Icon } from "@/components/shared/Icon";
import { AdminAlert } from "@/features/admin/components/admin-alert";
import { LeaseStatusBadge } from "@/features/admin/components/status-badge";
import { Photo, panel } from "@/features/admin/inventory/inventory-kit";
import { getErrorMessage } from "@/features/admin/lib/errors";
import { formatDate, formatIdrTable } from "@/features/admin/lib/format";
import { daysUntil, TermProgress } from "@/features/admin/operations/ops-kit";
import { useIsClient } from "@/features/admin/overview/use-is-client";
import { LateFeeNotice } from "@/features/tenant/components/late-fee-notice";
import { useTenantShell } from "@/features/tenant/components/tenant-shell-context";
import { useTenantLeases } from "@/features/tenant/hooks/use-tenant-queries";
import { LeaseRenewalPrompt } from "@/features/tenant/leases/lease-renewal-prompt";
import { getTenantRenewalView } from "@/features/tenant/lib/lease-renewal";
import { tenantPaymentView } from "@/features/tenant/lib/payment-view";
import { TenantIdentityReminder } from "@/features/tenant/profile/tenant-identity-section";
import { Link } from "@/i18n/routing";
import { getContactWhatsAppNumber } from "@/lib/contact";
import { useKosts } from "@/lib/hooks/use-kost-data";
import type { Lease } from "@/lib/types/admin";
import { cn } from "@/lib/utils";
import { generateWhatsAppURL } from "@/lib/utils/format";

type Phase = "current" | "upcoming" | "past";
type PayTone = "paid" | "review" | "hold" | "late" | "due" | "upcoming";

const CARD = cn(panel, "flex flex-col p-5 sm:p-7");
const CARD_TITLE =
  "text-[13px] font-medium uppercase tracking-[0.08em] text-fg-muted";
const TONE: Record<PayTone, string> = {
  paid: "bg-success-soft text-success",
  review: "bg-ih-gray text-fg-2",
  hold: "bg-ih-gray text-fg-2",
  late: "bg-danger-soft text-danger",
  due: "bg-warning-soft text-warning",
  upcoming: "bg-ih-gray text-fg-2",
};

const idr = (n: number) => `Rp ${formatIdrTable(n)}`;

function phaseOf(lease: Lease, today: string): Phase {
  const start = lease.startDate.slice(0, 10);
  const end = (lease.endDate ?? "").slice(0, 10);
  if (start > today) return "upcoming";
  if (end && end < today) return "past";
  return "current";
}

function greetingKey(): "morning" | "afternoon" | "evening" {
  const h = new Date().getHours();
  return h < 12 ? "morning" : h < 17 ? "afternoon" : "evening";
}

/**
 * Tenant home. One primary action (pay / send proof) sits beside the room,
 * the stay timeline second, then a single help line. Navigation lives in the
 * header, so the page carries no duplicate shortcut tiles.
 */
export function TenantHome() {
  const t = useTranslations("tenant.home");
  const tc = useTranslations("tenant.common");
  const locale = useLocale();
  const isClient = useIsClient();
  const { user } = useTenantShell();
  const { data: leases = [], isLoading, error } = useTenantLeases();
  const { data: kosts = [] } = useKosts();

  const { focus, history } = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const tagged = leases
      .map((l) => ({ lease: l, phase: phaseOf(l, today) }))
      .sort((a, b) => b.lease.startDate.localeCompare(a.lease.startDate));
    const current = tagged.find((x) => x.phase === "current");
    const upcoming = [...tagged].reverse().find((x) => x.phase === "upcoming");
    return { focus: current ?? upcoming ?? tagged[0] ?? null, history: tagged };
  }, [leases]);

  const lease = focus?.lease;
  const property = lease?.property ?? lease?.unit?.property;
  const kost = kosts.find((k) => k.id === lease?.propertyId);
  const firstName = user.name.split(" ")[0] || user.name;
  const greeting = t("greeting", {
    greeting: t(`greet.${isClient ? greetingKey() : "morning"}`),
    name: firstName,
  });

  if (isLoading) {
    return (
      <div className="space-y-4" aria-busy>
        <div className="h-64 animate-pulse rounded-[28px] bg-white/70" />
        <div className="grid gap-4 lg:grid-cols-2">
          <div className={cn(panel, "h-72 animate-pulse bg-white/70")} />
          <div className={cn(panel, "h-72 animate-pulse bg-white/70")} />
        </div>
      </div>
    );
  }

  if (error)
    return <AdminAlert message={getErrorMessage(error, tc("loadFailed"))} />;

  if (!lease) {
    return (
      <div className="space-y-4">
        <TenantIdentityReminder />
        <div
          className={cn(
            panel,
            "flex flex-col items-center gap-3 px-6 py-16 text-center",
          )}
        >
          <span className="flex size-16 items-center justify-center rounded-full bg-ih-gray text-fg">
            <Icon name="key" size={30} weight={300} />
          </span>
          <h1 className="text-[28px] leading-tight" suppressHydrationWarning>
            {greeting}
          </h1>
          <p className="text-lg text-fg">{t("noLease")}</p>
          <p className="max-w-md text-[15px] text-fg-muted">
            {t("noLeaseHint")}
          </p>
          <ButtonLink
            href={generateWhatsAppURL(getContactWhatsAppNumber())}
            external
            variant="whatsapp"
            className="mt-2"
          >
            {t("contactManagement")}
          </ButtonLink>
        </div>
      </div>
    );
  }

  const unitName = lease.unit?.name ?? "—";
  const propertyName = property?.name ?? "—";
  const address = [property?.address, property?.city]
    .filter(Boolean)
    .join(", ");
  const coords = kost?.location.coordinates;
  const mapsUrl = coords
    ? `https://www.google.com/maps/search/?api=1&query=${coords.lat},${coords.lng}`
    : address
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${propertyName}, ${address}`)}`
      : null;

  // Payment: the bills due now (monthly leases), not the whole stay.
  const payment = tenantPaymentView(lease);
  const lateFee = payment.lateFee;
  const totalDue = payment.amount + lateFee;
  const dueIn = payment.dueDate ? daysUntil(payment.dueDate) : null;
  const tone: PayTone =
    payment.status === "paid"
      ? "paid"
      : payment.status === "waiting_for_review"
        ? "review"
        : payment.onHold
          ? "hold"
          : payment.daysLate > 0
            ? "late"
            : dueIn !== null && dueIn > 0
              ? "upcoming"
              : "due";
  const toneLabel =
    tone === "late"
      ? t("lateBy", { count: payment.daysLate })
      : tone === "upcoming"
        ? t("state.upcoming", { count: dueIn ?? 0 })
        : t(`state.${tone}`);

  const waIntro = { name: user.name, unit: unitName, property: propertyName };
  const proofUrl = generateWhatsAppURL(
    getContactWhatsAppNumber(),
    payment.dueDate
      ? t("waProof", {
          ...waIntro,
          amount: idr(totalDue),
          date: formatDate(payment.dueDate, locale),
        })
      : t("waProofNoDate", { ...waIntro, amount: idr(totalDue) }),
  );
  const helloUrl = generateWhatsAppURL(
    getContactWhatsAppNumber(),
    t("waHello", waIntro),
  );

  // Stay
  const end = lease.endDate;
  const left = end ? daysUntil(end) : null;
  const upcoming = focus?.phase === "upcoming";
  const startsIn = upcoming ? daysUntil(lease.startDate) : null;
  const showRenewal = getTenantRenewalView(lease) !== "none";
  const monthlyRent = lease.unitPricing?.price ?? lease.amountDue ?? 0;

  return (
    <div className="space-y-4">
      <TenantIdentityReminder />

      {/* Hero: where you live */}
      <section className="relative isolate overflow-hidden rounded-[28px] bg-ds-ink text-white">
        <Photo
          src={kost?.thumbnail}
          alt=""
          sizes="(min-width: 1024px) 1200px, 100vw"
          className="absolute inset-0 -z-10 h-full w-full"
        />
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[linear-gradient(0deg,rgb(20_24_43/0.92)_0%,rgb(20_24_43/0.6)_60%,rgb(20_24_43/0.25)_100%)] lg:bg-[linear-gradient(90deg,rgb(20_24_43/0.92)_0%,rgb(20_24_43/0.7)_50%,rgb(20_24_43/0.2)_100%)]"
        />
        <div className="flex min-h-[15rem] flex-col justify-end gap-6 p-6 sm:min-h-[17rem] sm:p-8 lg:flex-row lg:items-end lg:justify-between lg:p-10">
          <div className="max-w-xl">
            <p className="text-[15px] text-white/75" suppressHydrationWarning>
              {greeting}
            </p>
            <h1 className="mt-2 text-[clamp(2rem,3.6vw,2.9rem)] leading-[1.05]">
              {t("roomLine", { unit: unitName })}
              <span className="text-white/55"> · {propertyName}</span>
            </h1>
            <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] text-white/80">
              {lease.unit?.unitType?.name ? (
                <span>{lease.unit.unitType.name}</span>
              ) : null}
              {lease.unit?.unitType?.name && address ? (
                <span aria-hidden className="text-white/40">
                  ·
                </span>
              ) : null}
              {address ? <span>{address}</span> : null}
            </p>
          </div>
          {mapsUrl ? (
            <ButtonLink
              href={mapsUrl}
              external
              onDark
              icon="directions"
              className="self-start lg:self-auto"
            >
              {t("directions")}
            </ButtonLink>
          ) : null}
        </div>
      </section>

      {showRenewal ? <LeaseRenewalPrompt lease={lease} /> : null}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        {/* Payment: the page's one primary action */}
        <section aria-labelledby="pay-title" className={CARD}>
          <div className="flex items-center justify-between gap-3">
            <h2 id="pay-title" className={CARD_TITLE}>
              {t("payment")}
            </h2>
            <span
              className={cn(
                "rounded-full px-3 py-1 text-[13px] font-medium",
                TONE[tone],
              )}
            >
              {toneLabel}
            </span>
          </div>

          {tone === "paid" ? (
            <div className="mt-6 flex items-start gap-4">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-success-soft text-success">
                <Icon name="check" size={24} />
              </span>
              <div>
                <p className="text-[22px] leading-tight text-fg">{t("paid")}</p>
                <p className="mt-1 text-[15px] text-fg-muted">
                  {payment.next
                    ? t("nextBill", {
                        amount: idr(payment.next.amount),
                        date: formatDate(payment.next.dueDate, locale),
                      })
                    : t("paidHint")}
                </p>
              </div>
            </div>
          ) : (
            <>
              <p className="mt-6 text-[15px] text-fg-muted">
                {tone === "review" ? t("reviewLabel") : t("dueLabel")}
              </p>
              <p className="mt-1 font-[family-name:var(--font-outfit)] text-[clamp(2.25rem,4vw,3rem)] leading-none tracking-[-0.03em] tabular-nums">
                {idr(totalDue)}
              </p>
              {payment.dueDate ? (
                <p className="mt-3 text-[15px] text-fg-2">
                  {t("dueBy", { date: formatDate(payment.dueDate, locale) })}
                </p>
              ) : null}
              {lateFee > 0 ? (
                <p className="mt-1 text-[14px] text-fg-muted tabular-nums">
                  {t("rentPlusFee", {
                    rent: idr(payment.amount),
                    fee: idr(lateFee),
                  })}
                </p>
              ) : null}
              {tone !== "review" ? (
                <LateFeeNotice
                  className="mt-4"
                  daysLate={payment.daysLate}
                  lateFee={lateFee}
                  perDay={lease.lateFeePerDay ?? 0}
                  dueDate={payment.dueDate}
                  onHold={payment.onHold}
                />
              ) : null}
              <div className="mt-6">
                {tone === "review" ? (
                  <p className="flex items-start gap-3 rounded-2xl bg-ih-gray p-4 text-[15px] text-fg-2">
                    <Icon
                      name="hourglass_top"
                      size={20}
                      weight={300}
                      className="mt-0.5 shrink-0"
                    />
                    {t("reviewHint")}
                  </p>
                ) : (
                  <ButtonLink href={proofUrl} external variant="whatsapp" full>
                    {t("sendProof")}
                  </ButtonLink>
                )}
              </div>
            </>
          )}

          <div className="mt-auto pt-6">
            <div className="flex justify-between gap-4 border-t border-line pt-4 text-[14px]">
              <span className="text-fg-muted">{t("monthlyRent")}</span>
              <span className="tabular-nums">{idr(monthlyRent)}</span>
            </div>
          </div>
        </section>

        {/* Stay */}
        <section aria-labelledby="stay-title" className={CARD}>
          <h2 id="stay-title" className={CARD_TITLE}>
            {t("leaseTime")}
          </h2>
          <div className="mt-6 flex items-end gap-3">
            <p className="font-[family-name:var(--font-outfit)] text-[clamp(2.75rem,5vw,3.5rem)] leading-none tracking-[-0.04em] tabular-nums">
              {startsIn !== null
                ? startsIn
                : left !== null
                  ? Math.max(0, left)
                  : "—"}
            </p>
            <p className="pb-1.5 text-[15px] text-fg-2">
              {startsIn !== null
                ? t("daysUntilStart")
                : left !== null && left < 0
                  ? t("ended")
                  : t("daysLeft")}
            </p>
          </div>
          {end && !upcoming ? (
            <TermProgress
              start={lease.startDate}
              end={end}
              className="mt-5 h-1.5"
            />
          ) : null}
          <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-line pt-4">
            <div>
              <dt className="text-[13px] text-fg-muted">{t("moveIn")}</dt>
              <dd className="mt-0.5 text-[15px]">
                {formatDate(lease.startDate, locale)}
              </dd>
            </div>
            <div className="text-right">
              <dt className="text-[13px] text-fg-muted">{t("moveOut")}</dt>
              <dd className="mt-0.5 text-[15px]">
                {end ? formatDate(end, locale) : "—"}
              </dd>
            </div>
          </dl>
          <div className="mt-auto pt-6">
            <ButtonLink
              href={`/tenant/leases/${lease.id}`}
              variant="secondary"
              full
            >
              {t("viewLease")}
            </ButtonLink>
          </div>
        </section>
      </div>

      {/* Help */}
      <section className="flex flex-col gap-4 rounded-[20px] border border-line p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <h2 className="text-[18px] leading-snug">{t("help.title")}</h2>
          <p className="mt-1 text-[15px] text-fg-muted">{t("help.body")}</p>
        </div>
        <ButtonLink
          href={helloUrl}
          external
          variant="secondary"
          icon="chat"
          className="shrink-0 bg-white"
        >
          {t("contactManagement")}
        </ButtonLink>
      </section>

      {/* History */}
      {history.length > 1 ? (
        <section aria-labelledby="history-title" className={CARD}>
          <h2 id="history-title" className={cn(CARD_TITLE, "mb-4")}>
            {t("history")}
          </h2>
          <ul className="divide-y divide-line">
            {history.map(({ lease: l, phase }) => (
              <li key={l.id}>
                <Link
                  href={`/tenant/leases/${l.id}`}
                  className="-mx-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl px-3 py-3.5 transition-colors hover:bg-ih-gray"
                >
                  <span>
                    <span className="block text-[15px]">
                      {t("roomLine", { unit: l.unit?.name ?? "—" })} ·{" "}
                      {(l.property ?? l.unit?.property)?.name ?? ""}
                    </span>
                    <span className="block text-[14px] text-fg-muted">
                      {formatDate(l.startDate, locale)} –{" "}
                      {l.endDate ? formatDate(l.endDate, locale) : "—"}
                    </span>
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="rounded-full bg-ih-gray px-3 py-1 text-[13px] text-fg-2">
                      {t(`phase.${phase}`)}
                    </span>
                    <LeaseStatusBadge status={l.status} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
