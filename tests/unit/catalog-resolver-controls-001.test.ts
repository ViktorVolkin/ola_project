import {beforeEach, describe, expect, it, vi} from "vitest";
vi.mock("server-only", () => ({}));
// Explicit request-cookie boundary; these are synthetic SDK fixtures, not live preview.
vi.mock("next/headers", () => ({draftMode: async () => ({isEnabled: false})}));
const state = vi.hoisted(() => ({total: 0, calls: [] as {query: string; params: Record<string, unknown>}[]}));
vi.mock("@/content/sanity/fetch", () => ({
  CmsContentError: class CmsContentError extends Error {},
  fetchPublished: async (query: string, params: Record<string, unknown>) => {
    state.calls.push({query, params});
    if (query.includes("count(*[")) return state.total;
    const start = Number(params.start), end = Number(params.end);
    return Array.from({length: end - start}, (_, i) => ({_id: `p${start + i}`, _type: "product", slug: `item-${start + i}`, category: "gifts", priceCents: 0, title: {en: "Title"}, description: {en: "Description"}, images: [{asset: {_ref: `image-${"a".repeat(40)}-100x100-jpg`}, alt: {en: "Alt"}}], image: {asset: {_ref: `image-${"a".repeat(40)}-100x100-jpg`}, alt: {en: "Alt"}}}));
  },
}));
import {resolveCatalogContent} from "@/content/sanity/products";

beforeEach(() => {state.calls = [];});
describe("filtered catalogue pagination at SDK boundary (synthetic documents)", () => {
  it.each([0, 1, 12, 13, 25])("clamps page and slices filtered count %i", async total => {
    state.total = total;
    const result = await resolveCatalogContent("en", "999", {category: "gifts", minPrice: 0, maxPrice: 500}, "newest");
    const page = Math.max(1, Math.ceil(total / 12));
    expect(result.total).toBe(total);
    expect(result.pagination).toEqual({page, totalPages: page, showPagination: total > 12});
    expect(result.items).toHaveLength(total - (page - 1) * 12);
    expect(state.calls[0].params).toEqual({includeInactive: false, category: "gifts", collection: null, minPrice: 0, maxPrice: 500});
    expect(state.calls[1].params).toEqual({includeInactive: false, category: "gifts", collection: null, minPrice: 0, maxPrice: 500, locale: "en", sort: "newest", start: (page - 1) * 12, end: total});
  });
  it("rejects malformed CMS content instead of substituting mocks", async () => {
    state.total = -1;
    await expect(resolveCatalogContent("en")).rejects.toThrow();
  });
});