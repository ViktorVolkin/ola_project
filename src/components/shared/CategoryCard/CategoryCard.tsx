import Image from "next/image";
import styles from "./CategoryCard.module.css";
import { CategoryCardProps } from "./CategoryCard.types";

export function CategoryCard({ image, title, description, action }: CategoryCardProps) {
  return (
    <li className={styles.card}>
      <div className={styles.photo}>
        <Image
          src={image.src}
          alt={image.alt}
          fill
          sizes="200px"
          className={styles.image}
          style={{
            objectPosition: image.position ?? "center",
          }}
          data-sanity={image.annotation}
        />
      </div>

      <div className={styles.copy}>
        <div className={styles.text}>
          {title}
          {description}
        </div>

        <div className={styles.action}>{action}</div>
      </div>
    </li>
  );
}
