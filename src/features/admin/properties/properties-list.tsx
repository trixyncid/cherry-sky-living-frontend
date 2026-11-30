"use client";

import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { Icon } from "@/components/shared/Icon";
import { AdminAlert } from "@/features/admin/components/admin-alert";
import { AdminPageHeader } from "@/features/admin/components/admin-page-header";
import { AdminToolbar } from "@/features/admin/components/admin-toolbar";
import { adminPageIcons } from "@/features/admin/constants/nav-items";
import { AdminDeleteDialog } from "@/features/admin/crud/admin-delete-dialog";
import { useDeleteDialog } from "@/features/admin/crud/use-delete-dialog";
import {
  useProperties,
  usePropertyMutations,
  useUnits,
} from "@/features/admin/hooks/use-admin-queries";
import {
  EmptyPanel,
  firstPhoto,
  IconAction,
  monthlyOf,
  Photo,
  type PropertyWithInventory,
  panel,
  rupiah,
  SkeletonCards,
  VacancyMeter,
} from "@/features/admin/inventory/inventory-kit";
import { getErrorMessage } from "@/features/admin/lib/errors";
import {
  showApiError,
  showApiSuccess,
} from "@/features/admin/lib/show-api-error";
import { KpiCard } from "@/features/admin/overview/dashboard-widgets";
import { Link } from "@/i18n/routing";
import { isUnitOccupied, type Property } from "@/lib/types/admin";
import { cn } from "@/lib/utils";

const BASE = "/admin/properties";

type PropertyStats = {
  total: number;
  occupied: number;
  vacant: number;
  typeCount: number;
  fromMonthly: number | null;
  rentRoll: number;
  potential: number;
};

/**
 * Properties — a photo-led portfolio. Each building gets a showcase card
 * with live occupancy, rent roll and quick jumps into its rooms and room
 * types; a dark band on top sums up the whole portfolio.
 */
