import clsx from "clsx";
import { Link } from "@/i18n/navigation";
import type { VerticalCardProps } from "./VerticalCard.types";
import styles from "./VerticalCard.module.css";

export function VerticalCard({
  image,
  title,
  className,
  captionClassName,
  href,
  linkLabel,
}: VerticalCardProps) {
  const contents = (
    <>
      {image}
      <div className={clsx(styles.caption, captionClassName)}>{title}</div>
    </>
  );

  return (
    <li className={clsx(styles.card, className)}>
      {href ? (
        <Link href={href} aria-label={linkLabel} className={styles.fullCard}>
          {contents}
        </Link>
      ) : (
        contents
      )}
    </li>
  );
}
