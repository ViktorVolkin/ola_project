import type {Metadata} from "next";
import {site} from "@/content/site";
import {languageTags, routing} from "@/i18n/routing";

export type SeoLocale = (typeof routing.locales)[number];
export type SeoPage = "home" | "bouquets" | "balloons" | "weddings" | "about" | "contact" | "catalog";
export const seoPaths: Record<SeoPage, string> = {
  home: "", bouquets: "/bouquets", balloons: "/balloons", weddings: "/weddings-events",
  about: "/about", contact: "/contact", catalog: "/catalog",
};

export function seoText(value: unknown): string | undefined {
  if (typeof value !== "string" || /[<>]/.test(value)) return undefined;
  const text = value.trim().replace(/\s+/g, " ");
  return text || undefined;
}

// Keep automatic snippets concise; never cut a word in the middle.
export function seoDescription(value: unknown): string | undefined {
  const text = seoText(value);
  if (!text || text.length <= 160) return text;
  const head = text.slice(0, 159);
  const boundary = head.lastIndexOf(" ");
  return boundary > 0 ? `${head.slice(0, boundary).trimEnd()}…` : undefined;
}

export function seoOrigin(value: string | undefined): string | undefined {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && !url.username && !url.password &&
        url.pathname === "/" && !url.search && !url.hash) return url.origin;
  } catch { /* No canonical without an explicitly valid public domain. */ }
  return undefined;
}

/** A valid origin and an explicit production launch are both required. */
export function seoIndexingEnabled(origin: string | undefined, env: Readonly<Record<string, string | undefined>>): boolean {
  return !!seoOrigin(origin) && env.SEO_INDEXING_ENABLED === "true" &&
    env.NODE_ENV === "production" &&
    (env.VERCEL_ENV === undefined || env.VERCEL_ENV === "production") &&
    (env.VERCEL !== "1" || env.VERCEL_ENV === "production");
}

export function createPageMetadata(input: {
  locale: SeoLocale; path: string; title?: string; description?: string; image?: string;
  origin?: string; variant?: boolean; indexing?: boolean; draft?: boolean; imageAlt?: string;
}): Metadata {
  const title = seoText(input.title);
  const description = seoText(input.description);
  const fullTitle = title ? (title.toLowerCase().includes(site.name.toLowerCase()) ? title : `${title} | ${site.name}`) : site.name;
  const url = input.origin && !input.variant ? `${input.origin}/${input.locale}${input.path}` : undefined;
  const alternates = url && input.origin ? {
    canonical: url,
    languages: {
      ...Object.fromEntries(routing.locales.map(locale => [languageTags[locale], `${input.origin}/${locale}${input.path}`])),
      "x-default": `${input.origin}/${routing.defaultLocale}${input.path}`,
    },
  } : undefined;
  const crawl = !!url && input.indexing === true && !input.draft;
  return {
    title: {absolute: fullTitle},
    ...(description ? {description} : {}),
    ...(alternates ? {alternates} : {}),
    // Query variants may be followed after launch, but never indexed.
    robots: {index: crawl, follow: crawl || (!!input.origin && input.indexing === true && !input.draft && input.variant === true)},
    openGraph: {
      type: "website", siteName: site.name, title: fullTitle,
      ...(url ? {url} : {}), ...(description ? {description} : {}),
      ...(input.image ? {images: [{url: input.image, width: 1200, height: 630, alt: seoText(input.imageAlt) ?? title ?? site.name}]} : {}),
    },
    twitter: {
      card: input.image ? "summary_large_image" : "summary", title: fullTitle,
      ...(description ? {description} : {}), ...(input.image ? {images: [input.image]} : {}),
    },
  };
}
