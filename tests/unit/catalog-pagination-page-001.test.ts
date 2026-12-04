import {
  Children as reactChildren,
  isValidElement as isReactElement,
  type ComponentProps as ReactComponentProps,
} from "react";
import {
  CatalogCollection as ExpectedCatalogCollection,
} from "@/components/widgets/CatalogCollection/CatalogCollection";

import {describe, expect, it, vi} from "vitest";

import en from "@/i18n/messages/catalog/en.json";
import ru from "@/i18n/messages/catalog/ru.json";
import sr from "@/i18n/messages/catalog/sr.json";
import {bouquetLabels, balloonLabels} from "../fixtures/catalog-editorial";

vi.mock("server-only", () => ({}));
vi.mock("@/content/sanity/fetch", async () => {
  const {BOUQUETS_QUERY, BALLOONS_QUERY} = await import("@/content/sanity/queries");
  return {CmsContentError: class extends Error {}, fetchPublished: async (query: string) => query === BOUQUETS_QUERY ? bouquetLabels : query === BALLOONS_QUERY ? balloonLabels : {min:100,max:200}};
});

const state = vi.hoisted(() => ({locale: "en", labels: {} as unknown}));
vi.mock("next-intl/server", () => ({
  getLocale: async () => state.locale,
  getMessages: async () => ({Catalog: state.labels}),
  getTranslations: async () => (_key: string, {count}: {count: number}) => `total ${count}`,
}));
vi.mock("@/content/sanity/products", () => ({
  resolveCatalogContent: async (locale: string, page: string) => ({
    total: 24,
    pagination: {page: Number(page), totalPages: 2, showPagination: true},
    preview: false,
    items: Array.from({length: 12}, (_, index) => ({id: `id-${(Number(page) - 1) * 12 + index}`, slug: `item-${(Number(page) - 1) * 12 + index}`, category: "bouquets", title: `${locale}-${index}`, description: `${locale} description ${index}`, priceCents: index * 100, image: {src: `/image-${index}.jpg`, position: "50% 50%"}, imageAlt: `alt-${locale}-${index}`, images: [{image: {src: `/image-${index}.jpg`, position: "50% 50%"}, alt: `alt-${locale}-${index}`}]})),
  }),
}));
import CatalogPage from "@/components/pages/CatalogPage/CatalogPage";

describe.each([["en", en], ["ru", ru], ["sr", sr]] as const)("%s catalog mapping", (locale, labels) => {
  it.each([1, 2])("maps page %i to matching localized cart payloads", async (page) => {
    state.locale = locale; state.labels = labels;
    const element = await CatalogPage({query: {filters: {}, sort: "price-asc", page: String(page)}});
    const collection = reactChildren
      .toArray(element.props.children)
      .find(child =>
        isReactElement(child) &&
        child.type === ExpectedCatalogCollection
      );

    if (!isReactElement<ReactComponentProps<typeof ExpectedCatalogCollection>>(collection)) {
      throw new Error("CatalogCollection not found in CatalogPage");
    }

    const props = collection.props;
    expect(props.cards).toHaveLength(12);
    expect(props.labels.count).toBe("total 24");
    expect(props.preview).toBe(false);
    for (const [index, card] of props.cards.entries()) {
      expect(card.detailsHref).toBe(`/catalog/item-${(page - 1) * 12 + index}`);
      expect(card.previewLabel).toBe(labels.quickView);
      expect(card.detailsLabel).toBe(labels.details);
      expect(card.product.description).toBe(`${locale} description ${index}`);
      expect(card.product.images).toHaveLength(1);
      expect(card.id).toBe(`id-${(page - 1) * 12 + index}`);
      expect(card.title).toBe(`${locale}-${index}`);
      expect(card.imageAlt).toBe(`alt-${locale}-${index}`);
      expect(card.value).toBe(new Intl.NumberFormat(locale, {style: "currency", currency: "EUR"}).format(index));
      expect(card.item).toEqual({productId: card.id, variantId: null, quantity: 1, title: card.title, image: `/image-${index}.jpg`, unitPriceCents: index * 100});
      expect(card.available).toBe(true);
    }
  });
});
