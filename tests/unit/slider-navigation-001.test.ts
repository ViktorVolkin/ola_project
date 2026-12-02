// @vitest-environment jsdom
import {act, createElement} from "react";
import {createRoot} from "react-dom/client";
import {expect, it, vi} from "vitest";
import {Slider} from "@/components/shared/Slider/Slider";
it("native navigation is opt-in, scoped and preserves Swiper callbacks", async () => {
  Object.assign(globalThis, {IS_REACT_ACT_ENVIRONMENT: true});
  Object.defineProperty(window, "matchMedia", {configurable: true, value: () => ({matches: false, addEventListener: () => {}, removeEventListener: () => {}})});
  const width = vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(400);
  const host = document.createElement("div"); document.body.append(host); const root = createRoot(host);
  const onSlideChange = vi.fn(), onSwiper = vi.fn(), onBeforeInit = vi.fn();
  const slides = [createElement("div", {key: "a"}, "A"), createElement("div", {key: "b"}, "B")];
  await act(async () => root.render(createElement("div", null,
    createElement(Slider, {navigation: true, speed: 0, a11y: {prevSlideMessage: "Назад", nextSlideMessage: "Вперёд"}, onSlideChange, onSwiper, onBeforeInit, ...{children: slides}}),
    createElement(Slider, {navigation: true, speed: 0, a11y: {prevSlideMessage: "Previous", nextSlideMessage: "Next"}, ...{children: slides}}),
    createElement(Slider, {...{children: slides}}))));
  const next = host.querySelector<HTMLButtonElement>('button[aria-label="Вперёд"]')!;
  const prev = host.querySelector<HTMLButtonElement>('button[aria-label="Назад"]')!;
  expect(next).toBeTruthy(); expect(prev.disabled).toBe(true); expect(next.querySelector("svg")).toBeTruthy();
  expect(host.querySelectorAll("button")).toHaveLength(4); expect(onSwiper).toHaveBeenCalledTimes(1); expect(onBeforeInit).toHaveBeenCalledTimes(1);
  expect(host.querySelectorAll('.swiper')[0].querySelectorAll('.swiper-slide')).toHaveLength(2);
  await act(async () => next.click());
  expect(onSlideChange).toHaveBeenCalled(); expect(next.disabled).toBe(true); expect(prev.disabled).toBe(false);
  expect(host.querySelector<HTMLButtonElement>('button[aria-label="Previous"]')!.disabled).toBe(true);
  await act(async () => root.unmount()); host.remove(); width.mockRestore();
});

it.each([
  ["Previous", "Next"], ["Назад", "Вперёд"], ["Prethodno", "Sledeće"],
])("preserves labels, single/locked, reduced motion and keyboard defaults: %s", async (previous, next) => {
  Object.assign(globalThis, {IS_REACT_ACT_ENVIRONMENT: true});
  Object.defineProperty(window, "matchMedia", {configurable: true, value: () => ({matches: true, addEventListener: () => {}, removeEventListener: () => {}})});
  const width = vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(400);
  const host = document.createElement("div"); document.body.append(host); const root = createRoot(host);
  const callback = vi.fn(); const slides = [createElement("div", {key:"a"}, "A"), createElement("div", {key:"b"}, "B")];
  await act(async () => root.render(createElement("div", null,
    createElement(Slider, {navigation:true, a11y:{prevSlideMessage:previous, nextSlideMessage:next}, onSwiper:callback, ...{children:slides}}),
    createElement(Slider, {navigation:true, ...{children:slides.slice(0, 1)}}),
    createElement(Slider, {navigation:true, slidesPerView:2, ...{children:slides}}),
    createElement(Slider, {navigation:false, ...{children:slides}}))));
  const containers = host.querySelectorAll('.swiper');
  expect(containers[0].querySelector(`button[aria-label="${previous}"]`)).not.toBeNull();
  expect(containers[0].querySelector(`button[aria-label="${next}"]`)).not.toBeNull();
  expect(containers[1].querySelectorAll('button')).toHaveLength(0);
  expect(containers[2].querySelectorAll('button')).toHaveLength(0);
  expect(containers[3].querySelectorAll('button')).toHaveLength(0);
  const swiper = callback.mock.calls[0][0];
  expect(swiper.params.speed).toBe(0); expect(swiper.params.keyboard.enabled).toBe(true); expect(swiper.params.keyboard.onlyInViewport).toBe(true);
  await act(async () => root.unmount()); host.remove(); width.mockRestore();
});
