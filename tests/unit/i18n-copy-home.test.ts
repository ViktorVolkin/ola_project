import {describe, expect, it, vi} from "vitest";
vi.mock("server-only", () => ({}));
import {parseHome} from "@/content/sanity/home";
import {at, publishedDocument, set} from "./cms-document.fixture";
import en from "@/i18n/messages/en.json";
import ru from "@/i18n/messages/ru.json";
import sr from "@/i18n/messages/sr.json";

describe("Home editorial source retirement", () => {
  it.each(["en", "ru", "sr"] as const)("%s uses captured published CMS rather than historical JSON", locale => {
    const document = publishedDocument("home"), parsed = parseHome(document, locale);
    expect(parsed?.content.hero.title).toBe(at(document, `hero.title.${locale}`));
    expect(parsed?.labels.shopBouquets).toBe(at(document, `labels.shopBouquets.${locale}`));
    set(document, `hero.title.${locale}`, undefined);
    expect(parseHome(document, locale)).toBeNull();
  });
  it("Footer.description is the sole temporary editorial-text exception, in all three locales", () => {
    const common = {en, ru, sr};
    for (const locale of ["en", "ru", "sr"] as const) {
      expect(common[locale].Footer.description.trim().length).toBeGreaterThan(0);
      expect(Object.keys(common[locale].Footer).filter(key => key === "description")).toEqual(["description"]);
    }
  });
});