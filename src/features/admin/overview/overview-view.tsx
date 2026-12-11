"use client";

import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { BrandMark } from "@/components/shared/BrandMark";
import { Icon } from "@/components/shared/Icon";
import { AdminAlert } from "@/features/admin/components/admin-alert";
import { AdminDateRangePicker } from "@/features/admin/components/admin-field";
import { useAdminShell } from "@/features/admin/components/admin-shell-context";
import { PropertyFilter } from "@/features/admin/components/property-filter";
import { LeaseStandingBadge } from "@/features/admin/components/status-badge";
import { adminPageIcons } from "@/features/admin/constants/nav-items";
import { useAdminPropertyFilter } from "@/features/admin/hooks/use-admin-property-filter";
import {
  useAdminDashboard,
  useLeases,
  useLedgerEntries,
} from "@/features/admin/hooks/use-admin-queries";
import {
  formatDate,
  formatIdrCompact,
  toDateInputValue,
} from "@/features/admin/lib/format";
import { buildViewLeaseHref } from "@/features/admin/units/lib/lease-links";
import { Link } from "@/i18n/routing";
import { useKosts } from "@/lib/hooks/use-kost-data";
import { contactSummary } from "@/lib/phone";
import type { AdminDashboardLeaseSummary } from "@/lib/types/admin";
import { cn } from "@/lib/utils";
import {
  card,
  KpiCard,
  MonthBars,
  Segmented,
  Thumb,
} from "./dashboard-widgets";
import { useIsClient } from "./use-is-client";

const LEASE_COLUMNS = [
  "colUnit",
  "colTenant",
  "colAmount",
  "colStart",
  "colStatus",
] as const;

type QueueKind = "review" | "unpaidOverdue" | "renewal" | "expiring";
type QueueTab = "all" | "payments" | "renewals";

/** Compact IDR that keeps a minus sign for negative nets. */
function compact(amount: number) {
  return amount < 0
    ? `−${formatIdrCompact(-amount)}`
    : formatIdrCompact(amount);
}

function monthLabelFor(locale: string) {
  return (month: string) => {
    const [y, m] = month.split("-").map(Number);
    if (!y || !m) return month;
    return new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" })
      .format(new Date(Date.UTC(y, m - 1, 1)))
      .toUpperCase();
  };
}

