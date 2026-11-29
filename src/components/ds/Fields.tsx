/**
 * Form controls for the public site (redesign/26 audit): no browser-native
 * dropdowns or date pickers. All share one look: 44px pill (text area:
 * 18px corners), white fill, grey hairline, ink focus ring.
 *
 * - `TextField`  single-line input with optional leading icon.
 * - `TextArea`   multi-line with a live character count.
 * - `Select`     custom listbox (Radix Select: keyboard, type-ahead,
 *                screen-reader support), never the OS menu.
 * - `MonthPicker` custom calendar: year arrows + 12-month grid, past
 *                months disabled, arrow keys move between months.
 */

"use client";

import { useLocale, useTranslations } from "next-intl";
import { Popover, Select as RSelect } from "radix-ui";
import {
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Icon } from "@/components/shared/Icon";
import { cn } from "@/lib/utils";

const CONTROL =
  "h-[44px] w-full rounded-full border border-ih-line bg-white font-ih-sans text-[15px] text-ds-ink transition-colors outline-none placeholder:text-ih-muted hover:border-ds-ink/30 focus-visible:border-ds-ink focus-visible:ring-2 focus-visible:ring-ds-ink/15 data-[state=open]:border-ds-ink";

export function FieldLabel({
  htmlFor,
  id,
  children,
  required,
}: {
  htmlFor?: string;
  id?: string;
  children: ReactNode;
  required?: boolean;
}) {
  return (
    <label
      htmlFor={htmlFor}
      id={id}
      className="mb-2 block font-ih-sans text-[13px] font-medium text-ds-ink"
    >
      {children}
      {required ? (
        <span aria-hidden className="text-ih-muted">
          {" "}
          *
        </span>
      ) : null}
    </label>
  );
}

function FieldError({ id, children }: { id: string; children?: ReactNode }) {
  if (!children) return null;
  return (
    <p id={id} className="mt-1.5 font-ih-sans text-[13px] text-ds-cherry">
      {children}
    </p>
  );
}

