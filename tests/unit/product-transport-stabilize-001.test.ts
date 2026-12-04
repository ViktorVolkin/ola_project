import {beforeEach, describe, expect, expectTypeOf, it, vi} from "vitest";
import {parse, evaluate} from "groq-js";
vi.mock("server-only", () => ({}));
const state = vi.hoisted(() => ({draft: false, configured: true, malformed: false, privateFetch: vi.fn()}));
vi.mock("next/headers", () => ({draftMode: async () => ({isEnabled: state.draft})}));
vi.mock("@/content/sanity/preview-client", () => ({previewClient: () => state.configured ? {fetch: state.privateFetch} : null}));
import {client} from "@/content/sanity/client";
import {fetchDraft, fetchPublished} from "@/content/sanity/fetch";
import {resolveCatalogContent, resolveProductContent} from "@/content/sanity/products";
import {CATALOG_COUNT_QUERY, CATALOG_ITEMS_QUERY, PRODUCT_QUERY, BOUQUETS_QUERY, BALLOONS_QUERY, CATALOG_PRICE_DOMAIN_QUERY} from "@/content/sanity/queries";
import type {CatalogItemQueryResult, CatalogItemsQueryResult} from "@/content/sanity/query-results";
import {parseCatalogQuery} from "@/content/catalogQuery";

// Synthetic SDK/request seams. Real installed GROQ evaluator and decoders;
// this does NOT establish live authenticated preview or actual SDK perspective merging.
const text = {en: "Rose", ru: "Роза", sr: "Ruža"};
const image = {_key: "photo_1", asset: {_type: "reference", _ref: `image-${"a".repeat(40)}-100x100-jpg`}, alt: text, hotspot: {x: .7, y: .4, width: .2, height: .2}};
const product = {_id: "rose", _type: "product", active: true, slug: {current: "rose"}, category: "bouquets", title: text, description: text, priceCents: 1200, images: [image]};
const baseDataset = [product, {...product, _id: "inactive", active: false, slug: {current: "inactive"}}];
let dataset: Record<string, unknown>[] = [...baseDataset];
async function query(query: string, params: Record<string, unknown>) {
  // The live API requires every referenced parameter, even where the fixture evaluator is lenient.
  for (const [, name] of query.matchAll(/\$([A-Za-z][A-Za-z0-9_]*)/g)) expect(params).toHaveProperty(name);
  const value = await (await evaluate(parse(query, {params}), {dataset, params})).get();
  return state.malformed && query === PRODUCT_QUERY ? {...value, title: null} : value;
}

beforeEach(() => {
  dataset = [...baseDataset];
  vi.restoreAllMocks(); state.draft = false; state.configured = true; state.malformed = false; state.privateFetch.mockReset();
  vi.spyOn(client, "fetch").mockImplementation(async (q, params, options) => {
    expect(options).toMatchObject({
      perspective: "published",
      stega: false,
    });

    if (
      q === CATALOG_COUNT_QUERY ||
      q === CATALOG_ITEMS_QUERY ||
      q === PRODUCT_QUERY
    ) {
      expect(options).toMatchObject({cache: "no-store"});
      expect(options).not.toHaveProperty("next");
    } else {
      expect(options).toMatchObject({next: {revalidate: 60}});
      expect(options).not.toHaveProperty("cache");
    }
    expect(options).not.toHaveProperty("token");
    return query(q, params ?? {});
  });
  state.privateFetch.mockImplementation(async (q, params, options) => {
    expect(options).toMatchObject({perspective: "drafts", cache: "no-store", stega: false});
    expect(options).not.toHaveProperty("next");
    return query(q, params);
  });
});

