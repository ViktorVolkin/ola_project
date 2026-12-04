import type { WeddingsEditing } from "../WeddingsCommon/weddingsEditing";
import type { WeddingsImages } from "@/content/sanity/weddings";


import {requireCmsImage} from "@/content/sanity/image";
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

}: WeddingsCategoriesBlockProps & {
  images: WeddingsImages;
  editing: WeddingsEditing;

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
                src: requireCmsImage(images[item.id]).src,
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
                  subject={item.title}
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
