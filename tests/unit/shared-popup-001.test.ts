// @vitest-environment jsdom
import {createElement, createRef, act, useState} from "react";
import {createRoot, type Root} from "react-dom/client";
import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
import {Popup} from "@/components/shared/Popup";

let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  (globalThis as typeof globalThis & {IS_REACT_ACT_ENVIRONMENT: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
});

const click = async (node: Element) => { await act(async () => { (node as HTMLElement).click(); }); };

describe("Popup focus restoration", () => {
  for (const dismissal of ["close", "escape"] as const) {
    it(`returns focus to an external opener after ${dismissal}`, async () => {
      function Example() {
        const [open, setOpen] = useState(false);
        return createElement("div", null,
          createElement("button", {onClick: () => setOpen(true)}, "External opener"),
          createElement(Popup, {title: "Controlled", closeLabel: "Dismiss", open, onOpenChange: setOpen}, "Contents"));
      }
      await act(async () => root.render(createElement(Example)));
      const opener = host.querySelector("button")!;
      opener.focus();
      await click(opener);
      expect(document.activeElement).not.toBe(opener);
      if (dismissal === "close") await click(document.querySelector('[aria-label="Dismiss"]')!);
      else await act(async () => document.dispatchEvent(new KeyboardEvent("keydown", {key: "Escape", bubbles: true})));
      expect(document.querySelector('[role="dialog"]')).toBeNull();
      await act(async () => { await new Promise(resolve => setTimeout(resolve, 10)); });
      expect(document.activeElement).toBe(opener);
    });
  }

  it("does not focus an opener removed while the dialog is open", async () => {
    function Example() {
      const [open, setOpen] = useState(false);
      const [showOpener, setShowOpener] = useState(true);
      return createElement("div", null,
        showOpener && createElement("button", {onClick: () => setOpen(true)}, "Temporary opener"),
        createElement(Popup, {title: "Title", closeLabel: "Dismiss", open, onOpenChange: setOpen},
          createElement("button", {onClick: () => setShowOpener(false)}, "Remove opener")));
    }
    await act(async () => root.render(createElement(Example)));
    const opener = host.querySelector("button")!;
    const focus = vi.spyOn(opener, "focus");
    opener.focus();
    await click(opener);
    await click(Array.from(document.querySelectorAll('[role="dialog"] button')).find(button => button.textContent === "Remove opener")!);
    expect(opener.isConnected).toBe(false);
    await click(document.querySelector('[aria-label="Dismiss"]')!);
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 10)); });
    expect(focus).toHaveBeenCalledTimes(1);
  });

  it("closes an initially open popup without an opener", async () => {
    document.body.focus();
    await act(async () => root.render(createElement(Popup, {title: "Title", closeLabel: "Dismiss", defaultOpen: true})));
    await click(document.querySelector('[aria-label="Dismiss"]')!);
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 10)); });
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(document.body);
  });

  it("restores focus to the normal asChild trigger", async () => {
    await act(async () => root.render(createElement(Popup, {title: "Title", closeLabel: "Dismiss", trigger: createElement("button", null, "Launch")})));
    const opener = host.querySelector("button")!;
    opener.focus();
    await click(opener);
    await click(document.querySelector('[aria-label="Dismiss"]')!);
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 10)); });
    expect(document.activeElement).toBe(opener);
  });
});

describe("Popup", () => {
  it("opens from the supplied trigger and closes with the labelled control", async () => {
    const handler = vi.fn();
    const changes = vi.fn();
    const ref = createRef<HTMLButtonElement>();
    await act(async () => root.render(createElement(Popup, {
      title: "Example", closeLabel: "Dismiss", onOpenChange: changes,
      trigger: createElement("button", {ref, onClick: handler}, "Launch"),
      className: "custom-panel", overlayClassName: "custom-overlay",
    }, "Body")));
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(ref.current?.textContent).toBe("Launch");
    await click(ref.current!);
    expect(handler).toHaveBeenCalledOnce();
    expect(changes).toHaveBeenCalledWith(true);
    const dialog = document.querySelector('[role="dialog"]')!;
    expect(dialog.classList.contains("custom-panel")).toBe(true);
    expect(document.querySelector(".custom-overlay")).not.toBeNull();
    expect(document.getElementById(dialog.getAttribute("aria-labelledby")!)?.textContent).toBe("Example");
    expect(dialog.hasAttribute("aria-describedby")).toBe(false);
    await click(dialog.querySelector('[aria-label="Dismiss"]')!);
    expect(changes).toHaveBeenLastCalledWith(false);
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });

  it("supports defaultOpen and optional description", async () => {
    await act(async () => root.render(createElement(Popup, {title: "Title", closeLabel: "Close", defaultOpen: true, description: "Details"}, "Contents")));
    const dialog = document.querySelector('[role="dialog"]')!;
    expect(document.getElementById(dialog.getAttribute("aria-describedby")!)?.textContent).toBe("Details");
    await click(dialog.querySelector('[aria-label="Close"]')!);
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });

  it("obeys controlled open state and reports close requests", async () => {
    const changes = vi.fn();
    function Example() {
      const [open, setOpen] = useState(true);
      return createElement(Popup, {title: "Controlled", closeLabel: "Dismiss", open, onOpenChange: (next) => { changes(next); setOpen(next); }}, "Contents");
    }
    await act(async () => root.render(createElement(Example)));
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();
    await click(document.querySelector('[aria-label="Dismiss"]')!);
    expect(changes).toHaveBeenCalledWith(false);
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });
});
