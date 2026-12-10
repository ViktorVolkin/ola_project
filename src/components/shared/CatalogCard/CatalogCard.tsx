import {SanityResponsiveImage as Image} from "@/components/shared/SanityResponsiveImage/SanityResponsiveImage";
import {productImageSource} from "@/components/shared/SanityResponsiveImage/productCrop";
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
  const cardImage = (
    <Image
      src={productImageSource(image, imagePosition)}
      alt={imageAlt}
      fill
      sizes="(max-width: 600px) calc(100vw - 42px), (max-width: 1199px) calc(50vw - 46px), min(340px, calc(25vw - 60px))"
      style={{ objectPosition: imagePosition }}
    />
  );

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
            {cardImage}
          </button>
        ) : (
          cardImage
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

        <div className={styles.actions}>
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

          {action != null && <div className={styles.action}>{action}</div>}
        </div>
      </div>
    </article>
  );
}
