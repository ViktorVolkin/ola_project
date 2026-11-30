import type { WeddingsEditing } from "../WeddingsCommon/weddingsEditing";
import type { WeddingsImages } from "@/content/sanity/weddings";
import type { WeddingsContent } from "@/content/weddings";

import { weddingsImages } from "@/content/weddings";
import { Container } from "@/components/shared/Container/Container";
import { CategoryCard } from "@/components/shared/CategoryCard/CategoryCard";
import { EnquiryLink } from "@/components/widgets/EnquiryLink/EnquiryLink";
import type { WeddingsCategoriesBlockProps } from "./WeddingsCategoriesBlock.types";
import { CATEGORIES_TITLE_ID } from "../WeddingsCommon/WeddingsCommon.constants";
import styles from "./WeddingsCategoriesBlock.module.css";

export function WeddingsCategoriesBlock({
  items,
  label,
  images,
  editing,
  localItems,
}: WeddingsCategoriesBlockProps & {
  images: WeddingsImages;
  editing: WeddingsEditing;
  localItems: WeddingsContent["categories"];
}) {
  return (
    <section
      className={styles.categories}
      aria-labelledby={CATEGORIES_TITLE_ID}
      data-weddings-section="categories"
    >
      <h2
        id={CATEGORIES_TITLE_ID}
        data-sanity={editing("labels.categoriesLabel")}
        className={styles.hidden}
      >
        {label}
      </h2>

      <Container>
        <ul className={styles.grid}>
          {items.map((item) => (
            <CategoryCard
              key={item.id}
              image={{
                src: images[item.id]?.src ?? weddingsImages[item.id],
                alt: item.imageAlt,
                position: images[item.id]?.position,
                annotation: editing(`categories.${item.id}.photo`, true),
              }}
              title={<h3 data-sanity={editing(`categories.${item.id}.title`)}>{item.title}</h3>}
              description={
                <p data-sanity={editing(`categories.${item.id}.description`)}>{item.description}</p>
              }
              action={
                <EnquiryLink
                  variant="text"
                  icon="arrow-up-right"
                  subject={localItems.find((local) => local.id === item.id)?.title ?? item.title}
                >
                  <span className={styles.hidden}>{item.title}</span>
                </EnquiryLink>
              }
            />
          ))}
        </ul>
      </Container>
    </section>
  );
}
