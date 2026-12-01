import "server-only";

import type { Locale } from "next-intl";

import type {
  CatalogProduct,
  CatalogFilters,
  CatalogResult,
  ProductCategory,
} from "@/content/types/product";

import { PAGE_SIZE } from "@/content/catalogPagination";

import { CATALOG_ITEMS_QUERY, CATALOG_COUNT_QUERY } from "./queries";

import { fetchPublished, CmsContentError } from "./fetch";

import { imagePresentation } from "./image";
function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= 10000;
}

function isCategory(value: unknown): value is ProductCategory {
  return value === "bouquets" || value === "balloons" || value === "gifts";
}

function isPrice(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function localizedText(value: unknown, locale: Locale): string | null {
  if (!isObject(value)) return null;

  const text = value[locale];

  return isText(text) ? text : null;
}

export function parseCatalogProduct(value: unknown, locale: Locale): CatalogProduct | null {
  if (!isObject(value)) return null;

  if (value._type !== "product") return null;

  if (!isText(value._id)) return null;

  if (typeof value.slug !== "string" || !/^[a-z0-9][a-z0-9-]{0,95}$/.test(value.slug)) {
    return null;
  }

  if (!isCategory(value.category)) return null;

  if (!isPrice(value.priceCents)) return null;

  const title = localizedText(value.title, locale);

  if (!title) return null;

  if (!isObject(value.image)) return null;

  const image = imagePresentation(value.image);

  const imageAlt = localizedText(value.image.alt, locale);

  if (!image || !imageAlt) return null;

  return {
    id: value._id,
    title,
    slug: value.slug,
    category: value.category,
    priceCents: value.priceCents,
    image,
    imageAlt,
  };
}
export async function resolveCatalogContent(
  locale: Locale,
  requestedPage?: string | string[],
  filters: CatalogFilters = {},
): Promise<CatalogResult> {
  const params = {
    category: filters.category ?? null,
    minPrice: filters.minPrice ?? null,
    maxPrice: filters.maxPrice ?? null,
  };

  try {
    const total = await fetchPublished(CATALOG_COUNT_QUERY, params);

    if (!isPrice(total)) {
      throw new CmsContentError();
    }

    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

    const parsedPage =
      typeof requestedPage === "string" && /^[1-9]\d*$/.test(requestedPage)
        ? Number(requestedPage)
        : 1;

    const page =
      Number.isSafeInteger(parsedPage) && parsedPage > 0 ? Math.min(parsedPage, totalPages) : 1;

    const start = (page - 1) * PAGE_SIZE;
    const end = page * PAGE_SIZE;

    const documents = await fetchPublished(CATALOG_ITEMS_QUERY, {
      ...params,
      start,
      end,
    });

    if (!Array.isArray(documents)) {
      throw new CmsContentError();
    }

    const items = documents.map((document) => {
      const product = parseCatalogProduct(document, locale);

      if (!product) {
        throw new CmsContentError();
      }

      return product;
    });

    return {
      items,
      total,
      pagination: {
        page,
        totalPages,
        showPagination: total > PAGE_SIZE,
      },
    };
  } catch {
    throw new CmsContentError();
  }
}
