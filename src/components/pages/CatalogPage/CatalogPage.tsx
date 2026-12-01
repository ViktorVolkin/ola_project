import { getLocale, getMessages, getTranslations } from "next-intl/server";

import { resolveCatalogContent } from "@/content/sanity/products";
import { CatalogCollection } from "@/components/widgets/CatalogCollection/CatalogCollection";

export default async function CatalogPage({
  requestedPage,
}: {
  requestedPage?: string | string[];
}) {
  const [locale, messages, t] = await Promise.all([
    getLocale(),
    getMessages(),
    getTranslations("Catalog"),
  ]);

  const catalog = await resolveCatalogContent(locale, requestedPage);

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

    value: formatter.format(product.priceCents / 100),

    detailsLabel: c.details,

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
      <CatalogCollection
        cards={cards}
        pagination={catalog.pagination}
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
