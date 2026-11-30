/**
 * Small design-system pieces (redesign/01, components 8, 10, 12).
 *
 * - `Badge`: blush fill, small caps. "Available now", "2 rooms left".
 * - `Stat`: champagne Cormorant numeral with a Manrope label. Real figures only.
 * - `AmenityItem`: 32px thin-line champagne icon, label, optional line.
 */

import type { ReactNode } from "react";
import { Icon } from "@/components/shared/Icon";
import { cn } from "@/lib/utils";

export function Badge({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-ds border border-ih-line bg-white/90 px-2.5 py-1 font-ds-sans text-[12px] font-medium text-ds-ink backdrop-blur",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Stat({
  value,
  label,
  onDark = false,
}: {
  value: ReactNode;
  label: ReactNode;
  onDark?: boolean;
}) {
  return (
    <div>
      {/* Numerals are large (≥24px), where champagne-deep passes 3:1. */}
      <dd
        className={cn(
          "font-ds-display text-5xl font-medium leading-none md:text-6xl",
          onDark ? "text-ds-champagne" : "text-ds-champagne-deep",
        )}
      >
        {value}
      </dd>
      <dt
        className={cn(
          "ds-small mt-3",
          onDark ? "text-ds-ivory/75" : "text-ds-stone",
        )}
      >
        {label}
      </dt>
    </div>
  );
}

export function AmenityItem({
  icon,
  label,
  detail,
}: {
  icon: string;
  label: ReactNode;
  detail?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3">
      <Icon
        name={icon}
        size={32}
        weight={200}
        className="text-ds-champagne-deep"
      />
      <p className="font-ds-sans text-base font-medium text-ds-ink">{label}</p>
      {detail ? <p className="ds-small text-ds-stone-deep">{detail}</p> : null}
    </div>
  );
}
