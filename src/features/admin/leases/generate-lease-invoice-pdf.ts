import { jsPDF } from "jspdf";
import {
  type BillStatus,
  type InvoiceT,
  type LeaseInvoiceModel,
  leaseInvoiceFileName,
} from "@/features/admin/leases/build-lease-invoice";

/** Side-by-side logo (ink on transparent), 720×173 px. */
const LOGO_URL = "/brand/cherry-sky-logo.png";
const LOGO_RATIO = 173 / 720;

/** The portal's typefaces (globals.css .portal-ds): Inter Tight body, Outfit headings. */
const FONT_FILES = {
  regular: "/fonts/invoice/InterTight-Regular.ttf",
  semibold: "/fonts/invoice/InterTight-SemiBold.ttf",
  display: "/fonts/invoice/Outfit-Medium.ttf",
} as const;
type Face = keyof typeof FONT_FILES;
export type InvoiceAssets = {
  logo: string | null;
  /** Base64 TTFs; any missing face falls back to Helvetica. */
  fonts: Partial<Record<Face, string>>;
};

const PAGE_W = 210;
const PAGE_H = 297;
const M = 20;
const RIGHT = PAGE_W - M;
const CONTENT_W = RIGHT - M;
const FOOT_Y = PAGE_H - 24;
/** Lowest y body content may reach before the footer. */
const BODY_END = FOOT_Y - 8;

type Rgb = readonly [number, number, number];

// Portal tokens (globals.css body:has(.portal-ds)).
const INK: Rgb = [20, 24, 43]; // --adm-ink
const BODY: Rgb = [61, 61, 69]; // --adm-fg-2
const MUTED: Rgb = [102, 101, 107]; // --adm-fg-muted
const LINE: Rgb = [228, 227, 223]; // --adm-line
const CANVAS: Rgb = [243, 243, 241]; // --adm-canvas
const GREEN: Rgb = [27, 110, 67];

const STATUS_COLOR: Record<BillStatus, Rgb> = {
  paid: GREEN,
  review: [161, 98, 7],
  overdue: [180, 35, 24],
  due: [142, 44, 58], // --chart-5 cherry
  upcoming: MUTED,
};

type TextOpts = {
  size?: number;
  face?: Face;
  color?: Rgb;
  align?: "left" | "right";
};

let loadedFaces = new Set<Face>();

function setFace(doc: jsPDF, face: Face, size: number) {
  if (loadedFaces.has(face)) doc.setFont(face, "normal");
  else doc.setFont("helvetica", face === "regular" ? "normal" : "bold");
  doc.setFontSize(size);
}

/** Draws text (one string or wrapped lines) and returns its width. */
function write(
  doc: jsPDF,
  value: string | string[],
  x: number,
  y: number,
  { size = 9.5, face = "regular", color = BODY, align = "left" }: TextOpts = {},
) {
  setFace(doc, face, size);
  doc.setTextColor(color[0], color[1], color[2]);
  doc.text(value, x, y, { align, lineHeightFactor: 1.4 });
  return Array.isArray(value) ? 0 : doc.getTextWidth(value);
}

function wrap(doc: jsPDF, value: string, width: number, size: number) {
  setFace(doc, "regular", size);
  return doc.splitTextToSize(value, width) as string[];
}

/** Height of `n` wrapped lines at `size` pt, in mm. */
const linesH = (n: number, size: number) => n * size * 0.3528 * 1.4;

function rule(doc: jsPDF, y: number, color: Rgb = LINE, x1 = M, x2 = RIGHT) {
  doc.setDrawColor(color[0], color[1], color[2]);
  doc.setLineWidth(color === LINE ? 0.25 : 0.4);
  doc.line(x1, y, x2, y);
}

function fill(
  doc: jsPDF,
  color: Rgb,
  x: number,
  y: number,
  w: number,
  h: number,
  r = 0,
) {
  doc.setFillColor(color[0], color[1], color[2]);
  if (r) doc.roundedRect(x, y, w, h, r, r, "F");
  else doc.rect(x, y, w, h, "F");
}

/** Coloured dot + label, e.g. "● Overdue · 24 days". */
function status(
  doc: jsPDF,
  text: string,
  kind: BillStatus,
  x: number,
  y: number,
  size: number,
) {
  const color = STATUS_COLOR[kind];
  const d = size * 0.2;
  // Centre the dot on the x-height (about 35% of the pt size in mm).
  fill(doc, color, x, y - size * 0.3528 * 0.35 - d / 2, d, d, d / 2);
  write(doc, text, x + d + 1.8, y, { size, face: "semibold", color });
}

async function fetchBase64(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const bytes = new Uint8Array(await res.arrayBuffer());
    let binary = "";
    for (let i = 0; i < bytes.length; i += 0x8000) {
      binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    }
    return btoa(binary);
  } catch {
    return null;
  }
}

