/**
 * Enquiry drawer (redesign/03 §4): the lead qualifier. Slides in from the
 * right (desktop, 440px) or up from the bottom (mobile, 90vh), focus-trapped,
 * Esc closes. Nothing is sent to a server; "Continue on WhatsApp" opens
 * wa.me with the message shown in the live preview.
 *
 * Open it from anywhere with `useEnquiry().open({ residence, room, source })`.
 */

"use client";

import { useLocale, useTranslations } from "next-intl";
import { Dialog } from "radix-ui";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Icon } from "@/components/shared/Icon";
import { track } from "@/lib/analytics";
import {
  buildEnquiryMessage,
  EMPTY_ENQUIRY,
  type EnquiryCopy,
  type EnquiryFields,
} from "@/lib/enquiry-message";
import { useKosts } from "@/lib/hooks/use-kost-data";
import { cn } from "@/lib/utils";
import { openWhatsApp } from "@/lib/whatsapp";
import { Button, IconButton } from "../ds/Button";
import { Chips, MonthPicker, TextArea, TextField } from "../ds/Fields";

const STORAGE_KEY = "csl_enquiry";
const STAYS = ["1", "3", "6", "12"] as const;
const UNSURE = "__unsure";

interface OpenOptions {
  residence?: string;
  room?: string;
  /** cta_location of the button that opened the drawer. */
  source: string;
}

const EnquiryContext = createContext<{ open: (o: OpenOptions) => void }>({
  open: () => {},
});

export const useEnquiry = () => useContext(EnquiryContext);

interface FormState {
  fields: EnquiryFields;
  set: (patch: Partial<EnquiryFields>) => void;
  nameError: boolean;
  setNameError: (v: boolean) => void;
  unsure: boolean;
  setUnsure: (v: boolean) => void;
  source: string;
}

const FormContext = createContext<FormState | null>(null);

function readStored(): EnquiryFields {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? { ...EMPTY_ENQUIRY, ...JSON.parse(raw) } : EMPTY_ENQUIRY;
  } catch {
    return EMPTY_ENQUIRY;
  }
}

/** Localised template pieces for the message builder. */
export function useEnquiryCopy(): EnquiryCopy {
  const t = useTranslations("site.enquiry.message");
  const locale = useLocale();
  return useMemo(() => {
    const month = new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "id-ID", {
      month: "long",
      year: "numeric",
    });
    return {
      greeting: (name) => t("greeting", { name }),
      greetingNoName: t("greetingNoName"),
      interested: (what) => t("interested", { what }),
      roomAt: (room, residence) => t("roomAt", { room, residence }),
      moveIn: (m) => t("moveIn", { month: m }),
      stay: (n) => t("stay", { months: n }),
      guests: (n) => t("guests", { count: n }),
      closing: t("closing"),
      formatMonth: (v) => {
        const [y, m] = v.split("-").map(Number);
        return y && m ? month.format(new Date(y, m - 1, 1)) : v;
      },
    };
  }, [t, locale]);
}

