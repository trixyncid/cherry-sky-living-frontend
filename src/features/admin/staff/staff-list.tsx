"use client";

import { useLocale, useTranslations } from "next-intl";
import { useCallback, useMemo, useState } from "react";
import { Icon } from "@/components/shared/Icon";
import { AdminAlert } from "@/features/admin/components/admin-alert";
import { AdminSelect } from "@/features/admin/components/admin-field";
import { AdminPageHeader } from "@/features/admin/components/admin-page-header";
import { AdminPagination } from "@/features/admin/components/admin-pagination";
import { useAdminShell } from "@/features/admin/components/admin-shell-context";
import { AdminToolbar } from "@/features/admin/components/admin-toolbar";
import { adminPageIcons } from "@/features/admin/constants/nav-items";
import { getStaffUserSortValue } from "@/features/admin/crud/admin-table-sort";
import { useClientTable } from "@/features/admin/crud/use-client-table";
import { useStaffUsers } from "@/features/admin/hooks/use-admin-queries";
import {
  EmptyPanel,
  panel,
  SkeletonCards,
} from "@/features/admin/inventory/inventory-kit";
import { getErrorMessage } from "@/features/admin/lib/errors";
import { formatDate } from "@/features/admin/lib/format";
import { Avatar, StatusDot } from "@/features/admin/operations/ops-kit";
import { RolePermissionsPanel } from "@/features/admin/staff/role-permissions-panel";
import { Link } from "@/i18n/routing";
import type { StaffUser } from "@/lib/types/admin";
import { UserRole } from "@/lib/types/auth";
import { cn } from "@/lib/utils";

const BASE = "/admin/staff";

const ROLES = ["superadmin", "admin", "finance"] as const;

const ROLE_ICON = {
  superadmin: "shield_person",
  admin: "badge",
  finance: "payments",
} as const;

