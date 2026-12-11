import {describe, expect, expectTypeOf, it, vi} from "vitest";
import {client} from "@/content/sanity/client";
import {fetchPublished, fetchDraft} from "@/content/sanity/fetch";
import type {CatalogItemQueryResult, CatalogItemsQueryResult} from "@/content/sanity/query-results";
import {evaluate, parse} from "groq-js";
vi.mock("server-only", () => ({}));
import {parseCatalogProduct} from "@/content/sanity/products";
import {createPageEditing} from "@/content/sanity/editing";
import {CATALOG_ITEMS_QUERY, PRODUCT_QUERY} from "@/content/sanity/queries";

const text = {en: "Rose", ru: "Роза", sr: "Ruža"};
const hash = "a".repeat(40);
const image = {_type: "image", _key: "photo", asset: {_ref: `image-${hash}-100x100-jpg`}, alt: text};
const video = {_type: "video", _key: "clip", asset: {_ref: `file-${hash}-mp4`}, description: text};
const asset = {_id: video.asset._ref, _type: "sanity.fileAsset", url: `https://cdn.sanity.io/files/zhn2ddaj/staging/${hash}.mp4`, mimeType: "video/mp4"};
const doc = {_id: "rose", _type: "product", active: true, slug: {current: "rose"}, category: "bouquets", priceCents: 1200, title: text, description: text, images: [image, video]};
const params = {slug: "rose", includeInactive: false, category: null, collection: null, minPrice: null, maxPrice: null, sort: "price-asc", locale: "en", start: 0, end: 1};
async function query(q: string) { return (await evaluate(parse(q, {params}), {dataset: [doc, asset], params})).get(); }

