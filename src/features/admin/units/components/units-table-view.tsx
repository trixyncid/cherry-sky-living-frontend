"use client";

import { useLocale, useTranslations } from "next-intl";
import { useCallback } from "react";
import { Icon } from "@/components/shared/Icon";
import { AdminPagination } from "@/features/admin/components/admin-pagination";
import { AdminTableShell } from "@/features/admin/components/admin-table-shell";
import { UnitStatusBadge } from "@/features/admin/components/status-badge";
import {
  AdminCrudTable,
  AdminCrudTableCell,
  AdminCrudTableRow,
} from "@/features/admin/crud/admin-crud-table";
import { getUnitSortValue } from "@/features/admin/crud/admin-table-sort";
import { useClientTable } from "@/features/admin/crud/use-client-table";
import type { AdminLookups } from "@/features/admin/hooks/use-admin-lookups";
import {
  resolveUnitPropertyName,
  resolveUnitTypeNameForUnit,
} from "@/features/admin/lib/entity-display";
import { formatDate } from "@/features/admin/lib/format";
import { UnitRowActions } from "@/features/admin/units/components/unit-row-actions";
import { Link } from "@/i18n/routing";
import { contactSummary } from "@/lib/phone";
import type { Lease, Unit } from "@/lib/types/admin";

interface UnitsTableViewProps {
  units: Unit[];
  lookups: AdminLookups;
  isLoading: boolean;
  onDelete: (unit: Unit) => void;
  /** Current lease, else the next one booked for the room. */
  leaseFor: (unit: Unit) => Lease | null;
  deleteDisabled?: boolean;
  emptyMessage?: string;
  suggestedLeaseStartDate?: string;
}

/** "Rio Amanda" or "Rio Amanda · from Jan 1, 2027" when not started yet. */
function TenantCell({ lease }: { lease: Lease | null }) {
  const tp = useTranslations("admin.pages.units");
  const locale = useLocale();
  if (!lease) return <span className="text-fg-faint">—</span>;
  const name = lease.user?.name || contactSummary(lease.user) || "—";
  const upcoming =
    lease.startDate.slice(0, 10) > new Date().toISOString().slice(0, 10);
  return (
    <span className="block min-w-0">
      <span className="block truncate text-fg">{name}</span>
      {upcoming ? (
        <span className="block truncate text-xs text-fg-muted">
          {tp("tenantFrom", { date: formatDate(lease.startDate, locale) })}
        </span>
      ) : null}
    </span>
  );
}

export function UnitsTableView({
  units,
  lookups,
  isLoading,
  onDelete,
  leaseFor,
  deleteDisabled,
  emptyMessage,
  suggestedLeaseStartDate,
}: UnitsTableViewProps) {
  const t = useTranslations("admin.crud");

  const getSortValue = useCallback(
    (item: Unit, key: string) => getUnitSortValue(item, key, lookups),
    [lookups],
  );

  const {
    page,
    setPage,
    pageData,
    total,
    pageSize,
    setPageSize,
    sortKey,
    sortDir,
    onSort,
  } = useClientTable(units, getSortValue, {
    defaultSortKey: "name",
    pageSize: 25,
  });
  // Capacity is usually set on the room type; show the column only if used.
  const showCapacity = units.some((u) => u.maxOccupancy != null);

  return (
    <AdminTableShell
      footer={
        !isLoading && total > 0 ? (
          <AdminPagination
            page={page}
            pageSize={pageSize}
            total={total}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        ) : undefined
      }
    >
      {isLoading ? (
        <p className="p-8 text-center text-sm text-fg-muted">{t("loading")}</p>
      ) : units.length === 0 ? (
        <p className="p-8 text-center text-sm text-fg-muted">
          {emptyMessage ?? t("empty")}
        </p>
      ) : (
        <>
          {/* Phones: one tappable row per room. */}
          <ul className="divide-y divide-line md:hidden">
            {pageData.map((unit) => (
              <li key={unit.id} className="flex items-center gap-3 px-4 py-3">
                <Link
                  href={`/admin/units/${unit.id}/edit`}
                  className="flex min-w-0 flex-1 items-center gap-3"
                >
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="font-medium text-fg">{unit.name}</span>
                      <UnitStatusBadge status={unit.status} />
                    </span>
                    <span className="block truncate text-xs text-fg-muted">
                      {resolveUnitTypeNameForUnit(unit, lookups)} ·{" "}
                      {resolveUnitPropertyName(unit, lookups)}
                    </span>
                    <span className="mt-0.5 block text-sm">
                      <TenantCell lease={leaseFor(unit)} />
                    </span>
                  </span>
                  <Icon
                    name="chevron_right"
                    size={20}
                    className="shrink-0 text-fg-faint"
                  />
                </Link>
              </li>
            ))}
          </ul>

          <div className="hidden md:block">
            <AdminCrudTable
              columns={[
                { key: "name", label: t("unit") },
                { key: "property", label: t("property") },
                ...(showCapacity
                  ? [{ key: "maxOccupancy", label: t("maxOccupancy") }]
                  : []),
                { key: "tenant", label: t("tenant") },
                { key: "status", label: t("status") },
                {
                  key: "actions",
                  label: t("actions"),
                  align: "right" as const,
                },
              ]}
              sortKey={sortKey}
              sortDirection={sortDir}
              onSort={onSort}
            >
              {pageData.map((unit) => (
                <AdminCrudTableRow key={unit.id}>
                  <AdminCrudTableCell>
                    <span className="block font-semibold text-fg">
                      {unit.name}
                    </span>
                    <span className="block text-xs text-fg-muted">
                      {resolveUnitTypeNameForUnit(unit, lookups)}
                    </span>
                  </AdminCrudTableCell>
                  <AdminCrudTableCell className="text-fg-2">
                    {resolveUnitPropertyName(unit, lookups)}
                  </AdminCrudTableCell>
                  {showCapacity ? (
                    <AdminCrudTableCell>
                      {unit.maxOccupancy ?? "—"}
                    </AdminCrudTableCell>
                  ) : null}
                  <AdminCrudTableCell>
                    <TenantCell lease={leaseFor(unit)} />
                  </AdminCrudTableCell>
                  <AdminCrudTableCell>
                    <UnitStatusBadge status={unit.status} />
                  </AdminCrudTableCell>
                  <AdminCrudTableCell align="right">
                    <UnitRowActions
                      unit={unit}
                      lease={leaseFor(unit)}
                      onDelete={() => onDelete(unit)}
                      disabled={deleteDisabled}
                      suggestedLeaseStartDate={suggestedLeaseStartDate}
                    />
                  </AdminCrudTableCell>
                </AdminCrudTableRow>
              ))}
            </AdminCrudTable>
          </div>
        </>
      )}
    </AdminTableShell>
  );
}
