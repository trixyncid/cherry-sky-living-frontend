"use client";

import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { chipClass } from "@/components/ds/Fields";
import { Icon } from "@/components/shared/Icon";
import { AdminAlert } from "@/features/admin/components/admin-alert";
import { AdminSelect } from "@/features/admin/components/admin-field";
import { AdminPageHeader } from "@/features/admin/components/admin-page-header";
import {
  AdminToolbar,
  usePropertyToolbarFilter,
} from "@/features/admin/components/admin-toolbar";
import { LeaseStandingBadge } from "@/features/admin/components/status-badge";
import { adminPageIcons } from "@/features/admin/constants/nav-items";
import { useAdminLookups } from "@/features/admin/hooks/use-admin-lookups";
import { useAdminPropertyFilter } from "@/features/admin/hooks/use-admin-property-filter";
import {
  useLeaseMutations,
  useLeases,
} from "@/features/admin/hooks/use-admin-queries";
import {
  EmptyPanel,
  panel,
  rupiah,
  SkeletonCards,
} from "@/features/admin/inventory/inventory-kit";
import {
  getLeaseEndDateValue,
  resolveLeasePropertyName,
  resolveLeaseTenantLabel,
} from "@/features/admin/lib/entity-display";
import { getErrorMessage } from "@/features/admin/lib/errors";
import { formatDate } from "@/features/admin/lib/format";
import {
  showApiError,
  showApiSuccess,
} from "@/features/admin/lib/show-api-error";
import {
  Avatar,
  DueChip,
  daysUntil,
} from "@/features/admin/operations/ops-kit";
import { Segmented } from "@/features/admin/overview/dashboard-widgets";
import { Link } from "@/i18n/routing";
import type { Lease, LeaseInvoice } from "@/lib/types/admin";
import { cn } from "@/lib/utils";

const BASE = "/admin/leases";
const COLUMN_PREVIEW = 8;
const LIST_PAGE = 50;

/** Where a lease sits, by what the manager has to do about it. */
type Group = "due" | "review" | "upcoming" | "ok";

const GROUPS: {
  id: Group;
  key: "colDue" | "colReview" | "colUpcoming" | "colPaid";
  dot: string;
}[] = [
  { id: "due", key: "colDue", dot: "bg-danger" },
  { id: "review", key: "colReview", dot: "bg-warning" },
  { id: "upcoming", key: "colUpcoming", dot: "bg-fg-faint" },
  { id: "ok", key: "colPaid", dot: "bg-success" },
];

/**
 * Due now = overdue or due today; To review = a receipt to check; Not due
 * yet = nothing paid and the first bill still ahead; On track = paid so far.
 * Falls back to the stored status for responses without a schedule.
 */
function groupFor(lease: Lease): Group {
  const state = lease.billing?.state;
  if (!state)
    return lease.status === "waiting_for_review"
      ? "review"
      : lease.status === "paid"
        ? "ok"
        : "due";
  if (state === "overdue" || state === "due" || state === "pending")
    return "due";
  if (state === "review") return "review";
  if (state === "upcoming") return "upcoming";
  return "ok";
}

/** The bill a card is about: the most urgent open bill. */
function focusInvoice(lease: Lease): LeaseInvoice | null {
  const open = (lease.invoices ?? []).filter((inv) => inv.status !== "paid");
  return (
    open.find((inv) => inv.status === "waiting_for_review") ??
    open.find((inv) => inv.daysLate > 0) ??
    open[0] ??
    null
  );
}

const byDue = (a: Lease, b: Lease) =>
  (focusInvoice(a)?.dueDate ?? "").localeCompare(
    focusInvoice(b)?.dueDate ?? "",
  );

/**
 * Leases: a payment board grouped by what needs doing (most urgent first),
 * or a paged table. Cards open the lease; actions show only where they apply.
 */
