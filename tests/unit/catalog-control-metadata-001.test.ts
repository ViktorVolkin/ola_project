import {Children, isValidElement, type ComponentProps} from "react";
import {describe, it, expect, vi, beforeEach} from "vitest";
import en from "@/i18n/messages/catalog/en.json";
import {CatalogCollection} from "@/components/widgets/CatalogCollection/CatalogCollection";
import {bouquetLabels, balloonLabels} from "../fixtures/catalog-editorial";
import {BOUQUETS_QUERY, BALLOONS_QUERY, CATALOG_PRICE_DOMAIN_QUERY} from "@/content/sanity/queries";
import {parseCatalogQuery} from "@/content/catalogQuery";
const state = vi.hoisted(() => ({failure:"", calls:[] as string[], products:0}));
vi.mock("server-only",()=>({}));
vi.mock("next-intl/server",()=>({getLocale:async()=>"en", getMessages:async()=>({Catalog:en}),getTranslations:async()=>()=>"0 items"}));
vi.mock("@/content/sanity/products",()=>({resolveCatalogContent:async()=>{state.products++;return {items:[],total:0,preview:true,pagination:{page:1,totalPages:1,showPagination:false}};}}));
vi.mock("@/content/sanity/fetch",()=>({CmsContentError:class extends Error {constructor(){super("CMS content is unavailable");}},fetchPublished:async (q:string)=>{
  state.calls.push(q);
  if ((state.failure==="label" && q===BOUQUETS_QUERY) || (state.failure==="domain" && q===CATALOG_PRICE_DOMAIN_QUERY)) throw Error("sensitive-provider-url synthetic-secret");
  if (q===BOUQUETS_QUERY) return state.failure==="missing" ? {...bouquetLabels,cardNatural:{en:""}} : bouquetLabels;
  if (q===BALLOONS_QUERY) return balloonLabels;
  return {min:100,max:900};
}}));
import CatalogPage from "@/components/pages/CatalogPage/CatalogPage";
const query = {filters:{},sort:"price-asc" as const,page:undefined};
function collection(node:Awaited<ReturnType<typeof CatalogPage>>) {
  const child=Children.toArray(node.props.children).find(c=>isValidElement(c) && c.type===CatalogCollection);
  if (!isValidElement<ComponentProps<typeof CatalogCollection>>(child)) throw Error("missing collection");
  return child.props;
}
beforeEach(()=>{state.calls=[];state.products=0;state.failure="";});
describe("published control metadata boundary",()=>{
  it("uses only published reader even during draft product preview and never exposes technical IDs as titles",async()=>{
    const props=collection(await CatalogPage({query}));
    expect(state.calls).toEqual([BOUQUETS_QUERY,BALLOONS_QUERY,CATALOG_PRICE_DOMAIN_QUERY]);
    expect(props.options).toHaveLength(16); expect(props.options.map(x=>x.title)).toEqual(Array(16).fill("Synthetic")); expect(props.options.every(x=>x.title!==x.id)).toBe(true);
    expect(props.priceDomain).toEqual({min:100,max:900}); expect(props.preview).toBe(true);
  });
  it("does not fetch products or metadata for invalid filters",async()=>{
    const view=await CatalogPage({query:parseCatalogQuery({collections:"bad"})});
    expect(state.products).toBe(0);expect(state.calls).toEqual([]);
    expect(JSON.stringify(view.props.children)).toContain(en.invalidFilters);
  });
  it("keeps numeric filters if public price metadata fails",async()=>{
    state.failure="domain";const props=collection(await CatalogPage({query}));expect(props.priceDomain).toBeNull();expect(props.options).toHaveLength(16);
  });
  it("fails closed for missing canonical English text",async()=>{state.failure="missing";await expect(CatalogPage({query})).rejects.toThrow("CMS content is unavailable");});
  it("sanitizes editorial transport failures",async()=>{state.failure="label";await expect(CatalogPage({query})).rejects.toThrow(/^CMS content is unavailable$/);});
});
