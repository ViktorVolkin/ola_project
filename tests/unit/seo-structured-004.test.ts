import {describe, expect, it} from "vitest";
import {productStructuredData, serializeJsonLd, websiteStructuredData} from "@/content/seo-structured";
import type {CatalogProduct} from "@/content/types/product";

const origin = "https://example.com";
const image = {src: "https://cdn.sanity.io/images/zhn2ddaj/staging/rose.jpg", position: "50% 50%"};
const product: CatalogProduct = {id: "rose", slug: "rose", title: "Розы", description: "Полное описание", category: "bouquets", priceCents: 8450,
  image, imageAlt: "Розы", images: [{type: "image", image, alt: "Розы"}, {type: "video", src: "video.mp4", mimeType: "video/mp4", description: "Видео"}]};
const input = {origin, locale: "ru" as const, product, draft: false, catalogLabel: "Каталог"};

describe("structured data", () => {
  it("uses exact visible data, excludes videos and unverified availability", () => {
    const graph = productStructuredData(input)?.["@graph"];
    expect(graph?.[0]).toMatchObject({"@type": "Product", name: product.title, description: product.description,
      url: `${origin}/ru/catalog/rose`, image: [image.src], offers: {price: 84.5, priceCurrency: "EUR"}});
    expect(graph?.[0]).not.toHaveProperty("offers.availability");
    expect(graph?.[0]).not.toHaveProperty("brand");
    expect(graph?.[0]).not.toHaveProperty("aggregateRating");
    expect(graph?.[1]).toMatchObject({"@type": "BreadcrumbList", itemListElement: [{position: 1, name: "Каталог", item: `${origin}/ru/catalog`}, {position: 2, name: "Розы", item: `${origin}/ru/catalog/rose`}]});
  });
  it("does not emit markup for draft, invalid domain or invalid product", () => {
    expect(productStructuredData({...input, draft: true})).toBeUndefined();
    expect(productStructuredData({...input, origin: undefined})).toBeUndefined();
    expect(productStructuredData({...input, product: {...product, priceCents: -1}})).toBeUndefined();
    expect(productStructuredData({...input, product: {...product, slug: "../rose"}})).toBeUndefined();
    expect(productStructuredData({...input, product: {...product, images: []}})).toBeUndefined();
  });
  it("uses stable organization and website IDs without unverified business claims", () => {
    const graph = websiteStructuredData(origin, false)?.["@graph"];
    expect(graph?.[0]).toEqual({"@type": "Organization", "@id": `${origin}/#organization`, name: "OLA Floral Studio", url: origin});
    expect(graph?.[1]).toMatchObject({"@type": "WebSite", url: origin, publisher: {"@id": `${origin}/#organization`}});
    expect(websiteStructuredData(origin, true)).toBeUndefined();
    expect(websiteStructuredData("http://example.com", false)).toBeUndefined();
  });
  it("escapes script injection while preserving JSON values", () => {
    const value = {name: "</script><script>alert(1)</script>"};
    const serialized = serializeJsonLd(value);
    expect(serialized).not.toContain("<");
    expect(JSON.parse(serialized)).toEqual(value);
  });
});
