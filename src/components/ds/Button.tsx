/**
 * The one button system for the public site (redesign/26 audit).
 *
 * Variants (pick by role, not by taste):
 * - `primary`  ink fill: the main action in a section (Search, Send).
 * - `secondary` outline: the companion action next to a primary.
 * - `soft`     grey fill: repeated actions inside cards and lists.
 * - `whatsapp` primary with the green glyph: opens WhatsApp or the drawer.
 * `onDark` flips primary/whatsapp to white and secondary to a light outline.
 *
 * Every button is 44px tall (fixed px, so the 14px phone root font can't
 * shrink it under the touch-target minimum), 14px medium Inter Tight, pill.
 * `IconButton` is the 44px circle for arrows, close, menu, account.
 */

import type { ComponentProps, ReactNode } from "react";
import { Icon } from "@/components/shared/Icon";
import { Link } from "@/i18n/routing";
import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "soft" | "whatsapp";

interface StyleProps {
  variant?: ButtonVariant;
  onDark?: boolean;
  full?: boolean;
  /** Leading Material Symbols icon (ignored for `whatsapp`, which has its glyph). */
  icon?: string;
  /** Kept for older call sites; the system has no trailing arrows. */
  arrow?: boolean;
}

const BASE =
  "inline-flex h-[44px] shrink-0 items-center justify-center gap-2 rounded-full px-6 font-ih-sans text-[14px] leading-none font-medium whitespace-nowrap transition-colors duration-200 disabled:pointer-events-none disabled:opacity-50";

export function buttonClass({
  variant = "primary",
  onDark = false,
  full = false,
}: Pick<StyleProps, "variant" | "onDark" | "full">) {
  return cn(
    BASE,
    variant === "secondary"
      ? onDark
        ? "border border-white/40 text-white hover:bg-white/10"
        : "border border-ih-line bg-white text-ds-ink hover:bg-ih-gray"
      : variant === "soft"
        ? "bg-ih-gray text-ds-ink hover:bg-ih-line"
        : onDark
          ? "bg-white text-ds-ink hover:bg-ih-gray"
          : "bg-ds-ink text-white hover:bg-ds-ink-soft",
    full && "w-full",
  );
}

function Inner({
  variant,
  icon,
  children,
}: Pick<StyleProps, "variant" | "icon"> & { children: ReactNode }) {
  return (
    <>
      {variant === "whatsapp" ? (
        <Icon name="whatsapp" size={16} className="text-ds-whatsapp" />
      ) : icon ? (
        <Icon name={icon} size={18} weight={300} />
      ) : null}
      <span>{children}</span>
    </>
  );
}

export function Button({
  variant,
  onDark,
  full,
  icon,
  arrow: _arrow,
  className,
  children,
  ...props
}: StyleProps & ComponentProps<"button">) {
  return (
    <button
      type="button"
      className={cn(buttonClass({ variant, onDark, full }), className)}
      {...props}
    >
      <Inner variant={variant} icon={icon}>
        {children}
      </Inner>
    </button>
  );
}

export function ButtonLink({
  href,
  external,
  variant,
  onDark,
  full,
  icon,
  arrow: _arrow,
  className,
  children,
  ...props
}: StyleProps & {
  href: string;
  /** Opens in a new tab (WhatsApp, Maps). */
  external?: boolean;
} & Omit<ComponentProps<"a">, "href">) {
  const cls = cn(buttonClass({ variant, onDark, full }), className);
  const inner = (
    <Inner variant={variant} icon={icon}>
      {children}
    </Inner>
  );
  if (external)
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={cls}
        {...props}
      >
        {inner}
      </a>
    );
  return (
    <Link href={href} className={cls} {...props}>
      {inner}
    </Link>
  );
}

export function iconButtonClass(
  variant: "primary" | "secondary" = "secondary",
  onDark = false,
) {
  return cn(
    "inline-flex size-[44px] shrink-0 items-center justify-center rounded-full transition-colors duration-200",
    variant === "primary"
      ? onDark
        ? "bg-white text-ds-ink hover:bg-ih-gray"
        : "bg-ds-ink text-white hover:bg-ds-ink-soft"
      : onDark
        ? "border border-white/40 text-white hover:bg-white/10"
        : "border border-ih-line bg-white text-ds-ink hover:bg-ih-gray",
  );
}

/** Icon-only circle. `label` is required: it is the accessible name. */
export function IconButton({
  icon,
  label,
  variant = "secondary",
  onDark,
  className,
  ...props
}: {
  icon: string;
  label: string;
  variant?: "primary" | "secondary";
  onDark?: boolean;
} & Omit<ComponentProps<"button">, "children">) {
  return (
    <button
      type="button"
      aria-label={label}
      className={cn(iconButtonClass(variant, onDark), className)}
      {...props}
    >
      <Icon name={icon} size={20} weight={300} />
    </button>
  );
}

export function TextLink({
  href,
  onDark,
  className,
  children,
}: {
  href: string;
  onDark?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-1.5 font-ih-sans text-[14px] font-medium underline decoration-1 underline-offset-[5px] transition-colors",
        onDark
          ? "text-white decoration-white/40 hover:decoration-white"
          : "text-ds-ink decoration-ds-ink/30 hover:decoration-ds-ink",
        className,
      )}
    >
      {children}
    </Link>
  );
}
