"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { LogoPill } from "@/components/home/HomeChrome";
import { Icon } from "@/components/shared/Icon";
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher";
import { ProfileAvatarPlaceholder } from "@/components/shared/profile-avatar-placeholder";
import { SignOutDialog } from "@/components/shared/sign-out-dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useIsClient } from "@/features/admin/overview/use-is-client";
import { useTenantShell } from "@/features/tenant/components/tenant-shell-context";
import { tenantNavItems } from "@/features/tenant/constants/nav-items";
import { Link, usePathname, useRouter } from "@/i18n/routing";
import { signOutClient } from "@/lib/auth/sign-out-client";
import { contactSummary } from "@/lib/phone";
import { cn } from "@/lib/utils";

function activeHref(pathname: string): string {
  const match = tenantNavItems
    .filter((item) =>
      item.href === "/tenant"
        ? pathname === "/tenant"
        : pathname === item.href || pathname.startsWith(`${item.href}/`),
    )
    .sort((a, b) => b.href.length - a.href.length)[0];
  return match?.href ?? "/tenant";
}

/**
 * Tenant top bar — same language as the admin portal: brand, pill tabs,
 * language + account. On phones the tabs drop into a swipeable row under
 * the bar (no drawer to open).
 */
export function TenantTopNav() {
  const t = useTranslations("tenant");
  const tc = useTranslations("common");
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useTenantShell();
  const current = activeHref(pathname);
  const isClient = useIsClient();
  const [accountOpen, setAccountOpen] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function confirmSignOut() {
    setSigningOut(true);
    try {
      await signOutClient();
      setSignOutOpen(false);
      router.push("/tenant/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  const tabs = tenantNavItems.map((item) => {
    const active = current === item.href;
    return (
      <Link
        key={item.key}
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "rounded-full px-4 py-1.5 font-ih-sans text-[14px] transition-colors",
          active ? "bg-ds-ink text-white" : "text-ds-ink hover:bg-white",
        )}
      >
        {t(item.labelKey)}
      </Link>
    );
  });

  const accountButton = (
    <button
      type="button"
      aria-label={user.name}
      className="flex h-[44px] items-center gap-2.5 rounded-full border border-ih-line bg-white p-1 text-left transition-colors hover:bg-ih-gray lg:pr-4"
    >
      <ProfileAvatarPlaceholder
        className="size-9 rounded-full"
        iconSize={20}
        label={user.name}
      />
      <span className="hidden max-w-40 truncate font-ih-sans text-[14px] font-medium lg:block">
        {user.name}
      </span>
    </button>
  );

  // Same bar as the public site header (HomeHeader): logo pill, grey
  // pill-track tabs, then language + account as 44px pills.
  return (
    <header className="shrink-0 border-b border-ih-line bg-white text-ds-ink">
      <div className="mx-auto flex h-[72px] w-full max-w-[1200px] items-center gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          href="/tenant"
          aria-label={tc("brand.name")}
          className="flex min-w-0 shrink-0 items-center gap-3"
        >
          <LogoPill />
          <span className="hidden font-ih-sans text-[13px] text-ih-muted sm:block">
            {t("portalName")}
          </span>
        </Link>

        <nav
          aria-label={t("nav.group")}
          className="mx-auto hidden items-center gap-1 rounded-full bg-ih-gray p-1 lg:flex"
        >
          {tabs}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-2">
          <LanguageSwitcher variant="pill" isSolid />
          {/* Radix ids come from tree position; render the popover only on
              the client so they can't mismatch on hydration. */}
          {!isClient ? (
            accountButton
          ) : (
            <Popover open={accountOpen} onOpenChange={setAccountOpen}>
              <PopoverTrigger asChild>{accountButton}</PopoverTrigger>
              <PopoverContent
                align="end"
                className="w-64 rounded-[20px] border border-ih-line bg-white p-2 font-ih-sans"
              >
                <div className="px-3 py-2">
                  <p className="truncate text-[15px] font-semibold text-fg">
                    {user.name}
                  </p>
                  <p className="truncate text-sm text-fg-muted">
                    {contactSummary(user)}
                  </p>
                </div>
                <Link
                  href="/tenant/profile"
                  onClick={() => setAccountOpen(false)}
                  className="flex items-center gap-3 rounded-full px-3 py-2.5 text-[14px] text-fg hover:bg-ih-gray"
                >
                  <Icon name="person" size={18} />
                  {t("nav.profile")}
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setAccountOpen(false);
                    setSignOutOpen(true);
                  }}
                  className="flex w-full items-center gap-3 rounded-full px-3 py-2.5 text-[14px] text-danger hover:bg-danger-soft"
                >
                  <Icon name="logout" size={18} />
                  {t("nav.signOut")}
                </button>
              </PopoverContent>
            </Popover>
          )}
        </div>
      </div>

      <SignOutDialog
        namespace="tenant.signOutDialog"
        open={signOutOpen}
        onOpenChange={setSignOutOpen}
        onConfirm={confirmSignOut}
        pending={signingOut}
      />
    </header>
  );
}
