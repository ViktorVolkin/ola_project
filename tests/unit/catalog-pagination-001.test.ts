import {describe, expect, it} from "vitest";
import {paginate} from "@/content/catalogPagination";

describe("catalog pagination", () => {
  it.each([0, 1, 11, 12, 13, 24, 25])("slices %i items and hides controls through 12", (count) => {
    const items = Array.from({length: count}, (_, i) => i);
    const result = paginate(items, "1");
    expect(result.items).toEqual(items.slice(0, 12));
    expect(result.totalPages).toBe(Math.max(1, Math.ceil(count / 12)));
    expect(result.showPagination).toBe(count > 12);
  });
  it.each([undefined, "", "0", "-1", "1.5", "2e0", ["2", "3"], "99999999999999999999999999999"])("normalizes invalid input %s to page 1", (page) => {
    expect(paginate(Array.from({length: 25}), page).page).toBe(1);
  });
  it("clamps valid out of range pages and slices the final page", () => {
    const result = paginate(Array.from({length: 25}, (_, i) => i), "99");
    expect(result.page).toBe(3); expect(result.items).toEqual([24]);
  });
});

import {existsSync} from "node:fs";
import {catalogItems} from "@/content/catalog";
import en from "@/i18n/messages/catalog/en.json";
import ru from "@/i18n/messages/catalog/ru.json";
import sr from "@/i18n/messages/catalog/sr.json";

it("keeps unique persistent demo identities and existing local image assets", () => {
  expect(catalogItems).toHaveLength(24);
  expect(catalogItems.slice(0, 8).map(item => item.id)).toEqual(["soft", "blush", "natural", "birthday", "peachy", "colourful", "wild", "neutral"]);
  expect(new Set(catalogItems.map(item => item.id)).size).toBe(24);
  expect(new Set(catalogItems.map(item => item.image)).size).toBeGreaterThanOrEqual(12);
  for (const item of catalogItems) expect(existsSync(`public${item.image}`)).toBe(true);
  const a = paginate(catalogItems, "1").items;
  const b = paginate(catalogItems, "2").items;
  expect(a).toHaveLength(12); expect(b).toHaveLength(12);
  expect(new Set([...a, ...b].map(item => item.id)).size).toBe(24);
  for (const labels of [en, ru, sr]) for (const item of [...a, ...b]) expect(labels.names[item.nameIndex]).toBeTruthy();
});