export function LeasesList() {
  const t = useTranslations("admin.crud");
  const tp = useTranslations("admin.pages.leases");
  const to = useTranslations("admin.pages.operations");
  const tt = useTranslations("admin.toolbar");
  const { propertyId: propertyFilter, setPropertyId: setPropertyFilter } =
    useAdminPropertyFilter();
  const [search, setSearch] = useState("");
  const [view, setView] = useState<"board" | "list">("board");
  const [groupFilter, setGroupFilter] = useState<"" | Group>("");
  const [mobileGroup, setMobileGroup] = useState<Group | null>(null);
  const {
    data = [],
    isLoading,
    error,
  } = useLeases({
    propertyId: propertyFilter || undefined,
  });
  const lookups = useAdminLookups();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const byGroup = groupFilter
      ? data.filter((l) => groupFor(l) === groupFilter)
      : data;
    if (!q) return byGroup;
    return byGroup.filter((lease) =>
      [
        lease.unit?.name ?? lease.unitId,
        resolveLeasePropertyName(lease, lookups),
        resolveLeaseTenantLabel(lease),
        ...(lease.occupants ?? []).map((o) => o.user?.name ?? ""),
      ]
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }, [data, search, lookups, groupFilter]);

  const groups = useMemo(() => {
    const by: Record<Group, Lease[]> = {
      due: [],
      review: [],
      upcoming: [],
      ok: [],
    };
    for (const l of filtered) by[groupFor(l)].push(l);
    by.due.sort((a, b) => (b.daysLate ?? 0) - (a.daysLate ?? 0) || byDue(a, b));
    by.review.sort((a, b) => a.updatedAt.localeCompare(b.updatedAt));
    by.upcoming.sort(byDue);
    by.ok.sort((a, b) =>
      (getLeaseEndDateValue(a) ?? "").localeCompare(
        getLeaseEndDateValue(b) ?? "",
      ),
    );
    return by;
  }, [filtered]);

  const kpis = useMemo(
    () => ({
      outstanding: filtered.reduce(
        (s, l) => s + (l.billing?.outstandingAmount ?? 0),
        0,
      ),
      overdue: groups.due.filter((l) => (l.billing?.overdueCount ?? 0) > 0)
        .length,
      review: groups.review.length,
      ending: filtered.filter((l) => {
        const end = getLeaseEndDateValue(l);
        if (!end) return false;
        const d = daysUntil(end);
        return d >= 0 && d <= 30;
      }).length,
    }),
    [groups, filtered],
  );

  const propertyToolbar = usePropertyToolbarFilter(
    propertyFilter,
    setPropertyFilter,
  );
  const ordered = GROUPS.flatMap((g) => groups[g.id]);
  // Until the user picks, phones open on the first group with leases.
  const activeGroup =
    mobileGroup ?? GROUPS.find((g) => groups[g.id].length > 0)?.id ?? "due";

  return (
    <>
      <AdminPageHeader
        title={tp("title")}
        description={tp("description")}
        primaryAction={{
          label: t("addLease"),
          href: `${BASE}/new`,
          icon: "add",
        }}
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi
          icon="account_balance_wallet"
          alert={kpis.outstanding > 0}
          label={to("outstanding")}
          value={rupiah(kpis.outstanding)}
        />
        <Kpi
          icon="warning"
          alert={kpis.overdue > 0}
          label={to("overdue")}
          value={String(kpis.overdue)}
        />
        <Kpi
          icon="rate_review"
          alert={kpis.review > 0}
          label={to("awaitingReview")}
          value={String(kpis.review)}
        />
        <Kpi
          icon="event_upcoming"
          label={to("endingSoon")}
          value={String(kpis.ending)}
        />
      </div>

      <AdminToolbar
        search={{
          value: search,
          onChange: setSearch,
          placeholder: t("searchLeases"),
        }}
        filters={[
          propertyToolbar,
          {
            key: "status",
            label: tt("status"),
            active: groupFilter !== "",
            chip: groupFilter
              ? to(GROUPS.find((g) => g.id === groupFilter)?.key ?? "colDue")
              : undefined,
            onClear: () => setGroupFilter(""),
            width: "w-48",
            control: (
              <AdminSelect
                value={groupFilter}
                onChange={(e) =>
                  setGroupFilter(e.target.value as typeof groupFilter)
                }
              >
                <option value="">{tt("all")}</option>
                {GROUPS.map((g) => (
                  <option key={g.id} value={g.id}>
                    {to(g.key)}
                  </option>
                ))}
              </AdminSelect>
            ),
          },
        ]}
        trailing={
          <Segmented
            label={to("view")}
            value={view}
            onChange={setView}
            options={[
              { id: "board", label: to("board") },
              { id: "list", label: to("list") },
            ]}
          />
        }
        resultCount={isLoading ? undefined : filtered.length}
      />

      {error ? (
        <div className="mb-4">
          <AdminAlert message={getErrorMessage(error, t("loadFailed"))} />
        </div>
      ) : null}

      {isLoading ? (
        <SkeletonCards count={4} className="lg:grid-cols-4" />
      ) : filtered.length === 0 ? (
        <EmptyPanel icon={adminPageIcons.leases} title={t("empty")} />
      ) : view === "board" ? (
        <>
          {/* Phones: one group at a time, chips wrap instead of scrolling. */}
          <div
            role="tablist"
            aria-label={to("board")}
            className="mb-3 flex flex-wrap gap-2 xl:hidden"
          >
            {GROUPS.map((g) => (
              <button
                key={g.id}
                type="button"
                role="tab"
                aria-selected={activeGroup === g.id}
                onClick={() => setMobileGroup(g.id)}
                className={chipClass(activeGroup === g.id)}
              >
                {to(g.key)}
                <span className="ml-1.5 tabular-nums opacity-70">
                  {groups[g.id].length}
                </span>
              </button>
            ))}
          </div>
          <div className="grid gap-3 xl:grid-cols-4">
            {GROUPS.map((g) => (
              <BoardColumn
                key={g.id}
                group={g}
                leases={groups[g.id]}
                hiddenOnMobile={activeGroup !== g.id}
              />
            ))}
          </div>
        </>
      ) : (
        <LeaseTable leases={ordered} />
      )}
    </>
  );
}

