import { CmsPreviewStatus } from "@/components/shared/CmsPreviewStatus";
import { getLocale, getMessages, getTranslations } from "next-intl/server";

import { resolveCatalogContent } from "@/content/sanity/products";
import { CatalogCollection } from "@/components/widgets/CatalogCollection/CatalogCollection";
import type { CatalogQuery } from "@/content/catalogQuery";
import { productPath } from "@/content/productPath";
import {
  allArrangementsId,
  collectionCardPaths,
  collectionCategories,
  collectionEditorialTitle,
  type CollectionId,
} from "@/content/catalogCollections";
import { fetchPublished, CmsContentError } from "@/content/sanity/fetch";
import {
  BOUQUETS_QUERY,
  BALLOONS_QUERY,
  CATALOG_PRICE_DOMAIN_QUERY,
} from "@/content/sanity/queries";
import { Link } from "@/i18n/navigation";

export default async function CatalogPage({ query }: { query: CatalogQuery }) {
  const [locale, messages, t] = await Promise.all([
    getLocale(),
    getMessages(),
    getTranslations("Catalog"),
  ]);

  if (query.invalid)
    return (
      <main id="main-content" data-locale={locale}>
        <p role="alert">{messages.Catalog.invalidFilters}</p>
        <Link href="/catalog">{messages.Catalog.reset}</Link>
      </main>
    );

  const [catalog, bouquets, balloons, priceDomain] = await Promise.all([
    resolveCatalogContent(locale, query.page, query.filters, query.sort),
    fetchPublished(BOUQUETS_QUERY).catch(() => {
      throw new CmsContentError();
    }),
    fetchPublished(BALLOONS_QUERY).catch(() => {
      throw new CmsContentError();
    }),
    fetchPublished(CATALOG_PRICE_DOMAIN_QUERY).catch(() => null),
  ]);
  const options = (Object.keys(collectionCardPaths) as CollectionId[])
    .filter((id) => id !== allArrangementsId)
    .map((id) => {
      const source: unknown = id.startsWith("bouquet-") ? bouquets : balloons;
      const field = collectionEditorialTitle(id, source);
      const titles = field && typeof field === "object" ? (field as Record<string, unknown>) : {};
      if (
        typeof titles.en !== "string" ||
        !titles.en.trim() ||
        titles.en.length > 10000 ||
        /[<>]/.test(titles.en)
      )
        throw new CmsContentError();
      const title = titles[locale] ?? titles.en;
      if (typeof title !== "string" || !title.trim() || title.length > 10000 || /[<>]/.test(title))
        throw new CmsContentError();
      return { id, category: collectionCategories[id], title: title.trim() };
    });

  const c = messages.Catalog;

  const formatter = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "EUR",
  });

  const cards = catalog.items.map((product) => ({
    id: product.id,
    title: product.title,
    image: product.image.src,
    imageAlt: product.imageAlt,
    imagePosition: product.image.position,
    product,

    value: formatter.format(product.priceCents / 100),

    detailsLabel: c.details,
    detailsHref: productPath(product.slug),
    previewLabel: c.quickView,
    editing: product.editing,

    item: {
      productId: product.id,
      variantId: null,
      quantity: 1,
      title: product.title,
      image: product.image.src,
      unitPriceCents: product.priceCents,
    },

    available: true,
  }));

  return (
    <main id="main-content" data-locale={locale}>
      {catalog.preview && (
        <CmsPreviewStatus
          locale={locale}
          route="/catalog"
          preview={null}
          testId="data-catalog-preview"
        />
      )}
      <CatalogCollection
        preview={catalog.preview}
        cards={cards}
        pagination={catalog.pagination}
        query={query}
        options={options}
        priceDomain={
          priceDomain &&
          Number.isSafeInteger(priceDomain.min) &&
          Number.isSafeInteger(priceDomain.max) &&
          priceDomain.min !== null &&
          priceDomain.max !== null &&
          priceDomain.min >= 0 &&
          priceDomain.min < priceDomain.max
            ? { min: priceDomain.min, max: priceDomain.max }
            : null
        }
        labels={{
          ...c,
          count: t("count", {
            count: catalog.total,
          }),
        }}
      />
    </main>
  );
}
