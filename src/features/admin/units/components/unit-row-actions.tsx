"use client";

import { useTranslations } from "next-intl";
import { Icon } from "@/components/shared/Icon";
import { adminPageIcons } from "@/features/admin/constants/nav-items";
import {
  buildCreateLeaseHref,
  buildViewLeaseHref,
} from "@/features/admin/units/lib/lease-links";
import { Link } from "@/i18n/routing";
import type { Lease, Unit } from "@/lib/types/admin";
import { cn } from "@/lib/utils";

const UNITS_BASE = "/admin/units";

interface UnitRowActionsProps {
  unit: Unit;
  /** Current or next lease; falls back to the API's activeLease. */
  lease?: Lease | null;
  onDelete: () => void;
  disabled?: boolean;
  suggestedLeaseStartDate?: string;
}

export function UnitRowActions({
  unit,
  lease: leaseProp,
  onDelete,
  disabled,
  suggestedLeaseStartDate,
}: UnitRowActionsProps) {
  const tc = useTranslations("admin.crud");
  const tp = useTranslations("admin.pages.units");
  const lease = leaseProp ?? unit.activeLease ?? null;

  const actionClass = cn(
    "inline-flex size-10 items-center justify-center rounded-full text-fg-2 transition-colors disabled:opacity-50",
    disabled && "pointer-events-none opacity-50",
  );

  return (
    <div className="flex justify-end gap-1">
      {lease ? (
        <Link
          href={buildViewLeaseHref(lease.id)}
          className={cn(actionClass, "hover:bg-hover hover:text-fg")}
          aria-label={tp("viewLease")}
          title={tp("viewLease")}
        >
          <Icon name={adminPageIcons.leases} size={18} />
        </Link>
      ) : (
        // An empty room's next step, so it gets a label, not a riddle icon.
        <Link
          href={buildCreateLeaseHref(unit.id, suggestedLeaseStartDate)}
          className="mr-1 inline-flex h-9 items-center gap-1.5 rounded-full bg-fg px-3.5 text-sm font-medium text-white transition-colors hover:bg-ink-2"
        >
          <Icon name="post_add" size={16} />
          {tp("createLease")}
        </Link>
      )}
      <Link
        href={`${UNITS_BASE}/${unit.id}/edit`}
        className={cn(actionClass, "hover:bg-hover hover:text-fg")}
        aria-label={tc("editTitle")}
        title={tc("editTitle")}
      >
        <Icon name="edit" size={18} />
      </Link>
      <button
        type="button"
        disabled={disabled}
        onClick={onDelete}
        className={cn(actionClass, "hover:bg-danger-soft/60 hover:text-danger")}
        aria-label={tc("deleteConfirm")}
        title={tc("deleteConfirm")}
      >
        <Icon name="delete" size={18} />
      </button>
    </div>
  );
}
