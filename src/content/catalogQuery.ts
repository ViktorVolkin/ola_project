import type { CatalogFilters, ProductCategory } from "@/content/types/product";
import { allArrangementsId, collectionCategories, collectionIdFromUrl, collectionUrlSlugs, type CollectionId } from "@/content/catalogCollections";

export type CatalogSort = "price-asc" | "price-desc" | "newest" | "name-asc";
export type CatalogSearchParams = Record<string, string | string[] | undefined>;
export type CatalogQuery = { filters: CatalogFilters; sort: CatalogSort; page: string | undefined; invalid?: true };

// URL prices are euros; filters passed to Sanity are integer cents.
function price(value: string | string[] | undefined): number | undefined {
  if (typeof value !== "string" || !/^\d+(?:\.\d{1,2})?$/.test(value)) return undefined;
  const [whole, fraction = ""] = value.split(".");
  const digits = (whole + fraction.padEnd(2, "0")).replace(/^0+/, "") || "0";
  const limit = String(Number.MAX_SAFE_INTEGER);
  if (digits.length > limit.length || (digits.length === limit.length && digits > limit)) return undefined;
  return Number(digits);
}

export function parseCatalogQuery(params: CatalogSearchParams): CatalogQuery {
  const requestedCategory = params.category;
  const sort = params.sort;
  const tokens = typeof params.collections === "string" ? params.collections.split(",") : [];
  const decoded = tokens.map(collectionIdFromUrl);
  const collections = decoded.length && decoded.every((id): id is CollectionId => id !== undefined) && new Set(decoded).size === decoded.length ? decoded : undefined;
  const collection = collectionIdFromUrl(params.collection);
  // The old "All Arrangements" card was incorrectly a narrow collection filter.
  // A standalone old link (or its readable alias) now means the whole bouquet category.
  const allArrangements = collection === allArrangementsId || (collections?.length === 1 && collections[0] === allArrangementsId);
  const category = allArrangements && requestedCategory === undefined ? "bouquets" : requestedCategory;
  const validCategory = category === "bouquets" || category === "balloons" || category === "gifts";
  const minPrice = price(params.minPrice), maxPrice = price(params.maxPrice);
  const invalid = (category !== undefined && !validCategory) ||
    (params.collection !== undefined && !collection) ||
    (params.collections !== undefined && !collections) ||
    (params.collection !== undefined && params.collections !== undefined) ||
    (!!collection && validCategory && collectionCategories[collection] !== category) ||
    (!!collections && validCategory && collections.some(id => collectionCategories[id] !== category)) ||
    // "All" is a category scope, not an OR-able collection. Fail closed on old mixed links.
    (!!collections && collections.length > 1 && collections.includes(allArrangementsId)) ||
    (params.minPrice !== undefined && minPrice === undefined) ||
    (params.maxPrice !== undefined && maxPrice === undefined) ||
    (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice);
  return {
    ...(invalid ? {invalid: true as const} : {}),
    filters: {
      category: category === "bouquets" || category === "balloons" || category === "gifts" ? category : undefined,
      ...(allArrangements ? {} : {
        collection: collection && (category === undefined || collectionCategories[collection] === category) ? collection : undefined,
        ...(collections ? {collections} : {}),
      }),
      minPrice,
      maxPrice,
    },
    sort: sort === "price-desc" || sort === "newest" || sort === "name-asc" ? sort : "price-asc",
    page: typeof params.page === "string" && /^[1-9]\d*$/.test(params.page) && Number.isSafeInteger(Number(params.page)) ? params.page : undefined,
  };
}

function euros(cents: number): string {
  return `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, "0")}`;
}

export function catalogQueryParams(query: CatalogQuery, overrides: { category?: ProductCategory | null; collection?: CollectionId | null; sort?: CatalogSort; page?: number } = {}): Record<string, string> {
  const category = overrides.category === undefined ? query.filters.category : overrides.category;
  const result: Record<string, string> = {};
  if (category) result.category = category;
  const collection = overrides.collection === undefined ? query.filters.collection : overrides.collection;
  if (collection && (overrides.category === undefined || (category && collectionCategories[collection] === category))) result.collection = collectionUrlSlugs[collection];
  const collections = overrides.category === undefined
    ? query.filters.collections
    : query.filters.collections?.filter(
        id => category && collectionCategories[id] === category
      );

  if (collections?.length) {
    result.collections = collections.map(id => collectionUrlSlugs[id]).join(",");
  }
  if (query.filters.minPrice !== undefined) result.minPrice = euros(query.filters.minPrice);
  if (query.filters.maxPrice !== undefined) result.maxPrice = euros(query.filters.maxPrice);
  const sort = overrides.sort ?? query.sort;
  if (sort !== "price-asc") result.sort = sort;
  if (overrides.page && overrides.page > 1) result.page = String(overrides.page);
  return result;
}