export function PropertiesList() {
  const t = useTranslations("admin.crud");
  const tp = useTranslations("admin.pages.properties");
  const ti = useTranslations("admin.pages.inventory");
  const { data = [], isLoading, error } = useProperties();
  const { data: units = [] } = useUnits();
  const mutations = usePropertyMutations();
  const deleteDialog = useDeleteDialog<Property>();
  const [search, setSearch] = useState("");

  const properties = data as PropertyWithInventory[];

  const stats = useMemo(() => {
    const map = new Map<string, PropertyStats>();
    for (const p of properties) {
      const monthlyByType = new Map(
        (p.unitTypes ?? []).map((ut) => [ut.id, monthlyOf(ut.pricings)]),
      );
      const own = units.filter((u) => u.propertyId === p.id);
      const occupied = own.filter((u) => isUnitOccupied(u.status));
      const priceOf = (unitTypeId: string) =>
        monthlyByType.get(unitTypeId) ?? 0;
      const monthlies = [...monthlyByType.values()].filter(
        (v): v is number => v !== null,
      );
      map.set(p.id, {
        total: own.length || (p._count?.units ?? 0),
        occupied: occupied.length,
        vacant: own.length - occupied.length,
        typeCount: p.unitTypes?.length ?? p._count?.unitTypes ?? 0,
        fromMonthly: monthlies.length ? Math.min(...monthlies) : null,
        rentRoll: occupied.reduce((s, u) => s + priceOf(u.unitTypeId), 0),
        potential: own.reduce((s, u) => s + priceOf(u.unitTypeId), 0),
      });
    }
    return map;
  }, [properties, units]);

  const totals = useMemo(() => {
    let total = 0;
    let occupied = 0;
    let rentRoll = 0;
    let potential = 0;
    for (const s of stats.values()) {
      total += s.total;
      occupied += s.occupied;
      rentRoll += s.rentRoll;
      potential += s.potential;
    }
    return { total, occupied, rentRoll, potential };
  }, [stats]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = [...properties].sort((a, b) => a.name.localeCompare(b.name));
    if (!q) return list;
    return list.filter((p) =>
      [p.name, p.address, p.city].join(" ").toLowerCase().includes(q),
    );
  }, [properties, search]);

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
  const occupancy =
    totals.total > 0 ? Math.round((totals.occupied / totals.total) * 100) : 0;

  return (
    <>
      <AdminPageHeader
        title={tp("title")}
        description={tp("description")}
        primaryAction={{
          label: t("addProperty"),
          href: `${BASE}/new`,
          icon: "add",
        }}
        className="mb-5"
      />

      {/* Portfolio: same light KPI cards as the dashboard. */}
      <div className="mb-5 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <KpiCard
          icon={adminPageIcons.units}
          label={ti("occupancy")}
          value={`${occupancy}%`}
          loading={isLoading}
          note={ti("roomsVacantShort", {
            vacant: totals.total - totals.occupied,
            total: totals.total,
          })}
        />
        <KpiCard
          icon={adminPageIcons.properties}
          label={ti("properties")}
          value={String(properties.length)}
          loading={isLoading}
          note={ti("roomsTotal", { count: totals.total })}
        />
        <KpiCard
          icon={adminPageIcons.bookkeeping}
          label={ti("rentRoll")}
          value={rupiah(totals.rentRoll)}
          loading={isLoading}
          note={ti("rentRollHint")}
        />
        <KpiCard
          icon="trending_up"
          label={ti("potential")}
          value={rupiah(totals.potential)}
          loading={isLoading}
          note={ti("potentialHint", {
            gap: rupiah(Math.max(0, totals.potential - totals.rentRoll)),
          })}
        />
      </div>

      {/* Search earns its space only once there are several buildings. */}
      {properties.length > 4 ? (
        <AdminToolbar
          search={{
            value: search,
            onChange: setSearch,
            placeholder: t("searchProperties"),
          }}
          resultCount={isLoading ? undefined : filtered.length}
        />
      ) : null}

      {error ? (
        <div className="mb-4">
          <AdminAlert message={getErrorMessage(error, t("loadFailed"))} />
        </div>
      ) : null}

      {isLoading ? (
        <SkeletonCards count={2} className="lg:grid-cols-2" />
      ) : properties.length === 0 ? (
        <EmptyPanel
          icon="add_home"
          title={ti("addProperty")}
          hint={ti("addPropertyHint")}
          action={
            <Link
              href={`${BASE}/new`}
              className="admin-btn-primary inline-flex h-10 items-center gap-2 rounded-full px-5 text-sm font-medium"
            >
              <Icon name="add" size={18} />
              {t("addProperty")}
            </Link>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyPanel icon="search_off" title={t("empty")} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {filtered.map((property) => (
            <PropertyCard
              key={property.id}
              property={property}
              stats={stats.get(property.id)}
              onDelete={() => deleteDialog.openDelete(property)}
              deleteDisabled={pending}
            />
          ))}
        </div>
      )}

      <AdminDeleteDialog
        open={deleteDialog.open}
        onOpenChange={(open) => !open && deleteDialog.close()}
        itemName={deleteDialog.item?.name ?? ""}
        onConfirm={confirmDelete}
        pending={pending}
        requireTypedName
        consequence={
          deleteDialog.item
            ? tp("deleteConsequence", {
                units: stats.get(deleteDialog.item.id)?.total ?? 0,
                types: stats.get(deleteDialog.item.id)?.typeCount ?? 0,
              })
            : undefined
        }
      />
    </>
  );
}

