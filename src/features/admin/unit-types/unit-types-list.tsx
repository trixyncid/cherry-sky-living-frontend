"use client";

import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { Icon } from "@/components/shared/Icon";
import { AdminAlert } from "@/features/admin/components/admin-alert";
import { AdminSelect } from "@/features/admin/components/admin-field";
import { AdminPageHeader } from "@/features/admin/components/admin-page-header";
import {
  AdminToolbar,
  usePropertyToolbarFilter,
} from "@/features/admin/components/admin-toolbar";
import { adminPageIcons } from "@/features/admin/constants/nav-items";
import { AdminDeleteDialog } from "@/features/admin/crud/admin-delete-dialog";
import { useDeleteDialog } from "@/features/admin/crud/use-delete-dialog";
import { useAdminLookups } from "@/features/admin/hooks/use-admin-lookups";
import { useAdminPropertyFilter } from "@/features/admin/hooks/use-admin-property-filter";
import {
  useUnitTypeMutations,
  useUnitTypes,
} from "@/features/admin/hooks/use-admin-queries";
import {
  dailyOf,
  EmptyPanel,
  firstPhoto,
  IconAction,
  monthlyOf,
  Photo,
  panel,
  rupiah,
  SkeletonCards,
  type UnitTypeWithInventory,
  VacancyMeter,
} from "@/features/admin/inventory/inventory-kit";
import { countUnitTypeAttachments } from "@/features/admin/lib/attachments";
import { resolveUnitTypePropertyName } from "@/features/admin/lib/entity-display";
import { getErrorMessage } from "@/features/admin/lib/errors";
import {
  showApiError,
  showApiSuccess,
} from "@/features/admin/lib/show-api-error";
import { Segmented } from "@/features/admin/overview/dashboard-widgets";
import { Link } from "@/i18n/routing";
import { isUnitOccupied, type UnitType } from "@/lib/types/admin";
import { cn } from "@/lib/utils";

const BASE = "/admin/unit-types";

type Row = {
  type: UnitTypeWithInventory;
  property: string;
  total: number;
  vacant: number;
  monthly: number | null;
  daily: number | null;
  perSqm: number | null;
  photo?: string;
};

/**
 * Room types — a product-style catalog: each type is a photo card with
 * size, live vacancy and its rate. "Compare" lines every type up side by
 * side (price per m² included) to sanity-check the pricing ladder.
 */
