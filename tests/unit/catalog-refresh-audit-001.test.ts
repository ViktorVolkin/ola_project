// @vitest-environment jsdom
import {act, createElement, type ReactNode} from "react";
import {createRoot} from "react-dom/client";
import {expect, it, vi} from "vitest";
vi.mock("@/components/shared/Slider/Slider", () => ({Slider: ({children}: {children: ReactNode}) => createElement("div", {"data-slider": "yes"}, children)}));
import {CatalogProductGrid} from "@/components/widgets/CatalogCollection/CatalogProductGrid";
import {cartStore} from "@/components/shared/CartState/cartStore";
const labels = {addToCart:"Add", added:"Added", limit:"Limit", unavailable:"Unavailable", quantity:"Quantity", closePreview:"Close", galleryPrevious:"Previous", galleryNext:"Next", galleryPage:"Image {{index}}", videoUnavailable:"Video unavailable"};
function makeCard(title: string, cents: number, src: string) {
  const image = {src, position:"50% 50%"};
  const product = {id:"p", title, slug:"rose", category:"bouquets" as const, priceCents:cents, image, imageAlt:title, description:`${title} description`, images:[{type:"image" as const,image,alt:title}]};
  return {id:"p", title, image:src, imagePosition:image.position, imageAlt:title, value:`€${cents / 100}`, detailsLabel:"Details", item:{productId:"p",variantId:null,quantity:1,title,image:src,unitPriceCents:cents},available:true,product};
}
it("updates open quick view from the current card, closes on removal, and reopens reset", async () => {
  Object.assign(globalThis,{IS_REACT_ACT_ENVIRONMENT:true});
  localStorage.clear(); cartStore.getState().clearCart(); await cartStore.persist.rehydrate();
  const host=document.createElement("div"); document.body.append(host); const root=createRoot(host);
  const before=makeCard("Before",100,"/before.jpg"), after=makeCard("After",200,"/after.jpg");
  try {
    await act(async()=>root.render(createElement(CatalogProductGrid,{cards:[before],labels})));
    await act(async()=>host.querySelector<HTMLButtonElement>('[aria-label="Details: Before"]')!.click());
    let dialog=document.querySelector('[role="dialog"]')!;
    expect(dialog.textContent).toContain("Before description");
    await act(async()=>root.render(createElement(CatalogProductGrid,{cards:[after],labels})));
    dialog=document.querySelector('[role="dialog"]')!;
    expect(dialog.textContent).toContain("After description");
    expect(dialog.textContent).toContain("€2");
    expect(dialog.querySelector('img')?.getAttribute('src')).toContain('after.jpg');
    await act(async()=>[...dialog.querySelectorAll('button')].find(x=>x.textContent==='Add')!.click());
    expect(cartStore.getState().items[0]).toMatchObject({title:'After',unitPriceCents:200,image:'/after.jpg'});
    await act(async()=>root.render(createElement(CatalogProductGrid,{cards:[],labels})));
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    await act(async()=>root.render(createElement(CatalogProductGrid,{cards:[after],labels})));
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    await act(async()=>host.querySelector<HTMLButtonElement>('[aria-label="Details: After"]')!.click());
    expect(document.querySelector<HTMLInputElement>('[role="dialog"] input')!.value).toBe('1');
  } finally {await act(async()=>root.unmount());host.remove();}
});
