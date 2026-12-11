import { toDateInputValue } from "@/features/admin/lib/format";
import { contactSummary } from "@/lib/phone";
import type { Lease, LeaseInvoice } from "@/lib/types/admin";

/** Where the billed bills stand, most urgent first. */
export type InvoiceTone = "overdue" | "due" | "upcoming" | "review" | "paid";

export type InvoiceItem = {
  kind: "rent" | "discount" | "late_fee";
  title: string;
  /** Grey text: period and status, discount note, fee maths. */
  detail: string;
  amount: number;
};

export type LeaseInvoiceModel = {
  invoiceNumber: string;
  tone: InvoiceTone;
  banner: { title: string; body: string };
  issuedOn: string;
  brandEmail: string;
  brandPhone: string;
  tenantName: string;
  tenantContact: string;
  propertyName: string;
  propertyAddress: string;
  roomLabel: string;
  leasePeriod: string;
  items: InvoiceItem[];
  subtotal: number;
  discount: number;
  lateFee: number;
  total: number;
  /** Already paid, or sent and being checked: taken off the total. */
  settled: { label: string; amount: number }[];
  amountToPay: number;
  /** Every bill on the lease and where it stands; empty for a single bill. */
  schedule: ScheduleRow[];
  /** "1 of 6 bills paid". */
  scheduleSummary: string;
};

export type BillStatus = "paid" | "review" | "overdue" | "due" | "upcoming";

export type ScheduleRow = {
  label: string;
  period: string;
  dueDate: string;
  amount: number;
  status: BillStatus;
  statusLabel: string;
  /** Billed on this PDF (highlighted in the schedule). */
  onInvoice: boolean;
};

/** next-intl `t` for `admin.pages.leases.invoice`. */
export type InvoiceT = (
  key: string,
  values?: Record<string, string | number>,
) => string;

export type BuildLeaseInvoiceOptions = {
  t: InvoiceT;
  brandEmail: string;
  brandPhone: string;
  formatMoney: (amount: number) => string;
  formatDate: (value: string | Date) => string;
  /** Bill to put on the PDF; omitted = whatever is due now. */
  billSequence?: number;
};

export type Bill = Pick<
  LeaseInvoice,
  | "sequence"
  | "periodStart"
  | "periodEnd"
  | "amount"
  | "dueDate"
  | "status"
  | "paidAt"
  | "lateFeePerDay"
  | "daysLate"
  | "lateFeeAmount"
> & { discount: number; paymentMethod: LeaseInvoice["paymentMethod"] };

function shortLeaseRef(leaseId: string): string {
  return leaseId.replace(/-/g, "").slice(0, 8).toUpperCase();
}

/** Bills on the lease; leases saved before bills existed become one bill. */
export function leaseBills(lease: Lease): Bill[] {
  if (lease.invoices?.length) {
    return [...lease.invoices]
      .sort((a, b) => a.sequence - b.sequence)
      .map((inv) => ({
        ...inv,
        discount: inv.discount ?? 0,
        paymentMethod: inv.paymentMethod ?? null,
      }));
  }
  return [
    {
      sequence: 1,
      periodStart: lease.startDate,
      periodEnd: lease.endDate,
      amount: lease.amountDue ?? 0,
      discount: 0,
      dueDate: lease.paymentDueDate ?? lease.startDate,
      status: lease.status,
      paidAt: null,
      paymentMethod: null,
      lateFeePerDay: lease.lateFeePerDay ?? 0,
      daysLate: lease.daysLate ?? 0,
      lateFeeAmount: lease.lateFeeAmount ?? 0,
    },
  ];
}

/**
 * Which bills go on the invoice: every unpaid bill already due (so an
 * overdue month is never hidden), else the next one coming up, else the
 * last paid bill as a receipt.
 */
export function selectBills(bills: Bill[], now: Date): Bill[] {
  const today = toDateInputValue(now);
  const open = bills.filter((b) => b.status !== "paid");
  const dueSoFar = open.filter((b) => toDateInputValue(b.dueDate) <= today);
  if (dueSoFar.length) return dueSoFar;
  if (open.length) return [open[0]];
  return bills.length ? [bills[bills.length - 1]] : [];
}

export function billStatus(bill: Bill, now: Date): BillStatus {
  if (bill.status === "paid") return "paid";
  if (bill.status === "waiting_for_review") return "review";
  if (bill.daysLate > 0) return "overdue";
  return toDateInputValue(bill.dueDate) <= toDateInputValue(now)
    ? "due"
    : "upcoming";
}

function toneOf(bills: Bill[], now: Date): InvoiceTone {
  const today = toDateInputValue(now);
  // Pending (on hold) is still owed.
  const unpaid = bills.filter(
    (b) => b.status === "unpaid" || b.status === "pending",
  );
  if (unpaid.some((b) => b.daysLate > 0)) return "overdue";
  if (unpaid.some((b) => toDateInputValue(b.dueDate) <= today)) return "due";
  if (unpaid.length) return "upcoming";
  if (bills.some((b) => b.status === "waiting_for_review")) return "review";
  return "paid";
}

/**
 * Builds the printable invoice for a lease: the bills the tenant has to pay
 * now (or the last paid one as a receipt), with every label resolved.
 */
