import {coverImageSizes} from "@/components/shared/SanityResponsiveImage/coverImageSizes";
import {SanityResponsiveImage} from "@/components/shared/SanityResponsiveImage/SanityResponsiveImage";
import {Link} from "@/i18n/navigation";
import styles from "./CategoryCard.module.css";
import { CategoryCardProps } from "./CategoryCard.types";

export function CategoryCard({ image, title, description, action, href, linkLabel, fullCard }: CategoryCardProps) {
  const photo = <SanityResponsiveImage src={image.src} alt={image.alt} fill sizes={typeof image.src === "string"
    ? coverImageSizes(image.src, [
        {width: "136px", height: "320px"},
      ])
    : "136px"} className={styles.image} style={{objectPosition: image.position ?? "center"}} data-sanity={image.annotation} />;
  if (fullCard && href) return (
    <li className={styles.card}>
      <Link href={href} aria-label={linkLabel} className={styles.fullCard}>
        <div className={styles.photo}>{photo}</div>
        <div className={styles.copy}><div className={styles.text}>{title}{description}</div></div>
      </Link>
    </li>
  );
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
