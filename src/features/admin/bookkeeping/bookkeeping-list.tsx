"use client";

import { useLocale, useTranslations } from "next-intl";
import { useCallback, useMemo, useState } from "react";
import { Icon } from "@/components/shared/Icon";
import {
  isLeaseIncomeEntry,
  leaseToIncomeEntry,
  sumPaidLeaseIncome,
} from "@/features/admin/bookkeeping/calculate-lease-income";
import { computeLedgerSummary } from "@/features/admin/bookkeeping/compute-ledger-summary";
import { AdminAlert } from "@/features/admin/components/admin-alert";
import { AdminDateRangePicker } from "@/features/admin/components/admin-field";
import { AdminPageHeader } from "@/features/admin/components/admin-page-header";
import { AdminPagination } from "@/features/admin/components/admin-pagination";
import {
  AdminToolbar,
  usePropertyToolbarFilter,
} from "@/features/admin/components/admin-toolbar";
import { RecapSection } from "@/features/admin/components/recap-section";
import { adminPageIcons } from "@/features/admin/constants/nav-items";
import { AdminDeleteDialog } from "@/features/admin/crud/admin-delete-dialog";
import { getLedgerEntrySortValue } from "@/features/admin/crud/admin-table-sort";
import { useClientTable } from "@/features/admin/crud/use-client-table";
import { useDeleteDialog } from "@/features/admin/crud/use-delete-dialog";
import { useAdminLookups } from "@/features/admin/hooks/use-admin-lookups";
import { useAdminPropertyFilter } from "@/features/admin/hooks/use-admin-property-filter";
import {
  useLeases,
  useLedgerEntries,
  useLedgerEntryMutations,
  useRecaps,
} from "@/features/admin/hooks/use-admin-queries";
import {
  EmptyPanel,
  IconAction,
  panel,
  rupiah,
  SkeletonCards,
} from "@/features/admin/inventory/inventory-kit";
import { resolveLeasePropertyName } from "@/features/admin/lib/entity-display";
import { getErrorMessage } from "@/features/admin/lib/errors";
import {
  formatDate,
  formatIdrCompact,
  formatIdrTable,
} from "@/features/admin/lib/format";
import {
  showApiError,
  showApiSuccess,
} from "@/features/admin/lib/show-api-error";
import { Segmented } from "@/features/admin/overview/dashboard-widgets";
import type { LedgerEntry, LedgerEntryType } from "@/lib/types/admin";
import { cn } from "@/lib/utils";

const BASE = "/admin/bookkeeping";

/** Same widths in the column header and every row, so amounts line up. */
const amountCol = "w-[4.75rem] shrink-0 text-right tabular-nums sm:w-32";
const actionCol = "flex w-10 shrink-0 justify-end sm:w-[5.5rem]";

type TypeFilter = "" | LedgerEntryType;

function isDateInRange(
  date: string,
  startDate: string,
  endDate: string,
): boolean {
  const day = date.slice(0, 10);
  if (startDate && day < startDate) return false;
  if (endDate && day > endDate) return false;
  return true;
}

