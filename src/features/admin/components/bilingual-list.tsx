"use client";

import { Icon } from "@/components/shared/Icon";
import { adminInputClassName } from "@/features/admin/components/admin-field";
import type {
  LocalizedText,
  NearbyGroup,
  NearbyPlace,
} from "@/lib/types/admin";

/** Drops rows where both languages are blank. */
export function cleanList(items: LocalizedText[]): LocalizedText[] {
  return items
    .map((i) => ({ id: i.id.trim(), en: i.en.trim() }))
    .filter((i) => i.id || i.en);
}

/** A list where every row has an Indonesian and an English box. */
export function BilingualList({
  id,
  items,
  onChange,
  placeholderId,
  placeholderEn,
  addLabel,
  removeLabel,
}: {
  id: string;
  items: LocalizedText[];
  onChange: (items: LocalizedText[]) => void;
  placeholderId: string;
  placeholderEn: string;
  addLabel: string;
  removeLabel: string;
}) {
  const set = (i: number, patch: Partial<LocalizedText>) =>
    onChange(items.map((row, j) => (j === i ? { ...row, ...patch } : row)));
  return (
    <div className="space-y-2">
      {items.map((row, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: rows have no id; order is the identity
        <div key={i} className="flex items-start gap-2">
          <div className="grid flex-1 gap-2 sm:grid-cols-2">
            <input
              id={i === 0 ? id : undefined}
              aria-label={`${placeholderId} ${i + 1} (Indonesia)`}
              className={adminInputClassName}
              maxLength={200}
              placeholder={placeholderId}
              value={row.id}
              onChange={(e) => set(i, { id: e.target.value })}
            />
            <input
              aria-label={`${placeholderEn} ${i + 1} (English)`}
              className={adminInputClassName}
              maxLength={200}
              placeholder={placeholderEn}
              value={row.en}
              onChange={(e) => set(i, { en: e.target.value })}
            />
          </div>
          <button
            type="button"
            onClick={() => onChange(items.filter((_, j) => j !== i))}
            aria-label={removeLabel}
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-md text-fg-muted hover:bg-hover hover:text-danger"
          >
            <Icon name="delete" size={20} />
          </button>
        </div>
      ))}
      <button
        type="button"
        disabled={items.length >= 30}
        onClick={() => onChange([...items, { id: "", en: "" }])}
        className="inline-flex h-10 items-center gap-1.5 rounded-md border border-line-strong px-3.5 text-sm font-medium text-fg hover:bg-hover disabled:opacity-50"
      >
        <Icon name="add" size={18} />
        {addLabel}
      </button>
    </div>
  );
}

/** Nearby places: name in both languages, minutes, walk/drive, group. */
export function NearbyList({
  id,
  items,
  onChange,
  labels,
}: {
  id: string;
  items: NearbyPlace[];
  onChange: (items: NearbyPlace[]) => void;
  labels: {
    nameId: string;
    nameEn: string;
    minutes: string;
    walk: string;
    drive: string;
    groups: Record<NearbyGroup, string>;
    add: string;
    remove: string;
  };
}) {
  const set = (i: number, patch: Partial<NearbyPlace>) =>
    onChange(items.map((row, j) => (j === i ? { ...row, ...patch } : row)));
  return (
    <div className="space-y-3">
      {items.map((row, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: rows have no id; order is the identity
        <div
          key={i}
          className="flex items-start gap-2 border-b border-line pb-3"
        >
          <div className="grid flex-1 gap-2 sm:grid-cols-2">
            <input
              id={i === 0 ? id : undefined}
              aria-label={`${labels.nameId} ${i + 1}`}
              className={adminInputClassName}
              maxLength={120}
              placeholder={labels.nameId}
              value={row.id}
              onChange={(e) => set(i, { id: e.target.value })}
            />
            <input
              aria-label={`${labels.nameEn} ${i + 1}`}
              className={adminInputClassName}
              maxLength={120}
              placeholder={labels.nameEn}
              value={row.en}
              onChange={(e) => set(i, { en: e.target.value })}
            />
            <div className="flex gap-2">
              <input
                type="number"
                min={1}
                max={240}
                aria-label={`${labels.minutes} ${i + 1}`}
                placeholder={labels.minutes}
                className={adminInputClassName}
                value={row.minutes ?? ""}
                onChange={(e) =>
                  set(i, {
                    minutes: e.target.value ? Number(e.target.value) : null,
                  })
                }
              />
              <select
                aria-label={`${labels.walk} / ${labels.drive} ${i + 1}`}
                className={adminInputClassName}
                value={row.mode}
                onChange={(e) =>
                  set(i, { mode: e.target.value as NearbyPlace["mode"] })
                }
              >
                <option value="walk">{labels.walk}</option>
                <option value="drive">{labels.drive}</option>
              </select>
            </div>
            <select
              aria-label={`group ${i + 1}`}
              className={adminInputClassName}
              value={row.group}
              onChange={(e) => set(i, { group: e.target.value as NearbyGroup })}
            >
              {(Object.keys(labels.groups) as NearbyGroup[]).map((g) => (
                <option key={g} value={g}>
                  {labels.groups[g]}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={() => onChange(items.filter((_, j) => j !== i))}
            aria-label={labels.remove}
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-md text-fg-muted hover:bg-hover hover:text-danger"
          >
            <Icon name="delete" size={20} />
          </button>
        </div>
      ))}
      <button
        type="button"
        disabled={items.length >= 30}
        onClick={() =>
          onChange([
            ...items,
            { id: "", en: "", minutes: null, mode: "walk", group: "transit" },
          ])
        }
        className="inline-flex h-10 items-center gap-1.5 rounded-md border border-line-strong px-3.5 text-sm font-medium text-fg hover:bg-hover disabled:opacity-50"
      >
        <Icon name="add" size={18} />
        {labels.add}
      </button>
    </div>
  );
}
