import { jsPDF } from "jspdf";
import { loadInvoiceAssets } from "@/features/admin/leases/generate-lease-invoice-pdf";
import type { BookRecap } from "@/lib/api/admin/recaps";

/** One journal line, already signed: + money in, − money out. */
export type RecapPdfRow = {
  date: string;
  description: string;
  /** Kost name and category/type, shown muted under the description. */
  meta: string;
  signed: number;
};

export type RecapPdfInput = {
  recap: BookRecap;
  rows: RecapPdfRow[];
  /** Already translated text. */
  text: {
    title: string;
    period: string;
    generated: string;
    opening: string;
    income: string;
    expense: string;
    net: string;
    closing: string;
    breakdown: string;
    transactions: string;
    colDate: string;
    colEntry: string;
    colIn: string;
    colOut: string;
    total: string;
    noEntries: string;
    breakdownLabel: (key: string) => string;
  };
  money: (amount: number) => string;
  date: (value: string) => string;
  fileName: string;
};

type Rgb = readonly [number, number, number];
const INK: Rgb = [20, 24, 43];
const BODY: Rgb = [61, 61, 69];
const MUTED: Rgb = [102, 101, 107];
const LINE: Rgb = [228, 227, 223];
const CANVAS: Rgb = [243, 243, 241];
const GREEN: Rgb = [27, 110, 67];
const RED: Rgb = [180, 35, 24];

const PAGE_W = 210;
const PAGE_H = 297;
const M = 16;
const RIGHT = PAGE_W - M;
const BOTTOM = PAGE_H - 18;
const LOGO_RATIO = 173 / 720;
// Journal columns (mm): date | entry | in | out.
const COL_ENTRY = M + 24;
const COL_IN = RIGHT - 34; // right edge of "Masuk"
const ENTRY_W = COL_IN - 34 - COL_ENTRY - 4;

type Face = "regular" | "semibold" | "display";

