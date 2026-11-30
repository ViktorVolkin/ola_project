import Image from "next/image";
import styles from "./CatalogCard.module.css";
import { CatalogCardProps } from "./CatalogCard.types";

export function CatalogCard({
  title,
  image,
  imageAlt,
  value,
  detailsLabel,
  action,
}: CatalogCardProps) {
  return (
    <article className={styles.card}>
      <div className={styles.media}>
        <Image
          src={image}
          alt={imageAlt}
          fill
          sizes="
  (max-width: 600px) calc(50vw - 29px),
  (max-width: 1199px) calc(50vw - 46px),
  (max-width: 1600px) calc(25vw - 60px),
  340px
"
        />
      </div>
      <div className={styles.caption}>
        <h2>{title}</h2>
        <p>{value}</p>
        <span className={styles.details}>{detailsLabel}</span>
        {action}
      </div>
    </article>
  );
}
