import clsx from "clsx";
import type { VerticalCardProps } from "./VerticalCard.types";
import styles from "./VerticalCard.module.css";

export function VerticalCard({
  image,
  title,
  action,
  className,
  captionClassName,
}: VerticalCardProps) {
  return (
    <li className={clsx(styles.card, className)}>
      {image}

      <div className={clsx(styles.caption, captionClassName)}>
        {title}
        {action}
      </div>
    </li>
  );
}
