import type { CatalogProduct } from "@/content/types/product";
import { Link } from "@/i18n/navigation";
import { Container } from "@/components/shared/Container/Container";
import {
  ProductPresentation,
  type ProductLabels,
} from "@/components/widgets/ProductPresentation/ProductPresentation";
import styles from "./ProductDetailSection.module.css";

export function ProductDetailSection({
  product,
  value,
  labels,
}: {
  product: CatalogProduct;
  value: string;
  preview: boolean;
  labels: ProductLabels & {
    backToCatalog: string;
    draftPreview: string;
    exitPreview: string;
    notice: string;
  };
}) {
  return (
    <section className={styles.section}>
      <Container>
        <nav className={styles.navigation} aria-label={labels.backToCatalog}>
          <Link href="/catalog">{labels.backToCatalog}</Link>
        </nav>
        <ProductPresentation product={product} value={value} labels={labels} heading />
        <p className={styles.notice}>{labels.notice}</p>
      </Container>
    </section>
  );
}
