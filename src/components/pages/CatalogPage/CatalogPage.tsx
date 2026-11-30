import { getLocale, getMessages, getTranslations } from "next-intl/server";
import { catalogItems } from "@/content/catalog";
import { paginate } from "@/content/catalogPagination";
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
  const c = messages.Catalog;
  const pagination = paginate(catalogItems, requestedPage);
  const cards = pagination.items.map((item) => ({
    id: item.id,
    title: c.names[item.nameIndex],
    image: item.image,
    imageAlt: "",
    value:
      "price" in item
        ? new Intl.NumberFormat(locale, {
            style: "currency",
            currency: "EUR",
            maximumFractionDigits: 0,
          }).format(item.price)
        : item.state === "quote"
          ? c.quote
          : c.unavailable,
    detailsLabel: c.details,
    item: {
      productId: item.id,
      variantId: null,
      quantity: 1,
      title: c.names[item.nameIndex],
      image: item.image,
      unitPriceCents: "price" in item ? item.price * 100 : null,
    },
    available: !("state" in item && item.state === "unavailable"),
  }));
  return (
    <main id="main-content" data-locale={locale}>
      <CatalogCollection
        cards={cards}
        pagination={pagination}
        labels={{ ...c, count: t("count", { count: catalogItems.length }) }}
      />
    </main>
  );
}
