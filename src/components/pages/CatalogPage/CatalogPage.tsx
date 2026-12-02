import {CmsPreviewStatus} from "@/components/shared/CmsPreviewStatus";
import { getLocale, getMessages, getTranslations } from "next-intl/server";

import { resolveCatalogContent } from "@/content/sanity/products";
import { CatalogCollection } from "@/components/widgets/CatalogCollection/CatalogCollection";
import type { CatalogQuery } from "@/content/catalogQuery";
import {productPath} from "@/content/productPath";

export default async function CatalogPage({
  query,
}: {
  query: CatalogQuery;
}) {
  const [locale, messages, t] = await Promise.all([
    getLocale(),
    getMessages(),
    getTranslations("Catalog"),
  ]);

  const catalog = await resolveCatalogContent(locale, query.page, query.filters, query.sort);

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
