import { expect, test } from "bun:test";
import { roomSlugs, toSlug } from "./slug";

test("slugs are URL-safe and unique per property", () => {
  expect(toSlug("Cherry Kost")).toBe("cherry-kost");
  expect(roomSlugs(["Deluxe", "Deluxe", "Kamar #1", "★"])).toEqual([
    "deluxe",
    "deluxe-2",
    "kamar-1",
    "room",
  ]);
});
