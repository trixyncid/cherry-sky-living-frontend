"use client";

import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { chipClass } from "@/components/ds/Fields";
import { AdminAlert } from "@/features/admin/components/admin-alert";
import {
  AdminDateRangePicker,
  AdminSelect,
} from "@/features/admin/components/admin-field";
import { AdminPageHeader } from "@/features/admin/components/admin-page-header";
import {
  AdminToolbar,
  usePropertyToolbarFilter,
} from "@/features/admin/components/admin-toolbar";
import { AdminDeleteDialog } from "@/features/admin/crud/admin-delete-dialog";
import { useDeleteDialog } from "@/features/admin/crud/use-delete-dialog";
import { useAdminLookups } from "@/features/admin/hooks/use-admin-lookups";
import { useAdminPropertyFilter } from "@/features/admin/hooks/use-admin-property-filter";
import {
  useLeases,
  useUnitMutations,
  useUnits,
  useVacantUnits,
} from "@/features/admin/hooks/use-admin-queries";
import {
  resolveUnitTenantLabel,
  resolveUnitTypeNameForUnit,
} from "@/features/admin/lib/entity-display";
import { getErrorMessage } from "@/features/admin/lib/errors";
import { formatDate } from "@/features/admin/lib/format";
import {
  showApiError,
  showApiSuccess,
} from "@/features/admin/lib/show-api-error";
import type { AvailabilityRange } from "@/features/admin/units/components/units-availability-filter";
import { UnitsTableView } from "@/features/admin/units/components/units-table-view";
import type { Lease, Unit } from "@/lib/types/admin";

type StatusTab = "" | "vacant" | "occupied";

const BASE = "/admin/units";