export function TextField({
  id,
  label,
  icon,
  error,
  required,
  className,
  ...props
}: {
  id: string;
  label?: ReactNode;
  icon?: string;
  error?: ReactNode;
} & ComponentProps<"input">) {
  return (
    <div className={className}>
      {label ? (
        <FieldLabel htmlFor={id} required={required}>
          {label}
        </FieldLabel>
      ) : null}
      <div className="relative">
        {icon ? (
          <Icon
            name={icon}
            size={18}
            weight={300}
            className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-ih-muted"
          />
        ) : null}
        <input
          id={id}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-err` : undefined}
          className={cn(CONTROL, icon ? "pr-4 pl-11" : "px-5")}
          {...props}
        />
      </div>
      <FieldError id={`${id}-err`}>{error}</FieldError>
    </div>
  );
}

export function TextArea({
  id,
  label,
  maxLength = 200,
  value,
  className,
  ...props
}: {
  id: string;
  label?: ReactNode;
  value: string;
} & ComponentProps<"textarea">) {
  return (
    <div className={className}>
      {label ? <FieldLabel htmlFor={id}>{label}</FieldLabel> : null}
      <textarea
        id={id}
        value={value}
        maxLength={maxLength}
        rows={3}
        className={cn(
          CONTROL,
          "h-auto resize-none rounded-[18px] px-5 py-3.5 leading-relaxed",
        )}
        {...props}
      />
      <p className="mt-1 text-right font-ih-sans text-[12px] text-ih-muted tabular-nums">
        {value.length}/{maxLength}
      </p>
    </div>
  );
}

/**
 * True after the first client render. Select and MonthPicker render a plain
 * trigger until then: Radix generates its aria ids from tree position, and
 * any server/client tree difference above them would otherwise make those
 * ids mismatch on hydration.
 */
function useMounted() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}

/** Static stand-in for a closed trigger (same look, no behaviour yet). */
function StaticTrigger({
  id,
  icon,
  text,
  muted,
}: {
  id: string;
  icon?: string;
  text: string;
  muted: boolean;
}) {
  return (
    <button
      type="button"
      id={id}
      className={cn(CONTROL, "flex items-center gap-2.5 px-4 text-left")}
    >
      {icon ? (
        <Icon
          name={icon}
          size={18}
          weight={300}
          className="shrink-0 text-ih-muted"
        />
      ) : null}
      <span className={cn("min-w-0 flex-1 truncate", muted && "text-ih-muted")}>
        {text}
      </span>
      <Icon
        name="expand_more"
        size={20}
        weight={300}
        className="shrink-0 text-ds-ink"
      />
    </button>
  );
}

export interface SelectOption {
  value: string;
  label: string;
}

/** Radix forbids "" as an item value; this stands in for "no choice". */
const NONE = "__none";

export function Select({
  id,
  label,
  icon,
  value,
  onChange,
  options,
  placeholder,
  className,
}: {
  id: string;
  label?: ReactNode;
  icon?: string;
  value: string;
  onChange: (v: string) => void;
  options: SelectOption[];
  /** Shown and selectable as the empty value (e.g. "Any"). */
  placeholder: string;
  className?: string;
}) {
  const mounted = useMounted();
  const current = options.find((o) => o.value === value);
  if (!mounted)
    return (
      <div className={cn("min-w-0", className)}>
        {label ? <FieldLabel id={`${id}-label`}>{label}</FieldLabel> : null}
        <StaticTrigger
          id={id}
          icon={icon}
          text={current?.label ?? placeholder}
          muted={!current}
        />
      </div>
    );
  return (
    <div className={cn("min-w-0", className)}>
      {label ? <FieldLabel id={`${id}-label`}>{label}</FieldLabel> : null}
      <RSelect.Root
        value={value || NONE}
        onValueChange={(v) => onChange(v === NONE ? "" : v)}
      >
        <RSelect.Trigger
          id={id}
          aria-labelledby={label ? `${id}-label ${id}` : undefined}
          className={cn(
            CONTROL,
            "flex items-center gap-2.5 text-left",
            icon ? "pr-4 pl-4" : "px-5",
          )}
        >
          {icon ? (
            <Icon
              name={icon}
              size={18}
              weight={300}
              className="shrink-0 text-ih-muted"
            />
          ) : null}
          <span
            className={cn("min-w-0 flex-1 truncate", !value && "text-ih-muted")}
          >
            <RSelect.Value placeholder={placeholder} />
          </span>
          <RSelect.Icon asChild>
            <Icon
              name="expand_more"
              size={20}
              weight={300}
              className="shrink-0 text-ds-ink"
            />
          </RSelect.Icon>
        </RSelect.Trigger>
        <RSelect.Portal>
          <RSelect.Content
            position="popper"
            sideOffset={6}
            className="ds z-[80] max-h-[min(320px,var(--radix-select-content-available-height))] w-[var(--radix-select-trigger-width)] min-w-[200px] overflow-hidden rounded-[18px] border border-ih-line bg-white p-1.5 shadow-[0_18px_40px_-18px_rgba(20,24,43,0.35)] data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0"
          >
            <RSelect.Viewport>
              {[{ value: NONE, label: placeholder }, ...options].map((o) => (
                <RSelect.Item
                  key={o.value}
                  value={o.value}
                  className="relative flex min-h-[40px] cursor-pointer items-center rounded-[12px] py-2 pr-9 pl-3 font-ih-sans text-[14px] text-ds-ink outline-none select-none data-[highlighted]:bg-ih-gray data-[state=checked]:font-medium"
                >
                  <RSelect.ItemText>{o.label}</RSelect.ItemText>
                  <RSelect.ItemIndicator className="absolute right-3">
                    <Icon name="check" size={18} weight={300} />
                  </RSelect.ItemIndicator>
                </RSelect.Item>
              ))}
            </RSelect.Viewport>
          </RSelect.Content>
        </RSelect.Portal>
      </RSelect.Root>
    </div>
  );
}

/** "2027-02" → { y: 2027, m: 1 } (0-based month). */
function parseMonth(v: string) {
  const [y, m] = v.split("-").map(Number);
  return y && m ? { y, m: m - 1 } : null;
}
const toValue = (y: number, m: number) =>
  `${y}-${String(m + 1).padStart(2, "0")}`;

export function MonthPicker({
  id,
  label,
  value,
  onChange,
  placeholder,
  className,
}: {
  id: string;
  label?: ReactNode;
  /** YYYY-MM or "" */
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  className?: string;
}) {
  const t = useTranslations("site.picker");
  const locale = useLocale();
  const tag = locale === "en" ? "en-GB" : "id-ID";
  const now = new Date();
  const thisYear = now.getFullYear();
  const thisMonth = now.getMonth();
  const picked = parseMonth(value);
  const [open, setOpen] = useState(false);
  // Late in the year most months are past: open on next year instead.
  const startYear = thisMonth >= 10 ? thisYear + 1 : thisYear;
  const [year, setYear] = useState(picked?.y ?? startYear);
  const grid = useRef<HTMLDivElement>(null);
  const fmt = useMemo(
    () => ({
      short: new Intl.DateTimeFormat(tag, { month: "short" }),
      long: new Intl.DateTimeFormat(tag, { month: "long", year: "numeric" }),
    }),
    [tag],
  );
  const isPast = (y: number, m: number) =>
    y < thisYear || (y === thisYear && m < thisMonth);

  function onGridKey(e: KeyboardEvent<HTMLDivElement>) {
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 3, ArrowUp: -3 }[
      e.key
    ];
    if (!step) return;
    e.preventDefault();
    const buttons = [
      ...(grid.current?.querySelectorAll<HTMLButtonElement>("button") ?? []),
    ];
    const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
    for (let j = i + step; j >= 0 && j < buttons.length; j += step) {
      if (!buttons[j]?.disabled) {
        buttons[j]?.focus();
        break;
      }
    }
  }

  const mounted = useMounted();
  if (!mounted)
    return (
      <div className={className}>
        {label ? <FieldLabel htmlFor={id}>{label}</FieldLabel> : null}
        <StaticTrigger
          id={id}
          icon="calendar_month"
          text={
            picked
              ? fmt.long.format(new Date(picked.y, picked.m, 1))
              : placeholder
          }
          muted={!picked}
        />
      </div>
    );
  return (
    <div className={className}>
      {label ? <FieldLabel htmlFor={id}>{label}</FieldLabel> : null}
      <Popover.Root
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (o) setYear(picked?.y ?? startYear);
        }}
      >
        <Popover.Trigger
          id={id}
          className={cn(CONTROL, "flex items-center gap-2.5 px-4 text-left")}
        >
          <Icon
            name="calendar_month"
            size={18}
            weight={300}
            className="shrink-0 text-ih-muted"
          />
          <span
            className={cn(
              "min-w-0 flex-1 truncate",
              !picked && "text-ih-muted",
            )}
          >
            {picked
              ? fmt.long.format(new Date(picked.y, picked.m, 1))
              : placeholder}
          </span>
          <Icon
            name="expand_more"
            size={20}
            weight={300}
            className="shrink-0 text-ds-ink"
          />
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            align="start"
            sideOffset={6}
            onOpenAutoFocus={(e) => {
              // Land on the chosen month (or the first open one) so arrow keys work at once.
              e.preventDefault();
              requestAnimationFrame(() => {
                const el =
                  grid.current?.querySelector<HTMLButtonElement>(
                    'button[aria-pressed="true"]',
                  ) ??
                  grid.current?.querySelector<HTMLButtonElement>(
                    "button:not([disabled])",
                  );
                el?.focus();
              });
            }}
            className="ds z-[80] w-[300px] rounded-[20px] border border-ih-line bg-white p-4 shadow-[0_18px_40px_-18px_rgba(20,24,43,0.35)] data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0"
          >
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setYear((y) => y - 1)}
                disabled={year <= thisYear}
                aria-label={t("prevYear")}
                className="flex size-9 items-center justify-center rounded-full text-ds-ink hover:bg-ih-gray disabled:opacity-30"
              >
                <Icon name="chevron_left" size={20} weight={300} />
              </button>
              <p
                aria-live="polite"
                className="font-ih-display text-[18px] font-medium text-ds-ink"
              >
                {year}
              </p>
              <button
                type="button"
                onClick={() => setYear((y) => y + 1)}
                disabled={year >= thisYear + 2}
                aria-label={t("nextYear")}
                className="flex size-9 items-center justify-center rounded-full text-ds-ink hover:bg-ih-gray disabled:opacity-30"
              >
                <Icon name="chevron_right" size={20} weight={300} />
              </button>
            </div>
            {/* biome-ignore lint/a11y/noStaticElementInteractions: arrow-key navigation between the month buttons */}
            <div
              ref={grid}
              onKeyDown={onGridKey}
              className="mt-3 grid grid-cols-3 gap-1.5"
            >
              {Array.from({ length: 12 }, (_, m) => {
                const d = new Date(year, m, 1);
                const selected = picked?.y === year && picked.m === m;
                return (
                  <button
                    key={m}
                    type="button"
                    disabled={isPast(year, m)}
                    aria-pressed={selected}
                    aria-label={fmt.long.format(d)}
                    onClick={() => {
                      onChange(toValue(year, m));
                      setOpen(false);
                    }}
                    className={cn(
                      "h-11 rounded-full font-ih-sans text-[14px] capitalize transition-colors disabled:cursor-not-allowed disabled:text-ih-muted/50",
                      selected
                        ? "bg-ds-ink text-white"
                        : "text-ds-ink enabled:hover:bg-ih-gray",
                      year === thisYear &&
                        m === thisMonth &&
                        !selected &&
                        "ring-1 ring-ih-line",
                    )}
                  >
                    {fmt.short.format(d).replace(".", "")}
                  </button>
                );
              })}
            </div>
            {picked ? (
              <button
                type="button"
                onClick={() => {
                  onChange("");
                  setOpen(false);
                }}
                className="mt-3 w-full font-ih-sans text-[13px] text-ih-muted underline underline-offset-4 hover:text-ds-ink"
              >
                {t("clear")}
              </button>
            ) : null}
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}

/** Filter/choice chip: 44px pill, ink when active. */
export function chipClass(active: boolean) {
  return cn(
    "inline-flex h-[44px] shrink-0 items-center rounded-full border px-4 font-ih-sans text-[14px] transition-colors",
    active
      ? "border-ds-ink bg-ds-ink text-white"
      : "border-ih-line bg-white text-ds-ink hover:bg-ih-gray",
  );
}

/** Segmented toggle (two to four options): grey track, white active pill. */
export const SEGMENT_TRACK = "grid gap-1 rounded-full bg-ih-gray p-1";
export function segmentClass(active: boolean) {
  return cn(
    "h-[40px] rounded-full font-ih-sans text-[14px] transition-colors",
    active
      ? "bg-white font-medium text-ds-ink shadow-sm"
      : "text-ih-muted hover:text-ds-ink",
  );
}

/** Pill choice chips (single choice; click again to clear). */
export function Chips({
  label,
  options,
  value,
  onChange,
  className,
}: {
  label: string;
  options: SelectOption[];
  value: string;
  onChange: (v: string) => void;
  className?: string;
}) {
  return (
    <fieldset className={className}>
      <legend className="mb-2 font-ih-sans text-[13px] font-medium text-ds-ink">
        {label}
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const active = value === o.value;
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(active ? "" : o.value)}
              className={chipClass(active)}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
