import type { Locale } from "next-intl";
import { loadPage } from "./fetch";
import { BOUQUETS_QUERY } from "./queries";
import { imagePresentation, type CmsImage } from "./image";
import {bouquetsStorageView, type PilotSourcePaths} from "./pilot-arrays";

// Only these listing fields are read, even if a document contains other data.
export const bouquetTextKeys = [
  "breadcrumb",
  "title",
  "subtitle",
  "body",
  "script",
  "explore",
  "heading",
  "all",
  "soft",
  "bright",
  "natural",
  "statement",
  "cardSoft",
  "cardNatural",
  "cardPeachy",
  "cardWild",
  "cardSunset",
  "cardLavender",
  "cardGarden",
  "cardBeauty",
  "enquire",
  "pending",
  "customEyebrow",
  "customTitle",
  "customBody",
  "customAction",
  "seasonalEyebrow",
  "seasonalTitle",
  "seasonalBody",
  "spring",
  "summer",
  "autumn",
  "winter",
] as const;
export const bouquetImageKeys = [
  "hero",
  "selector1",
  "selector2",
  "selector3",
  "selector4",
  "selector5",
  "card1",
  "card2",
  "card3",
  "card4",
  "card5",
  "card6",
  "card7",
  "card8",
  "custom",
  "seasonal",
  "seasonalSpring",
  "seasonalSummer",
  "seasonalAutumn",
  "seasonalWinter",
] as const;
export type BouquetTextKey = (typeof bouquetTextKeys)[number];
export type BouquetImageKey = (typeof bouquetImageKeys)[number];
type UnusedTextKey = "all" | "soft" | "bright" | "natural" | "statement" | "pending";
export type BouquetCopy = Record<Exclude<BouquetTextKey, UnusedTextKey>, string> & Partial<Record<UnusedTextKey, string>>;
const unusedTextKeys: readonly string[] = ["all", "soft", "bright", "natural", "statement", "pending"];
const unusedImageKeys: readonly string[] = ["selector1", "selector2", "selector3", "selector4", "selector5"];
export type CmsBouquets = {
  content: BouquetCopy;
  images: Partial<Record<BouquetImageKey, CmsImage>>;
  sourcePaths: PilotSourcePaths;
};
const object = (v: unknown): v is Record<string, unknown> =>
  v !== null && typeof v === "object" && !Array.isArray(v);
function parse(
  value: unknown,
  locale: Locale,
  local: BouquetCopy,
  published: CmsBouquets | null,
  draft: boolean,
) {
  if (
    !object(value) ||
    value._type !== "bouquetsPage" ||
    !["en", "ru", "sr"].includes(locale) ||
    (draft
      ? !["bouquetsPage", "drafts.bouquetsPage"].includes(String(value._id))
      : value._id !== "bouquetsPage")
  )
    return null;
  const view = bouquetsStorageView(value);
  if (!view) return null;
  value = view.value;
  const content = {} as BouquetCopy;
  const images: CmsBouquets["images"] = {};
  const fallbackPaths: string[] = [];
  for (const key of bouquetTextKeys) {
    const field = view.value[key];
    const text = object(field) ? field[locale] : undefined;
    if (typeof text === "string" && text.trim() && text.length <= 10000 && !/[<>]/.test(text))
      content[key] = text;
    else if (!unusedTextKeys.includes(key)) fallbackPaths.push(`${key}.${locale}`);
  }
  for (const key of bouquetImageKeys) {
    const image = imagePresentation(view.value[key]);
    if (image) images[key] = image;
    else if (key !== "seasonal" && !unusedImageKeys.includes(key)) fallbackPaths.push(key);
  }
  return fallbackPaths.length ? null : { content, images, fallbackPaths, sourcePaths: view.sourcePaths };
}
export function parseBouquets(
  value: unknown,
  locale: Locale,
  local: BouquetCopy,
): CmsBouquets | null {
  const result = parse(value, locale, local, null, false);
  return result && { content: result.content, images: result.images, sourcePaths: result.sourcePaths };
}
export function parsePreviewBouquets(
  value: unknown,
  locale: Locale,
  local: BouquetCopy,
  published: CmsBouquets | null,
) {
  const result = parse(value, locale, local, published, true);
  if (!result) throw Error("Invalid Bouquets preview document");
  return result;
}
export function resolveBouquetsContent(locale: Locale) {
  const shape = Object.fromEntries(bouquetTextKeys.map(key => [key, ""])) as BouquetCopy;
  return loadPage(BOUQUETS_QUERY, (value, draft) => draft ? parsePreviewBouquets(value, locale, shape, null) : parseBouquets(value, locale, shape));
}
