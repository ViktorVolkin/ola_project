import "server-only";

import type { Locale } from "next-intl";
import {draftMode} from "next/headers";
import {isProductSlug} from "@/content/productPath";
import {createPageEditing} from "./editing";

import type {
  CatalogProduct,
  ProductMedia,
  CatalogFilters,
  CatalogResult,
  ProductCategory,
} from "@/content/types/product";

import { PAGE_SIZE, paginate } from "@/content/catalogPagination";
import type { CatalogSort } from "@/content/catalogQuery";

import { CATALOG_ITEMS_QUERY, CATALOG_COUNT_QUERY, PRODUCT_QUERY, type PublishedQuery, type PublishedQueryResult } from "./queries";

import { fetchPublished, fetchDraft, CmsContentError } from "./fetch";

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

export function parseCatalogProduct(value: unknown, locale: Locale, editingEnabled = false): CatalogProduct | null {

  function reject(reason: string): null {
    if (process.env.NODE_ENV === "development") {
      const documentId =
        isObject(value) &&
        typeof value._id === "string" &&
        /^[a-zA-Z0-9_.-]{1,128}$/.test(value._id)
          ? value._id
          : null;

      console.warn("[catalog-validation]", {
        reason,
        documentId,
        locale,
        draft: editingEnabled,
      });
    }
    return null;
  }

  if (!isObject(value)) return reject("document-not-object");

  if (value._type !== "product") return reject("invalid-document-type");

  if (!isText(value._id)) return reject("invalid-id");

  if (!isProductSlug(value.slug)) {
    return reject("invalid-slug");
  }

  if (!isCategory(value.category)) return reject("invalid-category");

  if (!isPrice(value.priceCents)) return reject("invalid-price");

  const title = localizedText(value.title, locale);

  if (!title) return reject("missing-localized-title");

  if (!isObject(value.image)) return reject("missing-cover-image");

  const image = imagePresentation(value.image);

  const imageAlt = localizedText(value.image.alt, locale);

  if (!image || !imageAlt) return reject("invalid-cover-image-or-alt");

  const description = localizedText(value.description, locale);
  if (!description || !Array.isArray(value.images) || value.images.length < 1 || value.images.length > 10) return reject("invalid-description-or-gallery");
  const images: ProductMedia[] = [];
  for (const [index, entry] of value.images.entries()) {
    if (!isObject(entry)) return reject("invalid-gallery-entry");
    if (entry._type === "video") {
      if (index === 0 || !isObject(entry.asset) || !isObject(entry.fileAsset)) return reject("invalid-video-asset");
      const ref = entry.asset._ref;
      const match = typeof ref === "string" ? /^file-([a-f0-9]{40})-(mp4|webm)$/.exec(ref) : null;
      const mimeType = match?.[2] === "mp4" ? "video/mp4" : "video/webm";
      const url = match ? `https://cdn.sanity.io/files/zhn2ddaj/production/${match[1]}.${match[2]}` : null;
      const description = localizedText(entry.description, locale);
      if (!url || entry.fileAsset.url !== url || entry.fileAsset.mimeType !== mimeType || !description) return reject("invalid-video-content");
      const emptyPoster = isObject(entry.poster) && entry.poster._type === "image" && Object.keys(entry.poster).length === 1;
      const poster = entry.poster == null || emptyPoster ? undefined : imagePresentation(entry.poster);
      if (poster === null) return reject("invalid-video-poster");
      images.push({ type: "video", src: url, mimeType, description, ...(poster ? {poster} : {}) });
      continue;
    }
    if (entry._type !== undefined && entry._type !== "image") return reject("invalid-gallery-type");
    const galleryImage = imagePresentation(entry);
    const alt = localizedText(entry.alt, locale);
    if (!galleryImage || !alt) return reject("invalid-gallery-image-or-alt");
    images.push({ type: "image", image: galleryImage, alt });
  }

  const id = value._id.replace(/^drafts\./, "");
  const editing = createPageEditing({documentId: id, documentType: "product", locale, enabled: editingEnabled});
  const imagePaths = value.images.map((entry, index) =>
    isObject(entry) && typeof entry._key === "string" && /^[a-zA-Z0-9_-]+$/.test(entry._key)
      ? `images[_key==${JSON.stringify(entry._key)}]` : `images[${index}]`,
  );
  return {
    id,
    title,
    slug: value.slug,
    category: value.category,
    priceCents: value.priceCents,
    image,
    imageAlt,
    description,
    images,
    ...(editingEnabled ? {editing: {
      title: editing.text("title"), description: editing.text("description"),
      price: editing.field("priceCents"), image: editing.image(imagePaths[0]),
      images: imagePaths.map((path, index) => images[index].type === "video" ? editing.field(path) : editing.image(path)),
    }} : {}),
  };
}