export function BookkeepingList() {
  const t = useTranslations("admin.crud");
  const tp = useTranslations("admin.pages.bookkeeping");
  const { propertyId: propertyFilter, setPropertyId: setPropertyFilter } =
    useAdminPropertyFilter();
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [search, setSearch] = useState("");
  const tb = useTranslations("admin.pages.ledger");
  const locale = useLocale();
  // With no dates picked, show only the open period (after the last recap).
  const { data: recapData } = useRecaps("bank");
  const pickedDates = Boolean(startDate || endDate);
  const fromDate = pickedDates ? startDate : (recapData?.nextStartDate ?? "");

  const dateRangeError = useMemo(() => {
    if (startDate && endDate && startDate > endDate) {
      return tp("invalidDateRange");
    }
    return null;
  }, [startDate, endDate, tp]);

  const filters = useMemo(
    () => ({
      ...(propertyFilter ? { propertyId: propertyFilter } : {}),
      ...(typeFilter ? { type: typeFilter } : {}),
      ...(!dateRangeError && fromDate ? { startDate: fromDate } : {}),
      ...(!dateRangeError && endDate ? { endDate } : {}),
    }),
    [propertyFilter, typeFilter, fromDate, endDate, dateRangeError],
  );

  const {
    data,
    isLoading,
    error,
    isError: ledgerError,
  } = useLedgerEntries(filters, !dateRangeError);
  const {
    data: leases = [],
    isLoading: leasesLoading,
    isError: leasesError,
    error: leasesQueryError,
  } = useLeases(propertyFilter ? { propertyId: propertyFilter } : undefined);
  const entries = data?.data ?? [];
  const activeEntries = useMemo(
    () => entries.filter((entry) => entry.reversedAt == null),
    [entries],
  );
  const ledgerSummary = data?.summary ?? computeLedgerSummary(activeEntries);
  const postedRentLeaseIds = useMemo(() => {
    const ids = new Set<string>();
    for (const entry of activeEntries) {
      if (entry.leaseId && entry.category === "rent") {
        ids.add(entry.leaseId);
      }
    }
    // Rent paid in cash lives in petty cash, never in the bank ledger.
    for (const lease of leases) {
      if (lease.invoices?.some((inv) => inv.paymentMethod === "cash")) {
        ids.add(lease.id);
      }
    }
    return ids;
  }, [activeEntries, leases]);
  const leaseIncome = useMemo(() => {
    const paidLeases = leases.filter(
      (l) => l.status === "paid" && !postedRentLeaseIds.has(l.id),
    );
    const inRange =
      fromDate || endDate
        ? paidLeases.filter((lease) =>
            isDateInRange(lease.startDate, fromDate, endDate),
          )
        : paidLeases;
    return sumPaidLeaseIncome(inRange);
  }, [leases, fromDate, endDate, postedRentLeaseIds]);
  const summary = useMemo(
    () => ({
      income: ledgerSummary.income + leaseIncome,
      expense: ledgerSummary.expense,
      net: ledgerSummary.income + leaseIncome - ledgerSummary.expense,
    }),
    [ledgerSummary, leaseIncome],
  );
  const mutations = useLedgerEntryMutations();
  const deleteDialog = useDeleteDialog<LedgerEntry>();
  const lookups = useAdminLookups();

  const leaseIncomeEntries = useMemo(() => {
    if (typeFilter === "expense") return [];
    return leases
      .filter((lease) => !postedRentLeaseIds.has(lease.id))
      .map((lease) =>
        leaseToIncomeEntry(
          lease,
          tp("leaseIncomeDescription", {
            unit: lease.unit?.name ?? lease.unitId,
            property: resolveLeasePropertyName(lease, lookups),
          }),
        ),
      )
      .filter((row): row is LedgerEntry => row != null)
      .filter((row) => isDateInRange(row.date, fromDate, endDate));
  }, [leases, typeFilter, tp, lookups, fromDate, endDate, postedRentLeaseIds]);

  const allEntries = useMemo(
    () => [...leaseIncomeEntries, ...activeEntries],
    [leaseIncomeEntries, activeEntries],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return allEntries;
    // Notes are how entries are told apart, so search reads them.
    return allEntries.filter((entry) => {
      const property = entry.property?.name ?? "";
      return [entry.description, property].join(" ").toLowerCase().includes(q);
    });
  }, [allEntries, search]);

  const getSortValue = useCallback(
    (item: LedgerEntry, key: string) => getLedgerEntrySortValue(item, key),
    [],
  );

  const { page, setPage, pageData, total, pageSize, setPageSize } =
    useClientTable(filtered, getSortValue, {
      defaultSortKey: "date",
      defaultSortDirection: "desc",
    });

  async function confirmDelete() {
    if (!deleteDialog.item) return;
    try {
      await mutations.remove.mutateAsync(deleteDialog.item.id);
      showApiSuccess(t("deleted"));
      deleteDialog.close();
    } catch (err) {
      showApiError(err, t("deleteFailed"));
    }
  }

  const pending = mutations.remove.isPending;
  const loading = isLoading || leasesLoading;

  // Monthly cash flow from everything in view (ledger + lease rent).
  const months = useMemo(() => {
    const map = new Map<string, { income: number; expense: number }>();
    for (const e of allEntries) {
      const key = e.date.slice(0, 7);
      const m = map.get(key) ?? { income: 0, expense: 0 };
      m[e.type] += e.amount;
      map.set(key, m);
    }
    return [...map.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([month, v]) => ({ month, ...v }));
  }, [allEntries]);

  const days = useMemo(() => {
    const groups: { day: string; entries: LedgerEntry[]; net: number }[] = [];
    for (const e of pageData) {
      const day = e.date.slice(0, 10);
      let g = groups[groups.length - 1];
      if (!g || g.day !== day) {
        g = { day, entries: [], net: 0 };
        groups.push(g);
      }
      g.entries.push(e);
      g.net += e.type === "income" ? e.amount : -e.amount;
    }
    return groups;
  }, [pageData]);

  const periodLabel =
    fromDate || endDate
      ? `${fromDate ? formatDate(fromDate, locale) : "…"} – ${endDate ? formatDate(endDate, locale) : "…"}`
      : tb("allTime");
  const tt = useTranslations("admin.toolbar");
  const propertyToolbar = usePropertyToolbarFilter(
    propertyFilter,
    setPropertyFilter,
  );

  return (
    <>
      <AdminPageHeader
        title={tp("title")}
        description={tp("description")}
        className="mb-5"
        secondaryAction={{
          label: tb("addIncome"),
          href: `${BASE}/new?type=income`,
          icon: "add",
        }}
        primaryAction={{
          label: tb("addExpense"),
          href: `${BASE}/new?type=expense`,
          icon: "remove",
        }}
      />

      {/* Statement: in, out, net for the period, then month by month. */}
      <section
        aria-label={tb("netResult")}
        className={cn(
          panel,
          "mb-5 grid gap-6 p-5 sm:p-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-10",
        )}
      >
        <div className="flex min-w-0 flex-col">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-fg-muted">{tb("netResult")}</p>
            <span className="rounded-full bg-hover px-3 py-1 text-xs text-fg-2">
              {periodLabel}
            </span>
          </div>
          <p
            className={cn(
              "mt-1 font-[family-name:var(--font-outfit)] text-[clamp(2rem,3.2vw,2.75rem)] leading-none tracking-[-0.03em] tabular-nums",
              summary.net >= 0 ? "text-fg" : "text-danger",
            )}
          >
            {summary.net < 0 ? "−" : ""}Rp{" "}
            {formatIdrTable(Math.abs(summary.net))}
          </p>
          <dl className="mt-auto grid grid-cols-2 gap-3 pt-6">
            <div className="rounded-2xl bg-subtle p-4">
              <dt className="flex items-center gap-1.5 text-sm text-fg-2">
                <span className="size-2 rounded-full bg-success" />
                {tp("stats.income")}
              </dt>
              <dd className="mt-1 text-lg tabular-nums text-fg">
                {rupiah(summary.income)}
              </dd>
            </div>
            <div className="rounded-2xl bg-subtle p-4">
              <dt className="flex items-center gap-1.5 text-sm text-fg-2">
                <span className="size-2 rounded-full bg-danger" />
                {tp("stats.expense")}
              </dt>
              <dd className="mt-1 text-lg tabular-nums text-fg">
                {rupiah(summary.expense)}
              </dd>
              {summary.expense === 0 ? (
                <dd className="text-xs text-fg-muted">
                  {tp("stats.noExpenseYet")}
                </dd>
              ) : null}
            </div>
          </dl>
        </div>

        <div className="flex min-w-0 flex-col">
          <h2 className="text-sm text-fg-muted">{tb("byMonth")}</h2>
          {months.length === 0 ? (
            <p className="mt-6 text-sm text-fg-muted">{t("empty")}</p>
          ) : (
            <MonthChart months={months} locale={locale} />
          )}
        </div>
      </section>

      <AdminToolbar
        search={{
          value: search,
          onChange: setSearch,
          placeholder: t("searchBookkeeping"),
        }}
        filters={[
          {
            key: "type",
            label: tt("type"),
            active: typeFilter !== "",
            chip:
              typeFilter === "income" ? tp("typeIncome") : tp("typeExpense"),
            onClear: () => setTypeFilter(""),
            width: "w-auto",
            control: (
              <Segmented
                label={tp("typeFilter")}
                value={typeFilter || "all"}
                onChange={(v) => {
                  setTypeFilter(v === "all" ? "" : v);
                  setPage(1);
                }}
                options={[
                  { id: "all", label: tp("allTypes") },
                  { id: "income", label: tp("typeIncome") },
                  { id: "expense", label: tp("typeExpense") },
                ]}
              />
            ),
          },
          propertyToolbar,
          {
            key: "dates",
            label: tt("dates"),
            active: Boolean(startDate || endDate),
            chip: periodLabel,
            onClear: () => {
              setStartDate("");
              setEndDate("");
            },
            width: "w-60",
            control: (
              <AdminDateRangePicker
                from={startDate}
                to={endDate}
                onFromChange={setStartDate}
                onToChange={setEndDate}
                placeholder={tp("dateRangePlaceholder")}
              />
            ),
          },
        ]}
        resultCount={loading ? undefined : total}
      />

      {dateRangeError && (
        <p className="mb-4 text-sm text-danger">{dateRangeError}</p>
      )}

      {(ledgerError || leasesError) && (
        <div className="mb-4 space-y-2">
          {ledgerError && (
            <AdminAlert message={getErrorMessage(error, t("loadFailed"))} />
          )}
          {leasesError && (
            <AdminAlert
              message={getErrorMessage(
                leasesQueryError,
                tp("leasesLoadFailed"),
              )}
            />
          )}
        </div>
      )}

      {/* Journal, grouped by day */}
      {loading ? (
        <SkeletonCards count={2} />
      ) : filtered.length === 0 ? (
        <EmptyPanel icon={adminPageIcons.bookkeeping} title={t("empty")} />
      ) : (
        <section className={cn(panel, "overflow-hidden")}>
          <header className="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 className="text-lg font-medium tracking-tight text-fg">
              {tb("journal")}
            </h2>
            <span className="text-sm text-fg-muted">
              {tb("entriesCount", { count: total })}
            </span>
          </header>
          {/* Accounting layout: money in on the left, money out on the right. */}
          <div className="flex items-center gap-2 border-b border-line px-5 py-2 text-xs font-medium text-fg-muted sm:gap-3">
            <span className="hidden w-10 sm:block" />
            <span className="flex-1">{tb("colEntry")}</span>
            <span className={cn(amountCol, "text-success")}>{tb("colIn")}</span>
            <span className={cn(amountCol, "text-danger")}>{tb("colOut")}</span>
            <span className={actionCol} />
          </div>
          {days.map((g) => (
            <div key={g.day}>
              <div className="flex items-center justify-between bg-subtle px-5 py-2 text-sm">
                <span className="font-medium text-fg-2">
                  {new Intl.DateTimeFormat(locale, {
                    weekday: "short",
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  }).format(new Date(`${g.day}T00:00:00`))}
                </span>
                <span
                  className={cn(
                    "tabular-nums",
                    g.net >= 0 ? "text-success" : "text-danger",
                  )}
                >
                  {g.net >= 0 ? "+" : "−"}
                  {rupiah(Math.abs(g.net))}
                </span>
              </div>
              <ul className="divide-y divide-line">
                {g.entries.map((entry) => {
                  // Rent rows (computed, or posted from a paid bill) are changed on the lease.
                  const fromLease =
                    isLeaseIncomeEntry(entry.id) || Boolean(entry.invoiceId);
                  const fromDeposit = Boolean(entry.pettyCashDepositId);
                  const receipts = entry.attachments?.length ?? 0;
                  return (
                    <li
                      key={entry.id}
                      className="flex items-center gap-2 px-5 py-3 sm:gap-3"
                    >
                      <span className="hidden sm:block">
                        <TypeIcon type={entry.type} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[15px] font-medium text-fg">
                          {entry.description}
                        </p>
                        <p className="flex flex-wrap items-center gap-x-1.5 text-xs text-fg-muted">
                          <span>
                            {entry.property?.name ?? tp("generalShort")}
                          </span>
                          {receipts > 0 ? (
                            <span className="inline-flex items-center gap-0.5">
                              <span aria-hidden>·</span>
                              <Icon name="attach_file" size={13} />
                              {receipts}
                            </span>
                          ) : null}
                          {fromLease ? (
                            <span className="rounded-full bg-brand-soft px-2 py-0.5 text-xs font-medium text-brand">
                              {tp("fromLease")}
                            </span>
                          ) : null}
                          {fromDeposit ? (
                            <span className="rounded-full bg-brand-soft px-2 py-0.5 text-xs font-medium text-brand">
                              {tp("fromDeposit")}
                            </span>
                          ) : null}
                        </p>
                      </div>
                      {(["income", "expense"] as const).map((col) => (
                        <p
                          key={col}
                          className={cn(
                            amountCol,
                            "text-sm font-medium sm:text-[15px]",
                            col === "income" ? "text-success" : "text-danger",
                          )}
                        >
                          {entry.type === col ? (
                            <>
                              <span className="sm:hidden">
                                {rupiah(entry.amount)}
                              </span>
                              <span className="hidden sm:inline">
                                Rp {formatIdrTable(entry.amount)}
                              </span>
                            </>
                          ) : null}
                        </p>
                      ))}
                      <span className={actionCol}>
                        {fromLease || fromDeposit ? null : (
                          <>
                            <span className="hidden gap-1.5 sm:flex">
                              <IconAction
                                icon="edit"
                                label={t("editTitle")}
                                href={`${BASE}/${entry.id}/edit`}
                              />
                              <IconAction
                                icon="delete"
                                tone="danger"
                                label={t("deleteConfirm")}
                                onClick={() => deleteDialog.openDelete(entry)}
                                disabled={pending}
                              />
                            </span>
                            <span className="sm:hidden">
                              <IconAction
                                icon="chevron_right"
                                label={t("editTitle")}
                                href={`${BASE}/${entry.id}/edit`}
                              />
                            </span>
                          </>
                        )}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
          {total > pageSize ? (
            <div className="border-t border-line">
              <AdminPagination
                page={page}
                pageSize={pageSize}
                total={total}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
              />
            </div>
          ) : null}
        </section>
      )}

      <RecapSection
        book="bank"
        onView={(from, to) => {
          setStartDate(from);
          setEndDate(to);
          setPage(1);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      />

      <AdminDeleteDialog
        open={deleteDialog.open}
        onOpenChange={(open) => !open && deleteDialog.close()}
        itemName={deleteDialog.item?.description ?? ""}
        onConfirm={confirmDelete}
        pending={pending}
      />
    </>
  );
}

/** Money in (green) or out (red); the note says what it was for. */
function TypeIcon({ type }: { type: LedgerEntryType }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-full",
        type === "income"
          ? "bg-success-soft text-success"
          : "bg-danger-soft text-danger",
      )}
    >
      <Icon name={type === "income" ? "south_west" : "north_east"} size={19} />
    </span>
  );
}

function MonthChart({
  months,
  locale,
}: {
  months: { month: string; income: number; expense: number }[];
  locale: string;
}) {
  const max = Math.max(1, ...months.flatMap((m) => [m.income, m.expense]));
  const label = (month: string) => {
    const [y, m] = month.split("-").map(Number);
    return new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" })
      .format(new Date(Date.UTC(y ?? 2000, (m ?? 1) - 1, 1)))
      .toUpperCase();
  };
  const bar = (v: number) => ({ height: `${Math.max(2, (v / max) * 100)}%` });
  return (
    <div className="mt-4 flex flex-1 items-end gap-2 sm:gap-4">
      {months.map((m, i) => {
        const net = m.income - m.expense;
        const last = i === months.length - 1;
        return (
          <div
            key={m.month}
            className="flex min-w-0 flex-1 flex-col items-center gap-1.5"
            title={`${label(m.month)} · +${rupiah(m.income)} / −${rupiah(m.expense)}`}
          >
            <div className="flex h-36 w-full items-end justify-center gap-1">
              <div
                className={cn(
                  "w-full max-w-5 rounded-t-[5px] rounded-b-[2px] bg-success",
                  !last && "opacity-45",
                )}
                style={bar(m.income)}
              />
              <div
                className={cn(
                  "w-full max-w-5 rounded-t-[5px] rounded-b-[2px] bg-danger",
                  !last && "opacity-45",
                )}
                style={bar(m.expense)}
              />
            </div>
            <span
              className={cn(
                "text-xs",
                last ? "font-medium text-fg" : "text-fg-muted",
              )}
            >
              {label(m.month)}
            </span>
            <span
              className={cn(
                // Too tight on phones; the bar heights carry the story there.
                "hidden w-full truncate text-center text-xs tabular-nums sm:block",
                net >= 0 ? "text-success" : "text-danger",
              )}
            >
              {net >= 0 ? "+" : "−"}
              {formatIdrCompact(Math.abs(net))}
            </span>
          </div>
        );
      })}
    </div>
  );
}
