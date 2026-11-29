/**
 * Accordion (redesign/01, component 11): hairline separators, plus icon
 * rotating to minus. Button with aria-expanded, region with
 * aria-labelledby (redesign/19 acceptance criteria).
 */

"use client";

import type { ReactNode } from "react";
import { Icon } from "@/components/shared/Icon";
import { cn } from "@/lib/utils";

export function AccordionItem({
  id,
  title,
  open,
  onToggle,
  children,
}: {
  /** Stable id: used for the anchor (/faq#deposit) and ARIA wiring. */
  id: string;
  title: ReactNode;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <div id={id} className="border-b border-ih-line">
      <h3>
        <button
          type="button"
          id={`${id}-q`}
          aria-expanded={open}
          aria-controls={`${id}-a`}
          onClick={onToggle}
          className="flex w-full items-center justify-between gap-6 py-6 text-left"
        >
          <span className="font-ds-display text-[22px] font-medium leading-snug text-ds-ink">
            {title}
          </span>
          <Icon
            name="add"
            size={22}
            weight={300}
            className={cn(
              "shrink-0 text-ds-champagne-deep transition-transform duration-300",
              open && "rotate-45",
            )}
          />
        </button>
      </h3>
      <section
        id={`${id}-a`}
        aria-labelledby={`${id}-q`}
        hidden={!open}
        className="pb-7"
      >
        {children}
      </section>
    </div>
  );
}
