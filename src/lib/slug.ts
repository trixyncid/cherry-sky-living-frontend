/** URL slug from a name: "Cherry Kost" → "cherry-kost". */
export function toSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

/** Slugs for a property's room types, de-duplicated in order ("deluxe", "deluxe-2"). */
export function roomSlugs(names: string[]): string[] {
  const used = new Set<string>();
  return names.map((name) => {
    const base = toSlug(name) || "room";
    let slug = base;
    for (let n = 2; used.has(slug); n++) slug = `${base}-${n}`;
    used.add(slug);
    return slug;
  });
}
