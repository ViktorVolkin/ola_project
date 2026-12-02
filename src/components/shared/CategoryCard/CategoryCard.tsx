import Image from "next/image";
import {Link} from "@/i18n/navigation";
import styles from "./CategoryCard.module.css";
import { CategoryCardProps } from "./CategoryCard.types";

export function CategoryCard({ image, title, description, action, href, linkLabel }: CategoryCardProps) {
  const photo = <Image src={image.src} alt={image.alt} fill sizes="200px" className={styles.image} style={{objectPosition: image.position ?? "center"}} data-sanity={image.annotation} />;
  return (
    <li className={styles.card}>
      <div className={styles.photo}>
        {href ? <Link href={href} aria-label={linkLabel}>{photo}</Link> : photo}
      </div>

      <div className={styles.copy}>
        <div className={styles.text}>
          {href ? <Link href={href}>{title}</Link> : title}
          {description}
        </div>

        <div className={styles.action}>{action}</div>
      </div>
    </li>
  );
}