export function StaffList() {
  const t = useTranslations("admin.crud");
  const tp = useTranslations("admin.pages.staff");
  const tt = useTranslations("admin.toolbar");
  const to = useTranslations("admin.pages.operations");
  const locale = useLocale();
  const { user: currentUser } = useAdminShell();
  const isSuperadmin = currentUser.role === UserRole.SUPERADMIN;
  const [search, setSearch] = useState("");
  const { data = [], isLoading, error } = useStaffUsers(search || undefined);

  // Role first, then name, so a page never splits a role group out of order.
  const getSortValue = useCallback(
    (item: StaffUser, key: string) =>
      key === "group"
        ? `${ROLES.indexOf(item.role)} ${item.name.toLocaleLowerCase()}`
        : getStaffUserSortValue(item, key),
    [],
  );

  const [roleFilter, setRoleFilter] = useState<"" | StaffUser["role"]>("");
  const [activeFilter, setActiveFilter] = useState<"" | "active" | "inactive">(
    "",
  );
  const visible = useMemo(
    () =>
      data.filter(
        (u) =>
          (!roleFilter || u.role === roleFilter) &&
          (!activeFilter || u.isActive === (activeFilter === "active")),
      ),
    [data, roleFilter, activeFilter],
  );
  // One source for every count on the page: what the search + filters show.
  const countOf = (role: StaffUser["role"]) =>
    visible.filter((u) => u.role === role).length;

  const { page, setPage, pageData, total, pageSize, setPageSize } =
    useClientTable(visible, getSortValue, { defaultSortKey: "group" });

  return (
    <>
      <AdminPageHeader
        title={tp("title")}
        description={tp("description")}
        primaryAction={
          isSuperadmin
            ? {
                label: t("addStaff"),
                href: `${BASE}/new`,
                icon: "add",
              }
            : undefined
        }
      />

      <div className="mb-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex flex-col gap-4">
          <AdminToolbar
            className="mb-0"
            search={{
              value: search,
              onChange: (v) => {
                setSearch(v);
                setPage(1);
              },
              placeholder: tp("searchPlaceholder"),
            }}
            filters={[
              {
                key: "role",
                label: tt("role"),
                active: roleFilter !== "",
                chip: roleFilter ? tp(`roles.${roleFilter}`) : undefined,
                onClear: () => setRoleFilter(""),
                width: "w-40",
                control: (
                  <AdminSelect
                    value={roleFilter}
                    onChange={(e) =>
                      setRoleFilter(e.target.value as typeof roleFilter)
                    }
                  >
                    <option value="">{tt("all")}</option>
                    <option value="superadmin">{tp("roles.superadmin")}</option>
                    <option value="admin">{tp("roles.admin")}</option>
                    <option value="finance">{tp("roles.finance")}</option>
                  </AdminSelect>
                ),
              },
              {
                key: "active",
                label: tt("status"),
                active: activeFilter !== "",
                chip: activeFilter === "active" ? tt("active") : tt("inactive"),
                onClear: () => setActiveFilter(""),
                width: "w-40",
                control: (
                  <AdminSelect
                    value={activeFilter}
                    onChange={(e) =>
                      setActiveFilter(e.target.value as typeof activeFilter)
                    }
                  >
                    <option value="">{tt("all")}</option>
                    <option value="active">{tt("active")}</option>
                    <option value="inactive">{tt("inactive")}</option>
                  </AdminSelect>
                ),
              },
            ]}
            resultCount={isLoading ? undefined : visible.length}
          />

          {error && (
            <AdminAlert message={getErrorMessage(error, t("loadFailed"))} />
          )}

          {isLoading ? (
            <SkeletonCards count={2} className="sm:grid-cols-2" />
          ) : visible.length === 0 ? (
            <EmptyPanel icon={adminPageIcons.staff} title={tp("empty")} />
          ) : (
            ROLES.map((role) => {
              const members = pageData.filter((u) => u.role === role);
              if (members.length === 0) return null;
              return (
                <section key={role}>
                  <h2 className="mb-3 flex items-center gap-2 text-[15px] font-medium text-fg">
                    <Icon
                      name={ROLE_ICON[role]}
                      size={18}
                      className="text-brand"
                    />
                    {tp(`roles.${role}`)}
                    <span className="rounded-full bg-white px-2 py-0.5 text-sm font-normal text-fg-muted">
                      {countOf(role)}
                    </span>
                  </h2>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {members.map((user) => {
                      const isSelf = user.id === currentUser.id;
                      return (
                        <article
                          key={user.id}
                          className={cn(
                            panel,
                            "flex flex-col gap-4 p-5",
                            isSelf && "ring-2 ring-brand-line",
                          )}
                        >
                          <div className="flex items-start gap-3">
                            <div className="relative">
                              <Avatar
                                name={user.name}
                                seed={user.id}
                                muted={!user.isActive}
                                className="size-12 text-base"
                              />
                              <span className="absolute bottom-0 right-0">
                                <StatusDot active={user.isActive} />
                              </span>
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="flex items-center gap-2 truncate text-[15px] font-medium text-fg">
                                <span className="truncate">{user.name}</span>
                                {isSelf ? (
                                  <span className="shrink-0 rounded-full bg-brand-soft px-2 py-0.5 text-xs font-semibold text-brand">
                                    {tp("you")}
                                  </span>
                                ) : null}
                              </p>
                              <p className="truncate text-sm text-fg-muted">
                                {user.email}
                              </p>
                              <p className="mt-1 text-xs text-fg-muted">
                                {user.isActive
                                  ? tp("statusActive")
                                  : tp("statusInactive")}{" "}
                                ·{" "}
                                {to("joined", {
                                  date: formatDate(user.createdAt, locale),
                                })}
                              </p>
                            </div>
                          </div>
                          {isSuperadmin ? (
                            <Link
                              href={`${BASE}/${user.id}/edit`}
                              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-md border border-line bg-white px-4 text-sm font-medium text-fg hover:border-brand-line hover:text-brand"
                            >
                              <Icon name="edit" size={16} />
                              {tp("manage")}
                            </Link>
                          ) : null}
                        </article>
                      );
                    })}
                  </div>
                </section>
              );
            })
          )}
          {!isLoading && total > pageSize ? (
            <div className={cn(panel, "overflow-hidden")}>
              <AdminPagination
                page={page}
                pageSize={pageSize}
                total={total}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
              />
            </div>
          ) : null}
        </div>

        {/* Who can do what */}
        <aside className="h-fit rounded-lg bg-ink p-5 text-white">
          <p className="text-sm text-white/70">{to("rolesGuide")}</p>
          <ul className="mt-3 space-y-3">
            {ROLES.map((role) => (
              <li
                key={role}
                className="rounded-2xl border border-white/10 bg-white/[0.06] p-4"
              >
                <p className="flex items-center gap-2 font-medium">
                  <Icon name={ROLE_ICON[role]} size={18} />
                  {tp(`roles.${role}`)}
                  <span className="ml-auto text-sm tabular-nums text-white/70">
                    {countOf(role)}
                  </span>
                </p>
                <p className="mt-1.5 text-sm text-white/75">
                  {to(`roleCan.${role}`)}
                </p>
              </li>
            ))}
          </ul>
          {!isSuperadmin ? (
            <p className="mt-3 text-xs text-white/60">{to("superadminOnly")}</p>
          ) : null}
        </aside>
      </div>

      {isSuperadmin ? <RolePermissionsPanel /> : null}
    </>
  );
}
