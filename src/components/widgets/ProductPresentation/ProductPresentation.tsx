"use client";

import {coverImageSizes} from "@/components/shared/SanityResponsiveImage/coverImageSizes";

import { useEffect, useRef, useState } from "react";
import {SanityResponsiveImage as Image} from "@/components/shared/SanityResponsiveImage/SanityResponsiveImage";
import {productImageSource} from "@/components/shared/SanityResponsiveImage/productCrop";
import { Link } from "@/i18n/navigation";
import { Slider } from "@/components/shared/Slider/Slider";
import { QuantityStepper } from "@/components/shared/QuantityStepper/QuantityStepper";
import { MAX_CART_QUANTITY } from "@/components/shared/CartState/cartStore";
import { useCart, useCartHydration } from "@/components/shared/CartState/useCart";
import type { CatalogProduct } from "@/content/types/product";
import styles from "./ProductPresentation.module.css";

export type ProductLabels = {
  addToCart: string;
  added: string;
  limit: string;
  quantity: string;
  galleryPrevious: string;
  galleryNext: string;
  galleryPage: string;
  videoUnavailable: string;
};

function GalleryVideo({media, unavailable}: {media: Extract<CatalogProduct["images"][number], {type: "video"}>; unavailable: string}) {
  const [failed, setFailed] = useState(false);
  return <>
    <video className={`swiper-no-swiping ${styles.video}`} aria-label={media.description} controls playsInline preload="metadata" poster={media.poster?.src} onError={() => setFailed(true)}>
      <source src={media.src} type={media.mimeType} onError={() => setFailed(true)} />
      {unavailable}
    </video>
    {failed && <span className={styles.videoError} role="status">{unavailable}</span>}
  </>;
}

/** Shared CMS gallery, description, price and purchase state for dialog and page.
 * A Client Component is still server-rendered; only cart/gallery behavior hydrates. */
export function ProductPresentation({
  product,
  value,
  labels,
  heading = false,
  detailsHref,
  detailsLabel,
  popup = false,
  open = true,
}: {
  product: CatalogProduct;
  value: string;
  labels: ProductLabels;
  heading?: boolean;
  detailsHref?: string;
  detailsLabel?: string;
  popup?: boolean;
  open?: boolean;
}) {
  const galleryRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const videos = galleryRef.current?.querySelectorAll("video");
    return () => { videos?.forEach(video => video.pause()); };
  }, [product.id]);
  useEffect(() => {
    if (!open) galleryRef.current?.querySelectorAll("video").forEach(video => video.pause());
  }, [open]);
  const [quantity, setQuantity] = useState(1);
  const [feedback, setFeedback] = useState("");
  const hydrated = useCartHydration();
  const existing = useCart(
    (state) =>
      state.items.find((item) => item.productId === product.id && item.variantId === null)
        ?.quantity ?? 0,
  );
  const addItem = useCart((state) => state.addItem);
  const photos = product.images.map((media, index) => media.type === "video" ? (
    <div className={styles.photo} key={`${media.src}-${index}`} data-sanity={product.editing?.images[index]}>
      <GalleryVideo media={media} unavailable={labels.videoUnavailable} />
    </div>
  ) : (
    <div
      className={styles.photo}
      key={`${media.image.src}-${index}`}
      data-sanity={product.editing?.images[index]}
    >
      <Image
        src={popup ? media.image.src : productImageSource(media.image.src, media.image.position)}
        alt={media.alt}
        fill
        sizes={popup
          ? coverImageSizes(media.image.src, [
              {media: "(max-width: 900px)", width: "calc(100vw - 32px)", height: "calc(calc(100vw - 32px) * 6 / 5)"},
              {width: "calc(min(calc(100vw - 32px), clamp(1280px, calc(33.333333vw + 800px), 1440px)) / 2 - 16px)", height: "calc(calc(min(calc(100vw - 32px), clamp(1280px, calc(33.333333vw + 800px), 1440px)) / 2 - 16px) * 6 / 5)"},
            ])
          : coverImageSizes(productImageSource(media.image.src, media.image.position), [
              {media: "(max-width: 600px)", width: "min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px)))", height: "calc(min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) * 6 / 5)"},
              {width: "calc((min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - clamp(24px, 4vw, 64px)) / 2)", height: "calc(calc((min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - clamp(24px, 4vw, 64px)) / 2) * 6 / 5)"},
            ])}
        style={{ objectPosition: media.image.position }}
      />
    </div>
  ));
  return (
    <div className={`${styles.body} ${popup ? styles.popup : ""}`}>
      <div className={styles.gallery} ref={galleryRef}>
        {photos.length === 1 ? (
          photos[0]
        ) : (
          <Slider
            navigation
            onSlideChange={(swiper) => {
              swiper.slides.forEach((slide, index) => {
                if (index !== swiper.activeIndex) slide.querySelectorAll("video").forEach(video => video.pause());
              });
            }}
            pagination={{ clickable: true }}
            a11y={{
              prevSlideMessage: labels.galleryPrevious,
              nextSlideMessage: labels.galleryNext,
              paginationBulletMessage: labels.galleryPage,
            }}
          >
            {photos}
          </Slider>
        )}
      </div>
      <div className={styles.details}>
        {heading && <h1 data-sanity={product.editing?.title}>{product.title}</h1>}
        {popup && <h2 data-sanity={product.editing?.title}>{product.title}</h2>}
        {popup && (
          <p className={styles.price} data-sanity={product.editing?.price}>
            {value}
          </p>
        )}
        <p className={styles.description} data-sanity={product.editing?.description}>
          {product.description}
        </p>
        {!popup && (
          <p className={styles.price} data-sanity={product.editing?.price}>
            {value}
          </p>
        )}
        <QuantityStepper value={quantity} min={1} max={MAX_CART_QUANTITY} onChange={setQuantity} labels={{quantity: labels.quantity, decrease: `${labels.quantity} −`, increase: `${labels.quantity} +`}} />
        <button
          className={styles.purchase}
          type="button"
          disabled={!hydrated || existing >= MAX_CART_QUANTITY}
          onClick={() => {
            addItem({
              productId: product.id,
              variantId: null,
              quantity,
              title: product.title,
              image: product.image.src,
              unitPriceCents: product.priceCents,
            });
            setFeedback(existing + quantity >= MAX_CART_QUANTITY ? labels.limit : labels.added);
          }}
        >
          {existing >= MAX_CART_QUANTITY ? labels.limit : labels.addToCart}
        </button>
        <span role="status">{feedback}</span>
        {detailsHref && (
          <Link className={styles.detailLink} href={detailsHref}>
            {detailsLabel}
          </Link>
        )}
      </div>
    </div>
  );
}