export function EnquiryProvider({ children }: { children: ReactNode }) {
  const t = useTranslations("site.enquiry");
  const [isOpen, setIsOpen] = useState(false);
  const [source, setSource] = useState("unknown");
  const [fields, setFields] = useState<EnquiryFields>(EMPTY_ENQUIRY);
  const [nameError, setNameError] = useState(false);
  const [unsure, setUnsure] = useState(false);

  useEffect(() => setFields(readStored()), []);
  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(fields));
    } catch {
      // Private mode: the drawer still works, it just won't remember.
    }
  }, [fields]);

  const open = useCallback(({ residence, room, source: from }: OpenOptions) => {
    setFields((f) => ({
      ...f,
      ...(residence !== undefined ? { residence, room: room ?? "" } : {}),
      ...(room !== undefined ? { room } : {}),
    }));
    setSource(from);
    setNameError(false);
    setIsOpen(true);
    track("enquiry_drawer_open", {
      cta_location: from,
      property: residence,
      room,
      page: window.location.pathname,
    });
  }, []);

  const set = useCallback(
    (patch: Partial<EnquiryFields>) => setFields((f) => ({ ...f, ...patch })),
    [],
  );

  const ctx = useMemo(() => ({ open }), [open]);
  const form = useMemo<FormState>(
    () => ({ fields, set, nameError, setNameError, unsure, setUnsure, source }),
    [fields, set, nameError, unsure, source],
  );

  return (
    <EnquiryContext.Provider value={ctx}>
      <FormContext.Provider value={form}>
        {children}
        <Dialog.Root open={isOpen} onOpenChange={setIsOpen}>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-[60] bg-ds-ink/50 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
            <Dialog.Content
              className={cn(
                "ds fixed z-[61] flex flex-col bg-ds-ivory text-ds-ink shadow-2xl outline-none",
                "inset-x-0 bottom-0 h-[90vh] rounded-t-[28px] border-t border-ih-line data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom",
                "sm:inset-x-auto sm:top-0 sm:right-0 sm:h-full sm:w-[440px] sm:rounded-none sm:rounded-l-[28px] sm:border-t-0 sm:border-l sm:data-[state=closed]:slide-out-to-right sm:data-[state=open]:slide-in-from-right",
                "data-[state=closed]:animate-out data-[state=closed]:duration-300 data-[state=open]:animate-in data-[state=open]:duration-500",
              )}
            >
              <div className="flex items-start justify-between gap-4 border-b border-ih-line px-6 pt-7 pb-5">
                <div>
                  <Dialog.Title className="ds-h3">{t("title")}</Dialog.Title>
                  <Dialog.Description className="ds-small mt-1.5 text-ds-stone">
                    {t("subtitle")}
                  </Dialog.Description>
                </div>
                <Dialog.Close asChild>
                  <IconButton
                    icon="close"
                    label={t("close")}
                    className="-mr-1"
                  />
                </Dialog.Close>
              </div>

              <EnquiryForm variant="drawer" />
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </FormContext.Provider>
    </EnquiryContext.Provider>
  );
}

/**
 * The enquiry fields, live preview and send buttons. Used inside the drawer
 * and inline on /contact (redesign/21); both share the provider's state.
 */