export function OverviewView() {
  const t = useTranslations("admin.pages.overview");
  const td = useTranslations("admin.pages.overview.dash");
  const tb = useTranslations("admin.pages.leases.billing");
  const tc = useTranslations("admin.crud");
  const locale = useLocale();
  const { user } = useAdminShell();
  const isClient = useIsClient();

  const { propertyId: propertyFilter, setPropertyId: setPropertyFilter } =
    useAdminPropertyFilter();
  const [series, setSeries] = useState<"income" | "expense">("income");
  const [queueTab, setQueueTab] = useState<QueueTab>("all");
  // Arus kas period; the default (no dates) is the last 6 months from the dashboard.
  const [flowFrom, setFlowFrom] = useState("");
  const [flowTo, setFlowTo] = useState("");
  const periodOn = Boolean(flowFrom && flowTo && flowFrom <= flowTo);
  const periodEntries = useLedgerEntries(
    {
      propertyId: propertyFilter || undefined,
      startDate: flowFrom,
      endDate: flowTo,
    },
    periodOn,
  );

  const dashboard = useAdminDashboard(propertyFilter || undefined);
  const leasesQuery = useLeases(
    propertyFilter ? { propertyId: propertyFilter } : undefined,
  );
  const kostsQuery = useKosts();
  const kosts = kostsQuery.data ?? [];
  const data = dashboard.data;
  const loading = dashboard.isLoading;

  const portfolio = data?.portfolio;
  const collections = data?.collections;
  const leaseStats = data?.leases;
  const months = (data?.cashFlow?.months ?? []).slice(-12);
  const monthLabel = monthLabelFor(locale);
  const thumbFor = (propertyId?: string | null) =>
    kosts.find((k) => k.id === propertyId)?.thumbnail;

  // Net vs previous month — only shown when there is a previous month.
  const lastNet = months.at(-1)?.net ?? 0;
  const prevNet = months.at(-2)?.net;
  const netChange =
    prevNet !== undefined && prevNet !== 0
      ? ((lastNet - prevNet) / Math.abs(prevNet)) * 100
      : null;

  const occupiedPct =
    portfolio && portfolio.totalUnits > 0
      ? (portfolio.occupiedUnits / portfolio.totalUnits) * 100
      : 0;

  const queue = useMemo(() => {
    const q = data?.queues;
    if (!q)
      return [] as { kind: QueueKind; lease: AdminDashboardLeaseSummary }[];
    return [
      ...(q.unpaidOverdue ?? []).map((lease) => ({
        kind: "unpaidOverdue" as const,
        lease,
      })),
      ...q.awaitingReview.map((lease) => ({ kind: "review" as const, lease })),
      ...q.overdueRenewals.map((lease) => ({
        kind: "renewal" as const,
        lease,
      })),
      ...q.expiringSoon.map((lease) => ({ kind: "expiring" as const, lease })),
    ];
  }, [data?.queues]);
  const inTab = (tab: QueueTab, kind: QueueKind) =>
    tab === "all"
      ? true
      : tab === "payments"
        ? kind === "review" || kind === "unpaidOverdue"
        : kind === "renewal" || kind === "expiring";
  const queueCount = (tab: QueueTab) =>
    queue.filter(({ kind }) => inTab(tab, kind)).length;
  const tabQueue = queue.filter(({ kind }) => inTab(queueTab, kind));
  const visibleQueue = tabQueue.slice(0, 4);
  const lastMonth = months.at(-1);
  const periodMonths = useMemo(
    () =>
      periodOn
        ? bucketByMonth(
            (periodEntries.data?.data ?? []).filter((e) => !e.reversedAt),
            flowFrom,
            flowTo,
          )
        : [],
    [periodOn, periodEntries.data, flowFrom, flowTo],
  );
  const seriesBars = (periodOn ? periodMonths : months.slice(-6)).map((m) => ({
    month: m.month,
    value: series === "income" ? m.income : m.expense,
  }));
  const periodTotal = periodMonths.reduce(
    (sum, m) => sum + (series === "income" ? m.income : m.expense),
    0,
  );
  const flowLoading = periodOn ? periodEntries.isLoading : loading;

  const leases = [...(leasesQuery.data ?? [])]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 6);

  const greetingKey = isClient ? getGreeting() : "morning";
  const todayLabel = isClient
    ? new Intl.DateTimeFormat(locale, {
        weekday: "long",
        day: "numeric",
        month: "long",
        timeZone: "Asia/Jakarta",
      }).format(new Date())
    : " ";

  const queueDetail = (kind: QueueKind, lease: AdminDashboardLeaseSummary) => {
    const bill = lease.invoice
      ? `${tb("billLabel", { n: lease.invoice.sequence })} · `
      : "";
    if (kind === "review")
      return (
        bill + td("dueAmount", { amount: formatIdrCompact(lease.amountDue) })
      );
    if (kind === "unpaidOverdue")
      return bill + td("daysLate", { days: lease.daysLate ?? 0 });
    if (kind === "renewal" && lease.leaseRenewal?.confirmationDeadline) {
      const deadline = lease.leaseRenewal.confirmationDeadline;
      const date = formatDate(deadline, locale);
      // A passed deadline must not read like a future one.
      const passed = new Date(deadline).getTime() < Date.now();
      return passed ? td("deadlinePassed", { date }) : td("deadline", { date });
    }
    return td("endsOn", { date: formatDate(lease.endDate, locale) });
  };

  // Hold the page until the first load is complete; later refetches (e.g. a
  // property filter change) keep the page and use the in-place loaders.
  const [ready, setReady] = useState(false);
  const firstLoadDone =
    isClient &&
    !dashboard.isLoading &&
    !leasesQuery.isLoading &&
    !kostsQuery.isLoading;
  if (firstLoadDone && !ready) setReady(true);
  if (!ready) return <DashboardLoading label={t("preparing")} />;

  return (
    <div className="space-y-5">
      {dashboard.error ? <AdminAlert message={tc("loadFailed")} /> : null}

      {/* Greeting + controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-fg-muted" suppressHydrationWarning>
            {todayLabel}
          </p>
          <h1
            className="text-[clamp(1.5rem,2vw,1.875rem)] font-semibold tracking-[-0.025em] text-fg"
            suppressHydrationWarning
          >
            {td("greeting", {
              greeting: t(`greeting.${greetingKey}`),
              name: user.name.split(" ")[0] || user.name,
            })}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <PropertyFilter value={propertyFilter} onChange={setPropertyFilter} />
        </div>
      </div>

      {/* KPIs: neutral cards; colour only flags a problem. */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <KpiCard
          icon={adminPageIcons.units}
          label={td("occupancy")}
          value={`${Math.round(occupiedPct)}%`}
          loading={loading}
          badge={{
            tone: "neutral",
            text: td("vacantUnits", { count: portfolio?.vacantUnits ?? 0 }),
          }}
          note={t("occupancyHint", {
            occupied: portfolio?.occupiedUnits ?? 0,
            total: portfolio?.totalUnits ?? 0,
          })}
        />
        <KpiCard
          icon={adminPageIcons.bookkeeping}
          label={td("netMonth")}
          value={compact(collections?.monthNet ?? 0)}
          loading={loading}
          badge={
            netChange === null
              ? undefined
              : {
                  tone: netChange >= 0 ? "up" : "down",
                  text: `${Math.abs(netChange).toFixed(Math.abs(netChange) < 10 ? 1 : 0)}%`,
                }
          }
          note={netChange === null ? td("noHistory") : td("vsLastMonth")}
        />
        <KpiCard
          icon="account_balance_wallet"
          label={td("receivables")}
          value={formatIdrCompact(collections?.accountsReceivable ?? 0)}
          loading={loading}
          badge={{
            tone:
              (collections?.unpaidOverdueCount ?? 0) > 0 ? "down" : "neutral",
            text: td("overdueCount", {
              count: collections?.unpaidOverdueCount ?? 0,
            }),
          }}
        />
        <KpiCard
          icon={adminPageIcons.leases}
          label={td("activeLeases")}
          value={String(leaseStats?.activePaid ?? 0)}
          loading={loading}
          badge={{
            tone: "neutral",
            text: td("expiringCount", {
              count: leaseStats?.expiringSoonCount ?? 0,
            }),
          }}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_23rem] xl:items-start">
        {/* Needs attention: first on phones, right column on desktop. */}
        <section
          aria-labelledby="attention-title"
          className={cn(
            card,
            "flex flex-col gap-4 xl:col-start-2 xl:row-start-1",
          )}
        >
          <h2 id="attention-title" className="text-lg text-fg">
            {td("attention")}
          </h2>
          {loading ? (
            <p className="py-4 text-sm text-fg-muted">{t("loading")}</p>
          ) : queue.length === 0 ? (
            <p className="flex items-center gap-2 rounded-xl bg-success-soft p-4 text-sm text-success">
              <Icon name="task_alt" size={20} className="shrink-0" />
              {td("nothing")}
            </p>
          ) : (
            <>
              <div
                role="tablist"
                aria-label={td("attention")}
                className="grid grid-cols-3 gap-1 rounded-2xl border border-line bg-hover p-1"
              >
                {(
                  [
                    ["all", td("tabAll")],
                    ["payments", td("tabPayments")],
                    ["renewals", td("tabRenewals")],
                  ] as const
                ).map(([id, label]) => {
                  const active = queueTab === id;
                  const count = queueCount(id);
                  return (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setQueueTab(id)}
                      className={cn(
                        "flex min-w-0 flex-col items-center justify-center rounded-xl px-1 py-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                        active
                          ? "bg-white shadow-[0_1px_3px_rgb(22_16_38/0.18)]"
                          : "hover:bg-white/60",
                      )}
                    >
                      <span
                        className={cn(
                          "font-[family-name:var(--font-outfit)] text-lg leading-none tabular-nums",
                          active
                            ? "text-fg"
                            : count > 0
                              ? "text-fg-2"
                              : "text-fg-faint",
                        )}
                      >
                        {count}
                      </span>
                      <span
                        className={cn(
                          "mt-1 w-full truncate text-center text-xs",
                          active ? "font-medium text-fg" : "text-fg-muted",
                        )}
                      >
                        {label}
                      </span>
                    </button>
                  );
                })}
              </div>
              {visibleQueue.length === 0 ? (
                <p className="py-2 text-sm text-fg-muted">{td("nothing")}</p>
              ) : (
                <ul className="flex flex-col divide-y divide-line">
                  {visibleQueue.map(({ kind, lease }) => (
                    <li key={`${kind}-${lease.invoice?.id ?? lease.id}`}>
                      <Link
                        href={buildViewLeaseHref(lease.id)}
                        className="-mx-2 flex items-start gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-subtle"
                      >
                        <Thumb
                          src={thumbFor(lease.propertyId)}
                          alt=""
                          className="size-11"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-2">
                            <span className="truncate text-[15px] font-medium text-fg">
                              {lease.user?.name ||
                                contactSummary(lease.user) ||
                                "—"}
                            </span>
                            <span
                              className={cn(
                                "shrink-0 rounded-full px-2 py-0.5 text-xs font-medium",
                                kind === "unpaidOverdue"
                                  ? "bg-danger-soft text-danger"
                                  : "bg-hover text-fg-2",
                              )}
                            >
                              {t(`queues.kinds.${kind}`)}
                            </span>
                          </span>
                          <span className="block truncate text-xs text-fg-muted">
                            {lease.unit?.name ?? "—"}
                            {lease.property?.name
                              ? ` · ${lease.property.name}`
                              : ""}
                          </span>
                          <span className="mt-1 block text-sm text-fg-2">
                            {queueDetail(kind, lease)}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              {tabQueue.length > visibleQueue.length ? (
                <Link
                  href="/admin/leases"
                  className="inline-flex items-center gap-1 self-start group text-sm font-medium text-fg"
                >
                  <span className="underline decoration-fg/30 underline-offset-4 group-hover:decoration-fg">
                    {td("viewAllLeases")}
                  </span>
                  <Icon name="arrow_forward" size={16} />
                </Link>
              ) : null}
            </>
          )}
        </section>

        <div className="flex min-w-0 flex-col gap-4 xl:col-start-1 xl:row-start-1">
          {/* Cash flow: one card, income or expenses, last 6 months. */}
          <section
            aria-labelledby="cashflow-title"
            className={cn(card, "flex flex-col gap-5")}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 id="cashflow-title" className="text-lg text-fg">
                  {td("cashflow")}
                </h2>
                <p className="text-sm text-fg-muted">
                  {periodOn
                    ? `${formatDate(flowFrom, locale)} – ${formatDate(flowTo, locale)}`
                    : td("last6")}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <AdminDateRangePicker
                  from={flowFrom}
                  to={flowTo}
                  onChange={({ from, to }) => {
                    setFlowFrom(from);
                    setFlowTo(to);
                  }}
                  placeholder={td("flowPeriod")}
                  className="w-60"
                />
                <Segmented
                  label={td("cashflow")}
                  value={series}
                  onChange={setSeries}
                  options={[
                    { id: "income", label: td("income") },
                    { id: "expense", label: td("expenses") },
                  ]}
                />
              </div>
            </div>
            <div>
              <p className="text-sm text-fg-muted">
                {periodOn
                  ? series === "income"
                    ? td("periodIncome")
                    : td("periodExpense")
                  : series === "income"
                    ? td("collectedOf")
                    : td("spentMonth")}
              </p>
              <p className="mt-1 font-[family-name:var(--font-outfit)] text-[clamp(1.75rem,2.4vw,2.25rem)] leading-tight tracking-[-0.02em] text-fg tabular-nums">
                {flowLoading
                  ? "…"
                  : formatIdrCompact(
                      periodOn
                        ? periodTotal
                        : series === "income"
                          ? (collections?.monthIncome ?? 0)
                          : (lastMonth?.expense ?? 0),
                    )}
                {series === "income" && !periodOn ? (
                  <span className="ml-2 font-[family-name:var(--font-manrope)] text-base tracking-normal text-fg-muted">
                    {td("contracted", {
                      amount: formatIdrCompact(
                        collections?.contractedActiveValue ?? 0,
                      ),
                    })}
                  </span>
                ) : null}
              </p>
            </div>
            {seriesBars.length > 0 ? (
              <MonthBars
                months={seriesBars}
                monthLabel={monthLabel}
                formatValue={formatIdrCompact}
              />
            ) : (
              <p className="py-6 text-sm text-fg-muted">
                {t("charts.cashFlow.empty")}
              </p>
            )}
          </section>

          {/* Recent leases (cards on phones, table from md) */}
          <section
            aria-labelledby="recent-title"
            className={cn(card, "flex flex-col gap-4")}
          >
            <div className="flex items-center justify-between gap-3">
              <h2 id="recent-title" className="text-lg text-fg">
                {td("recentLeases")}
              </h2>
              <Link
                href="/admin/leases"
                className="inline-flex items-center gap-1 group text-sm font-medium text-fg"
              >
                <span className="underline decoration-fg/30 underline-offset-4 group-hover:decoration-fg">
                  {td("viewAll")}
                </span>
                <Icon name="arrow_forward" size={16} />
              </Link>
            </div>
            <ul className="flex flex-col divide-y divide-line md:hidden">
              {leasesQuery.isLoading ? (
                <li className="py-6 text-sm text-fg-muted">{t("loading")}</li>
              ) : leases.length === 0 ? (
                <li className="py-6 text-sm text-fg-muted">{td("noLeases")}</li>
              ) : (
                leases.map((lease) => (
                  <li key={lease.id}>
                    <Link
                      href={buildViewLeaseHref(lease.id)}
                      className="flex items-center gap-3 py-3 active:bg-subtle"
                    >
                      <Thumb
                        src={thumbFor(lease.propertyId)}
                        alt=""
                        className="size-12"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-medium text-fg">
                          {lease.user?.name ||
                            contactSummary(lease.user) ||
                            "—"}
                        </span>
                        <span className="block truncate text-xs text-fg-muted">
                          {lease.unit?.name ?? "—"} ·{" "}
                          {lease.property?.name ??
                            lease.unit?.property?.name ??
                            ""}{" "}
                          · {formatDate(lease.startDate, locale)}
                        </span>
                      </span>
                      <span className="flex shrink-0 flex-col items-end gap-1">
                        <span className="text-[15px] font-medium tabular-nums text-fg">
                          {formatIdrCompact(lease.amountDue)}
                        </span>
                        <LeaseStandingBadge lease={lease} />
                      </span>
                    </Link>
                  </li>
                ))
              )}
            </ul>
            <div className="hidden overflow-x-auto rounded-xl border border-line md:block">
              <table className="w-full min-w-[36rem] text-left">
                <thead className="bg-subtle text-xs font-medium uppercase tracking-wide text-fg-muted">
                  <tr>
                    {LEASE_COLUMNS.map((k) => (
                      <th key={k} scope="col" className="px-4 py-3 font-medium">
                        {td(k)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {leasesQuery.isLoading ? (
                    <tr>
                      <td
                        colSpan={LEASE_COLUMNS.length}
                        className="px-4 py-8 text-sm text-fg-muted"
                      >
                        {t("loading")}
                      </td>
                    </tr>
                  ) : leases.length === 0 ? (
                    <tr>
                      <td
                        colSpan={LEASE_COLUMNS.length}
                        className="px-4 py-8 text-sm text-fg-muted"
                      >
                        {td("noLeases")}
                      </td>
                    </tr>
                  ) : (
                    leases.map((lease) => (
                      <tr
                        key={lease.id}
                        className="border-t border-line text-sm text-fg transition-colors hover:bg-subtle"
                      >
                        <td className="px-4 py-3">
                          <Link
                            href={buildViewLeaseHref(lease.id)}
                            className="flex items-center gap-3 hover:text-brand"
                          >
                            <Thumb
                              src={thumbFor(lease.propertyId)}
                              alt=""
                              className="size-10"
                            />
                            <span className="min-w-0">
                              <span className="block truncate font-medium">
                                {lease.unit?.name ?? "—"}
                              </span>
                              <span className="block truncate text-xs text-fg-muted">
                                {lease.property?.name ??
                                  lease.unit?.property?.name ??
                                  ""}
                              </span>
                            </span>
                          </Link>
                        </td>
                        <td className="px-4 py-3">
                          {lease.user?.name ||
                            contactSummary(lease.user) ||
                            "—"}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 tabular-nums">
                          {formatIdrCompact(lease.amountDue)}
                        </td>
                        <td className="px-4 py-3 text-fg-2">
                          {formatDate(lease.startDate, locale)}
                        </td>
                        <td className="px-4 py-3">
                          <LeaseStandingBadge lease={lease} />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "morning";
  if (hour < 17) return "afternoon";
  return "evening";
}

/** Income / expense per Jakarta month, every month of the range included (empty ones as 0). */
function bucketByMonth(
  entries: { date: string; type: "income" | "expense"; amount: number }[],
  from: string,
  to: string,
) {
  const months = new Map<
    string,
    { month: string; income: number; expense: number }
  >();
  let [y, m] = from.split("-").map(Number) as [number, number];
  const last = to.slice(0, 7);
  for (;;) {
    const key = `${y}-${String(m).padStart(2, "0")}`;
    months.set(key, { month: key, income: 0, expense: 0 });
    if (key >= last) break;
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  for (const e of entries) {
    // Stored as Jakarta midnight (UTC the day before), so key by the Jakarta day.
    const bucket = months.get(toDateInputValue(e.date).slice(0, 7));
    if (bucket) bucket[e.type] += e.amount;
  }
  return [...months.values()];
}

function DashboardLoading({ label }: { label: string }) {
  return (
    <output
      aria-live="polite"
      className="flex min-h-[60vh] flex-col items-center justify-center gap-5"
    >
      <BrandMark className="size-16 animate-pulse motion-reduce:animate-none" />
      <div className="h-1 w-40 overflow-hidden rounded-full bg-brand-soft">
        <div className="h-full w-1/3 animate-[dashboard-load_1.2s_ease-in-out_infinite] rounded-full bg-brand motion-reduce:w-full motion-reduce:animate-none" />
      </div>
      <p className="text-sm text-fg-muted">{label}</p>
    </output>
  );
}