export function buildLeaseInvoice(
  lease: Lease,
  opts: BuildLeaseInvoiceOptions,
  now: Date = new Date(),
): LeaseInvoiceModel {
  const { t, formatMoney: money, formatDate: date } = opts;
  const all = leaseBills(lease);
  const chosen = all.find((b) => b.sequence === opts.billSequence);
  const bills = chosen ? [chosen] : selectBills(all, now);
  const tone = toneOf(bills, now);
  const count = all.length;
  const range = (start: string, end: string) => `${date(start)} – ${date(end)}`;

  const items: InvoiceItem[] = [];
  for (const bill of bills) {
    const status =
      bill.status === "paid"
        ? t("item.paidOn", {
            date: bill.paidAt ? date(bill.paidAt) : date(bill.dueDate),
            method: bill.paymentMethod ?? "other",
          })
        : bill.status === "waiting_for_review"
          ? t("item.inReview")
          : bill.daysLate > 0
            ? t("item.dueLate", {
                date: date(bill.dueDate),
                days: bill.daysLate,
              })
            : t("item.due", { date: date(bill.dueDate) });
    items.push({
      kind: "rent",
      title:
        count > 1
          ? t("item.rentOf", { n: bill.sequence, count })
          : t("item.rent"),
      detail: `${range(bill.periodStart, bill.periodEnd)} · ${status}`,
      amount: bill.amount + bill.discount,
    });
    if (bill.discount > 0) {
      items.push({
        kind: "discount",
        title: t("item.discount"),
        detail: lease.discountNote?.trim() ?? "",
        amount: -bill.discount,
      });
    }
    if (bill.lateFeeAmount > 0) {
      items.push({
        kind: "late_fee",
        title: t("item.lateFee"),
        detail:
          bill.daysLate > 0
            ? t("item.lateFeeMaths", {
                days: bill.daysLate,
                perDay: money(bill.lateFeePerDay),
              })
            : t("item.lateFeeCharged"),
        amount: bill.lateFeeAmount,
      });
    }
  }

  const sum = (list: Bill[], pick: (b: Bill) => number) =>
    list.reduce((acc, b) => acc + pick(b), 0);
  const subtotal = sum(bills, (b) => b.amount + b.discount);
  const discount = sum(bills, (b) => b.discount);
  const lateFee = sum(bills, (b) => b.lateFeeAmount);
  const total = subtotal - discount + lateFee;
  const owed = (b: Bill) => b.amount + b.lateFeeAmount;

  const paid = bills.filter((b) => b.status === "paid");
  const sent = bills.filter((b) => b.status === "waiting_for_review");
  const settled = [
    ...(paid.length ? [{ label: t("paid"), amount: sum(paid, owed) }] : []),
    ...(sent.length ? [{ label: t("inReview"), amount: sum(sent, owed) }] : []),
  ];
  const amountToPay = total - settled.reduce((acc, s) => acc + s.amount, 0);

  const firstDue = bills[0]?.dueDate ?? lease.startDate;
  const perDay = bills[0]?.lateFeePerDay ?? 0;
  const maxLate = Math.max(0, ...bills.map((b) => b.daysLate));
  const lastPaidAt = paid[paid.length - 1]?.paidAt;
  const bannerValues = {
    amount: money(amountToPay),
    date: date(firstDue),
    days: maxLate,
    perDay: money(perDay),
    paidOn: lastPaidAt ? date(lastPaidAt) : date(firstDue),
  };
  const bannerBody =
    (tone === "upcoming" || tone === "due") && perDay <= 0
      ? `banner.${tone}.bodyNoFee`
      : `banner.${tone}.body`;

  const property = lease.property ?? lease.unit?.property ?? undefined;
  const unitName = lease.unit?.name?.trim() || "—";
  const unitType = lease.unit?.unitType?.name?.trim();
  const seqs = bills.map((b) => String(b.sequence).padStart(2, "0"));
  const ref = shortLeaseRef(lease.id);

  return {
    invoiceNumber:
      seqs.length > 1
        ? `INV-${ref}-${seqs[0]}-${seqs[seqs.length - 1]}`
        : `INV-${ref}-${seqs[0] ?? "01"}`,
    tone,
    banner: {
      title: t(`banner.${tone}.title`, bannerValues),
      body: t(bannerBody, bannerValues),
    },
    issuedOn: t("issuedLine", { date: date(now) }),
    brandEmail: opts.brandEmail,
    brandPhone: opts.brandPhone,
    tenantName: lease.user?.name?.trim() || "—",
    // Phone and/or real email (never the phone-only placeholder address).
    tenantContact: contactSummary(lease.user) || "",
    propertyName: property?.name?.trim() || "—",
    propertyAddress:
      [property?.address, property?.city].filter(Boolean).join(", ") || "",
    roomLabel: unitType
      ? t("roomLine", { room: unitName, type: unitType })
      : t("roomOnly", { room: unitName }),
    leasePeriod: t("leaseLine", {
      range: range(lease.startDate, lease.endDate),
    }),
    items,
    subtotal,
    discount,
    lateFee,
    total,
    settled,
    amountToPay,
    schedule:
      count > 1
        ? all.map((bill) => {
            const status = billStatus(bill, now);
            return {
              label: t("schedule.bill", { n: bill.sequence }),
              period: range(bill.periodStart, bill.periodEnd),
              dueDate: date(bill.dueDate),
              amount: bill.amount + bill.lateFeeAmount,
              status,
              statusLabel: t(`schedule.status.${status}`, {
                date: bill.paidAt ? date(bill.paidAt) : date(bill.dueDate),
                days: bill.daysLate,
              }),
              onInvoice: bills.includes(bill),
            };
          })
        : [],
    scheduleSummary: t("schedule.summary", {
      paid: all.filter((b) => b.status === "paid").length,
      count,
    }),
  };
}

export function leaseInvoiceFileName(invoice: LeaseInvoiceModel): string {
  const safeTenant = invoice.tenantName
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 40);
  const tenantPart = safeTenant || "tenant";
  return `${invoice.invoiceNumber}-${tenantPart}.pdf`;
}
