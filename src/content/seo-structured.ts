import {seoOrigin, type SeoLocale} from "@/content/seo";
import {site} from "@/content/site";
import {isProductSlug} from "@/content/productPath";
import type {CatalogProduct} from "@/content/types/product";

const context = "https://schema.org";

/** JSON inside a script element must not permit a literal closing script tag. */
export function serializeJsonLd(value: object): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

export function websiteStructuredData(value: string | undefined, draft: boolean) {
  const origin = seoOrigin(value);
  if (!origin || draft) return undefined;
  return {
    "@context": context,
    "@graph": [
      {"@type": "Organization", "@id": `${origin}/#organization`, name: site.name, url: origin},
      {"@type": "WebSite", "@id": `${origin}/#website`, name: site.name, url: origin,
        publisher: {"@id": `${origin}/#organization`}},
    ],
  };
}

export function productStructuredData(input: {
  origin: string | undefined; locale: SeoLocale; product: CatalogProduct;
  draft: boolean; catalogLabel: string | undefined;
}) {
  const origin = seoOrigin(input.origin);
  const {product, locale, catalogLabel} = input;
  if (!origin || input.draft || !isProductSlug(product.slug) ||
      !product.title?.trim() || !product.description?.trim() ||
      !Number.isSafeInteger(product.priceCents) || product.priceCents < 0 ||
      !Array.isArray(product.images)) return undefined;
  // The already validated public presentation owns the price and gallery. No extra CMS query.
  const images = [...new Set(product.images.flatMap(media => media.type === "image" ? [media.image.src] : []))];
  if (!images.length || images.some(url => !url.startsWith("https://cdn.sanity.io/images/"))) return undefined;
  const catalogUrl = `${origin}/${locale}/catalog`;
  const url = `${catalogUrl}/${product.slug}`;
  const productNode = {
    "@type": "Product", "@id": `${url}#product`, url,
    name: product.title, description: product.description, image: images,
    offers: {"@type": "Offer", url, price: product.priceCents / 100, priceCurrency: "EUR",
      seller: {"@type": "Organization", "@id": `${origin}/#organization`, name: site.name, url: origin}},
  };
  const breadcrumb = catalogLabel?.trim() ? [{
    "@type": "BreadcrumbList", "@id": `${url}#breadcrumb`,
    itemListElement: [
      {"@type": "ListItem", position: 1, name: catalogLabel, item: catalogUrl},
      {"@type": "ListItem", position: 2, name: product.title, item: url},
    ],
  }] : [];
  return {"@context": context, "@graph": [productNode, ...breadcrumb]};
}