export async function loadInvoiceAssets(): Promise<InvoiceAssets> {
  const faces = Object.keys(FONT_FILES) as Face[];
  const [logo, ...fonts] = await Promise.all([
    fetchBase64(LOGO_URL),
    ...faces.map((face) => fetchBase64(FONT_FILES[face])),
  ]);
  return {
    logo: logo ? `data:image/png;base64,${logo}` : null,
    fonts: Object.fromEntries(
      faces.flatMap((face, i) => (fonts[i] ? [[face, fonts[i]]] : [])),
    ),
  };
}

/**
 * The invoice: header, a summary card (status + amount to pay), who and
 * which room, the bill lines with totals, the payment schedule, and a
 * footer with contacts.
 */
export function renderLeaseInvoicePdf(
  invoice: LeaseInvoiceModel,
  t: InvoiceT,
  money: (amount: number) => string,
  assets: InvoiceAssets,
): jsPDF {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  loadedFaces = new Set();
  for (const [face, data] of Object.entries(assets.fonts) as [Face, string][]) {
    const file = `${face}.ttf`;
    doc.addFileToVFS(file, data);
    doc.addFont(file, face, "normal");
    loadedFaces.add(face);
  }

  // ── Header ────────────────────────────────────────────────────────────
  let y = M;
  const logoW = 44;
  if (assets.logo) {
    doc.addImage(
      assets.logo,
      "PNG",
      M,
      y,
      logoW,
      logoW * LOGO_RATIO,
      undefined,
      "FAST",
    );
  }
  write(doc, t("title"), RIGHT, y + 8, {
    size: 24,
    face: "display",
    color: INK,
    align: "right",
  });
  write(doc, invoice.invoiceNumber, RIGHT, y + 14.5, {
    size: 9,
    color: MUTED,
    align: "right",
  });
  write(doc, invoice.issuedOn, RIGHT, y + 19, {
    size: 9,
    color: MUTED,
    align: "right",
  });

  // ── Summary card: status, what to do, amount ─────────────────────────
  y += 30;
  const [amountLabel, amount] =
    invoice.tone === "paid"
      ? [t("paid"), invoice.total]
      : invoice.amountToPay <= 0
        ? [t("inReview"), invoice.settled.reduce((acc, s) => acc + s.amount, 0)]
        : [t("amountToPay"), invoice.amountToPay];
  const body = wrap(doc, invoice.banner.body, CONTENT_W - 82, 9.5);
  const cardH = Math.max(28, 19 + linesH(body.length, 9.5));
  fill(doc, CANVAS, M, y, CONTENT_W, cardH, 4);
  status(doc, invoice.banner.title, invoice.tone, M + 7, y + 10, 10);
  write(doc, body, M + 7, y + 16.5, { size: 9.5, color: BODY });
  write(doc, amountLabel, RIGHT - 7, y + 10, {
    size: 9,
    color: MUTED,
    align: "right",
  });
  write(doc, money(amount), RIGHT - 7, y + 20, {
    size: 22,
    face: "display",
    color: INK,
    align: "right",
  });
  y += cardH + 12;

  // ── Billed to · room ──────────────────────────────────────────────────
  const colX = M + CONTENT_W / 2 + 5;
  const colW = CONTENT_W / 2 - 5;
  const small = { size: 8.5, face: "semibold" as const, color: MUTED };
  write(doc, t("billTo"), M, y, small);
  write(doc, t("stay"), colX, y, small);
  const name = { size: 11, face: "semibold" as const, color: INK };
  write(doc, invoice.tenantName, M, y + 6, name);
  write(doc, invoice.propertyName, colX, y + 6, name);
  const contact = invoice.tenantContact
    ? wrap(doc, invoice.tenantContact, colW - 4, 9.5)
    : [];
  write(doc, contact, M, y + 11.5, { size: 9.5, color: MUTED });
  const stay = [invoice.roomLabel, invoice.propertyAddress, invoice.leasePeriod]
    .filter(Boolean)
    .flatMap((line) => wrap(doc, line, colW, 9.5));
  write(doc, stay, colX, y + 11.5, { size: 9.5, color: MUTED });
  y += 11.5 + linesH(Math.max(contact.length, stay.length), 9.5) + 8;

  // ── Bill lines ────────────────────────────────────────────────────────
  write(doc, t("description"), M, y, small);
  write(doc, t("amount"), RIGHT, y, { ...small, align: "right" });
  y += 3;
  rule(doc, y, INK);

  invoice.items.forEach((item, i) => {
    const isExtra = item.kind !== "rent";
    const detail = isExtra ? [] : wrap(doc, item.detail, CONTENT_W - 45, 9);
    const rowH = isExtra ? 6 : 10 + linesH(detail.length, 9);
    if (y + rowH > BODY_END) {
      doc.addPage();
      y = M;
    }
    if (isExtra) {
      // Discount / late fee: one line under its rent row.
      y += invoice.items[i - 1]?.kind === "rent" ? 7 : 5.5;
      const w = write(doc, item.title, M + 4, y, { size: 9.5, color: BODY });
      if (item.detail) {
        const [first] = wrap(doc, `· ${item.detail}`, CONTENT_W - 50 - w, 9);
        write(doc, first, M + 4 + w + 1.5, y, { size: 9, color: MUTED });
      }
      write(doc, money(item.amount), RIGHT, y, {
        size: 9.5,
        color: item.amount < 0 ? GREEN : BODY,
        align: "right",
      });
      return;
    }
    if (i > 0) {
      y += 3;
      rule(doc, y);
    }
    y += 6.5;
    write(doc, item.title, M, y, { size: 10, face: "semibold", color: INK });
    write(doc, money(item.amount), RIGHT, y, {
      size: 10,
      face: "semibold",
      color: INK,
      align: "right",
    });
    write(doc, detail, M, y + 4.8, { size: 9, color: MUTED });
    y += linesH(detail.length, 9);
  });
  y += 4;
  rule(doc, y);

  // ── Totals ────────────────────────────────────────────────────────────
  if (y + 32 + invoice.settled.length * 6 > BODY_END) {
    doc.addPage();
    y = M;
  }
  const totX = RIGHT - 78;
  const row = (key: string, value: number, color: Rgb = BODY) => {
    y += 6;
    write(doc, key, totX, y, { size: 9.5, color: MUTED });
    write(doc, money(value), RIGHT, y, { size: 9.5, color, align: "right" });
  };
  y += 2;
  // A breakdown only when there is something besides rent.
  if (invoice.discount > 0 || invoice.lateFee > 0) {
    row(t("subtotal"), invoice.subtotal);
    if (invoice.discount > 0) row(t("item.discount"), -invoice.discount, GREEN);
    if (invoice.lateFee > 0) row(t("item.lateFee"), invoice.lateFee);
  }
  row(t("total"), invoice.total, INK);
  for (const s of invoice.settled) row(s.label, -s.amount, GREEN);
  y += 4;
  rule(doc, y, INK, totX, RIGHT);
  y += 7.5;
  write(doc, t("amountToPay"), totX, y, {
    size: 10.5,
    face: "semibold",
    color: INK,
  });
  write(doc, money(invoice.amountToPay), RIGHT, y + 0.5, {
    size: 15,
    face: "display",
    color: INK,
    align: "right",
  });
  y += 6;

  // ── Payment schedule: every bill and whether it is paid ──────────────
  if (invoice.schedule.length) {
    if (y + 34 > BODY_END) {
      doc.addPage();
      y = M;
    }
    y += 12;
    write(doc, t("schedule.title"), M, y, {
      size: 13,
      face: "display",
      color: INK,
    });
    write(doc, invoice.scheduleSummary, RIGHT, y, {
      size: 9,
      color: MUTED,
      align: "right",
    });
    y += 7;
    const cols = { period: M + 24, amount: M + 112, status: M + 120 };
    const header = () => {
      write(doc, t("schedule.billColumn"), M + 2, y, small);
      write(doc, t("periodColumn"), cols.period, y, small);
      write(doc, t("amount"), cols.amount, y, { ...small, align: "right" });
      write(doc, t("schedule.statusColumn"), cols.status, y, small);
      y += 3;
      rule(doc, y, INK);
    };
    header();

    for (const r of invoice.schedule) {
      if (y + 7 > BODY_END) {
        doc.addPage();
        y = M + 4;
        header();
      }
      // Bills on this invoice get a light band.
      if (r.onInvoice) fill(doc, CANVAS, M, y + 0.5, CONTENT_W, 6.5);
      y += 5;
      const face: Face = r.onInvoice ? "semibold" : "regular";
      write(doc, r.label, M + 2, y, { size: 9, face, color: INK });
      write(doc, r.period, cols.period, y, { size: 9, color: BODY });
      write(doc, money(r.amount), cols.amount, y, {
        size: 9,
        face,
        color: INK,
        align: "right",
      });
      status(doc, r.statusLabel, r.status, cols.status, y, 9);
      y += 2;
      rule(doc, y);
    }
  }

  // ── Footer on every page ──────────────────────────────────────────────
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    rule(doc, FOOT_Y);
    write(doc, t("thankYou"), M, FOOT_Y + 5.5, {
      size: 9,
      face: "semibold",
      color: INK,
    });
    write(
      doc,
      t("questions", { phone: invoice.brandPhone, email: invoice.brandEmail }),
      M,
      FOOT_Y + 10,
      { size: 8.5, color: MUTED },
    );
    write(
      doc,
      pages > 1
        ? `${invoice.invoiceNumber} · ${p}/${pages}`
        : invoice.invoiceNumber,
      RIGHT,
      FOOT_Y + 5.5,
      { size: 8.5, color: MUTED, align: "right" },
    );
  }

  return doc;
}

export async function downloadLeaseInvoicePdf(
  invoice: LeaseInvoiceModel,
  t: InvoiceT,
  money: (amount: number) => string,
): Promise<void> {
  const assets = await loadInvoiceAssets();
  const doc = renderLeaseInvoicePdf(invoice, t, money, assets);
  doc.save(leaseInvoiceFileName(invoice));
}
