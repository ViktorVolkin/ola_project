// @vitest-environment jsdom
import {act, createElement} from "react";
import {createRoot} from "react-dom/client";
import {expect, it} from "vitest";
import {CartIndicator} from "@/components/widgets/Cart/CartIndicator";
import {cartStore} from "@/components/shared/CartState/cartStore";

const labels = {title:"Cart", close:"Close", empty:"Empty", quantity:"Quantity", increase:"Increase {item}", decrease:"Decrease {item}", quote:"On request", order:"Order with operator", unavailable:"Not available yet"};
it("opens the shared cart dialog, reflects live items and never submits", async () => {
  (globalThis as typeof globalThis & {IS_REACT_ACT_ENVIRONMENT:boolean}).IS_REACT_ACT_ENVIRONMENT = true;
  localStorage.clear();
  cartStore.getState().clearCart();
  await cartStore.persist.rehydrate();
  const host = document.createElement("div"); document.body.append(host);
  const root = createRoot(host);
  await act(async () => root.render(createElement(CartIndicator, {countLabel:"Cart items: {count}", locale:"en", labels})));
  const trigger = host.querySelector("button")!;
  expect(trigger.getAttribute("aria-label")).toBe("Cart items: 0");
  await act(async () => trigger.click());
  let dialog = document.querySelector('[role="dialog"]')!;
  expect(dialog.textContent).toContain("Empty");
  expect((dialog.querySelector('button:disabled') as HTMLButtonElement).textContent).toContain("Order with operator");
  await act(async () => { cartStore.getState().addItem({productId:"one", variantId:null, title:"A long product title", image:"/assets/example.jpg", quantity:2, unitPriceCents:0}); cartStore.getState().addItem({productId:"two", variantId:"v", title:"Quote item", image:"https://example.com/x.jpg", quantity:3, unitPriceCents:null}); });
  expect(trigger.getAttribute("aria-label")).toBe("Cart items: 5");
  dialog = document.querySelector('[role="dialog"]')!;
  expect(dialog.textContent).toContain("A long product title");
  expect(dialog.querySelector(
    'input[aria-label="Quantity: A long product title"]'
  )).not.toBeNull();
  expect(dialog.querySelector('[aria-label="Decrease A long product title"]')).not.toBeNull();
  expect(dialog.querySelector<HTMLInputElement>(
    'input[aria-label="Quantity: A long product title"]'
  )?.value).toBe("2");
  expect(dialog.textContent).toContain("€0.00");
  expect(dialog.textContent).toContain("On request");
  expect(dialog.querySelectorAll("img")).toHaveLength(1);
  const before = localStorage.getItem("ola-cart");
  await act(async () => (dialog.querySelector('[aria-label="Close"]') as HTMLElement).click());
  expect(document.querySelector('[role="dialog"]')).toBeNull();
  expect(localStorage.getItem("ola-cart")).toBe(before);
  expect(document.activeElement).toBe(trigger);
  await act(async () => trigger.click());
  await act(async () => document.dispatchEvent(new KeyboardEvent("keydown", {key:"Escape", bubbles:true})));
  expect(document.querySelector('[role="dialog"]')).toBeNull();
  expect(localStorage.getItem("ola-cart")).toBe(before);
  await act(async () => root.unmount()); host.remove();
});


it("provides localized labels and EUR formatting for each supported locale", async () => {
  Object.assign(globalThis, {IS_REACT_ACT_ENVIRONMENT: true});
  localStorage.clear();
  cartStore.getState().clearCart();
  await cartStore.persist.rehydrate();

  cartStore.getState().addItem({
    productId: "localized-test",
    variantId: null,
    title: "Test product",
    image: "/assets/example.jpg",
    quantity: 1,
    unitPriceCents: 0,
  });

  const messages = await Promise.all([import("@/i18n/messages/en.json"), import("@/i18n/messages/ru.json"), import("@/i18n/messages/sr.json")]);
  for (const [index, locale] of ["en", "ru", "sr"].entries()) {
    const cart = messages[index].Cart;
    const host = document.createElement("div"); document.body.append(host);
    const root = createRoot(host);
    await act(async () => root.render(createElement(CartIndicator, {countLabel: cart.countLabel, locale, labels: cart})));
    await act(async () => host.querySelector("button")!.click());
    const dialog = document.querySelector('[role="dialog"]')!;
    expect(dialog.textContent).toContain(cart.title);
    expect(dialog.textContent).toContain(cart.unavailable);
    expect(dialog.textContent).toContain(new Intl.NumberFormat(locale, {style:"currency", currency:"EUR"}).format(0));
    expect((dialog.querySelector('button:disabled') as HTMLButtonElement).textContent).toBe(cart.order);
    await act(async () => root.unmount()); host.remove();
  }
});
