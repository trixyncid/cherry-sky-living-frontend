"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Icon } from "@/components/shared/Icon";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { panel } from "@/features/admin/inventory/inventory-kit";
import { getErrorMessage } from "@/features/admin/lib/errors";
import {
  showApiError,
  showApiSuccess,
} from "@/features/admin/lib/show-api-error";
import {
  ACCESS_AREAS,
  type AccessLevel,
  listRolePermissions,
  type ManagedRole,
  type Permissions,
  updateRolePermissions,
} from "@/lib/api/admin/roles";
import { adminKeys } from "@/lib/query/keys";
import { cn } from "@/lib/utils";

const LEVELS: AccessLevel[] = ["none", "data", "view", "edit"];
const ROLE_ICON: Record<ManagedRole, string> = {
  admin: "badge",
  finance: "payments",
};
const rolesKey = [...adminKeys.all, "roles"] as const;

type Matrix = Partial<Record<ManagedRole, Permissions>>;

const changedAreas = (a: Permissions, b: Permissions) =>
  ACCESS_AREAS.filter((area) => a[area] !== b[area]);

/**
 * Superadmin-only: what each staff role may see (view) or change (edit).
 * Edits are drafted locally and saved together, so a misclick never
 * changes a live staff member's access on its own.
 */
export function RolePermissionsPanel() {
  const t = useTranslations("admin.access");
  const tr = useTranslations("admin.pages.staff.roles");
  const qc = useQueryClient();
  const { data, error, isLoading } = useQuery({
    queryKey: rolesKey,
    queryFn: listRolePermissions,
  });
  const [draft, setDraft] = useState<Matrix | null>(null);

  const roles = data?.roles ?? [];
  const saved: Matrix = Object.fromEntries(
    roles.map((r) => [r.role, r.permissions]),
  );
  const current = draft ?? saved;
  const dirtyRoles = roles.filter(
    (r) => changedAreas(current[r.role] ?? r.permissions, r.permissions).length,
  );
  const changeCount = dirtyRoles.reduce(
    (n, r) =>
      n + changedAreas(current[r.role] ?? r.permissions, r.permissions).length,
    0,
  );

  const save = useMutation({
    mutationFn: () =>
      Promise.all(
        dirtyRoles.map((r) =>
          updateRolePermissions(r.role, current[r.role] ?? r.permissions),
        ),
      ),
    // Also refetch after a partial failure so the grid shows what really stuck.
    onSettled: () => qc.invalidateQueries({ queryKey: rolesKey }),
  });

  function set(role: ManagedRole, next: Permissions) {
    setDraft((d) => ({ ...(d ?? saved), [role]: next }));
  }

  async function submit() {
    try {
      await save.mutateAsync();
      setDraft(null);
      showApiSuccess(t("saved"));
    } catch (err) {
      showApiError(err, t("saveFailed"));
    }
  }

  return (
    <section className={cn(panel, "mt-5 overflow-hidden")}>
      <header className="flex flex-col gap-4 border-b border-line px-5 py-4">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-medium tracking-tight text-fg">
            <Icon
              name="admin_panel_settings"
              size={20}
              className="text-brand"
            />
            {t("title")}
          </h2>
          <p className="mt-0.5 text-sm text-fg-muted">{t("hint")}</p>
        </div>
        <dl className="grid shrink-0 gap-1 text-xs text-fg-muted sm:grid-cols-2 sm:gap-x-6 lg:grid-cols-4">
          {LEVELS.map((level) => (
            <div key={level} className="flex gap-2 sm:block">
              <dt className="flex items-center gap-1.5 font-medium text-fg-2">
                <span
                  aria-hidden
                  className={cn("size-2.5 rounded-full", DOT[level])}
                />
                {t(`levels.${level}`)}
              </dt>
              <dd className="sm:mt-0.5">{t(`levelHints.${level}`)}</dd>
            </div>
          ))}
        </dl>
      </header>

      {error ? (
        <p className="px-5 py-4 text-sm text-danger">
          {getErrorMessage(error, t("loadFailed"))}
        </p>
      ) : isLoading ? (
        <div className="space-y-3 px-5 py-4">
          {ACCESS_AREAS.map((a) => (
            <Skeleton key={a} className="h-11 w-full" />
          ))}
        </div>
      ) : (
        <>
          {/* Same markup for both: a grid on md+, stacked blocks on phones. */}
          <div className="divide-y divide-line">
            <div
              className="hidden items-end gap-4 bg-canvas px-5 py-3 lg:grid"
              style={{ gridTemplateColumns: cols(roles.length) }}
            >
              <span className="text-xs font-medium text-fg-muted">
                {t("area")}
              </span>
              {roles.map((r) => {
                const perms = current[r.role] ?? r.permissions;
                const isDefault = !changedAreas(perms, r.defaults).length;
                return (
                  <div key={r.role} className="space-y-0.5">
                    <span className="flex items-center gap-1.5 text-sm font-medium text-fg">
                      <Icon
                        name={ROLE_ICON[r.role]}
                        size={16}
                        className="text-brand"
                      />
                      {tr(r.role)}
                    </span>
                    <button
                      type="button"
                      disabled={isDefault || save.isPending}
                      onClick={() => set(r.role, { ...r.defaults })}
                      className="text-xs text-fg-muted underline-offset-4 enabled:hover:text-brand enabled:hover:underline disabled:cursor-default"
                    >
                      {isDefault ? t("isDefault") : t("resetDefaults")}
                    </button>
                  </div>
                );
              })}
            </div>

            {ACCESS_AREAS.map((area) => (
              <div
                key={area}
                className="flex flex-col gap-3 px-5 py-4 lg:grid lg:items-center lg:gap-4"
                style={{ gridTemplateColumns: cols(roles.length) }}
              >
                <div>
                  <span className="block text-sm font-medium text-fg">
                    {t(`areas.${area}`)}
                  </span>
                  <span className="text-xs text-fg-muted">
                    {t(`areaHints.${area}`)}
                  </span>
                </div>
                {roles.map((r) => {
                  const perms = current[r.role] ?? r.permissions;
                  return (
                    <div
                      key={r.role}
                      className="flex flex-col gap-1.5 lg:block"
                    >
                      <span className="flex items-center gap-1.5 text-xs font-medium text-fg-2 lg:hidden">
                        <Icon
                          name={ROLE_ICON[r.role]}
                          size={14}
                          className="text-brand"
                        />
                        {tr(r.role)}
                      </span>
                      <LevelPicker
                        name={`${r.role}-${area}`}
                        label={`${tr(r.role)} · ${t(`areas.${area}`)}`}
                        value={perms[area]}
                        changed={perms[area] !== r.permissions[area]}
                        disabled={save.isPending}
                        onChange={(level) =>
                          set(r.role, { ...perms, [area]: level })
                        }
                      />
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          {/* Phones have no column header, so reset lives here instead. */}
          <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-line px-5 py-3 lg:hidden">
            {roles.map((r) =>
              changedAreas(current[r.role] ?? r.permissions, r.defaults)
                .length ? (
                <button
                  key={r.role}
                  type="button"
                  disabled={save.isPending}
                  onClick={() => set(r.role, { ...r.defaults })}
                  className="text-xs font-medium text-fg-2 underline-offset-4 hover:text-brand hover:underline"
                >
                  {`${t("resetDefaults")} · ${tr(r.role)}`}
                </button>
              ) : null,
            )}
          </div>

          {changeCount ? (
            <div className="sticky bottom-0 flex flex-col gap-3 border-t border-brand-line bg-brand-tint px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
              <p
                aria-live="polite"
                className="flex items-center gap-2 text-sm font-medium text-brand"
              >
                <span aria-hidden className="size-2 rounded-full bg-brand" />
                {t("unsaved", { count: changeCount })}
              </p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={save.isPending}
                  onClick={() => setDraft(null)}
                >
                  {t("discard")}
                </Button>
                <Button
                  type="button"
                  disabled={save.isPending}
                  onClick={() => void submit()}
                >
                  {save.isPending ? t("saving") : t("save")}
                </Button>
              </div>
            </div>
          ) : (
            <p className="border-t border-line px-5 py-3 text-xs text-fg-muted">
              {t("footnote")}
            </p>
          )}
        </>
      )}
    </section>
  );
}

const cols = (n: number) => `minmax(0,1fr) repeat(${n}, 24rem)`;

const DOT: Record<AccessLevel, string> = {
  none: "bg-line-strong",
  data: "border-2 border-brand-line bg-white",
  view: "bg-brand-line",
  edit: "bg-brand",
};

// Three distinct selected looks so "view" and "edit" read apart at a glance.
const SELECTED: Record<AccessLevel, string> = {
  none: "bg-white text-fg-2 shadow-sm",
  data: "bg-white text-brand shadow-sm ring-1 ring-brand-line",
  view: "bg-brand-soft text-brand shadow-sm ring-1 ring-brand-line",
  edit: "bg-brand text-white shadow-sm",
};

function LevelPicker({
  name,
  label,
  value,
  changed,
  disabled,
  onChange,
}: {
  name: string;
  label: string;
  value: AccessLevel;
  changed: boolean;
  disabled: boolean;
  onChange: (level: AccessLevel) => void;
}) {
  const t = useTranslations("admin.access");
  return (
    <fieldset
      className={cn(
        "grid w-full grid-cols-4 gap-0.5 rounded-full bg-hover p-0.5 ring-offset-1",
        changed && "ring-2 ring-brand/40",
      )}
    >
      <legend className="sr-only">
        {changed ? `${label} (${t("changed")})` : label}
      </legend>
      {LEVELS.map((level) => (
        <label
          key={level}
          className={cn(
            "flex h-8 cursor-pointer items-center justify-center whitespace-nowrap rounded-full px-2 text-xs font-medium transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand/30 has-[:disabled]:cursor-default has-[:disabled]:opacity-60",
            value === level ? SELECTED[level] : "text-fg-muted hover:text-fg",
          )}
        >
          <input
            type="radio"
            name={name}
            value={level}
            checked={value === level}
            disabled={disabled}
            onChange={() => onChange(level)}
            className="sr-only"
          />
          {t(`levels.${level}`)}
        </label>
      ))}
    </fieldset>
  );
}
