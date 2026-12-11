import Link from "next/link";
import clsx from "clsx";
import type { CardLinkProps } from "./CardLink.types";
import styles from "./CardLink.module.css";

export function CardLink({
  children,
  className,
  ...props
}: CardLinkProps) {
  return (
    <Link
      {...props}
      className={clsx(styles.link, className)}
    >
      {children}
    </Link>
  );
}
