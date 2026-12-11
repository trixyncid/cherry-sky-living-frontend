"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { BrandMark } from "@/components/shared/BrandMark";
import { Icon } from "@/components/shared/Icon";
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { AdminNotifications } from "@/features/admin/components/admin-notifications";
import { useAdminShell } from "@/features/admin/components/admin-shell-context";
import { AdminSignOutDialog } from "@/features/admin/components/admin-sign-out-dialog";
import {
  adminNavGroups,
  createActionsFor,
} from "@/features/admin/constants/nav-items";
import { activeNavHref } from "@/features/admin/lib/nav-state";
import { Avatar } from "@/features/admin/operations/ops-kit";
import { useIsClient } from "@/features/admin/overview/use-is-client";
import { Link, usePathname, useRouter } from "@/i18n/routing";
import { signOutClient } from "@/lib/auth/sign-out-client";
import { cn } from "@/lib/utils";

const iconBtn =
  "relative flex size-10 shrink-0 items-center justify-center rounded-full text-fg-2 transition-colors hover:bg-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";
const menuItem =
  "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-fg transition-colors hover:bg-hover focus-visible:bg-hover focus-visible:outline-none";

/**
 * Admin top bar (white): where you are on the left, quick create and
 * account controls on the right. Navigation lives in AdminSidebar (desktop)
 * and AdminMobileNav (phones).
 */
export function AdminTopNav() {
  const t = useTranslations("admin");
  const tm = useTranslations("admin.mobile");
  const pathname = usePathname();
  const router = useRouter();
  const { user, access } = useAdminShell();
  const createActions = createActionsFor(access);
  const [createOpen, setCreateOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const current = activeNavHref(pathname);
  const group = adminNavGroups.find((g) =>
    g.items.some((i) => i.href === current),
  );
  const page = group?.items.find((i) => i.href === current);
  const onProfile = pathname.startsWith("/admin/profile");
  // Radix ids differ between server and client; build menus after mount.
  const isClient = useIsClient();
  const firstName = user.name.split(" ")[0] || user.name;

  async function confirmSignOut() {
    setSigningOut(true);
    try {
      await signOutClient();
      setSignOutOpen(false);
      router.push("/admin/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  const createButton = (
    <button
      type="button"
      className="mr-1 hidden h-10 items-center gap-1.5 rounded-full border border-line-strong bg-white pl-3.5 pr-4 text-sm font-medium text-fg transition-colors hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg lg:inline-flex"
    >
      <Icon name="add" size={18} />
      {tm("create")}
    </button>
  );
  // Initials + first name: says whose session this is at a glance.
  const accountButton = (
    <button
      type="button"
      aria-label={user.name}
      className="ml-1 flex h-10 items-center gap-2 rounded-full border border-line bg-white p-0.5 transition-colors hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg xl:pr-3"
    >
      <Avatar name={user.name} muted className="size-8 text-xs" />
      <span className="hidden max-w-[8rem] truncate text-sm font-medium text-fg xl:block">
        {firstName}
      </span>
      <Icon
        name="expand_more"
        size={18}
        className="hidden text-fg-muted xl:block"
      />
    </button>
  );

  return (
    <header className="relative z-30 shrink-0 border-b border-line bg-panel/95 backdrop-blur-md">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
        {/* Phones: brand (the sidebar carries it on desktop). */}
        <Link
          href="/admin"
          className="flex min-w-0 items-center gap-2.5 lg:hidden"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-ink">
            <BrandMark tone="onDark" className="size-6" />
          </span>
          <span className="truncate text-[15px] font-semibold tracking-tight text-fg">
            {t("brand.name")}
          </span>
        </Link>

        {/* Desktop: section › page for orientation. */}
        <nav
          aria-label="Breadcrumb"
          className="hidden min-w-0 items-center gap-2 text-sm lg:flex"
        >
          {onProfile ? (
            <span className="font-medium text-fg">
              {t("pages.profile.title")}
            </span>
          ) : page ? (
            <ol className="flex min-w-0 items-center gap-2">
              {group && group.labelKey !== "nav.groups.main" ? (
                <li className="flex shrink-0 items-center gap-2 text-fg-muted">
                  {t(group.labelKey)}
                  <Icon
                    name="chevron_right"
                    size={16}
                    className="text-fg-faint"
                  />
                </li>
              ) : null}
              <li className="min-w-0 truncate">
                {pathname === page.href ? (
                  <span aria-current="page" className="font-medium text-fg">
                    {t(page.labelKey)}
                  </span>
                ) : (
                  // On add/edit pages the page shows its own trail; this links back.
                  <Link
                    href={page.href}
                    className="font-medium text-fg hover:underline"
                  >
                    {t(page.labelKey)}
                  </Link>
                )}
              </li>
            </ol>
          ) : null}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Outline, so each page's own primary button stays the main action. */}
          {createActions.length === 0 ? null : isClient ? (
            <Popover open={createOpen} onOpenChange={setCreateOpen}>
              <PopoverTrigger asChild>{createButton}</PopoverTrigger>
              <PopoverContent
                align="end"
                className="w-64 rounded-[20px] border-line bg-white p-1.5 shadow-xl"
              >
                <p className="px-3 pb-1 pt-2 text-xs font-medium uppercase tracking-[0.12em] text-fg-muted">
                  {tm("createTitle")}
                </p>
                {createActions.map((a) => (
                  <Link
                    key={a.key}
                    href={a.href}
                    onClick={() => setCreateOpen(false)}
                    className={menuItem}
                  >
                    <Icon name={a.icon} size={18} className="text-fg-muted" />
                    {tm(`actions.${a.key}`)}
                  </Link>
                ))}
              </PopoverContent>
            </Popover>
          ) : (
            createButton
          )}

          <div className="hidden sm:block">
            <LanguageSwitcher variant="pill" isSolid />
          </div>

          <AdminNotifications className={iconBtn} />

          {isClient ? (
            <Popover open={profileOpen} onOpenChange={setProfileOpen}>
              <PopoverTrigger asChild>{accountButton}</PopoverTrigger>
              <PopoverContent
                align="end"
                className="w-64 rounded-[20px] border-line bg-white p-1.5 shadow-xl"
              >
                <div className="flex items-center gap-3 border-b border-line px-3 pb-3 pt-2">
                  <Avatar name={user.name} muted className="size-9 text-xs" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-fg">
                      {user.name}
                    </span>
                    <span className="block truncate text-xs text-fg-muted">
                      {user.email}
                    </span>
                  </span>
                </div>
                <div className="pt-1.5">
                  <Link
                    href="/admin/profile"
                    onClick={() => setProfileOpen(false)}
                    className={menuItem}
                  >
                    <Icon name="person" size={18} className="text-fg-muted" />
                    {t("pages.profile.title")}
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      setSignOutOpen(true);
                    }}
                    className={cn(menuItem, "text-danger hover:bg-danger-soft")}
                  >
                    <Icon name="logout" size={18} />
                    {t("nav.signOut")}
                  </button>
                </div>
              </PopoverContent>
            </Popover>
          ) : (
            accountButton
          )}
        </div>
      </div>

      <AdminSignOutDialog
        open={signOutOpen}
        onOpenChange={setSignOutOpen}
        onConfirm={confirmSignOut}
        pending={signingOut}
      />
    </header>
  );
}