export function EnquiryForm({
  variant = "inline",
  source: inlineSource,
}: {
  variant?: "drawer" | "inline";
  /** cta_location for the inline form (the drawer uses its opener's). */
  source?: string;
}) {
  const t = useTranslations("site.enquiry");
  const copy = useEnquiryCopy();
  const { data: kosts } = useKosts();
  const state = useContext(FormContext);
  if (!state) throw new Error("EnquiryForm needs EnquiryProvider");
  const { fields, set, nameError, setNameError, unsure, setUnsure } = state;
  const source =
    variant === "drawer" ? state.source : (inlineSource ?? "inline");
  const idp = variant === "drawer" ? "enq" : "enqi";
  const property = kosts.find((k) => k.name === fields.residence);
  const rooms = (property?.roomTypes ?? []).filter((r) => r.totalCount > 0);
  const message = buildEnquiryMessage(fields, copy);
  const [showPreview, setShowPreview] = useState(false);

  function send() {
    if (!fields.name.trim()) {
      setNameError(true);
      document.getElementById(`${idp}-name`)?.focus();
      return;
    }
    openWhatsApp(message, {
      ctaLocation: `${variant}:${source}`,
      property: fields.residence || undefined,
      room: fields.room || undefined,
    });
  }

  const inline = variant === "inline";

  return (
    <>
      <div
        className={cn(
          "space-y-5",
          variant === "drawer" && "flex-1 overflow-y-auto px-6 py-6",
        )}
      >
        {/* Inline (contact) pairs the two 44px controls to halve the height. */}
        <div className={cn("grid gap-5", inline && "sm:grid-cols-2")}>
          <TextField
            id={`${idp}-name`}
            label={t("name")}
            icon="person"
            autoComplete="name"
            required
            maxLength={80}
            value={fields.name}
            error={nameError ? t("nameRequired") : undefined}
            onChange={(e) => {
              set({ name: e.target.value });
              if (e.target.value.trim()) setNameError(false);
            }}
          />
          <MonthPicker
            id={`${idp}-month`}
            label={t("moveIn")}
            value={fields.moveIn}
            onChange={(moveIn) => set({ moveIn })}
            placeholder={t("pickMonth")}
          />
        </div>

        {kosts.length > 0 ? (
          <Chips
            label={t("residence")}
            value={fields.residence || (unsure ? UNSURE : "")}
            onChange={(v) => {
              setUnsure(v === UNSURE);
              set({ residence: v === UNSURE ? "" : v, room: "" });
            }}
            options={[
              ...kosts.map((k) => ({ value: k.name, label: k.name })),
              { value: UNSURE, label: t("notSure") },
            ]}
          />
        ) : null}

        {rooms.length > 0 ? (
          <Chips
            label={t("room")}
            value={fields.room}
            onChange={(room) => set({ room })}
            options={rooms.map((r) => ({ value: r.name, label: r.name }))}
          />
        ) : null}

        <div className="flex flex-wrap gap-x-8 gap-y-5">
          <Chips
            label={t("stay")}
            value={fields.stay}
            onChange={(stay) => set({ stay })}
            options={STAYS.map((s) => ({
              value: s,
              label: t(`stayOption.${s}`),
            }))}
          />
          <Chips
            label={t("occupants")}
            value={fields.occupants}
            onChange={(occupants) => set({ occupants })}
            options={["1", "2"].map((n) => ({ value: n, label: n }))}
          />
        </div>

        <TextArea
          id={`${idp}-notes`}
          label={t("notes")}
          maxLength={200}
          rows={2}
          value={fields.notes}
          onChange={(e) => set({ notes: e.target.value })}
        />

        {inline ? null : <MessagePreview message={message} />}
      </div>

      <div
        className={cn(
          variant === "drawer"
            ? "border-t border-ih-line px-6 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
            : "mt-6",
        )}
      >
        <Button variant="whatsapp" full onClick={send}>
          {t("continue")}
        </Button>
        <div
          className={cn(
            "mt-3 flex flex-wrap items-center gap-x-6 gap-y-2",
            inline ? "justify-between" : "justify-center",
          )}
        >
          {inline ? (
            <button
              type="button"
              aria-expanded={showPreview}
              aria-controls={`${idp}-preview`}
              onClick={() => setShowPreview((v) => !v)}
              className="ds-small group inline-flex items-center gap-1 font-medium text-ds-ink"
            >
              <span className="underline decoration-ds-ink/30 underline-offset-4 group-hover:decoration-ds-ink">
                {t("preview")}
              </span>
              <Icon
                name="expand_more"
                size={18}
                weight={300}
                className={cn(
                  "transition-transform",
                  showPreview && "rotate-180",
                )}
              />
            </button>
          ) : null}
          <button
            type="button"
            onClick={() =>
              openWhatsApp(copy.greetingNoName, {
                ctaLocation: `${variant}_hi:${source}`,
              })
            }
            className="ds-small text-ds-stone underline-offset-4 hover:text-ds-ink hover:underline"
          >
            {t("justHi")}
          </button>
        </div>
        {inline ? (
          <div id={`${idp}-preview`} hidden={!showPreview} className="mt-4">
            <MessagePreview message={message} className="bg-white" />
          </div>
        ) : null}
      </div>
    </>
  );
}

function MessagePreview({
  message,
  className,
}: {
  message: string;
  className?: string;
}) {
  const t = useTranslations("site.enquiry");
  return (
    <div
      className={cn(
        "rounded-[20px] border border-ih-line bg-ih-gray p-4",
        className,
      )}
    >
      <p className="font-ih-sans text-[13px] font-medium text-ih-muted">
        {t("preview")}
      </p>
      <p
        aria-live="polite"
        className="mt-2 whitespace-pre-line font-ds-sans text-sm leading-relaxed text-ds-ink"
      >
        {message}
      </p>
    </div>
  );
}
