"use client";

import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ds/Button";
import {
  AdminLoginShell,
  LoginField,
  PasswordToggle,
} from "@/features/admin/login/admin-login-shell";
import { Link, useRouter } from "@/i18n/routing";
import { ApiError } from "@/lib/api/errors";
import { setAccountPassword } from "@/lib/api/public/account";
import { authClient } from "@/lib/auth/client";
import { toast } from "@/lib/toast";

/** Opened from the emailed link: choose a password, then sign straight in. */
export function TenantSetPasswordForm() {
  const t = useTranslations("tenant.account");
  const tl = useTranslations("tenant.login");
  const router = useRouter();
  const token = useSearchParams().get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<"expired" | "conflict" | "failed" | null>(
    token ? null : "expired",
  );

  const tooShort = password.length > 0 && password.length < 8;
  const mismatch = confirm.length > 0 && confirm !== password;

  async function submit() {
    if (password.length < 8 || password !== confirm) return;
    setError(null);
    setPending(true);
    try {
      const { phoneNumber } = await setAccountPassword({ token, password });
      const signedIn = phoneNumber
        ? await authClient.signIn.phoneNumber({ phoneNumber, password })
        : null;
      if (signedIn && !signedIn.error) {
        toast.success(t("saved"));
        router.refresh();
        router.push("/tenant");
      } else {
        toast.success(t("savedSignIn"));
        router.push("/tenant/login");
      }
    } catch (err) {
      const status = err instanceof ApiError ? err.status : 0;
      setError(
        status === 404 ? "expired" : status === 409 ? "conflict" : "failed",
      );
    } finally {
      setPending(false);
    }
  }

  const toggle = (
    <PasswordToggle
      visible={show}
      onToggle={() => setShow((v) => !v)}
      showLabel={tl("showPassword")}
      hideLabel={tl("hidePassword")}
    />
  );

  return (
    <AdminLoginShell
      portal="tenant"
      title={t("setTitle")}
      subtitle={t("setSubtitle")}
    >
      {error === "expired" ? (
        <div className="space-y-4">
          <p
            role="alert"
            className="rounded-lg border border-danger/20 bg-danger-soft px-4 py-3 text-sm text-danger"
          >
            {t("expired")}
          </p>
          <Link
            href="/tenant/activate"
            className="block text-center text-sm font-semibold text-brand underline-offset-2 hover:underline"
          >
            {t("requestNew")}
          </Link>
        </div>
      ) : (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <LoginField
            id="set-password"
            label={t("passwordLabel")}
            icon="lock"
            type={show ? "text" : "password"}
            autoComplete="new-password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            trailing={toggle}
          />
          {tooShort ? (
            <p className="-mt-2 text-xs text-danger">{t("tooShort")}</p>
          ) : null}
          <LoginField
            id="set-password-confirm"
            label={t("confirmLabel")}
            icon="lock"
            type={show ? "text" : "password"}
            autoComplete="new-password"
            required
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
          {mismatch ? (
            <p className="-mt-2 text-xs text-danger">{t("mismatch")}</p>
          ) : null}
          {error ? (
            <p
              role="alert"
              className="rounded-lg border border-danger/20 bg-danger-soft px-4 py-3 text-sm text-danger"
            >
              {t(error === "conflict" ? "conflict" : "failed")}
            </p>
          ) : null}
          <Button
            type="submit"
            full
            disabled={pending || password.length < 8 || password !== confirm}
          >
            {pending ? t("saving") : t("save")}
          </Button>
        </form>
      )}
    </AdminLoginShell>
  );
}
