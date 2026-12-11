// @vitest-environment jsdom
import {createElement, type ReactNode} from "react";
import {readFileSync} from "node:fs";
import {renderToStaticMarkup} from "react-dom/server";
import {describe, expect, it, vi} from "vitest";
import {mergeDocument} from "./cms-document.fixture";
import {bouquetCards} from "@/content/bouquets";
import {allArrangementsId, collectionCategories, collectionUrlSlugs} from "@/content/catalogCollections";
vi.mock("server-only", () => ({}));
vi.mock("@/components/widgets/EnquiryLink/EnquiryLink", () => ({EnquiryLink: ({children}: {children: ReactNode}) => createElement("span", null, children)}));
vi.mock("next/image", async (importOriginal) => ({
  ...await importOriginal<typeof import("next/image")>(),
  default: ({src, alt}: {src: string; alt: string}) => createElement("img", {src, alt})}));
vi.mock("@/i18n/navigation", () => ({Link: ({children, href, ...props}: {children: ReactNode; href: {pathname: string; query: Record<string,string>}}) => createElement("a", {href: `${href.pathname}?${new URLSearchParams(href.query)}`, ...props}, children)}));
import {parsePreviewBalloons} from "@/content/sanity/balloons";
import {balloonsEditing} from "@/components/widgets/BalloonsBlocks/balloonsEditing";
import {BalloonsCategoriesBlock} from "@/components/widgets/BalloonsBlocks/BalloonsCategoriesBlock/BalloonsCategoriesBlock";
import {BalloonsFavouritesBlock} from "@/components/widgets/BalloonsBlocks/BalloonsFavouritesBlock/BalloonsFavouritesBlock";
import {BouquetsInspiration} from "@/components/widgets/BouquetBlocks/BouquetsInspiration/BouquetsInspiration";
import favouriteStyles from "@/components/widgets/BalloonsBlocks/BalloonsFavouritesBlock/BalloonsFavouritesBlock.module.css";
describe.each(["en", "ru", "sr"] as const)("editorial collections in %s", locale => {
  it("links each complete card once to its own filtered catalog", () => {
    const data = parsePreviewBalloons(mergeDocument("balloons", {_id:"drafts.balloonsPage"}), locale, null);
    const editing = balloonsEditing(locale, false);
    const cards = bouquetCards.map(item => ({...item,title:item.id}));
    const html = renderToStaticMarkup(createElement("div",null,
      createElement(BouquetsInspiration,{heading:"Heading",cards}),
      createElement(BalloonsCategoriesBlock,{items:data.content.categories,images:data.images,editing,label:"Categories"}),
      createElement(BalloonsFavouritesBlock,{content:data.content.favourites,images:data.images,editing,askLabel:"Ask",setsSubject:"Ask"})
    ));
    const root = document.createElement("div"); root.innerHTML = html;
    const links = [...root.querySelectorAll<HTMLAnchorElement>('a[href^="/catalog?"]')];
    for (const [id, category] of Object.entries(collectionCategories)) {
      const matching = links.filter(link => {
        const params = new URL(link.href).searchParams;
        return id === allArrangementsId
          ? params.get("category") === "bouquets" && !params.has("collection")
          : params.get("collection") === collectionUrlSlugs[id as keyof typeof collectionUrlSlugs];
      });
      expect(matching).toHaveLength(1);
      expect(matching.every(link => new URL(link.href).searchParams.get("category") === category)).toBe(true);
      const link = matching[0];
      expect(link.querySelector("img")).not.toBeNull();
      expect(link.querySelector("h3")).not.toBeNull();
      expect(link.getAttribute("aria-label")).toBe(link.querySelector("h3")?.textContent);
      expect(link.querySelector("a, button")).toBeNull();
      if (id.startsWith("balloons-category-")) expect(link.querySelector("p")).not.toBeNull();
    }
    expect(links).toHaveLength(16);
    expect(root.textContent).not.toContain("Browse");
    expect(root.querySelectorAll("#bouquet-inspiration article")).toHaveLength(8);
    expect(root.querySelector("#bouquet-card-action-pending")).toBeNull();
    expect(root.querySelectorAll('#bouquet-inspiration a[href^="#"]')).toHaveLength(0);
    for (const card of root.querySelectorAll('[data-balloons-section="favourites"] li')) {
      const link = card.querySelector(":scope > a");
      expect(link?.querySelector(`.${favouriteStyles.caption} h3`)).not.toBeNull();
    }
  });
});

it("keeps favourite bottom spacing on the linked caption, not the outer card", () => {
  const css = readFileSync("src/components/widgets/BalloonsBlocks/BalloonsFavouritesBlock/BalloonsFavouritesBlock.module.css", "utf8");
  const card = css.match(/\.card\s*\{([^}]*)\}/)?.[1];
  const caption = css.match(/\.caption\s*\{([^}]*)\}/)?.[1];
  expect(card).toBeDefined();
  expect(card).not.toMatch(/padding(?:-block|-bottom)?\s*:/);
  expect(caption).toContain("padding-bottom: clamp(0px, calc(2.232143vw - 17.142857px), 15px)");
});
