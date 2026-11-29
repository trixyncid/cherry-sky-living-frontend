/**
 * Shared inner-page blocks (redesign/03 §6):
 * - `Breadcrumbs`: small Manrope trail with champagne separators.
 * - `PageHero`: 60vh photo hero, eyebrow + H1 bottom-left, breadcrumb above.
 * - `CompactHero`: short ivory hero (FAQ, legal, gallery).
 */

import Image from "next/image";
import type { ReactNode } from "react";
import { Link } from "@/i18n/routing";
import { cn } from "@/lib/utils";

export interface Crumb {
  label: string;
  href?: string;
}

export function Breadcrumbs({
  items,
  onDark = false,
  className,
}: {
  items: Crumb[];
  onDark?: boolean;
  className?: string;
}) {
  return (
    <nav aria-label="Breadcrumb" className={className}>
      <ol
        className={cn(
          "ds-small flex flex-wrap items-center gap-x-2 gap-y-1",
          onDark ? "text-ds-ivory/80" : "text-ds-stone",
        )}
      >
        {items.map((c, i) => (
          <li key={c.label} className="flex items-center gap-2">
            {i > 0 ? (
              <span aria-hidden className="text-ds-champagne">
                /
              </span>
            ) : null}
            {c.href ? (
              <Link
                href={c.href}
                className={cn(
                  "underline-offset-4 hover:underline",
                  onDark ? "hover:text-ds-ivory" : "hover:text-ds-ink",
                )}
              >
                {c.label}
              </Link>
            ) : (
              <span aria-current="page">{c.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function PageHero({
  image,
  eyebrow,
  title,
  crumbs,
  height = "60vh",
  children,
}: {
  image?: string;
  eyebrow: ReactNode;
  title: ReactNode;
  crumbs?: Crumb[];
  height?: "60vh" | "70vh";
  children?: ReactNode;
}) {
  return (
    <section
      aria-labelledby="page-title"
      className={cn(
        "ds-dark relative isolate flex flex-col justify-end overflow-hidden bg-ds-ink text-ds-ivory",
        height === "70vh" ? "min-h-[70vh]" : "min-h-[60vh]",
      )}
    >
      {image ? (
        <Image
          src={image}
          alt=""
          fill
          priority
          sizes="100vw"
          className="ds-kenburns -z-20 object-cover"
        />
      ) : (
        <div
          aria-hidden
          className="absolute inset-0 -z-20 bg-[linear-gradient(180deg,#14182b_0%,#2a3048_60%,#8e2c3a_140%)]"
        />
      )}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-gradient-to-t from-ds-ink/[0.55] via-ds-ink/25 to-ds-ink/20"
      />
      <div className="ds-container pt-24 pb-12 lg:pb-16">
        {crumbs ? <Breadcrumbs items={crumbs} onDark className="mb-6" /> : null}
        <p className="ds-eyebrow text-ds-champagne">{eyebrow}</p>
        <h1 id="page-title" className="ds-h1 mt-4 max-w-4xl text-balance">
          {title}
        </h1>
        {children}
      </div>
    </section>
  );
}

export function CompactHero({
  eyebrow,
  title,
  crumbs,
  children,
  tint,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  crumbs?: Crumb[];
  children?: ReactNode;
  /** Optional background photo washed in blush (gallery). */
  tint?: string;
}) {
  return (
    <section
      aria-labelledby="page-title"
      className={cn(
        "relative isolate flex min-h-[40vh] flex-col justify-end overflow-hidden bg-ds-ivory",
        // With a photo it sits in the same inset rounded frame as other heroes.
        tint && "ds-hero-first mx-2 min-h-[44vh] rounded-[28px] sm:mx-4",
      )}
    >
      {tint ? (
        <>
          <Image
            src={tint}
            alt=""
            fill
            priority
            sizes="100vw"
            className="-z-20 object-cover"
          />
          <div aria-hidden className="absolute inset-0 -z-10 bg-white/80" />
        </>
      ) : null}
      <div className={cn("ds-container pb-12", tint ? "pt-24" : "pt-32")}>
        {crumbs ? <Breadcrumbs items={crumbs} className="mb-6" /> : null}
        {eyebrow ? <p className="ds-eyebrow">{eyebrow}</p> : null}
        <h1 id="page-title" className="ds-h1 mt-4 max-w-4xl text-balance">
          {title}
        </h1>
        {children}
      </div>
    </section>
  );
}
