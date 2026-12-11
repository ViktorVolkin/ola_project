import {describe, expect, it} from "vitest";
import {createPageMetadata, seoIndexingEnabled} from "@/content/seo";
import {buildRobots, buildSitemap, sitemapSlugs} from "@/content/seo-discovery";

const origin = "https://example.com";
const production = {NODE_ENV: "production", SEO_INDEXING_ENABLED: "true", VERCEL: "1", VERCEL_ENV: "production"};
const input = {locale: "ru" as const, path: "/catalog", origin, title: "Flowers"};

describe("SEO launch guard", () => {
  it("requires explicit production opt-in and a valid origin", () => {
    expect(seoIndexingEnabled(origin, production)).toBe(true);
    expect(seoIndexingEnabled(origin, {NODE_ENV: "production", SEO_INDEXING_ENABLED: "true"})).toBe(true);
    for (const env of [
      {}, {...production, SEO_INDEXING_ENABLED: "false"}, {...production, SEO_INDEXING_ENABLED: "1"},
      {...production, NODE_ENV: "development"}, {...production, VERCEL_ENV: "preview"},
      {...production, VERCEL_ENV: "development"}, {...production, VERCEL_ENV: undefined},
    ]) expect(seoIndexingEnabled(origin, env)).toBe(false);
    expect(seoIndexingEnabled(undefined, production)).toBe(false);
    expect(seoIndexingEnabled("http://example.com", production)).toBe(false);
  });
  it("indexes only public canonical pages after launch", () => {
    expect(createPageMetadata(input).robots).toEqual({index: false, follow: false});
    expect(createPageMetadata({...input, indexing: true}).robots).toEqual({index: true, follow: true});
    const variant = createPageMetadata({...input, indexing: true, variant: true});
    expect(variant.robots).toEqual({index: false, follow: true});
    expect(variant.alternates).toBeUndefined();
    expect(createPageMetadata({...input, indexing: true, draft: true}).robots).toEqual({index: false, follow: false});
    expect(createPageMetadata({...input, indexing: true, draft: true, variant: true}).robots).toEqual({index: false, follow: false});
    expect(createPageMetadata({...input, indexing: true, origin: undefined}).robots).toEqual({index: false, follow: false});
  });
  it("uses image alt when available", () => {
    const metadata = createPageMetadata({...input, image: "https://example.com/image.jpg", imageAlt: "Rose bouquet"});
    expect(metadata.openGraph?.images).toEqual([{url: "https://example.com/image.jpg", width: 1200, height: 630, alt: "Rose bouquet"}]);
  });
});

describe("Search discovery", () => {
  it("makes all published product and editorial routes discoverable in every language", () => {
    const entries = buildSitemap(origin, ["rose", "balloon"]);
    expect(entries).toHaveLength(27);
    expect(new Set(entries.map(entry => entry.url)).size).toBe(27);
    expect(entries.find(entry => entry.url === `${origin}/ru/catalog/rose`)?.alternates?.languages).toEqual({
      en: `${origin}/en/catalog/rose`, ru: `${origin}/ru/catalog/rose`,
      "sr-Latn": `${origin}/sr/catalog/rose`, "x-default": `${origin}/en/catalog/rose`,
    });
    expect(entries.every(entry => !entry.url.includes("preview") && !entry.url.includes("?"))).toBe(true);
  });
  it("rejects invalid and duplicate inventory instead of emitting misleading XML", () => {
    expect(sitemapSlugs(["z", "a"])).toEqual(["a", "z"]);
    for (const raw of [null, [null], ["bad/slug"], ["rose", "rose"]]) expect(() => sitemapSlugs(raw)).toThrow();
  });
  it("advertises the sitemap only after launch, and leaves noindex readable", () => {
    expect(buildRobots(origin, false)).toEqual({rules: {userAgent: "*", allow: "/", disallow: "/api/"}});
    expect(buildRobots(origin, true).sitemap).toBe(`${origin}/sitemap.xml`);
  });
});