function BoardColumn({
  group,
  leases,
  hiddenOnMobile,
}: {
  group: (typeof GROUPS)[number];
  leases: Lease[];
  hiddenOnMobile: boolean;
}) {
  const to = useTranslations("admin.pages.operations");
  const [expanded, setExpanded] = useState(false);
  const shown = expanded ? leases : leases.slice(0, COLUMN_PREVIEW);

  return (
    <section
      aria-label={to(group.key)}
      className={cn(
        "flex min-w-0 flex-col rounded-[20px] bg-hover/60 p-2",
        hiddenOnMobile && "hidden xl:flex",
      )}
    >
      <header className="flex items-center justify-between px-2.5 pb-2 pt-1.5">
        <h3 className="flex items-center gap-2 text-[15px] text-fg">
          <span className={cn("size-2 rounded-full", group.dot)} />
          {to(group.key)}
        </h3>
        <span className="text-sm tabular-nums text-fg-muted">
          {leases.length}
        </span>
      </header>
      <ul className="flex flex-col gap-2">
        {shown.length === 0 ? (
          <li className="rounded-2xl border border-dashed border-line-strong px-4 py-8 text-center text-sm text-fg-muted">
            {to("emptyColumn")}
          </li>
        ) : (
          shown.map((lease) => (
            <LeaseCard key={lease.id} lease={lease} group={group.id} />
          ))
        )}
      </ul>
      {leases.length > COLUMN_PREVIEW ? (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="mx-auto mt-2 rounded-full px-4 py-2 text-sm font-medium text-fg hover:bg-white"
        >
          {expanded ? to("showLess") : to("showAll", { count: leases.length })}
        </button>
      ) : null}
    </section>
  );
}

const SMALL_BTN =
  "relative z-10 inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-medium transition-colors disabled:opacity-50";

