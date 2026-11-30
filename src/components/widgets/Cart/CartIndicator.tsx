"use client";
import Image from "next/image";
import { Popup } from "@/components/shared/Popup";
import { selectCartCount } from "@/components/shared/CartState/cartStore";
import { useCart, useCartHydration } from "@/components/shared/CartState/useCart";
import styles from "./Cart.module.css";
import { motion } from "motion/react";

type Labels = {
  title: string;
  close: string;
  empty: string;
  quantity: string;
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
          aria-label={countLabel.replace("{count}", String(visibleCount))}
          initial={{ backgroundColor: "rgba(0, 0, 0, 0)" }}
          whileHover={{ backgroundColor: "var(--color-blush)" }}
          transition={{ duration: 0.2 }}
        >
          <Image src="/assets/icons/cart.svg" alt="" width={24} height={24} />
          <span aria-hidden="true">{visibleCount}</span>
        </motion.button>
      }
    >
      <div className={styles.list}>
        {!hydrated || items.length === 0 ? (
          <p>{labels.empty}</p>
        ) : (
          <ul>
            {items.map((item) => (
              <li className={styles.row} key={JSON.stringify([item.productId, item.variantId])}>
                <div className={styles.image}>
                  {/^\/assets\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_.-]+$/.test(item.image) &&
                    !item.image.includes("..") && (
                      <Image src={item.image} alt="" width={64} height={64} sizes="64px" />
                    )}
                </div>
                <div className={styles.details}>
                  <div className={styles.itemTitle} title={item.title}>
                    {item.title}
                  </div>
                  <div className={styles.quantity}>
                    {labels.quantity}: {item.quantity}
                  </div>
                  <div className={styles.price}>
                    {item.unitPriceCents === null
                      ? labels.quote
                      : `${item.quantity} × ${currency.format(item.unitPriceCents / 100)}`}
                  </div>
                </div>
              </li>
            ))}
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
