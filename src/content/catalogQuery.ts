import type { CatalogFilters, ProductCategory } from "@/content/types/product";
import { collectionCategories, isCollectionId, type CollectionId } from "@/content/catalogCollections";

export type CatalogSort = "price-asc" | "price-desc" | "newest" | "name-asc";
export type CatalogSearchParams = Record<string, string | string[] | undefined>;
export type CatalogQuery = { filters: CatalogFilters; sort: CatalogSort; page: string | undefined };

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
  const category = params.category;
  const sort = params.sort;
  return {
    filters: {
      category: category === "bouquets" || category === "balloons" || category === "gifts" ? category : undefined,
      collection: isCollectionId(params.collection) && (category === undefined || collectionCategories[params.collection] === category) ? params.collection : undefined,
      minPrice: price(params.minPrice),
      maxPrice: price(params.maxPrice),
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
  if (collection && (overrides.category === undefined || (category && collectionCategories[collection] === category))) result.collection = collection;
  if (query.filters.minPrice !== undefined) result.minPrice = euros(query.filters.minPrice);
  if (query.filters.maxPrice !== undefined) result.maxPrice = euros(query.filters.maxPrice);
  const sort = overrides.sort ?? query.sort;
  if (sort !== "price-asc") result.sort = sort;
  if (overrides.page && overrides.page > 1) result.page = String(overrides.page);
  return result;
}