function LeaseCard({ lease, group }: { lease: Lease; group: Group }) {
  const tp = useTranslations("admin.pages.leases");
  const to = useTranslations("admin.pages.operations");
  const tb = useTranslations("admin.pages.leases.billing");
  const locale = useLocale();
  const lookups = useAdminLookups();
  const mutations = useLeaseMutations();
  const tenant = resolveLeaseTenantLabel(lease);
  const end = getLeaseEndDateValue(lease);
  const bill = focusInvoice(lease);
  const billing = lease.billing;
  const late = bill?.daysLate ?? 0;
  const busy =
    mutations.confirmInvoices.isPending ||
    mutations.setInvoicePending.isPending;
  const inReview = bill?.status === "waiting_for_review";
  const canConfirm = inReview && !!bill?.proofAttachmentId;

  async function run(action: "confirm" | "reject") {
    if (!bill) return;
    try {
      if (action === "confirm") {
        await mutations.confirmInvoices.mutateAsync({
          id: lease.id,
          invoiceIds: [bill.id],
        });
      } else {
        await mutations.setInvoicePending.mutateAsync({
          id: lease.id,
          invoiceId: bill.id,
          status: "unpaid",
        });
      }
      showApiSuccess(
        tp(action === "confirm" ? "statusConfirmed" : "statusRejected"),
      );
    } catch (err) {
      showApiError(err, tp("statusUpdateFailed"));
    }
  }

  const renewalAsked =
    lease.leaseRenewal?.isRenewLease && !lease.leaseRenewal.isConfirmed;
  const showActions = group === "due" || inReview;

  return (
    <li className="relative rounded-2xl bg-white p-3.5 transition-shadow hover:shadow-[0_2px_10px_rgb(20_24_43/0.08)]">
      <div className="flex items-start gap-3">
        <Avatar
          name={tenant}
          seed={lease.userId}
          muted
          className="size-9 text-xs"
        />
        <div className="min-w-0 flex-1">
          <p className="flex min-w-0 items-center gap-1.5 text-[15px] text-fg">
            {/* Stretched link: the whole card opens the lease. */}
            <Link
              href={`${BASE}/${lease.id}/edit`}
              className="truncate font-medium after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-fg/30"
            >
              {tenant}
            </Link>
            <RoommatesChip lease={lease} />
          </p>
          <p className="truncate text-xs text-fg-muted">
            {lease.unit?.name ?? "—"} ·{" "}
            {resolveLeasePropertyName(lease, lookups)}
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-fg-2">
        {bill ? (
          <>
            <span className="text-[15px] tabular-nums text-fg">
              {rupiah(bill.amount + (bill.lateFeeAmount ?? 0))}
            </span>
            <span>
              {tb("billLabel", { n: bill.sequence })} ·{" "}
              {tb("dueOn", { date: formatDate(bill.dueDate, locale) })}
            </span>
            {bill.status === "unpaid" && late > 0 ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-danger-soft px-2 py-0.5 font-medium text-danger">
                {to("daysLate", { count: late })}
                {bill.lateFeeAmount > 0
                  ? ` · +${rupiah(bill.lateFeeAmount)}`
                  : null}
              </span>
            ) : bill.status === "unpaid" ? (
              <DueChip date={bill.dueDate} className="px-2 py-0.5" />
            ) : null}
          </>
        ) : end ? (
          <>
            <span>{to("endsOn", { date: formatDate(end, locale) })}</span>
            <DueChip date={end} warnWithin={30} className="px-2 py-0.5" />
          </>
        ) : null}
        {billing && billing.invoiceCount > 1 ? (
          <span className="text-fg-muted">
            {tb("summaryPaid", {
              paid: billing.paidCount,
              total: billing.invoiceCount,
            })}
          </span>
        ) : null}
        {bill?.lateFeeWaived ? (
          <span className="rounded-full bg-hover px-2 py-0.5 text-fg-2">
            {bill.lateFeeWaivedAmount
              ? tb("feeWaivedDetail", {
                  amount: rupiah(bill.lateFeeWaivedAmount),
                  days: bill.lateFeeWaivedDays ?? 0,
                })
              : tb("feeWaived")}
          </span>
        ) : null}
        {inReview && bill?.proofAttachmentId ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 font-medium text-success">
            <Icon name="receipt_long" size={14} />
            {to("proofAttached")}
          </span>
        ) : null}
        {renewalAsked ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-hover px-2 py-0.5 font-medium text-fg-2">
            <Icon name={adminPageIcons.leaseRenewals} size={14} />
            {to("renewalAsked")}
          </span>
        ) : null}
      </div>

      {showActions ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {canConfirm ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => void run("confirm")}
              className={cn(SMALL_BTN, "bg-fg text-white hover:bg-ink-2")}
            >
              <Icon name="check" size={16} />
              {tp("confirmPaid")}
            </button>
          ) : bill && !inReview ? (
            <Link
              href={`${BASE}/${lease.id}/edit#pembayaran`}
              className={cn(SMALL_BTN, "bg-fg text-white hover:bg-ink-2")}
            >
              <Icon name="payments" size={16} />
              {tb("recordPayment")}
            </Link>
          ) : null}
          {inReview ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => void run("reject")}
              className={cn(
                SMALL_BTN,
                "border border-line-strong bg-white text-danger hover:border-danger/40 hover:bg-danger-soft",
              )}
            >
              <Icon name="close" size={16} />
              {to("reject")}
            </button>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}

