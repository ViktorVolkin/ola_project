import {describe, expect, it} from "vitest";
import {createPageMetadata, seoOrigin, seoText, seoDescription} from "@/content/seo";
import {studioConfig} from "./studio-config.fixture";

describe("SEO metadata foundation", () => {
  it("keeps every public route closed to indexing and generates language URLs", () => {
    const metadata = createPageMetadata({locale: "ru", path: "/catalog/rose", title: "Rose", description: "Description", origin: "https://example.com"});
    expect(metadata.title).toEqual({absolute: "Rose | OLA Floral Studio"});
    expect(metadata.robots).toEqual({index: false, follow: false});
    expect(metadata.alternates).toEqual({canonical: "https://example.com/ru/catalog/rose", languages: {en: "https://example.com/en/catalog/rose", ru: "https://example.com/ru/catalog/rose", "sr-Latn": "https://example.com/sr/catalog/rose", "x-default": "https://example.com/en/catalog/rose"}});
  });
  it("adds the brand once, including on the root page", () => {
    expect(createPageMetadata({locale: "en", path: "", title: "Flowers"}).title).toEqual({absolute: "Flowers | OLA Floral Studio"});
    const metadata = createPageMetadata({locale: "ru", path: "/about", title: "Знакомьтесь, OLA Floral Studio"});
    expect(metadata.title).toEqual({absolute: "Знакомьтесь, OLA Floral Studio"});
    expect(metadata.openGraph?.title).toBe("Знакомьтесь, OLA Floral Studio");
  });
  it("shortens automatic descriptions at word boundaries", () => {
    expect(seoDescription("Short description")).toBe("Short description");
    const result = seoDescription("Flowers and balloons. ".repeat(20));
    expect(result?.length).toBeLessThanOrEqual(160);
    expect(result?.endsWith("…")).toBe(true);
  });
  it("does not advertise an unconfirmed domain or query variant", () => {
    expect(createPageMetadata({locale: "en", path: ""}).alternates).toBeUndefined();
    expect(createPageMetadata({locale: "en", path: "/catalog", origin: "https://example.com", variant: true}).alternates).toBeUndefined();
    expect(seoOrigin("http://localhost:3000")).toBeUndefined();
    expect(seoOrigin("https://example.com/path")).toBeUndefined();
    expect(seoOrigin("https://example.com/")).toBe("https://example.com");
  });
  it("normalizes optional text without embedding markup", () => {
    expect(seoText("  Rose \n bouquet ")).toBe("Rose bouquet");
    expect(seoText(" ")).toBeUndefined();
    expect(seoText("<script>")).toBeUndefined();
  });
  it("exposes the same optional SEO type on all existing content documents", () => {
    for (const name of ["homePage", "bouquetsPage", "balloonsPage", "aboutPage", "contactPage", "weddingsPage", "product"]) {
      expect(studioConfig.schema.types.find(type => type.name === name)?.fields?.find(field => field.name === "seo")?.type).toBe("seoSettings");
    }
    expect(studioConfig.schema.types.find(type => type.name === "homePage")?.fields?.find(field => field.name === "catalogSeo")?.type).toBe("seoSettings");
    expect(studioConfig.schema.types.find(type => type.name === "seoSettings")?.fields?.map(field => field.name)).toEqual(["title", "description", "ogImage"]);
  });
});