export function UnitsList() {
  const t = useTranslations("admin.crud");
  const tp = useTranslations("admin.pages.units");
  const tAvail = useTranslations("admin.pages.units.availability");
  const locale = useLocale();

  // Shared admin-wide filter; ?propertyId=… links open that building.
  const { propertyId: propertyFilter, setPropertyId: setPropertyFilter } =
    useAdminPropertyFilter();
  const [search, setSearch] = useState("");
  const searchParams = useSearchParams();
  const [statusFilter, setStatusFilter] = useState<StatusTab>(() => {
    const s = searchParams.get("status");
    return s === "vacant" || s === "occupied" ? s : "";
  });
  // ?unitTypeId=… comes from "View rooms" on a room type card.
  const [unitTypeFilter, setUnitTypeFilter] = useState(
    () => searchParams.get("unitTypeId") ?? "",
  );
  const [draftStartDate, setDraftStartDate] = useState("");
  const [draftEndDate, setDraftEndDate] = useState("");
  const [activeRange, setActiveRange] = useState<AvailabilityRange | null>(
    null,
  );
  const [dateError, setDateError] = useState<string | null>(null);

  const allUnitsQuery = useUnits(propertyFilter || undefined);
  const vacantUnitsQuery = useVacantUnits(
    {
      startDate: activeRange?.startDate ?? "",
      endDate: activeRange?.endDate ?? "",
      propertyId: propertyFilter || undefined,
    },
    !!activeRange,
  );

  const isAvailabilityMode = !!activeRange;
  const {
    data = [],
    isLoading,
    error,
    isFetching,
  } = isAvailabilityMode ? vacantUnitsQuery : allUnitsQuery;

  const mutations = useUnitMutations();
  const deleteDialog = useDeleteDialog<Unit>();
  const lookups = useAdminLookups();

  // Tenant per room: the lease covering today, else the next one booked.
  const { data: leases = [] } = useLeases(
    propertyFilter ? { propertyId: propertyFilter } : undefined,
  );
  const leaseByUnit = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const map = new Map<string, Lease>();
    const sorted = [...leases].sort((a, b) =>
      a.startDate.localeCompare(b.startDate),
    );
    for (const l of sorted) {
      const end = (l.endDate ?? "").slice(0, 10);
      if (end && end < today) continue;
      const current = map.get(l.unitId);
      const covers = l.startDate.slice(0, 10) <= today;
      if (!current || (covers && current.startDate.slice(0, 10) > today))
        map.set(l.unitId, l);
    }
    return map;
  }, [leases]);

  const typeOptions = useMemo(() => {
    const m = new Map<string, string>();
    for (const u of data)
      m.set(u.unitTypeId, resolveUnitTypeNameForUnit(u, lookups));
    return [...m.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [data, lookups]);

  const scoped = useMemo(() => {
    const q = search.trim().toLowerCase();
    const byType = unitTypeFilter
      ? data.filter((u) => u.unitTypeId === unitTypeFilter)
      : data;
    if (!q) return byType;
    return byType.filter((unit) => {
      const tenant =
        leaseByUnit.get(unit.id)?.user?.name ?? resolveUnitTenantLabel(unit);
      return (
        unit.name.toLowerCase().includes(q) ||
        resolveUnitTypeNameForUnit(unit, lookups).toLowerCase().includes(q) ||
        (unit.property?.name ?? "").toLowerCase().includes(q) ||
        tenant.toLowerCase().includes(q)
      );
    });
  }, [data, search, lookups, unitTypeFilter, leaseByUnit]);

  const counts = useMemo(
    () => ({
      "": scoped.length,
      vacant: scoped.filter((u) => u.status === "vacant").length,
      occupied: scoped.filter((u) => u.status !== "vacant").length,
    }),
    [scoped],
  );

  const filtered = useMemo(
    () =>
      statusFilter
        ? scoped.filter((unit) =>
            statusFilter === "vacant"
              ? unit.status === "vacant"
              : unit.status !== "vacant",
          )
        : scoped,
    [scoped, statusFilter],
  );

  /** Applies as soon as both dates are picked — no separate "Search" step. */
  function handleRangeChange({ from, to }: { from: string; to: string }) {
    setDraftStartDate(from);
    setDraftEndDate(to);
    if (!from && !to) {
      setActiveRange(null);
      setDateError(null);
      return;
    }
    if (!from || !to) return;
    if (from >= to) {
      setDateError(tAvail("invalidDateRange"));
      return;
    }
    setDateError(null);
    setActiveRange({ startDate: from, endDate: to });
  }

  function handleClearAvailability() {
    setDraftStartDate("");
    setDraftEndDate("");
    setActiveRange(null);
    setDateError(null);
  }

  async function confirmDelete() {
    if (!deleteDialog.item) return;
    try {
      await mutations.remove.mutateAsync(deleteDialog.item.id);
      showApiSuccess(t("deleted"));
      deleteDialog.close();
    } catch (err) {
      showApiError(err, t("deleteFailed"));
    }
  }

  const pending = mutations.remove.isPending;
  const tt = useTranslations("admin.toolbar");
  const propertyToolbar = usePropertyToolbarFilter(
    propertyFilter,
    setPropertyFilter,
  );
  const emptyMessage = isAvailabilityMode ? tAvail("empty") : t("empty");

  return (
    <>
      <AdminPageHeader
        title={tp("title")}
        description={tp("description")}
        primaryAction={{
          label: t("addUnit"),
          href: `${BASE}/new`,
          icon: "add",
        }}
      />

      <AdminToolbar
        search={{
          value: search,
          onChange: setSearch,
          placeholder: t("searchUnits"),
        }}
        filters={[
          propertyToolbar,
          {
            key: "unitType",
            label: t("unitType"),
            active: Boolean(unitTypeFilter),
            chip: typeOptions.find(([id]) => id === unitTypeFilter)?.[1],
            onClear: () => setUnitTypeFilter(""),
            control: (
              <AdminSelect
                aria-label={t("unitType")}
                value={unitTypeFilter}
                onChange={(e) => setUnitTypeFilter(e.target.value)}
              >
                <option value="">{tp("allTypes")}</option>
                {typeOptions.map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </AdminSelect>
            ),
          },
          {
            key: "availability",
            label: tt("vacantBetween"),
            active: Boolean(activeRange),
            chip: activeRange
              ? `${formatDate(activeRange.startDate, locale)} – ${formatDate(activeRange.endDate, locale)}`
              : undefined,
            onClear: handleClearAvailability,
            width: "w-64",
            control: (
              <AdminDateRangePicker
                from={draftStartDate}
                to={draftEndDate}
                onChange={handleRangeChange}
                placeholder={tAvail("dateRangePlaceholder")}
              />
            ),
          },
        ]}
        resultCount={isLoading || isFetching ? undefined : filtered.length}
      />

      {dateError ? (
        <p className="-mt-2 mb-4 text-sm text-danger">{dateError}</p>
      ) : null}

      {error && (
        <div className="mb-4">
          <AdminAlert message={getErrorMessage(error, t("loadFailed"))} />
        </div>
      )}

      {/* Status as chips with live counts: the one empty room is one tap away. */}
      <fieldset className="mb-3 flex flex-wrap gap-2">
        <legend className="sr-only">{tp("statusFilter.label")}</legend>
        {(["", "vacant", "occupied"] as const).map((key) => (
          <button
            key={key || "all"}
            type="button"
            aria-pressed={statusFilter === key}
            onClick={() => setStatusFilter(key)}
            className={chipClass(statusFilter === key)}
          >
            {tp(`statusChip.${key || "all"}`)}
            <span className="ml-1.5 tabular-nums opacity-70">
              {counts[key]}
            </span>
          </button>
        ))}
      </fieldset>

      <UnitsTableView
        units={filtered}
        leaseFor={(unit) =>
          leaseByUnit.get(unit.id) ?? unit.activeLease ?? null
        }
        lookups={lookups}
        isLoading={isLoading}
        onDelete={(unit) => deleteDialog.openDelete(unit)}
        deleteDisabled={pending}
        emptyMessage={emptyMessage}
        suggestedLeaseStartDate={activeRange?.startDate}
      />

      <AdminDeleteDialog
        open={deleteDialog.open}
        onOpenChange={(open) => !open && deleteDialog.close()}
        itemName={deleteDialog.item?.name ?? ""}
        onConfirm={confirmDelete}
        pending={pending}
      />
    </>
  );
}
