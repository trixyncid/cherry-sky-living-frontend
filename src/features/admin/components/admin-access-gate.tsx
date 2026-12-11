"use client";

import { useTranslations } from "next-intl";
import { Icon } from "@/components/shared/Icon";
import { useAdminShell } from "@/features/admin/components/admin-shell-context";
import { adminNavItems, canOpen } from "@/features/admin/constants/nav-items";
import { EmptyPanel } from "@/features/admin/inventory/inventory-kit";
import { activeNavHref } from "@/features/admin/lib/nav-state";
import { Link, usePathname } from "@/i18n/routing";

/** Shows "no access" instead of a page the staff member's role can't open. */
export function AdminAccessGate({ children }: { children: React.ReactNode }) {
  const t = useTranslations("admin");
  const pathname = usePathname();
  const { access } = useAdminShell();
  const href = activeNavHref(pathname);
  const item = adminNavItems.find((i) => i.href === href);
  if (!item || canOpen(item.key, access)) return children;

  const allowed = adminNavItems.filter((i) => canOpen(i.key, access));
  return (
    <EmptyPanel
      icon="lock"
      title={t("access.noAccessTitle")}
      hint={t("access.noAccessHint")}
      action={
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          {allowed.map((i) => (
            <Link
              key={i.key}
              href={i.href}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line-strong bg-panel px-3.5 text-sm font-medium text-fg transition-colors hover:bg-hover"
            >
              <Icon name={i.icon} size={17} />
              {t(i.labelKey)}
            </Link>
          ))}
        </div>
      }
    />
  );
}
