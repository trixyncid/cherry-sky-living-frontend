/**
 * Scroll reveal (redesign/01 "Motion"): fade + 16px rise, 700ms, staggered
 * by `index` × 80ms. With `group`, the children cascade in instead (give
 * each `style={stagger(i)}`). globals.css turns it off under reduced motion.
 */

"use client";

import { type ElementType, type ReactNode, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

export function Reveal({
  as: Tag = "div",
  index = 0,
  group = false,
  ref: outerRef,
  className,
  children,
}: {
  as?: ElementType;
  /** Reveal the children one after another rather than the box itself. */
  group?: boolean;
  /** For callers that also need the element (e.g. a carousel track). */
  ref?: React.RefObject<HTMLElement | null>;
  /** Position in a group, for the 80ms stagger. */
  index?: number;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          el.dataset.shown = "true";
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag
      ref={(node: HTMLElement | null) => {
        ref.current = node;
        if (outerRef) outerRef.current = node;
      }}
      className={cn(group ? "ds-reveal-group" : "ds-reveal", className)}
      style={{ "--ds-delay": `${index * 80}ms` } as React.CSSProperties}
    >
      {children}
    </Tag>
  );
}

/** Position of a child in a `group` reveal (cascade capped at 6 × 70ms). */
export function stagger(i: number): React.CSSProperties {
  return { "--ds-i": i } as React.CSSProperties;
}
