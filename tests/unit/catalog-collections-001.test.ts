import {describe, expect, it, vi} from "vitest";
import {parse, evaluate} from "groq-js";
import {collectionCategories} from "@/content/catalogCollections";
import {parseCatalogQuery, catalogQueryParams} from "@/content/catalogQuery";
import {CATALOG_COUNT_QUERY, CATALOG_ITEMS_QUERY} from "@/content/sanity/queries";
vi.mock("server-only", () => ({}));
import {parseCatalogProduct} from "@/content/sanity/products";

const tag = "bouquet-soft-romance";
const dataset = Array.from({length: 26}, (_, i) => ({_id: `p${String(i).padStart(2,"0")}`, _type: "product", active: true, category: "bouquets", priceCents: 100, title: {en: `A${i}`, ru: `Б${i}`, sr: `C${i}`}, collections: i === 25 ? undefined : [tag, "bouquet-sunset"]}));
async function query(q: string, params: Record<string, string | number | null>) {return (await evaluate(parse(q, {params}), {dataset, params})).get();}
describe("collection filtering", () => {
  it("has sixteen distinct IDs and rejects invalid URLs", () => {
    expect(Object.keys(collectionCategories)).toHaveLength(16);
    expect(parseCatalogQuery({collection: "bad"}).filters.collection).toBeUndefined();
    expect(parseCatalogQuery({category: "gifts", collection: tag}).filters.collection).toBeUndefined();
    const q = parseCatalogQuery({category: "bouquets", collection: tag, minPrice: "1", sort: "newest"});
    expect(catalogQueryParams(q, {page: 2})).toEqual({category: "bouquets", collection: tag, minPrice: "1.00", sort: "newest", page: "2"});
    expect(catalogQueryParams(q, {category: null})).toEqual({minPrice: "1.00", sort: "newest"});
    expect(catalogQueryParams(q, {category: "gifts"})).toEqual({category: "gifts", minPrice: "1.00", sort: "newest"});
  });
  it.each(["en", "ru", "sr"])("matches count and stable pages in %s", async locale => {
    const p = {collection: tag, category: "bouquets", minPrice: 100, maxPrice: 100, sort: "price-asc", locale, start: 0, end: 12};
    expect(await query(CATALOG_COUNT_QUERY, p)).toBe(25);
    for (const sort of ["price-asc", "price-desc", "newest", "name-asc"]) {
      const params = {...p, sort};
      const pages = [...await query(CATALOG_ITEMS_QUERY,params), ...await query(CATALOG_ITEMS_QUERY,{...params,start:12,end:24}), ...await query(CATALOG_ITEMS_QUERY,{...params,start:24,end:36})];
      const expected = dataset.slice(0,25).sort((a,b) => (sort === "name-asc" ? a.title[locale as keyof typeof a.title].localeCompare(b.title[locale as keyof typeof b.title]) : 0) || a._id.localeCompare(b._id));
      expect(pages.map(x => x._id)).toEqual(expected.map(x => x._id));
    }
    expect(await query(CATALOG_COUNT_QUERY, {...p, collection: "balloons-category-sets"})).toBe(0);
  });
  it("decodes the localized gallery, validates alts and supports legacy missing tags", () => {
    const image = {asset: {_ref: `image-${"a".repeat(40)}-100x100-jpg`}, alt: {en: "Alt"}, hotspot: {x:.7,y:.4,width:.2,height:.2}};
    const product = {_id:"p", _type:"product", slug:"p", category:"bouquets", priceCents:100, title:{en:"Title"}, description:{en:"Description"}, image, images:[image, image]};
    const parsed = parseCatalogProduct(product,"en");
    expect(parsed?.images).toHaveLength(2);
    expect(parsed?.images[0]).toMatchObject({type: "image", image: {position: "70% 40%"}});
    expect(parseCatalogProduct({...product, images:[{...image, alt:{}}]},"en")).toBeNull();
  });
});
