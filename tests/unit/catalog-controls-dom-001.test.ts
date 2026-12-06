// @vitest-environment jsdom
import {act, createElement, Suspense, useState} from "react";
import {createRoot, type Root} from "react-dom/client";
import {beforeEach, afterEach, describe, it, expect, vi} from "vitest";
import en from "@/i18n/messages/catalog/en.json";
import {CatalogControls} from "@/components/widgets/CatalogCollection/CatalogControls";
const push = vi.hoisted(() => vi.fn());
vi.mock("@/i18n/navigation", () => ({useRouter: () => ({push})}));
const options = [{id:"bouquet-natural-airy" as const,category:"bouquets" as const,title:"Single-Variety Bouquets"},{id:"balloons-category-sets" as const,category:"balloons" as const,title:"Helium & Personalised Balloons"}];
const query = {filters:{collection:"bouquet-natural-airy" as const,minPrice:125},sort:"newest" as const,page:"3"};
let host: HTMLDivElement, root: Root;
const button = (text:string) => [...document.querySelectorAll("button")].find(x => x.textContent?.trim() === text);
const click = async (element:Element | undefined | null) => {if (!element) throw Error("Missing element"); await act(async () => (element as HTMLElement).click());};
beforeEach(async () => {Object.assign(globalThis,{IS_REACT_ACT_ENVIRONMENT:true}); push.mockClear(); host=document.createElement("div");document.body.append(host);root=createRoot(host);await act(async () => root.render(createElement(CatalogControls,{labels:en,query,options,priceDomain:{min:100,max:10000}})));});
afterEach(async () => {await act(async () => root.unmount());host.remove();});
describe("catalogue controls", () => {
  it("opens a real filter dialog; cancel discards, apply routes once, reset retains sorting", async () => {
    const trigger=button("Filter"); expect(trigger).toBeDefined(); trigger?.focus(); await click(trigger);
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();
    const checkboxes = [...document.querySelectorAll<HTMLInputElement>('[role="dialog"] input[type="checkbox"]')];
    expect(checkboxes.map(x=>x.checked)).toEqual([true,false]);
    expect(document.querySelectorAll('[role="dialog"] input[type="range"]')).toHaveLength(2);
    await click(checkboxes[1]); expect(push).not.toHaveBeenCalled();
    await act(async () => document.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true})));
    await vi.waitFor(() => expect(document.activeElement).toBe(trigger));
    await click(trigger);
    expect([...document.querySelectorAll<HTMLInputElement>('[role="dialog"] input[type="checkbox"]')].map(x=>x.checked)).toEqual([true,false]);
    await click(document.querySelectorAll('[role="dialog"] input[type="checkbox"]')[1]);
    await click(button("Apply"));
    expect(push).toHaveBeenLastCalledWith({pathname:"/catalog",query:{collections:"monobouquets,helium-and-personalised-balloons",minPrice:"1.25",sort:"newest"}},{scroll:false});
    await click(trigger); await click(button("Reset"));
    expect(push).toHaveBeenLastCalledWith({pathname:"/catalog",query:{sort:"newest"}},{scroll:false});
  });
  it("sort is a separate single radio choice, escape restores focus, outside closes, and selection keeps filters", async () => {
    const trigger=host.querySelector<HTMLButtonElement>('[aria-expanded]'); expect(trigger).not.toBeNull();
    trigger?.focus(); await click(trigger);
    const radios=[...host.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
    expect(radios).toHaveLength(4); expect(radios.filter(x=>x.checked)).toHaveLength(1); expect(radios[2].checked).toBe(true);
    await act(async () => trigger?.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true})));
    expect(document.activeElement).toBe(trigger); expect(host.querySelector('input[type="radio"]')).toBeNull();
    await click(trigger); await act(async () => document.body.dispatchEvent(new Event("pointerdown",{bubbles:true})));
    expect(host.querySelector('input[type="radio"]')).toBeNull();
    await click(trigger); await click(host.querySelectorAll('input[type="radio"]')[1]);
    expect(push).toHaveBeenLastCalledWith({pathname:"/catalog",query:{collection:"monobouquets",minPrice:"1.25",sort:"price-desc"}},{scroll:false});
  });
  it("synchronizes range and price, rejects inverted prices and preserves outside-domain input", async () => {
    await click(button("Filter"));
    const inputs = document.querySelectorAll<HTMLInputElement>('[role="dialog"] input[type="text"]');
    const ranges = document.querySelectorAll<HTMLInputElement>('[role="dialog"] input[type="range"]');
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value")?.set;
    if (!setter) throw Error("No input setter");
    await act(async () => {setter.call(ranges[0],"500"); ranges[0].dispatchEvent(new Event("input",{bubbles:true})); ranges[0].dispatchEvent(new Event("change",{bubbles:true}));});
    expect(inputs[0].value).toBe("5.00");
    await act(async () => {setter.call(inputs[1],"1.00"); inputs[1].dispatchEvent(new Event("input",{bubbles:true}));});
    await click(button("Apply")); expect(document.querySelector('[role="alert"]')?.textContent).toBe(en.priceError); expect(push).not.toHaveBeenCalled();
    await act(async () => {setter.call(inputs[1],"1000.00"); inputs[1].dispatchEvent(new Event("input",{bubbles:true}));});
    expect(document.querySelectorAll('[role="dialog"] input[type="range"]')).toHaveLength(0);
    await click(button("Apply")); expect(push.mock.lastCall?.[0].query.maxPrice).toBe("1000.00");
  });
  it("reopens from the latest applied props after back/forward and round trips maximum safe cents exactly", async () => {
    await click(button("Filter"));
    await click(document.querySelectorAll('[role="dialog"] input[type="checkbox"]')[1]);
    await click(document.querySelector('[aria-label="Close filters"]'));
    const updated = {filters:{collections:["balloons-category-sets" as const],minPrice:Number.MAX_SAFE_INTEGER},sort:"name-asc" as const,page:undefined};
    await act(async () => root.render(createElement(CatalogControls,{labels:en,query:updated,options,priceDomain:{min:100,max:10000}})));
    expect(host.querySelector('[aria-expanded]')?.textContent).toContain(en.sortName);
    await click(button("Filter"));
    expect([...document.querySelectorAll<HTMLInputElement>('[role="dialog"] input[type="checkbox"]')].map(x=>x.checked)).toEqual([false,true]);
    expect(document.querySelector<HTMLInputElement>('[role="dialog"] input[type="text"]')?.value).toBe("90071992547409.91");
    await click(button("Apply"));
    expect(push).toHaveBeenLastCalledWith({pathname:"/catalog",query:{collections:"helium-and-personalised-balloons",minPrice:"90071992547409.91",sort:"name-asc"}},{scroll:false});
  });
  it("contains focus in the modal and returns focus to its trigger", async () => {
    const trigger=button("Filter"); trigger?.focus(); await click(trigger);
    const dialog=document.querySelector('[role="dialog"]'); expect(dialog?.contains(document.activeElement)).toBe(true);
    const sort=host.querySelector<HTMLButtonElement>('[aria-expanded]');
    await act(async () => sort?.focus());
    expect(dialog?.contains(document.activeElement)).toBe(true);
    await act(async () => document.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true})));
    await vi.waitFor(() => expect(document.activeElement).toBe(trigger));
  });
  it("wraps Tab from the final action to the first dialog control", async () => {
    await click(button("Filter"));
    const last=button("Apply"), first=document.querySelector<HTMLElement>('[aria-label="Close filters"]');
    expect(last).toBeDefined(); expect(first).not.toBeNull();
    last?.focus();
    await act(async () => last?.dispatchEvent(new KeyboardEvent("keydown",{key:"Tab",bubbles:true,cancelable:true})));
    expect(document.activeElement).toBe(first);
  });
  it("disables controls and announces pending while a routing transition is suspended", async () => {
    let update: ((value:boolean)=>void) | undefined;
    const never = new Promise<void>(()=>{});
    function Gate({blocked}:{blocked:boolean}) {if (blocked) throw never; return null;}
    function App() {
      const [blocked,setBlocked]=useState(false); update=setBlocked;
      return createElement(Suspense,{fallback:createElement("span",null,"loading")},
        createElement(Gate,{blocked}),createElement(CatalogControls,{labels:en,query,options,priceDomain:{min:100,max:10000}}));
    }
    await act(async () => root.render(createElement(App)));
    push.mockImplementation(()=>update?.(true));
    await click(button("Filter")); await click(button("Apply"));
    expect(button("Filter")?.disabled).toBe(true);
    expect(host.querySelector('[role="status"]')?.textContent).toBe(en.updating);
  });
});
