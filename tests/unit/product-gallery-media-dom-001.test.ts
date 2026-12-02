// @vitest-environment jsdom
import {act, createElement, type ReactNode} from "react";
import {createRoot} from "react-dom/client";
import {expect, it, vi} from "vitest";
type Change = (swiper: {slides: HTMLElement[]; activeIndex: number}) => void;
const state = vi.hoisted(() => ({change: undefined as undefined | Change, changes: [] as Change[], a11y: [] as {prevSlideMessage: string; nextSlideMessage: string}[]}));
vi.mock("@/components/shared/Slider/Slider", () => ({Slider: ({children, onSlideChange, a11y}: {children: ReactNode; onSlideChange: Change; a11y: {prevSlideMessage: string; nextSlideMessage: string}}) => {state.change = onSlideChange; state.changes.push(onSlideChange); state.a11y.push(a11y); return createElement("div", {"data-slider": "yes"}, children);}}));
import {ProductPresentation} from "@/components/widgets/ProductPresentation/ProductPresentation";
import type {CatalogProduct} from "@/content/types/product";
import {ProductDetailSection} from "@/components/widgets/ProductPresentation/ProductDetailSection";
import {ProductLocaleFixture} from "./product-presentation-continuation.fixture";
import {cartStore} from "@/components/shared/CartState/cartStore";
import en from "@/i18n/messages/catalog/en.json";
import ru from "@/i18n/messages/catalog/ru.json";
import sr from "@/i18n/messages/catalog/sr.json";
const image = {src: "/rose.jpg", position: "50% 50%"};
const product: CatalogProduct = {id: "rose", title: "Rose", slug: "rose", category: "bouquets", priceCents: 100, image, imageAlt: "Rose", description: "Rose", images: [{type: "image", image, alt: "Rose"}, {type: "video", src: "https://cdn.sanity.io/files/zhn2ddaj/production/clip.mp4", mimeType: "video/mp4", description: "A rose video", poster: image}]};
const labels = {addToCart: "Add", added: "Added", limit: "Limit", quantity: "Quantity", galleryPrevious: "Previous", galleryNext: "Next", galleryPage: "Page", videoUnavailable: "Video unavailable"};
it("renders native media and pauses inactive, closed and unmounted players (synthetic DOM)", async () => {
  Object.assign(globalThis, {IS_REACT_ACT_ENVIRONMENT: true});
  const pause = vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  const host = document.createElement("div"); document.body.append(host); const root = createRoot(host);
  await act(async () => root.render(createElement(ProductPresentation, {product, value: "€1", labels, open: true})));
  const video = host.querySelector("video")!;
  expect(video.getAttribute("aria-label")).toBe("A rose video");
  expect(video.controls).toBe(true); expect(video.preload).toBe("metadata"); expect(video.autoplay).toBe(false);
  expect(video.getAttribute("playsinline")).not.toBeNull(); expect(video.getAttribute("poster")).toBe(image.src);
  expect(video.querySelector("source")?.type).toBe("video/mp4");
  const slides = [...host.querySelector('[data-slider]')!.children] as HTMLElement[];
  await act(async () => state.change!({slides, activeIndex: 1}));
  expect(pause).not.toHaveBeenCalled();
  await act(async () => state.change!({slides, activeIndex: 0}));
  expect(pause).toHaveBeenCalledTimes(1);
  await act(async () => video.dispatchEvent(new Event("error")));
  expect(host.textContent).toContain("Video unavailable");
  await act(async () => root.render(createElement(ProductPresentation, {product, value: "€1", labels, open: false})));
  expect(pause).toHaveBeenCalledTimes(2);
  await act(async () => root.unmount());
  expect(pause).toHaveBeenCalledTimes(3);
  host.remove(); pause.mockRestore();
});

it("pauses the removed product's video when selection changes (synthetic DOM)", async () => {
  Object.assign(globalThis, {IS_REACT_ACT_ENVIRONMENT: true});
  const pause = vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  const host = document.createElement("div"); document.body.append(host); const root = createRoot(host);
  await act(async () => root.render(createElement(ProductPresentation, {product, value: "€1", labels})));
  const old = host.querySelector("video")!;
  const other: CatalogProduct = {...product, id: "other", images: [{type: "image", image, alt: "Other"}]};
  await act(async () => root.render(createElement(ProductPresentation, {product: other, value: "€1", labels})));
  expect(pause.mock.instances).toContain(old);
  await act(async () => root.unmount()); host.remove(); pause.mockRestore();
});