/** List view: a real table on desktop, stacked rows on phones, paged by 50. */
function LeaseTable({ leases }: { leases: Lease[] }) {
  const to = useTranslations("admin.pages.operations");
  const td = useTranslations("admin.pages.overview.dash");
  const locale = useLocale();
  const lookups = useAdminLookups();
  const [limit, setLimit] = useState(LIST_PAGE);
  const shown = leases.slice(0, limit);

  return (
    <section className={cn(panel, "overflow-hidden")}>
      <table className="w-full text-left text-sm">
        <thead className="hidden border-b border-line bg-subtle text-xs uppercase tracking-wide text-fg-muted md:table-header-group">
          <tr>
            <th scope="col" className="px-5 py-3 font-medium">
              {td("colTenant")}
            </th>
            <th scope="col" className="px-3 py-3 font-medium">
              {td("colTerm")}
            </th>
            <th scope="col" className="px-3 py-3 font-medium">
              {td("colStatus")}
            </th>
            <th scope="col" className="px-5 py-3 text-right font-medium">
              {td("colAmount")}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {shown.map((lease) => {
            const tenant = resolveLeaseTenantLabel(lease);
            const end = getLeaseEndDateValue(lease);
            const amount =
              lease.billing && lease.billing.outstandingAmount > 0
                ? lease.billing.outstandingAmount
                : (lease.amountDue ?? 0);
            return (
              <tr
                key={lease.id}
                className="relative grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 px-4 py-3 transition-colors hover:bg-subtle md:table-row md:p-0"
              >
                <td className="min-w-0 md:px-5 md:py-3">
                  <span className="flex items-center gap-3">
                    <Avatar
                      name={tenant}
                      seed={lease.userId}
                      muted
                      className="size-9 text-xs"
                    />
                    <span className="min-w-0">
                      <span className="flex min-w-0 items-center gap-1.5">
                        <Link
                          href={`${BASE}/${lease.id}/edit`}
                          className="truncate font-medium text-fg after:absolute after:inset-0"
                        >
                          {tenant}
                        </Link>
                        <RoommatesChip lease={lease} />
                      </span>
                      <span className="block truncate text-xs text-fg-muted">
                        {lease.unit?.name ?? "—"} ·{" "}
                        {resolveLeasePropertyName(lease, lookups)}
                      </span>
                    </span>
                  </span>
                </td>
                <td className="col-span-2 row-start-2 whitespace-nowrap pl-12 text-xs text-fg-2 md:table-cell md:px-3 md:py-3 md:text-sm">
                  {formatDate(lease.startDate, locale)} –{" "}
                  {end ? formatDate(end, locale) : "—"}
                </td>
                <td className="col-span-2 row-start-3 pl-12 md:table-cell md:px-3 md:py-3">
                  <LeaseStandingBadge lease={lease} />
                </td>
                <td className="text-right font-medium tabular-nums text-fg md:px-5 md:py-3">
                  {rupiah(amount)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {leases.length > limit ? (
        <div className="border-t border-line p-3 text-center">
          <button
            type="button"
            onClick={() => setLimit((n) => n + LIST_PAGE)}
            className="rounded-full px-4 py-2 text-sm font-medium text-fg hover:bg-hover"
          >
            {to("showMore", { shown: limit, total: leases.length })}
          </button>
        </div>
      ) : null}
    </section>
  );
}

function Kpi({
  icon,
  label,
  value,
  alert,
}: {
  icon: string;
  label: string;
  value: string;
  /** Red only when the number means work to do. */
  alert?: boolean;
}) {
  return (
    <div className={cn(panel, "flex items-center gap-3 p-4")}>
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-full",
          alert ? "bg-danger-soft text-danger" : "bg-hover text-fg-2",
        )}
      >
        <Icon name={icon} size={20} />
      </span>
      <div className="min-w-0">
        <p className="truncate text-sm text-fg-muted">{label}</p>
        <p className="truncate font-[family-name:var(--font-outfit)] text-xl tracking-tight tabular-nums text-fg">
          {value}
        </p>
      </div>
    </div>
  );
}

/** "+1" next to the primary tenant when roommates share the unit. */
function RoommatesChip({ lease }: { lease: Lease }) {
  const tp = useTranslations("admin.pages.leases.roommates");
  const roommates = lease.occupants ?? [];
  if (roommates.length === 0) return null;
  const names = roommates.map((o) => o.user?.name ?? "—").join(", ");
  return (
    <span
      title={tp("sharedWith", { names })}
      className="relative z-10 inline-flex shrink-0 items-center gap-0.5 rounded-full bg-hover px-1.5 py-0.5 text-xs font-medium text-fg-2"
    >
      <Icon name="group" size={12} />+{roommates.length}
      <span className="sr-only">{tp("sharedWith", { names })}</span>
    </span>
  );
}
