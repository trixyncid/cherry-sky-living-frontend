"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Icon } from "@/components/shared/Icon";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AdminDatePicker,
  AdminDateRangePicker,
  AdminField,
} from "@/features/admin/components/admin-field";
import { AdminDeleteDialog } from "@/features/admin/crud/admin-delete-dialog";
import {
  useRecapMutations,
  useRecaps,
} from "@/features/admin/hooks/use-admin-queries";
import { panel } from "@/features/admin/inventory/inventory-kit";
import {
  formatDate,
  formatIdr,
  toDateInputValue,
} from "@/features/admin/lib/format";
import {
  showApiError,
  showApiSuccess,
} from "@/features/admin/lib/show-api-error";
import { listLedgerEntries } from "@/lib/api/admin/ledger-entries";
import { listPettyCash } from "@/lib/api/admin/petty-cash";
import type { BookRecap, RecapBook } from "@/lib/api/admin/recaps";
import { cn } from "@/lib/utils";
import { downloadRecapPdf, type RecapPdfRow } from "./recap-pdf";

const secondaryBtn =
  "inline-flex h-9 items-center gap-1.5 rounded-full border border-line-strong bg-panel px-3.5 text-sm font-medium text-fg transition-colors hover:bg-hover disabled:opacity-50";
const primaryBtn =
  "admin-btn-primary inline-flex h-10 items-center gap-2 rounded-full px-5 text-sm font-medium disabled:opacity-50";

function signed(amount: number) {
  return `${amount < 0 ? "−" : amount > 0 ? "+" : ""}${formatIdr(Math.abs(amount))}`;
}

/**
 * Rekapan: closed periods of one book. Each new period starts the day after
 * the last one, so the journal above only has to show the open period.
 */
export function RecapSection({
  book,
  onView,
}: {
  book: RecapBook;
  /** Show the period's entries in the journal (sets its date filter). */
  onView: (startDate: string, endDate: string) => void;
}) {
  const t = useTranslations("admin.pages.recap");
  const locale = useLocale();
  const { data, isLoading } = useRecaps(book);
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const recaps = data?.data ?? [];

  return (
    <section className={cn(panel, "my-5 overflow-hidden")}>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
        <div className="min-w-0">
          <h2 className="text-lg font-medium tracking-tight text-fg">
            {t("title")}
          </h2>
          <p className="text-sm text-fg-muted">
            {data?.nextStartDate
              ? t("openSince", {
                  date: formatDate(data.nextStartDate, locale),
                })
              : t("hint")}
          </p>
        </div>
        <button
          type="button"
          className={secondaryBtn}
          onClick={() => setOpen(true)}
          disabled={isLoading}
        >
          <Icon name="inventory_2" size={17} />
          {t("create")}
        </button>
      </header>

      {recaps.length === 0 ? (
        <p className="px-5 py-4 text-sm text-fg-muted">
          {isLoading ? "…" : t("empty")}
        </p>
      ) : (
        <ul className="divide-y divide-line">
          {recaps.map((recap, i) => (
            <RecapRow
              key={recap.id}
              recap={recap}
              latest={i === 0}
              expanded={expanded === recap.id}
              onToggle={() =>
                setExpanded((id) => (id === recap.id ? null : recap.id))
              }
              onView={() => onView(recap.startDate, recap.endDate)}
            />
          ))}
        </ul>
      )}

      <CreateRecapDialog
        book={book}
        open={open}
        onOpenChange={setOpen}
        fixedStart={data?.nextStartDate ?? null}
      />
    </section>
  );
}

