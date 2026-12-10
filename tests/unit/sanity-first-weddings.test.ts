import {createElement, type ReactNode} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {describe, expect, it, vi} from "vitest";
import {parseWeddings, parsePreviewWeddings} from "@/content/sanity/weddings";
import {mergeDocument} from "./cms-document.fixture";
import {WeddingsCategoriesBlock} from "@/components/widgets/WeddingsBlocks/WeddingsCategoriesBlock";

vi.mock("server-only", () => ({}));
vi.mock("next/image", async (importOriginal) => ({
  ...await importOriginal<typeof import("next/image")>(),
  default: ({alt}: {alt: string}) => createElement("img", {alt})}));
vi.mock("@/components/widgets/EnquiryLink/EnquiryLink", () => ({EnquiryLink: ({children}: {children: ReactNode}) => createElement("button", {disabled: true}, children)}));

const ids = ["weddings", "private", "corporate", "rentals"] as const;
describe("Weddings CMS category descriptions reach rendered cards", () => {
  it.each(["en", "ru", "sr"] as const)("consumes all four %s published descriptions and preview overrides", locale => {
    const categories = Object.fromEntries(ids.map(id => [id, {description: {[locale]: `published-${id}-${locale}`}}]));
    const published = parseWeddings(mergeDocument("weddings", {categories}), locale)!;
    const render = (content: typeof published.content) => renderToStaticMarkup(createElement(WeddingsCategoriesBlock, {
      items: content.categories,
      label: "Categories", images: published.images, editing: () => undefined,
    }));
    const html = render(published.content);
    for (const id of ids) expect(html).toContain(`published-${id}-${locale}`);
    const draftCategories = Object.fromEntries(ids.map(id => [id, {description: {[locale]: `draft-${id}-${locale}`}}]));
    const draft = parsePreviewWeddings(mergeDocument("weddings", {_id: "drafts.weddingsPage", categories: draftCategories}), locale, published);
    const draftHtml = render(draft.content);
    for (const id of ids) expect(draftHtml).toContain(`draft-${id}-${locale}`);
    expect(() => parsePreviewWeddings(mergeDocument("weddings", {_id: "drafts.weddingsPage", categories: {weddings: {description: {[locale]: "<unsafe>"}}}}), locale, published)).toThrow();
  });
});
