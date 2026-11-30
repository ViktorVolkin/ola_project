import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {expect, test} from "vitest";
import {CatalogCard} from "@/components/shared/CatalogCard/CatalogCard";
import {CatalogCollection} from "@/components/widgets/CatalogCollection/CatalogCollection";
import {catalogItems, catalogMockImage} from "@/content/catalog";
import {paginate} from "@/content/catalogPagination";
import en from "@/i18n/messages/catalog/en.json";
import ru from "@/i18n/messages/catalog/ru.json";
import sr from "@/i18n/messages/catalog/sr.json";

test("one presentational card renders image alt, value and inert details", () => {
  const html = renderToStaticMarkup(createElement(CatalogCard, {title: "Example", image: catalogMockImage, imageAlt: "", value: "€58", detailsLabel: "Details"}));
  expect(html).toContain('alt=""');
  expect(html).toContain("€58");
  expect(html).not.toContain('<a ');
  expect(html).not.toContain('<button');
});

test.each([en, ru, sr])("collection renders the first twelve centralized cards", (labels) => {
  const cards = catalogItems.slice(0, 12).map((item) => ({id: item.id, title: labels.names[item.nameIndex], image: item.image, imageAlt: "", value: "price" in item ? String(item.price) : item.state === "quote" ? labels.quote : labels.unavailable, detailsLabel: labels.details, item: { productId: item.id, variantId: null, quantity: 1, title: labels.names[item.nameIndex], image: item.image, unitPriceCents: "price" in item ? item.price * 100 : null }, available: !("state" in item && item.state === "unavailable")}));
  const html = renderToStaticMarkup(createElement(CatalogCollection, {labels: {...labels, count: "24"}, cards, pagination: {page: 1, totalPages: 1, showPagination: false}}));
  expect((html.match(/<article/g) ?? [])).toHaveLength(12);
  expect(html).toContain(labels.notice);
  expect(html).toContain(labels.quote);
  expect(html).toContain(labels.unavailable);
  expect(html).not.toContain('<nav');
  expect((html.match(/<button/g) ?? []).length).toBe((html.match(/ disabled=""/g) ?? []).length);
});

test.each([0, 1, 11, 12])("renders no pagination DOM for %i items", (count) => {
  const html = renderToStaticMarkup(createElement(CatalogCollection, {labels: {...en, count: String(count)}, cards: [], pagination: paginate(Array.from({length: count}), undefined)}));
  expect(html).not.toContain('<nav');
  expect(html).not.toContain('aria-current="page"');
});
