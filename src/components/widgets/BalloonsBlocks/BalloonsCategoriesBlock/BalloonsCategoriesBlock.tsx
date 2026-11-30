import { balloonsImages, type BalloonsContent } from "@/content/balloons";
import { Container } from "@/components/shared/Container/Container";
import { CategoryCard } from "@/components/shared/CategoryCard/CategoryCard";
import { EnquiryLink } from "@/components/widgets/EnquiryLink/EnquiryLink";
import type { BalloonsImages } from "@/content/sanity/balloons";
import { BalloonsEditable, type BalloonsEditing } from "../balloonsEditing";
import styles from "./BalloonsCategoriesBlock.module.css";

export function BalloonsCategoriesBlock({
  items,
  label,
  images,
  editing,
  localItems,
}: {
  items: BalloonsContent["categories"];
  label: string;
  images: BalloonsImages;
  editing: BalloonsEditing;
  localItems: BalloonsContent["categories"];
}) {
  return (
    <section
      className={styles.section}
      aria-labelledby="balloons-categories-title"
      data-balloons-section="categories"
    >
      <h2 id="balloons-categories-title" className={styles.visuallyHidden}>
        <BalloonsEditable attribute={editing("labels.categoriesLabel")}>{label}</BalloonsEditable>
      </h2>

      <Container>
        <ul className={styles.grid}>
          {items.map((item) => (
            <CategoryCard
              key={item.id}
              image={{
                src: images[item.id]?.src ?? balloonsImages[item.id],
                alt: item.imageAlt,
                position: images[item.id]?.position,
                annotation: editing(`categories.${item.id}.photo`, true),
              }}
              title={
                <h3>
                  <BalloonsEditable attribute={editing(`categories.${item.id}.title`)}>
                    {item.title}
                  </BalloonsEditable>
                </h3>
              }
              description={
                <p>
                  <BalloonsEditable attribute={editing(`categories.${item.id}.description`)}>
                    {item.description}
                  </BalloonsEditable>
                </p>
              }
              action={
                <EnquiryLink
                  variant="text"
                  icon="arrow-up-right"
                  subject={localItems.find((local) => local.id === item.id)?.title ?? item.title}
                >
                  <span className={styles.visuallyHidden}>{item.title}</span>
                </EnquiryLink>
              }
            />
          ))}
        </ul>
      </Container>
    </section>
  );
}
