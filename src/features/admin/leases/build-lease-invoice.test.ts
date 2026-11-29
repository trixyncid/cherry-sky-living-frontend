import { describe, expect, test } from "bun:test";
import {
  buildLeaseInvoice,
  leaseInvoiceFileName,
} from "@/features/admin/leases/build-lease-invoice";
import type { Lease, LeaseInvoice } from "@/lib/types/admin";

function lease(overrides: Partial<Lease> = {}): Lease {
  return {
    id: "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
    status: "unpaid",
    startDate: "2026-09-01T00:00:00.000Z",
    endDate: "2026-09-30T00:00:00.000Z",
    amountDue: 1_500_000,
    paymentDueDay: 5,
    lateFeePerDay: 25_000,
    paymentDueDate: "2026-09-05T00:00:00.000Z",
    daysLate: 2,
    lateFeeAmount: 50_000,
    unitId: "unit_1",
    userId: "user_1",
    propertyId: "prop_1",
    unitPricingId: "pricing_1",
    createdById: "admin_1",
    updatedById: "admin_1",
    createdAt: "2026-09-01T00:00:00.000Z",
    updatedAt: "2026-09-01T00:00:00.000Z",
    user: {
      id: "user_1",
      name: "Ayu Wijaya",
      email: "ayu@example.com",
    },
    unit: {
      id: "unit_1",
      name: "A-01",
      maxOccupancy: 1,
      status: "occupied",
      propertyId: "prop_1",
      unitTypeId: "type_1",
      createdById: "admin_1",
      updatedById: "admin_1",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
      property: {
        id: "prop_1",
        name: "Skykost Medan",
        address: "Jl. Gaharu No. 12",
        city: "Medan",
        createdById: "admin_1",
        updatedById: "admin_1",
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
      unitType: {
        id: "type_1",
        name: "Standard",
        description: null,
        size: null,
        propertyId: "prop_1",
        createdById: "admin_1",
        updatedById: "admin_1",
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    },
    ...overrides,
  };
}

// Echoes the key and values so tests can assert on what was asked for.
const opts = {
  t: (key: string, values?: Record<string, string | number>) =>
    values ? `${key} ${JSON.stringify(values)}` : key,
  brandEmail: "info@example.com",
  brandPhone: "+62 811",
  formatMoney: (amount: number) => `Rp ${amount}`,
  formatDate: (value: string | Date) =>
    (typeof value === "string" ? value : value.toISOString()).slice(0, 10),
};

const NOW = new Date("2026-11-29T03:00:00.000Z");

function bill(
  sequence: number,
  month: string,
  status: LeaseInvoice["status"],
  extra: Partial<LeaseInvoice> = {},
): LeaseInvoice {
  return {
    id: `inv_${sequence}`,
    leaseId: "lease_1",
    sequence,
    periodStart: `2026-${month}-01T00:00:00.000Z`,
    periodEnd: `2026-${month}-28T00:00:00.000Z`,
    amount: 1_500_000,
    discount: 0,
    dueDate: `2026-${month}-05T00:00:00.000Z`,
    status,
    paidAt: status === "paid" ? `2026-${month}-04T00:00:00.000Z` : null,
    paymentMethod: status === "paid" ? "bank_transfer" : null,
    proofAttachmentId: null,
    lateFeePerDay: 25_000,
    lateFeeWaived: false,
    lateFeeWaiveReason: null,
    lateFeeCharged: 0,
    daysLate: 0,
    lateFeeAmount: 0,
    ...extra,
  };
}

describe("buildLeaseInvoice", () => {
  test("monthly lease: bills the overdue month, not the whole lease", () => {
    // The lease mirrors bill 1 (paid) — the old PDF said "Paid, Rp 0".
    const invoice = buildLeaseInvoice(
      lease({
        status: "paid",
        amountDue: 4_500_000,
        invoices: [
          bill(1, "10", "paid"),
          bill(2, "11", "unpaid", { daysLate: 24, lateFeeAmount: 600_000 }),
          bill(3, "12", "unpaid"),
        ],
      }),
      opts,
      NOW,
    );

    expect(invoice.tone).toBe("overdue");
    expect(invoice.invoiceNumber).toBe("INV-AAAAAAAA-02");
    expect(invoice.items.map((i) => i.kind)).toEqual(["rent", "late_fee"]);
    expect(invoice.total).toBe(2_100_000);
    expect(invoice.amountToPay).toBe(2_100_000);
    expect(invoice.schedule.map((r) => [r.status, r.onInvoice])).toEqual([
      ["paid", false],
      ["overdue", true],
      ["upcoming", false],
    ]);
    expect(invoice.scheduleSummary).toContain('"paid":1,"count":3');
  });

  test("lists every unpaid bill that is already due", () => {
    const invoice = buildLeaseInvoice(
      lease({
        invoices: [
          bill(1, "10", "unpaid", { daysLate: 55, lateFeeAmount: 1_375_000 }),
          bill(2, "11", "unpaid", { daysLate: 24, lateFeeAmount: 600_000 }),
        ],
      }),
      opts,
      NOW,
    );
    expect(invoice.invoiceNumber).toBe("INV-AAAAAAAA-01-02");
    expect(invoice.amountToPay).toBe(3_000_000 + 1_975_000);
  });

  test("nothing due yet: shows the next bill as upcoming", () => {
    const invoice = buildLeaseInvoice(
      lease({ invoices: [bill(1, "11", "paid"), bill(2, "12", "unpaid")] }),
      opts,
      NOW,
    );
    expect(invoice.tone).toBe("upcoming");
    expect(invoice.amountToPay).toBe(1_500_000);
  });

  test("sent for review: nothing left to pay", () => {
    const invoice = buildLeaseInvoice(
      lease({
        invoices: [
          bill(1, "11", "waiting_for_review", {
            daysLate: 3,
            lateFeeAmount: 75_000,
          }),
        ],
      }),
      opts,
      NOW,
    );
    expect(invoice.tone).toBe("review");
    expect(invoice.total).toBe(1_575_000);
    expect(invoice.amountToPay).toBe(0);
  });

  test("all paid: last bill as a receipt, charged late fee included", () => {
    const invoice = buildLeaseInvoice(
      lease({
        invoices: [
          bill(1, "10", "paid"),
          bill(2, "11", "paid", { lateFeeAmount: 50_000 }),
        ],
      }),
      opts,
      NOW,
    );
    expect(invoice.tone).toBe("paid");
    expect(invoice.invoiceNumber).toBe("INV-AAAAAAAA-02");
    expect(invoice.total).toBe(1_550_000);
    expect(invoice.amountToPay).toBe(0);
  });

  test("discount: full rent, then the discount as its own line", () => {
    const invoice = buildLeaseInvoice(
      lease({
        discountNote: "Promo",
        invoices: [
          bill(1, "12", "unpaid", { amount: 1_350_000, discount: 150_000 }),
        ],
      }),
      opts,
      NOW,
    );
    expect(invoice.items.map((i) => i.amount)).toEqual([1_500_000, -150_000]);
    expect(invoice.amountToPay).toBe(1_350_000);
  });

  test("a chosen bill is billed on its own (a receipt for a paid month)", () => {
    const invoice = buildLeaseInvoice(
      lease({
        invoices: [
          bill(1, "10", "paid"),
          bill(2, "11", "unpaid", { daysLate: 24, lateFeeAmount: 600_000 }),
        ],
      }),
      { ...opts, billSequence: 1 },
      NOW,
    );
    expect(invoice.tone).toBe("paid");
    expect(invoice.invoiceNumber).toBe("INV-AAAAAAAA-01");
    expect(invoice.amountToPay).toBe(0);
    // The schedule still shows bill 2 is overdue.
    expect(invoice.schedule[1].status).toBe("overdue");
    expect(invoice.schedule.filter((r) => r.onInvoice)).toHaveLength(1);
  });

  test("single-bill lease has no schedule", () => {
    expect(buildLeaseInvoice(lease(), opts, NOW).schedule).toEqual([]);
  });

  test("lease without bills falls back to the lease fields", () => {
    const invoice = buildLeaseInvoice(lease(), opts, NOW);
    expect(invoice.tone).toBe("overdue");
    expect(invoice.total).toBe(1_550_000);
  });

  test("builds a safe download file name", () => {
    const invoice = buildLeaseInvoice(lease(), opts, NOW);
    expect(leaseInvoiceFileName(invoice)).toBe(
      "INV-AAAAAAAA-01-Ayu-Wijaya.pdf",
    );
  });
});
