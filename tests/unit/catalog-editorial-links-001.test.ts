// @vitest-environment jsdom
import {createElement, type ReactNode} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {describe, expect, it, vi} from "vitest";
import {mergeDocument} from "./cms-document.fixture";
import {bouquetCards} from "@/content/bouquets";
import {collectionCategories} from "@/content/catalogCollections";
vi.mock("server-only", () => ({}));
vi.mock("@/components/widgets/EnquiryLink/EnquiryLink", () => ({EnquiryLink: ({children}: {children: ReactNode}) => createElement("span", null, children)}));
vi.mock("next/image", () => ({default: ({src, alt}: {src: string; alt: string}) => createElement("img", {src, alt})}));
vi.mock("@/i18n/navigation", () => ({Link: ({children, href, ...props}: {children: ReactNode; href: {pathname: string; query: Record<string,string>}}) => createElement("a", {href: `${href.pathname}?${new URLSearchParams(href.query)}`, ...props}, children)}));
import {parsePreviewBalloons} from "@/content/sanity/balloons";
import {balloonsEditing} from "@/components/widgets/BalloonsBlocks/balloonsEditing";
import {BalloonsCategoriesBlock} from "@/components/widgets/BalloonsBlocks/BalloonsCategoriesBlock/BalloonsCategoriesBlock";
import {BalloonsFavouritesBlock} from "@/components/widgets/BalloonsBlocks/BalloonsFavouritesBlock/BalloonsFavouritesBlock";
import {BouquetsInspiration} from "@/components/widgets/BouquetBlocks/BouquetsInspiration/BouquetsInspiration";
describe.each(["en", "ru", "sr"] as const)("editorial collections in %s", locale => {
  it("links each actual card photo, title and action to its own filtered catalog", () => {
    const data = parsePreviewBalloons(mergeDocument("balloons", {_id:"drafts.balloonsPage"}), locale, null);
    const editing = balloonsEditing(locale, false);
    const cards = bouquetCards.map(item => ({...item,title:item.id,actionLabel:"Browse"}));
    const html = renderToStaticMarkup(createElement("div",null,
      createElement(BouquetsInspiration,{heading:"Heading",cards}),
      createElement(BalloonsCategoriesBlock,{items:data.content.categories,images:data.images,editing,label:"Categories",browseLabel:"Browse"}),
      createElement(BalloonsFavouritesBlock,{content:data.content.favourites,images:data.images,editing,askLabel:"Ask",setsSubject:"Ask",browseLabel:"Browse"})
    ));
    const root = document.createElement("div"); root.innerHTML = html;
    const links = [...root.querySelectorAll<HTMLAnchorElement>('a[href^="/catalog?"]')];
    for (const [id, category] of Object.entries(collectionCategories)) {
      const matching = links.filter(link => new URL(link.href).searchParams.get("collection") === id);
      expect(matching).toHaveLength(3);
      expect(matching.every(link => new URL(link.href).searchParams.get("category") === category)).toBe(true);
    }
    expect(links).toHaveLength(48);
    expect(root.querySelectorAll("#bouquet-inspiration article")).toHaveLength(8);
    expect(root.querySelector("#bouquet-card-action-pending")).toBeNull();
    expect(root.querySelectorAll('#bouquet-inspiration a[href^="#"]')).toHaveLength(0);
  });
});