export function UnitTypesList() {
  const t = useTranslations("admin.crud");
  const tp = useTranslations("admin.pages.unitTypes");
  const ti = useTranslations("admin.pages.inventory");
  const { propertyId, setPropertyId, ready } = useAdminPropertyFilter();
  const isAll = ready && propertyId === "";
  const isScoped = ready && propertyId !== "";
  const [search, setSearch] = useState("");
  const [view, setView] = useState<"catalog" | "compare">("catalog");
  const [vacancy, setVacancy] = useState<"" | "vacant" | "full">("");
  const tt = useTranslations("admin.toolbar");
  const {
    data = [],
    isLoading,
    isFetching,
    error,
  } = useUnitTypes(propertyId || undefined, ready);
  const mutations = useUnitTypeMutations();
  const deleteDialog = useDeleteDialog<UnitType>();
  const lookups = useAdminLookups();

  const rows = useMemo<Row[]>(() => {
    const q = search.trim().toLowerCase();
    return (data as UnitTypeWithInventory[])
      .filter(
        (row) =>
          !q ||
          [row.name, row.description ?? "", row.property?.name ?? ""]
            .join(" ")
            .toLowerCase()
            .includes(q),
      )
      .map((type) => {
        const units = type.units ?? [];
        const total = units.length || type._count?.units || 0;
        const vacant = units.filter((u) => !isUnitOccupied(u.status)).length;
        const monthly = monthlyOf(type.pricings);
        return {
          type,
          property: resolveUnitTypePropertyName(type, lookups),
          total,
          vacant,
          monthly,
          daily: dailyOf(type.pricings),
          perSqm:
            monthly !== null && type.size
              ? Math.round(monthly / type.size)
              : null,
          photo: firstPhoto(type.unitTypeAttachments),
        };
      })
      .sort(
        (a, b) =>
          a.property.localeCompare(b.property) ||
          (a.monthly ?? Number.MAX_SAFE_INTEGER) -
            (b.monthly ?? Number.MAX_SAFE_INTEGER) ||
          a.type.name.localeCompare(b.type.name),
      )
      .filter((r) =>
        vacancy === "vacant"
          ? r.vacant > 0
          : vacancy === "full"
            ? r.total > 0 && r.vacant === 0
            : true,
      );
  }, [data, search, lookups, vacancy]);

  const groups = useMemo(() => {
    const map = new Map<string, Row[]>();
    for (const r of rows) {
      const list = map.get(r.property);
      if (list) list.push(r);
      else map.set(r.property, [r]);
    }
    return [...map.entries()];
  }, [rows]);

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
  const propertyToolbar = usePropertyToolbarFilter(propertyId, setPropertyId, {
    allLabel: tp("allPropertiesInventory"),
  });
  const showLoading = !ready || isLoading || (isFetching && data.length === 0);
  const createHref = isScoped
    ? `${BASE}/new?propertyId=${encodeURIComponent(propertyId)}`
    : `${BASE}/new`;
  const maxMonthly = Math.max(1, ...rows.map((r) => r.monthly ?? 0));

  return (
    <>
      <AdminPageHeader
        title={tp("title")}
        description={tp("description")}
        primaryAction={{
          label: t("addUnitType"),
          href: createHref,
          icon: "add",
        }}
      />

      <AdminToolbar
        search={{
          value: search,
          onChange: setSearch,
          placeholder: t("searchUnitTypes"),
        }}
        filters={[
          propertyToolbar,
          {
            key: "vacancy",
            label: tt("availability"),
            active: vacancy !== "",
            chip: vacancy === "vacant" ? tt("hasVacancy") : tt("full"),
            onClear: () => setVacancy(""),
            width: "w-44",
            control: (
              <AdminSelect
                value={vacancy}
                onChange={(e) => setVacancy(e.target.value as typeof vacancy)}
              >
                <option value="">{tt("any")}</option>
                <option value="vacant">{tt("hasVacancy")}</option>
                <option value="full">{tt("full")}</option>
              </AdminSelect>
            ),
          },
        ]}
        trailing={
          <Segmented
            label={ti("view")}
            value={view}
            onChange={setView}
            options={[
              { id: "catalog", label: ti("catalog") },
              { id: "compare", label: ti("compare") },
            ]}
          />
        }
        resultCount={showLoading ? undefined : rows.length}
      />

      {error ? (
        <div className="mb-4">
          <AdminAlert message={getErrorMessage(error, t("loadFailed"))} />
        </div>
      ) : null}

      {showLoading ? (
        <SkeletonCards count={3} className="sm:grid-cols-2 xl:grid-cols-3" />
      ) : rows.length === 0 ? (
        <EmptyPanel
          icon={adminPageIcons.unitTypes}
          title={isAll ? tp("emptyInventory") : tp("emptyScoped")}
          action={
            <Link
              href={createHref}
              className="admin-btn-primary mt-2 inline-flex h-10 items-center gap-2 rounded-full px-5 text-sm font-medium"
            >
              <Icon name="add" size={18} />
              {t("add")}
            </Link>
          }
        />
      ) : view === "catalog" ? (
        <div className="space-y-8">
          {groups.map(([property, list]) => (
            <section key={property}>
              {isAll || groups.length > 1 ? (
                <h3 className="mb-3 flex items-center gap-2 text-lg font-medium text-fg">
                  <Icon
                    name={adminPageIcons.properties}
                    size={20}
                    className="text-fg-muted"
                  />
                  {property}
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-sm font-normal text-fg-muted">
                    {ti("typesCount", { count: list.length })}
                  </span>
                </h3>
              ) : null}
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {list.map((row) => (
                  <TypeCard
                    key={row.type.id}
                    row={row}
                    onDelete={() => deleteDialog.openDelete(row.type)}
                    deleteDisabled={pending}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <section className={cn(panel, "overflow-hidden")}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[52rem] text-left">
              <thead className="bg-subtle text-[13px] text-fg-muted">
                <tr>
                  <th scope="col" className="px-5 py-3 font-medium">
                    {ti("roomType")}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {ti("size")}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {ti("availability")}
                  </th>
                  <th scope="col" className="w-[28%] px-4 py-3 font-medium">
                    {ti("monthly")}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {ti("daily")}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {ti("perSqmLabel")}
                  </th>
                  <th scope="col" className="px-5 py-3">
                    <span className="sr-only">{t("actions")}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={row.type.id}
                    className="border-t border-line text-[15px] text-fg hover:bg-subtle"
                  >
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <Photo
                          src={row.photo}
                          alt=""
                          sizes="48px"
                          className="size-11 shrink-0 rounded-xl"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-medium">
                            {row.type.name}
                          </p>
                          <p className="truncate text-xs text-fg-muted">
                            {row.property}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {row.type.size != null ? `${row.type.size} m²` : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-sm tabular-nums">
                        {ti("roomsVacant", {
                          vacant: row.vacant,
                          total: row.total,
                        })}
                      </p>
                      <VacancyMeter
                        vacant={row.vacant}
                        total={row.total}
                        className="mt-1.5 h-1.5 w-28"
                      />
                    </td>
                    <td className="px-4 py-3">
                      {row.monthly !== null ? (
                        <div className="flex items-center gap-3">
                          <span className="w-20 shrink-0 font-medium tabular-nums">
                            {rupiah(row.monthly)}
                          </span>
                          <span className="h-2 flex-1 overflow-hidden rounded-full bg-hover">
                            <span
                              className="block h-full rounded-full bg-fg-2"
                              style={{
                                width: `${(row.monthly / maxMonthly) * 100}%`,
                              }}
                            />
                          </span>
                        </div>
                      ) : (
                        <NoPrice row={row} />
                      )}
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {row.daily !== null ? rupiah(row.daily) : "—"}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-fg-2">
                      {row.perSqm !== null ? rupiah(row.perSqm) : "—"}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-1.5">
                        <IconAction
                          icon="edit"
                          label={t("editTitle")}
                          href={`${BASE}/${row.type.id}/edit`}
                        />
                        <IconAction
                          icon="delete"
                          tone="danger"
                          label={t("deleteConfirm")}
                          onClick={() => deleteDialog.openDelete(row.type)}
                          disabled={pending}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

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

/** Prices are edited on the room type's own form. */
function pricingHref(row: Row) {
  return `/admin/unit-types/${row.type.id}/edit`;
}

function NoPrice({ row }: { row: Row }) {
  const ti = useTranslations("admin.pages.inventory");
  return (
    <Link
      href={pricingHref(row)}
      className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-danger/40 px-3 py-1 text-sm text-danger hover:bg-danger-soft"
    >
      <Icon name={adminPageIcons.pricing} size={15} />
      {ti("setPrice")}
    </Link>
  );
}

function TypeCard({
  row,
  onDelete,
  deleteDisabled,
}: {
  row: Row;
  onDelete: () => void;
  deleteDisabled: boolean;
}) {
  const t = useTranslations("admin.crud");
  const ti = useTranslations("admin.pages.inventory");
  const { type } = row;
  const photos = countUnitTypeAttachments(type);
  // Full is the normal state; only free rooms earn a badge.
  const vacantBadge =
    row.vacant > 0 ? (
      <span className="shrink-0 rounded-full bg-success-soft px-2.5 py-1 text-xs font-medium text-success">
        {ti("vacantCount", { count: row.vacant })}
      </span>
    ) : null;
  const sizeChip =
    type.size != null ? (
      <span className="flex items-center gap-1 rounded-full bg-hover px-2.5 py-1 text-xs text-fg-2">
        <Icon name="square_foot" size={14} />
        {type.size} m²
      </span>
    ) : null;

  return (
    <article className={cn(panel, "group flex flex-col overflow-hidden")}>
      {/* No photo → no grey box; the card starts with the name. */}
      {row.photo ? (
        <div className="relative">
          <Photo
            src={row.photo}
            alt={type.name}
            sizes="(min-width: 1280px) 30vw, (min-width: 640px) 45vw, 100vw"
            className="aspect-[16/10] w-full transition-transform duration-700 group-hover:scale-[1.03]"
          />
          {photos > 1 ? (
            <span className="absolute left-3 top-3 flex items-center gap-1 rounded-full bg-black/35 px-2.5 py-1 text-xs text-white backdrop-blur">
              <Icon name="photo_library" size={14} />
              {photos}
            </span>
          ) : null}
        </div>
      ) : null}

      <div className="flex flex-1 flex-col gap-4 p-5">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h4 className="text-lg text-fg">{type.name}</h4>
            {vacantBadge}
          </div>
          {type.description ? (
            <p className="mt-1 line-clamp-2 text-sm text-fg-muted">
              {type.description}
            </p>
          ) : null}
          {sizeChip ? <div className="mt-2 flex">{sizeChip}</div> : null}
        </div>

        <div>
          <p className="mb-1.5 text-xs text-fg-muted">
            {row.vacant > 0
              ? ti("roomsVacant", { vacant: row.vacant, total: row.total })
              : ti("allLet", { total: row.total })}
          </p>
          <VacancyMeter vacant={row.vacant} total={row.total} />
        </div>

        {row.monthly !== null ? (
          <div className="border-t border-line pt-4">
            <p className="font-[family-name:var(--font-outfit)] text-xl tabular-nums text-fg">
              {rupiah(row.monthly)}
              <span className="text-sm text-fg-muted">{ti("perMonth")}</span>
            </p>
            <p className="text-xs tabular-nums text-fg-muted">
              {row.daily !== null
                ? `${rupiah(row.daily)}${ti("perDay")}`
                : ti("noDaily")}
              {row.perSqm !== null
                ? ` · ${ti("perSqm", { price: rupiah(row.perSqm) })}`
                : ""}
            </p>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 rounded-2xl bg-danger-soft px-4 py-3">
            <div>
              <p className="text-sm font-medium text-danger">{ti("noPrice")}</p>
              <p className="text-xs text-fg-2">{ti("missingHint")}</p>
            </div>
            <Link
              href={pricingHref(row)}
              className="shrink-0 text-sm font-medium text-fg underline decoration-fg/30 underline-offset-4 hover:decoration-fg"
            >
              {ti("setPrice")}
            </Link>
          </div>
        )}

        <div className="mt-auto flex items-center gap-2 pt-1">
          <Link
            href={`/admin/units?propertyId=${encodeURIComponent(type.propertyId)}&unitTypeId=${encodeURIComponent(type.id)}`}
            className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-full border border-line-strong bg-white px-4 text-sm font-medium text-fg transition-colors hover:bg-hover"
          >
            {ti("viewRooms")}
            <span className="tabular-nums text-fg-muted">{row.total}</span>
          </Link>
          <IconAction
            icon="edit"
            label={t("editTitle")}
            href={`${BASE}/${type.id}/edit`}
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
    </article>
  );
}
