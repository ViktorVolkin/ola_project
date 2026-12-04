import {existsSync} from "node:fs";
import {join} from "node:path";
import {expect, test, vi} from "vitest";
vi.mock("server-only", () => ({}));
import {balloonsImages} from "@/content/balloons";
import {parseBalloons} from "@/content/sanity/balloons";
import {at, publishedDocument} from "./cms-document.fixture";

for (const locale of ["en", "ru", "sr"] as const) test(`${locale}: published Balloons keeps stable slots and independent CMS responsive titles`, () => {
  const document = publishedDocument("balloons"), parsed = parseBalloons(document, locale);
  expect(parsed).not.toBeNull();
  if (!parsed) throw Error("Captured published Balloons did not decode");
  const content = parsed.content;
  expect(content.categories.map(item => item.id)).toEqual(["sets", "balloons", "gifts", "personalised"]);
  expect(content.favourites.items.map(item => item.id)).toEqual(["blush", "birthday", "colourful", "neutral"]);
  expect(content.personalisation.extras.map(item => item.id)).toEqual(["chocolates", "teddy", "card", "personalisation"]);
  for (const key of ["title", "titleTablet", "titleDesktop"] as const) expect(content.hero[key]).toBe(at(document, `hero.${key}.${locale}`));
  expect(content.hero.body).toBe(at(document, `hero.body.${locale}`));
  if (locale === "sr") expect(JSON.stringify(content)).not.toMatch(/\p{Script=Cyrillic}/u);
  if (locale === "ru") for (const alt of [content.hero.imageAlt, content.personalisation.imageAlt, content.cta.imageAlt, ...content.categories.map(item => item.imageAlt), ...content.favourites.items.map(item => item.imageAlt), ...content.personalisation.extras.map(item => item.imageAlt)]) {
    expect(alt).toMatch(/\p{Script=Cyrillic}/u);
    expect(alt.replace(/«[^»]*»/g, "").replace(/OLA/g, "")).not.toMatch(/[A-Za-z]{3,}/);
  }
});

test("approved CMS wording, not the historical Figma transcription, supplies the title", () => {
  const document = publishedDocument("balloons"), parsed = parseBalloons(document, "en");
  expect(parsed?.content.hero.title).toBe(at(document, "hero.title.en"));
  const changed = structuredClone(document) as {hero: {title: {en: string}}};
  changed.hero.title.en = "CMS source verification";
  expect(parseBalloons(changed, "en")?.content.hero.title).toBe("CMS source verification");
});

test("legacy supplied image manifest remains intact on disk; it is not a runtime fallback", () => {
  expect(Object.values(balloonsImages)).toHaveLength(15);
  expect(new Set(Object.values(balloonsImages)).size).toBe(13);
  for (const src of Object.values(balloonsImages)) {
    expect(src).toMatch(/^\/assets\/images\//);
    expect(existsSync(join(process.cwd(), "public", src))).toBe(true);
  }
});