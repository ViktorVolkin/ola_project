import {describe, expect, it, vi} from "vitest";
import {catalogItems} from "@/content/catalog";
import en from "@/i18n/messages/catalog/en.json";
import ru from "@/i18n/messages/catalog/ru.json";
import sr from "@/i18n/messages/catalog/sr.json";

const state = vi.hoisted(() => ({locale: "en", labels: {} as unknown}));
vi.mock("next-intl/server", () => ({
  getLocale: async () => state.locale,
  getMessages: async () => ({Catalog: state.labels}),
  getTranslations: async () => (_key: string, {count}: {count: number}) => `total ${count}`,
}));
import CatalogPage from "@/components/pages/CatalogPage/CatalogPage";

describe.each([["en", en], ["ru", ru], ["sr", sr]] as const)("%s catalog mapping", (locale, labels) => {
  it.each([1, 2])("maps page %i to matching localized cart payloads", async (page) => {
    state.locale = locale; state.labels = labels;
    const element = await CatalogPage({requestedPage: String(page)});
    const props = element.props.children.props;
    expect(props.cards).toHaveLength(12);
    expect(props.labels.count).toBe("total 24");
    for (const [index, card] of props.cards.entries()) {
      const original = catalogItems[(page - 1) * 12 + index];
      expect(card.id).toBe(original.id);
      expect(card.title).toBe(labels.names[original.nameIndex]);
      expect(card.image).toBe(original.image);
      expect(card.item).toEqual({productId: original.id, variantId: null, quantity: 1, title: card.title, image: original.image, unitPriceCents: "price" in original ? original.price * 100 : null});
      expect(card.available).toBe(!("state" in original && original.state === "unavailable"));
    }
  });
});
