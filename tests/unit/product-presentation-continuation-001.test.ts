// @vitest-environment jsdom
import {act, createElement, type ReactNode} from "react";
import {createRoot} from "react-dom/client";
import {ProductLocaleFixture} from "./product-presentation-continuation.fixture";
import {afterEach, describe, expect, it, vi} from "vitest";
import {cartStore} from "@/components/shared/CartState/cartStore";
import {CatalogProductGrid} from "@/components/widgets/CatalogCollection/CatalogProductGrid";
import {ProductDetailSection} from "@/components/widgets/ProductPresentation/ProductDetailSection";
import en from "@/i18n/messages/catalog/en.json";
import ru from "@/i18n/messages/catalog/ru.json";
import sr from "@/i18n/messages/catalog/sr.json";
// Synthetic Swiper seam only; real Radix, shared view, cart and localized Link.
vi.mock("@/components/shared/Slider/Slider", () => ({Slider: ({children, a11y}: {children: ReactNode; a11y: {prevSlideMessage: string}}) => createElement("div", {"data-slider": a11y.prevSlideMessage}, children)}));
const image = {src: "/rose.jpg", position: "70% 40%"};
const titles = {en: "Rose", ru: "Роза", sr: "Ruža"};
const descriptions = {en: "CMS description\n" + "x".repeat(250), ru: "Описание из CMS\n" + "я".repeat(250), sr: "Opis iz CMS-a\n" + "ž".repeat(250)};
Object.assign(globalThis, {IS_REACT_ACT_ENVIRONMENT: true});
const mounts: {root: ReturnType<typeof createRoot>; host: HTMLElement}[] = [];
afterEach(async () => {
  for (const {root, host} of mounts.splice(0)) {
    await act(async () => root.unmount()); host.remove();
  }
});
function setQuantity(input: HTMLInputElement, value: string) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);
  input.dispatchEvent(new Event("input", {bubbles: true}));
  input.dispatchEvent(new Event("change", {bubbles: true}));
}
describe("localized product page and quick-view share the same CMS presentation", () => {
  it.each(["en", "ru", "sr"] as const)("keeps %s photo/title quick-view separate from real card/Popup links and cart", async locale => {
    const labels = {en, ru, sr}[locale];
    localStorage.clear(); cartStore.getState().clearCart(); await cartStore.persist.rehydrate();
    const product = {id: "rose", title: titles[locale], description: descriptions[locale], slug: "rose", category: "bouquets" as const, priceCents: 1250, image, imageAlt: titles[locale], images: [{type: "image" as const, image, alt: titles[locale]}]};
    const value = new Intl.NumberFormat(locale, {style: "currency", currency: "EUR"}).format(12.5);
    const card = {id: product.id, title: product.title, image: image.src, imageAlt: product.imageAlt, imagePosition: image.position, product, value, detailsLabel: labels.details, detailsHref: "/catalog/rose", previewLabel: labels.quickView, item: {productId: product.id, variantId: null, quantity: 1, title: product.title, image: image.src, unitPriceCents: product.priceCents}, available: true};
    const host = document.createElement("div"); document.body.append(host); const root = createRoot(host);
    const provider = (children: ReactNode) => createElement(ProductLocaleFixture, {locale}, children);
    mounts.push({root, host});
    await act(async () => root.render(provider(createElement(CatalogProductGrid, {cards: [card], labels}))));
    const detail = host.querySelector<HTMLAnchorElement>('a')!;
    expect(detail.getAttribute("href")).toBe(`/${locale}/catalog/rose`);
    expect(detail.textContent).toBe(labels.details);
    expect(detail.querySelector("button")).toBeNull();
    expect(host.querySelectorAll(`[aria-label="${labels.quickView}: ${product.title}"]`)).toHaveLength(2);
    await act(async () => host.querySelector<HTMLButtonElement>(`[aria-label="${labels.addToCart}: ${product.title}"]`)!.click());
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(cartStore.getState().items[0].quantity).toBe(1);
    const trigger = host.querySelector<HTMLButtonElement>(`[aria-label="${labels.quickView}: ${product.title}"]`)!;
    trigger.focus(); await act(async () => trigger.click());
    let dialog = document.querySelector<HTMLElement>('[role="dialog"]')!;
    expect(dialog.querySelector('h2')?.textContent).toBe(product.title);
    expect(dialog.querySelector('h1')).toBeNull();
    expect(dialog.textContent).toContain(product.description); expect(dialog.textContent).toContain(value);
    expect(dialog.querySelector('[data-slider]')).toBeNull();
    expect(dialog.querySelector('img')?.style.objectPosition).toBe(image.position);
    expect(dialog.querySelector('a')).toBeNull();
    const info = dialog.querySelector('input')!.parentElement!.parentElement!;
    const children = [...info.children];
    expect(children.findIndex(node => node.textContent === product.title)).toBeLessThan(children.findIndex(node => node.textContent === value));
    expect(children.findIndex(node => node.textContent === value)).toBeLessThan(children.findIndex(node => node.textContent === product.description));
    const minus = dialog.querySelector<HTMLButtonElement>(`[aria-label="${labels.quantity} −"]`)!;
    const plus = dialog.querySelector<HTMLButtonElement>(`[aria-label="${labels.quantity} +"]`)!;
    await act(async () => minus.click());
    expect(dialog.querySelector<HTMLInputElement>('input')!.value).toBe('1');
    await act(async () => plus.click());
    expect(dialog.querySelector<HTMLInputElement>('input')!.value).toBe('2');
    await act(async () => setQuantity(dialog.querySelector('input')!, '99'));
    await act(async () => plus.click());
    expect(dialog.querySelector<HTMLInputElement>('input')!.value).toBe('99');
    expect(document.body.hasAttribute("data-scroll-locked")).toBe(true);
    await act(async () => setQuantity(dialog.querySelector("input")!, "3"));
    await act(async () => [...dialog.querySelectorAll('button')].find(button => button.textContent === labels.addToCart)!.click());
    expect(cartStore.getState().items[0]).toMatchObject({productId: "rose", variantId: null, quantity: 4, unitPriceCents: 1250});
    await act(async () => dialog.querySelector<HTMLButtonElement>(`[aria-label="${labels.closePreview}"]`)!.click());
    await vi.waitFor(() => expect(document.activeElement).toBe(trigger));
    // A route transition unmounts the catalogue/portal normally. No custom returnTo.
    trigger.focus(); await act(async () => trigger.click());
    dialog = document.querySelector<HTMLElement>('[role="dialog"]')!;
    expect(dialog.querySelector<HTMLInputElement>("input")!.value).toBe("1");
    await act(async () => root.render(provider(createElement(ProductDetailSection, {product, value, labels, preview: false}))));
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    await vi.waitFor(() => expect(document.body.hasAttribute("data-scroll-locked")).toBe(false));
    expect(host.querySelector('h1')?.textContent).toBe(product.title);
    expect(host.textContent).toContain(product.description); expect(host.textContent).toContain(value);
    expect(host.querySelector('a')?.getAttribute("href")).toBe(`/${locale}/catalog`);
    expect(host.querySelector('[data-sanity]')).toBeNull();
    await act(async () => setQuantity(host.querySelector("input")!, "99"));
    await act(async () => [...host.querySelectorAll('button')].find(button => button.textContent === labels.addToCart)!.click());
    expect(cartStore.getState().items[0].quantity).toBe(99);
    expect(host.querySelector('[role="status"]')?.textContent).toBe(labels.limit);
    expect(JSON.parse(localStorage.getItem("ola-cart")!).state.items[0].quantity).toBe(99);
    await act(async () => root.unmount()); host.remove();
  });
  it("uses the shared multi-image slider with localized controls and editable portal fields", async () => {
    const host = document.createElement("div"); document.body.append(host); const root = createRoot(host);
    const editing = {title: "product/title.ru", description: "product/description.ru", price: "product/priceCents", image: "product/images[first]", images: ["product/images[first]", "product/images[second]"]};
    mounts.push({root, host});
    const product = {id: "rose", title: "Роза", description: "Описание", slug: "rose", category: "bouquets" as const, priceCents: 1250, image, imageAlt: "Роза", images: [{type: "image" as const, image, alt: "Роза"}, {type: "image" as const, image: {...image, src: "/other.jpg"}, alt: "Другое фото"}], editing};
    const card = {id: "rose", title: "Роза", image: image.src, imageAlt: "Роза", product, value: "12,50 €", detailsLabel: ru.details, detailsHref: "/catalog/rose", previewLabel: ru.quickView, editing, item: {productId: "rose", variantId: null, quantity: 1, title: "Роза", image: image.src, unitPriceCents: 1250}, available: true};
    await act(async () => root.render(createElement(ProductLocaleFixture, {locale: "ru"}, createElement(CatalogProductGrid, {cards: [card], labels: ru}))));
    await act(async () => host.querySelector<HTMLButtonElement>(`[aria-label="${ru.quickView}: Роза"]`)!.click());
    const dialog = document.querySelector('[role="dialog"]')!;
    expect(dialog.querySelector('[data-slider]')?.getAttribute("data-slider")).toBe(ru.galleryPrevious);
    expect(dialog.querySelectorAll('img')).toHaveLength(2);
    for (const annotation of [editing.title, editing.description, editing.price, ...editing.images]) expect([...dialog.querySelectorAll('[data-sanity]')].some(node => node.getAttribute("data-sanity") === annotation)).toBe(true);
    await act(async () => root.unmount()); host.remove();
    await vi.waitFor(() => expect(document.body.hasAttribute("data-scroll-locked")).toBe(false));
  });
});
