/**
 * Eyebrow + heading + intro block (redesign/01, component 5), reused at the
 * top of every section. `title` may contain one <em> word, passed as rich
 * text from next-intl (`t.rich(key, { em })`).
 */

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Reveal } from "./Reveal";

export function SectionIntro({
  id,
  eyebrow,
  title,
  intro,
  onDark = false,
  align = "left",
  as: Heading = "h2",
  className,
}: {
  /** id for the heading, so the section can use aria-labelledby. */
  id?: string;
  eyebrow?: ReactNode;
  title: ReactNode;
  intro?: ReactNode;
  onDark?: boolean;
  align?: "left" | "center";
  as?: "h1" | "h2";
  className?: string;
}) {
  return (
    <Reveal
      className={cn(
        "max-w-[44rem]",
        align === "center" && "mx-auto text-center",
        className,
      )}
    >
      {eyebrow ? (
        <p className={cn("ds-eyebrow", onDark && "text-ds-champagne")}>
          {eyebrow}
        </p>
      ) : null}
      <Heading
        id={id}
        className={cn(
          Heading === "h1" ? "ds-h1" : "ds-h2",
          "mt-4 text-balance",
          onDark ? "text-ds-ivory" : "text-ds-ink",
        )}
      >
        {title}
      </Heading>
      {intro ? (
        <p
          className={cn(
            "ds-body mt-5 max-w-[68ch]",
            onDark ? "text-ds-ivory/80" : "text-ds-stone",
          )}
        >
          {intro}
        </p>
      ) : null}
    </Reveal>
  );
}
