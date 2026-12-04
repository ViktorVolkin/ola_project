import {describe, expect, it, vi} from "vitest";
import {createDataAttribute} from "next-sanity";
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({draftMode: async () => ({isEnabled: false})}));
import {parseCatalogProduct} from "@/content/sanity/products";
import {studioUrl} from "@/content/sanity/preview-policy";
const text = {en: "Rose", ru: "Роза", sr: "Ruža"};
const image = {_key: "first-photo", asset: {_ref: `image-${"a".repeat(40)}-100x100-jpg`}, alt: text};
const doc = {_id: "drafts.real-product", _type: "product", slug: "rose", category: "bouquets", title: text, description: text, priceCents: 1200, image, images: [image, {...image, _key: "second_photo"}]};
describe("native SDK product field ownership", () => {
  it.each(["en", "ru", "sr"] as const)("targets canonical product fields and keyed gallery, not catalogue/page singleton (%s)", locale => {
    const result = parseCatalogProduct(doc, locale, true)!;
    const attribute = (path: string) => createDataAttribute({id: "real-product", type: "product", projectId: "zhn2ddaj", dataset: "production", baseUrl: studioUrl(), path}).toString();
    expect(result.id).toBe("real-product");
    expect(result.editing).toEqual({title: attribute(`title.${locale}`), description: attribute(`description.${locale}`), price: attribute("priceCents"), image: attribute('images[_key=="first-photo"]'), images: [attribute('images[_key=="first-photo"]'), attribute('images[_key=="second_photo"]')]});
    expect(parseCatalogProduct(doc, locale)).not.toHaveProperty("editing");
  });
});