describe("synthetic native GROQ video asset projection and strict decoding", () => {
  it("pins direct SDK, published and draft catalog and PDP result types", () => {
    const contracts = () => {
      type Draft<T> = Promise<{value:T; error:null} | {value:null; error:"configuration" | "unavailable"}>;
      expectTypeOf(client.fetch(PRODUCT_QUERY)).toEqualTypeOf<Promise<CatalogItemQueryResult | null>>();
      expectTypeOf(client.fetch(CATALOG_ITEMS_QUERY)).toEqualTypeOf<Promise<CatalogItemsQueryResult>>();
      expectTypeOf(fetchPublished(PRODUCT_QUERY)).toEqualTypeOf<Promise<CatalogItemQueryResult | null>>();
      expectTypeOf(fetchPublished(CATALOG_ITEMS_QUERY)).toEqualTypeOf<Promise<CatalogItemsQueryResult>>();
      expectTypeOf(fetchDraft(PRODUCT_QUERY)).toEqualTypeOf<Draft<CatalogItemQueryResult | null>>();
      expectTypeOf(fetchDraft(CATALOG_ITEMS_QUERY)).toEqualTypeOf<Draft<CatalogItemsQueryResult>>();
    };
    expect(contracts).toBeTypeOf("function");
  });
  it.each(["en", "ru", "sr"] as const)("preserves media order and localized description in %s", async locale => {
    const raw = await query(PRODUCT_QUERY);
    const product = parseCatalogProduct(raw, locale, true);
    expect(product?.images).toMatchObject([{type: "image", alt: text[locale]}, {type: "video", src: asset.url, mimeType: "video/mp4", description: text[locale]}]);
    expect(product?.editing?.images[1]).toContain("clip");
    const catalog = await query(CATALOG_ITEMS_QUERY);
    expect(catalog[0]).toEqual(raw);
  });
  it.each(["en", "ru", "sr"] as const)("projects ordered cropped photo, WebM, distinct photo and keyed annotations for catalog and PDP in %s", async locale => {
    const first = {...image, crop: {_type: "sanity.imageCrop", left: 0.1, right: 0.2, top: 0.1, bottom: 0.1}, hotspot: {_type: "sanity.imageHotspot", x: 0.6, y: 0.4, width: 0.4, height: 0.4}};
    const second = {...image, _key: "photo2", asset: {_ref: `image-${'b'.repeat(40)}-100x100-jpg`}};
    const webm = {...video, asset: {_ref: `file-${hash}-webm`}};
    const file = {...asset, _id: webm.asset._ref, url: `https://cdn.sanity.io/files/zhn2ddaj/staging/${hash}.webm`, mimeType: "video/webm"};
    const dataset = [{...doc, images: [first, webm, second]}, file];
    for (const q of [PRODUCT_QUERY, CATALOG_ITEMS_QUERY]) {
      const result = await (await evaluate(parse(q, {params}), {dataset, params})).get();
      const raw = Array.isArray(result) ? result[0] : result;
      expect(raw.images.map((entry: {_key: string}) => entry._key)).toEqual(["photo", "clip", "photo2"]);
      expect(raw.images[0].crop).toEqual(first.crop); expect(raw.images[0].hotspot).toEqual(first.hotspot);
      const parsed = parseCatalogProduct(raw, locale, true)!;
      expect(parsed.images).toMatchObject([{type: "image"}, {type: "video", src: file.url, mimeType: "video/webm", description: text[locale]}, {type: "image"}]);
      expect(parsed.images[0].type).toBe("image");
      if (parsed.images[0].type !== "image") throw Error("missing cover");
      expect(parsed.image).toEqual(parsed.images[0].image);
      expect(new URL(parsed.image.src).searchParams.get("rect")).toBe("10,10,70,80");
      expect(parsed.image.position).not.toBe("50% 50%");
      const editing = createPageEditing({documentId: "rose", documentType: "product", locale, enabled: true});
      expect(parsed.editing!.images).toEqual([editing.image('images[_key=="photo"]'), editing.field('images[_key=="clip"]'), editing.image('images[_key=="photo2"]')]);
      expect(parsed.editing!.image).toEqual(parsed.editing!.images[0]);
    }
  });
  it.each(["en", "ru", "sr"] as const)("aligns optional poster projection and decoder in %s", async locale => {
    for (const [poster, accepted] of [[undefined, true], [{_type: "image"}, true], [{_type: "image", asset: {_ref: "bad"}}, false], [{_type: "image", asset: image.asset}, true]] as const) {
      const dataset = [{...doc, images: [image, {...video, ...(poster ? {poster} : {})}]}, asset];
      for (const q of [PRODUCT_QUERY, CATALOG_ITEMS_QUERY]) {
        const result = await (await evaluate(parse(q, {params}), {dataset, params})).get();
        const raw = Array.isArray(result) ? result[0] : result;
        if (poster) expect(raw.images[1].poster).toEqual(poster);
        const parsed = parseCatalogProduct(raw, locale);
        expect(Boolean(parsed)).toBe(accepted);
        if (parsed && (!poster || !("asset" in poster))) expect(parsed.images[1]).not.toHaveProperty("poster");
        if (parsed && poster && "asset" in poster) expect(parsed.images[1]).toHaveProperty("poster");
      }
    }
  });
  it("rejects mismatched MIME, URL, missing description and video cover", async () => {
    const raw = await query(PRODUCT_QUERY);
    const item = raw.images[1];
    expect(parseCatalogProduct(raw, "en")).not.toBeNull();
    for (const bad of [
      {...item, fileAsset: {...item.fileAsset, mimeType: "video/webm"}},
      {...item, fileAsset: {...item.fileAsset, url: "https://evil.example/clip.mp4"}},
      {...item, fileAsset: {...item.fileAsset, url: `https://cdn.sanity.io/files/zhn2ddaj/staging/../${hash}.mp4`}},
      {...item, fileAsset: {...item.fileAsset, url: `https://cdn.sanity.io/files/other/production/${hash}.mp4`}},
      {...item, fileAsset: {...item.fileAsset, url: `https://cdn.sanity.io/files/zhn2ddaj/other/${hash}.mp4`}},
      {...item, fileAsset: {...item.fileAsset, url: `https://cdn.sanity.io/files/zhn2ddaj/production/${hash}.mp4`}},
      {...item, asset: {_ref: `file-${'b'.repeat(40)}-mp4`}},
      {...item, asset: {_ref: `file-${hash}-mov`}},
      {...item, description: {en: " "}},
      {...item, poster: {asset: {_ref: "bad"}}},
    ]) expect(parseCatalogProduct({...raw, images: [raw.images[0], bad]}, "en")).toBeNull();
    expect(parseCatalogProduct({...raw, images: [item]}, "en")).toBeNull();
    expect(parseCatalogProduct({...raw, images: Array(11).fill(raw.images[0])}, "en")).toBeNull();
  });
});
