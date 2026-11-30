import { createStore } from "zustand/vanilla";
import { createJSONStorage, persist } from "zustand/middleware";

export interface CartItem {
  productId: string;
  variantId: string | null;
  quantity: number;
  title: string;
  image: string;
  unitPriceCents: number | null;
}

export type CartItemInput = CartItem;

interface CartActions {
  addItem: (item: CartItemInput) => void;
  removeItem: (productId: string, variantId?: string | null) => void;
  setQuantity: (productId: string, variantId: string | null, quantity: number) => void;
  clearCart: () => void;
}

export interface CartState extends CartActions {
  items: CartItem[];
}

type PersistedCart = Pick<CartState, "items">;

export const MAX_CART_QUANTITY = 99;

const validQuantity = (quantity: number): boolean =>
  Number.isSafeInteger(quantity) && quantity >= 1 && quantity <= MAX_CART_QUANTITY;

const sameItem = (
  a: Pick<CartItem, "productId" | "variantId">,
  b: Pick<CartItem, "productId" | "variantId">,
): boolean => a.productId === b.productId && a.variantId === b.variantId;

function isValidCartItem(value: unknown): value is CartItem {
  if (typeof value !== "object" || value === null) return false;

  const item = value as Partial<CartItem>;

  return (
    typeof item.productId === "string" &&
    item.productId.length > 0 &&
    (item.variantId === null || typeof item.variantId === "string") &&
    validQuantity(item.quantity as number) &&
    typeof item.title === "string" &&
    typeof item.image === "string" &&
    (item.unitPriceCents === null ||
      (typeof item.unitPriceCents === "number" &&
        Number.isSafeInteger(item.unitPriceCents) &&
        item.unitPriceCents >= 0))
  );
}

function restoreItems(value: unknown): CartItem[] {
  if (!Array.isArray(value)) return [];

  const items: CartItem[] = [];

  for (const entry of value.slice(0, 100)) {
    if (!isValidCartItem(entry)) continue;
    if (items.some((item) => sameItem(item, entry))) continue;

    items.push({
      productId: entry.productId,
      variantId: entry.variantId,
      quantity: entry.quantity,
      title: entry.title,
      image: entry.image,
      unitPriceCents: entry.unitPriceCents,
    });
  }

  return items;
}

export const cartStore = createStore<CartState>()(
  persist(
    (set) => ({
      items: [],

      addItem: (item) => {
        if (!isValidCartItem(item)) return;

        set((state) => {
          const existing = state.items.find((current) => sameItem(current, item));

          if (existing) {
            return {
              items: state.items.map((current) =>
                sameItem(current, item)
                  ? {
                      ...current,
                      // Обновляем отображаемые данные товара.
                      title: item.title,
                      image: item.image,
                      unitPriceCents: item.unitPriceCents,
                      quantity: Math.min(MAX_CART_QUANTITY, current.quantity + item.quantity),
                    }
                  : current,
              ),
            };
          }

          return {
            items: [...state.items, { ...item }],
          };
        });
      },

      removeItem: (productId, variantId = null) =>
        set((state) => ({
          items: state.items.filter((item) => !sameItem(item, { productId, variantId })),
        })),

      setQuantity: (productId, variantId, quantity) => {
        if (!Number.isSafeInteger(quantity)) return;

        set((state) => ({
          items: state.items.flatMap((item) => {
            if (!sameItem(item, { productId, variantId })) {
              return [item];
            }

            // Количество 0 означает удаление позиции.
            if (quantity <= 0) return [];

            return [
              {
                ...item,
                quantity: Math.min(quantity, MAX_CART_QUANTITY),
              },
            ];
          }),
        }));
      },

      clearCart: () => set({ items: [] }),
    }),
    {
      name: "ola-cart",
      version: 1,

      storage: createJSONStorage<PersistedCart>(() => ({
        getItem: (name) => {
          try {
            const value = localStorage.getItem(name);
            if (value !== null) JSON.parse(value);
            return value;
          } catch { return null; }
        },
        setItem: (name, value) => { try { localStorage.setItem(name, value); } catch { /* Memory cart remains usable. */ } },
        removeItem: (name) => { try { localStorage.removeItem(name); } catch { /* Storage is unavailable. */ } },
      })),

      // Не читаем localStorage во время SSR.
      skipHydration: true,

      // Сохраняем только товары, не функции.
      partialize: (state) => ({
        items: state.items,
      }),

      // Не доверяем произвольной структуре из localStorage.
      merge: (persisted, current) => {
        const data = persisted as Partial<PersistedCart> | null;

        return {
          ...current,
          items: restoreItems(data?.items),
        };
      },
    },
  ),
);

// Данные только для интерфейса.
export function selectCartCount(state: CartState): number {
  return state.items.reduce((total, item) => total + item.quantity, 0);
}

export function selectCartSubtotalCents(state: CartState): number | null {
  if (state.items.some((item) => item.unitPriceCents === null)) {
    return null;
  }

  return state.items.reduce((total, item) => total + (item.unitPriceCents ?? 0) * item.quantity, 0);
}

export function selectOrderItems(state: CartState) {
  return state.items.map(({ productId, variantId, quantity }) => ({
    productId,
    variantId,
    quantity,
  }));
}