/** Builds the recap PDF and starts the download. */
export async function downloadRecapPdf(input: RecapPdfInput): Promise<void> {
  const assets = await loadInvoiceAssets();
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const faces = new Set<Face>();
  for (const [face, data] of Object.entries(assets.fonts) as [Face, string][]) {
    doc.addFileToVFS(`${face}.ttf`, data);
    doc.addFont(`${face}.ttf`, face, "normal");
    faces.add(face);
  }
  // Intl puts a no-break space after "Rp"; the fallback font lacks it.
  const money = (n: number) => input.money(n).replace(/ /g, " ");
  const { text: t, recap } = input;
  const s = recap.summary;

  function font(face: Face, size: number, color: Rgb = BODY) {
    if (faces.has(face)) doc.setFont(face, "normal");
    else doc.setFont("helvetica", face === "regular" ? "normal" : "bold");
    doc.setFontSize(size);
    doc.setTextColor(color[0], color[1], color[2]);
  }
  function rule(y: number, color: Rgb = LINE) {
    doc.setDrawColor(color[0], color[1], color[2]);
    doc.setLineWidth(0.25);
    doc.line(M, y, RIGHT, y);
  }
  const right = (value: string, x: number, y: number) =>
    doc.text(value, x, y, { align: "right" });

  // ── Header ──
  let y = M;
  if (assets.logo) {
    doc.addImage(
      assets.logo,
      "PNG",
      M,
      y,
      40,
      40 * LOGO_RATIO,
      undefined,
      "FAST",
    );
  }
  font("display", 18, INK);
  right(t.title, RIGHT, y + 6);
  font("regular", 9, MUTED);
  right(t.period, RIGHT, y + 12);
  right(t.generated, RIGHT, y + 16.5);
  y += 26;

  // ── Summary ──
  const isPetty = recap.book === "petty_cash";
  const tiles: [string, string, Rgb][] = [
    ...(isPetty
      ? [[t.opening, money(s.opening), INK] as [string, string, Rgb]]
      : []),
    [t.income, money(s.income), GREEN],
    [t.expense, money(s.expense), RED],
    [
      t.net,
      `${s.net < 0 ? "-" : ""}${money(Math.abs(s.net))}`,
      s.net < 0 ? RED : INK,
    ],
    ...(isPetty
      ? [[t.closing, money(s.closing), INK] as [string, string, Rgb]]
      : []),
  ];
  const gap = 3;
  const tileW = (RIGHT - M - gap * (tiles.length - 1)) / tiles.length;
  tiles.forEach(([label, value, color], i) => {
    const x = M + i * (tileW + gap);
    doc.setFillColor(CANVAS[0], CANVAS[1], CANVAS[2]);
    doc.roundedRect(x, y, tileW, 17, 2, 2, "F");
    font("regular", 8, MUTED);
    doc.text(label, x + 3.5, y + 6);
    font("semibold", tiles.length > 3 ? 10 : 11.5, color);
    doc.text(value, x + 3.5, y + 12.5);
  });
  y += 25;

  // ── Breakdown ──
  font("semibold", 11, INK);
  doc.text(t.breakdown, M, y);
  y += 5;
  if (s.breakdown.length === 0) {
    font("regular", 9, MUTED);
    doc.text(t.noEntries, M, y + 2);
    y += 6;
  }
  for (const b of s.breakdown) {
    font("regular", 9.5);
    const dot = b.type === "income" ? GREEN : RED;
    doc.setFillColor(dot[0], dot[1], dot[2]);
    doc.circle(M + 1, y + 0.9 - 1.8, 0.9, "F");
    doc.text(t.breakdownLabel(b.key), M + 4, y + 0.9);
    font("regular", 9.5, b.type === "income" ? GREEN : RED);
    right(money(b.amount), RIGHT, y + 0.9);
    y += 5.5;
  }
  y += 5;

  // ── Journal ──
  function tableHeader() {
    font("semibold", 11, INK);
    doc.text(t.transactions, M, y);
    y += 6;
    font("semibold", 8.5, MUTED);
    doc.text(t.colDate, M, y);
    doc.text(t.colEntry, COL_ENTRY, y);
    right(t.colIn, COL_IN, y);
    font("semibold", 8.5, RED);
    right(t.colOut, RIGHT, y);
    y += 2.5;
    rule(y, MUTED);
    y += 5;
  }
  tableHeader();
  if (input.rows.length === 0) {
    font("regular", 9, MUTED);
    doc.text(t.noEntries, M, y);
  }
  for (const row of input.rows) {
    font("regular", 9.5);
    const lines = doc.splitTextToSize(row.description, ENTRY_W) as string[];
    const h = lines.length * 4.2 + (row.meta ? 3.8 : 0) + 3;
    if (y + h > BOTTOM) {
      doc.addPage();
      y = M + 4;
      tableHeader();
    }
    font("regular", 9, BODY);
    doc.text(input.date(row.date), M, y);
    font("regular", 9.5, INK);
    doc.text(lines, COL_ENTRY, y, { lineHeightFactor: 1.25 });
    if (row.meta) {
      font("regular", 8, MUTED);
      doc.text(row.meta, COL_ENTRY, y + lines.length * 4.2 - 0.4);
    }
    font("regular", 9.5, row.signed >= 0 ? GREEN : RED);
    right(money(Math.abs(row.signed)), row.signed >= 0 ? COL_IN : RIGHT, y);
    y += h - 2.6;
    rule(y);
    y += 4.6;
  }
  // Totals under the columns.
  if (y + 8 > BOTTOM) {
    doc.addPage();
    y = M + 4;
  }
  font("semibold", 9.5, INK);
  doc.text(t.total, COL_ENTRY, y);
  font("semibold", 9.5, GREEN);
  right(money(s.income), COL_IN, y);
  font("semibold", 9.5, RED);
  right(money(s.expense), RIGHT, y);

  // ── Page numbers ──
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    font("regular", 8, MUTED);
    doc.text(`${t.title} · ${t.period}`, M, PAGE_H - 10);
    right(`${p}/${pages}`, RIGHT, PAGE_H - 10);
  }

  doc.save(input.fileName);
}