describe("cookie-owned product transport integration", () => {
  it.each(["en", "ru", "sr"] as const)("paginates filtered multi-collection count through published and draft adapters in %s", async locale => {
    const fixtures = Array.from({length: 28}, (_, i) => ({...product,
      _id:`p${String(i).padStart(2,"0")}`, slug:{current:`product-${i}`},
      category:i % 2 ? "balloons" : "bouquets", active:i !== 25,
      collections:[i % 2 ? "balloons-category-sets" : "bouquet-natural-airy"],
      priceCents:i < 26 ? 1200 : i === 26 ? 1199 : 1301,
    }));
    dataset = fixtures;
    const filters = {collections:["bouquet-natural-airy","balloons-category-sets"] as const, minPrice:1200,maxPrice:1300};
    for (const draft of [false,true]) {
      state.draft=draft;
      const mutable = {...filters,collections:[...filters.collections]};
      const first=await resolveCatalogContent(locale,"1",mutable,"price-asc");
      const second=await resolveCatalogContent(locale,"2",mutable,"price-asc");
      const third=await resolveCatalogContent(locale,"3",mutable,"price-asc");
      const expected=fixtures.filter(x => (draft || x.active) && x.priceCents>=1200 && x.priceCents<=1300).map(x=>x._id).sort();
      expect(first.total).toBe(expected.length);expect(second.total).toBe(expected.length);expect(third.total).toBe(expected.length);
      expect([...first.items,...second.items,...third.items].map(x=>x.id)).toEqual(expected);
      expect(first.items).toHaveLength(12);expect(second.items).toHaveLength(12);
      expect(third.pagination.page).toBe(3);
    }
  });
  it("keeps editorial and price metadata on the unauthenticated cached published reader even in preview", async () => {
    state.draft = true;
    for (const q of [BOUQUETS_QUERY, BALLOONS_QUERY, CATALOG_PRICE_DOMAIN_QUERY]) {
      await fetchPublished(q);
      expect(client.fetch).toHaveBeenLastCalledWith(q, {}, expect.objectContaining({perspective:"published",stega:false,next:{revalidate:60}}));
    }
    expect(state.privateFetch).not.toHaveBeenCalled();
  });
  it.each(["en", "ru", "sr"] as const)("keeps anonymous %s published and active with complete params and DTO", async locale => {
    // URL data cannot enable Draft Mode or request inactive content.
    const parsed = parseCatalogQuery({draft: "true", includeInactive: "true", perspective: "drafts"});
    const result = await resolveCatalogContent(locale, parsed.page, parsed.filters, parsed.sort);
    expect(result.preview).toBe(false);
    expect(result.total).toBe(1); expect(result.items).toHaveLength(1);
    expect(result.items[0]).toMatchObject({id: "rose", slug: "rose", title: text[locale], description: text[locale], priceCents: 1200, category: "bouquets", imageAlt: text[locale], images: [{alt: text[locale], image: {position: "70% 40%"}}]});
    expect(result.items[0]).not.toHaveProperty("editing");
    expect(state.privateFetch).not.toHaveBeenCalled();
    expect(client.fetch).toHaveBeenCalledWith(CATALOG_COUNT_QUERY, {includeInactive: false, category: null, collection: null, minPrice: null, maxPrice: null}, expect.anything());
    expect(client.fetch).toHaveBeenCalledWith(CATALOG_ITEMS_QUERY, expect.objectContaining({includeInactive: false, locale, sort: "price-asc", start: 0, end: 1}), expect.anything());
    expect((await resolveProductContent(locale, "rose"))?.product.title).toBe(text[locale]);
    expect(await resolveProductContent(locale, "inactive")).toBeNull();
  });
  it.each(["en", "ru", "sr"] as const)("uses private no-store %s catalog and lookup only after the cookie", async locale => {
    state.draft = true;
    const result = await resolveCatalogContent(locale);
    expect(result.preview).toBe(true); expect(result.total).toBe(2); expect(result.items).toHaveLength(2);
    expect(result.items[0].editing?.title).toContain(`title.${locale}`);
    expect(result.items[0].editing?.images[0]).toContain("photo_1");
    const lookup = await resolveProductContent(locale, "inactive");
    expect(lookup?.preview).toBe(true); expect(lookup?.product.id).toBe("inactive");
    expect(state.privateFetch).toHaveBeenCalledWith(PRODUCT_QUERY, {slug: "inactive", includeInactive: true}, expect.anything());
    expect(client.fetch).not.toHaveBeenCalled();
    expect(JSON.stringify(result)).not.toMatch(/Authorization|synthetic-reader-token/);
  });
  it("fails closed on missing private configuration and on SDK errors, never published fallback", async () => {
    state.draft = true; state.configured = false;
    await expect(resolveCatalogContent("en")).rejects.toThrow("CMS content is unavailable");
    await expect(resolveProductContent("en", "rose")).rejects.toThrow("CMS content is unavailable");
    expect(state.privateFetch).not.toHaveBeenCalled(); expect(client.fetch).not.toHaveBeenCalled();
    state.configured = true; state.privateFetch.mockRejectedValue(Error("synthetic-reader-token Authorization URL"));
    await expect(resolveCatalogContent("en")).rejects.toThrow(/^CMS content is unavailable$/);
    await expect(resolveProductContent("en", "rose")).rejects.toThrow(/^CMS content is unavailable$/);
    expect(client.fetch).not.toHaveBeenCalled();
  });
  it("distinguishes invalid slug, missing document, malformed document and provider failure", async () => {
    for (const slug of ["../rose", "ROSE", "a".repeat(97), "rose?draft=true", "%72ose"]) expect(await resolveProductContent("en", slug)).toBeNull();
    expect(client.fetch).not.toHaveBeenCalled();
    expect(await resolveProductContent("en", "missing")).toBeNull();
    state.malformed = true;
    await expect(resolveProductContent("en", "rose")).rejects.toThrow(/^CMS content is unavailable$/);
    state.malformed = false;
    vi.mocked(client.fetch).mockRejectedValueOnce(Error("provider URL"));
    await expect(resolveCatalogContent("en")).rejects.toThrow(/^CMS content is unavailable$/);
  });

  it("skips incomplete drafts and recalculates pagination", async () => {
    state.draft = true;

    const extra = Array.from({length: 12}, (_, i) => ({
      ...product,
      _id: `extra-${String(i).padStart(2, "0")}`,
      slug: {current: `extra-${i}`},
    }));

    dataset.push(
      ...extra,
      {...product, _id: "invalid-1", slug: null},
      {...product, _id: "invalid-2", slug: {current: "INVALID"}},
      {...product, _id: "invalid-3", images: []},
    );

    const first = await resolveCatalogContent("en", "1");
    expect(first.total).toBe(14);
    expect(first.items).toHaveLength(12);
    expect(first.pagination).toEqual({
      page: 1,
      totalPages: 2,
      showPagination: true,
    });

    const last = await resolveCatalogContent("en", "999");
    expect(last.total).toBe(14);
    expect(last.items.map(item => item.id)).toEqual([
      "inactive", "rose",
    ]);
    expect(last.pagination.page).toBe(2);

    expect(state.privateFetch).toHaveBeenCalledWith(
      CATALOG_ITEMS_QUERY,
      expect.objectContaining({start: 0, end: 17}),
      expect.anything(),
    );

    expect(client.fetch).not.toHaveBeenCalled();
  });

  it("returns an empty preview when all products are invalid", async () => {
    state.draft = true;
    dataset = [
      {...product, slug: null},
      {...product, _id: "bad-gallery", images: []},
    ];

    const result = await resolveCatalogContent("en", "999");

    expect(result.preview).toBe(true);
    expect(result.total).toBe(0);
    expect(result.items).toEqual([]);
    expect(result.pagination).toEqual({
      page: 1,
      totalPages: 1,
      showPagination: false,
    });
  });

  it("rejects invalid active published products", async () => {
    dataset.push({
      ...product,
      _id: "invalid-active",
      slug: null,
    });

    await expect(
      resolveCatalogContent("en")
    ).rejects.toThrow(/^CMS content is unavailable$/);
  });

  it("ignores invalid inactive products in public mode", async () => {
    dataset.push({
      ...product,
      _id: "invalid-inactive",
      active: false,
      slug: null,
    });

    const result = await resolveCatalogContent("en");

    expect(result.preview).toBe(false);
    expect(result.total).toBe(1);
    expect(result.items.map(item => item.id)).toEqual(["rose"]);
  });

  it("does not hide preview items transport failures", async () => {
    state.draft = true;

    state.privateFetch
      .mockResolvedValueOnce(2)
      .mockRejectedValueOnce(Error("synthetic provider failure"));

    await expect(
      resolveCatalogContent("en")
    ).rejects.toThrow(/^CMS content is unavailable$/);

    expect(client.fetch).not.toHaveBeenCalled();
  });

  it("retains concrete SDK and wrapper query-result contracts", () => {
    // Compile-only contracts, checked by project tsc, not a real network request.
    const contracts = () => {
      type Draft<T> = Promise<{value: T; error: null} | {value: null; error: "configuration" | "unavailable"}>;
      expectTypeOf(client.fetch(PRODUCT_QUERY)).toEqualTypeOf<Promise<CatalogItemQueryResult | null>>();
      expectTypeOf(client.fetch(CATALOG_ITEMS_QUERY)).toEqualTypeOf<Promise<CatalogItemsQueryResult>>();
      expectTypeOf(client.fetch(CATALOG_COUNT_QUERY)).toEqualTypeOf<Promise<number>>();
      expectTypeOf(fetchPublished(PRODUCT_QUERY, {slug: "rose", includeInactive: false})).toEqualTypeOf<Promise<CatalogItemQueryResult | null>>();
      expectTypeOf(fetchPublished(CATALOG_ITEMS_QUERY)).toEqualTypeOf<Promise<CatalogItemsQueryResult>>();
      expectTypeOf(fetchPublished(CATALOG_COUNT_QUERY)).toEqualTypeOf<Promise<number>>();
      expectTypeOf(fetchDraft(PRODUCT_QUERY, {slug: "rose", includeInactive: true})).toEqualTypeOf<Draft<CatalogItemQueryResult | null>>();
      expectTypeOf(fetchDraft(CATALOG_ITEMS_QUERY)).toEqualTypeOf<Draft<CatalogItemsQueryResult>>();
      expectTypeOf(fetchDraft(CATALOG_COUNT_QUERY)).toEqualTypeOf<Draft<number>>();
    };
    expect(contracts).toBeTypeOf("function");
  });
});
