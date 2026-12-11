"use client";

import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { chipClass } from "@/components/ds/Fields";
import { Icon } from "@/components/shared/Icon";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AdminAlert } from "@/features/admin/components/admin-alert";
import {
  AdminCurrencyInput,
  AdminDatePicker,
  AdminDateRangePicker,
  AdminField,
  AdminFileInput,
  AdminSelect,
  adminInputClassName,
} from "@/features/admin/components/admin-field";
import { AdminPageHeader } from "@/features/admin/components/admin-page-header";
import { useAdminShell } from "@/features/admin/components/admin-shell-context";
import {
  AdminToolbar,
  usePropertyToolbarFilter,
} from "@/features/admin/components/admin-toolbar";
import { RecapSection } from "@/features/admin/components/recap-section";
import { adminPageIcons } from "@/features/admin/constants/nav-items";
import { useAdminPropertyFilter } from "@/features/admin/hooks/use-admin-property-filter";
import {
  usePettyCash,
  usePettyCashMutations,
  useRecaps,
} from "@/features/admin/hooks/use-admin-queries";
import {
  EmptyPanel,
  panel,
  SkeletonCards,
} from "@/features/admin/inventory/inventory-kit";
import { getErrorMessage } from "@/features/admin/lib/errors";
import {
  formatDate,
  formatIdr,
  formatIdrCompact,
  parseIdrInput,
  toDateInputValue,
} from "@/features/admin/lib/format";
import {
  showApiError,
  showApiSuccess,
} from "@/features/admin/lib/show-api-error";
import { Link } from "@/i18n/routing";
import type {
  ManualPettyCashType,
  PettyCashEntry,
  PettyCashEntryType,
} from "@/lib/types/admin";
import { cn } from "@/lib/utils";

const BASE = "/admin/petty-cash";

/** Same widths in the column header and every row, so amounts line up. */
const amountCol = "w-[4.75rem] shrink-0 text-right tabular-nums sm:w-32";
const actionCol = "flex w-[4.5rem] shrink-0 justify-end gap-1 sm:w-[5.25rem]";

/** Below this, a cash box is flagged "running low". */
export const PETTY_CASH_LOW_BALANCE = 200_000;

export const PETTY_CASH_TYPE_ICON: Record<PettyCashEntryType, string> = {
  top_up: "add_card",
  expense: "shopping_bag",
  cash_in: "south_west",
  return_to_bank: "account_balance",
  adjustment: "calculate",
};

const QUICK_ACTIONS: ManualPettyCashType[] = [
  "top_up",
  "cash_in",
  "return_to_bank",
];

const secondaryBtn =
  "inline-flex h-10 items-center gap-2 rounded-full border border-line-strong bg-panel px-4 text-sm font-medium text-fg transition-colors hover:border-fg hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";
const primaryBtn =
  "admin-btn-primary inline-flex h-10 items-center gap-2 rounded-full px-5 text-sm font-medium disabled:opacity-50";

/** Cash received that is still in the box can be ticked for a bank deposit. */
const isDepositable = (e: PettyCashEntry) =>
  e.type === "cash_in" && !e.reversedAt && !e.depositId;

function signedRupiah(amount: number): string {
  return `${amount > 0 ? "+" : amount < 0 ? "−" : ""}${formatIdr(Math.abs(amount))}`;
}

/**
 * Petty cash — a cash book per property, separate from the bank ledger.
 * Balance cards per property, quick actions, filters and the entry list with
 * the running balance; entries are voided, never deleted.
 */
