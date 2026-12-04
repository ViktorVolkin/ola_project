import Image from "next/image";
import { Link } from "@/i18n/navigation";
import styles from "./CatalogCard.module.css";
import { CatalogCardProps } from "./CatalogCard.types";

export function CatalogCard({
  title,
  image,
  imageAlt,
  imagePosition,
  value,
  detailsLabel,
  detailsHref,
  previewLabel,
  editing,
  action,
  onPreview,
}: CatalogCardProps) {
  return (
    <article className={styles.card}>
      <div className={styles.media} data-sanity={editing?.image}>
        {onPreview ? (
          <button
            type="button"
            className={styles.imageButton}
            onClick={onPreview}
            aria-label={`${previewLabel ?? detailsLabel}: ${title}`}
          >
            <Image
              src={image}
              alt={imageAlt}
              fill
              sizes="(max-width: 600px) 50vw, 25vw"
              style={{ objectPosition: imagePosition }}
            />{" "}
          </button>
        ) : (
          <Image
            src={image}
            alt={imageAlt}
            fill
            style={{ objectPosition: imagePosition }}
            sizes="
  (max-width: 600px) calc(50vw - 29px),
  (max-width: 1199px) calc(50vw - 46px),
  (max-width: 1600px) calc(25vw - 60px),
  340px
"
          />
        )}
      </div>
      <div className={styles.caption}>
        <h2 data-sanity={editing?.title}>
          {onPreview ? (
            <button
              type="button"
              className={styles.textButton}
              onClick={onPreview}
              aria-label={`${previewLabel ?? detailsLabel}: ${title}`}
            >
              {title}
            </button>
          ) : (
            title
          )}
        </h2>
        <p data-sanity={editing?.price}>{value}</p>
        {detailsHref ? (
          <Link className={styles.details} href={detailsHref}>
            {detailsLabel}
          </Link>
        ) : onPreview ? (
          <button type="button" className={styles.details} onClick={onPreview}>
            {detailsLabel}
          </button>
        ) : (
          <span className={styles.details}>{detailsLabel}</span>
        )}
        {action}
      </div>
    </article>
  );
}
