// @vitest-environment jsdom
import {readFileSync} from "node:fs";
import {createElement, type ReactNode} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {describe, expect, it, vi} from "vitest";
import {completeDocument, set} from "./cms-document.fixture";
vi.mock("server-only", () => ({}));
vi.mock("next/image", async (importOriginal) => ({
  ...await importOriginal<typeof import("next/image")>(),
  default: ({src, alt}: {src: string; alt: string}) => createElement("img", {src, alt})}));
vi.mock("@/i18n/navigation", () => ({Link: ({children}: {children: ReactNode}) => createElement("a", {href: "/catalog"}, children)}));
import {parseBouquets, parsePreviewBouquets, type BouquetCopy} from "@/content/sanity/bouquets";
import {CategoryCard} from "@/components/shared/CategoryCard/CategoryCard";

const unusedText = ["all", "soft", "bright", "natural", "statement", "pending"];
const unusedImages = ["selector1", "selector2", "selector3", "selector4", "selector5"];
const local = {} as BouquetCopy;
describe.each(["en", "ru", "sr"] as const)("removed bouquet controls %s", locale => {
  it.each([...unusedText, ...unusedImages])("ignores missing or invalid unused %s", key => {
    for (const bad of [undefined, null, "", "<bad>", 42]) {
      const doc = completeDocument("bouquets"); doc[key] = bad;
      expect(parseBouquets(doc, locale, local), key).not.toBeNull();
      expect(() => parsePreviewBouquets({...doc, _id:"drafts.bouquetsPage"}, locale, local, null)).not.toThrow();
    }
  });
  it.each(["card1", "hero", "title"])("still rejects missing used %s", key => {
    const doc = completeDocument("bouquets");
    if (key === "title") set(doc, `title.${locale}`, undefined); else delete doc[key];
    expect(parseBouquets(doc, locale, local)).toBeNull();
    expect(() => parsePreviewBouquets({...doc, _id:"drafts.bouquetsPage"}, locale, local, null)).toThrow();
  });
});
describe("category heading typography", () => {
  it.each([false, true])("actual CSS heading rule matches actual DOM linked=%s", linked => {
    const html = renderToStaticMarkup(createElement(CategoryCard, {
      image: {src:"/photo.jpg", alt:"photo"}, title:createElement("h3", null, "Title"),
      description:createElement("p", null, "Body"), action:createElement("button", null, "Action"),
      ...(linked ? {href:{pathname:"/catalog" as const, query:{category:"balloons"}}, linkLabel:"Browse"} : {}),
    }));
    const root = document.createElement("div"); root.innerHTML = html;
    const heading = root.querySelector("h3")!;
    const css = readFileSync("src/components/shared/CategoryCard/CategoryCard.module.css", "utf8");
    const sheet = document.createElement("style"); sheet.textContent = css; document.head.append(sheet);
    const rules = [...sheet.sheet!.cssRules].filter((rule): rule is CSSStyleRule => rule instanceof CSSStyleRule);
    const rule = rules.find(rule => rule.style.getPropertyValue("font-family").includes("--font-cormorant") && rule.style.getPropertyValue("font-size") === "22px");
    expect(rule).toBeDefined();
    expect(rule!.style.getPropertyValue("font-weight")).toBe("500");
    expect(rule!.style.getPropertyValue("line-height")).toBe("26px");
    // Vitest CSS modules expose transformed class names; map the source selector to the actual text container class.
    const textClass = linked ? heading.parentElement!.parentElement!.className : heading.parentElement!.className;
    const selector = rule!.selectorText.replaceAll(".text", `.${textClass}`);
    expect(heading.matches(selector)).toBe(true);
    sheet.remove();
  });
});