/** One request's server-cookie perspective, reused for count + items. */
async function readProductQuery<Q extends PublishedQuery>(query: Q, params: Record<string, string | number | boolean | null>, draft: boolean): Promise<PublishedQueryResult<Q>> {
  if (!draft) return fetchPublished(query, params);
  const response = await fetchDraft(query, params);
  if (response.error) {
    if (process.env.NODE_ENV === "development") {
      console.warn("[catalog-preview] transport:", response.error);
    }
    throw new CmsContentError();
  }
  return response.value;
}

export async function resolveProductContent(locale: Locale, slug: string): Promise<{product: CatalogProduct; preview: boolean} | null> {
  if (!isProductSlug(slug)) return null;
  const draft = (await draftMode()).isEnabled;
  try {
    const document = await readProductQuery(PRODUCT_QUERY, {slug, includeInactive: draft}, draft);
    if (document === null) return null;
    const product = parseCatalogProduct(document, locale, draft);
    if (!product) throw new CmsContentError();
    return {product, preview: draft};
  } catch {
    throw new CmsContentError();
  }
}
export async function resolveCatalogContent(
  locale: Locale,
  requestedPage?: string | string[],
  filters: CatalogFilters = {},
  sort: CatalogSort = "price-asc",
): Promise<CatalogResult> {
  const draft = (await draftMode()).isEnabled;
  const params = {
    includeInactive: draft,
    category: filters.category ?? null,
    collection: filters.collections?.join(",") ?? filters.collection ?? null,
    minPrice: filters.minPrice ?? null,
    maxPrice: filters.maxPrice ?? null,
  };

  let stage = "count";

  try {
    const total = await readProductQuery(CATALOG_COUNT_QUERY, params, draft);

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
    const end = Math.min(start + PAGE_SIZE, total);

    stage = "items";
    const documents = await readProductQuery(CATALOG_ITEMS_QUERY, {
      ...params,
      sort,
      locale,
      start: draft ? 0 : start,
      end: draft ? total : end,
    }, draft);

    if (!Array.isArray(documents)) {
      throw new CmsContentError();
    }

    stage = "parse";
    const items = documents.flatMap((document) => {
      const product = parseCatalogProduct(document, locale, draft);

      if (!product) {
        if (draft) return [];
        throw new CmsContentError();
      }

      return [product];
    });

    if (draft) {
      const previewPagination = paginate(items, requestedPage);

      return {
        preview: true,
        items: previewPagination.items,
        total: items.length,
        pagination: {
          page: previewPagination.page,
          totalPages: previewPagination.totalPages,
          showPagination: previewPagination.showPagination,
        },
      };
    }

    return {
      preview: false,
      items,
      total,
      pagination: {
        page,
        totalPages,
        showPagination: total > PAGE_SIZE,
      },
    };
  } catch {
    if (process.env.NODE_ENV === "development") {
      console.warn("[catalog-preview] failed:", { stage, draft });
    }
    throw new CmsContentError();
  }
}
