import type {MetadataRoute} from "next";
import {isProductSlug} from "@/content/productPath";
import {routing, languageTags} from "@/i18n/routing";
import {seoPaths} from "@/content/seo";

/** A single malformed or duplicate slug is a content error, not a partial sitemap. */
export function sitemapSlugs(raw: unknown): string[] {
  if (!Array.isArray(raw) || !raw.every(isProductSlug)) throw new Error("Invalid sitemap product slugs");
  if (new Set(raw).size !== raw.length) throw new Error("Duplicate sitemap product slugs");
  return [...raw].sort();
}

export function buildSitemap(origin: string, slugs: unknown): MetadataRoute.Sitemap {
  const paths = [...Object.values(seoPaths), ...sitemapSlugs(slugs).map(slug => `/catalog/${slug}`)];
  return paths.flatMap(path => {
    const languages = {
      ...Object.fromEntries(routing.locales.map(locale => [languageTags[locale], `${origin}/${locale}${path}`])),
      "x-default": `${origin}/${routing.defaultLocale}${path}`,
    };
    return routing.locales.map(locale => ({
      url: `${origin}/${locale}${path}`,
      alternates: {languages},
    }));
  });
}

export function buildRobots(origin: string | undefined, indexing: boolean): MetadataRoute.Robots {
  // Crawlers must be able to read noindex on public/preview HTML. Robots is
  // not an access-control mechanism; only the internal API is disallowed.
  return {
    rules: {userAgent: "*", allow: "/", disallow: "/api/"},
    ...(origin && indexing ? {sitemap: `${origin}/sitemap.xml`} : {}),
  };
}
