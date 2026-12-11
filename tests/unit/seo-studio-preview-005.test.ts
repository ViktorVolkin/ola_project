import {describe, expect, it} from "vitest";
import {createPageMetadata, resolveSeoCopy} from "@/content/seo";
import {site} from "@/content/site";
import {SEO_BRAND, seoFullTitle, resolveSeoCopy as studioCopy} from "../../studio/lib/seo-copy.js";
import {studioConfig} from "./studio-config.fixture";

describe("Studio product SEO preview parity", () => {
  it("uses the same resolver in Studio and Next", () => {
    expect(resolveSeoCopy).toBe(studioCopy);
    expect(site.name).toBe(SEO_BRAND);
    for (const locale of ["en", "ru", "sr"] as const) {
      const copy = studioCopy(undefined, undefined, `Rose ${locale}`, "Fresh flowers. ".repeat(30));
      const metadata = createPageMetadata({locale, path: "/catalog/rose", title: copy.title, description: copy.description});
      expect(metadata.title).toEqual({absolute: seoFullTitle(copy.title)});
      expect(metadata.description).toBe(copy.description);
      expect(copy.description?.length).toBeLessThanOrEqual(160);
      expect(copy.manualTitle).toBe(false);
    }
  });
  it("updates automatic values and preserves each independent manual override", () => {
    const first = studioCopy("Custom title", "", "Rose", "Old description");
    const changed = studioCopy("Custom title", "", "New rose", "New description");
    expect(first.title).toBe(changed.title);
    expect(changed.description).toBe("New description");
    expect(changed.automaticTitle).toBe("New rose");
    expect(changed.manualTitle).toBe(true);
    expect(changed.manualDescription).toBe(false);
    expect(studioCopy("", "", "New rose", "New description").title).toBe("New rose");
  });
  it("ignores invalid overrides, keeps long manual descriptions and avoids a duplicate brand", () => {
    const manual = "Manual description. ".repeat(20).trim();
    const copy = studioCopy("<tag>", manual, `Rose | ${SEO_BRAND}`, "Automatic");
    expect(copy.manualTitle).toBe(false);
    expect(copy.manualDescription).toBe(true);
    expect(copy.description).toBe(manual);
    expect(seoFullTitle(copy.title)).toBe(`Rose | ${SEO_BRAND}`);
  });
  it("registers only a product input wrapper without adding schema fields", () => {
    const product = studioConfig.schema.types.find(type => type.name === "product");
    const seo = product?.fields?.find(field => field.name === "seo") as {components?: {input?: unknown}; type?: string} | undefined;
    expect(seo?.type).toBe("seoSettings");
    expect(typeof seo?.components?.input).toBe("function");
    expect(studioConfig.schema.types.find(type => type.name === "seoSettings")?.fields?.map(field => field.name)).toEqual(["title", "description", "ogImage"]);
  });
});
