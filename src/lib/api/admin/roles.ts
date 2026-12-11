import { apiFetch } from "@/lib/api/client";

/** Admin areas the owner can grant per staff role (backend lib/permissions.ts). */
export const ACCESS_AREAS = [
  "overview",
  "inventory",
  "leases",
  "users",
  "bookkeeping",
  "pettyCash",
] as const;
export type AccessArea = (typeof ACCESS_AREAS)[number];
/** data: other pages may read this area, but its own page and menu stay hidden. */
export type AccessLevel = "none" | "data" | "view" | "edit";
export type Permissions = Record<AccessArea, AccessLevel>;
export type ManagedRole = "admin" | "finance";

export type RolePermissions = {
  role: ManagedRole;
  permissions: Permissions;
  defaults: Permissions;
};

export function getMyPermissions() {
  return apiFetch<{ role: string; permissions: Permissions }>(
    "/admin/roles/me",
  );
}

export function listRolePermissions() {
  return apiFetch<{ areas: AccessArea[]; roles: RolePermissions[] }>(
    "/admin/roles",
  );
}

export function updateRolePermissions(
  role: ManagedRole,
  permissions: Permissions,
) {
  return apiFetch<{ role: ManagedRole; permissions: Permissions }>(
    `/admin/roles/${role}`,
    { method: "PUT", body: { permissions } },
  );
}