export function PettyCashList() {
  const tp = useTranslations("admin.pages.pettyCash");
  const tb = useTranslations("admin.pages.bookkeeping");
  const tt = useTranslations("admin.toolbar");
  const tc = useTranslations("admin.crud");
  const tr = useTranslations("admin.pages.recap");
  const tl = useTranslations("admin.pages.ledger");
  const locale = useLocale();
  const { propertyId, setPropertyId } = useAdminPropertyFilter();
  const [type, setType] = useState<"" | PettyCashEntryType>("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [search, setSearch] = useState("");
  const [showVoided, setShowVoided] = useState(false);
  const [countOpen, setCountOpen] = useState(false);
  const [countFor, setCountFor] = useState("");
  const openCount = (id = "") => {
    setCountFor(id);
    setCountOpen(true);
  };
  const [voidTarget, setVoidTarget] = useState<PettyCashEntry | null>(null);
  // Depositing writes the bank journal too, so it needs edit on both books.
  const { access } = useAdminShell();
  const canDeposit =
    access.isSuperadmin ||
    (access.permissions?.pettyCash === "edit" &&
      access.permissions?.bookkeeping === "edit");
  const [picked, setPicked] = useState<Set<string>>(() => new Set());
  const [depositOpen, setDepositOpen] = useState(false);

  // With no dates picked, list only the open period (after the last recap).
  const { data: recapData } = useRecaps("petty_cash");
  const pickedDates = Boolean(startDate || endDate);
  const fromDate = pickedDates ? startDate : (recapData?.nextStartDate ?? "");
  const filters = useMemo(
    () => ({
      propertyId: propertyId || undefined,
      type: type || undefined,
      startDate: fromDate || undefined,
      endDate: endDate || undefined,
    }),
    [propertyId, type, fromDate, endDate],
  );
  const { data, isLoading, error } = usePettyCash(filters);
  const summary = data?.summary;
  const entries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data?.data ?? []).filter(
      (entry) =>
        (showVoided || !entry.reversedAt) &&
        (!q ||
          [entry.description, entry.property?.name ?? ""]
            .join(" ")
            .toLowerCase()
            .includes(q)),
    );
  }, [data, search, showVoided]);
  const voidedCount = (data?.data ?? []).filter((e) => e.reversedAt).length;
  // Only ticks that are still depositable in the loaded list count.
  const pickedEntries = (data?.data ?? []).filter(
    (e) => picked.has(e.id) && isDepositable(e),
  );
  const pickedProperty = pickedEntries[0]?.propertyId;
  const pickedTotal = pickedEntries.reduce((sum, e) => sum + e.amount, 0);
  const togglePick = (id: string) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const propertyToolbar = usePropertyToolbarFilter(propertyId, setPropertyId);
  const newHref = (entryType: ManualPettyCashType) =>
    `${BASE}/new?type=${entryType}${propertyId ? `&propertyId=${propertyId}` : ""}`;

  return (
    <>
      <AdminPageHeader
        title={tp("title")}
        description={tp("description")}
        primaryAction={{
          label: tp("actions.expense"),
          href: newHref("expense"),
          icon: PETTY_CASH_TYPE_ICON.expense,
        }}
        secondaryAction={{
          label: tp("actions.count"),
          onClick: () => openCount(propertyId),
          icon: PETTY_CASH_TYPE_ICON.adjustment,
        }}
        className="mb-5"
      />

      <div className="mb-5 flex flex-wrap gap-2">
        {QUICK_ACTIONS.map((action) => (
          <Link key={action} href={newHref(action)} className={secondaryBtn}>
            <Icon name={PETTY_CASH_TYPE_ICON[action]} size={18} />
            {tp(`actions.${action}`)}
          </Link>
        ))}
      </div>

      {/* Cash in each box */}
      <section className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {isLoading && !summary
          ? [0, 1].map((i) => (
              <div key={i} className={cn(panel, "h-40 animate-pulse")} />
            ))
          : summary?.balances.map((box) => (
              <BalanceCard
                key={box.propertyId}
                name={box.propertyName}
                balance={box.balance}
                lastCountedAt={box.lastCountedAt}
                onCount={() => openCount(box.propertyId)}
              />
            ))}
        {summary ? (
          <div className="flex flex-col justify-between rounded-[20px] bg-panel p-5">
            <p className="text-xs text-fg-muted">
              {pickedDates
                ? tp("periodHint")
                : fromDate
                  ? tr("showingOpen", { date: formatDate(fromDate, locale) })
                  : tp("periodAll")}
            </p>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <dt className="flex items-center gap-1.5 text-fg-2">
                  <Icon name="south_west" size={16} className="text-success" />
                  {tp("moneyIn")}
                </dt>
                <dd className="font-semibold tabular-nums text-success">
                  {formatIdr(summary.moneyIn)}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="flex items-center gap-1.5 text-fg-2">
                  <Icon name="north_east" size={16} className="text-brand" />
                  {tp("moneyOut")}
                </dt>
                <dd className="font-semibold tabular-nums text-fg">
                  {formatIdr(summary.moneyOut)}
                </dd>
              </div>
            </dl>
          </div>
        ) : null}
      </section>

      <AdminToolbar
        search={{
          value: search,
          onChange: setSearch,
          placeholder: tp("searchPlaceholder"),
        }}
        filters={[
          {
            key: "type",
            label: tp("filterType"),
            active: type !== "",
            chip: type ? tp(`types.${type}`) : undefined,
            onClear: () => setType(""),
            width: "w-48",
            control: (
              <AdminSelect
                value={type}
                onChange={(e) =>
                  setType(e.target.value as "" | PettyCashEntryType)
                }
              >
                <option value="">{tp("allTypes")}</option>
                {(
                  Object.keys(PETTY_CASH_TYPE_ICON) as PettyCashEntryType[]
                ).map((entryType) => (
                  <option key={entryType} value={entryType}>
                    {tp(`types.${entryType}`)}
                  </option>
                ))}
              </AdminSelect>
            ),
          },
          propertyToolbar,
          {
            key: "dates",
            label: tt("dates"),
            active: Boolean(startDate || endDate),
            chip:
              startDate || endDate
                ? `${startDate ? formatDate(startDate, locale) : "…"} – ${endDate ? formatDate(endDate, locale) : "…"}`
                : undefined,
            onClear: () => {
              setStartDate("");
              setEndDate("");
            },
            width: "w-60",
            control: (
              <AdminDateRangePicker
                from={startDate}
                to={endDate}
                onChange={({ from, to }) => {
                  setStartDate(from);
                  setEndDate(to);
                }}
                placeholder={tb("dateRangePlaceholder")}
              />
            ),
          },
        ]}
        trailing={
          voidedCount > 0 ? (
            <button
              type="button"
              aria-pressed={showVoided}
              onClick={() => setShowVoided((v) => !v)}
              className={chipClass(showVoided)}
            >
              {tp("showVoided")} ({voidedCount})
            </button>
          ) : undefined
        }
        resultCount={isLoading ? undefined : entries.length}
      />

      {error ? (
        <div className="mb-4">
          <AdminAlert message={getErrorMessage(error, tc("loadFailed"))} />
        </div>
      ) : null}

      {isLoading && !data ? (
        <SkeletonCards count={1} />
      ) : entries.length === 0 ? (
        <EmptyPanel
          icon={adminPageIcons.pettyCash}
          title={tp("empty")}
          hint={tp("emptyHint")}
          action={
            // First step is counting the cash already there, not a top-up from the bank.
            <button
              type="button"
              onClick={() => openCount(propertyId)}
              className={primaryBtn}
            >
              <Icon name="calculate" size={18} />
              {tp("countNow")}
            </button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-line bg-panel">
          {/* Accounting layout: money in left, money out right, then the balance. */}
          <div className="flex items-center gap-2 border-b border-line px-4 py-2 text-xs font-medium text-fg-muted sm:gap-3 sm:px-5">
            {canDeposit ? <span className="w-5 shrink-0" /> : null}
            <span className="hidden w-9 sm:block" />
            <span className="flex-1">{tl("colEntry")}</span>
            <span className={cn(amountCol, "text-success")}>{tl("colIn")}</span>
            <span className={cn(amountCol, "text-danger")}>{tl("colOut")}</span>
            <span className={cn(amountCol, "hidden sm:block")}>
              {tp("columns.balance")}
            </span>
            <span className={actionCol} />
          </div>
          <ol className="divide-y divide-line">
            {entries.map((entry) => (
              <EntryRow
                key={entry.id}
                entry={entry}
                showProperty={!propertyId}
                onVoid={() => setVoidTarget(entry)}
                pick={
                  canDeposit
                    ? {
                        enabled:
                          isDepositable(entry) &&
                          (!pickedProperty ||
                            pickedProperty === entry.propertyId),
                        checked: picked.has(entry.id) && isDepositable(entry),
                        onToggle: () => togglePick(entry.id),
                      }
                    : undefined
                }
              />
            ))}
          </ol>
          {pickedEntries.length > 0 ? (
            <div className="sticky bottom-0 flex flex-col gap-3 border-t border-brand-line bg-brand-tint px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <p className="text-sm font-medium text-brand">
                {tp("deposit.selected", {
                  count: pickedEntries.length,
                  amount: formatIdr(pickedTotal),
                })}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  className={secondaryBtn}
                  onClick={() => setPicked(new Set())}
                >
                  {tp("deposit.clear")}
                </button>
                <button
                  type="button"
                  className={primaryBtn}
                  onClick={() => setDepositOpen(true)}
                >
                  <Icon name={PETTY_CASH_TYPE_ICON.return_to_bank} size={18} />
                  {tp("deposit.action")}
                </button>
              </div>
            </div>
          ) : null}
        </div>
      )}

      <RecapSection
        book="petty_cash"
        onView={(from, to) => {
          setStartDate(from);
          setEndDate(to);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      />

      <CountCashDialog
        key={countFor}
        open={countOpen}
        onOpenChange={setCountOpen}
        defaultPropertyId={countFor || propertyId}
        balances={summary?.balances ?? []}
      />
      <VoidEntryDialog entry={voidTarget} onClose={() => setVoidTarget(null)} />
      <DepositDialog
        open={depositOpen}
        onOpenChange={setDepositOpen}
        entries={pickedEntries}
        onDone={() => setPicked(new Set())}
      />
    </>
  );
}

function BalanceCard({
  name,
  balance,
  lastCountedAt,
  onCount,
}: {
  name: string;
  balance: number;
  lastCountedAt: string | null;
  onCount: () => void;
}) {
  const tp = useTranslations("admin.pages.pettyCash");
  const locale = useLocale();
  const negative = balance < 0;
  const empty = balance === 0;
  const low = !negative && !empty && balance < PETTY_CASH_LOW_BALANCE;

  return (
    <div className="flex flex-col rounded-[20px] bg-panel p-5">
      <p className="flex items-center justify-between gap-2 text-sm text-fg-2">
        <span className="truncate">{name}</span>
        {negative || low || empty ? (
          <span
            className={cn(
              "shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium",
              negative
                ? "bg-danger-soft text-danger"
                : empty
                  ? "bg-hover text-fg-2"
                  : "bg-warning-soft text-warning",
            )}
          >
            {negative
              ? tp("negative")
              : empty
                ? tp("emptyBalance")
                : tp("lowBalance")}
          </span>
        ) : null}
      </p>
      <p className="mt-2 text-xs text-fg-muted">{tp("balance")}</p>
      <p
        className={cn(
          "font-[family-name:var(--font-outfit)] text-[clamp(1.6rem,2.2vw,2rem)] leading-tight tracking-[-0.02em] tabular-nums",
          negative ? "text-danger" : "text-fg",
        )}
      >
        {negative ? "−" : ""}
        {formatIdr(Math.abs(balance))}
      </p>
      <div className="mt-auto flex items-center justify-between gap-2 pt-4">
        <span className="text-xs text-fg-muted">
          {lastCountedAt
            ? tp("lastCounted", { date: formatDate(lastCountedAt, locale) })
            : tp("neverCounted")}
        </span>
        <button
          type="button"
          onClick={onCount}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-line-strong px-3 text-xs font-medium text-fg transition-colors hover:bg-hover"
        >
          <Icon name={PETTY_CASH_TYPE_ICON.adjustment} size={14} />
          {tp("countShort")}
        </button>
      </div>
    </div>
  );
}

function EntryRow({
  entry,
  showProperty,
  onVoid,
  pick,
}: {
  entry: PettyCashEntry;
  showProperty: boolean;
  onVoid: () => void;
  /** Present when this person may deposit; the box shows on depositable rows. */
  pick?: { enabled: boolean; checked: boolean; onToggle: () => void };
}) {
  const tp = useTranslations("admin.pages.pettyCash");
  const locale = useLocale();
  const voided = Boolean(entry.reversedAt);
  const fromBill = Boolean(entry.invoiceId);
  const deposited = Boolean(entry.depositId) && !voided;
  const carried = entry._count?.depositedEntries ?? 0;
  // A deposit and its bank income move together: void it, don't edit it.
  const editable =
    !voided && !fromBill && entry.type !== "adjustment" && carried === 0;
  const receipt = entry.attachments?.[0];

  return (
    <li
      className={cn(
        "flex items-start gap-2 px-4 py-3.5 sm:gap-3 sm:px-5",
        voided && "bg-subtle",
        pick?.checked && "bg-brand-tint",
      )}
    >
      {pick ? (
        <span className="mt-2.5 flex w-5 shrink-0 justify-center">
          {isDepositable(entry) ? (
            <Checkbox
              checked={pick.checked}
              disabled={!pick.enabled}
              onCheckedChange={pick.onToggle}
              aria-label={`${tp("deposit.select")}: ${entry.description}`}
              title={pick.enabled ? undefined : tp("deposit.otherProperty")}
              className="size-[18px] border-line-strong data-[state=checked]:border-brand data-[state=checked]:bg-brand data-[state=checked]:text-white"
            />
          ) : null}
        </span>
      ) : null}
      <span
        className={cn(
          "mt-0.5 hidden size-9 shrink-0 items-center justify-center rounded-full sm:flex",
          entry.amount > 0
            ? "bg-success-soft text-success"
            : entry.amount < 0
              ? "bg-brand-soft text-brand"
              : "bg-hover text-fg-muted",
        )}
      >
        <Icon name={PETTY_CASH_TYPE_ICON[entry.type]} size={18} />
      </span>

      <div className="min-w-0 flex-1">
        <p
          className={cn(
            "truncate text-[15px] font-medium text-fg",
            voided && "text-fg-muted line-through",
          )}
        >
          {entry.description}
        </p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-fg-muted">
          <span className="font-medium text-fg-2">
            {tp(`types.${entry.type}`)}
          </span>
          {showProperty && entry.property ? (
            <span>· {entry.property.name}</span>
          ) : null}
          <span>· {formatDate(entry.date, locale)}</span>
          {!voided && entry.balanceAfter !== undefined ? (
            <span className="sm:hidden">
              · {tp("balanceAfter", { amount: formatIdr(entry.balanceAfter) })}
            </span>
          ) : null}
          {fromBill && entry.invoice ? (
            <Link
              href={`/admin/leases/${entry.invoice.leaseId}/edit`}
              className="inline-flex items-center gap-1 font-medium text-fg underline decoration-fg/30 underline-offset-2 hover:decoration-fg"
            >
              · {tp("fromBill", { n: entry.invoice.sequence })}
            </Link>
          ) : null}
          {receipt?.url ? (
            <a
              href={receipt.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-0.5 font-medium text-fg underline decoration-fg/30 underline-offset-2 hover:decoration-fg"
            >
              <Icon name="attach_file" size={13} />
              {tp("receipt")}
            </a>
          ) : null}
          {deposited ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 font-semibold text-success">
              <Icon name="account_balance" size={12} />
              {tp("deposit.deposited")}
            </span>
          ) : null}
          {carried > 0 && !voided ? (
            <span className="rounded-full bg-hover px-2 py-0.5 font-semibold text-fg-2">
              {tp("deposit.carried", { count: carried })}
            </span>
          ) : null}
          {voided ? (
            <span className="rounded-full bg-hover px-2 py-0.5 font-semibold text-fg-2">
              {tp("voided")}
              {entry.voidReason
                ? ` · ${tp("voidReason", { reason: entry.voidReason })}`
                : ""}
            </span>
          ) : null}
        </p>
      </div>

      {[entry.amount > 0, entry.amount < 0].map((show, i) => (
        <p
          key={i === 0 ? "in" : "out"}
          className={cn(
            amountCol,
            "mt-1 text-sm font-semibold sm:text-[15px]",
            voided
              ? "text-fg-faint line-through"
              : i === 0
                ? "text-success"
                : "text-danger",
          )}
        >
          {show ? (
            <>
              <span className="sm:hidden">
                {formatIdrCompact(Math.abs(entry.amount))}
              </span>
              <span className="hidden sm:inline">
                {formatIdr(Math.abs(entry.amount))}
              </span>
            </>
          ) : null}
        </p>
      ))}
      <p
        className={cn(
          amountCol,
          "mt-1 hidden text-sm text-fg-muted sm:block sm:text-[15px]",
        )}
      >
        {!voided && entry.balanceAfter !== undefined
          ? formatIdr(entry.balanceAfter)
          : null}
      </p>

      <div className={actionCol}>
        {editable ? (
          <Link
            href={`${BASE}/${entry.id}/edit`}
            aria-label={tp("edit")}
            title={tp("edit")}
            className="flex size-9 items-center justify-center rounded-full text-fg-muted transition-colors hover:bg-hover hover:text-fg sm:size-10"
          >
            <Icon name="edit" size={17} />
          </Link>
        ) : null}
        {!voided && !fromBill && !deposited ? (
          <button
            type="button"
            onClick={onVoid}
            aria-label={tp("void")}
            title={tp("void")}
            className="flex size-9 items-center justify-center rounded-full text-fg-muted transition-colors hover:bg-danger-soft hover:text-danger sm:size-10"
          >
            <Icon name="block" size={17} />
          </button>
        ) : null}
      </div>
    </li>
  );
}

function CountCashDialog({
  open,
  onOpenChange,
  defaultPropertyId,
  balances,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultPropertyId: string;
  balances: { propertyId: string; propertyName: string; balance: number }[];
}) {
  const td = useTranslations("admin.pages.pettyCash.countDialog");
  const tc = useTranslations("admin.crud");
  const mutations = usePettyCashMutations();
  const [propertyId, setPropertyId] = useState("");
  const [counted, setCounted] = useState("");
  const [note, setNote] = useState("");

  const selectedId =
    propertyId || defaultPropertyId || balances[0]?.propertyId || "";
  const book = balances.find((b) => b.propertyId === selectedId)?.balance ?? 0;
  const countedAmount = parseIdrInput(counted);
  const difference = counted.trim() ? countedAmount - book : null;

  async function submit() {
    if (!selectedId || !counted.trim()) return;
    try {
      await mutations.count.mutateAsync({
        propertyId: selectedId,
        countedAmount,
        note: note.trim() || undefined,
      });
      showApiSuccess(td("done"));
      setCounted("");
      setNote("");
      onOpenChange(false);
    } catch (err) {
      showApiError(err, tc("saveFailed"));
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{td("title")}</DialogTitle>
          <DialogDescription>{td("description")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {balances.length > 1 ? (
            <AdminField label={tc("property")} htmlFor="count-property">
              <AdminSelect
                id="count-property"
                value={selectedId}
                onChange={(e) => setPropertyId(e.target.value)}
              >
                {balances.map((b) => (
                  <option key={b.propertyId} value={b.propertyId}>
                    {b.propertyName}
                  </option>
                ))}
              </AdminSelect>
            </AdminField>
          ) : null}
          <AdminField label={td("counted")} htmlFor="count-amount" required>
            <AdminCurrencyInput
              id="count-amount"
              value={counted}
              onValueChange={setCounted}
              placeholder="Rp. 0"
            />
          </AdminField>
          <dl className="space-y-1.5 rounded-xl bg-subtle px-4 py-3 text-sm">
            <div className="flex justify-between text-fg-2">
              <dt>{td("book")}</dt>
              <dd className="tabular-nums">{formatIdr(book)}</dd>
            </div>
            {difference !== null ? (
              <div className="flex justify-between font-semibold">
                <dt>{td("difference")}</dt>
                <dd
                  className={cn(
                    "tabular-nums",
                    difference === 0
                      ? "text-success"
                      : difference < 0
                        ? "text-danger"
                        : "text-warning",
                  )}
                >
                  {difference === 0
                    ? td("matches")
                    : difference > 0
                      ? td("over", { amount: formatIdr(difference) })
                      : td("short", { amount: formatIdr(-difference) })}
                </dd>
              </div>
            ) : null}
          </dl>
          <input
            className={adminInputClassName}
            placeholder={td("note")}
            aria-label={td("note")}
            value={note}
            maxLength={300}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
        <DialogFooter>
          <button
            type="button"
            className={secondaryBtn}
            onClick={() => onOpenChange(false)}
          >
            {tc("cancel")}
          </button>
          <button
            type="button"
            disabled={!counted.trim() || mutations.count.isPending}
            onClick={() => void submit()}
            className={primaryBtn}
          >
            <Icon name={PETTY_CASH_TYPE_ICON.adjustment} size={18} />
            {td("confirm")}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function VoidEntryDialog({
  entry,
  onClose,
}: {
  entry: PettyCashEntry | null;
  onClose: () => void;
}) {
  const td = useTranslations("admin.pages.pettyCash.voidDialog");
  const tc = useTranslations("admin.crud");
  const mutations = usePettyCashMutations();
  const [reason, setReason] = useState("");

  async function submit() {
    if (!entry) return;
    try {
      await mutations.void.mutateAsync({
        id: entry.id,
        reason: reason.trim() || undefined,
      });
      showApiSuccess(td("done"));
      setReason("");
      onClose();
    } catch (err) {
      showApiError(err, tc("saveFailed"));
    }
  }

  return (
    <Dialog open={entry !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{td("title")}</DialogTitle>
          <DialogDescription>
            {entry
              ? `${entry.description} · ${signedRupiah(entry.amount)}`
              : null}
            <span className="mt-2 block">{td("body")}</span>
          </DialogDescription>
        </DialogHeader>
        <input
          className={adminInputClassName}
          placeholder={td("reason")}
          aria-label={td("reason")}
          value={reason}
          maxLength={300}
          onChange={(e) => setReason(e.target.value)}
        />
        <DialogFooter>
          <button type="button" className={secondaryBtn} onClick={onClose}>
            {td("back")}
          </button>
          <button
            type="button"
            disabled={mutations.void.isPending}
            onClick={() => void submit()}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-danger px-5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {td("confirm")}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DepositDialog({
  open,
  onOpenChange,
  entries,
  onDone,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entries: PettyCashEntry[];
  onDone: () => void;
}) {
  const td = useTranslations("admin.pages.pettyCash.deposit");
  const tc = useTranslations("admin.crud");
  const locale = useLocale();
  const mutations = usePettyCashMutations();
  const [date, setDate] = useState(() => toDateInputValue(new Date()));
  const [note, setNote] = useState("");
  const [slip, setSlip] = useState<File | null>(null);
  const total = entries.reduce((sum, e) => sum + e.amount, 0);
  const property = entries[0]?.property?.name;

  async function submit() {
    const propertyId = entries[0]?.propertyId;
    if (!propertyId || !slip) return;
    try {
      await mutations.deposit.mutateAsync({
        propertyId,
        entryIds: entries.map((e) => e.id),
        date,
        note: note.trim() || undefined,
        file: slip,
      });
      showApiSuccess(td("done"));
      setNote("");
      setSlip(null);
      onDone();
      onOpenChange(false);
    } catch (err) {
      showApiError(err, tc("saveFailed"));
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{td("dialogTitle")}</DialogTitle>
          <DialogDescription>{td("dialogDescription")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="rounded-xl bg-subtle px-4 py-3 text-sm">
            <div className="flex items-baseline justify-between gap-3 font-semibold">
              <span>{td("total")}</span>
              <span className="tabular-nums">{formatIdr(total)}</span>
            </div>
            <p className="mt-0.5 text-xs text-fg-muted">
              {property ? `${property} · ` : ""}
              {td("entries", { count: entries.length })}
            </p>
            <ul className="mt-2 max-h-36 space-y-1 overflow-y-auto border-t border-line pt-2 text-xs text-fg-2">
              {entries.map((e) => (
                <li key={e.id} className="flex justify-between gap-3">
                  <span className="truncate">
                    {formatDate(e.date, locale)} · {e.description}
                  </span>
                  <span className="shrink-0 tabular-nums">
                    {formatIdr(e.amount)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <AdminField label={td("date")} htmlFor="deposit-date" required>
            <AdminDatePicker
              id="deposit-date"
              value={date}
              onChange={setDate}
            />
          </AdminField>
          <input
            className={adminInputClassName}
            placeholder={td("note")}
            aria-label={td("note")}
            value={note}
            maxLength={300}
            onChange={(e) => setNote(e.target.value)}
          />
          <AdminField label={td("slip")} htmlFor="deposit-slip" required>
            <AdminFileInput
              id="deposit-slip"
              file={slip}
              onFileChange={setSlip}
            />
            <p className="mt-1 text-xs text-fg-muted">{td("slipHint")}</p>
          </AdminField>
        </div>
        <DialogFooter>
          <button
            type="button"
            className={secondaryBtn}
            onClick={() => onOpenChange(false)}
          >
            {tc("cancel")}
          </button>
          <button
            type="button"
            disabled={!slip || !date || mutations.deposit.isPending}
            onClick={() => void submit()}
            className={primaryBtn}
          >
            <Icon name={PETTY_CASH_TYPE_ICON.return_to_bank} size={18} />
            {td("confirm", { amount: formatIdr(total) })}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
