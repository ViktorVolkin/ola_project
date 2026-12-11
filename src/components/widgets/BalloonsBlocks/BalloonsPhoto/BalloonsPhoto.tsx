import clsx from "clsx";
import {SanityResponsiveImage} from "@/components/shared/SanityResponsiveImage/SanityResponsiveImage";
import type {BalloonsImages} from "@/content/sanity/balloons";
import {requireCmsImage} from "@/content/sanity/image";
import type { CmsImage } from "@/content/sanity/image";
import styles from "./BalloonsPhoto.module.css";

type BalloonsPhotoProps = {
  kind: keyof BalloonsImages;
  alt: string;
  sizes: string;
  className?: string;
  eager?: boolean;
  image?: CmsImage;
  annotation?: string;
};

/** Keep native source imagery and its clipping geometry in one server-rendered boundary. */
export function BalloonsPhoto({
  kind,
  alt,
  sizes,
  className = "",
  eager = false,
  image,
  annotation,
}: BalloonsPhotoProps) {

  return (
    <div className={clsx(styles.frame, className)} data-balloon-photo={kind} data-sanity={annotation}>
      <div className={styles.imageFrame}>
        <SanityResponsiveImage
          src={requireCmsImage(image).src}
          alt={alt}
          fill
          sizes={sizes}
          loading={eager ? "eager" : "lazy"}
          fetchPriority={eager ? "high" : undefined}
          className={styles.image}
          style={image ? {objectPosition: image.position} : undefined}
        />
      </div>
    </div>
  );
}
