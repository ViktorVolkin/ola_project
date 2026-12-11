import "server-only";
import imageUrlBuilder from "@sanity/image-url";
import type {SanityImageSource} from "@sanity/image-url/lib/types/types";
import {hasLocale} from "next-intl";
import {draftMode} from "next/headers";
import {getMessages} from "next-intl/server";
import {routing} from "@/i18n/routing";
import {isProductSlug} from "@/content/productPath";
import {createPageMetadata, seoOrigin, seoIndexingEnabled, seoPaths, seoText, resolveSeoCopy, type SeoPage, type SeoLocale} from "@/content/seo";
import {client} from "./client";
import {imageUrl} from "./image";
import type {Metadata} from "next";

// Separate narrow, published-only projections; never emit private draft metadata.
const projections: Record<SeoPage, string> = {
  home: '*[_id == "homePage" && _type == "homePage"][0]{seo,"title":hero.title,"description":hero.description,"image":hero.photo}',
  bouquets: '*[_id == "bouquetsPage" && _type == "bouquetsPage"][0]{seo,title,"description":body,"image":hero}',
  balloons: '*[_id == "balloonsPage" && _type == "balloonsPage"][0]{seo,"title":pageTitle,"description":hero.body,"image":hero.photo}',
  weddings: '*[_id == "weddingsPage" && _type == "weddingsPage"][0]{seo,"title":hero.title,"description":hero.lead,"image":hero.photo}',
  about: '*[_id == "aboutPage" && _type == "aboutPage"][0]{seo,"title":hero.title,"description":hero.body,"image":hero.photo}',
  contact: '*[_id == "contactPage" && _type == "contactPage"][0]{seo,"title":heroTitle,"description":heroBody,"image":hero.photo}',
  // The catalog has no editorial document. Its optional overrides live in Home's SEO tab.
  catalog: '*[_id == "homePage" && _type == "homePage"][0]{"seo":catalogSeo,"image":hero.photo}',
};
const productQuery = '*[_type == "product" && active == true && slug.current == $slug][0]{seo,title,description,"image":images[0]}';
const obj = (v: unknown): Record<string, unknown> => v && typeof v === "object" && !Array.isArray(v) ? v as Record<string, unknown> : {};
const localized = (v: unknown, locale: SeoLocale) => seoText(obj(v)[locale]);

function socialImage(raw: unknown): string | undefined {
  // Reuse the existing canonical asset/crop/hotspot validation and the same dataset.
  if (!imageUrl(raw)) return undefined;
  const source = obj(raw);
  try {
    return imageUrlBuilder(client).image({asset: {_ref: obj(source.asset)._ref},
      ...(source.crop ? {crop: source.crop} : {}), ...(source.hotspot ? {hotspot: source.hotspot} : {}),
    } as SanityImageSource).width(1200).height(630).fit("crop").format("jpg").url();
  } catch { return undefined; }
}

async function readMetadata(query: string, locale: SeoLocale, path: string, params: Record<string, string>, variant = false, catalog = false): Promise<Metadata> {
  const origin = seoOrigin(process.env.SITE_URL);
  const indexing = seoIndexingEnabled(origin, {
    NODE_ENV: process.env.NODE_ENV,
    SEO_INDEXING_ENABLED: process.env.SEO_INDEXING_ENABLED,
    VERCEL: process.env.VERCEL,
    VERCEL_ENV: process.env.VERCEL_ENV,
  });
  // Avoid consulting editor cookies when launch is disabled. In production,
  // draft requests must never inherit public index/follow directives.
  const draft = indexing && (await draftMode()).isEnabled;
  try {
    const raw: unknown = await client.fetch<unknown>(query, params, {
      perspective: "published", stega: false,
      ...(query === productQuery ? {cache: "no-store" as const} : {next: {revalidate: 60}}),
      signal: AbortSignal.timeout(3000),
    });
    if (!raw) return {};
    const doc = obj(raw), seo = obj(doc.seo);
    // Catalog UI copy is already localized in next-intl; do not duplicate it.
    const catalogCopy = catalog ? (await getMessages({locale})).Catalog : undefined;
    const copy = resolveSeoCopy(
      localized(seo.title, locale), localized(seo.description, locale),
      catalog ? catalogCopy?.title : localized(doc.title, locale),
      catalog ? catalogCopy?.description : localized(doc.description, locale),
    );
    const manualImage = socialImage(seo.ogImage);
    const image = manualImage ?? socialImage(doc.image);
    return createPageMetadata({
      locale, path, origin, variant, indexing, draft,
      title: copy.title,
      description: copy.description,
      image,
      imageAlt: localized(obj(manualImage ? seo.ogImage : doc.image).alt, locale),
    });
  } catch {
    // Optional SEO failure must not take down the page; existing CMS resolver owns content errors.
    return {};
  }
}

export async function editorialMetadata(page: SeoPage, locale: string, variant = false): Promise<Metadata> {
  if (!hasLocale(routing.locales, locale)) return {};
  return readMetadata(projections[page], locale, seoPaths[page], {}, variant, page === "catalog");
}

export async function productMetadata(locale: string, slug: string): Promise<Metadata> {
  if (!hasLocale(routing.locales, locale) || !isProductSlug(slug)) return {};
  return readMetadata(productQuery, locale, `/catalog/${slug}`, {slug});
}
