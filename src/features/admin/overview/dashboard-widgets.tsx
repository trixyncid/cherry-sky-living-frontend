/**
 * Dashboard widgets on the admin tokens (--adm-*), re-pointed to the site's
 * navy / warm-grey look by .portal-ds. All values come from live data.
 */

"use client";

import Image from "next/image";
import { Icon } from "@/components/shared/Icon";
import { adminPageIcons } from "@/features/admin/constants/nav-items";
import { cn } from "@/lib/utils";

export const card =
  "rounded-2xl border border-line bg-panel p-4 shadow-[0_1px_2px_rgb(22_16_38/0.04)] sm:p-6";

/* ——— Segmented toggle (Weekly | Monthly style) ——— */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  tone = "light",
  label,
}: {
  value: T;
  options: { id: T; label: string }[];
  onChange: (v: T) => void;
  tone?: "light" | "dark";
  label: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn(
        "inline-flex max-w-full shrink-0 overflow-x-auto rounded-full p-1",
        tone === "dark" ? "bg-white/10" : "border border-line bg-hover",
      )}
    >
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="tab"
          aria-selected={value === o.id}
          onClick={() => onChange(o.id)}
          className={cn(
            "h-9 shrink-0 whitespace-nowrap rounded-full px-4 text-sm transition-colors",
            value === o.id
              ? tone === "dark"
                ? "bg-white text-ink shadow-sm"
                : "bg-white font-medium text-fg shadow-[0_1px_3px_rgb(22_16_38/0.18)]"
              : tone === "dark"
                ? "text-white/70 hover:text-white"
                : "text-fg-2 hover:text-fg",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ——— KPI card ——— */
export function KpiCard({
  icon,
  label,
  value,
  badge,
  note,
  loading,
}: {
  icon: string;
  label: string;
  value: string;
  badge?: { text: string; tone: "up" | "down" | "neutral" };
  note?: string;
  loading?: boolean;
}) {
  return (
    <section className={cn(card, "flex flex-col gap-3")}>
      <p className="flex items-center gap-2 text-sm text-fg-2">
        <Icon name={icon} size={18} className="shrink-0 text-fg-muted" />
        {label}
      </p>
      <p className="whitespace-nowrap font-[family-name:var(--font-outfit)] text-[clamp(1.5rem,2vw,1.9rem)] leading-tight tracking-[-0.02em] text-fg tabular-nums">
        {loading ? (
          <span className="inline-block h-8 w-24 animate-pulse rounded-lg bg-hover" />
        ) : (
          value
        )}
      </p>
      <p className="mt-auto flex flex-wrap items-center gap-2 text-xs text-fg-muted">
        {badge ? (
          <span
            className={cn(
              "inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 font-medium",
              badge.tone === "up"
                ? "bg-success-soft text-success"
                : badge.tone === "down"
                  ? "bg-danger-soft text-danger"
                  : "bg-hover text-fg-2",
            )}
          >
            {badge.tone === "up" ? (
              <Icon name="arrow_drop_up" size={16} />
            ) : null}
            {badge.tone === "down" ? (
              <Icon name="arrow_drop_down" size={16} />
            ) : null}
            {badge.text}
          </span>
        ) : null}
        {note}
      </p>
    </section>
  );
}

/* ——— Month bars: current month ink, earlier months grey, values on top ——— */
export function MonthBars({
  months,
  monthLabel,
  formatValue,
}: {
  months: { month: string; value: number }[];
  monthLabel: (m: string) => string;
  formatValue: (n: number) => string;
}) {
  const max = Math.max(1, ...months.map((m) => m.value));
  return (
    <div className="flex h-44 items-end gap-2 sm:gap-4">
      {months.map((m, i) => {
        const isLast = i === months.length - 1;
        return (
          <div
            key={m.month}
            className="flex h-full min-w-0 flex-1 flex-col justify-end gap-1.5"
          >
            <span
              className={cn(
                "truncate text-center text-[11px] tabular-nums",
                isLast ? "font-medium text-fg" : "text-fg-muted",
              )}
            >
              {/* Drop "Rp" so the figure fits a narrow bar. */}
              {m.value > 0 ? formatValue(m.value).replace(/^Rp\s?/, "") : ""}
            </span>
            <div
              title={`${monthLabel(m.month)}: ${formatValue(m.value)}`}
              className={cn(
                "w-full rounded-t-[6px] rounded-b-[2px] transition-[height] duration-700",
                isLast ? "bg-fg" : "bg-line-strong",
              )}
              style={{ height: `${Math.max(2, (m.value / max) * 100)}%` }}
            />
            <span
              className={cn(
                "text-center text-xs",
                isLast ? "font-medium text-fg" : "text-fg-muted",
              )}
            >
              {monthLabel(m.month)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/* ——— Small thumbnail with fallback ——— */
export function Thumb({
  src,
  alt,
  className,
}: {
  src?: string;
  alt: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "relative block shrink-0 overflow-hidden rounded-xl bg-hover",
        className,
      )}
    >
      {src ? (
        <Image src={src} alt={alt} fill sizes="80px" className="object-cover" />
      ) : (
        <span className="flex h-full w-full items-center justify-center text-fg-muted">
          <Icon name={adminPageIcons.properties} size={18} />
        </span>
      )}
    </span>
  );
}
