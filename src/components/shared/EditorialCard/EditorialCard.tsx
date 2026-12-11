import type {HTMLAttributes, ReactNode, ComponentProps} from "react";
import clsx from "clsx";
import { Link } from "@/i18n/navigation";
import styles from "./EditorialCard.module.css";

type EditorialCardProps = Omit<HTMLAttributes<HTMLElement>, "title" | "children"> & {
  media: ReactNode;
  title: ReactNode;
  action?: ReactNode;
  href?: ComponentProps<typeof Link>["href"];
  linkLabel?: string;
  photoClassName: string;
  photoAnnotation?: string;
  captionClassName?: string;
};

/** The caller owns image delivery, heading, action and any editing annotations. */
export function EditorialCard({media, title, action, href, linkLabel, photoClassName, photoAnnotation, captionClassName, className, ...props}: EditorialCardProps) {
  const caption = <>{title}{action}</>;
  const contents = <><div className={clsx(styles.photo, photoClassName)} data-sanity={photoAnnotation}>{media}</div>{captionClassName ? <div className={clsx(styles.caption, captionClassName)}>{caption}</div> : caption}</>;
  return (
    <article {...props} className={clsx(styles.card, className)}>
      {href ? <Link href={href} aria-label={linkLabel} className={styles.fullCard}>{contents}</Link> : contents}
    </article>
  );
}
