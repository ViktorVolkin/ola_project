import {describe, it, expect} from "vitest";
import {parse, evaluate} from "groq-js";
import {parseCatalogQuery, catalogQueryParams} from "@/content/catalogQuery";
import {CATALOG_COUNT_QUERY, CATALOG_ITEMS_QUERY, CATALOG_PRICE_DOMAIN_QUERY} from "@/content/sanity/queries";

describe("catalogue multi collection contract", () => {
  it("derives range bounds only from published active prices", async () => {
    const dataset = [{_type:"product",active:true,priceCents:100},{_type:"product",active:true,priceCents:250},{_type:"product",active:false,priceCents:9999},{_type:"product",active:true,priceCents:-4}];
    expect(await (await evaluate(parse(CATALOG_PRICE_DOMAIN_QUERY),{dataset})).get()).toEqual({min:100,max:250});
    expect(await (await evaluate(parse(CATALOG_PRICE_DOMAIN_QUERY),{dataset:[]})).get()).toEqual({min:null,max:null});
  });
  it.each([
    {collections:"bad"}, {collections:"bouquet-natural-airy,bad"},
    {collections:"bouquet-natural-airy,bouquet-natural-airy"},
    {collections:["bouquet-natural-airy","balloons-category-sets"]},
    {minPrice:"-1"}, {maxPrice:"90071992547409.92"}, {minPrice:"2",maxPrice:"1"},
    {category:"gifts",collection:"bouquet-natural-airy"},
    {collection:"bouquet-natural-airy",collections:"balloons-category-sets"},
    {category:"gifts",collections:"bouquet-natural-airy,balloons-category-gifts"},
  ])("rejects malformed or contradictory filters without widening %o", params => {
    expect(parseCatalogQuery(params).invalid).toBe(true);
  });
  it("round trips multiple collections without a conflicting legacy category", () => {
    const q = parseCatalogQuery({collections: "bouquet-natural-airy,balloons-category-sets", minPrice: "1.25", sort: "newest", page: "3"});
    expect(q.filters.collections).toEqual(["bouquet-natural-airy", "balloons-category-sets"]);
    expect(catalogQueryParams(q)).toEqual({collections: "monobouquets,helium-and-personalised-balloons", minPrice: "1.25", sort: "newest"});
  });
  it("matches either collection and both price limits while excluding inactive products", async () => {
    const dataset = [
      {_type:"product", _id:"a",active:true,category:"bouquets",collections:["bouquet-natural-airy"],priceCents:125},
      {_type:"product", _id:"b",active:true,category:"balloons",collections:["balloons-category-sets"],priceCents:200},
      {_type:"product", _id:"c",active:true,category:"bouquets",collections:["bouquet-natural-airy"],priceCents:300},
      {_type:"product", _id:"d",active:false,category:"bouquets",collections:["bouquet-natural-airy"],priceCents:150},
      {_type:"product", _id:"e",active:true,category:"bouquets",collections:["bouquet-sunset"],priceCents:150},
    ];
    const params = {includeInactive:false, category:null, collection:"bouquet-natural-airy,balloons-category-sets", minPrice:125,maxPrice:200,sort:"price-asc",locale:"en",start:0,end:12};
    const run = async (q: string) => (await evaluate(parse(q,{params}),{dataset,params})).get();
    expect(await run(CATALOG_COUNT_QUERY)).toBe(2);
    expect((await run(CATALOG_ITEMS_QUERY)).map((item: {_id:string}) => item._id)).toEqual(["a","b"]);
  });
  it.each(["en", "ru", "sr"])("keeps OR, inclusive prices, count and stable pagination for public and draft in %s", async locale => {
    const dataset = Array.from({length: 34}, (_, i) => ({
      _id:`p${String(i).padStart(2,"0")}`, _type:"product", active:i !== 31,
      category:i % 2 ? "balloons" : "bouquets",
      collections:[i % 2 ? "balloons-category-sets" : "bouquet-natural-airy"],
      priceCents:i < 30 ? 200 : i === 30 ? 100 : i === 31 ? 300 : i === 32 ? 99 : 301,
      title:{en:`EN${i}`,ru:`RU${i}`,sr:`SR${i}`}, _createdAt:"2025-01-01T00:00:00Z",
    }));
    for (const includeInactive of [false,true]) {
      const base = {includeInactive, category:null, collection:"bouquet-natural-airy,balloons-category-sets",minPrice:100,maxPrice:300,sort:"price-asc",locale,start:0,end:12};
      const run = async (q:string, params:typeof base) => (await evaluate(parse(q,{params}),{dataset,params})).get();
      const count = await run(CATALOG_COUNT_QUERY,base);
      const ids:string[] = [];
      for (let start=0; start<count; start+=12) {
        const page = await run(CATALOG_ITEMS_QUERY,{...base,start,end:start+12});
        expect(page.length).toBeLessThanOrEqual(12);
        ids.push(...page.map((item:{_id:string}) => item._id));
      }
      const expected=dataset.filter(x => (includeInactive || x.active) && x.priceCents>=100 && x.priceCents<=300).sort((a,b)=>a.priceCents-b.priceCents || a._id.localeCompare(b._id));
      expect(count).toBe(expected.length);
      expect(ids).toEqual(expected.map(x=>x._id));
      expect(new Set(ids).size).toBe(count);
    }
  });
  it("round trips exact safe-integer cents and rejects overflow", () => {
    const q=parseCatalogQuery({minPrice:"90071992547409.91",maxPrice:"90071992547409.91"});
    expect(q.invalid).toBeUndefined();
    expect(q.filters.minPrice).toBe(Number.MAX_SAFE_INTEGER);
    expect(catalogQueryParams(q)).toMatchObject({minPrice:"90071992547409.91",maxPrice:"90071992547409.91"});
    expect(parseCatalogQuery({minPrice:"90071992547409.92"}).invalid).toBe(true);
  });
});