it("isolates two simultaneous galleries during slide, product switch and unmount (mock Slider and pause)", async () => {
  Object.assign(globalThis, {IS_REACT_ACT_ENVIRONMENT: true});
  const pause = vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  const a = document.createElement("div"), b = document.createElement("div"); document.body.append(a, b);
  const ra = createRoot(a), rb = createRoot(b); state.changes.length = 0;
  await act(async () => {ra.render(createElement(ProductPresentation, {product, value: "1", labels})); rb.render(createElement(ProductPresentation, {product: {...product, id: "second"}, value: "1", labels}));});
  const va = a.querySelector("video")!, vb = b.querySelector("video")!;
  const changes = [...state.changes];
  await act(async () => changes[0]({slides: [...a.querySelector('[data-slider]')!.children] as HTMLElement[], activeIndex: 0}));
  expect(pause.mock.instances).toContain(va); expect(pause.mock.instances).not.toContain(vb); pause.mockClear();
  await act(async () => ra.render(createElement(ProductPresentation, {product: {...product, id: "replacement", images: [product.images[0]]}, value: "1", labels})));
  expect(pause.mock.instances).toContain(va); expect(pause.mock.instances).not.toContain(vb); pause.mockClear();
  await act(async () => ra.unmount()); expect(pause.mock.instances).not.toContain(vb);
  await act(async () => changes[1]({slides: [...b.querySelector('[data-slider]')!.children] as HTMLElement[], activeIndex: 0}));
  expect(pause.mock.instances).toContain(vb);
  await act(async () => rb.unmount()); a.remove(); b.remove(); pause.mockRestore();
});

it.each([["en", en], ["ru", ru], ["sr", sr]] as const)("passes real %s catalog labels through the PDP caller to gallery and error", async (locale, dictionary) => {
  Object.assign(globalThis, {IS_REACT_ACT_ENVIRONMENT: true});
  const pause = vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  const host = document.createElement("div"); document.body.append(host); const root = createRoot(host); state.a11y.length = 0;
  await act(async () => root.render(createElement(ProductLocaleFixture, {locale}, createElement(ProductDetailSection, {product, value: "1", preview: false, labels: {...dictionary, notice: dictionary.productNotice}}))));
  expect(state.a11y.at(-1)).toMatchObject({prevSlideMessage: dictionary.galleryPrevious, nextSlideMessage: dictionary.galleryNext});
  const video = host.querySelector("video")!; expect(video.textContent).toContain(dictionary.videoUnavailable);
  await act(async () => video.dispatchEvent(new Event("error")));
  expect([...host.querySelectorAll('[role="status"]')].some(el => el.textContent === dictionary.videoUnavailable)).toBe(true);
  await act(async () => root.unmount()); host.remove(); pause.mockRestore();
});

it("renders WebM without a fabricated poster (synthetic DOM)", async () => {
  Object.assign(globalThis, {IS_REACT_ACT_ENVIRONMENT: true});
  const pause = vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  const host = document.createElement("div"); document.body.append(host); const root = createRoot(host);
  const src = "https://cdn.sanity.io/files/zhn2ddaj/production/clip.webm";
  const webm: CatalogProduct = {...product, images: [product.images[0], {type: "video", src, mimeType: "video/webm", description: "WebM"}, {type: "image", image: {...image, src: "/other.jpg"}, alt: "Other"}]};
  localStorage.clear(); cartStore.getState().clearCart(); await cartStore.persist.rehydrate();
  await act(async () => root.render(createElement(ProductPresentation, {product: webm, value: "1", labels})));
  const video = host.querySelector("video")!, source = video.querySelector("source")!;
  expect(source.getAttribute("src")).toBe(src); expect(source.type).toBe("video/webm");
  expect(video.controls).toBe(true); expect(video.preload).toBe("metadata"); expect(video.autoplay).toBe(false);
  expect(video.hasAttribute("playsinline")).toBe(true); expect(video.hasAttribute("poster")).toBe(false);
  await act(async () => [...host.querySelectorAll("button")].find(button => button.textContent === labels.addToCart)!.click());
  expect(cartStore.getState().items[0].image).toBe(image.src);
  await act(async () => root.unmount()); host.remove(); pause.mockRestore();
});
