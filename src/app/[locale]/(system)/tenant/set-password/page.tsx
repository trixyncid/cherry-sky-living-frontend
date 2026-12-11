import { Suspense } from "react";
import { TenantSetPasswordForm } from "@/features/tenant/account/tenant-set-password-form";

// No guest guard: someone signed in on this device may still open a reset link.
export default function TenantSetPasswordPage() {
  return (
    <Suspense>
      <TenantSetPasswordForm />
    </Suspense>
  );
}