function RecapRow({
  recap,
  latest,
  expanded,
  onToggle,
  onView,
}: {
  recap: BookRecap;
  latest: boolean;
  expanded: boolean;
  onToggle: () => void;
  onView: () => void;
}) {
  const t = useTranslations("admin.pages.recap");
  const tp = useTranslations("admin.pages");
  const locale = useLocale();
  const { remove } = useRecapMutations(recap.book);
  const [confirming, setConfirming] = useState(false);
  const [exporting, setExporting] = useState(false);
  const s = recap.summary;
  const label = (key: string) =>
    recap.book === "bank"
      ? tp(
          `overview.charts.categories.${key}` as "overview.charts.categories.other",
        )
      : tp(`pettyCash.types.${key}` as "pettyCash.types.adjustment");

  async function onDownload() {
    setExporting(true);
    try {
      const range = { startDate: recap.startDate, endDate: recap.endDate };
      const general = tp("bookkeeping.generalShort");
      // Same rows the summary counts: voided entries are left out.
      const rows: RecapPdfRow[] =
        recap.book === "bank"
          ? (await listLedgerEntries(range)).data
              .filter((e) => !e.reversedAt)
              .map((e) => ({
                date: e.date,
                description: e.description,
                meta: `${e.property?.name ?? general} · ${label(e.category ?? "other")}`,
                signed: e.type === "income" ? e.amount : -e.amount,
              }))
          : (await listPettyCash(range)).data
              .filter((e) => !e.reversedAt)
              .map((e) => ({
                date: e.date,
                description: e.description,
                meta: `${e.property?.name ?? ""} · ${label(e.type)}`,
                signed: e.amount,
              }));
      rows.sort((a, b) => a.date.localeCompare(b.date));
      const title =
        recap.book === "bank" ? t("pdfTitleBank") : t("pdfTitlePetty");
      await downloadRecapPdf({
        recap,
        rows,
        money: formatIdr,
        date: (v) => formatDate(v, locale),
        fileName: `${title} ${recap.startDate} - ${recap.endDate}.pdf`,
        text: {
          title,
          period: `${formatDate(recap.startDate, locale)} – ${formatDate(recap.endDate, locale)}`,
          generated: t("pdfGenerated", {
            date: formatDate(recap.createdAt, locale),
            name: recap.createdBy?.name ?? "—",
          }),
          opening: t("opening"),
          income: t("income"),
          expense: t("expense"),
          net: t("net"),
          closing: t("closing"),
          breakdown: t("breakdown"),
          transactions: t("pdfTransactions"),
          colDate: t("pdfDate"),
          colEntry: t("pdfEntry"),
          colIn: t("pdfIn"),
          colOut: t("pdfOut"),
          total: t("pdfTotal"),
          noEntries: t("noEntries"),
          breakdownLabel: label,
        },
      });
    } catch (err) {
      showApiError(err, t("downloadFailed"));
    } finally {
      setExporting(false);
    }
  }

  async function onDelete() {
    try {
      await remove.mutateAsync(recap.id);
      showApiSuccess(t("deleted"));
      setConfirming(false);
    } catch (err) {
      showApiError(err, t("deleteFailed"));
    }
  }

  return (
    <li>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className="flex w-full flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 text-left transition-colors hover:bg-hover"
      >
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-medium text-fg">
            {formatDate(recap.startDate, locale)} –{" "}
            {formatDate(recap.endDate, locale)}
          </span>
          <span className="text-xs text-fg-muted">
            {t("entries", { count: s.count })}
          </span>
        </span>
        <span className="text-sm tabular-nums text-success">
          +{formatIdr(s.income)}
        </span>
        <span className="text-sm tabular-nums text-danger">
          −{formatIdr(s.expense)}
        </span>
        <span
          className={cn(
            "min-w-28 text-right text-sm font-semibold tabular-nums",
            s.net >= 0 ? "text-fg" : "text-danger",
          )}
        >
          {signed(s.net)}
        </span>
        <Icon
          name={expanded ? "expand_less" : "expand_more"}
          size={20}
          className="text-fg-muted"
        />
      </button>

      {expanded ? (
        <div className="grid gap-4 bg-subtle px-5 py-4 sm:grid-cols-2">
          <dl className="space-y-1.5 text-sm">
            {recap.book === "petty_cash" ? (
              <Line label={t("opening")} value={formatIdr(s.opening)} />
            ) : null}
            <Line label={t("income")} value={`+${formatIdr(s.income)}`} />
            <Line label={t("expense")} value={`−${formatIdr(s.expense)}`} />
            <Line label={t("net")} value={signed(s.net)} strong />
            {recap.book === "petty_cash" ? (
              <Line label={t("closing")} value={formatIdr(s.closing)} strong />
            ) : null}
          </dl>
          <div>
            <p className="mb-1.5 text-xs font-medium text-fg-muted">
              {t("breakdown")}
            </p>
            {s.breakdown.length === 0 ? (
              <p className="text-sm text-fg-muted">{t("noEntries")}</p>
            ) : (
              <ul className="space-y-1 text-sm">
                {s.breakdown.map((b) => (
                  <li
                    key={`${b.type}:${b.key}`}
                    className="flex justify-between gap-3"
                  >
                    <span className="flex items-center gap-1.5 text-fg-2">
                      <span
                        className={cn(
                          "size-2 rounded-full",
                          b.type === "income" ? "bg-success" : "bg-danger",
                        )}
                      />
                      {label(b.key)}
                    </span>
                    <span className="tabular-nums text-fg">
                      {formatIdr(b.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
            <button type="button" className={secondaryBtn} onClick={onView}>
              <Icon name="list" size={17} />
              {t("view")}
            </button>
            <button
              type="button"
              className={secondaryBtn}
              onClick={() => void onDownload()}
              disabled={exporting}
            >
              <Icon name="download" size={17} />
              {exporting ? t("generating") : t("download")}
            </button>
            {latest ? (
              <button
                type="button"
                className={cn(secondaryBtn, "text-danger")}
                onClick={() => setConfirming(true)}
                disabled={remove.isPending}
              >
                <Icon name="delete" size={17} />
                {t("delete")}
              </button>
            ) : null}
            {recap.createdBy ? (
              <span className="ml-auto text-xs text-fg-muted">
                {t("createdBy", {
                  name: recap.createdBy.name,
                  date: formatDate(recap.createdAt, locale),
                })}
              </span>
            ) : null}
          </div>
        </div>
      ) : null}
      <AdminDeleteDialog
        open={confirming}
        onOpenChange={setConfirming}
        itemName={`${t("title")} ${formatDate(recap.startDate, locale)} – ${formatDate(recap.endDate, locale)}`}
        onConfirm={onDelete}
        consequence={t("deleteConsequence")}
        pending={remove.isPending}
      />
    </li>
  );
}

function Line({
  label,
  value,
  strong,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex justify-between gap-3",
        strong ? "font-semibold text-fg" : "text-fg-2",
      )}
    >
      <dt>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}

function CreateRecapDialog({
  book,
  open,
  onOpenChange,
  fixedStart,
}: {
  book: RecapBook;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Set once a recap exists: the new period must start here. */
  fixedStart: string | null;
}) {
  const t = useTranslations("admin.pages.recap");
  const tc = useTranslations("admin.crud");
  const locale = useLocale();
  const { create } = useRecapMutations(book);
  const [pickedStart, setPickedStart] = useState("");
  const [end, setEnd] = useState("");
  const start = fixedStart ?? pickedStart;
  const startDay = start ? new Date(`${start}T00:00:00`) : undefined;
  const today = toDateInputValue(new Date());

  async function submit() {
    if (!start || !end) return;
    try {
      await create.mutateAsync({
        ...(fixedStart ? {} : { startDate: start }),
        endDate: end,
      });
      showApiSuccess(t("created"));
      setEnd("");
      onOpenChange(false);
    } catch (err) {
      showApiError(err, tc("saveFailed"));
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("createTitle")}</DialogTitle>
          <DialogDescription>{t("createDescription")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {fixedStart ? (
            <>
              <AdminField label={t("from")} htmlFor="recap-start" required>
                <p className="rounded-xl bg-subtle px-4 py-2.5 text-sm text-fg">
                  {formatDate(fixedStart, locale)}
                  <span className="block text-xs text-fg-muted">
                    {t("fromFixed")}
                  </span>
                </p>
              </AdminField>
              <AdminField label={t("to")} htmlFor="recap-end" required>
                <AdminDatePicker
                  id="recap-end"
                  value={end}
                  onChange={setEnd}
                  fromDate={startDay}
                  toDate={new Date()}
                />
              </AdminField>
            </>
          ) : (
            // First recap: both ends in one picker.
            <AdminField label={t("period")} htmlFor="recap-range" required>
              <AdminDateRangePicker
                id="recap-range"
                from={pickedStart}
                to={end}
                onChange={({ from, to }) => {
                  setPickedStart(from);
                  setEnd(to);
                }}
                placeholder={t("period")}
              />
            </AdminField>
          )}
          {end > today ? (
            <p className="text-sm text-danger">{t("futureEnd")}</p>
          ) : null}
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
            className={primaryBtn}
            disabled={
              !start || !end || end < start || end > today || create.isPending
            }
            onClick={() => void submit()}
          >
            <Icon name="inventory_2" size={18} />
            {t("confirm")}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
