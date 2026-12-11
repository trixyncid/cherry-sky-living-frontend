import { TenantActivateForm } from "@/features/tenant/account/tenant-activate-form";
import { requireGuest } from "@/lib/auth/guards";

export default async function TenantActivatePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  await requireGuest((await params).locale);
  return <TenantActivateForm />;
}
