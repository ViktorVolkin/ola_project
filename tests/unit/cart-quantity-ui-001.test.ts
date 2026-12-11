// @vitest-environment jsdom
import { beforeEach, expect, it, vi } from "vitest";
import { createElement, act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { cartStore } from "@/components/shared/CartState/cartStore";

vi.mock("@/components/shared/Popup", () => ({ Popup: ({children}: {children: ReactNode}) => createElement("div", null, children) }));
vi.mock("next/image", async (importOriginal) => ({
  ...await importOriginal<typeof import("next/image")>(),
  default: ({src, alt}: {src: string; alt: string}) => createElement("img", {src, alt}),
}));
vi.mock("motion/react", () => ({ motion: { button: ({children, ...props}: {children: ReactNode; [key: string]: unknown}) => createElement("button", {"aria-label": props["aria-label"]}, children) } }));
import { CartIndicator } from "@/components/widgets/Cart/CartIndicator";

beforeEach(() => { localStorage.clear(); cartStore.getState().clearCart(); });
it.each(["production", "staging"])("restores a %s cart, changes quantity, caps at 99, removes at zero, and renders the migrated image", async dataset => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const savedImage = `https://cdn.sanity.io/images/zhn2ddaj/${dataset}/${"a".repeat(40)}-100x200.jpg?w=1920`;
  localStorage.setItem("ola-cart", JSON.stringify({state: {items: [{productId:"a", variantId:null, title:"Rose", quantity:1, image:savedImage, unitPriceCents:1200}]}, version:1}));
  await cartStore.persist.rehydrate();
  const host = document.createElement("div"); document.body.appendChild(host);
  const root = createRoot(host);
  await act(async () => root.render(createElement(CartIndicator, {countLabel:"Cart {count}", locale:"en", labels:{title:"Cart",close:"Close",empty:"Empty",quantity:"Quantity",increase:"Increase {item}",decrease:"Decrease {item}",quote:"Quote",order:"Order",unavailable:"Unavailable"}})));
  const base = `https://cdn.sanity.io/images/zhn2ddaj/staging/${"a".repeat(40)}-100x200.jpg`;
  const bounded = process.env.NEXT_PUBLIC_OLA_SANITY_DIRECT === "1" &&
    process.env.NEXT_PUBLIC_OLA_BOUNDED_SRCSET === "1";
  const renderedImage = host.querySelector('img[src^="https://cdn.sanity.io"]');
  expect(renderedImage?.getAttribute("src")).toBe(bounded ? `${base}?w=100&fit=max&auto=format&q=85` : `${base}?w=1920`);
  if (bounded) {
    expect(renderedImage?.getAttribute("srcset")).toContain(`${base}?w=100&fit=max&auto=format&q=85 100w`);
  }
  expect(cartStore.getState().items[0].image).toBe(savedImage);
  const plus = host.querySelector<HTMLButtonElement>('[aria-label="Increase Rose"]')!;
  await act(async () => plus.click());
  expect(cartStore.getState().items[0].quantity).toBe(2);
  expect(host.textContent).toContain("2 ×");
  await act(async () => cartStore.getState().setQuantity("a", null, 99));
  expect(plus.disabled).toBe(true);
  await act(async () => cartStore.getState().setQuantity("a", null, 1));
  const minus = host.querySelector<HTMLButtonElement>('[aria-label="Decrease Rose"]')!;
  await act(async () => minus.click());
  expect(cartStore.getState().items).toEqual([]);
  expect(host.textContent).toContain("Empty");
  expect(host.contains(document.activeElement)).toBe(true);
  await act(async () => root.unmount()); host.remove();
});
