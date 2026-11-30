"use client";

import { useLocale, useTranslations } from "next-intl";
import { useId, useState } from "react";
import { buttonClass } from "@/components/ds/Button";
import { Icon } from "@/components/shared/Icon";
import { AdminSelect } from "@/features/admin/components/admin-field";
import {
  billStatus,
  buildLeaseInvoice,
  leaseBills,
  selectBills,
} from "@/features/admin/leases/build-lease-invoice";
import { downloadLeaseInvoicePdf } from "@/features/admin/leases/generate-lease-invoice-pdf";
import { formatDate, formatIdr } from "@/features/admin/lib/format";
import {
  showApiError,
  showApiSuccess,
} from "@/features/admin/lib/show-api-error";
import type { Lease } from "@/lib/types/admin";
import { cn } from "@/lib/utils";

type LeaseInvoiceDownloadButtonProps = {
  lease: Lease;
  className?: string;
};

export function LeaseInvoiceDownloadButton({
  lease,
  className,
}: LeaseInvoiceDownloadButtonProps) {
  const locale = useLocale();
  const tContact = useTranslations("contact.info");
  const tp = useTranslations("admin.pages.leases.invoice");
  const [pending, setPending] = useState(false);
  /** "" = whatever is due now; otherwise a bill's sequence number. */
  const [choice, setChoice] = useState("");
  const selectId = useId();

  const now = new Date();
  const bills = leaseBills(lease);
  const auto = selectBills(bills, now);
  const dueNow = auto.map((b) => b.sequence);
  // Name the default after what it will contain.
  const autoKey = auto.some(
    (b) => b.status !== "paid" && billStatus(b, now) !== "upcoming",
  )
    ? "choiceAuto"
    : auto[0]?.status === "paid"
      ? "choiceAutoReceipt"
      : "choiceAutoNext";
  const dueNowLabel =
    dueNow.length > 1
      ? tp("billsRange", { from: dueNow[0], to: dueNow[dueNow.length - 1] })
      : tp("billsOne", { n: dueNow[0] ?? 1 });

  async function handleDownload() {
    setPending(true);
    try {
      const t = (key: string, values?: Record<string, string | number>) =>
        tp(`pdf.${key}`, values);
      const invoice = buildLeaseInvoice(lease, {
        t,
        brandEmail: tContact("emailPrimary"),
        brandPhone: tContact("phonePrimary"),
        formatMoney: formatIdr,
        formatDate: (value) => formatDate(value, locale),
        billSequence: choice ? Number(choice) : undefined,
      });
      await downloadLeaseInvoicePdf(invoice, t, formatIdr);

      showApiSuccess(tp("downloadSuccess"));
    } catch (err) {
      showApiError(err, tp("downloadFailed"));
    } finally {
      setPending(false);
    }
  }

  const button = (
    <button
      type="button"
      disabled={pending}
      onClick={() => void handleDownload()}
      className={cn(
        buttonClass({ variant: "secondary", full: true }),
        bills.length > 1 ? "mt-3" : className,
      )}
    >
      <Icon name="download" size={18} />
      {pending ? tp("generating") : tp("downloadPdf")}
    </button>
  );
  // A single bill has nothing to choose.
  if (bills.length <= 1) return button;

  return (
    <div className={className}>
      <label
        htmlFor={selectId}
        className="mb-1.5 block text-sm font-medium text-fg"
      >
        {tp("choiceLabel")}
      </label>
      <AdminSelect
        id={selectId}
        value={choice}
        onChange={(event) => setChoice(event.target.value)}
      >
        <option value="">{tp(autoKey, { bills: dueNowLabel })}</option>
        {bills.map((bill) => (
          <option key={bill.sequence} value={String(bill.sequence)}>
            {tp("choiceBill", {
              n: bill.sequence,
              date: formatDate(bill.periodStart, locale),
              status: tp(`statusShort.${billStatus(bill, now)}`),
            })}
          </option>
        ))}
      </AdminSelect>
      <p className="mt-1.5 text-xs leading-relaxed text-fg-muted">
        {tp("choiceHint")}
      </p>
      {button}
    </div>
  );
}
