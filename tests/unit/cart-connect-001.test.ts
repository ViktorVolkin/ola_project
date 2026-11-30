import { beforeEach, describe, expect, it, vi } from "vitest";

const item = { productId: "soft", variantId: null, quantity: 1, title: "Demo", image: "/demo.jpg", unitPriceCents: 5800 };
let data: Map<string, string>;
beforeEach(() => {
  vi.resetModules();
  data = new Map();
  vi.stubGlobal("localStorage", { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => data.set(key, value), removeItem: (key: string) => data.delete(key) });
});
describe("existing persisted cart", () => {
  it("merges quantities, caps, handles quote, removal, and persists only items across a fresh import", async () => {
    const first = await import("@/components/shared/CartState/cartStore");
    await first.cartStore.persist.rehydrate();
    first.cartStore.getState().addItem(item);
    first.cartStore.getState().addItem(item);
    first.cartStore.getState().addItem({ ...item, productId: "wild", unitPriceCents: null });
    expect(first.selectCartCount(first.cartStore.getState())).toBe(3);
    expect(first.selectCartSubtotalCents(first.cartStore.getState())).toBeNull();
    expect(Object.keys(JSON.parse(data.get("ola-cart")!).state)).toEqual(["items"]);
    vi.resetModules();
    const second = await import("@/components/shared/CartState/cartStore");
    expect(second.selectCartCount(second.cartStore.getState())).toBe(0);
    await second.cartStore.persist.rehydrate();
    expect(second.selectCartCount(second.cartStore.getState())).toBe(3);
    second.cartStore.getState().setQuantity("soft", null, 1000);
    expect(second.cartStore.getState().items[0].quantity).toBe(99);
    second.cartStore.getState().setQuantity("soft", null, 0);
    second.cartStore.getState().removeItem("wild");
    expect(second.cartStore.getState().items).toEqual([]);
  });
  it("validates persisted items and deduplicates", async () => {
    data.set("ola-cart", JSON.stringify({ state: { items: [item, item, { ...item, quantity: -1 }] }, version: 1 }));
    const { cartStore } = await import("@/components/shared/CartState/cartStore");
    await cartStore.persist.rehydrate();
    expect(cartStore.getState().items).toEqual([item]);
  });
  it("survives corrupt and blocked storage and leaves an in-memory cart", async () => {
    data.set("ola-cart", "{");
    const { cartStore } = await import("@/components/shared/CartState/cartStore");
    await cartStore.persist.rehydrate();
    expect(cartStore.persist.hasHydrated()).toBe(true);
    vi.stubGlobal("localStorage", { getItem: () => { throw Error("blocked"); }, setItem: () => { throw Error("quota"); }, removeItem: () => { throw Error("blocked"); } });
    expect(() => cartStore.getState().addItem(item)).not.toThrow();
    expect(cartStore.getState().items).toEqual([item]);
  });
  it("reexports the same singleton", async () => {
    const canonical = await import("@/components/shared/CartState/cartStore");
    const compatible = await import("@/app/stores/cartStore");
    expect(compatible.cartStore).toBe(canonical.cartStore);
  });
});


it("renders a deterministic zero cart button on the server", async () => {
  const { createElement } = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { CartIndicator } = await import("@/components/widgets/Cart/CartIndicator");
  const html = renderToStaticMarkup(createElement(CartIndicator, { countLabel: "Cart items: {count}", locale: "en", labels: {title:"Cart", close:"Close", empty:"Empty", quantity:"Quantity", quote:"On request", order:"Order", unavailable:"Unavailable"} }));
  expect(html).toContain('aria-label="Cart items: 0"');
  expect(html).toContain('/assets/icons/cart.svg');
  expect(html).toContain('<button');
  expect(html).not.toContain('<a ');
});

it("keeps each localized preview notice aligned with local-cart scope", async () => {
  const notices = await Promise.all([import("@/i18n/messages/catalog/en.json"), import("@/i18n/messages/catalog/ru.json"), import("@/i18n/messages/catalog/sr.json")]);
  expect(notices.map(({ notice }) => notice)).toEqual([
    "Demo only: items, images, prices and availability are examples, not live offers. Eligible items can be added to a local cart; filters, sorting, details and checkout are not implemented.",
    "Демонстрация: товары, изображения, цены и наличие приведены для примера, это не реальные предложения. Доступные товары можно добавить в локальную корзину; фильтры, сортировка, подробности и оформление заказа не реализованы.",
    "Samo demonstracija: artikli, slike, cene i dostupnost su primeri, ne stvarne ponude. Dostupni artikli mogu da se dodaju u lokalnu korpu; filteri, sortiranje, detalji i završetak kupovine nisu implementirani.",
  ]);
});
