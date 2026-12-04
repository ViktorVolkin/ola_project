import {beforeEach, describe, expect, it, vi} from "vitest";
import {existsSync} from "node:fs";
import {resolve} from "node:path";
import {isValidElement} from "react";
vi.mock("server-only", () => ({}));
const state = vi.hoisted(() => ({lookup: vi.fn()}));
vi.mock("@/content/sanity/products", () => ({resolveProductContent: state.lookup}));
vi.mock("next/navigation", () => ({notFound: () => {throw new Error("NEXT_NOT_FOUND");}}));
vi.mock("next-intl/server", () => ({getMessages: async () => ({Catalog: (await import("@/i18n/messages/catalog/en.json")).default})}));
vi.mock("@/components/widgets/Footer/Footer", () => ({Footer: () => null}));
vi.mock("@/components/widgets/ProductPresentation/ProductDetailSection", () => ({ProductDetailSection: () => null}));
beforeEach(() => {state.lookup.mockReset();});
describe("actual localized product route", () => {
  it("registers a real server product route, not a dead catalogue URL", () => {
    expect(existsSync(resolve("src/app/[locale]/catalog/[slug]/page.tsx"))).toBe(true);
  });
  it.each(["en", "ru", "sr"])("validates and resolves %s through the shared product resolver", async locale => {
    const {default: Page} = await import("@/app/[locale]/catalog/[slug]/page");
    state.lookup.mockResolvedValue({product: {title: "CMS title"}, preview: false});
    const tree = await Page({params: Promise.resolve({locale, slug: "rose"})});
    expect(isValidElement(tree)).toBe(true);
    expect(state.lookup).toHaveBeenCalledExactlyOnceWith(locale, "rose");
  });
  it("rejects invalid locale and slug before any CMS request", async () => {
    const {default: Page} = await import("@/app/[locale]/catalog/[slug]/page");
    for (const [locale, slug] of [["de", "rose"], ["en", "../rose"], ["en", "a".repeat(97)], ["ru", "%72ose"]]) {
      await expect(Page({params: Promise.resolve({locale, slug})})).rejects.toThrow("NEXT_NOT_FOUND");
    }
    expect(state.lookup).not.toHaveBeenCalled();
  });
  it("uses native notFound only for absent/inactive products, never for CMS failures", async () => {
    const {default: Page} = await import("@/app/[locale]/catalog/[slug]/page");
    state.lookup.mockResolvedValue(null);
    await expect(Page({params: Promise.resolve({locale: "en", slug: "missing"})})).rejects.toThrow("NEXT_NOT_FOUND");
    const cmsFailure = new Error("CMS content is unavailable");
    state.lookup.mockRejectedValue(cmsFailure);
    const failure = await Page({params: Promise.resolve({locale: "en", slug: "rose"})}).then(() => null, error => error);
    expect(failure).toBe(cmsFailure);
  });
});
