import { Link } from "@/i18n/navigation";
import { CatalogCard } from "@/components/shared/CatalogCard/CatalogCard";
import type { CatalogCardProps } from "@/components/shared/CatalogCard/CatalogCard.types";
import { AddToCartButton } from "@/components/widgets/Cart/AddToCartButton";
import type { CartItem } from "@/components/shared/CartState/cartStore";
import styles from "./CatalogCollection.module.css";

type Labels = {
  title: string;
  description: string;
  notice: string;
  all: string;
  bouquets: string;
  balloons: string;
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
};
export function CatalogCollection({
  labels,
  cards,
  pagination,
}: {
  labels: Labels;
  cards: (CatalogCardProps & { id: string; item: CartItem; available: boolean })[];
  pagination: { page: number; totalPages: number; showPagination: boolean };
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
          <span className={styles.selected}>{labels.all}</span>
          <button disabled>{labels.bouquets}</button>
          <button disabled>{labels.balloons}</button>
        </div>
        <div className={styles.controls}>
          <button disabled>{labels.filter}</button>
          <button disabled>{labels.sort}</button>
          <span>{labels.count}</span>
        </div>
      </div>
      <div className={styles.grid}>
        {cards.map(({ id, item, available, ...card }) => (
          <CatalogCard
            key={id}
            {...card}
            action={
              <AddToCartButton
                item={item}
                available={available}
                labels={{
                  add: labels.addToCart,
                  added: labels.added,
                  limit: labels.limit,
                  unavailable: labels.unavailable,
                }}
              />
            }
          />
        ))}
      </div>
      {pagination.showPagination && (
        <nav className={styles.pagination} aria-label={labels.pagination}>
          {pagination.page === 1 ? (
            <button disabled>{labels.previous}</button>
          ) : (
            <Link href={{ pathname: "/catalog", query: { page: String(pagination.page - 1) } }}>
              {labels.previous}
            </Link>
          )}
          {Array.from({ length: pagination.totalPages }, (_, index) => index + 1).map((page) =>
            page === pagination.page ? (
              <span key={page} aria-current="page">
                {page}
              </span>
            ) : (
              <Link key={page} href={{ pathname: "/catalog", query: { page: String(page) } }}>
                {page}
              </Link>
            ),
          )}
          {pagination.page === pagination.totalPages ? (
            <button disabled>{labels.next}</button>
          ) : (
            <Link href={{ pathname: "/catalog", query: { page: String(pagination.page + 1) } }}>
              {labels.next}
            </Link>
          )}
        </nav>
      )}
    </section>
  );
}
