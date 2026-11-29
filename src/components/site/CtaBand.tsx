/**
 * CTA band (redesign/03 §6): full-width image with an ink overlay, centred
 * eyebrow, H2, one line and the WhatsApp button (opens the drawer).
 */

"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import { Button } from "../ds/Button";
import { Reveal } from "../ds/Reveal";
import { useEnquiry } from "./Enquiry";

export function CtaBand({
  image,
  eyebrow,
  title,
  line,
  button,
  source,
  actions,
}: {
  image?: string;
  eyebrow: ReactNode;
  title: ReactNode;
  line?: ReactNode;
  button?: ReactNode;
  source: string;
  /** Replaces the single drawer button (e.g. two WhatsApp messages). */
  actions?: ReactNode;
}) {
  const { open } = useEnquiry();
  return (
    <section
      aria-labelledby="cta-band-title"
      className="ds-dark relative isolate overflow-hidden bg-ds-ink text-ds-ivory"
    >
      {image ? (
        <Image
          src={image}
          alt=""
          fill
          sizes="100vw"
          className="-z-10 object-cover"
        />
      ) : null}
      <div aria-hidden className="absolute inset-0 -z-10 bg-ds-ink/70" />
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 -z-10 h-1/2 bg-gradient-to-t from-ds-cherry/25 to-transparent"
      />
      <div className="ds-container ds-section text-center">
        <Reveal className="mx-auto max-w-2xl">
          <p className="ds-eyebrow text-ds-champagne">{eyebrow}</p>
          <h2 id="cta-band-title" className="ds-h2 mt-4 text-balance">
            {title}
          </h2>
          {line ? (
            <p className="ds-body mx-auto mt-5 max-w-[52ch] text-ds-ivory/80">
              {line}
            </p>
          ) : null}
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            {actions ?? (
              <Button
                variant="whatsapp"
                onDark
                onClick={() => open({ source })}
              >
                {button}
              </Button>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
