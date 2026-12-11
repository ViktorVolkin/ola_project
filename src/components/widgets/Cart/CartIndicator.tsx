"use client";

import {coverImageSizes} from "@/components/shared/SanityResponsiveImage/coverImageSizes";
import {SanityResponsiveImage as Image} from "@/components/shared/SanityResponsiveImage/SanityResponsiveImage";
import { useRef } from "react";
import { Popup } from "@/components/shared/Popup";
import { QuantityStepper } from "@/components/shared/QuantityStepper/QuantityStepper";
import { MAX_CART_QUANTITY, selectCartCount } from "@/components/shared/CartState/cartStore";
import { useCart, useCartHydration } from "@/components/shared/CartState/useCart";
import { cartImageSrc } from "./cartImage";
import styles from "./Cart.module.css";
import { motion } from "motion/react";

type Labels = {
  title: string;
  close: string;
  empty: string;
  quantity: string;
  increase: string;
  decrease: string;
  quote: string;
  order: string;
  unavailable: string;
};

export function CartIndicator({
  countLabel,
  locale,
  labels,
}: {
  countLabel: string;
  locale: string;
  labels: Labels;
}) {
  const hydrated = useCartHydration();
  const count = useCart(selectCartCount);
  const items = useCart((state) => state.items);
  const setQuantity = useCart((state) => state.setQuantity);
  const listRef = useRef<HTMLDivElement>(null);
  const visibleCount = hydrated ? count : 0;
  const currency = new Intl.NumberFormat(locale, { style: "currency", currency: "EUR" });
  return (
    <Popup
      title={labels.title}
      closeLabel={labels.close}
      className={styles.drawer}
      trigger={
        <motion.button
          type="button"
          className={styles.indicator}
          data-testid="cart-trigger"
          aria-label={countLabel.replace("{count}", String(visibleCount))}
          initial={{ backgroundColor: "rgba(0, 0, 0, 0)" }}
          whileHover={{ backgroundColor: "var(--color-blush)" }}
          transition={{ duration: 0.2 }}
        >
          <Image src="/assets/icons/cart.svg" alt="" width={24} height={24} />
          <span aria-hidden="true" data-testid="cart-count">{visibleCount}</span>
        </motion.button>
      }
    >
      <div className={styles.list} ref={listRef} tabIndex={-1}>
        {!hydrated || items.length === 0 ? (
          <p>{labels.empty}</p>
        ) : (
          <ul>
            {items.map((item) => {
              const imageSrc = cartImageSrc(item.image);
              return (
                <li className={styles.row} data-testid="cart-item" key={JSON.stringify([item.productId, item.variantId])}>
                  <div className={styles.image}>
                    {imageSrc !== null && (
                        <Image src={imageSrc} alt="" width={64} height={64} sizes={coverImageSizes(imageSrc, [
            {width: "64px", height: "64px"},
          ])} />
                      )}
                  </div>
                  <div className={styles.details}>
                    <div className={styles.itemTitle} title={item.title}>
                      {item.title}
                    </div>
                    <div className={styles.quantity}>
                      <QuantityStepper value={item.quantity} min={0} max={MAX_CART_QUANTITY} labels={{quantity: `${labels.quantity}: ${item.title}`, decrease: labels.decrease.replace("{item}", item.title), increase: labels.increase.replace("{item}", item.title)}} onChange={(next) => {
                        if (next === 0) listRef.current?.focus();
                        setQuantity(item.productId, item.variantId, next);
                      }} />
                    </div>
                    <div className={styles.price}>
                      {item.unitPriceCents === null
                        ? labels.quote
                        : `${item.quantity} × ${currency.format(item.unitPriceCents / 100)}`}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <div className={styles.footer}>
        <button type="button" disabled>
          {labels.order}
        </button>
        <p>{labels.unavailable}</p>
      </div>
    </Popup>
  );
}
