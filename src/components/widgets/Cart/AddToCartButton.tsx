"use client";
import { useState } from "react";
import { MAX_CART_QUANTITY, type CartItem } from "@/components/shared/CartState/cartStore";
import { useCart, useCartHydration } from "@/components/shared/CartState/useCart";
import styles from "./Cart.module.css";

type Labels = { add: string; added: string; limit: string; unavailable: string };
export function AddToCartButton({
  item,
  available,
  labels,
}: {
  item: CartItem;
  available: boolean;
  labels: Labels;
}) {
  const hydrated = useCartHydration();
  const quantity = useCart(
    (state) =>
      state.items.find(
        (current) => current.productId === item.productId && current.variantId === item.variantId,
      )?.quantity ?? 0,
  );
  const addItem = useCart((state) => state.addItem);
  const [feedback, setFeedback] = useState("");
  const atLimit = quantity >= MAX_CART_QUANTITY;
  return (
    <div>
      <button
        className={styles.add}
        data-testid="cart-add"
        type="button"
        disabled={!hydrated || !available || atLimit}
        aria-label={`${!available ? labels.unavailable : atLimit ? labels.limit : labels.add}: ${item.title}`}
        onClick={() => {
          addItem(item);
          setFeedback(labels.added);
        }}
      >
        {!available ? labels.unavailable : atLimit ? labels.limit : labels.add}
      </button>
      <span className={styles.feedback} role="status">
        {feedback}
      </span>
    </div>
  );
}
