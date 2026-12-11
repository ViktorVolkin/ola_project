"use client";

import { useEffect, useState } from "react";
import { useStore } from "zustand";

import { cartStore, type CartState } from "./cartStore";

export function useCart<T>(selector: (state: CartState) => T): T {
  return useStore(cartStore, selector);
}

let hydration: Promise<void> | undefined;

export function useCartHydration(): boolean {
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    hydration ??= Promise.resolve(cartStore.persist.rehydrate()).then(() => undefined);
    void hydration.then(() => { if (active) setHydrated(true); });
    return () => { active = false; };
  }, []);

  return hydrated;
}
