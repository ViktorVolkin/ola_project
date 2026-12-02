import type { BalloonsContent } from "@/content/types/balloons";
import {requireCmsImage} from "@/content/sanity/image";
import { Container } from "@/components/shared/Container/Container";
import { CategoryCard } from "@/components/shared/CategoryCard/CategoryCard";
import { Link } from "@/i18n/navigation";
import type { BalloonsImages } from "@/content/sanity/balloons";
import { BalloonsEditable, type BalloonsEditing } from "../balloonsEditing";
import styles from "./BalloonsCategoriesBlock.module.css";

export function BalloonsCategoriesBlock({
  items,
  label,
  images,
  editing,
  browseLabel,

}: {
  items: BalloonsContent["categories"];
  label: string;
  images: BalloonsImages;
  editing: BalloonsEditing;
  browseLabel: string;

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
              href={{pathname: "/catalog", query: {category: item.id === "gifts" ? "gifts" : "balloons", collection: `balloons-category-${item.id}`}}}
              linkLabel={`${browseLabel}: ${item.title}`}
              image={{
                src: requireCmsImage(images[item.id]).src,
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
                <Link href={{pathname: "/catalog", query: {category: item.id === "gifts" ? "gifts" : "balloons", collection: `balloons-category-${item.id}`}}}>{browseLabel}<span className={styles.visuallyHidden}> — {item.title}</span></Link>
              }
            />
          ))}
        </ul>
      </Container>
    </section>
  );
}
