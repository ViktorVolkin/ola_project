// @vitest-environment jsdom
import { beforeEach, expect, it, vi } from "vitest";
import { createElement, act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { cartStore } from "@/components/shared/CartState/cartStore";

vi.mock("@/components/shared/Popup", () => ({ Popup: ({children}: {children: ReactNode}) => createElement("div", null, children) }));
vi.mock("next/image", () => ({ default: ({src, alt}: {src: string; alt: string}) => createElement("img", {src, alt}) }));
vi.mock("motion/react", () => ({ motion: { button: ({children, ...props}: {children: ReactNode; [key: string]: unknown}) => createElement("button", {"aria-label": props["aria-label"]}, children) } }));
import { CartIndicator } from "@/components/widgets/Cart/CartIndicator";

beforeEach(() => { localStorage.clear(); cartStore.getState().clearCart(); });
it("changes quantity, caps at 99, removes at zero, and renders a trusted CDN image", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  await cartStore.persist.rehydrate();
  cartStore.getState().addItem({productId:"a", variantId:null, title:"Rose", quantity:1, image:`https://cdn.sanity.io/images/zhn2ddaj/production/${"a".repeat(40)}-100x200.jpg?w=1920`, unitPriceCents:1200});
  const host = document.createElement("div"); document.body.appendChild(host);
  const root = createRoot(host);
  await act(async () => root.render(createElement(CartIndicator, {countLabel:"Cart {count}", locale:"en", labels:{title:"Cart",close:"Close",empty:"Empty",quantity:"Quantity",increase:"Increase {item}",decrease:"Decrease {item}",quote:"Quote",order:"Order",unavailable:"Unavailable"}})));
  expect(host.querySelector('img[src^="https://cdn.sanity.io"]')).not.toBeNull();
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
