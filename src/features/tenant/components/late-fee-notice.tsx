"use client";

import { useLocale, useTranslations } from "next-intl";
import { Icon } from "@/components/shared/Icon";
import { formatDate, formatIdrTable } from "@/features/admin/lib/format";
import { daysUntil } from "@/features/admin/operations/ops-kit";
import { cn } from "@/lib/utils";

/** How many days ahead of the due date the tenant gets a heads-up. */
const HEADS_UP_DAYS = 3;

const idr = (n: number) => `Rp ${formatIdrTable(n)}`;

const TONES = {
  late: {
    box: "border-danger/25 bg-danger-soft",
    icon: "bg-danger text-white",
    title: "text-danger",
  },
  soon: {
    box: "border-warning/25 bg-warning-soft",
    icon: "bg-warning text-white",
    title: "text-warning",
  },
  hold: {
    box: "border-line bg-subtle",
    icon: "bg-fg-2 text-white",
    title: "text-fg",
  },
} as const;

/**
 * The late fee, told as one notice: overdue (what it is, how fast it grows),
 * paused while the bill is on hold, or a heads-up just before the due date.
 * Renders nothing when there is no fee to warn about.
 */
export function LateFeeNotice({
  daysLate,
  lateFee,
  perDay,
  dueDate,
  onHold,
  className,
}: {
  daysLate: number;
  lateFee: number;
  perDay: number;
  dueDate: string | null;
  onHold: boolean;
  className?: string;
}) {
  const t = useTranslations("tenant.lateFee");
  const locale = useLocale();
  const dueIn = dueDate ? daysUntil(dueDate) : null;

  const kind: keyof typeof TONES | null = onHold
    ? daysLate > 0 || lateFee > 0
      ? "hold"
      : null
    : daysLate > 0
      ? "late"
      : perDay > 0 && dueIn !== null && dueIn >= 0 && dueIn <= HEADS_UP_DAYS
        ? "soon"
        : null;
  if (!kind) return null;
  const tone = TONES[kind];
  // Waived or no daily fee: late, but nothing is building up.
  const feeRunning = lateFee > 0 && perDay > 0;

  return (
    <div
      role={kind === "late" ? "alert" : "status"}
      className={cn("rounded-2xl border p-4", tone.box, className)}
    >
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-full",
            tone.icon,
          )}
          aria-hidden
        >
          <Icon
            name={
              kind === "late" ? "error" : kind === "hold" ? "pause" : "schedule"
            }
            size={20}
          />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
            <p className={cn("text-[15px] font-semibold", tone.title)}>
              {kind === "late"
                ? t("lateTitle", { count: daysLate })
                : kind === "hold"
                  ? t("holdTitle")
                  : dueIn === 0
                    ? t("soonToday")
                    : t("soonTitle", { count: dueIn ?? 0 })}
            </p>
            {kind !== "soon" && lateFee > 0 ? (
              <p
                className={cn(
                  "text-[15px] font-semibold tabular-nums",
                  tone.title,
                )}
              >
                +{idr(lateFee)}
              </p>
            ) : null}
          </div>
          <p className="mt-1 text-[14px] leading-relaxed text-fg-2">
            {kind === "late"
              ? feeRunning
                ? t("lateBody", { perDay: idr(perDay) })
                : t("lateBodyNoFee")
              : kind === "hold"
                ? lateFee > 0
                  ? t("holdBodyFee", { amount: idr(lateFee) })
                  : t("holdBody")
                : t("soonBody", {
                    date: dueDate ? formatDate(dueDate, locale) : "",
                    perDay: idr(perDay),
                  })}
          </p>
          {kind === "late" && feeRunning ? (
            <p className="mt-2 text-[13px] tabular-nums text-fg-muted">
              {t("maths", { count: daysLate, perDay: idr(perDay) })}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
