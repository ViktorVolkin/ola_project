"use client";
import { useState } from "react";
import {
  ProductPresentation,
  type ProductLabels,
} from "@/components/widgets/ProductPresentation/ProductPresentation";
import { CatalogCard } from "@/components/shared/CatalogCard/CatalogCard";
import type { CatalogCardProps } from "@/components/shared/CatalogCard/CatalogCard.types";
import type { CartItem } from "@/components/shared/CartState/cartStore";

import { AddToCartButton } from "@/components/widgets/Cart/AddToCartButton";
import { Popup } from "@/components/shared/Popup";

import type { CatalogProduct } from "@/content/types/product";
import styles from "./CatalogProductGrid.module.css";

type Card = Omit<CatalogCardProps, "action" | "onPreview"> & {
  id: string;
  item: CartItem;
  available: boolean;
  product: CatalogProduct;
};
type Labels = ProductLabels & { unavailable: string; closePreview: string };
export function CatalogProductGrid({ cards, labels }: { cards: Card[]; labels: Labels }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [instance, setInstance] = useState(0);
  const selected = cards.find((card) => card.id === selectedId);
  if (selectedId !== null && !selected) {
    setSelectedId(null);
    setOpen(false);
  }
  return (
    <>
      <div className={styles.grid}>
        {cards.map((card) => (
          <CatalogCard
            key={card.id}
            {...card}
            onPreview={() => {
              setSelectedId(card.id);
              setInstance((n) => n + 1);
              setOpen(true);
            }}
            action={
              <AddToCartButton
                item={card.item}
                available={card.available}
                labels={{
                  add: labels.addToCart,
                  added: labels.added,
                  limit: labels.limit,
                  unavailable: labels.unavailable,
                }}
              />
            }
          />
        ))}
      </div>
      {selected && (
        <Popup
          title={selected.title}
          closeLabel={labels.closePreview}
          open={open}
          onOpenChange={setOpen}
          size="wide"
          className={styles.popup}
        >
          <ProductPresentation
            key={instance}
            product={selected.product}
            value={selected.value}
            labels={labels}
            popup
            open={open}
          />
        </Popup>
      )}
    </>
  );
}
