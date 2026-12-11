"use client";

import { useQuery } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import type { NavAccess } from "@/features/admin/constants/nav-items";
import type { AdminLookups } from "@/features/admin/hooks/use-admin-lookups";
import {
  useProperties,
  useUnitTypes,
} from "@/features/admin/hooks/use-admin-queries";
import { getMyPermissions } from "@/lib/api/admin/roles";
import { adminKeys } from "@/lib/query/keys";
import type { Property, UnitType } from "@/lib/types/admin";
import { type User, UserRole } from "@/lib/types/auth";

interface AdminShellContextValue {
  user: User;
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
  toggleMobile: () => void;
  /** Shared lists for dropdowns (one React Query fetch per resource). */
  properties: Property[];
  unitTypes: UnitType[];
  lookups: AdminLookups;
  /** What this staff member may open (see nav-items canOpen). */
  access: NavAccess;
}

const AdminShellContext = createContext<AdminShellContextValue | null>(null);

export function AdminShellProvider({
  user,
  children,
}: {
  user: User;
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const toggleMobile = useCallback(() => setMobileOpen((v) => !v), []);

  // Live options come from list endpoints — not GET /admin/meta/relationships
  // (that route is static API documentation only).
  const { data: properties = [] } = useProperties();
  const { data: unitTypes = [] } = useUnitTypes();

  const isSuperadmin = user.role === UserRole.SUPERADMIN;
  const { data: mine } = useQuery({
    queryKey: [...adminKeys.all, "roles", "me"],
    queryFn: getMyPermissions,
    enabled: !isSuperadmin,
    staleTime: 60_000,
  });
  const access = useMemo<NavAccess>(
    () => ({ isSuperadmin, permissions: mine?.permissions ?? null }),
    [isSuperadmin, mine],
  );

  const lookups = useMemo<AdminLookups>(
    () => ({
      propertyById: new Map(properties.map((p) => [p.id, p])),
      unitTypeById: new Map(unitTypes.map((ut) => [ut.id, ut])),
    }),
    [properties, unitTypes],
  );

  const value = useMemo(
    () => ({
      user,
      mobileOpen,
      setMobileOpen,
      toggleMobile,
      properties,
      unitTypes,
      lookups,
      access,
    }),
    [user, mobileOpen, toggleMobile, properties, unitTypes, lookups, access],
  );

  return (
    <AdminShellContext.Provider value={value}>
      {children}
    </AdminShellContext.Provider>
  );
}

export function useAdminShell() {
  const ctx = useContext(AdminShellContext);
  if (!ctx) {
    throw new Error("useAdminShell must be used within AdminShellProvider");
  }
  return ctx;
}
