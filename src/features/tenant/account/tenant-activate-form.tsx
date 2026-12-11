"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Button } from "@/components/ds/Button";
import { CountryPhoneInput } from "@/components/shared/country-phone-input";
import { Icon } from "@/components/shared/Icon";
import {
  AdminLoginShell,
  LoginField,
} from "@/features/admin/login/admin-login-shell";
import { Link } from "@/i18n/routing";
import { ApiError } from "@/lib/api/errors";
import {
  type AccountLookup,
  lookupAccount,
  sendAccountLink,
} from "@/lib/api/public/account";
import { normalizePhone } from "@/lib/phone";

type Step =
  | { name: "phone" }
  | { name: "email"; lookup: AccountLookup }
  | { name: "sent"; sentTo: string };

const RESEND_SECONDS = 60;

/**
 * Tenant account access without a password: phone → (first time) email →
 * emailed link → set password. Also the "forgot password" path once the
 * account has a confirmed email.
 */
export function TenantActivateForm() {
  const t = useTranslations("tenant.account");
  const locale = useLocale();
  const [step, setStep] = useState<Step>({ name: "phone" });
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return;
    const id = setTimeout(() => setWait((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);

  function errorText(err: unknown): string {
    const status = err instanceof ApiError ? err.status : 0;
    if (status === 404) return t("notFound");
    if (status === 409) return t("emailTaken");
    if (status === 429) return t("tooSoon");
    if (status === 422) return t("invalid");
    return t("failed");
  }

  async function run(action: () => Promise<void>) {
    setError(null);
    setPending(true);
    try {
      await action();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setPending(false);
    }
  }

  const normalized = normalizePhone(phone);

  const checkPhone = () =>
    run(async () => {
      if (!normalized) throw new ApiError("BAD_REQUEST", "", 422);
      const lookup = await lookupAccount(normalized);
      setStep({ name: "email", lookup });
    });

  const send = () =>
    run(async () => {
      if (!normalized) return;
      const needsEmail =
        step.name === "email" && step.lookup.status === "needs_email";
      const res = await sendAccountLink({
        phone: normalized,
        locale,
        ...(needsEmail ? { email: email.trim() } : {}),
      });
      setStep({ name: "sent", sentTo: res.sentTo });
      setWait(RESEND_SECONDS);
    });

  const errorBox = error ? (
    <p
      role="alert"
      className="rounded-lg border border-danger/20 bg-danger-soft px-4 py-3 text-sm text-danger"
    >
      {error}
    </p>
  ) : null;

  return (
    <AdminLoginShell
      portal="tenant"
      title={step.name === "sent" ? t("sentTitle") : t("activateTitle")}
      subtitle={
        step.name === "sent" ? t("sentSubtitle") : t("activateSubtitle")
      }
    >
      {step.name === "phone" ? (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void checkPhone();
          }}
        >
          <div>
            <label
              htmlFor="activate-phone"
              className="mb-2 block font-ih-sans text-[13px] font-medium text-fg"
            >
              {t("phoneLabel")}
            </label>
            <CountryPhoneInput
              id="activate-phone"
              autoComplete="tel"
              required
              value={phone}
              onChange={setPhone}
            />
          </div>
          {errorBox}
          <Button type="submit" full disabled={pending || !phone}>
            {pending ? t("checking") : t("next")}
          </Button>
        </form>
      ) : step.name === "email" ? (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
        >
          <p className="flex items-center gap-2 text-sm text-fg-2">
            <Icon name="smartphone" size={18} className="text-brand" />
            {phone}
            <button
              type="button"
              className="ml-auto font-semibold text-brand underline-offset-2 hover:underline"
              onClick={() => {
                setError(null);
                setStep({ name: "phone" });
              }}
            >
              {t("changePhone")}
            </button>
          </p>
          {step.lookup.status === "needs_email" ? (
            <>
              <p className="text-sm leading-relaxed text-fg-2">
                {t("needsEmailHint")}
              </p>
              <LoginField
                id="activate-email"
                label={t("emailLabel")}
                icon="mail"
                type="email"
                autoComplete="email"
                inputMode="email"
                placeholder={t("emailPlaceholder")}
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </>
          ) : (
            <p className="text-sm leading-relaxed text-fg-2">
              {t("hasEmailHint", { email: step.lookup.email })}
            </p>
          )}
          {errorBox}
          <Button type="submit" full disabled={pending}>
            {pending ? t("sending") : t("send")}
          </Button>
        </form>
      ) : (
        <div className="space-y-4">
          <p className="flex items-start gap-2.5 rounded-2xl bg-success-soft px-4 py-3.5 text-sm text-fg-2">
            <Icon
              name="mark_email_read"
              size={20}
              className="mt-0.5 shrink-0 text-success"
            />
            {t("sentBody", { email: step.sentTo })}
          </p>
          {errorBox}
          <Button
            type="button"
            variant="secondary"
            full
            disabled={pending || wait > 0}
            onClick={() => void send()}
          >
            {wait > 0 ? t("resendIn", { seconds: wait }) : t("resend")}
          </Button>
        </div>
      )}
      <p className="mt-5 text-center text-sm">
        <Link
          href="/tenant/login"
          className="font-semibold text-brand underline-offset-2 hover:underline"
        >
          {t("backToLogin")}
        </Link>
      </p>
    </AdminLoginShell>
  );
}
