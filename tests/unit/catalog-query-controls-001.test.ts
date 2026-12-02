import {describe, expect, it} from "vitest";
import {parse, evaluate} from "groq-js";
import {CATALOG_COUNT_QUERY, CATALOG_ITEMS_QUERY} from "@/content/sanity/queries";
import {catalogQueryParams, parseCatalogQuery} from "@/content/catalogQuery";

const dataset = Array.from({length: 30}, (_, i) => ({
  _type: "product", _id: `id-${String(i).padStart(2, "0")}`, active: i !== 29,
  category: i % 2 ? "gifts" : "bouquets", priceCents: Math.floor(i / 3) * 100,
  _createdAt: `2025-01-${String((i % 9) + 1).padStart(2, "0")}T00:00:00Z`,
  title: {en: `e${String(i % 7)}`, ru: `r${String(6 - i % 7)}`, sr: `s${String(i % 3)}`},
  slug: {current: `item-${i}`}, images: [],
}));
async function run(query: string, params: Record<string, string | number | null>) {
  return (await evaluate(parse(query, {params}), {dataset, params})).get();
}

describe("catalogue GROQ", () => {
  it.each(["en", "ru", "sr"])('sorts all modes before slicing in %s', async (locale) => {
    for (const sort of ["price-asc", "price-desc", "newest", "name-asc"]) {
      const params = {category: null, minPrice: null, maxPrice: null, sort, locale, start: 0, end: 12};
      const actual = [...await run(CATALOG_ITEMS_QUERY, params), ...await run(CATALOG_ITEMS_QUERY, {...params, start: 12, end: 24}), ...await run(CATALOG_ITEMS_QUERY, {...params, start: 24, end: 36})];
      const expected = dataset.filter(d => d.active).sort((a, b) => {
        const title = (d: typeof a) => d.title[locale as keyof typeof d.title];
        const by = sort === "price-asc" ? a.priceCents - b.priceCents : sort === "price-desc" ? b.priceCents - a.priceCents : sort === "newest" ? b._createdAt.localeCompare(a._createdAt) : title(a).localeCompare(title(b));
        return by || a._id.localeCompare(b._id);
      });
      expect(actual.map(d => d._id)).toEqual(expected.map(d => d._id));
      expect(await run(CATALOG_COUNT_QUERY, params)).toBe(expected.length);
    }
  });
  it("uses identical inclusive filters for count and results", async () => {
    const params = {category: "gifts", minPrice: 200, maxPrice: 400, sort: "price-asc", locale: "en", start: 0, end: 12};
    const expected = dataset.filter(d => d.active && d.category === "gifts" && d.priceCents >= 200 && d.priceCents <= 400);
    expect(await run(CATALOG_COUNT_QUERY, params)).toBe(expected.length);
    expect(await run(CATALOG_ITEMS_QUERY, params)).toHaveLength(expected.length);
  });
});

describe("URL normalization", () => {
  it("converts euros exactly and retains filters when navigating", () => {
    const query = parseCatalogQuery({category: "gifts", minPrice: "20.50", maxPrice: "30", sort: "newest", page: "3"});
    expect(query.filters).toEqual({category: "gifts", minPrice: 2050, maxPrice: 3000});
    expect(catalogQueryParams(query, {page: 2})).toEqual({category: "gifts", minPrice: "20.50", maxPrice: "30.00", sort: "newest", page: "2"});
    expect(catalogQueryParams(query, {category: null})).toEqual({minPrice: "20.50", maxPrice: "30.00", sort: "newest"});
  });
  it.each(["-1", "1e3", "1.234", "NaN", "90071992547409.92", ""])("rejects unsafe price %s", value => {
    expect(parseCatalogQuery({minPrice: value}).filters.minPrice).toBeUndefined();
  });
  it("rejects duplicate parameters and accepts zero", () => {
    expect(parseCatalogQuery({category: ["gifts", "gifts"], minPrice: "0", sort: ["newest"], page: ["2"]})).toEqual({filters: {category: undefined, minPrice: 0, maxPrice: undefined}, sort: "price-asc", page: undefined});
  });
});