function PropertyCard({
  property,
  stats,
  onDelete,
  deleteDisabled,
}: {
  property: PropertyWithInventory;
  stats?: PropertyStats;
  onDelete: () => void;
  deleteDisabled: boolean;
}) {
  const t = useTranslations("admin.crud");
  const ti = useTranslations("admin.pages.inventory");
  const photo = firstPhoto(property.propertyAttachments);
  const s = stats ?? {
    total: 0,
    occupied: 0,
    vacant: 0,
    typeCount: 0,
    fromMonthly: null,
    rentRoll: 0,
    potential: 0,
  };
  const scoped = `?propertyId=${encodeURIComponent(property.id)}`;
  const pct = s.total > 0 ? Math.round((s.occupied / s.total) * 100) : 0;

  return (
    <article className={cn(panel, "group flex flex-col overflow-hidden")}>
      <div className="relative">
        <Photo
          src={photo}
          alt={property.name}
          fallbackLabel={ti("noPhoto")}
          className="aspect-[2/1] w-full transition-transform duration-700 group-hover:scale-[1.02]"
        />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgb(20_24_43/0.85),rgb(20_24_43/0.1)_55%,transparent)]" />
        {property.city ? (
          <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-xs font-medium text-fg">
            {property.city}
          </span>
        ) : null}
        <div className="absolute inset-x-5 bottom-4 text-white">
          <h3 className="text-2xl">{property.name}</h3>
          {property.address ? (
            <p className="mt-0.5 flex items-center gap-1.5 truncate text-sm text-white/80">
              <Icon name="location_on" size={15} />
              {property.address}
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-5 p-5">
        <div>
          <div className="mb-2 flex items-baseline justify-between gap-3 text-sm">
            <span className="text-fg-2">
              {s.vacant > 0
                ? ti("roomsVacant", { vacant: s.vacant, total: s.total })
                : ti("allLet", { total: s.total })}
            </span>
            <span className="tabular-nums text-fg">
              {pct}%{" "}
              <span className="text-fg-muted">
                {ti("occupancy").toLowerCase()}
              </span>
            </span>
          </div>
          <VacancyMeter vacant={s.vacant} total={s.total} />
        </div>

        <dl className="grid grid-cols-3 gap-4 border-t border-line pt-4">
          <div className="min-w-0">
            <dt className="text-xs text-fg-muted">{ti("roomTypes")}</dt>
            <dd className="mt-0.5 text-[17px] tabular-nums text-fg">
              {s.typeCount}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-xs text-fg-muted">{ti("rentRoll")}</dt>
            <dd className="mt-0.5 truncate text-[17px] tabular-nums text-fg">
              {rupiah(s.rentRoll)}
            </dd>
            {s.potential > s.rentRoll ? (
              <dd className="truncate text-xs text-fg-muted">
                {ti("ofPotential", { amount: rupiah(s.potential) })}
              </dd>
            ) : null}
          </div>
          <div className="min-w-0">
            <dt className="text-xs text-fg-muted">{ti("fromLabel")}</dt>
            <dd className="mt-0.5 truncate text-[17px] tabular-nums text-fg">
              {s.fromMonthly !== null ? rupiah(s.fromMonthly) : "—"}
            </dd>
          </div>
        </dl>

        <div className="mt-auto flex items-center gap-2">
          <Link
            href={`/admin/units${scoped}`}
            className="admin-btn-primary inline-flex h-10 items-center gap-2 rounded-full px-5 text-sm font-medium"
          >
            {ti("rooms")}
            <span className="tabular-nums opacity-70">{s.total}</span>
          </Link>
          <Link
            href={`/admin/unit-types${scoped}`}
            className="inline-flex h-10 items-center gap-2 rounded-full border border-line-strong bg-white px-5 text-sm font-medium text-fg transition-colors hover:bg-hover"
          >
            {ti("roomTypes")}
          </Link>
          <div className="ml-auto flex gap-1">
            <IconAction
              icon="edit"
              label={t("editTitle")}
              href={`${BASE}/${property.id}/edit`}
            />
            <IconAction
              icon="delete"
              tone="danger"
              label={t("deleteConfirm")}
              onClick={onDelete}
              disabled={deleteDisabled}
            />
          </div>
        </div>
      </div>
    </article>
  );
}
