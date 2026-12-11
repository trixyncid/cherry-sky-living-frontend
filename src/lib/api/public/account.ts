import { apiFetch } from "@/lib/api/client";

export type AccountLookup =
  | { status: "needs_email" }
  | { status: "has_email"; email: string };

/** Is this phone a tenant, and has the account a confirmed email yet? */
export function lookupAccount(phone: string) {
  return apiFetch<AccountLookup>("/public/account/lookup", {
    method: "POST",
    body: { phone },
  });
}

/** Emails a one-time link: activation (first time) or password reset. */
export function sendAccountLink(input: {
  phone: string;
  email?: string;
  locale: string;
}) {
  return apiFetch<{ kind: "claim" | "reset"; sentTo: string }>(
    "/public/account/send-link",
    { method: "POST", body: input },
  );
}

export function setAccountPassword(input: { token: string; password: string }) {
  return apiFetch<{ phoneNumber: string | null }>(
    "/public/account/set-password",
    { method: "POST", body: input },
  );
}
