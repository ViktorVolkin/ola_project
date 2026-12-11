import { Link } from "@/i18n/navigation";
import { CatalogProductGrid } from "./CatalogProductGrid";
import type { CatalogCardProps } from "@/components/shared/CatalogCard/CatalogCard.types";
import type {CatalogProduct} from "@/content/types/product";
import type { CartItem } from "@/components/shared/CartState/cartStore";
import { catalogQueryParams, type CatalogQuery } from "@/content/catalogQuery";
import styles from "./CatalogCollection.module.css";
import {CatalogControls} from "./CatalogControls";
import type {CollectionId} from "@/content/catalogCollections";
import type {ProductCategory} from "@/content/types/product";

type Labels = {
  title: string;
  description: string;
  notice: string;
  all: string;
  bouquets: string;
  balloons: string;
  gifts: string;
  empty: string;
  sortPriceAsc: string;
  sortPriceDesc: string;
  sortNewest: string;
  sortName: string;
  apply: string;
  filter: string;
  sort: string;
  count: string;
  previous: string;
  next: string;
  addToCart: string;
  added: string;
  limit: string;
  unavailable: string;
  pagination: string;
  clearCollection: string;
  quantity: string;
  closePreview: string;
  galleryPrevious: string;
  galleryNext: string;
  galleryPage: string;
  videoUnavailable: string;
  draftPreview: string;
  exitPreview: string;
  reset: string; closeFilter: string; categoriesLabel: string; priceLabel: string;
  priceFrom: string; priceTo: string; priceError: string; updating: string;
};
export function CatalogCollection({
  labels,
  cards,
  pagination,
  query,
  options,
  priceDomain,
}: {
  labels: Labels;
  cards: (CatalogCardProps & { id: string; item: CartItem; available: boolean; product: CatalogProduct })[];
  pagination: { page: number; totalPages: number; showPagination: boolean };
  query: CatalogQuery;
  options: {id:CollectionId; category:ProductCategory; title:string}[];
  priceDomain: {min:number; max:number} | null;
  preview?: boolean;
}) {
  return (
    <section className={styles.section} aria-labelledby="catalog-title">
      <div className={styles.intro}>
        <h1 id="catalog-title">{labels.title}</h1>
        <p>{labels.description}</p>
      </div>
      <p className={styles.notice} id="catalog-preview">
        {labels.notice}
      </p>
      <div className={styles.toolbar} aria-describedby="catalog-preview">
        <div className={styles.categories}>
          {([null, "bouquets", "balloons", "gifts"] as const).map(category => (
            <Link
              key={category ?? "all"}
              className={(query.filters.category ?? null) === category
                ? styles.selected : undefined}
              aria-current={(query.filters.category ?? null) === category
                ? "page" : undefined}
              href={{
                pathname: "/catalog",
                query: catalogQueryParams(query, {category}),
              }}
            >
              {category ? labels[category] : labels.all}
            </Link>
          ))}
        </div>
        <div className={styles.controls}>
          <CatalogControls labels={labels} query={query} options={options} priceDomain={priceDomain} />
          <span>{labels.count}</span>
        </div>
      </div>
      {cards.length === 0 && <p role="status">{labels.empty}</p>}
      <CatalogProductGrid cards={cards} labels={labels} />
      {pagination.showPagination && (
        <nav className={styles.pagination} aria-label={labels.pagination}>
          {pagination.page === 1 ? (
            <button disabled>{labels.previous}</button>
          ) : (
            <Link href={{ pathname: "/catalog", query: catalogQueryParams(query, { page: pagination.page - 1 }) }}>
              {labels.previous}
            </Link>
          )}
          {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, index) => Math.max(1, Math.min(pagination.page - 2, pagination.totalPages - 4)) + index).map((page) =>
            page === pagination.page ? (
              <span key={page} aria-current="page">
                {page}
              </span>
            ) : (
              <Link key={page} href={{ pathname: "/catalog", query: catalogQueryParams(query, { page }) }}>
                {page}
              </Link>
            ),
          )}
          {pagination.page === pagination.totalPages ? (
            <button disabled>{labels.next}</button>
          ) : (
            <Link href={{ pathname: "/catalog", query: catalogQueryParams(query, { page: pagination.page + 1 }) }}>
              {labels.next}
            </Link>
          )}
        </nav>
      )}
    </section>
  );
}
